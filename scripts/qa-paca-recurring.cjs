const{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch({executablePath:process.env.PACA_BROWSER_EXECUTABLE||'/usr/bin/chromium',headless:true});try{fs.mkdirSync('dist/qa-recurring',{recursive:true});
for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(process.env.PACA_DEPLOYMENT_URL||'http://127.0.0.1:3000/pages/paula/');await p.locator('#paca-intro').waitFor({state:'detached'});
 await p.waitForFunction(()=>document.querySelector('#hero-title').dataset.textReplay==='1',null,{timeout:8500});
 await p.waitForFunction(()=>document.querySelector('#hero-title').classList.contains('is-stippling'));
 await p.locator('.catalog-stream').scrollIntoViewIfNeeded();await p.waitForFunction(()=>document.querySelector('#catalogo').dataset.galleryState==='ready');
 const stage=p.locator('.catalog-stream'),x=await stage.getAttribute('data-float-x'),y=await stage.getAttribute('data-float-y');
 await p.waitForTimeout(800);assert.notEqual(await stage.getAttribute('data-float-x'),x);assert.notEqual(await stage.getAttribute('data-float-y'),y);
 await p.locator('#catalogo .section-heading').scrollIntoViewIfNeeded();
 await p.waitForFunction(()=>+document.querySelector('#catalogo .section-heading').dataset.textReplay>0,null,{timeout:5500});
 await p.locator('.portrait-coin').scrollIntoViewIfNeeded();const coin=p.locator('.portrait-coin'),first=await coin.getAttribute('aria-pressed');
 await p.waitForFunction(()=>document.querySelector('.portrait-invite').getAnimations().some(a=>a.effect.getTiming().duration===650&&a.playState==='running'),null,{timeout:5200});
 assert.equal(await coin.getAttribute('aria-pressed'),first,'Anticipation happens before the flip');
 await p.waitForFunction(before=>document.querySelector('.portrait-coin').getAttribute('aria-pressed')!==before,first,{timeout:2000});
 await coin.press('Enter');
 await p.locator('#paca-story-title').scrollIntoViewIfNeeded();await p.waitForFunction(()=>document.querySelector('#paca-story-title').classList.contains('is-stippling'));
 assert.equal(await p.locator('#paca-story-title .hero-stipple').evaluate(el=>getComputedStyle(el).opacity),'1');
 await p.screenshot({path:`dist/qa-recurring/story-particles-${width}.png`});
 await p.waitForFunction(()=>+document.querySelector('#paca-story-title').dataset.textReplay>0,null,{timeout:5500});
 await p.locator('.paca-story-copy .motion-toggle').click();const count=await p.locator('#paca-story-title').getAttribute('data-text-replay');await p.waitForTimeout(4200);assert.equal(await p.locator('#paca-story-title').getAttribute('data-text-replay'),count);
 await p.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));assert.equal(await p.locator('.hero-stipple,.portrait-coin').count(),0);
 await p.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));assert.equal(await p.locator('.hero-stipple').count(),2);
 assert.deepEqual(errors,[]);await p.close();console.log('OK '+width+'px: 4s title/heading replay, shared footer particles, multi-axis drift, anticipation then flip, pause and lifecycle');
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
