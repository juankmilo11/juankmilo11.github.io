// Run against `npm run dev`: node scripts/qa-home.cjs [http://127.0.0.1:3000]
// Uses Chromium's native mouse/keyboard/touch input; diagnostics observe bodies.
// Abort the independently tested 3D renderers to keep SwiftShader rendering
// latency from changing the timing of native pointer throws in headless CI.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = process.argv.slice(2).find(argument => /^https?:\/\//.test(argument)) || 'http://127.0.0.1:3000';
const mode = process.argv.find(argument => ['--viewport', '--surfaces', '--motion'].includes(argument));
const snapshot = page => page.evaluate(() => window.JKZeroGravity.snapshot());
const byClass = (state, name) => state.bodies.find(body => body.id.split(' ').includes(name));
const energy = state => state.bodies.reduce((sum, body) => sum + .5 * body.mass * (body.vx ** 2 + body.vy ** 2), 0);
const near = (a, b, tolerance = 1e-5) => assert.ok(Math.abs(a - b) <= tolerance, `${a} should be near ${b}`);
function assertFrozenBodies(actual, expected, message) {
  assert.equal(actual.length, expected.length, message);
  actual.forEach((body, index) => {
    for (const [key, value] of Object.entries(expected[index])) {
      if (typeof value === 'number') assert.ok(Math.abs(body[key] - value) < 1e-7, `${message}: ${body.id}.${key}`);
      else assert.equal(body[key], value, `${message}: ${body.id}.${key}`);
    }
  });
}
const blockRenderers = context => context.route(/\/shared\/(?:depth-wallpaper|orb-surfaces)\.js(?:\?|$)/, route => route.abort());

// Signed distance to the obstacle's rounded rectangle. This checks the actual
// circular contact surface, including corners, rather than an enclosing box.
function obstacleDistance(body, obstacle) {
  const radius = Math.min(obstacle.width / 2, obstacle.height / 2, Math.max(0, obstacle.radius || 0));
  const dx = Math.abs(body.x - obstacle.x - obstacle.width / 2) - (obstacle.width / 2 - radius);
  const dy = Math.abs(body.y - obstacle.y - obstacle.height / 2) - (obstacle.height / 2 - radius);
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
}

function assertObstaclesClear(state, selectedBody) {
  assert.ok(Array.isArray(state.obstacles) && state.obstacles.length >= 3, 'title, clock and pause button should be physical obstacles');
  for (const body of selectedBody ? [selectedBody] : state.bodies) {
    for (const obstacle of state.obstacles) {
      assert.ok(obstacleDistance(body, obstacle) >= body.r - .6, `${body.id} should not penetrate ${obstacle.id}`);
    }
  }
}

async function setPaused(page, paused) {
  if ((await snapshot(page)).paused !== paused) {
    await page.locator('.pausa-orbitas').click();
    // The button changes its own label and collision geometry. Let the layout
    // observer settle before delivering a synthetic mouse jump across the page.
    await page.waitForTimeout(80);
  }
}

async function dragTo(page, selector, x, y) {
  const start = await center(page, selector);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let index = 1; index <= 12; index++) {
    await page.mouse.move(start.x + (x - start.x) * index / 12, start.y + (y - start.y) * index / 12);
    await page.waitForTimeout(12);
  }
  await page.mouse.up();
}

async function center(page, selector) {
  const rect = await page.locator(selector).boundingBox();
  assert.ok(rect, `${selector} should be visible`);
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}
async function drag(page, selector, dx, dy, steps = 8) {
  const start = await center(page, selector);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let step = 1; step <= steps; step++) {
    await page.mouse.move(start.x + dx * step / steps, start.y + dy * step / steps);
    await page.waitForTimeout(12);
  }
  await page.mouse.up();
}

