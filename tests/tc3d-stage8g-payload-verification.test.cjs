const a=require('node:assert/strict'),T=require('../tc3d-stage8g-payload-verification.js'),P=require('../tc3d-stage8d-8f.js');
(async()=>{
 const payload=new Uint8Array([1,2,3,4,5,6,7,8]);
 const manifest=P.buildPackage([
  {path:'mesh.bin',offset:0,byteLength:4,alignment:4,sha256:'a'.repeat(64)},
  {path:'texture.bin',offset:4,byteLength:4,alignment:4,sha256:'b'.repeat(64)}
 ]);
 const digest=async bytes=>bytes[0]===1?'a'.repeat(64):'b'.repeat(64);
 const good=await T.verifyPayloads(manifest,payload,{digest});a.equal(good.valid,true);a.equal(good.filesVerified,2);
 a.deepEqual(Array.from(await T.readEntry(manifest,payload,'mesh.bin',{digest})),[1,2,3,4]);
 const mutated=payload.slice();mutated[0]=9;const bad=await T.verifyPayloads(manifest,mutated,{digest});a.equal(bad.valid,false);a.ok(bad.errors.some(x=>x.includes('SHA-256 mismatch')));
 const overlap={...manifest,files:[{...manifest.files[0]},{...manifest.files[1],offset:0}]};const over=await T.verifyPayloads(overlap,payload,{digest});a.equal(over.valid,false);a.ok(over.errors.some(x=>x.includes('overlapping')));
 const outside={...manifest,files:[{...manifest.files[0],offset:8}]};const out=await T.verifyPayloads(outside,payload,{digest});a.equal(out.valid,false);a.ok(out.errors.some(x=>x.includes('out of bounds')));
 const unsafe={...manifest,files:[{...manifest.files[0],path:String.fromCharCode(98,97,100,92,112,97,116,104)}]};const unsafeResult=await T.verifyPayloads(unsafe,payload,{digest});a.equal(unsafeResult.valid,false);a.ok(unsafeResult.errors.some(x=>x.includes('unsafe package path')));
 await a.rejects(()=>T.readEntry(manifest,payload,'missing.bin',{digest}),/not found/);
 await a.rejects(()=>T.readEntry(manifest,mutated,'mesh.bin',{digest}),/SHA-256 mismatch/);
 console.log('TC3D Stage 8G payload verification tests passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
