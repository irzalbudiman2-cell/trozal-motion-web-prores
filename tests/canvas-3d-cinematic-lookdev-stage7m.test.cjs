const assert=require('node:assert/strict');
const L=require('../canvas-3d-cinematic-lookdev-stage7m.js');
const base={version:2,selected:'dragon-head',environment:'studio',light:1.25,lighting:{ambientEnabled:true,ambientIntensity:1.25,hdriEnabled:true,hdriIntensity:.65},lights:[{name:'Key'},{name:'Fill'},{name:'Rim'}],camera:{yaw:0,pitch:0,distance:7,target:[0,0,0]},contactShadows:{enabled:true},shadowMap:{enabled:true,resolution:1024},showGrid:true,objects:[
{id:'dragon-head',metallic:.1,roughness:.9,emission:0,x:1,keyframes:[{time:0,values:{x:1}}]},
{id:'dragon-wing',metallic:.2,roughness:.8,emission:0,x:2,keyframes:[]}
]};
for(const name of Object.keys(L.presets)){
 const out=L.createLookdevProject(base,name,'all');
 assert.equal(out.environment,L.presets[name].environment);
 assert.equal(out.lights.length,3);
 assert.equal(out.objects[0].metallic,L.presets[name].material.metallic);
 assert.equal(out.objects[1].roughness,L.presets[name].material.roughness);
 assert.deepEqual(out.objects[0].keyframes,base.objects[0].keyframes,'animation keys must be preserved');
 assert.equal(out.objects[0].x,1,'transforms must be preserved');
}
const selected=L.createLookdevProject(base,'product','selected');
assert.equal(selected.objects[0].metallic,L.presets.product.material.metallic);
assert.equal(selected.objects[1].metallic,base.objects[1].metallic,'unselected material must remain untouched');
assert.equal(base.environment,'studio','input scene must not be mutated');
const calls=[];const api={getProject:()=>base,applyProject:p=>calls.push(p)};
const applied=L.applyLookdev(api,'cinematic','all');
assert.equal(applied.preset,'cinematic');assert.equal(calls.length,1);
assert.throws(()=>L.createLookdevProject({},'cinematic'),/Scene v2/);
assert.throws(()=>L.createLookdevProject(base,'missing'),/Unknown/);
console.log('Stage 7M cinematic look-development tests passed.');
