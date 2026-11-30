/* TROZAL MOTION · CANVAS 3D UNIVERSAL PROCEDURAL ASSET BUILDER · Stage 7H
 * Deterministic multi-part Scene v2 assets. Renderer-agnostic; no network or third-party runtime.
 */
(function(root,factory){
 const api=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.TROZAL_CANVAS3D_PROCEDURAL_ASSETS=api;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
 'use strict';
 const PALETTE={body:'#36c7dc',dark:'#24445d',accent:'#f2a84b',light:'#c8d9e8',glass:'#6caeff',metal:'#9aa9b8',warm:'#b8794e',green:'#68b88a'};
 const PARTS={
  character:[['Torso','cube',0,0,0,.52,.78,.28,'body'],['Head','sphere',0,1.02,0,.34,.36,.32,'light'],['Neck','cylinder',0,.66,0,.14,.18,.14,'dark'],['Left Arm','cylinder',-.48,.12,0,.14,.58,.14,'accent'],['Right Arm','cylinder',.48,.12,0,.14,.58,.14,'accent'],['Left Leg','cylinder',-.2,-.82,0,.17,.58,.18,'dark'],['Right Leg','cylinder',.2,-.82,0,.17,.58,.18,'dark'],['Left Hand','sphere',-.5,-.28,0,.15,.16,.15,'light'],['Right Hand','sphere',.5,-.28,0,.15,.16,.15,'light']],
  robot:[['Core Chassis','cube',0,0,0,.58,.72,.42,'metal'],['Head Module','cube',0,.92,0,.4,.34,.36,'dark'],['Optical Sensor','sphere',0,.96,.34,.14,.12,.08,'glass'],['Left Shoulder','sphere',-.68,.38,0,.22,.22,.22,'accent'],['Right Shoulder','sphere',.68,.38,0,.22,.22,.22,'accent'],['Left Arm Actuator','cylinder',-.72,-.08,0,.14,.52,.14,'metal'],['Right Arm Actuator','cylinder',.72,-.08,0,.14,.52,.14,'metal'],['Left Leg Servo','cylinder',-.24,-.88,0,.18,.48,.18,'dark'],['Right Leg Servo','cylinder',.24,-.88,0,.18,.48,.18,'dark'],['Power Core','sphere',0,.05,.43,.2,.2,.12,'green']],
  vehicle:[['Main Body','cube',0,0,0,1.25,.34,.58,'body'],['Cabin','cube',-.12,.42,0,.56,.42,.48,'glass'],['Front Bumper','cube',1.28,-.18,0,.12,.12,.64,'metal'],['Rear Bumper','cube',-1.28,-.18,0,.12,.12,.64,'metal'],['Front Left Wheel','cylinder',.78,-.34,-.62,.28,.16,.28,'dark'],['Front Right Wheel','cylinder',.78,-.34,.62,.28,.16,.28,'dark'],['Rear Left Wheel','cylinder',-.78,-.34,-.62,.28,.16,.28,'dark'],['Rear Right Wheel','cylinder',-.78,-.34,.62,.28,.16,.28,'dark'],['Roof Detail','cube',-.12,.68,0,.34,.08,.3,'accent']],
  product:[['Main Housing','cube',0,0,0,.68,.48,.22,'body'],['Display','plane',0,.08,.235,.46,.28,.02,'glass'],['Top Control','cylinder',-.42,.34,0,.08,.08,.08,'accent'],['Side Port','cylinder',.7,-.12,0,.08,.14,.08,'dark'],['Base Foot L','cube',-.42,-.52,0,.16,.1,.2,'metal'],['Base Foot R','cube',.42,-.52,0,.16,.1,.2,'metal']],
  architecture:[['Foundation','cube',0,-.92,0,1.35,.12,1.05,'dark'],['Main Structure','cube',0,.05,0,1.05,.92,.82,'body'],['Roof','cone',0,1.02,0,1.18,.48,.95,'accent'],['Door','cube',0,-.43,.84,.24,.46,.06,'warm'],['Window L','cube',-.62,.28,.84,.3,.3,.06,'glass'],['Window R','cube',.62,.28,.84,.3,.3,.06,'glass'],['Tower','cylinder',.88,.88,-.25,.18,.72,.18,'light']],
  furniture:[['Seat','cube',0,-.15,0,.72,.16,.68,'warm'],['Backrest','cube',0,.52,-.48,.72,.62,.14,'body'],['Leg FL','cylinder',-.55,-.72,.48,.07,.48,.07,'dark'],['Leg FR','cylinder',.55,-.72,.48,.07,.48,.07,'dark'],['Leg BL','cylinder',-.55,-.72,-.48,.07,.48,.07,'dark'],['Leg BR','cylinder',.55,-.72,-.48,.07,.48,.07,'dark']],
  prop:[['Main Form','sphere',0,0,0,.62,.62,.62,'body'],['Top Detail','cone',0,.7,0,.2,.32,.2,'accent'],['Side Detail L','cube',-.66,0,0,.12,.3,.18,'light'],['Side Detail R','cube',.66,0,0,.12,.3,.18,'light']]
 };
 const LABELS={character:'Articulated Character',robot:'Mechanical Robot',vehicle:'Vehicle Assembly',product:'Product / Device',architecture:'Architecture Module',furniture:'Furniture Asset',prop:'Universal Prop'};
 const ALLOWED=new Set(Object.keys(PARTS));
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(Number(n))?Number(n):a));
 function generate(kind,options){
  if(!ALLOWED.has(kind))throw new Error('Unknown procedural asset category: '+kind);
  const opts=options&&typeof options==='object'?options:{},prefix=String(opts.idPrefix||('asset-'+kind)).replace(/[^a-z0-9_-]/gi,'').slice(0,48)||'asset';
  const offset=opts.offset&&typeof opts.offset==='object'?opts.offset:{};
  const ox=clamp(offset.x??0,-20,20),oy=clamp(offset.y??0,-20,20),oz=clamp(offset.z??0,-20,20);
  const scale=clamp(opts.scale??1,.25,4),color=/^#[0-9a-f]{6}$/i.test(String(opts.color||''))?String(opts.color):null;
  const objects=PARTS[kind].map((p,index)=>{
   const [label,type,x,y,z,sx,sy,sz,tone]=p;
   return {id:prefix+'-'+String(index+1).padStart(2,'0'),name:label,type,x:ox+x*scale,y:oy+y*scale,z:oz+z*scale,rx:type==='cylinder'?90:0,ry:0,rz:0,sx:sx*scale,sy:sy*scale,sz:sz*scale,color:color||PALETTE[tone],metallic:['metal','dark'].includes(tone)?.72:.18,roughness:['glass','metal'].includes(tone)?.22:.48,emission:tone==='glass'?.08:0,materialPreset:'custom',animation:'none',speed:.5,amount:.5,interpolation:'ease-in-out',parentId:null,keyframes:[],motionPath:{enabled:false,closed:false,interpolation:'linear',points:[]},generatorTag:'procedural-asset-v1:'+kind};
  });
  return {version:1,kind,label:LABELS[kind],objects,partCount:objects.length,metadata:{editable:true,geometry:'native-scene-primitives',sceneFormat:'TROZAL CANVAS 3D Scene v2'}};
 }
 function categories(){return Object.keys(PARTS).map(id=>({id,label:LABELS[id],partCount:PARTS[id].length}));}
 return Object.freeze({version:1,categories,generate,limits:{maxParts:100}});
});
