const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const out=process.env.PARK_QA_DIR||'/tmp/fontana-autoplay';fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});try{
 const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:.6});
 await c.route('**/shared/orb-surfaces.js*',r=>r.abort());
 await c.addInitScript(()=>{const play=HTMLMediaElement.prototype.play;let activated=false;addEventListener('pointerdown',e=>{if(e.isTrusted&&e.button===0)activated=true;},{capture:true});window.deniedAutoPlay=0;HTMLMediaElement.prototype.play=function(...args){if(!activated){window.deniedAutoPlay++;return Promise.reject(new DOMException('QA: gesture required','NotAllowedError'));}return play.apply(this,args);};});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(process.env.JK_QA_URL||'http://127.0.0.1:4173/');
 await p.waitForFunction(()=>window.JKExperience?.snapshot().entered&&window.deniedAutoPlay>0&&document.querySelector('.depth-background-video')?.getAttribute('src'),null,{timeout:60000});
 assert.equal(await p.locator('.depth-background-video').evaluate(v=>v.paused),true);
 await p.touchscreen.tap(20,640);
 const resumed=await p.waitForFunction(()=>!document.querySelector('.depth-background-video').paused&&document.querySelector('.depth-background-video').currentTime>.04,null,{timeout:4000}).then(()=>true,()=>false);
 const result=await p.evaluate(()=>({paused:document.querySelector('.depth-background-video').paused,denied:window.deniedAutoPlay,effect:JKDepthWallpaper.water.enabled}));
 fs.writeFileSync(out+'/autoplay-'+(resumed?'pass':'failed')+'.json',JSON.stringify({resumed,result,errors},null,2));
 assert.equal(resumed,true,'A trusted touch resumes blocked ambient video');assert.equal(result.effect,false);
 await p.evaluate(()=>dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:true}})));await p.waitForFunction(()=>document.querySelector('video').paused);await p.touchscreen.tap(20,640);assert.equal(await p.locator('video').evaluate(v=>v.paused),true);
 await p.evaluate(()=>dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:false}})));await p.waitForFunction(()=>!document.querySelector('video').paused);
 await p.emulateMedia({reducedMotion:'reduce'});await p.waitForFunction(()=>!document.querySelector('video').getAttribute('src'),null,{timeout:10000});await p.touchscreen.tap(20,640);assert.equal(await p.locator('video').getAttribute('src'),null);assert.deepEqual(errors,[]);console.log('PASS blocked autoplay resumes on touch; app pause and reduced motion respected; no pointer effect');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
