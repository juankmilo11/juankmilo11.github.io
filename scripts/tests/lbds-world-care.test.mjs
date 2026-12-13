import test from 'node:test';
import assert from 'node:assert/strict';
import {colombiaLighting} from '../../pages/sura/day-night.js';
import {skyTraffic} from '../../pages/sura/atmosphere.js';
import {createWildlife,updateWildlife} from '../../pages/sura/world-life.js';
import {blocked,clearSegment} from '../../pages/sura/navigation.js';

test('day/night follows Colombia independently of the device timezone, with continuous dawn/dusk',()=>{
 assert.equal(colombiaLighting(new Date('2026-12-13T05:00:00Z')).hour,0);
 assert.equal(colombiaLighting(new Date('2026-12-13T17:00:00Z')).darkness,0);
 assert.equal(colombiaLighting(new Date('2026-12-14T03:00:00Z')).phase,'night');
 for(const hour of[5.25,7,17.4,19]){const instant=new Date(Date.UTC(2026,11,13,Math.floor(hour)+5,Math.round(hour%1*60)));const before=colombiaLighting(new Date(+instant-1000)),after=colombiaLighting(new Date(+instant+1000));assert.ok(Math.abs(before.darkness-after.darkness)<.001);}
});

test('a pigeon flees feet or a faster ride, flies briefly, and lands on validated clear ground',()=>{
 for(const riding of[false,true]){const bird=createWildlife(blocked).find(a=>a.species==='bird'),origin={x:bird.x,y:bird.y};const threat={x:bird.x-5,y:bird.y,riding};updateWildlife([bird],.033,blocked,clearSegment,threat);assert.ok(bird.flight,'a close player must trigger a short flight');for(let i=0;i<20;i++)updateWildlife([bird],.033,blocked,clearSegment,null);assert.ok(bird.lift>5);for(let i=0;i<60;i++)updateWildlife([bird],.033,blocked,clearSegment,null);assert.equal(bird.flight,null);assert.equal(blocked(bird.x,bird.y),false);assert.ok(Math.hypot(bird.x-origin.x,bird.y-origin.y)>50);assert.equal(bird.lift,0);}
});

test('sky traffic is bounded and stable per frame, with varied directions and all three aircraft',()=>{
 const directions=new Set(),types=new Set();for(let t=0;t<1500;t+=3){const flights=skyTraffic(t,1024,700);assert.ok(flights.length<=3);assert.deepEqual(flights,skyTraffic(t,1024,700));for(const f of flights){directions.add(f.direction);types.add(f.kind);assert.ok(Number.isFinite(f.x)&&Number.isFinite(f.y));assert.ok(f.x>-200&&f.x<1224);assert.ok(f.y>-500&&f.y<1200);}}
 assert.ok(directions.size>=6);assert.deepEqual([...types].sort(),['airliner','helicopter','propeller']);
});
