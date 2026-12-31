// Real shared renderer, plus deterministic inspection of each authored 3D activity.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.JK_QA_URL||'http://127.0.0.1:4173/';
const out=process.env.JK_QA_OUT||'/tmp';
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:900,height:640}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await p.route('**/qa-live-park',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><style>body{margin:0;background:#000}canvas{display:block;width:100vw;height:100vh}</style><script type="module">
   import * as T from '/pages/paula/js/vendor/three.module.js';
   import {loadFontanaPark} from '/shared/fontana-park.js';
   import {ACTIVITIES} from '/shared/park-timeline.js';
   const factory=await loadFontanaPark(T),park=factory.create({live:true,density:.2,lite:true}),renderer=new T.WebGLRenderer({antialias:true});
   renderer.setSize(720,512,false);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;document.body.append(renderer.domElement);
   park.resize(900,640);await renderer.compileAsync(park.scene,park.camera);
   let starts=[],t=.55;for(const e of ACTIVITIES){starts.push(t);t+=e.duration+e.gap;}
   window.fixture={park,renderer,ACTIVITIES,starts,T,
    draw(time,activityTime,daylight=1,paint=true){park.animate(time,{live:true,activityTime,daylight});if(paint)renderer.render(park.scene,park.camera);return park.snapshot();},
    transforms(){const a=[];park.scene.traverse(o=>{if(o.isBone)a.push(...o.quaternion.toArray());});return a;},
    visibleLayers(){return park.scene.children.filter(g=>g.children.some(o=>o.visible)).map(g=>g.name);}
   };fixture.draw(0,-1,0);window.fixtureReady=true;
  </script>`}));
  await p.goto(new URL('/qa-live-park',base).href);await p.waitForFunction(()=>window.fixtureReady,null,{timeout:120000});
  let night=await p.evaluate(()=>fixture.park.snapshot());assert.equal(night.cinema.event,null);assert.ok(night.cinema.nightLights.every(v=>v>20));assert.equal(night.cinema.insects,true);assert.ok(night.cinema.windowLight>4);
  await p.screenshot({path:out+'/park-night.png',timeout:120000});
  console.log('PASS rendered night, two lamps and upstairs light');
  const actors=await p.evaluate(()=>{
   const rows=[];for(let i=0;i<fixture.ACTIVITIES.length;i++){const e=fixture.ACTIVITIES[i],time=fixture.starts[i]+e.duration*.47;fixture.draw(time,time,1,false);const a=fixture.transforms();fixture.draw(time+.07,time+.07,1,false);const b=fixture.transforms();rows.push({kind:e.kind,...fixture.park.snapshot().cinema,articulated:a.some((v,j)=>Math.abs(v-b[j])>1e-6)});}return rows;
  });
  for(const a of actors){assert.equal(a.event,a.kind);assert.equal(a.daylight,1);assert.ok(a.nightLights.every(v=>v===0));assert.equal(a.insects,false);assert.equal(a.windowLight,0);assert.ok(a.actualDepth);assert.ok(a.windShaders>=4);if(['family','couple','friends','park-enter','park-exit'].includes(a.kind))assert.ok(a.articulated,'Walking skeleton moves: '+a.kind);}
  for(const kind of ['smoke','motorcycle','cat'])assert.ok(actors.find(a=>a.kind===kind)[kind]);
  await p.evaluate(()=>{const i=fixture.ACTIVITIES.findIndex(e=>e.kind==='motorcycle'),t=fixture.starts[i]+6;fixture.draw(t,t,1);});await p.screenshot({path:out+'/park-motorcycle.png',timeout:120000});
  await p.evaluate(()=>{const i=fixture.ACTIVITIES.findIndex(e=>e.kind==='smoke'),t=fixture.starts[i]+6;fixture.draw(t,t,1);});await p.screenshot({path:out+'/park-smoke.png',timeout:120000});
  await p.setViewportSize({width:390,height:844});await p.evaluate(()=>{fixture.renderer.setSize(390,844,false);fixture.park.resize(390,844);const i=fixture.ACTIVITIES.findIndex(e=>e.kind==='cat'),t=fixture.starts[i]+9;fixture.draw(t,t,1);});await p.screenshot({path:out+'/park-cat-mobile.png',timeout:120000});
  const rolling=await p.evaluate(()=>{const i=fixture.ACTIVITIES.findIndex(e=>e.kind==='bicycle'),t=fixture.starts[i]+6;fixture.draw(t,t,1,false);const wheels=[];fixture.park.scene.traverse(o=>{if(o.name==='bicycle wheel')wheels.push(o);});const a=wheels.map(o=>o.rotation.z);fixture.draw(t+.01,t+.01,1,false);return wheels.every((o,j)=>o.rotation.z<a[j]);});assert.ok(rolling,'Reverse-direction cyclist pedals and rolls forward in its own frame');
  assert.deepEqual(errors,[]);console.log(JSON.stringify({liveModels:actors.map(a=>a.kind),nightLamps:night.cinema.nightLights,dayLamps:[0,0],articulated:true,windShaders:night.cinema.windShaders,actualDepth:true}));await p.close();if(process.argv.includes('--models-only'))return;

  // Full-page integration: only ONE canvas/context renders park AND satellites.
  const page=await browser.newPage({viewport:{width:900,height:640}});const pageErrors=[];page.on('pageerror',e=>pageErrors.push(e.message));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.JKOrbSurfaces?.status==='ready',null,{timeout:120000});
  const intro=await page.evaluate(()=>({s:JKExperience.snapshot(),tag:document.querySelectorAll('.night-tag img').length,frame:document.querySelectorAll('.tag-ticket,.intro-progress span').length,canvas:document.querySelectorAll('canvas.orb-surfaces-canvas').length,black:document.querySelector('.intro-iris-backdrop rect[mask]')?.getAttribute('fill')}));
  assert.equal(intro.tag,3);assert.equal(intro.frame,0);assert.equal(intro.canvas,1);assert.equal(intro.black,'#000');
  await page.waitForFunction(()=>JKExperience.snapshot().entered,null,{timeout:120000});
  await page.waitForFunction(()=>JKDepthWallpaper.park.daylight===1&&JKZeroGravity.snapshot().interactive,null,{timeout:120000});
  const final=await page.evaluate(()=>({park:JKDepthWallpaper.park,quality:JKDepthWallpaper.quality,orbs:JKOrbSurfaces.snapshot(),motion:JKZeroGravity.snapshot().motion,particles:document.querySelectorAll('.intro-particles').length}));
  assert.equal(final.quality.mode,'shared-live-3d');assert.equal(final.park.sharedRenderer,true);assert.equal(final.motion,'orbiting');assert.equal(final.particles,0);assert.equal(final.orbs.status,'ready');assert.equal(final.orbs.yinAsset,'ready');assert.deepEqual(pageErrors,[]);
  await page.screenshot({path:out+'/juanka-live-day.png',timeout:120000});console.log(JSON.stringify({sharedContext:true,nightToDay:true,quality:final.quality,orbits:final.motion,yinAsset:final.orbs.yinAsset,particleCleanup:true}));await page.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
