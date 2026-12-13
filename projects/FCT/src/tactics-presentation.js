import {UNIT_NAMES} from './tactics-engine.js';
export const directionArrow={N:'↑',NE:'↗',E:'→',SE:'↘',S:'↓',SW:'↙',W:'←',NW:'↖'};
export function describeBattleEvent(event,state){
 if(!event)return 'Posición inicial';const unit=state.units.find(u=>u.id===event.unitId),name=UNIT_NAMES[event.promotion?.from??unit?.type]??'Pieza';
 if(event.kind==='pass')return 'Espera elegida';
 if(event.kind==='fizzle')return `${name} ${event.from??''} → ${event.intendedTo??''}: ${event.message}`;
 if(event.kind==='attack')return `${name} ataca sin moverse · ${(event.targets??[]).filter(t=>!t.friendly).length} rivales y ${(event.targets??[]).filter(t=>t.friendly).length} aliados ${event.reversed?'restaurados':'eliminados'}`;
 const motion=event.castle?`Enroque: rey ${event.from} → ${event.to}`:`${name} ${event.from} → ${event.to}${event.intendedTo&&event.intendedTo!==event.to?` · intentó ${event.intendedTo}`:''}`;
 return motion+(event.stoppedShort?` · se detuvo en ${event.to} antes de un bloqueo`:event.capture?` · ${event.reversed?'restaura':event.capture.friendly?'captura aliada':'captura'} en ${event.capture.square}${event.capture.enPassant?' al paso':''}`:'')+(event.promotion?` · promoción a ${UNIT_NAMES[event.promotion.to]}`:'');
}
export function describePlannedOrder(order,state){if(order.kind==='pass')return 'Esperar';const unit=state.units.find(u=>u.id===order.unitId);if(order.kind==='attack')return `Atacar · ${UNIT_NAMES[unit?.type]??'Pieza'} ${order.from??unit?.square??''}`;return `${UNIT_NAMES[unit?.type]??'Pieza'} ${order.from??unit?.square??''} → ${order.target}${order.castle?' · enroque':''}${order.promotion?` · ${UNIT_NAMES[order.promotion]}`:''}`;}
