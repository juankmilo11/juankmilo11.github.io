import './fct-tutorial.css';
const installed=new WeakMap();
export function installFctTutorial(root=document){
 const doc=root.ownerDocument??root;if(installed.has(doc))return installed.get(doc);
 const modal=doc.createElement('dialog');modal.id='fct-tutorial';modal.className='fct-tutorial compact-tutorial';modal.setAttribute('aria-labelledby','tutorial-title');
 modal.innerHTML=`<header class="tutorial-header"><h2 id="tutorial-title" tabindex="-1">Cómo jugar</h2><button data-close aria-label="Cerrar tutorial">×</button></header><section class="tutorial-body"><p><strong>Elige una pieza → mueve o ataca → confirma el plan.</strong></p><ul><li><b>2 acciones:</b> mueve dos veces o combina movimiento y ataque. Sin reloj.</li><li><b>Ataque:</b> no te desplazas. También puedes capturar aliados al mover. Las piezas especiales atacan una vez por partida; los peones pueden repetir.</li><li><b>Recorrido:</b> alfil, torre y reina pueden intentar avanzar más allá de otras piezas. Si un bloqueo sobrevive, lo capturan y se detienen allí, aunque sea aliado.</li><li><b>Peón:</b> puedes intentar la diagonal. Sin captura al ejecutar, no se mueve.</li><li><b>Prioridad:</b> tú empiezas la ronda 1; la IA la 2. Se alternan.</li><li><b>Victoria:</b> elimina al rival o conserva más piezas tras 20 rondas. El rey cuenta una.</li></ul></section><footer class="tutorial-footer"><button data-close>Entendido</button></footer>`;
 doc.body.append(modal);let opener;
 function open(trigger){opener=trigger??doc.activeElement;if(!modal.open)modal.showModal();modal.querySelector('h2').focus();}
 modal.addEventListener('click',e=>{if(e.target.closest('[data-close]'))modal.close();});
 modal.addEventListener('close',()=>opener?.isConnected&&opener.focus({preventScroll:true}));
 doc.addEventListener('click',e=>{const trigger=e.target.closest('[data-fct-tutorial],#tutorial-open');if(trigger){e.preventDefault();open(trigger);}});
 const api={open,close:()=>modal.close()};installed.set(doc,api);return api;
}
