/* Engine Phase 16.17 — advanced expressive character motion, facial controls and gestures. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE16_17=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number(v)));
const finite=(v,n)=>{const x=Number(v);if(!Number.isFinite(x))throw Error(n+' must be finite');return x;};
const vec=(v,n)=>{if(!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(Number(x))))throw Error(n+' must be a finite 3-vector');return v.map(Number);};
const GESTURES={
 neutral:{wrist:[0,0,0],elbow:[0,0,0],fingers:[0,0,0,0,0]},
 open:{wrist:[0,0,0],elbow:[0,0,-.15],fingers:[1,1,1,1,1]},
 fist:{wrist:[0,0,0],elbow:[0,0,0],fingers:[-1,-1,-1,-1,-1]},
 point:{wrist:[0,0,0],elbow:[0,0,0],fingers:[1,-1,-1,-1,-1]},
 thumbsUp:{wrist:[0,0,0],elbow:[0,0,0],fingers:[-1,-1,-1,-1,1]},
 wave:{wrist:[0,0,.45],elbow:[0,0,-.2],fingers:[1,1,1,1,1]}
};
function createCharacterMotion(options={}){
 const rig=options.rig||{},boneNames=new Set((rig.bones||[]).map(b=>String(typeof b==='string'?b:(b.id??b.name??''))).filter(Boolean)),morphNames=new Set((rig.morphTargets||[]).map(String));
 const boneAliases={chest:['spine','spine1','spine2'],leftForearm:['forearmL','lowerArmL'],rightForearm:['forearmR','lowerArmR']};
 const defaults={smile:0,browRaise:0,blink:0,jawOpen:0,eyeSquint:0,headTilt:0,lookAt:[0,0,1],leftGesture:'neutral',rightGesture:'neutral',bodyEnergy:.5,breath:.0};
 function evaluate(input={},time=0){
  const t=finite(time,'time'),face={};
  for(const key of ['smile','browRaise','blink','jawOpen','eyeSquint'])face[key]=clamp(finite(input[key]??defaults[key],key));
  const lookAt=vec(input.lookAt||defaults.lookAt,'lookAt');
  const gestures={};
  for(const side of ['left','right']){const name=String(input[side+'Gesture']||'neutral');if(!GESTURES[name])throw Error('unknown-gesture:'+name);gestures[side]={name,pose:GESTURES[name]};}
  const body={energy:clamp(finite(input.bodyEnergy??defaults.bodyEnergy,'bodyEnergy')),breath:clamp(finite(input.breath??defaults.breath,'breath')),headTilt:finite(input.headTilt??0,'headTilt'),secondarySway:Math.sin(t*2.1)*clamp(input.bodyEnergy??.5)*.08};
  const bones={};
  const addBone=(name,rotation)=>{const aliases=boneAliases[name]||[];if(!boneNames.size||boneNames.has(name)||aliases.some(id=>boneNames.has(id)))bones[name]={rotation};};
  addBone('head',[0,0,body.headTilt]);addBone('chest',[0,Math.sin(t*1.7)*body.energy*.025,body.breath*.025]);
  for(const side of ['left','right']){const pose=gestures[side].pose;addBone(side+'Hand',pose.wrist);addBone(side+'Forearm',pose.elbow);}
  const morphs={};for(const [name,value] of Object.entries({smile:face.smile,browRaise:face.browRaise,blink:face.blink,jawOpen:face.jawOpen,eyeSquint:face.eyeSquint}))if(!morphNames.size||morphNames.has(name))morphs[name]=value;
  return{time:t,face,eyes:{lookAt,blink:face.blink},hands:gestures,bones,morphs,body,diagnostics:{unknownRigBones:boneNames.size?Object.keys(bones).filter(n=>!boneNames.has(n)&&!(boneAliases[n]||[]).some(id=>boneNames.has(id))):[],morphTargetsBound:Object.keys(morphs).length}};
 }
 return Object.freeze({evaluate,rig:{bones:[...boneNames],morphTargets:[...morphNames]}});
}
function blendCharacterMotion(a={},b={},weight=0.5){
 const w=clamp(weight),mix=(x,y)=>Number(x||0)*(1-w)+Number(y||0)*w;
 const out={};for(const key of new Set([...Object.keys(a),...Object.keys(b)])){const x=a[key],y=b[key];if(typeof x==='number'||typeof y==='number')out[key]=mix(x,y);else if(Array.isArray(x)&&Array.isArray(y))out[key]=x.map((v,i)=>mix(v,y[i]??v));else out[key]=w<.5?(x??y):(y??x);}
 return out;
}
function mountPanel(){if(typeof document==='undefined'||document.getElementById('trozalPhase1617CharacterPanel'))return false;const host=document.getElementById('trozal3DStageDock')||document.getElementById('trozal3DRight')||document.getElementById('trozal3DLeft');if(!host)return false;const p=document.createElement('section');p.id='trozalPhase1617CharacterPanel';p.className='panel workspace-panel';p.style.cssText='margin:10px 0;padding:12px;border-left:4px solid #ec4899;border-radius:9px;background:#3b1730;color:#ffe4f1';p.innerHTML='<h3>Engine Phase 16.17 · Advanced Character Motion</h3><p>Facial expression · Eye tracking · Hand gestures · Expressive body dynamics</p><textarea rows="5" style="width:100%" aria-label="Character motion parameters">{"smile":0.8,"browRaise":0.25,"lookAt":[0.2,0.1,1],"leftGesture":"wave","rightGesture":"open","bodyEnergy":0.7,"breath":0.4,"headTilt":0.08}</textarea><button type="button">Preview Character Motion Data</button><output aria-live="polite"></output>';host.appendChild(p);p.querySelector('button').addEventListener('click',()=>{try{const rig=window.TROZAL_ENGINE_PHASE16_3?.getRig?.()||{};const result=createCharacterMotion({rig}).evaluate(JSON.parse(p.querySelector('textarea').value),performance.now()/1000);p.querySelector('output').textContent=JSON.stringify(result);}catch(e){p.querySelector('output').textContent=e.message;}});return true;}
if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
return Object.freeze({VERSION:'16.17.0',GESTURES,createCharacterMotion,blendCharacterMotion,mountPanel});
});
