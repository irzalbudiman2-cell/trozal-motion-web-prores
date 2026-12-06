'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bridge=require('../canvas-3d-functional-action-bridge.js');
const phase17=require('../canvas-3d-engine-phase16-17-advanced-character-motion.js');
const stage18=require('../tc3d-stage18-gait-interchange.js');
const physicsPackage=require('../tc3d-stage20-physics-simulation-interchange.js');
const physicsEngine=require('../canvas-3d-engine-phase16-16-physics-completion.js');
const stage15=require('../tc3d-stage15-skeleton-interchange.js');
const stage16=require('../tc3d-stage16-motion-interchange.js');
const stage10=require('../tc3d-stage10-asset-assembly.js');
const stage11=require('../tc3d-stage11-material-texture.js');
const stage14=require('../tc3d-stage14-interchange.js');
const stage17=require('../tc3d-stage17-export-manifest.js');

test('resolves expressive feature names to actual humanoid rig bone ids',()=>{
 const rig=[{id:'pelvis'},{id:'spine'},{id:'head'},{id:'upperArmL'},{id:'forearmL'},{id:'upperArmR'},{id:'forearmR'},{id:'lowerLegL'}];
 assert.equal(bridge.resolveBoneTarget('leftUpperArm',rig),'upperArmL');
 assert.equal(bridge.resolveBoneTarget('leftForearm',rig),'forearmL');
 assert.equal(bridge.resolveBoneTarget('leftHand',rig),null);
 assert.equal(bridge.resolveBoneTarget('chest',rig),'spine');
 assert.equal(bridge.resolveBoneTarget('leftLowerLeg',rig),'lowerLegL');
});


test('Phase 16.17 reads rig bone ids and creates retargetable expressive transforms',()=>{
 const engine=phase17.createCharacterMotion({rig:{bones:[{id:'head'},{id:'spine'},{id:'forearmL'},{id:'forearmR'}]}});
 const result=engine.evaluate({leftGesture:'wave',rightGesture:'open',headTilt:.1},.5);
 assert.deepEqual(Object.keys(result.bones),['head','chest','leftForearm','rightForearm']);
 assert.deepEqual(result.diagnostics.unknownRigBones,[]);
});


test('Stage 18 gait profile applies cycle settings, speed, phase and stabilization',()=>{
 const profile=stage18.createGaitProfile({cycleDuration:1.6,stanceRatio:.7,strideLength:1.1,speed:1.5,phaseOffset:.25,stabilization:{footLock:.8,balance:.9,pelvisDamping:.5,groundHeight:.02}});
 const calls=[],gait={configure:v=>calls.push(['configure',v]),setSpeed:v=>calls.push(['speed',v]),seek:v=>calls.push(['seek',v])},stabilizer={configure:v=>calls.push(['stabilizer',v])};
 const result=stage18.applyGaitProfile(profile,{gaitController:gait,stabilizer});
 assert.equal(result.applied,true);assert.deepEqual(calls.map(x=>x[0]),['configure','speed','seek','stabilizer']);
 assert.deepEqual(calls[0][1],{cycleDuration:1.6,stanceRatio:.7,strideLength:1.1,speed:1.5});assert.equal(calls[2][1],.4);
});
test('Phase 16.11 gait controller updates cycle configuration from imported profile',()=>{
 const gait=require('../canvas-3d-engine-phase16-11-gait-cycle.js').createGaitController();
 const state=gait.configure({cycleDuration:1.5,stanceRatio:.7,strideLength:1.1,speed:1.4});
 assert.equal(state.cycleDuration,1.5);assert.equal(state.stanceRatio,.7);assert.equal(state.strideLength,1.1);assert.equal(state.speed,1.4);
});
test('Stage20 physics package executes Phase16.16 simulation and creates visible Canvas3D bodies',async()=>{
 const pkg=physicsPackage.createPhysicsPackage({duration:2,fps:30,rigidBodies:[{id:'ball',mass:1,mode:'dynamic',position:[0,1,0],velocity:[0,0,0],radius:.1}],colliders:[],joints:[],softBodies:[],cloth:[],hair:[],caches:[]});
 let applied=null;const previous={stage:globalThis.TROZAL_TC3D_STAGE20_PHYSICS,engine:globalThis.TROZAL_ENGINE_PHASE16_16_COMPLETION,canvas:globalThis.TROZAL_CANVAS_3D};
 globalThis.TROZAL_TC3D_STAGE20_PHYSICS=physicsPackage;globalThis.TROZAL_ENGINE_PHASE16_16_COMPLETION=physicsEngine;globalThis.TROZAL_CANVAS_3D={getProject:()=>({objects:[],fps:30,duration:2}),applyProjectAsync:async p=>{applied=p;}};
 try{const result=await bridge.runPhysicsInterchange(pkg,.5);assert.equal(result.valid,true);assert.equal(result.bodyCount,1);assert.ok(result.elapsed>0);assert.ok(applied.objects.some(o=>o.id==='tc3d-physics-ball'&&o.type==='sphere'));assert.ok(applied.objects[0].y<1);}
 finally{if(previous.stage===undefined)delete globalThis.TROZAL_TC3D_STAGE20_PHYSICS;else globalThis.TROZAL_TC3D_STAGE20_PHYSICS=previous.stage;if(previous.engine===undefined)delete globalThis.TROZAL_ENGINE_PHASE16_16_COMPLETION;else globalThis.TROZAL_ENGINE_PHASE16_16_COMPLETION=previous.engine;if(previous.canvas===undefined)delete globalThis.TROZAL_CANVAS_3D;else globalThis.TROZAL_CANVAS_3D=previous.canvas;}
});