async function assertBounds(page) {
  const state = await snapshot(page);
  for (const body of state.bodies) {
    assert.ok(body.x - body.r >= -.01 && body.x + body.r <= state.bounds.width + .01, `${body.id}: horizontal bounds`);
    assert.ok(body.y - body.r >= state.bounds.top - .01 && body.y + body.r <= state.bounds.bottom + .01, `${body.id}: vertical bounds`);
  }
  const layouts = await page.locator('.boton_color, .enlace, .red-instagram, .escenario').evaluateAll(nodes => nodes.map(node => {
    // Pointer feedback deliberately squashes a sphere briefly. Check its base
    // layout dimensions, independent of that transient individual scale.
    const style = getComputedStyle(node);
    return { name: node.className, width: parseFloat(style.width), height: parseFloat(style.height) };
  }));
  for (const rect of layouts) {
    assert.ok(rect.width > 20, `${rect.name} should retain a usable size`);
    near(rect.width, rect.height, .1);
  }
}

async function ready(page) {
  await page.waitForFunction(() => window.JKZeroGravity?.snapshot().bodies.length === 7 && !document.querySelector('.escenario').disabled, null, { timeout: 15000 });
}

async function clickCore(page) {
  const point = await center(page, '.escenario');
  await page.mouse.click(point.x, point.y);
}

async function doubleCore(page, touch = false) {
  const initialSpeed = await page.evaluate(() => {
    window.__qaCoreTaps = [];
    window.__qaCoreTapListener = event => {
      if (event.target.closest?.('.escenario')) window.__qaCoreTaps.push(event.timeStamp);
    };
    window.addEventListener('click', window.__qaCoreTapListener, true);
    return document.documentElement.style.getPropertyValue('--rotation-speed');
  });
  const point = await center(page, '.escenario');
  const tap = () => touch ? page.touchscreen.tap(point.x, point.y) : page.mouse.click(point.x, point.y);
  await tap();
  await page.waitForTimeout(65);
  await tap();
  const result = await page.evaluate(() => {
    window.removeEventListener('click', window.__qaCoreTapListener, true);
    return { taps: window.__qaCoreTaps, speed: document.documentElement.style.getPropertyValue('--rotation-speed') };
  });
  assert.equal(result.taps.length, 2, 'both native taps should target the Yin Yang');
  const gap = result.taps[1] - result.taps[0];
  assert.ok(gap > 0 && gap <= 360, `the native double-tap test must arrive within 360 ms (actual gap ${gap.toFixed(1)} ms)`);
  const nextSpeed = { '': '7s', '30s': '7s', '7s': '2s', '2s': '0.5s', '0.5s': '30s' }[initialSpeed];
  assert.equal(result.speed, nextSpeed, 'the second Yin Yang tap must not advance rotation speed again');
}

function assertHome(state, except) {
  for (const body of state.bodies) {
    if (body.id === except) continue;
    assert.ok(Number.isFinite(body.homeX) && Number.isFinite(body.homeY), `${body.id}: responsive home should be exposed`);
    near(body.x, body.homeX, .01);
    near(body.y, body.homeY, .01);
    near(body.vx, 0, .01);
    near(body.vy, 0, .01);
  }
}

async function waitRest(page) {
  await page.waitForFunction(() => window.JKZeroGravity.snapshot().motion === 'resting', null, { timeout: 6000 });
  return snapshot(page);
}

