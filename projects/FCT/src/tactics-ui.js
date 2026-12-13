import {armyPieceIcon} from './army-piece-icon.js';
import {orderedCaptures} from './capture-rack.js';
import {navigateApp} from './app-navigation.js';
import './tactics.css';
import './retro-hud.css';
import './fct-green.css';
import './card-hud.css';
import {installFctTutorial} from './fct-tutorial.js';
import { createMatch, autoDeploy, confirmDeployment, beginBattle, roundRules, submitPlan, resolveNext, getLegalMoves, getCaptureSquares, unitAt, validatePlan, previewPlan, publicView, UNIT_NAMES, getCastleOptions, movementPath } from './tactics-engine.js';
import { planAI } from './tactics-ai.js';
import { describeBattleEvent, describePlannedOrder } from './tactics-presentation.js';
import { appearanceFor, thumbnailUrl, setLoadout, armyPalettes } from './appearance.js';
import { actionDuration, reverseBattleEvent } from './tactics-animation.js';
import { createAudioSystem } from './audio-system.js';

try { const saved=sessionStorage.getItem('fct:tactics:loadout');if(saved)setLoadout(JSON.parse(saved)); } catch { /* Appearance preferences are optional. */ }
const $=selector=>document.querySelector(selector);
const board=$('#board-2d'), host3d=$('#board-3d'), rulesDialog=$('#rules-dialog');
const audio=createAudioSystem();
installFctTutorial(document);

let liteGraphics=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const other=side=>side==='w'?'b':'w';
const isAlive=unit=>!unit.captured&&unit.square;
const squares=Array.from({length:64},(_,i)=>String.fromCharCode(97+i%8)+(8-Math.floor(i/8)));
let match=null, viewer='w', selectedId=null, selectedSquare=null, inspectedId=null, draft=[], pendingTarget=null;
let phaseToken=0, privacy=false, planning=false, resolving=false, roundPrepared=0, lastTick=0;
let view='3d', three=null, threePromise=null, lastEvent=null, toastTimer, furthestOrder=0;
let history=[],reviewIndex=null,aiWorker=null,aiJob=0,aiPending=null;
let presenting=false,reviewPlaying=false,playbackState=null,playbackEvent=null,playbackExchange=null,currentExchange=null,currentEvent=null;
let hoverCardId=null;
let forecastMemo=null,checkMemo=new Map(),checkMatch=null,checkRevision=-1;
const sound=(name='menu2')=>audio.playSound(name);
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function sideName(side){const who=side==='w'?'Tú':'IA';return who;}
function look(unit){return appearanceFor(unit.type,unit.color);}
function toast(message){clearTimeout(toastTimer);$('#board-toast').textContent=message;$('#board-toast').hidden=false;toastTimer=setTimeout(()=>$('#board-toast').hidden=true,3200);}
function unitFrom(state,id=selectedId){return state?.units.find(unit=>unit.id===id);}
function forecast(){
  if(playbackState)return playbackState;
  if(reviewIndex!==null)return history[reviewIndex].state;
  if(!match)return null;const key=JSON.stringify(draft);
  if(forecastMemo?.match===match&&forecastMemo.revision===match.revision&&forecastMemo.key===key)return forecastMemo.value;
  const value=match.phase==='planning'?previewPlan(match,viewer,draft):publicView(match,viewer);
  forecastMemo={match,revision:match.revision,key,value};return value;
}
function visibleState(){return forecast();}
function clearIntent(){pendingTarget=null;}
function checkPlan(orders){
  if(checkMatch!==match||checkRevision!==match.revision){checkMemo.clear();checkMatch=match;checkRevision=match.revision;}
  const key=JSON.stringify(orders);if(!checkMemo.has(key)){const result=validatePlan(match,viewer,orders);checkMemo.set(key,{ok:result.ok,error:result.error,orders:result.orders,event:result.forecast?.forecastEvents.at(-1)});}return checkMemo.get(key);
}

