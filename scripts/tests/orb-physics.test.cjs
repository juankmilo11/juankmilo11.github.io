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
  const a = physics.createBody({ x: 200, y: 350, r: 12, vx: physics.MAX_SPEED });
  const b = physics.createBody({ x: 600, y: 350, r: 12, vx: -physics.MAX_SPEED });
  physics.step([a, b], 0.25, bounds);
  near(a.vx, -physics.MAX_SPEED);
  near(b.vx, physics.MAX_SPEED);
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
  assert.ok(impacts > 80);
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

test('a fast held sphere cannot propel another beyond the friendly speed cap', () => {
  const held = physics.createBody({ x: 300, y: 300, r: 30, vx: physics.MAX_SPEED, held: true, mass: 40 });
  const free = physics.createBody({ x: 359, y: 300, r: 30 });
  physics.step([held, free], 1 / 60, bounds);
  assert.ok(free.vx > 0);
  near(Math.hypot(free.vx, free.vy), physics.MAX_SPEED);
  near(held.x, 300);
});

test('a moving clock obstacle transfers its velocity to a resting sphere', () => {
  const orb = physics.createBody({x:275,y:150,r:30});
  const clock = {x:300,y:100,width:100,height:100,radius:8,vx:-120,vy:0};
  physics.step([orb],0,{...bounds,obstacles:[clock]});
  near(orb.vx,-240);
  assert.ok(orb.x<=270);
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

function outside(body, obstacle) {
  const radius = Math.min(obstacle.radius || 0, obstacle.width / 2, obstacle.height / 2);
  const closestX = Math.max(obstacle.x + radius, Math.min(obstacle.x + obstacle.width - radius, body.x));
  const closestY = Math.max(obstacle.y + radius, Math.min(obstacle.y + obstacle.height - radius, body.y));
  return Math.hypot(body.x - closestX, body.y - closestY) >= body.r + radius - 1e-6;
}

test('static rectangle faces reflect elastically and use a separate obstacle callback', () => {
  const obstacle = { id: 'title', x: 300, y: 300, width: 50, height: 100 };
  const orb = physics.createBody({ x: 100, y: 350, r: 20, vx: 400, vy: 0 });
  const initialEnergy = physics.kineticEnergy([orb]);
  const contacts = [];
  let walls = 0;
  physics.step([orb], .6, {
    ...bounds, obstacles: [obstacle], onWall: () => walls++,
    onObstacle(body, source, normal) {
      assert.equal(body, orb);
      assert.equal(source, obstacle);
      contacts.push(normal);
    }
  });
  assert.equal(contacts.length, 1);
  near(contacts[0].x, -1);
  near(contacts[0].y, 0);
  near(orb.vx, -400);
  near(orb.vy, 0);
  near(physics.kineticEnergy([orb]), initialEnergy);
  assert.equal(walls, 0);
  assert.ok(outside(orb, obstacle));
});

test('sharp and rounded corners produce their true radial reflection normals', () => {
  for (const radius of [0, 20]) {
    const obstacle = { x: 300, y: 300, width: 100, height: 100, radius };
    const orb = physics.createBody({ x: 250, y: 250, r: 20, vx: 200, vy: 200 });
    const contacts = [];
    physics.step([orb], .3, { ...bounds, obstacles: [obstacle], onObstacle: (body, source, normal) => contacts.push({ ...normal, xAtImpact: body.x }) });
    assert.equal(contacts.length, 1);
    near(contacts[0].x, -Math.SQRT1_2);
    near(contacts[0].y, -Math.SQRT1_2);
    near(contacts[0].xAtImpact, 300 + radius - (20 + radius) * Math.SQRT1_2, .001);
    near(orb.vx, -200);
    near(orb.vy, -200);
    assert.ok(outside(orb, obstacle));
  }
});

test('rounded corners leave the empty AABB corner traversable', () => {
  const obstacle = { x: 300, y: 300, width: 100, height: 100, radius: 40 };
  const orb = physics.createBody({ x: 289, y: 310, r: 5, vx: 150 });
  let contacts = 0;
  physics.step([orb], .05, { ...bounds, obstacles: [obstacle], onObstacle: () => contacts++ });
  near(orb.x, 296.5);
  near(orb.vx, 150);
  assert.equal(contacts, 0, 'the rounded corner must not behave like its enclosing box');
  physics.step([orb], .15, { ...bounds, obstacles: [obstacle], onObstacle: () => contacts++ });
  assert.equal(contacts, 1);
  near(Math.hypot(orb.vx, orb.vy), 150);
  assert.ok(orb.vy < -100);
});

test('fast throws cannot tunnel through a thin text or button obstacle', () => {
  const obstacle = { id: 'thin-glyph', x: 300, y: 100, width: 2, height: 400 };
  const orb = physics.createBody({ x: 200, y: 300, r: 8, vx: physics.MAX_SPEED });
  let contacts = 0;
  physics.step([orb], .2, { ...bounds, obstacles: [obstacle], onObstacle: () => contacts++ });
  assert.equal(contacts, 1);
  near(orb.vx, -physics.MAX_SPEED);
  assert.ok(orb.x < obstacle.x - orb.r);
});

test('projectBody ejects a resized body through the nearest feasible edge without an impulse', () => {
  const obstacle = { id: 'clock', x: 0, y: 80, width: 120, height: 80, radius: 10 };
  const orb = physics.createBody({ x: 20, y: 100, r: 40, vx: 400, vy: -100 });
  let callbacks = 0;
  assert.equal(physics.projectBody(orb, { width: 400, height: 300, obstacles: [obstacle], onObstacle: () => callbacks++ }), orb);
  near(orb.x, 40);
  near(orb.y, 40);
  near(orb.vx, 400);
  near(orb.vy, -100);
  assert.equal(orb.held, false);
  assert.equal(callbacks, 0);
  assert.ok(outside(orb, obstacle));
});

test('held disks are projected away from controls without changing holder velocity or firing impacts', () => {
  const obstacle = { x: 300, y: 300, width: 200, height: 100, radius: 12 };
  const held = physics.createBody({ x: 305, y: 330, r: 20, vx: 150, vy: 40, held: true });
  let contacts = 0;
  physics.step([held], 0, { ...bounds, obstacles: [obstacle], onObstacle: () => contacts++ });
  assert.ok(outside(held, obstacle));
  near(held.x, 280, .001);
  near(held.y, 330);
  near(held.vx, 150);
  near(held.vy, 40);
  assert.equal(held.held, true);
  assert.equal(contacts, 0);
});

test('large disks escape an impossible narrow passage while keeping valid viewport bounds', () => {
  const obstacles = [
    { x: 0, y: 50, width: 100, height: 150 },
    { x: 170, y: 50, width: 230, height: 150 }
  ];
  const yin = physics.createBody({ x: 135, y: 100, r: 45, mass: 40, vx: 120 });
  physics.projectBody(yin, { width: 400, height: 400, obstacles });
  assert.ok(obstacles.every(obstacle => outside(yin, obstacle)));
  assert.ok(yin.x >= 45 && yin.x <= 355 && yin.y >= 45 && yin.y <= 355);
  near(Math.hypot(yin.vx, yin.vy), 120);
});

test('fully blocked or undersized viewports stay finite and bounded', () => {
  const orb = physics.createBody({ x: 200, y: 100, r: 80, vx: 400, vy: -300 });
  const options = { width: 120, height: 100, obstacles: [{ x: 0, y: 0, width: 120, height: 100, radius: 100 }] };
  for (let frame = 0; frame < 30; frame++) physics.step([orb], 1 / 60, options);
  for (const value of [orb.x, orb.y, orb.vx, orb.vy]) assert.ok(Number.isFinite(value));
  near(orb.x, 60);
  near(orb.y, 50);
});

test('full viewport movement reaches its true top and bottom edges', () => {
  const orb = physics.createBody({ x: 150, y: 20, r: 10, vy: -100 });
  const sides = [];
  const options = { width: 300, height: 200, onWall: (body, hit) => { if (hit.axis === 'y') sides.push(hit.side); } };
  physics.step([orb], .2, options);
  near(orb.y, 20, .001);
  near(orb.vy, 100);
  physics.step([orb], 1, options);
  physics.step([orb], 1, options);
  assert.deepEqual(sides, ['min', 'max']);
  near(Math.hypot(orb.vx, orb.vy), 100);
});

test('combined body, control and wall collisions conserve energy through repeated impacts', () => {
  const obstacles = [
    { id: 'title', x: 150, y: 30, width: 300, height: 65 },
    { id: 'clock', x: 700, y: 0, width: 100, height: 45, radius: 14 },
    { id: 'pause', x: 620, y: 460, width: 160, height: 35, radius: 17 }
  ];
  const bodies = [
    physics.createBody({ x: 100, y: 150, r: 22, mass: 1, vx: 330, vy: -140 }),
    physics.createBody({ x: 500, y: 300, r: 20, mass: 1, vx: -150, vy: 190 }),
    physics.createBody({ x: 350, y: 300, r: 55, mass: 40, vx: 35, vy: 30 })
  ];
  const initialEnergy = physics.kineticEnergy(bodies);
  let contacts = 0;
  for (let frame = 0; frame < 1800; frame++) {
    physics.step(bodies, 1 / 60, { width: 800, height: 500, obstacles, onObstacle: () => contacts++ });
    for (const body of bodies) {
      assert.ok(body.x >= body.r - 1e-6 && body.x <= 800 - body.r + 1e-6);
      assert.ok(body.y >= body.r - 1e-6 && body.y <= 500 - body.r + 1e-6);
      assert.ok(obstacles.every(obstacle => outside(body, obstacle)), `${body.id || 'orb'} should not remain inside a control`);
    }
  }
  assert.ok(contacts > 5);
  near(physics.kineticEnergy(bodies) / initialEnergy, 1, 1e-8);
});
