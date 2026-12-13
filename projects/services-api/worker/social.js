const SOCIAL_PREFIX='/api/lbds/social/';
const SOCIAL_PRESENT_MS=20000,SOCIAL_MESSAGE_MS=120000,SOCIAL_RECEIPT_MS=600000;
const socialUUID=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
const socialB64=(value,min,max)=>typeof value==='string'&&value.length>=min&&value.length<=max&&/^[A-Za-z0-9_-]+$/.test(value);
export async function clearSocialPresence(db,uid,tokenHash){
 // A delayed old tab must not remove a newer session's key or mail.
 await db.batch([
  db.prepare('DELETE FROM vacata_chat_presence WHERE user_id=? AND session_hash=?').bind(uid,tokenHash),
  db.prepare('DELETE FROM vacata_chat_messages WHERE (sender_id=? AND sender_session=?) OR (recipient_id=? AND recipient_session=?)').bind(uid,tokenHash,uid,tokenHash)
 ]);
}
export async function socialRoute(request,env,url,h,uid,tokenHash){
 const {response,fail,jsonBody,rate,hash}=h,db=env.DB,now=Date.now(),path=url.pathname;
 if(!path.startsWith(SOCIAL_PREFIX))fail(404,'not_found');
 const validSession=await db.prepare('SELECT user_id FROM lbds_sessions WHERE token_hash=? AND user_id=? AND expires_at>?').bind(tokenHash,uid,now).first();
 if(!validSession)fail(401,'unauthorized');
 await rate(env,request,'vacata-social-total',100,60000,uid);
 await db.batch([
  db.prepare('DELETE FROM vacata_chat_messages WHERE expires_at<=? OR NOT EXISTS(SELECT 1 FROM vacata_chat_presence p JOIN lbds_presence w ON w.user_id=p.user_id AND w.session_hash=p.session_hash WHERE p.user_id=vacata_chat_messages.sender_id AND p.session_hash=vacata_chat_messages.sender_session AND p.key_id=vacata_chat_messages.sender_key_id AND p.seen_at>? AND w.seen_at>?) OR NOT EXISTS(SELECT 1 FROM vacata_chat_presence p JOIN lbds_presence w ON w.user_id=p.user_id AND w.session_hash=p.session_hash WHERE p.user_id=vacata_chat_messages.recipient_id AND p.session_hash=vacata_chat_messages.recipient_session AND p.key_id=vacata_chat_messages.recipient_key_id AND p.seen_at>? AND w.seen_at>?)').bind(now,now-SOCIAL_PRESENT_MS,now-SOCIAL_PRESENT_MS,now-SOCIAL_PRESENT_MS,now-SOCIAL_PRESENT_MS),
  db.prepare('DELETE FROM vacata_chat_presence WHERE seen_at<=? OR NOT EXISTS(SELECT 1 FROM lbds_presence w WHERE w.user_id=vacata_chat_presence.user_id AND w.session_hash=vacata_chat_presence.session_hash AND w.seen_at>?)').bind(now-SOCIAL_PRESENT_MS,now-SOCIAL_PRESENT_MS),
  db.prepare('DELETE FROM vacata_chat_receipts WHERE expires_at<=?').bind(now)
 ]);
 const own=()=>db.prepare('SELECT p.* FROM vacata_chat_presence p JOIN lbds_presence w ON w.user_id=p.user_id AND w.session_hash=p.session_hash WHERE p.user_id=? AND p.session_hash=? AND p.seen_at>? AND w.seen_at>?').bind(uid,tokenHash,now-SOCIAL_PRESENT_MS,now-SOCIAL_PRESENT_MS).first();
 if(path===SOCIAL_PREFIX+'presence'&&request.method==='POST'){
  await rate(env,request,'vacata-social-presence',40,60000,uid);
  const d=await jsonBody(request,1800);
  if(d.active!==true){await clearSocialPresence(db,uid,tokenHash);return response({players:[]});}
  const world=await db.prepare('SELECT user_id FROM lbds_presence WHERE user_id=? AND session_hash=? AND seen_at>?').bind(uid,tokenHash,now-SOCIAL_PRESENT_MS).first();
  if(!world)fail(409,'outside_required','Sal al mapa y comparte tu presencia para conversar.');
  if(!socialUUID(d.keyId)||!d.publicKey||d.publicKey.kty!=='EC'||d.publicKey.crv!=='P-256'||!socialB64(d.publicKey.x,43,43)||!socialB64(d.publicKey.y,43,43)||Object.keys(d.publicKey).some(key=>!['kty','crv','x','y','ext','key_ops'].includes(key)))fail(400,'invalid_chat_key');
  const publicKey={kty:'EC',crv:'P-256',x:d.publicKey.x,y:d.publicKey.y};
  try{await crypto.subtle.importKey('jwk',publicKey,{name:'ECDH',namedCurve:'P-256'},false,[]);}catch{fail(400,'invalid_chat_key');}
  const previous=await db.prepare('SELECT key_id,session_hash,public_key FROM vacata_chat_presence WHERE user_id=?').bind(uid).first();
  if(previous&&previous.key_id===d.keyId&&previous.session_hash===tokenHash&&previous.public_key!==JSON.stringify(publicKey))fail(409,'chat_key_conflict');
  // Keep a stable key for a live tab. Rotation discards ciphertext addressed to its old key.
  if(previous&&(previous.key_id!==d.keyId||previous.session_hash!==tokenHash))await db.prepare('DELETE FROM vacata_chat_messages WHERE sender_id=? OR recipient_id=?').bind(uid,uid).run();
  await db.prepare('INSERT INTO vacata_chat_presence(user_id,session_hash,key_id,public_key,seen_at) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM lbds_presence WHERE user_id=? AND session_hash=? AND seen_at>?) ON CONFLICT(user_id) DO UPDATE SET session_hash=excluded.session_hash,key_id=excluded.key_id,public_key=excluded.public_key,seen_at=excluded.seen_at').bind(uid,tokenHash,d.keyId,JSON.stringify(publicKey),now,uid,tokenHash,now-SOCIAL_PRESENT_MS).run();
  const rows=await db.prepare('SELECT u.id,u.alias,p.key_id,p.public_key FROM vacata_chat_presence p JOIN lbds_presence w ON w.user_id=p.user_id AND w.session_hash=p.session_hash JOIN lbds_users u ON u.id=p.user_id JOIN lbds_sessions s ON s.token_hash=p.session_hash WHERE p.user_id<>? AND p.seen_at>? AND w.seen_at>? AND s.expires_at>? ORDER BY u.alias,u.id LIMIT 64').bind(uid,now-SOCIAL_PRESENT_MS,now-SOCIAL_PRESENT_MS,now).all();
  return response({players:rows.results.map(p=>({id:p.id,alias:p.alias,keyId:p.key_id,publicKey:JSON.parse(p.public_key)}))});
 }
 const sender=await own();if(!sender)fail(409,'outside_required','La conversación está disponible en el mapa.');
 if(path===SOCIAL_PREFIX+'messages'&&request.method==='GET'){
  await rate(env,request,'vacata-social-read',40,60000,uid);
  // DELETE RETURNING delivers only this session's mailbox, once. No read/export route exists for ADMIN.
  const result=await db.prepare('DELETE FROM vacata_chat_messages WHERE rowid IN (SELECT rowid FROM vacata_chat_messages WHERE recipient_id=? AND recipient_session=? AND recipient_key_id=? AND expires_at>? ORDER BY created_at,id LIMIT 64) RETURNING id,sender_id,sender_key_id,sender_public_key,recipient_key_id,iv,ciphertext,created_at,expires_at,(SELECT alias FROM lbds_users WHERE id=sender_id) AS alias').bind(uid,tokenHash,sender.key_id,now).all();
  return response({messages:result.results.map(m=>({id:m.id,from:m.sender_id,alias:m.alias,keyId:m.sender_key_id,publicKey:JSON.parse(m.sender_public_key),recipientKeyId:m.recipient_key_id,iv:m.iv,ciphertext:m.ciphertext,createdAt:m.created_at,expiresAt:m.expires_at}))});
 }
 if(path===SOCIAL_PREFIX+'messages'&&request.method==='POST'){
  await rate(env,request,'vacata-social-send',20,60000,uid);
  const d=await jsonBody(request,130000);
  if(!socialUUID(d.id)||!Array.isArray(d.envelopes)||d.envelopes.length<1||d.envelopes.length>64||new Set(d.envelopes.map(e=>e?.recipientId)).size!==d.envelopes.length)fail(400,'invalid_chat_message');
  for(const e of d.envelopes)if(!e||!socialUUID(e.recipientId)||e.recipientId===uid||!socialUUID(e.keyId)||!socialB64(e.iv,16,16)||!socialB64(e.ciphertext,24,1800))fail(400,'invalid_chat_message');
  const canonical=JSON.stringify({id:d.id,envelopes:d.envelopes.map(e=>({recipientId:e.recipientId,keyId:e.keyId,iv:e.iv,ciphertext:e.ciphertext})).sort((a,b)=>a.recipientId.localeCompare(b.recipientId))}),fingerprint=await hash(canonical);
  const previous=await db.prepare('SELECT sender_id,fingerprint FROM vacata_chat_receipts WHERE id=?').bind(d.id).first();
  if(previous){if(previous.sender_id!==uid||previous.fingerprint!==fingerprint)fail(409,'message_conflict');return response({ok:true,delivered:0});}
  const statements=[db.prepare('INSERT INTO vacata_chat_receipts(id,sender_id,fingerprint,expires_at) VALUES(?,?,?,?)').bind(d.id,uid,fingerprint,now+SOCIAL_RECEIPT_MS)];
  // The recipient session comes from the authoritative live-key row, never a client field.
  for(const e of d.envelopes){
   statements.push(db.prepare('INSERT INTO vacata_chat_messages(id,sender_id,recipient_id,sender_session,recipient_session,sender_key_id,recipient_key_id,sender_public_key,iv,ciphertext,created_at,expires_at) SELECT ?,?,?,?,recipient.session_hash,?,?,?,?,?,?,? FROM vacata_chat_presence recipient JOIN lbds_presence rw ON rw.user_id=recipient.user_id AND rw.session_hash=recipient.session_hash JOIN lbds_sessions rs ON rs.token_hash=recipient.session_hash WHERE recipient.user_id=? AND recipient.key_id=? AND recipient.seen_at>? AND rw.seen_at>? AND rs.expires_at>? AND EXISTS(SELECT 1 FROM vacata_chat_presence p JOIN lbds_presence w ON w.user_id=p.user_id AND w.session_hash=p.session_hash WHERE p.user_id=? AND p.session_hash=? AND p.key_id=? AND p.seen_at>? AND w.seen_at>?)').bind(d.id,uid,e.recipientId,tokenHash,sender.key_id,e.keyId,sender.public_key,e.iv,e.ciphertext,now,now+SOCIAL_MESSAGE_MS,e.recipientId,e.keyId,now-SOCIAL_PRESENT_MS,now-SOCIAL_PRESENT_MS,now,uid,tokenHash,sender.key_id,now-SOCIAL_PRESENT_MS,now-SOCIAL_PRESENT_MS));
  }
  let result;try{result=await db.batch(statements);}catch(error){if(String(error).includes('vacata_chat_receipts.id'))fail(409,'message_conflict');throw error;}
  return response({ok:true,delivered:result.slice(1).reduce((n,r)=>n+(r.meta?.changes||0),0)},201);
 }
 fail(404,'not_found');
}
