export const faces=[{points:1,label:'Cara ancha',x:0,y:0},{points:1,label:'Cara ancha',x:0,y:180},{points:2,label:'Lija',x:0,y:-90},{points:2,label:'Lija',x:0,y:90},{points:3,label:'¡Parada!',x:-90,y:0},{points:3,label:'¡Parada!',x:90,y:0}];
export function draw(r=Math.random()){return faces[[34,68,81,94,97,100].findIndex(p=>p>r*100)]||faces[5]}
export function winner(scores,mode){const values=scores.map(n=>mode==='21'&&n>21?-1:n);return values[0]===values[1]?-1:values[0]>values[1]?0:1}
