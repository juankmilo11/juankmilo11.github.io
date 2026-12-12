// Real input + deterministic wall probability; no production state mutation.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.JK_QA_URL||'http://127.0.0.1:3000';
const visual=process.argv.includes('--visual');
const state=p=>p.evaluate(()=>JKZeroGravity.snapshot());
async function ready(p){await p.waitForFunction(()=>JKExperience?.snapshot().entered,null,{timeout:30000});}
async function place(p,selector,x,y){
  const r=await p.locator(selector).boundingBox();
  await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();
  await p.mouse.move(x,y,{steps:14});await p.waitForTimeout(300);await p.mouse.up();
}
async function split(p,id){
  if((await state(p)).bodies.find(b=>b.id===id)?.broken)return;
  const selector=`[data-orb-id="${id}"]`;
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForFunction(()=>JKZeroGravity.snapshot().paused);
  const snapshot=await state(p),target=snapshot.bodies.find(b=>b.id===id);
  if(target.generation===2){
    // Leaves intentionally have no input. Inject one wall callback through the
    // real solver interface to verify the controller's terminal damage branch.
    await p.evaluate(id=>{
      const step=JKOrbPhysics.step;
      JKOrbPhysics.step=(bodies,dt,options)=>{
        if(!options.onWall)return step(bodies,dt,options);
        JKOrbPhysics.step=step;
        step(bodies,dt,options);
        const leaf=bodies.find(b=>b.id===id);
        if(leaf&&options.onWall){JKOrbLife.damageAfterBounce=()=>1;options.onWall(leaf);JKOrbLife.damageAfterBounce=()=>0;}
      };
    },id);
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.locator('.escenario:not(.orb-child)').focus();await p.keyboard.press('Enter');
    await p.waitForFunction(id=>JKZeroGravity.snapshot().bodies.find(b=>b.id===id)?.broken,id);
    await p.evaluate(()=>JKOrbLife.damageAfterBounce=()=>0);return;
  }
  const x=target.r+2;
  let y=150;
  for(let candidate=150;candidate<snapshot.bounds.height-120;candidate+=35){
    if(snapshot.bodies.every(b=>b.id===id||b.broken||Math.hypot(b.x-x,b.y-candidate)>b.r+target.r+35)){y=candidate;break;}
  }
  await place(p,selector,x,y);
  await p.evaluate(()=>{JKOrbLife.damageAfterBounce=()=>1;});
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.waitForFunction(()=>!JKZeroGravity.snapshot().paused);
  await p.locator(selector).focus();
  for(let i=0;i<3;i++)await p.keyboard.press('Shift+ArrowLeft');
  await p.waitForFunction(id=>JKZeroGravity.snapshot().bodies.find(b=>b.id===id)?.broken,id,{timeout:15000}).catch(async error=>{console.error('split state',await state(p));throw error;});
  await p.evaluate(()=>JKOrbLife.damageAfterBounce=()=>0);
}
(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  try{
    const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:visual?'reduce':'no-preference'});
    if(!visual&&!process.argv.includes('--webgl')){await context.route(/\/shared\/(orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());await context.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());}
    if(process.argv.includes('--webgl')){await context.route(/\/shared\/depth-wallpaper\.js/,r=>r.abort());await context.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());}
    const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base);await ready(p);
    await p.evaluate(()=>JKOrbLife.damageAfterBounce=()=>0);
    if(visual){
      await p.waitForFunction(()=>JKOrbSurfaces.status==='ready',null,{timeout:30000});
      const surface=await p.evaluate(()=>JKOrbSurfaces.snapshot());
      assert.equal(surface.surfaces[6].opacity,1);
      assert.ok(surface.surfaces.slice(0,6).every(s=>s.opacity<=.6));
      assert.equal(surface.opaqueYin,true);
      const title=await p.locator('.titulo').boundingBox();
      assert.equal(title.width,90);assert.equal(title.height,30);
      const bg=await p.evaluate(()=>({water:JKDepthWallpaper.water,canvas:document.querySelector('.depth-wallpaper')?.width,blur:getComputedStyle(document.querySelector('.menu_superior')).backdropFilter}));
      assert.ok(!bg.blur.includes('blur'));
      assert.equal(bg.water.targetSize.width,bg.canvas);
      await p.mouse.move(0,0);await p.screenshot({path:'/tmp/jk-spheres-desktop.png'});
      console.log('PASS quarter-size JUANKA, opaque spherical Yin Yang and full-resolution wallpaper');
      await context.close();
      const mobile=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
      const m=await mobile.newPage();m.on('pageerror',e=>errors.push(e.message));
      await m.goto(base);await m.waitForTimeout(3800);await m.screenshot({path:'/tmp/jk-focus-intro.png'});await ready(m);await m.waitForTimeout(2200);
      await m.waitForFunction(()=>JKOrbSurfaces.status==='ready'&&JKDepthWallpaper.status==='ready',null,{timeout:30000});
      const size=await m.locator('.titulo').boundingBox();assert.ok(size.width>=42.5&&size.width<=52.5);
      const perf=await m.evaluate(()=>({s:JKOrbSurfaces.snapshot(),water:JKDepthWallpaper.water,canvases:document.querySelectorAll('canvas').length}));
      assert.ok(perf.s.pixelRatio<=1.25);assert.ok(perf.water.targetSize.width*perf.water.targetSize.height<=1200000);
      assert.equal(await m.locator('.desktop-focus-veil').count(),0);
      await m.screenshot({path:'/tmp/jk-spheres-mobile.png'});
      await m.waitForFunction(()=>JKPixelRunner.snapshot().runs>=1,null,{timeout:25000});
      assert.ok(await m.locator('.pixel-runner').count()<=1);
      console.log('PASS mobile 3D rendering, bounded resolution and occasional compositor-only hopping cube');
      await mobile.close();
    }else{
      const intro=await p.evaluate(()=>JKExperience.snapshot());
      assert.equal(intro.focusMilliseconds,2000);assert.equal(intro.closingMilliseconds,2000);assert.equal(intro.totalMilliseconds,8700);
      const initial=(await state(p)).bodies;
      assert.ok(initial.every(b=>!b.vx&&!b.vy));
      await split(p,'boton_color');
      let s=await state(p),children=s.bodies.filter(b=>b.parentId==='boton_color');
      assert.equal(children.length,2);assert.ok(children.every(b=>b.functional&&b.generation===1&&b.r<initial[0].r));
      assert.equal(await p.locator('.orb-cracked').count(),0);
      assert.equal(await p.locator('[data-orb-id="boton_color"]').isVisible(),false);
      if(process.argv.includes('--webgl')){await p.waitForFunction(()=>JKOrbSurfaces.snapshot().descendants>=2);assert.equal(await p.evaluate(()=>JKOrbSurfaces.status),'ready');}
      // A descendant must still trigger the actual original control.
      const child=children[0];await p.waitForTimeout(500);
      await p.locator(`[data-orb-id="${child.id}"]`).focus();await p.keyboard.press('Enter');
      assert.equal(await p.locator('body').evaluate(n=>!n.classList.contains('fondo-gif')),true);
      await p.mouse.move(0,0);const childRect=await p.locator(`[data-orb-id="${child.id}"]`).boundingBox();
      await p.mouse.move(childRect.x+childRect.width/2,childRect.y+childRect.height/2);
      await p.waitForFunction(()=>JKOrbEffects.snapshot().orbitParticles>0);
      const orbit=await p.evaluate(()=>JKOrbEffects.snapshot());
      assert.equal(orbit.orbitTrajectories,false);assert.equal(orbit.frontSegments,0);assert.equal(orbit.backSegments,0);
      console.log('PASS functional children, independent hover electrons and no orbit lines');
      for(const c of children)await split(p,c.id);
      s=await state(p);const leaves=s.bodies.filter(b=>b.generation===2&&b.sourceId==='boton_color');
      assert.equal(leaves.length,4);assert.ok(leaves.every(b=>!b.functional&&!b.broken));
      assert.equal(await p.locator('.orb-decorative[data-orb-id^="boton_color~"]').count(),4);
      assert.equal(await p.locator('.orb-decorative').evaluateAll(ns=>ns.every(n=>n.inert&&getComputedStyle(n).pointerEvents==='none')),true);
      assert.equal(s.bodies.filter(b=>b.sourceId==='boton_color').length,7);
      const ropes=await p.evaluate(()=>JKOrbEffects.snapshot());
      assert.ok(ropes.stringBodies.every(r=>!r.id.includes('escenario')));
      assert.equal(ropes.strings,9); // Five other originals plus four small leaves.
      await split(p,leaves[0].id);
      s=await state(p);
      assert.equal(s.bodies.find(b=>b.id===leaves[0].id).broken,true);
      assert.equal(s.bodies.filter(b=>b.parentId===leaves[0].id).length,0);
      assert.equal(s.bodies.filter(b=>b.sourceId==='boton_color').length,7);
      assert.equal(await p.evaluate(()=>JKOrbEffects.snapshot().strings),8);
      if(process.argv.includes('--webgl')){await p.waitForFunction(()=>JKZeroGravity.snapshot().bodies.filter(b=>b.generation===2&&!b.broken).every(b=>JKOrbSurfaces.getDisplayedBody(b.id)?.r>0));await p.screenshot({path:'/tmp/jk-divided-3d.png'});}
      await p.setViewportSize({width:760,height:760});
      await p.waitForFunction(()=>JKZeroGravity.snapshot().bounds.width===760);
      assert.ok((await state(p)).bodies.every(b=>b.x>=b.r-.01&&b.x<=760-b.r+.01));
      await p.locator('.pausa-orbitas').click();
      await p.waitForFunction(()=>JKZeroGravity.snapshot().motion==='resting',null,{timeout:process.argv.includes('--webgl')?18000:7000});
      s=await state(p);assert.equal(s.bodies.length,7);assert.ok(s.bodies.every(b=>!b.broken&&b.generation===0&&b.reform===1));
      assert.equal(await p.locator('.orb-child').count(),0);
      assert.equal(await p.locator('[data-orb-id="boton_color"]').evaluate(n=>n.inert),false);
      assert.equal((await p.evaluate(()=>JKOrbEffects.snapshot())).shards,0);
      if(process.argv.includes('--webgl')){await p.waitForFunction(()=>JKOrbSurfaces.snapshot().descendants===0);assert.equal(await p.evaluate(()=>JKOrbSurfaces.status),'ready');}
      console.log('PASS terminal leaves burst without new descendants, knots/strings exclude Yin Yang and full restoration releases descendants');
      await context.close();
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
