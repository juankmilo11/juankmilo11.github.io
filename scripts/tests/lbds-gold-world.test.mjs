import test from 'node:test';
import assert from 'node:assert/strict';
import {createAmbientLife,AMBIENT_LIMITS} from '../../pages/sura/ambient-life.js';
import {createSkyCollisions,skyTraffic} from '../../pages/sura/atmosphere.js';
import {DAILY_ROUTES,PERSONAL_CHEST,dailyMissions,deliveryTargets} from '../../pages/sura/rewards.js';
import {GOLD_DAILY_TARGETS} from '../../projects/services-api/worker/gold.js';
import {findPath,SPAWN,blocked,riverX} from '../../pages/sura/navigation.js';
import {homeBlocked} from '../../pages/sura/home-room.js';
import {ROOM} from '../../pages/sura/rooms.js';

test('daily food stops and the private chest are reachable; client/server targets agree',()=>{
 assert.deepEqual(dailyMissions(null),[]);assert.deepEqual(deliveryTargets(null),[]);
 for(const [id,route] of Object.entries(DAILY_ROUTES)){
  assert.deepEqual(route.targets.map(t=>t.id),GOLD_DAILY_TARGETS[id]);
  for(const t of route.targets){assert.equal(blocked(t.x,t.y),false,t.id);assert.ok(findPath(SPAWN,t).length,t.id);}
 }
 assert.equal(homeBlocked(PERSONAL_CHEST.approach.x,PERSONAL_CHEST.approach.y),false);
 assert.ok(findPath(ROOM.spawn,PERSONAL_CHEST.approach,homeBlocked,ROOM).length);
 const state={enabled:true,missions:[{id:'animals',delivered:GOLD_DAILY_TARGETS.animals,done:true},{id:'people',delivered:['plaza'],done:false}]};
 assert.deepEqual(dailyMissions(state).map(m=>[m.id,m.value,m.done]),[['daily-animals',3,true],['daily-people',1,false]]);
 assert.deepEqual(deliveryTargets(state).map(t=>t.id),['crossroads','south']);
});

test('decorative groups stay on clear paths with bounded populations and long pauses',()=>{
 let seed=19;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 let paths=0;const life=createAmbientLife({routeBetween:(a,b)=>{paths++;return findPath(a,b);},riverAt:riverX,random});
 let sawPeople=false,sawFish=false,lastGroupEnd=null,hadPeople=false;
 for(let i=0;i<18000;i++){
  life.update(.1);const {people,fish}=life.snapshot();
  assert.ok(people.length<=AMBIENT_LIMITS.people);assert.ok(fish.length<=AMBIENT_LIMITS.fish);
  if(people.length){sawPeople=true;if(!hadPeople&&lastGroupEnd!==null)assert.ok(i*.1-lastGroupEnd>=AMBIENT_LIMITS.minWalkPause);}
  if(hadPeople&&!people.length)lastGroupEnd=i*.1;hadPeople=!!people.length;
  for(const p of people){assert.equal(p.decorative,true);assert.equal(blocked(p.x,p.y),false,p.id);}
  for(const f of fish){sawFish=true;assert.ok(f.x>riverX(f.y)+10&&f.x<riverX(f.y)+90);assert.ok(f.opacity>=0&&f.opacity<=.7);}
 }
 assert.ok(sawPeople&&sawFish);assert.ok(paths>3&&paths<30,'one route per occasional group');
});

test('airplane collisions remove both flights once, animate briefly and release all tracked IDs',()=>{
 const c=createSkyCollisions(),flight=(id,x,y=0)=>({id,kind:'airliner',x,y,scale:.8});
 c.update([flight('a',-30),flight('b',30)],0);
 let s=c.update([flight('a',30),flight('b',-30)],.1);
 assert.equal(s.flights.length,0,'swept collision catches opposite fast flights');assert.equal(s.bursts.length,1);
 c.update([flight('a',40),flight('b',-40)],.2);assert.equal(c.snapshot().impacts,1);
 s=c.update([],1);assert.deepEqual(s,{flights:[],bursts:[]});assert.equal(c.snapshot().tracked,0);assert.equal(c.snapshot().removed,0);
 const resized=createSkyCollisions();resized.update([flight('a',-50),flight('b',50)],0);resized.update([flight('a',50),flight('b',-50)],2);assert.equal(resized.snapshot().impacts,0,'suspended frames never invent a collision');
});

test('normal sky routes actually meet occasionally, with bounded memory over hours',()=>{
 for(const [w,h] of [[1024,700],[390,844]]){const c=createSkyCollisions();for(let t=0;t<7200;t+=.1){c.update(skyTraffic(t,w,h),t);const s=c.snapshot();assert.ok(s.tracked<=3&&s.removed<=3&&s.activeBursts<=2);}assert.ok(c.snapshot().impacts>0,w+'px has an occasional airplane collision');}
});
