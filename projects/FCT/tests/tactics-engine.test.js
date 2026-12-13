import test from 'node:test';import assert from 'node:assert/strict';
import {createMatch,autoDeploy,confirmDeployment,beginBattle,chess960BackRank,getLegalMoves,getCaptureSquares,getCastleOptions,validatePlan,previewPlan,submitPlan,resolveNext,publicView,roundRules} from '../src/tactics-engine.js';
import {reverseBattleEvent} from '../src/tactics-animation.js';
const M=(unitId,target)=>({kind:'move',unitId,target}),A=unitId=>({kind:'attack',unitId}),P={kind:'pass'};
function fresh(){const s=createMatch({seed:71,chess960Index:518});for(const side of['w','b']){autoDeploy(s,side);confirmDeployment(s,side);}beginBattle(s);return s;}
function pos(placements,round=1){const s=fresh();s.units=s.units.filter(u=>placements[u.id]);for(const u of s.units){u.square=placements[u.id];u.homeSquare=u.square;}s.round=round;s.firstSide=round%2?'w':'b';return s;}
function duel(s,w=[P,P],b=[P,P]){for(const[side,orders]of[['w',w],['b',b]]){const r=submitPlan(s,side,orders);assert.equal(r.ok,true,r.error);}const events=[];while(s.phase==='resolution')events.push(resolveNext(s).event);return events;}
test('960 formations stay valid, mirrored and reproducible',()=>{const seen=new Set();for(let i=0;i<960;i++){const row=chess960BackRank(i),bishops=row.flatMap((p,i)=>p==='b'?[i]:[]),rooks=row.flatMap((p,i)=>p==='r'?[i]:[]);assert.notEqual(bishops[0]%2,bishops[1]%2);assert.ok(rooks[0]<row.indexOf('k')&&rooks[1]>row.indexOf('k'));seen.add(row.join(''));}assert.equal(seen.size,960);assert.deepEqual(fresh(),fresh());});
test('two free actions without hand or timer; max one attack',()=>{const s=fresh();assert.equal(s.hands,undefined);assert.equal(roundRules().actions,2);assert.equal(roundRules().seconds,null);assert.equal(validatePlan(s,'w',[M('w-p1','a3'),M('w-p2','b4')]).ok,true);assert.equal(validatePlan(s,'w',[A('w-k'),A('w-r')]).ok,false);assert.equal(validatePlan(s,'w',[P,P,P]).ok,false);assert.equal(submitPlan(s,'w',[P]).ok,false);});
test('one piece can move twice; both sides resolve four interleaved actions',()=>{const s=fresh(),events=duel(s,[M('w-p1','a3'),M('w-p1','a4')]);assert.equal(s.units.find(u=>u.id==='w-p1').square,'a4');assert.deepEqual(events.map(e=>e.side),['w','b','w','b']);assert.equal(s.round,2);});
test('stationary rook attack kills rivals AND allies but never pierces first targets',()=>{const s=pos({'w-r':'d4','w-p1':'f4','b-p1':'d6','b-r':'d7','w-k':'a1','b-k':'h8'}),before=structuredClone(s);const events=duel(s,[A('w-r'),P]);const e=events[0];assert.equal(e.kind,'attack');assert.equal(e.from,e.to);assert.equal(s.units.find(u=>u.id==='w-r').square,'d4');for(const id of['w-p1','b-p1'])assert.equal(s.units.find(u=>u.id===id).captured,true);assert.equal(s.units.find(u=>u.id==='b-r').captured,false);assert.equal(e.targets.filter(t=>t.friendly).length,1);const rev=reverseBattleEvent(e,before);assert.equal(rev.targets.filter(t=>t.restored).length,2);});
test('move then attack uses the new square; another unit may attack too',()=>{const s=pos({'w-r':'d4','w-p1':'f4','b-p1':'e6','b-k':'h8','w-k':'a1'});const events=duel(s,[M('w-r','e4'),A('w-r')]);assert.equal(events[2].from,'e4');assert.equal(events[2].targets.length,2);assert.equal(s.units.find(u=>u.id==='w-r').square,'e4');const t=pos({'w-r':'d4','w-n':'b1','b-p1':'d6','b-k':'h8','w-k':'a1'});assert.equal(validatePlan(t,'w',[M('w-n','c3'),A('w-r')]).ok,true);});
test('pawn attacks only diagonals, never its forward square; empty diagonal attempts allowed',()=>{const s=pos({'w-p1':'d4','w-r':'c5','b-p1':'e5','b-r':'d5','w-k':'a1','b-k':'h8'});assert.deepEqual(getCaptureSquares(s,'w-p1').sort(),['c5','e5']);assert.ok(getLegalMoves(s,'w-p1').includes('c5'));duel(s,[A('w-p1'),P]);assert.equal(s.units.find(u=>u.id==='w-r').captured,true);assert.equal(s.units.find(u=>u.id==='b-p1').captured,true);assert.equal(s.units.find(u=>u.id==='b-r').captured,false);const t=pos({'w-p1':'d4','w-k':'a1','b-k':'h8'});assert.ok(getLegalMoves(t,'w-p1').includes('e5'));assert.equal(duel(t,[M('w-p1','e5'),P])[0].kind,'fizzle');assert.equal(t.units.find(u=>u.id==='w-p1').square,'d4');});
test('knights jump and kings hit neighbours without hitting themselves',()=>{for(const[type,square,target,block]of[['n','d4','f5','e4'],['k','d4','e5','d5']]){const id=type==='p'?'w-p1':'w-'+type,s=pos({[id]:square,'w-p1':block,'b-p1':target,'b-k':'h8'});duel(s,[A(id),P]);assert.equal(s.units.find(u=>u.id==='b-p1').captured,true);assert.equal(s.units.find(u=>u.id===id).captured,false);}});
test('bishop and queen rays stop before pieces behind friendly victims',()=>{for(const type of['b','q']){const s=pos({['w-'+type]:'d4','w-p1':'e5','b-r':'f6','b-k':'h8','w-k':'a1'});duel(s,[A('w-'+type),P]);assert.equal(s.units.find(u=>u.id==='w-p1').captured,true);assert.equal(s.units.find(u=>u.id==='b-r').captured,false);}});
test('attack targets are computed when executing, not frozen while planning',()=>{const s=pos({'w-r':'d4','b-r':'e6','w-k':'a1','b-k':'h8'},2);const ev=duel(s,[A('w-r'),P],[M('b-r','d6'),P]);assert.equal(ev[1].targets.some(t=>t.id==='b-r'),true);});
test('dead actors fizzle and do not fire their scheduled attack',()=>{const s=pos({'w-r':'d4','b-r':'d6','w-k':'a1','b-k':'h8'},2);const ev=duel(s,[A('w-r'),P],[A('b-r'),P]);assert.equal(ev[1].kind,'fizzle');assert.equal(ev[1].targets.length,0);});
test('en passant remains available for the first eligible action of the next planning round',()=>{const s=pos({'w-p1':'e5','b-p1':'d7','w-k':'a1','b-k':'h8'});duel(s,[P,P],[P,M('b-p1','d5')]);const ev=duel(s,[M('w-p1','d6'),P]);assert.equal(ev[1].enPassant,true);});
test('ordinary captures and promotions remain valid',()=>{const s=pos({'w-p1':'e7','b-r':'f8','w-k':'a1','b-k':'h8'});duel(s,[{...M('w-p1','f8'),promotion:'n'},P]);assert.equal(s.units.find(u=>u.id==='w-p1').type,'n');assert.equal(s.units.find(u=>u.id==='b-r').captured,true);});
test('castling still ignores check and moves king and rook atomically',()=>{const s=pos({'w-k':'e1','w-r2':'h1','b-r':'f8','b-k':'a8'});assert.ok(getCastleOptions(s,'w-k').some(c=>c.target==='g1'));duel(s,[M('w-k','h1'),P]);assert.equal(s.units.find(u=>u.id==='w-k').square,'g1');assert.equal(s.units.find(u=>u.id==='w-r2').square,'f1');});
test('capturing king alone does not win; eliminating the army does',()=>{const s=pos({'w-r':'d4','w-k':'a1','b-k':'d6','b-p1':'h7'});duel(s,[A('w-r'),P]);assert.equal(s.winner,null);const t=pos({'w-r':'d4','w-k':'a1','b-k':'d6'});duel(t,[A('w-r'),P]);assert.equal(t.winner,'w');});
test('round20 counts survivors after four actions and equal armies draw',()=>{for(const extra of[{}, {'w-r':'d4'}]){const s=pos({'w-k':'a1','b-k':'h8',...extra},20);const events=duel(s);assert.equal(events.length,4);assert.equal(s.winner,extra['w-r']?'w':'draw');assert.equal(s.round,20);}});
test('previews do not mutate live state; opponents cannot read sealed plans',()=>{const s=fresh(),copy=structuredClone(s);previewPlan(s,'w',[M('w-p1','a3'),A('w-p1')]);assert.deepEqual(s,copy);submitPlan(s,'w',[P,P]);const view=publicView(s,'b');assert.deepEqual(view.plans.w,[]);assert.equal(view.rng,undefined);});

