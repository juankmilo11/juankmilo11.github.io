// Authenticated ADMIN UI against synthetic in-memory records only. Never calls production.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const sourceRoot=path.resolve(__dirname,'..'),root=path.resolve(process.env.ADMIN_QA_ROOT||sourceRoot),token='synthetic-admin-token',password='Synthetic ADMIN password 123!';
const user={id:'c6d89025-e262-4b14-b50d-6224f4d059c5',username:'synthetic',alias:'<img src=x onerror=alert(1)>',guardian:1,created_at:new Date().toISOString(),journeys:0};
let users=[user],profile={id:user.id,ready:0,delivery_version:0,can_order:0,permission_version:0,accepted:'[]',coins:'[]',visited:'[]'},reads=0,offers=0,creations=0,cycleReads=0;
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota'}).format(new Date());
const request={id:'f33848bc-5b7d-4cb4-99d6-567064608715',user_id:user.id,username:user.username,alias:user.alias,status:'pending',version:1,flavors:['watermelon','mango'],created_at:Date.now(),locations:[],slots:[],locationIndex:null,slotIndex:null};
const habits=[{user_id:user.id,cycle:1,goal:'leave',signals:['morning','afternoon','night'],started_at:Date.now()-86400000,ended_at:null,entries:[{day:today,signal:'morning',done:true},{day:today,signal:'afternoon',done:false}]}];
const json=(res,status,value)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(value));};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://local');
 if(url.pathname==='/shared/api-config.js'){res.setHeader('content-type','text/javascript');res.end(`window.ProjectAPIConfig={baseURL:'http://127.0.0.1:${server.address().port}'};`);return;}
 if(url.pathname.startsWith('/api/')){
  let raw='';for await(const chunk of req)raw+=chunk;const data=raw?JSON.parse(raw):{};
  if(url.pathname==='/api/admin/login')return json(res,data.password===password?200:401,data.password===password?{token,expiresAt:new Date(Date.now()+3600000).toISOString()}:{error:{code:'invalid_credentials'}});
  if(req.headers.authorization!=='Bearer '+token)return json(res,401,{error:{code:'unauthorized'}});
  reads++;
  if(url.pathname==='/api/admin/lbds/users'&&req.method==='POST'){assert.equal(data.consent,true);assert.equal(data.ageConsent,'guardian');assert.ok(data.password.length>=14);creations++;const created={...user,id:crypto.randomUUID(),username:data.username,alias:data.alias};users.push(created);return json(res,201,{ok:true,user:created});}
  if(url.pathname==='/api/admin/lbds/users')return json(res,200,{items:users});
  if(url.pathname==='/api/admin/vacata/profiles')return json(res,200,{items:[profile]});
  if(url.pathname==='/api/admin/vacata/habits'){if(url.searchParams.has('userId')){assert.equal(url.searchParams.get('userId'),user.id);assert.equal(url.searchParams.get('cycle'),'1');cycleReads++;return json(res,200,{items:habits.map(c=>({...c,entry_count:c.entries.length,entriesComplete:true}))});}return json(res,200,{items:habits.map(c=>({...c,entry_count:c.entries.length,entriesComplete:false,entries:c.entries.slice(0,1)}))});}
  if(url.pathname==='/api/admin/vacata/reviews')return json(res,200,{items:[]});
  if(url.pathname.startsWith('/api/admin/vacata/permissions/')){assert.equal(data.version,profile.permission_version);profile={...profile,can_order:Number(data.canOrder),permission_version:profile.permission_version+1};return json(res,200,{ok:true});}
  if(url.pathname==='/api/admin/vacata/sara')return json(res,200,{items:[request]});
  if(url.pathname==='/api/admin/vacata/sara/'+request.id){assert.equal(data.version,request.version);if(data.status==='offered'){assert.equal(data.slots.length,3);assert.equal(data.locations.length,2);assert.ok(data.slots.every(t=>t>Date.now()));offers++;request.locations=data.locations;request.slots=data.slots;}request.status=data.status;request.version++;return json(res,200,{ok:true});}
  if(url.pathname==='/api/admin/appointments')return json(res,200,{items:[],nextCursor:null});
  if(url.pathname==='/api/admin/schedule')return json(res,200,{config:JSON.parse(fs.readFileSync(path.join(sourceRoot,'pages/paula/assets/availability.json'),'utf8')),version:1});
  return json(res,200,{ok:true});
 }
 const file=path.resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
 if(path.relative(root,file).startsWith('..')||!fs.existsSync(file)){res.writeHead(404).end();return;}
 res.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
