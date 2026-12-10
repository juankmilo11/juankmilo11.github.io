export const ROOM={width:640,height:480,npc:{x:320,y:208},spawn:{x:320,y:390}};
export function roomBlocked(x,y){return x<67||x>573||y<235||y>426||(x<196&&y>278&&y<356)||(x>444&&y>278&&y<356);}
export function drawRoom(b){
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;const g=canvas.getContext('2d'),r=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 r('#0b1e29',0,0,640,480);r('#284341',40,47,560,391);r('#142b32',47,54,546,377);r('#9f956a',58,116,524,309);
 for(let y=121;y<421;y+=20)for(let x=62;x<578;x+=24){r((x+y)%48?'#a89f77':'#b2a77c',x,y,23,19);r('#7d805d',x,y+18,23,1);}r('#637466',58,68,524,64);r('#8a9b7f',66,76,508,40);r('#293c3b',58,128,524,9);r('#c3bc8a',60,133,520,3);
 // Brass-edged carpet leads from the entrance to the service desk.
 r('#4e7776',253,234,134,190);r('#d0ba79',258,238,124,180);r('#426866',262,242,116,172);for(let y=247;y<412;y+=18){r('#7e9b83',268,y,5,8);r('#7e9b83',367,y,5,8);}r('#9bb19a',298,322,44,5);r('#9bb19a',317,303,5,44);
 // Service counter, books, bottles and ledger.
 r('#3b463d',155,201,330,33);r('#78633f',150,197,340,27);r('#c1a568',150,192,340,12);r('#d7c18c',154,191,332,3);for(let x=160;x<480;x+=26)r('#6a5739',x,207,2,16);
 for(const x of [82,476]){r('#3f4b3d',x,151,82,34);r('#866c46',x,146,82,37);r('#b39158',x-3,141,88,8);for(let i=0;i<7;i++)r(['#4b6c77','#a47059','#a4a078','#6a875d'][i%4],x+5+i*10,150,7,21);r('#c6b282',x-3,175,88,5);}
 r('#ede0b0',190,179,28,15);r('#6d7560',194,182,19,2);r('#6d7560',194,186,14,2);r('#527984',425,177,9,15);r('#bdcdb2',427,173,5,5);
 for(const x of [100,530]){r('#63573f',x,291,28,42);r('#aa8d54',x-4,286,36,10);r('#9a7f50',x+2,279,23,9);r('#5e824f',x+5,275,16,7);r('#6c9b5f',x,263,24,14);r('#99b675',x+8,253,12,15);}
 // Unique room emblem and furniture distinguish services.
 g.fillStyle='#243c3a';g.fillRect(279,73,82,43);g.strokeStyle='#c9b374';g.lineWidth=3;g.strokeRect(280,74,80,41);g.font='bold 25px monospace';g.textAlign='center';g.fillStyle='#ebd49a';g.fillText(b.icon,320,103);
 for(const x of [181,433]){r('#6d573a',x,304,31,34);r('#b39253',x-3,300,37,12);r('#70593b',x+3,311,5,33);r('#70593b',x+24,311,5,33);}
 // Distinct room props use the same blocked side areas, keeping navigation predictable.
 if(['library','university'].includes(b.id)){for(const x of [80,490])for(let row=0;row<3;row++){r('#6f593d',x,252+row*26,70,24);for(let i=0;i<7;i++)r(['#7a9a88','#bda16b','#9d6c62','#6e89a3'][i%4],x+5+i*9,255+row*26,6,15);r('#d2b77d',x,272+row*26,70,3);}}
 if(b.id==='pharmacy'){for(const x of [88,490])for(let row=0;row<2;row++){r('#6a6148',x,269+row*31,66,29);for(let i=0;i<5;i++){r('#ced4aa',x+4+i*12,275+row*31,8,15);r('#719d8f',x+5+i*12,279+row*31,6,7);r('#dbc9a0',x+6+i*12,272+row*31,4,4);}}}
 if(['clinic','home'].includes(b.id)){r('#5a6254',80,276,110,63);r('#d2cda6',83,275,104,51);r(b.id==='clinic'?'#9dbbb2':'#8a9ab2',112,280,70,39);r('#e8dfba',87,281,23,31);r('#7b6d49',81,330,5,12);r('#7b6d49',182,330,5,12);}
 if(['bank','insurance'].includes(b.id)){for(const x of [90,497]){r('#55492e',x,280,55,49);r('#ad8a49',x,275,55,25);r('#c9b77c',x+4,278,47,4);r('#455148',x,298,55,4);r('#e5cf83',x+24,293,7,15);}}
 if(b.id==='gym'){for(const x of [90,497]){r('#446a63',x,274,55,63);r('#a4b49a',x+8,274,2,63);r('#223e3e',x+24,290,5,25);r('#4a5350',x+16,287,20,7);r('#4a5350',x+16,312,20,7);}}
 r('#1d3338',294,425,53,28);r('#d2c391',289,420,62,7);r('#d2c391',302,434,35,6);g.font='10px monospace';g.fillStyle='#d1ccb0';g.fillText('SALIDA',320,461);

 return canvas;
}
