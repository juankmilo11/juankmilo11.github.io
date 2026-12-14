// Run against `npm run dev`: node scripts/qa-home.cjs [http://127.0.0.1:3000]
// Uses Chromium's native mouse/keyboard/touch input; diagnostics observe bodies.
// Abort the independently tested 3D renderers to keep SwiftShader rendering
// latency from changing the timing of native pointer throws in headless CI.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = process.argv.slice(2).find(argument => /^https?:\/\//.test(argument)) || 'http://127.0.0.1:3000';
const mode = process.argv.find(argument => ['--viewport', '--surfaces', '--motion', '--native'].includes(argument));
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
const blockRenderers = async context => { await context.route(/\/shared\/(?:depth-wallpaper|orb-surfaces)\.js(?:\?|$)/, route => route.abort()); await context.route(/\/img\/fondos\/gif\d+\.gif/, route => route.abort()); };

// Signed distance to the obstacle's rounded rectangle. This checks the actual
// circular contact surface, including corners, rather than an enclosing box.
function obstacleDistance(body, obstacle) {
  const radius = Math.min(obstacle.width / 2, obstacle.height / 2, Math.max(0, obstacle.radius || 0));
  const dx = Math.abs(body.x - obstacle.x - obstacle.width / 2) - (obstacle.width / 2 - radius);
  const dy = Math.abs(body.y - obstacle.y - obstacle.height / 2) - (obstacle.height / 2 - radius);
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
}

function assertObstaclesClear(state, selectedBody) {
  assert.ok(Array.isArray(state.obstacles) && state.obstacles.length >= 3, 'title, clock and organizer should be physical obstacles');
  for (const body of selectedBody ? [selectedBody] : state.bodies) {
    for (const obstacle of state.obstacles) {
      assert.ok(obstacleDistance(body, obstacle) >= body.r - .6, `${body.id} should not penetrate ${obstacle.id}`);
    }
  }
}

async function setMotionPreference(page, paused) {
  await page.emulateMedia({ reducedMotion: paused ? 'reduce' : 'no-preference' });
  await page.waitForFunction(expected => window.JKZeroGravity.snapshot().paused === expected, paused);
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
  await page.waitForFunction(() => window.JKZeroGravity?.snapshot().bodies.length === 7 && !document.querySelector('.escenario').disabled && (!window.JKExperience || window.JKExperience.snapshot().entered), null, { timeout: 18000 });
  // Rare damage has dedicated deterministic coverage; keep energy/gesture QA repeatable.
  await page.evaluate(()=>{if(window.JKOrbLife)JKOrbLife.damageAfterBounce=damage=>damage;});
}

async function clickCore(page) {
  const point = await center(page, '.escenario');
  await page.mouse.click(point.x, point.y);
}

async function organizeSpheres(page,touch=false) {
  const button=page.locator('.pausa-orbitas');
  if(touch)await button.tap();else await button.click();
}

function assertHome(state, except) {
  if(state.motion==='orbiting'){
    const life=require('../shared/orb-life.js');
    state.bodies.forEach((body,i)=>{if(body.id===except)return;const point=life.orbitPoint(state.orbitLayout,i,state.orbitPhase);near(body.x,point.x,.7);near(body.y,point.y,.7);});
    return;
  }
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
  await page.waitForFunction(() => window.JKZeroGravity.snapshot().motion === 'resting' || window.JKZeroGravity.snapshot().motion === 'orbiting', null, { timeout: 6000 });
  return snapshot(page);
}

