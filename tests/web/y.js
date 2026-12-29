const {chromium}=require('playwright');const assert=require('assert');const D=__dirname+'/';
const web=async(b,width,colorScheme,n)=>{const p=await b.newPage({viewport:{width,height:800},colorScheme});p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/googleapis|gstatic/,r=>r.abort());await p.goto('http://localhost:8767/');await p.waitForSelector('.tile');
 await p.click('[data-v=report]');assert.equal(await p.locator('[data-fold=why]').count(),0);
 await p.click('[data-v=timer]');await p.click('[data-act=internet]');await p.waitForTimeout(250);await p.screenshot({path:D+n+'a.png'});await p.click('#f-x');assert.equal(await p.locator('.tile.on').count(),0);
 await p.click('[data-act=internet]');await p.click('[data-why=avoid]');assert.equal(await p.locator('.tile.on').getAttribute('data-act'),'internet');
 for(let i=0;i<4;i++)await p.click('#pvMin');await p.reload();await p.waitForSelector('.tile.on');
 const rec=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('waktu');q.onsuccess=()=>{const g=q.result.transaction('outbox').objectStore('outbox').getAll();g.onsuccess=()=>r(g.result.flatMap(o=>o.ops).filter(o=>o.rec?.w==='avoid'&&o.rec.e===null).length)}}));assert.equal(rec,1);
 await p.click('[data-v=report]');const w=p.locator('[data-fold=why]');assert.match(await w.innerText(),/1 time$/);await w.locator('summary').click();assert.match(await w.innerText(),/Avoiding work\s+1×\s*1:00/);
 // aktivitas biasa tidak ditanya dan tidak punya alasan
 await p.click('[data-v=timer]');await p.click('[data-act=mandi]');assert.equal(await p.locator('.sheet').count(),0);
 await p.click('[data-v=report]');assert.match(await w.innerText(),/1 time/);await p.click('[data-pnav="-1"]');console.log((await w.innerText()).replace(/\s+/g,' '));assert.match(await w.innerText(),/8 times/);await p.locator('.kinds').scrollIntoViewIfNeeded();await p.evaluate(()=>scrollTo(0,150));await p.screenshot({path:D+n+'b.png'});
 await p.evaluate(()=>{const d=document.querySelector('[data-fold=all]');d.open=true});await p.click('[data-fold=all] [data-detail=internet]');assert.match(await w.innerText(),/4 times/);
 await p.click('[data-do=back]');await p.click('[data-fold=all] [data-detail=kerja]');assert.equal(await w.count(),0);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errs,[])};
(async()=>{const b=await chromium.launch();const rs=await Promise.allSettled([web(b,360,'light','y1'),web(b,1200,'dark','y2')]);await b.close();rs.forEach(r=>console.log(r.status,r.reason||''));process.exit(rs.some(r=>r.reason)?1:0)})();
