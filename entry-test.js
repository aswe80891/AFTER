'use strict';
const assert=require('node:assert/strict'),G=require('./engine');
const valid={name:'테스트',age:'25',gender:'비공개',job:'탐사'};
const s=G.fresh();assert.deepEqual(Object.keys(s.worlds),['survive']);assert.equal(s.worlds.survive.phase,'survival');
for(const k of ['name','age','gender','job'])for(const v of [undefined,'','   ']){assert.throws(()=>G.act(s,'a','create',{...valid,[k]:v}));assert(!s.players.a);}
for(const d of [{name:'x'.repeat(25)},{age:'x'.repeat(21)},{name:123},{name:'A1'},{name:'가 나'},{name:'홍길동!'},{name:'山田'},{name:'A\n'},{age:'25세'},{age:'2.5'},{age:'-1'},{age:'2e2'},{age:' 25 '},{age:'abc'},{age:'25\n'},{gender:'임의 값'},{job:'없는 직업'}])assert.throws(()=>G.act(s,'a','create',{...valid,...d}));
G.act(s,'a','create',{...valid,name:'테스트',age:'25',world:'day'});assert.equal(s.players.a.name,'테스트');assert.equal(s.players.a.age,'25');assert.equal(s.players.a.world,'survive');assert.throws(()=>G.act(s,'b','create',valid));G.act(s,'b','create',{...valid,name:'다른사람'});assert.equal(G.view(s,'a').people.length,2);
for(const a of ['chapter','chapterUndo'])assert.throws(()=>G.act(s,'a',a,{}));assert.equal(G.view(s,'a').world.phase,'survival');G.act(s,'a','examStart',{kind:'job',job:'기술'});assert(s.players.a.exam);
// Legacy test records: retain players, spaces and history while merging into one survival world.
let old=G.fresh();G.act(old,'old','create',{...valid,name:'기존'});G.act(old,'new','create',{...valid,name:'신규'});let w=old.worlds.survive;let room=w.spaces.find(x=>x.owner==='old');w.spaces=w.spaces.filter(x=>x.owner!=='old');old.worlds.day={id:'day',name:'이전 월드',phase:'daily',host:'old',chat:[{id:'history',at:1,who:'old',text:'기존 기록',channel:'world'}],spaces:[room]};old.players.old.world='day';old.players.old.location='카페';G.migrate(old);assert.deepEqual(Object.keys(old.worlds),['survive']);assert.equal(old.players.old.world,'survive');assert.equal(old.players.old.location,'중앙 광장');assert(old.worlds.survive.spaces.some(x=>x.id===room.id));assert(old.worlds.survive.chat.some(x=>x.id==='history'));G.migrate(old);assert.equal(old.worlds.survive.chat.filter(x=>x.id==='history').length,1);
console.log('Entry validation / single world / legacy migration PASS');

assert.deepEqual(G.view(s,'a').places,['중앙 광장','의료소','연구실','식당','정비소']);assert.throws(()=>G.act(s,'a','location',{location:'창고'}));console.log('Strict name/age and compact RP PASS');

G.act(old,'english','create',{...valid,name:'Alex'});G.act(old,'mixed','create',{...valid,name:'Alex한'});old.players.old.location='창고';old.worlds.survive.chat.push({id:'legacy-rp',at:2,channel:'창고',text:'legacy'});G.migrate(old);assert.equal(old.players.old.location,'중앙 광장');assert.equal(old.worlds.survive.chat.find(x=>x.id==='legacy-rp').channel,'중앙 광장');