function targetSquares(state,unit){
 if(!unit?.square||unit.color!==viewer||!planning||resolving||reviewIndex!==null||draft.length>=2)return [];
 return getLegalMoves(state,unit).filter(target=>checkPlan([...draft,{kind:'move',unitId:unit.id,target}]).ok);
}
function renderBoard(){
  const state=visibleState();if(!state)return;
  const selected=unitFrom(state),targets=new Set(targetSquares(state,selected)),castles=new Set(selected?.type==='k'?getCastleOptions(state,selected).filter(c=>checkPlan([...draft,{kind:'move',unitId:selected.id,target:c.inputTarget}]).ok).flatMap(c=>[c.inputTarget,c.target]):[]);
  if(!board.children.length)board.innerHTML=squares.map(square=>`<button type="button" class="tactical-cell" data-square="${square}" role="gridcell"></button>`).join('');
  const occupants=new Map(state.units.filter(isAlive).map(u=>[u.square,u]));
  for(const [index,cell]of [...board.children].entries()){
    const square=squares[index],unit=occupants.get(square),classes=['tactical-cell',(Math.floor(index/8)+index%8)%2?'dark':'light'];
    if(square===selectedSquare)classes.push('is-selected');
    if(pendingTarget?.kind==='attack'&&selected&&getCaptureSquares(state,selected).includes(square))classes.push('is-attack-zone');
    if(targets.has(square))classes.push('is-target');if(castles.has(square))classes.push('is-castle');if(pendingTarget?.target===square)classes.push('is-pending');
    cell.querySelector('.destination-ghost')?.remove();
    if(pendingTarget?.kind==='move'){const order=checkPlan([...draft,pendingTarget]).orders?.at(-1);if(order?.target===square&&selected){const ghost=document.createElement('img');ghost.className='destination-ghost';ghost.src=thumbnailUrl(look(selected));ghost.alt='';ghost.draggable=false;cell.append(ghost);}}
    if(state.tiles[square])classes.push('terrain-'+state.tiles[square].kind);
    cell.querySelectorAll('.combat-number').forEach(n=>n.remove());const oldToken=cell.querySelector('.tactical-token');if(oldToken){oldToken.getAnimations().forEach(a=>a.cancel());oldToken.classList.remove('is-focusing','is-striking','is-falling');}
    cell.className=classes.join(' ');cell.setAttribute('aria-selected',String(square===selectedSquare));
    cell.setAttribute('aria-label',`${square}${unit?`, ${UNIT_NAMES[unit.type]}, ${sideName(unit.color)}, `:''}`);
    const signature=unit?`${unit.id}:${unit.type}:${unit.captured}:${state.matedSide===unit.color&&unit.type==='k'}`:'';
    if(cell.dataset.piece!==signature){cell.querySelectorAll('.tactical-token').forEach(n=>n.remove());cell.dataset.piece=signature;if(unit){const token=document.createElement('span');token.className='tactical-token';token.dataset.unit=unit.id;const img=document.createElement('img');img.src=thumbnailUrl(look(unit),unit.captured||state.matedSide===unit.color&&unit.type==='k'?'defeated':'standing');img.alt='';img.draggable=false;token.append(img);cell.append(token);}}
  }
  const actual=planning&&reviewIndex===null&&!playbackState?match:state;renderRemaining(actual);
  const previewMove=pendingTarget?.kind==='move'?checkPlan([...draft,pendingTarget]).orders?.at(-1):null;
  if(three&&view==='3d')three.render(state,{pendingMove:previewMove,capturedUnits:orderedCaptures(actual.units),selectedSquare,targets:[...targets],castleTargets:[...castles],lastEvent:reviewIndex!==null?history[reviewIndex].event:lastEvent,interactive:planning&&!resolving&&!presenting&&reviewIndex===null&&draft.length<roundRules(match,viewer).actions});renderIntentOverlay();
}