test('special pieces fire once per match, even if empty; pawn attacks repeat',()=>{for(const type of['r','n','b','q','k','p']){const id=type==='p'?'w-p1':'w-'+type,s=pos({[id]:'d4','b-k':'h8','b-p1':'h7'});duel(s,[A(id),P]);assert.equal(validatePlan(s,'w',[A(id)]).ok,type==='p');assert.equal(Boolean(s.units.find(u=>u.id===id).attackUsed),type!=='p');}});
test('diagonal pawn prediction captures an arriving enemy',()=>{const s=pos({'w-k':'a1','w-p1':'d4','b-k':'h8','b-r':'e6'},2);const events=duel(s,[M('w-p1','e5'),P],[M('b-r','e5'),P]);assert.equal(events[1].capture.id,'b-r');assert.equal(s.units.find(u=>u.id==='w-p1').square,'e5');});
test('initiative starts with user then AI then user',()=>{const s=fresh();assert.equal(duel(s)[0].side,'w');assert.equal(duel(s)[0].side,'b');assert.equal(duel(s)[0].side,'w');});
test('forecast spends attack without mutating the live allowance',()=>{const s=pos({'w-r':'d4','w-k':'a1','b-k':'h8'});const preview=previewPlan(s,'w',[A('w-r')]);assert.equal(preview.units.find(u=>u.id==='w-r').attackUsed,true);assert.equal(s.units.find(u=>u.id==='w-r').attackUsed,false);});

