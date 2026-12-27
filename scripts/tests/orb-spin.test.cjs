const test=require('node:test'),assert=require('node:assert/strict'),spin=require('../../shared/orb-spin.js');
test('angular orientation stays normalized through long motion and bad frame times',()=>{const s=spin.create();for(let i=0;i<10000;i++)spin.step(s,{x:i,y:Math.sin(i)*20,r:40,vx:80,mass:1},i%3?1/30:Infinity);assert.ok(Math.abs(Math.hypot(...s.q)-1)<1e-10);assert.ok(s.q.every(Number.isFinite));});
test('drag creates three-axis rotation and released spin has inertia; heavy cores turn less',()=>{const a=spin.create(),b=spin.create();a.grabX=b.grabX=.7;a.grabY=b.grabY=.3;for(const s of[a,b])spin.step(s,{x:0,y:0,r:40},0);spin.step(a,{x:4,y:3,r:40,mass:1,held:true},.02);spin.step(b,{x:4,y:3,r:40,mass:40,held:true},.02);assert.ok(a.w.every(v=>Math.abs(v)>.1));assert.ok(Math.hypot(...a.w)>Math.hypot(...b.w));const before=[...a.q];spin.step(a,{x:4,y:3,r:40,mass:1},.02);assert.notDeepEqual(a.q,before);assert.ok(Math.hypot(...a.w)>1);});
test('off-axis impacts transfer bounded angular motion and reduced motion freezes orientation',()=>{const s=spin.create();spin.impact(s,{vx:300,vy:200,r:30,mass:1},{x:1,y:0});assert.ok(s.w[2]<-.5);for(let i=0;i<100;i++)spin.impact(s,{vx:10000,vy:10000,r:1},{x:1,y:0});assert.ok(Math.hypot(...s.w)<=5.000001);const before=JSON.stringify(s.q);spin.step(s,{x:100,y:0,r:30,held:true},.04,true);assert.equal(JSON.stringify(s.q),before);});
test('a short native drag retains its impulse even when release precedes the next rendered frame',()=>{const s=spin.create();s.grabX=.5;spin.drag(s,12,8,.016,40,1);const impulse=Math.hypot(...s.w);spin.step(s,{x:12,y:8,r:40,held:false},.03);assert.ok(Math.hypot(...s.w)>.95*impulse);assert.notDeepEqual(s.q,[0,0,0,1]);});
test('a head-on impact introduces no artificial torque without tangential slip',()=>{const s=spin.create(),before=[...s.w];spin.impact(s,{vx:300,vy:0,r:40,mass:1},{x:1,y:0});assert.deepEqual(s.w,before);});

test('pulling down the right-hand side turns clockwise in world coordinates',()=>{const s=spin.create();s.grabX=.8;spin.drag(s,0,5,.02,40,1);assert.ok(s.w[2]<0);});
test('right rotation responds to gesture speed, has finite inertia and settles within seconds',()=>{
 const slow=spin.create(),fast=spin.create();
 for(let i=0;i<8;i++){spin.rotate(slow,1,1,.03,40);spin.rotate(fast,7,5,.03,40);}
 assert.ok(Math.hypot(...fast.w)>Math.hypot(...slow.w)*2);
 const initial=Math.hypot(...fast.w),q=[...fast.q];
 for(let i=0;i<30;i++)spin.step(fast,{x:100,y:100,r:40},1/30);
 assert.notDeepEqual(fast.q,q);assert.ok(Math.hypot(...fast.w)<initial*.4);assert.ok(fast.manual);
 for(let i=0;i<180;i++)spin.step(fast,{x:100,y:100,r:40},1/30);
 assert.equal(fast.manual,false);assert.ok(Math.hypot(...fast.w)<.1);
});

test('orbital translation does not spin the texture like a dragged body; satellites retain individual rotation',()=>{const a=spin.create(0),b=spin.create(4);for(let i=0;i<900;i++)for(const s of[a,b])spin.step(s,{x:i*100,y:-i*60,vx:6000,vy:-3600,r:25,orbital:true},1/60);assert.ok(Math.hypot(...a.w)<.15&&Math.hypot(...b.w)<.15);assert.ok(b.w[1]>a.w[1]+.01);assert.notDeepEqual(a.q,b.q);});
