// The online copy of Harbour. Static files are served by Cloudflare; this only
// answers price lookups, and never receives balances, budgets or statements.
import {quotesRequest,historyRequest} from '../src/market-api.mjs';
const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function handle(request){
 const url=new URL(request.url),origin=request.headers.get('Origin'),site=request.headers.get('Sec-Fetch-Site');
 if((origin&&origin!==url.origin)||(site&&!['same-origin','none'].includes(site)))return reply(403,{error:'Origin not allowed'});
 try{
  if(url.pathname==='/api/quotes'&&request.method==='POST'){
   if(Number(request.headers.get('Content-Length'))>20000)throw new Error('Too many holdings');
   return reply(200,await quotesRequest(await request.text()));
  }
  if(url.pathname==='/api/history'&&request.method==='GET')return reply(200,await historyRequest(url.searchParams));
  return reply(404,{error:'Not found'});
 }catch(e){return reply(400,{error:e.message});}
}
export default {fetch:handle};
