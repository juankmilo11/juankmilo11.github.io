const test = require('node:test');
const assert = require('node:assert/strict');
const physics = require('../../shared/orb-physics.js');

const bounds = { width: 1000, height: 700 };
function near(actual, expected, tolerance = 1e-6) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should equal ${expected}`);
}
function momentum(bodies, axis) {
  return bodies.reduce((sum, body) => sum + body.mass * body[axis], 0);
}

test('elastic unequal-mass impacts conserve energy and both momentum axes', () => {
  const bodies = [
    physics.createBody({ id: 'orb', x: 300, y: 300, r: 30, mass: 1, vx: 500, vy: 10 }),
    physics.createBody({ id: 'yin', x: 400, y: 310, r: 45, mass: 40, vx: -20, vy: 5 })
  ];
  const energy = physics.kineticEnergy(bodies);
  const px = momentum(bodies, 'vx');
  const py = momentum(bodies, 'vy');
  physics.step(bodies, 0.2, bounds);
  assert.ok(bodies[0].vx < 0, 'the light orb rebounds off the heavy yin yang');
  near(physics.kineticEnergy(bodies), energy);
  near(momentum(bodies, 'vx'), px);
  near(momentum(bodies, 'vy'), py);
});

test('fast opposite throws collide rather than tunnelling', () => {
  const a = physics.createBody({ x: 200, y: 350, r: 12, vx: 2200 });
  const b = physics.createBody({ x: 600, y: 350, r: 12, vx: -2200 });
  physics.step([a, b], 0.1, bounds);
  near(a.vx, -2200);
  near(b.vx, 2200);
  assert.ok(a.x < b.x);
});

test('wall bounces keep throw speed indefinitely and report color-change impacts', () => {
  const orb = physics.createBody({ x: 150, y: 150, r: 20, vx: 1700, vy: 900 });
  const speed = Math.hypot(orb.vx, orb.vy);
  let impacts = 0;
  const sides = new Set();
  for (let frame = 0; frame < 1800; frame++) {
    physics.step([orb], 1 / 60, {
      width: 400, height: 350, top: 50, bottom: 320,
      onWall(body, impact) {
        assert.equal(body, orb);
        impacts++;
        sides.add(`${impact.axis}:${impact.side}`);
      }
    });
    assert.ok(orb.x >= 20 && orb.x <= 380);
    assert.ok(orb.y >= 70 && orb.y <= 300);
  }
  near(Math.hypot(orb.vx, orb.vy), speed);
  assert.ok(impacts > 200);
  assert.equal(sides.size, 4);
});

test('a moving held disk remains kinematic and transfers its velocity', () => {
  const held = physics.createBody({ x: 300, y: 300, r: 30, vx: 100, held: true, mass: 40 });
  const free = physics.createBody({ x: 359, y: 300, r: 30 });
  physics.step([held, free], 1 / 60, bounds);
  near(held.x, 300);
  near(held.vx, 100);
  near(free.vx, 200);
  assert.ok(free.x >= 360);
});

test('resize and malformed values stay finite inside the reserved viewport', () => {
  const orb = physics.createBody({ x: Infinity, y: NaN, r: 30, mass: -2, vx: Infinity, vy: 50000 });
  physics.step([orb], 0.02, { width: 240, height: 200, top: 60, bottom: 180 });
  for (const value of [orb.x, orb.y, orb.vx, orb.vy, orb.r, orb.mass]) assert.ok(Number.isFinite(value));
  assert.ok(orb.x >= 30 && orb.x <= 210);
  assert.ok(orb.y >= 90 && orb.y <= 150);
  assert.ok(Math.hypot(orb.vx, orb.vy) <= physics.MAX_SPEED + 1e-6);
  physics.step([orb], 0, { width: 40, height: 100, top: 60 });
  near(orb.x, 20);
  near(orb.y, 80);
  near(orb.vx, 0);
  near(orb.vy, 0);
});

test('held clamping never emits a wall impact', () => {
  const held = physics.createBody({ x: -100, y: -100, r: 20, vx: -300, vy: -300, held: true });
  let impacts = 0;
  physics.step([held], 1 / 60, { ...bounds, onWall: () => impacts++ });
  near(held.x, 20);
  near(held.y, 20);
  assert.equal(impacts, 0);
});
