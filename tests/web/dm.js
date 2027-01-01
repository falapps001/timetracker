// mode data contoh: terpisah dari catatan asli, widget Android tidak ikut berubah; akun lama di perangkat baru
const {chromium}=require('playwright');const assert=require('assert');
(async()=>{const b=await chromium.launch();try{for(const [w,h] of [[360,740],[1200,800]]){
const p=await b.newPage({viewport:{width:w,height:h}}),er=[];p.setDefaultTimeout(12000);p.on('pageerror',e=>er.push(e.message));await p.route(/googleapis|gstatic/,r=>r.abort());
await p.addInitScript(()=>{const N=window.N={states:[],acks:[],docs:0,fixed:0};N.ops=JSON.parse(localStorage.getItem('uji-ops')||'[]');
 window.Capacitor={isNativePlatform:()=>true,Plugins:{TimeNative:{addListener(){}}},nativePromise:async(_,m,o)=>{
  if(m==='push'){N.acks.push(o.ack);N.ops=N.ops.filter(x=>x.k>o.ack);localStorage.setItem('uji-ops',JSON.stringify(N.ops));if(N.ops.length)return{ops:structuredClone(N.ops)};if(o.state)N.states.push(JSON.parse(o.state));return{}}
  if(m==='saveDoc')N.docs++;if(m==='fix')N.fixed++;return m==='status'?{notif:false,battery:true,model:'Uji'}:{}}}});
const S=f=>p.evaluate(`import('./data.js').then(({S})=>(${f})(S))`),noX=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
const masuk=async()=>{await p.click('[data-do=demo]');await p.waitForSelector('#demo:not([hidden])');await p.waitForSelector('.tile.on')};
await p.goto('http://localhost:8771/');await p.waitForSelector('.hello');await noX();
const umum=await p.innerText('.grid');assert(/Work/.test(umum)&&/Sleep/.test(umum)&&!/Bokep|Kerja|Ngasoh/.test(umum));
// ketukan widget yang belum terkirim tidak boleh masuk ke data contoh lalu hilang
await masuk();assert(await S('S=>S.entries.length')>5000);await noX();assert(!await p.locator('.hello').count());
await p.evaluate(()=>{N.ops=[{k:1,id:'w1',u:Date.now(),rec:{a:'d-sleep',s:Date.now()-6e5,e:Date.now(),n:'',l:0,w:''}}];localStorage.setItem('uji-ops',JSON.stringify(N.ops));document.dispatchEvent(new Event('visibilitychange'))});
await p.reload();await p.waitForSelector('.tile.on');await p.waitForTimeout(500);assert.deepEqual(await p.evaluate(()=>[N.states.length,N.acks.length,N.docs,N.fixed,N.ops.length]),[0,0,0,0,1]);
for(const v of ['history','report']){await p.click(`[data-v=${v}]`);await p.waitForTimeout(150);await p.evaluate(()=>scrollTo(0,300));await p.waitForTimeout(150);assert(await p.evaluate(()=>{const d=document.querySelector('.demob').getBoundingClientRect(),s=document.querySelector('.stick').getBoundingClientRect();return d.top===0&&s.top>=d.bottom}),v);await noX()}
await p.click('[data-v=timer]');await p.click('[data-do=settings]');const set=await p.innerText('.set');assert(/Off for sample data/.test(set)&&!/Data and backup/.test(set));await p.click('[data-do=closeSettings]');
// catatan sendiri di mode contoh: ditanya dulu
await p.click('.tile[data-act=d-hobby]');await p.waitForSelector('.tile.on[data-act=d-hobby]');await p.waitForTimeout(300);await p.click('#demoX');assert.match(await p.innerText('.sheet'),/1 entry you added/);await p.click('#f-x');assert(await p.isVisible('#demo'));
// contoh dari hari lain: yang memuat catatan sendiri dipertahankan
const basi=()=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('waktu-demo',1);q.onsuccess=()=>{const t=q.result.transaction('kv','readwrite');t.objectStore('kv').put('2020-01-01','demoDay');t.oncomplete=()=>{q.result.close();r()}}}));
await basi();await p.reload();await p.waitForSelector('.tile.on[data-act=d-hobby]');
await p.click('#demoX');await p.click('#f-ok');await p.waitForFunction(()=>window.N?.states.length&&!document.querySelector('.hello')&&document.querySelector('#demo').hidden);
assert.deepEqual(await S('S=>S.entries.map(x=>x.id)'),['w1']);   // ketukan widget tadi masuk ke catatan asli
assert(!(await p.evaluate(()=>indexedDB.databases())).some(d=>d.name==='waktu-demo'));assert.equal(await p.evaluate(()=>Object.keys(localStorage).filter(k=>/^(waktu-demo|tt-demo)/.test(k)).length),0);
// akun lama di perangkat baru: nama lama kembali, bawaan umum hilang kecuali yang sudah dipakai
const r=await p.evaluate(async()=>{const {S,adoptOld}=await import('./data.js');const kirim=[];const baru=adoptOld(kirim);S.entries.push({id:'x',a:'sholat',s:1,e:2});const ya=adoptOld(kirim),lagi=adoptOld(kirim);return{baru,ya,lagi,ids:S.acts.map(a=>a.id),nama:S.acts.find(a=>a.id==='sholat').name,kirim:kirim.map(o=>o.id)}});
assert.deepEqual([r.baru,r.ya,r.lagi,r.nama],[false,true,false,'Sholat']);assert.equal(r.ids.length,27);assert.equal(r.ids.at(-1),'d-sleep');assert.deepEqual(r.kirim,['d-sleep']);
// semua aktivitas lama sudah ada, dan bawaan umum telanjur terkirim ke server: yang belum dipakai dan belum diubah tetap dibuang
const t=await p.evaluate(async()=>{const {S,adoptOld,DEFAULT_ACTS}=await import('./data.js');S.acts=S.acts.filter(a=>!a.id.startsWith('d-'));
  S.acts.forEach(a=>{a.u=5});DEFAULT_ACTS.forEach((d,i)=>S.acts.splice(i*2,0,{...d,u:9,order:i,...(d.id==='d-study'?{goals:{'2026-01-05':{min:3,max:0}}}:{})}));const ya=adoptOld([]);return{ya,lagi:adoptOld([]),d:S.acts.filter(a=>a.id.startsWith('d-')).map(a=>a.id),n:S.acts.length}});
assert.deepEqual(t,{ya:true,lagi:false,d:['d-study','d-sleep'],n:28});
assert.deepEqual(er,[]);await p.close()}
// contoh lama tanpa catatan sendiri diisi ulang
const p=await b.newPage();await p.route(/googleapis|gstatic/,r=>r.abort());await p.goto('http://localhost:8771/');await p.click('[data-do=demo]');await p.waitForSelector('.tile.on');
await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('waktu-demo',1);q.onsuccess=()=>{const t=q.result.transaction(['kv','entries'],'readwrite');t.objectStore('kv').put('2020-01-01','demoDay');t.objectStore('entries').delete('sample-run');t.oncomplete=()=>{q.result.close();r()}}}));
await p.reload();await p.waitForSelector('.tile.on');await p.click('#demoX');await p.waitForSelector('.hello');console.log('dm ok')}finally{await b.close()}})().catch(e=>{console.log(e.stack.slice(0,900));process.exit(1)})
