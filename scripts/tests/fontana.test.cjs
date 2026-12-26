const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const model = import(require('node:url').pathToFileURL(path.join(__dirname,'../../shared/fontana-park.js')).href);

test('park actors cross loop boundaries without teleporting inside the frame', async () => {
  const { PARK_ACTORS, actorAt, PARK_PERIOD } = await model;
  for (const actor of PARK_ACTORS) {
    for (const time of [0, .001, 12.5, 39.999, -1]) {
      const first = actorAt(actor, time), next = actorAt(actor, time + PARK_PERIOD);
      assert.equal(first.visible, next.visible);
      assert.ok(Math.abs(first.x - next.x) < 1e-10);
      assert.equal(first.frame, next.frame);
    }
    assert.ok(actor.from < -.05 || actor.from > 1.05);
    assert.ok(actor.to < -.05 || actor.to > 1.05, 'Actors appear/disappear beyond the picture edge');
  }
  assert.deepEqual(PARK_ACTORS.map(actor=>actor.name), ['cyclist','car-ochre','family']);
});

test('road traffic has quiet intervals and cars never overlap the cyclist', async () => {
  const { PARK_ACTORS, actorAt } = await model;
  const traffic = PARK_ACTORS.filter(a=>/^(cyclist|car-)/.test(a.name));
  let quiet = 0;
  for (let time = 0; time < 40; time += .1) {
    const active = traffic.filter(actor => actorAt(actor, time).visible);
    assert.ok(active.length <= 1);
    if (!active.length) quiet += .1;
  }
  assert.ok(quiet >= 7.8);
});

test('responsive cover keeps the reconstructed playground in portrait', async () => {
  const { coverFrame } = await model;
  for (const [width, height] of [[390,844], [320,568], [844,390], [1440,900], [2560,1080]]) {
    const crop = coverFrame(width, height, width / height < .9 ? .405 : .5);
    assert.ok(crop.x > 0 && crop.x <= 1 && crop.y > 0 && crop.y <= 1);
    assert.ok(crop.left >= 0 && crop.left + crop.x <= 1);
    assert.ok(crop.top >= 0 && crop.top + crop.y <= 1);
    assert.ok(.34 > crop.left && .34 < crop.left + crop.x, 'Playground stays in the composition');
  }
});

test('walking feet stay on the raised pavement and visible street poses join the loop', async () => {
  const url = require('node:url').pathToFileURL;
  const T = await import(url(path.join(__dirname,'../../pages/paula/js/vendor/three.module.js')).href);
  const { makeStreetLife } = await import(url(path.join(__dirname,'../../shared/fontana-street-life.js')).href);
  const { PARK_ACTORS, actorAt } = await model;
  const groups=new Map();
  const layer=name=>{if(!groups.has(name))groups.set(name,new T.Group());return groups.get(name);};
  // Geometry adapter for this CPU-only animation fixture; no WebGL context.
  const merge=parts=>{const geometry=new T.BufferGeometry();for(const key of['position','normal','color']){const values=[];for(const part of parts){const flat=part.index?part.toNonIndexed():part;values.push(...flat.attributes[key].array);}geometry.setAttribute(key,new T.Float32BufferAttribute(values,3));}return geometry;};
  const life=makeStreetLife(T,layer,merge),actors=[...groups.values()].flatMap(g=>g.children);
  assert.equal(life.count,4);assert.deepEqual(life.groups,['family','park-enter','park-exit']);
  for(const time of[0,3.5,6,12,19,26,30,36,39.99,40]){
    life.animate(time,PARK_ACTORS,actorAt,false);
    for(const actor of actors){
      actor.updateMatrixWorld(true);actor.traverse(node=>{assert.ok(node.matrixWorld.elements.every(Number.isFinite),'Every animated transform is finite');if(node.isSkinnedMesh){node.skeleton.update();node.computeBoundingBox();}});
      if(actor.visible&&/^family/.test(actor.name)){const box=new T.Box3().setFromObject(actor);assert.ok(box.min.y>=.10&&box.min.y<=.15,'At least one foot stays on the pavement without sinking or floating');}
    }
  }
  const state=time=>{life.animate(time,PARK_ACTORS,actorAt,false);return actors.filter(a=>a.visible).flatMap(a=>{a.updateMatrixWorld(true);const values=[];a.traverse(n=>values.push(...n.matrixWorld.elements));return values;});};
  const first=state(0),next=state(40);assert.equal(first.length,next.length);first.forEach((v,i)=>assert.ok(Math.abs(v-next[i])<1e-9));
  life.animate(6,PARK_ACTORS,actorAt,true);assert.ok(actors.every(a=>!a.visible));
});


