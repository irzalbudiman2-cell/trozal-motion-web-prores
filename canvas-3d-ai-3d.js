/* TROZAL MOTION · Stage 7J Prompt-to-3D / Image-guided procedural orchestration.
 * Local-only deterministic intent parsing and reference-image analysis; no upload/network.
 * Image analysis guides procedural assets; it is not photogrammetric mesh reconstruction.
 */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_CANVAS3D_AI_3D=api;})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
 'use strict';
 const FAMILIES=[
  {id:'dragon',keys:['dragon','naga','wyvern','drake','serpent bersayap'],organic:true},
  {id:'fire-goat',keys:['fire goat','kambing api','goat'],organic:true},
  {id:'robot',keys:['robot','mecha','android','cyborg','droid']},
  {id:'vehicle',keys:['vehicle','car','mobil','truck','motorcycle','motor','spaceship','pesawat','aircraft','kendaraan']},
  {id:'architecture',keys:['architecture','building','house','rumah','tower','gedung','castle','istana']},
  {id:'furniture',keys:['furniture','chair','kursi','table','meja','sofa']},
  {id:'product',keys:['product','device','phone','smartphone','kamera','camera','gadget','speaker','laptop','produk']},
  {id:'character',keys:['character','human','person','manusia','warrior','knight','soldier','astronaut','personaje']},
  {id:'prop',keys:['prop','object','rock','stone','tree','weapon','crystal','batu','pohon','objek']}
 ];
 const COLORS={red:'#d94b45',merah:'#d94b45',blue:'#397fd5',biru:'#397fd5',green:'#45a66b',hijau:'#45a66b',gold:'#d5a33d',emas:'#d5a33d',black:'#202832',hitam:'#202832',white:'#e7edf2',putih:'#e7edf2',purple:'#8b62c7',ungu:'#8b62c7'};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(Number(v))?Number(v):a));
 function analyzePrompt(prompt){
  const text=String(prompt||'').trim(),lower=text.toLowerCase();
  if(!text)throw new Error('Enter a description first.');
  let family=FAMILIES.find(f=>f.keys.some(k=>lower.includes(k)));
  if(!family)family=FAMILIES.find(f=>f.id==='prop');
  const colorKey=Object.keys(COLORS).find(k=>new RegExp('(^|[^a-z])'+k+'([^a-z]|$)','i').test(lower));
  const scaleMatch=lower.match(/(?:scale|size|ukuran)\\s*[:=]?\\s*(\\d+(?:\\.\\d+)?)/i);
  const scale=clamp(scaleMatch?Number(scaleMatch[1]):(/giant|massive|raksasa|besar/.test(lower)?1.65:1),.25,4);
  const quality=/ultra|high detail|detail tinggi|cinematic|cinematic quality/.test(lower)?'high':/low poly|low detail|sederhana/.test(lower)?'low':'medium';
  const motion=/fly|flying|terbang|flight/.test(lower)?'flight':/walk|walking|berjalan|jalan/.test(lower)?'walk':/attack|roar|serang|menyerang|lunge/.test(lower)?'attack':'idle';
  const tags=[];
  if(/cinematic|film|movie|dramatic/.test(lower))tags.push('cinematic');
  if(/realistic|realistis|photoreal/.test(lower))tags.push('realistic-intent');
  if(/metal|metallic|logam/.test(lower))tags.push('metallic-intent');
  return {family:family.id,organic:!!family.organic,scale,quality,motion,color:colorKey?COLORS[colorKey]:null,tags,sourceText:text};
 }
 function analyzeImageData(data,width,height){
  if(!data||!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1)throw new Error('Image pixels are unavailable.');
  const pixels=data.data||data;if(!pixels||pixels.length<4)throw new Error('Image pixel buffer is invalid.');
  let r=0,g=0,b=0,count=0,opaque=0,edge=0,prev=null;
  const step=Math.max(4,Math.floor(pixels.length/4096/4)*4);
  for(let i=0;i+3<pixels.length;i+=step){const a=pixels[i+3];if(a>16){r+=pixels[i];g+=pixels[i+1];b+=pixels[i+2];opaque++;}if(prev!==null)edge+=Math.abs((pixels[i]+pixels[i+1]+pixels[i+2])-(prev[0]+prev[1]+prev[2]));prev=[pixels[i],pixels[i+1],pixels[i+2]];count++;}
  if(!opaque)throw new Error('Image has no visible pixels.');
  const hex=v=>Math.round(v).toString(16).padStart(2,'0');
  const averageColor='#'+hex(r/opaque)+hex(g/opaque)+hex(b/opaque);
  return {width,height,aspectRatio:Number((width/height).toFixed(4)),averageColor,opaqueRatio:Number((opaque/count).toFixed(3)),edgeActivity:Number((edge/Math.max(1,count-1)/765).toFixed(3)),analysis:'visual-reference-only'};
 }
 function build(input,apis){
  const intent=analyzePrompt(input&&input.prompt),ref=input&&input.imageAnalysis;
  if(ref&&ref.averageColor&&!intent.color)intent.color=ref.averageColor;
  const procedural=apis&&apis.procedural,organic=apis&&apis.organic;
  let objects=[],label='';
  if(intent.organic){
   if(!organic||typeof organic.generate!=='function')throw new Error('Organic Creature Builder is not loaded.');
   const result=organic.generate(intent.family,intent.quality,intent.motion);
   objects=result.objects;label=intent.family==='dragon'?'Dragon':'Fire Goat';
  }else{
   if(!procedural||typeof procedural.generate!=='function')throw new Error('Universal Procedural Asset Builder is not loaded.');
   const result=procedural.generate(intent.family,{idPrefix:'ai3d-'+Date.now().toString(36),scale:intent.scale,color:intent.color||undefined});
   objects=result.objects;label=result.label;
  }
  return {version:1,intent,imageAnalysis:ref||null,label,objects,partCount:objects.length,metadata:{stage:'7J',method:'prompt-and-image-guided-procedural',imageIsReference:true,sceneFormat:'TROZAL CANVAS 3D Scene v2'}};
 }
 return Object.freeze({version:1,analyzePrompt,analyzeImageData,build,families:FAMILIES.map(f=>({id:f.id,organic:!!f.organic}))});
});
