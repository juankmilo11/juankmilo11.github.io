// Reproducible engineering sample for the card rules, not an Elo benchmark.
// node projects/FCT/scripts/simulate-card-balance.mjs --samples=200 --games=4
import {performance} from 'node:perf_hooks';
import {createMatch,autoDeploy,confirmDeployment,beginBattle,getAvailableOrders,validatePlan,submitPlan,resolveNext,livingUnits,chess960BackRank} from '../src/tactics-engine.js';
import {planAI} from '../src/tactics-ai.js';
const integer=(name,fallback,min,max)=>{const arg=process.argv.find(a=>a.startsWith(`--${name}=`)),value=arg?Number(arg.split('=')[1]):fallback;if(!Number.isInteger(value)||value<min||value>max)throw Error(`--${name}=${min}..${max}`);return value;};
const samples=integer('samples',200,1,10000),games=integer('games',0,0,100);
const seeds=[2141,3137,2663,4211,1103,1240,1377,1514];
const makeMatch=seed=>{const state=createMatch({seed});for(const side of ['w','b']){if(!autoDeploy(state,side).ok||!confirmDeployment(state,side).ok)throw Error('Deployment rejected');}if(!beginBattle(state).ok)throw Error('Battle rejected');return state;};
function handPlans(state,side){
 const hand=state.hands[side],used=new Set();let complete=0,maxMoves=0;
 function visit(orders,moves){
  if(orders.length===3){complete++;maxMoves=Math.max(maxMoves,moves);return;}
  const candidates=[{kind:'pass'},...hand.filter(c=>!used.has(c.cardId??c.id)).map(c=>({cardId:c.cardId??c.id}))];
  for(const action of candidates){const valid=validatePlan(state,side,[...orders,action]);if(!valid.ok)continue;const id=action.cardId;if(id)used.add(id);visit(valid.orders,moves+(id?1:0));if(id)used.delete(id);}
 }
 visit([],0);return{complete,maxMoves};
}
const formations=new Set();
for(let index=0;index<960;index++){
 const rank=chess960BackRank(index),text=rank.join('');formations.add(text);
 const bishops=rank.map((p,i)=>p==='b'?i:-1).filter(i=>i>=0),king=rank.indexOf('k'),rooks=rank.map((p,i)=>p==='r'?i:-1).filter(i=>i>=0);
 if(bishops.length!==2||bishops[0]%2===bishops[1]%2||rooks.length!==2||!(rooks[0]<king&&king<rooks[1]))throw Error(`Invalid Chess960 rank ${index}`);
}
const hands={count:0,totalMoves:0,totalDistinctActors:0,totalPlans:0,minPlans:Infinity,maxPlans:0,canChooseThreeMoves:0,requiresWait:0,shortHands:0,invalidCards:0,duplicateCards:0};
const seenFormations=new Set();
for(let sample=0;sample<samples;sample++){
 const state=makeMatch(1009+sample*7919);
 seenFormations.add(state.units.filter(u=>u.color==='w'&&u.type!=='p').sort((a,b)=>a.square.localeCompare(b.square)).map(u=>u.type).join(''));
 for(const side of ['w','b']){
  const hand=state.hands[side],key=c=>JSON.stringify([c.unitId,c.target,c.promotion??null,c.castle?.rookId??null]),available=new Set(getAvailableOrders(state,side).map(key));
  const validKeys=hand.map(key);hands.invalidCards+=validKeys.filter(k=>!available.has(k)).length;hands.duplicateCards+=validKeys.length-new Set(validKeys).size;
  const plans=handPlans(state,side);hands.count++;hands.totalMoves+=available.size;hands.totalDistinctActors+=new Set(hand.map(c=>c.unitId)).size;hands.totalPlans+=plans.complete;hands.minPlans=Math.min(hands.minPlans,plans.complete);hands.maxPlans=Math.max(hands.maxPlans,plans.complete);hands.canChooseThreeMoves+=Number(plans.maxMoves===3);hands.requiresWait+=Number(plans.maxMoves<3);hands.shortHands+=Number(hand.length<5);
 }
}
const gameResults=[],planTimes=[],options={pairBudget:52,replyHands:2,repliesPerHand:3};
for(let game=0;game<games;game++){
 const seed=seeds[game%seeds.length]+Math.floor(game/seeds.length)*65537,state=makeMatch(seed);let actions=0,waits=0,fizzles=0,captures=0,invalidPlans=0;
 while(!state.winner){
  const plans={};for(const side of ['w','b']){const started=performance.now();plans[side]=planAI(state,side,{...options,seed:seed*41+state.round*7+(side==='b'?1:0)});planTimes.push(performance.now()-started);if(!validatePlan(state,side,plans[side]).ok)invalidPlans++;}
  for(const side of ['w','b']){const result=submitPlan(state,side,plans[side]);if(!result.ok)throw Error(`Plan rejected ${seed}/${state.round}/${side}: ${result.error}`);}
  while(state.phase==='resolution'){
   const result=resolveNext(state);if(!result.ok)throw Error(result.error);actions++;waits+=Number(result.event.kind==='pass');fizzles+=Number(result.event.kind==='fizzle');captures+=Number(Boolean(result.event.capture));
  }
  if(state.round>20||actions>120)throw Error('Round/action limit exceeded');
 }
 const result={seed,winner:state.winner,reason:state.winReason,round:state.round,remaining:{w:livingUnits(state,'w').length,b:livingUnits(state,'b').length},capturedKings:state.units.filter(u=>u.type==='k'&&u.captured).length,actions,waits,fizzles,captures,invalidPlans};gameResults.push(result);console.error(JSON.stringify(result));
}
const sorted=[...planTimes].sort((a,b)=>a-b),mean=items=>items.length?items.reduce((a,b)=>a+b,0)/items.length:null;
console.log(JSON.stringify({description:'Card960 engineering sample; Node timings and reduced-budget AI self-play, not human balance or Elo.',formationAudit:{indices:960,unique:formations.size},openingHands:{seeds:samples,observedFormations:seenFormations.size,hands:hands.count,meanLegalMoves:hands.totalMoves/hands.count,meanDistinctActors:hands.totalDistinctActors/hands.count,meanCompatiblePlans:hands.totalPlans/hands.count,minCompatiblePlans:hands.minPlans,maxCompatiblePlans:hands.maxPlans,canChooseThreeMoves:hands.canChooseThreeMoves,requiresAtLeastOneWait:hands.requiresWait,shortHands:hands.shortHands,invalidCards:hands.invalidCards,duplicateCards:hands.duplicateCards},selfPlay:{options,seeds:gameResults.map(g=>g.seed),games:gameResults,summary:{whiteWins:gameResults.filter(g=>g.winner==='w').length,blackWins:gameResults.filter(g=>g.winner==='b').length,draws:gameResults.filter(g=>g.winner==='draw').length,invalidPlans:gameResults.reduce((n,g)=>n+g.invalidPlans,0),meanPlanMs:mean(planTimes),p95PlanMs:sorted.length?sorted[Math.min(sorted.length-1,Math.floor(sorted.length*.95))]:null}}},null,2));
