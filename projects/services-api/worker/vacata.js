import {goldState} from './gold.js';
import {cityRoute} from './city.js';
// Coded wellbeing routines only. No diagnoses, prescriptions or clinical free text.
export const HABIT_KINDS=['reading','walk','mobility','rest','generic'];
export const HABIT_CUES=['breakfast','teeth','lunch','evening'];
export const HABIT_SIGNALS=['morning','afternoon','night'];
const signalForCue=cue=>cue==='lunch'?'afternoon':cue==='evening'?'night':'morning';
const cueForSignal=signal=>signal==='afternoon'?'lunch':signal==='night'?'evening':'breakfast';
const normalizeSignals=d=>d.signals===undefined?(HABIT_CUES.includes(d.cue)?[signalForCue(d.cue)]:null):(Array.isArray(d.signals)&&d.signals.length>=1&&d.signals.length<=3&&new Set(d.signals).size===d.signals.length&&d.signals.every(s=>HABIT_SIGNALS.includes(s))?HABIT_SIGNALS.filter(s=>d.signals.includes(s)):null);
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
 if(path==='/api/lbds/vacata/gold'||path.startsWith('/api/lbds/vacata/daily/')||['/api/lbds/vacata/game','/api/lbds/vacata/sara'].includes(path)||path.startsWith('/api/lbds/vacata/sara/'))return cityRoute(request,env,url,h,uid);
 const habit=async()=>{const row=await db.prepare('SELECT kind,minutes,cue,plan_b,version,next_review_at,updated_at,goal,signals,cycle,started_at FROM vacata_habits WHERE user_id=?').bind(uid).first();return row?{...row,signals:JSON.parse(row.signals)}:null;};
 const state=async()=>{const current=await habit(),checkins=current?(await db.prepare('SELECT day,signal,done,updated_at,cycle FROM vacata_habit_entries WHERE user_id=? AND cycle=? AND updated_at>? ORDER BY day DESC,signal LIMIT 1100').bind(uid,current.cycle,now-366*86400000).all()).results:[],legacyMisses=(await db.prepare('SELECT day FROM vacata_checkins WHERE user_id=? AND done=0 AND updated_at>?').bind(uid,current?.updated_at||now).all()).results,misses=new Set([...checkins.filter(c=>!c.done).map(c=>c.day),...legacyMisses.map(c=>c.day)]).size;return {habit:current,checkins,today:new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(now),available:!current||now>=current.next_review_at||misses>=3,reason:!current?'start':now>=current.next_review_at?'weekly':misses>=3?'missed':'on_demand',reviews:(await db.prepare('SELECT id,q1,q2,q3,q4,q5,status,created_at,goal,generic FROM vacata_reviews WHERE user_id=? ORDER BY created_at DESC LIMIT 10').bind(uid).all()).results};};
 if(path==='/api/lbds/vacata/delivery'&&request.method==='GET'){const r=await db.prepare('SELECT ready FROM vacata_delivery WHERE user_id=?').bind(uid).first();return response({ready:!!r?.ready});}
 if(path==='/api/lbds/vacata'&&request.method==='GET')return response(await state());
 if(path==='/api/lbds/vacata/profile'&&request.method==='GET'){const r=await db.prepare('SELECT character,visited FROM vacata_profiles WHERE user_id=?').bind(uid).first();return response(r?{character:r.character,visited:JSON.parse(r.visited)}:{character:'male',visited:[]});}
 if(path==='/api/lbds/vacata/profile'&&request.method==='PUT'){
  const d=await jsonBody(request,2000),ids=['town','pharmacy','insurance','university','clinic','library','gym','home','park','bank'];if(!['male','female'].includes(d.character)||!Array.isArray(d.visited)||d.visited.length>10||d.visited.some(v=>!ids.includes(v)))fail(400,'invalid_profile');
  await db.prepare('INSERT INTO vacata_profiles(user_id,character,visited) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET character=excluded.character,visited=(SELECT json_group_array(value) FROM (SELECT DISTINCT value FROM json_each(vacata_profiles.visited) UNION SELECT value FROM json_each(excluded.visited)))').bind(uid,d.character,JSON.stringify([...new Set(d.visited)])).run();return response({ok:true,gold:await goldState(db,uid,now)});
 }
 if(path==='/api/lbds/vacata/habit'&&request.method==='POST'){
  await rate(env,request,'vacata-habit',10,3600000,uid);const d=await jsonBody(request,1500);if(d.consent!==true)fail(400,'consent_required');
  const goal=d.goal??'build',signals=normalizeSignals(d);if(!['build','leave'].includes(goal))fail(400,'invalid_goal');
  if(!HABIT_KINDS.includes(d.kind)||!signals||!Number.isInteger(d.minutes)||d.minutes<1||d.minutes>60)fail(400,'invalid_habit');
  if(await habit())fail(409,'habit_exists','Ya tienes un registro con Leo.');
  try{await db.batch([db.prepare('INSERT INTO vacata_habits(user_id,kind,minutes,cue,version,next_review_at,updated_at,goal,signals,cycle,started_at) VALUES(?,?,?,?,1,?,?,?,?,1,?)').bind(uid,d.kind,d.minutes,cueForSignal(signals[0]),now+7*86400000,now,goal,JSON.stringify(signals),now),db.prepare('INSERT INTO vacata_habit_cycles(user_id,cycle,goal,signals,started_at) VALUES(?,1,?,?,?)').bind(uid,goal,JSON.stringify(signals),now)]);}catch(e){if(String(e).includes('UNIQUE'))fail(409,'habit_exists');throw e;}
  return response(await state(),201);
 }
 if(path==='/api/lbds/vacata/habit'&&request.method==='PUT'){
  await rate(env,request,'vacata-habit',10,3600000,uid);const d=await jsonBody(request,1500);if(d.consent!==true)fail(400,'consent_required');const signals=normalizeSignals(d);if(!['build','leave'].includes(d.goal)||!signals||!Number.isInteger(d.version))fail(400,'invalid_habit');
  // Every restart requires acknowledgement, including cached cue-only clients.
  if(d.restart!==true)fail(400,'restart_confirmation_required','Confirma que quieres empezar un nuevo rumbo.');
  const current=await habit();if(!current||current.version!==d.version)fail(409,'version_conflict','Actualiza tu registro antes de cambiar de rumbo.');
  try{const result=await db.batch([
   db.prepare('UPDATE vacata_habit_cycles SET ended_at=? WHERE user_id=? AND cycle=? AND ended_at IS NULL AND EXISTS(SELECT 1 FROM vacata_habits WHERE user_id=? AND version=?)').bind(now,uid,current.cycle,uid,d.version),
   db.prepare('INSERT INTO vacata_habit_cycles(user_id,cycle,goal,signals,started_at) SELECT user_id,cycle+1,?,?,? FROM vacata_habits WHERE user_id=? AND version=?').bind(d.goal,JSON.stringify(signals),now,uid,d.version),
   db.prepare('UPDATE vacata_habits SET kind=?,goal=?,cue=?,signals=?,cycle=cycle+1,started_at=?,plan_b=0,version=version+1,next_review_at=?,updated_at=? WHERE user_id=? AND version=?').bind('generic',d.goal,cueForSignal(signals[0]),JSON.stringify(signals),now,now+7*86400000,now,uid,d.version)
  ]);if(!result[2].meta?.changes)fail(409,'version_conflict');}catch(e){if(String(e).includes('UNIQUE'))fail(409,'version_conflict');throw e;}
  return response(await state());
 }
 if(path==='/api/lbds/vacata/checkin'&&request.method==='POST'){
  await rate(env,request,'vacata-checkin',20,3600000,uid);const d=await jsonBody(request,500),current=await habit();if(typeof d.done!=='boolean'||!current)fail(400,'invalid_checkin');
  const signal=d.signal??current.signals[0];if(!current.signals.includes(signal))fail(400,'invalid_signal');if(d.cycle!==undefined&&d.cycle!==current.cycle)fail(409,'version_conflict','Tu rumbo cambió. Vuelve a abrir la conversación.');
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  // The primary key is the daily lock. INSERT..SELECT also rejects a concurrent restart.
  try{const result=await db.prepare('INSERT INTO vacata_habit_entries(user_id,cycle,day,signal,done,updated_at) SELECT user_id,cycle,?,?,?,? FROM vacata_habits WHERE user_id=? AND cycle=? AND EXISTS(SELECT 1 FROM json_each(signals) WHERE value=?)').bind(day,signal,d.done?1:0,now,uid,current.cycle,signal).run();if(!result.meta?.changes)fail(409,'version_conflict');}catch(e){if(String(e).includes('UNIQUE'))fail(409,'checkin_exists','Ese momento de hoy ya está registrado.');throw e;}
  return response(await state());
 }
 if(path==='/api/lbds/vacata/review'&&request.method==='POST'){
  await rate(env,request,'vacata-review',20,3600000,uid);const d=await jsonBody(request,2000),current=await habit();if(d.consent!==true)fail(400,'consent_required');if(!current||d.version!==current.version)fail(409,'version_conflict','Actualiza tu hábito antes de revisarlo.');
  let decision;try{decision=reviewDecision(d,current);}catch{fail(400,'invalid_answers','Revisa las respuestas.');}
  const id=crypto.randomUUID(),{status,plan}=decision,q2=d.q1==='A'?null:d.q2,q3=q2==='D'?null:d.q3,q4=q2==='D'?null:d.q4,q5=status==='clinical_pause'?null:d.q5;
  const statements=[db.prepare('INSERT INTO vacata_reviews(id,user_id,q1,q2,q3,q4,q5,status,base_version,created_at,goal,generic) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,uid,d.q1,q2,q3,q4,q5,status,current.version,now,current.goal,d.generic===true||current.kind==='generic'?1:0)];
  // Unique applied review per base version makes concurrent batches rollback safely.
  if(plan)statements.push(db.prepare('UPDATE vacata_habits SET minutes=?,cue=?,signals=?,plan_b=?,version=version+1,next_review_at=?,updated_at=? WHERE user_id=? AND version=?').bind(plan.minutes,plan.cue,JSON.stringify(plan.cue!==current.cue?[signalForCue(plan.cue)]:current.signals),plan.plan_b,now+7*86400000,now,uid,current.version));
  try{await db.batch(statements);}catch(e){if(String(e).includes('UNIQUE'))fail(409,'version_conflict');throw e;}
  return response({status,...await state()},201);
 }
 fail(404,'not_found');
}
