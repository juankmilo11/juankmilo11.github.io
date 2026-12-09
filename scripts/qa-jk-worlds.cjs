const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.JK_QA_URL || 'http://127.0.0.1:3000';
const mode = process.argv.includes('--visual') ? 'visual' : 'native';
const state = page => page.evaluate(()=>({ship:JKClockShip.snapshot(),experience:JKExperience.snapshot(),orbs:JKZeroGravity.snapshot()}));
async function ready(page){await page.waitForFunction(()=>window.JKExperience?.snapshot().entered,null,{timeout:20000});await page.evaluate(()=>{JKOrbLife.damageAfterBounce=damage=>damage;});}
async function unlock(page,touch=false){for(let i=0;i<3;i++){if(touch)await page.locator('.escenario').tap();else{await page.locator('.escenario').focus();await page.keyboard.press('Enter');}await page.waitForTimeout(430);}}
async function drive(page,key,duration){await page.keyboard.down(key);await page.waitForTimeout(duration);await page.keyboard.up(key);}
async function drag(page,selector,x,y){const box=await page.locator(selector).boundingBox();const start={x:box.x+box.width/2,y:box.y+box.height/2};await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(x,y,{steps:12});await page.waitForTimeout(30);await page.mouse.up();}
(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  try{
    const context=await browser.newContext({viewport:{width:1280,height:900}});
    if(mode==='native'){
      await context.route(/\/shared\/(?:orb-surfaces|depth-wallpaper)\.js/,route=>route.abort());
      await context.route(/\/img\/fondos\/gif\d+\.gif/,route=>route.abort());
    }
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base);
    if(mode==='native'){
      assert.equal(await page.locator('.jk-intro').isVisible(),true);
      assert.equal((await state(page)).ship.launched,false);
      await drive(page,'a',80);
      assert.equal((await state(page)).ship.vx,0,'the clock waits for the launch signal');
      await page.screenshot({path:'/tmp/jk-intro.png'});
      await ready(page);
      assert.equal((await state(page)).experience.stage,'green');
      assert.equal(await page.locator('.jk-intro').isVisible(),false);
      assert.equal(await page.locator('.cinema-monogram').count(),1);
      assert.equal(await page.locator('.intro-traffic,.intro-mark').count(),0);
      console.log('PASS opaque cinematic JK arrival and resource launch gate');

      const colors=new Set(),fonts=new Set();
      for(let sample=0;sample<7;sample++){
        const style=await page.locator('.titulo').evaluate(node=>({color:getComputedStyle(node).color,font:getComputedStyle(node).fontFamily}));
        colors.add(style.color);fonts.add(style.font);await page.waitForTimeout(190);
      }
      assert.ok(colors.size>=3,'the tag must retain a colorful glitch');
      const tag=await page.evaluate(()=>({status:window.JKTagTitle?.status,tagged:document.querySelector('.titulo').classList.contains('title-tagged')}));
      if(tag.status==='ready')assert.equal(tag.tagged,true,'glitch should preserve the tag artwork');
      else assert.ok(fonts.size>=3,'fallback lettering should retain font variation');
      console.log('PASS colorful glitch with stable tag artwork or local font fallback');

      await page.mouse.move(300,250);await page.waitForTimeout(200);await page.mouse.move(650,350);
      await page.waitForTimeout(30);const trailing=(await state(page)).experience.cursor;
      assert.equal(trailing.visible,true);assert.ok(trailing.x<649&&trailing.x>300,'red marker should follow with a short delay');
      await page.waitForFunction(()=>Math.abs(JKExperience.snapshot().cursor.x-650)<2,null,{timeout:3000});
      assert.equal(await page.locator('.cursor-dot').evaluate(node=>getComputedStyle(node).pointerEvents),'none');
      console.log('PASS visible red pointer marker with eased tracking');

      const locked=(await state(page)).ship;await drive(page,'a',120);assert.equal((await state(page)).ship.x,locked.x);
      await unlock(page);
      const origin=(await state(page)).ship;
      await drive(page,'a',1800);await page.waitForTimeout(200);
      assert.ok((await state(page)).ship.x<origin.x-45);
      await drive(page,'ArrowDown',350);assert.ok((await state(page)).ship.y>origin.y+20);
      await drive(page,'w',1400);await page.waitForTimeout(100);
      const bounced=(await state(page)).ship;
      assert.ok(bounced.hits>0&&bounced.hue!==origin.hue,'ship should recolor on a real border bounce');
      assert.ok(bounced.hull.x>=-.01&&bounced.hull.y>=-.01&&bounced.hull.x+bounced.hull.width<=1280+.01&&bounced.hull.y+bounced.hull.height<=900+.01);
      await page.locator('.enlace-paca').focus();await page.keyboard.press('Enter');
      const app=(await state(page)).ship;await drive(page,'d',160);assert.equal((await state(page)).ship.x,app.x);
      await page.keyboard.press('Escape');assert.equal((await state(page)).ship.active,true);
      console.log('PASS WASD/arrows, inertia, wall recoloring and application suspension');

      await page.emulateMedia({reducedMotion:'reduce'});
      await page.reload();await ready(page);await unlock(page);
      await drag(page,'.boton_color',1040,50);
      const before=await state(page);const orbBefore=before.orbs.bodies.find(body=>body.id==='boton_color');
      await drive(page,'d',300);await drive(page,'a',1100);
      const after=await state(page);const orbAfter=after.orbs.bodies.find(body=>body.id==='boton_color');
      assert.ok(orbAfter.obstacleHits>orbBefore.obstacleHits||Math.abs(orbAfter.x-orbBefore.x)>10,'ship should push/project a sphere rather than cover it');
      assert.equal(await page.locator('.boton_color').evaluate(node=>getComputedStyle(node).outlineStyle),'none','the first ship contact must not leave a circular DOM frame');
      await page.locator('.pausa-orbitas').click();await page.waitForFunction(()=>JKZeroGravity.snapshot().motion==='resting');
      for(const body of (await state(page)).orbs.bodies)assert.ok(Math.hypot(body.x-body.homeX,body.y-body.homeY)<.05);
      console.log('PASS moving clock collisions and organization with live obstacles');

      await page.emulateMedia({reducedMotion:'no-preference'});
      const instagram=page.locator('.red-instagram');await instagram.focus();
      for(let index=0;index<6;index++)await page.keyboard.press('Shift+ArrowLeft');
      const ig=(await state(page)).orbs.bodies.find(body=>body.id==='red-instagram');
      await page.waitForFunction(hits=>JKZeroGravity.snapshot().bodies.find(body=>body.id==='red-instagram').wallHits>hits,ig.wallHits,{timeout:7000});
      assert.equal((await state(page)).orbs.bodies.find(body=>body.id==='red-instagram').hue,309);
      for(const [index,name] of [[1,'galaxy'],[0,'road']]){
        await page.evaluate(index=>dispatchEvent(new CustomEvent('jk:wallpaper',{detail:{index}})),index);
        assert.equal((await state(page)).orbs.world,name);
      }
      console.log('PASS fixed Instagram identity and two distinct physical worlds');

      const mobileContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
      await mobileContext.route(/\/shared\/(?:orb-surfaces|depth-wallpaper)\.js/,route=>route.abort());
      await mobileContext.route(/\/img\/fondos\/gif\d+\.gif/,route=>route.abort());
      const mobile=await mobileContext.newPage();mobile.on('pageerror',error=>errors.push(error.message));await mobile.goto(base);await ready(mobile);
      assert.equal(await mobile.locator('.ship-joystick').isVisible(),false);
      await unlock(mobile,true);await mobile.locator('#reloj').tap();
      await mobile.waitForFunction(()=>JKClockShip.snapshot().deploy===1);
      assert.equal(await mobile.locator('.ship-joystick').isVisible(),true);
      const start=await mobile.evaluate(()=>JKClockShip.snapshot());
      const box=await mobile.locator('.ship-joystick').boundingBox();
      const touch=await mobileContext.newCDPSession(mobile);
      const x=box.x+box.width/2,y=box.y+box.height/2;
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x,y,radiusX:4,radiusY:4,force:1}]});
      await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:x-35,y,radiusX:4,radiusY:4,force:1}]});
      await mobile.waitForTimeout(450);await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      assert.ok((await mobile.evaluate(()=>JKClockShip.snapshot())).x<start.x-20);
      assert.equal(await mobile.locator('.cursor-dot').isVisible(),false);
      console.log('PASS mobile floating joystick and no stray touch cursor');
    }else{
      await ready(page);await page.waitForFunction(()=>JKOrbSurfaces.status==='ready'&&JKDepthWallpaper.status==='ready',null,{timeout:30000});
      const initial=await page.evaluate(()=>JKOrbSurfaces.snapshot());
      await page.locator('.escenario').focus();await page.keyboard.press('Enter');
      await page.waitForFunction(()=>JKOrbSurfaces.snapshot().rotationSeconds===7);
      const faster=await page.evaluate(()=>JKOrbSurfaces.snapshot());assert.ok(faster.neonPeriod<initial.neonPeriod);
      const level=faster.neonLevels[1];await page.waitForFunction(level=>Math.abs(JKOrbSurfaces.snapshot().neonLevels[1]-level)>.02,level,{timeout:12000});
      for(const [index,name] of [[0,'night-drive'],[1,'spiral-galaxy']]){
        await page.evaluate(index=>dispatchEvent(new CustomEvent('jk:wallpaper',{detail:{index}})),index);
        await page.waitForFunction(name=>JKDepthWallpaper.sceneName===name,name);
        assert.equal(await page.locator('.depth-wallpaper,.orb-surfaces-canvas').count(),2);
      }
      assert.equal(await page.evaluate(()=>JKDepthWallpaper.water.maxAmplitude),30);
      await page.mouse.move(600,500);await page.mouse.move(680,520);
      await page.waitForFunction(()=>JKDepthWallpaper.water.activeRipples>0,null,{timeout:10000});
      await page.evaluate(()=>dispatchEvent(new CustomEvent('jk:wallpaper',{detail:{index:0}})));
      assert.equal(await page.evaluate(()=>JKDepthWallpaper.water.pointer.active),true,'changing the background must keep the current pointer interaction');
      await page.waitForFunction(()=>JKDepthWallpaper.water.activeRipples>0,null,{timeout:10000});
      await page.screenshot({path:'/tmp/jk-neon-worlds.png'});
      console.log('PASS two real 3D scenes, stronger water and speed-synchronized neon');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
