/* Engine Phase 16.19 — deterministic multi-character interaction sequencing. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE16_19=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const finite=v=>Number.isFinite(Number(v));
const clone=v=>JSON.parse(JSON.stringify(v));
function validateInteractionSequence(input={}){
 const doc=clone(input),issues=[],actors=Array.isArray(doc.actors)?doc.actors:[],events=Array.isArray(doc.events)?doc.events:[];
 const ids=new Set();actors.forEach((a,i)=>{const id=String(a.id||'');if(!id)issues.push({code:'missing-actor-id',path:'actors['+i+'].id'});else if(ids.has(id))issues.push({code:'duplicate-actor-id',path:'actors['+i+'].id'});ids.add(id);});
 const eventIds=new Set();let previous=-Infinity;
 events.forEach((e,i)=>{const p='events['+i+']',id=String(e.id||''),start=Number(e.start),end=Number(e.end),type=String(e.type||'');
  if(!id)issues.push({code:'missing-event-id',path:p+'.id'});else if(eventIds.has(id))issues.push({code:'duplicate-event-id',path:p+'.id'});eventIds.add(id);
  if(!['contact','chase','fight','coordinated','handoff','formation'].includes(type))issues.push({code:'unsupported-event-type',path:p+'.type'});
  if(!finite(start)||start<0)issues.push({code:'invalid-start',path:p+'.start'});
  if(!finite(end)||end<=start)issues.push({code:'invalid-end',path:p+'.end'});
  if(start<previous)issues.push({code:'unordered-events',path:p+'.start'});previous=start;
  const participants=Array.isArray(e.actorIds)?e.actorIds:[];if(participants.length<2)issues.push({code:'interaction-needs-two-actors',path:p+'.actorIds'});
  participants.forEach((actorId)=>{if(!ids.has(String(actorId)))issues.push({code:'unknown-actor',path:p+'.actorIds',detail:String(actorId)});});
  if(e.distance!==undefined&&(!finite(e.distance)||Number(e.distance)<0))issues.push({code:'invalid-distance',path:p+'.distance'});
  if(e.contactPoint!==undefined&&(!Array.isArray(e.contactPoint)||e.contactPoint.length!==3||!e.contactPoint.every(finite)))issues.push({code:'invalid-contact-point',path:p+'.contactPoint'});
 });
 if(doc.duration!==undefined&&(!finite(doc.duration)||Number(doc.duration)<0))issues.push({code:'invalid-duration',path:'duration'});
 return{valid:issues.length===0,issues,stats:{actors:actors.length,events:events.length,types:[...new Set(events.map(e=>e.type))]},document:doc};
}
function createInteractionPlan(input={}){const v=validateInteractionSequence(input);if(!v.valid)throw Error('invalid-interaction-sequence:'+v.issues.map(x=>x.code).join(','));return{format:'TROZAL-MULTI-CHARACTER-PLAN',version:'16.19.0',...v.document,stats:v.stats};}
function sampleInteractions(plan,time){const t=Number(time);if(!finite(t)||t<0)throw Error('time must be non-negative');return(plan.events||[]).filter(e=>t>=e.start&&t<e.end).map(e=>({id:e.id,type:e.type,actorIds:[...e.actorIds],localTime:t-e.start,progress:(t-e.start)/(e.end-e.start),distance:e.distance??null,contactPoint:e.contactPoint??null,action:e.action??null}));}
function mountPanel(){if(typeof document==='undefined'||document.getElementById('trozalPhase1619InteractionPanel'))return false;const host=document.getElementById('trozal3DStageDock')||document.getElementById('trozal3DRight')||document.getElementById('trozal3DLeft');if(!host)return false;const p=document.createElement('section');p.id='trozalPhase1619InteractionPanel';p.className='panel workspace-panel';p.style.cssText='margin:10px 0;padding:12px;border-left:4px solid #f43f5e;border-radius:9px;background:#4c1727;color:#ffe4e6';p.innerHTML='<h3>Engine Phase 16.19 · Multi-Character Interaction</h3><p>Actor roster · contact/chase/fight/coordinated events · deterministic timeline</p><textarea rows="6" style="width:100%" aria-label="Multi character interaction plan">{"actors":[{"id":"hero"},{"id":"partner"}],"events":[{"id":"meet-01","type":"contact","start":0,"end":1.2,"actorIds":["hero","partner"],"distance":0.5,"action":"greet"}]}</textarea><button type="button">Validate Interaction Plan</button><output aria-live="polite"></output><small>Produces interaction events and timing data; physical contact response still uses the active physics/collision solver.</small>';host.appendChild(p);p.querySelector('button').addEventListener('click',()=>{try{p.querySelector('output').textContent=JSON.stringify(createInteractionPlan(JSON.parse(p.querySelector('textarea').value)));}catch(e){p.querySelector('output').textContent=e.message;}});return true;}
if(typeof document!=='undefined'){const install=()=>mountPanel();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();}
return Object.freeze({VERSION:'16.19.0',validateInteractionSequence,createInteractionPlan,sampleInteractions,mountPanel});
});
