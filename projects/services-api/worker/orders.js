// Private choices and appointments are available only to their owner and JK.
// Cancellation never alters created_at: the server's 12-hour window is immutable.
const ORDER_INTERVAL=12*60*60*1000;
const ORDER_FLAVORS=['watermelon','soursop','mango'];
const ORDER_SELECT_TTL=5*60*1000;
const ORDER_UUID=/^[a-f0-9-]{36}$/;
const parseOrder=row=>row?({id:row.id,user_id:row.user_id,flavors:JSON.parse(row.flavors),status:row.status,locations:JSON.parse(row.locations),slots:JSON.parse(row.slots),locationIndex:row.location_index,slotIndex:row.slot_index,confirmedAt:row.confirmed_at,version:row.version,created_at:row.created_at,updated_at:row.updated_at,...(row.alias===undefined?{}:{alias:row.alias,username:row.username})}):null;
async function expireOrders(db,now,uid=null){
 const owner=uid?' AND user_id=?':'',args=uid?[now,now-ORDER_INTERVAL,now,uid]:[now,now-ORDER_INTERVAL,now];
 await db.prepare("UPDATE vacata_sara_orders SET status='expired',version=version+1,updated_at=?,confirmation_hash=NULL,confirmation_expires_at=NULL WHERE ((status IN ('pending','approved') AND created_at<=?) OR (status='offered' AND COALESCE((SELECT MAX(value) FROM json_each(slots)),0)<=?))"+owner).bind(...args).run();
}
const latestOrder=(db,uid)=>db.prepare('SELECT * FROM vacata_sara_orders WHERE user_id=? ORDER BY created_at DESC,id DESC LIMIT 1').bind(uid).first();
async function orderState(db,uid,now){
 const [row,permission]=await Promise.all([latestOrder(db,uid),db.prepare('SELECT can_order FROM vacata_permissions WHERE user_id=?').bind(uid).first()]);
 const nextRequestAt=row?row.created_at+ORDER_INTERVAL:0,canOrder=!!permission?.can_order;
 // user_id is unnecessary in the user's own response.
 const request=parseOrder(row);if(request)delete request.user_id;
 return {request,canOrder,nextRequestAt,available:canOrder&&now>=nextRequestAt};
}
export async function saraRoute(request,env,url,h,uid){
 const {response,fail,jsonBody,rate,hash,random}=h,db=env.DB,path=url.pathname,now=Date.now();
 await expireOrders(db,now,uid);
 if(path==='/api/lbds/vacata/sara'&&request.method==='GET')return response(await orderState(db,uid,now));
 if(path==='/api/lbds/vacata/sara'&&request.method==='POST'){
  await rate(env,request,'vacata-sara',10,3600000,uid);const d=await jsonBody(request,1200);
  if(d.consent!==true)fail(400,'consent_required');
  if(!Array.isArray(d.flavors)||!d.flavors.length||d.flavors.length>3||new Set(d.flavors).size!==d.flavors.length||d.flavors.some(v=>!ORDER_FLAVORS.includes(v)))fail(400,'invalid_flavors');
  const s=await orderState(db,uid,now);if(!s.canOrder)return response({unavailable:true,...s});
  if(!s.available)fail(409,'request_cooldown','Espera antes de hacer otra elección.');
  const id=crypto.randomUUID();
  try{await db.prepare("INSERT INTO vacata_sara_orders(id,user_id,flavors,status,created_at,updated_at) VALUES(?,?,?,'pending',?,?)").bind(id,uid,JSON.stringify(d.flavors),now,now).run();}
  catch(e){if(String(e).includes('sara_cooldown'))fail(409,'request_cooldown');if(String(e).includes('sara_unavailable'))return response({unavailable:true,...await orderState(db,uid,now)});throw e;}
  return response({ok:true,...await orderState(db,uid,now)},201);
 }
 const id=path.match(/^\/api\/lbds\/vacata\/sara\/([a-f0-9-]{36})$/)?.[1];
 if(id&&request.method==='PATCH'){
  await rate(env,request,'vacata-sara-answer',30,3600000,uid);const d=await jsonBody(request,1500);
  if(!Number.isInteger(d.version)||d.version<1||!['cancel','select','confirm'].includes(d.action))fail(400,'invalid_input');
  const row=await db.prepare('SELECT * FROM vacata_sara_orders WHERE id=? AND user_id=?').bind(id,uid).first();if(!row)fail(404,'not_found');
  if(row.version!==d.version)fail(409,'version_conflict','Actualiza la conversación.');
  if(d.action==='cancel'){
   const changed=await db.prepare("UPDATE vacata_sara_orders SET status='cancelled',version=version+1,updated_at=?,confirmation_hash=NULL,confirmation_expires_at=NULL WHERE id=? AND user_id=? AND version=? AND status IN ('pending','approved','offered','confirmed') RETURNING id").bind(now,id,uid,d.version).first();
   if(!changed)fail(409,'invalid_transition');return response({ok:true,...await orderState(db,uid,now)});
  }
  if(row.status!=='offered')fail(409,'invalid_transition');
  const locations=JSON.parse(row.locations),slots=JSON.parse(row.slots);
  if(d.action==='select'){
   if(!Number.isInteger(d.locationIndex)||d.locationIndex<0||d.locationIndex>=locations.length||!Number.isInteger(d.slotIndex)||d.slotIndex<0||d.slotIndex>=slots.length)fail(400,'invalid_selection');
   if(slots[d.slotIndex]<=now)fail(409,'slot_expired','Elige otro horario.');
   const confirmationToken=random(),expiresAt=Math.min(now+ORDER_SELECT_TTL,Math.max(...slots));
   const changed=await db.prepare("UPDATE vacata_sara_orders SET location_index=?,slot_index=?,confirmation_hash=?,confirmation_expires_at=?,version=version+1,updated_at=? WHERE id=? AND user_id=? AND version=? AND status='offered' RETURNING id").bind(d.locationIndex,d.slotIndex,await hash(confirmationToken),expiresAt,now,id,uid,d.version).first();
   if(!changed)fail(409,'version_conflict');return response({ok:true,confirmationToken,confirmationExpiresAt:expiresAt,...await orderState(db,uid,now)});
  }
  if(typeof d.confirmationToken!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(d.confirmationToken))fail(400,'confirmation_required');
  if(!row.confirmation_hash||row.confirmation_expires_at<=now||!Number.isInteger(row.slot_index)||slots[row.slot_index]<=now)fail(409,'confirmation_expired','Vuelve a elegir tu horario.');
  const changed=await db.prepare("UPDATE vacata_sara_orders SET status='confirmed',version=version+1,updated_at=?,confirmed_at=?,confirmation_hash=NULL,confirmation_expires_at=NULL WHERE id=? AND user_id=? AND version=? AND status='offered' AND confirmation_hash=? AND confirmation_expires_at>? RETURNING id").bind(now,now,id,uid,d.version,await hash(d.confirmationToken),now).first();
  if(!changed)fail(409,'confirmation_invalid','Vuelve a elegir tu horario.');return response({ok:true,...await orderState(db,uid,now)});
 }
 fail(404,'not_found');
}
// Caller must authenticate JK before dispatching here; never exposed via lbdsRoute.
export async function saraAdminRoute(request,env,url,h){
 const {response,fail,jsonBody,rate}=h,db=env.DB,path=url.pathname,now=Date.now();
 if(path==='/api/admin/vacata/sara'&&request.method==='GET'){
  await expireOrders(db,now);const rows=await db.prepare('SELECT r.*,u.alias,u.username FROM vacata_sara_orders r JOIN lbds_users u ON u.id=r.user_id ORDER BY r.created_at DESC LIMIT 500').all();return response({items:rows.results.map(parseOrder)});
 }
 const permission=path.match(/^\/api\/admin\/vacata\/permissions\/([a-f0-9-]{36})$/)?.[1];
 if(permission&&request.method==='PUT'){
  await rate(env,request,'vacata-permissions',60,60000);const d=await jsonBody(request,500);
  if(typeof d.canOrder!=='boolean'||!Number.isInteger(d.version)||d.version<0)fail(400,'invalid_input');
  if(!await db.prepare('SELECT id FROM lbds_users WHERE id=?').bind(permission).first())fail(404,'not_found');
  const changed=d.version===0?await db.prepare('INSERT INTO vacata_permissions(user_id,can_order,version) VALUES(?,?,1) ON CONFLICT(user_id) DO NOTHING RETURNING user_id').bind(permission,d.canOrder?1:0).first():await db.prepare('UPDATE vacata_permissions SET can_order=?,version=version+1 WHERE user_id=? AND version=? RETURNING user_id').bind(d.canOrder?1:0,permission,d.version).first();
  if(!changed)fail(409,'version_conflict');return response({ok:true});
 }
 const id=path.match(/^\/api\/admin\/vacata\/sara\/([a-f0-9-]{36})$/)?.[1];
 if(id&&ORDER_UUID.test(id)&&request.method==='PATCH'){
  await rate(env,request,'vacata-sara-admin',60,60000);await expireOrders(db,now);const d=await jsonBody(request,2500);
  if(!Number.isInteger(d.version)||d.version<1||!['offered','rejected','completed'].includes(d.status))fail(400,'invalid_status');
  const row=await db.prepare('SELECT * FROM vacata_sara_orders WHERE id=?').bind(id).first();if(!row)fail(404,'not_found');if(row.version!==d.version)fail(409,'version_conflict');
  if(d.status==='offered'){
   if(!['pending','approved','offered'].includes(row.status))fail(409,'invalid_transition');
   if(!Array.isArray(d.locations)||d.locations.length<1||d.locations.length>3||d.locations.some(v=>typeof v!=='string'||v.trim().length<2||v.trim().length>60||/[\u0000-\u001f\u007f]/.test(v)))fail(400,'invalid_locations');
   const locations=d.locations.map(v=>v.trim());if(new Set(locations.map(v=>v.toLocaleLowerCase('es'))).size!==locations.length)fail(400,'invalid_locations');
   if(!Array.isArray(d.slots)||d.slots.length!==3||d.slots.some(v=>!Number.isSafeInteger(v)||v<=now||v>now+7*86400000)||new Set(d.slots).size!==3)fail(400,'invalid_slots');
   const slots=[...d.slots].sort((a,b)=>a-b);
   const changed=await db.prepare("UPDATE vacata_sara_orders SET status='offered',locations=?,slots=?,location_index=NULL,slot_index=NULL,confirmation_hash=NULL,confirmation_expires_at=NULL,version=version+1,updated_at=? WHERE id=? AND version=? AND status IN ('pending','approved','offered') RETURNING id").bind(JSON.stringify(locations),JSON.stringify(slots),now,id,d.version).first();if(!changed)fail(409,'version_conflict');
  }else{
   const from=d.status==='rejected'?['pending','approved','offered']:['confirmed'];
   if(!from.includes(row.status))fail(409,'invalid_transition');
   const changed=await db.prepare('UPDATE vacata_sara_orders SET status=?,version=version+1,updated_at=?,confirmation_hash=NULL,confirmation_expires_at=NULL WHERE id=? AND version=? AND status=? RETURNING id').bind(d.status,now,id,d.version,row.status).first();if(!changed)fail(409,'version_conflict');
  }
  return response({ok:true,request:parseOrder(await db.prepare('SELECT * FROM vacata_sara_orders WHERE id=?').bind(id).first())});
 }
 fail(404,'not_found');
}