async function obstacleBounceAndFlash(page, obstacle, direction) {
  await setMotionPreference(page, true);
  const body = byClass(await snapshot(page), 'boton_color');
  const below = direction === 'up';
  await dragTo(page, '.boton_color', obstacle.x + obstacle.width / 2,
    below ? obstacle.y + obstacle.height + body.r + 130 : obstacle.y - body.r - 130);
  await setMotionPreference(page, false);
  const selector = /clock|reloj/.test(obstacle.id) ? '#reloj .clock-digits' : /title|titulo/.test(obstacle.id)
    ? `.title-letter:nth-child(${Number(obstacle.id.match(/\d+$/)[0]) + 1})` : '.pausa-orbitas';
  const baseline = await page.locator(selector).evaluate(node => ({ color: getComputedStyle(node).color, border: getComputedStyle(node).borderColor }));
  await page.evaluate(() => {
    window.__qaImpacts = [];
    window.__qaImpactListener = event => window.__qaImpacts.push(event.detail);
    window.addEventListener('jk:orb-impact', window.__qaImpactListener);
  });
  await page.locator('.boton_color').focus();
  await page.keyboard.press(below ? 'Shift+ArrowUp' : 'Shift+ArrowDown');
  await page.keyboard.press(below ? 'Shift+ArrowUp' : 'Shift+ArrowDown');
  const before = byClass(await snapshot(page), 'boton_color');
  assert.ok(below ? before.vy < -50 : before.vy > 50, 'native impulses should launch the sphere toward the obstacle');
  await page.waitForFunction(id => window.__qaImpacts.some(impact => impact.obstacleId === id && impact.id === 'boton_color'), obstacle.id, { timeout: 4000 });
  const bounced = await snapshot(page);
  const after = byClass(bounced, 'boton_color');
  assertObstaclesClear(bounced, after);
  near(Math.hypot(after.vx, after.vy), Math.hypot(before.vx, before.vy), .05);
  assert.ok(below ? after.vy > 40 : after.vy < -40, 'contact should reflect the actual travel direction');
  await page.waitForTimeout(90);
  const flash = await page.locator(selector).evaluate(node => ({ color: getComputedStyle(node).color, border: getComputedStyle(node).borderColor }));
  assert.notEqual(flash.color, baseline.color, `${obstacle.id} should take the sphere's color on impact`);
  await page.waitForFunction(({selector, baseline}) => {
    const style = getComputedStyle(document.querySelector(selector));
    return style.color === baseline.color && style.borderColor === baseline.border;
  }, { selector, baseline }, { timeout: 2200 });
  await page.evaluate(() => window.removeEventListener('jk:orb-impact', window.__qaImpactListener));
}

