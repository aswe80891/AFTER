import './puzzles.js';
import './engine.js';
import {advance} from './world.mjs';
const G=(globalThis as any).Game;
const url=Deno.env.get('SUPABASE_URL')!;
const secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default;
const publicKey=Deno.env.get('SUPABASE_ANON_KEY') || JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}').default;
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const restHeaders=()=>({'apikey':secret,...(secret.startsWith('eyJ')?{Authorization:'Bearer '+secret}:{}),'Content-Type':'application/json'});
const table=()=>url+'/rest/v1/after_world?id=eq.1';
function safe(v:any,depth=0){if(depth>25)throw Error('요청 구조 오류');if(v&&typeof v==='object')for(const k of Object.keys(v)){if(['__proto__','prototype','constructor'].includes(k))throw Error('허용되지 않는 요청 키');safe(v[k],depth+1);}}
Deno.serve(async(req)=>{
  if(req.method!=='POST')return json({error:'Method not allowed'},405);
  if(!secret||!publicKey)return json({error:'서버 설정 오류'},503);
  try{
    const auth=req.headers.get('Authorization')||'';
    if(!auth.startsWith('Bearer '))return json({error:'로그인이 필요합니다.'},401);
    const userRes=await fetch(url+'/auth/v1/user',{headers:{apikey:publicKey,Authorization:auth}});
    if(!userRes.ok)return json({error:'로그인이 만료되었습니다.'},401);
    const user=await userRes.json();if(!user.id||user.is_anonymous||!user.email_confirmed_at)return json({error:'이메일 인증을 완료하세요.'},403);
    const raw=await req.text();if(raw.length>500000)return json({error:'요청 크기 초과'},413);
    const {action,data={}}=JSON.parse(raw);safe(data);if(typeof action!=='string')return json({error:'잘못된 행동'},400);
    for(let attempt=0;attempt<5;attempt++){
      const read=await fetch(table()+'&select=revision,payload',{headers:restHeaders()});
      if(!read.ok)return json({error:'저장소 연결 실패. 기존 데이터는 변경하지 않았습니다.'},503);
      const [row]=await read.json();if(!row)return json({error:'저장소 초기화 필요'},503);
      const payload=row.payload??{state:G.fresh(),accounts:{}};
      let result;try{result=advance(G,payload,user.id,action,data,()=>crypto.randomUUID());}catch(e){return json({error:e instanceof Error?e.message:'행동 실패'},400);}
      if(!result.changed)return json(result.view);
      const updated=await fetch(table()+'&revision=eq.'+row.revision,{method:'PATCH',headers:{...restHeaders(),Prefer:'return=representation'},body:JSON.stringify({payload,revision:row.revision+1,previous_payload:row.payload,updated_at:new Date().toISOString()})});
      if(!updated.ok)return json({error:'저장 확인 실패. 다시 접속하여 상태를 확인하세요.'},503);
      if((await updated.json()).length===1)return json(result.view);
    }
    return json({error:'다른 행동이 동시에 저장되었습니다. 다시 시도하세요.'},409);
  }catch(e){return json({error:'서버 요청 처리 실패. 다시 접속하여 상태를 확인하세요.'},503);}
});
