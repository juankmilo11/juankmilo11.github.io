const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const load=name=>import(pathToFileURL(path.join(__dirname,'../../shared/'+name)).href);
test('camera-dependent durations preserve world speed on narrow and wide screens',async()=>{
 const {planForDistances,CRUISE_SPEED}=await load('park-timeline.js');
 for(const span of[20,40,70]){
  const distances=Object.fromEntries(Object.keys(CRUISE_SPEED).map(k=>[k,span*(k==='plane'?6:1)])),plan=planForDistances(distances);
  for(const e of plan){if(['smoke','pigeon','cat'].includes(e.kind))continue;assert.ok(Math.abs(distances[e.kind]/e.duration-CRUISE_SPEED[e.kind])<1e-10,e.kind);}
 }
});
test('resizing preserves each activity, its progress and the quiet gaps across cycles',async()=>{
 const {planForDistances,activityAt,retimeActivity,planLength,ACTIVITIES}=await load('park-timeline.js'),make=span=>planForDistances(Object.fromEntries(ACTIVITIES.map(e=>[e.kind,span]))),wide=make(45),phone=make(18);
 for(let t=0;t<planLength(wide)*2;t+=.017){const a=activityAt(t,wide),next=retimeActivity(t,wide,phone),b=activityAt(next,phone);assert.equal(a?.kind,b?.kind);if(a){assert.equal(a.cycle,b.cycle);assert.ok(Math.abs(a.u-b.u)<1e-10);}assert.ok(Math.abs(retimeActivity(next,phone,wide)-t)<1e-8);}
});
test('every textile panel has an individual deterministic design and a varied palette',async()=>{
 const {curtainDesign,CURTAIN_COLUMNS,CURTAIN_ROWS}=await load('curtain-atlas.js'),designs=Array.from({length:CURTAIN_COLUMNS*CURTAIN_ROWS},(_,i)=>curtainDesign(i));
 assert.equal(new Set(designs.map(d=>JSON.stringify(d))).size,288);assert.equal(new Set(designs.map(d=>d.style)).size,8);assert.equal(new Set(designs.map(d=>d.hue)).size,288);assert.deepEqual(curtainDesign(37),curtainDesign(37));assert.ok(designs.every(d=>d.saturation>=18&&d.saturation<43&&d.lightness>=37&&d.lightness<70));
});
