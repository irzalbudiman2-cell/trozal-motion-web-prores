/* TC3D Stage 23 — animation validation, diagnostics and deterministic safe recovery. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_TC3D_STAGE23=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const finite=v=>Number.isFinite(Number(v));
function validateAnimationPackage(input={}){
 const doc=JSON.parse(JSON.stringify(input)),issues=[],stats={bones:0,materials:0,tracks:0,keyframes:0};
 const skeleton=doc.skeleton||{},bones=Array.isArray(skeleton.bones)?skeleton.bones:[],boneIds=new Set(bones.map(b=>String(b.id??b.name)));
 const materials=Array.isArray(doc.materials)?doc.materials:[],materialIds=new Set(materials.map(m=>String(m.id??m.name)));
 const tracks=Array.isArray(doc.tracks)?doc.tracks:[];
 stats.bones=bones.length;stats.materials=materials.length;stats.tracks=tracks.length;
 const issue=(code,path,detail,severity='error')=>issues.push({code,path,detail,severity});
 const ids=new Set();for(let i=0;i<tracks.length;i++){const tr=tracks[i],id=String(tr.id??'track-'+i);if(ids.has(id))issue('duplicate-track-id','tracks['+i+'].id',id);ids.add(id);
  if(tr.enabled!==false&&tr.targetType==='bone'&&!boneIds.has(String(tr.target)))issue('missing-bone','tracks['+i+'].target',String(tr.target));
  if(tr.enabled!==false&&tr.targetType==='material'&&!materialIds.has(String(tr.target)))issue('missing-material','tracks['+i+'].target',String(tr.target));
  if(!['bone','material','transform','morph','camera','object'].includes(tr.targetType||'transform'))issue('unsupported-target-type','tracks['+i+'].targetType',String(tr.targetType));
  const keys=Array.isArray(tr.keyframes)?tr.keyframes:[];stats.keyframes+=keys.length;let previous=-Infinity;
  for(let k=0;k<keys.length;k++){const time=keys[k].time;if(!finite(time)||Number(time)<0)issue('invalid-keyframe-time','tracks['+i+'].keyframes['+k+'].time',String(time));else{if(Number(time)<previous)issue('unordered-keyframes','tracks['+i+'].keyframes['+k+'].time','Keyframes are not sorted by time');previous=Number(time);}
   if(keys[k].value===undefined||keys[k].value===null)issue('missing-keyframe-value','tracks['+i+'].keyframes['+k+'].value','Value is required');
  }
 }
 const duration=doc.duration;if(duration!==undefined&&(!finite(duration)||Number(duration)<0))issue('invalid-duration','duration',String(duration));
 const idsAll=new Set();for(let i=0;i<bones.length;i++){const id=String(bones[i].id??bones[i].name);if(idsAll.has(id))issue('duplicate-bone-id','skeleton.bones['+i+']',id);idsAll.add(id);if(bones[i].parent!=null&&!boneIds.has(String(bones[i].parent)))issue('missing-bone-parent','skeleton.bones['+i+'].parent',String(bones[i].parent));}
 return{valid:issues.every(x=>x.severity!=='error'),issues,stats,document:doc};
}
function recoverAnimationPackage(input={}){
 const validation=validateAnimationPackage(input),doc=validation.document,repairs=[];
 doc.skeleton=doc.skeleton||{};doc.skeleton.bones=Array.isArray(doc.skeleton.bones)?doc.skeleton.bones:[];
 doc.materials=Array.isArray(doc.materials)?doc.materials:[];doc.tracks=Array.isArray(doc.tracks)?doc.tracks:[];
 const boneIds=new Set(doc.skeleton.bones.map(b=>String(b.id??b.name))),materialIds=new Set(doc.materials.map(m=>String(m.id??m.name)));
 for(let i=0;i<doc.tracks.length;i++){const tr=doc.tracks[i];if(tr.targetType==='bone'&&!boneIds.has(String(tr.target))){tr.enabled=false;tr.recovery='disabled-missing-bone';repairs.push({code:'disabled-missing-bone-track',path:'tracks['+i+']'});}
  if(tr.targetType==='material'&&!materialIds.has(String(tr.target))){tr.enabled=false;tr.recovery='disabled-missing-material';repairs.push({code:'disabled-missing-material-track',path:'tracks['+i+']'});}
  if(Array.isArray(tr.keyframes)){const before=tr.keyframes.length;tr.keyframes=tr.keyframes.filter(k=>finite(k.time)&&Number(k.time)>=0&&k.value!==undefined&&k.value!==null).sort((a,b)=>Number(a.time)-Number(b.time));if(tr.keyframes.length!==before)repairs.push({code:'removed-invalid-keyframes',path:'tracks['+i+']',removed:before-tr.keyframes.length});}
 }
 if(doc.duration!==undefined&&(!finite(doc.duration)||Number(doc.duration)<0)){delete doc.duration;repairs.push({code:'removed-invalid-duration',path:'duration'});}
 const after=validateAnimationPackage(doc);return{recovered:after.valid,repairs,validation:after,document:doc,policy:'deterministic-safe-repair-no-invented-assets'};
}
function mountPanel(){if(typeof document==='undefined'||document.getElementById('tc3dStage23RecoveryPanel'))return false;const host=document.getElementById('trozal3DStageDock')||document.getElementById('trozal3DLeft')||document.getElementById('trozal3DRight');if(!host)return false;const p=document.createElement('section');p.id='tc3dStage23RecoveryPanel';p.className='panel workspace-panel';p.style.cssText='margin:10px 0;padding:12px;border-left:4px solid #8b5cf6;border-radius:9px;background:#241a42;color:#ede9fe';p.innerHTML='<h3>TC3D Stage 23 · Animation Validation & Recovery</h3><p>Missing bones/materials · Broken references · Keyframe timing · Safe repair</p><textarea rows="5" style="width:100%" aria-label="TC3D animation package">{"duration":2,"skeleton":{"bones":[{"id":"root"},{"id":"head","parent":"root"}]},"materials":[{"id":"skin"}],"tracks":[{"id":"face","targetType":"bone","target":"head","property":"rotation","keyframes":[{"time":0,"value":[0,0,0]},{"time":1,"value":[0,0,0.4]}]},{"id":"coat","targetType":"material","target":"missing","keyframes":[{"time":0,"value":1}]}]}</textarea><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" data-action="validate">Validate</button><button type="button" data-action="recover">Auto Recover</button></div><output aria-live="polite"></output>';host.appendChild(p);p.addEventListener('click',e=>{const action=e.target?.dataset?.action;if(!action)return;const out=p.querySelector('output');try{const data=JSON.parse(p.querySelector('textarea').value),result=action==='recover'?recoverAnimationPackage(data):validateAnimationPackage(data);out.textContent=JSON.stringify({valid:result.valid??result.validation.valid,issues:result.issues??result.validation.issues,repairs:result.repairs||[],stats:result.stats??result.validation.stats});if(action==='recover'&&result.recovered)p.querySelector('textarea').value=JSON.stringify(result.document,null,2);}catch(err){out.textContent=err.message;}});return true;}
if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
return Object.freeze({VERSION:'23.0.0',validateAnimationPackage,recoverAnimationPackage,mountPanel});
});