async function motionChecks(page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.reload();
  await ready(page);
  assert.equal((await snapshot(page)).motion, 'free');
  await page.locator('.escenario').focus();
  for (let index = 0; index < 5; index++) await page.keyboard.press('ArrowRight');
  await drag(page, '.enlace-paca', -200, -25);
  const beforeBrake = await snapshot(page);
  const initialEnergy = energy(beforeBrake);
  const coreSpeed = Math.hypot(byClass(beforeBrake, 'escenario').vx, byClass(beforeBrake, 'escenario').vy);
  await clickCore(page);
  assert.equal((await snapshot(page)).motion, 'braking');
  await page.waitForTimeout(160);
  const braking = await snapshot(page);
  assert.ok(energy(braking) > 0 && energy(braking) < initialEnergy * .99, 'single click should slow the moving spheres progressively');
  const brakingCore = Math.hypot(byClass(braking, 'escenario').vx, byClass(braking, 'escenario').vy);
  assert.ok(brakingCore > 0 && brakingCore < coreSpeed * .99, 'a stationary core tap should brake its own translation progressively too');
  const rested = await waitRest(page);
  near(energy(rested), 0, .01);
  assert.equal(await page.locator('.ventana').count(), 0);
  console.log('PASS single Yin Yang click progressively brakes all seven spheres to rest');

  await doubleCore(page);
  assert.equal((await snapshot(page)).motion, 'returning');
  await page.waitForTimeout(120);
  assert.equal((await snapshot(page)).motion, 'returning', 'normal return should animate rather than snap');
  const desktopHomes = (await snapshot(page)).bodies.map(body => [body.homeX, body.homeY]);
  await page.setViewportSize({ width: 375, height: 667 });
  await page.waitForFunction(() => window.JKZeroGravity.snapshot().bounds.width === 375);
  const resized = await snapshot(page);
  assert.notDeepEqual(resized.bodies.map(body => [body.homeX, body.homeY]), desktopHomes, 'resize should update the active responsive home targets');
  assertHome(await waitRest(page));
  await assertBounds(page);
  assert.equal(await page.locator('.ventana').count(), 0);
  console.log('PASS native mouse double-click returns to exact responsive homes after resize');

  await drag(page, '.enlace-paca', -70, -15);
  const free = await snapshot(page);
  assert.equal(free.motion, 'free');
  assert.ok(Math.hypot(byClass(free, 'enlace-paca').vx, byClass(free, 'enlace-paca').vy) > 50, 'throwing after rest should wake free physics');
  const freeEnergy = energy(free);
  await page.waitForTimeout(550);
  near(energy(await snapshot(page)) / freeEnergy, 1, 1e-5);
  console.log('PASS throwing after brake/return wakes friction-free physics');

  await page.locator('.pausa-orbitas').click();
  assert.equal((await snapshot(page)).paused, true);
  await doubleCore(page);
  const pausedReturn = await waitRest(page);
  assert.equal(pausedReturn.paused, true, 'return should preserve the movement-pause preference');
  assertHome(pausedReturn);
  console.log('PASS explicit return completes while ordinary motion is paused');

  await page.locator('.enlace-paca').focus();
  for (let index = 0; index < 4; index++) await page.keyboard.press('ArrowLeft');
  await doubleCore(page);
  await page.waitForTimeout(100);
  assert.equal((await snapshot(page)).motion, 'returning');
  // A controlled Page Visibility transition avoids depending on headless
  // Chromium's different foreground-tab policy; no physics state is modified.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const hidden = await snapshot(page);
  await page.waitForTimeout(250);
  assertFrozenBodies((await snapshot(page)).bodies, hidden.bodies, 'hidden pages must freeze return progress');
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assertHome(await waitRest(page));
  console.log('PASS visibility lifecycle freezes and resumes the return animation');

  await page.locator('.enlace-paca').focus();
  for (let index = 0; index < 4; index++) await page.keyboard.press('ArrowLeft');
  await doubleCore(page);
  await page.waitForTimeout(100);
  await page.locator('.enlace-paca').focus();
  await page.keyboard.press('Enter');
  await page.locator('.ventana').waitFor();
  const windowOpen = await snapshot(page);
  await page.waitForTimeout(220);
  assertFrozenBodies((await snapshot(page)).bodies, windowOpen.bodies, 'an app window must freeze return progress');
  await page.locator('.cerrar-ventana').click();
  assertHome(await waitRest(page));
  console.log('PASS an app window suspends and resumes the return without losing targets');

  for (const selector of ['.enlace-paca', '.boton_color']) {
    await page.locator(selector).focus();
    for (let index = 0; index < 4; index++) await page.keyboard.press('ArrowLeft');
  }
  await doubleCore(page);
  await page.waitForTimeout(100);
  const heldPoint = await center(page, '.boton_color');
  await page.mouse.move(heldPoint.x, heldPoint.y);
  await page.mouse.down();
  await page.mouse.move(heldPoint.x - 35, heldPoint.y - 30);
  await page.waitForTimeout(2850);
  const interrupted = await snapshot(page);
  const held = byClass(interrupted, 'boton_color');
  assert.equal(held.held, true);
  assert.ok(Math.hypot(held.x - held.homeX, held.y - held.homeY) > 20, 'the grabbed sphere should stay under user control');
  assertHome(interrupted, held.id);
  assert.notEqual(interrupted.motion, 'returning', 'the remaining home targets should finish while one sphere is held');
  await page.mouse.up();
  assert.equal(await page.locator('.ventana').count(), 0);
  console.log('PASS dragging during return interrupts only the grabbed sphere');
}

