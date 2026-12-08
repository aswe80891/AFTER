'use strict';const assert=require('node:assert/strict'),P=require('./puzzles');
function solve(p,act){let f=p.f,n=p.ids.length,own=P.view(p,p.ids[0]).owners,go=(r,op,d={})=>act(p.ids[own[r]],'puzzleSet',{op,...d}),sub=r=>act(p.ids[own[r]],'puzzleSubmit',{});
if(p.type==='power'){for(let lane of [0,1]){let l=f.lanes[lane],bend=l.slice(0,5).filter(t=>t.mask).length-1;for(let i=0;i<10;i++){let target=i<5?(i<bend?10:i===bend?12:0):(i-5===bend?3:i-5>bend?10:0);if(target){let t=0;while(l[i].mask!==target&&t++<4)go(0,'rotate',{lane,tile:i});assert.equal(l[i].mask,target);}}}go(1,'output',{value:60});go(3,'cool');go(2,'load',{index:0});go(2,'load',{index:1});sub(2);}
else if(p.type==='drone'){go(2,'gate');go(1,'ping',{x:f.target[0],y:f.target[1]});const dirs=[[0,-1],[1,0],[0,1],[-1,0]];function travel(goal){let q=[[f.pos,[]]],seen=new Set([f.pos.join()]),path;while(q.length){let [a,ds]=q.shift();if(a.join()===goal.join()){path=ds;break;}for(let i=0;i<4;i++){let b=[a[0]+dirs[i][0],a[1]+dirs[i][1]];if(f.grid[b[1]]?.[b[0]]&&f.grid[b[1]][b[0]]!=='#'&&!seen.has(b.join())){seen.add(b.join());q.push([b,[...ds,i]]);}}}assert(path);for(let dir of path)go(0,'move',{dir});}travel(f.target);travel(f.start);assert(f.energy>0);sub(0);}
else if(p.type==='observe'){for(let i=0;i<6;i++)if(f.before[i]!==f.after[i])go(0,'select',{index:i});sub(0);}
else if(p.type==='isolate'){go(0,'select',{index:0});go(0,'select',{index:1});sub(0);}
else if(p.type==='wire'){for(let j=0;j<6;j++)act(p.ids[j%n],'puzzleSet',{op:'connect',from:j,to:f.order.indexOf(j)});sub(0);}
else if(p.type==='pressure'){go(0,'vent',{value:80});go(1,'cooling',{value:85});for(let i=0;i<12&&f.stable<3;i++)go(0,'step');assert(f.stable>=3);sub(0);}
else if(p.type==='frequency'){for(let j=0;j<4;j++)go(j,'tune',{index:j,value:f.target[j]});sub(0);}
else if(p.type==='laser'){let real=Date.now,now=real();try{Date.now=()=>now;for(let i=0;i<6;i++){let row=[1,3,5].indexOf(f.pos[1]-1);if(row>=0){while(P.laserPhase(f)[row]==='on')now+=100;}go(0,'move',{dir:0});now+=100;}sub(0);}finally{Date.now=real;}}
else if(p.type==='memory'){let real=Date.now,now=real();try{Date.now=()=>now;go(0,'start');now+=f.sequence.length*900+20;for(let j of f.sequence)act(p.ids[j%n],'puzzleSet',{op:'key',index:j});sub(0);}finally{Date.now=real;}}
assert.equal(p.status,'success');}
module.exports=solve;
