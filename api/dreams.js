import {get, head, put, del, BlobPreconditionFailedError, BlobServiceRateLimited} from '@vercel/blob';
import {randomBytes,randomUUID,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {setTimeout as wait} from 'node:timers/promises';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';

const derive=promisify(scrypt);
const token=()=>randomBytes(32).toString('base64url');
const hash=s=>createHash('sha256').update(s).digest('hex');
const options={access:'private',addRandomSuffix:false};
const mapSetting='settings/denah-v1.json';
const meta='dream/wall-v1.json';
const limits=new Map();
function fail(status,message){throw Object.assign(new Error(message),{status})}
function limit(key,max,seconds){
  const now=Date.now();
  if(limits.size>1000)for(const [k,v] of limits)if(v.until<now)limits.delete(k);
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
async function readBlob(key){
  return get(key,{access:'private',useCache:false});
}
async function loadWall(forWrite=false){
  // Compressed responses can carry a weak ETag, which cannot be used for If-Match.
  const blob=forWrite
    ? await get(meta,{access:'private',useCache:false,headers:{'accept-encoding':'identity'}})
    : await readBlob(meta);
  if(!blob)return {rows:[],etag:null};
  const rows=await new Response(blob.stream).json();
  if(!Array.isArray(rows)||!blob.blob.etag)throw Error('invalid wall');
  let etag=blob.blob.etag;
  if(forWrite && etag.startsWith('W/')){
    const current=await head(meta);
    // A concurrent edit between GET and HEAD requires a fresh read.
    if(current.etag!==etag.slice(2))throw new BlobPreconditionFailedError();
    etag=current.etag;
  }
  return {rows,etag};
}
async function update(mutate){
  // Read-modify-write with a version check so simultaneous submissions cannot replace each other.
  for(let i=0;i<6;i++){
    let creating=false;
    try {
      const {rows,etag}=await loadWall(true);
      creating=!etag;
      if(mutate(rows)===false)return;
      await put(meta,JSON.stringify(rows),{...options,contentType:'application/json',...(etag?{ifMatch:etag}:{allowOverwrite:false})});
      return;
    }catch(error){
      if(!(error instanceof BlobPreconditionFailedError || (creating && /already exists/i.test(error.message)) || error instanceof BlobServiceRateLimited)) throw error;
      if(i===5)throw error;
      await wait(Math.min(1300,100*2**i)+Math.random()*350);
    }
  }
}
const imageKey=(id,large)=>'dream/photos/'+id+(large?'-full.webp':'-small.webp');
function present(row,user){
  const {voters,photo,...publicFields}=row;
  const url='/api/dreams?photo='+row.id;
  return {...publicFields,liked:voters.includes(user),likes:voters.length,photo:photo?url:'',full:photo?url+'&size=full':''};
}
async function submit(data,res){
  const author=check(data.author,32),school=check(data.school,42,false),message=check(data.message,250);
  if(![data.color,data.sticker].every(x=>Number.isInteger(x)&&x>=0&&x<6))fail(400,'Pilih warna dan stiker yang tersedia.');
  const pic=await encode(data.photo);
  const id=randomUUID();
  const row={id,author,school,message,color:data.color,sticker:data.sticker,created_at:new Date().toISOString(),hidden:false,photo:Boolean(pic),voters:[]};
  const stored=[];
  try{
    if(pic){
      for(const large of [false,true]){
        const key=imageKey(id,large);
        await put(key,pic[+large],{...options,contentType:'image/webp'});
        stored.push(key);
      }
    }
    await update(rows=>{
      if(rows.some(r=>r.id===id))return false;
      rows.unshift(row);
    });
  }catch(e){
    if(stored.length){
      const wall=await loadWall();
      if(!wall.rows.some(r=>r.id===id))await del(stored);
      else return res.status(201).json({id});
    }
    throw e;
  }
  return res.status(201).json({id});
}
async function api(req,res){
  if(!['GET','POST'].includes(req.method))fail(405,'Metode tidak didukung.');
  const q=new URL(req.url,'https://www.campexsmansa.id').searchParams;
  const cookies=Object.fromEntries((req.headers.cookie||'').split(/; */).map(c=>c.split('=')));
  const headers=[];
  function cookie(name,value,age){
    headers.push(name+'='+value+'; Path=/api/dreams; Secure; HttpOnly; SameSite=Lax; Max-Age='+age);
    res.setHeader('Set-Cookie',headers);
  }
  const valid=v=>typeof v==='string'&&/^[-_a-zA-Z0-9]{43}$/.test(v);
  const session=valid(cookies.dreamAdmin)?'dream/sessions/'+hash(cookies.dreamAdmin)+'.json':null;
  async function authorized(){
    if(!session)return false;
    const record=await readBlob(session);
    return !!record&&(await new Response(record.stream).json()).until>Date.now();
  }
  async function requireAdmin(){
    if(!await authorized())fail(401,'Masuk sebagai admin untuk melanjutkan.');
  }
  const address=hash(req.headers['x-real-ip']||req.socket?.remoteAddress||'');
  if(req.method==='GET'&&q.has('denah')){
    if(q.has('admin'))await requireAdmin();
    const setting=await readBlob(mapSetting);
    const open=!!setting && (await new Response(setting.stream).json()).open===true;
    if(q.get('denah')!=='script')return res.json({open});
    if(!open)return res.status(403).json({open:false});
    const script=await readFile(new URL('../stand3d.js',import.meta.url));
    res.setHeader('Content-Type','text/javascript; charset=utf-8');
    return res.end(script);
  }
  if(req.method==='GET'&&q.has('photo')){
    const id=q.get('photo');
    if(!/^[0-9a-f-]{36}$/.test(id))fail(404,'Foto tidak tersedia.');
    const row=(await loadWall()).rows.find(r=>r.id===id);
    if(!row?.photo || (row.hidden && !await authorized()))fail(404,'Foto tidak tersedia.');
    const pic=await readBlob(imageKey(id,q.get('size')==='full'));
    if(!pic)fail(404,'Foto tidak tersedia.');
    res.setHeader('Content-Type','image/webp');
    return res.end(Buffer.from(await new Response(pic.stream).arrayBuffer()));
  }
  if(req.method==='POST'){
    if(!/^application\/json(;|$)/i.test(req.headers['content-type']||'')||req.headers['sec-fetch-site']==='cross-site')fail(403,'Permintaan tidak diizinkan.');
    if(Number(req.headers['content-length'])>170000)fail(413,'Kiriman terlalu besar.');
  }
  const b=req.method==='POST'?req.body:{};
  if(!b||typeof b!=='object'||Array.isArray(b))fail(400,'Kiriman tidak valid.');
  const {action,id}=b;
  if(action==='setDenah'){
    await requireAdmin();
    if(typeof b.open!=='boolean')fail(400,'Status denah tidak valid.');
    await put(mapSetting,JSON.stringify({open:b.open}),{...options,contentType:'application/json',allowOverwrite:true});
    return res.json({open:b.open});
  }
  if(action==='login'){
    limit('login'+address,8,300);
    const {salt,verifier}=JSON.parse(process.env.DREAM_ADMIN_AUTH);
    const pw=typeof b.password==='string'&&b.password.length<=128?b.password:'';
    if(!timingSafeEqual(await derive(pw,salt,64),Buffer.from(verifier,'hex')))fail(401,'Sandi admin salah.');
    const key=token();
    await put('dream/sessions/'+hash(key)+'.json',JSON.stringify({until:Date.now()+28800000}),{...options,contentType:'application/json',ttlDays:1});
    cookie('dreamAdmin',key,28800);
    return res.json({ok:true});
  }
  if(action==='logout'){
    if(session)await del(session);
    cookie('dreamAdmin','',0);
    return res.json({ok:true});
  }
  let device=cookies.dreamDevice;
  if(!valid(device)){
    device=token();
    cookie('dreamDevice',device,15552000);
  }
  const user=hash(device).slice(0,32);
  if(req.method==='GET'){
    const admin=q.has('admin');
    if(admin)await requireAdmin();
    const {rows}=await loadWall();
    return res.json({rows:rows.filter(r=>admin||!r.hidden).map(row=>present(row,user))});
  }
  if(action==='post'){
    limit('posts'+user,6,60);
    limit('all'+address,90,60);
    return submit(b,res);
  }
  if(action==='like'){
    limit('like'+user,65,60);
    if(typeof b.want!=='boolean')fail(400,'Dukungan tidak valid.');
    await update(rows=>{
      const r=rows.find(r=>r.id===id&&!r.hidden);
      if(!r)fail(404,'Kartu tidak tersedia.');
      if(r.voters.includes(user)===b.want)return false;
      if(b.want)r.voters.push(user);
      else r.voters=r.voters.filter(v=>v!==user);
    });
  }else if(['hide','show','delete'].includes(action)){
    await requireAdmin();
    let removePhoto=false;
    await update(rows=>{
      const i=rows.findIndex(r=>r.id===id);
      if(i===-1)fail(404,'Kartu sudah dihapus.');
      if(action==='delete'){
        removePhoto=rows[i].photo;
        rows.splice(i,1);
      }else rows[i].hidden=action==='hide';
    });
    if(removePhoto)await del([imageKey(id,false),imageKey(id,true)]);
  }else fail(400,'Tindakan tidak tersedia.');
  return res.json({ok:true});
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('X-Content-Type-Options','nosniff');
  try{return await api(req,res)}
  catch(error){
    const status=Number.isInteger(error.status)&&error.status>=400&&error.status<500?error.status:503;
    if(status===503)console.error('Dream API',error.constructor?.name || error.name,error.code||'storage');
    return res.status(status).json({error:status===503?'Wall of Dream belum bisa diakses. Coba lagi sebentar.':error.message});
  }
}
