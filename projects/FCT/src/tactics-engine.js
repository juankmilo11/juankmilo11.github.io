// Seeded Chess960, sealed five-card hands and interleaved three-action exchanges.
export const UNIT_NAMES={p:'Peón',n:'Caballo',b:'Alfil',r:'Torre',q:'Reina',k:'Rey'};
export const DIRECTIONS={N:[0,1],NE:[1,1],E:[1,0],SE:[1,-1],S:[0,-1],SW:[-1,-1],W:[-1,0],NW:[-1,1]};
export const MAX_ROUNDS=20,HAND_SIZE=5,ACTIONS_PER_ROUND=3;
const DIAGONALS=['NE','SE','SW','NW'],ORTHOGONALS=['N','E','S','W'],ALL=Object.keys(DIRECTIONS);
const KNIGHT=[[-2,1],[-1,2],[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1]];
const other=color=>color==='w'?'b':'w';
const good=(extra={})=>({ok:true,...extra}),bad=error=>({ok:false,error}),clone=value=>structuredClone(value);
const validSquare=square=>typeof square==='string'&&/^[a-h][1-8]$/.test(square);
const xy=square=>[square.charCodeAt(0)-97,Number(square[1])-1];
const sq=(x,y)=>x>=0&&x<8&&y>=0&&y<8?`${String.fromCharCode(97+x)}${y+1}`:null;
const alive=unit=>unit&&!unit.captured&&validSquare(unit.square);
export const unitAt=(state,square)=>state.units.find(unit=>alive(unit)&&unit.square===square);
export const livingUnits=(state,side)=>state.units.filter(unit=>alive(unit)&&(!side||unit.color===side));
export const remainingCount=(state,side)=>livingUnits(state,side).length;
const findUnit=(state,unit)=>typeof unit==='string'?state.units.find(item=>item.id===unit):unit;
const solid=(state,square)=>['void','obstacle'].includes(state.tiles?.[square]?.kind);
const attackDirections=unit=>unit.type==='b'?DIAGONALS:unit.type==='r'?ORTHOGONALS:ALL;
// Two independent rights prevent one side's double advance from erasing the
// other's. The alias accepts older saved/test positions but is not authoritative.
function readEnPassantRights(state){
 const rights={w:state.enPassantRights?.w??null,b:state.enPassantRights?.b??null},legacy=state.enPassant;
 if(legacy&&['w','b'].includes(legacy.availableTo)&&!rights[legacy.availableTo])rights[legacy.availableTo]=legacy;
 for(const side of ['w','b']){
  const token=rights[side],victim=token&&findUnit(state,token.victimId);
  const expected=token&&validSquare(token.square)?token.square[0]+(Number(token.square[1])+(victim?.color==='w'?1:-1)):null;
  if(!token||token.availableTo!==side||!alive(victim)||victim.type!=='p'||victim.color===side||(token.victimSquare??expected)!==expected||victim.square!==(token.victimSquare??expected))rights[side]=null;
 }
 return rights;
}
function eligibleEnPassant(state,side){const token=readEnPassantRights(state)[side];return token&&(token.availableRound??state.round)<=state.round?token:null;}
function writeEnPassantRights(state,rights,preferred=state.enPassant){
 state.enPassantRights=rights;
 const live=Object.values(rights).filter(Boolean);
 state.enPassant=live.find(token=>token===preferred)??live.at(-1)??null;
}

