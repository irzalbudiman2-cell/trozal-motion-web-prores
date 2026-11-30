/* TROZAL MOTION · ORGANIC CREATURE BUILDER
 * Deterministic procedural anatomy meshes. Each part is a separate editable triangle mesh.
 * No network calls, external assets, or renderer dependencies.
 */
(function(root,factory){
 const api=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root)root.TROZAL_CANVAS3D_ORGANIC=api;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0));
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
   out.positions.push(...p);out.normals.push(...norm(n));
   out.uvs.push(.5+Math.atan2(p[2],p[0])/(Math.PI*2),.5-Math.atan2(p[1],Math.hypot(p[0],p[2]))/Math.PI);
  }
 }
 function ellipsoidMesh(rx,ry,rz,detail){
  const out=mesh(),rings=detail*2,sides=detail*3;
  const point=(i,j)=>{const phi=Math.PI*i/rings,theta=Math.PI*2*j/sides,x=Math.sin(phi)*Math.cos(theta),y=Math.cos(phi),z=Math.sin(phi)*Math.sin(theta);return {p:[rx*x,ry*y,rz*z],n:norm([x/Math.max(rx,.001),y/Math.max(ry,.001),z/Math.max(rz,.001)])};};
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
   const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j);
   pushTri(out,a.p,d.p,b.p,a.n,d.n,b.n);pushTri(out,b.p,d.p,c.p,b.n,d.n,c.n);
  }
  return out;
 }
 function tubeMesh(path,radii,detail){
  const out=mesh(),sides=detail,frames=[];
  for(let i=0;i<path.length;i++){
   const tangent=norm(sub(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]));
   const ref=Math.abs(dot(tangent,[0,1,0]))>.92?[1,0,0]:[0,1,0];
   const u=norm(cross(tangent,ref)),v=norm(cross(tangent,u)),ring=[];
   for(let j=0;j<sides;j++){
    const a=j/sides*Math.PI*2,rad=radii[i]??radii[radii.length-1],n=norm(add(mul(u,Math.cos(a)),mul(v,Math.sin(a))));
    ring.push({p:add(path[i],mul(n,rad)),n});
   }
   frames.push(ring);
  }
  for(let i=0;i<frames.length-1;i++)for(let j=0;j<sides;j++){
   const a=frames[i][j],b=frames[i][(j+1)%sides],c=frames[i+1][(j+1)%sides],d=frames[i+1][j];
   pushTri(out,a.p,b.p,c.p,a.n,b.n,c.n);pushTri(out,a.p,c.p,d.p,a.n,c.n,d.n);
  }
  return out;
 }
 function membraneMesh(points,detail){
  const out=mesh(),center=points.reduce((a,p)=>add(a,p),[0,0,0]).map(v=>v/points.length);
  for(let i=0;i<points.length;i++)pushTri(out,center,points[i],points[(i+1)%points.length]);
  return out;
 }
 function part(name,kind,data,position,color,material){
  return {name,kind,meshData:data,position:position||[0,0,0],color,metallic:material?.metallic??.18,roughness:material?.roughness??.52};
 }
 function buildDragon(detail,parts){
  const gold='#b64b35',belly='#d9a05b',wing='#792f42',horn='#e7c68a',eye='#ffd34d';
  parts.push(part('Torso','ellipsoid',ellipsoidMesh(.52,.43,.92,detail),[0,0,0],gold));
  parts.push(part('Chest plate','ellipsoid',ellipsoidMesh(.39,.35,.47,detail),[0,-.08,.52],belly));
  parts.push(part('Neck','tube',tubeMesh([[0,.05,.62],[0,.16,.82],[0,.3,1.02],[0,.36,1.18]],[.31,.25,.2,.16],detail),[0,0,0],gold));
  parts.push(part('Skull','ellipsoid',ellipsoidMesh(.29,.25,.34,detail),[0,.34,1.28],gold));
  parts.push(part('Muzzle','ellipsoid',ellipsoidMesh(.19,.13,.31,detail),[0,.24,1.55],belly));
  parts.push(part('Lower jaw','ellipsoid',ellipsoidMesh(.17,.07,.25,detail),[0,.13,1.52],gold));
  for(const side of [-1,1]){
   parts.push(part(side<0?'Left eye':'Right eye', 'ellipsoid',ellipsoidMesh(.055,.055,.045,detail),[side*.245,.39,1.42],eye,{metallic:.05,roughness:.22}));
   parts.push(part(side<0?'Left horn':'Right horn','tube',tubeMesh([[side*.15,.49,1.24],[side*.2,.64,1.2],[side*.27,.8,1.14],[side*.31,.94,1.06]],[.095,.075,.04,.004],detail),[0,0,0],horn));
   const wingPts=[[side*.28,.16,.2],[side*.72,.22,.58],[side*1.43,.06,.45],[side*1.2,-.06,-.28],[side*.66,-.12,-.5],[side*.34,-.04,-.18]];
   parts.push(part(side<0?'Left wing membrane':'Right wing membrane','wing',membraneMesh(wingPts,detail),[0,0,0],wing,{metallic:.08,roughness:.68}));
   parts.push(part(side<0?'Left wing spar':'Right wing spar','tube',tubeMesh([[side*.28,.16,.2],[side*.72,.22,.58],[side*1.43,.06,.45]],[.045,.026,.006],detail),[0,0,0],horn));
   parts.push(part(side<0?'Left foreleg':'Right foreleg','tube',tubeMesh([[side*.29,-.2,.48],[side*.34,-.48,.55],[side*.35,-.69,.67],[side*.35,-.75,.78]],[.15,.12,.085,.075],detail),[0,0,0],gold));
   parts.push(part(side<0?'Left hind leg':'Right hind leg','tube',tubeMesh([[side*.34,-.18,-.43],[side*.43,-.45,-.5],[side*.4,-.69,-.62],[side*.4,-.76,-.72]],[.19,.14,.09,.075],detail),[0,0,0],gold));
   parts.push(part(side<0?'Left fore claw':'Right fore claw','ellipsoid',ellipsoidMesh(.09,.07,.14,detail),[side*.35,-.75,.78],horn));
   parts.push(part(side<0?'Left hind claw':'Right hind claw','ellipsoid',ellipsoidMesh(.1,.07,.14,detail),[side*.4,-.76,-.72],horn));
  }
  parts.push(part('Tail','tube',tubeMesh([[0,.02,-.68],[0,.08,-1.02],[0,.13,-1.35],[0,.22,-1.62],[0,.31,-1.84]],[.25,.19,.12,.07,.012],detail),[0,0,0],gold));
  parts.push(part('Tail blade','ellipsoid',ellipsoidMesh(.16,.12,.24,detail),[0,.32,-1.85],horn));
  for(let i=0;i<6;i++)parts.push(part('Back spine '+(i+1),'tube',tubeMesh([[0,.34-i*.035,.64-i*.22],[0,.52-i*.035,.58-i*.22],[0,.34-i*.035,.52-i*.22]],[.11,.002,.11],detail),[0,0,0],horn));
 }
 function buildGoat(detail,parts){
  const coat='#d85b2b',cream='#f4c36d',flame='#ff7a24',horn='#f0d9aa',hoof='#342b31';
  parts.push(part('Torso','ellipsoid',ellipsoidMesh(.48,.46,.78,detail),[0,0,0],coat));
  parts.push(part('Chest','ellipsoid',ellipsoidMesh(.38,.4,.42,detail),[0,-.02,.48],cream));
  parts.push(part('Neck','tube',tubeMesh([[0,.02,.48],[0,.2,.67],[0,.39,.82],[0,.48,.98]],[.29,.24,.19,.15],detail),[0,0,0],coat));
  parts.push(part('Head','ellipsoid',ellipsoidMesh(.27,.29,.3,detail),[0,.48,1.08],coat));
  parts.push(part('Muzzle','ellipsoid',ellipsoidMesh(.2,.13,.25,detail),[0,.35,1.32],cream));
  for(const side of [-1,1]){
   parts.push(part(side<0?'Left eye':'Right eye','ellipsoid',ellipsoidMesh(.045,.05,.04,detail),[side*.23,.53,1.17],'#fff1b8',{metallic:.02,roughness:.2}));
   parts.push(part(side<0?'Left curling horn':'Right curling horn','tube',tubeMesh([[side*.14,.67,1.05],[side*.25,.83,1.02],[side*.34,.96,.91],[side*.32,1.02,.76],[side*.2,.98,.68]],[.105,.085,.06,.035,.008],detail),[0,0,0],horn));
   parts.push(part(side<0?'Left front leg':'Right front leg','tube',tubeMesh([[side*.28,-.24,.45],[side*.3,-.52,.5],[side*.3,-.78,.57]],[.13,.095,.07],detail),[0,0,0],coat));
   parts.push(part(side<0?'Left rear leg':'Right rear leg','tube',tubeMesh([[side*.31,-.2,-.42],[side*.37,-.52,-.48],[side*.37,-.78,-.58]],[.15,.105,.07],detail),[0,0,0],coat));
   parts.push(part(side<0?'Left front hoof':'Right front hoof','ellipsoid',ellipsoidMesh(.1,.08,.13,detail),[side*.3,-.81,.6],hoof));
   parts.push(part(side<0?'Left rear hoof':'Right rear hoof','ellipsoid',ellipsoidMesh(.11,.08,.14,detail),[side*.37,-.81,-.61],hoof));
  }
  parts.push(part('Tail','tube',tubeMesh([[0,.08,-.6],[0,.22,-.82],[0,.32,-1.02]],[.09,.055,.015],detail),[0,0,0],coat));
  for(let i=0;i<5;i++)parts.push(part('Flame mane '+(i+1),'tube',tubeMesh([[0,.48+i*.035,.48-i*.22],[0,.69+i*.04,.44-i*.22],[0,.87+i*.03,.36-i*.22]],[.13,.075,.003],detail),[0,0,0],flame,{metallic:.1,roughness:.3}));
  parts.push(part('Forehead flame','tube',tubeMesh([[0,.66,1.06],[0,.84,1.12],[0,1.02,1.2]],[.12,.06,.002],detail),[0,0,0],flame));
 }
 
