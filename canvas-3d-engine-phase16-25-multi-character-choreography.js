/* Engine Phase 16.25 — deterministic multi-character scene choreography runtime. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE16_25=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const finite=v=>Number.isFinite(Number(v));
function validateScene(input={}){
 const d=clone(input),issues=[],warnings=[],add=(code,path,severity='error')=>(severity==='warning'?warnings:issues).push({code,path,severity});
 if(d.format!==undefined&&d.format!=='TROZAL-MULTI-CHARACTER-CHOREOGRAPHY')add('invalid-format','format');
 if(d.version!==undefined&&d.version!=='16.25.0')add('unsupported-version','version');
 const fps=Number(d.fps??30),duration=Number(d.duration??8);
 if(!Number.isFinite(fps)||fps<1||fps>240)add('invalid-fps','fps');
 if(!Number.isFinite(duration)||duration<=0||duration>3600)add('invalid-duration','duration');
 const actors=Array.isArray(d.characters)?d.characters:[],ids=new Set();
 actors.forEach((a,i)=>{const p='characters['+i+']';if(!a.id)add('missing-actor-id',p+'.id');else if(ids.has(String(a.id)))add('duplicate-actor-id',p+'.id');ids.add(String(a.id));if(!a.rigRef)add('missing-rig-reference',p+'.rigRef');});
 const cues=Array.isArray(d.cues)?d.cues:[],cueIds=new Set();
 cues.forEach((c,i)=>{const p='cues['+i+']';if(!c.id)add('missing-cue-id',p+'.id');else if(cueIds.has(String(c.id)))add('duplicate-cue-id',p+'.id');cueIds.add(String(c.id));if(!ids.has(String(c.characterId)))add('unknown-cue-actor',p+'.characterId');if(!finite(c.time)||Number(c.time)<0||Number(c.time)>duration)add('cue-time-out-of-range',p+'.time');if(c.duration!==undefined&&(!finite(c.duration)||Number(c.duration)<0))add('invalid-cue-duration',p+'.duration');if(!c.action||typeof c.action!=='string')add('missing-cue-action',p+'.action');});
 const forms=Array.isArray(d.formations)?d.formations:[],formIds=new Set();
 forms.forEach((f,i)=>{const p='formations['+i+']';if(!f.id)add('missing-formation-id',p+'.id');else if(formIds.has(String(f.id)))add('duplicate-formation-id',p+'.id');formIds.add(String(f.id));if(!finite(f.time)||Number(f.time)<0||Number(f.time)>duration)add('formation-time-out-of-range',p+'.time');if(!Array.isArray(f.members)||!f.members.length)add('empty-formation-members',p+'.members');else f.members.forEach((id,j)=>{if(!ids.has(String(id)))add('unknown-formation-actor',p+'.members['+j+']');});if(f.positions!==undefined&&(!Array.isArray(f.positions)||f.positions.length!==f.members.length))add('formation-position-count-mismatch',p+'.positions');});
 const markers=Array.isArray(d.syncMarkers)?d.syncMarkers:[];markers.forEach((m,i)=>{if(!m.id)add('missing-sync-marker-id','syncMarkers['+i+'].id');if(!finite(m.time)||Number(m.time)<0||Number(m.time)>duration)add('sync-marker-time-out-of-range','syncMarkers['+i+'].time');});
 if(actors.length>1&&!markers.length)add('sync-markers-recommended','syncMarkers','warning');
 return{valid:issues.length===0,issues,warnings,stats:{actors:actors.length,cues:cues.length,formations:forms.length,syncMarkers:markers.length},document:d};
}
function compileChoreography(input){
 const v=validateScene(input);if(!v.valid)throw Error('invalid-phase16-25-scene:'+v.issues.map(x=>x.code).join(','));
 const d=v.document,fps=Number(d.fps||30),events=[];
 (d.formations||[]).forEach(f=>events.push({kind:'formation',id:f.id,time:Number(f.time),frame:Math.round(Number(f.time)*fps),formation:clone(f)}));
 (d.cues||[]).forEach(c=>events.push({kind:'cue',id:c.id,characterId:c.characterId,time:Number(c.time),frame:Math.round(Number(c.time)*fps),action:c.action,duration:Number(c.duration||0),params:clone(c.params||{})}));
 events.sort((a,b)=>a.time-b.time||a.frame-b.frame||a.kind.localeCompare(b.kind)||String(a.id).localeCompare(String(b.id)));
 return{format:'TROZAL-ENGINE-PHASE16-25-COMPILED',version:'16.25.0',scene:{id:d.id||'scene',name:d.name||'Multi-character choreography',fps,duration:Number(d.duration||8)},characters:clone(d.characters||[]),syncMarkers:clone(d.syncMarkers||[]),events,manifest:{deterministic:true,eventCount:events.length,actorCount:(d.characters||[]).length}};
}
function createRuntime(compiled,options={}){
 const doc=compiled&&compiled.format==='TROZAL-ENGINE-PHASE16-25-COMPILED'?clone(compiled):compileChoreography(compiled);
 const adapters=options.adapters||{};let time=0,active=false,cursor=0,history=[];
 const dispatch=e=>{const item=clone(e);if(e.kind==='cue'&&typeof adapters.onCue==='function')adapters.onCue(item);if(e.kind==='formation'&&typeof adapters.onFormation==='function')adapters.onFormation(item);if(typeof adapters.onEvent==='function')adapters.onEvent(item);history.push(item);};
 function advanceTo(next){const t=Number(next);if(!Number.isFinite(t)||t<0||t>doc.scene.duration)throw Error('invalid-phase16-25-time');if(t<time){cursor=0;history=[];time=0;}while(cursor<doc.events.length&&doc.events[cursor].time<=t){if(doc.events[cursor].time>=time)dispatch(doc.events[cursor]);cursor++;}time=t;const state={time,frame:Math.round(time*doc.scene.fps),cursor,eventsDispatched:history.length,active,deterministic:true};if(typeof adapters.onFrame==='function')adapters.onFrame(state);return state;}
 return Object.freeze({start(){active=true;return advanceTo(time);},advanceTo,stop(){active=false;return{time,active};},reset(){active=false;time=0;cursor=0;history=[];return{time,active,cursor};},getState(){return{time,active,cursor,history:clone(history),duration:doc.scene.duration,fps:doc.scene.fps};},compiled:()=>clone(doc)});
}
async function createCanvasRuntime(compiled,options={}){
 const g=typeof globalThis!=='undefined'?globalThis:{},renderer=options.renderer||g.TROZAL_CANVAS_3D,rigApi=options.rigApi||g.TROZAL_ENGINE_PHASE16_8,animationApi=options.animationApi||g.TROZAL_ENGINE_PHASE16_9;
 if(!renderer||typeof renderer.registerPhase16Rig!=='function'||typeof renderer.setPhase16RigTransform!=='function'||typeof renderer.setPhase16RigPose!=='function')throw Error('Canvas 3D multi-rig pose API is unavailable');
 if(!rigApi||typeof rigApi.createHumanoidFixture!=='function'||typeof rigApi.createWorkspace!=='function')throw Error('Engine Phase 16.8 rig workspace is unavailable');
 if(!animationApi||typeof animationApi.createRigAnimator!=='function'||typeof animationApi.createDemoClips!=='function')throw Error('Engine Phase 16.9 skeletal animator is unavailable');
 const doc=compiled&&compiled.format==='TROZAL-ENGINE-PHASE16-25-COMPILED'?clone(compiled):compileChoreography(compiled),clips=animationApi.createDemoClips(),clipInfo=clips.map(c=>({name:c.name,duration:Number(c.duration)||1})),actors=new Map(),created=[];
 let status=renderer.getPhase16RigStatus?renderer.getPhase16RigStatus():{},registered=new Set((status.rigs||[]).map(r=>String(r.id||r.rigId||r.name||'')));
 for(const actor of doc.characters){
  const id=String(actor.id),resolved=typeof options.resolveRig==='function'?await options.resolveRig(actor):actor.rig&&actor.geometry?actor:null,fixture=resolved||rigApi.createHumanoidFixture();if(!fixture.rig||!fixture.geometry)throw Error('resolved-rig-missing-geometry:'+id);const workspace=rigApi.createWorkspace(fixture.rig,fixture.geometry);
  if(!registered.has(id)){await renderer.registerPhase16Rig(id,{rig:fixture.rig,geometry:fixture.geometry,color:fixture.color,transform:fixture.transform});registered.add(id);created.push(id);}
  const animator=animationApi.createRigAnimator(workspace,clips);
  actors.set(id,{workspace,animator,clip:null,startTime:0,rigSource:resolved?'resolved-rig-reference':'procedural-humanoid-fallback'});
  renderer.setPhase16RigPose(id,workspace.getPoseOverrides());
  const t=actor.transform||actor.position;
  if(t){const v=Array.isArray(t)?{x:Number(t[0])||0,y:Number(t[1])||0,z:Number(t[2])||0}:t;renderer.setPhase16RigTransform(id,{x:Number(v.x)||0,y:Number(v.y)||0,z:Number(v.z)||0,rx:Number(v.rx)||0,ry:Number(v.ry)||0,rz:Number(v.rz)||0,sx:Number(v.sx)||1,sy:Number(v.sy)||1,sz:Number(v.sz)||1});}
 }
 const vector=(v)=>Array.isArray(v)?{x:Number(v[0])||0,y:Number(v[1])||0,z:Number(v[2])||0}:v&&typeof v==='object'?{x:Number(v.x)||0,y:Number(v.y)||0,z:Number(v.z)||0}:null;
 const emit=(type,detail)=>{if(g.document&&typeof g.CustomEvent==='function')g.document.dispatchEvent(new g.CustomEvent('trozal:engine-phase16-25:'+type,{detail}));};
 const adapters={
  onCue(e){emit('cue',e);const actor=actors.get(String(e.characterId));if(!actor)throw Error('No live rig registered for actor '+e.characterId);const wanted=String(e.params&& (e.params.clipId||e.params.clip)||e.action||'idle').toLowerCase();const selected=clipInfo.find(c=>c.name.toLowerCase()===wanted)||clipInfo.find(c=>/walk|run|move|enter|gait/.test(wanted)&&/walk/i.test(c.name))||clipInfo.find(c=>/idle|rest|react|turn|pose/.test(wanted)&&/idle/i.test(c.name))||clipInfo[0];actor.animator.select(selected.name);actor.clip=selected;actor.startTime=Number(e.time)||0;if(e.params&&(e.params.position||e.params.transform)){const t=vector(e.params.position||e.params.transform);if(t)renderer.setPhase16RigTransform(String(e.characterId),t);}},
  onFormation(e){emit('formation',e);const f=e.formation||{},members=f.members||[],positions=f.positions||[];members.forEach((id,index)=>{const p=vector(positions[index])||{x:(index-(members.length-1)/2)*1.4,y:0,z:0};renderer.setPhase16RigTransform(String(id),{...p,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1});});},
  onFrame(state){emit('frame',state);for(const [id,actor] of actors){if(actor.clip){const local=Math.max(0,Number(state.time)-actor.startTime),time=local%Math.max(.001,actor.clip.duration);actor.animator.seek(time);renderer.setPhase16RigPose(id,actor.workspace.getPoseOverrides());}}if(typeof renderer.render==='function')renderer.render();},
  onEvent(e){emit('event',e);if(typeof options.onEvent==='function')options.onEvent(e);}
 };
 const runtime=createRuntime(doc,{adapters});
 return{runtime,dispose(){for(const actor of actors.values())actor.workspace.dispose();actors.clear();for(const id of created)if(typeof renderer.removePhase16Rig==='function')renderer.removePhase16Rig(id);created.length=0;},getStatus(){return{actors:actors.size,registeredRigs:[...registered],rigSources:Object.fromEntries([...actors].map(([id,a])=>[id,a.rigSource])),runtime:runtime.getState()};}};
}
function mountPanel(){
 if(typeof document==='undefined')return false;
 const host=document.getElementById('trozal3DStageDock'),slot=host&&host.querySelector('[data-ted-placeholder="engine-16-25"]');if(!slot||slot.dataset.phase1625Mounted)return false;
 slot.dataset.phase1625Mounted='1';slot.id='trozalEnginePhase1625Panel';slot.style.cssText='border:1px solid #d97706;background:linear-gradient(145deg,#422006,#24140a 65%,#38200c);color:#ffedd5;border-radius:9px;padding:10px;margin:8px 0';
 slot.innerHTML='<summary style="color:#fed7aa;font-weight:800">Engine Phase 16.25 · Multi-Character Scene Choreography</summary><p style="color:#ffedd5">Atur aktor, formasi, cue simultan, sinkronisasi, dan jalankan timeline deterministik per frame.</p><label>Scene choreography JSON</label><textarea data-scene rows="11" style="width:100%;box-sizing:border-box;background:#1c1008;color:#fff7ed;border:1px solid #a16207;border-radius:6px;padding:8px;font:11px/1.4 monospace">{"id":"scene-1625","name":"Two-actor cinematic exchange","fps":30,"duration":6,"characters":[{"id":"hero","rigRef":"rig://hero","role":"lead"},{"id":"partner","rigRef":"rig://partner","role":"support"}],"syncMarkers":[{"id":"start","time":0},{"id":"reaction","time":2.5}],"formations":[{"id":"opening","time":0,"members":["hero","partner"],"positions":[{"x":-1,"y":0,"z":0},{"x":1,"y":0,"z":0}]}],"cues":[{"id":"hero-enter","characterId":"hero","time":0,"action":"enter"},{"id":"partner-react","characterId":"partner","time":2.5,"action":"react"},{"id":"hero-turn","characterId":"hero","time":3,"action":"turn"}]}</textarea><div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"><button type="button" data-compile>Validate & compile</button><button type="button" data-play disabled>Play</button><button type="button" data-step disabled>Step +1s</button><button type="button" data-stop disabled>Stop</button><button type="button" data-reset>Reset</button></div><label>Playback speed</label><select data-speed style="width:100%;background:#1c1008;color:#fff7ed;border:1px solid #a16207;padding:6px"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select><output data-status aria-live="polite" style="display:block;white-space:pre-wrap;overflow-wrap:anywhere;color:#fed7aa;font-size:11px">Ready · compile a scene to enable the runtime.</output>';
 const input=slot.querySelector('[data-scene]'),out=slot.querySelector('[data-status]'),play=slot.querySelector('[data-play]'),step=slot.querySelector('[data-step]'),stop=slot.querySelector('[data-stop]');let runtime=null,canvasRuntime=null,compiled=null,timer=null,lastTick=0;
 const emit=(type,detail)=>{if(typeof document!=='undefined'&&typeof CustomEvent==='function')document.dispatchEvent(new CustomEvent('trozal:engine-phase16-25:'+type,{detail}));};
 const adapters={onCue:e=>emit('cue',e),onFormation:e=>emit('formation',e),onEvent:e=>{out.textContent='EVENT · '+e.kind+' · '+e.id+' · t='+e.time.toFixed(3)+'s · frame '+e.frame;}};
 const update=state=>{out.textContent='RUNTIME '+(state.active?'PLAYING':'READY')+' · '+state.time.toFixed(2)+'s · frame '+state.frame+' · '+state.eventsDispatched+' event(s) dispatched\nRenderer bridge events: trozal:engine-phase16-25:cue / :formation';};
 slot.querySelector('[data-compile]').addEventListener('click',()=>{try{if(canvasRuntime){canvasRuntime.dispose();canvasRuntime=null;}const c=compileChoreography(JSON.parse(input.value));compiled=c;runtime=createRuntime(c,{adapters});play.disabled=step.disabled=false;stop.disabled=true;update(runtime.getState());out.textContent='COMPILED · '+c.manifest.actorCount+' actors · '+c.manifest.eventCount+' events\n'+c.events.map(e=>e.frame+'f '+e.kind+':'+e.id).join('\n');}catch(e){runtime=null;play.disabled=step.disabled=true;out.textContent='INVALID · '+e.message;}});
 const tick=()=>{if(!runtime)return;const now=Date.now(),speed=Number(slot.querySelector('[data-speed]').value)||1,delta=Math.max(0,(now-lastTick)/1000)*speed;lastTick=now;const s=runtime.getState(),next=Math.min(s.duration,s.time+delta);update(runtime.advanceTo(next));if(next>=s.duration){clearInterval(timer);timer=null;runtime.stop();stop.disabled=true;play.disabled=false;}};
 play.addEventListener('click',async()=>{if(!compiled)return;try{if(!canvasRuntime){canvasRuntime=await createCanvasRuntime(compiled);runtime=canvasRuntime.runtime;}runtime.start();lastTick=Date.now();play.disabled=true;stop.disabled=false;timer=setInterval(tick,33);update(runtime.getState());}catch(error){out.textContent='LIVE RUNTIME ERROR · '+error.message;play.disabled=false;stop.disabled=true;}});
 step.addEventListener('click',async()=>{if(!compiled)return;try{if(!canvasRuntime){canvasRuntime=await createCanvasRuntime(compiled);runtime=canvasRuntime.runtime;}const s=runtime.getState();update(runtime.advanceTo(Math.min(s.duration,s.time+1)));}catch(error){out.textContent='LIVE STEP ERROR · '+error.message;}});
 stop.addEventListener('click',()=>{if(timer){clearInterval(timer);timer=null;}if(runtime)runtime.stop();play.disabled=false;stop.disabled=true;update(runtime.getState());});
 slot.querySelector('[data-reset]').addEventListener('click',()=>{if(timer){clearInterval(timer);timer=null;}if(runtime){runtime.reset();runtime.advanceTo(0);play.disabled=false;step.disabled=false;stop.disabled=true;update(runtime.getState());}else out.textContent='Reset · compile a scene first.';});
 return true;
}
if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
return Object.freeze({VERSION:'16.25.0',validateScene,compileChoreography,createRuntime,createCanvasRuntime,mountPanel});
});
