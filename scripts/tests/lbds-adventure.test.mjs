import test from 'node:test';import assert from 'node:assert/strict';
import {findPath,blocked,doorOf} from '../../pages/sura/navigation.js';import {buildings} from '../../pages/sura/data.js';import {roomBlocked,ROOM} from '../../pages/sura/rooms.js';
test('all ten destinations are reachable from the plaza without crossing obstacles',()=>{for(const b of buildings){const path=findPath({x:502,y:407},doorOf(b));assert.ok(path.length,b.id+' must be reachable');assert.ok(path.every(p=>!blocked(p.x,p.y)),b.id+' path remains on walkable ground');}});
test('the river can only be crossed on bridges',()=>{assert.equal(blocked(620,180),true);assert.equal(blocked(620,278),false);assert.equal(blocked(620,381),false);assert.equal(blocked(620,660),false);});
test('rooms lead from the entrance to the service counter',()=>{const path=findPath(ROOM.spawn,{x:320,y:248},roomBlocked,ROOM);assert.ok(path.length);assert.ok(path.every(p=>!roomBlocked(p.x,p.y)));assert.equal(roomBlocked(320,170),true);});
test('unreachable targets never generate a route through walls',()=>{assert.deepEqual(findPath({x:502,y:407},{x:500,y:175}),[]);});
