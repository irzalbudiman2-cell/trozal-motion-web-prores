const test=require('node:test');const assert=require('node:assert/strict');const T=require('../tc3d-stage22-universal-import.js');
const html={analyze:s=>({document:{format:'TC3D',scene:{objects:[]}},report:{objects:0},confidence:99})};
const gltf={parseGLTF:g=>({format:'TC3D-GLTF-INTERCHANGE',meshes:[],hierarchy:[],skins:[],animations:[],warnings:[]}),parseGLB:b=>({json:{asset:{version:'2.0'}},binary:null}),parseCanvas2D:s=>({commands:[1]}),parseWebGL:s=>({calls:[1]})};
test('converts HTML through bounded static adapter without execution',()=>{const r=T.convertHTML('<div/>',html);assert.equal(r.targetFormat,'TC3D');assert.equal(r.execution,'never');assert.throws(()=>T.convertHTML('x'.repeat(T.MAX_HTML+1),html),/10 MB/);});
test('routes GLTF and GLB through existing structural adapters',()=>{assert.equal(T.convertGLTF({asset:{version:'2.0'}},gltf).report.nodes,0);assert.equal(T.convertGLB(new Uint8Array([1]),gltf).sourceFormat,'glTF 2.0');});
test('analyzes supported renderer source and blocks dynamic execution',()=>{assert.equal(T.analyzeCode('ctx.fillRect(0,0,10,10)',gltf).accepted,true);assert.equal(T.analyzeCode('eval(code)',gltf).accepted,false);});
