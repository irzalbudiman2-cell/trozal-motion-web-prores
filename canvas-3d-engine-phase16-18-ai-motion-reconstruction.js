/* Engine Phase 16.18 — pose-landmark reconstruction, temporal smoothing and skeletal retargeting. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE16_18=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const finite=v=>Number.isFinite(Number(v));
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number(v)));
function normalizeLandmark(value){
 if(Array.isArray(value))value={x:value[0],y:value[1],z:value[2]??0,confidence:value[3]??1};
 if(!value||!finite(value.x)||!finite(value.y)||!finite(value.z??0))return null;
 return{x:Number(value.x),y:Number(value.y),z:Number(value.z??0),confidence:clamp(value.confidence??value.visibility??1)};
}
function normalizeFrame(frame,index){
 const timestamp=Number(frame.timestamp??frame.time??index/30),source=frame.landmarks||frame.pose||{};
 const landmarks={};for(const [name,value] of Object.entries(source)){const point=normalizeLandmark(value);if(point)landmarks[name]=point;}
 return{timestamp,landmarks};
}
function createMotionReconstructor(options={}){
 const confidenceThreshold=clamp(options.confidenceThreshold??.25),smoothing=clamp(options.smoothing??.35),fps=Math.max(1,Math.min(240,Math.round(options.fps??30)));
 function reconstruct(inputFrames,mapping={},config={}){
  if(!Array.isArray(inputFrames)||!inputFrames.length)throw Error('frames must be a non-empty array');
  const frames=inputFrames.map(normalizeFrame).sort((a,b)=>a.timestamp-b.timestamp);
  const outputFps=Number(config.fps??fps);if(!Number.isFinite(outputFps)||outputFps<1||outputFps>240)throw Error('fps must be between 1 and 240');
  for(let i=0;i<frames.length;i++){if(!finite(frames[i].timestamp)||frames[i].timestamp<0)throw Error('invalid frame timestamp');if(i&&frames[i].timestamp===frames[i-1].timestamp)throw Error('duplicate frame timestamp');}
  const boneMap=Object.keys(mapping).length?mapping:{hipCenter:'pelvis',leftShoulder:'leftUpperArm',rightShoulder:'rightUpperArm',leftElbow:'leftForearm',rightElbow:'rightForearm',leftWrist:'leftHand',rightWrist:'rightHand',leftKnee:'leftLowerLeg',rightKnee:'rightLowerLeg',leftAnkle:'leftFoot',rightAnkle:'rightFoot',nose:'head'};
  const rootKey=config.rootLandmark||'hipCenter',scale=finite(config.scale)?Number(config.scale):1,previous={};
  const tracks={},diagnostics={inputFrames:frames.length,acceptedLandmarks:0,lowConfidence:0,missingLandmarks:0,retargetedBones:0};
  for(let fi=0;fi<frames.length;fi++){
   const frame=frames[fi],rootPoint=frame.landmarks[rootKey]||frame.landmarks.hipCenter||{x:0,y:0,z:0,confidence:1};
   for(const [landmark,bone] of Object.entries(boneMap)){
    if(!bone)continue;
    let p=frame.landmarks[landmark];
    if(!p||p.confidence<confidenceThreshold){diagnostics.lowConfidence++;if(previous[landmark])p=previous[landmark];else{diagnostics.missingLandmarks++;continue;}}
    else{diagnostics.acceptedLandmarks++;const prior=previous[landmark];if(prior)p={x:prior.x*(1-smoothing)+p.x*smoothing,y:prior.y*(1-smoothing)+p.y*smoothing,z:prior.z*(1-smoothing)+p.z*smoothing,confidence:p.confidence};previous[landmark]=p;}
    const value={x:(p.x-rootPoint.x)*scale,y:(p.y-rootPoint.y)*scale,z:(p.z-rootPoint.z)*scale};
    (tracks[bone]||(tracks[bone]=[])).push({time:frame.timestamp-frames[0].timestamp,value});
   }
  }
  diagnostics.retargetedBones=Object.keys(tracks).length;
  const duration=Math.max(0,frames[frames.length-1].timestamp-frames[0].timestamp);
  return{format:'TROZAL-MOTION-CLIP',version:'1.0.0',source:'pose-landmarks',fps:outputFps,duration,tracks:Object.entries(tracks).map(([bone,keyframes])=>({targetType:'bone',target:bone,property:'position',interpolation:'linear',keyframes})),diagnostics,metadata:{coordinateSpace:config.coordinateSpace||'normalized-image',rootLandmark:rootKey,confidenceThreshold,smoothing}};
 }
 return Object.freeze({reconstruct,settings:{confidenceThreshold,smoothing,fps}});
}
function sampleTrack(track,time){
 const keys=track?.keyframes||[];if(!keys.length)return null;if(time<=keys[0].time)return keys[0].value;if(time>=keys[keys.length-1].time)return keys[keys.length-1].value;
 for(let i=1;i<keys.length;i++)if(time<=keys[i].time){const a=keys[i-1],b=keys[i],t=(time-a.time)/(b.time-a.time),av=a.value,bv=b.value;if(Array.isArray(av)&&Array.isArray(bv))return av.map((v,j)=>Number(v)+(Number(bv[j])-Number(v))*t);if(av&&bv&&typeof av==='object')return Object.fromEntries(Object.keys(av).map(k=>[k,Number(av[k])+(Number(bv[k]??av[k])-Number(av[k]))*t]));return Number(av)+(Number(bv)-Number(av))*t;}
 return null;
}
function mountPanel(){if(typeof document==='undefined'||document.getElementById('trozalPhase1618MotionReconstructionPanel'))return false;const host=document.getElementById('trozal3DStageDock')||document.getElementById('trozal3DRight')||document.getElementById('trozal3DLeft');if(!host)return false;const p=document.createElement('section');p.id='trozalPhase1618MotionReconstructionPanel';p.className='panel workspace-panel';p.style.cssText='margin:10px 0;padding:12px;border-left:4px solid #14b8a6;border-radius:9px;background:#123b3a;color:#ccfbf1';p.innerHTML='<h3>Engine Phase 16.18 · AI Motion Reconstruction</h3><p>Pose landmarks → temporal smoothing → skeletal retargeting → motion clip</p><textarea rows="7" style="width:100%" aria-label="Pose landmark frames">[{"timestamp":0,"landmarks":{"hipCenter":[0.5,0.55,0],"leftShoulder":[0.4,0.3,0],"rightShoulder":[0.6,0.3,0],"leftWrist":[0.35,0.45,0]}},{"timestamp":0.033,"landmarks":{"hipCenter":[0.5,0.55,0],"leftShoulder":[0.4,0.3,0],"rightShoulder":[0.6,0.3,0],"leftWrist":[0.3,0.4,0]}}]</textarea><button type="button">Preview Reconstructed Clip</button><output aria-live="polite"></output><small>Input expects pose landmarks from a pose detector; this module reconstructs and retargets motion data, it does not itself decode video or run a detector model.</small>';host.appendChild(p);p.querySelector('button').addEventListener('click',()=>{try{const frames=JSON.parse(p.querySelector('textarea').value);const clip=createMotionReconstructor().reconstruct(frames);p.querySelector('output').textContent=JSON.stringify(clip);}catch(e){p.querySelector('output').textContent=e.message;}});return true;}
if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
return Object.freeze({VERSION:'16.18.0',normalizeLandmark,createMotionReconstructor,sampleTrack,mountPanel});
});
