/* TROZAL MOTION · Canvas 3D Stage 7K local video-to-motion UI */
(() => {
 'use strict';
 if(window.__TROZAL_CANVAS3D_MOTION_GRAPH_UI__)return;
 window.__TROZAL_CANVAS3D_MOTION_GRAPH_UI__=true;
 const $=id=>document.getElementById(id);
 const waitEvent=(target,name)=>new Promise((resolve,reject)=>{const done=()=>{cleanup();resolve();},fail=()=>{cleanup();reject(new Error('Video decode failed.'));},cleanup=()=>{target.removeEventListener(name,done);target.removeEventListener('error',fail);};target.addEventListener(name,done,{once:true});target.addEventListener('error',fail,{once:true});});
 function mount(){
  const host=$('trozal3DLeft');if(!host||$('trozal3DMotionGraphPanel')||!window.TROZAL_CANVAS3D_MOTION_GRAPH)return;
  const panel=document.createElement('section');panel.id='trozal3DMotionGraphPanel';
  panel.innerHTML='<h4>UNIVERSAL MOTION GRAPH · 7K</h4><label>Video reference (MP4, WebM, MOV where supported)<input id="trozal3DMotionVideo" type="file" accept="video/mp4,video/webm,video/quicktime"></label><div id="trozal3DMotionVideoInfo" role="status">Local analysis only · video is not uploaded.</div><div class="t7k-grid"><label>Motion intensity <input id="trozal3DMotionIntensity" type="range" min="0" max="2.5" step=".05" value="1"></label><label>Start time (s) <input id="trozal3DMotionStart" type="number" min="0" max="120" step=".1" value="0"></label></div><label class="t7k-check"><input id="trozal3DMotionReplace" type="checkbox"> Replace existing transform keyframes</label><button type="button" id="trozal3DMotionAnalyze" class="primary" style="width:100%">Analyze Video Motion</button><button type="button" id="trozal3DMotionApply" style="width:100%" disabled>Apply Motion to Selected Object</button><p id="trozal3DMotionStatus" role="status">Extracts coarse 2D frame-difference motion and converts it into editable Scene 3D keyframes. This is not AI pose tracking or full body mocap.</p>';
  const style=document.createElement('style');style.id='trozal3DMotionGraphStyles';style.textContent='#trozal3DMotionGraphPanel{margin:10px 0;padding:10px;border:1px solid #347e9c;border-radius:9px;background:linear-gradient(145deg,#102d3b,#14243b);color:#e5f7ff}#trozal3DMotionGraphPanel h4{margin:0 0 9px;color:#8fe1ff;font-size:10px;letter-spacing:.07em}#trozal3DMotionGraphPanel label{display:block;margin:8px 0;color:#c7e9f4;font-size:10px}#trozal3DMotionGraphPanel input{display:block;width:100%;box-sizing:border-box;margin-top:4px}#trozal3DMotionGraphPanel input[type=checkbox]{width:auto;display:inline-block;margin:0 5px 0 0}#trozal3DMotionGraphPanel .t7k-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}#trozal3DMotionGraphPanel button{margin-top:7px;padding:8px;border:1px solid #65b6d2;border-radius:6px;background:#18506a;color:#fff;cursor:pointer;font:inherit;font-weight:700}#trozal3DMotionGraphPanel button:disabled{opacity:.45;cursor:not-allowed}#trozal3DMotionGraphPanel p,#trozal3DMotionVideoInfo{font-size:9px;color:#a9c9d8;line-height:1.5;overflow-wrap:anywhere}#trozal3DMotionGraphPanel .t7k-check{display:flex;align-items:center;gap:4px}';
  document.head.appendChild(style);host.insertBefore(panel,host.firstChild);
  let graph=null,videoUrl=null;
  const fileInput=$('trozal3DMotionVideo'),info=$('trozal3DMotionVideoInfo'),status=$('trozal3DMotionStatus'),analyze=$('trozal3DMotionAnalyze'),apply=$('trozal3DMotionApply');
  fileInput.addEventListener('change',()=>{graph=null;apply.disabled=true;if(videoUrl)URL.revokeObjectURL(videoUrl);const file=fileInput.files&&fileInput.files[0];if(!file){info.textContent='No video selected.';return;}if(!/^video\/(mp4|webm|quicktime)$/.test(file.type)){info.textContent='Unsupported video format.';fileInput.value='';return;}if(file.size>150*1024*1024){info.textContent='Video limit is 150 MB.';fileInput.value='';return;}videoUrl=URL.createObjectURL(file);info.textContent=file.name+' · '+(file.size/1048576).toFixed(1)+' MB · local only.';});
  async function analyzeVideo(){
   const file=fileInput.files&&fileInput.files[0];if(!file||!videoUrl)throw new Error('Choose a local video first.');
   const video=document.createElement('video');video.muted=true;video.playsInline=true;video.preload='auto';video.src=videoUrl;
   try{
    await new Promise((resolve,reject)=>{video.addEventListener('loadedmetadata',resolve,{once:true});video.addEventListener('error',()=>reject(new Error('Browser cannot decode this video format.')),{once:true});video.load();});
    const duration=Math.min(20,Number(video.duration));if(!Number.isFinite(duration)||duration<.25)throw new Error('Video must be at least 0.25 seconds long.');
    const fps=6,count=Math.max(2,Math.min(120,Math.floor(duration*fps)+1)),canvas=document.createElement('canvas');canvas.width=80;canvas.height=45;const ctx=canvas.getContext('2d',{willReadFrequently:true});let previous=null;const samples=[];
    for(let i=0;i<count;i++){
     const t=Math.min(duration-.001,(duration*(i/(count-1))));if(i>0){const seeked=waitEvent(video,'seeked');video.currentTime=t;await seeked;}else if(video.readyState<2)await waitEvent(video,'loadeddata');
     ctx.drawImage(video,0,0,canvas.width,canvas.height);const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data,gray=new Uint8Array(canvas.width*canvas.height);
     for(let p=0,j=0;p<rgba.length;p+=4,j++)gray[j]=Math.round(.2126*rgba[p]+.7152*rgba[p+1]+.0722*rgba[p+2]);
     if(!previous){samples.push({time:t,x:0,y:0,energy:0});previous=gray;continue;}
     let total=0,wx=0,wy=0;for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){const index=y*canvas.width+x,d=Math.abs(gray[index]-previous[index]);if(d>10){total+=d;wx+=x*d;wy+=y*d;}}
     const energy=Math.min(1,total/(canvas.width*canvas.height*255*.22)),cx=total?wx/total:canvas.width/2,cy=total?wy/total:canvas.height/2;
     samples.push({time:t,x:(cx/(canvas.width-1))*2-1,y:1-(cy/(canvas.height-1))*2,energy});previous=gray;
     status.textContent='Sampling frames · '+(i+1)+' / '+count;
    }
    graph=window.TROZAL_CANVAS3D_MOTION_GRAPH.createGraphFromSamples(samples,{duration,source:'local-video-frame-difference',name:file.name.replace(/\.[^.]+$/,' Motion').slice(0,80)});
    const check=window.TROZAL_CANVAS3D_MOTION_GRAPH.validateGraph(graph);if(!check.valid)throw new Error(check.errors.join(' '));
    apply.disabled=false;info.textContent='Motion graph ready · '+samples.length+' samples · '+duration.toFixed(2)+' s · '+Math.round(graph.metadata.meanMotion*100)+'% mean frame-change energy.';status.textContent='Graph built with 2 transform tracks and '+graph.transitions.length+' loop transition(s). Select a Scene object, then apply.';
   }finally{video.pause();video.removeAttribute('src');video.load();}
  }
  analyze.addEventListener('click',async()=>{analyze.disabled=true;apply.disabled=true;graph=null;try{await analyzeVideo();}catch(error){status.textContent='Analysis failed · '+(error?.message||String(error));}finally{analyze.disabled=false;}});
  apply.addEventListener('click',()=>{
   try{if(!graph)throw new Error('Analyze a video before applying.');const studio=window.TROZAL_CANVAS_3D;if(!studio)throw new Error('Canvas 3D Studio is not ready.');const project=studio.getProject();const object=project.objects.find(o=>o.id===project.selected);if(!object)throw new Error('Select a target object in the Scene object list first.');const result=window.TROZAL_CANVAS3D_MOTION_GRAPH.applyGraphToObject(object,graph,{startTime:Number($('trozal3DMotionStart').value)||0,intensity:Number($('trozal3DMotionIntensity').value)||0,replace:$('trozal3DMotionReplace').checked});studio.applyProject(project);status.textContent='Applied to '+object.name+' · '+result.added+' editable keyframes · '+result.total+' total · range '+result.range.start.toFixed(2)+'–'+result.range.end.toFixed(2)+' s.';}catch(error){status.textContent='Apply failed · '+(error?.message||String(error));}
  });
 }
 const observer=new MutationObserver(mount);observer.observe(document.documentElement,{childList:true,subtree:true});mount();
})();

/* Stage 7L loader: keep physics kernel and panel modular. */
(()=>{if(document.querySelector('script[data-trozal-physics-7l]'))return;const s=document.createElement('script');s.src='./canvas-3d-physics-stage7l.js';s.dataset.trozalPhysics7l='1';document.head.appendChild(s);})();
