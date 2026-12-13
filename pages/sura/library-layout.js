export const BOOK_TOUCH_PADDING=10;
export const libraryBooks=[
 {id:'atomic-habits',name:'Hábitos atómicos',x:103,y:282,color:'#729c8e'},
 {id:'empty-boat',name:'El bote vacío',x:159,y:282,color:'#b99366'},
 {id:'metamorphosis',name:'La metamorfosis',x:103,y:326,color:'#a28aad'},
 {id:'hundred-years',name:'Cien años de soledad',x:159,y:326,color:'#a4b06e'},
 {id:'little-prince',name:'El principito',x:460,y:282,color:'#d1b56c'},
 {id:'sisyphus',name:'El mito de Sísifo',x:516,y:282,color:'#728f9b'},
 {id:'four-agreements',name:'Los cuatro acuerdos',x:460,y:326,color:'#b47f74'},
 {id:'don-quixote',name:'Don Quijote de la Mancha',x:516,y:326,color:'#a68a64'}
].map((b,i)=>({...b,w:18,h:18,approach:[{x:212,y:270},{x:212,y:305},{x:112,y:370},{x:168,y:370},{x:428,y:270},{x:428,y:305},{x:464,y:370},{x:520,y:370}][i]}));
export function drawLibraryBooks(g,time=0,selected=null){for(const b of libraryBooks){g.fillStyle='#142b32';g.fillRect(b.x-1,b.y-1,20,20);g.fillStyle=b.color;g.fillRect(b.x,b.y,18,18);g.fillStyle='#e6d5a0';g.fillRect(b.x+2,b.y+3,14,1);g.fillRect(b.x+2,b.y+12,14,1);g.fillStyle='#ffffff40';g.fillRect(b.x+1,b.y+1,2,16);if(selected===b.id||Math.sin(time*2+b.x)>.88){g.strokeStyle='#f7df8c';g.lineWidth=1;g.strokeRect(b.x-2,b.y-2,22,22);g.fillStyle='#fff5bf';g.fillRect(b.x+8,b.y-5,2,2);}}}
