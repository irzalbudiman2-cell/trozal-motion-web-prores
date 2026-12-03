/* TC3D Stage 13 — transactional visual hierarchy editor model with undo/redo. */
(function(root,factory){const dep=typeof module!=='undefined'&&module.exports?require('./tc3d-stage12-hierarchy-runtime.js'):root.TROZAL_TC3D_STAGE12;const api=factory(dep);if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_TC3D_STAGE13=api;})(globalThis,function(stage12){
'use strict';if(!stage12)throw Error('TC3D Stage 12 hierarchy runtime is required');const MAX_HISTORY=100;
const clone=x=>JSON.parse(JSON.stringify(x));
function docCheck(d){stage12.validate(d);return d;}
function createEditor(document){let current=clone(docCheck(document)),past=[],future=[];function commit(next){docCheck(next);past.push(clone(current));if(past.length>MAX_HISTORY)past.shift();current=clone(next);future=[];return apiState();}
function objects(){return current.scene.objects;}
function apiState(){return{document:clone(current),outliner:outliner(),canUndo:past.length>0,canRedo:future.length>0};}
function outliner(){const rows=stage12.evaluate(current).nodes;return rows.map(n=>({id:n.id,parentId:n.parentId,depth:n.depth,label:objects().find(o=>o.id===n.id).name||n.id,worldPosition:n.worldPosition}));}
function rename(id,name){if(typeof name!=='string'||!name.trim()||name.length>120)throw Error('Name must contain 1–120 characters');const d=clone(current),o=d.scene.objects.find(x=>x.id===id);if(!o)throw Error('Unknown node '+id);o.name=name.trim();return commit(d);}
function reparent(id,parentId){return commit(stage12.reparent(current,id,parentId||null));}
function group(ids,name='Group'){if(!Array.isArray(ids)||ids.length<1||new Set(ids).size!==ids.length)throw Error('Select one or more unique nodes');const d=clone(current),list=d.scene.objects,chosen=new Set(ids);if(ids.some(id=>!list.some(o=>o.id===id)))throw Error('Unknown selected node');const parents=new Set(ids.map(id=>list.find(o=>o.id===id).parentId||null));if(parents.size!==1)throw Error('Group nodes must share the same parent');const parentId=[...parents][0],gid='group-'+Math.random().toString(36).slice(2,10);list.push({id:gid,name,kind:'group',parentId:parentId||undefined,transform:{position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]}});for(const o of list)if(chosen.has(o.id))o.parentId=gid;return commit(d);}
function ungroup(id){const d=clone(current),list=d.scene.objects,g=list.find(o=>o.id===id);if(!g)throw Error('Unknown group');const parent=g.parentId||null;for(const o of list)if(o.parentId===id){if(parent)o.parentId=parent;else delete o.parentId;}d.scene.objects=list.filter(o=>o.id!==id);return commit(d);}
function remove(id,options={}){const d=clone(current),list=d.scene.objects;if(!list.some(o=>o.id===id))throw Error('Unknown node');const removeIds=new Set([id]);if(options.cascade!==false)for(const child of stage12.descendants(d,id))removeIds.add(child);else for(const o of list)if(o.parentId===id){const parent=list.find(x=>x.id===id).parentId;if(parent)o.parentId=parent;else delete o.parentId;}d.scene.objects=list.filter(o=>!removeIds.has(o.id));return commit(d);}
function undo(){if(!past.length)return apiState();future.push(clone(current));current=past.pop();return apiState();}
function redo(){if(!future.length)return apiState();past.push(clone(current));current=future.pop();return apiState();}
const api={getState:apiState,outliner,rename,reparent,group,ungroup,remove,undo,redo,exportTC3D:()=>clone(current)};return Object.freeze(api);}
return Object.freeze({version:1,maxHistory:MAX_HISTORY,createEditor});
});