function renderRemaining(state){
 for(const side of ['w','b']){
  const strip=$('#remaining-'+(side==='w'?'white':'black')),live=state.units.filter(u=>u.color===side&&!u.captured),dead=orderedCaptures(state.units,side),key=JSON.stringify([live.map(u=>[u.id,u.type]),dead.map(u=>u.id)]);
  if(strip.dataset.content===key)continue;strip.dataset.content=key;
  strip.setAttribute('aria-label',`${side==='w'?'Tu ejército':'IA'}: ${live.length} piezas restantes`);
  strip.innerHTML=`<strong>${sideBadge(side)} <span class="army-piece-count">${live.length}</span><small> / 16</small></strong><span class="remaining-icons" aria-hidden="true">${live.map(u=>armyPieceIcon(u.type,side)).join('')}</span><span class="captured-icons" aria-label="${dead.length} capturadas">${dead.map(u=>`<span>${armyPieceIcon(u.type,side)}</span>`).join('')}</span>`;
 }
}
function renderPhase(){
  if(!match)return;
  const reviewing=reviewIndex!==null,round=reviewing?(history[reviewIndex].event?.round??history[reviewIndex].state.round):resolving?currentEvent?.round??match.round:match.round;
  document.body.classList.toggle('is-planning',planning&&!reviewing);document.body.classList.toggle('is-reviewing',reviewing);document.body.classList.toggle('is-resolving',resolving);document.body.classList.toggle('is-presenting',presenting);
  $('#player-role').textContent=presenting?'Preparando el campo':reviewing?'Revisión pausada':resolving?'Intercambio de acciones':planning?`Primero: ${match.firstSide==='w'?'tú':'IA'}`:match.phase==='finished'?'Partida terminada':'Preparando rival…';
  $('#toolbar-round').textContent=round?`Ronda ${round} / 20`:'';$('#toolbar-clock').textContent='';
  const canPlan=planning&&!resolving&&!presenting&&!reviewing;
  $('#wait-action').disabled=!canPlan||draft.length>=2;$('#plan-confirm').disabled=!canPlan||draft.length!==2;
  $('#plan-clear').disabled=!canPlan||!draft.length;
  $('#planning-panel').hidden=!canPlan;$('#review-open').disabled=resolving||presenting||reviewPlaying||history.length<2;
  $('#rules-open').disabled=resolving||reviewPlaying;
  $('#review-controls').hidden=!reviewing;if(reviewing)renderReview();
}
function revealRound(){
 currentExchange={round:match.round,firstSide:match.firstSide,plans:structuredClone(match.plans),units:structuredClone(match.units),completed:0};
 renderExchange();
}
function renderControls(){renderFieldActions();renderCards();renderExchange();}
function sideBadge(side){const palette=armyPalettes.find(p=>p.id===appearanceFor('p',side).palette);return `<span class="army-color" style="--army-color:${palette.swatch}" role="img" aria-label="Bando ${palette.label}"></span>`;}
let focusPreview=null,focusLoading=null,focusKey='',focusRequest=0;
function renderInspector(){
 const panel=$('#piece-focus'),unit=match&&unitFrom(forecast(),inspectedId),visible=Boolean(unit&&!unit.captured&&!presenting);
 panel.hidden=!visible;if(!visible){focusRequest++;focusKey='';focusPreview?.setActive(false);return;}
 $('#focus-name').textContent=UNIT_NAMES[unit.type];$('#focus-side').outerHTML=sideBadge(unit.color).replace('class="army-color"','id="focus-side" class="army-color"');
 const appearance=look(unit),key=JSON.stringify([appearance,unit.type]);if(key===focusKey){focusPreview?.setActive(!document.hidden);return;}focusKey=key;const request=++focusRequest;
 focusLoading??=import('./piece-preview.js').then(({createPiecePreview})=>focusPreview=createPiecePreview($('#focus-model')));
 focusLoading.then(async preview=>{if(request!==focusRequest)return;await preview.setLooks(appearance,unit.type);if(request===focusRequest)preview.setActive(!document.hidden);}).catch(()=>{focusKey='';});
}
function renderCards(){
 if(!match)return;
 const unit=unitFrom(forecast()),canSelect=planning&&!resolving&&reviewIndex===null&&draft.length<2;
 $('#plan-count').textContent=`Tu plan · ${draft.length} de 2`;
 $('#attack-action').disabled=!canSelect||!unit||unit.color!==viewer||draft.some(o=>o.kind==='attack')||Boolean(unit&&unit.type!=='p'&&unit.attackUsed);
 $('#attack-action').textContent=unit&&unit.type!=='p'&&unit.attackUsed?'Ataque agotado':'Atacar';
 $('#selection-name').textContent=unit?.color===viewer?`${UNIT_NAMES[unit.type]} · ${unit.square}`:'Selecciona una pieza en el tablero';
 const victims=pendingTarget?.kind==='attack'&&unit?getCaptureSquares(forecast(),unit).map(s=>unitAt(forecast(),s)).filter(Boolean):[];
 const foes=victims.filter(u=>u.color!==viewer).length,friends=victims.filter(u=>u.color===viewer).length;
 const moveEvent=pendingTarget?.kind==='move'?checkPlan([...draft,pendingTarget]).event:null;
 $('#hand-note').textContent=moveEvent?.intercepted&&moveEvent.to!==moveEvent.intendedTo?`Intenta ${moveEvent.intendedTo}. Si el bloqueo sigue, ${moveEvent.capture?.friendly?'captura aliada':'captura'} en ${moveEvent.to}.`:pendingTarget?.kind==='attack'?`${foes} rival${foes===1?'':'es'} · ${friends} aliado${friends===1?'':'s'} · ✓ para añadir`:unit?.color===viewer?'Elige destino o pulsa Atacar.':'';
 $('#plan-slots').innerHTML=Array.from({length:2},(_,i)=>{
  const order=draft[i];return `<li class="plan-row ${order?'is-filled':''}" data-slot="${i}"><span class="plan-step">${i+1}</span><span class="plan-label">${order?escape(describePlannedOrder(order,match)):'Mover, atacar o esperar'}</span>${order?`<span class="plan-edit"><button type="button" data-plan-up="${i}" aria-label="Subir acción ${i+1}" ${i===0?'disabled':''}>↑</button><button type="button" data-plan-down="${i}" aria-label="Bajar acción ${i+1}" ${i===draft.length-1?'disabled':''}>↓</button><button type="button" data-plan-remove="${i}" aria-label="Quitar acción ${i+1}">×</button></span>`:''}</li>`;
 }).join('');
}
function editPlan(index,command){
 if(!planning||resolving||reviewIndex!==null)return;
 const proposed=[...draft];
 if(command==='remove'){
  proposed.splice(index,1);const retained=[];let discarded=0;
  for(const order of proposed){const next=validatePlan(match,viewer,[...retained,order]);if(next.ok)retained.splice(0,retained.length,...next.orders);else discarded++;}
  draft=retained;if(discarded)toast('Se quitó también una acción que dependía de la anterior.');
 }else{
  const to=index+(command==='up'?-1:1);if(to<0||to>=proposed.length)return;
  [proposed[index],proposed[to]]=[proposed[to],proposed[index]];
  const checked=validatePlan(match,viewer,proposed);if(!checked.ok){toast('Ese orden no es compatible. '+checked.error);return;}draft=checked.orders;
 }
 hoverCardId=null;clearIntent();selectedId=null;selectCell(null);sound('menu2');render();
 const button=$('#plan-slots').querySelector(`[data-plan-${command}="${Math.min(index,draft.length-1)}"]`);(button??$('#wait-action')).focus({preventScroll:true});
}
function renderExchange(){
 const reviewing=reviewIndex!==null,exchange=reviewing?(playbackExchange??history[reviewIndex]?.exchange):currentExchange,panel=$('#exchange-panel');
 panel.hidden=!exchange||presenting;
 if(!exchange)return;
 const mode=resolving?'live':reviewing?'review':'last',key=`${exchange.round}:${mode}`;
 if(panel.dataset.mode!==key){panel.dataset.mode=key;panel.open=mode!=='last';}
 $('#exchange-title').textContent=`${mode==='last'?'Último intercambio':'Elecciones reveladas'} · ronda ${exchange.round}`;
 const event=reviewing?(playbackEvent??history[reviewIndex]?.event):currentEvent;
 for(const side of ['w','b']){
  const list=$('#exchange-'+(side==='w'?'white':'black'));
  list.innerHTML=exchange.plans[side].map((order,i)=>{
   const actionIndex=i*2+(side===exchange.firstSide?0:1),current=event?.round===exchange.round&&event.exchangeIndex===actionIndex;
   const done=event?.round===exchange.round&&event.exchangeIndex>actionIndex||mode==='last';
   return `<li class="${current?'is-current':done?'is-done':''}"><b>${i+1}</b><span>${escape(describePlannedOrder(order,{units:exchange.units}))}</span>${current?'<i aria-label="Acción actual">●</i>':''}</li>`;
  }).join('');
 }
 $('#exchange-event').textContent=event?.round===exchange.round?`${event.side==='w'?'Tú':'IA'} · ${describeBattleEvent(event,{units:exchange.units})}`:'Las cuatro acciones se ejecutan alternando ambos bandos.';
}
function inspectableAt(state,square){return unitAt(state,square)??state.units.find(u=>u.square===square&&u.type==='k'&&state.phase==='finished');}
function inspectSquare(square){const unit=match&&square&&inspectableAt(forecast(),square);if(unit){inspectedId=unit.id;renderInspector();}}
function renderFieldActions(){
  const menu=$('#unit-actions'),unit=match&&unitFrom(forecast());menu.hidden=true;document.body.classList.remove('has-field-actions');
  if(!planning||resolving||presenting||reviewIndex!==null||!unit||unit.color!==viewer||view==='3d'&&!three)return;
  if(!pendingTarget)return;
  const normalized=validatePlan(match,viewer,[...draft,pendingTarget]).orders?.at(-1)??pendingTarget;
  const promotion=pendingTarget.kind==='move'&&unit.type==='p'&&['1','8'].includes(pendingTarget.target[1]);
  menu.dataset.target=normalized.target??unit.square;
  menu.innerHTML=`${promotion?`<div class="promotion-choices">${['q','r','b','n'].map(type=>`<button type="button" data-promote="${type}" aria-pressed="${(pendingTarget.promotion??'q')===type}">${UNIT_NAMES[type]}</button>`).join('')}</div>`:''}<div class="move-confirmation"><button type="button" class="confirm-move" data-confirm-move aria-label="${pendingTarget.kind==='attack'?'Confirmar ataque':'Confirmar movimiento'}" title="Confirmar acción"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg></button><button type="button" data-cancel-move aria-label="Cambiar movimiento" title="Cambiar movimiento"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>`;
  menu.hidden=false;positionFieldActions();
}
function positionFieldActions(){
  const menu=$('#unit-actions');if(menu.hidden){renderIntentOverlay();return;}const box=$('.tactical-board-wrap').getBoundingClientRect(),square=menu.dataset.target;
  let anchor;if(view==='3d')anchor=three?.squareAnchor(square);else{const r=board.querySelector(`[data-square="${square}"]`)?.getBoundingClientRect();if(r)anchor={x:r.x-box.x+r.width/2,y:r.y-box.y};}
  if(anchor){const half=menu.offsetWidth/2,left=Math.max(half+8,Math.min(box.width-half-8,anchor.x)),top=Math.max($('.tactics-header').getBoundingClientRect().bottom-box.y+8,Math.min(box.height-menu.offsetHeight-8,anchor.y-menu.offsetHeight-8));menu.style.left=`${left}px`;menu.style.top=`${top}px`;}
  renderIntentOverlay();
}
function selectCell(square){
  selectedSquare=/^[a-h][1-8]$/.test(square??'')?square:null;for(const cell of board.children){const selected=cell.dataset.square===selectedSquare;cell.classList.toggle('is-selected',selected);cell.setAttribute('aria-selected',String(selected));}three?.setSelection(selectedSquare);
}
function commitOrder(order){const result=validatePlan(match,viewer,[...draft,order]);if(!result.ok){toast(result.error);return;}draft=result.orders;clearIntent();selectedId=null;selectCell(null);sound('menu4');advanceOrder();}
function confirmMove(order){pendingTarget={...order};sound('menu2');renderBoard();renderCards();renderFieldActions();}


