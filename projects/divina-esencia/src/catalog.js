const base=import.meta.env?.BASE_URL || "/pages/divina-esencia/";
export const catalog=[
 {id:'asad',name:'Asad',house:'Lattafa',accent:'#dd934e',backdrop:'#251d17',collection:'CARÁCTER',description:'Una referencia con carácter. Descubre con la tienda la versión de inspiración Divina Esencia.',source:'https://lattafa.com/product/asad/'},
 {id:'khamrah',name:'Khamrah',house:'Lattafa',accent:'#e3ab67',backdrop:'#2b1f16',collection:'PRESENCIA',description:'La referencia de la botella de cristal tallado. Explora su versión de inspiración con Divina Esencia.',source:'https://lattafa.com/product/khamrah/'},
 {id:'yara',name:'Yara',house:'Lattafa',accent:'#d8a1b3',backdrop:'#291c24',collection:'EXPRESIÓN',description:'La referencia rosa de Lattafa. Una de las inspiraciones de la colección de Divina Esencia.',source:'https://lattafa.com/product/yara/'},
 {id:'yara-candy',name:'Yara Candy',house:'Lattafa',accent:'#ec749a',backdrop:'#2c1722',collection:'ACTITUD',description:'Una referencia de rosa intenso y detalles dorados. Consulta su versión de inspiración con la tienda.',source:'https://lattafa.com/product/yara-candy/'}
].map((v,index)=>({...v,index,photo:`${base}images/${v.id}.webp`,model:`${base}models/${v.id}/perfume.glb`,order:`https://wa.me/573138938692?text=${encodeURIComponent(`Hola, me interesa el aroma inspirado en ${v.name} de Divina Esencia. ¿Qué presentación, precio y disponibilidad tiene?`)}`}));
export function wrapIndex(index){return(index%catalog.length+catalog.length)%catalog.length;}
export function latestOnly(){let current=0;return{next:()=>++current,isCurrent:id=>id===current};}
