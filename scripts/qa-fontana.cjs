const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const fs = require('node:fs');
const url = process.env.JK_QA_URL || 'http://127.0.0.1:4173/';
const out = process.env.PARK_QA_DIR || '/workspace/research/fontana-park';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const snapshot = page => page.evaluate(() => ({ status: JKDepthWallpaper.status, paused: JKDepthWallpaper.paused,
  park: JKDepthWallpaper.park, quality:JKDepthWallpaper.quality, water: JKDepthWallpaper.water, draws: JKDepthWallpaper.drawCalls }));
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  const results = [];
  try {
    for (const viewport of (process.env.PARK_QA_FALLBACK_ONLY?[]:[{ width: 1440, height: 900 }, { width: 390, height: 844 }])) {
      const mobile = viewport.width < 500;
      // Cloud uses a two-core software GPU. Keep the real CSS viewport while
      // bounding its raster cost; this is functional QA, not a device FPS claim.
      const context = await browser.newContext({ viewport, deviceScaleFactor: .6, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' });
      // Test the host's real fullscreen window/pause lifecycle without compiling
      // the unchanged perfume application on the same two-core software GPU.
      await context.route('https://divina-esencia-juankmilo.pages.dev/**', route => route.fulfill({contentType:'text/html',body:'<!doctype html><title>Divina Esencia · host lifecycle fixture</title><p>Contenido de la ventana</p>'}));
      const page = await context.newPage(), errors = [], media = [];
      page.on('pageerror', error => {errors.push(error.message);console.log('PAGEERROR',error.message);});
      page.on('request', request => { if (/fontana\/.+\.(gif|mp4)(?:\?|$)/.test(request.url())) media.push(request.url()); });
      await page.goto(url, { waitUntil: 'load' });
      await page.waitForFunction(() => window.JKExperience?.snapshot().interactive && JKDepthWallpaper.status === 'poster', null, { timeout: 90000 });
      console.log('Static poster ready', viewport);
      assert.equal((await snapshot(page)).paused, true);
      assert.equal(await page.locator('.depth-wallpaper').count(), 0, 'Reduced motion must not allocate a background WebGL context');
      assert.deepEqual(media, [], 'Reduced motion does not download animated media');
      // Change preferences after the initial static frame has actually painted,
      // matching an OS preference change while viewing the page.
      await page.waitForFunction(()=>JKOrbSurfaces.snapshot().framesRendered>0,null,{timeout:90000});
      await page.screenshot({path:`${out}/reduced-${mobile?'mobile':'desktop'}.png`});
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.waitForFunction(() => (JKDepthWallpaper.status === 'ready' && JKDepthWallpaper.park?.time > .04)||(JKDepthWallpaper.quality.mode==='video'&&document.querySelector('.depth-background-video')?.readyState>=2&&!document.querySelector('.depth-background-video').paused), null, { timeout: 90000 }).catch(async error=>{console.log('DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({status:JKDepthWallpaper.status,recovery:JKDepthWallpaper.recovery,park:JKDepthWallpaper.park,paused:JKDepthWallpaper.paused,hidden:document.hidden,cats:JKYinCats.assetStatus,catError:JKYinCats.assetError,orb:JKOrbSurfaces.snapshot().framesRendered}))));throw error;});
      console.log('Animated scene ready', viewport);
      const active = await snapshot(page);
      assert.equal(await page.evaluate(() => JKDepthWallpaper.sceneName), 'fontana-park');
      if(active.quality.mode==='3d'){assert.equal(active.park.representation,'modeled-3d');assert.equal(active.park.usesPhotograph,false);assert.ok(active.park.layers>=27);assert.ok(active.draws<=180);assert.ok(active.park.actors.every(a=>/^(cyclist|car-|family|couple|friends|grandparents)/.test(a.name)));}else assert.equal(active.quality.mode,'video');
      if(active.water.targetSize)assert.ok(active.water.targetSize.width * active.water.targetSize.height <= 1202000);
      if(active.park)assert.ok(active.park.crop.left < .34 && active.park.crop.left + active.park.crop.x > .34);
      assert.equal(await page.locator('.enlace:not([hidden])').count(), 3);await page.waitForFunction(()=>JKYinCats.assetStatus==='ready'&&JKOrbSurfaces.snapshot().framesRendered>0,null,{timeout:90000});assert.equal(await page.evaluate(()=>JKOrbSurfaces.snapshot().yinAsset),'ready');
      if (!mobile) {
        await page.mouse.move(30, 760);await page.mouse.move(180, 720, { steps: 7 });
        await page.waitForTimeout(150);
        assert.equal((await snapshot(page)).water.enabled,false);assert.equal((await snapshot(page)).water.renderCount,0);assert.equal(await page.locator('.depth-water-canvas').count(),0);
      }
      await page.screenshot({ path: `${out}/home-${mobile ? 'mobile' : 'desktop'}.png` });
      // A real window must suspend both wallpaper and spheres and keep full viewport.
      await page.locator('.enlace-divina').click({ force: true });
      await page.waitForFunction(() => JKDepthWallpaper.paused);
      const paused = await page.evaluate(()=>JKDepthWallpaper.park?.time??document.querySelector('.depth-background-video').currentTime);
      await sleep(300);
      assert.ok(Math.abs(await page.evaluate(()=>JKDepthWallpaper.park?.time??document.querySelector('.depth-background-video').currentTime)-paused)<.08);
      await page.waitForFunction(() => !document.querySelector('.ventana-divina')?.getAnimations().some(animation => animation.playState === 'running'));
      const rect = await page.locator('.ventana-divina').boundingBox();
      assert.equal(rect.width, viewport.width);assert.equal(rect.height, viewport.height);
      assert.equal(await page.locator('.ventana-divina .abrir-pestana').getAttribute('href'), 'https://divina-esencia-juankmilo.pages.dev/');
      await page.locator('.ventana-divina .cerrar-ventana').click();
      await page.waitForFunction(previous => !JKDepthWallpaper.paused && (JKDepthWallpaper.park?.time??document.querySelector('.depth-background-video').currentTime) !== previous, paused, { timeout: 30000 });
      // Deliver the browser visibility event through the same read-only property
      // the module consumes; headless Chromium has no native tab-strip switch.
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true });document.dispatchEvent(new Event('visibilitychange')); });
      const hidden=await page.evaluate(()=>JKDepthWallpaper.park?.time??document.querySelector('.depth-background-video').currentTime);await sleep(250);
      assert.ok(Math.abs(await page.evaluate(()=>JKDepthWallpaper.park?.time??document.querySelector('.depth-background-video').currentTime)-hidden)<.08);
      await page.evaluate(() => { delete document.hidden;document.dispatchEvent(new Event('visibilitychange')); });
      await page.waitForFunction(previous => (JKDepthWallpaper.park?.time??document.querySelector('.depth-background-video').currentTime) !== previous, hidden);
      // Color mode owns the full page until the yin yang resumes the park.
      await page.evaluate(() => window.dispatchEvent(new CustomEvent('jk:wallpaper-color')));
      assert.equal((await snapshot(page)).status, 'color');
      await page.evaluate(() => window.dispatchEvent(new CustomEvent('jk:wallpaper', { detail: { index: 0 } })));
      await page.waitForFunction(() => !JKDepthWallpaper.paused && ['ready','fallback'].includes(JKDepthWallpaper.status));
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.waitForFunction(()=>{const v=document.querySelector('.depth-background-video');return !v?.getAttribute('src')||v.paused;},null,{timeout:10000});
      assert.equal((await snapshot(page)).paused, true);
      // Repeat within this same document: a cached video must also stop when
      // the compositor delays MediaQueryList notifications on a later cycle.
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.waitForFunction(()=>!JKDepthWallpaper.paused&&['3d','video'].includes(JKDepthWallpaper.quality.mode),null,{timeout:30000});
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.waitForFunction(()=>{const v=document.querySelector('.depth-background-video');return !v?.getAttribute('src')||v.paused;},null,{timeout:10000});
      assert.equal(await page.locator('body.fondo-oscurecido').count(), 0);
      assert.equal(media.some(name => name.includes('.gif')), false, 'Never decode the downloadable GIF behind the scene');
      assert.deepEqual(errors, []);
      results.push({ viewport, active, reducedStatic: true, appPause: true, appFullScreen: true, errors });
      await context.close();
    }
    if(process.env.PARK_QA_SCENE_ONLY){fs.writeFileSync(out+'/scene-results.json',JSON.stringify({results},null,2));console.log('PASS reconstructed park + anatomical cats: PC/mobile, controls, reduced motion, lifecycle');return;}
    // Texture/engine failure keeps a playable, silent video; video failure keeps a rendered poster.
    const fallback = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    // Isolate the fallback lifecycle from the separate sphere engine in this fault test.
    await fallback.route('**/shared/orb-surfaces.js*', route => route.abort());
    await fallback.route('**/img/fondos/fontana/materials/grass.webp', route => route.abort());
    const page = await fallback.newPage();await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => JKExperience.snapshot().entered && JKDepthWallpaper.status === 'fallback' && document.querySelector('.depth-background-video')?.readyState >= 2, null, { timeout: 90000 });
    await page.waitForFunction(() => !document.querySelector('.depth-background-video').paused);
    const video = await page.locator('.depth-background-video').evaluate(element => ({ muted: element.muted, loop: element.loop, inline: element.playsInline, time: element.currentTime }));
    assert.equal(video.muted, true);assert.equal(video.loop, true);assert.equal(video.inline, true);
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('jk:app-focus', { detail: { open: true } })));
    assert.equal(await page.locator('.depth-background-video').evaluate(element => element.paused), true);
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('jk:app-focus', { detail: { open: false } })));
    await page.waitForFunction(() => !document.querySelector('.depth-background-video').paused);
    await page.locator('.depth-background-video').evaluate(element => element.dispatchEvent(new Event('error')));
    const poster = await page.locator('.depth-gif-water').evaluate(element => getComputedStyle(element).backgroundImage);
    assert.ok(poster.includes('poster-mobile.webp'));
    await page.screenshot({ path: out + '/fallback-mobile.png' });
    await fallback.close();
    // A missing model must preserve the interactive core and all other spheres.
    const missingCats=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:.6,reducedMotion:'reduce'});
    await missingCats.route('**/shared/depth-wallpaper.js*',route=>route.abort());
    await missingCats.route('**/shared/assets/sleeping-cats/*.glb*',route=>route.abort());
    const catsPage=await missingCats.newPage(),catErrors=[];catsPage.on('pageerror',error=>catErrors.push(error.message));
    await catsPage.goto(url,{waitUntil:'load'});
    await catsPage.waitForFunction(()=>JKYinCats.assetStatus==='fallback'&&JKOrbSurfaces.snapshot().framesRendered>0,null,{timeout:90000}).catch(async error=>{console.log('CAT FALLBACK DIAGNOSTIC',await catsPage.evaluate(()=>({asset:JKYinCats.assetStatus,error:JKYinCats.assetError,orbs:JKOrbSurfaces.snapshot()})));throw error;});
    assert.equal(await catsPage.evaluate(()=>JKOrbSurfaces.snapshot().models),5);assert.deepEqual(catErrors,[]);
    await missingCats.close();
    fs.writeFileSync(out + '/browser-results.json', JSON.stringify({ results, fallback: { video, poster: true, missingCatModel:true } }, null, 2));
    console.log('PASS Fontana: adaptive background + real cat WebGL, 1440/390, stable defined view, full-screen apps, lifecycle, reduced motion, no GIF decoder, MP4 and poster fallbacks');
  } finally { await browser.close(); }
})().catch(error => { console.error(error);process.exitCode = 1; });
