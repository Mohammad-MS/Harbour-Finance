import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../worker/index.mjs';
const at=(path,init)=>handle(new Request('https://harbour.example'+path,init));
const quotes=(holdings,headers={})=>at('/api/quotes',{method:'POST',headers,body:JSON.stringify({holdings})});
test('online price lookups reject other websites',async()=>{
 assert.equal((await quotes([],{Origin:'https://evil.example'})).status,403);
 assert.equal((await quotes([],{'Sec-Fetch-Site':'cross-site'})).status,403);
 assert.equal((await quotes([],{Origin:'https://harbour.example'})).status,200);
});
test('online price lookups validate requests',async()=>{
 assert.equal((await at('/api/quotes',{method:'POST',body:'x'.repeat(20001)})).status,400);
 assert.equal((await quotes(Array(61).fill({id:'a'}))).status,400);
 assert.equal((await at('/api/history?symbol=../x&range=1mo')).status,400);
 assert.equal((await at('/api/history?symbol=VOO&range=9y')).status,400);
 assert.equal((await at('/api/other')).status,404);
});
test('online quotes come back per holding',async t=>{
 t.mock.method(globalThis,'fetch',async()=>Response.json({cardano:{usd:.5,usd_24h_change:1,last_updated_at:1790000000}}));
 const r=await quotes([{id:'ada',type:'crypto',providerId:'cardano',symbol:'ADA'}]);
 assert.equal((await r.json()).quotes.ada.priceUSD,.5);
});