async function motionChecks(page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.reload();
  await ready(page);
  assert.equal((await snapshot(page)).motion, 'orbiting');
  await page.locator('.escenario').focus();
  for (let index = 0; index < 5; index++) await page.keyboard.press('Shift+ArrowRight');
  await drag(page, '.enlace-paca', -200, -25);
  await clickCore(page);
  assert.equal((await snapshot(page)).marchLevel,1);await page.waitForTimeout(430);
  await clickCore(page);
  assert.equal((await snapshot(page)).marchLevel,2);await page.waitForTimeout(430);
  const beforeBrake = await snapshot(page);
  const initialEnergy = energy(beforeBrake);
  await clickCore(page);
  assert.equal((await snapshot(page)).motion, 'braking');
  await page.waitForFunction(initial => {
    const current = JKZeroGravity.snapshot(), energy = JKOrbPhysics.kineticEnergy(current.bodies);
    return current.motion === 'braking' && energy > 0 && energy < initial * .99;
  }, initialEnergy, {timeout:10000});
  // Elastic contacts may transfer energy to one sphere while the whole system
  // brakes. Check total energy here, then verify every sphere stops below.
  const rested = await waitRest(page);
  near(energy(rested), 0, .01);
  assert.equal(await page.locator('.ventana').count(), 0);
  console.log('PASS Yin Yang marches gently, accelerates, then progressively brakes all seven spheres');

  await organizeSpheres(page);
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
  console.log('PASS native organize button returns to exact responsive homes after resize');

  // Isolate elastic motion from the galaxy's intentional background field.
  await page.locator('.boton_color').focus();await page.keyboard.press('Enter');
  await drag(page, '.enlace-paca', 0, -80);
  const free = await snapshot(page);
  assert.equal(free.motion, 'free');
  assert.ok(Math.hypot(byClass(free, 'enlace-paca').vx, byClass(free, 'enlace-paca').vy) > 50, 'throwing after rest should wake free physics: '+JSON.stringify({world:free.world,motion:free.motion,body:byClass(free, 'enlace-paca')}));
  const freeEnergy = energy(free);
  await page.waitForTimeout(550);
  near(energy(await snapshot(page)) / freeEnergy, 1, 1e-5);
  console.log('PASS throwing after brake/return wakes friction-free physics');

  const organize = page.getByRole('button', { name: /^Organizar burbujas/ });
  assert.equal(await organize.getAttribute('aria-pressed'), null, 'organize should be an action, not a second toggle mode');
  await organize.click();
  assert.equal((await snapshot(page)).motion, 'returning');
  assert.equal((await snapshot(page)).paused, false);
  await page.waitForTimeout(100);
  await organize.press('Enter');
  assertHome(await waitRest(page));
  assert.equal((await snapshot(page)).paused, false, 'repeated organization must preserve the single ordinary motion mode');
  console.log('PASS one organizer action and repeated keyboard activation return all spheres without toggling modes');

  await page.locator('.enlace-paca').focus();
  for (let index = 0; index < 4; index++) await page.keyboard.press('Shift+ArrowLeft');
  await organizeSpheres(page);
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
  for (let index = 0; index < 4; index++) await page.keyboard.press('Shift+ArrowLeft');
  await organizeSpheres(page);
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
    for (let index = 0; index < 4; index++) await page.keyboard.press('Shift+ArrowLeft');
  }
  await organizeSpheres(page);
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
  for (const name of ['PACA', 'FCT', 'JK', 'Vacatá']) assert.equal(await page.getByRole('link', { name: new RegExp(name) }).count(), 1, `${name} should retain an accessible button label`);
  console.log('PASS full-viewport physical bounds, integrated labels and clean footer');

  // Observe release before a later animation frame can transfer momentum on
  // contact. A slow headless driver may otherwise inspect a different collision.
  await page.evaluate(() => {
    window.__qaThrowRelease = null;
    document.querySelector('.enlace-paca').addEventListener('pointerup', () => {
      window.__qaThrowRelease = window.JKZeroGravity.snapshot();
    }, { once: true });
  });
  await drag(page, '.enlace-paca', -300, -20, 3);
  const fastThrow = await page.evaluate(() => window.__qaThrowRelease);
  assert.ok(fastThrow, 'the native pointer release must be observed');
  const maximum = await page.evaluate(() => window.JKOrbPhysics.MAX_SPEED);
  assert.ok(maximum <= 850, 'the faster old throw limit should be reduced');
  assert.ok(Math.hypot(byClass(fastThrow, 'enlace-paca').vx, byClass(fastThrow, 'enlace-paca').vy) > 60, 'a moderated throw should still retain useful momentum');
  for (const body of fastThrow.bodies) assert.ok(Math.hypot(body.vx, body.vy) <= maximum + .01, 'even a fast native release must obey the calmer speed cap');
  await page.getByRole('button', { name: /^Organizar burbujas/ }).click();
  assertHome(await waitRest(page));
  console.log('PASS fast native throws retain momentum while respecting the lower speed cap');

  await setMotionPreference(page, true);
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
  const pause = state.obstacles.find(obstacle => /pause|pausa|organiz/.test(obstacle.id));
  const title = state.obstacles.find(obstacle => /title|titulo/.test(obstacle.id));
  assert.ok(clock && pause && title, 'clock, organizer and title colliders should have stable diagnostic identities');
  for (const obstacle of [clock, pause, title]) {
    await dragTo(page, '.boton_color', obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2);
    const afterProjection = await snapshot(page);
    assertObstaclesClear(afterProjection, byClass(afterProjection, 'boton_color'));
    assert.equal(afterProjection.paused, true, 'dragging into a control must preserve the motion preference');
    assert.notEqual(afterProjection.motion, 'returning', 'a held drag into the organizer must not activate organization');
  }
  console.log('PASS held spheres project outside the title, clock and organizer');

  for (const [obstacle, direction] of [[clock, 'up'], [title, 'up'], [pause, 'down']]) await obstacleBounceAndFlash(page, obstacle, direction);
  console.log('PASS native obstacle impacts reflect elastically, flash their color and restore the clock/title/organizer');

  await setMotionPreference(page, true);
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
  // software-rendering latency part of native throw/organization assertions.
  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  await ready(page);
  await page.waitForFunction(() => document.body.classList.contains('orb-surfaces-ready') && window.JKOrbSurfaces?.snapshot().framesRendered > 0, null, { timeout: 30000 });
  const surface = await page.evaluate(() => window.JKOrbSurfaces.snapshot());
  assert.equal(surface.models, 7);
  assert.equal(surface.surfaceStyle, 'soft-glass');
  assert.equal(surface.lettering, 'Permanent Marker extruded neon');
  assert.equal(surface.rims, 0, 'glass spheres should not retain the old torus cages');
  assert.ok(surface.drawCalls > 0 && surface.triangles > 0, 'the integrated surfaces should render real geometry');
  assert.ok(surface.pixelRatio <= 1.25, 'mobile surface rendering should cap pixel density');
  assert.equal(await page.locator('.orb-surfaces-canvas').count(), 1, 'all seven spheres should share one WebGL canvas');
  const canvas = await page.locator('.orb-surfaces-canvas').boundingBox();
  near(canvas.x, 0); near(canvas.y, 0); near(canvas.width, 375); near(canvas.height, 667);
  for (const name of ['PACA', 'FCT', 'JK', 'Vacatá']) assert.equal(await page.getByRole('link', { name: new RegExp(name) }).count(), 1, '3D visuals must preserve native accessible link names');
  assert.equal(await page.locator('.enlace img').count(), 0);
  const point = await center(page, '.enlace-paca');
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  const pointerStyle = await page.locator('.enlace-paca').evaluate(node => {
    const style = getComputedStyle(node);
    return { outline: style.outlineStyle, width: parseFloat(style.outlineWidth), border: style.borderColor };
  });
  assert.ok(pointerStyle.outline === 'none' || pointerStyle.width === 0, 'pointer holds should not draw a focus outline');
  assert.ok(/rgba\([^)]*,\s*0\)|transparent/.test(pointerStyle.border), 'the native hit surface should not add a border to the glass mesh');
  await page.mouse.move(point.x + 14, point.y + 2);
  await page.mouse.up();
  await page.locator('.enlace-paca').focus();
  await page.keyboard.press('Shift+ArrowLeft');
  assert.equal(await page.locator('.enlace-paca').evaluate(node => node.matches(':focus-visible')), true, 'keyboard focus must remain discoverable');
  console.log('PASS one glass WebGL surface renders graffiti controls without cages or pointer outlines');

  await page.waitForFunction(() => window.JKDepthWallpaper?.status === 'ready', null, { timeout: 30000 });
  assert.equal(await page.locator('.depth-wallpaper').count(), 1);
  assert.equal(await page.locator('.depth-wallpaper, .orb-surfaces-canvas').count(), 2, 'background water must share its scene context rather than adding a third canvas');
  assert.equal(await page.evaluate(() => window.JKDepthWallpaper.water.enabled), false, 'reduced motion should suppress water distortion');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const fixedUi = await page.locator('.titulo, #reloj, .footer').evaluateAll(nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect();
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  }));
  await page.mouse.move(187, 90);
  await page.mouse.move(205, 96);
  await page.waitForFunction(() => window.JKDepthWallpaper.water.enabled && window.JKDepthWallpaper.water.activeRipples > 0, null, { timeout: 4000 });
  const water = await page.evaluate(() => window.JKDepthWallpaper.water);
  assert.equal(water.backend, 'webgl');
  assert.ok(water.activeRipples <= water.maxSources && water.maxSources <= 4);
  assert.ok(water.maxAmplitude >= 5 && water.maxAmplitude <= 9);
  assert.ok(water.targetSize.width * water.targetSize.height <= 640000, 'water should keep its render target bounded');
  for (const selector of ['.pagina', '.titulo', '#reloj', '.footer']) assert.equal(await page.locator(selector).evaluate(node => getComputedStyle(node).filter), 'none', 'water distortion must stay behind the UI');
  await page.mouse.move(320, 38);
  const unchangedUi = await page.locator('.titulo, #reloj, .footer').evaluateAll(nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect();
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  }));
  unchangedUi.forEach((rect, index) => Object.keys(rect).forEach(key => near(rect[key], fixedUi[index][key], .01)));
  await page.locator('.boton_color').press('Enter');
  await page.waitForFunction(() => !window.JKDepthWallpaper.water.enabled && window.JKDepthWallpaper.water.activeRipples === 0);
  assert.equal(await page.locator('.boton_color').getAttribute('aria-pressed'), 'true');
  console.log('PASS bounded background-only water follows the mouse and turns off in color/reduced modes');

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
  assert.equal(fallback.labelOpacity,'0','the preserved artwork already contains the full-size graffiti label');
  assert.ok(fallback.background.includes('orb-fallback/paca.webp'));
  await page.waitForFunction(()=>JKOrbSurfaces.status==='ready',null,{timeout:15000});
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
    assert.equal((await page.locator('h1').textContent()).replace(/\s+/g,''), 'JUANKA');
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
    await page.waitForFunction(hits => window.JKZeroGravity.snapshot().bodies.find(body => body.id === 'boton_color').wallHits > hits, beforeWall.wallHits, { timeout: 15000 });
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

    const organize = page.getByRole('button', { name: /^Organizar burbujas/ });
    assert.equal(await organize.getAttribute('aria-pressed'), null);
    await organize.click();
    assert.equal((await snapshot(page)).paused, false);
    assertHome(await waitRest(page));
    await page.locator('.boton_color').focus();
    await page.keyboard.press('Shift+ArrowLeft');
    await page.waitForTimeout(80);
    const keyed = byClass(await snapshot(page), 'boton_color');
    assert.ok(keyed.vx < 0, 'keyboard arrows should wake motion after organizing');
    await organize.press('Space');
    assertHome(await waitRest(page));
    assert.equal((await snapshot(page)).paused, false);
    assert.equal(await page.getByRole('button', { name: /Pausar movimiento|Activar movimiento/ }).count(), 0);
    console.log('PASS organizer click/keyboard actions preserve one mode and allow keyboard impulses');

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
    await organizeSpheres(mobile, true);
    assertHome(await waitRest(mobile));
    assert.equal(await mobile.locator('.ventana').count(), 0);
    console.log('PASS native phone organize button returns all controls without opening apps');
    await mobileContext.close();

    const reducedContext = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    await blockRenderers(reducedContext);
    const reduced = await reducedContext.newPage();
    reduced.on('pageerror', error => errors.push(error.message));
    await reduced.goto(base);
    await ready(reduced);
    assert.equal((await snapshot(reduced)).paused, true);
    await reduced.locator('.enlace-paca').focus();
    for (let index = 0; index < 4; index++) await reduced.keyboard.press('Shift+ArrowLeft');
    await reduced.getByRole('button', { name: /^Organizar burbujas/ }).click();
    const organizedReduced = await waitRest(reduced);
    assert.equal(organizedReduced.paused, true, 'organization should honor the reduced-motion preference');
    assertHome(organizedReduced);
    await reduced.locator('.enlace-paca').focus();
    await reduced.keyboard.press('Shift+ArrowLeft');
    await organizeSpheres(reduced, true);
    const reducedStart = Date.now();
    const reducedRest = await waitRest(reduced);
    assert.ok(Date.now() - reducedStart < 1200, 'reduced-motion return should complete promptly');
    assert.equal(reducedRest.paused, true);
    assertHome(reducedRest);
    assert.deepEqual(errors, []);
    console.log('PASS reduced-motion organization and touch use short returns without another UI mode');
    await reducedContext.close();
    await viewportChecks(browser);
    if (mode !== '--native') await surfaceChecks(browser);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
