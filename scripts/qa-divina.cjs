const assert=require('node:assert/strict');const{chromium}=require('playwright');
const base=process.env.DIVINA_QA_URL||'http://127.0.0.1:3000/pages/divina-esencia/';
const ids=['asad','khamrah','yara','yara-candy'];
async function ready(p,id){await p.waitForFunction(id=>{const s=DEExperience.snapshot();return s.active===id&&s.requested===id&&!s.transitioning},id,{timeout:45000});}
function fit(s){assert.ok(s.modelReady,s.active+' GLB loaded');assert.equal(s.modelId,s.active);assert.equal(s.selected,s.active);assert.ok(s.photo.includes(s.active+'.webp'));assert.ok(s.fit.left>-.99&&s.fit.right<.99&&s.fit.top<.99&&s.fit.bottom>-.99,JSON.stringify(s.fit));}
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});try{
 for(const[width,height]of[[1440,900],[390,844]]){
  const mobile=width<700,c=await b.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await ready(p,'asad');
  for(const id of ids){await p.evaluate(id=>DEExperience.select(id),id);await ready(p,id);fit(await p.evaluate(()=>DEExperience.snapshot()));}
  assert.equal(await p.locator('.fragrance').count(),4);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.evaluate(()=>DEExperience.select('asad'));await ready(p,'asad');await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(250);await p.screenshot({path:`/tmp/divina-final-${width}.png`});
  const stage=p.locator('#stage');await stage.focus();const yaw=await p.evaluate(()=>DEExperience.snapshot().yaw);await p.keyboard.press('ArrowRight');assert.ok((await p.evaluate(()=>DEExperience.snapshot().yaw))>yaw+.1);await p.keyboard.press('Home');
  const rect=await stage.boundingBox(),start={x:rect.x+rect.width*.35,y:rect.y+rect.height*.5};
  if(mobile){const dev=await c.newCDPSession(p);await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});for(let i=1;i<=8;i++)await dev.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+i*10,y:start.y}]});await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else{await p.mouse.move(start.x,start.y);await p.mouse.down();await p.mouse.move(start.x+90,start.y,{steps:8});await p.mouse.up();}
  assert.ok(Math.abs(await p.evaluate(()=>DEExperience.snapshot().yaw))>.1,'horizontal drag changes orientation');
  const frozen=await p.evaluate(()=>DEExperience.snapshot().yaw);await p.waitForTimeout(300);assert.equal(await p.evaluate(()=>DEExperience.snapshot().yaw),frozen);
  if(mobile){await p.evaluate(()=>scrollTo(0,0));const dev=await c.newCDPSession(p);const t={x:195,y:460};await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[t]});for(let i=1;i<=12;i++){await dev.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:t.x,y:t.y-i*15}]});await p.waitForTimeout(15);}await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(300);assert.ok(await p.evaluate(()=>scrollY>30),'vertical native scroll is retained on the model');}
  await p.emulateMedia({reducedMotion:'no-preference'});await p.evaluate(()=>{for(const[id,i]of ['khamrah','yara','asad','yara-candy','yara','khamrah'].map((id,i)=>[id,i]))setTimeout(()=>DEExperience.select(id),i*100)});await p.waitForTimeout(650);await ready(p,'khamrah');const final=await p.evaluate(()=>DEExperience.snapshot());fit(final);assert.equal(final.title,'Khamrah');assert.ok(final.pixelRatio<=1.5);assert.deepEqual(errors,[]);console.log('PASS',width,height,'4 GLBs fully fit, keyboard, drag, scroll, reduced motion, newest selection wins',final.frames);await c.close();
 }
 for(const failure of['glb','webgl']){
  const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  if(failure==='glb')await c.route('**/*.glb',r=>r.abort());else await c.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:get.call(this,type,...args)}});
  const p=await c.newPage();await p.goto(base);await ready(p,'asad');assert.equal(await p.evaluate(()=>DEExperience.snapshot().modelReady),false);assert.equal(await p.locator('.photo-fallback').evaluate(e=>getComputedStyle(e).opacity),'1');await p.evaluate(()=>DEExperience.select('yara'));await ready(p,'yara');assert.ok((await p.locator('#product-photo').getAttribute('src')).includes('yara.webp'));console.log('PASS real local photo on',failure,'failure');await c.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
