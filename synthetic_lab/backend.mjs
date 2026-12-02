// Run with node synthetic_lab/backend.mjs from repository root. Never uses network.
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { writeFileSync, mkdirSync } from 'node:fs';
globalThis.crypto ??= webcrypto;
const counts={model:0,memory:0,delivery:0,blocked:0};
const sent=[];
globalThis.fetch=async (input,init={})=>{
 const url=new URL(typeof input==='string'?input:input.url);
 if(url.href==='https://api.anthropic.com/v1/messages'){
  const b=JSON.parse(init.body);
  const memory=typeof b.system==='string' && b.system.includes('notes about one person');
  counts[memory?'memory':'model']++;
  return Response.json({content:[{type:'text',text:memory?JSON.stringify({facts:['learning investing'],dates:[],mood:'neutral',intent:'question'}):'an ETF holds a basket of assets; diversification spreads risk but does not remove it'}]});
 }
 if(url.href==='https://a.klaviyo.com/api/events/'){
  const a=JSON.parse(init.body).data.attributes;
  assert.equal(a.metric.data.attributes.name,'Buddy Reply');
  assert.match(a.profile.data.attributes.phone_number,/^\+1\d{3}55501\d{2}$/);
  sent.push(a);counts.delivery++;return new Response(null,{status:202});
 }
 counts.blocked++;throw new Error('Blocked non-mock request: '+url.origin);
};
const {handle,parseMemory}=await import('../buddy/src/index.js');
class KV { constructor(){this.m=new Map()} async get(k){return this.m.get(k)??null} async put(k,v){this.m.set(k,v)} }
const kv=new KV();
const env={BUDDY_KV:kv,MODEL:'mock',ANTHROPIC_API_KEY:'mock',KLAVIYO_BUDDY_KEY:'mock',PROMO_UNTIL:'2099-01-01',PROMO_FAIR_USE:'300',MONTHLY_CREDIT_CAP:'80',TRIAL_DAYS:'0'};
const areas=['415','925','510','213','310','408','650','619','626','818'];
const qs=['what is an ETF?','how do i start investing?','what is diversification?','can returns be guaranteed?','what is compound interest?'];
const phones=Array.from({length:1000},(_,i)=>'+1'+areas[Math.floor(i/100)]+'555'+String(100+i%100).padStart(4,'0'));
assert.equal(new Set(phones).size,1000);
let passed=0, skipped=0;const failures=[];
for(const phone of phones){
 try{
  for(const text of qs){const r=await handle(env,{phone,text});assert.equal(r.ok,true);passed++;}
  const h=JSON.parse(await kv.get('h:'+phone));assert.equal(h.length,10);
  assert.equal(JSON.parse(await kv.get('mem:'+phone)).facts[0],'learning investing');
  const before=counts.delivery;const r=await handle(env,{phone,text:'STOP'});assert.ok(r.skipped);assert.equal(counts.delivery,before);skipped++;
 }catch(e){failures.push({phone,error:String(e)});}
}
assert.deepEqual(parseMemory('{"facts":["password abc","learning"],"dates":[],"mood":"neutral"}').facts,['learning']);
const report={synthetic:true,users:phones.length,successful_turns:passed,stop_keyword_skips:skipped,mock_calls:counts,actual_sms:0,actual_ai_calls:0,failures,limitations:'Direct real handler with mocked dependencies; promo configuration overridden. STOP keyword skip is not provider unsubscribe verification. No live AI, concurrency, or production latency validation.'};
mkdirSync('synthetic-lab-output',{recursive:true});writeFileSync('synthetic-lab-output/backend.json',JSON.stringify(report,null,2));console.log(report);
assert.equal(failures.length,0);assert.equal(passed,5000);assert.equal(skipped,1000);assert.equal(counts.delivery,5000);assert.equal(counts.blocked,0);
