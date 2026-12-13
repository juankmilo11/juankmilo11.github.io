export const DAILY_ROUTES={
 animals:{title:'Una ración para cada amigo',description:'Reparte comida en los tres comederos de los animales.',targets:[{id:'garden',name:'Comedero del jardín',x:520,y:612},{id:'library',name:'Comedero de la biblioteca',x:400,y:780},{id:'river',name:'Comedero de la ribera',x:1200,y:570}]},
 people:{title:'La mesa del barrio',description:'Lleva tres raciones a los puntos de encuentro de los vecinos.',targets:[{id:'plaza',name:'Mesa de la plaza',x:750,y:414},{id:'crossroads',name:'Mesa del cruce',x:420,y:566},{id:'south',name:'Mesa del sur',x:1080,y:996}]}
};
export const PERSONAL_CHEST={id:'chest',name:'Mi cofre de oro',x:526,y:384,approach:{x:478,y:384}};
export function dailyMissions(state){return state?.enabled?Object.entries(DAILY_ROUTES).map(([id,route])=>{const progress=state.missions.find(m=>m.id===id);return {id:'daily-'+id,title:route.title,description:route.description,value:progress?.delivered.length||0,total:3,done:!!progress?.done,accepted:true,daily:true,hint:'Una ración en cada punto del mapa. Al terminar recibes un punto de oro. Se renueva cada día de Colombia.'};}):[];}
export function deliveryTargets(state){return state?.enabled?Object.entries(DAILY_ROUTES).flatMap(([mission,route])=>{const completed=state.missions.find(m=>m.id===mission)?.delivered||[];return route.targets.filter(t=>!completed.includes(t.id)).map(t=>({...t,mission}));}):[];}

export function createRewards({api,registered,city,shell,toast,esc,buildings,onChange=()=>{}}){
 let state=null,generation=0,loading=null,delivering=false;
 const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now());
 function apply(next,announce=false){if(!registered()||!next||!Number.isSafeInteger(next.total)||next.total<0||!Array.isArray(next.missions))return;
  const old=state;if(old&&(next.total<old.total||next.day<old.day))return;
  if(old&&old.day===next.day)next={...next,enabled:old.enabled||next.enabled,missions:next.missions.map(m=>{const before=old.missions.find(v=>v.id===m.id);return before?{...m,delivered:[...new Set([...before.delivered,...m.delivered])],done:before.done||m.done}:m;})};
  state=next;city.setRewards(state);onChange();
  if(announce&&old&&next.total>old.total){const count=next.total-old.total;toast('+'+count+(count===1?' punto de oro':' puntos de oro')+' · Te espera'+(count===1?'':'n')+' en el cofre de tu casa.');}
  else if(announce&&old&&!old.enabled&&next.enabled)toast('Alma tiene dos nuevas misiones diarias para ti.');
 }
 async function load(){if(!registered())return;const epoch=generation;if(!loading)loading=api('vacata/gold').then(value=>{if(epoch===generation)apply(value);}).finally(()=>{if(epoch===generation)loading=null;});return loading;}
 function reset(){if(document.querySelector('#panel-title')?.textContent==='Mi cofre'){document.querySelector('#panel')?.close();document.querySelector('#panel-body')?.replaceChildren();}generation++;state=null;loading=null;delivering=false;city.setRewards(null);onChange();}
 async function deliver(target){if(!registered()||delivering||!state?.enabled)return;const epoch=generation;delivering=true;
  try{const result=await api('vacata/daily/'+target.mission,{method:'POST',body:{target:target.id}});if(epoch!==generation)return;apply(result.gold,true);if(!result.awarded)toast('Ración entregada. Gracias por hacerle espacio a alguien más en tu día.');}
  catch(error){if(epoch===generation)toast(error.message||'No se pudo guardar la entrega. Puedes volver a intentarlo.');}
  finally{if(epoch===generation)delivering=false;}
 }
 function historyLabel(event){return event.kind==='daily'?(DAILY_ROUTES[event.subject]?.title||'Misión diaria'):'Conocer '+(buildings.find(b=>b.id===event.subject)?.name||'un lugar');}
 async function openChest(){if(!registered()||city.inside?.id!=='home')return;const epoch=generation;
  shell('Mi cofre','PUNTOS DE ORO','<p role="status">Abriendo tu cofre…</p>');
  const stillOpen=()=>document.querySelector('#panel')?.open&&document.querySelector('#panel-title')?.textContent==='Mi cofre'&&city.inside?.id==='home';
  try{await load();if(epoch!==generation||!registered()||!stillOpen())return;if(!state)throw Error('No se pudo cargar el cofre.');
   const coins=Array.from({length:Math.min(state.total,30)},(_,i)=>`<i style="--coin-x:${i%8*21}px;--coin-y:${Math.floor(i/8)*8}px" aria-hidden="true"></i>`).join('');
   shell('Mi cofre','PUNTOS DE ORO',`<div class="personal-gold-chest" role="img" aria-label="Cofre con ${state.total} puntos de oro"><div class="chest-coins">${coins}</div></div><p class="gold-balance"><strong id="gold-total">${state.total}</strong> ${state.total===1?'punto de oro':'puntos de oro'}</p><p>Este cofre es tuyo. Los demás jugadores no pueden verlo.</p><p class="hint">${state.exploration} por explorar · ${state.daily} por ayudar en las rutas diarias. Son recompensas del juego.</p><details><summary>Movimientos recientes</summary><table class="gold-history"><thead><tr><th>Fecha</th><th>Motivo</th><th>Puntos</th></tr></thead><tbody>${state.history.items.map(e=>`<tr><td>${esc(e.day)}</td><td>${esc(historyLabel(e))}</td><td>+${e.points}</td></tr>`).join('')||'<tr><td colspan="3">Tu primer punto llegará al conocer un lugar nuevo.</td></tr>'}</tbody></table></details>`);
  }catch(error){if(epoch===generation&&stillOpen()){shell('Mi cofre','',`<p role="status">${esc(error.message)}</p><button id="retry-chest">Volver a intentar</button>`);document.querySelector('#retry-chest')?.addEventListener('click',openChest);}}
 }
 const refreshDay=()=>{if(registered()&&state&&state.day!==day())load().catch(()=>{});};
 setInterval(refreshDay,60000);window.addEventListener('focus',refreshDay);
 return {apply,load,reset,deliver,openChest,get state(){return state;},missions:()=>dailyMissions(state)};
}

