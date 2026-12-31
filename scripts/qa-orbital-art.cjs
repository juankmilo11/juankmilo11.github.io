// Native hit targets follow actual perspective surfaces throughout the flight.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const out=process.env.PARK_QA_DIR||'/workspace/research/juanka-smooth',base=process.env.JK_QA_URL||'http://127.0.0.1:4173/';
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});try{
 for(const [width,height,webgl,reduced]of[[1000,700,true,false],[390,844,false,false],[844,390,false,true],[390,844,true,true]]){
  const c=await b.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<600,hasTouch:width<600,reducedMotion:reduced?'reduce':'no-preference'});if(!webgl)await c.route('**/shared/orb-surfaces.js*',r=>r.abort());else await c.route('**/shared/depth-wallpaper.js*',r=>r.fulfill({contentType:'application/javascript',body:"window.JKDepthWallpaper={status:'poster',prepare(){},draw(){return false},dispose(){},setBudget(){}};"}));
  await c.addInitScript(()=>{window.samples=[];addEventListener('jk:orbs-painted',e=>{if(['emerging','returning'].includes(e.detail.motion))samples.push({time:performance.now(),motion:e.detail.motion,interactive:JKZeroGravity.snapshot().interactive,depths:e.detail.bodies.slice(0,-1).map(b=>b.depth)});});});
  c.setDefaultTimeout(30000);const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.waitForFunction(()=>JKExperience.snapshot().entered,null,{timeout:120000});
  if(!reduced){assert.equal(await p.evaluate(()=>JKZeroGravity.snapshot().interactive),false);await p.evaluate(()=>document.querySelector('.enlace-unwind').click());assert.equal(await p.locator('.ventana').count(),0);}
  await p.waitForFunction(()=>JKZeroGravity.snapshot().interactive&&JKExperience.snapshot().interactive,null,{timeout:120000});console.log('READY',width,height,webgl,reduced);
  if(webgl){const s=await p.evaluate(()=>JKOrbSurfaces.snapshot());assert.equal(s.cameraType,'PerspectiveCamera');assert.equal(s.organizer3D,true);assert.ok(s.triangles<60000);assert.ok(s.drawCalls<=25);assert.ok(s.pixelRatio>=1);const mismatch=await p.evaluate(()=>Math.max(...JKZeroGravity.snapshot().bodies.map(b=>{const d=JKOrbSurfaces.getDisplayedBody(b.id),r=document.querySelector(`[data-orb-id="${b.id}"]`).getBoundingClientRect();return Math.max(Math.abs(r.x+r.width/2-d.x),Math.abs(r.y+r.height/2-d.y),Math.abs(r.width/2-d.r))})));assert.ok(mismatch<1.2,mismatch);}
  // The organizer remains a fixed native click target, outside draggable bodies.
  assert.equal(await p.evaluate(()=>JKZeroGravity.snapshot().bodies.some(b=>b.id.includes('pausa-orbitas'))),false);
  await p.locator('.pausa-orbitas').click();if(!reduced){assert.equal(await p.evaluate(()=>JKZeroGravity.snapshot().interactive),false);await p.evaluate(()=>document.querySelector('.enlace-unwind').click());assert.equal(await p.locator('.ventana').count(),0);}
  await p.waitForFunction(()=>JKZeroGravity.snapshot().interactive,null,{timeout:120000});
  if(!reduced){const samples=await p.evaluate(()=>window.samples);for(const motion of['emerging','returning']){const s=samples.filter(x=>x.motion===motion),seconds=(s.at(-1).time-s[0].time)/1000;assert.ok(seconds>=(motion==='emerging'?16:9)&&seconds<=(motion==='emerging'?25:16),`${motion} ${seconds}s`);assert.ok(s.every(x=>!x.interactive));}assert.ok(samples.flatMap(s=>s.depths).some(d=>d>height*.5));assert.ok(samples.flatMap(s=>s.depths).some(d=>d<-height));}

  if(webgl&&!reduced){console.log('RETURN READY',width);
   const target=await p.evaluate(()=>{const bs=JKZeroGravity.snapshot().bodies.slice(0,-1),b=bs.reduce((a,b)=>a.depth>b.depth?a:b);return JKOrbSurfaces.getDisplayedBody(b.id);});
   await p.mouse.move(target.x,target.y);await p.mouse.down({button:'right'});await p.waitForFunction(()=>JKOrbSurfaces.snapshot().rightRotation);
   const pinned=await p.evaluate(()=>JKZeroGravity.snapshot()),q=await p.evaluate(id=>JKOrbSurfaces.snapshot().angularStates.find(s=>s.id===id).q,target.id);
   await p.mouse.move(target.x+60,target.y+35,{steps:8});await p.waitForTimeout(180);
   const turned=await p.evaluate(()=>({p:JKZeroGravity.snapshot(),s:JKOrbSurfaces.snapshot()}));
   assert.equal(turned.p.motion,'orbiting');assert.ok(turned.p.bodies.every(b=>!b.detached));assert.equal(turned.p.orbitPhase,pinned.orbitPhase);assert.notDeepEqual(turned.s.angularStates.find(s=>s.id===target.id).q,q);await p.mouse.up({button:'right'});console.log('RIGHT PASS');
   const draggable=await p.evaluate(id=>JKOrbSurfaces.getDisplayedBody(id),target.id);
   await p.mouse.move(draggable.x,draggable.y);await p.mouse.down();await p.mouse.move(draggable.x-100,draggable.y-70,{steps:12});await p.mouse.up();await p.waitForTimeout(180);
   const dragged=await p.evaluate(()=>JKZeroGravity.snapshot());assert.equal(dragged.motion,'orbiting');assert.equal(dragged.bodies.filter(b=>b.detached).length,1,'Only the dragged sphere may leave its orbit');
   const life=require('../shared/orb-life.js');dragged.bodies.forEach((b,i)=>{if(b.detached)return;const home=life.orbitPoint(dragged.orbitLayout,i,dragged.orbitPhase);assert.ok(Math.hypot(b.x-home.x,b.y-home.y)<.2,'Other satellites keep their exact structure');});
   await p.locator('.pausa-orbitas').click();assert.equal(await p.evaluate(()=>JKZeroGravity.snapshot().interactive),false);await p.waitForFunction(()=>JKZeroGravity.snapshot().interactive,null,{timeout:30000});assert.ok((await p.evaluate(()=>JKZeroGravity.snapshot().bodies)).every(b=>!b.detached));
   await p.mouse.move(100,100);await p.mouse.move(500,400,{steps:8});await p.waitForTimeout(250);const cursor=await p.evaluate(()=>JKExperience.snapshot().cursor);assert.equal(cursor.kind,'black-kanji-red-delayed-shadow');assert.ok(Math.hypot(cursor.shadowX-cursor.x,cursor.shadowY-cursor.y)<=13.1);assert.equal(await p.locator('.kinetic-trail,.kanji-light-field').count(),0);
  }
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);await p.screenshot({path:`${out}/orbits-${width}-${webgl?'webgl':'css'}.png`});console.log(`PASS ${width}x${height}: deep spatial flights, blocked input, synced hit targets, sphere organizer, bounded draw budget`);await c.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
