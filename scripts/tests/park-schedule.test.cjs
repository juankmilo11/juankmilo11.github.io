const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const timeline=import(require('node:url').pathToFileURL(path.join(__dirname,'../../shared/park-timeline.js')).href);

test('the live park has one activity at a time, starts at its edge and never waits three seconds',async()=>{
 const {ACTIVITIES,activityAt,TIMELINE_SECONDS}=await timeline;
 assert.deepEqual(new Set(ACTIVITIES.map(e=>e.kind)),new Set(['family','bicycle','pigeon','car','park-enter','motorcycle','smoke','cat','plane','couple','park-exit','friends']));
 let quiet=0,maxQuiet=0,last=null,starts=0;
 for(let t=0;t<TIMELINE_SECONDS*3;t+=.01){
  const e=activityAt(t);
  if(!e){quiet+=.01;maxQuiet=Math.max(maxQuiet,quiet);last=null;continue;}
  quiet=0;assert.ok(e.u>=0&&e.u<1);assert.ok(e.duration>=11);
  const id=e.cycle+':'+e.index;if(last!==id){starts++;assert.ok(e.age<.011,'Activities begin at the start of their route, never halfway');}last=id;
 }
 assert.ok(maxQuiet<1.01);assert.equal(starts,ACTIVITIES.length*3);
 assert.equal(activityAt(-10),null);assert.equal(activityAt(0),null);
 for(let t=1;t<TIMELINE_SECONDS;t+=.17){const a=activityAt(t),b=activityAt(t+TIMELINE_SECONDS);assert.equal(a?.kind,b?.kind);if(a)assert.ok(Math.abs(a.u-b.u)<1e-11);}
});

test('dawn is monotonic and eases both endpoints; faulty lamps fade independently into daylight',async()=>{
 const {dawnAt,lampAt}=await timeline;assert.equal(dawnAt(-1),0);assert.equal(dawnAt(16),1);assert.equal(dawnAt(100),1);
 let previous=0;for(let t=0;t<=16;t+=.01){const d=dawnAt(t);assert.ok(d>=previous&&d<=1);previous=d;for(let i=0;i<2;i++){const v=lampAt(t,d,i);assert.ok(v>=0&&v<=1);}}
 assert.ok(dawnAt(.01)<1e-7);assert.ok(1-dawnAt(15.99)<1e-7);
 assert.ok(lampAt(2.2,0,0)<lampAt(2.2,0,1)-.15,'A local fault, not a global on/off switch');
 for(let t=0;t<22;t+=.1)assert.equal(lampAt(t,1),0);
 assert.equal(dawnAt(1.2,true),1);
});
