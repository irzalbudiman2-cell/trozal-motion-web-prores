/* TROZAL MOTION · Stage 7O Advanced Character & Creature Deformation */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_CANVAS3D_DEFORMATION=api;})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
 'use strict';
 const PROFILES={
  biped:{label:'Biped',rules:[
   ['pelvis',/(pelvis|hip|hips|rootbody)/, 'y',4,'rotation'],
   ['spine',/(spine|torso|chest|ribcage)/,'z',7,'rotation'],
   ['neck',/(neck)/,'x',9,'rotation'],['head',/(head|skull)/,'x',5,'rotation'],
   ['shoulder',/(shoulder|clavicle|upperarm|armupper)/,'z',18,'rotation'],
   ['elbow',/(elbow|forearm|armlower|lowerarm)/,'x',24,'rotation'],
   ['wrist',/(wrist|hand)/,'y',10,'rotation'],
   ['hip-leg',/(thigh|upleg|upperleg)/,'x',28,'rotation'],
   ['knee',/(knee|calf|lowerleg|shin)/,'x',32,'rotation'],
   ['ankle',/(ankle|foot)/,'x',14,'rotation']
  ]},
  quadruped:{label:'Quadruped',rules:[
   ['spine',/(spine|torso|back)/,'z',8,'rotation'],['neck',/(neck)/,'x',10,'rotation'],
   ['head',/(head|skull)/,'x',6,'rotation'],['tail',/(tail)/,'z',22,'rotation'],
   ['front-leg',/(front.*(leg|shoulder)|shoulder.*front|foreleg|frontleg|frontpaw)/,'x',28,'rotation'],
   ['hind-leg',/(hind.*(leg|hip)|hip.*hind|hindleg|hindleg|backleg|rearleg)/,'x',30,'rotation'],
   ['knee',/(knee|hock|elbow)/,'x',20,'rotation'],['foot',/(paw|hoof|foot)/,'x',10,'rotation']
  ]},
  serpentine:{label:'Serpentine',rules:[
   ['body-spine',/(spine|body|segment|vertebra)/,'z',18,'rotation'],['neck',/(neck)/,'y',14,'rotation'],
   ['head',/(head|skull)/,'x',7,'rotation'],['jaw',/(jaw|mandible)/,'x',20,'rotation'],
   ['tail',/(tail|caudal)/,'z',28,'rotation']
  ]},
  'winged-creature':{label:'Winged creature',rules:[
   ['spine',/(spine|torso|chest)/,'z',8,'rotation'],['neck',/(neck)/,'x',8,'rotation'],
   ['head',/(head|skull)/,'x',5,'rotation'],['wing-root',/(wing.*(root|shoulder|base)|shoulder.*wing)/,'z',42,'rotation'],
   ['wing-mid',/(wing.*(elbow|mid|arm)|elbow.*wing)/,'z',28,'rotation'],['wing-tip',/(wing.*(tip|wrist|finger)|feather.*root)/,'z',18,'rotation'],\n   ['wing-generic',/(wing|feather)/,'z',30,'rotation'],
   ['tail',/(tail)/,'y',16,'rotation'],['jaw',/(jaw|mandible)/,'x',12,'rotation']
  ]},
  mechanical:{label:'Mechanical',rules:[
   ['torso',/(torso|body|chassis|core)/,'y',4,'rotation'],['shoulder',/(shoulder|servo.*arm|arm.*base)/,'z',24,'rotation'],
   ['elbow',/(elbow|hinge|forearm)/,'x',30,'rotation'],['wrist',/(wrist|gripper|hand)/,'y',16,'rotation'],
   ['hip',/(hip|leg.*base)/,'x',20,'rotation'],['knee',/(knee|piston|actuator)/,'x',28,'rotation'],
   ['wheel',/(wheel|rotor|gear)/,'y',60,'rotation'],['antenna',/(antenna|sensor)/,'z',12,'rotation']
  ]}
 };
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 function inferProfile(asset){
  const names=(asset?.nodes||[]).map(n=>norm(n.name)).join(' ');
  if(/wing|feather|membrane/.test(names))return 'winged-creature';
  if(/tail|serpentine|vertebra|coil/.test(names)&&!/wing/.test(names))return 'serpentine';
  if(/wheel|gear|servo|actuator|piston|chassis/.test(names))return 'mechanical';
  if(/quadruped|foreleg|hindleg|frontleg|frontpaw|backleg|rearleg|hock/.test(names))return 'quadruped';
  return 'biped';
 }
 function quatMultiply(a,b){return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];}
 function axisQuat(axis,angle){const h=angle*.5,s=Math.sin(h);return axis==='x'?[s,0,0,Math.cos(h)]:axis==='y'?[0,s,0,Math.cos(h)]:[0,0,s,Math.cos(h)];}
 function buildClip(asset,options={}){
  if(!asset||!Array.isArray(asset.nodes)||!asset.nodes.length)throw new TypeError('A skeletal asset with nodes is required.');
  if(!Array.isArray(asset.animations))throw new TypeError('Skeletal asset animations array is required.');
  const requested=String(options.profile||'auto'),profile=requested==='auto'?inferProfile(asset):requested;
  if(!PROFILES[profile])throw new RangeError('Unsupported deformation profile: '+profile);
  const intensity=clamp(Number.isFinite(Number(options.intensity))?Number(options.intensity):.7,0,1.5);
  const duration=clamp(Number.isFinite(Number(options.duration))?Number(options.duration):2.4,.5,12);
  const cycles=clamp(Number.isFinite(Number(options.cycles))?Number(options.cycles):1,.25,4);
  const sampleCount=Math.round(clamp(Number(options.samples)||12,6,24));
  const rules=PROFILES[profile].rules,matched=[],unmatched=[],channels=[],samplers=[];
  asset.nodes.forEach((node,index)=>{
   const name=norm(node.name),rule=rules.find(item=>item[1].test(name));if(!rule){if(index>0)unmatched.push(String(node.name||('Node '+index)));return;}
   const [role,,axis,degrees,kind]=rule,base=Array.isArray(node.rotation)?node.rotation.map(Number):[0,0,0,1];
   if(base.length!==4||base.some(v=>!Number.isFinite(v)))throw new TypeError('Joint '+node.name+' has an invalid rest rotation.');
   const times=[],output=[];
   for(let i=0;i<=sampleCount;i++){
    const t=duration*i/sampleCount,phase=2*Math.PI*cycles*i/sampleCount+(index%5)*.19;
    const wave=Math.sin(phase),secondary=Math.sin(phase*2+.4)*.16;
    const angle=(degrees*Math.PI/180)*intensity*(wave*.82+secondary);
    const q=quatMultiply(base,axisQuat(axis,angle)),length=Math.hypot(...q)||1;
    times.push(t);output.push(...q.map(v=>v/length));
   }
   const sampler=samplers.length;samplers.push({times,output,outputSize:4,interpolation:'LINEAR'});channels.push({node:index,path:'rotation',sampler});
   if(/(chest|spine|torso|body)/.test(name)){
    const transBase=Array.isArray(node.translation)?node.translation.map(Number):[0,0,0],tTimes=[],tOutput=[];
    for(let i=0;i<=sampleCount;i++){const t=duration*i/sampleCount,breath=Math.sin(2*Math.PI*cycles*i/sampleCount+(index%3)*.2)*.025*intensity;tTimes.push(t);tOutput.push(transBase[0],transBase[1]+breath,transBase[2]);}
    const ts=samplers.length;samplers.push({times:tTimes,output:tOutput,outputSize:3,interpolation:'LINEAR'});channels.push({node:index,path:'translation',sampler:ts});
   }
   matched.push({node:index,name:String(node.name||''),role,axis,amplitudeDegrees:degrees*intensity});
  });
  if(!matched.length)throw new Error('No compatible joints were found for '+PROFILES[profile].label+'. Check joint names or choose another profile.');
  const name=String(options.name||('7O · '+PROFILES[profile].label+' Deformation')).slice(0,72);
  return {name,start:0,duration,samplers,channels,extras:{stage:'7O',profile,intensity,cycles,matchedRoles:matched.map(m=>m.role)} ,report:{profile,profileLabel:PROFILES[profile].label,intensity,duration,matched,unmatched,channelCount:channels.length,samplerCount:samplers.length}};
 }
 function appendClip(asset,options={}){
  if(!Array.isArray(asset?.animations))throw new TypeError('Skeletal asset animations array is required.');
  if(asset.animations.length>=64)throw new RangeError('Skeletal animation limit is 64 clips.');
  const clip=buildClip(asset,options),index=asset.animations.length;
  asset.animations.push(clip);asset.activeClip=index;asset.blendClip=-1;asset.blendWeight=0;asset.animationSequence=[];
  asset.transition=null;
  return {clipIndex:index,clip,report:clip.report};
 }
 return Object.freeze({version:1,profiles:Object.keys(PROFILES),profileLabels:Object.fromEntries(Object.entries(PROFILES).map(([k,v])=>[k,v.label])),inferProfile,buildClip,appendClip,limits:{maxAnimations:64,maxSamples:24,maxDuration:12}});
});
