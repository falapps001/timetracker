const {chromium}=require('playwright');const assert=require('assert');const D=__dirname+'/';
const web=async(b,width,colorScheme,n)=>{const p=await b.newPage({viewport:{width,height:800},colorScheme});p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/googleapis|gstatic/,r=>r.abort());await p.goto('http://localhost:8767/');await p.waitForSelector('.tile');await p.click('[data-v=report]');await p.click('[data-do=compare]');
 const chips=()=>p.innerText('.cmp2'),row=async l=>(await p.locator('.cmpt tr',{hasText:l}).innerText()).replace(/\s+/g,' ');
 assert.match(await chips(),/1 Nov – 30 Nov[\s\S]*1 Dec – 30 Dec/);assert.match(await p.innerText('#cr .fn'),/29 in A, 29 in B\. Today is not counted/);await p.waitForTimeout(250);await p.screenshot({path:D+n+'a.png'});console.log(await p.innerText('#cr'));
 // dua minggu yang isinya diketahui: 14-20 Des (nihonggo x1.3? ) dan 21-27 Des
 const day=async(d,m=11)=>p.click(`[data-pick="${await p.evaluate(([d,m])=>+new Date(2026,m,d),[d,m])}"]`);
 await p.click('[data-cmp="1"]');await p.click('.quick >> text="Last week"');assert.match(await chips(),/21 Dec – 27 Dec/);
 await p.click('[data-cmp="0"]');await p.click('.quick >> text="This month"');await p.click('[data-cmp="0"]');await day(20);await day(14);assert.match(await chips(),/14 Dec – 20 Dec/);
 // 7 hari vs 7 hari: Scroll 18:12 dan 14:00 -> 2:36 dan 2:00
 assert.equal(await row('Scroll Gajelas'),'📱 Scroll Gajelas 2:36 2:00 ↓ 0:36');assert.equal(await p.locator('.cmpt tr',{hasText:'Scroll Gajelas'}).locator('.up').count(),1);
 assert.equal(await row('Nihonggo'),'⛩️ Nihonggo 0:27 0:45 ↑ 0:18');assert.match(await row('Makan'),/–$/);assert.match(await row('Productive'),/\d+% \d+% ↑ \d+%/);
 // panjang berbeda tetap adil: 1 hari kerja vs seminggu; batal lewat panah
 await p.click('[data-cmp="0"]');await p.click('[data-x=back]');assert.match(await chips(),/14 Dec – 20 Dec/);
 await p.click('[data-cmp="0"]');await day(23);await p.click('text=Only this day');assert.match(await row('Scroll Gajelas'),/2:00 2:00 –/);
 await p.click('[data-cmp="0"]');await p.click('.quick >> text="Last year"');assert.match(await p.innerText('#cr'),/No entries in period A/);
 await p.click('#f-x');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errs,[])};
(async()=>{const b=await chromium.launch();const rs=await Promise.allSettled([web(b,360,'light','c1'),web(b,1200,'dark','c2')]);await b.close();rs.forEach(r=>console.log(r.status,r.reason||''));process.exit(rs.some(r=>r.reason)?1:0)})();