function render(){renderPhase();renderBoard();renderControls();renderInspector();}
function selectUnit(id){if(!planning||resolving||presenting||reviewIndex!==null)return;const unit=unitFrom(forecast(),id);if(!unit||unit.color!==viewer||unit.captured)return;selectedId=id;selectedSquare=unit.square;inspectedId=id;clearIntent();sound();render();}
function handleSquare(square){
  if(!match)return;inspectSquare(square);
  if(!planning||resolving||presenting||reviewIndex!==null){selectCell(square);if(!inspectableAt(forecast(),square)){inspectedId=null;renderInspector();}return;}
  const state=forecast(),unit=unitFrom(state),clicked=unitAt(state,square);
  if(unit&&square!==unit.square&&targetSquares(state,unit).includes(square)){confirmMove({kind:'move',unitId:unit.id,target:square});return;}
  if(clicked?.color===viewer)selectUnit(clicked.id);else{selectedId=null;clearIntent();selectedSquare=square;if(!clicked)inspectedId=null;render();}
}
function beginBoardDrag(square){if(!planning||resolving||presenting||reviewIndex!==null)return;const unit=unitAt(forecast(),square);if(!unit||unit.color!==viewer)return;selectedId=unit.id;selectedSquare=unit.square;inspectedId=unit.id;clearIntent();render();}
function handleBoardDrag(from,to){
  if(!planning||resolving||reviewIndex!==null||!to)return;
  const unit=unitAt(forecast(),from);if(!unit||unit.color!==viewer)return;
  selectedId=unit.id;clearIntent();handleSquare(to);
}
function advanceOrder(){hoverCardId=null;render();}
function setAction(kind){if(!planning||reviewIndex!==null)return;const unit=unitFrom(forecast());if(!unit)return;commitOrder({unitId:unit.id,kind});}
async function newMatch(){
  const token=++phaseToken;three?.cancelIntro();three?.cancelPlayback();planning=false;resolving=false;reviewPlaying=false;playbackState=null;playbackEvent=null;playbackExchange=null;currentExchange=null;currentEvent=null;hoverCardId=null;privacy=false;roundPrepared=0;reviewIndex=null;history=[];forecastMemo=null;aiWorker?.terminate();aiWorker=null;aiPending=null;presenting=true;
  match=createMatch({seed:crypto.getRandomValues(new Uint32Array(1))[0]});viewer='w';draft=[];lastEvent=null;selectedId=null;selectedSquare=null;inspectedId=null;clearIntent();for(const side of ['w','b']){autoDeploy(match,side);confirmDeployment(match,side);}render();
  await setView('3d');if(token!==phaseToken)return;if(three&&view==='3d')await three.playIntro();if(token!==phaseToken)return;presenting=false;beginBattle(match);prepareRound();
}
function prepareRound(){
  if(match.phase!=='planning')return;
  hoverCardId=null;
  if(roundPrepared!==match.round){roundPrepared=match.round;draft=[];lastEvent=null;aiPending=requestAI();}
  if(!history.length)recordPosition(null);
  viewer='w';selectedId=null;selectedSquare=null;clearIntent();beginPlanning();
}
function requestAI(){
  const state=publicView(match,'b'),id=++aiJob;
  if(typeof Worker==='undefined')return Promise.resolve(planAI(state,'b'));
  return new Promise(resolve=>{
    try{aiWorker??=new Worker(new URL('./tactics-ai-worker.js',import.meta.url),{type:'module'});
      aiWorker.onmessage=({data})=>{if(data.id!==id)return;resolve(data.orders??planAI(state,'b'));};
      aiWorker.onerror=()=>{aiWorker?.terminate();aiWorker=null;resolve(planAI(state,'b'));};
      aiWorker.postMessage({id,state,side:'b'});
    }catch{resolve(planAI(state,'b'));}
  });
}
function recordPosition(event){
  history.push({exchange:currentExchange,state:structuredClone({units:match.units,tiles:match.tiles,phase:match.phase,round:match.round,firstSide:match.firstSide,winner:match.winner,revision:match.revision,opponent:'ai',winReason:match.winReason,matedSide:match.matedSide,enPassant:match.enPassant}),event:event?structuredClone(event):null});
}
function enterReview(){if(resolving||reviewPlaying||history.length<2)return;$('#result-dialog').close();clearIntent();selectedId=null;selectedSquare=null;reviewIndex=history.length-1;render();}
function renderReview(){
  const entry=history[reviewIndex];$('#review-range').max=String(history.length-1);$('#review-range').value=String(reviewIndex);$('#review-position').textContent=`Acción ${reviewIndex} / ${history.length-1}`;
  $('#review-return').textContent=match.phase==='finished'?'Resultado':'Volver';
  $('#review-range').disabled=reviewPlaying;$('#review-return').disabled=reviewPlaying;
  for(const button of document.querySelectorAll('[data-review]'))button.disabled=reviewPlaying||(['first','prev'].includes(button.dataset.review)?reviewIndex===0:reviewIndex===history.length-1);
}
async function seekReview(target,replay=false){
  if(reviewIndex===null||reviewPlaying)return;target=Math.max(0,Math.min(history.length-1,target));if(target===reviewIndex&&!replay)return;
  const previous=reviewIndex,backward=target===previous-1&&!replay,before=backward?history[previous].state:target>0?history[target-1].state:history[0].state,event=backward?reverseBattleEvent(history[previous].event,history[target].state):history[target].event,token=phaseToken;
  reviewIndex=target;selectedId=null;selectedSquare=null;if(!event){render();return;}reviewPlaying=true;playbackState=before;playbackEvent=event;playbackExchange=backward?history[previous].exchange:history[target].exchange;render();
  await playEvent(event,history[target].state);if(token!==phaseToken)return;playbackState=null;playbackEvent=null;playbackExchange=null;reviewPlaying=false;lastTick=performance.now();render();
}
function leaveReview(){if(reviewPlaying)return;reviewIndex=null;selectedId=null;selectedSquare=null;lastTick=performance.now();render();if(match.phase==='finished')$('#result-dialog').showModal();}
function beginPlanning(){planning=true;draft=[];furthestOrder=0;selectedId=null;selectedSquare=null;clearIntent();render();}
async function sealPlan(){
  if(!planning||match.phase!=='planning'||draft.length!==2)return;const token=phaseToken,result=submitPlan(match,'w',draft);if(!result.ok){toast(result.error);return;}
  planning=false;clearIntent();selectedId=null;render();const orders=await aiPending;if(token!==phaseToken)return;
  const aiResult=submitPlan(match,'b',orders??[]);if(!aiResult.ok){console.error('AI plan rejected:',aiResult.error);submitPlan(match,'b',Array.from({length:2},()=>({kind:'pass'})));}
  revealRound();draft=[];await runResolution();
}
async function animate2D(event,after){
  const duration=actionDuration(event,reduced),motions=[{id:event.unitId,from:event.from,to:event.to},...(event.castle?[{id:event.castle.rookId,from:event.castle.rookFrom,to:event.castle.rookTo}]:[])];
  for(const motion of motions){const token=motion.from?board.querySelector(`[data-square="${motion.from}"] .tactical-token`):null;if(!token)continue;
    if(event.kind==='move'&&motion.to&&motion.to!==motion.from){const a=board.querySelector(`[data-square="${motion.from}"]`).getBoundingClientRect(),b=board.querySelector(`[data-square="${motion.to}"]`).getBoundingClientRect(),dx=b.x-a.x,dy=b.y-a.y;token.style.zIndex='9';const frames=[{transform:'translate(0,0)'},{transform:`translate(${dx*.5}px,${dy*.5-8}px) scale(1.04)`,offset:.5},{transform:`translate(${dx}px,${dy}px)`}];token.animate(frames,{duration,easing:'cubic-bezier(.22,.7,.3,1)',fill:'forwards'});}
  }
  for(const target of event.targets??[]){const cell=board.querySelector(`[data-square="${target.square}"]`);if(!cell)continue;
    if(event.reversed&&target.restored){const unit=after.units.find(u=>u.id===target.id);if(unit&&!cell.querySelector(`[data-unit="${unit.id}"]`)){const token=document.createElement('span');token.className='tactical-token';token.dataset.unit=unit.id;token.innerHTML=`<img src="${thumbnailUrl(look(unit))}" alt="" />`;cell.append(token);token.animate([{opacity:0,transform:'scale(.4)'},{opacity:1,transform:'scale(1)'}],{duration,fill:'forwards'});}}
    else if(target.captured){cell.querySelector('.tactical-token')?.animate([{opacity:1},{opacity:0,transform:'scale(.55) rotate(55deg)'}],{duration:duration*.8,fill:'forwards'});}
  }
  if(event.checkmate){const king=after.units.find(u=>u.type==='k'&&u.color===event.checkmate.side),cell=king&&board.querySelector(`[data-square="${king.square}"] .tactical-token`);if(cell){if(event.reversed){const img=cell.querySelector('img');if(img)img.src=thumbnailUrl(look(king));}cell.animate(event.reversed?[{opacity:.4},{opacity:1}]:[{opacity:1,transform:'rotate(0)'},{opacity:.55,transform:'rotate(65deg)'}],{duration,easing:'ease-in-out',fill:'forwards'});}}
  await delay(duration);
}
async function playEvent(event,after){
  renderIntentOverlay();
  audio.playSound(event.targets?.some(t=>t.captured)?'user_piece_move':event.kind==='move'?'AI_piece_move':'menu3',.7);
  if(view==='3d'&&three)await three.play(event,after);else await animate2D(event,after);
}
async function runResolution(){
  const token=phaseToken;resolving=true;planning=false;viewer='w';render();
  while(match.phase==='resolution'&&token===phaseToken){
    while($('#exit-dialog').open&&token===phaseToken)await delay(50);if(token!==phaseToken)return;
    const before=publicView(match,viewer),result=resolveNext(match);if(!result.ok){toast(result.error);break;}const event=result.event;event.exchangeIndex=currentExchange?.completed??0;if(currentExchange)currentExchange.completed++;lastEvent=event;currentEvent=event;recordPosition(event);playbackState=before;renderPhase();renderExchange();renderIntentOverlay();
    await delay(reduced?30:100);if(token!==phaseToken)return;await playEvent(event,publicView(match,viewer));if(token!==phaseToken)return;playbackState=null;renderBoard();renderInspector();await delay(reduced?60:120);
  }
  resolving=false;if(token!==phaseToken)return;
  if(match.phase==='finished'){render();await delay(300);if(token!==phaseToken)return;$('#result-title').textContent=winnerText();const counts=['w','b'].map(side=>match.units.filter(u=>u.color===side&&!u.captured).length);$('#result-description').textContent=`${match.winReason==='elimination'?'Un ejército se quedó sin piezas.':'Se completaron las 20 rondas.'} Tú: ${counts[0]} piezas · IA: ${counts[1]} piezas. ${match.winner==='draw'?'Igual cantidad: empate.':'Gana quien conserva más piezas.'}`;$('#result-dialog').showModal();audio.playSound('checkmate');}
  else prepareRound();
}
function winnerText(){return match.winner==='draw'?'Empate':match.winner==='w'?'Tu ejército vence':'El estratega vence';}
async function setView(next){
  if(next!=='3d'){three?.cancelIntro();presenting=false;}
  if(next==='3d'){
    if(!threePromise)threePromise=import('./tactics-board3d.js').then(module=>module.createTacticsBoard3D(host3d,handleSquare,{onDrag:handleBoardDrag,onDragStart:beginBoardDrag,onInspect:inspectSquare,onProject:positionFieldActions}));
    try{three=await threePromise;}catch{threePromise=null;toast('Vista 2D activada: este dispositivo no pudo iniciar 3D.');next='2d';}
  }
  view=next;board.hidden=view!=='2d';host3d.hidden=view!=='3d';three?.setActive(view==='3d'&&!privacy);host3d.setAttribute('aria-busy','false');if(view==='3d'){three.setQuality(liteGraphics);three.resize();}renderBoard();renderControls();
  document.querySelectorAll('[data-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view===view)));sound();
}
function openRules(){rulesDialog.showModal();three?.setActive(false);sound('menu1');}
function restart(){if(resolving||planning){if(!confirm('¿Abandonar esta batalla y preparar otra?'))return;}phaseToken++;planning=false;resolving=false;privacy=false;three?.setActive(false);$('#result-dialog').close();newMatch();}

board.addEventListener('click',event=>{const cell=event.target.closest('[data-square]');if(cell&&!suppressClick)handleSquare(cell.dataset.square);});
$('#board-actions').addEventListener('pointerdown',e=>e.stopPropagation());
$('#board-actions').addEventListener('click',event=>{
  event.stopPropagation();const button=event.target.closest('button');if(!button||reviewIndex!==null)return;
  if(button.hasAttribute('data-field-cancel')){clearIntent();render();return;}
  if(button.dataset.promote&&pendingTarget){commitOrder({...pendingTarget,promotion:button.dataset.promote});return;}
  if(button.hasAttribute('data-confirm-move')&&pendingTarget){commitOrder(pendingTarget);return;}
  if(button.hasAttribute('data-cancel-move')){clearIntent();renderBoard();renderFieldActions();return;}
  if(button.dataset.fieldAction){setAction(button.dataset.fieldAction);return;}

});
let drag2d=null,suppressClick=false;
function clearDragGhost(){drag2d?.ghost?.remove();if(drag2d?.token)drag2d.token.style.opacity='';}
board.addEventListener('pointerdown',e=>{const cell=e.target.closest('[data-square]');if(!planning||resolving||reviewIndex!==null||!cell)return;const unit=forecast().units.find(u=>u.square===cell.dataset.square&&u.color==='w'&&!u.captured);if(unit)drag2d={from:unit.square,x:e.clientX,y:e.clientY,token:cell.querySelector('.tactical-token')};});
board.addEventListener('pointermove',e=>{if(!drag2d||Math.hypot(e.clientX-drag2d.x,e.clientY-drag2d.y)<=6)return;if(!drag2d.ghost){beginBoardDrag(drag2d.from);if(!planning||!selectedId){drag2d=null;return;}board.setPointerCapture(e.pointerId);drag2d.ghost=drag2d.token.querySelector('img').cloneNode();drag2d.ghost.className='field-drag-ghost';const r=drag2d.token.getBoundingClientRect();drag2d.ghost.style.width=r.width+'px';drag2d.ghost.style.height=r.height+'px';document.body.append(drag2d.ghost);drag2d.token.style.opacity='.3';}drag2d.ghost.style.left=e.clientX+'px';drag2d.ghost.style.top=e.clientY+'px';});
board.addEventListener('pointerup',e=>{if(!drag2d)return;const start=drag2d;clearDragGhost();drag2d=null;if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>6){const to=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-square]')?.dataset.square;suppressClick=true;handleBoardDrag(start.from,to);setTimeout(()=>suppressClick=false,0);}});
board.addEventListener('pointerover',e=>{if(!drag2d)inspectSquare(e.target.closest('[data-square]')?.dataset.square);});
board.addEventListener('focusin',e=>inspectSquare(e.target.closest('[data-square]')?.dataset.square));
board.addEventListener('pointercancel',()=>{clearDragGhost();drag2d=null;});document.addEventListener('pointerup',()=>{if(drag2d){clearDragGhost();drag2d=null;}});
document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>setView(button.dataset.view)));
$('#camera-reset').addEventListener('click',()=>{three?.resetCamera();sound('menu3');});
$('#graphics-mode').addEventListener('click',()=>{liteGraphics=!liteGraphics;three?.setQuality(liteGraphics);$('#graphics-mode').setAttribute('aria-pressed',String(liteGraphics));$('#graphics-mode').textContent=liteGraphics?'Ligero':'Auto';$('#graphics-mode').title=liteGraphics?'Volver a gráficos automáticos':'Activar gráficos ligeros';});
$('#rules-open').addEventListener('click',openRules);$('#rules-close').addEventListener('click',()=>rulesDialog.close());$('#rules-done').addEventListener('click',()=>rulesDialog.close());rulesDialog.addEventListener('close',()=>{lastTick=performance.now();three?.setActive(view==='3d');});
$('#new-match').addEventListener('click',restart);$('#result-again').addEventListener('click',restart);
$('#result-review').addEventListener('click',enterReview);$('#review-open').addEventListener('click',enterReview);$('#review-return').addEventListener('click',leaveReview);
$('#review-range').addEventListener('change',e=>seekReview(Number(e.target.value)));
$('#review-controls').addEventListener('click',e=>{const command=e.target.closest('[data-review]')?.dataset.review;if(!command)return;const target=command==='first'?0:command==='last'?history.length-1:reviewIndex+(command==='next'?1:-1);void seekReview(target);});
$('.tactical-board-wrap').addEventListener('click',e=>{if(e.target===$('.tactical-board-wrap'))handleSquare(null);});