test('Stage 10 assembles imported TC3D asset objects with collision-safe IDs',()=>{
 const base=stage14.createDocument({objects:[]});
 const asset={format:'TC3D',scene:{objects:[{id:'box',type:'cube'},{id:'sphere',type:'sphere',parentId:'box'}]}};
 const result=stage10.importAsset(base,asset,{name:'Test Asset'});
 assert.equal(result.importedCount,2);assert.equal(result.document.scene.objects.length,2);
 assert.notEqual(result.document.scene.objects[0].id,'box');
 assert.equal(stage10.validateAssembly(result.document).valid,true);
});

test('Stage 11 registers textures, applies PBR material references and validates links',()=>{
 const doc=stage14.createDocument({objects:[{id:'cube'}]});
 const withTexture=stage11.addTexture(doc,{id:'surface-map',uri:'asset:surface-map'}).document;
 const withMaterial=stage11.addMaterial(withTexture,{id:'metal',baseColorTexture:'surface-map',metallicFactor:.4,roughnessFactor:.3}).document;
 const linked=stage11.relink(withMaterial,'cube','metal').document;
 const result=stage11.validate(linked);
 assert.equal(result.valid,true);assert.equal(result.materialCount,1);assert.equal(result.textureCount,1);assert.equal(result.linkedObjects,1);
});

test('Stage 15 and 16 validate skeleton and motion interchange and retarget a sampled clip',()=>{
 const doc=stage14.createDocument({objects:[]});
 const skeleton={skeletons:[{id:'source-rig',bones:[{id:'pelvis',translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1]},{id:'spine',parentId:'pelvis',translation:[0,.5,0],rotation:[0,0,0,1],scale:[1,1,1]}]}],skins:[]};
 stage15.attach(doc,skeleton);
 stage16.attach(doc,{clips:[{id:'walk',name:'Walk',skeletonId:'source-rig',duration:1,tracks:[{id:'root-motion',target:'pelvis',path:'translation',keys:[{time:0,value:[0,0,0]},{time:1,value:[1,0,0]}]}],events:[]}],retargetMaps:[{id:'source-to-target',sourceSkeletonId:'source-rig',targetSkeletonId:'active-rig',bones:{pelvis:'pelvis'}}]});
 assert.equal(stage15.read(doc).skeletons.length,1);
 assert.equal(stage16.read(doc).clips.length,1);
 const bones=[{id:'pelvis'}],pose={pelvis:{translation:[0,0,0],rotation:[0,0,0,1]}};
 const workspace={getState:()=>({rig:{bones}}),updateBoneTransform:(id,patch)=>{pose[id]={...pose[id],...patch};},getPoseOverrides:()=>JSON.parse(JSON.stringify(pose))};
 const applied=bridge.applyClipToWorkspace({tracks:[{targetType:'bone',target:'pelvis',property:'position',keyframes:[{time:0,value:[0,0,0]},{time:1,value:[1,0,0]}]}]},.5,workspace,{setPhase16RigPose(){}},'rig');
 assert.deepEqual(applied.applied,['pelvis']);assert.deepEqual(pose.pelvis.translation,[.5,0,0]);
});


