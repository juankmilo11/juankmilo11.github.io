import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{passwordHash} from '../worker/index.js';
import {D1Database,R2Bucket} from './adapter.mjs';

const password='Synthetic account administration phrase',adminHash=await passwordHash(password);
const origin='https://juankmilo11.github.io';
const environment=()=>({DB:new D1Database(),BUCKET:new R2Bucket(),ADMIN_PASSWORD_HASH:adminHash,RATE_LIMIT_SECRET:crypto.randomUUID(),ALLOWED_ORIGINS:origin});
async function call(env,path,method='GET',data,token,requestOrigin=origin){
 const response=await worker.fetch(new Request('https://api.test'+path,{method,headers:{Origin:requestOrigin,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})}),env);
 return {status:response.status,value:await response.json()};
}
const draft=(username='alpha')=>({username,alias:'Vecino '+username,password,consent:true,ageConsent:'adult'});
const staff=async env=>(await call(env,'/api/admin/login','POST',{password})).value.token;
const create=async(env,token,data=draft())=>call(env,'/api/admin/lbds/users','POST',data,token);

test('public and user-authenticated registration cannot create accounts; only a current ADMIN session can',async()=>{
 const env=environment(),token=await staff(env);
 for(const data of[draft(),{}, {...draft(),role:'admin'}])assert.equal((await call(env,'/api/lbds/register','POST',data)).status,403);
 assert.equal((await create(env,undefined)).status,401);
 assert.equal((await create(env,token)).status,201);
 const user=(await call(env,'/api/lbds/login','POST',{...draft(),device:crypto.randomUUID()})).value;
 assert.equal((await create(env,user.token,draft('bravo'))).status,401);
 assert.equal((await call(env,'/api/lbds/register','POST',draft('bravo'),user.token)).status,403);
 assert.equal((await call(env,'/api/lbds/register','POST',draft('bravo'),token)).status,403);
 assert.equal((await call(env,'/api/admin/lbds/users','POST',draft('bravo'),token,'https://evil.example')).status,403);
 await env.DB.prepare('UPDATE sessions SET expires_at=0').run();
 assert.equal((await create(env,token,draft('bravo'))).status,401);
 assert.equal((await env.DB.prepare('SELECT count(*) n FROM lbds_users').first()).n,1);
 env.DB.close();
});

test('ADMIN creation hashes credentials, records authorization and leaves browser binding to first login',async()=>{
 const env=environment(),token=await staff(env),result=await create(env,token,{...draft('ALPHA'),ageConsent:'guardian',device:crypto.randomUUID(),id:'attacker-chosen-id',password_hash:'plaintext',canOrder:true});
 assert.equal(result.status,201);assert.equal(result.value.user.username,'alpha');assert.equal(result.value.user.guardian,true);
 assert.match(result.value.user.id,/^[a-f0-9-]{36}$/);assert.notEqual(result.value.user.id,'attacker-chosen-id');
 assert.doesNotMatch(JSON.stringify(result.value),/password|token|hash|device|canOrder/);
 const saved=await env.DB.prepare('SELECT * FROM lbds_users').first();
 assert.match(saved.password_hash,/^pbkdf2-sha256\$/);assert.notEqual(saved.password_hash,password);
 assert.equal(saved.consent_version,'2026-12-admin-created');assert.equal(saved.guardian,1);
 assert.equal((await env.DB.prepare('SELECT count(*) n FROM lbds_devices').first()).n,0);
 assert.equal((await env.DB.prepare('SELECT count(*) n FROM lbds_sessions').first()).n,0);
 const wrong=await call(env,'/api/lbds/login','POST',{...draft(),password:'incorrect',device:crypto.randomUUID()});assert.equal(wrong.status,401);
 assert.equal((await env.DB.prepare('SELECT count(*) n FROM lbds_devices').first()).n,0);
 const logged=await call(env,'/api/lbds/login','POST',{...draft(),device:crypto.randomUUID()});assert.equal(logged.status,200);
 assert.equal(logged.value.user.id,saved.id);assert.doesNotMatch(JSON.stringify(logged.value.user),/password|hash|device/);
 env.DB.close();
});

test('creation validates consent, guardian choice, username, alias and password before inserting',async()=>{
 const env=environment(),token=await staff(env);
 for(const change of[{consent:false},{ageConsent:'minor'},{ageConsent:null},{username:'abc'},{username:'a b c'},{username:'x'.repeat(33)},{alias:'A'},{alias:'x'.repeat(25)},{password:'short'},{password:'x'.repeat(129)},{email:'not-an-email'},{city:42},{username:{toString:'alpha'}}]){
  const r=await create(env,token,{...draft(),...change});assert.equal(r.status,400,JSON.stringify(change));
 }
 assert.equal((await env.DB.prepare('SELECT count(*) n FROM lbds_users').first()).n,0);
 env.DB.close();
});

test('duplicate ADMIN creations are atomic and case-insensitive without duplicate devices or sessions',async()=>{
 const env=environment(),token=await staff(env),results=await Promise.all([create(env,token,draft('alpha')),create(env,token,draft('ALPHA'))]);
 assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);assert.equal(results.find(r=>r.status===409).value.error.code,'account_exists');
 assert.equal((await env.DB.prepare('SELECT count(*) n FROM lbds_users').first()).n,1);
 assert.equal((await env.DB.prepare('SELECT count(*) n FROM lbds_devices').first()).n,0);
 assert.equal((await env.DB.prepare('SELECT count(*) n FROM lbds_sessions').first()).n,0);
 env.DB.close();
});

test('competing first logins on one browser bind exactly one account and issue only its session',async()=>{
 const env=environment(),token=await staff(env),device=crypto.randomUUID();
 await create(env,token,draft('alpha'));await create(env,token,draft('bravo'));
 const results=await Promise.all(['alpha','bravo'].map(username=>call(env,'/api/lbds/login','POST',{username,password,device})));
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const winner=results.find(r=>r.status===200),loser=results.find(r=>r.status===409);
 assert.equal(loser.value.error.code,'device_registered');assert.equal(loser.value.token,undefined);
 const sessions=(await env.DB.prepare('SELECT user_id FROM lbds_sessions').all()).results;
 assert.equal(sessions.length,1);assert.equal(sessions[0].user_id,winner.value.user.id);
 assert.equal((await env.DB.prepare('SELECT count(*) n FROM lbds_devices').first()).n,1);
 const another=winner.value.user.username==='alpha'?'bravo':'alpha';
 assert.equal((await call(env,'/api/lbds/login','POST',{username:another,password,device})).status,409);
 assert.equal((await call(env,'/api/lbds/login','POST',{username:another,password,device:crypto.randomUUID()})).status,200);
 env.DB.close();
});
