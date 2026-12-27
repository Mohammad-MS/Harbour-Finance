// The one synced copy. It only ever holds data the devices encrypted themselves.
// A 4-digit PIN is easy to guess, so wrong tries are counted and locked out here.
const MAX=1_800_000,FREE_TRIES=5,FIRST_LOCK=15*60e3,LONGEST_LOCK=24*3600e3;
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const isData=s=>typeof s==='string'&&s.length>0&&s.length<=MAX&&/^[A-Za-z0-9+/=]+$/.test(s);
const isKey=s=>typeof s==='string'&&/^[A-Za-z0-9+/=]{16,100}$/.test(s);
const newToken=()=>crypto.randomUUID()+crypto.randomUUID();

export async function vaultRequest(store,{method,path,body={},token='',since=0},now=Date.now()){
 const meta=await store.get('meta');
 const say=(status,data={})=>({status,data});
 const issue=async m=>{const t=newToken();m.tokens=[...m.tokens,await hash(t)].slice(-12);await store.put('meta',m);return t;};
 if(path==='/api/sync'&&method==='GET')return say(200,{exists:!!meta,salt:meta?.salt,lockedFor:Math.max(0,(meta?.lockedUntil||0)-now)});
 if(path==='/api/sync/setup'&&method==='POST'){
  if(meta)return say(409,{error:'Sync is already set up. Enter your PIN instead.'});
  if(!isKey(body.salt)||!isKey(body.auth)||!isData(body.data))return say(400,{error:'Invalid request'});
  await store.put('data',body.data);
  return say(200,{token:await issue({salt:body.salt,auth:await hash(body.auth),version:1,tokens:[],fails:0,lockedUntil:0}),version:1});
 }
 if(!meta)return say(401,{error:'Sync is not set up'});
 if(path==='/api/sync/join'&&method==='POST'){
  if(meta.lockedUntil>now)return say(429,{error:'Too many wrong PINs',lockedFor:meta.lockedUntil-now});
  if(!isKey(body.auth)||await hash(body.auth)!==meta.auth){
   meta.fails++;
   if(meta.fails>=FREE_TRIES)meta.lockedUntil=now+Math.min(LONGEST_LOCK,FIRST_LOCK*2**(meta.fails-FREE_TRIES));
   await store.put('meta',meta);
   return say(403,{error:'Wrong PIN',triesLeft:Math.max(0,FREE_TRIES-meta.fails),lockedFor:Math.max(0,meta.lockedUntil-now)});
  }
  meta.fails=0;meta.lockedUntil=0;
  return say(200,{token:await issue(meta),version:meta.version,data:await store.get('data')});
 }
 // Everything below needs a device that has already entered the PIN.
 if(!token||!meta.tokens.includes(await hash(token)))return say(401,{error:'This device is no longer connected'});
 if(path==='/api/sync/data'&&method==='GET')return say(200,since===meta.version?{version:meta.version}:{version:meta.version,data:await store.get('data')});
 if(path==='/api/sync/data'&&method==='PUT'){
  if(!isData(body.data))return say(400,{error:'Too much data to sync'});
  if(body.base!==meta.version)return say(409,{error:'Changed on another device',version:meta.version});
  meta.version++;await store.put('data',body.data);await store.put('meta',meta);
  return say(200,{version:meta.version});
 }
 if(path==='/api/sync/data'&&method==='DELETE'){await store.delete('data');await store.delete('meta');return say(200,{});}
 return say(404,{error:'Not found'});
}
