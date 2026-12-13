// Real browser + retained Worker source + isolated SQLite/R2; no production users.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {existsSync,statSync,createReadStream,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import worker,{passwordHash} from '../projects/services-api/worker/index.js';
import {D1Database,R2Bucket} from '../projects/services-api/tests/adapter.mjs';
import {stories} from '../pages/sura/reading-content.js';
import {DAILY_ROUTES} from '../pages/sura/rewards.js';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const root=fileURLToPath(new URL('../',import.meta.url)),output=mkdtempSync(path.join(tmpdir(),'vacata-gold-qa-'));
const password='Synthetic QA '+crypto.randomUUID(),env={DB:new D1Database(),BUCKET:new R2Bucket(),ADMIN_PASSWORD_HASH:await passwordHash(password),RATE_LIMIT_SECRET:crypto.randomUUID()};
let origin;const presence=[],errors=[],requests=[];
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{
 const url=new URL(req.url,origin);
 if(url.pathname==='/shared/api-config.js'){res.writeHead(200,{'content-type':'text/javascript'}).end('window.ProjectAPIConfig={baseURL:'+JSON.stringify(origin)+'};');return;}
 if(url.pathname.startsWith('/api/')){
  const options={method:req.method,headers:req.headers};if(!['GET','HEAD'].includes(req.method)){options.body=Readable.toWeb(req);options.duplex='half';}
  const at=Date.now(),response=await worker.fetch(new Request(url,options),env);requests.push({path:url.pathname,status:response.status});
  if(url.pathname==='/api/lbds/presence')presence.push({at,status:response.status,latency:Date.now()-at,session:req.headers.authorization});
  res.writeHead(response.status,Object.fromEntries(response.headers));if(response.body)Readable.fromWeb(response.body).pipe(res);else res.end();return;
 }
 let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(path.relative(root,file).startsWith('..')||url.pathname.startsWith('/projects/')){res.writeHead(403).end();return;}
 if(existsSync(file)&&statSync(file).isDirectory())file=path.join(file,'index.html');if(!existsSync(file)){res.writeHead(404).end();return;}
 res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});createReadStream(file).pipe(res);
}catch(e){errors.includes(e.stack)||errors.push(e.stack);res.writeHead(500).end();}});
async function call(route,method='GET',body,token){const response=await fetch(origin+route,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});assert.ok(response.ok,route+' '+response.status);return response.json();}
async function closePanel(p){if(await p.locator('#panel').isVisible()){await p.locator('#panel-close').click();await p.locator('dialog[open]').waitFor({state:'hidden'});}}
async function login(p,name){await p.goto(origin+'/pages/sura/');await p.locator('#intro [data-open=profile]').click();await p.locator('[name=username]').fill(name);await p.locator('[name=password]').fill(password);await p.locator('#account-form [type=submit]').click();await p.locator('#logout').waitFor();await closePanel(p);await p.locator('#intro-enter').click();await p.locator('#intro').waitFor({state:'hidden'});}
async function clickWorld(p,x,y){await p.waitForFunction(()=>Math.abs(LBDSCity.snapshot().displayZoom-LBDSCity.zoom)<.002);const s=await p.evaluate(()=>LBDSCity.snapshot()),r=await p.locator('#city').boundingBox();await p.locator('#city').click({position:{x:(x-s.camera.x)*r.width/s.camera.w,y:(y-s.camera.y)*r.height/s.camera.h}});}
async function share(p){await p.evaluate(()=>document.dispatchEvent(new CustomEvent('city:menu',{detail:{page:'presence'}})));await p.locator('#share-presence').check();await closePanel(p);}
let browser;
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;env.ALLOWED_ORIGINS=origin;
 const staff=await call('/api/admin/login','POST',{password}),users=[];
 for(const username of ['gold_alice','gold_bob']){const body={username,alias:username,password,consent:true,ageConsent:'adult',device:crypto.randomUUID()};await call('/api/admin/lbds/users','POST',body,staff.token);users.push(await call('/api/lbds/login','POST',body));}
 await call('/api/lbds/vacata/profile','PUT',{character:'female',visited:['town','library','home']},users[0].token);
 await call('/api/lbds/vacata/game','PUT',{coins:['c1','c2','c3','c4','c5'],companions:true,cycled:true,accepted:['coins','companions','cycled','explore']},users[0].token);
 browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'}),p=await context.newPage();p.on('pageerror',e=>errors.includes(e.stack)||errors.push(e.stack));await login(p,'gold_alice');
 assert.equal(await p.locator('#seal-count').count(),0);
 await p.evaluate(()=>LBDSCity.enter('pharmacy'));await p.locator('#toast').filter({hasText:'+1 punto de oro'}).waitFor();
 await p.evaluate(()=>LBDSCity.enter('home'));await p.waitForFunction(()=>LBDSCity.snapshot().chest?.total===4);await clickWorld(p,526,370);await p.locator('#gold-total').waitFor();assert.equal(await p.locator('#gold-total').innerText(),'4');
 await p.locator('.gold-history').count();await p.screenshot({path:path.join(output,'chest-desktop.png')});await closePanel(p);
 // Daily routes are actual map interactions; every stop vanishes after receipt.
 await p.evaluate(()=>LBDSCity.exit());
 for(const [mission,route]of Object.entries(DAILY_ROUTES))for(const target of route.targets){
  await p.evaluate(t=>Object.assign(LBDSCity.player,{x:t.x,y:t.y}),target);await p.waitForFunction(t=>LBDSCity.snapshot().near?.target?.id===t.id,target);await p.keyboard.press('e');await p.waitForFunction(t=>!LBDSCity.snapshot().dailyTargets.some(v=>v.id===t.id&&v.mission===t.mission),{...target,mission});
 }
 await p.evaluate(()=>LBDSCity.enter('home'));await clickWorld(p,526,370);await p.locator('#gold-total').waitFor();assert.equal(await p.locator('#gold-total').innerText(),'6');await closePanel(p);await p.screenshot({path:path.join(output,'personal-chest-in-house.png')});
 const a=await call('/api/lbds/vacata/gold','GET',null,users[0].token);assert.equal(a.daily,2);assert.ok(a.missions.every(m=>m.done));
 // Full original text in a single article, no mid-story choices.
 await p.evaluate(()=>{LBDSCity.enter('library');document.dispatchEvent(new CustomEvent('city:book',{detail:{id:'nonexistent'}}));});
 await clickWorld(p,320,174);await p.locator('[data-story]').first().waitFor();
 for(const s of stories){await p.locator('[data-story="'+s.id+'"]').click();const poem=await p.locator('.original-poem').innerText();assert.equal(poem.replace(/\s+/g,' ').trim(),s.text.replace(/\s+/g,' ').trim());assert.equal(await p.locator('.story-reader button').count(),1);assert.equal(await p.locator('[data-choice], [data-story-choice]').count(),0);await p.locator('#another-story').click();}
 await p.locator('[data-story=rinrin]').click();await p.setViewportSize({width:390,height:844});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await p.screenshot({path:path.join(output,'original-story-mobile.png')});await p.setViewportSize({width:1440,height:900});await p.screenshot({path:path.join(output,'original-story-desktop.png')});await closePanel(p);
 const c2=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'}),q=await c2.newPage();q.on('pageerror',e=>errors.includes(e.stack)||errors.push(e.stack));await login(q,'gold_bob');await q.evaluate(()=>LBDSCity.enter('home'));await q.waitForFunction(()=>LBDSCity.snapshot().chest?.total===1);await clickWorld(q,526,370);await q.locator('#gold-total').waitFor();assert.equal(await q.locator('#gold-total').innerText(),'1','another account only sees its own gold');await q.screenshot({path:path.join(output,'chest-mobile.png')});assert.equal(await q.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await closePanel(q);
 // Two real clients, server-authorized fast cadence and continuous interpolation.
 await p.evaluate(()=>LBDSCity.exit());await q.evaluate(()=>LBDSCity.exit());await share(p);await share(q);
 await p.waitForFunction(()=>LBDSCity.snapshot().remotePlayers.length===1);await q.waitForFunction(()=>LBDSCity.snapshot().remotePlayers.length===1);
 const start=presence.length;await p.keyboard.down('ArrowRight');await p.waitForTimeout(700);await p.keyboard.up('ArrowRight');await p.waitForTimeout(5500);
 const recent=presence.slice(start);assert.ok(recent.length>=8&&recent.length<=16,'bounded 1Hz heartbeats for two clients: '+recent.length);assert.ok(recent.every(r=>r.status===200));
 const frameMs=await p.evaluate(()=>LBDSCity.frameMs);assert.ok(frameMs<60,'render loop stays responsive: '+frameMs);
 await q.evaluate(()=>LBDSCity.enter('home'));await p.waitForFunction(()=>LBDSCity.snapshot().remotePlayers.length===0);assert.equal(await q.evaluate(()=>LBDSCity.snapshot().remotePlayers.length),0);
 const guest=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});guest.on('pageerror',e=>errors.includes(e.stack)||errors.push(e.stack));await guest.goto(origin+'/pages/sura/');await guest.locator('#intro-enter').click();await guest.locator('#intro').waitFor({state:'hidden'});const before=requests.filter(r=>r.path.includes('/gold')).length;await guest.evaluate(()=>LBDSCity.enter('home'));assert.equal(await guest.evaluate(()=>LBDSCity.snapshot().chest),null);assert.equal(requests.filter(r=>r.path.includes('/gold')).length,before);assert.deepEqual(await guest.evaluate(()=>LBDSCity.snapshot().dailyTargets),[]);
 const admin=await browser.newPage({viewport:{width:1120,height:860}});admin.on('pageerror',e=>errors.includes(e.stack)||errors.push(e.stack));await admin.goto(origin+'/pages/admin/');await admin.locator('#login-password').fill(password);await admin.locator('#login-form button').click();await admin.locator('#app-lbds').click();const ledger=admin.locator('.vacata-user').filter({hasText:'gold_alice'}).locator('.gold-ledger');await ledger.locator('summary').click();await ledger.locator('tbody tr').nth(5).waitFor();assert.match(await ledger.locator('summary').innerText(),/6 puntos de oro/);assert.equal(await ledger.locator('tbody tr').count(),6);await admin.screenshot({path:path.join(output,'jk-gold-ledger.png')});
 await admin.locator('#logout').click();assert.equal(await admin.locator('.gold-ledger').count(),0);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,checks:'private chest, exploration toast, two daily routes, complete originals, guest isolation, ADMIN ledger, two-client presence',heartbeats:recent.length,presenceLatencyMs:Math.max(...recent.map(r=>r.latency)),frameMs,output}));
}finally{await browser?.close();env.DB.close();await new Promise(r=>server.close(r));}