test('Stage 17 creates a validated export manifest without replacing Build ProRes media rendering',()=>{
 const manifest=stage17.createManifest({objects:[{id:'cube'}],fps:30,duration:2},{format:'prores4444',fps:30,width:1920,height:1080,startFrame:0,endFrame:59});
 const validation=stage17.validateManifest(manifest);
 assert.equal(validation.valid,true);
 assert.equal(manifest.export.videoCodec,'prores_ks');
 assert.equal(manifest.export.pixelFormat,'yuva444p10le');
 assert.equal(manifest.export.frameCount,60);
});


test('Stage14 export preserves imported TC3D asset, PBR and skeleton/motion registries',()=>{
 const previous={canvas:globalThis.TROZAL_CANVAS_3D,converter:globalThis.TROZAL_CANVAS3D,assets:globalThis.TROZAL_TC3D_ASSET_REGISTRY,resources:globalThis.TROZAL_TC3D_RESOURCE_REGISTRY,extensions:globalThis.TROZAL_TC3D_INTERCHANGE_REGISTRY};
 globalThis.TROZAL_CANVAS_3D={getProject:()=>({objects:[{id:'asset-1'}],fps:30,duration:2})};
 globalThis.TROZAL_CANVAS3D={fromProject:()=>({scene:{objects:[{id:'asset-1'}]},assets:[],animations:[]})};
 globalThis.TROZAL_TC3D_ASSET_REGISTRY=[{id:'asset-a',name:'Asset A',objectIds:['asset-1','deleted']}];
 globalThis.TROZAL_TC3D_RESOURCE_REGISTRY={document:{materials:[{id:'pbr-a',baseColorFactor:[1,0,0,1]}],textures:[{id:'tex-a',uri:'asset:tex-a'}]}};
 globalThis.TROZAL_TC3D_INTERCHANGE_REGISTRY={trozalSkeleton:{skeletons:[{id:'rig-a',bones:[{id:'pelvis'}]}],skins:[]},trozalMotion:{clips:[],retargetMaps:[]}};
 try{const doc=stage14.exportFromCanvas();assert.equal(doc.assets.length,1);assert.deepEqual(doc.assets[0].objectIds,['asset-1']);assert.equal(doc.materials[0].id,'pbr-a');assert.equal(doc.textures[0].id,'tex-a');assert.ok(doc.extensions.trozalSkeleton);assert.ok(doc.extensions.trozalMotion);}
 finally{for(const [k,v] of Object.entries({TROZAL_CANVAS_3D:previous.canvas,TROZAL_CANVAS3D:previous.converter,TROZAL_TC3D_ASSET_REGISTRY:previous.assets,TROZAL_TC3D_RESOURCE_REGISTRY:previous.resources,TROZAL_TC3D_INTERCHANGE_REGISTRY:previous.extensions})){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});


test('Stage14 imports PBR references and applies live material values to Canvas3D objects',async()=>{
 const doc=stage14.createDocument({objects:[{id:'cube',materialId:'mat-red'}]});
 doc.materials=[{id:'mat-red',baseColorFactor:[1,.2,.1,1],metallicFactor:.8,roughnessFactor:.15}];
 doc.textures=[{id:'tex-red',uri:'asset:tex-red'}];
 const previous={canvas:globalThis.TROZAL_CANVAS_3D,converter:globalThis.TROZAL_CANVAS3D,resources:globalThis.TROZAL_TC3D_RESOURCE_REGISTRY};
 let applied=null;globalThis.TROZAL_CANVAS_3D={applyProjectAsync:async p=>{applied=p;}};
 globalThis.TROZAL_CANVAS3D={toProject:()=>({objects:[{id:'cube'}]})};
 try{const result=await stage14.importToCanvas(doc);assert.equal(result.materialCount,1);assert.equal(result.textureCount,1);assert.equal(applied.objects[0].color,'#ff331a');assert.equal(applied.objects[0].metallic,.8);assert.equal(applied.objects[0].roughness,.15);assert.equal(globalThis.TROZAL_TC3D_RESOURCE_REGISTRY.materials,1);}
 finally{for(const [k,v] of Object.entries({TROZAL_CANVAS_3D:previous.canvas,TROZAL_CANVAS3D:previous.converter,TROZAL_TC3D_RESOURCE_REGISTRY:previous.resources})){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});

test('converts Euler angles to a normalized quaternion',()=>{
 assert.deepEqual(bridge.eulerQuaternion([0,0,0]),[0,0,0,1]);
 const q=bridge.eulerQuaternion([0,0,Math.PI/2]);
 assert.ok(Math.abs(q[2]-Math.SQRT1_2)<1e-10);
 assert.ok(Math.abs(q[3]-Math.SQRT1_2)<1e-10);
});

test('samples keyframes deterministically and interpolates vectors',()=>{
 const keys=[{time:1,value:[2,4,6]},{time:0,value:[0,0,0]}];
 assert.deepEqual(bridge.sampleKeyframes(keys,.5,'value'),[1,2,3]);
 assert.deepEqual(bridge.sampleKeyframes(keys,-1,'value'),[0,0,0]);
 assert.deepEqual(bridge.sampleKeyframes(keys,2,'value'),[2,4,6]);
});

test('maps Phase 16.17 expressive poses to the live rig and publishes them',()=>{
 const bones=[{id:'head'},{id:'forearmL'}],pose={head:{translation:[0,0,0],rotation:[0,0,0,1]},forearmL:{translation:[0,0,0],rotation:[0,0,0,1]}};
 const calls=[];const workspace={getState:()=>({rig:{bones}}),updateBoneTransform:(id,patch)=>{pose[id]={...pose[id],...patch};calls.push([id,patch]);},getPoseOverrides:()=>JSON.parse(JSON.stringify(pose))};
 let published=null;const result=bridge.applyBonePoseToWorkspace({head:[0,0,.2],leftForearm:[0,0,.4],leftHand:[0,0,.1]},workspace,{setPhase16RigPose:(id,p)=>{published={id,p};}},'demo');
 assert.deepEqual(result.applied,['head','forearmL']);assert.deepEqual(result.missing,['leftHand']);assert.equal(calls.length,2);assert.equal(published.id,'demo');assert.deepEqual(published.p,pose);
});

test('applies reconstructed clip keyframes to a bone transform',()=>{
 const bones=[{id:'pelvis'}],pose={pelvis:{translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1]}};
 const workspace={getState:()=>({rig:{bones}}),updateBoneTransform:(id,patch)=>{pose[id]={...pose[id],...patch};},getPoseOverrides:()=>JSON.parse(JSON.stringify(pose))};
 let pushed=false;const result=bridge.applyClipToWorkspace({tracks:[{targetType:'bone',target:'pelvis',property:'position',keyframes:[{time:0,value:[0,0,0]},{time:1,value:[2,0,0]}]}]},.5,workspace,{setPhase16RigPose:()=>{pushed=true;}},'demo',(track,time)=>bridge.sampleKeyframes(track.keyframes,time,'value'));
 assert.deepEqual(result.applied,['pelvis']);assert.deepEqual(pose.pelvis.translation,[1,0,0]);assert.equal(pushed,true);
});

test('interaction placements move actors toward contact as event progress advances',()=>{
 const start=bridge.makeActorTransforms({actorIds:['hero','partner'],distance:1,contactPoint:[0,1,0],progress:0});
 const finish=bridge.makeActorTransforms({actorIds:['hero','partner'],distance:1,contactPoint:[0,1,0],progress:1});
 assert.deepEqual(start.map(x=>x.transform.x),[-1,1]);assert.deepEqual(finish.map(x=>x.transform.x),[-.5,.5]);assert.equal(finish[0].transform.y,1);
});

test('executes graph through Phase 16.22 and always detaches runtime',()=>{
 const calls=[];globalThis.TROZAL_ENGINE_PHASE16_22={createRuntime:()=>({attach(){calls.push('attach');},tick(time,context){calls.push(['tick',time,context.events]);return{time,outputs:{out:true}};},getStatus(){return{frameCount:1,adapterStatus:{lastStatus:'pose-applied'}};},detach(){calls.push('detach');}})};
 try{const result=bridge.executeGraph({nodes:[{id:'walk',type:'clip',clipId:'walk-cycle'},{id:'out',type:'output'}],edges:[{from:'walk',to:'out'}]},1,['impact']);assert.equal(result.adapter,'pose-applied');assert.deepEqual(calls.map(x=>Array.isArray(x)?x[0]:x),['attach','tick','detach']);}
 finally{delete globalThis.TROZAL_ENGINE_PHASE16_22;}
});
