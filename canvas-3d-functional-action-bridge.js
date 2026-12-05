/* TROZAL functional action bridge — real Canvas 3D rig, scene, renderer and runtime handoff. */
(function(root,factory){
  const api=factory(root);
  if(root)root.TROZAL_FUNCTIONAL_ACTION_BRIDGE=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root&&root.document)api.install();
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const byPanel=new WeakMap(),runtimeByPanel=new WeakMap();
const NUM=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
const copy=v=>JSON.parse(JSON.stringify(v));
function norm(v){return String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');}
function resolveBoneTarget(name,available){
 const ids=(available||[]).map(b=>typeof b==='string'?b:String(b.id||b.name||'')).filter(Boolean);
 const wanted=norm(name),direct=ids.find(id=>norm(id)===wanted);
 if(direct)return direct;
 const aliases={
  lefthand:['handl','handleft','handdotl','wristl','wristleft','lefthand'],
  righthand:['handr','handright','handdotr','wristr','wristright','righthand'],
  leftforearm:['forearml','forearmleft','lowerarml','lowerarmleft','armlowerl'],
  rightforearm:['forearmr','forearmright','lowerarmr','lowerarmright','armlowerr'],
  leftupperarm:['upperarml','upperarmleft','arml','armleft'],
  rightupperarm:['upperarmr','upperarmright','armr','armright'],
  leftlowerleg:['shinl','shinleft','lowerlegl','lowerlegleft'],
  rightlowerleg:['shinr','shinright','lowerlegr','lowerlegright'],
  leftfoot:['footl','footleft','anklel','ankleleft','lowerlegl'],
  rightfoot:['footr','footright','ankler','ankleright','lowerlegr'],
  pelvis:['pelvis','hip','hips','root'],
  head:['head','skull'],
  chest:['chest','spine','spine1','spine2','upperbody']
 };
 const candidates=aliases[wanted]||[wanted];
 for(const candidate of candidates){const hit=ids.find(id=>norm(id)===candidate);if(hit)return hit;}
 const fuzzy=ids.find(id=>norm(id).includes(wanted)||wanted.includes(norm(id)));
 return fuzzy||null;
}
function eulerQuaternion(euler){
 const x=NUM(euler&&euler[0]),y=NUM(euler&&euler[1]),z=NUM(euler&&euler[2]);
 const c1=Math.cos(x/2),c2=Math.cos(y/2),c3=Math.cos(z/2),s1=Math.sin(x/2),s2=Math.sin(y/2),s3=Math.sin(z/2);
 return [s1*c2*c3+c1*s2*s3,c1*s2*c3-s1*c2*s3,c1*c2*s3+s1*s2*c3,c1*c2*c3-s1*s2*s3];
}
function interpolateValue(a,b,t){
 if(typeof a==='number'&&typeof b==='number')return a+(b-a)*t;
 if(Array.isArray(a)&&Array.isArray(b))return a.map((v,i)=>interpolateValue(v,b[i]===undefined?v:b[i],t));
 if(a&&b&&typeof a==='object'&&typeof b==='object'){
  const out={};for(const k of new Set([...Object.keys(a),...Object.keys(b)]))out[k]=k in a&&k in b?interpolateValue(a[k],b[k],t):(t<.5?(a[k]??b[k]):(b[k]??a[k]));
  return out;
 }
 return t<.5?a:b;
}
function sampleKeyframes(keys,time,valueKey){
 const sorted=(keys||[]).filter(k=>Number.isFinite(Number(k.time))).slice().sort((a,b)=>Number(a.time)-Number(b.time));
 if(!sorted.length)return null;const t=Math.max(0,NUM(time));
 const value=k=>{if(valueKey)return k[valueKey];const out={...k};delete out.time;return out;};
 if(t<=Number(sorted[0].time))return copy(value(sorted[0]));
 if(t>=Number(sorted[sorted.length-1].time))return copy(value(sorted[sorted.length-1]));
 for(let i=1;i<sorted.length;i++){const a=sorted[i-1],b=sorted[i];if(t<=Number(b.time)){const span=Number(b.time)-Number(a.time),u=span>0?(t-Number(a.time))/span:0;return interpolateValue(value(a),value(b),u);}}
 return null;
}
function workspaceContext(){
 const shared=root.TROZAL_PHASE168_WORKSPACE,workspace=shared&&shared.workspace,renderer=root.TROZAL_CANVAS_3D;
 if(!workspace||typeof workspace.updateBoneTransform!=='function'||typeof workspace.getPoseOverrides!=='function')throw Error('Buat Demo Humanoid di Rig Workspace (Engine Phase 16.8) terlebih dahulu.');
 if(!renderer||typeof renderer.setPhase16RigPose!=='function')throw Error('Canvas 3D rig renderer belum siap.');
 return{workspace,renderer,rigId:shared.rigId};
}
function publishPose(workspace,renderer,rigId){
 const pose=workspace.getPoseOverrides();renderer.setPhase16RigPose(rigId,pose);return pose;
}
function applyBonePoseToWorkspace(bones,workspace,renderer,rigId){
 const rig=workspace.getState().rig,available=rig.bones||[],applied=[],missing=[];
 for(const [name,value] of Object.entries(bones||{})){
  const target=resolveBoneTarget(name,available);if(!target){missing.push(name);continue;}
  workspace.updateBoneTransform(target,{rotation:eulerQuaternion(value)});applied.push(target);
 }
 if(!applied.length)throw Error('Tidak ada bone target yang cocok pada rig aktif: '+missing.join(', '));
 publishPose(workspace,renderer,rigId);
 return{applied,missing,pose:workspace.getPoseOverrides()};
}
function valueVector(value){
 if(Array.isArray(value))return value.slice(0,3).map(v=>NUM(v));
 if(value&&typeof value==='object')return[NUM(value.x),NUM(value.y),NUM(value.z)];
 return null;
}
function applyClipToWorkspace(clip,time,workspace,renderer,rigId,sampler){
 const rig=workspace.getState().rig,available=rig.bones||[],applied=[],missing=[];
 for(const track of clip.tracks||[]){
  if(track.enabled===false||(track.targetType&&track.targetType!=='bone'))continue;
  const target=resolveBoneTarget(track.target,available);if(!target){missing.push(track.target);continue;}
  const value=typeof sampler==='function'?sampler(track,time):sampleKeyframes(track.keyframes,time,'value');
  if(value==null)continue;
  const property=String(track.property||'position');
  if(property==='position'||property==='translation'){
   const v=valueVector(value);if(v)workspace.updateBoneTransform(target,{translation:v});
  }else if(property==='rotation'){
   const v=valueVector(value);if(v)workspace.updateBoneTransform(target,{rotation:Array.isArray(value)&&value.length===4?value:eulerQuaternion(v)});
  }else if(property==='scale'){
   const v=valueVector(value);if(v)workspace.updateBoneTransform(target,{scale:v});
  }else continue;
  applied.push(target);
 }
 if(!applied.length)throw Error('Tidak ada track bone yang dapat diterapkan pada rig aktif. Periksa mapping target clip.');
 publishPose(workspace,renderer,rigId);
 return{time:Number(time)||0,applied,missing,pose:workspace.getPoseOverrides()};
}
function makeActorTransforms(event){
 const ids=Array.isArray(event&&event.actorIds)?event.actorIds.map(String):[];
 const point=valueVector(event&&event.contactPoint)||[0,0,0],distance=Math.max(.1,NUM(event&&event.distance,.8)),progress=Math.max(0,Math.min(1,NUM(event&&event.progress,1))),spacing=distance+(1-progress)*Math.max(.5,distance);
 return ids.map((id,index)=>({id,transform:{x:point[0]+(index-(ids.length-1)/2)*spacing,y:point[1],z:point[2],rx:0,ry:0,rz:0,sx:1,sy:1,sz:1}}));
}
function parsePanel(panel){const area=panel.querySelector('textarea');if(!area)throw Error('Input panel tidak ditemukan.');return JSON.parse(area.value);}
function ensureStatus(panel){
 let out=panel.querySelector('[data-functional-status]');
 if(!out){out=root.document.createElement('div');out.dataset.functionalStatus='true';out.setAttribute('role','status');out.style.cssText='margin-top:8px;padding:8px;border-radius:6px;background:#081b26;color:#bcecff;font:11px/1.45 ui-monospace,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere';panel.appendChild(out);}
 return out;
}
function setStatus(panel,message,error){
 const out=ensureStatus(panel);out.textContent=(error?'GAGAL · ':'BERHASIL · ')+message;out.style.borderLeft=error?'3px solid #ef4444':'3px solid #22c55e';
}
function addTime(panel,initial=0){
 let input=panel.querySelector('[data-functional-time]');
 if(!input){const row=root.document.createElement('label');row.dataset.functionalSettings='true';row.style.cssText='display:flex;align-items:center;gap:8px;margin-top:8px;font-size:11px';row.textContent='Waktu (detik)';input=root.document.createElement('input');input.type='number';input.min='0';input.step='0.05';input.value=String(initial);input.dataset.functionalTime='true';input.style.cssText='width:100px;padding:5px';row.appendChild(input);panel.appendChild(row);}
 return input;
}
function addAction(panel,key,label,handler){
 if(!panel||panel.querySelector('[data-functional-action="'+key+'"]'))return;
 let row=panel.querySelector('[data-functional-actions]');
 if(!row){row=root.document.createElement('div');row.dataset.functionalActions='true';row.style.cssText='display:flex;gap:7px;flex-wrap:wrap;margin-top:8px';panel.appendChild(row);}
 const button=root.document.createElement('button');button.type='button';button.dataset.functionalAction=key;button.textContent=label;
 button.style.cssText='padding:7px 10px;border:1px solid #60a5fa;border-radius:6px;background:#123b58;color:#e0f2fe;font-weight:700;cursor:pointer';
 button.addEventListener('click',async()=>{try{button.disabled=true;const result=await handler();setStatus(panel,typeof result==='string'?result:JSON.stringify(result));}catch(error){setStatus(panel,error&&error.message||String(error),true);}finally{button.disabled=false;}});
 row.appendChild(button);ensureStatus(panel);
}
function timeValue(panel,defaultValue=0){return Math.max(0,NUM(addTime(panel,defaultValue).value,defaultValue));}
function normalizeGraphForRig(graph){
 const out=copy(graph),api=root.TROZAL_ENGINE_PHASE16_9;
 let names=[];try{names=(api&&api.createDemoClips?api.createDemoClips():[]).map(c=>String(c.name).toLowerCase());}catch(_){}
 for(const node of out.nodes||[]){if(node.type!=='clip'||!node.clipId)continue;const name=String(node.clipId),lower=name.toLowerCase();if(names.some(n=>n===lower||n.includes(lower)||lower.includes(n)))continue;
  if(/walk|run|locomotion|gait/.test(lower)&&names.some(n=>n.includes('walk')))node.clipId='Walk Cycle';
  else if(/idle|rest|neutral/.test(lower)&&names.some(n=>n.includes('idle')))node.clipId='Idle';
 }
 return out;
}
function executeGraph(graph,time,events=[]){
 const api=root.TROZAL_ENGINE_PHASE16_22;if(!api||typeof api.createRuntime!=='function')throw Error('Engine Phase 16.22 Live Runtime belum dimuat.');
 const runtime=api.createRuntime({graph:normalizeGraphForRig(graph)});let result,status;try{runtime.attach();result=runtime.tick(time,{events});status=runtime.getStatus();}finally{runtime.detach();}
 return{time:result.time,nodes:(graph.nodes||[]).length,frames:status.frameCount,adapter:status.adapterStatus&&status.adapterStatus.lastStatus||'runtime executed',outputs:result.outputs};
}
async function ensureActorRig(id){
 const canvas=root.TROZAL_CANVAS_3D,rigApi=root.TROZAL_ENGINE_PHASE16_8;if(!canvas||typeof canvas.registerPhase16Rig!=='function'||!rigApi)throw Error('Rig registration API belum tersedia.');
 let status=canvas.getPhase16RigStatus?canvas.getPhase16RigStatus():{},existing=(status.rigs||[]).map(r=>String(r.id||r.rigId||r.name||''));
 if(existing.includes(String(id)))return false;
 const fixture=rigApi.createHumanoidFixture();
 try{await canvas.registerPhase16Rig(String(id),{rig:fixture.rig,geometry:fixture.geometry,color:fixture.color,transform:fixture.transform});return true;}
 catch(error){status=canvas.getPhase16RigStatus?canvas.getPhase16RigStatus():{};existing=(status.rigs||[]).map(r=>String(r.id||r.rigId||r.name||''));if(existing.includes(String(id)))return false;throw error;}
}
async function applyInteractionPlan(plan,time){
 const api=root.TROZAL_ENGINE_PHASE16_19,canvas=root.TROZAL_CANVAS_3D;if(!api)throw Error('Engine Phase 16.19 belum dimuat.');
 const sample=api.sampleInteractions(plan,time);const event=sample[0];if(!event)throw Error('Tidak ada event interaksi aktif pada waktu ini. Geser kontrol Waktu ke rentang start–end event.');
 const placements=makeActorTransforms(event),registered=[];
 for(const item of placements){if(await ensureActorRig(item.id))registered.push(item.id);canvas.setPhase16RigTransform(item.id,item.transform);}
 return{event:event.id,type:event.type,time,actors:placements.map(x=>x.id),newRigs:registered,placements:placements.map(x=>x.transform)};
}
function cameraPoseFromKey(key){
 if(!key)return null;
 let position=valueVector(key.position);
 if(!position&&key.value){position=valueVector(key.value.position)||valueVector(key.value);}
 if(!position)position=valueVector(key);
 const target=valueVector(key.target)||[0,.2,0];
 return position?{position,target,rotation:key.rotation||key.value&&key.value.rotation||null,fov:key.fov||key.value&&key.value.fov}:null;
}
async function applyStage20SceneSample(api,time){const canvas=root.TROZAL_CANVAS_3D;if(!canvas)throw Error('Canvas 3D belum siap.');const pkg=api.createScenePackage({id:'trozal-stage20-live',name:'TROZAL Stage 20 Live Sample',fps:30,duration:2,actors:[{id:'hero',name:'Hero',rigId:'phase16-demo',clipIds:['walk']}],clips:[{id:'walk',fps:30,duration:2}],tracks:{hero:[{time:0,transform:{position:[-1,0,0]}},{time:2,transform:{position:[1,0,0]}}]},cameras:[{id:'camera-main'}],lights:[{id:'key-light'}],assets:[],markers:[{id:'start',time:0},{id:'contact',time:1}]});const sample=api.sampleScene(pkg,time),actor=pkg.actors[0],transform=sample.actors[actor.id]||{};await ensureActorRig(actor.id);const position=valueVector(transform.position)||[0,0,0];canvas.setPhase16RigTransform(actor.id,{x:position[0],y:position[1],z:position[2],rx:NUM(transform.rotation&&transform.rotation[0]),ry:NUM(transform.rotation&&transform.rotation[1]),rz:NUM(transform.rotation&&transform.rotation[2]),sx:1,sy:1,sz:1});return{package:pkg.type,actor:actor.id,time:sample.time,frame:sample.frame,transform:position,activeRig:true};}
async function runPhysicsInterchange(input,time=1){
 const packageApi=root.TROZAL_TC3D_STAGE20_PHYSICS,engine=root.TROZAL_ENGINE_PHASE16_16_COMPLETION,canvas=root.TROZAL_CANVAS_3D;
 if(!packageApi||!engine||!canvas||typeof canvas.getProject!=='function'||typeof canvas.applyProjectAsync!=='function')throw Error('Stage20 Physics / Phase16.16 / Canvas3D runtime belum siap.');
 const pkg=packageApi.parsePhysicsPackage(input),duration=Number(pkg.timing.duration),t=Math.max(0,Math.min(duration,NUM(time,1))),fps=Math.max(1,Number(pkg.timing.fps)||30);
 if(!pkg.rigidBodies.length)throw Error('Physics package belum memiliki rigid body.');
 const bodyById=new Map(pkg.rigidBodies.map(b=>[String(b.id),b]));
 const bodies=pkg.rigidBodies.map(b=>({id:String(b.id),position:valueVector(b.position)||[0,1,0],velocity:valueVector(b.velocity)||[0,0,0],mass:NUM(b.mass,1),radius:Math.max(.02,NUM(b.radius,.12)),restitution:NUM(b.restitution,.1),fixed:(b.mode||'dynamic')!=='dynamic'}));
 const constraints=pkg.joints.map(j=>({id:String(j.id),a:String(j.bodyA),b:String(j.bodyB),restLength:NUM(j.restLength,.5),stiffness:NUM(j.stiffness,.9),minDistance:j.minDistance,maxDistance:j.maxDistance}));
 const colliders=pkg.colliders.map(c=>{const body=c.bodyId&&bodyById.get(String(c.bodyId)),center=valueVector(c.center)||(body&&valueVector(body.position))||[0,0,0];return{id:String(c.id),type:c.shape==='plane'?'plane':'sphere',center,normal:valueVector(c.normal)||[0,1,0],radius:Math.max(.02,NUM(c.radius,NUM(c.size,.5)*.5))};});
 const chains=[...(pkg.cloth||[]),...(pkg.hair||[])].filter(c=>Array.isArray(c.points)&&c.points.length>=2).map(c=>({id:String(c.id),kind:pkg.cloth.includes(c)?'cloth':'hair',points:c.points,segmentLength:NUM(c.segmentLength,.2),stiffness:NUM(c.stiffness,.8),damping:NUM(c.damping,.04)}));
 if(pkg.softBodies.length)throw Error('Soft-body point topology belum didukung oleh solver Phase16.16; import body/chain saja, bukan klaim soft-body mesh.');
 const sim=engine.createSimulation({gravity:pkg.settings.gravity,groundY:0});
 sim.setState({bodies,constraints,colliders,chains});
 const steps=Math.max(1,Math.min(240,Math.ceil((t||1/fps)/.05))),dt=(t>0?t:1/fps)/steps;
 let frame;for(let i=0;i<steps;i++)frame=sim.step(dt,{iterations:pkg.settings.solverIterations});
 const snapshot=frame.state,project=JSON.parse(JSON.stringify(canvas.getProject())),objects=Array.isArray(project.objects)?project.objects:[],byId=new Map(objects.map(o=>[String(o.id),o]));let created=0,updated=0;
 const upsert=(id,name,position,radius,color)=>{let o=byId.get(id);if(!o){if(objects.length>=100)throw Error('Canvas 3D membatasi preview physics maksimal 100 objek.');o={id,name,type:'sphere',x:0,y:0,z:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1,color,metallic:.05,roughness:.8,emission:0,materialPreset:'custom',animation:'none',speed:.5,amount:.5,parentId:null,keyframes:[]};objects.push(o);byId.set(id,o);created++;}else updated++;o.x=position[0];o.y=position[1];o.z=position[2];o.sx=o.sy=o.sz=radius;return o;};
 for(const body of snapshot.bodies)upsert('tc3d-physics-'+body.id,'Physics · '+body.id,body.position,body.radius,'#f59e0b');
 for(const chain of snapshot.chains)chain.points.forEach((point,i)=>upsert('tc3d-physics-'+chain.id+'-'+i,chain.kind+' · '+(i+1),point,.045,chain.kind==='cloth'?'#38bdf8':'#a78bfa'));
 project.objects=objects;await canvas.applyProjectAsync(project);
 return{valid:true,elapsed:snapshot.elapsed,steps,bodyCount:snapshot.bodies.length,chainCount:snapshot.chains.length,collisions:frame.diagnostics.collisions,createdObjects:created,updatedObjects:updated,stable:frame.diagnostics.stable,visualization:'Canvas 3D sphere proxies for rigid bodies and chain points; external cloth/soft-body mesh topology is not fabricated.'};
}
async function applyActorProxies(packageProject){
 const canvas=root.TROZAL_CANVAS_3D;if(!canvas||typeof canvas.getProject!=='function'||typeof canvas.applyProjectAsync!=='function')throw Error('Canvas 3D scene import API belum siap.');
 const current=canvas.getProject(),actors=Array.isArray(packageProject.actors)?packageProject.actors:[];
 if(!actors.length)throw Error('Paket ini belum berisi actors untuk dibuatkan preview scene.');
 const project=copy(current),existing=new Set((project.objects||[]).map(o=>String(o.id)));
 const types=new Set(['cube','sphere','torus','cylinder','cone','plane']);
 for(const actor of actors){const id='tc3d-actor-'+String(actor.id||'actor-'+(project.objects.length+1));if(existing.has(id))continue;
  const position=valueVector(actor.position||actor.transform&&actor.transform.position)||[0,0,0],transform=actor.transform||{},type=types.has(actor.primitive||actor.type)?(actor.primitive||actor.type):'cube';
  project.objects.push({id,name:String(actor.name||actor.id||'TC3D Actor').slice(0,40),type,x:position[0],y:position[1],z:position[2],rx:0,ry:0,rz:0,sx:NUM(transform.scale&&transform.scale[0],1),sy:NUM(transform.scale&&transform.scale[1],1),sz:NUM(transform.scale&&transform.scale[2],1),color:/^#[0-9a-f]{6}$/i.test(actor.color||'')?actor.color:'#46b8d4',metallic:.2,roughness:.5,emission:0,materialPreset:'custom',animation:'none',speed:.5,amount:.5,parentId:null,keyframes:[]});
  existing.add(id);if(project.objects.length>=100)break;
 }
 if(project.objects.length>100)throw Error('Batas Canvas 3D adalah 100 objek.');
 await canvas.applyProjectAsync(project);return{importedActors:Math.min(actors.length,project.objects.length-(current.objects||[]).length),note:'Actor proxies dibuat sebagai objek Canvas 3D; mesh/rig binary eksternal tetap mengikuti asset reference paket.'};
}
const LOWER_STAGE_SAMPLE={
 assetPayload:{format:'TC3D',schemaVersion:'1.4.0',name:'Stage 10 Sample Prop',scene:{objects:[{id:'asset-primitive',name:'Imported Prop',type:'cube',transform:{position:[0,.45,0],rotation:[0,0,0],scale:[.7,.7,.7]}}]}},
 targetObjectId:'',
 texture:{id:'stage11-sample-texture',name:'Stage 11 Sample Texture Reference',uri:'asset:stage11-sample-texture'},
 material:{id:'stage11-sample-material',name:'Stage 11 Sample Material',baseColorFactor:[.24,.66,.9,1],metallicFactor:.3,roughnessFactor:.38,baseColorTexture:'stage11-sample-texture'},
 tc3dDocument:{format:'TC3D',schemaVersion:'1.4.0',metadata:{producer:'TROZAL MOTION',createdAt:'2026-01-01T00:00:00.000Z'},scene:{objects:[]},assets:[],animations:[],extensions:{trozalSkeleton:{skeletons:[{id:'stage16-demo-skeleton',bones:[{id:'pelvis',translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1]},{id:'spine',parentId:'pelvis',translation:[0,.5,0],rotation:[0,0,0,1],scale:[1,1,1]},{id:'head',parentId:'spine',translation:[0,.45,0],rotation:[0,0,0,1],scale:[1,1,1]}]}],skins:[]},trozalMotion:{clips:[{id:'stage16-demo-clip',name:'Stage 16 Demo Motion',skeletonId:'stage16-demo-skeleton',duration:1,tracks:[{id:'pelvis-translation',target:'pelvis',path:'translation',keys:[{time:0,value:[0,0,0]},{time:1,value:[.25,0,0]}]},{id:'spine-rotation',target:'spine',path:'rotation',keys:[{time:0,value:[0,0,0,1]},{time:1,value:[0,0,.18,.984]}]}],events:[]}],retargetMaps:[]}}}
};
function ensureLowerStageWorkspace(){
 if(!root.document)return null;const d=root.document,host=d.getElementById('trozal3DLeft'),anchor=d.getElementById('trozal3DTC3DPanel');
 if(!host||d.getElementById('tc3dStage1016Workspace'))return d.getElementById('tc3dStage1016Workspace');
 const p=d.createElement('section');p.id='tc3dStage1016Workspace';p.setAttribute('aria-label','TC3D Stages 10 to 17 asset, material, skeleton and motion workspace');
 p.style.cssText='margin:10px 0;padding:11px;border:1px solid #38bdf8;border-radius:10px;background:linear-gradient(145deg,#102f45,#15243a);color:#e5f5ff';
 const h=d.createElement('h3');h.textContent='TC3D STAGES 10–17 · ASSET / MATERIAL / SKELETON / MOTION';h.style.cssText='margin:0 0 6px;color:#7dd3fc;font-size:11px;letter-spacing:.06em';
 const info=d.createElement('p');info.textContent='Asset assembly, PBR resource registry, skeleton validation, motion interchange, and export manifest';info.style.cssText='margin:0 0 8px;font-size:10px;opacity:.8';
 const area=d.createElement('textarea');area.rows=12;area.setAttribute('aria-label','TC3D lower stages input JSON');area.style.cssText='width:100%;box-sizing:border-box;background:#101827;color:#e5e7eb;border:1px solid #386b8b;border-radius:6px;padding:8px;font:10px/1.45 ui-monospace,monospace';area.value=JSON.stringify(LOWER_STAGE_SAMPLE,null,2);
 p.append(h,info,area);if(anchor&&anchor.parentNode===host)host.insertBefore(p,anchor.nextSibling);else host.insertBefore(p,host.firstChild);
 return p;
}
function currentTc3dDocument(){
 const canvas=root.TROZAL_CANVAS_3D,adapter=root.TROZAL_TC3D_STAGE14,fmt=root.TROZAL_CANVAS3D;
 if(!canvas||!adapter||!fmt||typeof canvas.getProject!=='function'||typeof fmt.fromProject!=='function')throw Error('Canvas 3D / TC3D Stage14 converter belum siap.');
 const legacy=fmt.fromProject(canvas.getProject());return adapter.createDocument(legacy.scene||legacy,{assets:legacy.assets||[],animations:legacy.animations||[]});
}
function validateLowerStageExtensions(input){
 const doc=input.tc3dDocument||input.document;if(!doc)throw Error('tc3dDocument tidak tersedia.');
 const skeleton=root.TROZAL_TC3D_STAGE15.read(doc),motion=root.TROZAL_TC3D_STAGE16.read(doc);root.TROZAL_TC3D_INTERCHANGE_REGISTRY=copy(doc.extensions||{});
 return{valid:true,skeletonCount:skeleton.skeletons.length,skinCount:skeleton.skins.length,clipCount:motion.clips.length,retargetMapCount:motion.retargetMaps.length};
}
async function importStage10Asset(input){
 const api=root.TROZAL_TC3D_STAGE10,interchange=root.TROZAL_TC3D_STAGE14,payload=input.assetPayload;
 if(!api||!interchange||!payload)throw Error('Stage10 Asset Assembly API atau assetPayload belum tersedia.');
 const doc=currentTc3dDocument(),result=api.importAsset(doc,payload,{name:payload.name||'Imported TC3D Asset'});
 const validation=api.validateAssembly(result.document);await interchange.importToCanvas(result.document);root.TROZAL_TC3D_ASSET_REGISTRY=copy(result.document.assets||[]);
 return{imported:true,asset:result.asset.name,importedCount:result.importedCount,sceneObjects:validation.objectCount};
}
async function applyStage11Material(input){
 const api=root.TROZAL_TC3D_STAGE11,canvas=root.TROZAL_CANVAS_3D;if(!api||!canvas)throw Error('Stage11 Material / Canvas3D API belum siap.');
 const doc=currentTc3dDocument();let next=doc,textureCount=0;
 if(input.texture){next=api.addTexture(next,input.texture).document;textureCount=api.registry(next).textures.length;}
 const material=input.material;if(!material)throw Error('Material PBR tidak tersedia pada input.');
 next=api.addMaterial(next,material).document;
 const project=canvas.getProject(),targetId=String(input.targetObjectId||project.selected||(project.objects||[])[0]?.id||''),target=(project.objects||[]).find(o=>String(o.id)===targetId);
 if(!target)throw Error('Pilih atau isi targetObjectId dari objek Canvas 3D yang aktif.');
 next=api.relink(next,targetId,material.id).document;const validation=api.validate(next);
 const factor=material.baseColorFactor||material.baseColor||[.5,.5,.5,1],hex='#'+factor.slice(0,3).map(v=>Math.round(Math.max(0,Math.min(1,Number(v)||0))*255).toString(16).padStart(2,'0')).join('');
 target.color=hex;target.metallic=NUM(material.metallicFactor,.2);target.roughness=NUM(material.roughnessFactor,.5);target.materialPreset='custom';target.materialId=material.id;
 await canvas.applyProjectAsync(project);
 root.TROZAL_TC3D_RESOURCE_REGISTRY={materials:validation.materialCount,textures:validation.textureCount,document:next};
 return{applied:true,targetObject:targetId,materialId:material.id,color:hex,metallic:target.metallic,roughness:target.roughness,textureReferences:textureCount,registry:validation,note:input.texture?'Texture reference registered in TC3D; bitmap sampling still depends on a renderer texture loader.':'PBR material values applied to the live Canvas 3D object.'};
}
function buildStage17Manifest(){
 const api=root.TROZAL_TC3D_STAGE17,canvas=root.TROZAL_CANVAS_3D;if(!api||!canvas)throw Error('Stage17 export manifest API belum siap.');
 const input=JSON.parse(root.document.getElementById('tc3dStage1016Workspace').querySelector('textarea').value),settings=input.exportSettings||{},manifest=api.createManifest(canvas.getProject(),settings),textValue=api.serializeManifest(manifest);
 const blob=new Blob([textValue],{type:'application/vnd.trozal.tc3d-export-manifest+json'}),url=URL.createObjectURL(blob),a=root.document.createElement('a');a.href=url;a.download='trozal-tc3d-export-manifest.json';a.click();root.setTimeout(()=>URL.revokeObjectURL(url),1200);
 return{downloaded:true,format:manifest.export.format,resolution:manifest.export.width+'x'+manifest.export.height,fps:manifest.export.fps,frameCount:manifest.export.frameCount,videoCodec:manifest.export.videoCodec,notice:'Manifest metadata generated; media rendering remains in Build ProRes.'};
}
function applyStage16Motion(input,time){
 const api=root.TROZAL_TC3D_STAGE16,stage15=root.TROZAL_TC3D_STAGE15;if(!api||!stage15)throw Error('Stage15/16 interchange API belum siap.');
 const doc=input.tc3dDocument||input.document;if(!doc)throw Error('TC3D skeleton/motion document tidak tersedia.');
 const skeleton=stage15.read(doc),motion=api.read(doc),clip=motion.clips[0];if(!skeleton.skeletons.length||!clip)throw Error('Dokumen belum memiliki skeleton dan motion clip.');
 const env=workspaceContext(),retarget=motion.retargetMaps.find(m=>m.sourceSkeletonId===clip.skeletonId),tracks=(clip.tracks||[]).filter(t=>t.path!=='weights').map(track=>({targetType:'bone',target:retarget&&retarget.bones&&retarget.bones[track.target]||track.target,property:track.path==='translation'?'position':track.path,keyframes:track.keys.map(k=>({time:k.time,value:k.value}))}));
 root.TROZAL_TC3D_INTERCHANGE_REGISTRY=copy(doc.extensions||{});const result=applyClipToWorkspace({duration:clip.duration,fps:clip.fps||30,tracks},time,env.workspace,env.renderer,env.rigId);
 return{clip:clip.name,skeleton:skeleton.skeletons[0].id,time:result.time,appliedBones:result.applied,missingBones:result.missing};
}
function installPanelActions(){
 if(!root.document)return;const d=root.document;const lower=ensureLowerStageWorkspace();
 if(lower){addTime(lower,.5);addAction(lower,'tc3d10-asset-import','Stage 10 · Import Asset to Scene',()=>importStage10Asset(parsePanel(lower)));addAction(lower,'tc3d11-material-apply','Stage 11 · Apply PBR Material',()=>applyStage11Material(parsePanel(lower)));addAction(lower,'tc3d15-16-validate','Stage 15–16 · Validate Skeleton & Motion',()=>validateLowerStageExtensions(parsePanel(lower)));addAction(lower,'tc3d17-manifest','Stage 17 · Download Export Manifest',()=>buildStage17Manifest());addAction(lower,'tc3d16-motion-apply','Stage 16 · Apply Motion Clip to Rig',()=>applyStage16Motion(parsePanel(lower),timeValue(lower,.5)));}
 const p17=d.getElementById('trozalPhase1617CharacterPanel');
 if(p17)addAction(p17,'phase1617-apply','Terapkan Pose ke Rig',()=>{const env=workspaceContext(),api=root.TROZAL_ENGINE_PHASE16_17,rig=env.workspace.getState().rig;const result=api.createCharacterMotion({rig}).evaluate(parsePanel(p17),root.performance?root.performance.now()/1000:0);const applied=applyBonePoseToWorkspace(result.bones,env.workspace,env.renderer,env.rigId);let morphCount=0;const morphFn=env.renderer.setPhase16RigMorphWeights||env.renderer.setRigMorphWeights;if(typeof morphFn==='function'){morphFn.call(env.renderer,env.rigId,result.morphs);morphCount=Object.keys(result.morphs||{}).length;}return{boneTransforms:applied.applied,missingBones:applied.missing,morphTargetsApplied:morphCount,morphTargetsGenerated:Object.keys(result.morphs||{}).length};});
 const p18=d.getElementById('trozalPhase1618MotionReconstructionPanel');
 if(p18){addTime(p18,.033);addAction(p18,'phase1618-apply','Reconstruct & Terapkan Pose',()=>{const env=workspaceContext(),api=root.TROZAL_ENGINE_PHASE16_18,clip=api.createMotionReconstructor().reconstruct(parsePanel(p18));const applied=applyClipToWorkspace(clip,timeValue(p18,.033),env.workspace,env.renderer,env.rigId,api.sampleTrack);return{clipDuration:clip.duration,fps:clip.fps,appliedBones:applied.applied,missingBones:applied.missing,diagnostics:clip.diagnostics};});}
 const p19=d.getElementById('trozalPhase1619InteractionPanel');
 if(p19){addTime(p19,0);addAction(p19,'phase1619-apply','Jalankan Interaksi Aktor',async()=>{const api=root.TROZAL_ENGINE_PHASE16_19,plan=api.createInteractionPlan(parsePanel(p19));return applyInteractionPlan(plan,timeValue(p19,0));});}
 const p20=d.getElementById('trozalPhase1620CinematicPanel');
 if(p20){addTime(p20,2);addAction(p20,'phase1620-camera','Terapkan Camera Track ke Viewport',()=>{const api=root.TROZAL_ENGINE_PHASE16_20,canvas=root.TROZAL_CANVAS_3D,doc=parsePanel(p20),t=timeValue(p20,2);const sample=api.sampleCinematicSequence(doc,t),track=doc.cameraTracks.find(x=>!sample.shots.length||x.cameraId===sample.shots[0].cameraId)||doc.cameraTracks[0],key=track&&api.sampleCameraTrack(track,t);if(!key)throw Error('Camera keyframe tidak ditemukan pada waktu tersebut.');if(typeof canvas.setCameraPose!=='function')throw Error('Camera Pose Adapter belum tersedia pada Canvas 3D.');canvas.setCameraPose(cameraPoseFromKey(key));return{time:t,shot:sample.shots[0]&&sample.shots[0].id,camera:track.cameraId,pose:cameraPoseFromKey(key)};});}
 const p21=d.getElementById('trozalPhase1621MotionGraphPanel');
 if(p21){addTime(p21,1);addAction(p21,'phase1621-run','Jalankan Graph ke Rig Aktif',()=>executeGraph(parsePanel(p21),timeValue(p21,1),['impact']));}
 const p23=d.getElementById('trozalPhase1623AdaptivePanel');
 if(p23)addAction(p23,'phase1623-apply','Terapkan Variasi ke Rig',()=>{const env=workspaceContext(),api=root.TROZAL_ENGINE_PHASE16_23,amp=NUM(p23.querySelector('[data-amplitude]')&&p23.querySelector('[data-amplitude]').value,.15),freq=NUM(p23.querySelector('[data-frequency]')&&p23.querySelector('[data-frequency]').value,1),seed=p23.querySelector('[data-seed]')&&p23.querySelector('[data-seed]').value||'trozal-1623',motion=api.synthesizeMotion({x:0,y:0,z:0,rotationY:0},{seed,amplitude:amp,frequency:freq,time:1.25}),rig=env.workspace.getState().rig,ids=rig.bones||[],pelvis=resolveBoneTarget('pelvis',ids)||resolveBoneTarget('root',ids);if(!pelvis)throw Error('Bone root/pelvis tidak ditemukan.');const current=env.workspace.getPoseOverrides()[pelvis],translation=current.translation||[0,0,0],v=motion.values;env.workspace.updateBoneTransform(pelvis,{translation:[v.x,v.y,v.z],rotation:eulerQuaternion([0,v.rotationY,0])});publishPose(env.workspace,env.renderer,env.rigId);return{seed,amplitude:amp,frequency:freq,appliedBone:pelvis,variation:motion.values};});
 const p29=d.getElementById('tc3dStage29PortabilityPanel');
 if(p29){addTime(p29,1);addAction(p29,'tc3d29-run','Validate & Jalankan Portable Runtime',()=>{const stage29=root.TROZAL_TC3D_STAGE29,stage28=root.TROZAL_TC3D_STAGE28,manifest=parsePanel(p29),backend=p29.querySelector('[data-backend]')&&p29.querySelector('[data-backend]').value,report=stage29.validatePortability(manifest,{backend});if(!report.valid)throw Error('Portability validation failed: '+report.issues.map(x=>x.code).join(', '));const input=copy(manifest);if(input.source&&input.source.graph)input.source.graph=normalizeGraphForRig(input.source.graph);const runtime=stage28.createRuntime(input);let result,status;try{runtime.attach();result=runtime.tick(timeValue(p29,1),{events:[]});status=runtime.getStatus();}finally{runtime.detach();}return{valid:true,backend,graphNodes:result.order.length,frameCount:status.frameCount,adapter:status.adapterStatus&&status.adapterStatus.lastStatus};});}
 const p27=d.getElementById('tc3dStage27MotionGraphPanel');
 if(p27)addAction(p27,'tc3d27-run','Build Package & Jalankan Graph',()=>{const api=root.TROZAL_TC3D_STAGE27,pkg=api.createPackage(parsePanel(p27)),graph=pkg.project.motionGraph,result=executeGraph(graph,1,[]);return{package:pkg.format,stats:pkg.manifest.stats,runtime:result};});
 const p26=d.getElementById('tc3dStage26CinematicSequencePanel');
 if(p26){addTime(p26,1);addAction(p26,'tc3d26-camera','Build Sequence & Terapkan Kamera',()=>{const api=root.TROZAL_TC3D_STAGE26,canvas=root.TROZAL_CANVAS_3D,pkg=api.createPackage(parsePanel(p26)),scene=pkg.project,t=timeValue(p26,1),track=scene.cameraTracks[0],key=track&&sampleKeyframes(track.keys,t,null);if(!key)throw Error('Camera track tidak berisi keyframe yang dapat disampling.');const pose=cameraPoseFromKey(key);if(!pose||typeof canvas.setCameraPose!=='function')throw Error('Camera Pose Adapter tidak tersedia.');canvas.setCameraPose(pose);return{package:pkg.format,time:t,camera:track.cameraId,pose};});}
 const p20physics=d.getElementById('trozal3DPhysicsInterchange20');if(p20physics){addTime(p20physics,1);addAction(p20physics,'tc3d20-physics-run','Simulate & Apply to Canvas 3D',()=>runPhysicsInterchange(parsePanel(p20physics),timeValue(p20physics,1)));}
 const p25=d.getElementById('tc3dStage25UniversalPackagePanel');
 if(p25)addAction(p25,'tc3d25-scene','Import Actor Proxies ke Scene',async()=>{const api=root.TROZAL_TC3D_STAGE25,input=parsePanel(p25),pkg=api.createPackage(input);const applied=await applyActorProxies(pkg.project);return{package:pkg.format,stats:pkg.manifest.stats,...applied};});
 const p24=d.getElementById('tc3dStage24CinematicScenePanel');
 if(p24){addTime(p24,2);addAction(p24,'tc3d24-camera','Terapkan Shot & Camera ke Viewport',()=>{const api=root.TROZAL_TC3D_STAGE24,canvas=root.TROZAL_CANVAS_3D,scene=parsePanel(p24),t=timeValue(p24,2),sample=api.sampleShot(scene,t),shot=(scene.shots||[]).find(s=>s.id===sample.id)||scene.shots&&scene.shots.find(s=>t>=s.start&&t<s.end);let key=sample.camera||null;if(!key&&shot&&shot.cameraTrack){const keys=shot.cameraTrack.keyframes||shot.cameraTrack.keys||[];key=sampleKeyframes(keys,t,'value');}const pose=cameraPoseFromKey(key);if(!pose)throw Error('Shot aktif tidak memiliki camera keyframe yang dapat diterapkan.');if(typeof canvas.setCameraPose!=='function')throw Error('Camera Pose Adapter tidak tersedia.');canvas.setCameraPose(pose);return{shot:sample.id,time:t,camera:sample.cameraId||shot&&shot.cameraId,pose};});}
 const p23tc=d.getElementById('tc3dStage23RecoveryPanel');
 if(p23tc){addTime(p23tc,0);addAction(p23tc,'tc3d23-apply','Recover & Terapkan Motion ke Rig',()=>{const api=root.TROZAL_TC3D_STAGE23,env=workspaceContext(),result=api.recoverAnimationPackage(parsePanel(p23tc)),doc=result.document||result.recovered&&result.recovered.document||result.recovered;if(!doc||!Array.isArray(doc.tracks))throw Error('Recovery selesai, tetapi package tidak memiliki bone tracks yang dapat diterapkan.');const applied=applyClipToWorkspace(doc,timeValue(p23tc,0),env.workspace,env.renderer,env.rigId);return{valid:result.validation&&result.validation.valid,repairs:result.repairs||[],appliedBones:applied.applied,missingBones:applied.missing};});}
 const p22=d.getElementById('tc3dStage22ImportPanel');
 if(p22)addAction(p22,'tc3d22-import','Convert & Import ke Canvas 3D',async()=>{const api=root.TROZAL_TC3D_STAGE22,htmlAdapter=root.TROZAL_HTML_TO_TC3D,tc=root.TROZAL_CANVAS3D_TC3D,canvas=root.TROZAL_CANVAS_3D;if(!api||!htmlAdapter||!tc||typeof tc.toProject!=='function')throw Error('HTML-to-TC3D adapter belum siap.');const source=p22.querySelector('textarea').value,result=api.convertHTML(source,htmlAdapter),project=tc.toProject(result.document);await canvas.applyProjectAsync(project);return{target:result.targetFormat,objects:result.report.objects,confidence:result.confidence,imported:true,warnings:result.report.warnings||[]};});
 const p21tc=d.getElementById('tc3dStage21Panel');
 if(p21tc)addAction(p21tc,'tc3d21-renderer','Negotiate & Terapkan Renderer',async()=>{const api=root.TC3DStage21RendererInterchange,canvas=root.TROZAL_CANVAS_3D;if(!api||!canvas)throw Error('Renderer interchange API belum siap.');const requested=p21tc.querySelector('select').value,candidate=requested==='multi-render'?'auto':requested;let firstError=null;try{await canvas.setRenderer(candidate);}catch(error){firstError=error;await canvas.setRenderer('auto');}const active=canvas.status.renderer,negotiated=api.negotiate({renderer:requested},{webgpu:active==='webgpu',webgl2:active==='webgl2',webgl1:active==='webgl1',canvas2d:active==='canvas2d','multi-render':false}),pkg=api.createPackage(canvas.getProject(),{renderer:active});return{requested,active,fallback:!!firstError||active!==candidate,reason:firstError&&firstError.message||null,package:pkg.format,rendererStatus:canvas.status};});
 const p20tc=d.getElementById('trozal3DTC3DScene20');
 if(p20tc){addTime(p20tc,1);addAction(p20tc,'tc3d20-apply','Run Scene Sample on Active Actor Rig',async()=>applyStage20SceneSample(root.TROZAL_TC3D_STAGE20,timeValue(p20tc,1)));}
 const p19tc=d.getElementById('trozal3DTC3DMotion19');
 if(p19tc)addAction(p19tc,'tc3d19-apply','Apply Sample Clip to Active Rig',()=>{const api=root.TROZAL_TC3D_STAGE19,env=workspaceContext(),clip=api.createMotionClip({name:'TROZAL Stage 19 Sample',tracks:{pelvis:[{time:0,value:[0,0,0]},{time:1,value:[.25,0,0]}]},events:[{time:.5,type:'foot-contact',side:'left'}]});const normalized={tracks:[{targetType:'bone',target:'pelvis',property:'position',keyframes:clip.tracks.pelvis.map(k=>({time:k.time,value:k.value}))}]};const applied=applyClipToWorkspace(normalized,1,env.workspace,env.renderer,env.rigId);return{clip:clip.name,appliedBones:applied.applied};});
}
let observer=null,scheduled=false;
function install(){
 if(!root.document)return false;
 const run=()=>{scheduled=false;installPanelActions();};
 run();
 if(!observer&&root.document.body&&typeof root.MutationObserver==='function'){observer=new root.MutationObserver(()=>{if(scheduled)return;scheduled=true;Promise.resolve().then(run);});observer.observe(root.document.body,{childList:true,subtree:true});}
 return true;
}
return Object.freeze({VERSION:'1.0.0',resolveBoneTarget,eulerQuaternion,sampleKeyframes,makeActorTransforms,applyBonePoseToWorkspace,applyClipToWorkspace,executeGraph,applyStage20SceneSample,runPhysicsInterchange,validateLowerStageExtensions,importStage10Asset,applyStage11Material,applyStage16Motion,buildStage17Manifest,install,installPanelActions});
});