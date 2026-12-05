/* Engine Phase 16.12 — gait stabilization, planted-foot locking and balance correction. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE16_12_GAIT=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const finite=(v,n)=>{const x=Number(v);if(!Number.isFinite(x))throw Error(n+' must be finite');return x;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const clone=v=>Array.isArray(v)?v.map(Number):[0,0,0];
const vec=(v,n)=>{if(!Array.isArray(v)||v.length!==3)throw Error(n+' must contain three finite values');return v.map(x=>finite(x,n));};
function createGaitStabilizer(options={}){
 const cfg={footLock:clamp(finite(options.footLock??1,'footLock'),0,1),balance:clamp(finite(options.balance??.65,'balance'),0,1),pelvisDamping:clamp(finite(options.pelvisDamping??.7,'pelvisDamping'),0,1),groundHeight:finite(options.groundHeight??0,'groundHeight'),maxCorrection:Math.max(.001,finite(options.maxCorrection??.18,'maxCorrection')),smoothing:clamp(finite(options.smoothing??.22,'smoothing'),.01,1)};
 const anchors={left:null,right:null},wasContact={left:false,right:false};let pelvisOffset=0,lastCorrection=[0,0,0],enabled=true;
 function reset(){anchors.left=null;anchors.right=null;wasContact.left=false;wasContact.right=false;pelvisOffset=0;lastCorrection=[0,0,0];return getState();}
 function process(input={}){
  if(!enabled)return {...input,stabilized:false,correction:[0,0,0],feet:input.feet||{}};
  const gait=input.gait||{},sides=gait.sides||{},root=vec(input.root||[0,0,0],'root'),feetIn=input.feet||{},dt=clamp(finite(input.delta??1/60,'delta'),0,.25);
  const outFeet={},supports=[];
  for(const side of ['left','right']){
   const gs=sides[side]||{},raw=vec(feetIn[side]||gs.foot||[root[0],cfg.groundHeight,root[2]],side+' foot'),contact=!!gs.contact;
   if(contact&&!wasContact[side]){anchors[side]=[raw[0],cfg.groundHeight,raw[2]];}
   if(!contact)anchors[side]=null;
   let target=raw.slice();
   if(contact&&anchors[side]){
    const lock=anchors[side],weight=cfg.footLock;
    target=raw.map((v,i)=>v*(1-weight)+lock[i]*weight);
    target[1]=cfg.groundHeight;
    supports.push(target);
   }
   outFeet[side]={position:target,contact,locked:contact&&cfg.footLock>0,anchor:anchors[side]?anchors[side].slice():null};
   wasContact[side]=contact;
  }
  let correction=[0,0,0];
  if(supports.length){
   const center=[supports.reduce((s,p)=>s+p[0],0)/supports.length,cfg.groundHeight,supports.reduce((s,p)=>s+p[2],0)/supports.length];
   correction=[clamp((center[0]-root[0])*cfg.balance,-cfg.maxCorrection,cfg.maxCorrection),0,clamp((center[2]-root[2])*cfg.balance,-cfg.maxCorrection,cfg.maxCorrection)];
  }
  const alpha=1-Math.pow(1-cfg.smoothing,Math.max(1,dt*60));
  lastCorrection=lastCorrection.map((v,i)=>v+(correction[i]-v)*alpha);
  const phase=Number.isFinite(Number(gait.cyclePhase))?Number(gait.cyclePhase):0;
  const vertical=Number.isFinite(Number(input.pelvisBob))?Number(input.pelvisBob):0;
  const desiredPelvis=vertical*(1-cfg.pelvisDamping);
  pelvisOffset+=(desiredPelvis-pelvisOffset)*(1-Math.pow(.5,Math.max(0,dt*60)));
  return {stabilized:true,feet:outFeet,root:{position:root.map((v,i)=>v+lastCorrection[i]),correction:lastCorrection.slice()},pelvis:{verticalOffset:pelvisOffset,phase},supportCount:supports.length,diagnostics:{leftLocked:!!outFeet.left.locked,rightLocked:!!outFeet.right.locked,rootCorrection:Math.hypot(lastCorrection[0],lastCorrection[2]),balanced:supports.length>0}};
 }
 function configure(next={}){for(const key of ['footLock','balance','pelvisDamping','smoothing'])if(next[key]!==undefined)cfg[key]=clamp(finite(next[key],key),0,1);if(next.groundHeight!==undefined)cfg.groundHeight=finite(next.groundHeight,'groundHeight');if(next.maxCorrection!==undefined)cfg.maxCorrection=Math.max(.001,finite(next.maxCorrection,'maxCorrection'));return getState();}
 function getState(){return {enabled,config:{...cfg},anchors:{left:anchors.left&&anchors.left.slice(),right:anchors.right&&anchors.right.slice()},rootCorrection:lastCorrection.slice(),pelvisOffset};}
 return Object.freeze({process,configure,reset,setEnabled(v){enabled=!!v;return enabled;},getState});
}
function mountPanel(){
 if(typeof document==='undefined')return false;
 const host=document.querySelector('#trozal3DRight');if(!host||host.querySelector('#trozal3DGaitStabilization'))return false;
 const panel=document.createElement('section');panel.id='trozal3DGaitStabilization';panel.setAttribute('aria-label','Engine Phase 16.12 gait stabilization workspace');
 panel.style.cssText='margin-top:12px;padding:11px;border:1px solid #a78bfa;border-radius:10px;background:linear-gradient(150deg,#302052,#1d1938);color:#f3edff;box-shadow:inset 0 0 0 1px #c4b5fd22';
 panel.innerHTML='<h3 style="margin:0 0 6px;color:#d8c8ff;font-size:11px;letter-spacing:.08em">PHASE 16.12 · GAIT STABILIZATION</h3><p style="margin:0 0 9px;color:#c5b6e8;font-size:10px">Foot lock · anti-slip · pelvis damping · balance correction</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label style="font-size:10px">Foot lock <input id="trozal3DStabLock" type="range" min="0" max="1" step=".05" value="1" style="display:block;width:100%"></label><label style="font-size:10px">Balance <input id="trozal3DStabBalance" type="range" min="0" max="1" step=".05" value=".65" style="display:block;width:100%"></label><label style="font-size:10px">Pelvis damping <input id="trozal3DStabPelvis" type="range" min="0" max="1" step=".05" value=".7" style="display:block;width:100%"></label><label style="font-size:10px">Ground height <input id="trozal3DStabGround" type="number" step=".01" value="0" style="display:block;width:100%;margin-top:4px;padding:5px;background:#211a38;color:#fff;border:1px solid #8067bd;border-radius:5px"></label></div><div style="display:flex;gap:5px;margin-top:9px"><button type="button" id="trozal3DStabPreview" style="background:#6941a5;border:1px solid #b49af0;color:white">Test stabilization</button><button type="button" id="trozal3DStabReset">Reset locks</button></div><pre id="trozal3DStabStatus" role="status" aria-live="polite" style="white-space:pre-wrap;margin:8px 0 0;padding:8px;border:1px solid #59427e;border-radius:6px;background:#171329;color:#e5d8ff;font:10px/1.5 ui-monospace,monospace">Ready · waiting for gait sample</pre>';
 host.appendChild(panel);const stabilizer=createGaitStabilizer(),status=panel.querySelector('#trozal3DStabStatus');if(typeof window!=='undefined')window.TROZAL_ENGINE_PHASE16_12_GAIT_ACTIVE=stabilizer;
 const update=()=>stabilizer.configure({footLock:Number(panel.querySelector('#trozal3DStabLock').value),balance:Number(panel.querySelector('#trozal3DStabBalance').value),pelvisDamping:Number(panel.querySelector('#trozal3DStabPelvis').value),groundHeight:Number(panel.querySelector('#trozal3DStabGround').value)});
 ['trozal3DStabLock','trozal3DStabBalance','trozal3DStabPelvis','trozal3DStabGround'].forEach(id=>panel.querySelector('#'+id).addEventListener('input',update));
 panel.querySelector('#trozal3DStabPreview').addEventListener('click',()=>{try{update();const gait={cyclePhase:.25,sides:{left:{contact:true,foot:[-.2,0,0]},right:{contact:false,foot:[.25,.12,0]}}};const r=stabilizer.process({gait,root:[0,1,0],delta:1/60,pelvisBob:.06});status.textContent='Stabilized: '+r.stabilized+'\nSupport feet: '+r.supportCount+'\nLeft foot locked: '+r.diagnostics.leftLocked+'\nRoot correction: '+r.diagnostics.rootCorrection.toFixed(4)+'\nPelvis offset: '+r.pelvis.verticalOffset.toFixed(4)+'\nGround: '+stabilizer.getState().config.groundHeight;}catch(e){status.textContent='Stabilization error: '+e.message;}});
 panel.querySelector('#trozal3DStabReset').addEventListener('click',()=>{stabilizer.reset();status.textContent='Contact anchors cleared · ready';});
 return true;
}
if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();if(typeof MutationObserver!=='undefined'&&document.body)new MutationObserver(install).observe(document.body,{childList:true,subtree:true});}
return Object.freeze({version:'16.12.1-gait',createGaitStabilizer,mountPanel});
});
