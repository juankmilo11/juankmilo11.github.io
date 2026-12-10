import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createMatch,autoDeploy,confirmDeployment,beginBattle,firstSideForRound,validatePlan,publicView,submitPlan,resolveNext,getAvailableOrders,dealHand,livingUnits } from '../src/tactics-engine.js';
import { planAI } from '../src/tactics-ai.js';

function battlefield(seed=17,round=1){
 const state=createMatch({seed});for(const side of ['w','b']){autoDeploy(state,side);confirmDeployment(state,side);}beginBattle(state);
 state.round=round;state.firstSide=firstSideForRound(round);return state;
}
function fixture(positions,round=1){
 const state=battlefield(17,round);state.units=state.units.filter(unit=>positions[unit.id]);
 for(const unit of state.units)Object.assign(unit,{square:positions[unit.id].square,homeSquare:positions[unit.id].square,captured:false,hasMoved:true},positions[unit.id]);
 state.hands={w:[],b:[]};for(const side of ['w','b'])dealHand(state,side);return state;
}
function hand(state,side,moves){
 const available=getAvailableOrders(state,side);
 state.hands[side]=moves.map((wanted,index)=>{
  const order=available.find(order=>order.unitId===wanted.unitId&&order.target===wanted.target&&(!wanted.promotion||order.promotion===wanted.promotion));
  assert.ok(order,`Fixture move must be available: ${JSON.stringify(wanted)}`);
  return {...order,id:`fixture-${side}-${index}`,cardId:`fixture-${side}-${index}`};
 });
}
function resolve(state,side,orders){
 const result=structuredClone(state),opponent=side==='w'?'b':'w';
 assert.equal(submitPlan(result,side,orders).ok,true);assert.equal(submitPlan(result,opponent,Array.from({length:3},()=>({kind:'pass'}))).ok,true);
 while(result.phase==='resolution')assert.equal(resolveNext(result).ok,true);return result;
}
function assertCards(state,side,orders){
 assert.equal(orders.length,3);assert.equal(validatePlan(state,side,orders).ok,true);
 const moves=orders.filter(order=>order.kind!=='pass'),ids=moves.map(order=>order.cardId);
 assert.equal(new Set(ids).size,ids.length);assert.ok(ids.every(id=>state.hands[side].some(card=>(card.cardId??card.id)===id)));
}

test('AI selects three ordered card/wait actions under alternating initiative without mutating state',()=>{
 for(const [seed,round] of [[41,1],[22,2],[17,3]]){
  const state=battlefield(seed,round),before=structuredClone(state),debug={};
  const orders=planAI(state,'b',{debug,pairBudget:130,replyHands:2});
  assertCards(state,'b',orders);assert.deepEqual(state,before);
  assert.ok(debug.enumerated>=1&&debug.enumerated<=136);assert.ok(debug.evaluations>0&&debug.evaluations<=130);assert.equal(debug.horizonNodes,0);
 }
});

test('sealed enemy cards, orders, readiness, private RNG and logs cannot influence the AI',()=>{
 const state=battlefield(1514,2),options={seed:12345,pairBudget:65,replyHands:2},expected=planAI(state,'b',options),changed=structuredClone(state);
 changed.hands.w=[{id:'secret-queen',unitId:'w-q',target:'h8',kind:'move'}];changed.plans.w=[{secret:'sealed'}];changed.ready.w=true;changed.log=[{secret:'not-observable'}];changed.rng=54321;changed.deckSeed=888;
 assert.deepEqual(planAI(changed,'b',options),expected);assert.deepEqual(planAI(publicView(state,'b'),'b',options),expected);
 const unseeded=planAI(state,'b',{pairBudget:65,replyHands:2});assert.deepEqual(planAI(changed,'b',{pairBudget:65,replyHands:2}),unseeded);
});

test('a king capture is worth one surviving piece and does not pretend to end the match',()=>{
 const state=fixture({'w-k':{square:'h1'},'w-r':{square:'a1'},'b-k':{square:'a8'},'b-p1':{square:'h7'}});
 hand(state,'w',[{unitId:'w-r',target:'a8'}]);
 const orders=planAI(state,'w',{pairBudget:65,replyHands:2});assertCards(state,'w',orders);assert.equal(orders[0].cardId,'fixture-w-0');
 const after=resolve(state,'w',orders);assert.equal(after.units.find(u=>u.id==='b-k').captured,true);assert.equal(livingUnits(after,'b').length,1);assert.equal(after.winner,null);assert.equal(after.phase,'planning');
});

