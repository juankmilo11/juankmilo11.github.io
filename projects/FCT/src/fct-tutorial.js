import './fct-tutorial.css';

// A small, local rehearsal. It never starts or changes the live match.
const examples=[
  {id:'pawn-d',piece:'♙',name:'Peón',from:'d2',to:'d4'},
  {id:'knight-c',piece:'♘',name:'Caballo',from:'c1',to:'d3'},
  {id:'pawn-e',piece:'♙',name:'Peón',from:'e2',to:'e3'},
  {id:'pawn-f',piece:'♙',name:'Peón',from:'f2',to:'f4'},
  {id:'knight-g',piece:'♘',name:'Caballo',from:'g1',to:'h3'},
];
const wait={id:'wait',piece:'◷',name:'Espera'};
const titles=['Una formación nueva','Elige y ordena tres acciones','Los dos planes, a la vista','Cada pieza cuenta','Un rey que sigue en juego','Ya sabes lo esencial'];
const descriptions=[
  'Cada partida comienza con una formación Chess960 compartida por ambos bandos. Las piezas se mueven como en ajedrez, pero tus opciones llegan en cartas.',
  'Recibes cinco movimientos posibles del tablero actual, o los disponibles si quedan menos. Elige tres acciones en el orden que quieras. Espera siempre está disponible y se puede repetir.',
  'Los planes permanecen ocultos mientras se eligen. Después se revelan juntos y sus acciones se intercalan una a una.',
  'Gana quien deje al rival sin piezas. Si ambos siguen en juego al terminar la ronda 20, gana quien conserve más piezas. Una igualdad es empate.',
  'Capturar al rey no termina la partida. El jaque avisa de peligro, pero no obliga a responder. También puedes enrocar estando o pasando por jaque.',
  'Piensa tu orden, observa la iniciativa y adapta tu plan en cada ronda. No hay reloj para decidir y siempre puedes esperar.',
];
const label=card=>card.id==='wait'?'Espera':`${card.name} ${card.from} → ${card.to}`;
const item=id=>id==='wait'?wait:examples.find(card=>card.id===id);

