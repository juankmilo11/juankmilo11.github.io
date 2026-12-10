import * as THREE from 'three';
import {addFieldLife} from './field-life.js';
// One shared flock and one draw call for dust; no per-particle objects.
export function addTacticsAtmosphere(world,reduced=false){
 const life=addFieldLife(world,reduced),count=16,positions=new Float32Array(count*3);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
 const dust=new THREE.Points(geometry,new THREE.PointsMaterial({color:0xe2ecd2,size:.035,transparent:true,opacity:.38,depthWrite:false}));dust.name='tactics-air';dust.visible=!reduced;world.add(dust);
 const streaks=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xc5dec7,transparent:true,opacity:.16,depthWrite:false}));streaks.name='tactics-wind';const lines=new Float32Array(18);streaks.geometry.setAttribute('position',new THREE.BufferAttribute(lines,3));streaks.visible=!reduced;world.add(streaks);
 return {update(time,enabled=true){dust.visible=streaks.visible=enabled&&!reduced;const flock=world.getObjectByName('bird-flocks');if(flock)flock.visible=enabled&&!reduced;if(!enabled||reduced)return;life.update(time);
 for(let i=0;i<count;i++){positions[i*3]=((i*1.731+time*.23)%18)-9;positions[i*3+1]=.5+(i%5)*.29+Math.sin(time*.7+i)*.12;positions[i*3+2]=Math.sin(i*7.1)*7+Math.sin(time*.22+i)*.3;}
 geometry.attributes.position.needsUpdate=true;
 for(let i=0;i<3;i++){const x=((time*.65+i*6)%22)-11,y=1+i*.6,z=-5+i*4;lines.set([x,y,z,x+.6,y+.025,z+.08],i*6);}streaks.geometry.attributes.position.needsUpdate=true;
 }};
}
