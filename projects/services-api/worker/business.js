// Tenant-scoped scheduling. Legacy PACA/Vacatá tables and administrator sessions stay intact.
export const BUSINESS_DEFAULT={open:false,timeZone:'America/New_York',start:'10:00',end:'18:00',weekdays:[1,2,3,4,5],buffer:15,lead:120,horizon:60,closedDates:[],blocks:[],services:[{id:'massage',name:'Masaje de relajación',minutes:60},{id:'cupping',name:'Sesión con ventosas',minutes:45},{id:'restore',name:'Pausa completa',minutes:90}]};
const mins=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s)?Number(s.slice(0,2))*60+Number(s.slice(3)):NaN;
const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const dateOK=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T12:00Z'))&&new Date(s+'T12:00Z').toISOString().slice(0,10)===s;
const add=(day,n)=>{const d=new Date(day+'T12:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
export function businessNow(zone){const p=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()),v=k=>p.find(x=>x.type===k).value;return{date:v('year')+'-'+v('month')+'-'+v('day'),minute:Number(v('hour'))*60+Number(v('minute'))};}
export function validateBusinessConfig(d,fail){
 if(!d||typeof d!=='object'||typeof d.open!=='boolean')fail(400,'invalid_schedule');
 try{new Intl.DateTimeFormat('en',{timeZone:d.timeZone}).format()}catch{fail(400,'invalid_timezone')}
 if(typeof d.timeZone!=='string'||d.timeZone.length>80||!Number.isFinite(mins(d.start))||!Number.isFinite(mins(d.end))||mins(d.start)<360||mins(d.end)>1320||mins(d.start)>=mins(d.end)||mins(d.start)%15||mins(d.end)%15||!Array.isArray(d.weekdays)||!d.weekdays.length||d.weekdays.length>7||d.weekdays.some(x=>!Number.isInteger(x)||x<0||x>6)||!Number.isInteger(d.buffer)||d.buffer<0||d.buffer>60||d.buffer%15||!Number.isInteger(d.lead)||d.lead<0||d.lead>10080||!Number.isInteger(d.horizon)||d.horizon<1||d.horizon>180)fail(400,'invalid_schedule');
 if(!Array.isArray(d.services)||!d.services.length||d.services.length>12||!Array.isArray(d.closedDates)||d.closedDates.length>366||d.closedDates.some(x=>!dateOK(x))||!Array.isArray(d.blocks)||d.blocks.length>500)fail(400,'invalid_schedule');
 const ids=new Set(),services=d.services.map(s=>{if(!/^[a-z][a-z0-9_-]{1,39}$/.test(s.id)||ids.has(s.id)||typeof s.name!=='string'||s.name.trim().length<2||s.name.length>80||!Number.isInteger(s.minutes)||s.minutes<15||s.minutes>240||s.minutes%15)fail(400,'invalid_services');ids.add(s.id);return{id:s.id,name:s.name.trim(),minutes:s.minutes}});
 const blocks=d.blocks.map(b=>{if(!dateOK(b.date)||!Number.isFinite(mins(b.start))||!Number.isFinite(mins(b.end))||mins(b.start)>=mins(b.end))fail(400,'invalid_block');return{date:b.date,start:b.start,end:b.end}});
 return{open:d.open,timeZone:d.timeZone,start:d.start,end:d.end,weekdays:[...new Set(d.weekdays)],buffer:d.buffer,lead:d.lead,horizon:d.horizon,closedDates:[...new Set(d.closedDates)],blocks,services};
}
export async function businessRoute(request,env,url,h){
 const {fail,response,jsonBody,hash,random,passwordHash,verifyPassword,rate,authenticate,cleanText}=h,path=url.pathname;
 const slugOK=id=>/^[a-z][a-z0-9-]{2,39}$/.test(id||'');
 async function identity(){
  const raw=request.headers.get('Authorization')?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];if(!raw)fail(401,'unauthorized');const tokenHash=await hash(raw);
  const u=await env.DB.prepare('SELECT u.*,s.expires_at,s.password_version FROM business_sessions s JOIN business_users u ON u.id=s.user_id WHERE s.token_hash=?').bind(tokenHash).first();
  if(u){if(u.disabled||u.expires_at<=Date.now()||!u.password_hash||u.password_version!==await hash(u.password_hash))fail(401,'unauthorized');return{role:'owner',businessId:u.business_id,userId:u.id,username:u.username,tokenHash};}
  await authenticate(request,env);return{role:'admin',username:'admin',tokenHash};
 }
 async function business(id,required=true){const r=await env.DB.prepare('SELECT * FROM businesses WHERE id=?').bind(id).first();if(!r&&required)fail(404,'not_found');return r?{...r,config:JSON.parse(r.config)}:null;}
 async function busy(id,date,except=''){return(await env.DB.prepare("SELECT start_minute,end_minute FROM business_appointments WHERE business_id=? AND date=? AND id<>? AND (status='confirmed' OR (status='pending' AND reserved_until>?))").bind(id,date,except,Date.now()).all()).results;}
 function slots(config,date,service,occupied){
  const s=config.services.find(x=>x.id===service),now=businessNow(config.timeZone);if(!s||!dateOK(date))fail(400,'invalid_input');
  if(!config.open||date<now.date||date>add(now.date,config.horizon)||!config.weekdays.includes(new Date(date+'T12:00Z').getUTCDay())||config.closedDates.includes(date))return[];
  const result=[];for(let t=mins(config.start);t+s.minutes+config.buffer<=mins(config.end);t+=15){if((Date.parse(date+'T12:00Z')-Date.parse(now.date+'T12:00Z'))/60000+t<now.minute+config.lead)continue;const end=t+s.minutes+config.buffer;if(config.blocks.some(b=>b.date===date&&t<mins(b.end)&&end>mins(b.start))||occupied.some(b=>t<b.end_minute&&end>b.start_minute))continue;result.push(clock(t));}return result;
 }
 const publicMatch=path.match(/^\/api\/business\/([a-z0-9-]+)\/(config|slots|appointments)$/);
 if(publicMatch){
  const [,id,action]=publicMatch;if(!slugOK(id))fail(404,'not_found');const b=await business(id,false);
  if(action==='config'&&request.method==='GET'){if(!b&&id!=='cris')fail(404,'not_found');const c=b?.config||structuredClone(BUSINESS_DEFAULT);return response({id,name:b?.name||'Unwind in Motion with Cris',config:c,version:b?.version||0,today:businessNow(c.timeZone).date,configured:Boolean(b)});}
  if(!b)fail(409,'agenda_closed');
  if(action==='slots'&&request.method==='GET'){const date=url.searchParams.get('date'),service=url.searchParams.get('service');if(!dateOK(date))fail(400,'invalid_input');return response({date,timeZone:b.config.timeZone,version:b.version,slots:slots(b.config,date,service,await busy(id,date))});}
  if(action==='appointments'&&request.method==='POST'){
   await rate(env,request,'business-book-'+id,4,600000);const d=await jsonBody(request,10000),key=request.headers.get('Idempotency-Key');if(!key||!/^[A-Za-z0-9_-]{16,128}$/.test(key))fail(400,'idempotency_required');
   const name=cleanText(d.name,80,true),email=cleanText(d.email,254,true).toLowerCase(),phone=cleanText(d.phone||'',25),message=cleanText(d.message||'',500);if(name.length<2||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||/[\r\n]/.test(email)||(phone&&!/^\+?[0-9 ()-]{7,25}$/.test(phone))||d.consent!==true)fail(400,'invalid_input');
   const keyHash=await hash(id+':'+key),digest=await hash(JSON.stringify({name,email,phone,message,service:d.service,date:d.date,time:d.time}));
   const previous=await env.DB.prepare('SELECT id,status,request_hash FROM business_appointments WHERE business_id=? AND idempotency_hash=?').bind(id,keyHash).first();if(previous){if(previous.request_hash!==digest)fail(409,'idempotency_conflict');return response({id:previous.id,status:previous.status});}
   if(d.version!==b.version)fail(409,'version_conflict');if(!b.config.open)fail(409,'agenda_closed');if(!slots(b.config,d.date,d.service,await busy(id,d.date)).includes(d.time))fail(409,'slot_unavailable');
   const service=b.config.services.find(s=>s.id===d.service),aid=crypto.randomUUID(),now=new Date().toISOString(),until=Date.now()+30*60000;
   try{const inserted=await env.DB.prepare("INSERT INTO business_appointments(id,business_id,name,email,phone,service,date,time,start_minute,end_minute,duration,time_zone,message,reserved_until,idempotency_hash,request_hash,created_at,updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM businesses WHERE id=? AND version=? AND json_extract(config,'$.open')=1) RETURNING id").bind(aid,id,name,email,phone,d.service,d.date,d.time,mins(d.time),mins(d.time)+service.minutes+b.config.buffer,service.minutes,b.config.timeZone,message,until,keyHash,digest,now,now,id,b.version).first();if(!inserted)fail(409,'version_conflict');}catch(e){if(String(e.message).includes('business_overlap'))fail(409,'slot_unavailable');const duplicate=await env.DB.prepare('SELECT id,status,request_hash FROM business_appointments WHERE business_id=? AND idempotency_hash=?').bind(id,keyHash).first();if(duplicate&&duplicate.request_hash===digest)return response({id:duplicate.id,status:duplicate.status});throw e;}
   return response({id:aid,status:'pending',reservedUntil:new Date(until).toISOString(),message:'Solicitud recibida. La cita requiere confirmación de Cris.'},201);
  }fail(405,'method_not_allowed');
 }
 if(path==='/api/workspace/login'&&request.method==='POST'){
  await rate(env,request,'business-login',8,900000);const d=await jsonBody(request,1000),username=cleanText(d.username||'',32).toLowerCase();await rate(env,request,'business-login-name',8,900000,username);
  const u=await env.DB.prepare('SELECT * FROM business_users WHERE username=? COLLATE NOCASE').bind(username).first();
  // Same established password verifier as the existing administrator, with a dummy cost for unknown users.
  const dummy='pbkdf2-sha256$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
  const valid=await verifyPassword(d.password,u?.password_hash||dummy);if(!u||u.disabled||!u.password_hash||!valid)fail(401,'invalid_credentials');
  const token=random(),expiresAt=Date.now()+3600000;await env.DB.batch([env.DB.prepare('DELETE FROM business_sessions WHERE expires_at<?').bind(Date.now()),env.DB.prepare('INSERT INTO business_sessions(token_hash,user_id,expires_at,password_version) VALUES(?,?,?,?)').bind(await hash(token),u.id,expiresAt,await hash(u.password_hash))]);
  return response({token,expiresAt:new Date(expiresAt).toISOString(),role:'owner',businessId:u.business_id,username:u.username});
 }
 if(path==='/api/workspace/activate'&&request.method==='POST'){
  await rate(env,request,'business-activate',6,900000);const d=await jsonBody(request,1000);if(typeof d.token!=='string'||d.token.length!==43||typeof d.password!=='string'||d.password.length<14||d.password.length>128)fail(400,'invalid_activation');
  const encoded=await passwordHash(d.password),r=await env.DB.prepare('UPDATE business_users SET password_hash=?,invite_hash=NULL,invite_expires=NULL WHERE invite_hash=? AND invite_expires>? AND disabled=0 AND password_hash IS NULL RETURNING username,business_id').bind(encoded,await hash(d.token),Date.now()).first();if(!r)fail(403,'invalid_activation');return response({ok:true,username:r.username,businessId:r.business_id});
 }
 const user=await identity();
 if(path==='/api/workspace/me'&&request.method==='GET')return response({role:user.role,username:user.username,businessId:user.businessId||null});
 if(path==='/api/workspace/logout'&&request.method==='POST'){await env.DB.prepare(user.role==='owner'?'DELETE FROM business_sessions WHERE token_hash=?':'DELETE FROM sessions WHERE token_hash=?').bind(user.tokenHash).run();return response({ok:true});}
 if(path==='/api/workspace/password'&&request.method==='POST'){
  if(user.role!=='owner')fail(403,'forbidden');await rate(env,request,'business-password',5,900000);const d=await jsonBody(request,1000),u=await env.DB.prepare('SELECT password_hash FROM business_users WHERE id=?').bind(user.userId).first();if(!await verifyPassword(d.currentPassword,u.password_hash))fail(401,'invalid_credentials');if(typeof d.newPassword!=='string'||d.newPassword.length<14||d.newPassword.length>128)fail(400,'weak_password');const updated=await env.DB.prepare('UPDATE business_users SET password_hash=? WHERE id=? AND password_hash=? RETURNING id').bind(await passwordHash(d.newPassword),user.userId,u.password_hash).first();if(!updated)fail(409,'version_conflict');await env.DB.prepare('DELETE FROM business_sessions WHERE user_id=?').bind(user.userId).run();return response({ok:true});
 }
 if(path==='/api/admin/businesses/cris/invite'&&request.method==='POST'){
  if(user.role!=='admin')fail(403,'forbidden');await rate(env,request,'business-invite',6,3600000);const invitation=random(),expires=Date.now()+7*86400000,u=await env.DB.prepare('UPDATE business_users SET invite_hash=?,invite_expires=? WHERE business_id=? AND password_hash IS NULL AND disabled=0 RETURNING username').bind(await hash(invitation),expires,'cris').first();if(!u)fail(409,'account_already_active');return response({username:u.username,invitationToken:invitation,expiresAt:new Date(expires).toISOString()});
 }
 if(path==='/api/admin/businesses'){
  if(user.role!=='admin')fail(403,'forbidden');
  if(request.method==='GET')return response({items:(await env.DB.prepare('SELECT b.id,b.name,b.version,u.username,(u.password_hash IS NOT NULL) active,u.disabled FROM businesses b LEFT JOIN business_users u ON u.business_id=b.id ORDER BY b.name').all()).results});
  if(request.method==='POST'){
   await rate(env,request,'business-create',10,3600000);const d=await jsonBody(request,1000);if(d.id!=='cris'||d.username!=='cris')fail(400,'invalid_input');const invitation=random(),now=new Date().toISOString(),expires=Date.now()+7*86400000;
   try{await env.DB.batch([env.DB.prepare('INSERT INTO businesses(id,name,config,created_at) VALUES(?,?,?,?)').bind('cris','Unwind in Motion with Cris',JSON.stringify(BUSINESS_DEFAULT),now),env.DB.prepare('INSERT INTO business_users(id,business_id,username,invite_hash,invite_expires,created_at) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),'cris','cris',await hash(invitation),expires,now)]);}catch(e){if(String(e.message).includes('UNIQUE'))fail(409,'account_exists');throw e;}
   return response({id:'cris',username:'cris',invitationToken:invitation,expiresAt:new Date(expires).toISOString()},201);
  }fail(405,'method_not_allowed');
 }
 const match=path.match(/^\/api\/workspace\/([a-z0-9-]+)\/(config|appointments)(?:\/([a-f0-9-]{36}))?$/);
 if(!match)fail(404,'not_found');const [,id,action,aid]=match;if(!slugOK(id)||user.role!=='admin'&&user.businessId!==id)fail(403,'forbidden');const b=await business(id);
 if(action==='config'&&!aid){
  if(request.method==='GET')return response({id,name:b.name,config:b.config,version:b.version,today:businessNow(b.config.timeZone).date});
  if(request.method==='PUT'){
   const d=await jsonBody(request,20000);if(!Number.isInteger(d.version)||d.version<1)fail(400,'version_required');const config=validateBusinessConfig(d.config,fail);
   if(config.timeZone!==b.config.timeZone&&(await env.DB.prepare("SELECT id FROM business_appointments WHERE business_id=? AND status IN('pending','confirmed') AND date>=? LIMIT 1").bind(id,businessNow(b.config.timeZone).date).first()))fail(409,'timezone_has_bookings');
   const changingZone=config.timeZone!==b.config.timeZone;const saved=await env.DB.prepare("UPDATE businesses SET config=?,version=version+1 WHERE id=? AND version=? AND (?=0 OR NOT EXISTS(SELECT 1 FROM business_appointments WHERE business_id=? AND status IN('pending','confirmed') AND date>=?)) RETURNING version").bind(JSON.stringify(config),id,d.version,changingZone?1:0,id,businessNow(b.config.timeZone).date).first();if(!saved)fail(409,changingZone?'timezone_has_bookings':'version_conflict');return response({config,version:saved.version});
  }
 }
 if(action==='appointments'&&!aid&&request.method==='GET'){
  const month=url.searchParams.get('month')||businessNow(b.config.timeZone).date.slice(0,7);if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))fail(400,'invalid_month');
  const rows=await env.DB.prepare('SELECT id,name,email,phone,service,date,time,duration,status,message,notes,reserved_until,version,time_zone FROM business_appointments WHERE business_id=? AND date>=? AND date<=? ORDER BY date,time LIMIT 501').bind(id,month+'-01',month+'-31').all();return response({items:rows.results.slice(0,500),truncated:rows.results.length>500,month,timeZone:b.config.timeZone});
 }
 if(action==='appointments'&&aid&&request.method==='PATCH'){
  const d=await jsonBody(request,5000),r=await env.DB.prepare('SELECT * FROM business_appointments WHERE id=? AND business_id=?').bind(aid,id).first();if(!r)fail(404,'not_found');if(!Number.isInteger(d.version)||d.version!==r.version)fail(409,'version_conflict');
  const status=d.status??r.status,notes=cleanText(d.notes??r.notes,1000);if(!['pending','confirmed','completed','cancelled'].includes(status))fail(400,'invalid_status');
  const date=d.date??r.date,time=d.time??r.time;if(!dateOK(date)||!Number.isFinite(mins(time)))fail(400,'invalid_input');const moving=date!==r.date||time!==r.time;
  if(status==='confirmed'&&(moving||r.status!=='confirmed')){if(!b.config.open)fail(409,'agenda_closed');const promised={...b.config,services:b.config.services.map(s=>s.id===r.service?{...s,minutes:r.duration}:s)};if(!slots(promised,date,r.service,await busy(id,date,aid)).includes(time))fail(409,'slot_unavailable');}
  if(moving&&status!=='confirmed')fail(400,'confirm_to_reschedule');
  try{const saved=await env.DB.prepare('UPDATE business_appointments SET date=?,time=?,start_minute=?,end_minute=?,status=?,notes=?,reserved_until=?,version=version+1,updated_at=? WHERE id=? AND business_id=? AND version=? RETURNING id,version,status').bind(date,time,mins(time),mins(time)+r.duration+b.config.buffer,status,notes,status==='pending'?r.reserved_until:0,new Date().toISOString(),aid,id,d.version).first();if(!saved)fail(409,'version_conflict');return response(saved);}catch(e){if(String(e.message).includes('business_overlap'))fail(409,'slot_unavailable');throw e;}
 }
 fail(405,'method_not_allowed');
}
