import test from 'node:test';
import assert from 'node:assert/strict';
import {vaultRequest} from '../worker/vault.mjs';
import {merge,documentOf,deriveKeys,newSalt,seal,open} from '../src/sync.mjs';
import {freshState,defaultPlan} from '../src/model.mjs';
import {cleanLook} from '../src/look.mjs';

const memory=()=>{const m=new Map();return {get:async k=>structuredClone(m.get(k)),put:async(k,v)=>void m.set(k,structuredClone(v)),delete:async k=>void m.delete(k)};};
const salt='c2FsdHNhbHRzYWx0c2FsdA==',auth='YXV0aGF1dGhhdXRoYXV0aA==',wrong='d3Jvbmd3cm9uZ3dyb25nd3Jvbmc=';
const doc=()=>documentOf(freshState(),cleanLook());
const tx=(id,amount)=>({id,date:'2026-12-01',description:id,amount,category:'other',type:'expense',account:'a',source:'Manual'});

test('edits from two devices are combined, and deletions stick',()=>{
 const base=doc();base.transactions=[tx('old',1),tx('gone',2)];
 const mine=structuredClone(base),theirs=structuredClone(base);
 mine.transactions.push(tx('phone',3));mine.holdings[0].quantity=10;mine.transactions=mine.transactions.filter(t=>t.id!=='gone');
 theirs.transactions.push(tx('pc',4));theirs.holdings[1].quantity=20;theirs.plans['2026-12']=defaultPlan();theirs.settings.currency='USD';
 const out=merge(base,mine,theirs);
 assert.deepEqual(out.transactions.map(t=>t.id).sort(),['old','pc','phone']);
 assert.deepEqual(out.holdings.slice(0,2).map(h=>h.quantity),[10,20]);
 assert.ok(out.plans['2026-12']);assert.equal(out.settings.currency,'USD');
});
test('when both edit the same record this device wins',()=>{
 const base=doc(),mine=doc(),theirs=doc();mine.holdings[0].quantity=1;theirs.holdings[0].quantity=2;
 assert.equal(merge(base,mine,theirs).holdings[0].quantity,1);
});
test('records are unreadable without the right PIN',async()=>{
 const s=newSalt(),good=await deriveKeys('4821',s),bad=await deriveKeys('4822',s),sealed=await seal(doc(),good.key);
 assert.deepEqual(await open(sealed,good.key),doc());
 await assert.rejects(open(sealed,bad.key));
 assert.notEqual(good.auth,good.key);
});
test('the server needs the PIN once, then rejects stale or unknown devices',async()=>{
 const store=memory(),call=(o,now)=>vaultRequest(store,o,now);
 const first=await call({method:'POST',path:'/api/sync/setup',body:{salt,auth,data:'AAAA'}});
 assert.equal(first.status,200);
 assert.equal((await call({method:'POST',path:'/api/sync/setup',body:{salt,auth:wrong,data:'BBBB'}})).status,409);
 const joined=await call({method:'POST',path:'/api/sync/join',body:{auth}});
 assert.equal(joined.data.data,'AAAA');
 const put=(token,base,data)=>call({method:'PUT',path:'/api/sync/data',token,body:{base,data}});
 assert.equal((await put(joined.data.token,1,'CCCC')).data.version,2);
 assert.equal((await put(first.data.token,1,'DDDD')).status,409);
 assert.equal((await call({method:'GET',path:'/api/sync/data',token:first.data.token,since:1})).data.data,'CCCC');
 assert.equal((await call({method:'GET',path:'/api/sync/data',token:'nope'})).status,401);
 assert.equal((await call({method:'DELETE',path:'/api/sync/data',token:'nope'})).status,401);
});
test('wrong PINs lock further tries, even the right one, without cutting off connected devices',async()=>{
 const store=memory(),call=(o,now)=>vaultRequest(store,o,now),join=(a,now)=>call({method:'POST',path:'/api/sync/join',body:{auth:a}},now);
 const {data:{token}}=await call({method:'POST',path:'/api/sync/setup',body:{salt,auth,data:'AAAA'}},0);
 for(let i=0;i<5;i++)assert.equal((await join(wrong,0)).status,403);
 assert.equal((await join(auth,1000)).status,429);
 assert.equal((await call({method:'GET',path:'/api/sync/data',token},1000)).status,200);
 assert.equal((await join(wrong,16*60e3)).data.lockedFor,30*60e3);
 assert.equal((await join(auth,50*60e3)).status,200);
});
