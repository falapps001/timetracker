// jembatan Android dengan sisi Android palsu: salinan data, ketukan widget, rute, izin, simpan berkas
const {chromium}=require('playwright');const assert=require('assert');(async()=>{const b=await chromium.launch();try{const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(9000);const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()==='warning'&&er.push(m.text()));await p.route(/googleapis|gstatic/,r=>r.abort());
await p.addInitScript(()=>{const N=window.N={ops:[],states:[],acks:[],docs:[],fixed:[],notif:false,route:{},fns:[]};
 window.Capacitor={isNativePlatform:()=>true,Plugins:{TimeNative:{addListener:(e,f)=>N.fns.push(f)}},nativePromise:async(pl,m,o)=>{
  if(m==='push'){N.acks.push(o.ack);N.ops=N.ops.filter(x=>x.k>o.ack);if(N.ops.length)return {ops:structuredClone(N.ops)};if(o.state)N.states.push(JSON.parse(o.state));return {}}
  if(m==='status')return {notif:N.notif,battery:false,model:'Uji HP'};if(m==='route'){const r=N.route;N.route={};return r}if(m==='saveDoc'){N.docs.push(o);return {}}if(m==='fix'){N.fixed.push(o.what);return {}}}}});
await p.goto('http://localhost:8769/');await p.waitForSelector('.tile');await p.waitForFunction(()=>N.states.length&&N.fixed.length);
let s=await p.evaluate(()=>N.states.at(-1));assert(s.acts.length>5&&s.entries.length>20&&s.first.kerja&&s.nt.sel.length&&s.auth===null);assert.equal(s.entries.filter(x=>x.e===null).length,1);assert.deepEqual(await p.evaluate(()=>N.fixed),['notif']);
const kini=()=>p.evaluate(async()=>{const {S}=await import('./data.js');return S.entries.filter(x=>x.e==null).map(x=>x.a+':'+x.id+':'+(x.l||0))});
// widget mengganti timer: berhenti + mulai
await p.evaluate(()=>{const r=N.states.at(-1).entries.find(x=>x.e===null),t=Date.now();N.ops.push({k:1,id:r.id,u:t,rec:{...r,e:t}},{k:2,id:'w1',u:t,rec:{a:'kerja',s:t,e:null,n:'',l:25,w:''}});N.fns.forEach(f=>f())});
await p.waitForFunction(()=>N.acks.at(-1)===2);assert.deepEqual(await kini(),['kerja:w1:25']);await p.waitForSelector('.cap >> text=Kerja');await p.waitForFunction(()=>N.states.at(-1).entries.some(x=>x.id==='w1'));
// dihapus (< 1 menit), lalu pengiriman ulang dari Android tidak menghidupkan apa pun
await p.evaluate(()=>{N.ops.push({k:3,id:'w1',u:Date.now(),rec:null});N.fns.forEach(f=>f())});await p.waitForFunction(()=>N.acks.at(-1)===3);assert.deepEqual(await kini(),[]);
// ketukan di aplikasi sampai ke Android
await p.click('[data-act=tidur]');await p.waitForFunction(()=>N.states.at(-1).entries.some(x=>x.a==='tidur'&&x.e===null));
// tersimpan: masih ada setelah dimuat ulang
await p.reload();await p.waitForSelector('.tile');assert.equal((await kini())[0].split(':')[0],'tidur');
// dibuka dari notifikasi
await p.evaluate(()=>{N.route={view:'report',at:Date.now()-7*864e5};document.dispatchEvent(new Event('visibilitychange'))});await p.waitForSelector('[data-v=report].on, [data-v=report][aria-current]');assert.match(await p.innerText('body'),/21 .*27 Dec/);
await p.click('[data-v=timer]');await p.click('[data-do=settings]');await p.click('#setNotif summary, summary:has-text("Notifications")');assert(await p.locator('[data-do=perm]').count()>=2);await p.locator('[data-do=perm]').first().click();await p.waitForFunction(()=>N.fixed.length>0);
await p.click('summary:has-text("Backup"), summary:has-text("Data")');const d0=await p.evaluate(()=>N.docs.length);await p.click('[data-do=json]');await p.waitForFunction(n=>N.docs.length>n,d0);
const f=await p.evaluate(()=>N.docs.at(-1));assert.match(f.name,/\.json$/);assert(JSON.parse(Buffer.from(f.data,'base64')).entries.length>100);await p.waitForFunction(()=>/Documents\/Time Tracker/.test(document.querySelector('#toast').textContent));
assert.deepEqual(er,[]);console.log('na ok')}finally{await b.close()}})().catch(e=>{console.log(e.stack.slice(0,900));process.exit(1)})
