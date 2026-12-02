const test=require('node:test'),assert=require('node:assert/strict'),T=require('../tc3d-stage11-material-texture.js');
const doc=()=>({format:'TC3D',version:'1.0.0',scene:{objects:[{id:'mesh-1',type:'mesh'}]}});
test('adds material and relinks scene object',()=>{let d=T.addMaterial(doc(),{id:'mat-main',name:'Main',baseColor:'#ffffff'}).document;d=T.relink(d,'mesh-1','mat-main').document;assert.equal(T.validate(d).linkedObjects,1);});
test('adds texture and validates material texture slot',()=>{let d=T.addTexture(doc(),{id:'tex-albedo',uri:'asset:albedo'}).document;d=T.addMaterial(d,{id:'mat',baseColorTexture:'tex-albedo'}).document;assert.equal(T.validate(d).textureCount,1);});
test('rejects missing references and unsafe paths',()=>{const d=doc();d.scene.objects[0].materialId='missing';assert.throws(()=>T.validate(d),/Missing material/);assert.throws(()=>T.addTexture(doc(),{id:'bad',uri:'../../secret.png'}),/Unsafe/);assert.throws(()=>T.addTexture(doc(),{id:'bad2',uri:'javascript:alert(1)'}),/Unsafe/);});
test('rejects duplicate resource identifiers',()=>{let d=T.addMaterial(doc(),{id:'m',name:'A'}).document;assert.throws(()=>T.addMaterial(d,{id:'m'}),/Duplicate/);});
