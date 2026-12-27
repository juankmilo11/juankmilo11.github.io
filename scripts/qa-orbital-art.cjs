// Native hit targets follow actual perspective surfaces throughout the flight.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const out=process.env.PARK_QA_DIR||'/workspace/research/juanka-smooth',base=process.env.JK_QA_URL||'http://127.0.0.1:4173/';
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});try{
 for(const [width,height,webgl,reduced]of[[1000,700,true,false],[390,844,false,false],[844,390,false,true],[390,844,true,true]]){
  const c=await b.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<600,hasTouch:width<600,reducedMotion:reduced?'reduce':'no-preference'});if(!webgl)await c.route('**/shared/orb-surfaces.js*',r=>r.abort());
  await c.addInitScript(()=>{window.samples=[];addEventListener('jk:orbs-painted',e=>{if(['emerging','returning'].includes(e.detail.motion))samples.push({time:performance.now(),motion:e.detail.motion,interactive:JKZeroGravity.snapshot().interactive,depths:e.detail.bodies.slice(0,-1).map(b=>b.depth)});});});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.waitForFunction(()=>JKExperience.snapshot().entered,null,{timeout:120000});
  if(!reduced){assert.equal(await p.evaluate(()=>JKZeroGravity.snapshot().interactive),false);await p.evaluate(()=>document.querySelector('.enlace-unwind').click());assert.equal(await p.locator('.ventana').count(),0);}
  await p.waitForFunction(()=>JKZeroGravity.snapshot().interactive&&JKExperience.snapshot().interactive,null,{timeout:120000});
  if(webgl){const s=await p.evaluate(()=>JKOrbSurfaces.snapshot());assert.equal(s.cameraType,'PerspectiveCamera');assert.equal(s.organizer3D,true);assert.ok(s.triangles<60000);assert.ok(s.drawCalls<=25);assert.ok(s.pixelRatio>=1);const mismatch=await p.evaluate(()=>Math.max(...JKZeroGravity.snapshot().bodies.map(b=>{const d=JKOrbSurfaces.getDisplayedBody(b.id),r=document.querySelector(`[data-orb-id="${b.id}"]`).getBoundingClientRect();return Math.max(Math.abs(r.x+r.width/2-d.x),Math.abs(r.y+r.height/2-d.y),Math.abs(r.width/2-d.r))})));assert.ok(mismatch<1.2,mismatch);}
  // The organizer remains a fixed native click target, outside draggable bodies.
  assert.equal(await p.evaluate(()=>JKZeroGravity.snapshot().bodies.some(b=>b.id.includes('pausa-orbitas'))),false);
  await p.locator('.pausa-orbitas').click();if(!reduced){assert.equal(await p.evaluate(()=>JKZeroGravity.snapshot().interactive),false);await p.evaluate(()=>document.querySelector('.enlace-unwind').click());assert.equal(await p.locator('.ventana').count(),0);}
  await p.waitForFunction(()=>JKZeroGravity.snapshot().interactive,null,{timeout:120000});
  if(!reduced){const samples=await p.evaluate(()=>window.samples);for(const motion of['emerging','returning']){const s=samples.filter(x=>x.motion===motion),seconds=(s.at(-1).time-s[0].time)/1000;assert.ok(seconds>=4.8&&seconds<12,`${motion} ${seconds}s`);assert.ok(s.every(x=>!x.interactive));}assert.ok(samples.flatMap(s=>s.depths).some(d=>d>height*.5));assert.ok(samples.flatMap(s=>s.depths).some(d=>d<-height));}
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);await p.screenshot({path:`${out}/orbits-${width}-${webgl?'webgl':'css'}.png`});console.log(`PASS ${width}x${height}: short physical-depth flights, blocked input, synced hit targets, sphere organizer, bounded draw budget`);await c.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