test('movement captures friendly blockers, knights and pawn diagonals',()=>{for(const [id,from,to] of [['w-r','d4','d6'],['w-n','d4','f5'],['w-p1','d4','e5'],['w-k','d4','e5']]){const s=pos({[id]:from,'w-p2':to,'b-k':'h8'});assert.ok(getLegalMoves(s,id).includes(to));const e=duel(s,[M(id,to),P])[0];assert.equal(e.capture.id,'w-p2');assert.equal(e.capture.friendly,true);assert.equal(s.units.find(u=>u.id===id).square,to);}});
test('planned allied destination recaptures the arriving enemy',()=>{const s=pos({'w-r':'d4','w-p1':'d6','b-r':'e6','b-k':'h8'},2);const e=duel(s,[M('w-r','d6'),P],[M('b-r','d6'),P]);assert.equal(e[1].capture.id,'b-r');assert.equal(e[1].capture.friendly,false);});

test('sliders can declare destinations beyond bodies while attacks remain blocked',()=>{
 for(const [id,from,block,target,after]of [['w-b','b2','c3','g7','d4'],['w-r','a3','c3','g3','d3'],['w-q','b2','c3','g7','d4']]){
  const s=pos({[id]:from,'w-p1':block,'b-k':'h8','w-k':'a1'}),copy=structuredClone(s);
  assert.ok(getLegalMoves(s,id).includes(target));assert.ok(!getCaptureSquares(s,id).includes(after));
  const validated=validatePlan(s,'w',[M(id,target),P]);assert.equal(validated.ok,true);assert.equal(validated.orders[0].target,target);
  const event=validated.forecast.forecastEvents[0];assert.equal(event.intendedTo,target);assert.equal(event.to,block);assert.equal(event.capture.friendly,true);assert.deepEqual(s,copy);
  const actual=duel(s,[M(id,target),P])[0];assert.equal(actual.to,block);assert.equal(s.units.find(u=>u.id==='w-p1').captured,true);assert.equal(s.units.find(u=>u.id===id).attackUsed,false);
 }
});
test('bishop follows its full intended route when an earlier enemy attack removes the allied blocker',()=>{
 const s=pos({'w-b':'b2','w-p1':'c3','w-k':'a1','b-r':'c6','b-k':'h8'},2),events=duel(s,[M('w-b','g7'),P],[A('b-r'),P]);
 assert.equal(events[0].targets.some(t=>t.id==='w-p1'),true);assert.equal(events[1].to,'g7');assert.equal(events[1].intendedTo,'g7');assert.equal(events[1].capture,undefined);assert.equal(s.units.find(u=>u.id==='w-b').square,'g7');
});
test('conditional movement captures only the next surviving blocker after an earlier one disappears',()=>{
 const s=pos({'w-b':'b2','w-p1':'c3','w-k':'a1','b-r':'c6','b-p1':'e5','b-k':'h8'},2),events=duel(s,[M('w-b','g7'),P],[A('b-r'),P]);
 assert.equal(events[1].to,'e5');assert.equal(events[1].capture.id,'b-p1');assert.equal(events[1].targets.length,1);assert.equal(events[1].intendedTo,'g7');assert.equal(s.units.find(u=>u.id==='w-b').square,'e5');
});
test('a blocker moving out or another piece arriving is resolved from the current board',()=>{
 const moved=pos({'w-b':'b2','w-k':'a1','b-p1':'c3','b-k':'h8'},2),open=duel(moved,[M('w-b','g7'),P],[M('b-p1','c2'),P]);assert.equal(open[1].to,'g7');
 const arrived=pos({'w-b':'b2','w-k':'a1','b-r':'c6','b-k':'h8'},2),closed=duel(arrived,[M('w-b','g7'),P],[M('b-r','c3'),P]);assert.equal(closed[1].to,'c3');assert.equal(closed[1].capture.id,'b-r');
});
test('terrain stays impassable and interception cannot teleport a dependent second move',()=>{
 const s=pos({'w-b':'b2','w-p1':'c3','w-k':'a1','b-r':'c6','b-k':'h8'},2);s.tiles.d4={kind:'obstacle'};assert.ok(!getLegalMoves(s,'w-b').includes('g7'));assert.equal(validatePlan(s,'w',[M('w-b','g7')]).ok,false);
 const t=pos({'w-b':'b2','w-p1':'c3','w-k':'a1','b-r':'c6','b-k':'h8'},2),events=duel(t,[M('w-b','g7'),M('w-b','d4')],[A('b-r'),P]);assert.equal(events[1].to,'g7');assert.equal(events[3].kind,'fizzle');assert.equal(t.units.find(u=>u.id==='w-b').square,'g7');
});
test('two moves of one slider continue from its predicted interception, not the requested far square',()=>{
 const s=pos({'w-b':'b2','w-p1':'c3','w-k':'a1','b-k':'h8'}),plan=validatePlan(s,'w',[M('w-b','g7'),M('w-b','d4')]);assert.equal(plan.ok,true);assert.equal(plan.orders[1].from,'c3');
 const events=duel(s,[M('w-b','g7'),M('w-b','d4')]);assert.equal(events[0].to,'c3');assert.equal(events[2].from,'c3');assert.equal(events[2].to,'d4');assert.equal(s.units.find(u=>u.id==='w-b').attackUsed,false);
});
test('an earlier arriving closer blocker invalidates a dependent second origin coherently',()=>{
 const s=pos({'w-b':'b2','w-p1':'f6','w-k':'a1','b-r':'c6','b-k':'h8'},2),events=duel(s,[M('w-b','g7'),M('w-b','g7')],[M('b-r','c3'),P]);assert.equal(events[1].to,'c3');assert.equal(events[1].capture.id,'b-r');assert.equal(events[3].kind,'fizzle');assert.equal(s.units.find(u=>u.id==='w-b').square,'c3');assert.equal(s.units.find(u=>u.id==='w-p1').captured,false);
});
