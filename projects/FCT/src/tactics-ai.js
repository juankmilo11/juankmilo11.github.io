import { publicView, validatePlan, roundRules, getAvailableOrders, getCaptureSquares, livingUnits, submitPlan, resolveNext } from './tactics-engine.js';

const other=side=>side==='w'?'b':'w';
const identity=orders=>JSON.stringify(orders.map(order=>order.kind==='pass'?'wait':order.cardId??order.id));
const TERMINAL=100000,COUNT_VALUE=1000;
// These are mobility priors, not points awarded by the rules. A king is one piece.
const QUALITY=Object.freeze({p:1,n:3,b:3.2,r:5,q:8,k:2});
const DEFAULTS=Object.freeze({finalists:20,replyHands:3,repliesPerHand:4,pairBudget:320});
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const bounded=(value,fallback,min,max)=>Number.isFinite(Number(value))?clamp(Math.floor(Number(value)),min,max):fallback;
function hash(text){let value=2166136261;for(const char of text)value=Math.imul(value^char.charCodeAt(0),16777619);return value>>>0||1;}
function random(seed){let value=seed>>>0||1;return()=>{value^=value<<13;value^=value>>>17;value^=value<<5;return(value>>>0)/4294967296;};}
function boardSeed(state,side){return hash(JSON.stringify([state.round,state.firstSide,side,state.units.map(u=>[u.id,u.type,u.square,u.captured,u.hasMoved]),state.enPassantRights??state.enPassant??null,state.hands?.[side]??[]]));}
function attackMaps(state){
 const maps={w:new Map(),b:new Map()};
 for(const unit of livingUnits(state))for(const square of getCaptureSquares(state,unit)){
  const list=maps[unit.color].get(square)??[];list.push(unit);maps[unit.color].set(square,list);
 }
 return maps;
}
function scorePosition(state,side){
 const enemy=other(side),own=livingUnits(state,side),foes=livingUnits(state,enemy);
 if(state.winner==='draw')return 0;
 if(state.winner)return state.winner===side?TERMINAL:-TERMINAL;
 if(!own.length||!foes.length)return !own.length&&!foes.length?0:own.length?TERMINAL:-TERMINAL;
 const counts=(own.length-foes.length)*COUNT_VALUE,maps=attackMaps(state);
 let secondary=0;
 for(const unit of [...own,...foes]){
  const sign=unit.color===side?1:-1,opponent=other(unit.color);
  const x=unit.square.charCodeAt(0)-97,y=Number(unit.square[1])-1;
  const center=3.5-(Math.abs(x-3.5)+Math.abs(y-3.5))/2;
  secondary+=sign*(QUALITY[unit.type]*1.5+center*.7);
  if(unit.type==='p')secondary+=sign*(unit.color==='w'?y-1:6-y)*.7;
  if(maps[opponent].has(unit.square))secondary-=sign*(maps[unit.color].has(unit.square)?7:14);
 }
 secondary+=(maps[side].size-maps[enemy].size)*.35;
 // Capturing one extra piece always outranks any static material/space bonus.
 return counts+clamp(secondary,-COUNT_VALUE*.3,COUNT_VALUE*.3);
}
function enumeratePlans(state,side){
 const slots=roundRules(state,side).actions,hand=(state.hands?.[side]??[]).slice(0,5),result=[];
 function visit(orders,forecast=state){
  if(orders.length===slots){result.push({orders,score:scorePosition(forecast,side)});return;}
  // Waiting can occupy any number of slots and does not consume a move card.
  const used=new Set(orders.filter(o=>o.kind!=='pass').map(o=>o.cardId??o.id));
  for(const order of [{kind:'pass'},...hand.filter(card=>!used.has(card.cardId??card.id)).map(card=>({cardId:card.cardId??card.id}))]){
   // Each prefix already passed validation. Advance its cached public forecast
   // once, rather than replaying all earlier actions for every descendant.
   const valid=validatePlan(forecast,side,[order]);if(valid.ok)visit([...orders,...valid.orders],valid.forecast);
  }
 }
 visit([]);result.sort((a,b)=>b.score-a.score||identity(a.orders).localeCompare(identity(b.orders)));
 return result;
}
function diversePlans(ranked,count){
 const selected=[],openings=new Map(),seen=new Set();
 for(const item of ranked){
  const key=identity(item.orders),first=identity(item.orders.slice(0,1));
  if(seen.has(key)||(openings.get(first)??0)>=Math.max(2,Math.ceil(count/5)))continue;
  seen.add(key);openings.set(first,(openings.get(first)??0)+1);selected.push(item);if(selected.length===count)return selected;
 }
 for(const item of ranked){const key=identity(item.orders);if(seen.has(key))continue;seen.add(key);selected.push(item);if(selected.length===count)break;}
 return selected;
}
function hypotheticalHand(state,side,sample,seed){
 const moves=getAvailableOrders(state,side).map(order=>structuredClone(order)),next=random(seed);
 for(let i=moves.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[moves[i],moves[j]]=[moves[j],moves[i]];}
 return moves.slice(0,5).map((order,index)=>({...order,id:`hyp-${side}-${sample}-${index}`,cardId:`hyp-${side}-${sample}-${index}`}));
}
function prepareOwn(observation,side,own,seed){
 const sim=structuredClone(observation);
 sim.rng=seed;sim.ready={w:false,b:false};sim.plans={w:[],b:[]};sim.log=[];sim.resolution=[];sim.resolutionIndex=0;
 return submitPlan(sim,side,own).ok?sim:null;
}
function resolvePair(prepared,side,response){
 if(!prepared)return null;
 const sim=structuredClone(prepared),enemy=other(side);
 sim.hands[enemy]=structuredClone(response.hand);
 if(!submitPlan(sim,enemy,response.orders).ok)return null;
 for(let step=0;sim.phase==='resolution'&&step<6;step++)if(!resolveNext(sim).ok)return null;
 return sim;
}
function robustScore(values){
 const mean=values.reduce((sum,value)=>sum+value,0)/values.length;
 // A cautious lower-tail term addresses interceptions without assuming that
 // the adversary was actually dealt every useful move on the board.
 return mean*.65+Math.min(...values)*.35;
}
/** Choose only cards visible to this player. All enemy hands are hypothetical,
 * sampled uniformly from public moves with a seed independent of sealed data.
 * At most 136 own sequences exist, then a fixed pair budget bounds resolution. */
