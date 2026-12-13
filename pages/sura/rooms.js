import {drawHomeRoom,homeBlocked} from './home-room.js';
import {artTools} from './pixel-art.js';
export const ROOM={width:640,height:480,npc:{x:320,y:208},spawn:{x:320,y:390}};
export function roomBlocked(x,y,id){if(id==='home')return homeBlocked(x,y);return x<67||x>573||y<235||y>426||(x<196&&y>246&&y<356)||(x>444&&y>246&&y<356);}
const palettes={town:['#4a6c6e','#b9b79b','#d8cfac','#496e77'],pharmacy:['#527b63','#aaa987','#cccdab','#496e59'],insurance:['#344f6a','#929c9c','#d7c8a5','#3e5d7a'],university:['#795f4d','#b19a79','#dec49a','#794f47'],clinic:['#759d96','#b9c3ae','#e2e4c9','#76a69b'],library:['#5c4e61','#917e65','#d7bd8f','#694e60'],gym:['#55704e','#a99870','#cdbc8d','#59784d'],home:['#8e7465','#aa8f70','#e2c6a1','#a6777f'],bank:['#375b50','#939b83','#d6cca3','#42695b']};
export function drawRoom(b){if(b.id==='home')return drawHomeRoom();
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;const g=canvas.getContext('2d'),{r,poly,frame,book,plant,lamp}=artTools(g),[wall,floor,ivory,accent]=palettes[b.id]||palettes.town;
 r('#0b2029',0,0,640,480);r('#061b2390',43,67,565,381);r('#263f37',37,47,566,394);
 poly('#52634d',[[38,48],[602,48],[583,138],[57,138]]);r(wall,53,57,534,71);r('#ffffff13',58,61,524,4);
 // Recessed cornices, stone corner pillars and wall panels.
 r('#d2c397',51,58,538,3);r('#2b4036',50,126,540,9);r(ivory,57,133,526,4);r('#172f3266',57,137,526,5);
 for(const x of[58,198,431,570]){r('#142e3244',x+3,65,10,68);r(ivory,x,64,7,68);r('#ffffff30',x,65,2,66);r('#b6a67d',x-3,62,13,4);r('#b6a67d',x-3,128,13,5);}
 r(floor,58,141,524,284);
 g.save();g.beginPath();g.rect(58,141,524,284);g.clip();const wood=['library','gym','home','university'].includes(b.id);
 if(wood){for(let y=143;y<426;y+=14){r('#4b41353b',58,y,524,1);r('#e9d4ac18',59,y+1,522,1);for(let x=62+(Math.floor(y/14)%2)*32;x<580;x+=64){r('#55473355',x,y+2,1,11);r('#e2c59418',x+10,y+7,31,1);r('#56442e55',x+4,y+4,2,1);}}}
 else{for(let y=143;y<425;y+=23)for(let x=59;x<582;x+=28){r('#172e2d29',x,y,27,22);r(floor,x+1,y+1,25,20);r('#fff9d625',x+1,y+1,24,1);if((x+y)%4===0)r('#fff7d018',x+12,y+7,2,2);}}
 const depth=g.createLinearGradient(58,141,582,425);depth.addColorStop(0,'#fff0c221');depth.addColorStop(.45,'#ffffff00');depth.addColorStop(1,'#17323e28');g.fillStyle=depth;g.fillRect(58,141,524,284);for(const x of [58,574])r('#183b3d44',x,141,8,284);
 // Window light lands on the floor, beneath furniture and people.
 for(const x of[102,482]){poly('#f9edb511',[[x,130],[x+40,130],[x+110,290],[x+25,290]]);poly('#fff4bd0c',[[x+4,130],[x+16,130],[x+74,290],[x+47,290]]);}
 g.restore();const window=(x)=>{frame(x,76,54,47,'#254038',ivory);r('#426766',x+5,81,44,33);r('#87aea0',x+7,83,40,14);r('#b8d1ac',x+7,85,15,9);r('#437a68',x+7,103,40,11);r(ivory,x+25,81,3,34);r(ivory,x+5,98,44,3);r('#f8e5b833',x+10,83,3,30);r('#1d38394d',x+3,119,50,3);};window(101);window(484);
 // Framed service emblem and woven banner.
 r('#142f3344',254,75,135,46);frame(251,72,138,44,'#aa9668',accent);r('#d7c68f',257,76,126,1);for(const dx of[-43,-25,25,43])poly('#e7d49a66',[[320+dx,87],[324+dx,93],[320+dx,99],[316+dx,93]]);
 if(['town','pharmacy','clinic'].includes(b.id)){r('#e9dfb5',316,82,8,23);r('#e9dfb5',309,89,22,8);}else{r('#e8d8a5',308,84,24,18);r(accent,319,85,2,16);r('#bca16c',311,89,5,1);r('#bca16c',324,89,5,1);r('#bca16c',311,94,5,1);r('#bca16c',324,94,5,1);}
 lamp(222,95);lamp(417,95);
 // Hand-woven central runner: clear route to the service counter.
 poly('#5c5a3c',[[258,234],[382,234],[395,418],[245,418]]);poly(ivory,[[261,235],[379,235],[391,416],[249,416]]);poly(accent,[[265,237],[375,237],[386,411],[254,411]]);
 for(let y=246;y<410;y+=16){r('#eee2ad66',267-(y-240)*.04,y,3,7);r('#eee2ad66',370+(y-240)*.04,y,3,7);}for(let y=270;y<402;y+=43)poly('#d7c58c33',[[320,y-11],[333,y],[320,y+11],[307,y]]);
 const shelf=(x,y,w=108,rows=3,medicine=false)=>{poly('#4e5946',[[x+w,y+2],[x+w+5,y+7],[x+w+5,y+rows*23+9],[x+w,y+rows*23+5]]);r('#152e3255',x+5,y+7,w,rows*23+8);frame(x,y,w,rows*23+5,'#443f32','#8f754d');for(let row=0;row<rows;row++){r('#413d30',x+5,y+5+row*23,w-10,18);if(medicine){for(let i=0;i<5;i++){if((row+i)%5===0)continue;const xx=x+10+i*(w-24)/5,yy=y+7+row*23,colors=['#a8c7b1','#d6bd99','#a7bbc8','#c4b3c7'];if((row+i)%3===0){r(colors[(i+row)%4],xx,yy+3,10,11);r('#eee5ca',xx+1,yy+6,8,3);r('#809788',xx+3,yy+10,4,2);}else{const hh=9+(i%2)*4;r(colors[(i+row)%4],xx,yy+16-hh,6,hh);r('#e4ce9d',xx+1,yy+13-hh,4,3);r('#f0edcf',xx,yy+17-hh,6,3);}}}else for(let i=0;i<Math.floor((w-12)/9);i++)book(x+6+i*9,y+7+row*23,['#6f8d88','#b98c68','#a7a876','#8b7794','#b5a178'][i%5],6,13+(i%3));r('#d1ad75',x+2,y+21+row*23,w-4,3);}};
 const table=(x,y,w=90)=>{poly('#293c3355',[[x+6,y+9],[x+w+8,y+9],[x+w+12,y+43],[x+9,y+43]]);poly('#4b503b',[[x+w,y],[x+w+5,y+5],[x+w+5,y+30],[x+w,y+25]]);r('#534c35',x+5,y+12,6,34);r('#534c35',x+w-11,y+12,6,34);r('#715a3a',x,y,w,20);r('#c6a370',x-3,y-3,w+6,17);r('#ead1a0',x-3,y-3,w+6,2);r('#715c3d',x,y+14,w,3);};
 const chair=(x,y)=>{r('#444c37',x+3,y+10,4,29);r('#444c37',x+23,y+10,4,29);frame(x,y,31,21,'#5b5038',accent);r(ivory,x+1,y+1,29,2);r('#b09561',x-2,y+22,35,8);r('#4a4834',x,y+30,31,3);};
 const ledger=(x,y)=>{poly('#24372f55',[[x,y+2],[x+29,y+2],[x+32,y+17],[x+3,y+17]]);r('#eee0b3',x,y,28,15);r('#a98d60',x+13,y,2,15);for(let j=3;j<13;j+=4){r('#8a957c',x+3,y+j,8,1);r('#8a957c',x+17,y+j,7,1);}};
 const painting=(x,y,w=70)=>{frame(x,y,w,43,'#b09a66','#203d3c');r('#658a84',x+5,y+5,w-10,30);poly('#809763',[[x+5,y+35],[x+25,y+15],[x+40,y+32],[x+w-5,y+22],[x+w-5,y+35]]);r('#e6ce93',x+w-20,y+10,6,6);};
 // Every room has its own silhouette of furnishings and material palette.
 if(b.id==='town'){
  shelf(76,148,122,3);shelf(442,148,122,3);for(let x=83;x<187;x+=23){r('#c6b990',x,153,16,12);r('#577579',x+5,157,6,2);}table(82,291,101);ledger(99,290);r('#aa7054',162,286,8,16);chair(451,293);chair(510,293);painting(84,242,95);frame(473,242,77,28,'#897c50','#d9cda4');r('#d9bc6d',480,248,63,6);r('#567f98',480,254,63,3);r('#b77b65',480,257,63,3);
 }else if(b.id==='pharmacy'){
  shelf(75,146,124,3,true);shelf(440,146,124,3,true);shelf(81,277,105,3,true);shelf(454,277,105,3,true);for(const x of[89,472]){r('#746644',x,249,76,3);for(let i=0;i<5;i++){r('#6c8551',x+7+i*12,254,4,12);r('#93aa64',x+4+i*12,262,10,4);}}
 }else if(b.id==='insurance'){
  painting(78,148,119);painting(443,148,119);table(82,291,101);ledger(103,289);r('#b59a62',159,279,4,22);r('#e9cd8e',151,278,21,4);for(const x of[453,507]){frame(x,285,45,45,'#293e40','#54768b');r('#8b9da0',x+4,289,37,3);r('#2b4146',x+4,325,37,10);}plant(107,258,.8);plant(531,258,.8);shelf(446,195,110,1);
 }else if(b.id==='university'){
  shelf(77,146,120,3);shelf(443,146,120,3);shelf(82,279,104,3);table(451,291,104);ledger(465,290);book(519,288,'#8f6971',12,17);frame(84,242,95,25,'#a78c5e','#d8cc9f');r('#8a9678',93,249,76,2);r('#8a9678',93,256,52,2);r('#c0a66b',516,258,3,18);r('#c0a66b',502,260,30,2);poly('#bcb18a',[[501,264],[509,273],[493,273]]);poly('#bcb18a',[[531,264],[539,273],[523,273]]);
 }else if(b.id==='clinic'){
  for(const x of[80,448]){frame(x,149,112,64,'#68867a','#d9dfc7');r('#89ad9b',x+4,153,104,22);r('#6f8e84',x+53,153,2,57);r('#8f9b84',x+43,182,3,9);r('#8f9b84',x+67,182,3,9);}frame(80,282,108,62,'#6c8376','#dce2c9');r('#94bdb0',102,287,80,43);r('#f0ebce',85,286,27,40);r('#a8c0a3',84,335,100,3);r('#6c9e91',78,251,113,3);for(let x=80;x<190;x+=10)r('#8db1a3',x,255,6,18);frame(455,284,103,58,'#678679','#d7ddc3');r('#466e67',466,293,35,25);r('#8fbaa8',469,296,29,18);r('#dfe5bc',479,302,9,2);r('#dfe5bc',482,298,2,10);r('#9eae98',511,291,38,5);r('#9eae98',511,304,38,5);r('#6d9789',520,319,15,4);
 }else if(b.id==='library'){
  shelf(77,146,122,3);shelf(441,146,122,3);shelf(79,276,110,3);shelf(451,276,110,3);for(let y=148;y<222;y+=13){r('#c7a472',177,y,3,10);r('#c7a472',191,y,3,10);r('#e1bd86',178,y+8,14,2);}painting(92,242,83);lamp(524,257);r('#9b8355',138,255,3,20);r('#658e88',129,245,22,20);r('#b5c394',135,248,6,8);r('#d3b676',126,266,28,3);
 }else if(b.id==='gym'){
  for(const x of[84,452]){frame(x,152,106,65,'#546c4d','#a2b28a');r('#527c68',x+6,157,94,49);for(let i=0;i<4;i++){r('#2d4c47',x+13+i*22,168,3,29);r('#7d9290',x+7+i*22,166,15,6);r('#7d9290',x+7+i*22,192,15,6);}}frame(82,286,105,57,'#667b4f','#b1bd8c');r('#6f9779',88,291,93,46);r('#8baa81',93,294,4,39);r('#8baa81',172,294,4,39);r('#d1bf8d',111,305,46,4);r('#5b7456',126,299,16,16);for(let i=0;i<3;i++){r(['#a28b65','#927a86','#739b8c'][i],457,287+i*17,99,12);r('#d1c097',461,289+i*17,3,8);}plant(117,260,.9);plant(526,260,.9);
 }else if(b.id==='home'){
  painting(82,151,114);shelf(444,147,117,3);frame(80,282,109,65,'#725b46','#ccad88');r('#ddbec0',86,285,96,54);r('#ecd8b6',87,285,28,47);r('#b98c99',116,289,62,45);r('#ddb3b7',121,289,5,45);r('#604b3b',80,338,109,8);table(453,291,103);ledger(466,289);r('#b18755',534,282,4,16);r('#e5cd95',524,278,24,7);plant(111,260,.9);painting(466,244,78);
 }else if(b.id==='bank'){
  for(const x of[81,445]){frame(x,147,114,75,'#526251','#899581');for(let yy=155;yy<214;yy+=16)for(let xx=x+7;xx<x+106;xx+=25){frame(xx,yy,22,13,'#4d6356','#a6ad8b');r('#d8c794',xx+9,yy+5,5,2);}}frame(82,279,106,69,'#30483d','#8c9984');frame(91,285,88,55,'#c0b48a','#4a665a');r('#d3c08b',132,297,4,29);r('#d3c08b',120,308,28,4);r('#7a937a',123,301,22,19);table(453,291,103);ledger(466,289);for(let i=0;i<4;i++){r('#9d854d',516+i*8,294-i*3,7,10+i*3);r('#e4c77d',516+i*8,293-i*3,7,2);}plant(126,260,.8);
 }
 paintRoomCounter(g,b);
 // Low cutaway foreground wall frames the doorway without obscuring the player.
 r('#2a443b',44,418,245,16);r('#2a443b',352,418,245,16);r(ivory,44,417,245,3);r(ivory,352,417,245,3);r('#152e31',48,433,240,5);r('#152e31',353,433,240,5);r('#1a3436',290,422,61,26);r('#b9aa7e',291,424,59,4);r('#d9ca9f',301,433,39,3);r('#b1a27a',305,439,31,2);
 return canvas;
}
export function drawRoomAtmosphere(ctx,b,time){
 ctx.save();ctx.fillStyle=b.id==='clinic'?'#d6efe12b':'#f6dba92b';for(let i=0;i<6;i++){const x=108+i*72+Math.sin(time*.45+i)*5,y=148+(i*37+time*5)%115;ctx.fillRect(Math.round(x),Math.round(y),1,1);}ctx.restore();
}

