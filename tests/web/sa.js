// status bar dan garis navigasi Android tidak menutupi isi (WebView 140 ke atas menggambar sampai ke tepi layar)
const {chromium}=require('playwright');const assert=require('assert');(async()=>{const b=await chromium.launch();try{for(const [w,h] of [[411,914],[1200,800]]){const p=await b.newPage({viewport:{width:w,height:h}});await p.route(/googleapis|gstatic/,r=>r.abort());await p.addInitScript(()=>addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='.pv{display:none!important}';document.head.append(s)}));
const c=await p.context().newCDPSession(p);await c.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:40,bottom:24}});await p.goto('http://localhost:8769/');await p.waitForSelector('.tile');
const top=s=>p.locator(s).first().evaluate(e=>e.getBoundingClientRect().top),bot=s=>p.locator(s).last().evaluate(e=>e.getBoundingClientRect().bottom);
const ok=async(f,m)=>{let k;for(let i=0;i<30;i++){k=await f();if(k===true)return;await p.waitForTimeout(100)}assert(false,m)}; // inset tiruan bisa terlambat
await ok(async()=>await top('.hd')>=40,'jam');if(w>767){await ok(async()=>await top('nav .brand')>=40,'logo');await ok(async()=>await bot('.tpanel')<=h-24,'panel')}else await ok(async()=>await bot('nav button')<=h-24,'menu');
await p.evaluate(()=>scrollTo(0,300));await p.waitForTimeout(100);await ok(async()=>w<768||await top('.frz')>=40,'jam saat digeser');
for(const v of ['history','report']){await p.click(`[data-v=${v}]`);await p.waitForTimeout(150);for(const y of [0,300]){await p.evaluate(y=>scrollTo(0,y),y);await p.waitForTimeout(80);await ok(async()=>await top('.stick')>=39.5,v+' '+y)}}
}console.log('sa ok')}finally{await b.close()}})().catch(e=>{console.log(e.stack.slice(0,500));process.exit(1)})
