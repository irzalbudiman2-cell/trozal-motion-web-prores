;(function(root){
'use strict';
const VERSION='21.0.0';
const SUPPORTED=['canvas2d','webgl1','webgl2','webgpu','multi-render'];
const DEFAULTS={colorSpace:'srgb',alpha:true,depth:true,antialias:true,pixelRatio:1};
function normalizeProfile(input={}){
 const renderer=SUPPORTED.includes(input.renderer)?input.renderer:'canvas2d';
 const profile={...DEFAULTS,...input,renderer};
 profile.pixelRatio=Math.max(.25,Math.min(4,Number(profile.pixelRatio)||1));
 profile.capabilities={...(input.capabilities||{})};
 return profile;
}
function validatePackage(pkg){
 const errors=[];
 if(!pkg||pkg.format!=='TC3D-RENDERER'||pkg.version!==VERSION)errors.push('invalid-package-header');
 if(!SUPPORTED.includes(pkg?.profile?.renderer))errors.push('unsupported-renderer');
 if(pkg?.scene==null||typeof pkg.scene!=='object')errors.push('scene-object-required');
 if(pkg?.profile?.pixelRatio!=null&&(!Number.isFinite(pkg.profile.pixelRatio)||pkg.profile.pixelRatio<.25||pkg.profile.pixelRatio>4))errors.push('invalid-pixel-ratio');
 return {valid:errors.length===0,errors};
}
function createPackage(scene,profile={},metadata={}){
 const pkg={format:'TC3D-RENDERER',version:VERSION,profile:normalizeProfile(profile),scene:JSON.parse(JSON.stringify(scene||{})),metadata:{...metadata}};
 const result=validatePackage(pkg);if(!result.valid)throw new Error(result.errors.join(','));
 return pkg;
}
function serialize(pkg){const result=validatePackage(pkg);if(!result.valid)throw new Error(result.errors.join(','));return JSON.stringify(pkg);}
function parse(source){const pkg=typeof source==='string'?JSON.parse(source):source;const result=validatePackage(pkg);if(!result.valid)throw new Error(result.errors.join(','));return pkg;}
function negotiate(sourceProfile,targetCapabilities={}){
 const source=normalizeProfile(sourceProfile),available=SUPPORTED.filter(name=>targetCapabilities[name]!==false);
 const preferred=[source.renderer,'webgpu','webgl2','webgl1','canvas2d','multi-render'];
 const renderer=preferred.find(name=>available.includes(name))||'canvas2d';
 return {renderer,exact:renderer===source.renderer,fallback:renderer!==source.renderer,source:source.renderer};
}
function renderWith(adapter,pkg,context={}){
 const checked=parse(pkg),name=checked.profile.renderer,fn=adapter?.[name];
 if(typeof fn!=='function')return {ok:false,renderer:name,error:'renderer-adapter-unavailable'};
 return {ok:true,renderer:name,result:fn(checked.scene,context)};
}
function mountPanel(){
 if(typeof document==='undefined'||!document.getElementById||document.getElementById('tc3dStage21Panel'))return false;
 const host=document.getElementById('trozal3DStageDock')||document.getElementById('trozal3DLeft')||document.getElementById('trozal3DRight');if(!host)return false;
 const panel=document.createElement('section');panel.id='tc3dStage21Panel';panel.className='panel workspace-panel';panel.style.borderLeft='4px solid #6366f1';panel.innerHTML='<h3>TC3D Stage 21 · Renderer Interchange</h3><p>Canvas 2D · WebGL1/2 · WebGPU · Multi-Render</p><select aria-label="Renderer profile"><option>canvas2d</option><option>webgl1</option><option>webgl2</option><option>webgpu</option><option>multi-render</option></select><button type="button">Validate / Negotiate</button><output aria-live="polite"></output>';
 host.appendChild(panel);panel.querySelector('button').addEventListener('click',()=>{const renderer=panel.querySelector('select').value;panel.querySelector('output').textContent=JSON.stringify(negotiate({renderer},{webgpu:true,webgl2:true,webgl1:true,canvas2d:true,'multi-render':true}));});
 return true;
}
const api={VERSION,SUPPORTED,normalizeProfile,validatePackage,createPackage,serialize,parse,negotiate,renderWith,mountPanel};
root.TC3DStage21RendererInterchange=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof document!=='undefined')mountPanel();
})(typeof globalThis!=='undefined'?globalThis:this);
