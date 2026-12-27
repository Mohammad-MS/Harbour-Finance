// The online copy of Harbour. Static files are served by Cloudflare. This answers
// price lookups and, if sync is switched on, stores one encrypted copy of the records.
import {vaultRequest} from './vault.mjs';
import {quotesRequest,historyRequest} from '../src/market-api.mjs';
const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export class Vault{
 constructor(ctx){this.ctx=ctx;}
 // One request at a time, so parallel PIN guesses cannot slip past the lockout.
 fetch(request){return this.ctx.blockConcurrencyWhile(async()=>{
  const url=new URL(request.url),text=await request.text();
  let body={};try{if(text)body=JSON.parse(text);}catch{return reply(400,{error:'Invalid request'});}
  const {status,data}=await vaultRequest(this.ctx.storage,{method:request.method,path:url.pathname,body,token:(request.headers.get('Authorization')||'').replace(/^Bearer /,''),since:Number(url.searchParams.get('since'))||0});
  return reply(status,data);
 });}
}
export async function handle(request,env){
 const url=new URL(request.url),origin=request.headers.get('Origin'),site=request.headers.get('Sec-Fetch-Site');
 if((origin&&origin!==url.origin)||(site&&!['same-origin','none'].includes(site)))return reply(403,{error:'Origin not allowed'});
 try{
  if(url.pathname==='/api/quotes'&&request.method==='POST'){
   if(Number(request.headers.get('Content-Length'))>20000)throw new Error('Too many holdings');
   return reply(200,await quotesRequest(await request.text()));
  }
  if(url.pathname==='/api/history'&&request.method==='GET')return reply(200,await historyRequest(url.searchParams));
  if(env?.VAULT&&(url.pathname==='/api/sync'||url.pathname.startsWith('/api/sync/'))){
   if(Number(request.headers.get('Content-Length'))>1_900_000)throw new Error('Too much data to sync');
   return env.VAULT.get(env.VAULT.idFromName('main')).fetch(request);
  }
  return reply(404,{error:'Not found'});
 }catch(e){return reply(400,{error:e.message});}
}
export default {fetch:handle};
