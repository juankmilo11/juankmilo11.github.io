const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const out=process.env.PARK_QA_DIR||'/workspace/research/juanka-emergence',url=process.env.JK_QA_URL||'http://127.0.0.1:4173/',real=process.argv.includes('--real');
(async()=>{fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});try{
 for(const [width,height,reduced]of(real?[[1440,900,false],[390,844,true]]:[[1440,900,false],[390,844,false],[844,390,false],[320,320,false],[390,844,true]])){
  const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:.6,isMobile:width<1000,hasTouch:width<1000,reducedMotion:reduced?'reduce':'no-preference'});
  await c.route('**/shared/depth-wallpaper.js*',r=>r.abort());if(!real)await c.route('**/shared/orb-surfaces.js*',r=>r.abort());
  await c.addInitScript(()=>{window.arrivalSamples=[];addEventListener('jk:orbs-painted',e=>{if(window.arrivalSamples.length<600&&['emerging','returning'].includes(window.JKZeroGravity?.snapshot().motion))window.arrivalSamples.push({motion:JKZeroGravity.snapshot().motion,interactive:JKZeroGravity.snapshot().interactive,bodies:e.detail.bodies.map(b=>({x:b.x,y:b.y,reform:b.reform,depth:b.depth,displayed:window.JKOrbSurfaces?.getDisplayedBody(b.id)}))});});});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
  assert.equal(await p.locator('.tag-intro-grid,.tag-intro-lens,.intro-progress small,.boton_color,.enlace-admin').count(),0);
  assert.deepEqual(await p.locator('.enlace:not([hidden]) span').allTextContents(),['PACA','FCT','UNWIND','Divina Esencia']);assert.equal(await p.locator('.enlace[hidden]').count(),2);
  await p.waitForFunction(()=>JKExperience.snapshot().entered,null,{timeout:90000});
  const blocked=async()=>{
   const result=await p.evaluate(()=>{const link=document.querySelector('.enlace-paca');link.click();const key=new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true});link.dispatchEvent(key);link.dispatchEvent(new PointerEvent('pointerdown',{button:2,pointerType:'mouse',bubbles:true,cancelable:true}));return{windows:document.querySelectorAll('.ventana').length,prevented:key.defaultPrevented,held:JKZeroGravity.snapshot().bodies.some(b=>b.held)};});
   assert.equal(result.windows,0);assert.equal(result.prevented,true);assert.equal(await p.locator('.enlaces').evaluate(e=>e.inert),true);
   if(real)assert.equal(await p.evaluate(()=>JKOrbSurfaces.snapshot().rightRotation),false);
  };
  if(!reduced){assert.equal(await p.evaluate(()=>JKZeroGravity.snapshot().interactive),false);await blocked();}
  await p.waitForFunction(()=>JKExperience.snapshot().interactive&&JKZeroGravity.snapshot().interactive,null,{timeout:90000});
  const initial=await p.evaluate(()=>JKZeroGravity.snapshot());assert.equal(initial.bodies.length,6);assert.equal(initial.motion,'orbiting');assert.ok(initial.bodies.every(b=>b.reform===1));
  if(real){assert.equal(await p.evaluate(()=>JKOrbSurfaces.snapshot().models),6);assert.equal(await p.evaluate(()=>JKOrbSurfaces.snapshot().cameraType),'PerspectiveCamera');}
  await p.mouse.move(200,220);if(width>=1000){const cursor=await p.locator('.cursor-dot').evaluate(e=>({w:getComputedStyle(e).width,h:getComputedStyle(e).height,image:getComputedStyle(e).backgroundImage}));assert.equal(cursor.w,'14px');assert.equal(cursor.h,'16px');assert.ok(cursor.image.includes('hikari-cursor.svg'));}
  await p.locator('.pausa-orbitas').click();
  assert.ok(await p.evaluate(()=>document.documentElement.style.getPropertyValue('--page-bg').startsWith('hsl(')));
  if(!reduced){assert.equal(await p.evaluate(()=>JKZeroGravity.snapshot().motion),'returning');await blocked();await p.waitForFunction(()=>{const s=JKZeroGravity.snapshot();return s.motion==='returning'&&s.bodies.slice(0,-1).every(b=>Math.hypot(b.x-s.orbitLayout.x,b.y-s.orbitLayout.y)<.2);},null,{timeout:90000});
   const gathered=await p.evaluate(()=>JKZeroGravity.snapshot());assert.ok(gathered.bodies.slice(0,-1).every(b=>b.depth<0&&b.reform<.2));await blocked();
   if(width===1440)await p.screenshot({path:path.join(out,real?'real-returning.png':'gathered.png')});
  }
  await p.waitForFunction(()=>JKExperience.snapshot().interactive&&JKZeroGravity.snapshot().interactive,null,{timeout:90000});
  const end=await p.evaluate(()=>({state:JKZeroGravity.snapshot(),samples:window.arrivalSamples}));assert.equal(end.state.motion,'orbiting');
  if(!reduced){const samples=end.samples.filter(s=>s.motion==='emerging');assert.ok(samples.length>3);for(let i=1;i<5;i++){const first=samples.findIndex(s=>s.bodies[i-1].reform>.02),next=samples.findIndex(s=>s.bodies[i].reform>.02);assert.ok(first>=0&&next>first,'Satellites must emerge in order');}assert.ok(end.samples.every(s=>s.interactive===false));if(real){const projected=end.samples.flatMap(s=>s.bodies.slice(0,-1)).map(b=>b.displayed).filter(b=>b&&b.worldRadius>5);assert.ok(projected.some(b=>b.projection<.65));assert.ok(projected.some(b=>b.projection>1.17));for(const b of projected)assert.ok(Math.abs(b.r/b.worldRadius-b.projection)<1e-6);}}
  if(reduced){
   const frozen=await p.evaluate(()=>JKZeroGravity.snapshot());assert.equal(frozen.paused,true);await p.waitForTimeout(150);assert.deepEqual(await p.evaluate(()=>JKZeroGravity.snapshot().bodies),frozen.bodies);
   await p.emulateMedia({reducedMotion:'no-preference'});await p.waitForFunction(()=>JKZeroGravity.snapshot().orbitPhase>0&&JKZeroGravity.snapshot().active,null,{timeout:30000});assert.equal(await p.evaluate(()=>JKExperience.snapshot().interactive),true);
   await p.emulateMedia({reducedMotion:'reduce'});await p.waitForTimeout(150);assert.equal(await p.evaluate(()=>JKZeroGravity.snapshot().paused),true);
  }
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
  if(width===1440||width===390)await p.screenshot({path:path.join(out,`${real?'real-':''}arrival-${width}-${reduced?'reduced':'motion'}.png`)});
  fs.writeFileSync(path.join(out,`${real?'real-':''}arrival-${width}-${height}.json`),JSON.stringify(end,null,2));await c.close();console.log(`PASS ${real?'real WebGL':'CSS fallback'} ${width}x${height}, reduced=${reduced}: sequential emergence, center gather, input gate and combined organizer`);
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
