(function(root){'use strict';
const types=['wire','frequency','laser','pressure','memory'];
const info={wire:['전선 연결','단자별 연결 대상을 맞추세요.'],rotate:['회로 회전','각 회로의 방향을 맞추세요.'],frequency:['주파수 조율','목표 파형의 주파수와 진폭을 맞추세요.'],laser:['보안 레이저 통과','안전한 경로를 따라 이동하세요.'],sample:['표본 분석','특이 표본을 골라 분류하세요.'],pressure:['압력·온도 제어','두 수치를 정상 범위에 맞추세요.'],memory:['기억 패턴 복원','관측한 칸을 기억하고 복원하세요.'],medical:['응급처치','가상 환자별 필요한 처치를 선택하세요.'],cargo:['물자 선별','오염 표시가 있는 화물을 격리하세요.'],escape:['격리구역 탈출','안전한 경로를 따라 출구로 이동하세요.']};
const rand=n=>Math.floor(Math.random()*n),shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
// Field operations: state and authority are shared by the offline and server engines.
const fieldTypes=['power','observe','isolate'];
Object.assign(info,{power:['전력망 복구','회로를 회전해 전력을 연결하고 필요한 시설을 가동합니다.'],drone:['원격 드론 탐사','드론을 조종하고 표본을 회수한 뒤 귀환합니다.']});
Object.assign(info,{observe:['이상 현상 관측','두 기록에서 달라진 항목을 모두 선택하세요.'],isolate:['오염 확산 차단','두 개의 격리문을 닫아 모든 보호 구역을 차단하세요.']});
const roleNames={power:['배선','발전기','시설 제어','냉각'],drone:['조종','관제','출입문','예비 배터리']};
const owners=n=>n===1?[0,0,0,0]:n===2?[0,1,1,1]:n===3?[0,1,2,1]:[0,1,2,3];
const D=[[0,-1],[1,0],[0,1],[-1,0]],eq=(a,b)=>a[0]===b[0]&&a[1]===b[1],dist=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
const rot=(m,r)=>((m<<r)|(m>>(4-r)))&15; // N E S W
const loads=[20,40,30];
function powerLane(){let bend=1+rand(3),tiles=Array(10).fill(0);for(let x=0;x<bend;x++)tiles[x]=10;tiles[bend]=12;tiles[5+bend]=3;for(let x=bend+1;x<5;x++)tiles[5+x]=10;return tiles.map(m=>({mask:m?rot(m,rand(4)):0}));}
function laneLive(l){let q=[0],seen=new Set(q);if(!(l[0].mask&8))return false;while(q.length){let i=q.shift(),x=i%5,y=Math.floor(i/5);if(i===9&&(l[i].mask&2))return true;for(let d=0;d<4;d++){let nx=x+D[d][0],ny=y+D[d][1],j=ny*5+nx;if(nx>=0&&nx<5&&ny>=0&&ny<2&&!seen.has(j)&&(l[i].mask&(1<<d))&&(l[j].mask&(1<<((d+2)%4)))){seen.add(j);q.push(j)}}}return false;}
function powerState(f){let live=f.lanes.map(laneLive),draw=f.loads.reduce((a,b,i)=>a+(b&&live[i]?loads[i]:0),0);return {live,draw,over:draw>f.output||(f.output>30&&!f.cool)};}
const droneBase=['#########','#S..#..T#','###.#.#.#','#...G.#.#','#.###.#.#','#.....#.#','#.#######','#.......#','#########'];
function droneGrid(){let g=droneBase.map(r=>r.split(''));if(rand(2))g=g.map(r=>r.reverse());if(rand(2))g.reverse();return g;}
function find(g,t){for(let y=0;y<g.length;y++){let x=g[y].indexOf(t);if(x>=0)return [x,y]}}
function fieldCreate(ids,type){let f;if(type==='observe'){let before=Array.from({length:6},()=>rand(4)),changed=shuffle([0,1,2,3,4,5]).slice(0,3),after=before.map((v,i)=>changed.includes(i)?(v+1+rand(3))%4:v);f={before,after,selected:[]};}if(type==='isolate'){let paths=shuffle([0,1,2,3]);f={edges:[[0,1],[0,2],[1,3],[2,4],[3,5],[4,5]],protected:[3,5],sealed:[],variant:rand(2)};if(f.variant)f.protected=[4,5];}if(type==='power')f={lanes:[powerLane(),powerLane(),powerLane()],loads:[false,false,false],output:30,cool:false};if(type==='drone'){let grid=droneGrid(),start=find(grid,'S'),target=find(grid,'T');f={grid,start,target,pos:start.slice(),gate:false,energy:42,relay:false,carrying:false,visited:[start.join(',')],ping:null,steps:0};}return {version:3,schema:10,id:Date.now().toString(36)+Math.random().toString(36).slice(2),type,ids:ids.slice(),errors:0,status:'active',f,actions:0,log:'장치 연결 완료.'};}
function fieldView(p,id){let i=p.ids.indexOf(id);if(i<0)return null;if(['observe','isolate'].includes(p.type))return {version:3,id:p.id,type:p.type,title:info[p.type][0],hint:info[p.type][1],status:p.status,errors:p.errors,participants:p.ids.length,roleIndex:i,roles:['관측 및 판단'],owners:[0],can:[i===0],field:JSON.parse(JSON.stringify(p.f)),log:p.log};let own=owners(p.ids.length),can=own.map(x=>x===i),f=p.f,data;
if(p.type==='power'){let st=powerState(f);data={lanes:can[0]?f.lanes.map(l=>l.map(t=>t.mask)):null,live:st.live,loads:f.loads.slice(),output:f.output,cool:f.cool,draw:can[1]||can[2]?st.draw:null,over:st.over,costs:can[2]?loads:null};}
if(p.type==='drone'){let grid=f.grid.map((r,y)=>r.map((v,x)=>can[1]||dist([x,y],f.pos)<=1||f.visited.includes(x+','+y)?v:'?'));data={grid,pos:f.pos.slice(),start:f.start.slice(),target:can[1]?f.target.slice():null,gate:f.gate,energy:f.energy,relay:f.relay,carrying:f.carrying,ping:f.ping,steps:f.steps};}
return {version:3,id:p.id,type:p.type,title:info[p.type][0],hint:info[p.type][1],status:p.status,errors:p.errors,participants:p.ids.length,roleIndex:i,roles:roleNames[p.type],owners:own,can,field:data,log:p.log};}
function fieldAction(p,id,a,d){let f=p.f,i=p.ids.indexOf(id),own=owners(p.ids.length);if(i<0||p.status!=='active')throw Error('작업 참가 권한이 없습니다.');let requireRole=r=>{if(own[r]!==i)throw Error('내 담당 장치만 조작할 수 있습니다.');};let num=(v,max)=>{if(!Number.isInteger(v)||v<0||v>=max)throw Error('잘못된 장치 번호입니다.');return v;};let op=d.op;
if(['observe','isolate'].includes(p.type)){requireRole(0);let arr=p.type==='observe'?f.selected:f.sealed,limit=p.type==='observe'?3:2;if(a==='puzzleSet'){if(op!=='select')throw Error('대상을 선택하세요.');let j=num(d.index,6);if(arr.includes(j))arr.splice(arr.indexOf(j),1);else if(arr.length<limit)arr.push(j);else throw Error('선택 한도를 확인하세요.');p.actions++;return;}if(a!=='puzzleSubmit')throw Error('지원하지 않는 조작입니다.');let ok;if(p.type==='observe')ok=arr.length===3&&arr.every(j=>f.before[j]!==f.after[j]);else{let seen=new Set([0]),q=[0];while(q.length){let v=q.shift();f.edges.forEach(([a,b],j)=>{if(arr.includes(j))return;let next=a===v?b:b===v?a:null;if(next!==null&&!seen.has(next)){seen.add(next);q.push(next)}})}ok=arr.length<=2&&f.protected.every(v=>!seen.has(v));}if(ok){p.status='success';p.log='작업 완료.';}else{p.errors++;p.log='조건 불충족. 기록과 연결 경로를 다시 확인하세요.';}return;}
if(a==='puzzleSubmit'){if(p.type==='power'){requireRole(2);let st=powerState(f);if(!f.loads[1]||!(f.loads[0]||f.loads[2])||!st.live[1]||st.over||!f.loads.every((v,j)=>!v||st.live[j])){p.errors++;p.log='출력 또는 회로 이상. 격리문과 조명 또는 환기 장치에 전력을 공급하세요.';return;}p.status='success';return;}if(p.type==='drone'){requireRole(0);if(f.carrying&&eq(f.pos,f.start)){p.status='success';return;}throw Error('표본을 회수해 도킹 지점으로 돌아오세요.');}}
if(a!=='puzzleSet')throw Error('지원하지 않는 조작입니다.');
if(p.type==='power'){
 if(op==='rotate'){requireRole(0);let l=num(d.lane,3),j=num(d.tile,10);if(!f.lanes[l][j].mask)throw Error('빈 슬롯입니다.');f.lanes[l][j].mask=rot(f.lanes[l][j].mask,1);p.log='회로 연결 상태 갱신.';}
 else if(op==='output'){requireRole(1);if(![30,60,80].includes(d.value))throw Error('출력 범위를 확인하세요.');f.output=d.value;p.log='발전기 출력 변경.';}
 else if(op==='load'){requireRole(2);let j=num(d.index,3);f.loads[j]=!f.loads[j];p.log='시설 전력 스위치 변경.';}
 else if(op==='cool'){requireRole(3);f.cool=!f.cool;p.log=f.cool?'냉각 장치 가동.':'냉각 장치 정지.';}else throw Error('잘못된 조작입니다.');
}else if(p.type==='drone'){
 if(op==='move'){requireRole(0);let [dx,dy]=D[num(d.dir,4)],n=[f.pos[0]+dx,f.pos[1]+dy],v=f.grid[n[1]]?.[n[0]];if(!v||v==='#'||(v==='G'&&!f.gate)){p.errors++;p.log='장애물 감지. 관제 정보를 확인하세요.';return;}if(f.energy<1){p.log='배터리가 부족합니다. 작업을 재시작하세요.';return;}f.pos=n;f.energy--;f.steps++;if(!f.visited.includes(n.join(',')))f.visited.push(n.join(','));if(eq(n,f.target))f.carrying=true;p.log=eq(n,f.target)?'표본 확보. 도킹 지점으로 귀환하세요.':'드론 이동 완료.';}
 else if(op==='ping'){requireRole(1);let x=num(d.x,9),y=num(d.y,9);if(f.grid[y][x]==='#')throw Error('통로를 표시하세요.');f.ping=[x,y];p.log='관제 담당이 위치를 표시했습니다.';return;}
 else if(op==='gate'){requireRole(2);if(eq(f.pos,find(f.grid,'G'))&&f.gate)throw Error('드론이 문에 있습니다.');f.gate=!f.gate;p.log=f.gate?'원격 격리문 개방.':'원격 격리문 폐쇄.';}
 else if(op==='relay'){requireRole(3);if(f.relay)throw Error('예비 배터리는 이미 사용했습니다.');f.relay=true;f.energy+=12;p.log='예비 배터리 연결: 12칸 추가 (1회).';}else throw Error('잘못된 조작입니다.');
}
p.actions++;}

// v0.10 interactive instruments. Authoritative state; all commands checked by role.
const activeTypes=['wire','laser','pressure','memory','frequency'];
const palette=['#ef777c','#72b9ed','#e9c65e','#a992e8','#78d6a5','#e6a575'];
const symbols=['△','○','□','◇','＋','★'];
const roleList={wire:['배선 A','배선 B','배선 C','배선 D'],laser:['이동','레이저 A','레이저 B','레이저 C'],pressure:['배출 밸브','냉각','보조 펌프','열원'],memory:['키패드 A','키패드 B','키패드 C','키패드 D'],frequency:['주파수','진폭','위상','필터']};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const validIndex=(v,n)=>{if(!Number.isInteger(v)||v<0||v>=n)throw Error('잘못된 조작입니다.');return v;};
const roleOwners=(n,type)=>type==='wire'||type==='memory'?Array.from({length:n},(_,i)=>i):owners(n);
const laserRows=[1,3,5];
function laserPhase(f,now=Date.now()){return laserRows.map((_,i)=>now<f.disabled[i]?'off':((Math.floor((now-f.epoch+i*1200)/100)%50+50)%50)<25?'on':'off');}
function newCreate(ids,type){let f,n=ids.length;
 if(type==='wire')f={order:shuffle([0,1,2,3,4,5]),links:Array(6).fill(-1)};
 if(type==='laser')f={pos:[2,6],epoch:Date.now(),disabled:[0,0,0],cooldown:[0,0,0],alarms:0,steps:0};
 if(type==='pressure')f={p:84+rand(12),t:110+rand(15),vent:0,cooling:0,pump:false,heater:false,stable:0,steps:0};
 if(type==='memory')f={sequence:Array.from({length:5+Math.max(0,n-2)},()=>rand(9)),start:0,entered:[],round:1};
 if(type==='frequency')f={target:[2+rand(5),25+rand(5)*10,rand(8)*45,rand(5)*20],values:[1,15,0,0]};
 return {version:3,schema:10,id:Date.now().toString(36)+Math.random().toString(36).slice(2),type,ids:ids.slice(),errors:0,status:'active',f,actions:0,log:'장치 준비 완료.'};
}
function newView(p,id){let i=p.ids.indexOf(id);if(i<0)return null;let n=p.ids.length,own=roleOwners(n,p.type),can=own.map(x=>x===i),f=p.f,data={...f};
 if(p.type==='wire')data={order:f.order.slice(),links:f.links.slice(),palette,symbols,available:f.links.map((_,j)=>j%n===i)};
 if(p.type==='laser')data={...f,phase:laserPhase(f),now:Date.now(),rows:laserRows};
 if(p.type==='memory'){let elapsed=f.start?Date.now()-f.start:-1,phase=!f.start?'ready':elapsed<f.sequence.length*900?'show':'input';data={phase,start:f.start,length:f.sequence.length,sequence:phase==='show'?f.sequence.slice():null,entered:f.entered.slice(),round:f.round,now:Date.now(),available:Array.from({length:9},(_,j)=>j%n===i)};}
 if(p.type==='frequency')data={values:f.values.slice(),target:f.target.slice(),matched:f.values.map((v,j)=>v===f.target[j])};
 return {version:3,id:p.id,type:p.type,title:info[p.type][0],hint:info[p.type][1],status:p.status,errors:p.errors,participants:n,roleIndex:i,roles:roleList[p.type].slice(0,own.length),owners:own,can,field:data,log:p.log};}
function newAction(p,id,a,d){let i=p.ids.indexOf(id),n=p.ids.length,f=p.f,own=roleOwners(n,p.type);if(i<0||p.status!=='active')throw Error('작업 참가 권한이 없습니다.');let req=r=>{if(own[r]!==i)throw Error('내 담당 장치만 조작할 수 있습니다.');},op=d.op;
 if(a==='puzzleSubmit'){if(p.type==='wire'&&f.links.every((v,j)=>f.order[v]===j)||p.type==='laser'&&f.pos[1]===0||p.type==='pressure'&&f.stable>=3||p.type==='memory'&&f.entered.length===f.sequence.length||p.type==='frequency'&&f.values.every((v,j)=>v===f.target[j])){p.status='success';return;}throw Error('완료 조건을 먼저 달성하세요.');}
 if(a!=='puzzleSet')throw Error('지원하지 않는 조작입니다.');
 if(p.type==='wire'){if(op!=='connect')throw Error('전선을 선택하세요.');let j=validIndex(d.from,6),k=validIndex(d.to,6);if(j%n!==i)throw Error('내 담당 전선만 연결할 수 있습니다.');if(f.links[j]>=0)return;if(f.order[k]!==j){p.errors++;p.log='단자 불일치. 색과 기호를 확인하세요.';return;}f.links[j]=k;p.log='연결 성공. '+f.links.filter(v=>v>=0).length+'/6';}
 if(p.type==='laser'){if(op==='move'){req(0);let dir=validIndex(d.dir,4),[dx,dy]=D[dir],x=f.pos[0]+dx,y=f.pos[1]+dy;if(x<0||x>4||y<0||y>6)return;let row=laserRows.indexOf(y);if(row>=0&&laserPhase(f)[row]==='on'){f.alarms++;p.errors++;p.log='레이저 감지! 안전지대에서 타이밍을 확인하세요.';return;}f.pos=[x,y];f.steps++;p.log=y===0?'출구 도착. 통과를 확정하세요.':'이동 완료.';}else if(op==='disable'){let j=validIndex(d.index,3);req(j+1);let now=Date.now();if(now<f.cooldown[j])throw Error('차단 장치 재충전 중입니다.');f.disabled[j]=now+3500;f.cooldown[j]=now+8000;p.log='레이저 '+(j+1)+' 임시 차단 (3.5초).';}else throw Error('잘못된 조작입니다.');}
 if(p.type==='pressure'){if(op==='vent'||op==='cooling'){req(op==='vent'?0:1);let v=d.value;if(!Number.isInteger(v)||v<0||v>100||v%5)throw Error('조절 범위를 확인하세요.');f[op]=v;f.stable=0;}else if(op==='pump'||op==='heater'){req(op==='pump'?2:3);f[op]=!f[op];f.stable=0;}else if(op==='step'){let tp=88-.65*f.vent+.15*f.cooling+(f.pump?10:0),tt=120-.65*f.cooling+.15*f.vent+(f.heater?10:0);f.p=Math.round((f.p+tp)/2);f.t=Math.round((f.t+tt)/2);f.steps++;f.stable=f.p>=40&&f.p<=60&&f.t>=65&&f.t<=85?f.stable+1:0;p.log=f.stable?'안정 상태 '+Math.min(3,f.stable)+'/3':'밸브와 냉각을 조절하세요.';}else throw Error('잘못된 조작입니다.');}
 if(p.type==='memory'){if(op==='start'){if(f.start&&Date.now()-f.start<f.sequence.length*900)throw Error('점등 중입니다.');if(f.entered.length===f.sequence.length)return;f.start=Date.now();f.entered=[];p.log='점등되는 순서를 기억하세요.';}else if(op==='key'){let j=validIndex(d.index,9);if(j%n!==i)throw Error('담당 키만 입력할 수 있습니다.');if(!f.start||Date.now()-f.start<f.sequence.length*900)throw Error('점등이 끝난 뒤 입력하세요.');if(f.entered.length===f.sequence.length)return;if(j!==f.sequence[f.entered.length]){p.errors++;f.entered=[];f.start=0;f.round++;p.log='순서 불일치. 다시 점등을 시작하세요.';return;}f.entered.push(j);p.log='입력 '+f.entered.length+'/'+f.sequence.length;}else throw Error('잘못된 조작입니다.');}
 if(p.type==='frequency'){if(op!=='tune')throw Error('다이얼을 조절하세요.');let j=validIndex(d.index,4);req(j);let v=d.value,sets=[Array.from({length:7},(_,k)=>k+1),Array.from({length:6},(_,k)=>15+k*10),Array.from({length:8},(_,k)=>k*45),Array.from({length:5},(_,k)=>k*20)];if(!sets[j].includes(v))throw Error('조절 범위를 확인하세요.');f.values[j]=v;p.log='신호 파형 갱신.';}
 p.actions++;
}

Object.assign(info,{wire:['전선 연결','같은 색과 기호의 단자를 직접 연결하세요.'],laser:['보안 레이저 통과','레이저가 꺼지는 순간 이동해 출구에 도달하세요.'],pressure:['압력·온도 제어','밸브와 냉각을 조절해 정상 상태를 3단계 유지하세요.'],memory:['기억 패턴 복원','차례로 점등되는 키를 기억해 같은 순서로 입력하세요.'],frequency:['신호 복원','주파수·진폭·위상·필터를 조절해 기준 파형과 일치시키세요.']});
for(const k of Object.keys(info))if(![...types,...fieldTypes].includes(k))delete info[k];
function create(ids,type){if(fieldTypes.includes(type))return fieldCreate(ids,type);return newCreate(ids,types.includes(type)?type:'wire');}
function view(p,id){if(!p||p.schema!==10)return null;return fieldTypes.includes(p.type)?fieldView(p,id):newView(p,id);}
function action(p,id,a,d){if(!p||p.schema!==10)throw Error('새 문제를 시작하세요.');return fieldTypes.includes(p.type)?fieldAction(p,id,a,d):newAction(p,id,a,d);}
const api={types,fieldTypes,info,create,view,action,laneLive,powerState,laserPhase};if(typeof module!=='undefined')module.exports=api;else root.Puzzles=api;
})(typeof window!=='undefined'?window:globalThis);
