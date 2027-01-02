// Only an authenticated production workload may exchange a token.
// No visitor or admin credentials are sent to this function.
import {createRemoteJWKSet, jwtVerify, decodeJwt} from 'npm:jose@6.1.3';

const team='tvk-ominfo';
const issuers=['https://oidc.vercel.com/'+team, 'https://oidc.vercel.com'];
const resolvers=issuers.map(issuer=>createRemoteJWKSet(new URL(issuer+'/.well-known/jwks')));
const hex=(bytes:Uint8Array)=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
const reject=()=>new Response(null,{status:401});

Deno.serve(async req=>{
  if(req.method!=='POST')return reject();
  const auth=req.headers.get('authorization');
  if(!auth?.startsWith('Bearer ')||auth.length>8192)return reject();
  try{
    const {payload}=await jwtVerify(auth.slice(7),async (header,jwt)=>{
      // Select from fixed Vercel discovery URLs only. Verify issuer and signature together.
      const i=issuers.indexOf(decodeJwt(auth.slice(7)).iss??'');
      if(i===-1)throw Error('issuer');
      return resolvers[i](header,jwt);
    },{
      algorithms:['RS256'],issuer:issuers,audience:'https://vercel.com/'+team,
      subject:'owner:'+team+':project:campexsmansa:environment:production',requiredClaims:['exp','iat']
    });
    if(payload.owner_id!=='team_Kgezx8TW3DixDCYoPXTK1Zlw'||
       payload.project_id!=='prj_52X4Ovl1e0GJEdlEwks1NepJehRW'||payload.environment!=='production')return reject();
  }catch{return reject()}
  const key=hex(crypto.getRandomValues(new Uint8Array(32)));
  const digest_hex=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))));
  const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const response=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/campex_issue_key',{
    method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},
    body:JSON.stringify({digest_hex}),redirect:'error'
  });
  if(!response.ok)return new Response(null,{status:503});
  return Response.json({key},{headers:{'Cache-Control':'private, no-store'}});
});
