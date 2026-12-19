const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../../shared/fontana-park.js'), 'utf8');
const model = import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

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
  const walker = PARK_ACTORS.find(actor => actor.name === 'walker');
  assert.equal(actorAt(walker, 0).visible, true, 'A route can naturally continue through t=0');
  assert.ok(Math.abs(actorAt(walker, 39.999).x - actorAt(walker, 40).x) < .001);
});

test('park traffic has quiet intervals and never superimposes cars and bikes', async () => {
  const { PARK_ACTORS, actorAt } = await model;
  const traffic = PARK_ACTORS.filter(actor => actor.texture === 'vehicles');
  let quiet = 0;
  for (let time = 0; time < 40; time += .1) {
    const active = traffic.filter(actor => actorAt(actor, time).visible);
    assert.ok(active.length <= 1);
    if (!active.length) quiet += .1;
  }
  assert.ok(quiet > 20);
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
