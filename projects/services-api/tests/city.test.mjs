import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{passwordHash} from '../worker/index.js';
import {D1Database,R2Bucket} from './adapter.mjs';
const pass='Synthetic City Sara test phrase',admin=await passwordHash(pass),origin='https://juankmilo11.github.io',root='/api/lbds/vacata/';
const env=()=>({DB:new D1Database(),BUCKET:new R2Bucket(),ADMIN_PASSWORD_HASH:admin,RATE_LIMIT_SECRET:crypto.randomUUID(),ALLOWED_ORIGINS:origin});
async function call(e,path,method='GET',data,token){return worker.fetch(new Request('https://api.test'+path,{method,headers:{Origin:origin,...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})}),e);}
const value=async response=>response.json();
async function staff(e){return (await value(await call(e,'/api/admin/login','POST',{password:pass}))).token;}
async function account(e,name,permitted=false){const d={username:name,alias:'Habitante',password:pass,device:crypto.randomUUID(),consent:true,ageConsent:'adult'},t=await staff(e);assert.equal((await call(e,'/api/admin/lbds/users','POST',d,t)).status,201);const a=await value(await call(e,'/api/lbds/login','POST',d));if(permitted)assert.equal((await call(e,'/api/admin/vacata/permissions/'+a.user.id,'PUT',{version:0,canOrder:true},t)).status,200);return a;}
const choice={flavors:['watermelon','mango'],consent:true};
const sara=(e,a)=>call(e,root+'sara','GET',null,a.token).then(value);
async function order(e,a){const r=await call(e,root+'sara','POST',choice,a.token);assert.equal(r.status,201);return (await value(r)).request;}
const offer=()=>({locations:['Parque Flores','Parque Bomba','Casa'],slots:[Date.now()+7200000,Date.now()+3600000,Date.now()+10800000]});
async function offered(e,a){const r=await order(e,a),t=await staff(e),data=await value(await call(e,'/api/admin/vacata/sara/'+r.id,'PATCH',{version:r.version,status:'offered',...offer()},t));return data.request;}

test('Sara requires account permission and consent and isolates owner data',async()=>{
 const e=env(),a=await account(e,'alpha'),b=await account(e,'bravo',true);
 assert.equal((await call(e,root+'sara','POST',choice)).status,401);
 const unavailable=await value(await call(e,root+'sara','POST',choice,a.token));assert.equal(unavailable.unavailable,true);assert.equal(unavailable.request,null);
 assert.equal((await e.DB.prepare('SELECT count(*) n FROM vacata_sara_orders').first()).n,0);
 for(const flavors of[[],['bad'],['mango','mango']])assert.equal((await call(e,root+'sara','POST',{...choice,flavors},b.token)).status,400);
 assert.equal((await call(e,root+'sara','POST',{...choice,consent:false},b.token)).status,400);
 const r=await order(e,b),s=await sara(e,b);assert.deepEqual(s.request.flavors,choice.flavors);assert.equal(s.request.status,'pending');assert.equal(s.available,false);assert.equal(s.nextRequestAt-r.created_at,43200000);
 assert.equal((await sara(e,a)).request,null);assert.equal((await call(e,root+'sara/'+r.id,'PATCH',{version:1,action:'cancel'},a.token)).status,404);
 assert.equal((await call(e,root+'sara','POST',choice,b.token)).status,409);e.DB.close();
});

test('12-hour cooldown is atomic and cancellation never restarts it',async()=>{
 const e=env(),a=await account(e,'alpha',true),results=await Promise.all([call(e,root+'sara','POST',choice,a.token),call(e,root+'sara','POST',choice,a.token)]);
 assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);assert.equal((await e.DB.prepare('SELECT count(*) n FROM vacata_sara_orders').first()).n,1);
 let s=await sara(e,a),created=s.request.created_at,next=s.nextRequestAt;
 assert.equal((await call(e,root+'sara/'+s.request.id,'PATCH',{version:s.request.version,action:'cancel'},a.token)).status,200);
 s=await sara(e,a);assert.equal(s.request.status,'cancelled');assert.equal(s.request.created_at,created);assert.equal(s.nextRequestAt,next);assert.equal(s.available,false);
 assert.equal((await call(e,root+'sara','POST',choice,a.token)).status,409);
 await e.DB.prepare('UPDATE vacata_sara_orders SET created_at=?').bind(Date.now()-43200001).run();assert.equal((await sara(e,a)).available,true);
 assert.equal((await call(e,root+'sara','POST',{...choice,flavors:['soursop']},a.token)).status,201);assert.equal((await e.DB.prepare('SELECT count(*) n FROM vacata_sara_orders').first()).n,2);e.DB.close();
});

