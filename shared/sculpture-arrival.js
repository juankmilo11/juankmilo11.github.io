// The same vertices/materials supply the assembling dust and the final object.
// No screenshot, duplicate renderer or opaque fade card over the park.
export function sculptureArrival(T,{root,source,count=400,geometry,material}){
 const progress={value:0},meshes=[],materials=new Set();root.updateMatrixWorld(true);source.updateMatrixWorld(true);
 source.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.position){meshes.push(o);for(const m of(Array.isArray(o.material)?o.material:[o.material]))materials.add(m);}});
 const positions=[],colors=[],seeds=[],total=meshes.reduce((n,m)=>n+m.geometry.attributes.position.count,0),inv=root.matrixWorld.clone().invert(),point=new T.Vector3();
 let seed=731;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(const m of meshes){const a=m.geometry.attributes.position,transform=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld),n=Math.max(1,Math.round(a.count/total*count)),ink=(Array.isArray(m.material)?m.material[0]:m.material).color||new T.Color('#e8dbc1');
  for(let i=0;i<n;i++){point.fromBufferAttribute(a,Math.floor((i+.4)/n*a.count)).applyMatrix4(transform);positions.push(point.x,point.y,point.z);const c=ink.clone().lerp(new T.Color('#f2dfad'),.46);colors.push(c.r,c.g,c.b);seeds.push(random());}
 }
 for(const m of materials){const before=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);m.onBeforeCompile=s=>{before?.call(m,s);s.uniforms.arrivalProgress=progress;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float arrivalProgress;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  if(arrivalProgress<.9999){vec2 cell=floor(gl_FragCoord.xy/1.8);float grain=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);if(grain>arrivalProgress)discard;}`);};m.customProgramCacheKey=()=>key()+'-assembling-dust-v1';m.needsUpdate=true;}
 const geo=geometry(new T.BufferGeometry());geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,1));
 const mat=material(new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{progress,pixelRatio:{value:Math.min(devicePixelRatio||1,1.75)}},vertexColors:true,vertexShader:`attribute float seed;uniform float progress,pixelRatio;varying vec3 ink;varying float alpha;void main(){float a=1.0-progress;vec3 p=position+normalize(position+vec3(.2))*(.7+seed)*a;p.xy+=vec2(sin(seed*40.0+progress*6.0),cos(seed*24.0+progress*5.0))*.35*a;p.z+=a*.45;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);gl_PointSize=(1.8-progress*.6)*pixelRatio;ink=color;alpha=smoothstep(0.0,.12,progress)*(1.0-smoothstep(.62,1.0,progress));}`,fragmentShader:`varying vec3 ink;varying float alpha;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(ink,alpha*(1.0-smoothstep(.12,.5,r)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));
 const dust=new T.Points(geo,mat);dust.frustumCulled=false;root.add(dust);
 return {set(value){progress.value=Math.max(progress.value,Math.max(0,Math.min(1,value)));dust.visible=progress.value>0&&progress.value<1;},snapshot:()=>({progress:progress.value,particles:positions.length/3,active:dust.visible})};
}
