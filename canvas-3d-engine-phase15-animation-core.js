/* Engine Phase 15 — deterministic animation clip evaluation, blending and event dispatch. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE15=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const LIMITS=Object.freeze({tracks:4096,keysPerTrack:200000,events:10000,duration:86400,weight:1});
const finite=(v,label)=>{const n=Number(v);if(!Number.isFinite(n))throw Error(label+' must be finite');return n;};
const vec=(v,size,label)=>{if(!Array.isArray(v)&&!ArrayBuffer.isView(v))throw Error(label+' must be an array');if(v.length!==size)throw Error(label+' must have '+size+' components');return Array.from(v,(x)=>finite(x,label));};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function validateTrack(track){
 if(!track||typeof track!=='object')throw Error('Track must be an object');
 if(typeof track.target!=='string'||!track.target.trim()||track.target.length>160)throw Error('Track target is required');
 if(typeof track.path!=='string'||!['translation','rotation','scale','weights','value'].includes(track.path))throw Error('Unsupported animation track path');
 if(!Array.isArray(track.keys)||!track.keys.length||track.keys.length>LIMITS.keysPerTrack)throw Error('Track keys are missing or exceed the limit');
 const size=track.path==='rotation'?4:track.path==='translation'||track.path==='scale'?3:null;
 let last=-Infinity;
 for(const key of track.keys){if(!key||typeof key!=='object')throw Error('Invalid animation key');const t=finite(key.time,'Key time');if(t<0||t<=last)throw Error('Key times must be strictly increasing and non-negative');last=t;if(size)vec(key.value,size,'Key value');else if(Array.isArray(key.value))key.value.forEach(v=>finite(v,'Key value'));else finite(key.value,'Key value');}
 return true;
}
function validateClip(clip){
 if(!clip||typeof clip!=='object')throw Error('Animation clip must be an object');
 if(typeof clip.name!=='string'||!clip.name.trim()||clip.name.length>120)throw Error('Clip name is required');
 const duration=finite(clip.duration,'Clip duration');if(duration<=0||duration>LIMITS.duration)throw Error('Clip duration is outside supported range');
 if(!Array.isArray(clip.tracks)||clip.tracks.length>LIMITS.tracks)throw Error('Clip tracks are invalid or exceed the limit');
 clip.tracks.forEach(validateTrack);
 const events=clip.events||[];if(!Array.isArray(events)||events.length>LIMITS.events)throw Error('Clip events exceed the limit');
 let last=-Infinity;for(const e of events){const t=finite(e.time,'Event time');if(t<0||t>duration||t<last)throw Error('Events must be ordered within clip duration');if(typeof e.name!=='string'||!e.name.trim())throw Error('Event name is required');last=t;}
 return {valid:true,duration,trackCount:clip.tracks.length,eventCount:events.length};
}
function segment(keys,time){if(time<=keys[0].time)return[0,0];const n=keys.length-1;if(time>=keys[n].time)return[n,n];let lo=0,hi=n;while(lo+1<hi){const m=(lo+hi)>>1;if(keys[m].time<=time)lo=m;else hi=m;}return[lo,hi];}
function mixValue(a,b,t){if(Array.isArray(a)||ArrayBuffer.isView(a)){if(!Array.isArray(b)&&!ArrayBuffer.isView(b)||a.length!==b.length)throw Error('Key value dimensions differ');return Array.from(a,(v,i)=>Number(v)+(Number(b[i])-Number(v))*t);}return Number(a)+(Number(b)-Number(a))*t;}
function slerp(a,b,t){let q1=vec(a,4,'Quaternion'),q2=vec(b,4,'Quaternion'),dot=q1.reduce((s,v,i)=>s+v*q2[i],0);if(dot<0){q2=q2.map(v=>-v);dot=-dot;}if(dot>.9995){const q=q1.map((v,i)=>v+(q2[i]-v)*t),l=Math.hypot(...q)||1;return q.map(v=>v/l);}const theta=Math.acos(clamp(dot,-1,1)),sin=Math.sin(theta)||1;return q1.map((v,i)=>v*Math.sin((1-t)*theta)/sin+q2[i]*Math.sin(t*theta)/sin);}
function sampleTrack(track,time){
 validateTrack(track);const keys=track.keys,t=clamp(finite(time,'Sample time'),keys[0].time,keys[keys.length-1].time),[a,b]=segment(keys,t),ka=keys[a],kb=keys[b];if(a===b)return Array.isArray(ka.value)?ka.value.slice():ka.value;
 const span=kb.time-ka.time,u=span?(t-ka.time)/span:0,mode=kb.interpolation||track.interpolation||'linear';
 if(mode==='step')return Array.isArray(ka.value)?ka.value.slice():ka.value;
 if(track.path==='rotation')return slerp(ka.value,kb.value,u);
 if(mode==='cubic'){
  const p0=ka.value,p1=kb.value,m0=ka.outTangent||ka.tangent|| (Array.isArray(p0)?p0.map(()=>0):0),m1=kb.inTangent||kb.tangent||(Array.isArray(p1)?p1.map(()=>0):0);
  const h00=2*u*u*u-3*u*u+1,h10=u*u*u-2*u*u+u,h01=-2*u*u*u+3*u*u,h11=u*u*u-u*u;
  if(Array.isArray(p0))return p0.map((v,i)=>h00*v+h10*span*Number(m0[i]||0)+h01*Number(p1[i])+h11*span*Number(m1[i]||0));
  return h00*Number(p0)+h10*span*Number(m0)+h01*Number(p1)+h11*span*Number(m1);
 }
 return mixValue(ka.value,kb.value,u);
}
function sampleClip(clip,time,options={}){validateClip(clip);let t=finite(time,'Sample time');if(options.loop===true)t=((t%clip.duration)+clip.duration)%clip.duration;else t=clamp(t,0,clip.duration);const values={};for(const track of clip.tracks){const key=track.target+'|'+track.path;values[key]={target:track.target,path:track.path,value:sampleTrack(track,t)};}return{clip:clip.name,time:t,duration:clip.duration,values};}
function blendSamples(a,b,weight){const w=clamp(finite(weight,'Blend weight'),0,1),out={};for(const key of new Set([...Object.keys(a.values||{}),...Object.keys(b.values||{})])){const av=a.values&&a.values[key],bv=b.values&&b.values[key];if(!av){out[key]=bv;continue;}if(!bv){out[key]=av;continue;}const value=av.path==='rotation'?slerp(av.value,bv.value,w):mixValue(av.value,bv.value,w);out[key]={target:av.target,path:av.path,value};}return{time:a.time+(b.time-a.time)*w,values:out,blendWeight:w};}
function eventsBetween(clip,fromTime,toTime,options={}){validateClip(clip);const from=finite(fromTime,'From time'),to=finite(toTime,'To time');if(to<from&&!options.loop)throw Error('Event interval must be forward');const out=[];if(to>=from){for(const event of clip.events||[])if(event.time>from&&event.time<=to)out.push({...event});}else if(options.loop){for(const event of clip.events||[])if(event.time>from)out.push({...event});for(const event of clip.events||[])if(event.time<=to)out.push({...event,looped:true});}return out;}
function createPlayer(clips,options={}){if(!Array.isArray(clips)||!clips.length)throw Error('At least one animation clip is required');clips.forEach(validateClip);const byName=new Map(clips.map(c=>[c.name,c]));let active=options.clip||clips[0].name,time=0,playing=false,speed=1,loop=options.loop!==false,previous=0;function clip(){const c=byName.get(active);if(!c)throw Error('Unknown clip '+active);return c;}function seek(t){time=clamp(finite(t,'Player time'),0,clip().duration);return evaluate();}function evaluate(){return sampleClip(clip(),time,{loop:false});}function update(delta){const dt=clamp(finite(delta,'Delta time'),0,.5)*speed;if(playing){const before=time;time+=dt;if(loop)time%=clip().duration;else if(time>=clip().duration){time=clip().duration;playing=false;}return{sample:evaluate(),events:eventsBetween(clip(),before,time,{loop}),playing,time};}return{sample:evaluate(),events:[],playing,time};}function select(name){if(!byName.has(name))throw Error('Unknown clip '+name);active=name;time=0;return evaluate();}return Object.freeze({play(){playing=true;return evaluate();},pause(){playing=false;return evaluate();},stop(){playing=false;time=0;return evaluate();},seek,update,select,setSpeed(v){speed=clamp(finite(v,'Speed'),-4,4);return speed;},setLoop(v){loop=!!v;return loop;},getState(){return{clip:active,time,playing,speed,loop};},evaluate});}
return Object.freeze({version:1,limits:LIMITS,validateTrack,validateClip,sampleTrack,sampleClip,blendSamples,eventsBetween,createPlayer});
});