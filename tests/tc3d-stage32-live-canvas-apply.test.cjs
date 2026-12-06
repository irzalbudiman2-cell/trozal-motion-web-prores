const test=require('node:test');
const assert=require('node:assert/strict');
const api=require('../tc3d-stage32-universal-interchange.js');

const scene={id:'scene-live',duration:2,objects:[{id:'hero',name:'Hero',type:'sphere',materialId:'hero-mat',x:1,y:2,z:3}],materials:[{id:'hero-mat',color:'#ff0000',metallic:.8,roughness:.2}],lights:[{id:'key'}],cameras:[{id:'main',position:[0,2,8],target:[0,0,0]}],rigs:[{id:'hero-rig'}],animations:[{id:'move-hero',tracks:[{objectId:'hero',property:'position',keyframes:[{time:0,value:[0,0,0]},{time:1,value:[2,1,0]}]}]}]};

test('applies universal scene objects to the active Canvas 3D project',async()=>{
 let applied=null,camera=null,renderer=null;
 const canvas={
  getProject:()=>({objects:[{id:'existing',type:'box'}]}),
  applyProjectAsync:async project=>{applied=project;},
  setCameraPose:pose=>{camera=pose;}
 };
 const pkg=api.createPackage(scene,{backend:'webgl2',fps:24});
 const result=await api.applyToCanvas(pkg,{canvas,applyRenderer:async backend=>{renderer=backend;}});
 assert.equal(result.applied,true);
 assert.equal(result.objectsApplied,1);
 assert.equal(result.animatedObjects,1);
 assert.equal(result.materialsApplied,1);
 assert.equal(applied.version,2);
 assert.equal(applied.objects.length,1);
 assert.equal(applied.objects[0].id,'hero');
 assert.equal(applied.objects[0].type,'sphere');
 assert.equal(applied.objects[0].color,'#ff0000');
 assert.equal(applied.objects[0].metallic,.8);
 assert.equal(applied.objects[0].keyframes.length,2);
 assert.deepEqual(applied.objects[0].keyframes[1].values,{x:2,y:1,z:0});
 assert.equal(applied.trozalTC3D.materials.length,1);
 assert.equal(camera.position[2],8);
 assert.equal(renderer,'webgl2');
 assert.equal(result.renderer.applied,true);
});

test('refuses to claim a live scene application when Canvas 3D APIs are unavailable',async()=>{
 await assert.rejects(()=>api.applyToCanvas(api.createPackage(scene),{canvas:{}}),/canvas3d-project-apply-api-unavailable/);
});

test('switches the active Canvas 3D renderer through its verified runtime API',async()=>{
 let active='canvas2d';
 const canvas={
  getProject:()=>({objects:[]}),
  applyProjectAsync:async()=>{},
  setRenderer:async backend=>{active=backend;},
  get status(){return{renderer:active};}
 };
 const result=await api.applyToCanvas(api.createPackage(scene,{backend:'webgl2'}),{canvas});
 assert.equal(result.renderer.requested,'webgl2');
 assert.equal(result.renderer.active,'webgl2');
 assert.equal(result.renderer.applied,true);
});
