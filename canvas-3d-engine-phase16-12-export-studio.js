/* Engine Phase 16.12 — Canvas 3D export planning and cancellable render sessions. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE16_12=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const FORMATS=new Set(['mp4','prores4444','pngseq']);
const PRESETS={720:{width:1280,height:720},1080:{width:1920,height:1080},1440:{width:2560,height:1440},2160:{width:3840,height:2160}};
function finite(value,name){const n=Number(value);if(!Number.isFinite(n))throw new Error(name+' must be finite');return n;}
function normalizeConfig(input={}){
 const format=String(input.format||'mp4');if(!FORMATS.has(format))throw new Error('Unsupported export format: '+format);
 const width=Math.round(finite(input.width??1920,'width')),height=Math.round(finite(input.height??1080,'height')),fps=finite(input.fps??30,'fps');
 const startFrame=Math.round(finite(input.startFrame??0,'startFrame')),endFrame=Math.round(finite(input.endFrame??Math.max(0,Math.round(finite(input.duration??8,'duration')*fps)-1),'endFrame'));
 if(width<16||height<16||width>8192||height>8192)throw new Error('Export dimensions must be between 16 and 8192 pixels');
 if(fps<1||fps>120)throw new Error('FPS must be between 1 and 120');
 if(startFrame<0||endFrame<startFrame)throw new Error('Frame range is invalid');
 if(endFrame-startFrame+1>36000)throw new Error('Export is limited to 36,000 frames per job');
 return {format,width,height,fps,startFrame,endFrame,frameCount:endFrame-startFrame+1,duration:(endFrame-startFrame+1)/fps,alpha:input.alpha===true,bitrate:Math.round(finite(input.bitrate??8000000,'bitrate')),preset:String(input.preset||'veryfast')};
}
function createExportPlan(input){const config=normalizeConfig(input),frames=Array.from({length:config.frameCount},(_,i)=>({index:i,sourceFrame:config.startFrame+i,time:config.startFrame/config.fps+i/config.fps,filename:'frame_'+String(i).padStart(6,'0')+'.png'}));return {config,frames,estimatedSeconds:config.frameCount/config.fps};}
function createSession(){
 let cancelled=false,paused=false,settlers=[];
 return {cancel(){cancelled=true;paused=false;settlers.splice(0).forEach(fn=>fn());},pause(){paused=true;},resume(){paused=false;settlers.splice(0).forEach(fn=>fn());},get cancelled(){return cancelled;},get paused(){return paused;},async checkpoint(){if(cancelled)throw new Error('Export cancelled');while(paused&&!cancelled)await new Promise(resolve=>settlers.push(resolve));if(cancelled)throw new Error('Export cancelled');}};
}
return {version:'16.12.0',formats:[...FORMATS],presets:PRESETS,normalizeConfig,createExportPlan,createSession};
});