document.addEventListener('visibilitychange',()=>lastTick=performance.now());window.addEventListener('resize',()=>{three?.resize();positionFieldActions();measureHud();});

function measureHud(){document.documentElement.style.setProperty('--toolbar-height',$('.tactics-header').offsetHeight+'px');positionFieldActions();}
new ResizeObserver(measureHud).observe($('.tactics-header'));
$('#plan-confirm').addEventListener('click',()=>void sealPlan());
$('#plan-clear').addEventListener('click',()=>{if(planning&&!resolving){draft=[];hoverCardId=null;clearIntent();selectedId=null;selectCell(null);render();}});
$('#plan-slots').addEventListener('click',event=>{const button=event.target.closest('button');if(!button)return;for(const command of ['up','down','remove'])if(button.hasAttribute(`data-plan-${command}`)){editPlan(Number(button.getAttribute(`data-plan-${command}`)),command);return;}});
$('#attack-action').addEventListener('click',()=>{if(planning&&selectedId&&!draft.some(o=>o.kind==='attack')&&draft.length<2){pendingTarget={kind:'attack',unitId:selectedId};render();}});
$('#wait-action').addEventListener('click',()=>{if(planning&&!resolving&&reviewIndex===null&&draft.length<2)commitOrder({kind:'pass'});});
newMatch();

