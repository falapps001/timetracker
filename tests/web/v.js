const {chromium}=require('playwright');const assert=require('assert');const D=__dirname+'/';
const web=async(b,width,colorScheme,n)=>{const p=await b.newPage({viewport:{width,height:800},colorScheme});p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/googleapis|gstatic/,r=>r.abort());await p.addInitScript(()=>{if(!localStorage['waktu-open'])localStorage['waktu-open']='{"all":true,"goals":false}'});await p.goto('http://localhost:8767/');await p.waitForSelector('.tile');
 const open=async id=>{await p.click('[data-v=report]');await p.locator(`[data-fold=all] [data-detail=${id}]`).click()};const f=k=>p.locator(`[data-fold=${k}]`);
 await open('scroll-gajelas');assert.equal(await f('sleep').count(),0);await f('year').locator('summary').click();assert.match(await f('year').innerText(),/Year 2026\s+59 days with Scroll/);
 assert.equal(await p.locator('.yg i[data-yd]').count(),364);assert.equal(await p.locator('.yg .fut').count(),1);
 const c=p.locator('.yg i[data-yd]').last();await c.click();assert.match(await p.innerText('#ydOut'),/30 Dec · 0:45/);await f('year').scrollIntoViewIfNeeded();await p.waitForTimeout(100);await f('year').screenshot({path:D+n+'y.png'});
 await p.click('#ydOut [data-goto]');assert.match(await p.innerText('.dtitle'),/30 Dec/);
 await open('tidur');await p.click('[data-pnav="-1"]');const s=f('sleep');await s.locator('summary').click();const t=await s.innerText();
 assert.match(t,/Nights under 6:00\s+2 of 7\s*0:45 short/);assert.equal(await p.locator('.slp .strip').count(),7);await s.screenshot({path:D+n+'s.png'});
 // tidur lewat tengah malam, terbangun sebentar, dan tidur siang
 await p.evaluate(async()=>{const m=await import('/data.js');const d=new Date();d.setHours(0,0,0,0);const o=+d,H=36e5;m.S.entries=m.S.entries.filter(x=>x.e&&x.e<=o-48*H);
  const add=(a,b)=>m.S.entries.push({id:m.uid(),a:'tidur',s:o+a*H,e:o+b*H,n:''});add(-2,3);add(3.5,6);add(13,14);add(-25,-18);await m.commit()});
 await p.click('[data-v=report]');await p.locator('[data-fold=all] [data-detail=tidur]').click();await p.click('[data-pnav="1"]');const u=await s.innerText();
 assert.match(u,/Bedtime ±0:30 · wake-up ±0:00/);assert.match(u,/Average bedtime\s+22:30/);assert.match(u,/Wed 30\s+8:30/);assert.match(u,/Tue 29\s+7:00/);
 for(const k of ['month','year','day'])await p.click(`[data-period=${k}]`);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errs,[])};
(async()=>{const b=await chromium.launch();const rs=await Promise.allSettled([web(b,360,'light','v1'),web(b,1200,'dark','v2')]);await b.close();rs.forEach(r=>console.log(r.status,r.reason||''));process.exit(rs.some(r=>r.reason)?1:0)})();
