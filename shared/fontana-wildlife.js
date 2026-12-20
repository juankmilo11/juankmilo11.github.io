// Small, anatomically readable pigeons. Parts are batched by pose, not by feather.
export function makePigeon(T){
 const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,metalness:0});
 const body=[],feet=[],wingParts=[[],[]];
 function piece(dest,g,color,p=[0,0,0],s=[1,1,1],r=[0,0,0]){
  g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...s)));
  const plain=g.index?g.toNonIndexed():g,c=typeof color==='function'?null:new T.Color(color),colors=[];for(let i=0;i<plain.attributes.position.count;i++){const v=c||color(plain.attributes.position.getX(i),plain.attributes.position.getY(i),plain.attributes.position.getZ(i));colors.push(v.r,v.g,v.b);}plain.setAttribute('color',new T.Float32BufferAttribute(colors,3));dest.push(plain);if(plain!==g)g.dispose();
 }
 const ball=(dest,color,p,s)=>piece(dest,new T.SphereGeometry(1,16,10),color,p,s);
 function rod(dest,color,a,b,r){const aa=new T.Vector3(...a),bb=new T.Vector3(...b),d=bb.clone().sub(aa),g=new T.CylinderGeometry(r,r,d.length(),5);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));g.translate(...aa.add(bb).multiplyScalar(.5).toArray());piece(dest,g,color);}
 function merged(parts){const arrays={position:[],normal:[],color:[]};for(const g of parts){for(const key of Object.keys(arrays))for(const n of g.attributes[key].array)arrays[key].push(n);g.dispose();}const g=new T.BufferGeometry();for(const[key,values]of Object.entries(arrays))g.setAttribute(key,new T.Float32BufferAttribute(values,3));return new T.Mesh(g,coat);}
 ball(body,'#858d98',[-.02,0,0],[.148,.088,.073]);
 const grey=new T.Color('#858f9c'),plum=new T.Color('#5b4564'),teal=new T.Color('#2b6c61');
 const neckTone=(x,y,z)=>{const t=Math.max(0,Math.min(1,(y-.08)/.065)),base=plum.clone().lerp(teal,t),mix=Math.max(0,Math.min(1,(y-.045)/.065));return grey.clone().lerp(base,mix).multiplyScalar(.96+.055*Math.sin(y*340+Math.atan2(z,x-.08)*13));};
 ball(body,neckTone,[.07,.045,0],[.086,.09,.065]);
 // A continuous blue-grey/green/plum neck rather than coloured beads.
 piece(body,new T.SphereGeometry(1,24,16),neckTone,[.095,.108,0],[.044,.067,.044]);
 ball(body,'#515e70',[.115,.15,0],[.049,.047,.044]);
 // Pale cere, short beak and eyes at the side of the head.
 piece(body,new T.ConeGeometry(.009,.035,8),'#555b59',[.171,.145,0],[1,1,1],[0,0,-Math.PI/2]);
 ball(body,'#d8d7cd',[.151,.153,0],[.016,.012,.016]);
 for(const s of[-1,1]){ball(body,'#dc831f',[.126,.164,s*.039],[.009,.009,.004]);ball(body,'#152025',[.129,.165,s*.042],[.0048,.0055,.002]);ball(body,'#e6e6d3',[.130,.167,s*.044],[.0014,.0014,.001]);}
 for(let i=0;i<5;i++)ball(body,i%2?'#545f69':'#626e78',[-.185,.005,(i-2)*.014],[.09,.009,.012]);
 for(const side of[-1,1]){
  rod(feet,'#a55868',[.018,-.062,side*.038],[.01,-.121,side*.041],.004);
  for(const spread of[-1,0,1]){rod(feet,'#b36876',[.01,-.121,side*.041],[.028,-.13,side*.041+spread*.012],.0025);rod(feet,'#b36876',[.028,-.13,side*.041+spread*.012],[.015,-.161,side*.041+spread*.012],.002);}
  rod(feet,'#b36876',[.01,-.121,side*.041],[-.018,-.137,side*.041],.0025);
 }
 for(let i=0;i<2;i++){
  const side=i?1:-1,d=wingParts[i];
  ball(d,'#a4acb5',[-.035,0,side*.095],[.105,.016,.115]);
  for(let f=0;f<7;f++){
   const z=side*(.09+f*.024),x=-.055-f*.01;
   ball(d,f>3?'#4c5869':'#8b95a1',[x,-.006,z],[.105-f*.004,.009,.023]);
  }
  for(let f=0;f<4;f++)for(let row=0;row<3;row++)ball(d,(f+row)%2?'#88939f':'#9aa5af',[-.095+f*.035,.019,side*(.07+row*.025)],[.026,.006,.022]);
  for(const z of[.105,.155])ball(d,'#323b48',[-.045,.028,side*z],[.09,.007,.011]);
 }
 const g=new T.Group(),wings=[];g.name='Pigeon · body, neck, cere, eyes, feathers and gripping feet';g.add(merged(body));
 for(let i=0;i<2;i++){const wing=new T.Group();wing.position.set(.015,.013,(i?1:-1)*.036);wing.add(merged(wingParts[i]));g.add(wing);wings.push(wing);}
 const footMesh=merged(feet);g.add(footMesh);return{g,wings,feet:footMesh};
}