async function viewportChecks(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await blockRenderers(context);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  await ready(page);
  let state = await snapshot(page);
  near(state.bounds.top, 0);
  near(state.bounds.bottom, 900);
  assertObstaclesClear(state);
  assert.equal(await page.locator('.enlace img').count(), 0, 'app symbols should be integrated surfaces, not separate PNG icons');
  assert.equal(await page.locator('.footer').evaluate(node => node.textContent.trim()), await page.locator('.pausa-orbitas').textContent(), 'the footer should contain only the movement button');
  for (const name of ['PACA', 'FCT', 'JK', 'LBDSEGUROS']) assert.equal(await page.getByRole('link', { name: new RegExp(name) }).count(), 1, `${name} should retain an accessible button label`);
  console.log('PASS full-viewport physical bounds, integrated labels and clean footer');

  await setPaused(page, true);
  let body = byClass(await snapshot(page), 'boton_color');
  // The title now occupies the top-left corner. Aim at the open middle of
  // the top edge, rather than asking the sphere to pass through that text.
  await dragTo(page, '.boton_color', state.bounds.width * .55, 0);
  body = byClass(await snapshot(page), 'boton_color');
  assert.ok(body.y - body.r < 2, 'a sphere should reach the top viewport edge, above the old title exclusion strip');
  await dragTo(page, '.boton_color', 0, state.bounds.height);
  body = byClass(await snapshot(page), 'boton_color');
  assert.ok(state.bounds.height - body.y - body.r < 2, 'a sphere should reach the bottom viewport edge, below the old footer strip');
  console.log('PASS native dragging reaches both formerly excluded screen strips');

  const beforeGrab = body;
  await page.mouse.move(body.x + body.r * .55, body.y);
  await page.mouse.down();
  await page.waitForTimeout(65);
  const grabbed = byClass(await snapshot(page), 'boton_color');
  assert.ok(Math.hypot(grabbed.x - beforeGrab.x, grabbed.y - beforeGrab.y) < 2, 'selecting a sphere off-center should not jump its physical center');
  await page.mouse.move(body.x + body.r * .55 + 4, body.y - 3);
  await page.waitForTimeout(45);
  const slight = byClass(await snapshot(page), 'boton_color');
  assert.ok(Math.hypot(slight.x - grabbed.x, slight.y - grabbed.y) <= 7, 'a small pointer motion should not amplify into a drag jump');
  await page.mouse.move(body.x + body.r * .55 + 13, body.y - 6);
  await page.mouse.up();
  assert.equal(await page.locator('.boton_color').getAttribute('aria-pressed'), 'false', 'selecting and slightly dragging must not invoke the color action');
  console.log('PASS stable off-center selection and restrained initial drag movement');

  state = await snapshot(page);
  const clock = state.obstacles.find(obstacle => /clock|reloj/.test(obstacle.id));
  const pause = state.obstacles.find(obstacle => /pause|pausa/.test(obstacle.id));
  const title = state.obstacles.find(obstacle => /title|titulo/.test(obstacle.id));
  assert.ok(clock && pause && title, 'clock, pause and title colliders should have stable diagnostic identities');
  for (const obstacle of [clock, pause, title]) {
    await dragTo(page, '.boton_color', obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2);
    const afterProjection = await snapshot(page);
    assertObstaclesClear(afterProjection, byClass(afterProjection, 'boton_color'));
    assert.equal(afterProjection.paused, true, 'dragging into the pause control must not click it');
  }
  console.log('PASS held spheres project outside the title, clock and pause button');

  body = byClass(await snapshot(page), 'boton_color');
  const clockX = clock.x + clock.width / 2;
  const startY = clock.y + clock.height + body.r + 150;
  await dragTo(page, '.boton_color', clockX, startY);
  await setPaused(page, false);
  await page.locator('.boton_color').focus();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  const beforeBounce = byClass(await snapshot(page), 'boton_color');
  assert.ok(beforeBounce.vy < -50, 'native key impulses should launch a sphere toward the clock');
  await page.waitForFunction(() => {
    const state = window.JKZeroGravity.snapshot();
    const body = state.bodies.find(body => body.id === 'boton_color');
    return body.vy > 40;
  }, null, { timeout: 3500 });
  const bounced = await snapshot(page);
  const bouncedBody = byClass(bounced, 'boton_color');
  assertObstaclesClear(bounced, bouncedBody);
  near(Math.hypot(bouncedBody.vx, bouncedBody.vy), Math.hypot(beforeBounce.vx, beforeBounce.vy), .05);
  if (typeof beforeBounce.obstacleHits === 'number') assert.ok(bouncedBody.obstacleHits > beforeBounce.obstacleHits, 'the changed direction should be a static-obstacle impact');
  console.log('PASS a native launch rebounds elastically from the clock');

  await setPaused(page, true);
  const oldClockX = clock.x;
  await page.setViewportSize({ width: 375, height: 667 });
  await page.waitForTimeout(80);
  state = await snapshot(page);
  near(state.bounds.top, 0); near(state.bounds.bottom, 667);
  const mobileClock = state.obstacles.find(obstacle => /clock|reloj/.test(obstacle.id));
  assert.notEqual(mobileClock.x, oldClockX, 'responsive layout should rebuild clock collider coordinates');
  await assertBounds(page);
  assertObstaclesClear(state);
  assert.deepEqual(errors, []);
  console.log('PASS viewport resize rebuilds obstacle geometry without trapping spheres');
  await context.close();
}

