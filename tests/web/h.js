const box=async l=>{for(let i=0;i<5;i++){const b=await l.boundingBox();if(b)return b}};
const {chromium}=require('playwright');const assert=require('assert');const D=__dirname+'/';
const ui=async(b,width,colorScheme,n)=>{const p=await b.newPage({viewport:{width,height:900},colorScheme});p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/googleapis|gstatic/,r=>r.abort());await p.addInitScript(()=>{if(!localStorage['waktu-open'])localStorage['waktu-open']='{\"goals\":true,\"all\":true}'});await p.goto('http://localhost:8767/');await p.waitForSelector('.tile');
 const hist=async()=>{await p.click('[data-v=report]');await p.locator('[data-detail=scroll-gajelas]').first().click();const w=p.locator('[data-fold=weeks]');if(!await w.evaluate(e=>e.open)){assert(!/max 16h/.test(await w.innerText()));await w.locator('summary').click()}return w.innerText()};
 const a=await hist();if(n==='h1')console.log(a);assert.match(a,/Reached 2 of 6/);assert.match(a,/max 16h/);assert.match(a,/max 8h/);assert.equal((a.match(/No goal yet/g)||[]).length,2);
 await p.locator('[data-fold=weeks]').screenshot({path:D+n+'.png'});
 assert.match(a,/Best streak: 2 weeks/);assert(!/🔥/.test(a));
 const sk=async(id,re)=>{await p.click('[data-do=back]');await p.locator(`[data-detail=${id}]`).first().click();const x=await p.innerText('[data-fold=weeks] summary');assert.match(x,re)};
 await sk('self-development',/🔥 6-week streak · best 6/);await p.locator('[data-fold=weeks] summary').click();await p.locator('[data-fold=weeks]').screenshot({path:D+n+'s.png'});
 // satu minggu di tengah gagal: rangkaian putus, rekor tetap
 await p.evaluate(async()=>{const m=await import('/data.js');const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7-14);const a=+d,z=a+7*864e5;window.__cut=m.S.entries.filter(x=>x.a==='self-development'&&x.s>=a&&x.s<z);m.S.entries=m.S.entries.filter(x=>!window.__cut.includes(x));await m.commit()});
 await sk('self-development',/🔥 1-week streak · best 4/);await p.evaluate(async()=>{const m=await import('/data.js');m.S.entries.push(...window.__cut);await m.commit()});
 // ubah batas minggu ini: riwayat tidak boleh berubah
 await p.click('[data-v=timer]');const q=(await box(p.locator('[data-act=scroll-gajelas]')));await p.mouse.move(q.x+20,q.y+20);await p.mouse.down();await p.waitForTimeout(600);await p.mouse.up();
 assert.equal(await p.inputValue('#f-max'),'8');await p.fill('#f-max','4');if(n==='h1')await p.screenshot({path:D+'h-edit.png'});await p.click('.sheet .pri');
 assert.equal(await hist(),a);await p.reload();await p.waitForSelector('.tile');assert.equal(await hist(),a);
 await p.click('[data-do=back]');assert.match(await p.innerText('.bars'),/max 4h/);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errs,[])};
(async()=>{const b=await chromium.launch();const rs=await Promise.allSettled([ui(b,390,'light','h1'),ui(b,1200,'dark','h2')]);await b.close();rs.forEach(r=>console.log(r.status,r.reason||''));process.exit(rs.some(r=>r.reason)?1:0)})();
