// Real browser cryptography, synthetic isolated API/SQLite: never production users.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const project=path.resolve(__dirname,'..'),base=process.env.VACATA_QA_URL||'http://127.0.0.1:4173/pages/sura/',apiOrigin='https://juankmilo-apps-api.camilo200181.chatgpt.site';
 const {default:worker,hash}=await import(pathToFileURL(path.join(project,'projects/services-api/worker/index.js')));
 const {D1Database,R2Bucket}=await import(pathToFileURL(path.join(project,'projects/services-api/tests/adapter.mjs')));
 const env={DB:new D1Database(),BUCKET:new R2Bucket(),ALLOWED_ORIGINS:new URL(base).origin,RATE_LIMIT_SECRET:'browser social fixture only'},users=[];
 for(const alias of ['Flor <b>','Río']){const id=crypto.randomUUID(),token=Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url'),tokenHash=await hash(token);env.DB.sqlite.prepare('INSERT INTO lbds_users(id,username,alias,password_hash,consent_version,created_at) VALUES(?,?,?,?,?,?)').run(id,crypto.randomUUID(),alias,'fixture-only','test',new Date().toISOString());env.DB.sqlite.prepare('INSERT INTO lbds_sessions VALUES(?,?,?)').run(tokenHash,id,Date.now()+3600000);env.DB.sqlite.prepare('INSERT INTO lbds_presence(user_id,x,y,palette,seen_at,session_hash) VALUES(?,?,?,?,?,?)').run(id,400,400,0,Date.now(),tokenHash);users.push({id,alias,token});}
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});const contexts=[],pages=[];try{
  for(let i=0;i<2;i++){
   const context=await browser.newContext({viewport:i?{width:390,height:844}:{width:1280,height:800},serviceWorkers:'block',ignoreHTTPSErrors:!!process.env.VACATA_QA_HTTPS});contexts.push(context);
   await context.route(apiOrigin+'/**',async route=>{const r=route.request(),headers=new Headers(r.headers());headers.set('Origin',new URL(base).origin);const res=await worker.fetch(new Request(r.url(),{method:r.method(),headers,body:['GET','HEAD'].includes(r.method())?undefined:r.postDataBuffer()}),env);await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});});
   const page=await context.newPage();pages.push(page);await page.goto(base);await page.waitForFunction(()=>!!window.LBDSCity);
   await page.evaluate(async({user,apiOrigin})=>{const {createSocial}=await import('./social.js');const host=document.createElement('div');host.id='social-fixture';host.style.position='fixed';host.style.inset='0';host.style.zIndex='999';document.body.append(host);window.fixtureVisible=true;window.fixtureSocial=createSocial({api:async(path,options={})=>{const res=await fetch(apiOrigin+'/api/lbds/'+path,{method:options.method||'GET',headers:{Authorization:'Bearer '+user.token,'Content-Type':'application/json'},body:options.body?JSON.stringify(options.body):undefined});const data=await res.json();if(!res.ok)throw Object.assign(Error(data.error?.message||'Error'),{status:res.status});return data;},city:{setAnalog(){}},registered:()=>true,identity:()=>user,visible:()=>window.fixtureVisible,container:host});await window.fixtureSocial.refresh();},{user:users[i],apiOrigin});
  }
  await pages[0].evaluate(()=>fixtureSocial.refresh());
  for(const page of pages){assert.equal(await page.locator('#social-fixture .social-dock').isVisible(),true,'online social dock must be visible');await page.locator('#social-fixture .social-people-toggle').click();}
  assert.equal(await pages[0].locator('#social-fixture li').count(),2);assert.equal(await pages[1].locator('#social-fixture li b').count(),0);assert.ok((await pages[1].locator('#social-fixture li').allTextContents()).includes('Flor <b>'));
  await pages[0].locator('#social-fixture .social-chat-toggle').click();await pages[0].locator('#social-fixture input').fill('¡Hola! <img src=x onerror=alert(1)>');await pages[0].locator('#social-fixture form button').click();await pages[1].locator('#social-fixture .social-chat-toggle').click();await pages[1].waitForFunction(()=>document.querySelector('#social-fixture .social-lines').textContent.includes('¡Hola!'));
  assert.equal(await pages[1].locator('#social-fixture .social-lines img').count(),0);assert.equal(await pages[1].locator('#social-fixture .social-lines p').count(),1);assert.equal(await pages[0].locator('#social-fixture .social-lines p').count(),1);
  await pages[1].screenshot({path:'/tmp/vacata-social-mobile.png',animations:'disabled'});
  const stored=env.DB.sqlite.prepare('SELECT * FROM vacata_chat_messages').all();assert.equal(JSON.stringify(stored).includes('¡Hola!'),false);
  const storage=await pages[0].evaluate(()=>({local:Object.keys(localStorage),session:Object.keys(sessionStorage)}));assert.equal(JSON.stringify(storage).includes('chat'),false);
  await pages[1].evaluate(async()=>{fixtureVisible=false;await fixtureSocial.updateLifecycle();});await pages[1].locator('#social-fixture .social-dock').waitFor({state:'hidden'});assert.equal(await pages[1].locator('#social-fixture .social-lines p').count(),0);
  await pages[0].evaluate(()=>fixtureSocial.refresh());assert.equal(await pages[0].locator('#social-fixture li').count(),1);
  console.log('PASS social desktop/mobile: memory keys, encrypted exchange, safe text/aliases, online roster, indoor cleanup');
 }finally{for(const p of pages)await p.evaluate(()=>fixtureSocial?.dispose()).catch(()=>{});for(const c of contexts)await c.close();await browser.close();env.DB.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
