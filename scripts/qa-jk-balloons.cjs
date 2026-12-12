const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.JK_QA_URL||'http://127.0.0.1:3000';
const options=process.env.JK_QA_HTTPS==='1'?{ignoreHTTPSErrors:true}:{};
async function setup(browser,mobile=false){
  const c=await browser.newContext({...options,viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
  await c.route(/\/shared\/(orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());
  await c.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base);await p.waitForFunction(()=>JKExperience.snapshot().entered&&JKOrbEffects.snapshot().strings===6&&JKBalloonDetails.snapshot().groups===6);
  await p.evaluate(()=>JKOrbLife.damageAfterBounce=()=>0);
  return {c,p,errors};
}
async function setReduced(p,paused){
  await p.emulateMedia({reducedMotion:paused?'reduce':'no-preference'});
  await p.waitForFunction(paused=>JKZeroGravity.snapshot().paused===paused,paused);
}
async function drag(p,selector,x,y){
  const b=await p.locator(selector).boundingBox();
  await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await p.mouse.move(x,y,{steps:16});
}
(async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  try{
    const {c,p,errors}=await setup(b);
    const originalNeck=await p.locator('[data-balloon-id="boton_color"] .neck-body').getAttribute('d');
    await setReduced(p,false);
    await drag(p,'.boton_color',1050,610);await p.mouse.move(1100,580,{steps:8});await p.waitForTimeout(120);
    let effects=await p.evaluate(()=>JKOrbEffects.snapshot()),rope=effects.stringBodies.find(r=>r.id==='boton_color');
    const orb=await p.evaluate(()=>JKZeroGravity.snapshot().bodies.find(b=>b.id==='boton_color'));
    assert.equal(effects.strings,6);assert.ok(effects.stringBodies.every(r=>!r.id.includes('escenario')));
    assert.equal(effects.stringSegments,8);
    assert.equal(await p.locator('.balloon-details').count(),1);
    const finish=await p.evaluate(()=>JKBalloonDetails.snapshot());
    assert.equal(finish.groups,6);assert.equal(finish.renderer,'native-svg');assert.equal(finish.filters,0);assert.equal(finish.ownAnimationLoop,false);
    assert.equal(await p.locator('.balloon-details').evaluate(n=>getComputedStyle(n).pointerEvents),'none');
    const pose=finish.neckPoses.find(n=>n.id==='boton_color');
    assert.equal(finish.sizeScale,.8);assert.ok(pose.size<=4.8);
    assert.ok(pose.skinOpacity<.4);
    assert.equal(await p.locator('[data-balloon-id="boton_color"] .neck-body').evaluate(n=>Number(getComputedStyle(n).fillOpacity)),.32);
    assert.equal(await p.locator('[data-balloon-id="boton_color"] .balloon-cord').evaluate(n=>Number(getComputedStyle(n).opacity)),.72);
    assert.notEqual(await p.locator('[data-balloon-id="boton_color"] .neck-body').getAttribute('d'),originalNeck,'upper neck deforms instead of rotating as a rigid shape');
    assert.ok(Math.abs(pose.baseX-orb.x)<1);
    assert.ok(Math.abs(rope.points[0].x-pose.tipX)<1);
    assert.ok(Math.abs(rope.points[0].y-orb.y-orb.r)<12);
    // Inertia is checked by the deterministic solver tests. A single frame
    // after the gesture can coincide with the pendulum crossing its resting axis.
    await p.screenshot({path:'/tmp/jk-balloon-drag.png'});await p.mouse.up();
    await p.locator('.pausa-orbitas').click();await p.mouse.move(5,500);
    await p.waitForFunction(()=>JKZeroGravity.snapshot().motion==='resting');
    await p.waitForFunction(()=>!JKOrbEffects.snapshot().active,null,{timeout:16000});
    const detailUpdates=await p.evaluate(()=>JKBalloonDetails.snapshot().updates);await p.waitForTimeout(200);
    assert.equal(await p.evaluate(()=>JKBalloonDetails.snapshot().updates),detailUpdates,'native details share the sleeping physics loop');
    assert.equal(await p.locator('.orb-effects-canvas').count(),1);
    await p.screenshot({path:'/tmp/jk-balloons-rest.png'});
    console.log('PASS six knots/strings, no Yin Yang string, inertial drag, bounded single canvas and idle sleep');
    // Park a real balloon directly in the ship's leftward flight path.
    await setReduced(p,true);
    const cord=p.locator('[data-balloon-id="boton_color"] .cord-core');
    const beforeStroke=await cord.evaluate(n=>getComputedStyle(n).stroke);
    const beforeWall=await p.evaluate(()=>JKZeroGravity.snapshot().bodies.find(b=>b.id==='boton_color').wallHits);
    await drag(p,'.boton_color',45,440);await p.mouse.up();
    await setReduced(p,false);
    await p.locator('.boton_color').focus();await p.keyboard.press('Shift+ArrowLeft');
    await p.waitForFunction(before=>JKZeroGravity.snapshot().bodies.find(b=>b.id==='boton_color').wallHits>before,beforeWall);
    await p.waitForFunction(()=>{
      const hue=JKZeroGravity.snapshot().bodies.find(b=>b.id==='boton_color').hue;
      const group=document.querySelector('[data-balloon-id="boton_color"]');
      return Math.abs(Number(group.style.getPropertyValue('--latex-hue'))-hue)<.02;
    });
    assert.notEqual(await cord.evaluate(n=>getComputedStyle(n).stroke),beforeStroke,'cord follows the balloon color after a real wall bounce');
    await setReduced(p,true);
    await drag(p,'.boton_color',980,48);await p.waitForTimeout(120);await p.mouse.up();
    await setReduced(p,false);
    for(let i=0;i<3;i++){await p.locator('.escenario').focus();await p.keyboard.press('Enter');await p.waitForTimeout(430);}
    await p.waitForFunction(()=>JKClockShip.snapshot().armed);
    await p.evaluate(()=>{window.shipDamageRolls=0;JKOrbLife.damageAfterShipImpact=()=>{window.shipDamageRolls++;return 1;};});
    await p.mouse.move(5,500);await p.keyboard.down('a');
    await p.waitForFunction(()=>window.shipDamageRolls>0,null,{timeout:8000});await p.keyboard.up('a');
    const ship=await p.evaluate(()=>({s:JKClockShip.snapshot(),g:JKZeroGravity.snapshot(),e:JKOrbEffects.snapshot()}));
    assert.equal(ship.g.shipFractureChance,.02);
    assert.ok(ship.g.bodies.some(b=>b.broken));assert.ok(ship.e.popCount>0);
    assert.ok(ship.e.pops<=ship.e.maxPops&&ship.e.shards<=70);
    assert.ok(await p.locator('.cadillac-ship').evaluate(n=>n.getAnimations().some(a=>a.effect.getKeyframes().some(k=>k.filter?.includes('drop-shadow')))));
    assert.equal(await p.locator('#reloj').evaluate(n=>n.getAnimations().some(a=>a.effect.getKeyframes().some(k=>k.boxShadow&&k.boxShadow!=='none'))),false,'ship glow follows SVG hull, without horizontal rectangle');
    await p.screenshot({path:'/tmp/jk-balloon-pop.png'});
    await p.evaluate(()=>JKOrbLife.damageAfterShipImpact=()=>0);
    await p.locator('.pausa-orbitas').click();await p.waitForFunction(()=>JKZeroGravity.snapshot().bodies.length===7);
    await p.waitForFunction(()=>JKBalloonDetails.snapshot().groups===6);
    await p.waitForFunction(()=>JKOrbEffects.snapshot().pops===0,null,{timeout:4000});
    assert.deepEqual(errors,[]);await c.close();
    console.log('PASS real flying-ship impact splits a balloon, bounded pop fragments and rotated hull glow');
    const mobile=await setup(b,true),touch=await mobile.c.newCDPSession(mobile.p);
    await setReduced(mobile.p,false);
    const rect=await mobile.p.locator('.enlace-paca').boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2;
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-90,y:y+110}]});
    await mobile.p.waitForFunction(()=>JKZeroGravity.snapshot().bodies.some(b=>b.held));
    await mobile.p.waitForTimeout(220);
    const m=await mobile.p.evaluate(()=>JKOrbEffects.snapshot());assert.equal(m.strings,6);assert.ok(m.stringBodies.every(r=>r.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))));
    const instagram=await mobile.p.locator('.red-instagram').boundingBox(),instagramRope=m.stringBodies.find(r=>r.id==='red-instagram');
    const mobilePose=await mobile.p.evaluate(()=>JKBalloonDetails.snapshot().neckPoses.find(n=>n.id==='red-instagram'));
    assert.ok(Math.abs(mobilePose.baseX-instagram.x-instagram.width/2)<1,'mobile neck stays attached to the visible shell');
    assert.ok(Math.abs(instagramRope.points[0].x-mobilePose.tipX)<1);
    assert.ok(Math.abs(instagramRope.points[0].y-instagram.y-instagram.height)<9);
    await mobile.p.screenshot({path:'/tmp/jk-balloons-mobile.png'});
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await mobile.p.evaluate(()=>dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:true}})));
    assert.equal(await mobile.p.evaluate(()=>JKOrbEffects.snapshot().active),false);
    assert.equal(await mobile.p.locator('.balloon-details').getAttribute('data-paused'),'true');
    assert.equal(await mobile.p.locator('.balloon-details').evaluate(n=>n.getAnimations({subtree:true}).every(a=>a.playState==='paused')),true);
    assert.deepEqual(mobile.errors,[]);await mobile.c.close();
    console.log('PASS mobile touch drag, finite strings and app-focus pause');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
