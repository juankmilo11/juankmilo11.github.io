import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import worker,{passwordHash} from '../worker/index.js';
import {goldDay} from '../worker/gold.js';
import {D1Database,R2Bucket} from './adapter.mjs';

const password='Synthetic gold account password 123!',adminHash=await passwordHash(password),origin='https://vacata-juankmilo.pages.dev';
const make=()=>({DB:new D1Database(),BUCKET:new R2Bucket(),ADMIN_PASSWORD_HASH:adminHash,RATE_LIMIT_SECRET:crypto.randomUUID(),ALLOWED_ORIGINS:origin});
async function call(env,path,method='GET',body,token){return worker.fetch(new Request('https://api.test'+path,{method,headers:{Origin:origin,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})}),env);}
async function account(env,name){const staff=await (await call(env,'/api/admin/login','POST',{password})).json(),body={username:name,alias:name,password,device:crypto.randomUUID(),consent:true,ageConsent:'adult'};assert.equal((await call(env,'/api/admin/lbds/users','POST',body,staff.token)).status,201);const user=await(await call(env,'/api/lbds/login','POST',body)).json();return {...user,staff:staff.token};}
const root='/api/lbds/vacata/';
const chest=(env,user)=>call(env,root+'gold','GET',null,user.token).then(r=>r.json());
async function initial(env,user){assert.equal((await call(env,root+'profile','PUT',{character:'male',visited:['town','library','home']},user.token)).status,200);assert.equal((await call(env,root+'game','PUT',{coins:['c1','c2','c3','c4','c5'],companions:true,cycled:true,accepted:['coins','companions','cycled','explore']},user.token)).status,200);}
const deliver=(env,user,kind,target,extra={})=>call(env,root+'daily/'+kind,'POST',{target,...extra},user.token);

test('chests require owner sessions; visits award once and other users cannot inspect them',async()=>{
 const env=make();try{const a=await account(env,'gold_alpha'),b=await account(env,'gold_bravo');
 assert.equal((await call(env,root+'gold')).status,401);
 for(let i=0;i<2;i++)assert.equal((await call(env,root+'profile','PUT',{character:'male',visited:['town','library','home']},a.token)).status,200);
 assert.equal((await chest(env,a)).total,3);assert.equal((await chest(env,b)).total,0);
 assert.equal((await(await call(env,root+'gold?userId='+a.user.id,'GET',null,b.token)).json()).total,0);
 assert.equal((await call(env,'/api/admin/vacata/gold?userId='+a.user.id,'GET',null,b.token)).status,401);
 const history=await(await call(env,'/api/admin/vacata/gold?userId='+a.user.id,'GET',null,a.staff)).json();assert.equal(history.gold.total,3);assert.equal(history.items.length,3);
 assert.equal((await deliver(env,a,'people','plaza')).status,409);
 }finally{env.DB.close();}
});

test('both daily routes unlock only after all four accepted initial missions',async()=>{
 const env=make();try{const a=await account(env,'gold_alpha');await initial(env,a);
 let state=await chest(env,a);assert.equal(state.enabled,true);assert.equal(state.total,3);
 for(const [kind,targets]of Object.entries({animals:['garden','library','river'],people:['plaza','crossroads','south']})){
  assert.equal((await deliver(env,a,kind,'forged')).status,400);
  assert.equal((await deliver(env,a,kind,targets[0],{points:100})).status,400);
  for(const target of targets.slice(0,2))assert.equal((await deliver(env,a,kind,target)).status,200);
  const simultaneous=await Promise.all([deliver(env,a,kind,targets[2]),deliver(env,a,kind,targets[2])]);
  const results=await Promise.all(simultaneous.map(r=>r.json()));assert.equal(results.filter(r=>r.awarded).length,1);
 }
 state=await chest(env,a);assert.equal(state.total,5);assert.equal(state.daily,2);assert.ok(state.missions.every(m=>m.done));
 assert.equal((await(await deliver(env,a,'animals','garden')).json()).awarded,false);
 assert.equal((await env.DB.prepare('SELECT count(*) n FROM vacata_daily_deliveries').first()).n,6);
 const profiles=await(await call(env,'/api/admin/vacata/profiles','GET',null,a.staff)).json();assert.equal(profiles.items[0].gold_total,5);assert.equal(profiles.items[0].gold_daily,2);
 // Once unlocked, an older browser tab saving partial progress cannot relock it.
 await call(env,root+'game','PUT',{coins:[],companions:false,cycled:false,accepted:[]},a.token);
 assert.equal((await chest(env,a)).enabled,true);
 }finally{env.DB.close();}
});

