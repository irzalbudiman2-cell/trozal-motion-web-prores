/* TC3D Stage 8H — binary package assembly, integrity verification and safe round-trip. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_TC3D_STAGE8H=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const MAGIC='TC3DPKG8H\n',MAX_FILES=4096,MAX_BYTES=100*1024*1024;
const viewOf=v=>v instanceof ArrayBuffer?new Uint8Array(v):ArrayBuffer.isView(v)?new Uint8Array(v.buffer,v.byteOffset,v.byteLength):null;
async function digest(data,options,path){if(typeof options?.digest==='function')return String(await options.digest(data.slice(),path)).toLowerCase();const subtle=globalThis.crypto?.subtle;if(!subtle)throw Error('Web Crypto SHA-256 unavailable');const h=await subtle.digest('SHA-256',data);return Array.from(new Uint8Array(h),b=>b.toString(16).padStart(2,'0')).join('');}
function align(n,a){return Math.ceil(n/a)*a;}
function concat(parts){const n=parts.reduce((s,p)=>s+p.length,0),out=new Uint8Array(n);let at=0;for(const p of parts){out.set(p,at);at+=p.length;}return out;}
async function pack(entries,dependencies={},options={}){
 const F=options.format||globalThis.TROZAL_TC3D_STAGE8D_F;if(!F?.buildPackage)throw Error('TC3D Stage 8D–8F runtime unavailable');
 if(!Array.isArray(entries)||!entries.length||entries.length>MAX_FILES)throw Error('package must contain 1–4096 files');
 let offset=0;const normalized=[];
 for(const e of entries){const data=viewOf(e?.data);if(!data)throw Error('entry data must be ArrayBuffer or typed-array');const alignment=Number(e.alignment||4);if(!Number.isInteger(alignment)||alignment<1||alignment>4096)throw Error('invalid alignment for '+e.path);offset=align(offset,alignment);const sha256=await digest(data,options,e.path);normalized.push({path:String(e.path||''),offset,byteLength:data.length,alignment,sha256,mimeType:e.mimeType||'application/octet-stream',data:data.slice()});offset+=data.length;if(offset>MAX_BYTES)throw Error('package exceeds 100 MiB');}
 const manifest=F.buildPackage(normalized.map(({data,...meta})=>meta),dependencies),payload=new Uint8Array(offset);
 normalized.forEach(e=>payload.set(e.data,e.offset));
 const manifestBytes=new TextEncoder().encode(JSON.stringify(manifest)),len=new Uint8Array(4);new DataView(len.buffer).setUint32(0,manifestBytes.length,true);
 const bytes=concat([new TextEncoder().encode(MAGIC),len,manifestBytes,payload]);
 return{manifest,payload,bytes,byteLength:bytes.length,files:normalized.length};
}
async function unpack(bytes,options={}){
 const V=options.verifier||globalThis.TROZAL_TC3D_STAGE8G;if(!V?.verifyPayloads)throw Error('TC3D Stage 8G verifier unavailable');
 const data=viewOf(bytes);if(!data||data.length<14)throw Error('package header is truncated');
 const magic=new TextDecoder().decode(data.subarray(0,10));if(magic!==MAGIC)throw Error('invalid TC3D package signature');
 const manifestLength=new DataView(data.buffer,data.byteOffset+10,4).getUint32(0,true);if(!manifestLength||manifestLength>1024*1024||14+manifestLength>data.length)throw Error('invalid package manifest length');
 let manifest;try{manifest=JSON.parse(new TextDecoder().decode(data.subarray(14,14+manifestLength)));}catch(_){throw Error('package manifest JSON is invalid');}
 const payload=data.slice(14+manifestLength);if(payload.length>MAX_BYTES)throw Error('package payload exceeds 100 MiB');
 const verification=await V.verifyPayloads(manifest,payload,options);if(!verification.valid)throw Error('package verification failed: '+verification.errors.join('; '));
 const files=[];for(const entry of manifest.files){const content=await V.readEntry(manifest,payload,entry.path,options);files.push({path:entry.path,mimeType:entry.mimeType,data:content,byteLength:content.length,sha256:entry.sha256});}
 return{manifest,payload,files,verification};
}
return Object.freeze({version:1,magic:MAGIC,limits:{maxFiles:MAX_FILES,maxBytes:MAX_BYTES},pack,unpack});
});