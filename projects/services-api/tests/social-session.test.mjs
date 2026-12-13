import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{hash} from '../worker/index.js';
import {D1Database,R2Bucket} from './adapter.mjs';
import {createSocialIdentity,encryptSocialMessage,decryptSocialMessage} from './social-crypto.mjs';

const origin='https://juankmilo11.github.io';
async function call(env,path,user,method='GET',data){const r=await worker.fetch(new Request('https://api.example'+path,{method,headers:{Origin:origin,Authorization:'Bearer '+user.token,'Content-Type':'application/json'},...(data===undefined?{}:{body:JSON.stringify(data)})}),env);return {status:r.status,value:await r.json()};}
async function session(env,id,alias){const token=Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url'),tokenHash=await hash(token);await env.DB.prepare('INSERT INTO lbds_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(tokenHash,id,Date.now()+3600000).run();return {id,alias,token,tokenHash,key:await createSocialIdentity()};}
async function user(env,alias){const id=crypto.randomUUID();await env.DB.prepare('INSERT INTO lbds_users(id,username,alias,password_hash,consent_version,created_at) VALUES(?,?,?,?,?,?)').bind(id,alias.toLowerCase(),alias,'synthetic-test-hash','test',new Date().toISOString()).run();return session(env,id,alias);}
const world=(env,u,visible=true)=>call(env,'/api/lbds/presence',u,'POST',{visible,x:400,y:400,palette:0});
const announce=(env,u)=>call(env,'/api/lbds/social/presence',u,'POST',{active:true,keyId:u.key.keyId,publicKey:u.key.publicKey});

test('old sessions cannot borrow newer outdoor presence or remove its map avatar, chat key or mailbox',async()=>{
 const env={DB:new D1Database(),BUCKET:new R2Bucket(),ALLOWED_ORIGINS:origin,RATE_LIMIT_SECRET:crypto.randomUUID()};
 try{
  const old=await user(env,'Alice'),current=await session(env,old.id,'Alice'),peer=await user(env,'Bruno');
  await world(env,old);assert.equal((await announce(env,old)).status,200);
  await world(env,current);assert.equal((await announce(env,current)).status,200);
  await world(env,peer);assert.equal((await announce(env,peer)).status,200);
  assert.equal((await announce(env,old)).status,409,'an old token cannot register a chat key using the newer session map row');
  const hidden=await world(env,old,false);assert.deepEqual(hidden.value.players,[]);
  assert.equal((await env.DB.prepare('SELECT session_hash FROM lbds_presence WHERE user_id=?').bind(current.id).first()).session_hash,current.tokenHash);
  assert.equal((await call(env,'/api/lbds/social/messages',current)).status,200);
  assert.equal((await env.DB.prepare('SELECT key_id FROM vacata_chat_presence WHERE user_id=?').bind(current.id).first()).key_id,current.key.keyId);
  const id=crypto.randomUUID(),envelope=await encryptSocialMessage(peer.key,peer.id,{id:current.id,keyId:current.key.keyId,publicKey:current.key.publicKey},id,'Todavía estamos en la ciudad.');
  const sent=await call(env,'/api/lbds/social/messages',peer,'POST',{id,envelopes:[envelope]});assert.equal(sent.value.delivered,1);
  assert.equal((await call(env,'/api/lbds/logout',old,'POST',{})).status,200);
  const result=await call(env,'/api/lbds/social/messages',current);assert.equal(result.status,200);assert.equal(result.value.messages.length,1);
  assert.equal(await decryptSocialMessage(current.key,current.id,result.value.messages[0]),'Todavía estamos en la ciudad.');
  assert.equal((await call(env,'/api/lbds/me',old)).status,401);
  assert.equal((await world(env,current,false)).status,200);
  assert.equal((await env.DB.prepare('SELECT user_id FROM lbds_presence WHERE user_id=?').bind(current.id).first()),null);
  assert.equal((await call(env,'/api/lbds/social/messages',current)).status,409);
 }finally{env.DB.close();}
});
