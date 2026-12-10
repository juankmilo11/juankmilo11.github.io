import {publicView,validatePlan,getAvailableOrders,getCaptureSquares,livingUnits,submitPlan,resolveNext} from './tactics-engine.js';
const other=side=>side==='w'?'b':'w',wait=()=>({kind:'pass'});
const key=orders=>JSON.stringify(orders.map(o=>[o.kind,o.unitId,o.target,o.promotion]));
function score(state,side){
 if(state.winner)return state.winner==='draw'?0:state.winner===side?100000:-100000;
 const own=livingUnits(state,side),foes=livingUnits(state,other(side));
 if(!own.length||!foes.length)return own.length?100000:foes.length?-100000:0;
 const threats=new Set(foes.flatMap(u=>getCaptureSquares(state,u)));
 let position=0;for(const u of own){const x=u.square.charCodeAt(0)-97,y=Number(u.square[1])-1;position+=7-Math.abs(x-3.5)-Math.abs(y-3.5);if(u.type!=='p'&&!u.attackUsed)position+=3;if(threats.has(u.square))position-=15;}
 return (own.length-foes.length)*1000+Math.max(-250,Math.min(250,position));
}
function candidates(state,side,orders=[],limit=12){
 const valid=validatePlan(state,side,orders);if(!valid.ok)return [];
 const actions=[wait(),...getAvailableOrders(valid.forecast,side).filter(o=>o.kind!=='attack'||!orders.some(p=>p.kind==='attack'))];
 const ranked=[];
 for(const action of actions){const check=validatePlan(state,side,[...orders,action]);if(check.ok)ranked.push({orders:check.orders,score:score(check.forecast,side)});}
 ranked.sort((a,b)=>b.score-a.score||key(a.orders).localeCompare(key(b.orders)));
 // Preserve a quiet fallback and a diverse set of first actors.
 const chosen=[],actors=new Map();for(const item of ranked){const id=item.orders.at(-1).unitId??'wait';if((actors.get(id)??0)>=3)continue;actors.set(id,(actors.get(id)??0)+1);chosen.push(item);if(chosen.length>=limit)break;}
 const quiet=ranked.find(p=>p.orders.at(-1).kind==='pass');if(quiet&&!chosen.includes(quiet))chosen.push(quiet);return chosen;
}
function plans(state,side){
 const all=[];for(const first of candidates(state,side,[],10))all.push(...candidates(state,side,first.orders,8));
 all.sort((a,b)=>b.score-a.score||key(a.orders).localeCompare(key(b.orders)));return all;
}
export function planAI(state,side='b',options={}){
 if(!['w','b'].includes(side)||state.phase!=='planning'||state.winner)return [];
 const observed=publicView(state,side);observed.ready={w:false,b:false};observed.plans={w:[],b:[]};observed.log=[];observed.resolution=[];
 const own=plans(observed,side),enemy=other(side),responses=plans(observed,enemy).slice(0,5);responses.push({orders:[wait(),wait()]});
 if(!own.length)return[wait(),wait()];
 const finalists=own.slice(0,12);const quiet=own.find(p=>p.orders.every(o=>o.kind==='pass'));if(quiet&&!finalists.includes(quiet))finalists.push(quiet);
 const budget=Number.isFinite(options.pairBudget)?Math.max(6,Math.min(160,Math.floor(options.pairBudget))):78;
 let best=own[0],bestScore=-Infinity,evaluations=0;
 for(const candidate of finalists){const values=[];
  for(const reply of responses){if(evaluations>=budget)break;evaluations++;const sim=structuredClone(observed);
   if(!submitPlan(sim,side,candidate.orders).ok||!submitPlan(sim,enemy,reply.orders).ok)continue;
   for(let i=0;i<4&&sim.phase==='resolution';i++)resolveNext(sim);values.push(score(sim,side));
  }
  if(!values.length)continue;const utility=values.reduce((a,b)=>a+b,0)/values.length*.6+Math.min(...values)*.4;
  if(utility>bestScore){bestScore=utility;best=candidate;}
 }
 if(options.debug)Object.assign(options.debug,{evaluations,enumerated:own.length});return best.orders;
}
