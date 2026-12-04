/* TC3D Stage 17 — portable export manifest, frame contract and render metadata. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_TC3D_STAGE17=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const FORMATS=new Set(['mp4','prores4444','pngseq']);
const clone=value=>JSON.parse(JSON.stringify(value));
function finite(v,n){const x=Number(v);if(!Number.isFinite(x))throw new Error(n+' must be finite');return x;}
function createManifest(project,settings={}){
 if(!project||typeof project!=='object')throw new Error('TC3D Stage 17 requires a scene project');
 const fps=finite(settings.fps??project.fps??30,'fps'),width=Math.round(finite(settings.width??1920,'width')),height=Math.round(finite(settings.height??1080,'height'));
 const startFrame=Math.round(finite(settings.startFrame??0,'startFrame')),endFrame=Math.round(finite(settings.endFrame??Math.max(0,Math.round((project.duration||8)*fps)-1),'endFrame'));
 const format=String(settings.format||'mp4');if(!FORMATS.has(format))throw new Error('Unsupported export format');
 if(fps<1||fps>120||width<16||height<16||width>8192||height>8192||startFrame<0||endFrame<startFrame)throw new Error('Invalid TC3D export frame contract');
 const scene=clone(project);
 return {format:'TROZAL-TC3D-EXPORT',version:'1.7.0',createdAt:settings.createdAt||new Date().toISOString(),coordinateSystem:{handedness:'right',upAxis:'Y',unit:'meter'},export:{format,width,height,fps,startFrame,endFrame,frameCount:endFrame-startFrame+1,duration:(endFrame-startFrame+1)/fps,alpha:settings.alpha===true,videoCodec:format==='mp4'?'libx264':format==='prores4444'?'prores_ks':null,proresProfile:format==='prores4444'?4:null,pixelFormat:format==='prores4444'?'yuva444p10le':format==='mp4'?'yuv420p':'rgba8'},scene};
}
function validateManifest(value){
 const errors=[];if(!value||value.format!=='TROZAL-TC3D-EXPORT')errors.push('Invalid export manifest format');
 if(value?.version!=='1.7.0')errors.push('Unsupported export manifest version');
 const e=value?.export||{};if(!FORMATS.has(e.format))errors.push('Unsupported export format');
 for(const key of ['width','height','fps','frameCount'])if(!Number.isFinite(Number(e[key]))||Number(e[key])<=0)errors.push('Invalid export '+key);
 if(Number(e.endFrame)<Number(e.startFrame))errors.push('Invalid frame range');
 if(!value?.scene||typeof value.scene!=='object')errors.push('Scene snapshot is missing');
 return {valid:errors.length===0,errors};
}
function serializeManifest(value){const result=validateManifest(value);if(!result.valid)throw new Error(result.errors.join('; '));return JSON.stringify(value,null,2);}
return {version:'1.7.0',createManifest,validateManifest,serializeManifest};
});
