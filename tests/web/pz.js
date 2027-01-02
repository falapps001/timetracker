// zoom History dengan dua jari dan Ctrl + scroll
const {chromium}=require('playwright');const assert=require('assert');
const go=async(b,w,h,mode)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:w<1000}),p=await c.newPage(),er=[];p.setDefaultTimeout(9000);p.on('pageerror',e=>er.push(e.message));await p.route(/googleapis|gstatic/,r=>r.abort());
await p.goto('http://localhost:8769/');await p.waitForSelector('.tile');await p.waitForTimeout(1200);await p.click('[data-v=history]');await p.click(`[data-hmode=${mode}]`);await p.click('[data-day="-1"]');await p.waitForTimeout(300);
const cdp=await c.newCDPSession(p),x=Math.round(w/2),touch=(type,ys)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:ys.map((y,id)=>({x,y,id}))});
const st=y=>p.evaluate(y=>{const l=document.querySelector('.lane'),r=l.getBoundingClientRect(),e=[...document.querySelectorAll('.ev')].map(e=>[parseFloat(e.style.top),parseFloat(e.style.height)]);return{H:r.height/24,jam:(y-r.top)/(r.height/24),z:document.querySelector('[data-do=zoom] b').textContent,e,vis:visualViewport.scale,lembar:!!document.querySelector('.sheet'),x:document.documentElement.scrollWidth<=innerWidth}},y);
await p.evaluate(()=>scrollTo(0,500));await p.waitForTimeout(100);const mid=Math.round(h/2),a=await st(mid);assert.equal(a.z,'1×');
// buka: 100px menjadi 300px; selama itu gambar ulang dari luar ditunda
const ev=await p.$('.ev');await touch('touchStart',[mid-50,mid+50]);for(let d=60;d<=150;d+=10)await touch('touchMove',[mid-d,mid+d]);
await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));assert(await ev.evaluate(e=>e.isConnected),'jadwal diganti saat mencubit');
const m=await st(mid);assert(Math.abs(m.H-168)<1,'H '+m.H);assert(Math.abs(m.jam-a.jam)<.05,`jam ${a.jam} ${m.jam}`);
await touch('touchEnd',[mid-150]);await touch('touchEnd',[]);await p.waitForTimeout(450);assert(!await ev.evaluate(e=>e.isConnected));
const n=await st(mid);assert.equal(n.z,'3×');assert(Math.abs(n.jam-a.jam)<.05);assert.equal(n.vis,1,'halaman ikut membesar');assert(!n.lembar,'form terbuka');assert(n.x);
n.e.forEach(([t,g],i)=>assert(Math.abs(t-m.e[i][0])<4&&Math.abs(g-m.e[i][1])<1,`loncat ${i} ${g} ${m.e[i][1]}`));
// tutup sampai batas
await touch('touchStart',[mid-150,mid+150]);for(let d=140;d>=20;d-=10)await touch('touchMove',[mid-d,mid+d]);await touch('touchEnd',[]);await p.waitForTimeout(450);assert.equal((await st(mid)).z,'1×');
// ketukan dan geser satu jari tetap normal
await p.locator('.ev').last().scrollIntoViewIfNeeded();await p.locator('.ev').last().tap();await p.waitForSelector('.sheet');await p.click('.sheet #f-x');await p.waitForFunction(()=>!document.querySelector('.sheet'));
// Ctrl + scroll
await p.evaluate(()=>scrollTo(0,500));await p.waitForTimeout(100);const r0=await st(mid);await p.mouse.move(x,mid);await p.keyboard.down('Control');for(let i=0;i<4;i++)await p.mouse.wheel(0,-100);await p.keyboard.up('Control');await p.waitForTimeout(400);
const r=await st(mid);assert.equal(r.z,'3.3×');assert(Math.abs(r.jam-r0.jam)<.05);await p.mouse.wheel(0,100);await p.waitForTimeout(150);assert.equal((await st(mid)).z,'3.3×');
// tombol naik ke langkah berikutnya, dan pilihan diingat
await p.click('[data-do=zoom]');assert.equal((await st(mid)).z,'4×');await p.reload();await p.waitForSelector('.tile');await p.click('[data-v=history]');assert.equal((await st(mid)).z,'4×');await p.click('[data-do=zoom]');await p.click('[data-do=zoom]');assert.equal((await st(mid)).z,'1×');
assert.deepEqual(er,[]);console.log('ok',w,mode)};
(async()=>{const b=await chromium.launch();const r=await Promise.allSettled([go(b,390,800,'day'),go(b,390,800,'week'),go(b,820,1100,'week')]);await b.close();r.forEach(x=>x.reason&&console.log('rejected',(x.reason.stack||'').slice(0,600)));process.exit(r.some(x=>x.reason)?1:0)})()
