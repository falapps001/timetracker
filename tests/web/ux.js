// 14 masukan: Back, kontras, huruf, edit/urut dari Settings, Cancel, urutan jam, skala, pesan
const {chromium}=require('playwright');const assert=require('assert');const D=__dirname+'/';
const go=async(b,w,cs)=>{const c=await b.newContext({viewport:{width:w,height:800},colorScheme:cs,hasTouch:w<500,deviceScaleFactor:1.5}),p=await c.newPage();p.setDefaultTimeout(5000);const er=[];p.on('pageerror',e=>er.push(e.message));await p.route(/googleapis|gstatic/,r=>r.abort());
 await p.addInitScript(()=>{if(location.protocol==='http:')localStorage['waktu-open']='{"all":true,"goals":true}'});await p.goto('about:blank');await p.goto('http://localhost:8767/');await p.waitForSelector('.tile');const w8=()=>p.waitForTimeout(120),back=async()=>{await p.evaluate(()=>history.back());await p.waitForTimeout(250)};
 const view=()=>p.evaluate(()=>document.querySelector('#nav .on')?.dataset.v||'settings'),sheets=()=>p.locator('.sheet').count();
 const shot=n=>p.screenshot({path:`${D}u${w}${cs[0]}-${n}.png`});await shot('timer');
 if(w<500){const s=await p.evaluate(()=>[...document.querySelectorAll('.nm')].map(x=>[x.textContent,parseFloat(getComputedStyle(x).fontSize),x.scrollWidth>x.clientWidth+1]));assert(s.every(x=>x[1]>=11&&!x[2]),JSON.stringify(s.filter(x=>x[1]<11||x[2])));console.log('grid',await p.evaluate(()=>{const l=[...document.querySelectorAll('.tile')].pop().getBoundingClientRect();return [Math.round(l.height),Math.round(l.bottom),nav.getBoundingClientRect().top]}))}
 // Back: lembar -> detail -> tab -> Timer -> keluar
 await p.click('[data-v=report]');await w8();await p.locator('.bars [data-detail=kerja]').last().click();await w8();await p.locator('.yg,[data-do=back]').first().waitFor();
 await p.click('[data-do=rpick]');await w8();assert.equal(await sheets(),1);await back();assert.equal(await sheets(),0);assert.equal(await p.locator('[data-do=back]').count(),1);await back();assert.equal(await p.locator('[data-do=back]').count(),0);assert.equal(await view(),'report');await back();assert.equal(await view(),'timer');
 // buka-tutup lewat tombol tidak menyisakan entri: satu Back dari Timer langsung keluar
 await p.click('[data-do=settings]');await w8();await p.click('[data-do=closeSettings]');await p.waitForTimeout(300);await p.click('[data-v=history]');await p.click('[data-v=timer]');await p.waitForTimeout(500);
 await p.click('[data-act=internet]');await w8();assert.equal(await sheets(),1);await back();assert.equal(await sheets(),0);assert.equal(await p.locator('.tile.on').count(),0);await w8();await p.evaluate(()=>history.back()).catch(()=>{});await p.waitForTimeout(500);assert.equal(p.url(),'about:blank','Back dari Timer harus keluar');
 await p.goto('http://localhost:8767/');await p.waitForSelector('.tile');
 // Settings: urut & edit, juga lewat keyboard
 await p.click('[data-do=settings]');assert(!/Edit or reorder/.test(await p.innerText('#app')));await shot('set');await p.click('[data-do=closeSettings]');


 await p.click('[data-act=nihonggo]');await p.waitForTimeout(300);await shot('on');const tb=await p.locator('#toast').boundingBox(),last=await p.locator('.tile').last().boundingBox();if(w<500)assert(tb.y>=await p.evaluate(()=>nav.getBoundingClientRect().top)-1);
 await p.click('[data-v=history]');await p.waitForTimeout(150);await p.locator('[data-entry]').first().click();const y=async s=>(await p.locator(s).first().boundingBox()).y;assert(await y('#f-s')<await y('[data-aid]'));await shot('entry');await p.click('.sheet #f-x');await p.waitForTimeout(3600);await shot('hist');await p.click('[data-hmode=week]');await shot('week');
 await p.click('[data-v=report]');await p.evaluate(()=>scrollTo(0,0));for(const k of ['day','month','year','week']){await p.click(`[data-period=${k}]`);const n=await p.locator('.cols u').count();assert(n>=1&&n<=4,k+n);await p.screenshot({path:`${D}u${w}${cs[0]}-r${k}.png`,fullPage:true});if(k==='year')assert(await p.$$eval('.bars .brow .bh>span:last-child small:last-child',r=>r.map(x=>parseInt(x.textContent)).reduce((a,b)=>a+b,0))>95);if(k==='month')assert(await p.locator('.mgw i.over b, .mgw i.short b').count())}
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(er,[]);return 'ok'};
(async()=>{const b=await chromium.launch();const r=await Promise.allSettled([go(b,360,'light'),go(b,390,'dark'),go(b,1200,'light')]);await b.close();r.forEach(x=>console.log(x.status,(x.reason?.stack||'').slice(0,600)));process.exit(r.some(x=>x.reason)?1:0)})();
