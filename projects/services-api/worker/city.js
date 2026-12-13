const SARA_INTERVAL=12*60*60*1000;
const FLAVORS=['watermelon','soursop','mango'];
export async function cityRoute(request,env,url,h,uid){
 const {response,fail,jsonBody,rate}=h,db=env.DB,path=url.pathname,now=Date.now();
 if(path==='/api/lbds/vacata/game'&&request.method==='GET'){const r=await db.prepare('SELECT coins,companions,cycled,accepted FROM vacata_game WHERE user_id=?').bind(uid).first();return response(r?{accepted:JSON.parse(r.accepted),coins:JSON.parse(r.coins),companions:!!r.companions,cycled:!!r.cycled}:{coins:[],companions:false,cycled:false,accepted:[]});}
 if(path==='/api/lbds/vacata/game'&&request.method==='PUT'){
  await rate(env,request,'vacata-game',60,60000,uid);const d=await jsonBody(request,1000);if(!Array.isArray(d.coins)||d.coins.length>5||d.coins.some(v=>!['c1','c2','c3','c4','c5'].includes(v))||typeof d.companions!=='boolean'||typeof d.cycled!=='boolean')fail(400,'invalid_progress');
  // Progress is monotonic, including simultaneous visits on different devices.
  const accepted=d.accepted??[];if(!Array.isArray(accepted)||accepted.length>4||accepted.some(id=>!['coins','companions','cycled','explore'].includes(id)))fail(400,'invalid_progress');
  const statements=[db.prepare('INSERT INTO vacata_game(user_id,coins,companions,cycled,accepted) VALUES(?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET accepted=(SELECT json_group_array(value) FROM (SELECT DISTINCT value FROM json_each(vacata_game.accepted) UNION SELECT value FROM json_each(excluded.accepted))),coins=(SELECT json_group_array(value) FROM (SELECT DISTINCT value FROM json_each(vacata_game.coins) UNION SELECT value FROM json_each(excluded.coins))),companions=MAX(vacata_game.companions,excluded.companions),cycled=MAX(vacata_game.cycled,excluded.cycled)').bind(uid,JSON.stringify([...new Set(d.coins)]),d.companions?1:0,d.cycled?1:0,JSON.stringify([...new Set(accepted)]))];await db.batch(statements);return response({ok:true});
 }
 const latest=()=>db.prepare('SELECT id,flavors,status,version,created_at,updated_at FROM vacata_sara_requests WHERE user_id=? ORDER BY created_at DESC LIMIT 1').bind(uid).first();
 if(path==='/api/lbds/vacata/sara'&&request.method==='GET'){const r=await latest();return response({request:r?{...r,flavors:JSON.parse(r.flavors)}:null,nextRequestAt:r?r.created_at+SARA_INTERVAL:0,available:!r||now>=r.created_at+SARA_INTERVAL});}
 if(path==='/api/lbds/vacata/sara'&&request.method==='POST'){
  await rate(env,request,'vacata-sara',10,3600000,uid);const d=await jsonBody(request,1200);if(d.consent!==true)fail(400,'consent_required');if(!Array.isArray(d.flavors)||!d.flavors.length||d.flavors.length>3||new Set(d.flavors).size!==d.flavors.length||d.flavors.some(v=>!FLAVORS.includes(v)))fail(400,'invalid_flavors');
  const previous=await latest();if(previous&&now<previous.created_at+SARA_INTERVAL)fail(409,'request_cooldown','Tu elección ya está registrada. Puedes hacer otra al cumplirse 12 horas.');
  const id=crypto.randomUUID();try{await db.prepare('INSERT INTO vacata_sara_requests(id,user_id,flavors,status,created_at,updated_at) VALUES(?,?,?,\'pending\',?,?)').bind(id,uid,JSON.stringify(d.flavors),now,now).run();}catch(e){if(String(e).includes('sara_cooldown'))fail(409,'request_cooldown','Espera 12 horas desde tu última solicitud.');throw e;}
  return response({ok:true,id},201);
 }
 fail(404,'not_found');
}
