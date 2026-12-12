// Original 16 x 24 sprites. Four-facing travel animation, no borrowed game assets.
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
 {skin:'#b98463',hair:'#30272c',coat:'#568e9a',long:true,skirt:false}
];
export const avatarLooks={male:9,female:10};
export function drawCharacter(ctx,p,time,{local=false,npc=false,moving=false,direction='down',label=true}={}){
 const index=Number.isInteger(p.look)?p.look:Math.abs((p.alias||'').split('').reduce((v,c)=>v+c.charCodeAt(0),p.palette||0))%looks.length;
 const style=looks[index%looks.length],x=Math.round(p.x),y=Math.round(p.y)+(npc?Math.round(Math.sin(time*1.7+index)*.6):0);
 const frame=moving?Math.floor(time*9)%4:0,swing=[0,2,0,-2][frame],shirt=npc?style.coat:palettes[p.palette]||palettes[0],out='#26363a';
 const r=(c,xx,yy,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x+xx,y+yy,w,h);};
 ctx.fillStyle='#10292c40';ctx.beginPath();ctx.ellipse(x,y+3,9,3,0,0,Math.PI*2);ctx.fill();
 r('#353e49',-5,-9,4,11);r('#353e49',2,-9,4,11);r('#453b35',-6,1+swing,5,3);r('#453b35',2,1-swing,5,3);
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
 if(style.glasses&&direction!=='up'){r('#d0d2bc',-4,-27,4,3);r('#d0d2bc',2,-27,4,3);r(out,0,-26,2,1);}
 if(index===8){r(style.hair,6,-31,4,8);r('#c9b478',6,-29,3,2);}
 if(style.hat){r('#c5af7c',-6,-34,11,4);r('#897448',-8,-30,15,2);}
 if(index===4){r('#e7d8b4',-5,-21,2,13);r('#e7d8b4',4,-21,2,13);}
 if(local){r('#e6c67b',-3,-36,7,2);r('#fff0b1',-1,-37,3,1);}
 if(label&&p.alias){ctx.font='bold 10px monospace';ctx.textAlign='center';const w=ctx.measureText(p.alias).width+10;r('#102b32d9',-w/2,-52,w,14);ctx.fillStyle=local?'#ffe6a3':'#e3eaca';ctx.fillText(p.alias,x,y-42);}
}
export const hosts={town:{look:0,name:'Alma',role:'Guía de trámites',line:'Bienvenido. No necesitas aprenderte el sistema entero: vamos a encontrar tu siguiente paso.',palette:0},pharmacy:{look:1,name:'Tomás',role:'Orientador de medicamentos',line:'Una entrega pendiente merece seguimiento. Empecemos por ordenar lo que necesitas.',palette:4},insurance:{look:2,name:'Luz Biviana',role:'Asesora de seguros',line:'Elegir empieza por entender. Revisemos juntos las opciones y sus condiciones.',palette:3},university:{look:4,name:'Elena',role:'Orientadora de derechos',line:'Cada radicado cuenta una historia. Te ayudaré a preparar la tuya con claridad.',palette:2},clinic:{look:6,name:'Sol',role:'Orientadora de atención',line:'Aquí puedes preparar una cita o teleconsulta.',palette:1},library:{look:5,name:'Ariel',role:'Orientador de información',line:'En esta biblioteca guardamos caminos hacia fuentes oficiales, no rumores.',palette:2},gym:{look:3,name:'Leo',role:'Guía de bienestar',line:'Elige una meta de bienestar que puedas mantener.',palette:4},home:{name:'Tu bitácora',role:'Tu espacio privado',line:'Aquí puedes gestionar tu cuenta, tus gestiones y tu presencia en la ciudad.',palette:0},park:{look:8,name:'Sara',role:'Plaza de los encuentros',line:'No estás solo en esta ciudad. Decide si quieres compartir tu alias y avatar.',palette:4},bank:{look:7,name:'Nora',role:'Guía de solidaridad',line:'La confianza se construye verificando. Conoce cómo ayudar con cuidado.',palette:3}};
