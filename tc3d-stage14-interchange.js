/* TC3D Stage 14 — versioned, validated interchange envelope and Canvas 3D bridge. */
(function(root,factory){const api=factory(root);if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_TC3D_STAGE14=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const FORMAT='TC3D',SCHEMA='1.4.0',MAX_OBJECTS=100000,MAX_BYTES=64*1024*1024;
const clone=x=>JSON.parse(JSON.stringify(x));
function stable(value){if(Array.isArray(value))return'['+value.map(stable).join(',')+']';if(value&&typeof value==='object')return'{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+stable(value[k])).join(',')+'}';return JSON.stringify(value);}
function finiteArray(v,label){if(!Array.isArray(v))throw Error(label+' must be an array');v.forEach(n=>{if(!Number.isFinite(Number(n)))throw Error(label+' contains non-finite values');});}
function validate(doc){
 if(!doc||typeof doc!=='object'||doc.format!==FORMAT)throw Error('Invalid TC3D document format');
 if(doc.schemaVersion!==SCHEMA)throw Error('Unsupported TC3D schema version '+String(doc.schemaVersion));
 const scene=doc.scene;if(!scene||!Array.isArray(scene.objects)||scene.objects.length>MAX_OBJECTS)throw Error('TC3D scene objects are invalid or exceed the limit');
 const ids=new Set();for(const o of scene.objects){if(!o||typeof o.id!=='string'||!o.id||ids.has(o.id))throw Error('Every TC3D object needs a unique non-empty id');ids.add(o.id);if(o.parentId!==undefined&&o.parentId!==null&&typeof o.parentId!=='string')throw Error('Invalid parent id');const t=o.transform||{};for(const k of ['position','rotation','scale'])if(t[k]!==undefined)finiteArray(t[k],'Transform '+k);}
 for(const o of scene.objects)if(o.parentId&&!ids.has(o.parentId))throw Error('Missing parent '+o.parentId);
 const map=new Map(scene.objects.map(o=>[o.id,o]));for(const o of scene.objects){let p=o.parentId,seen=new Set([o.id]);while(p){if(seen.has(p))throw Error('TC3D hierarchy cycle detected');seen.add(p);p=map.get(p)?.parentId||null;}}
 if(doc.assets!==undefined&&!Array.isArray(doc.assets))throw Error('TC3D assets must be an array');
 if(doc.animations!==undefined&&!Array.isArray(doc.animations))throw Error('TC3D animations must be an array');
 return{valid:true,schemaVersion:SCHEMA,objectCount:scene.objects.length,assetCount:(doc.assets||[]).length,animationCount:(doc.animations||[]).length};
}
function migrate(input){if(!input||typeof input!=='object')throw Error('TC3D input must be an object');if(input.format!==FORMAT)throw Error('Unsupported source format');const d=clone(input);if(!d.scene||!Array.isArray(d.scene.objects))throw Error('Legacy TC3D scene is invalid');return{format:FORMAT,schemaVersion:SCHEMA,metadata:{producer:'TROZAL MOTION',createdAt:d.metadata?.createdAt||new Date(0).toISOString(),sourceSchema:d.schemaVersion||'legacy'},scene:d.scene,assets:Array.isArray(d.assets)?d.assets:[],animations:Array.isArray(d.animations)?d.animations:[],extensions:d.extensions&&typeof d.extensions==='object'?d.extensions:{}};}
function createDocument(scene,options={}){const doc={format:FORMAT,schemaVersion:SCHEMA,metadata:{producer:'TROZAL MOTION',createdAt:options.createdAt||new Date().toISOString(),applicationVersion:options.applicationVersion||'Canvas 3D'},scene:clone(scene),assets:clone(options.assets||[]),animations:clone(options.animations||[]),extensions:clone(options.extensions||{})};validate(doc);return doc;}
function serialize(doc){validate(doc);const text=stable(doc);if(text.length>MAX_BYTES)throw Error('TC3D document exceeds size limit');return text;}
function parse(text){if(typeof text!=='string'||text.length>MAX_BYTES)throw Error('TC3D input is invalid or too large');let d;try{d=JSON.parse(text);}catch(_){throw Error('TC3D JSON is malformed');}if(d.schemaVersion!==SCHEMA)d=migrate(d);validate(d);return d;}
function exportFromCanvas(){
 const rt=root.TROZAL_CANVAS_3D,fmt=root.TROZAL_CANVAS3D;if(!rt||typeof rt.getProject!=='function'||!fmt||typeof fmt.fromProject!=='function')throw Error('Canvas 3D / TC3D conversion runtime is not ready');
 const legacy=fmt.fromProject(rt.getProject()),scene=legacy.scene||legacy,ids=new Set((scene.objects||[]).map(o=>o.id));
 const storedAssets=Array.isArray(root.TROZAL_TC3D_ASSET_REGISTRY)?root.TROZAL_TC3D_ASSET_REGISTRY:null;
 const assets=(storedAssets||legacy.assets||[]).map(a=>({...clone(a),objectIds:Array.isArray(a.objectIds)?a.objectIds.filter(id=>ids.has(id)):[] })).filter(a=>!Array.isArray(a.objectIds)||a.objectIds.length);
 const extensions=root.TROZAL_TC3D_INTERCHANGE_REGISTRY||{};
 const doc=createDocument(scene,{assets,animations:legacy.animations||[],extensions});
 const resources=root.TROZAL_TC3D_RESOURCE_REGISTRY&&root.TROZAL_TC3D_RESOURCE_REGISTRY.document;
 if(resources){doc.materials=clone(resources.materials||[]);doc.textures=clone(resources.textures||[]);}
 return doc;
}
async function importToCanvas(doc){
 const parsed=typeof doc==='string'?parse(doc):doc.schemaVersion===SCHEMA?(validate(doc),clone(doc)):migrate(doc),rt=root.TROZAL_CANVAS_3D,fmt=root.TROZAL_CANVAS3D;
 if(!rt||typeof rt.applyProjectAsync!=='function'||!fmt||typeof fmt.toProject!=='function')throw Error('Canvas 3D / TC3D import runtime is not ready');
 const project=fmt.toProject({format:FORMAT,scene:parsed.scene,assets:parsed.assets,animations:parsed.animations});
 const materials=new Map((parsed.materials||[]).map(m=>[m.id,m]));
 for(const source of parsed.scene.objects||[]){
  const material=source.materialId&&materials.get(source.materialId),target=(project.objects||[]).find(o=>String(o.id)===String(source.id));
  if(!material||!target)continue;
  const factor=material.baseColorFactor||material.baseColor||[.5,.5,.5,1];
  target.color='#'+factor.slice(0,3).map(v=>Math.round(Math.max(0,Math.min(1,Number(v)||0))*255).toString(16).padStart(2,'0')).join('');
  target.metallic=Number(material.metallicFactor??material.metallic??.2);target.roughness=Number(material.roughnessFactor??material.roughness??.5);target.materialPreset='custom';target.materialId=material.id;
 }
 await rt.applyProjectAsync(project);
 root.TROZAL_TC3D_ASSET_REGISTRY=clone(parsed.assets||[]);
 root.TROZAL_TC3D_INTERCHANGE_REGISTRY=clone(parsed.extensions||{});
 root.TROZAL_TC3D_RESOURCE_REGISTRY={materials:(parsed.materials||[]).length,textures:(parsed.textures||[]).length,document:{materials:clone(parsed.materials||[]),textures:clone(parsed.textures||[])}};
 return{valid:true,objectCount:parsed.scene.objects.length,animationCount:parsed.animations.length,assetCount:(parsed.assets||[]).length,materialCount:(parsed.materials||[]).length,textureCount:(parsed.textures||[]).length};
}
function mountUI(){const doc=root.document,host=doc&&doc.getElementById('trozal3DTC3DPanel');if(!host||doc.getElementById('trozal3DStage14Interchange'))return;const panel=doc.createElement('section');panel.id='trozal3DStage14Interchange';panel.style.cssText='margin-top:10px;padding:10px;border:1px solid #b58be8;border-radius:9px;background:linear-gradient(145deg,#30234a,#1b1730 70%,#292044);color:#f0e8ff;box-shadow:inset 0 1px #ffffff12';panel.innerHTML='<h4 style="margin:0 0 6px;color:#e2caff;letter-spacing:.06em">TC3D STAGE 14 · INTERCHANGE <span style="font-size:9px;background:#6c4ca0;padding:3px 5px;border-radius:4px">FITUR BARU</span></h4><p style="margin:4px 0 8px;font-size:10px;color:#d4c5ee">Format scene terversi untuk pertukaran project dan validasi struktur.</p><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" id="trozal3DStage14Export">Export TC3D</button><button type="button" id="trozal3DStage14Validate">Validate JSON</button><button type="button" id="trozal3DStage14Import">Import JSON</button><input type="file" id="trozal3DStage14File" accept=".json,application/json" hidden></div><textarea id="trozal3DStage14Text" aria-label="TC3D interchange JSON" spellcheck="false" style="width:100%;min-height:95px;margin-top:8px;padding:7px;border:1px solid #8d6dc1;border-radius:6px;background:#100d1c;color:#f0e8ff;font:10px/1.4 ui-monospace,monospace"></textarea><p id="trozal3DStage14Status" role="status" style="margin:6px 0 0;color:#cbb4f1;font-size:10px">TC3D 1.4.0 · siap.</p>';host.appendChild(panel);const $=id=>doc.getElementById(id),status=m=>{$('trozal3DStage14Status').textContent=m;};$('trozal3DStage14Export').addEventListener('click',()=>{try{$('trozal3DStage14Text').value=serialize(exportFromCanvas());status('Export berhasil divalidasi · TC3D 1.4.0.');}catch(e){status('Export gagal · '+e.message);}});$('trozal3DStage14Validate').addEventListener('click',()=>{try{const r=validate(parse($('trozal3DStage14Text').value));status('Valid · '+r.objectCount+' objek · '+r.animationCount+' animasi.');}catch(e){status('Validasi gagal · '+e.message);}});$('trozal3DStage14Import').addEventListener('click',()=>$('trozal3DStage14File').click());$('trozal3DStage14File').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;try{const t=await f.text();$('trozal3DStage14Text').value=t;const result=await importToCanvas(t);status('Import berhasil · '+result.objectCount+' objek.');}catch(err){status('Import gagal · '+err.message);}finally{e.target.value='';}});}
if(typeof document!=='undefined'){const attempt=()=>mountUI();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attempt,{once:true});else attempt();const observer=typeof MutationObserver!=='undefined'?new MutationObserver(attempt):null;if(observer)observer.observe(document.documentElement,{childList:true,subtree:true});}
return Object.freeze({version:1,format:FORMAT,schemaVersion:SCHEMA,validate,migrate,createDocument,serialize,parse,exportFromCanvas,importToCanvas});
});