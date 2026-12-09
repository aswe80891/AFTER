'use strict';
function run25(G){
 const checks=[];function ok(value,label){if(!value)throw Error(label);checks.push(label)}
 function throws(fn,label){let failed=false;try{fn()}catch{failed=true}ok(failed,label)}
 function fresh(){return G.fresh()}
 function create(s,id,name,job='탐사'){G.act(s,id,'create',{name,age:'25',gender:'비공개',job});G.act(s,id,'prologueComplete')}
 const s=fresh();create(s,'a','가람');create(s,'b','나래','의료');create(s,'c','다온');
 let a=s.players.a,b=s.players.b;a.rank='S';a.hp=100;G.act(s,'a','rest');ok(a.hp===100&&G.view(s,'a').me.maxHP===140,'S 등급 비율 HP와 최대 HP 유지');
 a.inj.torso=2;a.hp=45;a.inv.med=2;G.act(s,'a','use',{item:'med'});ok(a.hp===60,'중상 응급 키트 회복 상한');
 a.inj.torso=1;a.hp=70;G.act(s,'a','location',{location:'의료소'});G.act(s,'a','rest');ok(a.inj.torso===0&&a.hp===85,'의료소 경상 치료 후 회복');
 a.inj.torso=1;a.hp=75;G.act(s,'a','location',{location:'space:room-a'});G.act(s,'a','roomRest');ok(a.hp===80,'숙소 휴식 회복 상한');
 G.act(s,'a','spaceInvite',{id:'room-a',to:'b'});G.act(s,'b','location',{location:'space:room-a'});ok(G.view(s,'b').people.find(t=>t.id==='a').location==='space:room-a','초대 인원의 위치 접근 유지');
 const cv=G.view(s,'c');ok(cv.people.find(t=>t.id==='a').location==='비공개 위치'&&!cv.spaces.some(x=>x.id==='room-a'),'외부 사용자에게 숙소 식별자 숨김');
 G.act(s,'a','eventPost',{title:'모임',when:'오늘'});ok(!G.view(s,'c').events.some(x=>String(x.place).includes('room-a')),'공개 모임의 자동 위치 노출 방지');
 a.diag={at:1,value:25,stage:1};G.act(s,'b','location',{location:'중앙 광장'});ok(G.view(s,'b').people.find(t=>t.id==='a').diag===null,'다른 장소의 의료인에게 진단 정보 비공개');
 G.act(s,'b','location',{location:'space:room-a'});ok(G.view(s,'b').people.find(t=>t.id==='a').diag?.value===25,'같은 장소 의료인은 진단 정보 확인');
 G.act(s,'a','partyCreate',{area:0});G.act(s,'b','partyJoin',{party:a.party});G.act(s,'a','ready');G.act(s,'b','ready');G.act(s,'a','start');
 a.hp=70;a.inj.torso=1;G.act(s,'b','ability');ok(a.hp===80,'파티 응급 치료 상한');
 G.act(s,'a','return');let p=s.parties[a.party];ok(p.run.proposal.kind==='return','귀환 동의 생성');
 throws(()=>G.act(s,'b','vote',{yes:'false'}),'문자열 동의 거부');ok(!!p.run.proposal,'유효하지 않은 동의가 요청을 변경하지 않음');
 G.act(s,'b','vote',{yes:false});ok(!p.run.proposal&&!!a.party,'귀환 거절 시 탐사 유지');
 G.act(s,'a','return');G.act(s,'b','vote',{yes:true});ok(!a.party&&!b.party,'모두 동의 후 정상 귀환');
 G.act(s,'a','location',{location:'space:room-a'});G.act(s,'b','location',{location:'space:room-a'});G.act(s,'a','delete',{confirm:true,name:a.name});ok(b.location==='중앙 광장','숙소 삭제 시 방문객 정상 복귀');
 for(let i=0;i<80;i++){let t=fresh();create(t,'u'+i,'테스트');const d=G.view(t,'u'+i).me.daily;if(d.list.length!==3||new Set(d.list.map(q=>q.k)).size!==3)throw Error('일일 임무 중복');d.list[0].have=1;ok(G.view(t,'u'+i).me.daily.list[0].have===1,'일일 임무 진행 보존 '+i)}
 return checks;
}
if(typeof module!=='undefined'){module.exports=run25;if(require.main===module){const result=run25(require('./engine'));console.log('PASS v0.25: '+result.length+' regression checks')}}
