import {getVercelOidcToken} from '@vercel/oidc';
import {randomBytes,randomUUID,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';

const derive=promisify(scrypt);
const token=()=>randomBytes(32).toString('base64url');
const hash=s=>createHash('sha256').update(s).digest('hex');
// The publishable API key only identifies the project. Every operation also
// requires the private server header, checked by the database's row policies.
const origin='https://ilirblyjfanmesozettf.supabase.co';
const rpc=origin+'/rest/v1/rpc/';
const publishableKey='sb_publishable_cwRN6LCIFJdsaput_XG9TQ_9vS4LkVx';
const validId=id=>typeof id==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id);
// Share one short-lived key between concurrent requests on a warm instance.
let activeKey, refreshAfter=0, exchanging;
async function exchange(){
  const token=await getVercelOidcToken();
  const response=await fetch(origin+'/functions/v1/campex-identity',{
    method:'POST',headers:{Authorization:'Bearer '+token},redirect:'error',
    signal:AbortSignal.timeout(6000),cache:'no-store'
  });
  if(!response.ok)throw Object.assign(Error('Identity unavailable'),{code:'identity-'+response.status});
  const {key}=await response.json();
  if(!/^[a-f0-9]{64}$/.test(key))throw Error('Invalid identity response');
  activeKey=key;
  refreshAfter=Date.now()+8*60*1000;
  return key;
}
async function serverKey(){
  if(process.env.CAMPEX_WALL_SECRET?.trim())return process.env.CAMPEX_WALL_SECRET.trim();
  if(activeKey&&Date.now()<refreshAfter)return activeKey;
  exchanging??=exchange().finally(()=>{exchanging=null});
  return exchanging;
}
async function store(op,args={}){
  const key=await serverKey();
  const read=op==='page'||op==='photoVisible';
  const response=await fetch(rpc+(read?'campex_wall_read_v2':'campex_wall_v1'),{
    method:'POST',headers:{apikey:publishableKey,'Content-Type':'application/json','x-campex-key':key},
    body:JSON.stringify({op,args}),signal:AbortSignal.timeout(8000),redirect:'error'
  });
  if(!response.ok){
    const err=await response.json().catch(()=>({}));
    throw Object.assign(Error('Storage unavailable'),{code:err.code||response.status});
  }
  const result=await response.json();
  if(result.status===401)fail(401,'Masuk sebagai admin untuk melanjutkan.');
  if(result.status===404)fail(404,'Kartu tidak tersedia.');
  return result;
}
const limits=new Map();
function fail(status,message){throw Object.assign(new Error(message),{status})}
function limit(key,max,seconds){
  const now=Date.now();
  if(limits.size>1000)for(const [k,v] of limits)if(v.until<now)limits.delete(k);
  let group=limits.get(key);
  if(!group||group.until<now)limits.set(key,group={count:0,until:now+seconds*1000});
  if(++group.count>max){
    const wait=Math.max(1,Math.ceil((group.until-now)/1000));
    throw Object.assign(new Error('Terlalu banyak permintaan. Coba lagi dalam '+wait+' detik.'),{status:429,wait});
  }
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
function present(row){
  const url='/api/dreams?photo='+row.id;
  return {...row,photo:row.photo?url:'',full:row.photo?url+'&size=full':''};
}
async function submit(data,res){
  const author=check(data.author,32),school=check(data.school,42,false),message=check(data.message,250);
  if(![data.color,data.sticker].every(x=>Number.isInteger(x)&&x>=0&&x<6))fail(400,'Pilih warna dan stiker yang tersedia.');
  const pic=await encode(data.photo);
  const id=randomUUID();
  await store('post',{id,author,school,message,color:data.color,sticker:data.sticker,
    small:pic?.[0].toString('base64'),full:pic?.[1].toString('base64')});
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
  const sid=valid(cookies.dreamAdmin)?hash(cookies.dreamAdmin):null;
  const address=hash(req.headers['x-real-ip']||req.socket?.remoteAddress||'');
  if(req.method==='GET'&&q.has('denah')){
    const {open}=await store('denah',{sid,admin:q.has('admin')});
    if(q.get('denah')!=='script')return res.json({open});
    if(!open)return res.status(403).json({open:false});
    const script=await readFile(new URL('../stand3d.js',import.meta.url));
    res.setHeader('Content-Type','text/javascript; charset=utf-8');
    return res.end(script);
  }
  if(req.method==='GET'&&q.has('photo')){
    const id=q.get('photo');
    if(!validId(id))fail(404,'Foto tidak tersedia.');
    const large=q.get('size')==='full';
    // Photos cannot be edited in place. Recheck visibility before any cache reuse.
    const etag='"'+id+(large?'-full':'-small')+'"';
    if(!sid && req.headers['if-none-match']===etag){
      const {visible}=await store('photoVisible',{id});
      if(!visible)fail(404,'Foto tidak tersedia.');
      res.setHeader('Cache-Control','private, no-cache, must-revalidate');
      res.setHeader('ETag',etag);
      return res.status(304).end();
    }
    const {photo}=await store('photo',{id,sid,large});
    if(!sid){
      res.setHeader('Cache-Control','private, no-cache, must-revalidate');
      res.setHeader('ETag',etag);
    }
    res.setHeader('Content-Type','image/webp');
    return res.end(Buffer.from(photo,'base64'));
  }
  if(req.method==='POST'){
    if(!/^application\/json(;|$)/i.test(req.headers['content-type']||'')||req.headers['sec-fetch-site']==='cross-site')fail(403,'Permintaan tidak diizinkan.');
    if(Number(req.headers['content-length'])>170000)fail(413,'Kiriman terlalu besar.');
  }
  const b=req.method==='POST'?req.body:{};
  if(!b||typeof b!=='object'||Array.isArray(b))fail(400,'Kiriman tidak valid.');
  const {action,id}=b;
  if(action==='setDenah'){
    if(typeof b.open!=='boolean')fail(400,'Status denah tidak valid.');
    await store('setDenah',{sid,open:b.open});
    return res.json({open:b.open});
  }
  if(action==='login'){
    limit('login'+address,8,300);
    const {salt,verifier}=JSON.parse(process.env.DREAM_ADMIN_AUTH);
    const pw=typeof b.password==='string'&&b.password.length<=128?b.password:'';
    if(!timingSafeEqual(await derive(pw,salt,64),Buffer.from(verifier,'hex')))fail(401,'Sandi admin salah.');
    const key=token();
    await store('login',{newSid:hash(key)});
    cookie('dreamAdmin',key,28800);
    return res.json({ok:true});
  }
  if(action==='logout'){
    if(sid)await store('logout',{sid});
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
    if(admin){
      const {rows}=await store('list',{admin,sid,device:user});
      return res.json({rows:rows.map(present)});
    }
    const school=q.get('school')||'';
    const cursor=q.get('after');
    const args={school,device:user};
    if([...school].length>42)fail(400,'Kampus tidak valid.');
    if(cursor){
      const [time,key,...extra]=cursor.split('~');
      if(extra.length||!validId(key)||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(time)||!Number.isFinite(Date.parse(time)))
        fail(400,'Halaman tidak valid.');
      args.afterTime=time;
      args.afterId=key;
    }
    const {rows,more}=await store('page',args);
    const last=rows.at(-1);
    return res.json({rows:rows.map(present),next:more&&last?last.created_at+'~'+last.id:null});
  }
  if(action==='post'){
    limit('posts'+user,6,60);
    limit('all'+address,90,60);
    return submit(b,res);
  }
  if(!validId(id))fail(400,'Kartu tidak valid.');
  if(action==='like'){
    limit('like'+user,65,60);
    if(typeof b.want!=='boolean')fail(400,'Dukungan tidak valid.');
    await store('like',{id,want:b.want,device:user});
  }else if(['hide','show','delete'].includes(action)){
    await store(action,{id,sid});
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
    if(status===429 && error.wait)res.setHeader('Retry-After',String(error.wait));
    if(status===503)console.error('Dream API',error.constructor?.name || error.name,error.code||'storage');
    return res.status(status).json({error:status===503?'Wall of Dream belum bisa diakses. Coba lagi sebentar.':error.message});
  }
}
