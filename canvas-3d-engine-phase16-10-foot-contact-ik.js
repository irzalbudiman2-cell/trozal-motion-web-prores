/* Engine Phase 16.10 — foot contact targets and two-bone IK solve helpers. */
(function(root,factory){
 const rig=root.TROZAL_ENGINE_PHASE16;
 const api=factory(rig);
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.TROZAL_ENGINE_PHASE16_10=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(rig){
 'use strict';
 if(!rig||typeof rig.solveTwoBoneIK!=='function')throw Error('Engine Phase 16 core with two-bone IK is required');
 const finite=(v,n)=>{const x=Number(v);if(!Number.isFinite(x))throw Error(n+' must be finite');return x;};
 const vec=(v,n)=>{if(!Array.isArray(v)||v.length!==3)throw Error(n+' must contain three values');return v.map(x=>finite(x,n));};
 const clone=v=>JSON.parse(JSON.stringify(v));
 function solveFootChain(input={}){
  const root=vec(input.root||[0,0,0],'root'),target=vec(input.target||[0,-1,0],'target'),pole=vec(input.pole||[0,0,1],'pole');
  const upperLength=finite(input.upperLength??.5,'upperLength'),lowerLength=finite(input.lowerLength??.5,'lowerLength');
  if(upperLength<=0||lowerLength<=0)throw Error('Bone lengths must be greater than zero');
  const result=rig.solveTwoBoneIK(root,target,upperLength,lowerLength,pole);
  return Object.freeze({...result,side:input.side==='right'?'right':'left',groundHeight:finite(input.groundHeight??target[1],'groundHeight'),contact:input.contact!==false});
 }
 function createFootContactController(options={}){
  const ground=finite(options.groundHeight??0,'groundHeight'),contacts={left:null,right:null};let enabled=true;
  function plant(side,position){if(side!=='left'&&side!=='right')throw Error('Foot side must be left or right');const p=vec(position,'foot position');p[1]=ground;contacts[side]=p;return clone(p);}
  function release(side){if(side!=='left'&&side!=='right')throw Error('Foot side must be left or right');contacts[side]=null;return true;}
  function solve(side,input={}){if(!enabled)throw Error('Foot contact controller is disabled');if(side!=='left'&&side!=='right')throw Error('Foot side must be left or right');const target=contacts[side]||vec(input.target||[0,ground,0],'target');return solveFootChain({...input,side,target,groundHeight:ground,contact:!!contacts[side]});}
  return Object.freeze({
   plant,release,solve,
   setGroundHeight(value){const y=finite(value,'groundHeight');for(const side of ['left','right'])if(contacts[side])contacts[side][1]=y;return y;},
   setEnabled(value){enabled=!!value;return enabled;},
   reset(){contacts.left=null;contacts.right=null;enabled=true;return this.getState();},
   getState(){return{enabled,groundHeight:ground,left:contacts.left?clone(contacts.left):null,right:contacts.right?clone(contacts.right):null};}
  });
 }
 function mountPanel(){
  const right=document.querySelector('#trozal3DRight');if(!right||right.querySelector('#trozal3DFootContact'))return false;
  const panel=document.createElement('section');panel.id='trozal3DFootContact';panel.setAttribute('aria-label','Phase 16.10 foot contact and IK workspace');
  panel.style.cssText='margin-top:12px;padding:11px;border:1px solid #d97732;border-radius:10px;background:linear-gradient(150deg,#4a2615,#2c1b1b);color:#fff1e7;box-shadow:inset 0 0 0 1px #ffb16b22';
  panel.innerHTML='<h3 style="margin:0 0 6px;color:#ffc18b;font-size:11px;letter-spacing:.08em">PHASE 16.10 · FOOT CONTACT & IK</h3><p style="margin:0 0 9px;color:#e7b99b;font-size:10px">Ground lock targets · two-bone leg solve · reach diagnostics</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:7px" id="trozal3DFootInputs"></div><div style="display:flex;gap:5px;margin-top:9px"><button type="button" id="trozal3DFootSolve" style="background:#a94f1d;border-color:#e28a4c;color:#fff">Solve IK</button><button type="button" id="trozal3DFootReset">Reset</button></div><pre id="trozal3DFootResult" role="status" aria-live="polite" style="white-space:pre-wrap;overflow-wrap:anywhere;margin:9px 0 0;padding:8px;border:1px solid #8d4c2b;border-radius:6px;background:#211713;color:#ffd8bb;font:10px/1.5 ui-monospace,monospace">Enter a root, foot target and bone lengths, then solve.</pre>';
  right.appendChild(panel);
  const fields=[['rootX','Hip X','0'],['rootY','Hip Y','1'],['rootZ','Hip Z','0'],['targetX','Foot X','0.2'],['targetY','Ground Y','0'],['targetZ','Foot Z','0'],['upperLength','Upper leg','0.55'],['lowerLength','Lower leg','0.55']];
  const host=panel.querySelector('#trozal3DFootInputs');
  fields.forEach(([id,label,value])=>{const wrap=document.createElement('label');wrap.style.cssText='display:grid;gap:3px;font-size:10px;color:#f4c9aa';wrap.textContent=label;const input=document.createElement('input');input.id='trozal3D'+id;input.type='number';input.step='.01';input.value=value;input.style.cssText='width:100%;padding:6px;background:#241714;color:#fff;border:1px solid #99552e;border-radius:5px';wrap.appendChild(input);host.appendChild(wrap);});
  const result=panel.querySelector('#trozal3DFootResult'),value=id=>Number(panel.querySelector('#trozal3D'+id).value);
  panel.querySelector('#trozal3DFootSolve').addEventListener('click',()=>{try{const solved=solveFootChain({root:[value('rootX'),value('rootY'),value('rootZ')],target:[value('targetX'),value('targetY'),value('targetZ')],upperLength:value('upperLength'),lowerLength:value('lowerLength'),pole:[0,0,1],groundHeight:value('targetY')});result.textContent='Knee: '+solved.joint.map(n=>n.toFixed(3)).join(', ')+'\nFoot: '+solved.end.map(n=>n.toFixed(3)).join(', ')+'\nReach clamped: '+(solved.reachClamped?'YES':'NO')+'\nContact: '+(solved.contact?'LOCKED':'FREE');}catch(e){result.textContent='IK error: '+(e.message||String(e));}});
  panel.querySelector('#trozal3DFootReset').addEventListener('click',()=>{fields.forEach(([id,,v])=>{panel.querySelector('#trozal3D'+id).value=v;});result.textContent='Inputs reset.';});
  return true;
 }
 if(typeof document!=='undefined'){
  const install=()=>mountPanel();
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
  if(typeof MutationObserver!=='undefined'&&document.body){const observer=new MutationObserver(install);observer.observe(document.body,{childList:true,subtree:true});}
 }
 return Object.freeze({version:'16.10.0',solveFootChain,createFootContactController,mountPanel});
});