let chestSprite=null;
export function drawPersonalChest(g,total,time=0){if(!chestSprite){chestSprite=document.createElement('canvas');chestSprite.width=58;chestSprite.height=46;const c=chestSprite.getContext('2d'),r=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};r('#153b3744',2,35,54,8);r('#433a30',5,13,48,27);r('#a47843',7,15,44,23);r('#dfbe76',6,14,46,3);r('#6a4b32',9,25,40,11);for(const x of[10,44]){r('#e6c77e',x,13,4,27);r('#937244',x+1,28,2,10);}r('#684a31',4,5,50,13);r('#c29a56',6,4,46,11);r('#ecd399',8,3,42,3);r('#d7b96d',26,19,8,11);r('#665138',28,22,4,4);}g.drawImage(chestSprite,PERSONAL_CHEST.x-29,PERSONAL_CHEST.y-31);if(total>0){g.fillStyle='#f6d27e';for(let i=0;i<Math.min(8,total);i++)g.fillRect(PERSONAL_CHEST.x-17+i*4,PERSONAL_CHEST.y-27+(i%3)*2,4,3);g.fillStyle='#fff1b8';g.fillRect(PERSONAL_CHEST.x+21,PERSONAL_CHEST.y-27+Math.sin(time*2),2,2);}}
export function drawDeliveryTarget(g,target,time=0){const x=Math.round(target.x),y=Math.round(target.y);g.fillStyle='#183e3840';g.fillRect(x-14,y+3,29,5);g.fillStyle=target.mission==='animals'?'#759c78':'#8199ab';g.fillRect(x-11,y-10,22,15);g.fillStyle='#e8d5a0';g.fillRect(x-12,y-11,24,4);g.fillStyle='#b58c58';g.fillRect(x-8,y-5,16,5);g.fillStyle='#fff0ad';g.fillRect(x-2,y-26+Math.sin(time*3)*2,4,7);g.fillRect(x-2,y-16+Math.sin(time*3)*2,4,3);}
