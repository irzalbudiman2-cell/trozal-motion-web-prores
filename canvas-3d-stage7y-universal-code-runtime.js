/* Engine Stage 7Y: bounded, non-executing TC3D-to-editable-Scene-v2 adapter. */
(function(g,f){const a=f();if(typeof module!=='undefined'&&module.exports)module.exports=a;if(g)g.TROZAL_CANVAS3D_STAGE7Y=a;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const MAX_OBJECTS=100,MAX_VERTICES=250000,finite=Number.isFinite;
const v3=(v,d)=>Array.isArray(v)&&v.length===3&&v.every(finite)?v.slice():d.slice();
function mesh(type,params={}){
 const p=[],n=[],ix=[];
 const tri=(a,b,c,normal)=>{const base=p.length/3;for(const q of [a,b,c]){p.push(...q);n.push(...normal);}ix.push(base,base+1,base+2);};
 if(type==='plane'){tri([-0.5,0,-0.5],[0.5,0,-0.5],[0.5,0,0.5],[0,1,0]);tri([-0.5,0,-0.5],[0.5,0,0.5],[-0.5,0,0.5],[0,1,0]);}
 else if(type==='cube'){const faces=[[[0,0,1],[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]],[[0,0,-1],[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]],[[1,0,0],[[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]]],[[-1,0,0],[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]]],[[0,1,0],[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]]],[[0,-1,0],[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]]];for(const [nn,q] of faces){tri(q[0],q[1],q[2],nn);tri(q[0],q[2],q[3],nn);}}
 else if(type==='sphere'){const seg=24,rings=12;for(let y=0;y<rings;y++)for(let x=0;x<seg;x++){const point=(u,w)=>{const a=u*Math.PI*2,b=w*Math.PI;return[Math.sin(b)*Math.cos(a)*.5,Math.cos(b)*.5,Math.sin(b)*Math.sin(a)*.5];};const a=point(x/seg,y/rings),b=point((x+1)/seg,y/rings),c=point((x+1)/seg,(y+1)/rings),d=point(x/seg,(y+1)/rings);for(const q of [a,b,c,a,c,d]){p.push(...q);n.push(...q.map(z=>z*2));ix.push(ix.length);}}}
 else throw Error('Primitive not supported by Stage 7Y: '+type);
 if(p.length/3>MAX_VERTICES)throw Error('Vertex budget exceeded');
 return{positions:p,normals:n,indices:ix,topology:'triangles'};
}
function validatedMesh(data){
 if(!data||typeof data!=='object')throw Error('Custom mesh geometry is required');
 const positions=Array.from(data.positions||[]),indices=Array.from(data.indices||[]);
 if(positions.length<9||positions.length%3||positions.length/3>MAX_VERTICES||positions.some(v=>!finite(v)))throw Error('Custom mesh positions are invalid or exceed vertex budget');
 const count=positions.length/3;
 if(indices.length<3||indices.length%3||indices.length>MAX_VERTICES*6||indices.some(i=>!Number.isInteger(i)||i<0||i>=count))throw Error('Custom mesh triangle indices are invalid');
 let normals=Array.from(data.normals||[]);
 if(normals.length&& (normals.length!==positions.length||normals.some(v=>!finite(v))))throw Error('Custom mesh normals must match positions and be finite');
 if(!normals.length){
  normals=new Array(positions.length).fill(0);
  for(let i=0;i<indices.length;i+=3){const ia=indices[i]*3,ib=indices[i+1]*3,ic=indices[i+2]*3;
   const ax=positions[ib]-positions[ia],ay=positions[ib+1]-positions[ia+1],az=positions[ib+2]-positions[ia+2],bx=positions[ic]-positions[ia],by=positions[ic+1]-positions[ia+1],bz=positions[ic+2]-positions[ia+2];
   const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
   for(const k of [ia,ib,ic]){normals[k]+=nx;normals[k+1]+=ny;normals[k+2]+=nz;}
  }
 }
 for(let i=0;i<normals.length;i+=3){const len=Math.hypot(normals[i],normals[i+1],normals[i+2]);if(!(len>1e-12))throw Error('Custom mesh contains a vertex with no valid normal');normals[i]/=len;normals[i+1]/=len;normals[i+2]/=len;}
 return{positions,normals,indices,topology:'triangles'};
}
function convert(doc,opt={}){
 if(doc?.format!=='TC3D'||doc?.version!=='1.0.0'||!Array.isArray(doc?.scene?.objects))throw Error('Valid TC3D 1.0.0 document required');
 const src=doc.scene.objects;if(!src.length||src.length>MAX_OBJECTS)throw Error('TC3D object count outside limits');
 let total=0;const ids=new Set();
 const objects=src.map((o,i)=>{if(!o||typeof o.id!=='string'||ids.has(o.id))throw Error('Invalid or duplicate TC3D object id');ids.add(o.id);
 const type=o.type==='mesh'?'mesh':o.type;
 const geometry=type==='mesh'?validatedMesh(o.meshData||o.geometry):mesh(type,o.geometry||{});total+=geometry.positions.length/3;if(total>MAX_VERTICES)throw Error('Scene vertex budget exceeded');
 const t=o.transform||{},m=o.material||{};return{id:'tc3d-'+o.id,type:'mesh',name:String(o.name||('Object '+(i+1))).slice(0,96),x:v3(t.position,[0,0,0])[0],y:v3(t.position,[0,0,0])[1],z:v3(t.position,[0,0,0])[2],rx:v3(t.rotation,[0,0,0])[0],ry:v3(t.rotation,[0,0,0])[1],rz:v3(t.rotation,[0,0,0])[2],sx:v3(t.scale,[1,1,1])[0],sy:v3(t.scale,[1,1,1])[1],sz:v3(t.scale,[1,1,1])[2],material:{color:m.baseColor||'#36c7dc',metallic:Number(m.metallic)||0,roughness:Number.isFinite(m.roughness)?m.roughness:.72},meshData:geometry,source:{format:'TC3D',sourceId:o.id},semanticPartId:o.id,semanticParentId:o.parentId||null,rigRole:o.rigRole||'static',anatomyRegion:o.anatomyRegion||'generic'};});
 return{schema:'trozal-scene-v2',version:2,objects,settings:{duration:doc.scene.settings?.duration||8,fps:doc.scene.settings?.fps||30,loop:doc.scene.settings?.loop!==false},metadata:{stage:'7Y',sourceFormat:'TC3D',warnings:['Unsupported source constructs are not executed or silently approximated.','Imported JavaScript is never executed.'],sourceObjectCount:src.length}};
}
return Object.freeze({version:1,convert,mesh,limits:{maxObjects:MAX_OBJECTS,maxVertices:MAX_VERTICES}});
});