const installations=new WeakMap();
export function installFctTutorial(root=document){
  const doc=root.ownerDocument??root;
  if(installations.has(doc))return installations.get(doc);
  const dialog=doc.createElement('dialog');
  dialog.id='fct-tutorial';dialog.className='fct-tutorial';
  dialog.setAttribute('aria-labelledby','tutorial-title');dialog.setAttribute('aria-describedby','tutorial-description');
  dialog.innerHTML=`<header class="tutorial-header"><div><p class="tutorial-eyebrow">APRENDE FCT</p><h2 id="tutorial-title" tabindex="-1"></h2></div><button type="button" class="tutorial-close" data-tutorial-close aria-label="Cerrar tutorial">×</button></header><div class="tutorial-progress" aria-label="Progreso del tutorial"></div><section class="tutorial-body"><p id="tutorial-description"></p><div id="tutorial-scene"></div><p class="tutorial-live" role="status" aria-live="polite"></p></section><footer class="tutorial-footer"><button type="button" data-tutorial-back>Anterior</button><span class="tutorial-step-count"></span><button type="button" class="tutorial-next" data-tutorial-next>Siguiente</button></footer>`;
  doc.body.append(dialog);
  let opener=null;
  let step=0,queue=[],revealed=false,exchange=-1,answered=false;
  const $=selector=>dialog.querySelector(selector);
  const cue=name=>window.playFctSound?.(name);
  const close=()=>{dialog.close();cue('menu1');};

  function queueMarkup(){
    return `<div class="tutorial-plan-label"><strong>Tu plan</strong><span>${queue.length}/3 acciones</span></div><ol class="tutorial-plan">${Array.from({length:3},(_,index)=>{
      const card=item(queue[index]);
      if(!card)return `<li class="tutorial-slot is-empty"><span class="tutorial-slot-number">${index+1}</span><span>Elige una carta o espera</span></li>`;
      return `<li class="tutorial-slot"><span class="tutorial-slot-number">${index+1}</span><span class="tutorial-slot-copy">${label(card)}</span><span class="tutorial-slot-controls"><button type="button" data-tutorial-up="${index}" aria-label="Subir acción ${index+1}" ${index===0?'disabled':''}>↑</button><button type="button" data-tutorial-down="${index}" aria-label="Bajar acción ${index+1}" ${index===queue.length-1?'disabled':''}>↓</button><button type="button" data-tutorial-remove="${index}" aria-label="Quitar acción ${index+1}">×</button></span></li>`;
    }).join('')}</ol>`;
  }
  function practice(){
    return `<div class="tutorial-hand" role="group" aria-label="Cinco cartas de ejemplo">${examples.map(card=>`<button type="button" class="tutorial-move-card" data-tutorial-card="${card.id}" aria-label="Elegir ${label(card)}"><span class="tutorial-card-piece" aria-hidden="true">${card.piece}</span><strong>${card.name}</strong><span>${card.from} <b aria-hidden="true">→</b> ${card.to}</span></button>`).join('')}</div><div class="tutorial-wait-row"><button type="button" data-tutorial-wait><span aria-hidden="true">◷</span> Espera</button><span>Siempre disponible · Puedes repetirla</span></div><div id="tutorial-plan"></div><p class="tutorial-hint">Las flechas cambian el orden. Cada movimiento se usa una sola vez y debe seguir siendo válido después de tus acciones anteriores.</p>`;
  }
  function exchangeMarkup(){
    const yours=queue.length===3?queue.map(item):[examples[0],examples[1],wait];
    const rival=['Peón d7 → d5','Caballo c8 → d6','Espera'];
    return `<div class="tutorial-reveal"><div class="tutorial-reveal-header"><span>Ejemplo · Ronda 1</span><strong>Tú tienes la iniciativa</strong></div><div class="tutorial-exchange-columns"><section><h3>Tu plan</h3><ol>${yours.map((card,index)=>`<li class="${exchange===index*2?'is-current':exchange>index*2?'is-done':''}"><span>${index+1}</span>${label(card)}</li>`).join('')}</ol></section><section><h3>Plan del rival</h3><ol>${rival.map((text,index)=>`<li class="${!revealed?'is-hidden':exchange===index*2+1?'is-current':exchange>index*2+1?'is-done':''}"><span>${index+1}</span>${revealed?text:'Elección oculta'}</li>`).join('')}</ol></section></div><button type="button" class="tutorial-reveal-button" data-tutorial-reveal>${!revealed?'Revelar ambos planes':exchange<5?'Ver siguiente acción':'Repetir ejemplo'}</button><p class="tutorial-hint">${exchange===5?'Intercambio completo. En la ronda 2, el rival actúa primero.':'Se resuelve: tú 1 → rival 1 → tú 2 → rival 2 → tú 3 → rival 3.'}</p></div><p class="tutorial-callout">El tablero puede cambiar antes de que llegue una carta: un bloqueo, una captura o un movimiento rival puede alterar o impedir esa acción. La carta igualmente se consume.</p>`;
  }
  function sceneMarkup(){
    if(step===0)return `<div class="tutorial-formation" aria-label="Ejemplo de fila Chess960: alfil, torre, caballo, reina, rey, alfil, caballo, torre">${['♗','♖','♘','♕','♔','♗','♘','♖'].map((piece,index)=>`<span class="${index%2?'is-dark':''}" aria-hidden="true">${piece}</span>`).join('')}</div><ul class="tutorial-facts"><li>Los alfiles empiezan en colores opuestos.</li><li>El rey comienza entre las dos torres.</li><li>Ambos bandos reciben la misma distribución.</li></ul><p class="tutorial-callout">Cada ronda: cinco cartas nuevas para elegir tres acciones. Tómate el tiempo que quieras.</p>`;
    if(step===1)return practice();
    if(step===2)return exchangeMarkup();
    if(step===3)return `<div class="tutorial-score-example"><section><span>TÚ</span><strong>8</strong><small>piezas en juego</small></section><span class="tutorial-score-vs">RONDA<br /><b>20/20</b></span><section><span>RIVAL</span><strong>6</strong><small>piezas en juego</small></section></div><p class="tutorial-example-result">Ganas: conservas dos piezas más.</p><p class="tutorial-callout">Se cuentan piezas, no puntos de material. Un peón, una reina y un rey cuentan como una pieza cada uno.</p><p class="tutorial-hint">La ronda incluye los planes completos de ambos bandos. Si te quedas sin movimientos, todavía puedes elegir Espera.</p>`;
    if(step===4)return `<div class="tutorial-king-rule"><span aria-hidden="true">♔</span><div><strong>Una pieza más de tu ejército</strong><p>Perderlo duele, pero todavía puedes ganar.</p></div></div><div class="tutorial-castle-path" aria-label="Enroque permitido aunque el rey cruce casillas atacadas"><span aria-hidden="true">♔</span><span class="attacked">×</span><span class="attacked">×</span><span aria-hidden="true">♔</span><span aria-hidden="true">♖</span></div><p class="tutorial-hint">Enroque: rey y torre sin mover, con los recorridos despejados. El rey termina en c o g; la torre, en d o f. Las casillas atacadas no lo impiden.</p>`;
    return `<div class="tutorial-recap"><span><b>5</b> cartas de movimiento</span><span><b>3</b> acciones por bando</span><span><b>20</b> rondas como máximo</span><span><b>∞</b> tiempo para decidir</span></div><fieldset class="tutorial-question"><legend>Última prueba: capturas al rey rival. ¿Ya ganaste?</legend><button type="button" data-tutorial-answer="no">No, la partida continúa</button><button type="button" data-tutorial-answer="yes">Sí, acaba la partida</button></fieldset><p class="tutorial-answer-feedback" role="status">${answered?'Exacto. Ganas eliminando todo el ejército o conservando más piezas al final.':''}</p>`;
  }
  function syncPractice(message=''){
    $('#tutorial-plan').innerHTML=queueMarkup();
    for(const button of dialog.querySelectorAll('[data-tutorial-card]')){const selected=queue.includes(button.dataset.tutorialCard);button.disabled=selected||queue.length===3;button.setAttribute('aria-pressed',String(selected));}
    $('[data-tutorial-wait]').disabled=queue.length===3;
    $('[data-tutorial-next]').disabled=queue.length!==3;
    $('.tutorial-live').textContent=message||(queue.length===3?'Plan completo. Puedes continuar o cambiar el orden.':'');
  }
  function render(focus=true){
    $('#tutorial-title').textContent=titles[step];$('#tutorial-description').textContent=descriptions[step];
    $('.tutorial-progress').innerHTML=titles.map((title,index)=>`<span class="${index<=step?'is-complete':''}" aria-label="${index+1}. ${title}${index===step?', actual':''}" ${index===step?'aria-current="step"':''}></span>`).join('');
    $('#tutorial-scene').innerHTML=sceneMarkup();$('.tutorial-live').textContent='';
    $('[data-tutorial-back]').disabled=step===0;$('[data-tutorial-next]').disabled=false;
    $('[data-tutorial-next]').textContent=step===titles.length-1?'Volver al menú':'Siguiente';
    $('.tutorial-step-count').textContent=`${step+1} / ${titles.length}`;
    if(step===1)syncPractice();
    $('.tutorial-body').scrollTop=0;if(focus)$('#tutorial-title').focus({preventScroll:true});
  }
  function open(trigger){
    opener=trigger??doc.activeElement;step=0;queue=[];revealed=false;exchange=-1;answered=false;
    if(!dialog.isConnected)doc.body.append(dialog);render(false);if(!dialog.open)dialog.showModal();$('#tutorial-title').focus();cue('menu1');
  }
  doc.addEventListener('click',event=>{const trigger=event.target.closest?.('[data-fct-tutorial],#tutorial-open');if(!trigger)return;event.preventDefault();open(trigger);});
  dialog.addEventListener('close',()=>{const target=opener?.isConnected?opener:doc.querySelector('[data-fct-tutorial],#tutorial-open');target?.focus({preventScroll:true});});
  dialog.addEventListener('cancel',()=>cue('menu1'));
  dialog.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button){if(event.target===dialog){const box=dialog.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)close();}return;}
    if(button.hasAttribute('data-tutorial-close')){close();return;}
    if(button.hasAttribute('data-tutorial-next')){if(step===titles.length-1){close();return;}if(step===1&&queue.length!==3)return;step++;cue('menu2');render();return;}
    if(button.hasAttribute('data-tutorial-back')){if(step){step--;cue('menu2');render();}return;}
    if(button.hasAttribute('data-tutorial-card')||button.hasAttribute('data-tutorial-wait')){
      const id=button.dataset.tutorialCard??'wait';if(queue.length>=3||id!=='wait'&&queue.includes(id))return;
      queue.push(id);cue('menu2');syncPractice(`${label(item(id))} añadida como acción ${queue.length}.`);
      if(queue.length===3)$('[data-tutorial-next]').focus();return;
    }
    if(button.hasAttribute('data-tutorial-remove')){queue.splice(Number(button.dataset.tutorialRemove),1);cue('menu2');syncPractice('Acción retirada. Puedes elegir otra carta.');$('[data-tutorial-wait]').focus();return;}
    if(button.hasAttribute('data-tutorial-up')||button.hasAttribute('data-tutorial-down')){
      const up=button.hasAttribute('data-tutorial-up'),index=Number(up?button.dataset.tutorialUp:button.dataset.tutorialDown),to=index+(up?-1:1);
      if(to<0||to>=queue.length)return;[queue[index],queue[to]]=[queue[to],queue[index]];cue('menu2');syncPractice('Orden actualizado.');dialog.querySelector(`[data-tutorial-remove="${to}"]`)?.focus();return;
    }
    if(button.hasAttribute('data-tutorial-reveal')){if(!revealed){revealed=true;exchange=-1;}else if(exchange<5)exchange++;else{revealed=false;exchange=-1;}cue('menu2');$('#tutorial-scene').innerHTML=exchangeMarkup();$('[data-tutorial-reveal]').focus();return;}
    if(button.hasAttribute('data-tutorial-answer')){answered=button.dataset.tutorialAnswer==='no';cue(answered?'menu4':'menu2');$('.tutorial-answer-feedback').textContent=answered?'Exacto. Ganas eliminando todo el ejército o conservando más piezas al final.':'Todavía no. El rey cuenta como una pieza: el resto de su ejército sigue jugando.';}
  });
  const api={open,close};installations.set(doc,api);return api;
}
