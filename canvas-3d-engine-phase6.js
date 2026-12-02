/* TROZAL Engine Phase 6 · deterministic scene sequencing and preview/render parity.
 * Renderer-neutral reference functions. Does not replace repo-specific UI or renderer paths.
 */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE6=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const finite=Number.isFinite, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const vector=(v,n=3)=>Array.isArray(v)&&v.length===n&&v.every(finite)?v.slice():Array(n).fill(0);
function validateSequence(sequence){
 const errors=[];
 if(!sequence||typeof sequence!=='object')return{valid:false,errors:['sequence must be an object']};
 if(!Array.isArray(sequence.scenes)||!sequence.scenes.length||sequence.scenes.length>200)errors.push('scenes must contain 1–200 entries');
 const ids=new Set();
 (Array.isArray(sequence.scenes)?sequence.scenes:[]).forEach((scene,i)=>{
  if(!scene||typeof scene!=='object'){errors.push('scene['+i+'] must be an object');return;}
  if(typeof scene.id!=='string'||!scene.id.trim()||ids.has(scene.id))errors.push('scene['+i+'] has missing or duplicate id');else ids.add(scene.id);
  if(!finite(scene.start)||scene.start<0)errors.push('scene['+i+'].start must be >= 0');
  if(!finite(scene.duration)||scene.duration<=0||scene.duration>120)errors.push('scene['+i+'].duration must be 0–120');
  if(scene.groupTracks!==undefined&&!Array.isArray(scene.groupTracks))errors.push('scene['+i+'].groupTracks must be an array');
 });
 return{valid:errors.length===0,errors};
}
function easing(t,name){
 t=clamp(t,0,1);if(name==='hold')return 0;if(name==='ease-in')return t*t;if(name==='ease-out')return 1-(1-t)*(1-t);if(name==='ease-in-out')return t*t*(3-2*t);return t;
}
function sampleKeyframes(keys,time){
 if(!Array.isArray(keys)||!keys.length)return null;
 const sorted=keys.slice().sort((a,b)=>a.time-b.time);
 if(time<=sorted[0].time)return structuredCloneSafe(sorted[0].value||{});
 if(time>=sorted[sorted.length-1].time)return structuredCloneSafe(sorted[sorted.length-1].value||{});
 let i=1;while(i<sorted.length&&sorted[i].time<time)i++;
 const a=sorted[i-1],b=sorted[i],u=easing((time-a.time)/Math.max(1e-9,b.time-a.time),b.easing||'linear');
 const out={};for(const k of new Set([...Object.keys(a.value||{}),...Object.keys(b.value||{})])){
  const x=a.value?.[k],y=b.value?.[k];
  if(Array.isArray(x)&&Array.isArray(y)&&x.length===y.length)out[k]=x.map((v,j)=>finite(v)&&finite(y[j])?v+(y[j]-v)*u:y[j]);
  else if(finite(x)&&finite(y))out[k]=x+(y-x)*u;else out[k]=structuredCloneSafe(y===undefined?x:y);
 }
 return out;
}
function structuredCloneSafe(v){if(Array.isArray(v))return v.map(structuredCloneSafe);if(v&&typeof v==='object'){const o={};Object.keys(v).forEach(k=>o[k]=structuredCloneSafe(v[k]));return o;}return v;}
function sampleGroupTrack(track,time){
 const keys=Array.isArray(track?.keyframes)?track.keyframes:[];
 const value=sampleKeyframes(keys,time);
 return value?{groupId:String(track.groupId||''),members:Array.isArray(track.members)?track.members.slice():[],transform:value}:null;
}
function sampleCameraTrack(track,time){
 if(!track||!Array.isArray(track.keyframes))return null;
 const value=sampleKeyframes(track.keyframes,time);if(!value)return null;
 return{position:vector(value.position),target:vector(value.target),fov:finite(value.fov)?clamp(value.fov,10,120):null};
}
function resolveFrame(sequence,time){
 const check=validateSequence(sequence);if(!check.valid)throw new Error('Invalid sequence: '+check.errors.join('; '));
 const t=Math.max(0,Number(time)||0),active=sequence.scenes.filter(s=>t>=s.start&&t<=s.start+s.duration);
 return active.map(scene=>({sceneId:scene.id,localTime:clamp(t-scene.start,0,scene.duration),duration:scene.duration,groupTransforms:(scene.groupTracks||[]).map(track=>sampleGroupTrack(track,clamp(t-scene.start,0,scene.duration))).filter(Boolean),camera:sampleCameraTrack(scene.cameraTrack,clamp(t-scene.start,0,scene.duration))}));
}
function frameSignature(frame){
 return JSON.stringify(frame,(k,v)=>Array.isArray(v)?v.map(x=>typeof x==='number'?Number(x.toFixed(6)):x):typeof v==='number'?Number(v.toFixed(6)):v);
}
function comparePreviewRender(preview,render){
 const a=frameSignature(preview),b=frameSignature(render);
 return{match:a===b,previewSignature:a,renderSignature:b};
}
return Object.freeze({version:1,validateSequence,sampleKeyframes,sampleGroupTrack,sampleCameraTrack,resolveFrame,frameSignature,comparePreviewRender});
});
