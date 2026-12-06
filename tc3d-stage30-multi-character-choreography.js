/* TC3D Stage 30 — portable multi-character scene choreography package. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_TC3D_STAGE30=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const clone=v=>JSON.parse(JSON.stringify(v));
const stable=v=>Array.isArray(v)?'['+v.map(stable).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}':JSON.stringify(v);
function validateChoreography(input={}){
 const p=clone(input),issues=[],warnings=[],add=(code,path,severity='error')=>(severity==='warning'?warnings:issues).push({code,path,severity});
 if(p.format!=='TC3D-MULTI-CHARACTER-CHOREOGRAPHY')add('invalid-format','format');
 if(p.version!=='30.0.0')add('unsupported-version','version');
 const chars=Array.isArray(p.characters)?p.characters:[],ids=new Set();
 chars.forEach((c,i)=>{const path='characters['+i+']';if(!c.id)add('missing-character-id',path+'.id');else if(ids.has(c.id))add('duplicate-character-id',path+'.id');ids.add(c.id);if(!c.rigRef)add('missing-character-rig',path+'.rigRef');if(c.role!==undefined&&!String(c.role))add('invalid-character-role',path+'.role');});
 const cues=Array.isArray(p.cues)?p.cues:[],cueIds=new Set();cues.forEach((c,i)=>{const path='cues['+i+']';if(!c.id)add('missing-cue-id',path+'.id');else if(cueIds.has(c.id))add('duplicate-cue-id',path+'.id');cueIds.add(c.id);if(!ids.has(c.characterId))add('unknown-cue-character',path+'.characterId');if(!Number.isFinite(Number(c.time))||Number(c.time)<0)add('invalid-cue-time',path+'.time');if(c.duration!==undefined&&(!Number.isFinite(Number(c.duration))||Number(c.duration)<0))add('invalid-cue-duration',path+'.duration');});
 const formations=Array.isArray(p.formations)?p.formations:[];formations.forEach((f,i)=>{const path='formations['+i+']';if(!f.id)add('missing-formation-id',path+'.id');if(!Array.isArray(f.members)||!f.members.length)add('empty-formation',path+'.members');else f.members.forEach((id,j)=>{if(!ids.has(id))add('unknown-formation-member',path+'.members['+j+']');});if(f.positions!==undefined&&(!Array.isArray(f.positions)||f.positions.length!==f.members.length))add('formation-position-count-mismatch',path+'.positions');});
 const markers=Array.isArray(p.syncMarkers)?p.syncMarkers:[];markers.forEach((m,i)=>{if(!m.id)add('missing-sync-marker-id','syncMarkers['+i+'].id');if(!Number.isFinite(Number(m.time))||Number(m.time)<0)add('invalid-sync-marker-time','syncMarkers['+i+'].time');});
 const sorted=cues.slice().sort((a,b)=>Number(a.time)-Number(b.time)||String(a.characterId).localeCompare(String(b.characterId))||String(a.id).localeCompare(String(b.id)));
 if(chars.length>1&&!markers.length)add('multi-character-sync-markers-absent','syncMarkers','warning');
 return{valid:issues.length===0,issues,warnings,stats:{characters:chars.length,cues:cues.length,formations:formations.length,syncMarkers:markers.length},schedule:sorted,document:p};
}
function createPackage(scene,options={}){
 const doc=clone(scene||{});const pkg={format:'TC3D-MULTI-CHARACTER-CHOREOGRAPHY',version:'30.0.0',scene:{id:doc.id||'scene',name:doc.name||'Multi-character scene',fps:Number(options.fps)||Number(doc.fps)||30,duration:Number(options.duration)||Number(doc.duration)||0},characters:doc.characters||[],formations:doc.formations||[],syncMarkers:doc.syncMarkers||[],cues:doc.cues||[],manifest:{packageType:'multi-character-choreography',createdBy:'TROZAL MOTION TC3D Stage 30'}};const v=validateChoreography(pkg);if(!v.valid)throw Error('invalid-tc3d-stage30-package:'+v.issues.map(x=>x.code).join(','));pkg.manifest.stats=v.stats;return pkg;
}
function importPackage(input){const p=typeof input==='string'?JSON.parse(input):clone(input),v=validateChoreography(p);if(!v.valid)throw Error('invalid-tc3d-stage30-package:'+v.issues.map(x=>x.code).join(','));return p;}
function exportPackage(input){return stable(importPackage(input));}
function buildSchedule(input){const p=importPackage(input);return validateChoreography(p).schedule.map(c=>({...c,frame:Math.round(Number(c.time)*p.scene.fps)}));}
function mountPanel(){
 if(typeof document==='undefined'||document.getElementById('tc3dStage30ChoreographyPanel'))return false;
 const host=document.getElementById('trozal3DStageDock');if(!host)return false;
 const p=document.createElement('section');p.id='tc3dStage30ChoreographyPanel';p.className='panel workspace-panel';
 p.style.cssText='background:linear-gradient(145deg,#123f43,#0a272d 58%,#123b3d);border:1px solid #35b7a8;border-radius:9px;color:#e7fffa;padding:12px';
 p.innerHTML='<h3 style="color:#adfff0">TC3D Stage 30 · Multi-Character Scene Choreography</h3><p>Susun aktor, formasi bersama, marker sinkronisasi, cue berwaktu, dan jadwal frame deterministik.</p><textarea data-scene rows="8" style="width:100%;box-sizing:border-box;background:#071c23;color:#effffb;border:1px solid #286c68;border-radius:6px;padding:8px">{"id":"scene-01","fps":30,"duration":8,"characters":[{"id":"hero","rigRef":"rig://hero","role":"lead"},{"id":"partner","rigRef":"rig://partner","role":"support"}],"formations":[{"id":"opening","members":["hero","partner"],"positions":[{"x":-1,"y":0,"z":0},{"x":1,"y":0,"z":0}]}],"syncMarkers":[{"id":"start","time":0},{"id":"impact","time":3.5}],"cues":[{"id":"hero-enter","characterId":"hero","time":0,"action":"enter"},{"id":"partner-react","characterId":"partner","time":3.5,"action":"react"}]}</textarea><div style="display:flex;gap:7px;flex-wrap:wrap;margin:8px 0"><button type="button" data-build>Validate & build package</button><button type="button" data-download disabled>Download TC3D package</button></div><output data-status aria-live="polite" style="display:block;white-space:pre-wrap;overflow-wrap:anywhere;color:#b8fff0;font-size:11px"></output>';
 host.appendChild(p);
 let latest=null;
 const status=p.querySelector('[data-status]'),download=p.querySelector('[data-download]');
 p.querySelector('[data-build]').addEventListener('click',()=>{
  try{latest=createPackage(JSON.parse(p.querySelector('[data-scene]').value));const json=exportPackage(latest);status.textContent='VALID · '+JSON.stringify(latest.manifest.stats)+'\nFrame schedule: '+JSON.stringify(buildSchedule(latest));download.disabled=false;download.dataset.payload=json;}
  catch(e){latest=null;download.disabled=true;delete download.dataset.payload;status.textContent='INVALID · '+e.message;}
 });
 download.addEventListener('click',()=>{
  const payload=download.dataset.payload;if(!payload)return;
  const url=URL.createObjectURL(new Blob([payload],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='tc3d-stage30-choreography.json';a.click();URL.revokeObjectURL(url);
 });
 return true;
}
if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
return Object.freeze({VERSION:'30.0.0',validateChoreography,createPackage,importPackage,exportPackage,buildSchedule,mountPanel});
});
