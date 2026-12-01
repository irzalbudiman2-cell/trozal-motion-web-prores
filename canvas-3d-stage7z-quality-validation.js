/* Engine Stage 7Z: deterministic Scene-v2 structural, geometry and export preflight. */
(function(g,f){const a=f();if(typeof module!=='undefined'&&module.exports)module.exports=a;if(g)g.TROZAL_CANVAS3D_STAGE7Z=a;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const MAX_OBJECTS=500,MAX_VERTICES=2000000,finite=Number.isFinite;
function validate(scene,opt={}){
 const errors=[],warnings=[],ids=new Set();if(scene?.schema!=='trozal-scene-v2'||scene.version!==2)errors.push('Scene v2 schema/version mismatch');
 const objects=scene?.objects;if(!Array.isArray(objects)||objects.length>MAX_OBJECTS)return{valid:false,errors:errors.concat('Object list missing or exceeds budget'),warnings,stats:{objects:0,vertices:0}};
 let vertices=0,triangles=0;
 objects.forEach((o,i)=>{const at='objects['+i+']';if(!o||typeof o!=='object'){errors.push(at+' invalid');return;}if(typeof o.id!=='string'||!o.id||ids.has(o.id))errors.push(at+' missing/duplicate id');else ids.add(o.id);
 for(const k of ['x','y','z','rx','ry','rz','sx','sy','sz'])if(o[k]!==undefined&&!finite(o[k]))errors.push(at+'.'+k+' must be finite');
 const m=o.meshData;if(!m){warnings.push(at+' has no editable meshData');return;}const p=m.positions,n=m.normals,ix=m.indices;
 if(!Array.isArray(p)||p.length%3||p.some(v=>!finite(v)))errors.push(at+' positions invalid');
 else vertices+=p.length/3;
 if(!Array.isArray(n)||n.length!==p?.length||n.some(v=>!finite(v)))errors.push(at+' normals invalid or not aligned with positions');
 if(!Array.isArray(ix)||ix.length%3||ix.some(v=>!Number.isInteger(v)||v<0||v>=(p?.length||0)/3))errors.push(at+' triangle indices invalid');
 else triangles+=ix.length/3;
 });
 if(vertices>MAX_VERTICES)errors.push('Total vertex budget exceeded');
 if(opt.requireGeometry&&objects.some(o=>!o.meshData))errors.push('Every object must have editable geometry');
 return{valid:errors.length===0,errors,warnings,stats:{objects:objects.length,vertices,triangles},limits:{maxObjects:MAX_OBJECTS,maxVertices:MAX_VERTICES}};
}
function preflight(scene,settings={}){const result=validate(scene,{requireGeometry:true});const fps=Number(settings.fps||scene?.settings?.fps||30),duration=Number(settings.duration||scene?.settings?.duration||1),width=Number(settings.width||1920),height=Number(settings.height||1080);if(!Number.isInteger(fps)||fps<1||fps>120)result.errors.push('FPS must be integer 1–120');if(!finite(duration)||duration<=0||duration>3600)result.errors.push('Duration must be 0–3600 seconds');if(!Number.isInteger(width)||!Number.isInteger(height)||width<16||height<16||width>8192||height>8192)result.errors.push('Export dimensions must be integer 16–8192');result.valid=result.errors.length===0;return{...result,export:{fps,duration,width,height,frames:Math.ceil(fps*duration),estimatedRawRGBABytes:Math.ceil(fps*duration)*width*height*4}};}
return Object.freeze({version:1,validate,preflight,limits:{maxObjects:MAX_OBJECTS,maxVertices:MAX_VERTICES}});
});