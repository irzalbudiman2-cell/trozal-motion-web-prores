/* Engine Phase 16.24 — deterministic full-body constraint orchestration with a built-in pose solver. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE16_24=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const TYPES=new Set(['foot-lock','balance','reach','joint-limit','pelvis-stabilize','collision-avoidance','custom']);
const finite=v=>Number.isFinite(Number(v));
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(finite)?v.map(Number):null;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s),len=a=>Math.hypot(...a);
function validateConstraintSet(input={}){
 const doc=clone(input),issues=[],warnings=[],items=Array.isArray(doc.constraints)?doc.constraints:[],ids=new Set(),map=new Map(),deps=new Map();
 const addIssue=(code,path,severity='error')=>(severity==='warning'?warnings:issues).push({code,path,severity});
 items.forEach((c,i)=>{const p='constraints['+i+']',id=String(c.id||'');if(!id)addIssue('missing-constraint-id',p+'.id');else if(ids.has(id))addIssue('duplicate-constraint-id',p+'.id');ids.add(id);map.set(id,c);deps.set(id,[]);if(!TYPES.has(String(c.type||'')))addIssue('unsupported-constraint-type',p+'.type');if(!finite(c.weight??1)||Number(c.weight??1)<0||Number(c.weight??1)>1)addIssue('invalid-constraint-weight',p+'.weight');if(c.iterations!==undefined&&(!Number.isInteger(Number(c.iterations))||Number(c.iterations)<1||Number(c.iterations)>32))addIssue('invalid-constraint-iterations',p+'.iterations');if(c.priority!==undefined&&!finite(c.priority))addIssue('invalid-constraint-priority',p+'.priority');if(c.dependencies!==undefined&&!Array.isArray(c.dependencies))addIssue('invalid-constraint-dependencies',p+'.dependencies');});
 items.forEach((c,i)=>(Array.isArray(c.dependencies)?c.dependencies:[]).forEach((d,j)=>{if(!ids.has(d))addIssue('unknown-constraint-dependency','constraints['+i+'].dependencies['+j+']');else deps.get(c.id).push(d);}));
 const indegree=new Map([...ids].map(id=>[id,(deps.get(id)||[]).length])),queue=[...ids].filter(id=>indegree.get(id)===0).sort((a,b)=>(Number(map.get(a).priority)||0)-(Number(map.get(b).priority)||0)||a.localeCompare(b)),order=[];
 while(queue.length){const id=queue.shift();order.push(id);for(const c of items){if((c.dependencies||[]).includes(id)){indegree.set(c.id,indegree.get(c.id)-1);if(indegree.get(c.id)===0){queue.push(c.id);queue.sort((a,b)=>(Number(map.get(a).priority)||0)-(Number(map.get(b).priority)||0)||a.localeCompare(b));}}}}
 if(order.length!==ids.size)addIssue('constraint-dependency-cycle','constraints');
 const body=doc.body&&typeof doc.body==='object'?doc.body:{};
 if(body.skeletonId!==undefined&&!String(body.skeletonId))addIssue('invalid-skeleton-id','body.skeletonId');
 if(items.length>0&&!body.skeletonId)addIssue('missing-body-skeleton-reference','body.skeletonId','warning');
 if(items.some(c=>c.type==='foot-lock')&&items.some(c=>c.type==='collision-avoidance'))addIssue('contact-collision-coupling-review','constraints','warning');
 if(doc.pose!==undefined&&(!doc.pose||!Array.isArray(doc.pose.bodies)))addIssue('invalid-pose-bodies','pose.bodies');
 if(Array.isArray(doc.pose?.bodies)){const bodyIds=new Set();doc.pose.bodies.forEach((b,i)=>{if(!b.id||bodyIds.has(String(b.id)))addIssue('invalid-or-duplicate-pose-body','pose.bodies['+i+'].id');bodyIds.add(String(b.id));if(!vec(b.position))addIssue('invalid-pose-position','pose.bodies['+i+'].position');});}
 return{valid:issues.length===0,issues,warnings,order,stats:{constraints:items.length,bodyParts:new Set(items.map(c=>c.bodyPart).filter(Boolean)).size},document:doc};
}
function solveBuiltinConstraint(c,pose,context={}){
 const bodies=pose&&Array.isArray(pose.bodies)?pose.bodies:[],find=id=>bodies.find(b=>String(b.id)===String(id)),weight=Math.max(0,Math.min(1,Number(c.weight??1))),changed=[];
 const move=(body,target)=>{if(!body||body.fixed||!vec(target))return;const from=vec(body.position);if(!from)return;body.position=add(from,mul(sub(target,from),weight));changed.push(body.id);};
 const id=c.bodyId||c.bodyPart||c.a,body=find(id);
 if(c.type==='foot-lock'){const target=c.targetPosition||context.contacts?.[id]||body?.contactPosition;if(target)move(body,target);else if(body&&body.contact===true){body.position[1]=Number(body.groundY??0);changed.push(body.id);}}
 else if(c.type==='pelvis-stabilize'||c.type==='balance'){const target=c.targetPosition||context.balanceTarget||body?.balanceTarget;if(target)move(body,target);else if(c.type==='balance'&&Array.isArray(context.supportCenter)&&body){const p=vec(body.position);if(p){move(body,[context.supportCenter[0],p[1],context.supportCenter[2]]);}}}
 else if(c.type==='reach'||c.type==='joint-limit'||c.type==='collision-avoidance'){
  const a=find(c.a||c.parentId),b=find(c.b||c.childId);if(a&&b&&!a.fixed&&!b.fixed){const pa=vec(a.position),pb=vec(b.position);if(pa&&pb){const delta=sub(pb,pa),distance=len(delta),direction=distance>1e-8?mul(delta,1/distance):[0,1,0];let target=c.restLength==null?distance:Number(c.restLength);if(c.type==='joint-limit'){if(c.minDistance!=null)target=Math.max(target,Number(c.minDistance));if(c.maxDistance!=null)target=Math.min(target,Number(c.maxDistance));}if(c.type==='collision-avoidance')target=Math.max(target,Number(c.radiusA||a.radius||0)+Number(c.radiusB||b.radius||0));if(Number.isFinite(target)&&Math.abs(distance-target)>1e-7){const correction=mul(direction,(distance-target)*weight*.5);a.position=add(pa,correction);b.position=sub(pb,correction);changed.push(a.id,b.id);}}}}
 else if(c.type==='custom'&&typeof context.solveCustom==='function'){const result=context.solveCustom(c,pose);if(result&&Array.isArray(result.changed))changed.push(...result.changed);}
 return [...new Set(changed)];
}
function createOrchestrator(options={}){
 const input=options.constraintSet||{constraints:[]},check=validateConstraintSet(input);if(!check.valid)throw Error('invalid-full-body-constraint-set:'+check.issues.map(x=>x.code).join(','));
 const adapters=options.adapters||{};let target=null,last=null;
 function solve(time,context={}){
  const t=Number(time);if(!Number.isFinite(t)||t<0)throw Error('invalid-constraint-time');
  const pose=clone(context.pose||check.document.pose||{bodies:[]}),results=[],changed=[];
  for(const id of check.order){const c=check.document.constraints.find(x=>x.id===id),iterations=Number(c.iterations)||1;let state={constraint:c,input:pose,weight:Number(c.weight??1),time:t};
   for(let pass=0;pass<iterations;pass++){let next;const fn=adapters.solveConstraint;if(typeof fn==='function')next=fn(state,{target,time:t,pass,iterationCount:iterations,context,previous:results});else{const touched=solveBuiltinConstraint(c,pose,context);changed.push(...touched);next={...state,pose,changed:touched};}if(next!==undefined)state=next;}
   results.push({id,type:c.type,priority:Number(c.priority)||0,iterations,weight:Number(c.weight??1),changed:state.changed||[],executed:true});
  }
  const report={time:t,skeletonId:check.document.body&&check.document.body.skeletonId||null,order:check.order.slice(),constraints:results,pose,changedBodies:[...new Set(changed)],deterministic:true,executed:true};if(typeof adapters.applyPose==='function')adapters.applyPose(report,{target,context});if(typeof adapters.afterSolve==='function')adapters.afterSolve(report);last=report;return report;
 }
 return Object.freeze({attach:t=>{target=t??null;if(typeof adapters.attach==='function')adapters.attach(target);return{attached:true};},detach:()=>{if(target===null)return false;if(typeof adapters.detach==='function')adapters.detach(target,last);target=null;return true;},solve,getState:()=>({attached:target!==null,last})});
}
function mountPanel(){if(typeof document==='undefined'||document.getElementById('trozalPhase1624ConstraintPanel'))return false;const host=document.getElementById('trozal3DStageDock');if(!host)return false;const p=document.createElement('section');p.id='trozalPhase1624ConstraintPanel';p.className='panel workspace-panel';p.style.cssText='border-left:4px solid #84cc16;padding:12px;margin:10px 0;background:#1e2b16;color:#ecfccb;border-radius:8px';p.innerHTML='<h3>Engine Phase 16.24 · Full-Body Constraint Orchestration</h3><p>Validate dependency order, then execute foot-lock, balance, reach, joint limits and pelvis stabilization against a live pose.</p><textarea data-set rows="12" style="width:100%">{"body":{"skeletonId":"active-rig"},"pose":{"bodies":[{"id":"pelvis","position":[0,1,0],"mass":4},{"id":"foot","position":[0,0.15,0],"mass":1,"contact":true},{"id":"hand","position":[0.8,1.4,0],"mass":1}]},"constraints":[{"id":"foot","type":"foot-lock","bodyId":"foot","targetPosition":[0,0.08,0],"weight":1,"priority":1},{"id":"balance","type":"balance","bodyId":"pelvis","targetPosition":[0,1.05,0],"weight":0.8,"priority":2,"dependencies":["foot"]},{"id":"reach","type":"reach","a":"pelvis","b":"hand","restLength":1.1,"weight":0.7,"priority":3,"dependencies":["balance"]}]}</textarea><div style="display:flex;gap:7px;flex-wrap:wrap"><button type="button" data-validate>Validate constraint order</button><button type="button" data-run>Run full-body solver</button></div><output aria-live="polite">Ready · validate the graph or execute the built-in pose solver.</output>';host.appendChild(p);const input=p.querySelector('textarea'),out=p.querySelector('output');p.querySelector('[data-validate]').addEventListener('click',()=>{try{const v=validateConstraintSet(JSON.parse(input.value));out.textContent=v.valid?'VALID · '+v.order.length+' constraints ordered · '+v.order.join(' → '):'INVALID · '+v.issues.map(x=>x.code).join(', ');}catch(e){out.textContent='VALIDATION ERROR · '+e.message;}});p.querySelector('[data-run]').addEventListener('click',()=>{try{const config=JSON.parse(input.value),solver=createOrchestrator({constraintSet:config}),result=solver.solve(1/60,{pose:config.pose});const coords=result.pose.bodies.map(b=>b.id+' ['+b.position.map(v=>Number(v).toFixed(3)).join(', ')+']').join(' · ');out.textContent='SOLVER EXECUTED · '+result.constraints.length+' constraints · '+result.changedBodies.length+' body updates · '+coords;}catch(e){out.textContent='SOLVER ERROR · '+e.message;}});return true;}
if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
return Object.freeze({VERSION:'16.24.1',CONSTRAINT_TYPES:Object.freeze([...TYPES]),validateConstraintSet,createOrchestrator,mountPanel});
});

/* TROZAL MOTION — live feature application bridge for Engine 16.17–16.23 and TC3D 21–29. */
(function(root){
'use strict';
if(root.__TROZAL_LIVE_FEATURE_BRIDGES__)return;
root.__TROZAL_LIVE_FEATURE_BRIDGES__=true;
const $=(a,b)=>typeof a==='string'?(b&&typeof b.querySelector==='function'?b:root.document).querySelector(a):a.querySelector(b);
const output=(panel,message)=>{const out=panel.querySelector('output,[data-report]');if(out)out.textContent=String(message);else panel.dataset.liveStatus=String(message);};
const canvas=()=>{const api=root.TROZAL_CANVAS_3D;if(!api)throw Error('Buka Canvas 3D terlebih dahulu.');return api;};
const sharedRig=()=>{const s=root.TROZAL_PHASE168_WORKSPACE;if(!s?.workspace||!s.rigId)throw Error('Buat Demo Humanoid pada Rig Workspace terlebih dahulu.');return s;};
const ids=workspace=>new Set(workspace.getState().rig.bones.map(b=>b.id));
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
function quatEuler([x=0,y=0,z=0]){
 const c1=Math.cos(x/2),c2=Math.cos(y/2),c3=Math.cos(z/2),s1=Math.sin(x/2),s2=Math.sin(y/2),s3=Math.sin(z/2);
 return[s1*c2*c3-c1*s2*s3,c1*s2*c3+s1*c2*s3,c1*c2*s3-s1*s2*c3,c1*c2*c3+s1*s2*s3];
}
function quatZ(degrees){const h=Number(degrees)*Math.PI/360;return[0,0,Math.sin(h),Math.cos(h)];}
function applyCharacterMotion(motion,bindings={}){
 const s=bindings.shared||sharedRig(),renderer=bindings.renderer||canvas(),workspace=s.workspace,available=ids(workspace),alias={
  head:['head'],chest:['chest','spine','spine_02'],
  leftHand:['hand.L','handL','leftHand','forearmL'],leftForearm:['forearm.L','forearmL','upperArmL'],
  rightHand:['hand.R','handR','rightHand','forearmR'],rightForearm:['forearm.R','forearmR','upperArmR']
 },applied=[],skipped=[];
 for(const [name,item] of Object.entries(motion?.bones||{})){
  const target=(alias[name]||[name]).find(id=>available.has(id));
  if(!target){skipped.push(name);continue;}
  workspace.updateBoneTransform(target,{rotation:quatEuler(item.rotation||[0,0,0])});applied.push({source:name,bone:target});
 }
 if(!applied.length)throw Error('Tidak ada joint dari hasil karakter yang cocok dengan rig aktif.');
 renderer.setPhase16RigPose(s.rigId,workspace.getPoseOverrides());
 return{applied,skipped,morphs:Object.keys(motion?.morphs||{}),morphsApplied:false,warning:'Morph wajah memerlukan rig dengan morph targets; rig demo saat ini hanya menerima transform tulang.'};
}
function samplePosition(track,time){
 const keys=track?.keyframes||[];if(!keys.length)return null;
 if(time<=Number(keys[0].time))return keys[0].value;
 if(time>=Number(keys[keys.length-1].time))return keys[keys.length-1].value;
 for(let i=1;i<keys.length;i++)if(time<=Number(keys[i].time)){
  const a=keys[i-1],b=keys[i],u=(time-Number(a.time))/(Number(b.time)-Number(a.time)||1),av=a.value,bv=b.value;
  if(Array.isArray(av)&&Array.isArray(bv))return av.map((v,i)=>Number(v)+(Number(bv[i])-Number(v))*u);if(av&&bv&&typeof av==='object')return Object.fromEntries(Object.keys(av).map(k=>[k,Number(av[k])+(Number(bv[k]??av[k])-Number(av[k]))*u]));
  return Number(av)+(Number(bv)-Number(av))*u;
 }
 return null;
}
function applyReconstructionFrame(clip,time,bindings={}){
 const s=bindings.shared||sharedRig(),renderer=bindings.renderer||canvas(),workspace=s.workspace,rig=workspace.getState().rig,bones=new Map(rig.bones.map(b=>[b.id,b])),worldCache=new Map();
 function world(id,visiting=new Set()){
  if(worldCache.has(id))return worldCache.get(id);
  const b=bones.get(id);if(!b)return[0,0,0];
  if(visiting.has(id))throw Error('Rig parent cycle at '+id);visiting.add(id);
  const parent=b.parentId?world(b.parentId,visiting):[0,0,0],v=add(parent,b.translation||[0,0,0]);visiting.delete(id);worldCache.set(id,v);return v;
 }
 const rootBone=bones.has('pelvis')?'pelvis':rig.bones[0]?.id,rootWorld=world(rootBone),applied=[],skipped=[];
 for(const track of clip?.tracks||[]){
  if(track.targetType&&track.targetType!=='bone')continue;
  const target=String(track.target||''),bone=bones.get(target),value=samplePosition(track,Number(time));
  if(!bone||!value||!Number.isFinite(Number(value.x))||!Number.isFinite(Number(value.y))||!Number.isFinite(Number(value.z))){skipped.push(target);continue;}
  const desired=[rootWorld[0]+Number(value.x),rootWorld[1]-Number(value.y),rootWorld[2]+Number(value.z)];
  const parentWorld=bone.parentId?world(bone.parentId):[0,0,0],local=sub(desired,parentWorld);
  workspace.updateBoneTransform(target,{translation:local});applied.push(target);
 }
 if(!applied.length)throw Error('Tidak ada track rekonstruksi yang dapat diterapkan ke tulang rig aktif.');
 renderer.setPhase16RigPose(s.rigId,workspace.getPoseOverrides());
 return{time:Number(time),applied,skipped};
}
function applyCameraPosition(position,renderer=canvas()){
 if(!Array.isArray(position)||position.length!==3||position.some(v=>!Number.isFinite(Number(v))))throw Error('Camera position must be a finite xyz vector.');
 const project=renderer.getProject(),old=project.camera||{yaw:0,pitch:.2,distance:7,projection:'perspective',orthoScale:4.8,target:[0,.2,0]},target=Array.isArray(old.target)?old.target:[0,.2,0],offset=position.map((v,i)=>Number(v)-Number(target[i]||0)),distance=Math.max(.2,Math.hypot(...offset));
 const camera={...old,yaw:Math.atan2(offset[0],offset[2]),pitch:Math.asin(Math.max(-.999,Math.min(.999,offset[1]/distance))),distance};
 renderer.applyProject({...project,camera});
 return{camera,position:position.map(Number),fovApplied:false};
}
function applyCinematicFrame(sequence,time,renderer=canvas()){
 const api=root.TROZAL_ENGINE_PHASE16_20;if(!api)throw Error('Engine Phase 16.20 belum dimuat.');
 const sample=api.sampleCinematicSequence(sequence,time),shot=sample.shots[0];if(!shot)throw Error('Tidak ada shot aktif pada waktu tersebut.');
 const track=sample.cameraTracks.find(x=>x.cameraId===shot.cameraId)||sample.cameraTracks[0];if(!track?.key?.position)throw Error('Shot aktif belum memiliki camera track dengan position.');
 return{shotId:shot.id,camera:applyCameraPosition(track.key.position,renderer),time:Number(time)};
}
function applyAdaptiveVariation(variation,bindings={}){
 const renderer=bindings.renderer||canvas(),s=bindings.shared||sharedRig(),status=renderer.getPhase16RigStatus(),entry=(status.rigs||[]).find(x=>x.id===s.rigId);
 const base=entry?.transform||{},v=variation?.values||{},patch={};
 for(const key of ['x','y','z','rx','ry','rz'])if(Number.isFinite(Number(v[key])))patch[key]=Number(v[key]);
 if(!Object.keys(patch).length)throw Error('Variation does not contain a rig transform.');
 renderer.setPhase16RigTransform(s.rigId,{...base,...patch});return{rigId:s.rigId,transform:patch,deterministic:variation.deterministic===true};
}
async function activateRenderer(choice,renderer=canvas()){
 const requested=choice==='multi-render'?'auto':choice;
 try{await renderer.setRenderer(requested);}catch(error){await renderer.setRenderer('auto');return{requested,active:renderer.status.renderer,fallback:true,reason:error.message};}
 return{requested:choice,active:renderer.status.renderer,fallback:choice==='multi-render'||requested!==renderer.status.renderer,reason:choice==='multi-render'?'Canvas 3D currently activates one renderer at a time; multi-render is negotiated as the active auto renderer.':null};
}
async function createInteractionSession(plan,options={}){
 const renderer=options.renderer||canvas(),phase168=options.phase168||root.TROZAL_ENGINE_PHASE16_8;
 if(!phase168?.createHumanoidFixture||!phase168?.createWorkspace)throw Error('Engine Phase 16.8 Rig Workspace belum tersedia.');
 if(!Array.isArray(plan?.actors)||plan.actors.length<2)throw Error('Interaction plan membutuhkan sedikitnya dua aktor.');
 const existing=options.shared||root.TROZAL_PHASE168_WORKSPACE,targets=new Map(),owned=[];
 const registered=new Set((renderer.getPhase16RigStatus().rigs||[]).map(x=>x.id));
 async function addActor(actor,index){
  if(index===0&&existing?.workspace&&existing.rigId&&registered.has(existing.rigId)){const initial=(renderer.getPhase16RigStatus().rigs||[]).find(x=>x.id===existing.rigId)?.transform||{};targets.set(actor.id,{workspace:existing.workspace,rigId:existing.rigId,owned:false,initial:{...initial},initialPose:existing.workspace.getPoseOverrides()});return;}
  const fixture=phase168.createHumanoidFixture(),workspace=phase168.createWorkspace(fixture.rig,fixture.geometry),rigId='phase1619-'+String(actor.id).replace(/[^a-z0-9_-]/gi,'-')+'-'+Math.random().toString(36).slice(2,7);
  try{await renderer.registerPhase16Rig(rigId,{rig:fixture.rig,geometry:fixture.geometry,color:fixture.color,transform:fixture.transform});}
  catch(error){workspace.dispose();throw error;}
  const entry=(renderer.getPhase16RigStatus().rigs||[]).find(x=>x.id===rigId);
  targets.set(actor.id,{workspace,rigId,owned:true,initial:entry?.transform||{x:0,y:0,z:0,rx:0,ry:0,rz:0}});
  owned.push({workspace,rigId});
 }
 for(let i=0;i<plan.actors.length;i++)await addActor(plan.actors[i],i);
 function apply(time){
  const active=(root.TROZAL_ENGINE_PHASE16_19||{}).sampleInteractions(plan,time)||[],n=plan.actors.length;
  plan.actors.forEach((actor,i)=>{
   const target=targets.get(actor.id);if(!target)return;
   const event=active.find(e=>e.actorIds.includes(actor.id)),side=i-(n-1)/2,baseX=side*1.15;
   let x=baseX,z=0,arm=0;
   if(event){
    const p=Math.max(0,Math.min(1,event.progress));
    if(event.type==='contact'||event.type==='handoff'||event.type==='coordinated')x=baseX*(1-p)+side*.28*p;
    else if(event.type==='chase')x=baseX*(1-p*.35)+side*.35*p;
    else if(event.type==='fight'){x=baseX*(1-p*.35);z=(i%2?1:-1)*Math.sin(p*Math.PI)*.24;arm=(i%2?1:-1)*(18+24*Math.sin(p*Math.PI*2));}
    else if(event.type==='formation')x=baseX;
   }
   renderer.setPhase16RigTransform(target.rigId,{x,y:0,z,rx:0,ry:0,rz:0});
   if(event&&event.type!=='formation'){
    const ws=target.workspace;
    for(const [id,deg] of [['upperArmL',arm||-18],['upperArmR',arm||18]])if(ids(ws).has(id))ws.updateBoneTransform(id,{rotation:quatZ(deg)});
    renderer.setPhase16RigPose(target.rigId,ws.getPoseOverrides());
   }
  });
  return{time:Number(time),activeEvents:active,actors:plan.actors.map(a=>({id:a.id,rigId:targets.get(a.id)?.rigId||null}))};
 }
 function dispose(){for(const item of owned){renderer.removePhase16Rig(item.rigId);item.workspace.dispose();}owned.length=0;for(const target of targets.values())if(!target.owned){if(target.initial)renderer.setPhase16RigTransform(target.rigId,target.initial);if(target.initialPose)renderer.setPhase16RigPose(target.rigId,target.initialPose);}}
 return{apply,dispose,targets};
}

function createStage18GaitRuntime(profile,bindings={}){
 const profileApi=bindings.profileApi||root.TROZAL_TC3D_STAGE18,gaitApi=bindings.gaitApi||root.TROZAL_ENGINE_PHASE16_11,stabilizerApi=bindings.stabilizerApi||root.TROZAL_ENGINE_PHASE16_12_GAIT;
 if(!profileApi?.parseGaitProfile||!gaitApi?.createGaitController||!stabilizerApi?.createGaitStabilizer)throw Error('Stage 18, Engine 16.11 and 16.12 gait modules must be loaded.');
 const p=profileApi.parseGaitProfile(profile),gait=gaitApi.createGaitController({cycleDuration:p.gait.cycleDuration,stanceRatio:p.gait.stanceRatio,strideLength:p.gait.strideLength,speed:p.gait.speed}),stabilizer=stabilizerApi.createGaitStabilizer(p.stabilization);
 const applied=profileApi.applyGaitProfile(p,{gaitController:gait,stabilizer}),shared=bindings.shared||(bindings.renderer?sharedRig():null),renderer=bindings.renderer||(shared?canvas():null),initialTransform=shared&&renderer?(renderer.getPhase16RigStatus().rigs||[]).find(x=>x.id===shared.rigId)?.transform||null:null,initialPose=shared?.workspace?.getPoseOverrides?.()||null;
 return{profile:p,gait,stabilizer,applied,shared,renderer,initialTransform:initialTransform&&{...initialTransform},initialPose,dispose(){gait.reset();stabilizer.reset();if(shared&&renderer){shared.workspace.resetPose?.();if(initialPose)renderer.setPhase16RigPose(shared.rigId,initialPose);if(initialTransform)renderer.setPhase16RigTransform(shared.rigId,initialTransform);}}};
}
function applyStage18GaitFrame(runtime,delta,bindings={}){
 if(!runtime?.gait||!runtime?.stabilizer)throw Error('Stage 18 gait runtime is not attached.');
 const s=runtime.shared||bindings.shared||sharedRig(),renderer=runtime.renderer||bindings.renderer||canvas(),gait=runtime.gait.update(delta),rigStatus=renderer.getPhase16RigStatus(),entry=(rigStatus.rigs||[]).find(x=>x.id===s.rigId),base=runtime.initialTransform||entry?.transform||{x:0,y:0,z:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1},feet={};
 for(const side of ['left','right']){const f=gait.sides[side].foot;feet[side]=[f.x,f.y,f.z];}
 const stabilized=runtime.stabilizer.process({gait,root:[base.x||0,base.y||0,base.z||0],feet,delta,pelvisBob:Math.sin(gait.cyclePhase*Math.PI*2)*.025});
 renderer.setPhase16RigTransform(s.rigId,{...base,x:stabilized.root.position[0],y:stabilized.root.position[1]+stabilized.pelvis.verticalOffset,z:stabilized.root.position[2]});
 const bones=ids(s.workspace);
 for(const side of ['left','right']){
  const suffix=side==='left'?'L':'R',limb=gait.sides[side],hip=Math.sin(limb.phase*Math.PI*2)*runtime.profile.gait.strideLength*30,knee=limb.contact?0:Math.sin(limb.swingProgress*Math.PI)*38;
  const upper='upperLeg'+suffix,lower='lowerLeg'+suffix;
  if(bones.has(upper))s.workspace.updateBoneTransform(upper,{rotation:quatZ(hip)});
  if(bones.has(lower))s.workspace.updateBoneTransform(lower,{rotation:quatZ(knee)});
 }
 renderer.setPhase16RigPose(s.rigId,s.workspace.getPoseOverrides());
 return{time:gait.time,cyclePhase:gait.cyclePhase,contacts:{left:gait.sides.left.contact,right:gait.sides.right.contact},supportCount:stabilized.supportCount,poseApplied:true};
}
function createStage19ClipRuntime(input,bindings={}){
 const api=bindings.clipApi||root.TROZAL_TC3D_STAGE19;if(!api?.parseMotionClip||!api?.sampleMotionClip)throw Error('TC3D Stage 19 motion clip module is not loaded.');
 return{clip:api.parseMotionClip(input),api};
}
function applyMotionClipFrame(runtime,time,bindings={}){
 const s=bindings.shared||sharedRig(),renderer=bindings.renderer||canvas(),workspace=s.workspace,available=ids(workspace),sample=runtime.api.sampleMotionClip(runtime.clip,Number(time));
 const aliases={root:['pelvis'],hips:['pelvis'],hip:['pelvis'],pelvis:['pelvis'],chest:['spine'],torso:['spine'],left_hip:['upperLegL'],left_thigh:['upperLegL'],left_knee:['lowerLegL'],left_shin:['lowerLegL'],right_hip:['upperLegR'],right_thigh:['upperLegR'],right_knee:['lowerLegR'],right_shin:['lowerLegR'],left_shoulder:['upperArmL'],left_upper_arm:['upperArmL'],left_elbow:['forearmL'],left_forearm:['forearmL'],right_shoulder:['upperArmR'],right_upper_arm:['upperArmR'],right_elbow:['forearmR'],right_forearm:['forearmR'],neck:['head']};
 const applied=[],skipped=[];
 for(const [joint,value] of Object.entries(sample.pose||{})){
  const options=[...(aliases[joint]||[]),joint],target=options.find(name=>available.has(name));
  if(!target||!Array.isArray(value)||value.length<2||value.some(v=>!Number.isFinite(Number(v)))){skipped.push(joint);continue;}
  const bone=workspace.getState().rig.bones.find(b=>b.id===target),base=bone?.translation||[0,0,0],position=[0,1,2].map(i=>Number(base[i]||0)+Number(value[i]||0));
  workspace.updateBoneTransform(target,{translation:position});applied.push(target);
 }
 if(!applied.length)throw Error('No motion-clip track matched an active rig bone.');
 renderer.setPhase16RigPose(s.rigId,workspace.getPoseOverrides());
 return{time:sample.time,frame:sample.frame,applied,skipped};
}
function applyStage20Frame(input,time,bindings={}){
 const api=bindings.sceneApi||root.TROZAL_TC3D_STAGE20;if(!api?.importScene||!api?.sampleScene)throw Error('TC3D Stage 20 full-scene module is not loaded.');
 const pkg=api.importScene(input),sample=api.sampleScene(pkg,Number(time)),actors=sample.actors||{},actorId=Object.keys(actors)[0],transform=actorId?actors[actorId]:null;
 if(!actorId||!transform)throw Error('Stage 20 scene has no sampled actor transform at this time.');
 const s=bindings.shared||sharedRig(),renderer=bindings.renderer||canvas(),current=(renderer.getPhase16RigStatus().rigs||[]).find(x=>x.id===s.rigId)?.transform||{},position=transform.position||[0,0,0],rotation=transform.rotation||[0,0,0],scale=transform.scale||[1,1,1],next={...current,x:Number(position[0]||0),y:Number(position[1]||0),z:Number(position[2]||0),rx:Number(rotation[0]||0),ry:Number(rotation[1]||0),rz:Number(rotation[2]||0),sx:Number(scale[0]||1),sy:Number(scale[1]||1),sz:Number(scale[2]||1)};
 renderer.setPhase16RigTransform(s.rigId,next);
 return{time:sample.time,frame:sample.frame,actorId,transform:next,actorCount:Object.keys(actors).length};
}
async function runStage20Physics(input,options={}){
 const packageApi=options.packageApi||root.TROZAL_TC3D_STAGE20_PHYSICS,engine=options.engine||root.TROZAL_ENGINE_PHASE16_16,renderer=options.renderer||canvas();
 if(!packageApi?.parsePhysicsPackage||!engine?.createSimulation)throw Error('TC3D Stage 20 Physics and Engine Phase 16.16 modules are required.');
 const pkg=packageApi.parsePhysicsPackage(input),sourceBodies=pkg.rigidBodies||[];
 if(!sourceBodies.length)throw Error('Physics package has no rigid bodies.');
 const bodies=sourceBodies.map((b,i)=>({id:String(b.id),position:b.position||b.transform?.position||[0,1,0],velocity:b.velocity||[0,0,0],mass:Number(b.mass||1),radius:Number(b.radius||b.colliderRadius||.12),fixed:(b.mode||'dynamic')!=='dynamic'}));
 const bodyById=new Map(bodies.map(b=>[b.id,b])),warnings=[],constraints=[];
 for(const j of pkg.joints||[]){
  const a=bodyById.get(String(j.bodyA)),b=bodyById.get(String(j.bodyB));if(!a||!b){warnings.push('Joint '+j.id+' skipped: missing body.');continue;}
  const delta=sub(b.position,a.position),distance=Math.hypot(...delta);
  constraints.push({id:String(j.id),a:a.id,b:b.id,restLength:Number(j.restLength??distance),stiffness:Number(j.stiffness??.9)});
 }
 const colliders=[];
 for(const c of pkg.colliders||[]){
  if(c.shape==='plane'||c.shape==='sphere')colliders.push({id:String(c.id),type:c.shape,center:c.center||c.position||[0,0,0],normal:c.normal||[0,1,0],radius:Number(c.radius||.5)});
  else warnings.push('Collider '+c.id+' ('+c.shape+') not supported by Phase 16.16 basic collider adapter and was skipped.');
 }
 const chains=[];
 for(const [kind,items] of [['soft',pkg.softBodies||[]],['cloth',pkg.cloth||[]],['hair',pkg.hair||[]]]){
  for(const item of items){
   const points=item.points||item.vertices;
   if(!Array.isArray(points)||points.length<2||points.some(p=>!Array.isArray(p)||p.length!==3)){warnings.push((item.id||kind)+' chain skipped: points must be xyz arrays.');continue;}
   chains.push({id:String(item.id||kind+'-'+chains.length),kind:kind==='soft'?'cloth':kind,points,segmentLength:Number(item.segmentLength||Math.hypot(...sub(points[1],points[0]))),stiffness:Number(item.stiffness??.9)});
  }
 }
 const sim=engine.createSimulation({gravity:pkg.settings.gravity}),initial=sim.setState({bodies,constraints,colliders,chains}),fps=Math.max(1,Number(pkg.timing.fps)||30),steps=Math.min(600,Math.max(1,Math.round(Number(options.steps||Math.min(pkg.timing.frameCount,120)))));
 let last=null;for(let i=0;i<steps;i++)last=sim.step(1/fps,{iterations:pkg.settings.solverIterations});
 const final=sim.snapshot(),project=renderer.getProject(),existing=(project.objects||[]).filter(o=>o.generatorTag!=='tc3d-stage20-physics'),visuals=[];
 const colorFor=kind=>kind==='hair'?'#fbbf24':kind==='cloth'?'#ec4899':'#8b5cf6';
 const push=(id,name,type,position,radius,color)=>{
  if(existing.length+visuals.length>=100)return;
  const safe=String(id).replace(/[^a-z0-9_-]/gi,'-').slice(0,54),unique='tc3d-physics-'+safe;
  visuals.push({id:unique,name:String(name).slice(0,40),type,generatorTag:'tc3d-stage20-physics',x:Number(position[0]||0),y:Number(position[1]||0),z:Number(position[2]||0),rx:0,ry:0,rz:0,sx:radius,sy:radius,sz:radius,color,metallic:.05,roughness:.72,emission:0,materialPreset:'custom',animation:'none',speed:.5,amount:0,interpolation:'ease-in-out',parentId:null,keyframes:[]});
 };
 for(const b of final.bodies)push('body-'+b.id,'Physics · '+b.id,'sphere',b.position,Math.max(.05,b.radius),'#fb923c');
 for(const chain of final.chains)for(let i=0;i<chain.points.length;i++)push('chain-'+chain.id+'-'+i,chain.kind+' · '+chain.id+' · '+i,'sphere',chain.points[i],.045,colorFor(chain.kind));
 const objects=[...existing,...visuals];if(!visuals.length)throw Error('Physics simulation produced no Canvas 3D visual objects.');
 const selected=objects.find(o=>o.generatorTag==='tc3d-stage20-physics')?.id||project.selected;
 await renderer.applyProjectAsync({...project,selected,objects});
 return{steps,elapsed:final.elapsed,bodies:final.bodies.length,chains:final.chains.length,constraints:final.constraints.length,collisions:last?.diagnostics?.collisions||0,visuals:visuals.length,warnings};
}
async function applyHTMLScene(source,bindings={}){
 const html=bindings.html||root.TROZAL_HTML_TO_TC3D,tc=bindings.tc3d||root.TROZAL_CANVAS3D_TC3D,renderer=bindings.renderer||canvas();
 if(!html||typeof html.analyze!=='function'||!tc||typeof tc.toProject!=='function')throw Error('HTML-to-TC3D / TC3D project adapter belum dimuat.');
 const converted=html.analyze(source,{validator:tc.validate});
 if(!converted.document||!converted.report||!converted.report.objects)throw Error('HTML tidak menghasilkan objek visual yang dapat diimpor.');
 const project=tc.toProject(converted.document);
 if(!project||project.version!==2||!Array.isArray(project.objects)||!project.objects.length)throw Error('HTML conversion tidak menghasilkan Scene JSON v2.');
 if(typeof renderer.applyProjectAsync!=='function')throw Error('Canvas 3D scene importer belum siap.');
 await renderer.applyProjectAsync(project);
 return{objects:project.objects.length,animated:converted.report.animatedObjects||0,confidence:converted.confidence||0,warnings:converted.report.warnings||[]};
}
function applyStage26Camera(input,time,renderer=canvas()){
 const stage=root.TROZAL_TC3D_STAGE26;if(!stage)throw Error('TC3D Stage 26 belum dimuat.');
 const pkg=stage.createPackage(input),project=pkg.project,t=Number(time);
 const shot=(project.shots||[]).find(x=>t>=Number(x.start)&&t<Number(x.end));if(!shot)throw Error('Tidak ada shot aktif pada waktu tersebut.');
 const track=(project.cameraTracks||[]).find(x=>x.cameraId===shot.cameraId);if(!track)throw Error('Camera track untuk shot aktif tidak ditemukan.');
 const keys=track.keys||[];if(!keys.length)throw Error('Camera track kosong.');
 const key=samplePosition({keyframes:keys.map(k=>({time:k.time,value:k.position}))},t);
 if(!key)throw Error('Tidak ada camera keyframe pada waktu tersebut.');
 return{shotId:shot.id,camera:applyCameraPosition(key,renderer),time:t};
}
function downloadJSON(value,name){
 const blob=new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=root.document.createElement('a');
 a.href=url;a.download=name;a.click();root.setTimeout(()=>URL.revokeObjectURL(url),1200);
}
function addButton(panel,key,label,handler){
 if(panel.querySelector('[data-live-bridge="'+key+'"]'))return;
 const b=root.document.createElement('button');b.type='button';b.dataset.liveBridge=key;b.textContent=label;b.style.cssText='margin:6px 6px 0 0;border:1px solid #7dd3fc;border-radius:6px;padding:7px 10px;background:#12334a;color:#e0f2fe;cursor:pointer';
 b.addEventListener('click',async()=>{try{const value=await handler(b);if(value!==undefined)output(panel,value);}catch(error){output(panel,'GAGAL · '+(error?.message||String(error)));}});
 panel.appendChild(b);
}
function addTime(panel,key,label,initial=1){
 let input=panel.querySelector('[data-live-time="'+key+'"]');if(input)return input;
 const wrap=root.document.createElement('label');wrap.style.cssText='display:inline-flex;align-items:center;gap:6px;margin:6px 8px 0 0;font-size:11px';
 wrap.append(root.document.createTextNode(label+' '));input=root.document.createElement('input');input.type='number';input.min='0';input.step='.033';input.value=String(initial);input.dataset.liveTime=key;input.style.width='80px';wrap.appendChild(input);panel.appendChild(wrap);return input;
}
function installPanels(){
 if(!root.document)return;
 let p=$('#trozalPhase1617CharacterPanel');
 if(p)addButton(p,'16-17-apply','Apply to active rig',()=>{
  const s=sharedRig(),api=root.TROZAL_ENGINE_PHASE16_17;if(!api)throw Error('Phase 16.17 belum dimuat.');
  const motion=api.createCharacterMotion({}).evaluate(JSON.parse($('textarea',p).value),Number(root.performance?.now?.()||0)/1000);
  const result=applyCharacterMotion(motion,{shared:s});return'POSE DITERAPKAN · '+result.applied.map(x=>x.bone).join(', ')+' · '+(result.morphsApplied?'morph applied':'morph target belum tersedia pada rig demo.');
 });
 p=$('#trozalPhase1618MotionReconstructionPanel');
 if(p){
  const time=addTime(p,'16-18','Time (s)',.033);let clip=null,raf=0,last=0;
  const stop=()=>{if(raf)root.cancelAnimationFrame(raf);raf=0;last=0;};
  const build=()=>{const s=sharedRig(),state=s.workspace.getState(),available=ids(s.workspace);
   const mapping={hipCenter:available.has('pelvis')?'pelvis':null,leftShoulder:available.has('upperArmL')?'upperArmL':null,rightShoulder:available.has('upperArmR')?'upperArmR':null,leftElbow:available.has('forearmL')?'forearmL':null,rightElbow:available.has('forearmR')?'forearmR':null,leftKnee:available.has('lowerLegL')?'lowerLegL':null,rightKnee:available.has('lowerLegR')?'lowerLegR':null,nose:available.has('head')?'head':null};
   const frames=JSON.parse($('textarea',p).value);clip=root.TROZAL_ENGINE_PHASE16_18.createMotionReconstructor().reconstruct(frames,mapping);
   if(!clip.tracks.length)throw Error('Tidak ada landmark yang cocok dengan rig aktif.');
   return clip;
  };
  addButton(p,'16-18-apply','Apply reconstructed pose',()=>{const c=clip||build(),s=Number(time.value),r=applyReconstructionFrame(c,s);return'RECONSTRUCTION APPLIED · '+r.applied.length+' bones · t='+s.toFixed(3)+'s · '+r.skipped.length+' skipped';});
  addButton(p,'16-18-play','Play reconstructed motion',()=>{stop();clip=build();const duration=clip.duration;if(!(duration>0))throw Error('Clip harus memiliki durasi lebih dari 0.');const start=Number(time.value)||0;let base=0;
   const tick=ts=>{if(!last)last=ts;const t=Math.min(duration,start+(ts-lastStart)/1000);time.value=String(t);const r=applyReconstructionFrame(clip,t);output(p,'PLAYING RECONSTRUCTION · '+t.toFixed(2)+'s · '+r.applied.length+' bones');if(t<duration)raf=root.requestAnimationFrame(tick);else stop();};
   const lastStart=typeof root.performance?.now==='function'?root.performance.now():Date.now();raf=root.requestAnimationFrame(tick);return'RECONSTRUCTION PLAYBACK STARTED · '+duration.toFixed(2)+'s';
  });
  addButton(p,'16-18-stop','Stop playback',()=>{stop();return'RECONSTRUCTION PLAYBACK STOPPED';});
 }
 p=$('#trozalPhase1619InteractionPanel');
 if(p){
  let session=null,raf=0,start=0;
  const stop=()=>{if(raf)root.cancelAnimationFrame(raf);raf=0;if(session){session.dispose();session=null;}};
  addButton(p,'16-19-run','Build actors & play interaction',async()=>{
   stop();const api=root.TROZAL_ENGINE_PHASE16_19,plan=api.createInteractionPlan(JSON.parse($('textarea',p).value));
   session=await createInteractionSession(plan);const duration=Number(plan.duration)||Math.max(...plan.events.map(e=>Number(e.end)||0),1.2);start=typeof root.performance?.now==='function'?root.performance.now():Date.now();
   const tick=ts=>{const t=Math.min(duration,Math.max(0,(ts-start)/1000));const result=session.apply(t);if(t<duration)raf=root.requestAnimationFrame(tick);else{raf=0;output(p,'INTERACTION COMPLETE · '+result.actors.length+' live actor rigs · '+result.activeEvents.length+' active events');}};
   session.apply(0);raf=root.requestAnimationFrame(tick);return'INTERACTION RUNNING · '+plan.actors.length+' rigs provisioned · '+duration.toFixed(2)+'s';
  });
  addButton(p,'16-19-stop','Stop & remove generated actors',()=>{stop();return'INTERACTION STOPPED · generated rigs removed';});
 }
 p=$('#trozalPhase1620CinematicPanel');
 if(p){
  const time=addTime(p,'16-20','Shot time (s)',2);
  addButton(p,'16-20-camera','Apply camera track to viewport',()=>{const seq=JSON.parse($('textarea',p).value),r=applyCinematicFrame(seq,Number(time.value));return'CAMERA APPLIED · shot '+r.shotId+' · '+r.camera.camera.distance.toFixed(2)+' units · FOV retained (not exposed by current renderer)';});
 }
 p=$('#trozalPhase1621MotionGraphPanel');
 if(p){
  const time=addTime(p,'16-21','Graph time (s)',1);
  addButton(p,'16-21-live','Attach & apply live graph',()=>{
   const api=root.TROZAL_ENGINE_PHASE16_22;if(!api)throw Error('Phase 16.22 Live Runtime belum dimuat.');
   if(p.__liveRuntime)p.__liveRuntime.detach();
   const graph=JSON.parse($('textarea',p).value);
   const clips=root.TROZAL_ENGINE_PHASE16_9?.createDemoClips?.().map(c=>c.name)||[];
   for(const node of graph.nodes||[])if(node.type==='clip'){
    const id=String(node.clipId||'').toLowerCase();
    if(!clips.some(c=>c.toLowerCase()===id||c.toLowerCase().replace(/[^a-z0-9]/g,'')===id.replace(/[^a-z0-9]/g,'')))node.clipId=id.includes('run')?'Idle':'Walk Cycle';
   }
   const runtime=api.createRuntime({graph});runtime.attach();const result=runtime.tick(Number(time.value),{events:['impact']});p.__liveRuntime=runtime;
   return'LIVE GRAPH APPLIED · '+result.order.length+' nodes · '+runtime.getStatus().adapterStatus?.activeClip+' · '+runtime.getStatus().adapterStatus?.lastStatus;
  });
  addButton(p,'16-21-stop','Detach live graph',()=>{const r=p.__liveRuntime;p.__liveRuntime=null;return r&&r.detach()?'LIVE GRAPH DETACHED':'NO LIVE GRAPH ATTACHED';});
 }
 p=$('#trozalPhase1623AdaptivePanel');
 if(p){
  addButton(p,'16-23-apply','Apply variation to active rig',()=>{
   const s=sharedRig(),amp=$('[data-amplitude]',p),freq=$('[data-frequency]',p),seed=$('[data-seed]',p);
   const status=canvas().getPhase16RigStatus(),base=(status.rigs||[]).find(x=>x.id===s.rigId)?.transform||{};
   const values={x:base.x||0,y:base.y||0,z:base.z||0,rx:base.rx||0,ry:base.ry||0,rz:base.rz||0};
   const variation=root.TROZAL_ENGINE_PHASE16_23.synthesizeMotion(values,{seed:seed.value,amplitude:Number(amp.value),frequency:Number(freq.value),time:1.25});
   const result=applyAdaptiveVariation(variation,{shared:s});return'ADAPTIVE MOTION APPLIED · '+result.rigId+' · seed '+variation.seed+' · deterministic '+variation.deterministic;
  });
 }
 p=$('#tc3dStage21Panel');
 if(p){
  addButton(p,'stage21-activate','Activate renderer in Canvas 3D',async()=>{
   const result=await activateRenderer($('select',p).value);return'RENDERER ACTIVE · requested '+result.requested+' · actual '+result.active+(result.fallback?' · fallback applied':'');
  });
 }

 p=$('#trozal3DTC3DGait18');
 if(p&&!p.__stage18Bridge){
  p.__stage18Bridge=true;const api=root.TROZAL_TC3D_STAGE18,area=root.document.createElement('textarea');area.rows=5;area.style.cssText='width:100%;margin-top:7px;background:#211910;color:#ffe4b5;border:1px solid #805b2d;border-radius:6px;padding:7px;font:10px monospace';
  area.setAttribute('aria-label','Stage 18 gait profile');area.value=JSON.stringify(api.createGaitProfile(),null,2);p.appendChild(area);
  let runtime=null,raf=0,last=0;
  const stop=()=>{if(raf)root.cancelAnimationFrame(raf);raf=0;last=0;if(runtime){runtime.dispose();runtime=null;}};
  addButton(p,'stage18-apply','Apply gait profile to live controller',()=>{
   const profile=JSON.parse(area.value);stop();runtime=createStage18GaitRuntime(profile,{shared:sharedRig(),renderer:canvas()});
   return'STAGE 18 PROFILE APPLIED · cycle '+profile.gait.cycleDuration+'s · stride '+profile.gait.strideLength+'m · foot lock '+profile.stabilization.footLock;
  });
  addButton(p,'stage18-play','Play gait on active rig',()=>{
   stop();const profile=JSON.parse(area.value);runtime=createStage18GaitRuntime(profile);const start=typeof root.performance?.now==='function'?root.performance.now():Date.now(),duration=Math.max(2,Number(profile.gait.cycleDuration)*3);let previous=start;
   const tick=ts=>{const dt=Math.max(1/240,Math.min(1/20,(ts-previous)/1000));previous=ts;const result=applyStage18GaitFrame(runtime,dt);output(p,'LIVE GAIT · t='+result.time.toFixed(2)+'s · phase '+result.cyclePhase.toFixed(2)+' · L '+(result.contacts.left?'stance':'swing')+' / R '+(result.contacts.right?'stance':'swing'));if(ts-start<duration*1000)raf=root.requestAnimationFrame(tick);else stop();};
   raf=root.requestAnimationFrame(tick);return'GAIT PLAYBACK STARTED · '+duration.toFixed(1)+'s';
  });
  addButton(p,'stage18-stop','Stop gait and restore pose',()=>{stop();return'GAIT STOPPED · controller reset';});
 }
 p=$('#trozal3DTC3DMotion19');
 if(p&&!p.__stage19Bridge){
  p.__stage19Bridge=true;const api=root.TROZAL_TC3D_STAGE19,area=root.document.createElement('textarea');area.rows=5;area.style.cssText='width:100%;margin-top:7px;background:#2a1420;color:#fff0f3;border:1px solid #85445a;border-radius:6px;padding:7px;font:10px monospace';
  area.setAttribute('aria-label','Stage 19 motion clip');area.value=JSON.stringify(api.createMotionClip({name:'Live rig sample',duration:1,tracks:{pelvis:[{time:0,value:[0,0,0]},{time:1,value:[.2,0,0]}],upperArmL:[{time:0,value:[0,0,0]},{time:1,value:[0,.08,0]}]}}),null,2);p.appendChild(area);
  const time=addTime(p,'stage19-time','Clip time (s)',.5);let runtime=null,raf=0;
  const stop=()=>{if(raf)root.cancelAnimationFrame(raf);raf=0;runtime=null;};
  addButton(p,'stage19-apply','Apply clip frame to active rig',()=>{runtime=createStage19ClipRuntime(JSON.parse(area.value));const r=applyMotionClipFrame(runtime,Number(time.value));return'STAGE 19 FRAME APPLIED · '+r.applied.join(', ')+' · '+r.skipped.length+' skipped';});
  addButton(p,'stage19-play','Play motion clip on active rig',()=>{
   stop();runtime=createStage19ClipRuntime(JSON.parse(area.value));const duration=runtime.clip.timing.duration,start=typeof root.performance?.now==='function'?root.performance.now():Date.now();let previous=start;
   const tick=ts=>{const elapsed=(ts-start)/1000,t=Math.min(duration,elapsed),r=applyMotionClipFrame(runtime,t);time.value=String(t);output(p,'MOTION CLIP PLAYING · '+t.toFixed(2)+'s · '+r.applied.length+' bones');if(t<duration)raf=root.requestAnimationFrame(tick);else stop();};
   raf=root.requestAnimationFrame(tick);return'MOTION CLIP PLAYBACK STARTED · '+duration.toFixed(2)+'s';
  });
  addButton(p,'stage19-stop','Stop motion clip',()=>{stop();return'MOTION CLIP STOPPED';});
 }
 p=$('#trozal3DTC3DScene20');
 if(p&&!p.__stage20Bridge){
  p.__stage20Bridge=true;const api=root.TROZAL_TC3D_STAGE20,area=root.document.createElement('textarea');area.rows=6;area.style.cssText='width:100%;margin-top:7px;background:#171b3d;color:#eef0ff;border:1px solid #5961b4;border-radius:6px;padding:7px;font:10px monospace';
  area.setAttribute('aria-label','Stage 20 full scene package');
  area.value=JSON.stringify(api.createScenePackage({name:'Live active rig sample',duration:2,fps:30,actors:[{id:'hero',rigId:'active-rig',clipIds:['walk']}],clips:[{id:'walk',fps:30,duration:2}],tracks:{hero:[{time:0,transform:{position:[0,0,0],rotation:[0,0,0]}},{time:2,transform:{position:[1,0,0],rotation:[0,20,0]}}]},cameras:[],lights:[],assets:[],markers:[]}),null,2);p.appendChild(area);
  const time=addTime(p,'stage20-time','Scene time (s)',1);let raf=0;
  addButton(p,'stage20-apply','Apply scene actor frame to active rig',()=>{const r=applyStage20Frame(JSON.parse(area.value),Number(time.value));return'STAGE 20 ACTOR APPLIED · '+r.actorId+' · '+r.transform.x.toFixed(2)+', '+r.transform.y.toFixed(2)+', '+r.transform.z.toFixed(2);});
  addButton(p,'stage20-play','Play full-scene actor track',()=>{
   if(raf)root.cancelAnimationFrame(raf);const pkg=JSON.parse(area.value),duration=Number(pkg.scene?.duration)||2,start=typeof root.performance?.now==='function'?root.performance.now():Date.now();
   const tick=ts=>{const t=Math.min(duration,(ts-start)/1000);time.value=String(t);const r=applyStage20Frame(pkg,t);output(p,'SCENE TRACK PLAYING · actor '+r.actorId+' · '+t.toFixed(2)+'s');if(t<duration)raf=root.requestAnimationFrame(tick);else raf=0;};
   raf=root.requestAnimationFrame(tick);return'STAGE 20 SCENE PLAYBACK STARTED · '+duration.toFixed(2)+'s';
  });
  addButton(p,'stage20-stop','Stop scene playback',()=>{if(raf)root.cancelAnimationFrame(raf);raf=0;return'STAGE 20 SCENE PLAYBACK STOPPED';});
 }
 p=$('#trozal3DPhysicsInterchange20');
 if(p)addButton(p,'stage20-physics','Simulate physics package in Canvas 3D',async()=>{
  const result=await runStage20Physics($('[data-input]',p).value);
  $('[data-output]',p).textContent='SIMULATION APPLIED TO CANVAS 3D · '+result.steps+' steps · '+result.bodies+' bodies · '+result.chains+' chains · '+result.visuals+' preview objects · '+result.collisions+' collisions'+(result.warnings.length?'\\nWarnings: '+result.warnings.join('; '):'');
  return undefined;
 });
 p=$('#tc3dStage22ImportPanel');
 if(p){
  addButton(p,'stage22-gltf','Import skinned glTF to Canvas 3D',async()=>{
   const data=JSON.parse($('textarea',p).value),result=await canvas().importSkinnedGLTF(data);
   return'GLTF IMPORTED INTO LIVE SCENE · '+result.nodes+' nodes · '+result.skins+' skins · '+result.clips.length+' clips · '+result.primitives+' primitives';
  });
  addButton(p,'stage22-html','Convert & apply HTML/CSS scene',async()=>{
   const result=await applyHTMLScene($('textarea',p).value);
   return'HTML SCENE APPLIED · '+result.objects+' editable objects · '+result.animated+' animated tracks · confidence '+result.confidence+'% · JS scripts were not executed';
  });
 }
 p=$('#tc3dStage23RecoveryPanel');
 if(p)addButton(p,'stage23-download','Download recovered package',()=>{
  const result=root.TROZAL_TC3D_STAGE23.recoverAnimationPackage(JSON.parse($('textarea',p).value));
  if(!result.recovered)throw Error('Package belum valid setelah recovery.');
  downloadJSON(result.document,'trozal-stage23-recovered-animation.json');return'RECOVERED PACKAGE DOWNLOADED · '+result.repairs.length+' repair(s)';
 });
 p=$('#tc3dStage24CinematicScenePanel');
 if(p){
  const time=addTime(p,'stage24','Shot time (s)',2);
  addButton(p,'stage24-apply','Apply active shot camera',()=>{
   const scene=JSON.parse($('textarea',p).value),result=root.TROZAL_TC3D_STAGE24.sampleShot(scene,Number(time.value));
   if(!result)throw Error('Tidak ada shot aktif pada waktu tersebut.');
   const camera=result.camera?applyCameraPosition([result.camera.x,result.camera.y,result.camera.z]):null;
   return'SHOT APPLIED · '+result.shotId+' · '+(camera?'camera moved':'camera track absent')+' · actors '+result.actorIds.length+' · lights '+result.lightIds.length;
  });
 }
 p=$('#tc3dStage25UniversalPackagePanel');
 if(p)addButton(p,'stage25-download','Download universal package',()=>{
  const api=root.TROZAL_TC3D_STAGE25,pkg=api.createPackage(JSON.parse($('textarea',p).value));
  downloadJSON(pkg,'trozal-stage25-universal-animation-package.json');return'UNIVERSAL PACKAGE DOWNLOADED · '+pkg.manifest.stats.actors+' actors · '+pkg.manifest.stats.clips+' clips';
 });
 p=$('#tc3dStage26CinematicSequencePanel');
 if(p){
  const time=addTime(p,'stage26','Shot time (s)',1);
  addButton(p,'stage26-apply','Apply cinematic camera to Canvas 3D',()=>{
   const result=applyStage26Camera(JSON.parse($('textarea',p).value),Number(time.value));
   return'STAGE 26 CAMERA APPLIED · shot '+result.shotId+' · '+result.camera.camera.distance.toFixed(2)+' units';
  });
 }
 p=$('#tc3dStage27MotionGraphPanel');
 if(p){
  const time=addTime(p,'stage27','Run time (s)',1);
  addButton(p,'stage27-run','Run graph through Stage 28',()=>{
   const stage27=root.TROZAL_TC3D_STAGE27,stage28=root.TROZAL_TC3D_STAGE28;
   if(!stage28)throw Error('Stage 28 Runtime belum dimuat.');
   const pkg=stage27.createPackage(JSON.parse($('textarea',p).value));
   if(p.__runtime)p.__runtime.detach();
   const runtime=stage28.createRuntime(pkg);runtime.attach();const result=runtime.tick(Number(time.value));p.__runtime=runtime;
   return'STAGE 27 GRAPH EXECUTED VIA STAGE 28 · '+result.order.length+' nodes · '+runtime.getStatus().adapterStatus?.lastStatus;
  });
  addButton(p,'stage27-stop','Stop graph runtime',()=>{const r=p.__runtime;p.__runtime=null;return r&&r.detach()?'STAGE 27 GRAPH DETACHED':'NO STAGE 27 GRAPH RUNNING';});
 }
 p=$('#tc3dStage29PortabilityPanel');
 if(p)addButton(p,'stage29-latest','Validate latest Stage 28 runtime package',()=>{
  const stage28=root.TROZAL_TC3D_STAGE28,stage29=root.TROZAL_TC3D_STAGE29,sourcePanel=$('#tc3dStage28RuntimePanel');
  if(!sourcePanel)throw Error('Panel Stage 28 belum tersedia.');
  const pkg=JSON.parse($('textarea',sourcePanel).value),manifest=stage28.createRuntimeManifest(pkg);
  const backend=$('[data-backend]',p).value,report=stage29.validatePortability(manifest,{backend});
  $('[data-input]',p).value=JSON.stringify(manifest,null,2);$('[data-report]',p).textContent=JSON.stringify(report,null,2);
  return undefined;
 });
 p=$('#tc3dStage28RuntimePanel');
 if(p&&!p.__bridgeStatus){p.__bridgeStatus=true;const original=p.querySelector('output');if(original){const tip=root.document.createElement('small');tip.textContent='Runtime Stage 28 executes its graph through Phase 16.22; Stage 29 can validate this package.';tip.style.display='block';original.insertAdjacentElement('afterend',tip);}}
}
function install(){
 installPanels();
 if(root.MutationObserver&&root.document?.documentElement&&!root.__TROZAL_BRIDGE_OBSERVER__){
  root.__TROZAL_BRIDGE_OBSERVER__=new root.MutationObserver(()=>installPanels());
  root.__TROZAL_BRIDGE_OBSERVER__.observe(root.document.documentElement,{childList:true,subtree:true});
 }
}
if(root.document){if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
root.TROZAL_CANVAS3D_FUNCTIONAL_BRIDGES=Object.freeze({applyCharacterMotion,applyReconstructionFrame,applyCameraPosition,applyCinematicFrame,applyAdaptiveVariation,activateRenderer,createInteractionSession,createStage18GaitRuntime,applyStage18GaitFrame,createStage19ClipRuntime,applyMotionClipFrame,applyStage20Frame,runStage20Physics,applyHTMLScene,applyStage26Camera,installPanels});
})(typeof globalThis!=='undefined'?globalThis:this);
