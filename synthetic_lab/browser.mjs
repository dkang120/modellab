// Browser test on a local static server only; every external request is blocked or mocked.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';
const root=resolve('source');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{let p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p!==root&&!p.startsWith(root+sep))throw Error('path');if((await stat(p)).isDirectory())p=resolve(p,'index.html');res.setHeader('Content-Type',mime[extname(p)]||'application/octet-stream');res.end(await readFile(p));}catch{res.statusCode=404;res.end('not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
const events=[], failures=[];let blocked=0, mocked=0;
try{
for(let i=0;i<1000;i++){
 const id='ML-'+String(i+1).padStart(4,'0');
 const ctx=await browser.newContext({viewport:i%2?{width:390,height:844}:{width:1440,height:900},serviceWorkers:'block'});
 try{
 await ctx.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin===base)return route.continue();if(u.origin==='https://a.klaviyo.com'&&u.pathname.startsWith('/client/')){mocked++;return route.fulfill({status:202,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'}})}blocked++;return route.abort()});
 const page=await ctx.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const route of ['home',...(i%4!==0?['text']:[]),...(i%2===0?['now']:[])]){
 await page.goto(base+'/#'+route,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.body.innerText.trim().length>100,{timeout:10000});
 events.push({user_id:id,event:'page_view',route,synthetic:true,viewport:i%2?'mobile':'desktop'});
 await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
 events.push({user_id:id,event:'scroll_attempt',route,synthetic:true});
 }
 if(errors.length)failures.push({id,errors});
 }catch(e){failures.push({id,error:String(e)})}finally{await ctx.close()}
}
}finally{await browser.close();server.close()}
mkdirSync('synthetic-lab-output',{recursive:true});writeFileSync('synthetic-lab-output/web-events.json',JSON.stringify(events,null,2));
const report={synthetic:true,planned_users:1000,observed_users:new Set(events.map(e=>e.user_id)).size,page_views:events.filter(e=>e.event==='page_view').length,scroll_attempts:events.filter(e=>e.event==='scroll_attempt').length,blocked_external_requests:blocked,mocked_klaviyo_requests:mocked,failures,limitations:'Scripted local navigation, not genuine demand or production traffic; no completed quiz or signup verified.'};writeFileSync('synthetic-lab-output/web.json',JSON.stringify(report,null,2));console.log(report);if(failures.length)process.exitCode=1;
