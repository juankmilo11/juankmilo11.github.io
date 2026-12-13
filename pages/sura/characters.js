import {pixelText,pixelTextWidth} from './pixel-art.js';
// Original sprites. Four-facing travel animation, no borrowed game assets.
export const palettes=['#4f94b1','#c66d6d','#9b7ac5','#d0ad55','#71a178'];
const looks=[
 {skin:'#d9a878',hair:'#362a2b',coat:'#568e9a',long:true,skirt:false},
 {skin:'#95684f',hair:'#241e25',coat:'#7f9b6c',long:false,beard:true},
 {skin:'#f0c59a',hair:'#8c593e',coat:'#ac788b',long:true,skirt:true},
 {skin:'#b98463',hair:'#40322a',coat:'#b39861',long:false,hat:true},
 {skin:'#bd8b6a',hair:'#252c31',coat:'#6886a6',long:true,skirt:false},
 {skin:'#e0b38b',hair:'#c0b5a0',coat:'#8f869d',long:false},
 {skin:'#76533f',hair:'#24252b',coat:'#a87465',long:true,skirt:true},
 {skin:'#ddba98',hair:'#8a837b',coat:'#497a77',long:false,skirt:true,glasses:true},
 {skin:'#8e624c',hair:'#20272a',coat:'#7b9566',long:true,skirt:false},
 {skin:'#b98463',hair:'#30272c',coat:'#568e9a',long:false},
 {skin:'#d4a080',hair:'#37272e',coat:'#e48ba9',long:true,skirt:false,feminine:true}
];
export const avatarLooks={male:9,female:10};
export function drawCharacter(ctx,p,time,{local=false,npc=false,moving=false,direction='down',label=true}={}){
 const index=Number.isInteger(p.look)?p.look:Math.abs((p.alias||'').split('').reduce((v,c)=>v+c.charCodeAt(0),p.palette||0))%looks.length;
 const style=looks[index%looks.length],x=Math.round(p.x),y=Math.round(p.y)+(npc?Math.round(Math.sin(time*1.7+index)*.6):0);
 const frame=moving?Math.floor(time*10)%4:0,swing=[0,2,0,-2][frame],shirt=npc||style.feminine?style.coat:palettes[p.palette]||palettes[0],out='#26363a';
 const r=(c,xx,yy,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x+xx,y+yy,w,h);};
 ctx.fillStyle='#10292c40';ctx.beginPath();ctx.ellipse(x,y+3,9,3,0,0,Math.PI*2);ctx.fill();
 const pants=style.feminine?['#334a66','#713e53','#594769','#72653b','#365b4d'][p.palette]||'#334a66':'#353e49';
 r(pants,-5,-9,4,11);r(pants,2,-9,4,11);r('#453b35',-6,1+swing,5,3);r('#453b35',2,1-swing,5,3);
 if(style.long){r(style.hair,-7,-28,14,13);r(style.hair,-8,-22,3,8);r(style.hair,5,-22,3,8);}
 // Tailored shoulders and waist instead of a square torso.
 r(out,-5,-22,10,2);r(out,-7,-20,14,10);r(shirt,-5,-21,10,3);r(shirt,-6,-18,12,9);r(shirt,-5,-10,10,4);
 r('#ffffff22',-4,-19,2,9);r('#172b3b2a',4,-18,2,11);
 if(style.skirt){r(shirt,-6,-9,12,4);r(shirt,-7,-5,14,3);r('#f0d5a42b',-4,-7,1,4);}
 else{r('#42535c',-5,-7,10,2);r('#c4a36d',0,-7,2,2);}
 r(shirt,-8,-19+swing,3,7);r(shirt,6,-19-swing,3,7);r(style.skin,-8,-12+swing,3,4);r(style.skin,6,-12-swing,3,4);
 // Contoured face, ears, bangs and multiple hair lengths / complexions.
 r(style.hair,-4,-33,8,2);r(style.hair,-6,-31,12,7);r(style.skin,-5,-28,10,7);r(style.skin,-3,-21,6,2);
 r(style.skin,-7,-26,2,4);r(style.skin,5,-26,2,4);r(style.hair,-5,-31,10,4);r(style.hair,-6,-28,3,3);
 if(direction==='up'){r(style.hair,-5,-28,10,9);if(style.long)r(style.hair,-4,-20,8,6);}
 else{const eyeY=-26,blink=npc&&Math.floor(time*2+index)%29===0;
  if(direction!=='right')r(out,-3,eyeY,1,blink?1:2);if(direction!=='left')r(out,3,eyeY,1,blink?1:2);
  r('#f4d0a433',-2,-24,3,1);if(style.beard)r(style.hair,-3,-22,7,2);else r('#b97865',0,-21,2,1);
 }
 if(style.long){r(style.hair,5,-29,2,9);r('#b6a077',5,-21,2,2);}
 if(style.feminine){
  r(style.hair,-7,-31,3,16);r(style.hair,5,-30,3,18);r('#71444f',-7,-28,1,10);
  r(shirt,-5,-20,10,5);r(shirt,-4,-15,8,7);r('#f4b3c8',-3,-19,2,6);
  r('#c4688d',4,-16,2,8);r('#7d485a',-7,-18,2,3);r('#f7dca8',6,-17,2,2);
  r('#e6a7bc',7,-29,4,3);r('#f4c9d4',8,-30,2,1);r('#ad6c73',1,-21,2,1);
 }
 if(style.glasses&&direction!=='up'){r('#d0d2bc',-4,-27,4,3);r('#d0d2bc',2,-27,4,3);r(out,0,-26,2,1);}
 if(index===8){r(style.hair,6,-31,4,8);r('#c9b478',6,-29,3,2);}
 if(style.hat){r('#c5af7c',-6,-34,11,4);r('#897448',-8,-30,15,2);}
 if(index===4){r('#e7d8b4',-5,-21,2,13);r('#e7d8b4',4,-21,2,13);}
 // Unique clothing and small material highlights make each silhouette readable.
 r('#ffffff24',-4,-30,3,1);r('#533e3538',4,-25,1,4);r('#fff2c733',-4,-20,2,1);
 if(index===0){r('#e1cb94',-5,-18,2,9);r('#c4ac77',4,-18,2,9);r('#b9a070',5,-12,6,7);r('#eee0b5',6,-11,4,5);}
 if(index===1){r('#d5dbc0',-6,-19,3,12);r('#d5dbc0',3,-19,3,12);r('#edf0d4',-5,-18,2,2);r('#71968a',3,-12,3,2);}
 if(index===2){r('#e2bf87',-3,-19,6,1);r('#e7c78d',0,-18,1,4);r('#4d5a54',6,-11,5,7);r('#cfb887',7,-10,3,1);}
 if(index===3){r('#6e7951',-5,-17,10,10);r('#a3ae71',-4,-16,8,2);r('#d5c699',-3,-12,6,3);}
 if(index===4){r('#947e9f',-5,-20,4,11);r('#c4afbf',-4,-20,2,6);r('#dfc98b',5,-12,5,6);}
 if(index===5){r('#c8bc91',-3,-19,6,1);r('#536d75',-5,-17,10,10);r('#cbbb8f',0,-17,1,9);r('#d4c58a',3,-16,1,4);}
 if(index===6){r('#ead5b0',-4,-19,8,2);r('#a84f51',-5,-14,3,5);r('#eac397',5,-11,4,4);}
 if(index===7){r('#c9b289',-5,-19,10,2);r('#bca276',3,-17,2,7);}
 if(index===8){r('#e5b46b',-5,-20,10,3);r('#b2804e',-3,-17,2,9);r('#ebd09b',5,-14,3,4);}
 if(index===9){r('#2c5865',-6,-20,12,3);r('#b5c8ad',-3,-20,6,2);r('#dfbd76',-4,-18,3,11);r('#efd99f',-4,-18,3,2);r('#315362',-6,-14,2,7);r('#b8a16b',5,-13,5,8);r('#ddc18b',5,-13,5,2);r('#60766e',-5,-6,10,2);r('#bcb48c',-5,1+swing,4,1);}
 if(index===10){r('#f4c7d5',-4,-20,8,1);r('#a86183',1,-17,1,9);r('#e5c18b',-6,-15,2,8);r('#9d8064',5,-10,5,7);r('#e1bd92',5,-10,5,2);r('#bc6d91',-6,-6,12,2);r('#e5bfad',-4,1+swing,3,1);if(direction==='up')r('#ae7894',-3,-22,6,3);}
 if(local){const yy=y-42+(moving?0:Math.sin(time*2)*.7);ctx.fillStyle='#164d3d';ctx.beginPath();ctx.moveTo(x,yy-7);ctx.lineTo(x+5,yy);ctx.lineTo(x,yy+7);ctx.lineTo(x-5,yy);ctx.closePath();ctx.fill();ctx.fillStyle='#81e0a1';ctx.beginPath();ctx.moveTo(x,yy-6);ctx.lineTo(x,yy);ctx.lineTo(x-4,yy);ctx.closePath();ctx.fill();ctx.fillStyle='#39bd79';ctx.beginPath();ctx.moveTo(x,yy-6);ctx.lineTo(x+4,yy);ctx.lineTo(x,yy);ctx.closePath();ctx.fill();ctx.fillStyle='#26885d';ctx.beginPath();ctx.moveTo(x-4,yy);ctx.lineTo(x,yy+6);ctx.lineTo(x,yy);ctx.closePath();ctx.fill();ctx.fillStyle='#b3f0b6';ctx.fillRect(x-1,yy-4,1,2);}
 if(label&&p.alias){const w=pixelTextWidth(p.alias)+8;r('#132e30ee',-Math.floor(w/2),-49,w,12);r('#b6b58a99',-Math.floor(w/2),-49,w,1);pixelText(ctx,p.alias,x,y-46,{align:'center',color:local?'#ffe6a3':'#f5edcc'});}
}
const lightMasks=new Map();
export function drawCharacterLight(ctx,p,strength,overlay=false){
 const key=p.look??0;if(!lightMasks.has(key)){const c=document.createElement('canvas');c.width=36;c.height=48;const g=c.getContext('2d');drawCharacter(g,{x:18,y:42,look:key,palette:p.palette},1,{npc:true,label:false});g.globalCompositeOperation='source-in';g.fillStyle='#fff0a1';g.fillRect(0,0,36,48);lightMasks.set(key,c);}
 const mask=lightMasks.get(key),x=Math.round(p.x)-18,y=Math.round(p.y)-42;ctx.save();ctx.globalAlpha=strength*(overlay?.28:.9);
 if(overlay)ctx.drawImage(mask,x,y);else{for(const [dx,dy]of[[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[1,-1],[-1,1],[1,1]])ctx.drawImage(mask,x+dx,y+dy);ctx.strokeStyle='#fff2b0';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(p.x,p.y+4,13,5,0,0,Math.PI*2);ctx.stroke();}ctx.restore();
}
export const hosts={town:{look:0,name:'Alma',role:'Guía de Vacatá',line:'Bienvenido. No necesitas aprenderte el sistema entero: vamos a encontrar tu siguiente paso.',palette:0},pharmacy:{look:1,name:'Tomás',role:'Orientador de medicamentos',line:'Una entrega pendiente merece seguimiento. Empecemos por ordenar lo que necesitas.',palette:4},insurance:{look:2,name:'Luz Biviana',role:'Asesora de seguros',line:'Elegir empieza por entender. Revisemos juntos las opciones y sus condiciones.',palette:3},university:{look:4,name:'Elena',role:'Historia y sociedad',line:'Cada radicado cuenta una historia. Te ayudaré a preparar la tuya con claridad.',palette:2},clinic:{look:6,name:'Sol',role:'Orientadora de atención',line:'Aquí puedes preparar una cita o teleconsulta.',palette:1},library:{look:5,name:'Ariel',role:'Orientador de información',line:'En esta biblioteca guardamos caminos hacia fuentes oficiales, no rumores.',palette:2},gym:{look:3,name:'Leo',role:'Guía de bienestar',line:'Elige una meta de bienestar que puedas mantener.',palette:4},home:{name:'Tu bitácora',role:'Tu espacio privado',line:'Aquí puedes gestionar tu cuenta, tus gestiones y tu presencia en la ciudad.',palette:0},park:{look:8,name:'Sara',role:'Un momento para compartir',line:'No estás solo en esta ciudad. Decide si quieres compartir tu alias y avatar.',palette:4},bank:{look:7,name:'Nora',role:'Guía de solidaridad',line:'La confianza se construye verificando. Conoce cómo ayudar con cuidado.',palette:3}};
