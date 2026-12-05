;(function(root){
'use strict';
const VERSION='16.15.0';
function clone(v){return JSON.parse(JSON.stringify(v));}
function validateGraph(graph){
 const errors=[],states=Array.isArray(graph?.states)?graph.states:[],transitions=Array.isArray(graph?.transitions)?graph.transitions:[];
 const ids=new Set(states.map(s=>s.id));
 if(!states.length)errors.push('at-least-one-state-required');
 for(const s of states){if(!s.id)errors.push('state-id-required');if(s.duration!=null&&(!Number.isFinite(s.duration)||s.duration<0))errors.push('invalid-state-duration');}
 for(const t of transitions){if(!ids.has(t.from))errors.push('unknown-transition-source:'+t.from);if(!ids.has(t.to))errors.push('unknown-transition-target:'+t.to);if(t.condition!=null&&typeof t.condition!=='string')errors.push('invalid-transition-condition');}
 return {valid:errors.length===0,errors,stateCount:states.length,transitionCount:transitions.length};
}
function createController(graph,initialState){
 const report=validateGraph(graph);if(!report.valid)throw new Error(report.errors.join(','));
 const states=new Map(graph.states.map(s=>[s.id,clone(s)]));let current=initialState||graph.initialState||graph.states[0].id;
 if(!states.has(current))throw new Error('unknown-initial-state');
 let elapsed=0,parameters={...(graph.parameters||{})},history=[];
 function transitionTo(target,reason='manual'){if(!states.has(target))throw new Error('unknown-target-state');const previous=current;current=target;elapsed=0;history.push({from:previous,to:target,reason});return {from:previous,to:target};}
 function setParameter(name,value){if(!name)throw new Error('parameter-name-required');parameters[name]=value;return value;}
 function update(dt){
  if(!Number.isFinite(dt)||dt<0)throw new Error('dt-must-be-nonnegative');
  elapsed+=dt;const candidates=(graph.transitions||[]).filter(t=>t.from===current);
  const chosen=candidates.find(t=>t.condition&&Boolean(parameters[t.condition]))||candidates.find(t=>t.after!=null&&elapsed>=t.after);
  if(chosen)transitionTo(chosen.to,chosen.condition||'duration');
  const state=states.get(current);
  return {state:current,elapsed,clip:state.clip||null,weight:state.weight??1,parameters:{...parameters}};
 }
 function snapshot(){return {version:VERSION,state:current,elapsed,parameters:{...parameters},history:clone(history)};}
 return {update,transitionTo,setParameter,snapshot,get state(){return current;}};
}
function evaluateProcedural(action,time,parameters={}){
 const t=Number(time)||0,amp=Number(action?.amplitude??1),freq=Number(action?.frequency??1),phase=Number(action?.phase??0);
 if(action?.type==='sine')return Math.sin(t*freq*Math.PI*2+phase)*amp;
 if(action?.type==='pulse')return (Math.sin(t*freq*Math.PI*2+phase)>0?1:0)*amp;
 if(action?.type==='parameter')return Number(parameters[action.parameter]??0)*amp;
 return Number(action?.value??0);
}
function mountPanel(){
 if(typeof document==='undefined'||!document.getElementById||document.getElementById('trozalPhase1615Panel'))return false;
 const host=document.getElementById('trozal3DStageDock')||document.getElementById('trozal3DRight')||document.getElementById('trozal3DLeft');if(!host)return false;
 const panel=document.createElement('section');panel.id='trozalPhase1615Panel';panel.className='panel workspace-panel';panel.style.cssText='border-left:4px solid #14b8a6;padding:12px;margin:10px 0';panel.innerHTML='<h3>Advanced Animation Controller · Phase 16.15</h3><p>Persistent state machine · motion graph · procedural parameters</p><textarea rows="5" style="width:100%" aria-label="Animation graph JSON">{"initialState":"idle","states":[{"id":"idle","clip":"idle"},{"id":"walk","clip":"walk"}],"transitions":[{"from":"idle","to":"walk","condition":"move"}]}</textarea><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-action="validate">Validate Graph</button><button type="button" data-action="move">Set move = true</button><button type="button" data-action="run">Run Controller Step</button><button type="button" data-action="reset">Reset Controller</button></div><output aria-live="polite">Ready · create the controller, set parameters and step the same running state machine.</output>';
 host.appendChild(panel);const input=panel.querySelector('textarea'),out=panel.querySelector('output');let controller=null;
 const ensure=()=>{if(!controller)controller=createController(JSON.parse(input.value));return controller;};
 panel.addEventListener('click',e=>{const action=e.target?.dataset?.action;if(!action)return;try{
  if(action==='validate'){const v=validateGraph(JSON.parse(input.value));out.textContent=v.valid?'VALID · '+v.stateCount+' states · '+v.transitionCount+' transitions':'INVALID · '+v.errors.join(', ');return;}
  if(action==='move'){ensure().setParameter('move',true);out.textContent='PARAMETER UPDATED · move = true · next controller step can transition';return;}
  if(action==='reset'){controller=createController(JSON.parse(input.value));out.textContent='RESET · state '+controller.state+' · elapsed 0.000s';return;}
  const c=ensure(),r=c.update(1/30),s=c.snapshot();out.textContent='CONTROLLER STEP · state '+r.state+' · clip '+(r.clip||'none')+' · elapsed '+r.elapsed.toFixed(3)+'s · transitions '+s.history.length;
 }catch(err){out.textContent='CONTROLLER ERROR · '+err.message;}});
 return true;
}
const api={VERSION,validateGraph,createController,evaluateProcedural,mountPanel};
root.TrozalEnginePhase1615=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof document!=='undefined')mountPanel();
})(typeof globalThis!=='undefined'?globalThis:this);