export function paintRoomCounter(g,b){if(b.id==='home')return;const {r,poly}=artTools(g),accent=(palettes[b.id]||palettes.town)[3];
 poly('#192f3055',[[214,196],[429,196],[438,237],[220,237]]);r('#4c4934',214,195,212,36);r('#9d8156',215,198,209,29);for(let x=221;x<423;x+=25){r('#6e5e40',x,204,1,21);r('#d6b579',x+2,202,18,2);}r(accent,222,209,195,13);r('#d3b679',222,207,195,2);r('#d3b679',222,222,195,2);r('#cbb17b',209,187,222,12);r('#eee0b3',211,185,218,3);r('#665b3d',211,197,218,3);r('#eee0b3',239,171,28,15);r('#a98d60',252,171,2,15);for(let j=174;j<185;j+=4){r('#8a957c',242,j,8,1);r('#8a957c',256,j,7,1);}if(b.id==='pharmacy'){r('#263d3344',378,185,27,3);r('#879d82',380,179,22,7);r('#c4cfac',378,177,26,3);poly('#77866d',[[389,178],[395,162],[398,164],[394,179]]);r('#c7c9a1',395,164,1,6);}else{r('#86714b',395,177,17,8);r('#efdcb0',397,175,13,3);}
}
export function drawRoomCounter(b){const c=document.createElement('canvas');c.width=640;c.height=480;paintRoomCounter(c.getContext('2d'),b);return c;}