test('JK permission changes require admin and version, default permission cannot be escalated by the user',async()=>{
 const e=env(),a=await account(e,'alpha'),p='/api/admin/vacata/permissions/'+a.user.id,t=await staff(e);
 assert.equal((await call(e,p,'PUT',{version:0,canOrder:true},a.token)).status,401);
 assert.equal((await call(e,p,'PUT',{version:0,canOrder:'yes'},t)).status,400);
 assert.equal((await call(e,p,'PUT',{version:0,canOrder:true},t)).status,200);
 assert.equal((await call(e,p,'PUT',{version:0,canOrder:false},t)).status,409);
 assert.equal((await sara(e,a)).canOrder,true);
 assert.equal((await call(e,p,'PUT',{version:1,canOrder:false},t)).status,200);
 assert.equal((await value(await call(e,root+'sara','POST',choice,a.token))).unavailable,true);e.DB.close();
});

test('ADMIN offers three bounded future slots; owner selects then explicitly confirms with a one-use private token',async()=>{
 const e=env(),a=await account(e,'alpha',true),b=await account(e,'bravo'),r=await order(e,a),route='/api/admin/vacata/sara/'+r.id,t=await staff(e);
 assert.equal((await call(e,route,'PATCH',{status:'offered',version:1,...offer()},a.token)).status,401);
 assert.equal((await call(e,route,'PATCH',{status:'completed',version:1},t)).status,409);
 for(const change of[{locations:[]},{locations:['Casa','Casa']},{locations:['x'.repeat(61)]},{slots:[Date.now()+100000]},{slots:[1,2,3]},{slots:[Date.now()+1e9,Date.now()+2e9,Date.now()+3e9]}])assert.equal((await call(e,route,'PATCH',{status:'offered',version:1,...offer(),...change},t)).status,400);
 let updated=await value(await call(e,route,'PATCH',{status:'offered',version:1,...offer()},t));assert.equal(updated.request.status,'offered');assert.equal(updated.request.version,2);assert.deepEqual(updated.request.slots,[...updated.request.slots].sort((x,y)=>x-y));
 assert.equal((await call(e,route,'PATCH',{status:'rejected',version:1},t)).status,409);
 assert.equal((await call(e,root+'sara/'+r.id,'PATCH',{action:'confirm',version:2,confirmationToken:'a'.repeat(43)},a.token)).status,409);
 assert.equal((await call(e,root+'sara/'+r.id,'PATCH',{action:'select',version:2,locationIndex:0,slotIndex:0},b.token)).status,404);
 assert.equal((await call(e,root+'sara/'+r.id,'PATCH',{action:'select',version:2,locationIndex:99,slotIndex:0},a.token)).status,400);
 const selected=await value(await call(e,root+'sara/'+r.id,'PATCH',{action:'select',version:2,locationIndex:1,slotIndex:1},a.token));assert.match(selected.confirmationToken,/^[A-Za-z0-9_-]{43}$/);assert.equal(selected.request.status,'offered');assert.equal(selected.request.locationIndex,1);
 const stored=await e.DB.prepare('SELECT confirmation_hash FROM vacata_sara_orders WHERE id=?').bind(r.id).first();assert.notEqual(stored.confirmation_hash,selected.confirmationToken);
 assert.doesNotMatch(JSON.stringify(await sara(e,a)),/confirmation_hash|confirmationToken|confirmation_expires_at/);
 const listed=await value(await call(e,'/api/admin/vacata/sara','GET',null,t));assert.doesNotMatch(JSON.stringify(listed),/confirmation_hash|confirmationToken|confirmation_expires_at/);
 assert.equal((await call(e,root+'sara/'+r.id,'PATCH',{action:'confirm',version:3,confirmationToken:'b'.repeat(43)},a.token)).status,409);
 const confirmed=await value(await call(e,root+'sara/'+r.id,'PATCH',{action:'confirm',version:3,confirmationToken:selected.confirmationToken},a.token));assert.equal(confirmed.request.status,'confirmed');assert.equal(confirmed.request.slotIndex,1);assert.ok(confirmed.request.confirmedAt);
 assert.equal((await e.DB.prepare('SELECT confirmation_hash FROM vacata_sara_orders WHERE id=?').bind(r.id).first()).confirmation_hash,null);
 assert.equal((await call(e,root+'sara/'+r.id,'PATCH',{action:'confirm',version:4,confirmationToken:selected.confirmationToken},a.token)).status,409);
 assert.equal((await call(e,route,'PATCH',{status:'completed',version:4},t)).status,200);assert.equal((await sara(e,a)).request.status,'completed');e.DB.close();
});

