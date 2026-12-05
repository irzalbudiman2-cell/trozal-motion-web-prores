/* TC3D Stage 24 — portable cinematic scene, shot sequence, camera, lighting and effects interchange. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_TC3D_STAGE24=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const finite=v=>Number.isFinite(Number(v));
function validateCinematicScene(input={}){
 const doc=JSON.parse(JSON.stringify(input)),issues=[],stats={shots:0,actors:0,cameras:0,lights:0,effects:0};
 const issue=(code,path,detail)=>issues.push({code,path,detail});
 const actors=Array.isArray(doc.actors)?doc.actors:[],cameras=Array.isArray(doc.cameras)?doc.cameras:[],lights=Array.isArray(doc.lights)?doc.lights:[],effects=Array.isArray(doc.effects)?doc.effects:[],shots=Array.isArray(doc.shots)?doc.shots:[];
 stats.actors=actors.length;stats.cameras=cameras.length;stats.lights=lights.length;stats.effects=effects.length;stats.shots=shots.length;
 const ids=(items,label)=>{const set=new Set();items.forEach((x,i)=>{const id=String(x.id??'');if(!id)issue('missing-id',label+'['+i+'].id','ID is required');else if(set.has(id))issue('duplicate-id',label+'['+i+'].id',id);set.add(id);});return set;};
 const actorIds=ids(actors,'actors'),cameraIds=ids(cameras,'cameras'),lightIds=ids(lights,'lights'),effectIds=ids(effects,'effects');ids(Array.isArray(doc.assets)?doc.assets:[],'assets');
 const shotIds=ids(shots,'shots');let previousStart=-Infinity;
 shots.forEach((s,i)=>{const path='shots['+i+']',start=Number(s.start),end=Number(s.end);if(!finite(start)||start<0)issue('invalid-shot-start',path+'.start',String(s.start));if(!finite(end)||end<=start)issue('invalid-shot-end',path+'.end',String(s.end));if(start<previousStart)issue('unordered-shots',path+'.start','Shots must be ordered by start time');previousStart=start;
  if(!cameraIds.has(String(s.cameraId)))issue('missing-shot-camera',path+'.cameraId',String(s.cameraId));
  (s.actorIds||[]).forEach(id=>{if(!actorIds.has(String(id)))issue('missing-shot-actor',path+'.actorIds',String(id));});
  (s.lightIds||[]).forEach(id=>{if(!lightIds.has(String(id)))issue('missing-shot-light',path+'.lightIds',String(id));});
  (s.effectIds||[]).forEach(id=>{if(!effectIds.has(String(id)))issue('missing-shot-effect',path+'.effectIds',String(id));});
  if(s.cameraTrack&&!Array.isArray(s.cameraTrack.keyframes))issue('invalid-camera-track',path+'.cameraTrack','keyframes must be an array');
  for(const [k,key] of (s.cameraTrack?.keyframes||[]).entries()){if(!finite(key.time)||Number(key.time)<0||key.time>end-start)issue('invalid-camera-key-time',path+'.cameraTrack.keyframes['+k+'].time',String(key.time));}
 });
 if(doc.duration!==undefined&&(!finite(doc.duration)||Number(doc.duration)<0))issue('invalid-duration','duration',String(doc.duration));
 if(doc.fps!==undefined&&(!finite(doc.fps)||Number(doc.fps)<=0||Number(doc.fps)>240))issue('invalid-fps','fps',String(doc.fps));
 return{valid:issues.length===0,issues,stats,document:doc,format:'TC3D-CINEMATIC-SCENE',version:'24.0.0'};
}
function createPackage(scene={}){
 const result=validateCinematicScene(scene);if(!result.valid)throw Error('invalid-cinematic-scene:'+result.issues.map(x=>x.code).join(','));
 return{format:'TC3D-CINEMATIC-SCENE',version:'24.0.0',scene:result.document};
}
function parsePackage(input){const pkg=typeof input==='string'?JSON.parse(input):JSON.parse(JSON.stringify(input));if(pkg.format!=='TC3D-CINEMATIC-SCENE'||pkg.version!=='24.0.0')throw Error('unsupported-cinematic-package');const v=validateCinematicScene(pkg.scene);if(!v.valid)throw Error('invalid-cinematic-scene:'+v.issues.map(x=>x.code).join(','));return pkg;}
function sampleShot(scene,time){
 const t=Number(time);if(!finite(t)||t<0)throw Error('time must be non-negative');const shots=scene.shots||[],shot=shots.find(s=>t>=s.start&&t<s.end)||null;if(!shot)return null;
 const local=t-shot.start,keys=shot.cameraTrack?.keyframes||[];let camera=null;if(keys.length){if(local<=keys[0].time)camera=keys[0].value;else if(local>=keys[keys.length-1].time)camera=keys[keys.length-1].value;else for(let i=1;i<keys.length;i++)if(local<=keys[i].time){const a=keys[i-1],b=keys[i],w=(local-a.time)/(b.time-a.time);camera=Object.fromEntries(Object.keys(a.value).map(k=>[k,Number(a.value[k])+(Number(b.value[k]??a.value[k])-Number(a.value[k]))*w]));break;}}
 return{shotId:shot.id,localTime:local,camera,actorIds:[...(shot.actorIds||[])],lightIds:[...(shot.lightIds||[])],effectIds:[...(shot.effectIds||[])],transition:shot.transition||'cut'};
}
function mountPanel(){if(typeof document==='undefined'||document.getElementById('tc3dStage24CinematicScenePanel'))return false;const host=document.getElementById('trozal3DStageDock')||document.getElementById('trozal3DLeft')||document.getElementById('trozal3DRight');if(!host)return false;const p=document.createElement('section');p.id='tc3dStage24CinematicScenePanel';p.className='panel workspace-panel';p.style.cssText='margin:10px 0;padding:12px;border-left:4px solid #f59e0b;border-radius:9px;background:#422d12;color:#fef3c7';p.innerHTML='<h3>TC3D Stage 24 · Cinematic Scene Interchange</h3><p>Multi-shot timeline · Camera tracks · Actors · Lighting · Effects</p><textarea rows="8" style="width:100%" aria-label="Cinematic scene package">{"duration":8,"fps":24,"actors":[{"id":"hero"}],"cameras":[{"id":"camera-main"}],"lights":[{"id":"key"}],"effects":[{"id":"mist"}],"shots":[{"id":"opening","start":0,"end":4,"cameraId":"camera-main","actorIds":["hero"],"lightIds":["key"],"effectIds":["mist"],"cameraTrack":{"keyframes":[{"time":0,"value":{"x":0,"y":2,"z":8}},{"time":4,"value":{"x":1,"y":2,"z":6}}]}},{"id":"closeup","start":4,"end":8,"cameraId":"camera-main","actorIds":["hero"]}]}</textarea><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" data-action="validate">Validate Scene</button><button type="button" data-action="sample">Sample Current Shot</button><button type="button" data-action="export">Export TC3D JSON</button></div><input type="number" step="0.1" value="2" aria-label="Scene time in seconds"><output aria-live="polite"></output>';host.appendChild(p);p.addEventListener('click',e=>{const action=e.target?.dataset?.action;if(!action)return;const out=p.querySelector('output');try{const scene=JSON.parse(p.querySelector('textarea').value),result=validateCinematicScene(scene);if(action==='validate')out.textContent=JSON.stringify({valid:result.valid,issues:result.issues,stats:result.stats});else if(action==='sample')out.textContent=JSON.stringify(sampleShot(scene,Number(p.querySelector('input').value)));else{out.textContent=JSON.stringify(createPackage(scene));}}catch(err){out.textContent=err.message;}});return true;}
if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
return Object.freeze({VERSION:'24.0.0',validateCinematicScene,createPackage,parsePackage,sampleShot,mountPanel});
});
