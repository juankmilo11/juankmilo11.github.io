import {goldRoute,goldState} from './gold.js';
import {saraRoute} from './orders.js';
export async function cityRoute(request,env,url,h,uid){
 const {response,fail,jsonBody,rate}=h,db=env.DB,path=url.pathname;
 if(path==='/api/lbds/vacata/gold'||path.startsWith('/api/lbds/vacata/daily/'))return goldRoute(request,env,url,h,uid);
 if(path==='/api/lbds/vacata/sara'||path.startsWith('/api/lbds/vacata/sara/'))return saraRoute(request,env,url,h,uid);
 if(path==='/api/lbds/vacata/game'&&request.method==='GET'){const r=await db.prepare('SELECT coins,companions,cycled,accepted FROM vacata_game WHERE user_id=?').bind(uid).first();return response(r?{accepted:JSON.parse(r.accepted),coins:JSON.parse(r.coins),companions:!!r.companions,cycled:!!r.cycled}:{coins:[],companions:false,cycled:false,accepted:[]});}
 if(path==='/api/lbds/vacata/game'&&request.method==='PUT'){
  await rate(env,request,'vacata-game',60,60000,uid);const d=await jsonBody(request,1000);if(!Array.isArray(d.coins)||d.coins.length>5||d.coins.some(v=>!['c1','c2','c3','c4','c5'].includes(v))||typeof d.companions!=='boolean'||typeof d.cycled!=='boolean')fail(400,'invalid_progress');
  // Progress is monotonic, including simultaneous visits on different devices.
  const accepted=d.accepted??[];if(!Array.isArray(accepted)||accepted.length>4||accepted.some(id=>!['coins','companions','cycled','explore'].includes(id)))fail(400,'invalid_progress');
  const statements=[db.prepare('INSERT INTO vacata_game(user_id,coins,companions,cycled,accepted) VALUES(?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET accepted=(SELECT json_group_array(value) FROM (SELECT DISTINCT value FROM json_each(vacata_game.accepted) UNION SELECT value FROM json_each(excluded.accepted))),coins=(SELECT json_group_array(value) FROM (SELECT DISTINCT value FROM json_each(vacata_game.coins) UNION SELECT value FROM json_each(excluded.coins))),companions=MAX(vacata_game.companions,excluded.companions),cycled=MAX(vacata_game.cycled,excluded.cycled)').bind(uid,JSON.stringify([...new Set(d.coins)]),d.companions?1:0,d.cycled?1:0,JSON.stringify([...new Set(accepted)]))];await db.batch(statements);return response({ok:true,gold:await goldState(db,uid)});
 }
 fail(404,'not_found');
}
