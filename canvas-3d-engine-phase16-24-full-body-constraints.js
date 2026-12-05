/* Engine Phase 16.24 — deterministic full-body constraint orchestration. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE16_24=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const TYPES=new Set(['foot-lock','balance','reach','joint-limit','pelvis-stabilize','collision-avoidance','custom']);
const finite=v=>Number.isFinite(Number(v));
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
function validateConstraintSet(input={}){
 const doc=clone(input),issues=[],warnings=[],items=Array.isArray(doc.constraints)?doc.constraints:[],ids=new Set(),map=new Map(),deps=new Map();
 const add=(code,path,severity='error')=>(severity==='warning'?warnings:issues).push({code,path,severity});
 items.forEach((c,i)=>{const p='constraints['+i+']',id=String(c.id||'');if(!id)add('missing-constraint-id',p+'.id');else if(ids.has(id))add('duplicate-constraint-id',p+'.id');ids.add(id);map.set(id,c);deps.set(id,[]);if(!TYPES.has(String(c.type||'')))add('unsupported-constraint-type',p+'.type');if(!finite(c.weight)||Number(c.weight)<0||Number(c.weight)>1)add('invalid-constraint-weight',p+'.weight');if(c.iterations!==undefined&&(!Number.isInteger(Number(c.iterations))||Number(c.iterations)<1||Number(c.iterations)>32))add('invalid-constraint-iterations',p+'.iterations');if(c.priority!==undefined&&!finite(c.priority))add('invalid-constraint-priority',p+'.priority');if(c.dependencies!==undefined&&!Array.isArray(c.dependencies))add('invalid-constraint-dependencies',p+'.dependencies');});
 items.forEach((c,i)=>(Array.isArray(c.dependencies)?c.dependencies:[]).forEach((d,j)=>{if(!ids.has(d))add('unknown-constraint-dependency','constraints['+i+'].dependencies['+j+']');else deps.get(c.id).push(d);}));
 const indegree=new Map([...ids].map(id=>[id,(deps.get(id)||[]).length])),queue=[...ids].filter(id=>indegree.get(id)===0).sort((a,b)=>(Number(map.get(a).priority)||0)-(Number(map.get(b).priority)||0)||a.localeCompare(b)),order=[];
 while(queue.length){const id=queue.shift();order.push(id);for(const c of items){if((c.dependencies||[]).includes(id)){indegree.set(c.id,indegree.get(c.id)-1);if(indegree.get(c.id)===0){queue.push(c.id);queue.sort((a,b)=>(Number(map.get(a).priority)||0)-(Number(map.get(b).priority)||0)||a.localeCompare(b));}}}}
 if(order.length!==ids.size)add('constraint-dependency-cycle','constraints');
 const body=doc.body&&typeof doc.body==='object'?doc.body:{};
 if(body.skeletonId!==undefined&&!String(body.skeletonId))add('invalid-skeleton-id','body.skeletonId');
 if(items.length>0&&!body.skeletonId)add('missing-body-skeleton-reference','body.skeletonId','warning');
 if(items.some(c=>c.type==='foot-lock')&&items.some(c=>c.type==='collision-avoidance'))add('contact-collision-coupling-review','constraints','warning');
 return{valid:issues.length===0,issues,warnings,order,stats:{constraints:items.length,bodyParts:new Set(items.map(c=>c.bodyPart).filter(Boolean)).size},document:doc};
}
function createOrchestrator(options={}){
 const input=options.constraintSet||{constraints:[]},check=validateConstraintSet(input);if(!check.valid)throw Error('invalid-full-body-constraint-set:'+check.issues.map(x=>x.code).join(','));
 const adapters=options.adapters||{};let target=null,last=null;
 function solve(time,context={}){
  const t=Number(time);if(!Number.isFinite(t)||t<0)throw Error('invalid-constraint-time');
  const results=[];for(const id of check.order){const c=check.document.constraints.find(x=>x.id===id),iterations=Number(c.iterations)||1;let state={constraint:c,input:context.pose||null,weight:Number(c.weight),time:t};
   for(let pass=0;pass<iterations;pass++){const fn=adapters.solveConstraint;if(typeof fn==='function'){const next=fn(state,{target,time:t,pass,iterationCount:iterations,context,previous:results});if(next!==undefined)state=next;}}
   results.push({id,type:c.type,priority:Number(c.priority)||0,iterations,weight:Number(c.weight),result:state});
  }
  const report={time:t,skeletonId:check.document.body&&check.document.body.skeletonId||null,order:check.order.slice(),constraints:results,deterministic:true};if(typeof adapters.applyPose==='function')adapters.applyPose(report,{target,context});if(typeof adapters.afterSolve==='function')adapters.afterSolve(report);last=report;return report;
 }
 return Object.freeze({attach:t=>{target=t??null;if(typeof adapters.attach==='function')adapters.attach(target);return{attached:true};},detach:()=>{if(target===null)return false;if(typeof adapters.detach==='function')adapters.detach(target,last);target=null;return true;},solve,getState:()=>({attached:target!==null,last})});
}
function mountPanel(){if(typeof document==='undefined'||document.getElementById('trozalPhase1624ConstraintPanel'))return false;const host=document.getElementById('trozal3DStageDock');if(!host)return false;const p=document.createElement('section');p.id='trozalPhase1624ConstraintPanel';p.className='panel workspace-panel';p.innerHTML='<h3>Engine Phase 16.24 · Full-Body Constraint Orchestration</h3><p>Order and solve foot contact, balance, reach, joint limits and body stabilization constraints.</p><textarea data-set rows="7" style="width:100%">{"body":{"skeletonId":"active-rig"},"constraints":[{"id":"foot","type":"foot-lock","bodyPart":"feet","weight":1,"priority":1},{"id":"balance","type":"balance","weight":0.8,"priority":2,"dependencies":["foot"]},{"id":"reach","type":"reach","bodyPart":"arms","weight":0.7,"priority":3,"dependencies":["balance"]}]}</textarea><button type="button" data-validate>Validate constraint order</button><output aria-live="polite"></output>';host.appendChild(p);p.querySelector('button').addEventListener('click',()=>{try{const v=validateConstraintSet(JSON.parse(p.querySelector('textarea').value));p.querySelector('output').textContent=JSON.stringify({valid:v.valid,order:v.order,issues:v.issues,warnings:v.warnings});}catch(e){p.querySelector('output').textContent=e.message;}});return true;}
if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
return Object.freeze({VERSION:'16.24.0',CONSTRAINT_TYPES:Object.freeze([...TYPES]),validateConstraintSet,createOrchestrator,mountPanel});
});