async function surfaceChecks(browser) {
  // A separate reduced-motion page renders real WebGL once, without making
  // software-rendering latency part of native throw/double-tap assertions.
  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: 'reduce' });
  await context.route('**/shared/depth-wallpaper.js*', route => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  await ready(page);
  await page.waitForFunction(() => document.body.classList.contains('orb-surfaces-ready') && window.JKOrbSurfaces?.snapshot().framesRendered > 0, null, { timeout: 30000 });
  const surface = await page.evaluate(() => window.JKOrbSurfaces.snapshot());
  assert.equal(surface.models, 7);
  assert.ok(surface.drawCalls > 0 && surface.triangles > 0, 'the integrated surfaces should render real geometry');
  assert.ok(surface.pixelRatio <= 1.25, 'mobile surface rendering should cap pixel density');
  assert.equal(await page.locator('.orb-surfaces-canvas').count(), 1, 'all seven spheres should share one WebGL canvas');
  const canvas = await page.locator('.orb-surfaces-canvas').boundingBox();
  near(canvas.x, 0); near(canvas.y, 0); near(canvas.width, 375); near(canvas.height, 667);
  for (const name of ['PACA', 'FCT', 'JK', 'LBDSEGUROS']) assert.equal(await page.getByRole('link', { name: new RegExp(name) }).count(), 1, '3D visuals must preserve native accessible link names');
  assert.equal(await page.locator('.enlace img').count(), 0);
  console.log('PASS one real WebGL surface renders seven integrated controls with native names');

  await page.evaluate(() => {
    const canvas = document.querySelector('.orb-surfaces-canvas');
    const gl = canvas.getContext('webgl2');
    const extension = gl?.getExtension('WEBGL_lose_context');
    if (extension) extension.loseContext();
    else canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
  });
  await page.waitForFunction(() => !document.body.classList.contains('orb-surfaces-ready') && window.JKOrbSurfaces.snapshot().status === 'fallback');
  assert.equal(await page.locator('.orb-surfaces-canvas').count(), 0, 'lost contexts should release the canvas');
  const fallback = await page.locator('.enlace-paca').evaluate(node => ({ background: getComputedStyle(node).backgroundImage, labelOpacity: getComputedStyle(node.querySelector('span')).opacity }));
  assert.notEqual(fallback.background, 'none');
  assert.notEqual(fallback.labelOpacity, '0', 'fallback should reveal the integrated CSS label');
  await page.locator('.enlace-paca').press('Enter');
  await page.locator('.ventana-paca').waitFor();
  assert.deepEqual(errors, []);
  console.log('PASS WebGL loss restores usable CSS surfaces and app activation');
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
  try {
    if (mode === '--viewport') { await viewportChecks(browser); return; }
    if (mode === '--surfaces') { await surfaceChecks(browser); return; }
    if (mode === '--motion') {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await blockRenderers(context);
      const page = await context.newPage();
      await page.goto(base);
      await motionChecks(page);
      return;
    }
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await blockRenderers(context);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    let unexpectedPages = 0;
    context.on('page', popup => { if (popup !== page) { unexpectedPages++; popup.close().catch(() => {}); } });
    await page.goto(base);
    await ready(page);
    assert.equal(await page.locator('h1').textContent(), 'JUANKA');
    assert.equal((await snapshot(page)).bodies.length, 7);
    await assertBounds(page);

    await drag(page, '.enlace-paca', -220, -25);
    assert.equal(await page.locator('.ventana').count(), 0, 'dragging an app must not open it');
    const thrown = await snapshot(page);
    assert.ok(Math.hypot(byClass(thrown, 'enlace-paca').vx, byClass(thrown, 'enlace-paca').vy) > 100, 'a native throw should retain release momentum');
    const thrownEnergy = energy(thrown);
    await page.waitForTimeout(900);
    near(energy(await snapshot(page)) / thrownEnergy, 1, 1e-5);
    console.log('PASS native app drag suppression and elastic momentum retention');

    await drag(page, '.boton_color', 210, 35);
    assert.equal(await page.locator('.boton_color').getAttribute('aria-pressed'), 'false', 'a kanji throw must not activate its color-mode click');
    const beforeWall = byClass(await snapshot(page), 'boton_color');
    await page.waitForFunction(hits => window.JKZeroGravity.snapshot().bodies.find(body => body.id === 'boton_color').wallHits > hits, beforeWall.wallHits, { timeout: 5000 });
    assert.notEqual(byClass(await snapshot(page), 'boton_color').hue, beforeWall.hue);
    console.log('PASS native kanji throw, wall collision and DVD color change');

    // Reload so the Instagram control has its predictable initial free space.
    await page.reload();
    await ready(page);
    await drag(page, '.red-instagram', 150, 0);
    await page.waitForTimeout(50);
    assert.equal(unexpectedPages, 0, 'an Instagram drag must not open a browser tab');
    assert.equal(await page.locator('.ventana').count(), 0);
    console.log('PASS Instagram native drag suppression');

    const heavyStart = byClass(await snapshot(page), 'escenario');
    const core = await center(page, '.escenario');
    await page.mouse.move(core.x, core.y);
    await page.mouse.down();
    await page.mouse.move(core.x + 160, core.y);
    await page.waitForTimeout(60);
    const heavyHeld = byClass(await snapshot(page), 'escenario');
    assert.equal(heavyHeld.held, true);
    assert.equal(heavyHeld.mass, 40);
    assert.ok(heavyHeld.x > heavyStart.x + 5 && heavyHeld.x < heavyStart.x + 145, 'the core should follow with visible resistance');
    await page.mouse.up();
    console.log('PASS heavy core resistance and release');

    await page.locator('.pausa-orbitas').click();
    const paused = await snapshot(page);
    assert.equal(paused.paused, true);
    await page.waitForTimeout(150);
    assertFrozenBodies((await snapshot(page)).bodies, paused.bodies, 'pause must stop simulation frames');
    const kanjiX = byClass(paused, 'boton_color').x;
    await page.locator('.boton_color').focus();
    await page.keyboard.press('ArrowLeft');
    const keyed = byClass(await snapshot(page), 'boton_color');
    near(keyed.x, Math.max(keyed.r, kanjiX - 12));
    await page.locator('.pausa-orbitas').click();
    assert.equal((await snapshot(page)).active, true);
    console.log('PASS pause/resume and keyboard positioning');

    await page.locator('.escenario').focus();
    for (let index = 0; index < 3; index++) {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(420);
    }
    assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue('--rotation-speed')), '0.5s');
    await page.waitForTimeout(2800);
    assert.equal(await page.locator('.titulo').evaluate(node => node.classList.contains('titulo-glitch')), true);
    assert.equal(await page.locator('.enlace.titulo-glitch').count(), 0);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(2500);
    assert.equal(await page.locator('.titulo').evaluate(node => node.classList.contains('titulo-glitch')), false);
    console.log('PASS maximum speed keeps title-only glitch continuous');

    const beforeApp = await snapshot(page);
    await page.locator('.enlace-paca').focus();
    await page.keyboard.press('Enter');
    await page.locator('.ventana').waitFor();
    assert.equal((await snapshot(page)).active, false);
    await page.locator('.cerrar-ventana').click();
    const afterApp = await snapshot(page);
    assert.equal(afterApp.motion, beforeApp.motion);
    if (beforeApp.motion !== 'resting' && !beforeApp.paused) assert.equal(afterApp.active, true);
    console.log('PASS app-window simulation suspension and resumption');

    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(150);
    await assertBounds(page);
    await page.setViewportSize({ width: 812, height: 375 });
    await page.waitForTimeout(150);
    await assertBounds(page);
    assert.deepEqual(errors, []);
    console.log('PASS phone portrait/landscape bounds, round controls and clean runtime');

    const mobileContext = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
    await blockRenderers(mobileContext);
    const mobile = await mobileContext.newPage();
    mobile.on('pageerror', error => errors.push(error.message));
    await mobile.goto(base);
    await ready(mobile);
    const touch = await mobileContext.newCDPSession(mobile);
    const start = await center(mobile, '.enlace-paca');
    const point = (x, y) => ({ id: 1, x, y, radiusX: 4, radiusY: 4, force: 1 });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(start.x, start.y)] });
    for (let index = 1; index <= 8; index++) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(start.x - 100 * index / 8, start.y - 25 * index / 8)] });
      await mobile.waitForTimeout(12);
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const touchState = await snapshot(mobile);
    assert.equal(await mobile.locator('.ventana').count(), 0, 'a native touch swipe must not open the app');
    assert.equal(byClass(touchState, 'enlace-paca').held, false);
    assert.ok(Math.hypot(byClass(touchState, 'enlace-paca').vx, byClass(touchState, 'enlace-paca').vy) > 50, 'a native touch swipe should retain momentum');
    await assertBounds(mobile);
    assert.deepEqual(errors, []);
    console.log('PASS native mobile touch swipe, release momentum and click suppression');

    await motionChecks(page);
    await context.close();

    await mobile.reload();
    await ready(mobile);
    await drag(mobile, '.enlace-paca', -60, -15);
    await doubleCore(mobile, true);
    assertHome(await waitRest(mobile));
    assert.equal(await mobile.locator('.ventana').count(), 0);
    console.log('PASS native phone double-tap returns all controls without opening apps');
    await mobileContext.close();

    const reducedContext = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    await blockRenderers(reducedContext);
    const reduced = await reducedContext.newPage();
    reduced.on('pageerror', error => errors.push(error.message));
    await reduced.goto(base);
    await ready(reduced);
    assert.equal((await snapshot(reduced)).paused, true);
    await reduced.locator('.enlace-paca').focus();
    for (let index = 0; index < 4; index++) await reduced.keyboard.press('ArrowLeft');
    await doubleCore(reduced, true);
    const reducedStart = Date.now();
    const reducedRest = await waitRest(reduced);
    assert.ok(Date.now() - reducedStart < 1200, 'reduced-motion return should complete promptly');
    assert.equal(reducedRest.paused, true);
    assertHome(reducedRest);
    assert.deepEqual(errors, []);
    console.log('PASS reduced-motion double-tap uses a short return and preserves pause');
    await reducedContext.close();
    await viewportChecks(browser);
    await surfaceChecks(browser);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
