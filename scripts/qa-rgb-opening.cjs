const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const visual=process.argv.includes('--visual'),base='http://127.0.0.1:3000';
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});try{
 const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:visual?'reduce':'no-preference'});
 if(!visual){await context.route(/\/shared\/(orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());await context.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());}
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base,{waitUntil:'domcontentloaded'});
 assert.equal(await p.locator('.cinema-slice').count(),20);assert.equal(await p.locator('.cinema-wind').count(),18);
 if(!visual){await p.waitForTimeout(1650);await p.screenshot({path:'/tmp/jk-xp-intro.png'});}
 await p.waitForFunction(()=>JKExperience.snapshot().entered,null,{timeout:12000});
 const intro=await p.evaluate(()=>JKExperience.snapshot());assert.equal(intro.totalMilliseconds,visual?2880:8700);
 if(!visual)assert.ok(intro.enteredMilliseconds>=8700&&intro.enteredMilliseconds<9400,`intro lasted ${intro.enteredMilliseconds}`);
 assert.equal(await p.locator('.titulo').evaluate(n=>n.classList.contains('titulo-glitch')),false);
 assert.equal(await p.locator('.title-letter').first().evaluate(n=>getComputedStyle(n,'::before').display),'none');
 assert.ok((await p.locator('.title-trigger').evaluate(n=>getComputedStyle(n,'::before').maskImage)).includes('juanka-tag.png'));
 assert.equal(await p.locator('.paint-drip').count(),3);assert.equal(await p.locator('.title-trigger').evaluate(n=>getComputedStyle(n).outlineStyle),'none');
 await p.evaluate(()=>JKOrbLife.damageAfterBounce=d=>d);
 if(visual)await p.waitForFunction(()=>JKOrbSurfaces.snapshot().framesRendered>0,null,{timeout:30000});
 const orb=p.locator('.enlace-paca'),box=await orb.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
 await p.mouse.move(x,y);await p.waitForFunction(()=>JKOrbEffects.snapshot().orbitParticles>0);
 const before=await p.evaluate(()=>JKOrbEffects.snapshot());await p.mouse.down();
 for(let i=1;i<=8;i++){await p.mouse.move(x-i*16,y+i*5);await p.waitForTimeout(18);}
 await p.waitForFunction(()=>{const e=JKOrbEffects.snapshot(),raw=JKZeroGravity.snapshot().bodies.find(b=>b.id==='enlace enlace-paca'),b=window.JKOrbSurfaces?.getDisplayedBody?.(raw.id)||raw;return e.orbitCenter&&Math.hypot(e.orbitCenter.x-b.x,e.orbitCenter.y-b.y)<3;},null,{timeout:15000});
 const after=await p.evaluate(()=>JKOrbEffects.snapshot());assert.ok(Math.hypot(after.orbitCenter.x-before.orbitCenter.x,after.orbitCenter.y-before.orbitCenter.y)>60);assert.notEqual(after.orbitRgbHue,before.orbitRgbHue);
 await p.mouse.up();await p.screenshot({path:visual?'/tmp/jk-rgb-tracking-3d.png':'/tmp/jk-rgb-tracking.png'});
 for(let i=0;i<3;i++){await p.locator('.title-trigger').click();await p.waitForTimeout(430);}
 assert.equal(await p.locator('.titulo').evaluate(n=>n.classList.contains('titulo-glitch')),true);
 await p.keyboard.down('a');await p.waitForFunction(()=>JKClockShip.snapshot().deploy===1,null,{timeout:15000});await p.keyboard.up('a');
 const fins=p.locator('.cruiser-fin-top path').nth(1);const color=await fins.evaluate(n=>getComputedStyle(n).fill);await p.waitForTimeout(350);assert.notEqual(await fins.evaluate(n=>getComputedStyle(n).fill),color);
 assert.equal(await p.locator('[title]:not(iframe)').count(),0);
 assert.equal(await p.locator('.title-trigger').evaluate(n=>getComputedStyle(n).outlineStyle),'none');
 assert.deepEqual(errors,[]);console.log(`PASS ${visual?'WebGL':'native'}: XP focus depth intro, calm continuous dripping tag, no tooltips/frame, attached RGB orbitals and RGB fins`);
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
