// tur fitur di data contoh: setiap langkah terlihat, bisa dicoba, dan bisa dilanjutkan
const {chromium}=require('playwright'),assert=require('assert');
const buka=async(b,W,h,cs)=>{const p=await b.newPage({viewport:{width:W,height:h},colorScheme:cs}),er=[];p.setDefaultTimeout(9000);p.on('pageerror',e=>er.push(e.message));await p.route(/googleapis|gstatic/,r=>r.abort());
await p.goto('http://localhost:8771/');await p.click('[data-do=demo]');await p.waitForSelector('.tcard');
return{p,er,n:await p.evaluate(()=>import('./tour.js').then(m=>m.STEPS.length))}};
// 1. semua langkah terlihat, dan tur bisa ditutup dengan berbagai cara
const lihat=async(...a)=>{const{p,er,n}=await buka(...a),W=a[1];const bad=[];
for(let i=0;i<n;i++){await p.waitForTimeout(260);const s=await p.evaluate(async i=>{const {STEPS}=await import('./tour.js'),r=e=>{const q=document.querySelector(e).getBoundingClientRect();return{t:q.top,b:q.bottom,l:q.left,r:q.right,h:q.height}};
 return{title:document.querySelector('#tT').textContent,want:STEPS[i].title,at:STEPS[i].at.length,none:document.querySelector('.tspot').classList.contains('none'),s:r('.tspot'),c:r('.tcard'),H:innerHeight,W:innerWidth,cut:[...document.querySelectorAll('.tbtns button')].some(b=>b.getBoundingClientRect().right>document.querySelector('.tcard').getBoundingClientRect().right-8||b.scrollWidth>b.clientWidth),sw:document.documentElement.scrollWidth,open:STEPS[i].go.open&&!document.querySelector(`[data-fold=${STEPS[i].go.open}]`)?.open}},i);
 assert.equal(s.title,s.want);const vis=Math.min(s.s.b,s.H)-Math.max(s.s.t,0),ov=Math.max(0,Math.min(s.s.b,s.c.b)-Math.max(s.s.t,s.c.t));const free=(vis-ov)/Math.min(s.s.h,s.H);
 const f=[];if(s.none)f.push('tanpa sorotan');if(!s.none&&(free<.45||s.s.r<20||s.s.l>s.W-20))f.push('tertutup '+free.toFixed(2));if(s.c.t<0||s.c.b>s.H||s.c.l<0||s.c.r>s.W)f.push('kartu keluar');if(s.sw>s.W)f.push('melebar');if(s.cut)f.push('tombol terpotong');if(!s.none&&s.s.b>s.c.t+6)f.push('judul tertutup '+Math.round(s.c.b-s.s.t));if(s.open)f.push('kartu tidak terbuka');
 if(f.length)bad.push(`${i+1} ${s.title}: ${f}`);if(i<n-1)await p.click('#tN')}
assert.deepEqual(bad,[]);
await p.click('#tN');assert(!await p.locator('.tour').count());assert(await p.locator('.tile.on').isVisible());assert.equal(await p.evaluate(()=>document.querySelectorAll('[inert]').length),0);
await p.reload();await p.waitForSelector('.tile.on');await p.waitForTimeout(400);assert(!await p.locator('.tour').count(),'tidak muncul lagi');
const run=()=>p.evaluate(()=>import('./data.js').then(({S})=>JSON.stringify([S.entries.length,S.entries.find(x=>x.e==null).id])));const r0=await run();
await p.click('#demoT');for(let i=0;i<15;i++)await p.click('#tN');await p.click('.tskip');assert(!await p.locator('.tour').count());assert(await p.locator('.tile.on').isVisible());
await p.click('#demoT');await p.click('#tN');await p.waitForTimeout(200);await p.goBack();await p.waitForTimeout(300);assert(!await p.locator('.tour').count(),'tombol Back HP');assert(await p.locator('#demo').isVisible());
await p.click('#demoT');await p.click('#nav [data-v=report]');assert(await p.isVisible('#tP'),'teks tetap di layar lain');assert(await p.evaluate(()=>document.querySelector('.tspot').classList.contains('none')),'sorotan ikut hilang');assert(/^Tap/.test(await p.textContent('#tH')),'di luar sorotan belum dianggap dicoba');await p.keyboard.press('Escape');assert(await p.isVisible('.tile.on')&&await p.locator('.tour').count(),'kembali ke layar langkah');await p.keyboard.press('Escape');assert(!await p.locator('.tour').count());assert.equal(await run(),r0);assert(!await p.locator('.sheet').count());
assert.deepEqual(er,[])};
// 2. setiap bagian yang disorot bisa dicoba
const cobaSemua=async(...a)=>{const{p,er,n}=await buka(...a);await p.click('.tskip');
const aktif=()=>p.evaluate(()=>import('./data.js').then(({S})=>S.entries.find(x=>x.e==null)?.a)),coba=()=>p.waitForFunction(()=>document.querySelector('#tH').classList.contains('ok')),lanjut=async()=>{await p.click('#tN');await p.waitForTimeout(150);assert(await p.isVisible('#tP'))},judul=()=>p.textContent('#tT');
// setiap bagian yang bisa dipakai: ketuk sungguhan, lalu tur harus bisa dilanjutkan ke langkah berikutnya
await p.click('#demoT');let k=0;for(let i=0;i<n-1;i++){await p.waitForTimeout(120);const T=await judul();if(/^Tap the/.test(await p.textContent('#tH'))){k++;
 const [x,y]=await p.evaluate(()=>{const s=document.querySelector('.tspot').getBoundingClientRect(),c=document.querySelector('.tcard').getBoundingClientRect();let t=Math.max(s.top+5,0),b=Math.min(s.bottom-5,innerHeight);if(c.top<=t&&c.bottom>t)t=c.bottom;if(c.bottom>=b&&c.top<b)b=c.top;return[s.left+Math.min(s.width/2,60),t+Math.min((b-t)/2,30)]});
 await p.mouse.click(x,y);await coba().catch(()=>{throw Error('tidak bisa dicoba: '+T)});await p.waitForTimeout(120);
 if(/limit is used|day as a sched|Fill empty|Search|Compare|Productive,|In review/.test(T))assert(await p.locator('.sheet').count(),'lembar '+T);
 await p.waitForTimeout(260);const o=await p.evaluate(()=>{const c=document.querySelector('.tcard').getBoundingClientRect(),f=document.querySelector('.sheet form')?.getBoundingClientRect();return[c.right<=innerWidth,!f||f.bottom<=c.top+1]});assert(o[0]&&o[1],'kartu menutupi lembar '+T);assert(await p.isVisible('#tP')&&await judul()===T,'penjelasan hilang '+T)}
 await lanjut0(T)}
async function lanjut0(T){await p.click('#tN');await p.waitForTimeout(60);assert.notEqual(await judul(),T)}
await p.click('.tcard .pri');
// menahan ubin dengan jari/mouse, ketik target, simpan; lalu tombol Back HP kembali ke kartu langkah
await p.click('#demoT');await p.click('#tN');await p.waitForTimeout(100);await p.click('#tB');await p.waitForTimeout(150);const bx=await p.locator('.tspot').boundingBox();await p.mouse.move(bx.x+30,bx.y+30);await p.mouse.down();await p.waitForTimeout(900);await p.mouse.up();await coba();assert(await p.isVisible('.sheet #f-min'));
await p.goBack();await p.waitForTimeout(250);assert(!await p.locator('#tH.ok').count()&&await p.isVisible('#tP')&&!await p.locator('.sheet').count(),'Back kembali ke kartu');
await p.click('#tN');await p.click('#tN');await p.waitForTimeout(150);await p.click('.sheet #f-min');await coba();await p.fill('.sheet #f-min','9');await p.click('.sheet form .pri');await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>import('./data.js').then(({S})=>{const g=S.acts.find(a=>a.id==='d-study').goals;return g[Object.keys(g).sort().pop()].min})),9);
await lanjut();assert(await p.isVisible('.sheet #f-sess'),'lembar dibuka lagi');await p.click('.tskip');assert(!await p.locator('.sheet').count());
assert(k>35);
await p.click('#demoT');for(let i=1;i<n;i++)await p.keyboard.press('ArrowRight');await p.click('.tskip');if(await p.locator('.sheet #f-ok').count())await p.click('#f-ok');await p.waitForSelector('.hello');assert.deepEqual(er,[])};
(async()=>{const b=await chromium.launch();const r=await Promise.allSettled([[390,800,'dark'],[1200,800,'light']].flatMap(x=>[lihat(b,...x),cobaSemua(b,...x)]));await b.close();r.forEach(x=>x.reason&&console.log('rejected',(x.reason.stack||'').slice(0,700)));process.exit(r.some(x=>x.reason)?1:0)})()
