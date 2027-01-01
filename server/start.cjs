'use strict';
const {createServer}=require('node:http');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs'), path=require('node:path');
const {randomBytes,randomUUID,createHash,scryptSync,timingSafeEqual}=require('node:crypto');
const sharp=require('sharp');
const web=path.resolve(__dirname,'..');
const state=path.resolve(process.env.DREAM_DATA || path.join(web,'..','dream-private'));
process.umask(0o077);
fs.mkdirSync(state,{recursive:true,mode:0o700});
const rand=()=>randomBytes(32).toString('base64url');
const hash=s=>createHash('sha256').update(s).digest('hex');
const creds=path.join(state,'auth.json');
if(!fs.existsSync(creds)){
  const salt=rand(), password=randomBytes(18).toString('base64url');
  fs.writeFileSync(path.join(state,'Sandi-Dream.txt'),'Pratinjau CAMPEX • /dream/admin\nSandi admin: '+password+'\nSimpan secara pribadi.\n',{flag:'wx'});
  fs.writeFileSync(creds,JSON.stringify({salt,verifier:scryptSync(password,salt,64).toString('hex')}),{flag:'wx'});
}
const {salt,verifier}=JSON.parse(fs.readFileSync(creds,'utf8'));
const db=new DatabaseSync(path.join(state,'dream.sqlite'));
db.exec(`
PRAGMA foreign_keys=ON;
PRAGMA secure_delete=ON;
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS cards(
 id TEXT PRIMARY KEY, author TEXT NOT NULL, school TEXT NOT NULL, message TEXT NOT NULL,
 color INTEGER, sticker INTEGER, created_at TEXT NOT NULL, hidden INTEGER DEFAULT 0, photo INTEGER
);
CREATE TABLE IF NOT EXISTS photos(
 id TEXT PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE, small BLOB, full BLOB
);
CREATE TABLE IF NOT EXISTS likes(
 id TEXT REFERENCES cards(id) ON DELETE CASCADE, visitor TEXT, PRIMARY KEY(id,visitor)
);
CREATE INDEX IF NOT EXISTS timeline ON cards(hidden,created_at DESC);
`);
const sessions=new Map(), limits=new Map();
setInterval(()=>{
  for(const cache of [limits,sessions])for(const [key,v] of cache)if(v.until<=Date.now())cache.delete(key);
},60000).unref();
function fail(status,message){throw Object.assign(new Error(message),{status})}
function limit(key,max,seconds){
  const now=Date.now();
  let group=limits.get(key);
  if(!group||group.until<now)limits.set(key,group={count:0,until:now+seconds*1000});
  if(++group.count>max)fail(429,'Terlalu banyak percobaan. Coba lagi nanti.');
}
function check(value,max,required=true){
  if(typeof value!=='string'||value.length>max||(required&&!value.trim())||value.includes('\0'))fail(400,'Periksa nama, kampus, dan isi mimpi.');
  return value.trim();
}
async function encode(data){
  if(!data)return null;
  const parts=typeof data==='string'&&data.match(/^data:image\/(webp|jpeg);base64,([a-zA-Z0-9+/]+={0,2})$/);
  if(!parts)fail(400,'Format foto tidak sesuai.');
  const input=Buffer.from(parts[2],'base64');
  if(input.length>120*1024)fail(413,'Ukuran foto melebihi 120 KB.');
  try{
    const img=sharp(input,{limitInputPixels:960*640,failOn:'warning'});
    const meta=await img.metadata();
    if(meta.format!==parts[1]||meta.width>960||meta.height>640||meta.pages>1)throw Error();
    async function resize(width,max){
      for(const quality of [85,73,60,45]){
        const buf=await img.clone().resize({width,withoutEnlargement:true}).webp({quality}).toBuffer();
        if(buf.length<=max)return buf;
      }
      throw Error();
    }
    return await Promise.all([resize(360,24576),resize(960,122880)]);
  }catch{fail(400,'Foto tidak bisa diproses. Pilih foto lain.')}
}
function json(res,data,status=200){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));
}
async function read(req){
  if(!/^application\/json(;|$)/i.test(req.headers['content-type']||'')||req.headers['sec-fetch-site']==='cross-site') fail(403,'Permintaan tidak diizinkan.');
  const chunks=[];let total=0;
  for await(const chunk of req){total+=chunk.length;if(total>170000)fail(413,'Kiriman terlalu besar.');chunks.push(chunk)}
  let data;
  try{data=JSON.parse(Buffer.concat(chunks))}catch{}
  if(!data||typeof data!=='object')fail(400,'Kiriman tidak valid.');
  return data;
}
function present(r){
  const base='/api/dreams?photo='+r.id;
  return {...r,hidden:!!r.hidden,liked:!!r.liked,photo:r.photo?base:'',full:r.photo?base+'&size=full':''};
}
async function api(req,res,q){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  const cookies=Object.fromEntries((req.headers.cookie||'').split(/; */).map(c=>c.split('=')));
  const local=/^(127\.0\.0\.1|localhost)(:|$)/.test(req.headers.host);
  const setCookie=(name,value,age)=>res.appendHeader('Set-Cookie',name+'='+value+'; Path=/api/dreams; HttpOnly; Max-Age='+age+(local?'; SameSite=Lax':'; Secure; SameSite=None; Partitioned'));
  const sid=hash(cookies.dreamAdmin||''), admin=sessions.get(sid)?.until>Date.now();
  const authorize=()=>{if(!admin)fail(401,'Masuk sebagai admin untuk melanjutkan.')};
  const source=hash(req.socket.remoteAddress||'');
  if(req.method==='GET'&&q.has('denah')){
    if(q.has('admin'))authorize();
    const open=db.prepare("SELECT value FROM settings WHERE key='denah'").get()?.value===1;
    if(q.get('denah')!=='script')return json(res,{open});
    if(!open)return json(res,{open:false},403);
    res.setHeader('Content-Type','text/javascript; charset=utf-8');
    return res.end(fs.readFileSync(path.join(web,'stand3d.js')));
  }
  if(req.method==='GET'&&q.has('photo')){
    const size=q.get('size')==='full'?'full':'small';
    const pic=db.prepare('SELECT '+size+' AS contents FROM photos JOIN cards USING(id) WHERE id=? AND (hidden=0 OR ?)').get(q.get('photo'),+admin);
    if(!pic)fail(404,'Foto tidak tersedia.');
    res.writeHead(200,{'Content-Type':'image/webp'});
    return res.end(pic.contents);
  }
  let device=cookies.dreamDevice;
  if(!device||!/^[-_a-zA-Z0-9]{43}$/.test(device)){
    device=rand();setCookie('dreamDevice',device,15552000);
  }
  const visitor=hash(device);
  if(req.method==='GET'){
    const dashboard=q.has('admin');
    if(dashboard)authorize();
    const rows=db.prepare(`SELECT c.*, (SELECT count(*) FROM likes l WHERE l.id=c.id) AS likes,
      EXISTS(SELECT 1 FROM likes l WHERE l.id=c.id AND visitor=?) AS liked
      FROM cards c WHERE (hidden=0 OR ?) ORDER BY created_at DESC, rowid DESC`).all(visitor,+dashboard);
    return json(res,{rows:rows.map(present)});
  }
  if(req.method!=='POST')fail(405,'Metode tidak didukung.');
  const b=await read(req), id=b.id;
  if(b.action==='setDenah'){
    authorize();
    if(typeof b.open!=='boolean')fail(400,'Status denah tidak valid.');
    db.prepare("INSERT OR REPLACE INTO settings(key,value) VALUES('denah',?)").run(+b.open);
    return json(res,{open:b.open});
  }
  if(b.action==='login'){
    limit('admin'+source,10,300);
    const pass=typeof b.password==='string'&&b.password.length<=128?b.password:'';
    if(!timingSafeEqual(scryptSync(pass,salt,64),Buffer.from(verifier,'hex')))fail(401,'Sandi admin salah.');
    const key=rand();
    sessions.delete(sid);sessions.set(hash(key),{until:Date.now()+8*3600000});
    setCookie('dreamAdmin',key,28800);
  }else if(b.action==='logout'){
    sessions.delete(sid);setCookie('dreamAdmin','',0);
  }else if(b.action==='post'){
    limit('posts'+visitor,6,60);limit('total'+source,120,60);
    const name=check(b.author,32),school=check(b.school,42,false),message=check(b.message,250);
    if(![b.color,b.sticker].every(x=>Number.isInteger(x)&&x>=0&&x<6))fail(400,'Pilih warna dan stiker yang tersedia.');
    const picture=await encode(b.photo);
    const uuid=randomUUID();
    db.exec('BEGIN IMMEDIATE');
    try{
      db.prepare('INSERT INTO cards(id,author,school,message,color,sticker,created_at,photo) VALUES(?,?,?,?,?,?,?,?)')
        .run(uuid,name,school,message,b.color,b.sticker,new Date().toISOString(),+!!picture);
      if(picture)db.prepare('INSERT INTO photos VALUES(?,?,?)').run(uuid,...picture);
      db.exec('COMMIT');
    }catch(err){db.exec('ROLLBACK');throw err}
    return json(res,{id:uuid},201);
  }else if(b.action==='like'){
    limit('likes'+visitor,90,60);
    if(typeof id!=='string'||typeof b.want!=='boolean'||!db.prepare('SELECT 1 FROM cards WHERE id=? AND hidden=0').get(id))fail(404,'Kartu tidak tersedia.');
    db.prepare(b.want?'INSERT OR IGNORE INTO likes VALUES(?,?)':'DELETE FROM likes WHERE id=? AND visitor=?').run(id,visitor);
  }else if(['hide','show','delete'].includes(b.action)){
    authorize();
    if(typeof id!=='string')fail(400,'Pilih kartu terlebih dulu.');
    const result=b.action==='delete'?db.prepare('DELETE FROM cards WHERE id=?').run(id):db.prepare('UPDATE cards SET hidden=? WHERE id=?').run(+(b.action==='hide'),id);
    if(!result.changes)fail(404,'Kartu sudah dihapus.');
  }else fail(400,'Tindakan tidak tersedia.');
  json(res,{ok:true});
}
const seo=require('../build.cjs');
const types={'.jpg':'image/jpeg','.gz':'application/gzip','.json':'application/json','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff':'font/woff','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const routes=require('../vercel.json');
function routePattern(r){return new RegExp('^'+r.source.replace(':number','')+'$')}
const rules=routes.rewrites.map(r=>[routePattern(r),r.destination]);
const redirects=routes.redirects.map(r=>[routePattern(r),r.destination.replace(':number','$1')]);
createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','same-origin');
  try{
    const u=new URL(req.url,'http://localhost');
    let page=u.pathname;
    if(page==='/api/dreams')return await api(req,res,u.searchParams);
    if(!['GET','HEAD'].includes(req.method))fail(405,'Metode tidak didukung.');
    if(page==='/robots.txt'||page==='/sitemap.xml'||Object.hasOwn(seo.pages,page)){
      const [type,body]=page==='/robots.txt'?['text/plain',seo.robots]:
        page==='/sitemap.xml'?['application/xml',seo.sitemap]:['text/html',seo.render(page)];
      res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-cache'});
      return res.end(body);
    }
    if(page.endsWith('/')&&/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\/$/.test(page)){
      res.writeHead(308,{Location:page.slice(0,-1)+u.search});return res.end();
    }
    for(const [pattern,target] of redirects)if(pattern.test(page)){
      res.writeHead(308,{Location:page.replace(pattern,target)+u.search});return res.end();
    }
    for(const [pattern,target] of rules)if(pattern.test(page)){page=target;break}
    if(page.endsWith('.json')&&page!=='/stories.json')fail(404,'Tidak ditemukan.');
    if(!/^\/(assets\/((panitia|stories)\/)?)?[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(page) && !/^\/assets\/jas-\d{2}\.glb\.gz$/.test(page))fail(404,'Tidak ditemukan.');
    if(page==='/stand3d.js')fail(404,'Tidak ditemukan.');
    const type=types[path.extname(page)],file=path.join(web,page);
    if(!type||!fs.existsSync(file))fail(404,'Tidak ditemukan.');
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});
    fs.createReadStream(file).pipe(res);
  }catch(e){
    if(!e.status)console.error(e.message);
    if(!res.headersSent)json(res,{error:e.status?e.message:'Gangguan server. Coba lagi.'},e.status||500);
    else res.end();
  }
}).listen(Number(process.env.PORT||3000),'0.0.0.0');