export function planAI(state,side='b',options={}){
 if(!['w','b'].includes(side)||state.phase!=='planning'||state.winner)return [];
 const observation=publicView(state,side),enemy=other(side);
 observation.ready={w:false,b:false};observation.plans={w:[],b:[]};observation.log=[];observation.resolution=[];observation.resolutionIndex=0;
 observation.hands??={w:[],b:[]};observation.hands[enemy]=[];
 const seed=Number.isFinite(options.seed)?options.seed>>>0:boardSeed(observation,side);
 const ownRanked=enumeratePlans(observation,side);
 if(!ownRanked.length)return Array.from({length:roundRules(state,side).actions},()=>({kind:'pass'}));
 const handCount=bounded(options.replyHands??DEFAULTS.replyHands,DEFAULTS.replyHands,1,4),replyCount=bounded(options.repliesPerHand??DEFAULTS.repliesPerHand,DEFAULTS.repliesPerHand,1,5);
 const responses=[];
 for(let sample=0;sample<handCount;sample++){
  const hand=hypotheticalHand(observation,enemy,sample,hash(`${seed}|${enemy}|${sample}`));
  const probe=structuredClone(observation);probe.hands[enemy]=hand;
  const ranked=enumeratePlans(probe,enemy),chosen=diversePlans(ranked,replyCount);
  for(const item of chosen)responses.push({orders:item.orders,hand});
 }
 const waits=Array.from({length:roundRules(state,enemy).actions},()=>({kind:'pass'}));
 responses.push({orders:waits,hand:[]});
 const limit=Math.max(responses.length,bounded(options.pairBudget??DEFAULTS.pairBudget,DEFAULTS.pairBudget,1,1000));
 const ownCount=Math.max(1,Math.min(DEFAULTS.finalists,Math.floor(limit/responses.length)));
 const finalists=diversePlans(ownRanked,ownCount),ranked=[];let evaluations=0;
 const waiting=ownRanked.find(item=>item.orders.every(order=>order.kind==='pass'));
 // A solo development heuristic must not crowd out the option of holding a
 // winning count or letting an interception pass. Keep its full exchange test.
 if(waiting&&ownCount>1&&!finalists.some(item=>identity(item.orders)===identity(waiting.orders)))finalists[finalists.length-1]=waiting;
 for(const candidate of finalists){
  // Sealing this unchanged plan once preserves the engine's validation while
  // avoiding its repeated private forecast for every hypothetical opponent.
  const values=[],prepared=prepareOwn(observation,side,candidate.orders,hash(`${seed}|simulation`));
  for(const response of responses){
   if(evaluations>=limit)break;evaluations++;
   const after=resolvePair(prepared,side,response);
   values.push(after?scorePosition(after,side):candidate.score);
  }
  if(values.length)ranked.push({...candidate,score:robustScore(values),minimum:Math.min(...values)});
 }
 ranked.sort((a,b)=>b.score-a.score||b.minimum-a.minimum||identity(a.orders).localeCompare(identity(b.orders)));
 const best=ranked[0]??ownRanked[0],ties=ranked.filter(item=>Math.abs(item.score-best.score)<.25&&item.minimum>=best.minimum-.25);
 const selected=ties.length?ties[Math.floor(random(hash(`${seed}|tie`))()*ties.length)]:best;
 if(options.debug)Object.assign(options.debug,{evaluations,enumerated:ownRanked.length,replyHands:handCount,replies:responses.length,ranked,horizonNodes:0});
 return selected.orders;
}
