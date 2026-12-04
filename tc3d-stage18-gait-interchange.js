/* TC3D Stage 18 — portable gait and stabilization interchange contract. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_TC3D_STAGE18=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const finite=(v,n)=>{const x=Number(v);if(!Number.isFinite(x))throw Error(n+' must be finite');return x;};
const clone=v=>JSON.parse(JSON.stringify(v));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function createGaitProfile(input={}){
 const cycleDuration=finite(input.cycleDuration??1.2,'cycleDuration'),stanceRatio=finite(input.stanceRatio??.62,'stanceRatio'),strideLength=finite(input.strideLength??.8,'strideLength');
 const stabilization=input.stabilization||{};
 if(cycleDuration<=0||stanceRatio<.1||stanceRatio>.9||strideLength<=0)throw Error('Invalid gait profile timing or stride');
 return {type:'TROZAL-TC3D-GAIT',version:'1.8.0',rigId:String(input.rigId||'default'),coordinateSystem:{handedness:'right',upAxis:'Y',unit:'meter'},gait:{cycleDuration,stanceRatio,strideLength,speed:clamp(finite(input.speed??1,'speed'),0,4),phaseOffset:finite(input.phaseOffset??0,'phaseOffset')},stabilization:{footLock:clamp(finite(stabilization.footLock??1,'footLock'),0,1),balance:clamp(finite(stabilization.balance??.65,'balance'),0,1),pelvisDamping:clamp(finite(stabilization.pelvisDamping??.7,'pelvisDamping'),0,1),groundHeight:finite(stabilization.groundHeight??0,'groundHeight'),maxCorrection:Math.max(.001,finite(stabilization.maxCorrection??.18,'maxCorrection'))},contacts:{left:{plantEvents:[],releaseEvents:[]},right:{plantEvents:[],releaseEvents:[]}},metadata:{source:'TROZAL MOTION Engine Phase 16.12',interchange:'TC3D Stage 18'}};
}
function validateGaitProfile(value){
 const errors=[];if(!value||value.type!=='TROZAL-TC3D-GAIT')errors.push('Invalid TC3D gait profile type');if(value?.version!=='1.8.0')errors.push('Unsupported TC3D gait profile version');
 const g=value?.gait||{},s=value?.stabilization||{};
 for(const [k,v] of Object.entries({cycleDuration:g.cycleDuration,stanceRatio:g.stanceRatio,strideLength:g.strideLength,speed:g.speed,footLock:s.footLock,balance:s.balance,pelvisDamping:s.pelvisDamping,groundHeight:s.groundHeight}))if(!Number.isFinite(Number(v)))errors.push('Invalid gait '+k);
 if(Number(g.cycleDuration)<=0)errors.push('Cycle duration must be positive');if(Number(g.stanceRatio)<.1||Number(g.stanceRatio)>.9)errors.push('Stance ratio must be between 0.1 and 0.9');if(Number(g.strideLength)<=0)errors.push('Stride length must be positive');
 for(const k of ['footLock','balance','pelvisDamping'])if(Number(s[k])<0||Number(s[k])>1)errors.push(k+' must be between 0 and 1');
 if(!value?.contacts?.left||!value?.contacts?.right)errors.push('Bilateral contact tracks are required');
 return {valid:errors.length===0,errors};
}
function serializeGaitProfile(value){const result=validateGaitProfile(value);if(!result.valid)throw Error(result.errors.join('; '));return JSON.stringify(value,null,2);}
function parseGaitProfile(text){const value=typeof text==='string'?JSON.parse(text):clone(text);const result=validateGaitProfile(value);if(!result.valid)throw Error(result.errors.join('; '));return value;}
function applyGaitProfile(profile,{gaitController,stabilizer}={}){
 const p=parseGaitProfile(profile);if(gaitController){if(typeof gaitController.setSpeed==='function')gaitController.setSpeed(p.gait.speed);if(typeof gaitController.seek==='function')gaitController.seek(p.gait.phaseOffset*p.gait.cycleDuration);}
 if(stabilizer&&typeof stabilizer.configure==='function')stabilizer.configure(p.stabilization);
 return {applied:true,rigId:p.rigId,gait:clone(p.gait),stabilization:clone(p.stabilization)};
}
return Object.freeze({version:'1.8.0',createGaitProfile,validateGaitProfile,serializeGaitProfile,parseGaitProfile,applyGaitProfile});
});
