const {chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const url=process.env.PACA_DEPLOYMENT_URL||'http://127.0.0.1:3000/pages/paula/';
(async()=>{const browser=await chromium.launch({executablePath:process.env.PACA_BROWSER_EXECUTABLE||'/usr/bin/chromium',headless:true});try{
 fs.mkdirSync('dist/qa-visibility',{recursive:true});
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await page.locator('#paca-intro').waitFor({state:'detached'});
  await page.locator('.portrait-coin').scrollIntoViewIfNeeded();await page.waitForTimeout(1200);
  const coin=page.locator('.portrait-coin'),box=await coin.boundingBox();
  // Physical click works on the floating portrait without requiring a stationary locator.
  await page.mouse.click(box.x+box.width/2,box.y+box.height/2);await page.waitForTimeout(160);
  const turn=await page.locator('.portrait-rotor').evaluate(el=>({animations:el.getAnimations().map(a=>a.playState),matrix:getComputedStyle(el).transform}));
  assert.ok(turn.animations.includes('running'),'First interaction starts a real rotation transition');
  await page.waitForTimeout(900);assert.equal(await coin.getAttribute('aria-pressed'),'true');
  await coin.press('Enter');await page.waitForTimeout(900);assert.equal(await coin.getAttribute('aria-pressed'),'false');
  // Simulate the missing observer callback from an interrupted entrance.
  await page.evaluate(()=>{document.querySelectorAll('.reveal').forEach(el=>{el.classList.remove('is-revealed');el.style.animation='none';});});
  for(const selector of ['#catalogo .section-heading','#servicios .section-heading','.artist-copy','.faq>div:first-child']){
   await page.locator(selector).scrollIntoViewIfNeeded();
   assert.equal(await page.locator(selector).evaluate(el=>getComputedStyle(el).opacity),'1','Interrupted entrance keeps text visible');
  }
  await page.locator('.catalog-stream').scrollIntoViewIfNeeded();
  const background=await page.locator('.catalog-atmosphere').evaluate(el=>({blur:getComputedStyle(el).filter,opacity:+getComputedStyle(el).opacity}));
  assert.equal(background.blur,'blur(7px)');assert.ok(background.opacity>=.8);
  await page.locator('.catalog-stream').focus();await page.locator('.catalog-stream').press('Home');
  await page.waitForTimeout(1100);await page.screenshot({path:`dist/qa-visibility/catalog-${width}.png`});
  await page.mouse.move(160,220);await page.waitForTimeout(700);
  const flower=await page.locator('.cursor-blossom').boundingBox();assert.ok(Math.abs(flower.x+flower.width/2-160)<1&&Math.abs(flower.y+flower.height/2-220)<1,'Flower is centred on pointer');
  await page.locator('.paca-story-image').scrollIntoViewIfNeeded();
  const signature=page.locator('.paula-signature');
  assert.ok(await signature.evaluate(el=>getComputedStyle(el).filter.includes('drop-shadow')));
  assert.equal(await signature.evaluate(el=>getComputedStyle(el).animationName),'signature-neon');
  await page.screenshot({path:`dist/qa-visibility/neon-${width}.png`});
  await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await signature.evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.deepEqual(errors,[]);await page.close();console.log(`OK ${width}px: first coin turn, fail-open text, visible background, centred cursor and neon/reduced motion`);
 }
 // No observer support must also leave headings visible.
 const page=await browser.newPage();await page.addInitScript(()=>delete window.IntersectionObserver);await page.goto(url);
 assert.equal(await page.locator('#catalog-title').evaluate(el=>getComputedStyle(el).opacity),'1');await page.close();
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
