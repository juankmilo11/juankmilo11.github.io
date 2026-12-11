const assert=require('node:assert/strict');
const{chromium}=require('playwright');
const base=process.env.JK_QA_URL||'http://127.0.0.1:3000';
async function ready(p){await p.goto(base,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>JKExperience.snapshot().entered,null,{timeout:30000});}
async function both(p){await p.waitForFunction(()=>JKOrbSurfaces.status==='ready'&&JKDepthWallpaper.status==='ready',null,{timeout:25000});}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const errors=[];
  const c=await b.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
  await c.route(/\/vendor\/three\.module\.js/,r=>new URL(r.request().url()).searchParams.has('jk-retry')?r.continue():r.abort());
  await c.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await ready(p);await both(p);
  let state=await p.evaluate(()=>({orb:JKOrbSurfaces.snapshot(),bg:JKDepthWallpaper.recovery}));
  assert.equal(state.orb.retryCount,1);assert.equal(state.bg.retryCount,1);
  assert.equal(await p.locator('.orb-surfaces-canvas,.depth-wallpaper').count(),2);
  console.log('PASS initial engine download failure recovers both renderers; blocked GIFs do not block procedural backgrounds');
  await p.evaluate(()=>{
   for(const selector of ['.orb-surfaces-canvas','.depth-wallpaper']){
    const canvas=document.querySelector(selector),ext=canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
    if(!ext)throw new Error('Context-loss simulation unavailable');ext.loseContext();
   }
  });
  await p.waitForFunction(()=>JKOrbSurfaces.status==='fallback'&&JKDepthWallpaper.status==='fallback');
  await both(p);state=await p.evaluate(()=>({orb:JKOrbSurfaces.snapshot(),bg:JKDepthWallpaper.recovery}));
  assert.equal(state.orb.retryCount,2);assert.equal(state.bg.retryCount,2);
  assert.equal(await p.locator('.orb-surfaces-canvas,.depth-wallpaper').count(),2);
  assert.equal(state.orb.models,7);
  await p.screenshot({path:'/tmp/jk-recovered-3d.png'});
  console.log('PASS losing both GPU contexts restores the approved 3D scene with exactly two live canvases');
  await c.close();

  const f=await b.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
  let glyphs=0,engines=0;
  await f.route(/permanent-marker-outlines\.json/,r=>++glyphs===1?r.abort():r.continue());
  await f.route(/\/vendor\/three\.module\.js/,r=>{engines++;return r.continue();});
  const fp=await f.newPage();fp.on('pageerror',e=>errors.push(e.message));await ready(fp);await both(fp);
  assert.equal(glyphs,2);assert.equal(engines,1,'a failed lettering download must not reload a successful engine');
  assert.equal(await fp.evaluate(()=>JKOrbSurfaces.snapshot().retryCount),1);
  console.log('PASS lettering retry reuses the engine and restores full-size graffiti labels');
  await f.close();

  const fallback=await b.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
  await fallback.route(/\/vendor\/three\.module\.js/,r=>r.abort());
  const q=await fallback.newPage();q.on('pageerror',e=>errors.push(e.message));await ready(q);
  await q.waitForFunction(()=>JKOrbSurfaces.status==='fallback'&&JKDepthWallpaper.status==='fallback'&&JKOrbSurfaces.snapshot().retryCount===2&&!JKOrbSurfaces.snapshot().retryPending&&JKDepthWallpaper.recovery.retryCount===2&&!JKDepthWallpaper.recovery.retryPending);
  assert.equal(await q.evaluate(()=>JKOrbSurfaces.status),'fallback');
  const art=await q.locator('.enlace-paca').evaluate(n=>({image:getComputedStyle(n).backgroundImage,labelOpacity:getComputedStyle(n.querySelector('span')).opacity}));
  assert.ok(art.image.includes('/shared/assets/orb-fallback/paca.webp'));assert.equal(art.labelOpacity,'0');
  assert.equal(await q.getByRole('link',{name:'PACA',exact:true}).count(),1);
  await q.waitForFunction(()=>JKDepthWallpaper.water.media?.format==='mp4'&&JKDepthWallpaper.water.media.readyState>=2);
  assert.ok(await q.locator('.depth-background-video').evaluate(n=>n.src.endsWith('.mp4')));
  await q.screenshot({path:'/tmp/jk-preserved-fallback.png'});
  await q.locator('.enlace-paca').focus();await q.keyboard.press('Enter');await q.locator('.ventana-paca').waitFor();
  console.log('PASS unavailable GPU keeps matching spherical artwork, readable graffiti, original backgrounds and working controls; retries stay bounded');
  await fallback.close();assert.deepEqual(errors,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