test('selection is revocable, expires and cannot confirm a past slot or defeat concurrent cancellation',async()=>{
 const e=env(),a=await account(e,'alpha',true),r=await offered(e,a),owner=root+'sara/'+r.id;
 let selected=await value(await call(e,owner,'PATCH',{action:'select',version:r.version,locationIndex:0,slotIndex:0},a.token));
 await e.DB.prepare('UPDATE vacata_sara_orders SET confirmation_expires_at=? WHERE id=?').bind(Date.now()-1,r.id).run();
 assert.equal((await call(e,owner,'PATCH',{action:'confirm',version:selected.request.version,confirmationToken:selected.confirmationToken},a.token)).status,409);
 const oldToken=selected.confirmationToken;
 selected=await value(await call(e,owner,'PATCH',{action:'select',version:selected.request.version,locationIndex:1,slotIndex:1},a.token));
 assert.equal((await call(e,owner,'PATCH',{action:'confirm',version:selected.request.version,confirmationToken:oldToken},a.token)).status,409);
 const s=selected.request,results=await Promise.all([call(e,owner,'PATCH',{action:'confirm',version:s.version,confirmationToken:selected.confirmationToken},a.token),call(e,owner,'PATCH',{action:'cancel',version:s.version},a.token)]);
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const now=Date.now();await e.DB.prepare("UPDATE vacata_sara_orders SET status='offered',slots=?,slot_index=0,confirmation_hash=NULL,confirmation_expires_at=NULL WHERE id=?").bind(JSON.stringify([now-1,now+100000,now+200000]),r.id).run();const fresh=(await sara(e,a)).request;
 assert.equal((await call(e,owner,'PATCH',{action:'select',version:fresh.version,locationIndex:0,slotIndex:0},a.token)).status,409);assert.equal((await call(e,owner,'PATCH',{action:'select',version:fresh.version,locationIndex:0,slotIndex:1},a.token)).status,200);e.DB.close();
});

test('unanswered and unconfirmed requests expire by server clock while confirmed attendance remains intact',async()=>{
 const e=env(),a=await account(e,'alpha',true);let r=await order(e,a);
 await e.DB.prepare('UPDATE vacata_sara_orders SET created_at=? WHERE id=?').bind(Date.now()-43200001,r.id).run();
 let s=await sara(e,a);assert.equal(s.request.status,'expired');assert.equal(s.available,true);
 r=await offered(e,a);const now=Date.now();await e.DB.prepare('UPDATE vacata_sara_orders SET slots=? WHERE id=?').bind(JSON.stringify([now-3000,now-2000,now-1000]),r.id).run();
 s=await sara(e,a);assert.equal(s.request.status,'expired');assert.equal((await call(e,root+'sara/'+r.id,'PATCH',{action:'select',version:r.version,locationIndex:0,slotIndex:0},a.token)).status,409);
 await e.DB.prepare("UPDATE vacata_sara_orders SET status='confirmed' WHERE id=?").bind(r.id).run();assert.equal((await sara(e,a)).request.status,'confirmed');e.DB.close();
});

test('legacy requests migrate without changing their IDs, history or cooldown',async()=>{
 const e=env(),a=await account(e,'alpha',true),id=crypto.randomUUID(),now=Date.now();
 // Simulate a request from the previous release. New insert trigger also checks
 // the untouched legacy table, so a stale worker cannot create a second order.
 await e.DB.prepare("INSERT INTO vacata_sara_requests(id,user_id,flavors,status,created_at,updated_at) VALUES(?,?,?,'completed',?,?)").bind(id,a.user.id,JSON.stringify(['mango']),now,now).run();
 assert.equal((await call(e,root+'sara','POST',choice,a.token)).status,409);
 const old=await e.DB.prepare('SELECT * FROM vacata_sara_requests WHERE id=?').bind(id).first();assert.equal(old.status,'completed');assert.equal(old.created_at,now);e.DB.close();
});

test('game progress merges monotonically and account deletion cascades private requests and permissions',async()=>{
 const e=env(),a=await account(e,'alpha',true),b=await account(e,'bravo');
 for(const progress of[{coins:['c1'],companions:false,cycled:true},{coins:['c2'],companions:true,cycled:false}])assert.equal((await call(e,root+'game','PUT',progress,a.token)).status,200);
 const s=await value(await call(e,root+'game','GET',null,a.token));assert.deepEqual(s.coins.sort(),['c1','c2']);assert.equal(s.companions,true);assert.equal(s.cycled,true);assert.equal((await value(await call(e,root+'game','GET',null,b.token))).coins.length,0);
 assert.equal((await call(e,root+'game','PUT',{coins:['fake'],companions:false,cycled:false},a.token)).status,400);assert.equal((await call(e,root+'game')).status,401);
 await order(e,a);assert.equal((await call(e,'/api/lbds/me','DELETE',null,a.token)).status,200);
 for(const table of ['vacata_game','vacata_sara_requests','vacata_sara_orders','vacata_permissions'])assert.equal((await e.DB.prepare('SELECT count(*) n FROM '+table).first()).n,0);e.DB.close();
});
