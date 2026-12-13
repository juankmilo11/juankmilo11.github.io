export const COINS=[{id:'c1',x:752,y:640},{id:'c2',x:400,y:600},{id:'c3',x:1120,y:535},{id:'c4',x:1190,y:990},{id:'c5',x:340,y:980}];
export const COMPANIONS={dog:{x:520,y:592},cat:{x:400,y:780}};
export const emptyProgress=()=>({coins:[],companions:false,cycled:false});
export function normalizeProgress(s={}){return {coins:[...new Set((s.coins||[]).filter(id=>COINS.some(c=>c.id===id)))],companions:s.companions===true,cycled:s.cycled===true};}
export function missions(progress,visited=[]){const p=normalizeProgress(progress);return [
 {id:'coins',title:'Pequeños tesoros',description:'Encuentra cinco monedas doradas en los caminos de Vacatá.',value:p.coins.length,total:5,done:p.coins.length===5,hint:'Las monedas brillan cerca de las vías. Camina sobre ellas para recogerlas.'},
 {id:'companions',title:'Una amistad de cuatro patas',description:'Acompaña a Miel, el perrito, hasta Luna, la gatita junto a la Biblioteca.',value:p.companions?1:0,total:1,done:p.companions,hint:'Acércate a Miel, al oeste de la plaza, y pulsa E. Camina despacio hasta Luna; Miel te seguirá por los caminos.'},
 {id:'cycled',title:'Una vuelta en dos ruedas',description:'Monta la bicicleta junto a la plaza y da tu primer paseo.',value:p.cycled?1:0,total:1,done:p.cycled,hint:'Acércate a la bicicleta y pulsa E o B para subir. B permite bajar.'},
 {id:'explore',title:'Buenos vecinos',description:'Conoce tres edificios distintos de la ciudad.',value:Math.min(3,visited.length??visited.size??0),total:3,done:(visited.length??visited.size??0)>=3,hint:'La Alcaldía, la Biblioteca y Bienestar son buenos lugares para empezar.'}
 ];}
export function drawCoin(ctx,c,time){const y=c.y+Math.sin(time*3+c.x)*2,scale=.55+Math.abs(Math.cos(time*2+c.x))*.45;ctx.fillStyle='#294b3f60';ctx.beginPath();ctx.ellipse(c.x,c.y+7,7,2,0,0,Math.PI*2);ctx.fill();ctx.save();ctx.translate(c.x,y);ctx.scale(scale,1);ctx.fillStyle='#7f6033';ctx.fillRect(-5,-6,10,12);ctx.fillStyle='#d8ac52';ctx.fillRect(-6,-4,12,8);ctx.fillStyle='#ffe5a0';ctx.fillRect(-4,-5,8,10);ctx.fillStyle='#d3a04e';ctx.fillRect(-1,-3,2,6);ctx.restore();if(Math.sin(time*4+c.x)>.8){ctx.fillStyle='#fff2bf';ctx.fillRect(c.x+7,y-8,3,1);ctx.fillRect(c.x+8,y-9,1,3);}}
