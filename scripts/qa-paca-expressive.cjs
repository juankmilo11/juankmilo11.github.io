const{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({executablePath:process.env.PACA_BROWSER_EXECUTABLE||'/usr/bin/chromium',headless:true});try{
fs.mkdirSync('dist/qa-expressive',{recursive:true});
for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(process.env.PACA_DEPLOYMENT_URL||'http://127.0.0.1:3000/pages/paula/');await p.locator('#paca-intro').waitFor({state:'detached'});
 await p.waitForFunction(()=>document.querySelector('h1').classList.contains('is-stippling'));
 assert.equal(await p.locator('.hero-stipple').evaluate(el=>getComputedStyle(el).opacity),'1');
 assert.equal(await p.locator('.hero-title-live').evaluate(el=>getComputedStyle(el).opacity),'0');
 await p.screenshot({path:`dist/qa-expressive/particles-${width}.png`});
 await p.waitForFunction(()=>document.querySelector('#inicio').dataset.titleReveal==='complete');
 await p.locator('.circle-link').focus();await p.locator('.circle-link').press('Enter');
 await p.waitForFunction(()=>Math.abs(document.querySelector('#catalogo').getBoundingClientRect().top)<2);
 assert.ok(await p.locator('#inicio').evaluate(el=>el.getBoundingClientRect().bottom<=2));
 await p.waitForFunction(()=>document.querySelector('#catalogo .section-heading').classList.contains('is-revealed'));
 assert.equal(await p.locator('#catalogo .section-heading').evaluate(el=>getComputedStyle(el).animationName),'heading-wipe');
 await p.locator('.portrait-coin').scrollIntoViewIfNeeded();const coin=p.locator('.portrait-coin');
 assert.equal(await p.locator('.portrait-hint').count(),0);
 const first=await coin.getAttribute('aria-pressed');await p.waitForFunction(before=>document.querySelector('.portrait-coin').getAttribute('aria-pressed')!==before,first,{timeout:6500});
 await coin.press('Enter');const manual=await coin.getAttribute('aria-pressed');await p.waitForTimeout(1000);assert.equal(await coin.getAttribute('aria-pressed'),manual);
 await p.locator('.paca-story-image').scrollIntoViewIfNeeded();
 const boxes=await p.evaluate(()=>({image:document.querySelector('.paca-story-image').getBoundingClientRect().toJSON(),sig:document.querySelector('.paula-signature').getBoundingClientRect().toJSON()}));
 const overlap=boxes.sig.right-boxes.image.left;assert.ok(overlap>0&&overlap/boxes.sig.width<.32,'Only end of signature overlaps photo');
 await p.screenshot({path:`dist/qa-expressive/signature-${width}.png`});
 await p.emulateMedia({reducedMotion:'reduce'});const held=await coin.getAttribute('aria-pressed');await p.waitForTimeout(5200);assert.equal(await coin.getAttribute('aria-pressed'),held);
 assert.deepEqual(errors,[]);await p.close();console.log('OK '+width+'px: particles, complete anchor alignment, varied headings, 5s coin/manual/reduced, left signature');
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