function applyCreatureMotion(objects,species,motion){
 const mode=['idle','flight','walk','attack'].includes(String(motion||'idle'))?String(motion||'idle'):'idle';
 const key=(mode==='flight'&&species!=='dragon')?'walk':mode;
 const wave=(a)=>[{time:0,values:a[0],easing:'ease-in-out'},{time:1,values:a[1],easing:'ease-in-out'},{time:2,values:a[2],easing:'ease-in-out'},{time:3,values:a[1],easing:'ease-in-out'},{time:4,values:a[0],easing:'ease-in-out'}];
 for(const o of objects){
  const n=String(o.name||'').toLowerCase();
  if(key==='idle'){
   if(n.includes('torso'))o.keyframes=wave([{sy:1},{sy:1.035},{sy:1}]);
   if(n.includes('tail'))o.keyframes=wave([{ry:-3},{ry:4},{ry:-3}]);
   if(n.includes('neck'))o.keyframes=wave([{rx:-1},{rx:2},{rx:-1}]);
  }else if(key==='flight'){
   if(n.includes('wing membrane')||n.includes('wing spar')){const side=n.includes('left')?-1:1;o.keyframes=wave([{rz:0},{rz:side*34},{rz:0}]);}
   if(n.includes('tail'))o.keyframes=wave([{ry:-8},{ry:8},{ry:-8}]);
   if(n.includes('torso'))o.keyframes=wave([{sy:1},{sy:1.025},{sy:1}]);
  }else if(key==='walk'){
   if(/foreleg|hind leg|front leg|rear leg/.test(n)){const side=n.includes('left')||n.includes('front')?-1:1;o.keyframes=wave([{rx:side*8},{rx:-side*8},{rx:side*8}]);}
   if(n.includes('torso'))o.keyframes=wave([{y:o.y},{y:o.y+.045},{y:o.y}]);
   if(n.includes('tail'))o.keyframes=wave([{rz:-5},{rz:5},{rz:-5}]);
  }else if(key==='attack'){
   if(n.includes('neck'))o.keyframes=wave([{rx:0},{rx:-18},{rx:0}]);
   if(n.includes('jaw'))o.keyframes=wave([{rx:0},{rx:24},{rx:0}]);
   if(n.includes('tail'))o.keyframes=wave([{ry:0},{ry:-16},{ry:0}]);
   if(n.includes('torso'))o.keyframes=wave([{z:o.z},{z:o.z+.12},{z:o.z}]);
  }
  if(o.keyframes?.length)o.creatureMotion=key;
 }
 return key;
}

 function generate(species,quality,motion){
  const key=String(species||'dragon').toLowerCase(),detailMap={low:8,medium:12,high:18},detail=detailMap[String(quality||'medium')]||12,parts=[];
  if(key==='dragon')buildDragon(detail,parts);else if(key==='fire-goat'||key==='fire_goat'||key==='firegoat')buildGoat(detail,parts);else throw new Error('Unsupported organic creature preset: '+key);
  const tag='organic-creature-v1:'+key;
  const objects=parts.map((p,index)=>({id:'organic-'+key+'-'+index,name:(key==='dragon'?'Dragon':'Fire Goat')+' · '+p.name,type:'mesh',x:p.position[0],y:p.position[1],z:p.position[2],rx:0,ry:0,rz:0,sx:1,sy:1,sz:1,color:p.color,metallic:p.metallic,roughness:p.roughness,emission:0,materialPreset:'custom',animation:'none',speed:.5,amount:.5,parentId:null,keyframes:[],generatorTag:tag,meshData:p.meshData}));
  const motionPreset=applyCreatureMotion(objects,key,motion);const vertexCount=objects.reduce((sum,o)=>sum+o.meshData.positions.length/3,0);
  if(objects.length>64||vertexCount>250000)throw new Error('Organic creature exceeds the safe mesh budget.');
  return {species:key,quality:String(quality||'medium'),motion:motionPreset,objects,partCount:objects.length,vertexCount};
 }
 return {generate,limits:{maxParts:64,maxVertices:250000,detailLevels:['low','medium','high']}};
});