export function firstSideForRound(round){return Number(round)%2===0?'b':'w';}
export function roundRules(){return {seconds:null,actions:ACTIONS_PER_ROUND,maxMoves:ACTIONS_PER_ROUND,maxOther:0,handSize:HAND_SIZE,maxRounds:MAX_ROUNDS};}
function randomInt(state,limit){
  // Rejection removes modulo bias. A private full-period 32-bit stream is
  // replayable for tests; a future server must keep this state private.
  const ceiling=0x100000000-0x100000000%limit;let value;
  do{state.rng=(((state.rng??1)>>>0)+0x9e3779b9)>>>0;let mixed=state.rng;mixed=Math.imul(mixed^(mixed>>>16),0x21f0aaad);mixed=Math.imul(mixed^(mixed>>>15),0x735a2d97);value=(mixed^(mixed>>>15))>>>0;}while(value>=ceiling);
  return value%limit;
}
export function chess960BackRank(index){
  if(!Number.isInteger(index)||index<0||index>=960)throw new RangeError('Chess960 requiere un índice entre 0 y 959.');
  const rank=Array(8).fill(null);let value=index;
  rank[(value%4)*2+1]='b';value=Math.floor(value/4);rank[(value%4)*2]='b';value=Math.floor(value/4);
  let free=()=>rank.flatMap((type,i)=>type?[]:[i]);rank[free()[value%6]]='q';value=Math.floor(value/6);
  const pairs=[];for(let a=0;a<5;a++)for(let b=a+1;b<5;b++)pairs.push([a,b]);
  const slots=free();for(const position of pairs[value])rank[slots[position]]='n';
  free().forEach((file,i)=>rank[file]=['r','k','r'][i]);return rank;
}
export function createMatch({seed=Date.now(),chess960Index}={}){
  const normalized=typeof seed==='number'?seed:[...String(seed)].reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0),7);
  const state={version:10,ruleset:'cards960',opponent:'ai',rng:normalized>>>0,units:[],tiles:{},phase:'deployment',round:0,firstSide:'w',lastSide:null,actionNumber:0,activePlanner:'w',ready:{w:false,b:false},deployed:{w:false,b:false},hands:{w:[],b:[]},plans:{w:[],b:[]},winner:null,log:[],enPassant:null,enPassantRights:{w:null,b:null},resolution:[],resolutionIndex:0,lastExchange:null,revision:0};
  const index=chess960Index??randomInt(state,960),rank=chess960BackRank(index);state.chess960Index=index;
  for(const color of ['w','b']){
    const types=[...Array(8).fill('p'),...rank],counts={};
    types.forEach((type,i)=>{const count=counts[type]=(counts[type]??0)+1;state.units.push({id:`${color}-${type}${type==='p'||count>1?count:''}`,color,type,homeSquare:sq(i%8,(color==='w'?(i<8?2:1):(i<8?7:8))-1),square:null,captured:false,hasMoved:false});});
  }return state;
}
export function autoDeploy(state,side){
  if(!['w','b'].includes(side))return bad('Bando no válido.');
  if(state.phase!=='deployment'||state.deployed[side])return bad('El despliegue ya está cerrado.');
  state.units.filter(u=>u.color===side).forEach(u=>{u.square=u.homeSquare;});state.revision++;return good();
}
export function confirmDeployment(state,side){
  if(state.phase!=='deployment'||state.deployed[side])return bad('El despliegue ya está cerrado.');
  if(!['w','b'].includes(side)||livingUnits(state,side).filter(u=>u.square===u.homeSquare).length!==16)return bad('Las dieciséis piezas deben estar en su formación Chess960.');
  state.deployed[side]=true;state.ready[side]=true;
  if(state.deployed.w&&state.deployed.b){state.phase='ready';state.activePlanner=null;state.ready={w:false,b:false};}
  state.revision++;return good();
}
export function beginBattle(state){if(state.phase!=='ready')return bad('La batalla todavía no está lista.');state.firstSide='w';return startRound(state);}
export function startRound(state){
  if(state.winner)return bad('La partida ha terminado.');
  if(!(state.phase==='ready'||state.phase==='resolution'&&state.resolutionIndex>=state.resolution.length))return bad('La siguiente ronda todavía no puede empezar.');
  if(state.round>=MAX_ROUNDS)return bad('Ya se jugaron las veinte rondas.');
  state.round++;state.firstSide=firstSideForRound(state.round);state.phase='planning';state.ready={w:false,b:false};state.plans={w:[],b:[]};state.activePlanner='w';state.resolution=[];state.resolutionIndex=0;
  dealHand(state,'w');dealHand(state,'b');state.revision++;return good({rules:roundRules(state)});
}
function ray(state,unit,direction,max=7,ignoreBodies=false){
  if(!alive(unit))return [];const [x,y]=xy(unit.square),[dx,dy]=DIRECTIONS[direction],result=[];
  for(let step=1;step<=max;step++){const square=sq(x+dx*step,y+dy*step);if(!square||solid(state,square))break;result.push(square);if(!ignoreBodies&&unitAt(state,square))break;}return result;
}
export function getCaptureSquares(state,input){
  const unit=findUnit(state,input);if(!alive(unit))return [];const[x,y]=xy(unit.square);
  if(unit.type==='p'){const dy=unit.color==='w'?1:-1;return [-1,1].map(dx=>sq(x+dx,y+dy)).filter(s=>s&&!solid(state,s));}
  if(unit.type==='n')return KNIGHT.map(([dx,dy])=>sq(x+dx,y+dy)).filter(s=>s&&!solid(state,s));
  return attackDirections(unit).flatMap(d=>ray(state,unit,d,unit.type==='k'?1:7));
}
export function isSquareAttacked(state,square,bySide){return livingUnits(state,bySide).some(unit=>getCaptureSquares(state,unit).includes(square));}
export function getCastleOptions(state,input){
  const king=findUnit(state,input);if(!alive(king)||king.type!=='k'||king.hasMoved)return [];
  const rank=king.color==='w'?'1':'8',home=king.homeSquare;
  if(king.square!==home||home?.[1]!==rank)return [];
  const span=(a,b)=>{const lo=Math.min(a.charCodeAt(0),b.charCodeAt(0)),hi=Math.max(a.charCodeAt(0),b.charCodeAt(0));return Array.from({length:hi-lo+1},(_,i)=>String.fromCharCode(lo+i)+rank);},result=[];
  for(const rook of livingUnits(state,king.color).filter(u=>u.type==='r'&&!u.hasMoved&&u.square===u.homeSquare&&u.square[1]===rank)){
    const right=rook.square>home,target=(right?'g':'c')+rank,rookTo=(right?'f':'d')+rank;
    const path=[...new Set([...span(home,target),...span(rook.square,rookTo)])];
    if(path.some(square=>solid(state,square)||state.units.some(u=>alive(u)&&u.square===square&&u.id!==king.id&&u.id!==rook.id)))continue;
    // Threatened origin, transit and landing squares are allowed in FCT.
    result.push({target,inputTarget:rook.square,rookId:rook.id,rookFrom:rook.square,rookTo});
  }return result;
}
export function getLegalMoves(state,input){
  const unit=findUnit(state,input);if(!alive(unit))return [];const [x,y]=xy(unit.square);
  if(unit.type==='p'){
    const dy=unit.color==='w'?1:-1,front=sq(x,y+dy),result=[];
    for(const target of getCaptureSquares(state,unit)){
      const occupant=unitAt(state,target),ep=eligibleEnPassant(state,unit.color),victim=ep&&findUnit(state,ep.victimId);
      if(occupant&&occupant.color!==unit.color||!occupant&&ep?.availableTo===unit.color&&ep.square===target&&alive(victim)&&victim.type==='p'&&victim.color!==unit.color)result.push(target);
    }
    if(front&&!solid(state,front)&&!unitAt(state,front)){
      result.push(front);const twice=sq(x,y+2*dy);
      if(!unit.hasMoved&&y===(unit.color==='w'?1:6)&&twice&&!solid(state,twice)&&!unitAt(state,twice))result.push(twice);
    }return result;
  }
  const area=getCaptureSquares(state,unit).filter(target=>unitAt(state,target)?.color!==unit.color);
  return [...new Set([...area,...(unit.type==='k'?getCastleOptions(state,unit).map(c=>c.inputTarget):[])])];
}
export function movementPath(from,to){
 if(!validSquare(from)||!validSquare(to)||from===to)return [];
 const[x,y]=xy(from),[u,v]=xy(to),dx=u-x,dy=v-y;if(dx&&dy&&Math.abs(dx)!==Math.abs(dy))return [to];
 return Array.from({length:Math.max(Math.abs(dx),Math.abs(dy))},(_,i)=>sq(x+Math.sign(dx)*(i+1),y+Math.sign(dy)*(i+1)));
}
function geometricMove(unit,target){
 if(!validSquare(target)||unit.square===target)return false;
 const[x,y]=xy(unit.square),[u,v]=xy(target),dx=Math.abs(u-x),dy=Math.abs(v-y);
 if(unit.type==='n')return dx*dy===2;
 if(unit.type==='k')return Math.max(dx,dy)===1;
 if(unit.type==='b')return dx===dy;
 if(unit.type==='r')return dx===0||dy===0;
 if(unit.type==='q')return dx===dy||dx===0||dy===0;
 const forward=unit.color==='w'?1:-1,d=v-y;return dx<=1&&d===forward||dx===0&&d===2*forward&&!unit.hasMoved&&y===(unit.color==='w'?1:6);
}
export function validateOrder(state,side,raw,{executing=false}={}){
 if(!raw||!['move','pass'].includes(raw.kind))return bad('Acción desconocida.');
 if(raw.kind==='pass')return good({order:{kind:'pass'}});
 const unit=findUnit(state,raw.unitId);if(!alive(unit)||unit.color!==side)return bad('La pieza ya fue capturada o no está disponible.');
 if(executing&&raw.from&&raw.from!==unit.square)return bad('La pieza no llegó a la casilla prevista para esta carta.');
 if(!validSquare(raw.target))return bad('Elige una casilla del tablero.');
 const options=unit.type==='k'?getCastleOptions(state,unit):[];
 const castle=raw.castle?options.find(c=>c.rookId===raw.castle.rookId):options.find(c=>c.inputTarget===raw.target)??options.find(c=>c.target===raw.target&&!unitAt(state,c.target)&&Math.abs(c.target.charCodeAt(0)-unit.square.charCodeAt(0))>1);
 if(raw.castle&&(!castle||![castle.target,castle.inputTarget].includes(raw.target)))return bad('Enroque cancelado: cambió el camino o alguna de las piezas.');
 const order={unitId:unit.id,kind:'move',from:unit.square,target:castle?.target??raw.target};
 if(raw.cardId)order.cardId=raw.cardId;
 if(castle)order.castle=castle;
 else if(executing?!geometricMove(unit,order.target):!getLegalMoves(state,unit).includes(order.target))return bad('La carta ya no tiene un movimiento posible en este orden.');
 if(unit.type==='p'&&order.target[1]===(side==='w'?'8':'1')){const promotion=raw.promotion??'q';if(!['q','r','b','n'].includes(promotion))return bad('Elige reina, torre, alfil o caballo.');order.promotion=promotion;}
 return good({order});
}
export function cardKey(order){return [order.kind??'move',order.unitId??'',order.from??'',order.target??'',order.promotion??'',order.castle?.rookId??''].join(':');}
export function getAvailableOrders(state,side){
 if(!['w','b'].includes(side))return [];
 const candidates=[],seen=new Set();
 for(const unit of livingUnits(state,side))for(const target of getLegalMoves(state,unit)){
  const promotions=unit.type==='p'&&target[1]===(side==='w'?'8':'1')?['q','r','b','n']:[null];
  for(const promotion of promotions){const check=validateOrder(state,side,{kind:'move',unitId:unit.id,target,...(promotion?{promotion}:{})});
   if(check.ok&&!seen.has(cardKey(check.order))){seen.add(cardKey(check.order));candidates.push(check.order);}
  }
 }return candidates;
}
export function dealHand(state,side){
 const candidates=getAvailableOrders(state,side),hand=[];
 for(let i=0,count=Math.min(HAND_SIZE,candidates.length);i<count;i++){
  const picked=i+randomInt(state,candidates.length-i);[candidates[i],candidates[picked]]=[candidates[picked],candidates[i]];
  const id=`${state.round}-${side}-${i}`;hand.push({...candidates[i],id,cardId:id});
 }
 state.hands??={w:[],b:[]};state.hands[side]=hand;return hand;
}
function applyOrder(state,side,raw){
 const check=validateOrder(state,side,raw,{executing:true});
 const actor=findUnit(state,raw?.unitId),origin=alive(actor)?actor.square:raw?.from??actor?.square??null;
 const event={kind:raw?.kind??'pass',side,unitId:raw?.unitId??null,from:origin,to:origin,intendedTo:raw?.target??null,path:origin&&raw?.target?movementPath(origin,raw.target):[],targets:[],round:state.round,message:'',revision:++state.revision};
 const rights=readEnPassantRights(state),ep=eligibleEnPassant(state,side);
 // The eligible side spends its opportunity with its first action, even Wait
 // or a failed order. Earlier exchanges and the other side leave it intact.
 if(ep)rights[side]=null;writeEnPassantRights(state,rights);
 if(!check.ok){event.kind='fizzle';event.message=check.error;return event;}
 const order=check.order;if(order.kind==='pass'){event.message='Espera: no se declaró movimiento.';return event;}
 const unit=actor,originalType=unit.type;let target=order.target,victim=null;
 if(order.castle){event.castle={...order.castle};}
 else if(unit.type==='n'){
  const occupant=unitAt(state,target);if(occupant?.color===side){event.kind='fizzle';event.message='El caballo no puede aterrizar sobre un aliado.';return event;}victim=occupant;
 }else if(unit.type==='p'&&unit.square[0]!==target[0]){
  victim=unitAt(state,target);if(victim?.color===side){event.kind='fizzle';event.message='Diagonal ocupada por un aliado.';return event;}
  if(!victim){victim=ep?.availableTo===side&&ep.square===target?findUnit(state,ep.victimId):null;if(!alive(victim)||victim.type!=='p'||victim.color===side){event.kind='fizzle';event.message='No apareció un enemigo en la diagonal ni existe captura al paso.';return event;}event.enPassant=true;}
 }else{
  let previous=unit.square;
  for(const cell of movementPath(unit.square,target)){
   const occupant=unitAt(state,cell);
   if(solid(state,cell)||occupant){
    event.intercepted={square:cell,id:occupant?.id??null,color:occupant?.color??null};
    if(occupant&&occupant.color!==side&&unit.type!=='p'){victim=occupant;target=cell;}
    else{target=previous;event.stoppedShort=true;}
    break;
   }previous=cell;
  }
 }
 if(target===unit.square&&!order.castle){event.kind='fizzle';event.message=unit.type==='p'?'El peón no pudo avanzar: la primera casilla está ocupada.':'No hay espacio antes de la pieza que bloquea el recorrido.';return event;}
 if(victim){victim.captured=true;victim.captureOrder=state.actionNumber+1;event.capture={id:victim.id,square:victim.square,...(event.enPassant?{enPassant:true}:{})};event.targets.push({id:victim.id,square:victim.square,captured:true});}
 unit.square=target;unit.hasMoved=true;event.to=target;
 if(order.castle){const rook=findUnit(state,order.castle.rookId);rook.square=order.castle.rookTo;rook.hasMoved=true;}
 if(order.promotion&&target[1]===(side==='w'?'8':'1')){unit.type=order.promotion;event.promotion={from:'p',to:order.promotion};}
 for(const color of ['w','b'])if(rights[color]&&(rights[color].victimId===unit.id||rights[color].victimId===victim?.id))rights[color]=null;
 if(originalType==='p'&&Math.abs(Number(target[1])-Number(event.from[1]))===2){const token={square:target[0]+((Number(target[1])+Number(event.from[1]))/2),victimId:unit.id,victimSquare:target,availableTo:other(side),availableRound:state.round+1};rights[other(side)]=token;writeEnPassantRights(state,rights,token);}
 else writeEnPassantRights(state,rights);
 event.message=`${UNIT_NAMES[originalType]}: ${event.from} → ${target}${event.capture?' · captura':''}${event.stoppedShort?' · se detuvo antes del bloqueo':''}.`;return event;
}
const mateCache=new Map();
function rememberMate(key,result){if(mateCache.size>=4096)mateCache.delete(mateCache.keys().next().value);mateCache.set(key,result);return result;}
export function isCheckmate(state,side){
 const king=livingUnits(state,side).find(u=>u.type==='k');if(!king||!isSquareAttacked(state,king.square,other(side)))return false;
 const cacheKey=side+state.units.filter(alive).map(u=>u.color+u.type+u.square+(u.type==='p'?Number(u.hasMoved):'')).join('')+JSON.stringify(readEnPassantRights(state))+JSON.stringify(state.tiles);
 if(mateCache.has(cacheKey))return mateCache.get(cacheKey);
 for(const unit of livingUnits(state,side))for(const target of getLegalMoves(state,unit)){
  const occupant=unitAt(state,target);if(occupant?.color===side)continue;
  if(unit.type!=='n'&&movementPath(unit.square,target).slice(0,-1).some(s=>unitAt(state,s)||solid(state,s)))continue;
  let victim=occupant;
  if(unit.type==='p'){
   const diagonal=target[0]!==unit.square[0];if(!diagonal&&occupant)continue;
   if(diagonal&&!occupant){const ep=eligibleEnPassant(state,side);if(ep?.availableTo!==side||ep.square!==target)continue;victim=findUnit(state,ep.victimId);if(!alive(victim))continue;}
  }
  const probe={...state,units:state.units.map(u=>u.id===unit.id?{...u,square:target,type:u.type==='p'&&['1','8'].includes(target[1])?'q':u.type}:u.id===victim?.id?{...u,captured:true}:u)};
  const square=unit.id===king.id?target:king.square;
  if(!isSquareAttacked(probe,square,other(side)))return rememberMate(cacheKey,false);
 }
 return rememberMate(cacheKey,true);
}
function adjudicate(state,event,{roundEnded=false}={}){
 if(state.winner)return;
 const counts={w:remainingCount(state,'w'),b:remainingCount(state,'b')};
 if(!counts.w||!counts.b){state.winner=counts.w===counts.b?'draw':counts.w?'w':'b';state.winReason='elimination';}
 else if(roundEnded&&state.round>=MAX_ROUNDS){state.winner=counts.w===counts.b?'draw':counts.w>counts.b?'w':'b';state.winReason=state.winner==='draw'?'draw':'pieces';}
 if(state.winner){state.finalScore=counts;state.phase='finished';state.activePlanner=null;event.winner=state.winner;event.winReason=state.winReason;event.finalScore={...counts};}
}
function applyForecastOrder(state,side,order){
 const phase=state.phase,event=applyOrder(state,side,order);adjudicate(state,event);
 if(state.winner){state.predictedWinner??=state.winner;state.predictedReason??=state.winReason;state.winner=null;state.winReason=null;state.phase=phase;}
 return event;
}
function findCard(state,side,raw){
 const hand=state.hands?.[side]??[],id=raw.cardId??raw.id;
 const matches=card=>(raw.unitId==null||raw.unitId===card.unitId)&&(raw.target==null||raw.target===card.target||raw.target===card.castle?.inputTarget)&&(raw.promotion==null||raw.promotion===card.promotion)&&(!raw.castle||raw.castle.rookId===card.castle?.rookId);
 if(id)return hand.find(card=>(card.cardId??card.id)===id&&matches(card));
 // Exact explicit moves are convenient for replay/test clients; membership is
 // still checked against the fixed dealt hand, never against the full board.
 return hand.find(card=>raw.unitId===card.unitId&&[card.target,card.castle?.inputTarget].includes(raw.target)&&matches(card));
}
function projectOrders(state,side,orders,{tolerateErrors=false}={}){
 const projected=publicView(state,side);projected.log=[];projected.plans={w:[],b:[]};projected.resolution=[];projected.forecastErrors=[];projected.forecastEvents=[];
 const normalized=[],used=new Set();
 for(const raw of orders){
  let result;
  if(!raw||raw.kind&&raw.kind!=='move'&&raw.kind!=='pass')result=bad('Acción desconocida.');
  else if(raw.kind==='pass')result=good({order:{kind:'pass'}});
  else{
   const card=findCard(state,side,raw);
   if(!card)result=bad('Elige una carta de tu mano o Esperar.');
   else if(used.has(card.cardId??card.id))result=bad('Cada carta de movimiento solo puede usarse una vez por ronda.');
   else{
    result=validateOrder(projected,side,{...card,from:undefined});
    if(result.ok)used.add(card.cardId??card.id);
   }
  }
  if(!result.ok){projected.forecastErrors.push(result.error);if(!tolerateErrors)return result;continue;}
  normalized.push(result.order);projected.forecastEvents.push(applyForecastOrder(projected,side,result.order));
 }
 return good({orders:normalized,forecast:projected});
}
export function previewPlan(state,side,orders=[]){return projectOrders(state,side,Array.isArray(orders)?orders:[],{tolerateErrors:true}).forecast;}
export function validatePlan(state,side,orders=[]){
 if(!['w','b'].includes(side)||!Array.isArray(orders))return bad('Plan no válido.');
 if(orders.length>ACTIONS_PER_ROUND)return bad(`Dispones de ${ACTIONS_PER_ROUND} acciones en esta ronda.`);
 return projectOrders(state,side,orders);
}
export function submitPlan(state,side,orders=[]){
 if(!['w','b'].includes(side)||state.phase!=='planning'||state.ready[side])return bad('Este plan ya está cerrado.');
 if(!Array.isArray(orders)||orders.length!==ACTIONS_PER_ROUND)return bad('Elige tres acciones; puedes repetir Esperar.');
 const validation=validatePlan(state,side,orders);if(!validation.ok)return validation;
 state.plans[side]=clone(validation.orders);state.ready[side]=true;state.activePlanner=other(side);
 if(state.ready.w&&state.ready.b){
  state.phase='resolution';state.activePlanner=null;state.resolution=[];state.resolutionIndex=0;
  state.lastExchange={round:state.round,firstSide:state.firstSide,plans:clone(state.plans),hands:clone(state.hands)};
  for(let i=0;i<ACTIONS_PER_ROUND;i++)for(const color of [state.firstSide,other(state.firstSide)])state.resolution.push({side:color,order:clone(state.plans[color][i])});
 }
 state.revision++;return good();
}
export function resolveNext(state){
 if(state.phase!=='resolution')return bad('No hay una secuencia pendiente.');const next=state.resolution[state.resolutionIndex++];if(!next)return bad('La secuencia ya terminó.');
 const event=applyOrder(state,next.side,next.order),roundEnded=state.resolutionIndex>=state.resolution.length;
 adjudicate(state,event,{roundEnded});state.lastSide=next.side;event.priority=Boolean(next.priority);event.sequenceIndex=state.resolutionIndex-1;event.sequenceTotal=state.resolution.length;event.actionNumber=++state.actionNumber;state.log.push(clone(event));if(state.log.length>240)state.log.shift();
 if(roundEnded&&!state.winner)startRound(state);
 return good({event,done:Boolean(state.winner||roundEnded),roundEnded,winner:state.winner});
}
export function publicView(state,viewer){
 const view=clone(state);delete view.rng;delete view.seed;
 if(state.phase==='deployment'){for(const u of view.units)if(u.color!==viewer)u.square=null;view.log=[];}
 if(state.phase!=='resolution'&&state.phase!=='finished'){
  for(const side of ['w','b'])if(side!==viewer){view.plans[side]=[];if(view.hands)view.hands[side]=[];}
  view.resolution=[];
 }
 return view;
}