test('walking stance plants the foot while swing moves it forward, at adult and child scale',async()=>{
 const {walkingGait}=await import(require('node:url').pathToFileURL(path.join(__dirname,'../../shared/fontana-street-life.js')).href);
 for(const scale of[1,.62])for(let t=0;t<4;t+=.017){const dt=1e-5,a=walkingGait(t,1.5,scale,0,scale<.8),b=walkingGait(t+dt,1.5,scale,0,scale<.8);assert.ok(Math.abs(a.bob-b.bob)<.001,'Body height stays continuous');for(let i=0;i<2;i++){const x=a.feet[i],y=b.feet[i];if(x.stance&&y.stance){assert.ok(Math.abs((1.5*dt+scale*(y.x-x.x))/dt)<1e-6,'No sliding during stance');assert.ok(Math.abs(x.y+a.bob-.055)<1e-9);}if(!x.stance&&!y.stance&&y.phase>x.phase)assert.ok(y.x>=x.x-1e-9,'The lifted foot advances, not backwards');}}
});

test('bicycle pedals and wheels rotate forward and wheel contact does not slide',async()=>{
 const {bicycleMotion}=await model,a=bicycleMotion(30),b=bicycleMotion(30.001);assert.ok(b.crankAngle<a.crankAngle&&b.wheelAngle<a.wheelAngle);assert.ok(Math.abs(a.speed+.33*(b.wheelAngle-a.wheelAngle)/.001)<1e-8);assert.deepEqual(bicycleMotion(0),bicycleMotion(40));
});


test('all moving visitors and road traffic begin outside the picture after a quiet opening',async()=>{
 const {PARK_ACTORS,actorAt}=await model,{visitAt,planeAt}=await import(require('node:url').pathToFileURL(path.join(__dirname,'../../shared/fontana-ambient-life.js')).href);
 for(let t=0;t<4;t+=.1){assert.ok(PARK_ACTORS.every(a=>!actorAt(a,t).visible));assert.equal(visitAt('enter',t).visible,false);assert.equal(visitAt('exit',t).visible,false);assert.equal(planeAt(t).visible,false);}
 const {exitPathX}=await import(require('node:url').pathToFileURL(path.join(__dirname,'../../shared/fontana-architecture.js')).href);
 for(const kind of['enter','exit']){
  let usedPath=false,previous=null;
  for(let t=0;t<40;t+=.02){const p=visitAt(kind,t);assert.ok([p.x,p.z,p.yaw,p.speed].every(Number.isFinite));if(p.visible&&p.z>-6&&p.z<17){usedPath=true;assert.ok(Math.hypot(p.x+3.7,p.z+8.1)>1.3,'Walker clears the palm bed');const fx=Math.cos(p.yaw),fz=-Math.sin(p.yaw);assert.ok(Math.hypot(p.x-fx*1.12+Math.sin(p.yaw)*.32+3.7,p.z-fz*1.12+Math.cos(p.yaw)*.32+8.1)>1.3,'Dog clears the palm bed too');}if(p.visible&&previous?.visible)assert.ok(Math.hypot(p.x-previous.x,p.z-previous.z)<.06,'Visitors move through depth without teleporting');for(const [ox,oz,r]of[[-3.7,-8.1,1.3],[6.7,2,1.3],[-4.4,5.2,.7]]){const fx=Math.cos(p.yaw),fz=-Math.sin(p.yaw);assert.ok(Math.hypot(p.x-ox,p.z-oz)>r,'Walker clears trunks and pole');assert.ok(Math.hypot(p.x-fx*1.12+Math.sin(p.yaw)*.32-ox,p.z-fz*1.12+Math.cos(p.yaw)*.32-oz)>r,'Dog clears trunks and pole');}previous=p;}
  assert.ok(usedPath);assert.deepEqual(visitAt(kind,0),visitAt(kind,40));
 }
});


test('dog paws join smoothly at liftoff, landing and cycle seams without sliding in stance',async()=>{
 const {dogGait,visitAt}=await import(require('node:url').pathToFileURL(path.join(__dirname,'../../shared/fontana-ambient-life.js')).href);
 for(const speed of[.8,1.5,2.5])for(let t=0;t<3;t+=.003){const dt=1e-6,a=dogGait(t,speed),b=dogGait(t+dt,speed);assert.ok(Math.abs(b.x-a.x)/dt<12);assert.ok(Math.abs(b.lift-a.lift)/dt<3);if(a.stance&&b.stance)assert.ok(Math.abs(speed+(b.x-a.x)/dt)<1e-7);assert.ok(Math.hypot(a.x,a.lift+.035-.39)<.42,'Paw remains reachable by both articulated segments');}
 for(let t=0;t<40;t+=.02)assert.ok([visitAt('enter',t),visitAt('exit',t)].filter(v=>v.visible).length<=1,'Only one dog walker at a time');
});

test('calmer street has one slower car and at most one walking group',async()=>{
 const {PARK_ACTORS,actorAt}=await model,cars=PARK_ACTORS.filter(a=>a.name.startsWith('car-'));
 assert.equal(cars.length,1);assert.ok(Math.abs(cars[0].to-cars[0].from)*58/cars[0].duration<4,'Residential car below 4m/s');
 assert.equal(PARK_ACTORS.filter(a=>!a.name.startsWith('car-')&&a.name!=='cyclist').length,1);
});
