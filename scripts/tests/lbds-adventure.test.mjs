import test from 'node:test';import assert from 'node:assert/strict';
import {findPath,blocked,doorOf,SPAWN,WORLD,riverX} from '../../pages/sura/navigation.js';import {buildings} from '../../pages/sura/data.js';import {roomBlocked,ROOM} from '../../pages/sura/rooms.js';
import {createResidents,conversations} from '../../pages/sura/dialogues.js';
test('all ten destinations are reachable from the plaza without crossing obstacles',()=>{for(const b of buildings){const path=findPath(SPAWN,doorOf(b));assert.ok(path.length,b.id+' must be reachable');assert.ok(path.every(p=>!blocked(p.x,p.y)),b.id+' path remains on walkable ground');}});
test('the river can only be crossed on bridges',()=>{assert.equal(blocked(riverX(270)+45,270),true);for(const y of [417,571.5,990])assert.equal(blocked(riverX(y)+45,y),false);});
test('rooms lead from the entrance to the service counter',()=>{const path=findPath(ROOM.spawn,{x:320,y:248},roomBlocked,ROOM);assert.ok(path.length);assert.ok(path.every(p=>!roomBlocked(p.x,p.y)));assert.equal(roomBlocked(320,170),true);});
test('unreachable targets never generate a route through walls',()=>{assert.deepEqual(findPath(SPAWN,{x:buildings[0].x+40,y:buildings[0].y+50}),[]);});

test('expanded map keeps separate building footprints and walkable doors',()=>{assert.deepEqual(WORLD,{width:1440,height:1080});for(const a of buildings){assert.equal(blocked(doorOf(a).x,doorOf(a).y),false,a.id);for(const b of buildings){if(a===b)continue;assert.ok(a.x+a.w+15<b.x||b.x+b.w+15<a.x||a.y+a.h+15<b.y||b.y+b.h+15<a.y,`${a.id} and ${b.id} need a gap`);}}});

test('outdoor residents can be reached without crossing obstacles',()=>{for(const npc of createResidents()){assert.equal(blocked(npc.x,npc.y),false,npc.alias+' is on walkable ground');assert.ok(findPath(SPAWN,npc).length,npc.alias+' is reachable');}});
test('every staffed destination has a short conversation and no invented record lookup',()=>{for(const b of buildings.filter(b=>b.id!=='home')){assert.ok(conversations[b.id].options.length>0,b.id);assert.ok(conversations[b.id].options.length<=2,b.id);}const medicine=conversations.pharmacy.options;assert.equal(medicine.length,1);assert.equal(medicine[0].demo,true);});
