/* TROZAL MOTION · Canvas 3D Stage 7K Universal Motion Graph */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_CANVAS3D_MOTION_GRAPH=api;})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
 'use strict';
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):0));
 const finite=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
 const EASINGS={linear:t=>t,'ease-in':t=>t*t,'ease-out':t=>1-(1-t)*(1-t),'ease-in-out':t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2};
 function normalizeSamples(input){
  if(!Array.isArray(input))throw new TypeError('Motion samples must be an array.');
  const samples=input.slice(0,240).map((s,i)=>({time:clamp(finite(s&&s.time,i/30),0,120),x:clamp(finite(s&&s.x),-1,1),y:clamp(finite(s&&s.y),-1,1),energy:clamp(finite(s&&s.energy),0,1)})).sort((a,b)=>a.time-b.time);
  if(samples.length<2)throw new Error('At least two motion samples are required.');
  const out=[];for(const s of samples){if(out.length&&s.time<=out[out.length-1].time)s.time=out[out.length-1].time+.001;out.push(s);}
  return out;
 }
 function createGraphFromSamples(input,options={}){
  const samples=normalizeSamples(input),duration=clamp(finite(options.duration,samples[samples.length-1].time),.05,120),scale=clamp(finite(options.scale,1),0,4),meanX=samples.reduce((a,s)=>a+s.x,0)/samples.length,meanY=samples.reduce((a,s)=>a+s.y,0)/samples.length;
  const firstTime=samples[0].time,lastTime=samples[samples.length-1].time,span=Math.max(.001,lastTime-firstTime);\n  const keys=samples.map(s=>({time:clamp((s.time-firstTime)/span*duration,0,duration),value:{x:clamp((s.x-meanX)*.75*scale,-1,1),y:clamp((meanY-s.y)*.65*scale,-1,1),energy:s.energy}}));
  const tracks=[
   {id:'translation',target:'object',property:'position',channels:['x','y'],keys:keys.map(k=>({time:k.time,value:{x:k.value.x,y:k.value.y},easing:'linear'}))},
   {id:'orientation',target:'object',property:'rotation',channels:['rx','ry','rz'],keys:keys.map(k=>({time:k.time,value:{rx:-k.value.y*22,ry:k.value.x*30,rz:k.value.x*8},easing:'linear'}))},
   {id:'motion-energy',target:'metadata',property:'energy',channels:['energy'],keys:keys.map(k=>({time:k.time,value:{energy:k.value.energy},easing:'linear'}))}
  ];
  return {version:1,id:String(options.id||'motion-'+Date.now().toString(36)),name:String(options.name||'Video Motion Capture').slice(0,80),duration,loop:!!options.loop,nodes:[{id:'source',type:'motion-clip',name:'Captured motion',start:0,duration}],transitions:options.loop?[{from:'source',to:'source',trigger:'loop',blend:clamp(finite(options.blend,.15),0,2)}]:[],tracks,metadata:{source:String(options.source||'sampled-video'),sampleCount:samples.length,meanMotion:samples.reduce((a,s)=>a+s.energy,0)/samples.length,coordinateSpace:'normalized-2d'}}; 
 }
 function validateGraph(graph){
  const errors=[],g=graph&&typeof graph==='object'?graph:{};
  if(g.version!==1)errors.push('Unsupported motion graph version.');
  if(!Array.isArray(g.nodes)||!g.nodes.length)errors.push('Motion graph requires at least one node.');
  if(!Array.isArray(g.tracks)||!g.tracks.length)errors.push('Motion graph requires at least one track.');
  const ids=new Set((g.nodes||[]).map(n=>n&&String(n.id)));
  for(const e of g.transitions||[]){if(!ids.has(String(e.from))||!ids.has(String(e.to)))errors.push('Transition references a missing node.');}
  for(const t of g.tracks||[]){if(!Array.isArray(t.keys)||!t.keys.length)errors.push('Track '+String(t.id)+' has no keys.');let last=-Infinity;for(const k of t.keys||[]){if(!Number.isFinite(Number(k.time))||Number(k.time)<last)errors.push('Track '+String(t.id)+' keys must be sorted by time.');last=Number(k.time);}}
  return {valid:errors.length===0,errors};
 }
 function sampleTrack(track,time){
  const keys=track.keys||[];if(!keys.length)return {};
  if(time<=keys[0].time)return {...keys[0].value};
  if(time>=keys[keys.length-1].time)return {...keys[keys.length-1].value};
  let i=1;while(i<keys.length&&keys[i].time<time)i++;
  const a=keys[i-1],b=keys[i],span=Math.max(.000001,b.time-a.time),raw=clamp((time-a.time)/span,0,1),ease=EASINGS[a.easing]||EASINGS.linear,t=ease(raw),out={};
  for(const key of Object.keys(b.value||{})){const av=finite(a.value&&a.value[key],finite(b.value[key])),bv=finite(b.value[key]);out[key]=av+(bv-av)*t;}
  return out;
 }
 function sampleGraph(graph,time){
  const check=validateGraph(graph);if(!check.valid)throw new Error(check.errors.join(' '));
  const t=clamp(finite(time),0,clamp(finite(graph.duration),.05,120)),out={};
  for(const track of graph.tracks){if(track.target==='metadata')continue;const v=sampleTrack(track,t);Object.assign(out,v);}
  return out;
 }
 function applyGraphToObject(object,graph,options={}){
  if(!object||typeof object!=='object')throw new TypeError('A target Scene object is required.');
  const check=validateGraph(graph);if(!check.valid)throw new Error(check.errors.join(' '));
  const start=clamp(finite(options.startTime,0),0,120),scale=clamp(finite(options.intensity,1),0,4),replace=!!options.replace,base={x:finite(object.x),y:finite(object.y),z:finite(object.z),rx:finite(object.rx),ry:finite(object.ry),rz:finite(object.rz),sx:finite(object.sx,1),sy:finite(object.sy,1),sz:finite(object.sz,1)};
  const generated=[];const pos=(graph.tracks||[]).find(t=>t.property==='position'),rot=(graph.tracks||[]).find(t=>t.property==='rotation');
  const times=[...new Set([...(pos?.keys||[]).map(k=>k.time),...(rot?.keys||[]).map(k=>k.time)])].sort((a,b)=>a-b);
  for(const t of times){const p=pos?sampleTrack(pos,t):{},r=rot?sampleTrack(rot,t):{};generated.push({time:Number((start+t).toFixed(4)),values:{...base,x:base.x+finite(p.x)*scale,y:base.y+finite(p.y)*scale,rx:base.rx+finite(r.rx)*scale,ry:base.ry+finite(r.ry)*scale,rz:base.rz+finite(r.rz)*scale},easing:'ease-in-out',motionGraphId:graph.id});}
  const existing=replace?[]:(Array.isArray(object.keyframes)?object.keyframes.slice():[]);
  const merged=existing.filter(k=>!generated.some(n=>Math.abs(finite(k.time)-n.time)<.0005)).concat(generated).sort((a,b)=>a.time-b.time).slice(0,500);
  object.keyframes=merged;object.motionGraph={version:graph.version,id:graph.id,name:graph.name,duration:graph.duration,loop:graph.loop,source:graph.metadata?.source||'unknown',sampleCount:graph.metadata?.sampleCount||times.length,appliedAt:start,intensity:scale};
  return {added:generated.length,total:merged.length,range:{start,end:start+graph.duration}};
 }
 return {normalizeSamples,createGraphFromSamples,validateGraph,sampleGraph,applyGraphToObject};
});
