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
  assert.deepEqual(PARK_ACTORS.map(actor=>actor.name), ['cyclist','car-ochre','car-blue','walker-sage','walker-terracotta']);
});

test('road traffic has quiet intervals and cars never overlap the cyclist', async () => {
  const { PARK_ACTORS, actorAt } = await model;
  const traffic = PARK_ACTORS.filter(a=>!a.name.startsWith('walker'));
  let quiet = 0;
  for (let time = 0; time < 40; time += .1) {
    const active = traffic.filter(actor => actorAt(actor, time).visible);
    assert.ok(active.length <= 1);
    if (!active.length) quiet += .1;
  }
  assert.ok(quiet > 8);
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
  for(let time=0;time<80;time+=.25){
    life.animate(time,PARK_ACTORS,actorAt,false);
    for(const actor of actors){
      actor.updateMatrixWorld(true);actor.traverse(node=>assert.ok(node.matrixWorld.elements.every(Number.isFinite),'Every animated transform is finite'));
      if(actor.visible&&actor.name.startsWith('walker-')){const box=new T.Box3().setFromObject(actor);assert.ok(box.min.y>=.10&&box.min.y<=.15,'At least one foot stays on the pavement without sinking or floating');}
    }
  }
  const state=time=>{life.animate(time,PARK_ACTORS,actorAt,false);return actors.filter(a=>a.visible).flatMap(a=>{a.updateMatrixWorld(true);const values=[];a.traverse(n=>values.push(...n.matrixWorld.elements));return values;});};
  const first=state(0),next=state(40);assert.equal(first.length,next.length);first.forEach((v,i)=>assert.ok(Math.abs(v-next[i])<1e-9));
  life.animate(6,PARK_ACTORS,actorAt,true);assert.ok(actors.every(a=>!a.visible));
});
