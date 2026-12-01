const a=require('node:assert/strict'),Y=require('../canvas-3d-stage7y-universal-code-runtime.js'),Z=require('../canvas-3d-stage7z-quality-validation.js');
const doc={format:'TC3D',version:'1.0.0',coordinateSystem:{handedness:'right',upAxis:'Y',units:'meter'},scene:{settings:{duration:2,fps:24,loop:true},objects:['cube','sphere','plane'].map((type,i)=>({id:'o'+i,name:type,type,transform:{position:[i,0,0],rotation:[0,0,0],scale:[1,1,1]},material:{baseColor:'#abcdef'}}))}};
const scene=Y.convert(doc);a.equal(scene.objects.length,3);a.equal(Z.validate(scene).valid,true);a.ok(scene.objects.every(o=>o.meshData.indices.length>0));a.equal(Z.preflight(scene,{fps:24,duration:2,width:1280,height:720}).valid,true);
a.equal(Z.compareSourceResult(doc,scene).valid,true);const drift=structuredClone(scene);drift.objects[0].x+=1;a.equal(Z.compareSourceResult(doc,drift).valid,false);
a.throws(()=>Y.convert({...doc,scene:{objects:[]}}));a.throws(()=>Y.convert({...doc,scene:{objects:[{id:'x',name:'bad',type:'mesh'}]}}));
const custom=Y.convert({...doc,scene:{objects:[{id:'custom',name:'Custom triangle',type:'mesh',meshData:{positions:[0,0,0,1,0,0,0,1,0],indices:[0,1,2]}}]}});
a.equal(custom.objects.length,1);a.equal(custom.objects[0].meshData.normals.length,9);a.ok(custom.objects[0].meshData.normals.every(Number.isFinite));a.equal(Z.validate(custom,{requireGeometry:true}).valid,true);
a.throws(()=>Y.convert({...doc,scene:{objects:[{id:'bad-mesh',type:'mesh',meshData:{positions:[0,0,0,1,0,0,0,1,0],indices:[0,1,9]}}]}}),/indices/);

const broken=structuredClone(scene);broken.objects[0].meshData.indices[0]=99999;a.equal(Z.validate(broken).valid,false);a.equal(Z.preflight(scene,{fps:999}).valid,false);console.log('Engine 7Y/7Z tests passed');