'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const PORT=Number(process.env.PORT)||8080;
const base=process.env.SUPABASE_URL||'https://hixkdngmgcjkpupwzlev.supabase.co';
const key=process.env.SUPABASE_PUBLISHABLE_KEY;
const staticFiles={'/':'index.html','/index.html':'index.html','/puzzles.js':'puzzles.js','/engine.js':'engine.js','/client.js':'client.js'};
function json(res,code,body){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body));}
async function body(req){let raw='';for await(const ch of req){raw+=ch;if(raw.length>500000)throw Error('요청 크기 초과');}return JSON.parse(raw||'{}');}
async function proxy(url,opts){return fetch(url,{...opts,signal:AbortSignal.timeout(25000)});}
const server=http.createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost');try{
 if(u.pathname.startsWith('/api/')){
  if(!key)return json(res,503,{error:'온라인 저장 서버 설정이 완료되지 않았습니다. 체험판 저장 데이터는 안전하게 보관하세요.'});
  const h={'apikey':key,'Content-Type':'application/json'};
  if(u.pathname==='/api/auth'&&req.method==='POST'){
   const b=await body(req);let endpoint,payload;
   if(b.mode==='login'||b.mode==='signup'){
    if(typeof b.email!=='string'||typeof b.password!=='string'||b.email.length>254||b.password.length>256)return json(res,400,{error:'이메일 또는 비밀번호를 확인하세요.'});
    endpoint=b.mode==='signup'?'/auth/v1/signup':'/auth/v1/token?grant_type=password';payload={email:b.email.trim(),password:b.password};
   }else if(b.mode==='refresh'&&typeof b.refresh_token==='string'){endpoint='/auth/v1/token?grant_type=refresh_token';payload={refresh_token:b.refresh_token};}else return json(res,400,{error:'잘못된 인증 요청'});
   const r=await proxy(base+endpoint,{method:'POST',headers:h,body:JSON.stringify(payload)});const j=await r.json();if(!r.ok)return json(res,r.status,{error:b.mode==='refresh'?'로그인이 만료되었습니다.':(j.msg||j.message||'로그인 또는 가입에 실패했습니다.')});
   return json(res,200,{access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at,confirmation_required:!j.access_token});
  }
  if(u.pathname==='/api/logout'&&req.method==='POST'){
   if(!req.headers.authorization)return json(res,401,{error:'로그인이 필요합니다.'});
   const r=await proxy(base+'/auth/v1/logout?scope=local',{method:'POST',headers:{...h,Authorization:req.headers.authorization}});return json(res,r.ok?200:r.status,r.ok?{ok:true}:{error:'로그아웃 확인 실패'});
  }
  if((u.pathname==='/api/view'&&req.method==='GET')||(u.pathname==='/api/action'&&req.method==='POST')){
   if(!req.headers.authorization)return json(res,401,{error:'로그인이 필요합니다.'});
   const b=u.pathname==='/api/view'?{action:'view'}:await body(req);
   const r=await proxy(base+'/functions/v1/after-game',{method:'POST',headers:{...h,Authorization:req.headers.authorization},body:JSON.stringify(b)});return json(res,r.status,await r.json());
  }
  return json(res,404,{error:'경로가 없습니다.'});
 }
 const file=staticFiles[u.pathname];if(!file||req.method!=='GET'){res.writeHead(404);return res.end('Not found');}
 res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});fs.createReadStream(path.join(__dirname,file)).pipe(res);
 }catch(e){json(res,503,{error:'서버 요청을 완료하지 못했습니다. 저장 상태를 확인한 뒤 재시도하세요.'});}});
server.listen(PORT,'0.0.0.0',()=>console.log('AFTER 온라인 서버 '+PORT));
