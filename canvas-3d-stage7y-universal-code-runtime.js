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
function convert(doc,opt={}){
 if(doc?.format!=='TC3D'||doc?.version!=='1.0.0'||!Array.isArray(doc?.scene?.objects))throw Error('Valid TC3D 1.0.0 document required');
 const src=doc.scene.objects;if(!src.length||src.length>MAX_OBJECTS)throw Error('TC3D object count outside limits');
 let total=0;const ids=new Set();
 const objects=src.map((o,i)=>{if(!o||typeof o.id!=='string'||ids.has(o.id))throw Error('Invalid or duplicate TC3D object id');ids.add(o.id);
 const type=o.type==='mesh'?'mesh':o.type;if(type==='mesh')throw Error('Custom mesh needs a validated mesh adapter; primitive conversion is not substituted.');
 const geometry=mesh(type,o.geometry||{});total+=geometry.positions.length/3;if(total>MAX_VERTICES)throw Error('Scene vertex budget exceeded');
 const t=o.transform||{},m=o.material||{};return{id:'tc3d-'+o.id,type:'mesh',name:String(o.name||('Object '+(i+1))).slice(0,96),x:v3(t.position,[0,0,0])[0],y:v3(t.position,[0,0,0])[1],z:v3(t.position,[0,0,0])[2],rx:v3(t.rotation,[0,0,0])[0],ry:v3(t.rotation,[0,0,0])[1],rz:v3(t.rotation,[0,0,0])[2],sx:v3(t.scale,[1,1,1])[0],sy:v3(t.scale,[1,1,1])[1],sz:v3(t.scale,[1,1,1])[2],material:{color:m.baseColor||'#36c7dc',metallic:Number(m.metallic)||0,roughness:Number.isFinite(m.roughness)?m.roughness:.72},meshData:geometry,source:{format:'TC3D',sourceId:o.id},semanticPartId:o.id,semanticParentId:o.parentId||null,rigRole:o.rigRole||'static',anatomyRegion:o.anatomyRegion||'generic'};});
 return{schema:'trozal-scene-v2',version:2,objects,settings:{duration:doc.scene.settings?.duration||8,fps:doc.scene.settings?.fps||30,loop:doc.scene.settings?.loop!==false},metadata:{stage:'7Y',sourceFormat:'TC3D',warnings:['Custom mesh payloads require a validated mesh adapter.','Imported JavaScript is never executed.'],sourceObjectCount:src.length}};
}
return Object.freeze({version:1,convert,mesh,limits:{maxObjects:MAX_OBJECTS,maxVertices:MAX_VERTICES}});
});