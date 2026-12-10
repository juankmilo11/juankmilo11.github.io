import './fct-tutorial.css';
const installed=new WeakMap();
export function installFctTutorial(root=document){
 const doc=root.ownerDocument??root;if(installed.has(doc))return installed.get(doc);
 const modal=doc.createElement('dialog');modal.id='fct-tutorial';modal.className='fct-tutorial';modal.setAttribute('aria-labelledby','tutorial-title');doc.body.append(modal);
 let step=0,queue=[],opener;
 const titles=['Dos acciones libres','Practica tu plan','Ataca con cuidado','Revela y sobrevive'];
 function render(){
  const content=[
   '<p>El tablero comienza con una formación Chess960 compartida. Tienes dos acciones por ronda, sin límite de tiempo. Puedes mover dos piezas, mover la misma dos veces o combinar movimiento y ataque, en cualquier orden.</p><p>El rey puede enrocar bajo jaque. Capturarlo no termina la partida.</p>',
   `<p>Prueba dos acciones y confirma su orden. Esperar puede repetirse; hay un máximo de un ataque por ronda.</p><div class="tutorial-hand"><button data-demo="move">Mover una pieza</button><button data-demo="attack" ${queue.includes('attack')?'disabled':''}>Atacar sin moverse</button><button data-demo="pass">Esperar</button></div><ol class="tutorial-plan">${Array.from({length:2},(_,i)=>`<li class="tutorial-slot">${i+1}. ${queue[i]?{move:'Mover',attack:'Atacar',pass:'Esperar'}[queue[i]]:'Elige una acción'}</li>`).join('')}</ol><button data-swap ${queue.length<2?'disabled':''}>Invertir orden</button> <button data-clear>Limpiar</button>`,
   '<p>Un ataque no mueve la pieza. Elimina a todas las piezas que alcanza, incluidas tus aliadas. La zona naranja y el recuento se muestran antes de confirmar.</p><ul><li>Peón: solo sus dos diagonales.</li><li>Caballo: sus ocho saltos. Rey: casillas vecinas.</li><li>Torre, alfil y reina: hasta la primera pieza de cada dirección. No atraviesan víctimas.</li></ul><p>Los movimientos conservan las capturas normales: el peón solo se desplaza en diagonal si hay captura posible.</p>',
   '<p>Los dos planes se revelan juntos y se ejecutan alternando cuatro acciones. La iniciativa cambia cada ronda. Puedes revisar lo ocurrido después.</p><p>Ganas eliminando todo el ejército rival o conservando más piezas tras 20 rondas completas. Cada pieza cuenta una; cantidades iguales empatan.</p>'
  ][step];
  modal.innerHTML=`<header class="tutorial-header"><h2 id="tutorial-title" tabindex="-1">${titles[step]}</h2><button data-close aria-label="Cerrar tutorial">×</button></header><section class="tutorial-body">${content}</section><footer class="tutorial-footer"><button data-back ${!step?'disabled':''}>Anterior</button><span>${step+1} / 4</span><button data-next ${step===1&&queue.length!==2?'disabled':''}>${step===3?'Terminar':'Siguiente'}</button></footer>`;
 }
 function open(trigger){opener=trigger??doc.activeElement;step=0;queue=[];render();if(!modal.open)modal.showModal();modal.querySelector('h2').focus();}
 modal.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-close')){modal.close();return;}if(b.hasAttribute('data-demo')){if(queue.length<2){queue.push(b.dataset.demo);render();}return;}if(b.hasAttribute('data-swap'))queue.reverse();if(b.hasAttribute('data-clear'))queue=[];if(b.hasAttribute('data-back'))step--;if(b.hasAttribute('data-next')){if(step===3){modal.close();return;}if(step===1&&queue.length!==2)return;step++;}render();});
 modal.addEventListener('close',()=>opener?.isConnected&&opener.focus({preventScroll:true}));
 doc.addEventListener('click',e=>{const button=e.target.closest('[data-fct-tutorial],#tutorial-open');if(button){e.preventDefault();open(button);}});
 const api={open,close:()=>modal.close()};installed.set(doc,api);return api;
}
