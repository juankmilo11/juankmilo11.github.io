export const libraryBooks=[
 {id:'atomic-habits',name:'Hábitos atómicos',x:139,y:282,color:'#729c8e'},
 {id:'empty-boat',name:'El bote vacío',x:166,y:282,color:'#b99366'},
 {id:'metamorphosis',name:'La metamorfosis',x:139,y:305,color:'#a28aad'},
 {id:'hundred-years',name:'Cien años de soledad',x:166,y:328,color:'#a4b06e'},
 {id:'little-prince',name:'El principito',x:462,y:282,color:'#d1b56c'},
 {id:'sisyphus',name:'El mito de Sísifo',x:489,y:282,color:'#728f9b'},
 {id:'four-agreements',name:'Los cuatro acuerdos',x:462,y:305,color:'#b47f74'},
 {id:'don-quixote',name:'Don Quijote de la Mancha',x:489,y:328,color:'#a68a64'}
].map(b=>({...b,w:14,h:17,approach:{x:b.x<320?212:428,y:Math.max(252,b.y+10)}}));
export function drawLibraryBooks(g,time=0,selected=null){for(const b of libraryBooks){g.fillStyle='#142b32';g.fillRect(b.x-1,b.y-1,16,19);g.fillStyle=b.color;g.fillRect(b.x,b.y,14,17);g.fillStyle='#e6d5a0';g.fillRect(b.x+2,b.y+3,10,1);g.fillRect(b.x+2,b.y+12,10,1);g.fillStyle='#ffffff40';g.fillRect(b.x+1,b.y+1,2,15);if(selected===b.id||Math.sin(time*2+b.x)>.88){g.strokeStyle='#f7df8c';g.lineWidth=1;g.strokeRect(b.x-2,b.y-2,18,21);g.fillStyle='#fff5bf';g.fillRect(b.x+6,b.y-5,2,2);}}}
