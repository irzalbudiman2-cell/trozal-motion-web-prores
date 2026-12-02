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