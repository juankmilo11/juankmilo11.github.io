import {cityRoute} from './city.js';
// Coded wellbeing routines only. No diagnoses, prescriptions or clinical free text.
export const HABIT_KINDS=['reading','walk','mobility','rest','generic'];
export const HABIT_CUES=['breakfast','teeth','lunch','evening'];
export function reviewDecision(d,habit){
 const valid=(v,list)=>list.includes(v);
 if(!valid(d.q1,['A','B','C'])||d.q1!=='A'&&!valid(d.q2,['A','B','C','D'])||d.q1==='A'&&d.q2!=null)throw Error('invalid_answers');
 if(d.q2==='D')return {status:'clinical_pause',plan:null};
 if(!valid(d.q3,['A','B','C','D'])||!valid(d.q4,['A','B']))throw Error('invalid_answers');
 if(d.q4==='B')return {status:'clinical_pause',plan:null};
 if(!valid(d.q5,['A','B']))throw Error('invalid_answers');
 if(d.q5==='B')return {status:'simplify',plan:null};
 const plan={...habit},generic=d.generic===true||habit.kind==='generic';
 if(d.q3==='A'){if(!HABIT_CUES.includes(d.cue))throw Error('invalid_cue');plan.cue=d.cue;}
 if(d.q3==='B'&&!generic)plan.minutes=Math.max(1,Math.floor(habit.minutes/2));
 if(d.q3==='C'&&!generic)plan.plan_b=Math.min(2,habit.minutes);
 if(d.q3==='D'&&!generic&&habit.goal!=='leave')plan.minutes=Math.min(60,habit.minutes+Math.min(5,Math.max(1,Math.floor(habit.minutes*.1))));
 return {status:'applied',plan};
}
export async function vacataRoute(request,env,url,h,uid){
 const {response,fail,jsonBody,rate}=h,path=url.pathname,now=Date.now(),db=env.DB;
 if(['/api/lbds/vacata/game','/api/lbds/vacata/sara'].includes(path))return cityRoute(request,env,url,h,uid);
 const habit=()=>db.prepare('SELECT kind,minutes,cue,plan_b,version,next_review_at,updated_at,goal FROM vacata_habits WHERE user_id=?').bind(uid).first();
 const state=async()=>{const current=await habit(),checkins=(await db.prepare('SELECT day,done,updated_at FROM vacata_checkins WHERE user_id=? AND updated_at>? ORDER BY day DESC LIMIT 14').bind(uid,now-14*86400000).all()).results,misses=current?checkins.filter(c=>!c.done&&c.updated_at>=current.updated_at).length:0;return {habit:current,checkins,available:!current||now>=current.next_review_at||misses>=3,reason:!current?'start':now>=current.next_review_at?'weekly':misses>=3?'missed':'on_demand',reviews:(await db.prepare('SELECT id,q1,q2,q3,q4,q5,status,created_at,goal,generic FROM vacata_reviews WHERE user_id=? ORDER BY created_at DESC LIMIT 10').bind(uid).all()).results};};
 if(path==='/api/lbds/vacata/delivery'&&request.method==='GET'){const r=await db.prepare('SELECT ready FROM vacata_delivery WHERE user_id=?').bind(uid).first();return response({ready:!!r?.ready});}
 if(path==='/api/lbds/vacata'&&request.method==='GET')return response(await state());
 if(path==='/api/lbds/vacata/profile'&&request.method==='GET'){const r=await db.prepare('SELECT character,visited FROM vacata_profiles WHERE user_id=?').bind(uid).first();return response(r?{character:r.character,visited:JSON.parse(r.visited)}:{character:'male',visited:[]});}
 if(path==='/api/lbds/vacata/profile'&&request.method==='PUT'){
  const d=await jsonBody(request,2000),ids=['town','pharmacy','insurance','university','clinic','library','gym','home','park','bank'];if(!['male','female'].includes(d.character)||!Array.isArray(d.visited)||d.visited.length>10||d.visited.some(v=>!ids.includes(v)))fail(400,'invalid_profile');
  await db.prepare('INSERT INTO vacata_profiles(user_id,character,visited) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET character=excluded.character,visited=(SELECT json_group_array(value) FROM (SELECT DISTINCT value FROM json_each(vacata_profiles.visited) UNION SELECT value FROM json_each(excluded.visited)))').bind(uid,d.character,JSON.stringify([...new Set(d.visited)])).run();return response({ok:true});
 }
 if(path==='/api/lbds/vacata/habit'&&request.method==='POST'){
  await rate(env,request,'vacata-habit',10,3600000,uid);const d=await jsonBody(request,1500);if(d.consent!==true)fail(400,'consent_required');
  const goal=d.goal??'build';if(!['build','leave'].includes(goal))fail(400,'invalid_goal');
  if(!HABIT_KINDS.includes(d.kind)||!HABIT_CUES.includes(d.cue)||!Number.isInteger(d.minutes)||d.minutes<1||d.minutes>60)fail(400,'invalid_habit');
  if(await habit())fail(409,'habit_exists','Ya tienes un hábito. Usa la revisión para ajustarlo.');
  await db.prepare('INSERT INTO vacata_habits(user_id,kind,minutes,cue,version,next_review_at,updated_at,goal) VALUES(?,?,?,?,1,?,?,?)').bind(uid,d.kind,d.minutes,d.cue,now+7*86400000,now,goal).run();return response(await state(),201);
 }
 if(path==='/api/lbds/vacata/habit'&&request.method==='PUT'){
  await rate(env,request,'vacata-habit',10,3600000,uid);const d=await jsonBody(request,1000);if(d.consent!==true)fail(400,'consent_required');if(!['build','leave'].includes(d.goal)||!HABIT_CUES.includes(d.cue)||!Number.isInteger(d.version))fail(400,'invalid_habit');
  const changed=await db.prepare('UPDATE vacata_habits SET kind=?,goal=?,cue=?,version=version+1,next_review_at=?,updated_at=? WHERE user_id=? AND version=? RETURNING user_id').bind('generic',d.goal,d.cue,now+7*86400000,now,uid,d.version).first();if(!changed)fail(409,'version_conflict','Actualiza tu guía antes de cambiar de rumbo.');return response(await state());
 }
 if(path==='/api/lbds/vacata/checkin'&&request.method==='POST'){
  await rate(env,request,'vacata-checkin',20,3600000,uid);const d=await jsonBody(request,500);if(typeof d.done!=='boolean'||!await habit())fail(400,'invalid_checkin');
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  await db.prepare('INSERT INTO vacata_checkins(user_id,day,done,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id,day) DO UPDATE SET done=excluded.done,updated_at=excluded.updated_at').bind(uid,day,d.done?1:0,now).run();return response(await state());
 }
 if(path==='/api/lbds/vacata/review'&&request.method==='POST'){
  await rate(env,request,'vacata-review',20,3600000,uid);const d=await jsonBody(request,2000),current=await habit();if(d.consent!==true)fail(400,'consent_required');if(!current||d.version!==current.version)fail(409,'version_conflict','Actualiza tu hábito antes de revisarlo.');
  let decision;try{decision=reviewDecision(d,current);}catch{fail(400,'invalid_answers','Revisa las respuestas.');}
  const id=crypto.randomUUID(),{status,plan}=decision,q2=d.q1==='A'?null:d.q2,q3=q2==='D'?null:d.q3,q4=q2==='D'?null:d.q4,q5=status==='clinical_pause'?null:d.q5;
  const statements=[db.prepare('INSERT INTO vacata_reviews(id,user_id,q1,q2,q3,q4,q5,status,base_version,created_at,goal,generic) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,uid,d.q1,q2,q3,q4,q5,status,current.version,now,current.goal,d.generic===true||current.kind==='generic'?1:0)];
  // Unique applied review per base version makes concurrent batches rollback safely.
  if(plan)statements.push(db.prepare('UPDATE vacata_habits SET minutes=?,cue=?,plan_b=?,version=version+1,next_review_at=?,updated_at=? WHERE user_id=? AND version=?').bind(plan.minutes,plan.cue,plan.plan_b,now+7*86400000,now,uid,current.version));
  try{await db.batch(statements);}catch(e){if(String(e).includes('UNIQUE'))fail(409,'version_conflict');throw e;}
  return response({status,...await state()},201);
 }
 fail(404,'not_found');
}