test('daily rewards use the server day in Colombia and reopen once at midnight',async()=>{
 const original=Date.now;let now=Date.UTC(2026,11,14,4,59,59);Date.now=()=>now;const env=make();
 try{assert.equal(goldDay(now),'2026-12-13');const a=await account(env,'gold_alpha');await initial(env,a);
 for(const target of ['garden','library','river'])assert.equal((await deliver(env,a,'animals',target)).status,200);
 assert.equal((await chest(env,a)).total,4);
 now+=2000;assert.equal(goldDay(now),'2026-12-14');const next=await chest(env,a);assert.equal(next.missions[0].done,false);assert.deepEqual(next.missions[0].delivered,[]);
 assert.equal((await deliver(env,a,'animals','garden',{day:'2027-01-01'})).status,400);
 for(const target of ['garden','library','river'])assert.equal((await deliver(env,a,'animals',target)).status,200);
 assert.equal((await chest(env,a)).total,5);
 await env.DB.prepare('DELETE FROM lbds_users WHERE id=?').bind(a.user.id).run();
 assert.equal((await env.DB.prepare('SELECT count(*) n FROM vacata_gold_events').first()).n,0);assert.equal((await env.DB.prepare('SELECT count(*) n FROM vacata_daily_deliveries').first()).n,0);
 }finally{Date.now=original;env.DB.close();}
});

test('gold migration credits existing visits without changing account or progress records',()=>{
 const db=new D1Database(':memory:',{migrate:false});try{
 const entries=JSON.parse(readFileSync(new URL('../drizzle/meta/_journal.json',import.meta.url),'utf8')).entries;
 for(const entry of entries.filter(e=>e.idx<11))db.sqlite.exec(readFileSync(new URL('../drizzle/'+entry.tag+'.sql',import.meta.url),'utf8'));
 db.sqlite.prepare('INSERT INTO lbds_users(id,username,alias,password_hash,consent_version,created_at) VALUES(?,?,?,?,?,?)').run('existing-user','existing','Existing','existing-hash','v1',1);
 db.sqlite.prepare('INSERT INTO vacata_profiles(user_id,character,visited) VALUES(?,?,?)').run('existing-user','female',JSON.stringify(['town','home','home','unknown']));
 db.sqlite.exec(readFileSync(new URL('../drizzle/0011_vacata_gold.sql',import.meta.url),'utf8'));
 assert.equal(db.sqlite.prepare('SELECT count(*) n FROM vacata_gold_events').get().n,2);
 assert.equal(db.sqlite.prepare('SELECT password_hash FROM lbds_users').get().password_hash,'existing-hash');
 assert.equal(db.sqlite.prepare('SELECT character FROM vacata_profiles').get().character,'female');
 }finally{db.close();}
});

test('private and ADMIN gold history paginate without losing or repeating movements',async()=>{
 const env=make();try{const a=await account(env,'gold_history');
 for(let i=0;i<53;i++)await env.DB.prepare("INSERT INTO vacata_gold_events(user_id,reward_key,kind,subject,day,points,created_at) VALUES(?,?,'daily','animals','2026-12-13',1,?)").bind(a.user.id,'fixture-'+i,i).run();
 const own=await chest(env,a);assert.equal(own.total,53);assert.equal(own.history.items.length,50);assert.ok(own.history.nextCursor);
 const first=await(await call(env,'/api/admin/vacata/gold?userId='+a.user.id,'GET',null,a.staff)).json();
 const last=await(await call(env,'/api/admin/vacata/gold?userId='+a.user.id+'&before='+first.nextCursor,'GET',null,a.staff)).json();
 assert.equal(last.items.length,3);assert.equal(last.nextCursor,null);assert.equal(new Set([...first.items,...last.items].map(r=>r.cursor)).size,53);
 assert.equal((await call(env,'/api/admin/vacata/gold?userId='+a.user.id+'&before=-1','GET',null,a.staff)).status,400);
 }finally{env.DB.close();}
});
