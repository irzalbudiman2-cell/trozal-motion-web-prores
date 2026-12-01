/* TC3D Stage 8G — verified binary payload access.
 * Proposal derived from the 8F manifest contract: validate actual payload bytes
 * against ranges and SHA-256 before a caller consumes them. No network access.
 */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_TC3D_STAGE8G=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const MAX_FILES=4096,MAX_BYTES=100*1024*1024;
const safePath=p=>{const s=String(p||'');return !!s&&!s.startsWith('/')&&!s.includes('\\\\')&&!/^[a-z]+:/i.test(s)&&s.split('/').every(x=>x&&x!=='.'&&x!=='..');};
function bytesOf(payload){
 if(payload instanceof ArrayBuffer)return new Uint8Array(payload);
 if(ArrayBuffer.isView(payload))return new Uint8Array(payload.buffer,payload.byteOffset,payload.byteLength);
 throw Error('payload must be an ArrayBuffer or typed-array view');
}
function inspect(manifest,payload){
 const errors=[],files=manifest?.files,bytes=bytesOf(payload);
 if(manifest?.schema!=='tc3d-package-8f-v1')errors.push('package manifest schema mismatch');
 if(!Array.isArray(files)||files.length>MAX_FILES)return{errors:errors.concat('invalid package file list'),files:[],bytes,totalBytes:0};
 if(bytes.byteLength>MAX_BYTES)errors.push('payload exceeds 100 MiB limit');
 if(!Array.isArray(files))return{errors,files:[],bytes,totalBytes:0};
 const paths=new Set(),hashes=new Set(),ranges=[];let totalBytes=0;
 for(let i=0;i<files.length;i++){
  const f=files[i],path=String(f?.path||''),offset=Number(f?.offset),size=Number(f?.byteLength),alignment=Number(f?.alignment||4),hash=String(f?.sha256||'').toLowerCase();
  if(!safePath(path))errors.push('unsafe package path at '+i);
  if(paths.has(path))errors.push('duplicate package path '+path);paths.add(path);
  if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(size)||size<0||!Number.isInteger(alignment)||alignment<1||alignment>4096||offset%alignment){errors.push('invalid package range/alignment '+path);continue;}
  const end=offset+size;if(!Number.isSafeInteger(end)||end>bytes.byteLength)errors.push('payload range out of bounds '+path);
  if(!/^[a-f0-9]{64}$/.test(hash))errors.push('invalid SHA-256 '+path);else if(hashes.has(hash))errors.push('duplicate SHA-256 '+hash);else hashes.add(hash);
  totalBytes+=size;if(!Number.isSafeInteger(totalBytes)||totalBytes>MAX_BYTES)errors.push('package byte budget exceeded');
  ranges.push({path,offset,end,size,sha256:hash});
 }
 ranges.sort((a,b)=>a.offset-b.offset||a.end-b.end);
 for(let i=1;i<ranges.length;i++)if(ranges[i].offset<ranges[i-1].end)errors.push('overlapping payload ranges '+ranges[i-1].path+' and '+ranges[i].path);
 if(Number.isFinite(Number(manifest.totalBytes))&&Number(manifest.totalBytes)!==totalBytes)errors.push('manifest totalBytes mismatch');
 return{errors,files:ranges,bytes,totalBytes};
}
async function digestHex(data,options,path){
 if(typeof options?.digest==='function')return String(await options.digest(data.slice(),path)).toLowerCase();
 const subtle=globalThis.crypto?.subtle;if(!subtle)throw Error('Web Crypto SHA-256 is unavailable; provide an explicit digest function.');
 const hash=await subtle.digest('SHA-256',data);
 return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}
async function verifyPayloads(manifest,payload,options={}){
 let checked;try{checked=inspect(manifest,payload);}catch(error){return{valid:false,errors:[error.message||String(error)],filesVerified:0,totalBytes:0};}
 const errors=checked.errors.slice();let filesVerified=0;
 if(!errors.length){
  for(const f of checked.files){
   try{const actual=await digestHex(checked.bytes.subarray(f.offset,f.end),options,f.path);if(actual!==f.sha256)errors.push('SHA-256 mismatch '+f.path);else filesVerified++;}
   catch(error){errors.push('SHA-256 verification failed '+f.path+': '+(error.message||String(error)));}
  }
 }
 return{valid:errors.length===0,errors,filesVerified,totalBytes:checked.totalBytes,policy:{networkFetch:false,hash:'sha256',maxBytes:MAX_BYTES}};
}
async function readEntry(manifest,payload,path,options={}){
 const verified=await verifyPayloads(manifest,payload,options);if(!verified.valid)throw Error('package payload verification failed: '+verified.errors.join('; '));
 const checked=inspect(manifest,payload),file=checked.files.find(f=>f.path===path);if(!file)throw Error('package entry not found: '+path);
 return checked.bytes.slice(file.offset,file.end);
}
return Object.freeze({version:1,limits:{maxFiles:MAX_FILES,maxBytes:MAX_BYTES},verifyPayloads,readEntry});
});
