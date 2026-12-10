import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {addTacticsAtmosphere} from '../src/tactics-atmosphere.js';
test('tactical air updates in place with a two-bird flock',()=>{
 const world=new THREE.Group(),atmosphere=addTacticsAtmosphere(world);
 const dust=world.getObjectByName('tactics-air'),buffer=dust.geometry.attributes.position.array;
 atmosphere.update(1);const before=Array.from(buffer);atmosphere.update(4);
 assert.notDeepEqual(Array.from(buffer),before);assert.equal(dust.geometry.attributes.position.array,buffer);
 assert.equal(world.getObjectByName('bird-flock-0').userData.birdCount,2);
 assert.ok(Array.from(buffer).every(Number.isFinite));atmosphere.update(5,false);assert.equal(dust.visible,false);
});
test('reduced motion keeps air and wind hidden',()=>{const world=new THREE.Group(),a=addTacticsAtmosphere(world,true);a.update(3);assert.equal(world.getObjectByName('tactics-air').visible,false);assert.equal(world.getObjectByName('tactics-wind').visible,false);});
