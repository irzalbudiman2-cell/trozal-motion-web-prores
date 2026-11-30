'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {Buffer}=require('node:buffer');
function bytesFloat(values){const b=Buffer.alloc(values.length*4);values.forEach((v,i)=>b.writeFloatLE(v,i*4));return b;}
function bytesU16(values){const b=Buffer.alloc(values.length*2);values.forEach((v,i)=>b.writeUInt16LE(v,i*2));return b;}
function glbFixture(){
 const chunks=[],views=[];let offset=0;const add=b=>{const pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad;}const start=offset;chunks.push(b);offset+=b.length;views.push({buffer:0,byteOffset:start,byteLength:b.length});return views.length-1;};
 const pv=add(bytesFloat([-.5,0,0,.5,0,0,0,1,0])),jv=add(bytesU16([1,0,0,0,1,0,0,0,1,0,0,0])),wv=add(bytesFloat([1,0,0,0,1,0,0,0,1,0,0,0])),iv=add(bytesU16([0,1,2])),mv=add(bytesFloat([0,0,0,0,.75,0,0,0,0])),mn=add(bytesFloat([0,0,0,0,0,0,0,0,0]));
 const ibm=Array.from({length:16},(_,i)=>i%5===0?1:0).concat(Array.from({length:16},(_,i)=>i%5===0?1:0));ibm[29]=-1;const bv=add(bytesFloat(ibm)),tv=add(bytesFloat([0,1])),ov=add(bytesFloat([0,1,0,0,2,0])),bin=Buffer.concat(chunks);
 const json={asset:{version:'2.0'},buffers:[{byteLength:bin.length}],bufferViews:views,accessors:[{bufferView:pv,componentType:5126,count:3,type:'VEC3'},{bufferView:jv,componentType:5123,count:3,type:'VEC4'},{bufferView:wv,componentType:5126,count:3,type:'VEC4'},{bufferView:iv,componentType:5123,count:3,type:'SCALAR'},{bufferView:bv,componentType:5126,count:2,type:'MAT4'},{bufferView:tv,componentType:5126,count:2,type:'SCALAR'},{bufferView:ov,componentType:5126,count:2,type:'VEC3'},{bufferView:mv,componentType:5126,count:3,type:'VEC3'},{bufferView:mn,componentType:5126,count:3,type:'VEC3'}],nodes:[{name:'Dragon Mesh',mesh:0,skin:0,weights:[0.75]},{name:'Root Joint',children:[2]},{name:'Wing Tip',translation:[0,1,0]}],skins:[{name:'Dragon Rig',joints:[1,2],skeleton:1,inverseBindMatrices:4}],meshes:[{extras:{targetNames:['mouthSmileLeft']},primitives:[{attributes:{POSITION:0,JOINTS_0:1,WEIGHTS_0:2},targets:[{POSITION:7,NORMAL:8}],indices:3,mode:4}]}],animations:[{name:'Wing Lift',samplers:[{input:5,output:6,interpolation:'LINEAR'}],channels:[{sampler:0,target:{node:2,path:'translation'}}]}]};
 const jb=Buffer.from(JSON.stringify(json)),jp=Buffer.concat([jb,Buffer.alloc((4-jb.length%4)%4,0x20)]),bp=Buffer.concat([bin,Buffer.alloc((4-bin.length%4)%4)]);
 const h=Buffer.alloc(12);h.writeUInt32LE(0x46546c67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(12+8+jp.length+8+bp.length,8);
 const jh=Buffer.alloc(8);jh.writeUInt32LE(jp.length,0);jh.writeUInt32LE(0x4e4f534a,4);const bh=Buffer.alloc(8);bh.writeUInt32LE(bp.length,0);bh.writeUInt32LE(0x004e4942,4);
 return Buffer.concat([h,jh,jp,bh,bp]);
}
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--enable-webgl','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan','--ignore-gpu-blocklist']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/index.html',{waitUntil:'domcontentloaded'});
  // Keep the WebGL2 regression isolated from WebGPU auto-init on SwiftShader; restore WebGPU for the second half of the test.
  await page.evaluate(()=>Object.defineProperty(navigator,'gpu',{configurable:true,value:null}));
  await page.waitForFunction(()=>!!window.TROZAL_CANVAS3D_SKELETAL&&!!window.TROZAL_CANVAS_3D,{timeout:15000});
  await page.locator('#trozalCanvas3DOpen').click();
  await page.waitForSelector('#trozal3DHeader');
  const bytes=glbFixture().toString('base64');
  const result=await page.evaluate(async base64=>{
   const binary=atob(base64),data=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)data[i]=binary.charCodeAt(i);
   const file={name:'dragon-fixture.glb',arrayBuffer:async()=>data.buffer};
   const asset=await TROZAL_CANVAS3D_SKELETAL.parseFiles([file],file);
   const alternate=JSON.parse(JSON.stringify(asset.animations[0]));alternate.name='Wing Sweep';alternate.samplers[0].output=[0,3,0,0,4,0];asset.animations.push(alternate);
   const imported=await TROZAL_CANVAS_3D.importSkinnedGLTF(asset);
   const faceSelect=document.getElementById('trozal3DFacialExpression'),faceIntensity=document.getElementById('trozal3DFacialIntensity');
   faceSelect.value='smile';faceSelect.dispatchEvent(new Event('change',{bubbles:true}));faceIntensity.value='1';faceIntensity.dispatchEvent(new Event('input',{bubbles:true}));
   const facialAsset=TROZAL_CANVAS_3D.getProject().skeletalAssets[0],facialPose=TROZAL_CANVAS3D_SKELETAL.computePose(facialAsset,0,0);
   const facialState={expression:facialAsset.facialExpression,intensity:facialAsset.facialIntensity,weight:facialPose.morphWeightsByNode[0][0],targetName:facialAsset.primitives[0].morphTargets[0].name};
   const roundTrip=JSON.parse(JSON.stringify(TROZAL_CANVAS_3D.getProject()));
   TROZAL_CANVAS_3D.applyProject(roundTrip);
   const pose0=TROZAL_CANVAS3D_SKELETAL.computePose(asset,0,0),poseMid=TROZAL_CANVAS3D_SKELETAL.computePose(asset,0,.5);
   return {imported,facialState,renderer:TROZAL_CANVAS_3D.status.renderer,project:TROZAL_CANVAS_3D.getProject(),morphTargetCount:asset.primitives[0].morphTargets.length,morphWeights:pose0.morphWeightsByNode[0],pose0:pose0.skinsByNode['0'][29],poseMid:poseMid.skinsByNode['0'][29],clipValue:document.getElementById('trozal3DSkeletalClip').value,clipOptions:document.getElementById('trozal3DSkeletalClip').options.length,skinInfo:document.getElementById('trozal3DSkeletalInfo').textContent};
  },bytes);
  assert.equal(result.renderer,'webgl2','Skinned asset should switch to the WebGL2 GPU skinning path.');
  assert.equal(result.imported.nodes,3);assert.deepEqual(result.facialState,{expression:'smile',intensity:1,weight:.9,targetName:'mouthSmileLeft'},'Facial expression UI must apply and persist named morph weights.');assert.equal(result.imported.joints,2);assert.equal(result.imported.clips.length,2);assert.equal(result.morphTargetCount,1,'GLB fixture morph target must survive import');assert.deepEqual(result.morphWeights,[0.75],'node default morph weights must reach the sampled pose');
  assert.equal(result.project.skeletalAssets.length,1,'Skeletal asset must survive Scene JSON save/load.');
  await page.waitForSelector('#t3dMultiOpen',{timeout:10000});
  await page.locator('#t3dMultiOpen').click();
  await page.waitForFunction(()=>document.getElementById('t3dMultiPanel')&&!document.getElementById('t3dMultiPanel').hidden);
  await page.locator('#t3dMultiMode').selectOption('json');
  const savedScene=await page.evaluate(()=>JSON.stringify(TROZAL_CANVAS_3D.getProject()));
  await page.locator('#t3dMultiCode').fill(savedScene);
  await page.locator('#t3dMultiValidate').click();
  await page.waitForFunction(()=>document.getElementById('t3dMultiStatus').textContent.includes('Validasi berhasil · JSON.'));
  await page.locator('#t3dMultiApply').click();
  await page.waitForFunction(()=>TROZAL_CANVAS_3D.getProject().skeletalAssets?.length===1);
  await page.locator('#t3dMultiClose').click();
  assert.ok(result.project.objects.some(o=>o.skeletal),'Scene objects must retain skeletal primitive references.');
  assert.equal(result.clipValue,'0');assert.equal(result.clipOptions,3,'One placeholder plus two animation clips should be available.');
  await page.locator('#trozal3DSkeletalBlendClip').selectOption('1');
  await page.locator('#trozal3DSkeletalBlendWeight').fill('0.5');
  const blendState=await page.evaluate(()=>({asset:TROZAL_CANVAS_3D.getProject().skeletalAssets[0],weight:document.getElementById('trozal3DSkeletalBlendValue').textContent,api:typeof TROZAL_CANVAS3D_SKELETAL.computeBlendedPose}));
  assert.equal(blendState.asset.blendClip,1,'Secondary clip selection must persist in Scene JSON.');
  assert.equal(blendState.asset.blendWeight,.5,'Clip blend weight must persist in Scene JSON.');
  assert.equal(blendState.weight,'50%');assert.equal(blendState.api,'function');
  await page.locator('#trozal3DSkeletalClip').selectOption('1');
  await page.locator('#trozal3DSkeletalTransitionTarget').selectOption('0');
  await page.locator('#trozal3DSkeletalTransitionDuration').fill('1.2');
  await page.locator('#trozal3DSkeletalTransitionEasing').selectOption('ease-in-out');
  await page.locator('#trozal3DSkeletalTransitionApply').click();
  const transitionState=await page.evaluate(()=>TROZAL_CANVAS_3D.getProject().skeletalAssets[0].transition);
  assert.deepEqual(transitionState,{fromClip:1,toClip:0,startTime:0,duration:1.2,easing:'ease-in-out'});
  assert.ok(result.skinInfo.includes('GPU skinning'));
  assert.ok(Math.abs(result.pose0)<1e-5&&Math.abs(result.poseMid-.5)<1e-4,'Animation must update joint matrices across the clip.');
  const glState=await page.evaluate(()=>{const c=document.getElementById('trozal3DCanvas'),gl=c.getContext('webgl2');gl.finish();const result={error:gl.getError(),width:c.width,height:c.height};delete navigator.gpu;return result;});
  assert.equal(glState.error,0,'WebGL2 skinning draw should not leave a GL error.');
  await page.close();
  const gpuPage=await browser.newPage({viewport:{width:1440,height:1000}});
  const gpuErrors=[];gpuPage.on('pageerror',e=>gpuErrors.push(e.message));
  await gpuPage.goto('http://127.0.0.1:4173/index.html',{waitUntil:'domcontentloaded'});
  await gpuPage.waitForFunction(()=>!!window.TROZAL_CANVAS3D_SKELETAL&&!!window.TROZAL_CANVAS_3D,{timeout:15000});
  await gpuPage.evaluate(()=>{window.__trozalRendererReady=new Promise(resolve=>window.addEventListener('trozal:renderer-changed',resolve,{once:true}));});
  await gpuPage.locator('#trozalCanvas3DOpen').click();
  await gpuPage.waitForSelector('#trozal3DHeader');
  await gpuPage.evaluate(()=>window.__trozalRendererReady);
  const webgpu=await gpuPage.evaluate(async base64=>{
   if(!navigator.gpu)return {available:false,reason:'WebGPU API unavailable in this Chromium adapter.'};
   const before={renderer:TROZAL_CANVAS_3D.status.renderer,webgpu:TROZAL_CANVAS_3D.status.webgpu,gpuError:TROZAL_CANVAS_3D.status.gpuError};
   if(before.renderer!=='webgpu')await TROZAL_CANVAS_3D.setRenderer('webgpu');
   const beforeDraw={renderer:TROZAL_CANVAS_3D.status.renderer,webgpu:TROZAL_CANVAS_3D.status.webgpu,gpuError:TROZAL_CANVAS_3D.status.gpuError};
   const binary=atob(base64),data=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)data[i]=binary.charCodeAt(i);
   const file={name:'dragon-webgpu-fixture.glb',arrayBuffer:async()=>data.buffer};
   const asset=await TROZAL_CANVAS3D_SKELETAL.parseFiles([file],file);
   const alternate=JSON.parse(JSON.stringify(asset.animations[0]));alternate.name='Wing Sweep';alternate.samplers[0].output=[0,3,0,0,4,0];asset.animations.push(alternate);
   const imported=await TROZAL_CANVAS_3D.importSkinnedGLTF(asset);
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   return {available:true,before,beforeDraw,morphWeights:TROZAL_CANVAS3D_SKELETAL.computePose(asset,0,0).morphWeightsByNode[0],renderer:TROZAL_CANVAS_3D.status.renderer,webgpu:TROZAL_CANVAS_3D.status.webgpu,gpuError:TROZAL_CANVAS_3D.status.gpuError,statusText:document.getElementById('trozal3DStatus')?.textContent,viewportStatus:document.getElementById('trozal3DViewportStatus')?.textContent,imported,assets:TROZAL_CANVAS_3D.getProject().skeletalAssets.length};
  },bytes);
  if(webgpu.available){assert.equal(webgpu.renderer,'webgpu','Rigged GLB must render on WebGPU when an adapter is available. Diagnostics: '+JSON.stringify(webgpu));assert.equal(webgpu.webgpu,true,'WebGPU device should remain active after skeletal draw. Diagnostics: '+JSON.stringify(webgpu));assert.deepEqual(webgpu.morphWeights,[0.75],'WebGPU fixture must sample the node morph weight. Diagnostics: '+JSON.stringify(webgpu));assert.equal(webgpu.gpuError,null,'WebGPU skeletal frame must complete without validation errors. Diagnostics: '+JSON.stringify(webgpu));assert.match(webgpu.viewportStatus,/WEBGPU/i,'WebGPU must remain the active visible renderer.');assert.equal(webgpu.imported.joints,2);assert.equal(webgpu.assets,1);}
  assert.deepEqual(errors,[],'Unexpected WebGL2 browser errors.');
  assert.deepEqual(gpuErrors,[],'Unexpected WebGPU browser errors.');
  console.log(JSON.stringify({result:'PASS',gpuSkinning:'WebGL2 and optional WebGPU',webgpu,glbImport:'PASS',hierarchy:'PASS',inverseBind:'PASS',animationClip:'PASS',sceneJsonRoundTrip:'PASS',glError:glState.error},null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
