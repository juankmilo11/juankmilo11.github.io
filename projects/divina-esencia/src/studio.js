import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// Broad photographic softboxes produce continuous reflections on lacquer,
// metal and cut glass without an HDR download or real-time shadow maps.
export function createStudioEnvironment(renderer) {
 const room=new RoomEnvironment();
 for(const [position,size,power]of[[[-3,1,5],[1.0,7],3.6],[[4,.5,3],[.65,5],2.4]]){
  const material=new THREE.MeshBasicMaterial({color:new THREE.Color('#fff5df').multiplyScalar(power),side:THREE.DoubleSide,toneMapped:false});
  const strip=new THREE.Mesh(new THREE.PlaneGeometry(...size),material);strip.position.set(...position);strip.lookAt(0,0,0);room.add(strip);
 }
 const pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(room,.025).texture;room.dispose();pmrem.dispose();return environment;
}
