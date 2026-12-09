const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.JK_QA_URL||'http://127.0.0.1:3000';
const visual=process.argv.includes('--visual');
const state=p=>p.evaluate(()=>JKZeroGravity.snapshot());
const body=(s,id)=>s.bodies.find(b=>b.id===id);
async function ready(p){await p.waitForFunction(()=>JKExperience?.snapshot().entered,null,{timeout:25000});}
async function place(p,selector,x,y){
  const r=await p.locator(selector).boundingBox();
  await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();
  await p.mouse.move(x,y,{steps:12});await p.waitForTimeout(220);await p.mouse.up();
}
async function impulse(p,selector,key,count=2){await p.locator(selector).focus();for(let i=0;i<count;i++)await p.keyboard.press(`Shift+${key}`);}
(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  try{
    const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:visual?'reduce':'no-preference'});
    if(!visual){await context.route(/\/shared\/(orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());await context.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());}
    const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(base);await ready(p);
    if(visual){
      await p.waitForFunction(()=>JKOrbSurfaces.snapshot().framesRendered>0,null,{timeout:30000});
      const surface=await p.evaluate(()=>JKOrbSurfaces.snapshot());
      assert.ok(surface.surfaces.every(s=>s.opacity<=.62),'glass should reveal the background');
      assert.ok(surface.neonLevels.slice(0,6).every(n=>n>2.5),'the bright neon state should have strong colored emission');
      assert.equal(surface.kanji,'pressure-shaped brush strokes');
      await p.locator('.enlace-admin').focus();await p.keyboard.press('a');
      assert.equal(await p.locator('.enlace-admin').evaluate(n=>getComputedStyle(n).outlineStyle),'none');
      await p.screenshot({path:'/tmp/jk-fractures-visual.png'});
      console.log('PASS transparent real 3D glass, stronger neon, brush kanji and no focus frame');
    }else{
      assert.equal(await p.locator('.intro-status,.intro-guide,.ship-lights').count(),0);
      assert.equal((await p.locator('.pausa-orbitas').textContent()).trim(),'');
      const initial=(await state(p)).bodies;
      for(const index of [1,0]){
        await p.evaluate(index=>dispatchEvent(new CustomEvent('jk:wallpaper',{detail:{index}})),index);
        await p.waitForTimeout(180);
        for(const [i,b]of(await state(p)).bodies.entries()){
          assert.equal(b.x,initial[i].x);assert.equal(b.y,initial[i].y);assert.equal(b.vx,0);assert.equal(b.vy,0);
        }
      }
      assert.equal((await state(p)).motion,'resting');
      console.log('PASS quiet startup through every scene, clean intro and graphic-only recall control');
      await p.evaluate(()=>{window.__bounceDamage=JKOrbLife.damageAfterBounce;JKOrbLife.damageAfterBounce=d=>d;});
      for(let i=0;i<3;i++){await p.locator('.escenario').focus();await p.keyboard.press('Enter');await p.waitForTimeout(430);}
      await p.keyboard.down('a');await p.waitForFunction(()=>JKClockShip.snapshot().deploy===1);await p.waitForTimeout(250);await p.keyboard.up('a');
      const left=await p.evaluate(()=>JKClockShip.snapshot());assert.ok(Math.abs(left.angle)>.5);
      assert.ok(Math.abs(left.heading-left.angle)>0||left.angle!==0);
      const thrust=await p.locator('.ship-thruster').evaluate(n=>getComputedStyle(n).transform);assert.notEqual(thrust,'none');
      for(const seconds of [.5,30]){
        await p.evaluate(seconds=>dispatchEvent(new CustomEvent('jk:rotation',{detail:{seconds}})),seconds);
        assert.equal(await p.locator('#reloj').evaluate(n=>n.classList.contains('clock-glitch')),seconds===.5);
      }
      console.log('PASS ship rotation, directional exhaust and maximum-speed clock glitch');

      await p.reload();await ready(p);
      await p.evaluate(()=>{window.__bounceDamage=JKOrbLife.damageAfterBounce;JKOrbLife.damageAfterBounce=d=>d;});
      for(const stage of [1,2]){
        await place(p,'.boton_color',100,620);
        await p.evaluate(()=>{JKOrbLife.damageAfterBounce=d=>{JKOrbLife.damageAfterBounce=n=>n;return __bounceDamage(d,()=>.005);};});
        await impulse(p,'.boton_color','ArrowLeft');
        await p.waitForFunction(stage=>JKZeroGravity.snapshot().bodies.find(b=>b.id==='boton_color').damage===stage,stage,{timeout:5000});
        if(stage===1){assert.equal(await p.locator('.boton_color').evaluate(n=>n.classList.contains('orb-cracked')),true);assert.equal(body(await state(p),'boton_color').broken,false);}
      }
      assert.equal(await p.locator('.boton_color').isVisible(),false);
      assert.equal(body(await state(p),'boton_color').broken,true);
      await p.waitForFunction(()=>JKOrbEffects.snapshot().landed===12,null,{timeout:5000});
      const effects=await p.evaluate(()=>JKOrbEffects.snapshot());assert.equal(effects.shards,12);assert.ok(effects.sparks<=effects.maxSparks);
      await p.screenshot({path:'/tmp/jk-broken-floor.png'});
      console.log('PASS real wall contact cracks then breaks the sphere, with bounded fragments falling to the floor');
      await p.emulateMedia({reducedMotion:'reduce'});
      await p.locator('.pausa-orbitas').click();
      await p.waitForFunction(()=>JKZeroGravity.snapshot().motion==='resting'&&JKOrbEffects.snapshot().shards===0,null,{timeout:6000});
      const repaired=body(await state(p),'boton_color');assert.equal(repaired.damage,0);assert.equal(repaired.broken,false);assert.equal(repaired.reform,1);
      assert.equal(await p.locator('.boton_color').isVisible(),true);assert.equal(await p.locator('.boton_color').evaluate(n=>n.inert),false);
      console.log('PASS smile launch button restores fragments and full visibility, including reduced motion');

      await p.emulateMedia({reducedMotion:'no-preference'});
      await place(p,'.boton_color',160,610);await place(p,'.enlace-paca',330,610);
      const contacts=await p.evaluate(()=>JKOrbEffects.snapshot().collisions);
      await impulse(p,'.boton_color','ArrowRight',3);
      await p.waitForFunction(n=>JKOrbEffects.snapshot().collisions>n,contacts,{timeout:3000});
      assert.ok((await p.evaluate(()=>JKOrbEffects.snapshot())).sparks>0);
      for(const selector of ['.boton_color','.enlace-paca'])assert.equal(await p.locator(selector).evaluate(n=>getComputedStyle(n).outlineStyle),'none');
      console.log('PASS actual sphere collisions emit particles without leaving circular frames');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
