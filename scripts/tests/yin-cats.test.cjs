const test=require('node:test'),assert=require('node:assert/strict'),{bodyPoint}=require('../../shared/yin-cats.js');
test('curled body surfaces remain finite and leave a fine spherical seam',()=>{for(let j=0;j<=100;j++)for(let i=0;i<=100;i++){const p=bodyPoint(i/100,j/100);assert.ok(p.every(Number.isFinite));const r=Math.hypot(...p);assert.ok(r>=.889&&r<.96);const mirror=[-p[0],-p[1],p[2]];assert.ok(Math.abs(Math.hypot(...mirror)-r)<1e-10);}});

// Regression guard for the actual Blender asset, independent of renderer details.
const fs=require('node:fs'),path=require('node:path');
test('the anatomical cat GLB contains only the two new cats and finite geometry',()=>{
 const bytes=fs.readFileSync(path.join(__dirname,'../../shared/assets/sleeping-cats/sleeping-cats.glb'));
 assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);
 const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 assert.equal(gltf.scenes.length,1);assert.equal(gltf.scenes[0].nodes.length,2);
 assert.equal((gltf.cameras||[]).length,0);assert.ok(!gltf.extensions?.KHR_lights_punctual);
 assert.ok(!gltf.nodes.some(node=>node.name==='Cube'));
 assert.ok(gltf.nodes.some(node=>/^Ivory sleeping cat(?:\.\d+)?$/.test(node.name)));
 assert.ok(gltf.nodes.some(node=>/^Charcoal sleeping cat(?:\.\d+)?$/.test(node.name)));
 assert.ok(gltf.nodes.some(node=>/continuous curled body/.test(node.name)));
 let triangles=0;
 for(const mesh of gltf.meshes)for(const primitive of mesh.primitives){
  const positions=gltf.accessors[primitive.attributes.POSITION];
  assert.ok(positions.min.every(Number.isFinite)&&positions.max.every(Number.isFinite));
  assert.ok(positions.min.every(value=>value>-2)&&positions.max.every(value=>value<2));
  if(primitive.indices!==undefined)triangles+=gltf.accessors[primitive.indices].count/3;
 }
 assert.ok(triangles>50000&&triangles<130000);
 assert.ok(bytes.length<3*1024*1024);
});

test('interactive LOD keeps both cats and facial geometry within the rendering budget',()=>{
 const bytes=fs.readFileSync(path.join(__dirname,'../../shared/assets/sleeping-cats/sleeping-cats-lite.glb'));
 const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 assert.equal(gltf.scenes.length,1);assert.equal(gltf.scenes[0].nodes.length,2);
 assert.ok(!gltf.nodes.some(node=>node.camera!==undefined||node.name==='Cube'));
 const triangles=gltf.meshes.flatMap(mesh=>mesh.primitives).reduce((sum,p)=>sum+gltf.accessors[p.indices].count/3,0);
 assert.ok(triangles>25000&&triangles<45000);
 assert.ok(bytes.length<1100000);
 assert.ok(gltf.nodes.some(node=>/Closed sleeping eyelid/.test(node.name)));
 assert.ok(!gltf.nodes.some(node=>/Short soft guard hairs/.test(node.name)),'Interactive fur must not shimmer from subpixel hair triangles');
 assert.ok(gltf.nodes.some(node=>/Tucked|continuous curled body/.test(node.name)));
});