/* Stage 13 UI increment: visible TC3D outliner with transactional edits. */
(function(root){
'use strict';
if(!root||!root.document||root.__TROZAL_TC3D_STAGE13_UI__)return;
root.__TROZAL_TC3D_STAGE13_UI__=true;
const doc=root.document,$=id=>doc.getElementById(id);
function mount(){
 const host=$('trozal3DTC3DPanel');
 if(!host||$('trozal3DStage13Outliner'))return;
 const panel=doc.createElement('section');panel.id='trozal3DStage13Outliner';
 panel.style.cssText='margin-top:10px;padding:9px;border:1px solid #426b86;border-radius:8px;background:#0b1727;color:#dcecf7';
 panel.innerHTML='<h4 style="margin:0 0 7px;color:#a9dff2">SCENE OUTLINER · HIERARCHY</h4><div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:7px"><button type="button" data-tc3d-action="rename">Rename</button><button type="button" data-tc3d-action="group">Group</button><button type="button" data-tc3d-action="ungroup">Ungroup</button><button type="button" data-tc3d-action="delete">Delete</button><button type="button" data-tc3d-action="undo">↶ Undo</button><button type="button" data-tc3d-action="redo">↷ Redo</button><button type="button" data-tc3d-action="refresh">Refresh</button></div><p id="trozal3DStage13OutlinerStatus" role="status" style="font-size:10px;color:#9fc5d8;margin:4px 0 7px">Loading scene hierarchy…</p><div id="trozal3DStage13OutlinerRows" role="tree" aria-label="Scene hierarchy" style="display:grid;gap:3px;max-height:260px;overflow:auto"></div><p style="font-size:9px;color:#91a9bc;margin:7px 0 0">Pilih beberapa objek dengan Ctrl/Cmd. Seret objek ke baris lain untuk mengubah parent. Perubahan diterapkan ke scene aktif.</p>';
 host.appendChild(panel);
 let editor=null,selected=new Set(),dragId=null;
 const status=m=>{const el=$('trozal3DStage13OutlinerStatus');if(el)el.textContent=m;};
 function engines(){const fmt=root.TROZAL_CANVAS3D,rt=root.TROZAL_CANVAS_3D;if(!fmt||!rt||typeof rt.getProject!=='function'||typeof fmt.fromProject!=='function'||typeof fmt.toProject!=='function')throw Error('Runtime TC3D / CANVAS 3D belum siap.');return{fmt,rt};}
 function init(){const{fmt,rt}=engines();editor=root.TROZAL_TC3D_STAGE13.createEditor(fmt.fromProject(rt.getProject()));selected.clear();render();}
 function render(){
  const rows=$('trozal3DStage13OutlinerRows');if(!rows||!editor)return;
  const state=editor.getState();rows.replaceChildren();
  state.outliner.forEach(node=>{
   const row=doc.createElement('div');row.dataset.id=node.id;row.dataset.parent=node.parentId||'';row.draggable=true;row.setAttribute('role','treeitem');row.setAttribute('aria-level',String(node.depth+1));row.setAttribute('aria-selected',String(selected.has(node.id)));
   row.style.cssText='display:flex;align-items:center;gap:6px;min-width:0;padding:5px 7px 5px '+(7+node.depth*15)+'px;border:1px solid '+(selected.has(node.id)?'#58b9d2':'#263c52')+';border-radius:5px;background:'+(selected.has(node.id)?'#17374b':'#101f31')+';font-size:10px;cursor:grab';
   const mark=doc.createElement('span');mark.textContent=node.parentId?'↳':'◆';mark.style.color='#77bfd4';
   const label=doc.createElement('span');label.textContent=node.label||node.id;label.style.cssText='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1';
   const id=doc.createElement('small');id.textContent=node.id;id.style.cssText='color:#7895aa;white-space:nowrap';row.append(mark,label,id);rows.appendChild(row);
  });
  if(!state.outliner.length){const empty=doc.createElement('p');empty.textContent='Scene belum memiliki objek.';rows.appendChild(empty);}
  const count=selected.size;status(state.outliner.length+' objek · '+count+' dipilih · '+(state.canUndo?'Undo tersedia':'')+(state.canRedo?' · Redo tersedia':''));
  panel.querySelectorAll('[data-tc3d-action="undo"]').forEach(b=>b.disabled=!state.canUndo);
  panel.querySelectorAll('[data-tc3d-action="redo"]').forEach(b=>b.disabled=!state.canRedo);
 }
 async function commitAndSync(){
  const{fmt,rt}=engines(),project=fmt.toProject(editor.exportTC3D());
  if(typeof rt.applyProjectAsync==='function')await rt.applyProjectAsync(project);
  else if(typeof rt.applyProject==='function')rt.applyProject(project);
  else throw Error('API applyProject tidak tersedia.');
  root.dispatchEvent(new CustomEvent('trozal:tc3d-hierarchy-change',{detail:{outliner:editor.outliner()}}));
  render();
 }
 function ids(){return [...selected];}
 async function action(name){
  try{
   if(!editor)init();
   const chosen=ids();
   if(name==='refresh'){init();status('Hierarchy diperbarui dari scene aktif.');return;}
   if(name==='rename'){if(chosen.length!==1)throw Error('Pilih tepat satu objek untuk Rename.');const node=editor.outliner().find(x=>x.id===chosen[0]);const value=root.prompt('Nama objek:',node&&node.label||'');if(value===null)return;editor.rename(chosen[0],value);}
   else if(name==='group'){if(!chosen.length)throw Error('Pilih minimal satu objek untuk Group.');const value=root.prompt('Nama group:','Group');if(value===null)return;editor.group(chosen,value.trim()||'Group');selected.clear();}
   else if(name==='ungroup'){if(chosen.length!==1)throw Error('Pilih satu group untuk Ungroup.');editor.ungroup(chosen[0]);selected.clear();}
   else if(name==='delete'){if(chosen.length!==1)throw Error('Pilih satu objek untuk Delete.');if(!root.confirm('Hapus objek terpilih beserta turunannya?'))return;editor.remove(chosen[0]);selected.clear();}
   else if(name==='undo'){editor.undo();}
   else if(name==='redo'){editor.redo();}
   await commitAndSync();
  }catch(e){status('GAGAL · '+(e&&e.message||String(e)));}
 }
 panel.addEventListener('click',e=>{const b=e.target.closest('[data-tc3d-action]');if(b)action(b.dataset.tc3dAction);else{const row=e.target.closest('[data-id]');if(row){const id=row.dataset.id;if(e.ctrlKey||e.metaKey){if(selected.has(id))selected.delete(id);else selected.add(id);}else{selected.clear();selected.add(id);}render();}}});
 panel.addEventListener('dragstart',e=>{const row=e.target.closest('[data-id]');if(!row)return;dragId=row.dataset.id;if(e.dataTransfer){e.dataTransfer.setData('text/plain',dragId);e.dataTransfer.effectAllowed='move';}});
 panel.addEventListener('dragover',e=>{if(e.target.closest('[data-id]')){e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='move';}});
 panel.addEventListener('drop',async e=>{const row=e.target.closest('[data-id]');if(!row||!dragId)return;e.preventDefault();const from=dragId,to=row.dataset.id;dragId=null;if(from===to)return;try{if(!editor)init();editor.reparent(from,to);selected.clear();selected.add(from);await commitAndSync();}catch(err){status('REPARENT GAGAL · '+(err&&err.message||String(err)));}});
 panel.addEventListener('dragend',()=>{dragId=null;});
 try{init();}catch(e){status('Menunggu runtime · '+(e&&e.message||String(e)));}
}
const observer=new MutationObserver(mount);observer.observe(doc.documentElement,{childList:true,subtree:true});mount();
})(typeof window!=='undefined'?window:globalThis);