function confirmExit(destination='./'){
  const dialog=$('#exit-dialog');dialog.dataset.destination=destination;if(!dialog.open)dialog.showModal();sound('menu1');
}
$('#exit-game').addEventListener('click',()=>confirmExit());
$('.tactics-brand').addEventListener('click',e=>{e.preventDefault();confirmExit();});
function leaveBattle(destination='./'){$('#exit-dialog').close();$('#result-dialog').close();phaseToken++;planning=false;resolving=false;reviewPlaying=false;aiWorker?.terminate();aiWorker=null;three?.cancelPlayback();three?.setActive(false);navigateApp(destination);}
$('#result-exit').addEventListener('click',()=>leaveBattle());
$('#exit-cancel').addEventListener('click',()=>$('#exit-dialog').close());
$('#exit-confirm').addEventListener('click',()=>{sound('menu4');leaveBattle($('#exit-dialog').dataset.destination);});
$('#exit-dialog').addEventListener('close',()=>{lastTick=performance.now();});

function renderIntentOverlay(){
 const svg=$('#intent-overlay'),caption=$('#intent-caption');if(!svg||!match)return;
 const box=$('.tactical-board-wrap').getBoundingClientRect();if(!box.width||!box.height)return;
 const point=square=>{if(!/^[a-h][1-8]$/.test(square??''))return null;if(view==='3d')return three?.projectSquare(square);const cell=board.querySelector(`[data-square="${square}"]`);if(!cell)return null;const r=cell.getBoundingClientRect();return {x:r.x-box.x+r.width/2,y:r.y-box.y+r.height/2};};
 let events=[],label='';
 if(reviewIndex!==null){const event=playbackEvent??history[reviewIndex].event;if(event){events=[event];label=`${event.side==='w'?'Tú':'IA'} · ${describeBattleEvent(event,forecast())}`;}}
 if(reviewIndex===null&&resolving&&currentEvent)events=[currentEvent];
 if(reviewIndex===null&&planning){
  events=draft.map((o,i)=>({...forecast().forecastEvents?.[i],...o,intendedTo:o.target,to:forecast().forecastEvents?.[i]?.to??o.target,side:viewer,queued:true})).filter(o=>o.kind==='move');
  if(pendingTarget?.kind==='move'){const result=checkPlan([...draft,pendingTarget]);if(result.ok)events.push({...result.event,...result.orders.at(-1),to:result.event?.to??pendingTarget.target,intendedTo:pendingTarget.target,side:viewer,pending:true});}
  if(pendingTarget?.kind==='attack'){const actor=unitFrom(forecast(),pendingTarget.unitId);if(actor)events.push({kind:'attack',from:actor.square,side:viewer,attackSquares:getCaptureSquares(forecast(),actor),pending:true});}

 }
 caption.textContent=label;caption.hidden=!label;three?.setIntents(view==='3d'?events:[]);svg.toggleAttribute('hidden',view==='3d'||!events.length);
 if(view==='3d'||!events.length){svg.innerHTML='';return;}
 svg.setAttribute('viewBox',`0 0 ${box.width} ${box.height}`);
 svg.innerHTML='<defs><marker id="intent-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="context-stroke"/></marker></defs>'+events.map((e,i)=>{
  if(e.kind==='attack')return(e.attackSquares??[]).map(square=>{const p=point(square);return p?`<circle cx="${p.x}" cy="${p.y}" r="16" fill="#ef8e5055" stroke="#ffc18c" stroke-width="2"/>`:'';}).join('');
  const a=point(e.from),b=point(e.intendedTo??e.to);if(!a||!b)return '';const color=e.pending?'#a5f1d1':e.side==='w'?'#71deff':'#ffc199',opacity=e.queued?.35:.9,failed=e.kind==='fizzle';
  const stop=point(e.to),dots=movementPath(e.from,e.intendedTo??e.to).map(point).filter(Boolean).map(p=>`<circle cx="${p.x}" cy="${p.y}" r="3" fill="${color}"/>`).join(''),line=`<path d="M${a.x} ${a.y} L${b.x} ${b.y}" stroke="${color}" stroke-width="${e.pending?4:3}" stroke-dasharray="9 7" marker-end="url(#intent-arrow)" fill="none"/><circle cx="${a.x}" cy="${a.y}" r="8" stroke="${color}" stroke-width="2" fill="none"/>`;
  return `<g opacity="${opacity}">${line}${dots}<circle cx="${b.x}" cy="${b.y}" r="15" stroke="${color}" stroke-width="3" fill="${color}25"/>${e.queued?`<text x="${b.x}" y="${b.y+5}" text-anchor="middle" fill="white" font-size="15">${i+1}</text>`:''}${failed?`<path d="M${b.x-8} ${b.y-8}l16 16m0-16l-16 16" stroke="#ffd183" stroke-width="4"/>`:stop&&e.to!==(e.intendedTo??e.to)?`<circle cx="${stop.x}" cy="${stop.y}" r="12" fill="#ffd18370" stroke="#fff2bf" stroke-width="3"/>`:''}</g>`;
 }).join('');
 caption.textContent=label;caption.hidden=!label;
}

window.addEventListener('fct:app-return',()=>newMatch());
