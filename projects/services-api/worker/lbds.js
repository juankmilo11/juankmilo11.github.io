import {vacataRoute} from './vacata.js';
// Administrative account data only. No clinical files, identity documents or diagnoses.
export async function lbdsRoute(request,env,url,h){
 const {fail,response,jsonBody,hash,random,passwordHash,verifyPassword,rate,cleanText}=h;
 const path=url.pathname,method=request.method,now=Date.now();
 const userView=u=>({id:u.id,username:u.username,alias:u.alias,email:u.email,city:u.city,guardian:Boolean(u.guardian),createdAt:u.created_at});
 const deviceHash=async data=>{if(!/^[a-f0-9-]{32,64}$/.test(data.device||''))fail(400,'invalid_device','Falta la identificación de este navegador.');return hash(data.device);};
 if(path==='/api/lbds/register'&&method==='POST'){
  await rate(env,request,'lbds-register',5,3600000);const d=await jsonBody(request,6000);
  if(d.consent!==true||!['adult','guardian'].includes(d.ageConsent))fail(400,'consent_required','Se necesita autorización del titular o del acudiente.');
  const username=cleanText(d.username,32,true).toLowerCase(),alias=cleanText(d.alias,24,true),email=cleanText(d.email||'',120),city=cleanText(d.city||'',80);
  if(!/^[a-z0-9_]{4,32}$/.test(username)||alias.length<2||typeof d.password!=='string'||d.password.length<14||d.password.length>128||email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,'invalid_input','Revisa el usuario, el alias y la contraseña (mínimo 14 caracteres).');
  const device=await deviceHash(d);if(await env.DB.prepare('SELECT user_id FROM lbds_devices WHERE device_hash=?').bind(device).first())fail(409,'device_registered','Este navegador ya tiene una cuenta vinculada. Inicia sesión con ella.');
  const id=crypto.randomUUID();try{await env.DB.batch([env.DB.prepare('INSERT INTO lbds_users(id,username,alias,email,city,password_hash,guardian,consent_version,created_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,username,alias,email,city,await passwordHash(d.password),d.ageConsent==='guardian'?1:0,'2026-12-minimal',new Date().toISOString()),env.DB.prepare('INSERT INTO lbds_devices(device_hash,user_id) VALUES(?,?)').bind(device,id)]);}catch(e){if(String(e).includes('UNIQUE'))fail(409,'account_exists','El usuario o este navegador ya está registrado.');throw e;}
  return response({ok:true},201);
 }
 if(path==='/api/lbds/login'&&method==='POST'){
  await rate(env,request,'lbds-login',10,900000);const d=await jsonBody(request,4000),username=cleanText(d.username,32,true).toLowerCase(),u=await env.DB.prepare('SELECT * FROM lbds_users WHERE username=?').bind(username).first();
  if(!u||!await verifyPassword(d.password,u.password_hash))fail(401,'invalid_credentials','Usuario o contraseña incorrectos.');
  const device=await deviceHash(d),bound=await env.DB.prepare('SELECT user_id FROM lbds_devices WHERE device_hash=?').bind(device).first();if(bound&&bound.user_id!==u.id)fail(409,'device_registered','Este navegador pertenece a otra cuenta.');
  const token=random(),expiresAt=now+86400000;
  await env.DB.batch([env.DB.prepare('INSERT INTO lbds_devices(device_hash,user_id) VALUES(?,?) ON CONFLICT(device_hash) DO NOTHING').bind(device,u.id),env.DB.prepare('INSERT INTO lbds_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(await hash(token),u.id,expiresAt),env.DB.prepare('DELETE FROM lbds_sessions WHERE expires_at<?').bind(now)]);
  // Concurrent logins cannot bind a device to two users.
  const binding=await env.DB.prepare('SELECT user_id FROM lbds_devices WHERE device_hash=?').bind(device).first();if(binding.user_id!==u.id){await env.DB.prepare('DELETE FROM lbds_sessions WHERE token_hash=?').bind(await hash(token)).run();fail(409,'device_registered');}
  return response({token,expiresAt,user:userView(u)});
 }
 const raw=request.headers.get('Authorization')?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];if(!raw)fail(401,'unauthorized');
 const tokenHash=await hash(raw),session=await env.DB.prepare('SELECT user_id FROM lbds_sessions WHERE token_hash=? AND expires_at>?').bind(tokenHash,now).first();if(!session)fail(401,'unauthorized','Tu sesión terminó. Vuelve a entrar.');
 const uid=session.user_id;
 if(path.startsWith('/api/lbds/vacata'))return vacataRoute(request,env,url,h,uid);
 if(path==='/api/lbds/me'&&method==='GET')return response({user:userView(await env.DB.prepare('SELECT * FROM lbds_users WHERE id=?').bind(uid).first())});
 if(path==='/api/lbds/me'&&method==='DELETE'){
  await env.DB.prepare('DELETE FROM lbds_users WHERE id=?').bind(uid).run();return response({ok:true});
 }
 if(path==='/api/lbds/logout'&&method==='POST'){await env.DB.batch([env.DB.prepare('DELETE FROM lbds_sessions WHERE token_hash=?').bind(tokenHash),env.DB.prepare('DELETE FROM lbds_presence WHERE user_id=?').bind(uid)]);return response({ok:true});}
 if(path==='/api/lbds/presence'&&method==='POST'){
  await rate(env,request,'lbds-presence',20,60000,uid);const d=await jsonBody(request,2000);
  if(d.visible===true){if(!Number.isFinite(d.x)||!Number.isFinite(d.y)||d.x<0||d.x>960||d.y<0||d.y>720||!Number.isInteger(d.palette)||d.palette<0||d.palette>4)fail(400,'invalid_position');await env.DB.prepare('INSERT INTO lbds_presence(user_id,x,y,palette,seen_at) VALUES(?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET x=excluded.x,y=excluded.y,palette=excluded.palette,seen_at=excluded.seen_at').bind(uid,d.x,d.y,d.palette,now).run();}
  else await env.DB.prepare('DELETE FROM lbds_presence WHERE user_id=?').bind(uid).run();
  await env.DB.prepare('DELETE FROM lbds_presence WHERE seen_at<?').bind(now-90000).run();
  const rows=await env.DB.prepare('SELECT u.id,u.alias,p.x,p.y,p.palette FROM lbds_presence p JOIN lbds_users u ON u.id=p.user_id WHERE p.seen_at>? AND u.id!=? ORDER BY p.seen_at DESC LIMIT 64').bind(now-20000,uid).all();return response({players:rows.results});
 }
 if(path==='/api/lbds/journeys'&&method==='GET')return response({items:(await env.DB.prepare('SELECT id,kind,status,due,reference,version,created_at,updated_at FROM lbds_journeys WHERE user_id=? ORDER BY created_at DESC LIMIT 100').bind(uid).all()).results});
 if(path==='/api/lbds/journeys'&&method==='POST'){
  await rate(env,request,'lbds-journey',20,3600000,uid);const d=await jsonBody(request,2000);
  if(!['affiliation','appointment','medicine','pqrs','insurance','vaccine','disability','prevention'].includes(d.kind))fail(400,'invalid_kind');
  const count=await env.DB.prepare('SELECT count(*) n FROM lbds_journeys WHERE user_id=?').bind(uid).first();if(count.n>=100)fail(409,'journey_limit');const id=crypto.randomUUID(),date=new Date().toISOString();
  await env.DB.prepare('INSERT INTO lbds_journeys(id,user_id,kind,created_at,updated_at) VALUES(?,?,?,?,?)').bind(id,uid,d.kind,date,date).run();return response({id},201);
 }
 const match=path.match(/^\/api\/lbds\/journeys\/([a-f0-9-]{36})$/);
 if(match&&method==='PATCH'){
  const d=await jsonBody(request,2000);if(!['preparing','submitted','waiting','resolved'].includes(d.status)||!Number.isInteger(d.version)||d.due&&!/^\d{4}-\d{2}-\d{2}$/.test(d.due))fail(400,'invalid_input');const reference=cleanText(d.reference||'',60);if(d.due&&!Number.isFinite(Date.parse(d.due)))fail(400,'invalid_date');
  const r=await env.DB.prepare('UPDATE lbds_journeys SET status=?,due=?,reference=?,version=version+1,updated_at=? WHERE id=? AND user_id=? AND version=? RETURNING id').bind(d.status,d.due||'',reference,new Date().toISOString(),match[1],uid,d.version).first();if(!r)fail(409,'version_conflict','Actualiza la lista antes de guardar.');return response({ok:true});
 }
 fail(404,'not_found');
}
