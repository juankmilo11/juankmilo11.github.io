// Real browser scheduler, atlas loading, pause/resume and full off-screen exits.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const root=process.env.JK_QA_URL||'http://127.0.0.1:4173/';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
 for(const[w,h]of[[1440,900],[390,844]]){
 const p=await b.newPage({viewport:{width:w,height:h}}),errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
 await p.route(root,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="shared/desktop-depth.css"><div class="fondo-pantalla"></div><script src="shared/depth-wallpaper.js"></script>'}));
 await p.addInitScript(()=>{Math.random=()=>window.activityRandom||0;});await p.clock.install();await p.goto(root);await p.waitForFunction(()=>JKDepthWallpaper.status==='poster');
 await p.clock.runFor(25000);assert.equal(await p.locator('.park-activity').count(),0);
 await p.clock.runFor(1100);await p.waitForFunction(()=>document.querySelector('.park-activity .park-actor'));
 for(let i=0;i<7;i++){
  assert.equal(await p.locator('.park-activity').count(),1);assert.equal(await p.evaluate(()=>JKDepthWallpaper.park.concurrentActivities),1);
  const before=await p.locator('.park-activity').evaluate(n=>{const a=n.getAnimations()[0];a.pause();a.currentTime=0;const r=n.getBoundingClientRect();return {left:r.left,right:r.right}});assert.ok(before.right<0||before.left>w,'Activity starts entirely beyond the screen');
  await p.evaluate(()=>dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:true}})));assert.ok(await p.evaluate(()=>document.querySelector('.park-activity').getAnimations().every(a=>a.playState==='paused')));
  await p.evaluate(()=>dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:false}})));
  if(i===0){await p.locator('.park-activity').evaluate(n=>n.getAnimations()[0].currentTime=11000);await p.screenshot({path:`/workspace/research/juanka-smooth/activity-${w}.png`});}
  await p.evaluate(()=>{const n=document.querySelector('.park-activity'),a=n.getAnimations()[0];a.pause();a.currentTime=a.effect.getTiming().duration-1;});assert.ok(await p.locator('.park-activity').evaluate(n=>{const r=n.getBoundingClientRect();return r.left>innerWidth||r.right<0}),'Activity finishes entirely beyond the opposite edge');
  await p.evaluate(()=>document.querySelector('.park-activity').getAnimations()[0].finish());await p.waitForFunction(()=>JKDepthWallpaper.park.active===null);
  assert.equal(await p.locator('.park-activity,.park-occlusion').count(),0);await p.clock.runFor(44000);assert.equal(await p.locator('.park-activity').count(),0);
  await p.evaluate(i=>window.activityRandom=(i%5+.1)/5,i);await p.clock.runFor(47000);await p.waitForFunction(()=>document.querySelector('.park-activity .park-actor'));
 }
 assert.deepEqual(errors,[]);assert.equal(requests.filter(u=>/\.mp4|\.gif|three\.module|fontana-park\.js/.test(u)).length,0);assert.equal(await p.locator('canvas,video').count(),0);
 await p.emulateMedia({reducedMotion:'reduce'});await p.waitForFunction(()=>JKDepthWallpaper.paused&&JKDepthWallpaper.park.active===null);assert.equal(await p.locator('.park-activity').count(),0);console.log(`PASS ${w}x${h}: exclusive actor lifecycle, 45–90s quiet, pause, full crossings, no WebGL/video background`);await p.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
