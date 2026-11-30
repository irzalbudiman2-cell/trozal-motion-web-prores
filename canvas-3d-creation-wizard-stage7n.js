/* TROZAL MOTION · Stage 7N Universal Creation Wizard & Production Validation */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_CANVAS3D_CREATION_WIZARD=api;})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:null),function(){
 'use strict';
 const clone=v=>JSON.parse(JSON.stringify(v));
 const finite=v=>Number.isFinite(Number(v));
 const hasAny=(o,keys)=>keys.some(k=>o&&o[k]!=null&&(Array.isArray(o[k])?o[k].length>0:typeof o[k]==='object'?Object.keys(o[k]).length>0:!!o[k]));
 function inspectProject(project){
  const errors=[],warnings=[],checks=[];
  const add=(id,label,ok,detail,weight)=>{checks.push({id,label,passed:!!ok,detail,weight});if(!ok)warnings.push(label+': '+detail);};
  if(!project||project.version!==2||!Array.isArray(project.objects)){return {valid:false,score:0,errors:['A valid Scene v2 project with an objects array is required.'],warnings:[],checks:[],summary:'Invalid Scene v2 project.',ready:false,objectCount:0};}
  const objects=project.objects,ids=new Set();if(objects.length>100)errors.push('Scene exceeds the 100-object safety limit.');
  objects.forEach((o,i)=>{if(!o||typeof o!=='object')errors.push('Object '+i+' is not a valid object.');else{if(!o.id)errors.push('Object '+i+' is missing an id.');else if(ids.has(String(o.id)))errors.push('Duplicate object id: '+o.id);else ids.add(String(o.id));}});
  const usable=objects.filter(o=>o&&typeof o==='object');
  add('objects','Scene objects',usable.length>0,usable.length?'Found '+usable.length+' object(s).':'Add at least one object.',15);
  const geometry=usable.filter(o=>hasAny(o,['geometry','mesh','shape','primitive','type','parts','vertices'])).length;
  add('geometry','Geometry coverage',usable.length>0&&geometry===usable.length,geometry+'/'+usable.length+' objects expose a geometry/type descriptor.',20);
  const material=usable.filter(o=>['color','material','metallic','roughness','emission','opacity'].some(k=>o[k]!=null)).length;
  add('materials','Material coverage',usable.length>0&&material===usable.length,material+'/'+usable.length+' objects have material properties.',12);
  const badTransforms=usable.filter(o=>['x','y','z','rotationX','rotationY','rotationZ','scale'].some(k=>o[k]!=null&&!finite(o[k]))).length;
  add('transforms','Transform integrity',badTransforms===0,badTransforms?badTransforms+' object(s) contain non-finite transforms.':'All present transform values are finite.',12);
  const rigged=usable.filter(o=>hasAny(o,['rig','skeleton','skin','bones','joints','jointWeights'])).length;
  add('rigging','Rigging / deformation',rigged>0,rigged?rigged+' object(s) expose rig or skeletal data.':'No rig data detected; static assets are still valid.',8);
  const animated=usable.filter(o=>hasAny(o,['keyframes','animation','animations','clips','motionGraph','sequence'])).length;
  add('animation','Animation readiness',animated>0,animated?animated+' object(s) expose animation data.':'No animation data detected; add a motion clip or keyframes.',10);
  const lights=Array.isArray(project.lights)?project.lights.length:0;
  add('lighting','Scene lighting',lights>0,lights?lights+' light(s) configured.':'Add a key/fill/rim light setup or apply a cinematic preset.',10);
  const camera=project.camera&&typeof project.camera==='object';
  add('camera','Camera setup',!!camera,camera?'Camera configuration found.':'Configure a camera before production export.',8);
  const environment=!!(project.environment||project.lighting||project.hdriIntensity!=null);
  add('environment','Environment / HDRI',environment,environment?'Environment or lighting settings found.':'Choose an environment or HDRI for consistent scene illumination.',5);
  const weight=checks.reduce((n,c)=>n+c.weight,0),earned=checks.reduce((n,c)=>n+(c.passed?c.weight:0),0);
  const score=Math.round(earned/weight*100),valid=errors.length===0;
  const failed=checks.filter(c=>!c.passed);
  return {valid,ready:valid&&score>=85,score,errors,warnings,checks,objectCount:usable.length,summary:!valid?'Fix structural errors before production.':score>=85?'Scene passes the production-readiness threshold.':'Scene is valid but needs production preparation.',recommendations:failed.map(c=>c.detail)};
 }
 function runWizard(input,apis,project){
  const before=project;if(!before||before.version!==2||!Array.isArray(before.objects))throw new TypeError('A valid current Scene v2 project is required.');
  if(!apis||!apis.ai||typeof apis.ai.build!=='function')throw new Error('Prompt-to-3D orchestration is not loaded.');
  const built=apis.ai.build({prompt:String(input&&input.prompt||'').trim()},{procedural:apis.procedural,organic:apis.organic});
  if(!built||!Array.isArray(built.objects)||!built.objects.length)throw new Error('The asset builder returned no editable objects.');
  if(before.objects.length+built.objects.length>100)throw new RangeError('Scene limit is 100 objects. Remove unused parts before generating.');
  const next=clone(before),prefix='wizard7n-'+Date.now().toString(36)+'-';
  const appended=built.objects.map((o,i)=>({...clone(o),id:prefix+i}));
  next.objects=next.objects.concat(appended);next.selected=appended[0].id;
  const report=inspectProject(next);
  return {project:next,report,intent:built.intent||null,label:built.label||'Universal asset',generatedCount:appended.length,metadata:{stage:'7N',pipeline:'prompt-to-scene-v2',validationScore:report.score}};
 }
 return Object.freeze({version:1,inspectProject,runWizard});
});
