import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { tacticsCameraProfile } from '../src/tactics-camera.js';

test('board corners, royal height and both capture banks fit each HUD viewport',()=>{
  for(const [width,height]of [[1080,810],[760,650],[390,260],[390,440],[320,220],[540,280],[260,600]]){
    const p=tacticsCameraProfile(width,height),camera=new THREE.PerspectiveCamera(p.fov,p.aspect,.1,250);
    camera.position.set(0,p.height,p.radius);camera.lookAt(0,p.targetY,0);camera.updateMatrixWorld(true);
    for(const x of [-4.25,4.25])for(const y of [0,2.7])for(const z of [-4.25,4.25]){
      const point=new THREE.Vector3(x,y,z).project(camera);
      assert.ok(Math.abs(point.x)<=.881&&Math.abs(point.y)<=.881,`${width}×${height}: playable corner ${x},${y},${z} must stay inside its margin`);
    }
    for(const x of [-6,6])for(const z of [-4.2,4.2]){
      const point=new THREE.Vector3(x,1.2,z).project(camera);
      assert.ok(Math.abs(point.x)<=.981&&Math.abs(point.y)<=.981,`${width}×${height}: capture banks stay in frame`);
    }
  }
});

test('camera fitting is finite for transient hidden layouts and changes continuously with aspect',()=>{
  for(const dimensions of [[0,0],[-1,10],[Infinity,100],[100,Infinity],[NaN,NaN]]){
    const p=tacticsCameraProfile(...dimensions);
    assert.ok(Object.values(p).every(Number.isFinite));assert.ok(p.radius>0&&p.height>0);
  }
  let before=tacticsCameraProfile(300,400);
  for(let width=301;width<=900;width++){
    const next=tacticsCameraProfile(width,400);
    assert.ok(Math.abs(next.distance-before.distance)<.2,'adjacent widths must not switch abruptly between portrait profiles');before=next;
  }
});
