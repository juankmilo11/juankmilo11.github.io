// Virtual exploration rewards. The browser never supplies an amount or a date.
export const GOLD_BUILDINGS=['town','pharmacy','insurance','university','clinic','library','gym','home','park','bank'];
export const GOLD_DAILY_TARGETS={animals:['garden','library','river'],people:['plaza','crossroads','south']};
export const goldDay=now=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);

export async function recordExploration(db,uid,now=Date.now()){
  await db.prepare("INSERT OR IGNORE INTO vacata_gold_events(user_id,reward_key,kind,subject,day,points,created_at) SELECT p.user_id,'exploration:'||j.value,'exploration',j.value,?,1,? FROM vacata_profiles p,json_each(p.visited) j WHERE p.user_id=? AND j.value IN ('town','pharmacy','insurance','university','clinic','library','gym','home','park','bank')")
    .bind(goldDay(now),now,uid).run();
}

export async function goldEligibility(db,uid){
  if(await db.prepare('SELECT user_id FROM vacata_gold_unlocks WHERE user_id=?').bind(uid).first())return true;
  const progress=await db.prepare('SELECT g.coins,g.companions,g.cycled,g.accepted,p.visited FROM vacata_game g JOIN vacata_profiles p ON p.user_id=g.user_id WHERE g.user_id=?').bind(uid).first();
  if(!progress)return false;
  const accepted=new Set(JSON.parse(progress.accepted)),coins=new Set(JSON.parse(progress.coins)),visited=new Set(JSON.parse(progress.visited));
  const completed=['coins','companions','cycled','explore'].every(id=>accepted.has(id))&&coins.size===5&&!!progress.companions&&!!progress.cycled&&visited.size>=3;
  if(completed)await db.prepare('INSERT OR IGNORE INTO vacata_gold_unlocks(user_id,unlocked_at) VALUES(?,?)').bind(uid,Date.now()).run();
  return completed;
}

export async function goldHistory(db,uid,before=Number.MAX_SAFE_INTEGER){
  const rows=(await db.prepare('SELECT rowid AS cursor,kind,subject,day,points,created_at FROM vacata_gold_events WHERE user_id=? AND rowid<? ORDER BY rowid DESC LIMIT 51').bind(uid,before).all()).results;
  return {items:rows.slice(0,50),nextCursor:rows.length>50?rows[49].cursor:null};
}

export async function goldState(db,uid,now=Date.now()){
  await recordExploration(db,uid,now);
  const day=goldDay(now),enabled=await goldEligibility(db,uid);
  const total=await db.prepare("SELECT COUNT(*) total,COALESCE(SUM(kind='exploration'),0) exploration,COALESCE(SUM(kind='daily'),0) daily FROM vacata_gold_events WHERE user_id=?").bind(uid).first();
  const delivered=(await db.prepare('SELECT mission,target FROM vacata_daily_deliveries WHERE user_id=? AND day=?').bind(uid,day).all()).results;
  return {...total,day,enabled,missions:Object.entries(GOLD_DAILY_TARGETS).map(([id,targets])=>({id,delivered:delivered.filter(row=>row.mission===id).map(row=>row.target),total:targets.length,done:delivered.filter(row=>row.mission===id).length===targets.length})),history:await goldHistory(db,uid)};
}

export async function goldRoute(request,env,url,h,uid){
  const {response,fail,jsonBody,rate}=h,db=env.DB,now=Date.now();
  if(url.pathname==='/api/lbds/vacata/gold'&&request.method==='GET')return response(await goldState(db,uid,now));
  const match=url.pathname.match(/^\/api\/lbds\/vacata\/daily\/(animals|people)$/);
  if(!match||request.method!=='POST')fail(404,'not_found');
  await rate(env,request,'vacata-daily',30,60000,uid);
  const data=await jsonBody(request,300),mission=match[1],targets=GOLD_DAILY_TARGETS[mission];
  if(Object.keys(data).some(key=>key!=='target')||!targets.includes(data.target))fail(400,'invalid_delivery');
  if(!await goldEligibility(db,uid))fail(409,'initial_missions_required','Completa primero las cuatro misiones de Alma.');
  const day=goldDay(now),reward='daily:'+day+':'+mission;
  // A unique receipt and a unique reward are committed together. Parallel tabs
  // and replayed requests cannot award more than one point per mission/day.
  const result=await db.batch([
    db.prepare('INSERT OR IGNORE INTO vacata_daily_deliveries(user_id,day,mission,target,created_at) VALUES(?,?,?,?,?)').bind(uid,day,mission,data.target,now),
    db.prepare("INSERT OR IGNORE INTO vacata_gold_events(user_id,reward_key,kind,subject,day,points,created_at) SELECT ?,?,'daily',?,?,1,? WHERE (SELECT COUNT(*) FROM vacata_daily_deliveries WHERE user_id=? AND day=? AND mission=?)=?").bind(uid,reward,mission,day,now,uid,day,mission,targets.length)
  ]);
  return response({ok:true,awarded:result[1].meta?.changes===1,gold:await goldState(db,uid,now)});
}

export async function goldAdminRoute(request,env,url,h){
  const {response,fail}=h;
  if(request.method!=='GET')fail(405,'method_not_allowed');
  const uid=url.searchParams.get('userId'),cursor=url.searchParams.get('before');
  if(!/^[a-f0-9-]{36}$/.test(uid||'')||cursor!==null&&!/^[1-9]\d{0,14}$/.test(cursor))fail(400,'invalid_input');
  if(!await env.DB.prepare('SELECT id FROM lbds_users WHERE id=?').bind(uid).first())fail(404,'not_found');
  return response({gold:await goldState(env.DB,uid),...await goldHistory(env.DB,uid,cursor===null?Number.MAX_SAFE_INTEGER:Number(cursor))});
}
