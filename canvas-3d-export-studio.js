/* TROZAL MOTION · Engine Phase 16.12 Export Studio + TC3D Stage 17 export contract UI. */
(() => {
'use strict';
if(window.__TROZAL_EXPORT_STUDIO__)return;window.__TROZAL_EXPORT_STUDIO__=true;
const $=id=>document.getElementById(id),sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const STYLE='margin-bottom:10px;border:1px solid #c58a3b;background:linear-gradient(150deg,#39250f,#171b2a);box-shadow:inset 0 0 0 1px #f3b45a22';
let session=null,ffmpeg=null,ffmpegLoading=null,renderStartedAt=0;
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function status(message){const el=$('trozal3DExportStatus');if(el)el.textContent=message;}
function progress(done,total){const bar=$('trozal3DExportProgress');if(bar)bar.value=total?done/total*100:0;const label=$('trozal3DExportProgressText');if(label){const elapsed=renderStartedAt?Math.max(.001,(performance.now()-renderStartedAt)/1000):0,rate=elapsed?done/elapsed:0,eta=rate>0?(total-done)/rate:0,clock=seconds=>{const n=Math.max(0,Math.ceil(seconds));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');};label.textContent=total?Math.round(done/total*100)+'% · '+done+'/'+total+' · '+rate.toFixed(1)+' fps · ETA '+clock(eta):'0%';}}
function panelMarkup(){return '<section id="trozal3DExportStudio" class="trozal3d-panel wide" style="'+STYLE+'"><h3 style="color:#ffd18a">ENGINE 16.12 · CANVAS 3D EXPORT STUDIO</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:7px"><label>Format<select id="trozal3DExportFormat"><option value="mp4">MP4 · H.264</option><option value="prores4444">ProRes 4444 · Alpha</option><option value="pngseq">PNG Sequence · ZIP</option></select></label><label>Resolution<select id="trozal3DExportResolution"><option value="1280x720">720p</option><option value="1920x1080" selected>1080p</option><option value="2560x1440">1440p</option><option value="3840x2160">4K UHD</option><option value="custom">Custom</option></select></label><label>Width<input id="trozal3DExportWidth" type="number" min="16" max="8192" value="1920"></label><label>Height<input id="trozal3DExportHeight" type="number" min="16" max="8192" value="1080"></label><label>FPS<select id="trozal3DExportFps"><option>24</option><option selected>30</option><option>60</option></select></label><label>Bitrate MP4<select id="trozal3DExportBitrate"><option value="5000000">5 Mbps</option><option value="8000000" selected>8 Mbps</option><option value="16000000">16 Mbps</option><option value="32000000">32 Mbps</option></select></label><label>Start Frame<input id="trozal3DExportStart" type="number" min="0" value="0"></label><label>End Frame<input id="trozal3DExportEnd" type="number" min="0" value="239"></label></div><label style="display:flex;grid-template-columns:auto 1fr;align-items:center;gap:7px"><input id="trozal3DExportAlpha" type="checkbox" style="width:auto"> Transparent background (ProRes / PNG alpha)</label><div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"><button id="trozal3DExportStartBtn" class="primary" type="button" style="background:linear-gradient(135deg,#e9a744,#ffe0a3);border-color:#ffcf80;color:#281706;font-weight:900">Export Video / Frames</button><button id="trozal3DExportPause" type="button" disabled>Pause</button><button id="trozal3DExportCancel" type="button" disabled>Cancel</button></div><progress id="trozal3DExportProgress" max="100" value="0" style="width:100%;height:9px;accent-color:#f2b653"></progress><div id="trozal3DExportProgressText" style="font-size:10px;color:#f7d49b">0%</div><div id="trozal3DExportStatus" role="status" style="font-size:10px;color:#f4d6aa;margin-top:6px">Siap · render memakai timeline dan kamera aktif Canvas 3D.</div></section>';}
function tc3dMarkup(){return '<section id="trozal3DTC3DStage17Panel" class="trozal3d-panel wide" style="margin-bottom:10px;border:1px solid #9878e8;background:linear-gradient(150deg,#251a48,#111c31)"><h3 style="color:#cbb8ff">TC3D STAGE 17 · EXPORT MANIFEST</h3><p style="color:#b9aedb;font-size:10px;margin:0 0 8px">Kontrak frame, kamera, scene, resolusi, FPS, codec dan alpha untuk interoperabilitas render.</p><button id="trozal3DTC3DStage17Export" type="button">Export TC3D Export Manifest</button><span id="trozal3DTC3DStage17Status" role="status" style="display:block;color:#cbb8ff;font-size:10px;margin-top:7px">Manifest 1.7.0 · menunggu scene</span></section>';}
function mount(){
 const overlay=$('trozalCanvas3DOverlay'),left=$('trozal3DLeft'),right=$('trozal3DRight');
 if(!overlay||!left||!right)return;
 if(!$('trozal3DExportStudio'))right.insertAdjacentHTML('afterbegin',panelMarkup());
 if(!$('trozal3DTC3DStage17Panel'))left.insertAdjacentHTML('afterbegin',tc3dMarkup());
 wire();
}
function wire(){
 const resolution=$('trozal3DExportResolution');if(!resolution||resolution.dataset.wired)return;resolution.dataset.wired='1';
 resolution.addEventListener('change',()=>{const v=resolution.value;if(v!=='custom'){const [w,h]=v.split('x').map(Number);$('trozal3DExportWidth').value=w;$('trozal3DExportHeight').value=h;}});
 $('trozal3DExportFps').addEventListener('change',updateEndFrame);
 $('trozal3DExportStart').addEventListener('change',updateEndFrame);
 $('trozal3DExportStartBtn').addEventListener('click',runExport);
 $('trozal3DExportCancel').addEventListener('click',()=>{if(session)session.cancel();if(ffmpeg){try{ffmpeg.terminate();}catch(_){}if(ffmpeg.__trozalUrls)ffmpeg.__trozalUrls.forEach(url=>URL.revokeObjectURL(url));}ffmpeg=null;ffmpegLoading=null;status('Export dibatalkan.');});
 $('trozal3DExportPause').addEventListener('click',()=>{if(!session)return;const b=$('trozal3DExportPause');if(session.paused){session.resume();b.textContent='Pause';status('Render dilanjutkan.');}else{session.pause();b.textContent='Resume';status('Render dijeda.');}});
 $('trozal3DTC3DStage17Export').addEventListener('click',exportManifest);
}
function updateEndFrame(){const fps=Number($('trozal3DExportFps').value)||30,project=window.TROZAL_CANVAS_3D?.getProject?.()||{},duration=Number(project.duration)||8;$('trozal3DExportEnd').value=Math.max(Number($('trozal3DExportStart').value)||0,Math.ceil(duration*fps)-1);}
function readConfig(){const E=window.TROZAL_ENGINE_PHASE16_12;if(!E)throw Error('Engine Phase 16.12 belum dimuat');return E.normalizeConfig({format:$('trozal3DExportFormat').value,width:$('trozal3DExportWidth').value,height:$('trozal3DExportHeight').value,fps:$('trozal3DExportFps').value,startFrame:$('trozal3DExportStart').value,endFrame:$('trozal3DExportEnd').value,alpha:$('trozal3DExportAlpha').checked,bitrate:$('trozal3DExportBitrate').value});}
async function loadFFmpeg(){
 if(ffmpeg)return ffmpeg;if(ffmpegLoading)return ffmpegLoading;
 ffmpegLoading=(async()=>{const root=new URL('./vendor/ffmpeg/',document.baseURI),{FFmpeg}=await import(new URL('index.js',root).href);const engine=new FFmpeg();engine.on('log',({message})=>{if(message&&/error|failed/i.test(message))status(String(message).slice(-180));});const fetchBlob=async(url,type)=>{const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw Error('Asset FFmpeg HTTP '+response.status+': '+url);return URL.createObjectURL(new Blob([await response.arrayBuffer()],{type}));};const core=await fetchBlob(new URL('../prores-core/ffmpeg-core.js',root),'text/javascript'),wasm=await fetchBlob(new URL('../prores-core/ffmpeg-core.wasm',root),'application/wasm');engine.__trozalUrls=[core,wasm];await engine.load({classWorkerURL:new URL('worker.js',root).href,coreURL:core,wasmURL:wasm});ffmpeg=engine;return engine;})().catch(error=>{ffmpegLoading=null;throw error;});
 return ffmpegLoading;
}
async function loadJSZip(){if(window.JSZip)return window.JSZip;await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='./vendor/jszip.min.js';s.onload=resolve;s.onerror=()=>reject(Error('JSZip vendor tidak dapat dimuat'));document.head.appendChild(s);});if(!window.JSZip)throw Error('JSZip tidak tersedia');return window.JSZip;}
async function exportManifest(){
 try{const api=window.TROZAL_TC3D_STAGE17,runtime=window.TROZAL_CANVAS_3D;if(!api||!runtime)throw Error('TC3D Stage 17 atau Canvas 3D runtime belum siap');const config=readConfig(),manifest=api.createManifest(runtime.getProject(),config),result=api.validateManifest(manifest);if(!result.valid)throw Error(result.errors.join('; '));download(new Blob([api.serializeManifest(manifest)],{type:'application/json'}),'trozal-canvas3d-export-manifest-1.7.0.json');$('trozal3DTC3DStage17Status').textContent='Manifest 1.7.0 berhasil dibuat · '+config.width+'×'+config.height+' · '+config.fps+' FPS · '+config.format;}catch(error){$('trozal3DTC3DStage17Status').textContent='Manifest gagal: '+error.message;}
}
async function runExport(){
 if(session)return;
 let config,plan,runtime,originalRenderer=null;
 try{config=readConfig();plan=window.TROZAL_ENGINE_PHASE16_12.createExportPlan(config);runtime=window.TROZAL_CANVAS_3D;originalRenderer=runtime?.status?.renderer||null;if(!runtime?.renderFrame)throw Error('Renderer belum menyediakan frame capture');if(config.format!=='pngseq')await loadFFmpeg();}catch(error){status('Preflight gagal: '+error.message);return;}
 session=window.TROZAL_ENGINE_PHASE16_12.createSession();const active=session;renderStartedAt=performance.now();
 const buttons=['trozal3DExportStartBtn','trozal3DExportPause','trozal3DExportCancel'];buttons.forEach(id=>$(id).disabled=id==='trozal3DExportStartBtn'?true:false);$('trozal3DExportPause').disabled=false;$('trozal3DExportCancel').disabled=false;progress(0,plan.frames.length);
 let zip=null,files=[],mounted=false;
 try{
  if(config.format==='pngseq'){const JSZip=await loadJSZip();zip=new JSZip();}
  else{files=[];}
  for(let i=0;i<plan.frames.length;i++){
   await active.checkpoint();const frame=plan.frames[i],blob=await runtime.renderFrame(frame.time,config.width,config.height,{alpha:config.alpha});
   if(!(blob instanceof Blob)||blob.size<32)throw Error('Frame '+frame.sourceFrame+' gagal dirender');
   if(zip)zip.file(frame.filename,blob);
   else{files.push(new File([blob],frame.filename,{type:'image/png'}));}
   progress(i+1,plan.frames.length);status('Rendering frame '+(i+1)+'/'+plan.frames.length+' · '+frame.time.toFixed(2)+'s');await sleep(0);
  }
  await active.checkpoint();
  const manifest=window.TROZAL_TC3D_STAGE17.createManifest(runtime.getProject(),config);
  if(zip){zip.file('trozal-export-manifest.json',JSON.stringify(manifest,null,2));const blob=await zip.generateAsync({type:'blob',compression:'STORE'});download(blob,'TROZAL_CANVAS3D_PNG_Sequence.zip');}
  else{
   await ffmpeg.createDir('/trozal_export').catch(()=>{});const mountedResult=await ffmpeg.mount('WORKERFS',{files},'/trozal_export');if(!mountedResult)throw Error('FFmpeg WORKERFS frame mount failed');mounted=true;
   const args=['-hide_banner','-y','-framerate',String(config.fps),'-start_number','0','-i','/trozal_export/frame_%06d.png','-frames:v',String(config.frameCount),'-r',String(config.fps),'-an'];
   if(config.format==='mp4')args.push('-c:v','libx264','-preset',config.preset,'-pix_fmt','yuv420p','-b:v',String(config.bitrate),'-maxrate',String(Math.round(config.bitrate*1.1)),'-bufsize',String(config.bitrate*2),'-movflags','+faststart','trozal-canvas3d.mp4');
   else args.push('-c:v','prores_ks','-profile:v','4','-pix_fmt',config.alpha?'yuva444p10le':'yuv444p10le','-alpha_bits',config.alpha?'16':'0','-vendor','apl0','trozal-canvas3d-prores.mov');
   status('Encoding '+config.format.toUpperCase()+' · '+config.frameCount+' frames');const code=await ffmpeg.exec(args,600000);if(code!==0)throw Error('FFmpeg encode exit '+code);const output=await ffmpeg.readFile(config.format==='mp4'?'trozal-canvas3d.mp4':'trozal-canvas3d-prores.mov');const ext=config.format==='mp4'?'mp4':'mov',mime=config.format==='mp4'?'video/mp4':'video/quicktime';download(new Blob([output],{type:mime}),'TROZAL_CANVAS3D.'+ext);
  }
  status('Selesai · '+config.format.toUpperCase()+' · '+config.width+'×'+config.height+' · '+config.fps+' FPS · '+config.frameCount+' frames');
 }catch(error){status(active.cancelled?'Export dibatalkan.':'Export gagal: '+error.message);}
 finally{
  if(ffmpeg&&mounted){try{await ffmpeg.unmount('/trozal_export');}catch(_){}}files=[];
  if(originalRenderer&&runtime?.setRenderer&&runtime.status?.renderer!==originalRenderer){try{await runtime.setRenderer(originalRenderer);}catch(_){}}
  session=null;$('trozal3DExportStartBtn').disabled=false;$('trozal3DExportPause').disabled=true;$('trozal3DExportCancel').disabled=true;$('trozal3DExportPause').textContent='Pause';
  if(ffmpeg?.__trozalUrls){ffmpeg.__trozalUrls.forEach(url=>URL.revokeObjectURL(url));ffmpeg.__trozalUrls=[];}
 }
}
const observer=new MutationObserver(()=>{if($('trozalCanvas3DOverlay'))mount();});observer.observe(document.documentElement,{childList:true,subtree:true});
window.addEventListener('DOMContentLoaded',mount);
})();
