/* TROZAL MOTION · Stage 7U Universal Procedural Dragon Anatomy
 * Deterministic editable triangle meshes. No network, third-party runtime, or source execution.
 */
(function(root,factory){
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TROZAL_CANVAS3D_DRAGON_ANATOMY_STAGE7U=api;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
'use strict';
const MAX_PARTS=96,MAX_VERTICES=250000,MAX_TRIANGLES=90000;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(Number(v))?Number(v):a));
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
function mesh(){return {positions:[],normals:[],uvs:[]};}
function pushTri(out,a,b,c,na,nb,nc){
  const face=norm(cross(sub(b,a),sub(c,a)));
  for(const [p,n] of [[a,na||face],[b,nb||face],[c,nc||face]]){
    out.positions.push(...p);
    out.normals.push(...norm(n));
    out.uvs.push(.5+Math.atan2(p[2],p[0])/(Math.PI*2),.5-Math.atan2(p[1],Math.hypot(p[0],p[2]))/Math.PI);
  }
}
function ellipsoid(rx,ry,rz,detail){
  const out=mesh(),rings=detail*2,sides=detail*3;
  const point=(i,j)=>{
    const phi=Math.PI*i/rings,theta=Math.PI*2*j/sides;
    const x=Math.sin(phi)*Math.cos(theta),y=Math.cos(phi),z=Math.sin(phi)*Math.sin(theta);
    return {p:[rx*x,ry*y,rz*z],n:norm([x/Math.max(rx,.0001),y/Math.max(ry,.0001),z/Math.max(rz,.0001)])};
  };
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
    const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j);
    pushTri(out,a.p,d.p,b.p,a.n,d.n,b.n);
    pushTri(out,b.p,d.p,c.p,b.n,d.n,c.n);
  }
  return out;
}
function tube(path,radii,detail){
  const out=mesh(),frames=[],sides=Math.max(8,detail*2);
  if(!Array.isArray(path)||path.length<2)throw new Error('Tube path membutuhkan minimal dua titik.');
  for(let i=0;i<path.length;i++){
    const tangent=norm(sub(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]));
    const ref=Math.abs(dot(tangent,[0,1,0]))>.92?[1,0,0]:[0,1,0];
    const u=norm(cross(tangent,ref)),v=norm(cross(tangent,u)),ring=[];
    for(let j=0;j<sides;j++){
      const angle=j/sides*Math.PI*2;
      const n=norm(add(mul(u,Math.cos(angle)),mul(v,Math.sin(angle))));
      ring.push({p:add(path[i],mul(n,radii[i]===undefined?radii[radii.length-1]:radii[i])),n});
    }
    frames.push(ring);
  }
  for(let i=0;i<frames.length-1;i++)for(let j=0;j<sides;j++){
    const a=frames[i][j],b=frames[i][(j+1)%sides],c=frames[i+1][(j+1)%sides],d=frames[i+1][j];
    pushTri(out,a.p,b.p,c.p,a.n,b.n,c.n);
    pushTri(out,a.p,c.p,d.p,a.n,c.n,d.n);
  }
  return out;
}
function membrane(points){
  const out=mesh(),center=points.reduce((a,p)=>add(a,p),[0,0,0]).map(v=>v/points.length);
  for(let i=0;i<points.length;i++)pushTri(out,center,points[i],points[(i+1)%points.length]);
  return out;
}
function hashSeed(value){
  const s=String(value===undefined?'trozal-dragon-7u':value);
  let h=2166136261;
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
  return h>>>0||1;
}
function randomFor(seed){
  let state=hashSeed(seed);
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}
function slug(value){return String(value).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'part';}
function validateObjects(objects){
  const ids=new Set(),semantic=new Set();
  let vertices=0,triangles=0;
  for(const object of objects){
    if(!object.id||ids.has(object.id))throw new Error('ID anatomi kosong atau duplikat.');
    ids.add(object.id);
    if(!object.semanticPartId||semantic.has(object.semanticPartId))throw new Error('Semantic part ID kosong atau duplikat.');
    semantic.add(object.semanticPartId);
    const data=object.meshData;
    if(!data||!Array.isArray(data.positions)||!Array.isArray(data.normals)||!Array.isArray(data.uvs))throw new Error('Mesh data tidak lengkap: '+object.name);
    if(!data.positions.length||data.positions.length%9!==0||data.normals.length!==data.positions.length||data.uvs.length!==data.positions.length/3*2)throw new Error('Atribut mesh tidak sejajar: '+object.name);
    if(!data.positions.concat(data.normals,data.uvs).every(Number.isFinite))throw new Error('Mesh mengandung nilai non-finite: '+object.name);
    vertices+=data.positions.length/3;
    triangles+=data.positions.length/9;
  }
  if(objects.length>MAX_PARTS||vertices>MAX_VERTICES||triangles>MAX_TRIANGLES)throw new Error('Anatomi melampaui anggaran geometri Stage 7U.');
  return {valid:true,partCount:objects.length,vertexCount:vertices,triangleCount:triangles,uniqueIds:ids.size,uniqueSemanticParts:semantic.size};
}
function generateDragon(options){
  const opts=options&&typeof options==='object'?options:{};
  const quality=String(opts.quality||'medium').toLowerCase();
  const detailMap={low:6,medium:8,high:10};
  if(!detailMap[quality])throw new Error('Quality harus low, medium, atau high.');
  const detail=detailMap[quality],scale=clamp(opts.scale===undefined?1:opts.scale,.5,2);
  const seed=String(opts.seed===undefined?'trozal-dragon-7u':opts.seed).slice(0,96);
  const random=randomFor(seed);
  const prefix=slug(opts.idPrefix||('dragon7u-'+seed)).slice(0,52);
  const objects=[];
  const colors={body:'#9c4b35',belly:'#d6a36b',wing:'#73364b',horn:'#d8c18f',eye:'#ffd34d',scale:'#b85d3e',claw:'#e6d7b7',mouth:'#351b22'};
  function addPart(name,semantic,meshData,position,color,slot,parent,rigRole,region){
    const index=objects.length;
    const p=position||[0,0,0];
    objects.push({
      id:prefix+'-'+slug(semantic)+'-'+String(index+1).padStart(3,'0'),
      name:'Dragon · '+name,type:'mesh',
      x:p[0]*scale,y:p[1]*scale,z:p[2]*scale,rx:0,ry:0,rz:0,sx:scale,sy:scale,sz:scale,
      color,metallic:(slot==='horn'||slot==='claw') ? .42 : (slot==='eye' ? .08 : .16),
      roughness:slot==='eye' ? .2 : slot==='wing' ? .68 : (slot==='horn'||slot==='claw') ? .38 : .58,
      emission:slot==='eye' ? .12 : 0,materialPreset:'custom',animation:'none',speed:.5,amount:.5,
      interpolation:'ease-in-out',parentId:null,keyframes:[],generatorTag:'dragon-anatomy-stage7u-v1',
      semanticPartId:semantic,semanticParentId:parent||null,rigRole,anatomyRegion:region,materialSlot:slot,meshData
    });
  }
  const e=(name,id,r,pos,slot,parent,role,region)=>addPart(name,id,ellipsoid(r[0],r[1],r[2],detail),pos,colors[slot],slot,parent,role,region);
  const t=(name,id,path,radii,slot,parent,role,region)=>addPart(name,id,tube(path,radii,detail),[0,0,0],colors[slot],slot,parent,role,region);
  const m=(name,id,points,parent)=>addPart(name,id,membrane(points),[0,0,0],colors.wing,'wing',parent,'wing-membrane','wings');
  // Core torso, chest armor, and pelvis.
  e('Torso core','body.torso',[.62,.46,.98],[0,0,0],'body',null,'root','body');
  e('Chest armor','body.chest',[.43,.36,.52],[0,-.08,.48],'belly','body.torso','deform','body');
  e('Pelvis','body.pelvis',[.43,.34,.48],[0,-.02,-.62],'body','body.torso','deform','body');
  // Neck is split into two independently named deforming sections.
  t('Neck base','neck.base',[[0,.08,.52],[0,.2,.78],[0,.29,1.0]],[.3,.24,.19],'body','body.chest','deform','neck');
  t('Neck crest','neck.crest',[[0,.29,1.0],[0,.36,1.2],[0,.39,1.36]],[.19,.16,.14],'body','neck.base','deform','neck');
  // Head, jaw hinge, mouth, facial landmarks, horns, and fangs.
  e('Skull','head.skull',[.3,.25,.34],[0,.36,1.43],'body','neck.crest','deform','head');
  e('Muzzle','head.muzzle',[.21,.13,.31],[0,.23,1.68],'belly','head.skull','deform','head');
  e('Hinged lower jaw','head.jaw',[.19,.065,.27],[0,.12,1.66],'body','head.skull','hinge','jaw');
  e('Mouth interior','head.mouth',[.145,.025,.205],[0,.155,1.69],'mouth','head.skull','static','mouth');
  t('Tongue','head.tongue',[[0,.14,1.63],[0,.12,1.77],[0,.11,1.84]],[.035,.024,.004],'mouth','head.mouth','deform','mouth');
  for(const side of [-1,1]){
    const label=side<0?'Left':'Right',suffix=side<0?'left':'right';
    e(label+' eye','head.eye.'+suffix,[.057,.058,.05],[side*.252,.41,1.57],'eye','head.skull','aim','face');
    t(label+' brow ridge','head.brow.'+suffix,[[side*.19,.48,1.5],[side*.27,.5,1.58],[side*.32,.46,1.61]],[.045,.035,.012],'body','head.skull','deform','face');
    e(label+' nostril','head.nostril.'+suffix,[.025,.022,.035],[side*.135,.27,1.92],'mouth','head.muzzle','static','face');
    t(label+' horn','head.horn.'+suffix,[[side*.17,.53,1.48],[side*.22,.69,1.43],[side*.31,.84,1.35],[side*.36,.98,1.23]],[.095,.073,.038,.003],'horn','head.skull','deform','horns');
  }
  t('Upper fang left','head.fang.left',[[ -.12,.18,1.78],[-.12,.11,1.83],[-.12,.045,1.85]],[.035,.022,.001],'claw','head.skull','static','teeth');
  t('Upper fang right','head.fang.right',[[ .12,.18,1.78],[.12,.11,1.83],[.12,.045,1.85]],[.035,.022,.001],'claw','head.skull','static','teeth');
  // Wing shoulders, membranes, and three articulated spars per side.
  for(const side of [-1,1]){
    const label=side<0?'Left':'Right',suffix=side<0?'left':'right';
    const root=[side*.43,.23,.22],wrist=[side*.91,.45,.53],tip=[side*1.52,.3,.76];
    const outer=[side*1.4,-.03,.12],rear=[side*.91,-.13,-.25],inner=[side*.49,-.04,-.16];
    e(label+' wing shoulder','wing.shoulder.'+suffix,[.16,.17,.2],root,'body','body.torso','hinge','wings');
    m(label+' wing membrane','wing.membrane.'+suffix,[root,wrist,tip,outer,rear,inner],'wing.shoulder.'+suffix);
    t(label+' wing spar 1','wing.spar.'+suffix+'.1',[root,wrist],[.055,.035],'horn','wing.shoulder.'+suffix,'deform','wings');
    t(label+' wing spar 2','wing.spar.'+suffix+'.2',[wrist,tip],[.035,.004],'horn','wing.shoulder.'+suffix,'deform','wings');
    t(label+' wing spar 3','wing.spar.'+suffix+'.3',[wrist,outer],[.028,.003],'horn','wing.shoulder.'+suffix,'deform','wings');
  }
  // Four articulated limbs, feet, and three independent claws per foot.
  function limb(kind,side,hip,elbow,ankle,foot,sideLabel){
    const suffix=side<0?'left':'right',prefixId='limb.'+kind+'.'+suffix;
    t(sideLabel+' '+kind+' upper',prefixId+'.upper',[hip,elbow],[kind==='foreleg'?.145:.18,kind==='foreleg'?.105:.13],'body','body.torso','deform',kind);
    t(sideLabel+' '+kind+' lower',prefixId+'.lower',[elbow,ankle],[.105,.068],'body',prefixId+'.upper','deform',kind);
    e(sideLabel+' '+kind+' foot',prefixId+'.foot',[.13,.075,.19],foot,'body',prefixId+'.lower','hinge',kind);
    for(let toe=0;toe<3;toe++){
      const spread=(toe-1)*.085,tx=foot[0]+spread,tz=foot[2]+(kind==='foreleg'?.15:-.15);
      t(sideLabel+' '+kind+' claw '+(toe+1),prefixId+'.claw.'+(toe+1),[[tx,foot[1]-.015,tz],[tx,foot[1]-.045,tz+(kind==='foreleg'?.09:-.09)],[tx,foot[1]-.08,tz+(kind==='foreleg'?.15:-.15)]],[.035,.018,.001],'claw',prefixId+'.foot','static',kind);
    }
  }
  for(const side of [-1,1]){
    const label=side<0?'Left':'Right';
    limb('foreleg',side,[side*.32,-.16,.52],[side*.42,-.45,.58],[side*.45,-.72,.73],[side*.45,-.79,.83],label);
    limb('hindleg',side,[side*.36,-.13,-.48],[side*.52,-.43,-.58],[side*.48,-.72,-.78],[side*.48,-.79,-.91],label);
  }
  // Five separately editable tail segments, a terminal tip, and two dorsal spines.
  const tailPoints=[[0,.02,-.72],[0,.08,-.98],[0,.14,-1.25],[0,.21,-1.51],[0,.28,-1.76],[0,.34,-1.98]];
  const tailRadii=[.23,.19,.15,.11,.07,.025];
  for(let i=0;i<5;i++)t('Tail segment '+(i+1),'tail.segment.'+(i+1),[tailPoints[i],tailPoints[i+1]],[tailRadii[i],tailRadii[i+1]],'body',i?'tail.segment.'+i:'body.pelvis','deform','tail');
  e('Tail blade','tail.tip',[.11,.09,.2],tailPoints[5],'horn','tail.segment.5','deform','tail');
  for(let i=0;i<3;i++){
    const z=.45-i*.38,y=.42-i*.04;
    t('Dorsal spine '+(i+1),'spine.back.'+(i+1),[[0,y-.08,z],[0,y+.09,z-.06],[0,y-.1,z-.14]],[.075,.002,.07],'horn','body.torso','static','spines');
  }
  for(let i=0;i<2;i++){
    const z=-1.22-i*.3;
    t('Tail spine '+(i+1),'spine.tail.'+(i+1),[[0,.24,z],[0,.36,z-.07],[0,.23,z-.14]],[.05,.002,.045],'horn','tail.segment.'+(i+1),'static','spines');
  }
  // Seeded, mirrored flank scales. The seed changes placement subtly but reproducibly.
  for(const side of [-1,1]){
    const suffix=side<0?'left':'right';
    for(let i=0;i<4;i++){
      const z=-.48+i*.31+(random()-.5)*.035;
      const y=.19+(random()-.5)*.025;
      const x=side*(.47+(random()-.5)*.025);
      e((side<0?'Left':'Right')+' flank scale '+(i+1),'scale.'+suffix+'.'+(i+1),[.075,.026,.105],[x,y,z],'scale','body.torso','static','scales');
    }
  }
  // Three overlapping belly scutes are separate material-addressable meshes.
  for(let i=0;i<3;i++)e('Belly scute '+(i+1),'scale.belly.'+(i+1),[.18,.025,.12],[0,-.39,.38-i*.27],'belly','body.chest','static','scales');
  const validation=validateObjects(objects);
  const required=['body.torso','head.skull','head.jaw','head.horn.left','head.horn.right','wing.membrane.left','wing.membrane.right','limb.foreleg.left.claw.1','limb.hindleg.right.claw.1','tail.segment.1','scale.left.1'];
  const semantics=new Set(objects.map(o=>o.semanticPartId));
  const missing=required.filter(id=>!semantics.has(id));
  if(missing.length)throw new Error('Bagian anatomi wajib hilang: '+missing.join(', '));
  return {
    species:'dragon',quality,seed,objects,partCount:objects.length,
    vertexCount:validation.vertexCount,triangleCount:validation.triangleCount,
    anatomy:{
      schema:'trozal-dragon-anatomy-7u-v1',coordinateSystem:{upAxis:'Y',forwardAxis:'+Z',leftAxis:'-X',units:'scene-units'},
      semanticParts:objects.map(o=>({id:o.semanticPartId,name:o.name,parent:o.semanticParentId,rigRole:o.rigRole,region:o.anatomyRegion,materialSlot:o.materialSlot})),
      requiredGroups:['torso','neck','head','jaw','horns','scales','wings','forelegs','hindlegs','claws','segmented-tail'],
      validation:{...validation,requiredPartsPresent:true,missingParts:missing,watertightness:'not asserted for open tube and membrane surfaces'},
      qualityPresets:{low:{detail:6},medium:{detail:8},high:{detail:10}}
    },
    metadata:{editable:true,geometry:'independent-triangle-meshes',sceneFormat:'TROZAL CANVAS 3D Scene v2',generator:'Stage 7U Universal Procedural Anatomy',deterministic:true}
  };
}
return Object.freeze({version:'7U.1',generateDragon,validateObjects,limits:{maxParts:MAX_PARTS,maxVertices:MAX_VERTICES,maxTriangles:MAX_TRIANGLES,detailLevels:['low','medium','high']}});
});
