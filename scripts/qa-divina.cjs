const assert=require('node:assert/strict');const{chromium}=require('playwright');
const base=process.env.DIVINA_QA_URL||'http://127.0.0.1:3000/pages/divina-esencia/';
const ids=['asad','khamrah','yara','yara-candy'];let activePage;
async function snapshot(p){return p.evaluate(()=>DEExperience.snapshot())}
async function ready(p,id='asad'){await p.waitForFunction(id=>{const s=window.DEExperience?.snapshot();return s?.assetsSettled&&!s.intro.active&&s.active===id&&s.rendered===id&&s.requested===id&&!s.transitioning},id,{timeout:60000});}
async function scroll(p,progress){await p.evaluate(t=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*t),progress);await p.waitForFunction(t=>Math.abs(DEExperience.snapshot().progress-t)<.004,progress,{timeout:30000});await p.waitForTimeout(150);}
function fit(s){assert.ok(s.modelReady,s.active+' GLB loaded');assert.equal(s.modelId,s.active);assert.ok(s.photo.includes(s.active+'.webp'));assert.ok(s.fit.left>-.99&&s.fit.right<.99&&s.fit.top<.99&&s.fit.bottom>-.99,JSON.stringify(s.fit));}
async function touch(c,p,x,y,dx,dy){const dev=await c.newCDPSession(p);await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=12;i++){await dev.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/12,y:y+dy*i/12}]});await p.waitForTimeout(18);}await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await dev.detach();}
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});try{
 for(const[width,height]of(process.env.DIVINA_QA_SIZES?JSON.parse(process.env.DIVINA_QA_SIZES):[[1440,900],[390,844],[390,650]])){
  console.log('START',width,height);const mobile=width<700,c=await b.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await ready(p);activePage=p;console.log('LOADED',width,height);assert.equal(await p.locator('#intro').isVisible(),false);assert.ok((await p.locator('link[rel=icon]').getAttribute('href')).endsWith('favicon.png'));assert.ok(await p.locator('.brand-seal').evaluate(e=>e.complete&&e.naturalWidth>0));if(!mobile)assert.ok((await p.locator('#stage').evaluate(e=>getComputedStyle(e).cursor)).includes('perfume.svg'));
  assert.equal((await snapshot(p)).models,4);assert.equal(await p.locator('#menu-fragrances button[data-id]').count(),4);assert.equal(await p.locator('.fragrance,.story,.collection-card').count(),0);assert.ok((await snapshot(p)).headerHeight<=(mobile?44:52));
  console.log('CHECK selection');for(const id of ids){await p.evaluate(id=>DEExperience.select(id),id);await ready(p,id);fit(await snapshot(p));}
  await p.evaluate(()=>DEExperience.select('asad'));await ready(p);
  await p.locator('#stage').focus();await p.keyboard.press('ArrowRight');await ready(p,'khamrah');await p.keyboard.press('ArrowLeft');await ready(p);
  await p.locator('#next').click();await ready(p,'khamrah');await p.locator('#previous').click();await ready(p);
  console.log('CHECK controls');
  // Actual click on a neighbouring GLB, rather than an HTML selection card.
  if(!mobile){await p.mouse.click(width*.78,height*.42);await ready(p,'khamrah');await p.evaluate(()=>DEExperience.select('asad'));await ready(p);}
  if(mobile)await touch(c,p,width*.75,height*.43,-155,0);else{await p.mouse.move(width*.63,height*.44);await p.mouse.down();await p.mouse.move(width*.63-245,height*.44,{steps:12});await p.mouse.up();}
  await p.waitForFunction(()=>!DEExperience.snapshot().transitioning);console.log('DRAG', (await snapshot(p)).active);assert.notEqual((await snapshot(p)).active,'asad','horizontal drag chooses a different bottle');
  await p.evaluate(()=>DEExperience.select('asad'));await ready(p);
  if(mobile){await touch(c,p,195,height*.6,0,-180);await p.waitForTimeout(350);assert.ok(await p.evaluate(()=>scrollY>30),'native vertical touch scroll retained');}
  console.log('CHECK scroll chapters');for(const progress of[0,.30,.63,1]){await scroll(p,progress);fit(await snapshot(p));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));if(height!==650)await p.screenshot({path:`/tmp/divina-immersive-${width}-${Math.round(progress*100)}.png`});}
  const closing=await snapshot(p);assert.equal(closing.phase,'closing');assert.equal(closing.carouselWeight,1);assert.ok(closing.visibleModels.filter(m=>m.loaded).length>=4,'the collection reforms at the end');
  const boundary=await p.locator('.closing-copy').boundingBox();assert.ok((1-closing.fit.bottom)*height/2<boundary.y,'final bottle clears the closing text');const pagination=await p.locator('.carousel-pagination').boundingBox(),footer=await p.locator('.closing-footer').boundingBox();assert.ok(pagination.y+pagination.height<footer.y,'selector clears the footer');
  await scroll(p,.63);await p.locator('#stage').focus();const yaw=(await snapshot(p)).yaw;await p.keyboard.press('ArrowRight');assert.ok((await snapshot(p)).yaw>yaw+.1,'story keyboard rotates bottle');
  const frozen=(await snapshot(p)).yaw;await p.waitForTimeout(250);assert.equal((await snapshot(p)).yaw,frozen,'reduced motion has no automatic rotation');
  await p.locator('#menu-toggle').click();assert.equal(await p.locator('#experience').evaluate(e=>e.inert),true);assert.equal(await p.locator('#site-menu').isVisible(),true);const paused=(await snapshot(p)).frames;await p.waitForTimeout(300);assert.equal((await snapshot(p)).frames,paused,'menu pauses renderer');await p.keyboard.press('Escape');
  await scroll(p,0);await p.locator('#menu-toggle').click();await p.locator('#menu-fragrances [data-id="yara"]').click();await ready(p,'yara');assert.equal(await p.locator('#site-menu').isVisible(),false);
  console.log('CHECK normal motion');await p.emulateMedia({reducedMotion:'no-preference'});await p.evaluate(()=>{['khamrah','yara','asad','yara-candy','yara','khamrah'].forEach((id,i)=>setTimeout(()=>DEExperience.select(id),i*90))});await p.waitForTimeout(600);await ready(p,'khamrah');fit(await snapshot(p));assert.equal((await snapshot(p)).title,'Khamrah');assert.ok((await p.locator('#notes-top').textContent()).includes('Canela'));
  await scroll(p,.63);await p.waitForTimeout(300);const a=await snapshot(p);await p.waitForTimeout(1200);const z=await snapshot(p);assert.ok(z.frames-a.frames<=41,'30 Hz frame budget');assert.ok(z.pixelRatio<=1.35);assert.ok(z.drawCalls<600,'shared scene draw budget');await scroll(p,1);fit(await snapshot(p));await scroll(p,0);fit(await snapshot(p));
  assert.deepEqual(errors,[]);console.log('PASS',width,height,'4 GLBs, real carousel, fit at all chapters, keyboard, drag, native scroll, menu, latest selection, return, frame budget',{frames:z.frames-a.frames,drawCalls:z.drawCalls});await c.close();
 }
 for(const failure of['glb','webgl']){
  const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  if(failure==='glb')await c.route('**/*.glb',r=>r.abort());else await c.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:get.call(this,type,...args)}});
  const p=await c.newPage();await p.goto(base);await ready(p);assert.equal((await snapshot(p)).modelReady,false);
  for(const id of['asad','yara','yara-candy']){await p.evaluate(id=>DEExperience.select(id),id);await ready(p,id);assert.ok(await p.locator('.fallback-product:not([hidden]) img').evaluateAll((imgs,id)=>imgs.some(img=>img.src.includes(id+'.webp')&&img.complete&&img.naturalWidth>0),id));}
  await scroll(p,.63);assert.ok((await p.locator('#notes-top').textContent()).includes('Mandarina'));await scroll(p,1);console.log('PASS local photographs and full navigation after',failure,'failure');await c.close();
 }
}catch(error){console.error('QA FAILURE',error);if(activePage)console.error('FAIL SNAPSHOT',await activePage.evaluate(()=>({snapshot:DEExperience.snapshot(),scrollY,max:document.documentElement.scrollHeight-innerHeight})).catch(()=>null));throw error}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
