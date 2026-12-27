// Keeps devices in step. Records are compressed and encrypted here before they leave.
const enc=new TextEncoder(),dec=new TextDecoder();
export const toBase64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s);};
export const fromBase64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const stable=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
export const same=(a,b)=>stable(a)===stable(b);

export function documentOf(state,look){
 const {settings,holdings,plans,transactions,imports}=state;
 return structuredClone({settings,holdings,plans,transactions,imports,look});
}
// Three-way merge: whichever side changed a record since the last sync wins.
// If both changed the same record, this device's version is kept.
const pick=(base,mine,theirs)=>same(mine,base)?theirs:mine;
function mergeObject(base={},mine={},theirs={}){
 const out={};
 for(const k of new Set([...Object.keys(theirs),...Object.keys(mine)])){const v=pick(base[k],mine[k],theirs[k]);if(v!==undefined)out[k]=v;}
 return out;
}
function mergeList(base=[],mine=[],theirs=[],id=x=>x.id){
 const map=list=>Object.fromEntries(list.map(x=>[id(x),x]));
 return Object.values(mergeObject(map(base),map(mine),map(theirs)));
}
export function merge(base,mine,theirs){
 const {saved:bs,...bl}=base.look,{saved:ms,...ml}=mine.look,{saved:ts,...tl}=theirs.look;
 return {
  settings:mergeObject(base.settings,mine.settings,theirs.settings),
  holdings:mergeList(base.holdings,mine.holdings,theirs.holdings),
  plans:mergeObject(base.plans,mine.plans,theirs.plans),
  transactions:mergeList(base.transactions,mine.transactions,theirs.transactions),
  imports:mergeList(base.imports,mine.imports,theirs.imports,i=>i.at+'|'+i.name).sort((a,b)=>b.at.localeCompare(a.at)),
  look:{...mergeObject(bl,ml,tl),saved:mergeList(bs,ms,ts)},
 };
}
export async function deriveKeys(pin,salt){
 const material=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);
 const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:fromBase64(salt),iterations:600000},material,512));
 return {auth:toBase64(bits.subarray(0,32)),key:toBase64(bits.subarray(32))};
}
export const newSalt=()=>toBase64(crypto.getRandomValues(new Uint8Array(16)));
const aes=key=>crypto.subtle.importKey('raw',fromBase64(key),'AES-GCM',false,['encrypt','decrypt']);
const pipe=async(bytes,stream)=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
export async function seal(doc,key){
 const iv=crypto.getRandomValues(new Uint8Array(12)),packed=await pipe(enc.encode(JSON.stringify(doc)),new CompressionStream('gzip'));
 const sealed=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(key),packed));
 const out=new Uint8Array(12+sealed.length);out.set(iv);out.set(sealed,12);return toBase64(out);
}
export async function open(data,key){
 const bytes=fromBase64(data);
 const packed=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},await aes(key),bytes.subarray(12)));
 return JSON.parse(dec.decode(await pipe(packed,new DecompressionStream('gzip'))));
}
