const {chromium}=require('playwright');const assert=require('assert');const D=__dirname+'/';
const web=async(b,width,colorScheme,n)=>{const p=await b.newPage({viewport:{width,height:800},colorScheme});p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/googleapis|gstatic/,r=>r.abort());await p.addInitScript(()=>{if(!localStorage['waktu-open'])localStorage['waktu-open']='{\"goals\":true,\"all\":true}'});await p.goto('http://localhost:8767/');await p.waitForSelector('.tile');assert.equal(await p.locator('.gap').count(),0);
 await p.click('[data-v=history]');const labels=()=>p.$$eval('.gap',g=>g.map(x=>x.title));const L=await labels();console.log(L);
 const pick=async a=>{if(!await p.locator(`[data-aid=${a}]`).count())await p.click('#f-all');await p.click(`[data-aid=${a}]`)};const G=t=>p.locator(`.gap[title^="Empty ${t}"]`);
 await p.screenshot({path:D+n+'a.png'});
 // isi penuh dengan satu ketukan, lalu Undo
 await G('18:15–19:00').click();if(!await p.locator('[data-aid=mandi]').count())await p.click('#f-all');await p.waitForTimeout(100);await p.screenshot({path:D+n+'b.png'});await p.click('[data-aid=mandi]');await p.click('.sheet .pri');
 assert.equal(await G('18:15').count(),0);assert.equal(await p.locator('.sheet').count(),0);assert.equal(await p.locator('.ev[title="Mandi 18:15–19:00"]').count(),1);
 await p.click('#toast button');assert.equal(await G('18:15–19:00').count(),1);
 // isi sebagian: sisanya tetap kosong
 await G('18:15–19:00').click();await p.fill('#f-e','18:35');await pick('mandi');await p.click('.sheet .pri');assert.equal(await G('18:35–19:00').count(),1);
 // Enter tanpa memilih aktivitas tidak menyimpan
 await G('18:35–19:00').click();await p.press('#f-n','Enter');assert.equal(await p.locator('.sheet').count(),1);await p.click('#f-x');
 // celah < 15 menit tidak ditampilkan (07:48–08:00)
 assert(!L.some(t=>/07:48/.test(t)));
 // sedang berjalan: tidak ada celah sampai sekarang; besok kosong sampai "now"
 await p.click('[data-hmode=week]');assert.equal(await p.locator('.gap').count(),0);await p.click('[data-hmode=day]');
 // hari kosong penuh 24 jam bisa disimpan; sebelum catatan pertama tidak ada celah
 await p.evaluate(async()=>{const m=await import('/data.js');const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-1);const a=+d,z=a+864e5;m.S.entries=m.S.entries.filter(x=>x.e<=a||x.s>=z);await m.commit()});
 await p.click('[data-day="-1"]');assert.equal((await labels()).length,1);await p.locator('.gap').click({position:{x:60,y:300}});await pick('tidur');await p.click('.sheet .pri');assert.equal(await p.locator('.gap').count(),0);assert.match(await p.locator('.ev').getAttribute('title'),/Tidur 00:00–00:00/);
 await p.evaluate(async()=>{const m=await import('/data.js');const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-2);m.S.entries=m.S.entries.filter(x=>x.s>=+d);await m.commit()});
 await p.click('[data-day="-1"]');console.log(await labels());assert((await labels()).every(t=>!/Empty 0|Empty 1[01]/.test(t)));await p.click('[data-day="-1"]');assert.equal((await labels()).length,0);
 // sunting biasa tidak berubah
 await p.click('[data-day="1"]');await p.locator('.ev').first().click();assert.equal(await p.locator('.sheet .pri').count(),1);assert.equal(await p.locator('.pick .sel').count(),1);await p.click('.sheet .pri');
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errs,[])};
(async()=>{const b=await chromium.launch();const rs=await Promise.allSettled([web(b,390,'light','g1'),web(b,1200,'dark','g2')]);await b.close();rs.forEach(r=>console.log(r.status,r.reason||''));process.exit(rs.some(r=>r.reason)?1:0)})();