(async()=>{let browser;try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:Number(process.env.ADMIN_QA_WIDTH)||1120,height:860}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://127.0.0.1:${server.address().port}${process.env.ADMIN_QA_PATH||'/pages/admin/'}`);assert.equal(reads,0);assert.equal(await page.locator('#vacata-account-dialog').isVisible(),false);
 await page.locator('#login-password').fill(password);await page.locator('#login-form button').click();await page.locator('#dashboard').waitFor();await page.locator('#app-lbds').click();await page.locator('#lbds-users .vacata-user').waitFor();assert.equal(await page.locator('#lbds-users img').count(),0);
 await page.locator('[data-order-user]').click();await page.locator('[data-order-user][aria-pressed=true]').waitFor();assert.equal(profile.can_order,1);
 await page.locator('.habit-history>summary').first().click();assert.equal(await page.locator('.habit-history-warning').count(),1);await page.locator('.habit-cycle>summary').first().click();await page.locator('.habit-segment[data-result=missed]').waitFor();assert.equal(cycleReads,1);assert.equal(await page.locator('.habit-history-warning').count(),0);assert.equal(await page.locator('.habit-segment[data-result=done]').count(),1);assert.equal(await page.locator('.habit-segment[data-result=missed]').count(),1);assert.equal((await page.locator('.habit-segments').first().locator('span').count()),3);
 await page.locator('#lbds-create-open').click();await page.locator('#vacata-account-form [name=username]').fill('new_user');await page.locator('#vacata-account-form [name=alias]').fill('New user');await page.locator('#vacata-account-form [name=password]').fill('Synthetic new user password 123!');await page.locator('#vacata-account-form [name=ageConsent]').selectOption('guardian');await page.locator('#vacata-account-form [name=consent]').check();await page.locator('#vacata-account-form [type=submit]').click();await page.locator('#vacata-account-dialog').waitFor({state:'hidden'});assert.equal(creations,1);assert.equal(await page.locator('#vacata-account-form [name=password]').inputValue(),'');
 await page.locator('[data-sara-action=offered]').click();await page.locator('[name=location0]').fill('Parque Flores');await page.locator('[name=location1]').fill('<img src=x> Casa');const tomorrow=new Date(Date.now()+86400000-5*3600000).toISOString().slice(0,10);for(let i=0;i<3;i++)await page.locator('[name=slot'+i+']').fill(tomorrow+'T'+(16+i)+':30');await page.locator('.sara-offer-form [type=submit]').click();await page.locator('.badge[data-status=offered]').waitFor();assert.equal(offers,1);assert.equal(await page.locator('#sara-requests img').count(),0);assert.equal(new Date(request.slots[0]).getUTCHours(),21,'ADMIN local Colombia time converted with UTC−5');
 request.status='confirmed';request.locationIndex=1;request.slotIndex=2;request.version++;await page.locator('#lbds-refresh').click();await page.locator('.sara-confirmed').waitFor();assert.match(await page.locator('.sara-confirmed').textContent(),/Casa/);await page.locator('[data-sara-action=completed]').click();await page.locator('.badge[data-status=completed]').waitFor();
 await page.locator('#lbds-create-open').click();await page.locator('#vacata-account-form [name=password]').fill('Another synthetic password 123!');await page.keyboard.press('Escape');assert.equal(await page.locator('#vacata-account-form [name=password]').inputValue(),'');await page.locator('#logout').click();await page.locator('#access').waitFor();assert.equal(await page.locator('#lbds-users').textContent(),'');assert.equal(await page.locator('#sara-requests').textContent(),'');assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.deepEqual(errors,[]);
 console.log('ADMIN Vacatá UI passed: account creation, password cleanup, permissions, private offers, calendar, logout, XSS-safe text.');
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}})().catch(e=>{console.error(e);process.exitCode=1;});
