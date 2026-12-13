import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import worker,{hash} from '../worker/index.js';
import {D1Database,R2Bucket} from './adapter.mjs';
import {createSocialIdentity,encryptSocialMessage,decryptSocialMessage} from './social-crypto.mjs';
const ORIGIN='https://juankmilo11.github.io';
async function fixture(){
 const env={DB:new D1Database(),BUCKET:new R2Bucket(),ALLOWED_ORIGINS:ORIGIN,RATE_LIMIT_SECRET:'synthetic social testing only'};
 if(!env.DB.sqlite.prepare("SELECT name FROM sqlite_master WHERE name='vacata_chat_presence'").get())env.DB.sqlite.exec(readFileSync(new URL('../drizzle/0010_vacata_social.sql',import.meta.url),'utf8'));
 const users=[];
 for(const alias of ['Amarillo','Azul','Verde']){const id=crypto.randomUUID(),token=Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url'),tokenHash=await hash(token),key=await createSocialIdentity();env.DB.sqlite.prepare('INSERT INTO lbds_users(id,username,alias,password_hash,consent_version,created_at) VALUES(?,?,?,?,?,?)').run(id,alias.toLowerCase(),alias,'test-hash','test',new Date().toISOString());env.DB.sqlite.prepare('INSERT INTO lbds_sessions VALUES(?,?,?)').run(tokenHash,id,Date.now()+3600000);users.push({id,alias,token,tokenHash,key});}
 return {env,users};
}
async function call(env,route,user,method='GET',data){const headers={Origin:ORIGIN};if(user)headers.Authorization='Bearer '+user.token;let body;if(data!==undefined){headers['Content-Type']='application/json';body=JSON.stringify(data);}const r=await worker.fetch(new Request('https://api.example'+route,{method,headers,body}),env);return {status:r.status,value:await r.json()};}
async function world(env,user,on=true){return call(env,'/api/lbds/presence',user,'POST',{visible:on,x:400,y:400,palette:0});}
async function online(env,user){await world(env,user);return call(env,'/api/lbds/social/presence',user,'POST',{active:true,keyId:user.key.keyId,publicKey:user.key.publicKey});}
async function envelope(sender,recipient,text='Hola, ciudad',id=crypto.randomUUID()){return {id,envelopes:[await encryptSocialMessage(sender.key,sender.id,{id:recipient.id,keyId:recipient.key.keyId,publicKey:recipient.key.publicKey},id,text)]};}

test('chat authenticates users, requires outdoor presence and reveals only aliases/public keys',async()=>{
 const {env,users:[a,b]}=await fixture();try{
 assert.equal((await call(env,'/api/lbds/social/messages',null)).status,401);
 assert.equal((await call(env,'/api/lbds/social/presence',a,'POST',{active:true,keyId:a.key.keyId,publicKey:a.key.publicKey})).status,409);
 await online(env,a);const peers=await online(env,b);assert.equal(peers.status,200);assert.deepEqual(peers.value.players.map(p=>p.alias),['Amarillo']);assert.doesNotMatch(JSON.stringify(peers.value),/token|session|password|email|username|x":400/);
 assert.equal((await call(env,'/api/lbds/social/presence',a,'POST',{active:true,keyId:a.key.keyId,publicKey:{...a.key.publicKey,d:'secret'}})).status,400);
 assert.equal((await call(env,'/api/lbds/social/presence',a,'POST',{active:true,keyId:a.key.keyId,publicKey:{...a.key.publicKey,x:'a'.repeat(43),y:'b'.repeat(43)}})).status,400);
 await world(env,a,false);assert.equal((await call(env,'/api/lbds/social/messages',a)).status,409);
 assert.equal((await online(env,b)).value.players.length,0);
 }finally{env.DB.close();}
});

test('encrypted mail is recipient/session bound, one-time, and never plaintext in the database',async()=>{
 const {env,users:[a,b,c]}=await fixture();try{
 await Promise.all([online(env,a),online(env,b),online(env,c)]);
 const text='Mensaje privado <img src=x onerror=alert(1)>',data=await envelope(a,b,text);
 const sent=await call(env,'/api/lbds/social/messages',a,'POST',data);assert.equal(sent.status,201);assert.equal(sent.value.delivered,1);
 const stored=env.DB.sqlite.prepare('SELECT * FROM vacata_chat_messages').get();assert.ok(stored.ciphertext);assert.equal(JSON.stringify(stored).includes(text),false);assert.equal(JSON.stringify(stored).includes(a.token),false);
 assert.deepEqual((await call(env,'/api/lbds/social/messages',c)).value.messages,[]);
 const inbox=await call(env,'/api/lbds/social/messages',b);assert.equal(inbox.value.messages.length,1);assert.equal(await decryptSocialMessage(b.key,b.id,inbox.value.messages[0]),text);
 assert.deepEqual((await call(env,'/api/lbds/social/messages',b)).value.messages,[]);
 assert.equal((await call(env,'/api/lbds/social/messages',a,'POST',data)).value.delivered,0);
 assert.equal((await call(env,'/api/lbds/social/messages',a,'POST',{...data,envelopes:[{...data.envelopes[0],ciphertext:'A'.repeat(48)}]})).status,409);
 const wrong=await createSocialIdentity();await assert.rejects(()=>decryptSocialMessage(wrong,b.id,inbox.value.messages[0]));
 await assert.rejects(()=>decryptSocialMessage(b.key,c.id,inbox.value.messages[0]));
 await assert.rejects(()=>decryptSocialMessage(b.key,b.id,{...inbox.value.messages[0],id:crypto.randomUUID()}));
 }finally{env.DB.close();}
});

test('entering a building, logout, key rotation and expiration remove access immediately',async()=>{
 const {env,users:[a,b]}=await fixture();try{
 await online(env,a);await online(env,b);
 await call(env,'/api/lbds/social/messages',a,'POST',await envelope(a,b));
 await world(env,b,false);assert.equal(env.DB.sqlite.prepare('SELECT count(*) n FROM vacata_chat_messages').get().n,0);assert.equal((await call(env,'/api/lbds/social/messages',b)).status,409);
 await online(env,b);await call(env,'/api/lbds/social/messages',a,'POST',await envelope(a,b));
 b.key=await createSocialIdentity();await online(env,b);assert.equal(env.DB.sqlite.prepare('SELECT count(*) n FROM vacata_chat_messages').get().n,0);
 await call(env,'/api/lbds/social/messages',a,'POST',await envelope(a,b));env.DB.sqlite.exec('UPDATE vacata_chat_messages SET expires_at=0');assert.deepEqual((await call(env,'/api/lbds/social/messages',b)).value.messages,[]);assert.equal(env.DB.sqlite.prepare('SELECT count(*) n FROM vacata_chat_messages').get().n,0);
 await call(env,'/api/lbds/social/messages',a,'POST',await envelope(a,b));await call(env,'/api/lbds/logout',a,'POST',{});assert.equal(env.DB.sqlite.prepare('SELECT count(*) n FROM vacata_chat_messages').get().n,0);assert.equal((await call(env,'/api/lbds/social/messages',a)).status,401);
 }finally{env.DB.close();}
});

test('offline/stale recipients, malformed envelopes, flooding and expired sessions are rejected',async()=>{
 const {env,users:[a,b,c]}=await fixture();try{
 await online(env,a);await online(env,b);
 const offline=await call(env,'/api/lbds/social/messages',a,'POST',await envelope(a,c));assert.equal(offline.value.delivered,0);
 for(const patch of [{iv:'x'},{ciphertext:'x'},{recipientId:a.id},{keyId:'wrong'}]){const data=await envelope(a,b);Object.assign(data.envelopes[0],patch);assert.equal((await call(env,'/api/lbds/social/messages',a,'POST',data)).status,400);}
 const duplicate=await envelope(a,b);duplicate.envelopes.push({...duplicate.envelopes[0]});assert.equal((await call(env,'/api/lbds/social/messages',a,'POST',duplicate)).status,400);
 env.DB.sqlite.prepare('UPDATE lbds_presence SET seen_at=0 WHERE user_id=?').run(b.id);assert.equal((await call(env,'/api/lbds/social/messages',a,'POST',await envelope(a,b))).value.delivered,0);
 for(let i=0;i<20;i++)await call(env,'/api/lbds/social/messages',a,'POST',await envelope(a,b));assert.equal((await call(env,'/api/lbds/social/messages',a,'POST',await envelope(a,b))).status,429);
 env.DB.sqlite.prepare('UPDATE lbds_sessions SET expires_at=0 WHERE token_hash=?').run(a.tokenHash);assert.equal((await call(env,'/api/lbds/social/messages',a)).status,401);
 }finally{env.DB.close();}
});

test('a delayed old session cannot clear the active session key or receive its mail',async()=>{
 const {env,users:[a,b]}=await fixture();try{
 await online(env,a);await online(env,b);const old={...b};const token=Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');b.token=token;b.tokenHash=await hash(token);b.key=await createSocialIdentity();env.DB.sqlite.prepare('INSERT INTO lbds_sessions VALUES(?,?,?)').run(b.tokenHash,b.id,Date.now()+3600000);await online(env,b);
 await call(env,'/api/lbds/social/presence',old,'POST',{active:false});assert.equal(env.DB.sqlite.prepare('SELECT key_id FROM vacata_chat_presence WHERE user_id=?').get(b.id).key_id,b.key.keyId);
 assert.equal((await call(env,'/api/lbds/social/messages',old)).status,409);
 await call(env,'/api/lbds/social/messages',a,'POST',await envelope(a,b));assert.equal((await call(env,'/api/lbds/social/messages',b)).value.messages.length,1);
 }finally{env.DB.close();}
});