test('the AI ends the last complete round by survivor count without a king privilege',()=>{
 const state=fixture({'w-k':{square:'h1'},'w-r':{square:'a1'},'b-k':{square:'a8'},'b-p1':{square:'h7'}},20);
 state.firstSide='w';hand(state,'w',[{unitId:'w-r',target:'a8'}]);
 const orders=planAI(state,'w',{pairBudget:65,replyHands:2}),after=resolve(state,'w',orders);
 assertCards(state,'w',orders);assert.equal(after.winner,'w');assert.equal(after.winReason,'pieces');assert.equal(after.round,20);
});

test('promotion choices are dealt cards and the AI cannot invent a promotion or reuse the pawn',()=>{
 const state=fixture({'w-k':{square:'a1'},'w-p1':{square:'g7'},'b-k':{square:'a8'}});
 hand(state,'w',[{unitId:'w-p1',target:'g8',promotion:'n'},{unitId:'w-p1',target:'g8',promotion:'q'}]);
 const orders=planAI(state,'w',{pairBudget:65,replyHands:2});assertCards(state,'w',orders);
 const move=orders.find(order=>order.kind==='move');assert.ok(move);assert.equal(move.promotion,'q');assert.equal(orders.filter(order=>order.kind==='move').length,1);
 assert.equal(resolve(state,'w',orders).units.find(u=>u.id==='w-p1').type,'q');
});

test('en passant must be chosen before waiting consumes its immediate opportunity',()=>{
 const state=fixture({'w-k':{square:'h1'},'w-p1':{square:'e5'},'b-k':{square:'a8'},'b-p1':{square:'d5'}});
 state.enPassant={square:'d6',victimId:'b-p1',availableTo:'w'};hand(state,'w',[{unitId:'w-p1',target:'d6'}]);
 const orders=planAI(state,'w',{pairBudget:65,replyHands:2});assertCards(state,'w',orders);assert.equal(orders[0].cardId,'fixture-w-0');
 assert.equal(resolve(state,'w',orders).units.find(u=>u.id==='b-p1').captured,true);
});

test('the AI preserves next-deal en-passant rights and chooses their first-action slot',()=>{
 const state=fixture({'w-k':{square:'h1'},'w-p1':{square:'e5'},'b-k':{square:'a8'},'b-p1':{square:'d5'}},7);
 state.enPassant=null;
 state.enPassantRights={w:{square:'d6',victimId:'b-p1',victimSquare:'d5',availableTo:'w',availableRound:7},b:null};
 hand(state,'w',[{unitId:'w-p1',target:'d6'},{unitId:'w-p1',target:'e6'}]);
 assert.equal(validatePlan(state,'w',[{kind:'pass'},{cardId:'fixture-w-0'}]).ok,false);
 const orders=planAI(state,'w',{pairBudget:65,replyHands:2});assertCards(state,'w',orders);
 assert.equal(orders[0].cardId,'fixture-w-0');assert.equal(resolve(state,'w',orders).units.find(u=>u.id==='b-p1').captured,true);
});

test('an empty hand still produces three legal waits, including with no living king',()=>{
 const state=fixture({'w-p1':{square:'a8'},'b-k':{square:'h8'}});assert.equal(getAvailableOrders(state,'w').length,0);state.hands.w=[];
 const orders=planAI(state,'w',{pairBudget:65,replyHands:2});assert.deepEqual(orders,[{kind:'pass'},{kind:'pass'},{kind:'pass'}]);assertCards(state,'w',orders);
});

test('seeded decisions stay deterministic and respect a fixed node budget',()=>{
 const state=battlefield(9001),started=performance.now();
 for(const seed of [0,1,123456789]){
  const debug={},options={seed,pairBudget:52,replyHands:2,repliesPerHand:3,debug};
  const orders=planAI(state,'w',options);assertCards(state,'w',orders);assert.ok(debug.evaluations<=52);
  assert.deepEqual(planAI(state,'w',{...options,debug:undefined}),orders);
 }
 // A generous regression ceiling catches runaway search, not hardware variance.
 assert.ok(performance.now()-started<15000);assert.deepEqual(planAI(createMatch(),'b'),[]);
});

test('non-finite search options cannot remove the worker search bound',()=>{
 const state=battlefield(42),debug={};
 const orders=planAI(state,'b',{pairBudget:NaN,replyHands:Infinity,repliesPerHand:-2,debug});
 assertCards(state,'b',orders);assert.equal(debug.replyHands,3);assert.ok(debug.evaluations<=320);
});
