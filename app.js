
import * as Data from './data.js';
import { HOW, FEAT } from './help.js';
import { startTour, touring, backTour } from './tour.js';
import * as Native from './native.js';
const { S, sync } = Data;
const KEY=Data.DB, DAY=864e5;
const COLORS=['#4F7CE8','#3F6FB5','#56789F','#2B9BC9','#2A9DA8','#1F9D8A','#2E9E6E','#3F8F4D','#6E8F3A','#B8860B','#C98A1E','#D9822B','#C96B2E','#A0794F','#D9534F','#E5484D','#9E3B4E','#C9579A','#E07BA6','#8B6FD6','#7A4FC9','#7C6FB0','#5B5BD6','#6C8EBF','#607D8B','#6B7584'];
const EMO=['💼','🌱','🧭','⛩️','🕌','🍽️','😴','🚿','👔','🛵','📱','🚬','🔞','🍳','🧹','🧺','🛒','👥','👨‍👩‍👧','📖','🌐','🔬','🎹','🧴','📁','❤️',
  '📚','✍️','💻','🧠','🏃','🏋️','⚽','🚗','🚌','☕','🎮','📺','🎵','🎨','📞','🧘','💊','🩺','🙏','🌳','🐱','💰','🛠️','✈️','🎬','🍿','💤','⭐'];

const $=s=>document.querySelector(s);
const pad=n=>String(n).padStart(2,'0');
const uid=Data.uid;
const sod=t=>{const d=new Date(t);d.setHours(0,0,0,0);return +d};
const addD=(t,n)=>{const d=new Date(t);d.setDate(d.getDate()+n);return +d};
const hm=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())};
const dur=(ms,sec)=>{ms=Math.max(0,ms);const s=Math.floor(ms/1e3),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return sec?`${h}:${pad(m)}:${pad(s%60)}`:`${h}:${pad(m)}`};
const ov=(x,a,b)=>Math.max(0,Math.min(x.e??Date.now(),b)-Math.max(x.s,a));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtDay=t=>new Date(t).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}).replace(',','');
const plural=(n,one,many)=>`${n} ${n===1?one:many}`;
const fmtShort=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'});

// warna aktivitas, digelapkan seperlunya supaya teks putih di atasnya terbaca (kontras minimal 4,6)
const solidC={},solid=c=>solidC[c]??=(()=>{
  const v=/^#[0-9a-f]{6}$/i.test(c)?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)):null;if(!v)return c;
  const lum=k=>v.reduce((s,x,i)=>{x=x*k/255;return s+[.2126,.7152,.0722][i]*(x<=.03928?x/12.92:((x+.055)/1.055)**2.4)},0);
  let k=1;while(1.05/(lum(k)+.05)<4.6)k-=.02;return `rgb(${v.map(x=>Math.round(x*k))})`})();
/* ---------- data (lihat data.js) ---------- */
const U={open:(()=>{try{return JSON.parse(localStorage.getItem(KEY+'-open'))||{}}catch{return {}}})(),zoom:(()=>{try{return +localStorage.getItem(KEY+'-zoom')||1}catch{return 1}})(),hmode:(()=>{try{return localStorage.getItem(KEY+'-mode')||'day'}catch{return 'day'}})(),view:'timer',day:sod(Date.now()),period:'week',anchor:Date.now()};
const acts=()=>S.acts.filter(a=>!a.hidden);
const act=id=>S.acts.find(a=>a.id===id)||{name:'?',icon:'·',color:'#888'};
const runs=()=>S.entries.filter(x=>x.e==null).sort((p,q)=>q.s-p.s);
function commit(){Data.commit();render()}
const store=(k,v)=>{try{localStorage.setItem(KEY+'-'+k,v)}catch{}};
// Undo hanya mengembalikan catatan yang diubah aksi ini; catatan yang sementara itu masuk dari perangkat lain tetap ada.
// Panggil sebelum aksi, lalu panggil hasilnya setelah aksi untuk mendapat fungsi undo
function trackUndo(){
  const byId=()=>new Map(S.entries.map(x=>[x.id,{...x}])),was=byId();
  return ()=>{const is=byId(),ids=[...new Set([...was.keys(),...is.keys()])].filter(id=>JSON.stringify(was.get(id))!==JSON.stringify(is.get(id)));
    return ()=>ids.forEach(id=>{const old=was.get(id),cur=S.entries.find(x=>x.id===id);
      if(!old)S.entries=S.entries.filter(x=>x!==cur);else if(cur)Object.assign(cur,{n:'',l:0,w:''},old);else S.entries.push({...old})})};
}

/* ---------- target mingguan (jam, Senin–Minggu) ---------- */
// rata-rata pemakaian per hari selama 7 hari terakhir; null bila data belum 2 hari
function paceOf(aid){
  const now=Date.now(),es=S.entries.filter(x=>x.a===aid);
  const days=Math.min(7,(now-es.reduce((m,x)=>Math.min(m,x.s),now))/DAY);
  return days<2?null:es.reduce((s,x)=>s+ov(x,now-7*DAY,now),0)/days;
}
// target yang berlaku di suatu minggu: perubahan terakhir pada atau sebelum Senin itu
const goalAt=(a,ws=weekStart(Date.now()))=>{const k=Object.keys(a.goals||{}).filter(k=>k<=Data.dayKey(ws)).sort().pop();return k?a.goals[k]:{min:0,max:0}};
// null bila aktivitas tidak punya target
function goalInfo(a,ws=weekStart(Date.now())){
  const G=goalAt(a,ws);
  if(!G.min&&!G.max)return null;
  const now=Date.now(),we=addD(ws,7),past=we<=now,t=Math.floor(S.entries.reduce((s,x)=>x.a===a.id?s+ov(x,ws,we):s,0)/6e4)*6e4; // menit penuh, supaya tercatat + sisa = target
  const lo=(G.min||0)*36e5,hi=(G.max||0)*36e5,over=!!hi&&t>hi,short=t<lo;
  const pace=past?null:paceOf(a.id),d=Math.max(0,(we-now)/DAY),last=d<=1;
  const out=pace&&hi&&!over?now+(hi-t)/pace*DAY:Infinity,warn=out<we;  // kapan batas habis bila pace tetap
  const day=sod(out)===sod(now)?'today':warn?new Date(out).toLocaleDateString('en-GB',{weekday:'short'}):'';
  const onPace=pace!=null&&(!short||t+pace*d>=lo);
  const text=over?`${dur(t-hi)} over limit`
    :warn?(hi-t<6e4?'Limit reached':`Runs out ${day} · keep to ${last?`${dur(hi-t)} today`:`${dur((hi-t)/d)}/day`}`)
    :short?(past?`${dur(lo-t)} short`:onPace?`On pace · ${dur(lo-t)} to go`:last?`${dur(lo-t)} to go today`:`Need ${dur(Math.ceil((lo-t)/d/6e4)*6e4)}/day to reach ${G.min}h`)
    :hi&&!past?`${onPace?'On pace · ':''}${dur(hi-t)} left`:lo?'Goal reached':'Within limit';
  const target=[lo&&`min ${G.min}h`,hi&&`max ${G.max}h`].filter(Boolean).join(' · ');
  return {t,hi,st:over?'over':past?(short?'short':'ok'):!hi&&!short?'ok':'run',behind:!past&&short&&!onPace?(lo-t)/Math.max(1,d):0,over,warn,cls:over||(past&&short)?'danger':warn?'soon':'',text,target,pct:Math.min(100,t/(hi||lo)*100)};
}

/* ---------- aksi utama: satu ketukan ---------- */
const MIN_KEEP=60e3; // catatan < 1 menit dianggap salah tekan dan dihapus otomatis
// target minimum yang paling tertinggal, sebagai pengganti
const swapsFor=aid=>{const on=runs().map(x=>x.a);return acts().filter(a=>a.id!==aid&&!on.includes(a.id)).map(a=>[a,goalInfo(a)])
  .filter(([,g])=>g&&g.behind).sort((p,q)=>q[1].behind-p[1].behind).slice(0,2)};
// batas minggu ini sudah habis: tanya dulu, timer lama tetap jalan sampai dijawab
const WHY=[['bored','Bored'],['tired','Tired'],['avoid','Avoiding work'],['other','Other']];
const whyL=w=>WHY.find(([k])=>k===w)?.[1]||w; // selain empat itu, w berisi teks yang diketik sendiri
const whyRows=es=>[...es.reduce((m,x)=>x.w?m.set(x.w,[...(m.get(x.w)||[]),x]):m,new Map())].sort((p,q)=>q[1].length-p[1].length);
// alasan ketikan yang terakhir dipakai menjadi tombol
const ownWhy=()=>[...new Set(S.entries.filter(x=>x.w&&whyL(x.w)===x.w).sort((p,q)=>q.s-p.s).map(x=>x.w))].slice(0,4);
const swapHtml=sw=>sw.length?`<div class="fld"><span>Do this instead</span>${sw.map(([b,i])=>`<button type="button" class="swap" data-swap="${b.id}" style="--c:${b.color}"><b>${b.icon} ${esc(b.name)}</b><small>${i.text}</small></button>`).join('')}</div>`:'';
const bindSwap=form=>form.querySelectorAll('[data-swap]').forEach(b=>b.onclick=()=>{closeSheet();tap(b.dataset.swap)});
function confirmOver(a,g){
  const sw=swapsFor(a.id);
  $('#toast').classList.remove('show'); // jangan menutupi pertanyaan
  sheet(`<h2>${a.icon} ${esc(a.name)}</h2><p style="margin:0">${g.over?`Already <b class="danger">${g.text}</b> this week.`:'Weekly limit reached.'}</p>
    ${swapHtml(sw)}
    <div class="fld"><span>Or start anyway, because</span><div class="pick">${[...WHY.slice(0,3),...ownWhy().map(w=>[w,w]),WHY[3]].map(([k,l])=>`<button type="button" class="a" data-why="${esc(k)}">${esc(l)}</button>`).join('')}</div>
      <div class="qrow"><input id="wt" class="ti" maxlength="40" placeholder="Your reason (optional)" aria-label="Your reason"><button type="button" class="btn2" id="wgo">Start</button></div></div>
    <div class="btns"><button type="button" class="pri" id="f-x">Not now</button></div>`,form=>{
    form.querySelector('#f-x').onclick=closeSheet;
    form.querySelectorAll('[data-why]').forEach(b=>b.onclick=()=>{
      if(b.dataset.why==='other'){b.classList.add('sel');return form.querySelector('#wt').focus()}
      closeSheet();tap(a.id,b.dataset.why)});
    const go=()=>{const v=form.querySelector('#wt').value.trim();
      closeSheet();tap(a.id,WHY.find(([,l])=>l.toLowerCase()===v.toLowerCase())?.[0]||v||'other')};
    form.querySelector('#wgo').onclick=go;form.onsubmit=e=>{e.preventDefault();go()};
    bindSwap(form);
    form.querySelector('#f-x').focus({preventScroll:true});
  });
}
// aktivitas berlabel Wasted: hitung mundur 10 detik; timer lama tetap jalan. Meninggalkan aplikasi = tidak dibatalkan, jadi timer langsung mulai
function pauseFirst(a){
  const end=Date.now()+1e4,sw=swapsFor(a.id);let id;
  $('#toast').classList.remove('show');
  sheet(`<h2>${a.icon} ${esc(a.name)}</h2><p class="cdn num" role="timer" aria-label="Seconds until the timer starts">10</p><p class="fn cdt">Starts when the countdown ends. Still want it?</p>
    ${swapHtml(sw)}
    <div class="btns"><button type="button" class="pri" id="f-x">Cancel</button></div>`,form=>{
    const stop=()=>{clearInterval(id);document.removeEventListener('visibilitychange',go)};
    const go=()=>{
      if(!form.isConnected)return stop(); // dibatalkan: tombol, Esc, atau ketuk di luar
      const l=end-Date.now();
      if(l>0&&!document.hidden){form.querySelector('.cdn').textContent=Math.ceil(l/1e3);return}
      stop();closeSheet();tap(a.id,'',Math.min(end,Date.now()))};
    id=setInterval(go,200);document.addEventListener('visibilitychange',go);
    form.querySelector('#f-x').onclick=closeSheet;
    bindSwap(form);
    form.querySelector('#f-x').focus({preventScroll:true});
  });
}
// why: alasan dari confirmOver, bila batas mingguan sudah habis; at: waktu mulai dari pauseFirst
let tourDemo=''; // contoh yang harus tampil di langkah tur ini, apa pun hari dan pemakaiannya: pause, over, late, twice, data
function tap(aid,why,at){
  const ta=act(aid),show=!why&&!at&&ta.kind==='bad'&&tourDemo;if(show)tourDemo='';
  if(show==='pause')return pauseFirst(ta);
  if(show==='over')return confirmOver(ta,goalInfo(ta)||{});
  const g=!why&&!at&&goalAt(ta).max&&!runs().some(x=>x.a===aid)&&goalInfo(ta);
  if(g&&g.t>=g.hi)return confirmOver(ta,g);
  if(!why&&!at&&ta.kind==='bad'&&!runs().some(x=>x.a===aid))return pauseFirst(ta);
  const t=at||Date.now(), before=runs().map(x=>({...x}));
  const same=before.some(x=>x.a===aid);
  const dropped=[];
  S.entries=S.entries.filter(x=>{
    if(x.e!=null)return true;
    if(t-x.s<MIN_KEEP){dropped.push(x);return false}
    x.e=t;return true;
  });
  let created=null;
  if(!same){created={id:uid(),a:aid,s:t,e:null,n:'',l:act(aid).sess||0,w:why||''};S.entries.push(created)}
  commit();
  navigator.vibrate?.(12);
  const a=act(aid);
  const msg=same?(dropped.length?`${a.icon} ${a.name} discarded (< 1 min)`:`${a.icon} ${a.name} stopped`):`${a.icon} ${a.name} started${goalAt(a).max?` · ${goalInfo(a).text}`:''}`;
  toast(msg,()=>{
    if(created)S.entries=S.entries.filter(x=>x!==created);
    dropped.forEach(x=>{x.e=null;S.entries.push(x)});
    before.forEach(b=>{const x=S.entries.find(y=>y.id===b.id);if(x)x.e=null});
    commit();
  });
}

/* ---------- batas sesi (menit), untuk timer yang sedang berjalan ---------- */
function sessHtml(run,up){ // up: di sebelah tombol, jadi teksnya dipendekkan
  const el=Math.floor((Date.now()-run.s)/6e4),l=run.l||0,over=l&&el>=l;
  const opts=[15,30,45,60],own=l&&!opts.includes(l);
  return `<div class="sess${over?' over':''}"><span>${!l?'Session':up?`<span class="num">${dur(Math.abs(l-el)*6e4)}</span> ${over?'over':'left'}`:over?`Session over${el>l?` by ${dur((el-l)*6e4)}`:''}`:`Session <span class="num">${dur((l-el)*6e4)}</span> left`}</span>
    <span class="so">${opts.map(m=>`<button data-sess="${m}" aria-pressed="${m===l}" aria-label="Session limit ${m} minutes">${m}</button>`).join('')}<button data-do="sessx" aria-pressed="${!!own}" aria-label="${own?`Session limit ${l} minutes, change`:'Other session limit'}">${own?l:'+'}</button>${over?'':'<small>min</small>'}</span></div>`;
}
function openSess(){
  const x=runs()[0];if(!x)return;
  sheet(`<h2>Session limit</h2><label class="fld"><span>Minutes for this session</span><input id="f-m" type="number" inputmode="numeric" min="1" max="1440" step="1" required value="${x.l||''}" placeholder="e.g. 25"></label>
    <div class="btns">${x.l?'<button type="button" class="ghost danger" id="f-no">No limit</button>':''}<button type="button" class="ghost" id="f-x">Cancel</button><button class="pri">Save</button></div>`,form=>{
    form.removeAttribute('novalidate');form.querySelector('#f-x').onclick=closeSheet;
    const set=v=>{closeSheet();x.l=v;commit()},no=form.querySelector('#f-no');if(no)no.onclick=()=>set(0);
    form.onsubmit=e=>{e.preventDefault();set(+form.querySelector('#f-m').value)}});
}
// beri tahu sekali saat batas sesi habis (juga bila habis selagi aplikasi tidak terlihat)
function checkSession(){
  const x=runs()[0];if(!x||!x.l||U.sessDone===x.id+x.l||Date.now()-x.s<x.l*6e4)return;
  U.sessDone=x.id+x.l;render();navigator.vibrate?.([200,100,200]);const m=`${act(x.a).icon} ${act(x.a).name}: ${x.l} min session is over`;
  if(NT.sessOn&&!document.hasFocus()&&webNotify(m,'The timer is still running'))return; // cukup satu pesan
  toast(m);if(NT.sessOn&&!Native.on)ting(); // di Android notifikasinya sudah berbunyi
}
// bunyi pendek; browser baru mengizinkan suara setelah halaman pernah diklik
let snd;
addEventListener('click',()=>{try{snd=new AudioContext();snd.resume().then(()=>snd.suspend())}catch(e){console.warn(e)}},{once:true,capture:true});
function ting(){
  snd?.resume().then(()=>{const t=snd.currentTime+.02,g=snd.createGain();g.connect(snd.destination);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+1.2);
    [1318.5,2637].forEach((f,i)=>{const o=snd.createOscillator(),v=snd.createGain();o.frequency.value=f;v.gain.value=i?.3:1;o.connect(v).connect(g);o.start(t);o.stop(t+1.2);if(!i)o.onended=()=>snd.suspend()})}).catch(e=>console.warn(e));
}
/* ---------- notifikasi browser di laptop: sesi habis selagi tab atau aplikasi lain di depan ---------- */
const WEBN='Notification' in window&&!/iPhone|iPad|Android/.test(Data.deviceName()); // HP dan iPad menghentikan halaman di belakang
function webNotify(title,body){
  if(!WEBN||Notification.permission!=='granted')return;
  try{const n=new Notification(title,{body,icon:'icons/icon-192.png',tag:'session'});n.onclick=()=>{window.focus();n.close()};return true}catch(e){console.warn(e)}
}
// browser memperlambat jam di tab belakang sampai 1 menit, di Worker tidak
let alarm,armed='';
function armSession(){
  const x=runs()[0],at=WEBN&&x&&x.l?x.s+x.l*6e4:0,k=x?x.id+at:'';if(k===armed)return;armed=k;if(!at&&!alarm)return;
  try{alarm??=Object.assign(new Worker(URL.createObjectURL(new Blob(['let t;onmessage=e=>{clearTimeout(t);if(e.data>=0)t=setTimeout(()=>postMessage(0),e.data)}'],{type:'text/javascript'}))),{onmessage:()=>checkSession()});
    alarm.postMessage(at>Date.now()?at-Date.now()+50:-1)}catch(e){console.warn(e)} // tanpa Worker tetap diperiksa oleh tick()
}
async function askNotif(){
  if(Notification.permission==='default')await Notification.requestPermission();
  if(Notification.permission==='granted')webNotify('Notifications are on','You will see this when a session runs out');
  render();
}
const webNotifHtml=()=>{if(!WEBN||!NT.sessOn)return'';const p=Notification.permission;
  return `<div class="item static"><span><b>${p==='denied'?'Blocked in this browser':'Show on this computer'}</b><small>${p==='denied'?'Click the icon next to the web address, allow notifications, then reload':p==='granted'?'On. Keep this tab open, it can stay in the background':'Also while you use another tab or app. Keep this tab open'}</small></span>${p==='denied'?'':`<button class="btn" data-do="webnotif">${p==='granted'?'Test':'Allow'}</button>`}</div>`};
// jatah hari ini = sisa target minggu ini per hari yang tersisa (termasuk hari ini), dikurangi yang sudah tercatat hari ini
function todayLeft(){
  const t0=sod(Date.now()),ws=weekStart(t0),dl=7-(new Date(t0).getDay()+6)%7,max=[],min=[];
  acts().forEach(a=>{const G=goalAt(a,ws);if(!G.min&&!G.max)return;
    const sum=(s,e)=>S.entries.reduce((q,x)=>x.a===a.id?q+ov(x,s,e):q,0),b=sum(ws,t0),d=sum(t0,addD(t0,1)),lo=(G.min||0)*36e5,hi=(G.max||0)*36e5;
    if(b+d<lo){const n=(lo-b)/dl-d;if(n>0)min.push([a,Math.ceil(n/6e4)*6e4])}
    else if(hi)max.push([a,Math.max(0,(hi-b)/dl-d)])});
  const g=(l,r,k)=>r.length?`<span class="tlg"><small>${l}</small>${r.map(([a,v])=>`<span class="num${k&&v<6e4?' danger':''}" title="${esc(a.name)}"><span aria-hidden="true">${a.icon}</span><span class="sr">${esc(a.name)} </span> ${dur(v)}</span>`).join('')}</span>`:'';
  return max.length||min.length?`<div class="tleft">${g('Left today',max,1)}${g('To do today',min)}</div>`:'';
}
// hari sejak terakhir dicatat, hanya bila lebih lama dari jarak yang biasa. Label Wasted tidak ikut, supaya tidak mengajak kembali
function lateDays(t0){
  const D={},from=addD(t0,-150),out={};
  for(const x of S.entries)if(x.s>=from)(D[x.a]??=new Set()).add(sod(x.s));
  for(const a of acts()){const l=[...D[a.id]||[]].sort((p,q)=>p-q);if(a.kind==='bad'||l.length<4)continue;
    const g=l.slice(1).map((d,i)=>Math.round((d-l[i])/DAY)).sort((p,q)=>p-q),usual=g[Math.floor(g.length*.85)],n=Math.round((t0-l[l.length-1])/DAY);
    if(n>1&&n>usual&&n<=60)out[a.id]={n,usual}}
  return out;
}
/* ---------- tampilan ---------- */
function vTimer(){
  const now=Date.now(),t0=sod(now),t1=addD(t0,1),run=runs()[0];
  U.lastDay=t0;
  let total=0;const late=lateDays(t0);
  if(tourDemo==='late'&&!Object.keys(late).length)late['d-chores']={n:9,usual:7};
  const tiles=acts().map(a=>{
    total+=S.entries.filter(x=>x.a===a.id&&(x.e??Infinity)>t0).reduce((s,x)=>s+ov(x,t0,t1),0);
    const on=run&&run.a===a.id;
    const g=goalInfo(a),z=!on&&late[a.id];
    return `<button class="tile${on?' on':''}" data-act="${a.id}"${g?` title="${g.text} (${g.target} / week)"`:''} style="--c:${on?solid(a.color):a.color}" aria-pressed="${!!on}">
      <span class="emo">${a.icon}</span><span class="nm">${esc(a.name)}</span>${z?`<small class="ago num" title="Last recorded ${z.n} days ago. Usually at most ${plural(z.usual,'day','days')} apart"><span aria-hidden="true">${z.n}d</span><span class="sr">, last recorded ${z.n} days ago</span></small>`:''}${g?`<span class="tg${g.over?' over':g.warn?' soon':g.st==='ok'?' ok':''}"><i style="width:${g.pct}%"></i></span>`:''}</button>`;
  }).join('');
  const rf=run?Math.max(run.s,t0):0,rg=run&&goalInfo(act(run.a)),left=todayLeft(),up=run&&!rg&&!left; // tanpa target: baris Session naik ke bawah jam, supaya tidak kosong di sebelah tombol
  return `<div class="split"><div class="main-col"><div class="frz"><header class="hd"><div>${run?`<div class="cap"><div class="rn"><b class="num" data-base="0" data-from="${run.s}" data-sec="1">${dur(now-run.s,1)}</b><span>${act(run.a).icon} ${esc(act(run.a).name)}</span></div>${rg?`<span class="num ${rg.cls}">${rg.text}</span>`:''}</div>`:''}${left}${up?sessHtml(run,1):''}</div>
      <div class="hbtns"><button class="syncb${sync.status==='syncing'?' spin':''}${sync.status==='error'||sync.status==='offline'?' warn':''}" data-do="syncnow" aria-label="Sync now" title="${esc(syncLabel())}">
        <svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/></svg></button>
        <button class="syncb" data-do="settings" aria-label="Settings" title="Settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button></div></header>
    ${run&&!up?sessHtml(run):''}</div>
    ${!S.entries.length&&!sync.user&&!Data.DEMO?`<div class="hello"><div><b>New here?</b><p>Look around with 2 years of sample data. It stays separate from your own entries.</p></div><button type="button" class="pri" data-do="demo">Try with sample data</button></div>`:''}
    <section class="grid">${tiles}<button class="tile add" data-do="newAct"><b>+</b>Activity</button></section><p class="hint">Hold a tile to edit, move or archive it</p></div>
    <aside class="tpanel"><div class="today-h"><b>Today</b><button class="linkb" data-goto="${t0}">Open in History ›</button></div>
      <div class="today-s" id="todayScroll"><div class="dv" style="--h:${H}px;grid-template-columns:46px minmax(0,1fr)">
      <div class="hours num">${Array.from({length:23},(_,i)=>`<span style="top:${(i+1)*H}px">${pad(i+1)}:00</span>`).join('')}</div>${laneHtml(t0,false)}</div></div></aside></div>`;
}

const H0=56; let H=H0; // tinggi 1 jam (px); di History dikali tingkat zoom
const weekStart=t=>{const d=new Date(t);return addD(sod(t),-((d.getDay()+6)%7))};
// waktu yang belum tercatat (min. 15 menit) sampai sekarang; tidak dihitung sebelum catatan pertama
function gapsOf(L,d0,d1){
  const out=[],end=Math.min(d1,Date.now());let t=Math.max(d0,S.entries.reduce((m,x)=>Math.min(m,x.s),Infinity));
  const add=e=>{if(e-t>=15*6e4)out.push([t,e])};
  L.forEach(o=>{add(o.s0);t=Math.max(t,o.e0)});add(end);
  return out;
}
function laneHtml(d0,wk){
  const d1=addD(d0,1),now=Date.now(),px=t=>(t-d0)/6e4*H/60;
  const es=S.entries.filter(x=>ov(x,d0,d1)>0).sort((p,q)=>p.s-q.s);
  // susun kolom bila ada catatan yang bertumpuk
  const L=[];let cl=[],cEnd=-1;
  const flush=()=>{const cols=[];cl.forEach(o=>{let i=cols.findIndex(end=>end<=o.s0);if(i<0){i=cols.length;cols.push(0)}cols[i]=o.e0;o.col=i});cl.forEach(o=>o.n=cols.length);cl=[]};
  es.forEach(x=>{const o={x,s0:Math.max(x.s,d0),e0:Math.min(x.e??now,d1)};if(cl.length&&o.s0>=cEnd)flush();cl.push(o);cEnd=Math.max(cEnd,o.e0);L.push(o)});flush();
  const evs=L.map(o=>{
    const a=act(o.x.a),top=px(o.s0),h=Math.max(wk?6:16,px(o.e0)-top-2),w=100/o.n,short=h<36;
    const time=`${hm(o.x.s)}–${o.x.e==null?'now':hm(o.x.e)}`;
    const m=wk?2:4;
    return `<button class="ev${short?' short':''}${!wk&&px(o.e0)-top<14?' tiny':''}" data-entry="${o.x.id}" data-m="${(o.e0-o.s0)/6e4}" title="${esc(a.name)} ${time}"
      aria-label="${esc(a.name)} ${time}" style="--c:${solid(a.color)};top:${top+1}px;height:${h}px;left:calc(${o.col*w}% + ${m}px);width:calc(${w}% - ${m+2}px)">
      <span>${h>=14?a.icon:''}${wk&&h<13&&innerWidth>=768?'':`<em> ${esc(a.name)}</em>`}</span>${wk?'':`<small class="num">${short?hm(o.x.s):`${time} · ${dur(ov(o.x,o.x.s,Infinity))}`}</small>
      ${h>=58&&o.x.n?`<small>${esc(o.x.n)}</small>`:''}`}</button>`}).join('');
  const gaps=wk||U.view!=='history'?'':gapsOf(L,d0,d1).map(([s,e])=>{const h=px(e)-px(s)-2,txt=`Empty ${hm(s)}–${hm(e)} · ${dur(e-s)}`;
    return `<button class="gap num" data-gap="${s}-${e}" aria-label="${txt}, tap to fill" title="${txt}" style="top:${px(s)+1}px;height:${h}px">${h>=16?txt:''}</button>`}).join('');
  return `<div class="lane" data-lane="${d0}">${gaps}${evs}${d0===sod(now)?`<i class="now" style="top:${px(now)}px"></i>`:''}</div>`;
}
function vHistory(){
  const wk=U.hmode==='week',now=Date.now(),today=sod(now);
  const days=wk?Array.from({length:7},(_,i)=>addD(weekStart(U.day),i)):[U.day];
  const s0=days[0],s1=addD(days[days.length-1],1);
  const total=S.entries.reduce((s,x)=>s+ov(x,s0,s1),0);
  const hrs=Array.from({length:23},(_,i)=>i+1);
  const title=wk?`${fmtShort(s0)} – ${fmtShort(addD(s1,-1))}`:fmtDay(s0);
  const cols=`46px repeat(${days.length},minmax(0,1fr))`;
  const wkhd=wk?`<div class="wkhd" style="grid-template-columns:${cols}"><span></span>${days.map(d=>{const x=new Date(d);
    return `<button type="button" data-goday="${d}" class="${d===today?'td':''}"><small>${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][x.getDay()]}</small><b class="num">${x.getDate()}</b></button>`}).join('')}</div>`:'';
  return `<div class="stick">
      <div class="hrow"><div class="seg">${[['day','Daily'],['week','Weekly']].map(([k,l])=>`<button data-hmode="${k}" class="${(U.hmode||'day')===k?'on':''}">${l}</button>`).join('')}</div>
        <button class="ib zoomb" data-do="find" aria-label="Search entries" title="Search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><span class="wl">Search</span></button>
        <button class="ib zoomb${U.zoom>1?' on':''}" data-do="zoom" aria-label="Zoom (${zoomL()})" title="Zoom"><svg viewBox="0 0 24 24"><path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4"/></svg><span class="wl">Zoom</span><b class="num">${zoomL()}</b></button></div>
      <div class="daynav"><button class="ib" data-day="-1" aria-label="Previous">‹</button>
      <button class="dtitle" data-do="cal" aria-label="Pick a date"><b>${title}</b></button>
      <button class="ib" data-day="1" aria-label="Next" ${s1>today?'disabled':''}>›</button></div>${wkhd}</div>
    <div class="dv${wk?' wk':''}" style="--h:${H}px;grid-template-columns:${cols}">
      <div class="hours num">${hrs.map(h=>`<span style="top:${h*H}px">${pad(h)}:00</span>`).join('')}</div>
      ${days.map(d=>laneHtml(d,wk)).join('')}</div>`;
}
const fd=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',...(new Date(t).getFullYear()===new Date().getFullYear()?{}:{year:'numeric'})});
const fmtRange=(a,b)=>a===b?fd(a):`${fd(a)} – ${fd(b)}`;
// pilih rentang tanggal: {a,b} rentang sekarang, back = batal, done(a,b) = selesai (awal hari, a <= b)
function pickRange(cur,back,done){
  const set=(a,b)=>done(Math.min(a,b),Math.max(a,b));
  const pickEnd=a=>openCal(a,t=>t===a,b=>set(a,b),{title:'End date',back:()=>pickStart(),btns:[['Only this day',()=>set(a,a)]]});
  // rentang siap pakai; akhir periode berjalan = hari ini
  const td=sod(Date.now()),ws=weekStart(td),Y=new Date(td).getFullYear(),M=new Date(td).getMonth(),at=(y,m)=>+new Date(y,m,1);
  const quick=[['Today',td,td],['This week',ws,td],['This month',at(Y,M),td],['This year',at(Y,0),td],
    ['Yesterday',addD(td,-1),addD(td,-1)],['Last week',addD(ws,-7),addD(ws,-1)],['Last month',at(Y,M-1),addD(at(Y,M),-1)],['Last year',at(Y-1,0),addD(at(Y,0),-1)]].map(([l,a,b])=>[l,()=>set(a,b)]);
  const pickStart=()=>openCal(cur.b??Date.now(),t=>t>=cur.a&&t<=cur.b,pickEnd,{title:'Start date',back,btns:quick});
  pickStart();
}
// cari di nama aktivitas dan teks catatan; semua kata harus cocok
function openFind(st={q:''}){ // st: {q, a, b} teks, tanggal awal dan akhir (awal hari)
  const back=()=>openFind(st);
  const pickStart=()=>pickRange(st,back,(a,b)=>openFind({...st,a,b}));
  sheet(`<h2>Search entries</h2><div class="qrow"><div class="fld"><input id="q" type="search" value="${esc(st.q)}" enterkeyhint="search" autocomplete="off" placeholder="Activity or note" aria-label="Search activity or note"></div><button type="button" class="ib${st.a?' on':''}" id="qd" aria-label="Filter by date" title="Filter by date"><svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 2.8V7M16 2.8V7"/></svg></button></div>
    ${st.a?`<button type="button" class="qchip" id="qc" aria-label="Remove date filter">${fmtRange(st.a,st.b)}<b>✕</b></button>`:''}
    <div id="fr" aria-live="polite"></div><div class="btns"><button type="button" class="ghost" id="f-x">Close</button></div>`,form=>{
    const q=form.querySelector('#q'),out=form.querySelector('#fr');
    const run=()=>{
      const w=q.value.toLowerCase().split(/\s+/).filter(Boolean);
      st.q=q.value;const from=st.a??-Infinity,to=st.a?addD(st.b,1):Infinity,len=x=>ov(x,from,to); // hanya bagian di dalam rentang yang dihitung
      if(!w.length&&!st.a){out.innerHTML='<p class="fn">Type an activity name or words from a note, or pick dates.</p>';return}
      const hit=S.entries.filter(x=>{if(x.s>=to||(x.e??Date.now())<=from)return false;const t=`${act(x.a).name} ${x.n||''}`.toLowerCase();return w.every(p=>t.includes(p))}).sort((p,r)=>r.s-p.s);
      out.innerHTML=!hit.length?'<p class="fn">No entries found.</p>':`<p class="ftot"><b class="num">${dur(hit.reduce((s,x)=>s+len(x),0))}</b> in ${plural(hit.length,'entry','entries')}</p>
        <div class="fl">${hit.slice(0,50).map(x=>{const a=act(x.a);return `<button type="button" data-open="${x.id}"><span>${a.icon} ${esc(a.name)}${x.n?`<small>${esc(x.n)}</small>`:''}</span>
          <span class="num">${dur(len(x))}<small>${new Date(x.s).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}, ${hm(x.s)}</small></span></button>`}).join('')}</div>${hit.length>50?'<p class="fn">Showing the 50 latest. The total counts all.</p>':''}`;
    };
    q.oninput=run;run();
    form.querySelector('#qd').onclick=pickStart;
    form.querySelector('#qc')?.addEventListener('click',()=>openFind({q:st.q}));
    form.onsubmit=e=>{e.preventDefault();q.blur()};
    form.querySelector('#f-x').onclick=closeSheet;
    out.onclick=e=>{const b=e.target.closest('[data-open]');if(!b)return;const x=S.entries.find(y=>y.id===b.dataset.open);if(!x)return;
      closeSheet();U.hmode='day';U.day=sod(x.s);render();
      const ev=$(`.ev[data-entry="${CSS.escape(x.id)}"]`);ev?.scrollIntoView({block:'center'});ev?.focus({preventScroll:true})};
  });
  if(st.a||st.q)document.activeElement.blur(); // kembali dari kalender: jangan munculkan keyboard
}
function scrollDay(twice){ // twice: langsung ke catatan pertama yang bertumpuk
  const lane=$('.lane');if(!lane)return;
  const now=Date.now(),wk=U.hmode==='week',s0=wk?weekStart(U.day):U.day,s1=addD(s0,wk?7:1);
  const es=S.entries.filter(x=>ov(x,s0,s1)>0).sort((p,q)=>p.s-q.s),first=es[0];let end=0;
  const hit=twice&&es.find(x=>{const y=x.s<end;end=Math.max(end,x.e??now);return y});
  const mins=hit?(Math.max(hit.s,s0)-s0)/6e4-30:now>=s0&&now<s1?(now-sod(now))/6e4-150:!wk&&first?(Math.max(first.s,s0)-s0)/6e4:7*60;
  scrollTo(0,Math.max(0,lane.getBoundingClientRect().top+scrollY+mins*H/60-(getComputedStyle($('.stick')).position==='sticky'?wk?150:110:0)-(Data.DEMO?44:0))); // 44: pita Sample data
}
/* ---------- zoom History: dua jari, atau Ctrl + scroll (juga cubitan di trackpad) ---------- */
// selama jari bergerak hanya ukuran yang diubah, supaya mulus; gambar ulang penuh setelah jari diangkat
let pinch=null,pinchEnd=0,wheelT;
function pinchStart(dv,y){
  const top=dv.querySelector('.lane').getBoundingClientRect().top;
  pinch={dv,h:H,at:(y-top)/H,l:[...dv.querySelectorAll('.hours span,.ev,.gap,.now')].map(e=>[e,parseFloat(e.style.top),parseFloat(e.style.height),+e.dataset.m])};
}
// at = jam di antara kedua jari: tetap di bawah jari selama jadwal membesar
function pinchTo(z,y){
  const p=pinch;U.zoom=Math.round(Math.min(8,Math.max(1,z))*100)/100;H=H0*U.zoom;const k=H/p.h;
  p.dv.style.setProperty('--h',H+'px');const min=U.hmode==='week'?6:16;
  p.l.forEach(([e,t,h,m])=>{e.style.top=t*k+'px';if(h)e.style.height=(m?Math.max(min,m*H/60-2):h*k)+'px'}); // m = menit, sama dengan laneHtml
  const b=$('[data-do=zoom] b');if(b)b.textContent=zoomL();
  scrollTo(0,scrollY+p.dv.querySelector('.lane').getBoundingClientRect().top+p.at*H-y);
}
function pinchStop(){if(!pinch)return;clearTimeout(wheelT);pinch=null;pinchEnd=Date.now();store('zoom',U.zoom);render()}
const zoomL=()=>`${Math.round(U.zoom*10)/10}×`;
{let d0=0,z0=1;const app=$('#app');
  const two=e=>{const [a,b]=e.touches;return [Math.max(20,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),(a.clientY+b.clientY)/2]};
  const at=e=>U.view==='history'&&e.target.closest?.('.dv');
  app.addEventListener('touchstart',e=>{const dv=e.touches.length===2&&at(e);if(!dv)return;pinchStop();const [d,y]=two(e);d0=d;z0=U.zoom;pinchStart($('.dv'),y);if(e.cancelable)e.preventDefault()},{passive:false});
  app.addEventListener('touchmove',e=>{if(!pinch||e.touches.length<2)return;if(e.cancelable)e.preventDefault();const [d,y]=two(e);pinchTo(z0*d/d0,y)},{passive:false});
  for(const t of ['touchend','touchcancel'])app.addEventListener(t,e=>{if(e.touches.length<2)pinchStop()});
  app.addEventListener('gesturestart',e=>{if(at(e))e.preventDefault()}); // Safari: jangan memperbesar seluruh halaman
  app.addEventListener('wheel',e=>{const dv=e.ctrlKey&&at(e);if(!dv)return;e.preventDefault();if(!pinch)pinchStart(dv,e.clientY);
    pinchTo(U.zoom*Math.exp(-Math.max(-30,Math.min(30,e.deltaY*(e.deltaMode?33:1)))/100),e.clientY);clearTimeout(wheelT);wheelT=setTimeout(pinchStop,200)},{passive:false});
  // jari yang diangkat setelah mencubit bukan ketukan; klik lain saat roda baru berhenti tetap jalan
  addEventListener('click',e=>{if(d0&&Date.now()-pinchEnd<350&&e.target.closest?.('.dv')){e.stopPropagation();e.preventDefault()}else pinchStop()},true);
}
// daftar tahun untuk lompat cepat: dari tahun data pertama (min. 5 tahun ke belakang) sampai tahun ini
function yearsHtml(sel){
  const cy=new Date().getFullYear(),first=Math.min(cy-4,...S.entries.map(x=>new Date(x.s).getFullYear()));
  const hasY=new Set(S.entries.map(x=>new Date(x.s).getFullYear()));
  let out='';for(let y=cy;y>=first;y--)out+=`<button type="button" data-yy="${y}" class="${hasY.has(y)?'has':''}${y===sel?' sel':''}${y===cy?' td':''}">${y}</button>`;
  return `<div class="calhd"><span class="ib-sp"></span><h2>Pick a year</h2><span class="ib-sp"></span></div><div class="mgrid">${out}</div>`;
}
function monthsHtml(y,selY,selM,attr){
  const now=new Date(),has=new Set(S.entries.map(x=>{const d=new Date(x.s);return d.getFullYear()*12+d.getMonth()}));
  return `<div class="calhd"><button type="button" class="ib" data-y="-1" aria-label="Previous year">‹</button>
      <button type="button" class="cal-title" data-view="years" aria-label="Pick a year"><h2>${y}</h2></button>
      <button type="button" class="ib" data-y="1" aria-label="Next year" ${y>=now.getFullYear()?'disabled':''}>›</button></div>
    <div class="mgrid">${Array.from({length:12},(_,i)=>{const k=y*12+i;
      return `<button type="button" ${attr}="${i}" class="${has.has(k)?'has':''}${y===selY&&i===selM?' sel':''}${y===now.getFullYear()&&i===now.getMonth()?' td':''}" ${k>now.getFullYear()*12+now.getMonth()?'disabled':''}>${new Date(y,i,1).toLocaleDateString('en-GB',{month:'long'})}</button>`}).join('')}</div>`;
}
// Kalender: ketuk judul bulan -> pilih bulan, ketuk tahun -> pilih tahun (tidak perlu ‹ › berkali-kali)
function openCal(cur=U.day,isSel=t=>U.hmode==='week'?weekStart(t)===weekStart(U.day):t===U.day,onPick=t=>{U.day=t;render();scrollDay()},opt){ // opt: {title, back, btns:[[teks,fungsi]]} mengganti tombol Today
  const m=new Date(cur);m.setDate(1);let view='days';
  const has=new Set(S.entries.map(x=>sod(x.s)));
  const draw=form=>{
    const y=m.getFullYear(),mo=m.getMonth(),first=+new Date(y,mo,1),n=new Date(y,mo+1,0).getDate(),lead=(new Date(first).getDay()+6)%7,today=sod(Date.now());
    if(view==='years'){form.innerHTML=yearsHtml(y);return}
    if(view==='months'){form.innerHTML=monthsHtml(y,new Date(cur).getFullYear(),new Date(cur).getMonth(),'data-mm');return}
    let cells='';for(let i=0;i<lead;i++)cells+='<span></span>';
    for(let d=1;d<=n;d++){const t=+new Date(y,mo,d);
      cells+=`<button type="button" data-pick="${t}" class="${has.has(t)?'has':''}${t===today?' td':''}${isSel(t)?' sel':''}" ${t>today?'disabled':''}>${d}</button>`}
    form.innerHTML=`${opt?`<div class="cback"><button type="button" class="ib" data-x="back" aria-label="Back">←</button><h2>${opt.title}</h2></div>`:''}<div class="calhd"><button type="button" class="ib" data-m="-1" aria-label="Previous month">‹</button>
        <button type="button" class="cal-title" data-view="months" aria-label="Pick a month"><h2>${m.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</h2></button>
        <button type="button" class="ib" data-m="1" aria-label="Next month" ${first+31*DAY>today&&new Date(y,mo+1,1)>today?'disabled':''}>›</button></div>
      <div class="cal${(cells.match(/ sel/g)||[]).length>1?' wkm':''}">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(w=>`<span class="wd">${w}</span>`).join('')}${cells}</div>
      <div class="btns${opt?.btns.length>2?' quick':''}">${opt?opt.btns.map(([l],i)=>`<button type="button" class="ghost" data-x="${i}">${l}</button>`).join(''):`<button type="button" class="ghost" data-pick="${today}">Today</button>`}</div>`;
  };
  sheet('',form=>{draw(form);form.addEventListener('click',e=>{
    const b=e.target.closest('[data-m],[data-pick],[data-view],[data-y],[data-mm],[data-yy],[data-x]');if(!b||b.disabled)return;
    const d=b.dataset;
    if(d.x){closeSheet();return d.x==='back'?opt.back():opt.btns[d.x][1]()}
    if(d.view){view=d.view;return draw(form)}
    if(d.m){m.setMonth(m.getMonth()+ +d.m);return draw(form)}
    if(d.y){m.setFullYear(m.getFullYear()+ +d.y);return draw(form)}
    if(d.yy){m.setFullYear(+d.yy);view='months';return draw(form)}
    if(d.mm){m.setMonth(+d.mm);view='days';return draw(form)}
    closeSheet();onPick(+d.pick);
  })});
}
// pemilih bulan (Jan–Des) untuk Report; ketuk tahunnya untuk lompat ke tahun lain
function openMonthPick(){
  const cur=new Date(U.anchor);let y=cur.getFullYear(),view='months';
  const draw=form=>{
    form.innerHTML=view==='years'?yearsHtml(y):monthsHtml(y,cur.getFullYear(),cur.getMonth(),'data-mp')+`<div class="btns"><button type="button" class="ghost" data-mp="now">This month</button></div>`;
  };
  sheet('',form=>{draw(form);form.addEventListener('click',e=>{
    const b=e.target.closest('[data-y],[data-mp],[data-view],[data-yy]');if(!b||b.disabled)return;
    if(b.dataset.view){view=b.dataset.view;return draw(form)}
    if(b.dataset.yy){y=+b.dataset.yy;view='months';return draw(form)}
    if(b.dataset.y){y+=+b.dataset.y;return draw(form)}
    U.anchor=b.dataset.mp==='now'?Date.now():+new Date(y,+b.dataset.mp,1);closeSheet();render();
  })});
}
function openYearPick(){
  const cy=new Date().getFullYear(),sel=new Date(U.anchor).getFullYear();
  const first=Math.min(cy,...S.entries.map(x=>new Date(x.s).getFullYear()));
  const years=[];for(let y=cy;y>=first;y--)years.push(y);
  sheet(`<h2>Pick a year</h2><div class="mgrid">${years.map(y=>`<button type="button" data-yp="${y}" class="has${y===sel?' sel':''}${y===cy?' td':''}">${y}</button>`).join('')}</div>`,form=>{
    form.addEventListener('click',e=>{const b=e.target.closest('[data-yp]');if(!b)return;U.anchor=+new Date(+b.dataset.yp,0,1);closeSheet();render()});
  });
}

function range(){
  const d=new Date(U.anchor);
  if(U.period==='day'){const s=sod(d);return {s,e:addD(s,1),label:fmtDay(s)}}
  if(U.period==='week'){const s=addD(sod(d),-((d.getDay()+6)%7)),e=addD(s,7);return {s,e,label:`${fmtShort(s)} – ${fmtShort(addD(e,-1))}`}}
  if(U.period==='month'){const s=+new Date(d.getFullYear(),d.getMonth(),1),e=+new Date(d.getFullYear(),d.getMonth()+1,1);
    return {s,e,label:new Date(s).toLocaleDateString('en-GB',{month:'long',year:'numeric'})}}
  const s=+new Date(d.getFullYear(),0,1),e=+new Date(d.getFullYear()+1,0,1);return {s,e,label:String(d.getFullYear())};
}
function repHead(label,e,now){
  return `<div class="stick rs"><div class="seg" role="tablist">${[['day','Day'],['week','Week'],['month','Month'],['year','Year']].map(([k,l])=>`<button data-period="${k}" class="${U.period===k?'on':''}">${l}</button>`).join('')}</div>
    <div class="daynav"><button class="ib" data-pnav="-1" aria-label="Previous">‹</button><button class="dtitle" data-do="rpick" aria-label="Pick a period"><b>${label}</b></button><button class="ib" data-pnav="1" aria-label="Next" ${e>now?'disabled':''}>›</button></div></div>`;
}
// jam rawan: rentang jam terpendek yang memuat setidaknya separuh waktu aktivitas di periode ini
const H3=`<div class="phx num" aria-hidden="true">${[0,3,6,9,12,15,18,21,24].map(h=>`<span>${pad(h)}</span>`).join('')}</div>`;
function peakOf(es,s,e){
  const h=Array(24).fill(0),now=Date.now();
  es.forEach(x=>{const end=Math.min(x.e??now,e);for(let t=Math.max(x.s,s);t<end;){const d=new Date(t),i=d.getHours();d.setMinutes(60,0,0);const n=Math.min(+d,end);h[i]+=n-t;t=n}});
  const sum=h.reduce((p,v)=>p+v,0);if(!sum)return null;
  let best;for(let len=1;!best;len++)for(let i=0;i<24;i++){let v=0;for(let j=0;j<len;j++)v+=h[(i+j)%24];if(v>=sum/2&&v>(best?.v||0))best={i,len,v}}
  return {h,sum,best};
}
function peakHours(es,s,e,a){
  const pk=peakOf(es,s,e);if(!pk)return '';
  const {h,sum,best}=pk,inside=i=>(i-best.i+24)%24<best.len,max=Math.max(...h),pct=Math.round(best.v/sum*100);
  return `<section class="wsum peak" style="--c:${a.color}"><small>Peak hours</small><h2>${pct===50?'Half':pct+'%'} of your ${esc(a.name)} time is ${pad(best.i)}:00–${pad((best.i+best.len)%24)}:00</h2><small class="num">${dur(best.v)} of ${dur(sum)}</small>
    <div class="ph" aria-hidden="true">${h.map((v,i)=>`<i class="${inside(i)?'in':''}" style="height:${v/max*100}%" title="${pad(i)}:00 · ${dur(v)}"></i>`).join('')}</div>
    ${H3}</section>`;
}
// berapa minggu berturut-turut target tercapai (hanya minggu selesai): {cur, best}
function streak(a,first,until=Infinity){
  const now=Math.min(until,weekStart(Date.now())),goal=Object.keys(a.goals).sort()[0];let cur=0,best=0;
  for(let ws=weekStart(Math.max(first,+new Date(goal+'T00:00')));ws<now;ws=addD(ws,7)){cur=goalInfo(a,ws)?.st==='ok'?cur+1:0;best=Math.max(best,cur)}
  return {cur,best};
}
// jumlah per minggu untuk semua aktivitas, sekali hitung: Map(minggu -> {aktivitas: ms, d: hari yang punya catatan})
const unitStart=(t,u)=>{const d=new Date(t);return u==='day'?sod(t):u==='week'?weekStart(t):+new Date(d.getFullYear(),u==='month'?d.getMonth():0,1)};
const unitNext=(s,u)=>{const d=new Date(s);return u==='day'?addD(s,1):u==='week'?addD(s,7):+new Date(d.getFullYear()+(u==='year'?1:0),d.getMonth()+(u==='month'?1:0),1)};
function weekTotals(u='week'){
  const T=new Map(),now=Date.now();
  S.entries.forEach(x=>{const e=x.e??now;for(let d=sod(x.s);d<e;d=addD(d,1)){const w=unitStart(d,u);let r=T.get(w);if(!r)T.set(w,r={v:{},d:new Set()});r.d.add(d);r.v[x.a]=(r.v[x.a]||0)+ov(x,d,addD(d,1))}});
  return T;
}
// rekor: minggu terbanyak (label Productive / target minimum) atau paling sedikit (Wasted / target maksimum); null bila netral.
// Berlaku juga untuk hari, bulan, dan tahun. Periode pertama yang tidak utuh dan periode dengan catatan kurang dari 70% harinya tidak dinilai sebagai "paling sedikit".
// Hanya periode yang ada catatan aktivitas itu
function recordOf(k,T,upto=weekStart(Date.now()),flip=1,u='week'){ // flip -1: yang terburuk
  const cw=unitStart(Date.now(),u),dir=want(k,weekStart(upto))*flip,f=S.entries.reduce((m,x)=>x.a===k?Math.min(m,x.s):m,Infinity);if(!dir||f===Infinity)return null;
  const w0=unitStart(f,u)===sod(f)?sod(f):unitNext(unitStart(f,u),u),m=w=>Math.floor((T.get(w).v[k]||0)/6e4)*6e4;
  let best=null,n=0,fresh=false;
  const all=[...T.keys()].filter(w=>w>=w0&&w<=upto&&m(w));
  all.filter(w=>dir>0||(w<cw&&T.get(w).d.size>=(unitNext(w,u)-w)/DAY*.7)).sort((p,q)=>p-q).forEach(w=>{const v=m(w);
    fresh=false;if(!best||(v-best.v)*dir>0){fresh=n>=3&&w===upto;best={v,w}}n++});
  return best&&(u==='week'?n:all.length)>1?{...best,dir,fresh}:null; // fresh: minggu upto memecahkan rekor dari sedikitnya 3 minggu sebelumnya
}
function recordRow(a){
  const u=U.period,cw=unitStart(Date.now(),u),T=weekTotals(u),r=recordOf(a.id,T,cw,1,u);if(!r||!r.v&&r.dir>0)return '';
  const isNew=r.fresh||(r.w===unitStart(addD(cw,-1),u)&&recordOf(a.id,T,r.w,1,u)?.fresh);
  const nm=w=>{const y=new Date(w).getFullYear();return u==='day'?`${fmtDay(w)} ${y}`:u==='week'?`${fmtShort(w)} – ${fmtShort(addD(w,6))} ${new Date(addD(w,6)).getFullYear()}`:u==='month'?new Date(w).toLocaleDateString('en-GB',{month:'long',year:'numeric'}):y};
  const row=(r,l,badge)=>`<button class="wsum rec" data-wk="${r.w}"><span><small>${l} ${u} · ${r.dir>0?'most':'least'} time</small><b>${nm(r.w)}</b></span><span class="num">${isNew&&badge?'<small>New record</small>':''}<b>${badge} ${dur(r.v)} ›</b></span></button>`;
  const w=recordOf(a.id,T,cw,-1,u);
  return row(r,'Best','🏆')+(w&&w.w!==r.w?row(w,'Worst',''):'');
}
// 8 minggu terakhir yang sudah selesai, masing-masing dinilai dengan target saat itu
function goalHistory(a){
  if(!Object.keys(a.goals||{}).length)return '';
  const now=weekStart(Date.now()),first=S.entries.reduce((m,x)=>Math.min(m,x.s),Infinity),rows=[];
  for(let i=1;i<=8;i++){const ws=addD(now,-7*i);if(addD(ws,7)<=first)break;
    const g=goalInfo(a,ws),t=g?g.t:S.entries.reduce((s,x)=>x.a===a.id?s+ov(x,ws,addD(ws,7)):s,0);rows.push([ws,g,t])}
  if(!rows.length)return '';
  const judged=rows.filter(([,g])=>g),ok=judged.filter(([,g])=>!g.cls).length,sk=streak(a,first);
  const skHtml=!sk.best?'':`<span class="streak num">${sk.cur?`🔥 ${sk.cur}-week streak · best ${sk.best}`:`Best streak: ${plural(sk.best,'week','weeks')}`}</span>`;
  return fold('weeks',`Last ${plural(rows.length,'week','weeks')}`,(judged.length?`Reached ${ok} of ${plural(judged.length,'week','weeks')}`:'No goal in these weeks')+skHtml,`<ul class="gh">${rows.map(([ws,g,t])=>`<li><span>${fmtShort(ws)} – ${fmtShort(addD(ws,6))}<small>${g?g.target:'No goal yet'}</small></span><span class="num">${dur(t)}<small class="${g?.cls||''}">${!g?'–':g.cls?g.text:'Reached'}</small></span></li>`).join('')}</ul>`);
}
// alasan mulai saat batas mingguan sudah habis; '' bila tidak ada di periode ini
function reasons(es,s,e){
  const hit=es.filter(x=>x.w&&x.s>=s);if(!hit.length)return '';
  const rows=whyRows(hit).map(([k,m])=>[esc(whyL(k)),m.length,m.reduce((t,x)=>t+ov(x,s,e),0)]);
  const top=rows.filter(r=>r[1]===rows[0][1]).length===1&&rows.length>1?` · mostly ${rows[0][0].toLowerCase()}`:'';
  return fold('why','Started over the limit',`${plural(hit.length,'time','times')}${top}`,`<div class="wcols"><div><ul>${rows.map(([l,n,t])=>`<li><span>${l}</span><span class="num">${n}×<small>${dur(t)}</small></span></li>`).join('')}</ul></div></div>`);
}
// rata-rata jam dalam menit (melingkar, supaya 23:30 & 00:30 rata-ratanya 00:00)
const minOf=t=>{const d=new Date(t);return d.getHours()*60+d.getMinutes()};
const circM=ts=>{let X=0,Y=0;ts.forEach(t=>{const r=minOf(t)/1440*2*Math.PI;X+=Math.cos(r);Y+=Math.sin(r)});return (Math.round(Math.atan2(Y,X)/(2*Math.PI)*1440)+1440)%1440};
const mhm=m=>pad(Math.floor(m/60))+':'+pad(m%60);
// rata-rata selisih dari jam rata-rata, dalam menit
const spread=(ts,m)=>Math.round(ts.reduce((q,t)=>{const d=Math.abs(minOf(t)-m);return q+Math.min(d,1440-d)},0)/ts.length);
// satu kotak per hari sepanjang tahun: baris = bulan, kolom = tanggal
function yearMap(a){
  const y=new Date(U.anchor).getFullYear(),y0=+new Date(y,0,1),y1=+new Date(y+1,0,1),today=sod(Date.now()),m={};
  S.entries.forEach(x=>{if(x.a!==a.id||!ov(x,y0,y1))return;for(let d=sod(Math.max(x.s,y0));d<Math.min(x.e??Date.now(),y1);d=addD(d,1)){const v=ov(x,d,addD(d,1));if(v>=6e4)m[d]=(m[d]||0)+v}});
  const vs=Object.values(m).sort((p,q)=>p-q);if(!vs.length)return '';
  const top=vs[Math.floor((vs.length-1)*.9)]; // satu hari ekstrem tidak membuat hari lain pucat
  const rows=Array.from({length:12},(_,mo)=>{const n=new Date(y,mo+1,0).getDate();
    return `<span>${new Date(y,mo,1).toLocaleDateString('en-GB',{month:'short'}).slice(0,3)}</span>${Array.from({length:31},(_,i)=>{if(i>=n)return '<i class="no"></i>';
      const d=+new Date(y,mo,i+1),v=m[d]||0;return d>today?'<i class="fut"></i>':`<i data-yd="${d}" data-v="${v}" class="l${v?Math.min(4,Math.ceil(v/top*4)):0}" title="${fmtShort(d)} · ${dur(v)}"></i>`}).join('')}`}).join('');
  return fold('year',`Year ${y}`,`${plural(vs.length,'day','days')} with ${esc(a.name)}`,`<div class="ymap" style="--c:${a.color}"><div class="yg" role="img" aria-label="${vs.length} days with ${esc(a.name)} in ${y}">${rows}</div>
    <div class="yl"><span id="ydOut">Tap a day</span><span aria-hidden="true">Less ${[0,1,2,3,4].map(l=>`<i class="l${l}"></i>`).join('')} More</span></div></div>`);
}
// keteraturan tidur; hari = hari bangun. Sesi berjarak <= 90 menit digabung (terbangun sebentar), tidur siang tidak dihitung sebagai malam
const isSleep=a=>a.id==='tidur'||/tidur|sleep/i.test(a.name);
function sleepData(a,s,e){
  const bl=[],sum={};
  S.entries.filter(x=>x.a===a.id&&x.e!=null&&x.e>=addD(s,-1)&&x.s<e).sort((p,q)=>p.s-q.s).forEach(x=>{const l=bl[bl.length-1];
    if(l&&x.s-l.e<=90*6e4){l.e=Math.max(l.e,x.e);l.t+=x.e-x.s}else bl.push({s:x.s,e:x.e,t:x.e-x.s})});
  bl.forEach(b=>{const d=sod(b.e);if(d<s||d>=e)return;const o=sum[d]??={t:0};o.t+=b.t;if(b.t>=3*36e5&&b.t>(o.n?.t||0))o.n=b});
  const ds=Object.keys(sum).map(Number).filter(d=>sum[d].n).sort((p,q)=>q-p);if(!ds.length)return null;
  const bed=ds.map(d=>sum[d].n.s),up=ds.map(d=>sum[d].n.e),bm=circM(bed),um=circM(up),bs=spread(bed,bm),us=spread(up,um);
  const need=goalAt(a,weekStart(Math.min(e,Date.now())-1)).min*36e5/7,short=ds.filter(d=>need-sum[d].t>=6e4),lack=short.reduce((q,d)=>q+need-sum[d].t,0);
  return {sum,ds,bm,um,bs,us,need,short,lack};
}
function sleepCard(a,s,e){
  const z=isSleep(a)&&sleepData(a,s,e);if(!z)return '';
  const {sum,ds,bm,um,bs,us,need,short,lack}=z;
  const pm=m=>`±${dur(m*6e4)}`,left=t=>Math.max(0,Math.min(100,t/DAY*100));
  const chart=U.period==='year'?'':`<div class="slp"><span></span><span class="sx num">${[18,21,0,3,6,9,12,15,18].map(h=>`<i>${pad(h)}</i>`).join('')}</span><span></span>${ds.map(d=>{const n=sum[d].n,o=addD(d,-1)+18*36e5;
    return `<span>${new Date(d).toLocaleDateString('en-GB',{weekday:'short',day:'numeric'})}</span><span class="strip" title="${hm(n.s)}–${hm(n.e)}"><i style="--c:${a.color};left:${left(n.s-o)}%;width:${left(n.e-o)-left(n.s-o)}%"></i></span><b class="num${need-sum[d].t>=6e4?' danger':''}">${dur(sum[d].t)}</b>`}).join('')}</div>`;
  return fold('sleep','Sleep regularity',ds.length>1?`Bedtime ${pm(bs)} · wake-up ${pm(us)}`:`${mhm(bm)}–${mhm(um)}`,`<div class="wcols"><div><ul>
    <li><span>Average bedtime</span><span class="num">${mhm(bm)}</span></li><li><span>Average wake-up</span><span class="num">${mhm(um)}</span></li>
    ${need?`<li><span>Nights under ${dur(need)}</span><span class="num">${short.length} of ${ds.length}${lack?`<small class="danger">${dur(lack)} short</small>`:''}</span></li>`:'<li><small>Set a weekly minimum to see how much sleep you are short.</small></li>'}</ul>${chart}</div></div>`);
}
function vDetail(){
  const a=act(U.detail),{s,e,label}=range(),now=Date.now();
  const es=S.entries.filter(x=>x.a===a.id&&ov(x,s,e)>0).sort((p,q)=>p.s-q.s);
  const total=es.reduce((t,x)=>t+ov(x,s,e),0);
  const daysWith=new Set(es.flatMap(x=>{const r=[];for(let d=sod(Math.max(x.s,s));d<Math.min(x.e??now,e);d=addD(d,1))r.push(d);return r})).size;
  const circ=ts=>ts.length?mhm(circM(ts)):'–';
  // sesi pertama dan terakhir tiap hari; hari dianggap mulai 04:00. Tidur memakai jam tidur malam
  const D={};es.forEach(x=>{if(x.s<s)return;const d=sod(x.s-4*36e5),o=D[d]??={s:x.s,e:0,run:false};o.s=Math.min(o.s,x.s);if(x.e==null)o.run=true;else o.e=Math.max(o.e,x.e)});
  const z=isSleep(a)&&sleepData(a,s,e),starts=z?z.ds.map(d=>z.sum[d].n.s):Object.values(D).map(o=>o.s),ends=z?z.ds.map(d=>z.sum[d].n.e):Object.values(D).filter(o=>!o.run&&o.e).map(o=>o.e);
  let rows='';
  for(let d=sod(Math.min(e,now)-1);d>=s;d=addD(d,-1)){
    const d1=addD(d,1),seg=es.filter(x=>ov(x,d,d1)>0);if(!seg.length)continue;
    const t=seg.reduce((q,x)=>q+ov(x,d,d1),0),dt=new Date(d);
    rows+=`<button class="drow" data-goto="${d}" style="--c:${a.color}">
      <span class="drh"><span>${dt.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})}</span><b class="num">${dur(t)}</b></span>
      <span class="strip">${seg.map(x=>`<i style="left:${(Math.max(x.s,d)-d)/DAY*100}%;width:${ov(x,d,d1)/DAY*100}%"></i>`).join('')}</span>
      <small class="num">${seg.map(x=>`${hm(x.s)}–${x.e==null?'now':hm(x.e)}`).join('  ·  ')}</small></button>`;
  }
  return `<button class="back" data-do="back">‹ All activities</button>
    <div class="dhead" style="--c:${a.color}"><span class="dico">${a.icon}</span><div><b>${esc(a.name)}</b><small>${es.length} ${es.length===1?'session':'sessions'} · ${plural(daysWith,'day','days')}</small></div></div>
    ${repHead(label,e,now)}
    <div class="kpis"><div class="kpi"><span>Total</span><b>${dur(total)}</b></div><div class="kpi"><span>Average / day</span><b>${dur(daysWith?total/daysWith:0)}</b></div>
      <div class="kpi"><span>${z?'Average bedtime':'Average first start'}</span><b>${circ(starts)}</b></div><div class="kpi"><span>${z?'Average wake-up':'Average last end'}</span><b>${circ(ends)}</b></div></div>
    ${sleepCard(a,s,e)}
    ${peakHours(es,s,e,a)}
    ${reasons(es,s,e)}
    ${recordRow(a)}
    ${goalHistory(a)}
    ${yearMap(a)}
    ${rows?fold('days','Daily timeline',plural(daysWith,'day','days'),`<div class="tl-ax num">${[0,3,6,9,12,15,18,21,24].map(h=>`<span>${pad(h)}</span>`).join('')}</div><div class="dlist">${rows}</div>`)
      :`<div class="empty">No ${esc(a.name)} in this period.</div>`}`;
}
// garis waktu 00 sampai 24. Minggu dan bulan: satu baris per hari, satu aktivitas bisa disorot. Hari: satu baris per aktivitas
function timeMap(es,order,s,e,now){
  const P=U.period,on=P!=='day'&&order.includes(U.mm)?U.mm:'';let rows='',n=0;
  const strip=(d,seg)=>`<span class="mms">${seg.map(x=>`<i style="left:${(Math.max(x.s,d)-d)/DAY*100}%;width:${ov(x,d,addD(d,1))/DAY*100}%;background:${on&&x.a!==on?'var(--line)':act(x.a).color}"></i>`).join('')}</span>`;
  if(P==='day'){
    const first=k=>Math.min(...es.filter(x=>x.a===k).map(x=>x.s));n=order.length;
    rows=`<button data-goto="${s}" aria-label="All activities. Open in History"><span>All</span>${strip(s,es)}</button>`+[...order].sort((p,q)=>first(p)-first(q)).map(k=>{const a=act(k),seg=es.filter(x=>x.a===k);
      return `<button data-detail="${k}" aria-label="${esc(a.name)}, ${dur(seg.reduce((q,x)=>q+ov(x,s,e),0))}"><span>${a.icon} ${esc(a.name)}</span>${strip(s,seg)}</button>`}).join('');
  }else for(let d=s;d<Math.min(e,now);d=addD(d,1)){const seg=es.filter(x=>ov(x,d,addD(d,1))>0),t=seg.reduce((q,x)=>q+(on&&x.a!==on?0:ov(x,d,addD(d,1))),0),dt=new Date(d);if(seg.length)n++;
    if(on)seg.sort((p,q)=>(p.a===on)-(q.a===on));
    rows+=`<button data-goto="${d}"${dt.getDay()===1&&d>s?' class="mo"':''} aria-label="${fmtDay(d)}, ${dur(t)} ${on?esc(act(on).name):'tracked'}"><span class="num">${dt.toLocaleDateString('en-GB',{weekday:'short'})} ${dt.getDate()}</span>${strip(d,seg)}</button>`}
  const keys=P==='day'?'':`<div class="mmk" role="group" aria-label="Highlight one activity">${order.map(k=>`<button data-mm="${k}" aria-pressed="${k===on}"><i style="background:${act(k).color}"></i>${act(k).icon} ${esc(act(k).name)}</button>`).join('')}</div>`;
  return fold('mmap',{day:'Day',week:'Week',month:'Month'}[P]+' timeline',on?`${act(on).icon} ${esc(act(on).name)}`:P==='day'?plural(n,'activity','activities'):plural(n,'day','days'),`<div class="mm ${P}">${keys}<div class="mmx num">${[0,3,6,9,12,15,18,21,24].map(h=>`<span style="left:${h/24*100}%">${pad(h)}</span>`).join('')}</div><div class="mmr">${rows}<div class="mml" aria-hidden="true">${[3,6,9,12,15,18,21].map(h=>`<i style="left:${h/24*100}%"></i>`).join('')}</div></div></div>`);
}
// kartu yang bisa dibuka-tutup; statusnya diingat lewat U.open
const fold=(key,label,head,body)=>`<details class="wsum" data-fold="${key}"${U.open[key]?' open':''}><summary><small>${label}</small><h2>${head}</h2></summary>${body}</details>`;
// hijau = membaik, merah = memburuk: menurut label, atau menurut jenis target bila labelnya netral
const want=(k,ws)=>{const a=act(k),g=goalAt(a,ws);return a.kind==='good'?1:a.kind==='bad'?-1:g.min&&!g.max?1:g.max&&!g.min?-1:0};
// rata-rata per hari dalam satu rentang; pembaginya hari yang punya catatan. Hari ini belum selesai, jadi tidak dihitung kecuali hanya hari ini yang dipilih
function rangeAvg(a,b){
  const td=sod(Date.now()),cut=a<td&&b>=td,s=a,e=cut?td:addD(b,1),per={},days=new Set();
  S.entries.forEach(x=>{const v=ov(x,s,e);if(!v)return;per[x.a]=(per[x.a]||0)+v;for(let d=sod(Math.max(x.s,s));d<Math.min(x.e??Date.now(),e);d=addD(d,1))days.add(d)});
  const n=days.size,total=Object.values(per).reduce((p,v)=>p+v,0),kind=k=>total?Math.round(Object.keys(per).reduce((p,i)=>p+(act(i).kind===k?per[i]:0),0)/total*100):0;
  return {n,cut,avg:k=>n?Math.round((per[k]||0)/n/6e4):0,ids:Object.keys(per),kind};
}
function openCompare(){
  const td=sod(Date.now()),m=new Date(td).getMonth(),y=new Date(td).getFullYear(),m1=+new Date(y,m,1);
  const c=U.cmp??=[{a:+new Date(y,m-1,1),b:addD(m1,-1)},{a:m1,b:td}],[A,B]=c.map(r=>rangeAvg(r.a,r.b));
  const ids=[...new Set([...A.ids,...B.ids])].map(k=>[k,A.avg(k),B.avg(k)]).filter(r=>r[1]||r[2]).sort((p,q)=>Math.max(q[1],q[2])-Math.max(p[1],p[2]));
  const row=(l,p,q,w,f)=>`<tr><th scope="row">${l}</th><td>${f(p)}</td><td>${f(q)}</td><td class="${w*(q-p)>0?'up':w*(q-p)<0?'dn':''}">${p===q?'–':`${q>p?'↑':'↓'} ${f(Math.abs(q-p))}`}</td></tr>`;
  const hm2=v=>dur(v*6e4),pc=v=>`${v}%`,any=S.acts.some(a=>a.kind),empty=[A,B].findIndex(r=>!r.n);
  sheet(`<h2>Compare periods</h2><div class="cmp2">${c.map((r,i)=>`<button type="button" data-cmp="${i}"><small>Period ${'AB'[i]}</small><b>${fmtRange(r.a,r.b)}</b></button>`).join('')}</div>
    <div id="cr">${empty>=0?`<p class="fn">No entries in period ${'AB'[empty]}. Tap it to pick other dates.</p>`:`<table class="cmpt num"><thead><tr><th scope="col">Average / day</th><th scope="col">A</th><th scope="col">B</th><th scope="col">Change</th></tr></thead><tbody>
      ${ids.map(([k,p,q])=>row(`${act(k).icon} ${esc(act(k).name)}`,p,q,want(k,weekStart(c[1].b)),hm2)).join('')}
      ${any?row('Productive',A.kind('good'),B.kind('good'),1,pc)+row('Wasted',A.kind('bad'),B.kind('bad'),-1,pc):''}</tbody></table>
      <p class="fn">Total ÷ days with entries: ${A.n} in A, ${B.n} in B.${A.cut||B.cut?' Today is not counted yet.':''}</p>`}</div>
    <div class="btns"><button type="button" class="ghost" id="f-x">Close</button></div>`,form=>{
    form.querySelector('#f-x').onclick=closeSheet;
    form.querySelectorAll('[data-cmp]').forEach(b=>b.onclick=()=>pickRange(c[b.dataset.cmp],openCompare,(a,e)=>{c[b.dataset.cmp]={a,b:e};openCompare()}));
  });
}
const GST=['ok','over','short','run']; // urutan target di Report, sama dengan ringkasannya
// angka rangkuman satu minggu / bulan / tahun; hide = id aktivitas yang tidak boleh terlihat namanya
function reviewStats(per,s,e,hide){
  const now=Date.now(),sum={},days=new Set(),any=S.acts.some(a=>a.kind),y=new Date(s).getFullYear();
  // bagian yang dibandingkan: hari (minggu), minggu (bulan), bulan (tahun)
  const bk=[];
  for(let a=s;a<e;){const b=per==='week'?addD(a,1):per==='month'?Math.min(e,addD(weekStart(a),7)):+new Date(y,new Date(a).getMonth()+1,1);bk.push({a,b,all:0,good:0});a=b}
  S.entries.forEach(x=>{const v=ov(x,s,e);if(!v)return;sum[x.a]=(sum[x.a]||0)+v;
    for(let d=sod(Math.max(x.s,s));d<Math.min(x.e??now,e);d=addD(d,1))days.add(d);
    bk.forEach(m=>{const q=ov(x,m.a,m.b);m.all+=q;if(act(x.a).kind==='good')m.good+=q})});
  const total=Object.values(sum).reduce((p,v)=>p+v,0),key=any?'good':'all',best=bk.reduce((p,m)=>m[key]>p[key]?m:p);
  let left=null;
  if(per==='year'){
    const first=Math.max(weekStart(s)<s?addD(weekStart(s),7):s,S.entries.reduce((m,x)=>Math.min(m,x.s),Infinity)); // mulai dari minggu yang Seninnya di tahun ini
    const st=acts().filter(a=>!hide.has(a.id)&&Object.keys(a.goals||{}).length).map(a=>[a,streak(a,first,e).best]).sort((p,q)=>q[1]-p[1])[0];
    if(st&&st[1])left={act:st[0],t:['🔥 Longest streak',plural(st[1],'week','weeks'),`${st[0].icon} ${st[0].name}`]};
  }else{ // target dari minggu yang Seninnya di periode ini; minggu berjalan hanya dihitung bila itu minggu yang dibuka
    let ok=0,n=0;for(let w=per==='week'?s:weekStart(addD(s,6));w<e&&(per==='week'||addD(w,7)<=now);w=addD(w,7))acts().forEach(a=>{const g=goalInfo(a,w);if(g){n++;if(g.st==='ok')ok++}});
    if(n)left={t:['Weekly goals reached',`${ok} of ${n}`,e>now&&per==='week'?'so far':`${Math.round(ok/n*100)}%`]};
  }
  const name=m=>per==='week'?new Date(m.a).toLocaleDateString('en-GB',{weekday:'long'}):per==='month'?`${new Date(m.a).getDate()}–${fmtShort(m.b-1)}`:new Date(m.a).toLocaleDateString('en-GB',{month:'long'});
  const unit={week:'day',month:'week',year:'month'}[per],h=per==='week'?dur:hrs;
  const kind={good:0,'':0,bad:0};for(const k in sum)kind[act(k).kind||'']+=sum[k];
  return {total,days:days.size,h,rank:Object.keys(sum).sort((p,q)=>sum[q]-sum[p]).map(k=>[act(k),sum[k],k]),left,
    right:best[key]?[any?`Most productive ${unit}`:`Busiest ${unit}`,name(best),h(best[key])+(per==='week'?' hours':'')]:null,kind:any?kind:null,part:e>now?fmtShort(now):''};
}
const hrs=ms=>`${Math.round(ms/36e5).toLocaleString('en-US')} h`;
const GOOD='#2E9E6E',BAD='#E5484D';
// satu gambar: ringkasan, semua aktivitas beserta targetnya, lalu saran. Tinggi mengikuti isi, jadi digambar dua kali: ukur dulu, lalu gambar
function drawReview(cv,per,s,e,title,hide,wide){
  const d=reviewStats(per,s,e,hide),m=reviewMore(per,s,e,hide),r=advice(m,hide),hrs=d.h,W=1080,P=72,X=P-32,BW=W-2*X,c=cv.getContext('2d'),css=getComputedStyle(document.documentElement),v=n=>css.getPropertyValue('--'+n).trim();
  const F="'Space Grotesk','Inter',system-ui,sans-serif",fg=v('fg'),mu=v('muted'),ra=v('raise'),sf=v('surface');
  const txt=(t,x,yy,size,col=fg,al='left',max=W-2*P,wt=600)=>{c.font=`${wt} ${size}px ${F}`;c.fillStyle=col;c.textAlign=al;
    let s=String(t);while(c.measureText(s).width>max&&s.length>2)s=[...s.replace(/…$/,'')].slice(0,-1).join('')+'…';c.fillText(s,x,yy)};
  const box=(x,yy,w,h,rad,col)=>{c.fillStyle=col;c.beginPath();c.roundRect(x,yy,Math.max(w,0),h,rad);c.fill()};
  const lines=(t,size,max)=>{c.font=`500 ${size}px ${F}`;const o=[''];t.split(' ').forEach(w=>{const l=o[o.length-1],n=l?`${l} ${w}`:w;if(l&&c.measureText(n).width>max)o.push(w);else o[o.length-1]=n});return o};
  const G=new Map(m.goals.map(x=>[x.a.id,x])),all=m.goals.flatMap(x=>x.g),ids=Object.keys(m.cur).filter(k=>!hide.has(k)).sort((p,q)=>m.cur[q]-m.cur[p]);
  const rows=[...ids,...[...G.keys()].filter(k=>!ids.includes(k))],top=m.cur[rows[0]]||1,lab=[],T=per==='week'?weekTotals():null,rec=new Set(rows.filter(k=>T&&recordOf(k,T,s)?.fresh));
  const paint=()=>{
    lab.length=0;c.fillStyle=v('bg');c.fillRect(0,0,cv.width,cv.height);
    // ringkasan
    let ts=110;c.font=`600 ${ts}px ${F}`;ts=Math.min(ts,Math.floor(ts*540/c.measureText(title).width)); // judul panjang mengecil
    txt(title,X,112,ts);txt(hrs(d.total),W-X,84,56,fg,'right',420);txt(`tracked in ${plural(d.days,'day','days')}${m.part?`, up to ${m.part}`:''}`,W-X,126,28,mu,'right',480,500);
    let y=156;
    if(d.kind){const kp=kindPct(d.kind,d.total||1),cols={good:GOOD,'':mu,bad:BAD};let x=X;
      KINDS.forEach(([k])=>{const q=BW*d.kind[k]/(d.total||1);if(q){box(x,y,q-4,26,8,cols[k]);x+=q}});
      KINDS.forEach(([k,l],i)=>{const x0=X+i*BW/3;box(x0,y+48,20,20,5,cols[k]);txt(`${l} ${kp[k]}%`,x0+32,y+68,30,fg,'left',BW/3-40,500)});y+=100}
    const tiles=[d.left?.t,d.right].filter(Boolean),tw=(BW-20*(tiles.length-1))/tiles.length;
    tiles.forEach(([l,b,s],i)=>{const x=X+i*(tw+20);box(x,y,tw,144,28,sf);txt(l,x+28,y+44,28,mu,'left',tw-56,500);txt(b,x+28,y+108,42,fg,'left',tw-56);txt(s,x+tw-28,y+108,24,mu,'right',tw-72-Math.min(c.measureText(b).width,tw-56),500)});
    if(tiles.length)y+=144;
    // aktivitas dan target dalam satu daftar
    // layar lebar: daftar aktivitas di kolom kanan, saran tetap di bawah ringkasan
    const yl=y;if(wide){c.save();c.translate(W-X,0);y=22}
    y+=54;txt('Activities and goals',X,y,38);
    if(per==='year'&&all.length)txt(`${all.filter(g=>g.st==='ok').length} of ${all.length} goals reached`,W-X,y,30,mu,'right',440,500);
    txt(m.us.n?`↑ ↓ compared with ${m.us.text}${m.run?', up to the same time':''}${rec.size?' · 🏆 record':''}`:'Nothing to compare yet',X,y+38,28,mu,'left',BW,500);y+=54;
    if(rows.length)box(X,y,BW,rows.length*76+16,28,sf);
    rows.forEach((k,i)=>{const a=act(k),x=G.get(k),yy=y+6+i*76,cur=m.cur[k]||0,dv=m.us.diff(k,cur),q=want(k,m.lw)*dv,dt=dv?`${dv>0?'↑':'↓'} ${m.h(Math.abs(dv))}`:'';let tg='',st='',col;
      if(x){const g=x.g[x.g.length-1],n=x.g.length;tg=`${g.target.replace(/^min (.+)h · max /,'$1–')}/week`;
        if(per==='week'){st={ok:'✓ Reached',over:`${dur(g.t-g.hi)} over`,short:g.text,run:'In progress'}[g.st];col=g.st==='ok'?GOOD:g.st==='run'?(g.warn?'#e8890c':mu):BAD}
        else{st=`${x.ok}/${plural(n,'week','weeks')}`;col=x.ok/n>=.75?GOOD:BAD}}
      const w=W-2*P,nm=`${a.icon}  ${a.name}${rec.has(k)?' 🏆':''}`;c.font=`500 24px ${F}`;const gw=tg?c.measureText(tg).width+14:0,mx=(x?535:690)-gw;c.font=`500 32px ${F}`;const nw=Math.min(c.measureText(nm).width,mx);
      txt(nm,P,yy+42,32,fg,'left',mx,500);if(x){txt(tg,P+nw+14,yy+42,24,mu,'left',220,500);txt(st,P+w-245,yy+42,26,col,'right',165)}
      if(dt)txt(dt,P+w-128,yy+42,26,q>0?GOOD:q<0?BAD:mu,'right',115);txt(m.h(cur),P+w,yy+42,32,fg,'right',115);
      box(P,yy+56,w,10,5,ra);if(cur)box(P,yy+56,Math.max(10,w*cur/top),10,5,a.color);
      lab.push(`${a.name}${rec.has(k)?' (record week)':''} ${m.h(cur)}${dt?` ${dt}`:''}${x?` (${tg}: ${st})`:''}`)});
    if(rows.length)y+=rows.length*76+16;
    const yr=y;if(wide){c.restore();y=yl}
    // saran
    [['Going well',r.good,GOOD,'Nothing stands out yet.'],[m.run?(per==='week'?'Improve this week':'Improve from now on'):`Improve next ${per}`,r.bad,BAD,'Nothing to fix. Keep going.']].forEach(([l,list,col,none])=>{
      y+=54;box(X,y-26,26,26,8,col);txt(l,X+40,y,38,fg,'left',BW-40);y+=16;
      // keterangan pendek muat di baris judulnya
      const it=(list.length?list:[[none,'']]).map(([h,b])=>{c.font=`600 32px ${F}`;const a=c.measureText(h).width;c.font=`500 28px ${F}`;return b&&a+c.measureText(b).width+30<=W-2*P?[h,[],b]:[h,b?lines(b,28,W-2*P):[],'']}),hh=x=>54+x[1].length*36;
      box(X,y,BW,it.reduce((q,x)=>q+hh(x),0)+18,28,sf);y+=2;
      it.forEach(x=>{txt(x[0],P,y+44,32,list.length?fg:mu);if(x[2])txt(x[2],W-P,y+44,28,mu,'right',W-2*P,500);x[1].forEach((b,i)=>txt(b,P,y+82+i*36,28,mu,'left',W-2*P,500));y+=hh(x)});y+=16});
    return (wide?Math.max(y-16,yr):y)+36};
  cv.width=wide?2*W-X:W;cv.height=10;cv.height=Math.ceil(paint());paint();
  const adv=l=>l.map(x=>x.join('. ')).join(' ')||'none';
  cv.setAttribute('aria-label',`${title}: ${hrs(d.total)} tracked in ${d.days} days.${d.kind?` ${KINDS.map(([k,l])=>`${l} ${kindPct(d.kind,d.total||1)[k]}%`).join(', ')}.`:''}${[d.left?.t,d.right].filter(Boolean).map(t=>` ${t.join(': ')}.`).join('')} Activities: ${lab.join(', ')}. Going well: ${adv(r.good)} To improve: ${adv(r.bad)}`);
  return ids;
}
// pembanding "biasanya": rata-rata 4 minggu / 3 bulan sebelumnya, atau tahun sebelumnya.
// Periode berjalan: hanya sampai titik waktu yang sama. Panjang berbeda (bulan) disamakan per hari. Periode tanpa catatan dilewati
function usual(per,s,e){
  const now=Date.now(),D=new Date(s),run=e>now,el=Math.min(e,now)-s,m={},first=sod(S.entries.reduce((q,x)=>Math.min(q,x.s),now));let n=0;
  const at=i=>per==='week'?addD(s,-7*i):per==='month'?+new Date(D.getFullYear(),D.getMonth()-i,1):+new Date(D.getFullYear()-i,0,1);
  const add=part=>{for(let i=1;i<=({week:4,month:3,year:1}[per]||0);i++){const a0=at(i),b=run?Math.min(at(i-1),a0+el):at(i-1),a=Math.max(a0,first);
    if((a>a0)!==part||b-a<(b-a0)/2)continue; // pencatatan baru mulai di tengah periode: dipakai hanya bila tidak ada periode utuh
    const q={};S.entries.forEach(x=>{const v=ov(x,a,b);if(v)q[x.a]=(q[x.a]||0)+v});
    if(Object.keys(q).length){n++;for(const k in q)m[k]=(m[k]||0)+q[k]*el/(b-a)}}};
  if(el>0){add(false);if(!n)add(true)}
  for(const k in m)m[k]=Math.round(m[k]/n/6e4)*6e4;
  const min=per==='week'?3e5:18e5; // selisih kecil dianggap sama
  return {n,m,diff:(k,cur)=>{const v=Math.floor((cur||0)/6e4)*6e4-(m[k]||0);return n&&Math.abs(v)>=min?v:0},
    text:n>1?`your ${n}-${per} average`:`the ${per} before`};
}
// target per minggu dan pembanding untuk gambar
function reviewMore(per,s,e,hide){
  const now=Date.now(),run=e>now,first=S.entries.reduce((m,x)=>Math.min(m,x.s),Infinity),us=usual(per,s,e),cur={};
  S.entries.forEach(x=>{const v=ov(x,s,e);if(v)cur[x.a]=(cur[x.a]||0)+v});
  // minggu yang Seninnya di periode ini dan sudah selesai; tampilan Week memakai minggu itu sendiri
  const ws=[];if(per==='week')ws.push(s);else for(let w=weekStart(addD(s,6));w<e&&addD(w,7)<=now;w=addD(w,7))if(addD(w,7)>first)ws.push(w);
  const goals=acts().filter(a=>!hide.has(a.id)).map(a=>({a,g:ws.map(w=>goalInfo(a,w)).filter(Boolean)})).filter(r=>r.g.length).map(r=>({...r,ok:r.g.filter(g=>g.st==='ok').length}));
  goals.sort(per==='week'?(p,q)=>GST.indexOf(p.g[0].st)-GST.indexOf(q.g[0].st):(p,q)=>q.ok/q.g.length-p.ok/p.g.length);
  return {per,s,e,run,cur,us,goals,first,lw:ws[ws.length-1]??weekStart(s),h:per==='week'?dur:hrs,part:run?fmtShort(now):''};
}
// yang sudah baik dan yang perlu diperbaiki, masing-masing paling banyak 3; semuanya aturan sederhana dari data sendiri
function advice(m,hide){
  const good=[],bad=[],nm=a=>`${a.icon} ${a.name}`,wk=m.per==='week',H=36e5;
  const day=ms=>dur(Math.ceil(ms/7/6e4)*6e4);
  m.goals.forEach(({a,g,ok})=>{
    const n=g.length,l=g[n-1],G=goalAt(a,m.lw),sk=streak(a,m.first,m.e).cur,fire=sk>1?`🔥 ${sk} weeks in a row. `:'';
    if(wk&&l.st==='run'){if(l.warn)bad.push([l.t/l.hi,a.id,nm(a),l.text.replace(' · ',', ')+'.']);else if(l.behind)bad.push([l.behind/(l.t+l.behind*7),a.id,nm(a),l.text+'.']);return}
    if(ok/n>=.75){good.push([sk+ok/n,a.id,wk?`${nm(a)}: goal reached`:`${nm(a)}: ${ok} of ${plural(n,'week','weeks')}`,fire.trim()||'Keep this goal.']);return}
    const miss=g.filter(x=>x.st!=='ok'&&x.st!=='run'),ov1=miss.filter(x=>x.over),over=ov1.length*2>=miss.length&&G.max,set=over?ov1:miss.filter(x=>!x.over);if(!set.length||!(over||G.min))return;
    const t=set.reduce((q,x)=>q+x.t,0)/set.length,lim=(over?G.max:G.min)*H,off=Math.abs(t-lim)/lim;
    if(off<.01)return;
    let how;
    if(over&&wk&&m.run)how='Already over the limit. Leave it until Monday.';
    else if(over){
      const es=S.entries.filter(x=>x.a===a.id&&ov(x,m.s,m.e)>0),pk=peakOf(es,m.s,m.e)?.best,why=whyRows(es),r=why[0]?.[1].length>=2&&why[0][1].length>(why[1]?.[1].length||0)&&why[0][0]!=='other'?{bored:'when bored',tired:'when tired',avoid:'to avoid work'}[why[0][0]]||`because of “${why[0][0]}”`:'';
      const step=Math.max(Math.round(t/H*.8),G.max);
      how=(off>.5&&step>G.max?`The ${G.max}h goal is far off. Try ${step}h a week first.`:`Aim for ${day(lim)} a day.`)+(pk&&pk.len<=6?` Mostly ${pad(pk.i)}:00–${pad((pk.i+pk.len)%24)}:00${r?`, often ${r}`:''}.`:r?` Often ${r}.`:'');
    }else how=t<lim*.4?`The ${G.min}h goal may be too much. Try ${Math.max(.5,Math.ceil(t/H*1.5*2)/2)}h a week first.`:`Add ${day(lim-t)} a day to reach ${G.min}h.`;
    bad.push([off,a.id,wk?`${nm(a)}: ${dur(Math.abs(t-lim))} ${over?'over':'short'}`:`${nm(a)}: ${over?'over':'short'} in ${set.length} of ${plural(n,'week','weeks')}`,how]);
  });
  const has=(l,k)=>l.some(x=>x[1]===k);
  Object.keys({...m.cur,...m.us.m}).filter(k=>!hide.has(k)).forEach(k=>{const v=m.us.diff(k,m.cur[k]),p=m.us.m[k]||0,q=want(k,m.lw)*v;if(!q||Math.abs(v)<H/2||Math.abs(v)<p*.1)return;
    const a=act(k),x=`${m.h(Math.abs(v))} ${v>0?'more':'less'}`,r=[Math.min(1,Math.abs(v)/(p||H)),k,`${nm(a)}: ${x}`,`${m.us.n>1?`Usually ${m.h(p)}`:`${m.h(p)} in ${m.us.text}`}, now ${m.h(m.cur[k]||0)}.`];
    if(has(good,k)||has(bad,k))return; // hasil target sudah menilai aktivitas ini
    if(q>0)good.push(r);else bad.push([r[0]*.5,k,r[2],r[3]])});
  acts().filter(a=>isSleep(a)&&!hide.has(a.id)).forEach(a=>{const z=sleepData(a,m.s,m.e);if(!z||z.ds.length<3)return;
    if(z.short.length&&!has(bad,a.id))bad.push([z.short.length/z.ds.length*.6,a.id,`${nm(a)}: ${plural(z.short.length,'short night','short nights')}`,`Under ${dur(z.need)}. Go to bed ${dur(Math.ceil(z.lack/z.short.length/6e4)*6e4)} earlier on nights like that.`]);
    else if(z.bs<=30&&!has(good,a.id))good.push([.4,a.id,`${nm(a)}: steady bedtime`,`Around ${mhm(z.bm)}, give or take ${z.bs} min.`])});
  // waktu kosong mulai dari catatan pertama
  const a0=Math.max(m.s,m.first),el=Math.min(m.e,Date.now())-a0,un=el-Object.values(m.cur).reduce((q,v)=>q+v,0);
  if(el>0&&un/el>.15)bad.push([.05,'',`${Math.round(un/el*100)}% of the time is not tracked`,'Fill the empty blocks in History to make this advice more accurate.']);
  const top=l=>l.sort((p,q)=>q[0]-p[0]).slice(0,3).map(x=>[x[2],x[3]]);
  return {good:top(good),bad:top(bad)};
}
const REV={week:'Week in review',month:'Month in review',year:'Year in review'};
async function openReview(){
  const per=U.period,{s,e}=range(),D=new Date(s),y=D.getFullYear();
  const title=per==='year'?String(y):per==='month'?D.toLocaleDateString('en-GB',{month:'long',year:'numeric'}):`${fmtShort(s)} – ${fmtShort(addD(e,-1))}`;
  const file=`time-tracker-${per==='week'?`week-${Data.dayKey(s)}`:per==='month'?Data.dayKey(s).slice(0,7):y}.png`;
  let hide;try{hide=new Set(JSON.parse(localStorage.getItem(KEY+'-yhide')||'[]'))}catch{hide=new Set()}
  await Promise.race([Promise.all(['500','600'].map(w=>document.fonts.load(`${w} 40px "Space Grotesk"`))).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]); // tanpa internet: pakai huruf cadangan
  sheet(`<div class="rvs" tabindex="0" role="region" aria-label="${REV[per]}"><canvas id="yc" class="yc" role="img"></canvas></div>
    <div class="rvn"><button type="button" class="ib" id="f-x" aria-label="Close ${REV[per]}">✕</button><details class="rvd"><summary>Hide names</summary><div class="pick" id="yh"></div></details><button type="button" class="pri" id="ys">Save image</button></div>`,form=>{
    form.className='rvf';form.setAttribute('aria-label',REV[per]);
    const cv=form.querySelector('#yc'),list=form.querySelector('#yh'),wide=innerWidth>=1000;cv.classList.toggle('wide',wide);
    const draw=()=>{const ids=[...new Set([...drawReview(cv,per,s,e,title,hide,wide),...hide,...acts().filter(a=>Object.keys(a.goals||{}).length).map(a=>a.id)])].filter(k=>S.acts.some(a=>a.id===k));
      list.innerHTML=ids.map(k=>`<button type="button" class="a${hide.has(k)?' off':''}" data-hide="${esc(k)}" aria-pressed="${hide.has(k)}">${act(k).icon} ${esc(act(k).name)}</button>`).join('')};
    draw();
    list.onclick=e=>{const b=e.target.closest('[data-hide]');if(!b)return;const k=b.dataset.hide;hide.has(k)?hide.delete(k):hide.add(k);
      store('yhide',JSON.stringify([...hide]));draw()};
    form.querySelector('#f-x').onclick=closeSheet;
    form.querySelector('#ys').onclick=()=>cv.toBlob(async b=>{const ok=b&&await saveFile(new File([b],file,{type:'image/png'}));toast(ok?'Image saved'+IN_DOCS:'Image not saved')},'image/png');
  });
}
const KINDS=[['good','Productive'],['','Neutral'],['bad','Wasted']];
// persen per label; Neutral = sisanya, supaya jumlahnya selalu 100
const kindPct=(t,total)=>{const g=Math.round(t.good/total*100),b=Math.round(t.bad/total*100);return {good:g,bad:b,'':Math.max(0,100-g-b)}};
// pembagian waktu tercatat menurut label; '' bila belum ada aktivitas yang diberi label
function kindShare(per,total){
  if(!total||!S.acts.some(a=>a.kind))return '';
  const t={good:0,'':0,bad:0};for(const k in per)t[act(k).kind||'']+=per[k];
  const p=kindPct(t,total);
  return `<section class="kinds"><div class="kbar" aria-hidden="true">${KINDS.map(([k])=>t[k]?`<i class="k${k}" style="flex-grow:${t[k]}"></i>`:'').join('')}</div>
    <div class="kleg">${KINDS.map(([k,l])=>`<button data-kind="${k}" aria-label="${l}: ${p[k]}%, ${dur(t[k])}. Show details"><small><i class="k${k}"></i>${l}</small><b class="num">${p[k]}%</b><small class="num">${dur(t[k])}</small></button>`).join('')}</div></section>`;
}
// kapan label ini paling banyak: jam dan aktivitas dari periode yang dibuka, pola hari dari 8 minggu sampai akhir periode
function openKind(k){
  const {s,e,label}=range(),now=Date.now(),name=KINDS.find(x=>x[0]===k)[1],col={good:GOOD,'':'var(--muted)',bad:BAD}[k],is=x=>(act(x.a).kind||'')===k;
  const es=S.entries.filter(x=>is(x)&&ov(x,s,e)>0),pk=peakOf(es,s,e),per={};es.forEach(x=>per[x.a]=(per[x.a]||0)+ov(x,s,e));
  const total=Object.values(per).reduce((p,v)=>p+v,0),top=Object.keys(per).sort((p,q)=>per[q]-per[p]).slice(0,3);
  const all=S.entries.reduce((p,x)=>p+ov(x,s,e),0),rng=b=>`${pad(b.i)}:00–${pad((b.i+b.len)%24)}:00`;
  const t1=Math.min(e,sod(now)),t0=addD(t1,-56),W=Array.from({length:7},()=>({t:0,d:new Set(),seg:[]})),wd=d=>(new Date(d).getDay()+6)%7; // hari ini belum lengkap, jadi tidak ikut
  S.entries.forEach(x=>{if(x.s>=t1||(x.e??now)<=t0)return;for(let d=sod(Math.max(x.s,t0));d<Math.min(x.e??now,t1);d=addD(d,1)){const q=W[wd(d)],v=ov(x,d,addD(d,1));q.d.add(d);if(is(x)){q.t+=v;q.seg.push({a:x.a,s:Math.max(x.s,d),e:Math.min(x.e??now,addD(d,1))})}}});
  const days=W.reduce((p,q)=>p+q.d.size,0),avg=W.map(q=>q.d.size?q.t/q.d.size:0),mx=Math.max(...avg),b=avg.indexOf(mx),lo=avg.reduce((p,v,i)=>W[i].d.size&&(p<0||v<avg[p])?i:p,-1),long=i=>new Date(2024,0,1+i).toLocaleDateString('en-GB',{weekday:'long'}); // 1 Jan 2024 = Senin
  let sum='';
  if(days>=14&&mx){const g=W[b].seg,p=peakOf(g,-Infinity,Infinity).best,by={};g.forEach(x=>by[x.a]=(by[x.a]||0)+x.e-x.s);const m=act(Object.keys(by).sort((q,r)=>by[r]-by[q])[0]);
    sum=`<b>Highest on ${long(b)}s, mostly ${rng(p)}, mainly ${esc(m.name)}.</b>${avg[lo]<mx?` Lowest on ${long(lo)}s, ${dur(avg[lo])} on average.`:''}${k==='bad'?` Plan something else for ${long(b)} before ${pad(p.i)}:00.`:k==='good'?` Keep ${long(b)} ${rng(p)} free for your hardest work.`:''}`}
  sheet(`<h2>${name}</h2><p class="fn">${label} · <span class="num">${dur(total)}</span> · ${all?Math.round(total/all*100):0}% of tracked time</p>
    ${sum?`<p class="ksum" style="--c:${col}">${sum}</p>`:''}
    ${pk?`<section style="--c:${col}"><h3>Mostly ${rng(pk.best)}</h3><div class="ph" aria-hidden="true">${pk.h.map((v,i)=>`<i class="${(i-pk.best.i+24)%24<pk.best.len?'in':''}" style="height:${v/Math.max(...pk.h)*100}%" title="${pad(i)}:00 · ${dur(v)}"></i>`).join('')}</div>${H3}</section>`:`<p class="fn">No ${name.toLowerCase()} time in this period.</p>`}
    ${top.length?`<section><h3>Top activities</h3><ul class="kt">${top.map(a=>`<li><span>${act(a).icon} ${esc(act(a).name)}</span><span class="num">${dur(per[a])}<small>${Math.round(per[a]/total*100)}%</small></span></li>`).join('')}</ul></section>`:''}
    ${days?`<section style="--c:${col}"><h3>Average per weekday</h3><ul class="kd">${avg.map((v,i)=>`<li><span>${long(i).slice(0,3)}</span><span class="bar"><i style="width:${mx?v/mx*100:0}%;opacity:${i===b?1:.45}"></i></span><small>${avg[lo]<mx?i===b?'highest':i===lo?'lowest':'':''}</small><span class="num">${dur(v)}</span></li>`).join('')}</ul><p class="fn">${fmtShort(t0)} – ${fmtShort(addD(t1,-1))}, days with entries.</p></section>`:''}
    <div class="btns"><button type="button" class="ghost" id="f-x">Close</button></div>`,form=>{form.classList.add('kf');form.querySelector('#f-x').onclick=closeSheet});
}
// target mingguan dalam satu bulan (satu kolom per minggu) atau tahun (satu kolom per bulan); minggu masuk ke periode tempat Seninnya berada, sama dengan In review
function periodGoals(s,e){
  const year=U.period==='year',now=Date.now(),first=S.entries.reduce((q,x)=>Math.min(q,x.s),now),ws=[];
  for(let w=weekStart(addD(s,6));w<e&&w<=now;w=addD(w,7))if(addD(w,7)>first)ws.push(w);
  const done=ws.filter(w=>addD(w,7)<=now).length,rows=acts().map(a=>{const g=ws.map(w=>goalInfo(a,w)),f=g.slice(0,done).filter(Boolean);return {a,g,n:f.length,ok:f.filter(x=>x.st==='ok').length}})
    .filter(r=>r.g.some(Boolean)).sort((p,q)=>q.ok/(q.n||1)-p.ok/(p.n||1));
  if(!rows.length)return '';
  const sum=k=>rows.reduce((q,r)=>q+r[k],0),wk=w=>`${new Date(w).getDate()}–${new Date(addD(w,6)).getDate()}`,name={ok:'reached',over:'over',short:'short',run:'in progress'};
  // tahun: minggu tercapai / minggu selesai per bulan
  const mon=[...Array(12).keys()],mn=(i,l)=>new Date(2026,i,1).toLocaleDateString('en-GB',{month:l}),cell=(g,i)=>{const x=g.slice(0,done).filter((y,k)=>y&&new Date(ws[k]).getMonth()===i),k=x.filter(y=>y.st==='ok').length;
    return x.length?`<i class="${k/x.length>=.75?'ok':'over'}" title="${mn(i,'long')}: ${k} of ${plural(x.length,'week','weeks')}">${k}/${x.length}</i>`:'<i class="no"></i>'};
  return fold('goals','Weekly goals',sum('n')?`${sum('ok')} of ${sum('n')} reached`:'In progress',`<div class="mg${year?' yr':''}" style="--n:${year?12:ws.length}">
    <div class="mgw num">${year?mon.map(i=>`<span>${mn(i,'narrow')}</span>`).join(''):ws.map(w=>`<span>${wk(w)}</span>`).join('')}</div>
    ${rows.map(({a,g,n,ok})=>{const tg=g.findLast(Boolean).target;return `<button data-detail="${a.id}"><span class="mgh"><span>${a.icon} ${esc(a.name)}<small>${tg}</small></span><small>${n?`${ok} of ${plural(n,'week','weeks')}`:'in progress'}</small></span>
      <span class="mgw num">${year?mon.map(i=>cell(g,i)).join(''):g.map((x,i)=>x?`<i class="${x.st}" title="${wk(ws[i])}: ${name[x.st]}">${x.st==='ok'?'<b aria-hidden="true">✓</b>':x.st==='run'?'':'<b aria-hidden="true">✕</b>'}${dur(x.t)}<span class="sr">, ${name[x.st]}</span>${x.target===tg?'':`<small>${x.target}</small>`}</i>`:'<i>–</i>').join('')}</span></button>`}).join('')}
    <p class="fn">${year?'3/4 = 3 of 4 weeks reached · <b class="up">green</b> from 75%':'<b class="up">✓</b> reached · <b class="dn">✕</b> missed'}${!year&&done<ws.length?' · grey still in progress':''}</p></div>`);
}
function vReport(){
  if(U.detail)return vDetail();
  const {s,e,label}=range(), now=Date.now();
  const es=S.entries.filter(x=>ov(x,s,e)>0);
  const per={}; let total=0;
  es.forEach(x=>{const v=ov(x,s,e);per[x.a]=(per[x.a]||0)+v;total+=v});
  const us=usual(U.period,s,e),lw=weekStart(Math.min(e,now)-1);
  const delta=k=>{const v=us.diff(k,per[k]),q=want(k,lw)*v;if(!v)return '';const t=dur(Math.abs(v));
    return `<small class="dl${q>0?' up':q<0?' dn':''}" aria-label="${t} ${v>0?'more':'less'} than ${us.text}">${v>0?'↑':'↓'} ${t}</small>`};
  const days=s>now?0:Math.max(1,Math.ceil((Math.min(e,now)-s)/DAY));
  // kolom: per hari (minggu/bulan) atau per bulan (tahun)
  const bk=[];
  if(U.period==='day')for(let h=0;h<24;h++)bk.push([s+h*36e5,s+(h+1)*36e5,pad(h),h%3])
  else if(U.period==='year')for(let m=0;m<12;m++){const a=+new Date(new Date(s).getFullYear(),m,1),b=+new Date(new Date(s).getFullYear(),m+1,1);bk.push([a,b,'JFMAMJJASOND'[m]])}
  else for(let t=s,i=0;t<e;t=addD(t,1),i++){const dd=new Date(t);bk.push([t,addD(t,1),U.period==='week'?['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][dd.getDay()]:(dd.getDate()%5===1||dd.getDate()===1?dd.getDate():'')])}
  const order=Object.keys(per).sort((p,q)=>per[q]-per[p]);
  const cols=bk.map(([a,b])=>{const m={};let t=0;es.forEach(x=>{const v=ov(x,a,b);if(v){m[x.a]=(m[x.a]||0)+v;t+=v}});return {m,t,a,b}});
  const max=Math.max(...cols.map(c=>c.t),1);
  const lab=S.acts.some(a=>a.kind),byK=lab&&U.open.byLabel,kc={good:GOOD,'':'var(--muted)',bad:BAD};
  const part=c=>{if(!byK)return order.filter(k=>c.m[k]).map(k=>[act(k).color,c.m[k]]);const q={};for(const k in c.m){const n=act(k).kind||'';q[n]=(q[n]||0)+c.m[k]}return KINDS.filter(([k])=>q[k]).map(([k])=>[kc[k],q[k]])};
  const colHtml=cols.map(c=>`<div class="col${now>=c.a&&now<c.b&&U.period!=='year'?' today':''}" title="${dur(c.t)}">${part(c).map(([col,v])=>`<i style="--c:${col};height:${v/max*100}%"></i>`).join('')}</div>`).join('');
  const byHtml=lab?`<div class="by" role="group" aria-label="Chart colors">${[['','Activity'],[1,'Label']].map(([k,l])=>`<button data-by="${k}" aria-pressed="${!!byK===!!k}">${l}</button>`).join('')}</div>`:'';
  const hMax=max/36e5,step=[.25,.5,1,2,3,6,12,24,50,100,200,400].find(v=>hMax/v<=4)||800;
  const grid=Array.from({length:Math.floor(hMax/step+.001)},(_,i)=>(i+1)*step).map(v=>`<u style="bottom:${v/hMax*100}%"><span class="num">${v<1?v*60+'m':v+'h'}</span></u>`).join('');
  // waktu tidak tercatat = waktu yang sudah lewat di periode ini dikurangi yang tercatat
  // waktu yang benar-benar tercatat (tanpa menghitung dua kali catatan yang bertumpuk)
  const covered=(xs,a,b)=>{let sum=0,end=-Infinity;
    xs.map(x=>[Math.max(x.s,a),Math.min(x.e??now,b)]).filter(([p,q])=>q>p).sort((p,q)=>p[0]-q[0])
      .forEach(([p,q])=>{if(p>end){sum+=q-p;end=q}else if(q>end){sum+=q-end;end=q}});return sum};
  const elapsed=Math.max(0,Math.min(e,now)-s),union=covered(es,s,e),overlap=Math.max(0,total-union);
  const untracked=Math.max(0,elapsed-union),base=Math.max(elapsed,1);
  // hari-hari yang punya catatan bertumpuk (> 1 menit)
  const ovDays=[];
  if(overlap>=60e3){const by=new Map(),end=Math.min(e,now); // sekali jalan: catatan per hari
    es.forEach(x=>{for(let d=sod(Math.max(x.s,s));d<Math.min(x.e??now,end);d=addD(d,1))by.has(d)?by.get(d).push(x):by.set(d,[x])});
    [...by].sort((p,q)=>p[0]-q[0]).forEach(([t,xs])=>{const t1=addD(t,1),twice=xs.reduce((q,x)=>q+ov(x,t,t1),0)-covered(xs,t,t1);if(twice>=60e3)ovDays.push([t,twice])})}
  const yr=U.period==='year',top=Math.max(per[order[0]]||0,yr?0:untracked,1),pct=v=>Math.round(v/(yr?Math.max(total,1):base)*100);
  const T=U.period==='week'?weekTotals():null,rec=k=>T&&recordOf(k,T,s)?.fresh?`<span title="${want(k,s)>0?'Best':'Lowest'} week so far"> 🏆<span class="sr"> record week</span></span>`:'';
  const bars=order.map(k=>{const a=act(k);return `<button class="brow" data-detail="${k}" style="--c:${a.color}"><div class="bh"><span>${a.icon} ${esc(a.name)}${rec(k)}</span><span class="num">${delta(k)}${dur(per[k])}<small>${pct(per[k])}%</small></span></div><div class="bar"><i style="width:${per[k]/top*100}%"></i></div></button>`}).join('')
    +`<div class="untr"><div class="bh"><span>Untracked</span><span class="num">${dur(untracked)}<small>${yr?`${Math.round(untracked/base*100)}% of the year`:`${pct(untracked)}%`}</small></span></div>${yr?'':`<div class="bar"><i style="width:${untracked/top*100}%"></i></div>`}</div>`
    +`<div class="totr${overlap>=60e3?' bad':''}"><div class="bh"><span>Total</span><span class="num"><b>${dur(total+untracked)}</b><small>of ${dur(elapsed)}${e>now?' so far':''}</small></span></div>
      ${overlap>=60e3?`<p class="ovl">${dur(overlap)} counted twice: some entries run at the same time.${ovDays.length?` Tap a day to fix it:`:''}</p>
        ${ovDays.length?`<div class="ovd">${ovDays.slice(0,31).map(([t,v])=>`<button data-goto="${t}" data-ov="1">${fmtShort(t)} <small class="num">+${dur(v)}</small></button>`).join('')}${ovDays.length>31?`<span>+${ovDays.length-31} more</span>`:''}</div>`:''}`:''}</div>`;
  const goals=U.period==='week'?acts().map(a=>[a,goalInfo(a,s)]).filter(([,g])=>g).sort((p,q)=>GST.indexOf(p[1].st)-GST.indexOf(q[1].st)):[];
  const goalHtml=U.period==='month'||U.period==='year'?periodGoals(s,e):goals.length?fold('goals','Weekly goals',[['ok','reached'],['over','over'],['short','short'],['run','in progress']].map(([k,l])=>[goals.filter(([,g])=>g.st===k).length,k,l]).filter(([n])=>n).map(([n,k,l])=>`<span${k==='over'||k==='short'?' class="danger"':''}>${n} ${l}</span>`).join(' · '),`<div class="bars">${goals.map(([a,g])=>`<button class="brow" data-detail="${a.id}" style="--c:${g.st==='over'||g.st==='short'?'#e5484d':g.warn?'#e8890c':g.st==='ok'?'#2e9e6e':'var(--muted)'}"><div class="bh"><span>${a.icon} ${esc(a.name)}<small>${g.target}</small></span><span class="num">${dur(g.t)}</span></div><div class="bar"><i style="width:${g.pct}%"></i></div><small class="gt ${g.cls}">${g.text}</small></button>`).join('')}</div>`):'';
  const cmpHtml=us.n&&total?`<p class="fn cmp">↑ ↓ compared with ${us.text}${e>now?', up to the same time':''}${bars.includes('🏆')?' · 🏆 record week':''}</p>`:'';
  return `${repHead(label,e,now)}${REV[U.period]&&total?`<button class="rvb" data-do="review"><b>${REV[U.period]}</b><i>›</i></button>`:''}
    ${total?`<div class="chart">${byHtml}<div class="cols">${colHtml}${grid}</div><div class="axl">${bk.map(b=>`<span${b[3]?' class="x"':''}>${b[2]}</span>`).join('')}</div></div>${kindShare(per,total)}${goalHtml}${fold('all','All activities',`${dur(total)} tracked${overlap>=60e3?` · <span class="danger">${dur(overlap)} counted twice</span>`:''}`,`${cmpHtml}${yr?'<p class="fn pt1">% of tracked time</p>':''}<div class="bars">${bars}</div>`)}${yr?'':timeMap(es,order,s,e,now)}${reasons(es,s,e)}`
      :`${goalHtml}<div class="empty">No data in this period yet.</div>`}
    <div class="rlinks"><button data-do="compare">Compare periods ›</button></div>`;
}

/* ---------- pengaturan ---------- */
function ago(t){if(!t)return 'never';const m=Math.floor((Date.now()-t)/6e4);
  if(m<1)return 'just now';if(m<60)return `${m} min ago`;if(m<24*60)return `${Math.floor(m/60)} h ago`;
  if(m<7*24*60)return `${Math.floor(m/1440)} days ago`;
  return `${new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}, ${hm(t)}`}
function syncLabel(){
  if(!sync.enabled)return 'Sync is not set up';
  if(!sync.user)return 'Not signed in';
  return {syncing:'Syncing…',offline:'Offline · will send automatically when online',error:sync.error||'Sync failed',
    idle:`Synced ${ago(sync.lastSync)}`}[sync.status]||'';
}
let devCache=null;
function devicesHtml(){
  if(!sync.user)return '';
  if(!devCache){devCache='loading';Data.listDevices().then(d=>{devCache=d;if(U.view==='settings')render()}).catch(()=>{devCache=[];});}
  const list=Array.isArray(devCache)?devCache:[];
  return `<h3 class="sh">Devices</h3><div class="card">${list.length?list.map(d=>`<div class="item static"><span class="dev"><span class="dico2">${Data.isMobileName(d.name)?'📱':'💻'}</span><span><b>${esc(d.name)}${d.me?' <em class="tag">this device</em>':''}</b><small>Last synced ${ago(d.last)}</small></span></span>${d.me?'':`<button class="btn" data-rmdev="${d.id}">Remove</button>`}</div>`).join('')
    :`<div class="item static"><span><small>${devCache==='loading'?'Loading…':'No devices yet.'}</small></span></div>`}</div>`;
}
async function removeDevice(id){
  const d=Array.isArray(devCache)&&devCache.find(x=>x.id===id);if(!d)return;
  devCache=devCache.filter(x=>x.id!==id);render();
  try{await Data.removeDevice(id)}catch(e){devCache=null;render();return toast('Could not remove device: '+e.message)}
  toast(`${d.name} removed`,async()=>{await Data.restoreDevice(d).catch(()=>{});devCache=null;render()});
}
// notifikasi dan widget: disimpan per perangkat, dijalankan oleh aplikasi Android
const DAYN=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const NT={maxOn:true,paceOn:true,lead:15,hitOn:true,minOn:true,days:[0,1,2,3,4,5,6],time:'06:30',sessOn:true,sumOn:true,sumTime:'08:00',backup:true,sel:null,...(()=>{try{return JSON.parse(localStorage.getItem(KEY+'-notif'))||{}}catch{return {}}})()};
const ntSel=()=>{const ids=acts().map(a=>a.id);return (NT.sel||ids.slice(0,8)).filter(k=>ids.includes(k))};
const ntSw=(k,l,s)=>`<button class="item" role="switch" aria-checked="${NT[k]}" data-nt="${k}"><span><b>${l}</b><small>${s}</small></span><span class="sw" aria-hidden="true"></span></button>`;
const ntChips=(k,l,on,list)=>`<div class="item static col${on?'':' dim'}"><b>${l}</b><div class="pick${k==='days'?' d7':''}">${list.map(([v,n,p])=>`<button type="button" class="a" data-nt="${k}" data-val="${v}" aria-pressed="${p}" ${on?'':'disabled'}>${n}</button>`).join('')}</div></div>`;
const ntTime=(k,on)=>`<label class="item static${on?'':' dim'}"><b>Time</b><input type="time" class="ti nt" data-ntt="${k}" value="${NT[k]}" ${on?'':'disabled'}></label>`;
// izin HP yang dibutuhkan notifikasi; hanya tampil di Android
let perm=null;
const loadPerm=async()=>{perm=await Native.status();if(U.view==='settings')render()};
const permHtml=()=>!perm?'':`<div class="card">${[['notif','Notifications','Allowed','Not allowed: no alerts will appear'],['battery','Background activity','Allowed','Restricted: alerts and widgets may be late']].map(([k,l,ok,no])=>`<div class="item static"><span><b>${l}</b><small${perm[k]?'':' class="danger"'}>${perm[k]?ok:no}</small></span>${perm[k]?'':`<button class="btn" data-do="perm" data-p="${k}">Fix</button>`}</div>`).join('')}</div>`;
function notifHtml(){
  const sel=ntSel();
  return fold('setNotif','Notifications',`${['minOn','maxOn','sessOn','sumOn'].filter(k=>NT[k]).length} of 4 on`,`${Native.on?permHtml():`<p class="fn nn">${WEBN?'Session alerts also work on this computer. The rest takes effect in the Android app.':'These settings take effect in the Android app.'}</p>`}
    <div class="card">${ntSw('minOn',"Today's plan",'Every morning: what to do and what to limit. Nothing is sent when all goals are safe')}
      ${ntChips('days','Days',NT.minOn,DAYN.map((d,i)=>[i,d,NT.days.includes(i)]))}${ntTime('time',NT.minOn)}</div>
    <div class="card">${ntSw('maxOn','Limit warnings','For activities with a weekly maximum')}
      ${ntChips('lead','Warn me before',NT.maxOn,[5,15,30].map(n=>[n,n+' min',NT.lead===n]))}
      ${ntSw('hitOn','When a limit is reached','Once, when it runs out')}${ntSw('paceOn','Early pace warning','Once a day per activity, if it will run out before Sunday')}</div>
    <div class="card">${ntSw('sessOn','Session alerts','When a session runs out')}${webNotifHtml()}</div>
    <div class="card">${ntSw('sumOn','Weekly summary','Every Monday, about last week')}${ntTime('sumTime',NT.sumOn)}</div>`)
    +fold('setWidget','Widget',plural(sel.length,'activity','activities'),`<div class="card">${ntChips('sel',`Activities (${sel.length}, minimum 4). The first 8 show without scrolling`,true,acts().map(a=>[a.id,`${a.icon} ${esc(a.name)}`,sel.includes(a.id)]))}</div>`);
}
const helpHtml=()=>fold('setHow','Help','Cara memakai aplikasi',`<div class="hp" lang="id">${HOW.map(([h,l])=>`<h3>${h}</h3><ol>${l.map(x=>`<li>${x}</li>`).join('')}</ol>`).join('')}</div>`)
  +fold('setFeat','Help','Penjelasan setiap fitur',`<div class="hp" lang="id">${FEAT.map(([h,l],i)=>`<details data-fold="feat${i}"${U.open['feat'+i]?' open':''}><summary>${h}</summary><dl>${l.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></details>`).join('')}</div>`);
function setNt(k,v){
  if(v===undefined)NT[k]=!NT[k];
  else if(k==='lead')NT.lead=+v;
  else if(k==='days')NT.days=NT.days.includes(+v)?NT.days.filter(x=>x!==+v):[...NT.days,+v];
  else if(k==='sel'){const s=ntSel(),on=s.includes(v);if(on&&s.length<=4)return toast('The widget needs at least 4 activities');NT.sel=on?s.filter(x=>x!==v):[...s,v]}
  store('notif',JSON.stringify(NT))
  render();document.querySelector(`[data-nt="${k}"]${v===undefined?'':`[data-val="${CSS.escape(v)}"]`}`)?.focus({preventScroll:true});
}
function vSettings(){
  const hidden=S.acts.filter(a=>a.hidden);
  let syncCard;
  if(Data.DEMO)syncCard=`<div class="card"><div class="item static"><span><b>Sample data is never synced</b><small>Exit sample data to sign in and use your own entries</small></span><button class="btn" data-do="undemo">Exit</button></div></div>`;
  else if(!sync.enabled)syncCard=`<div class="card"><div class="item static"><span><b>Not set up</b><small>Data is stored on this device only. Fill in firebase-config.js to enable sync (see PANDUAN.md).</small></span></div></div>`;
  else if(!sync.user)syncCard=`<form class="card login" id="loginForm" novalidate>
      <div class="item static"><span><b>Sign in to sync</b><small>Use the same email & password on every device</small></span></div>
      <div class="lf"><input id="lg-email" type="email" autocomplete="username" placeholder="Email" inputmode="email">
        <input id="lg-pw" type="password" autocomplete="current-password" placeholder="Password (min. 6 characters)">
        <p class="err" id="lg-err">${esc(U.authErr||'')}</p>
        <div class="btns"><button type="button" class="ghost" data-do="signup">Sign up</button><button class="pri" data-do="signin">Sign in</button></div>
        <button type="button" class="linkb" data-do="reset">Forgot password?</button></div></form>`;
  else syncCard=`<div class="card"><div class="item static"><span><b>${esc(sync.user.email)}</b><small>${esc(syncLabel())}${sync.pending?` · ${plural(sync.pending,'change','changes')} waiting to upload`:''}</small></span><button class="btn" data-do="syncnow">Sync</button></div>
      <button class="item" data-do="signout"><span><b class="danger">Sign out</b><small>Removes data from this device; your data on the server stays safe</small></span></button></div>`;
  const lb=U.lastBackup;
  return `<button class="back" data-do="closeSettings">‹ Timer</button><h1 class="pt">Settings</h1>
    <div class="set">${fold('setSync','Sync',Data.DEMO?'Off for sample data':!sync.enabled?'Not set up':sync.user?esc(syncLabel()):'Not signed in',syncCard+devicesHtml())}
    ${notifHtml()}
    ${Data.DEMO&&tourDemo!=='data'?'':fold('setData','Data and backup',lb?`Last backup ${ago(lb)}`:'Never backed up',`<div class="card">
      <button class="item" data-do="csv"><span><b>Export CSV</b><small>${plural(S.entries.length,'entry','entries')} · open in Excel or Google Sheets</small></span><i>›</i></button>
      <button class="item" data-do="json"><span><b>Backup (JSON)</b><small>${lb?`Last backup ${ago(lb)}`:'Never backed up'}</small></span><i>›</i></button>
      <label class="item" for="imp"><span><b>Restore from backup</b><small>Choose a backup .json file</small></span><i>›</i></label>
      <input type="file" id="imp" accept=".json,application/json" hidden>
      ${ntSw('backup','Automatic backup','Android app: every month, JSON and CSV in Documents/Time Tracker')}
    </div>
    ${(!lb||Date.now()-lb>30*DAY)&&S.entries.length?`<p class="fn warn-t">Back up once a month and keep the file in Google Drive.</p>`:''}`)}
    ${hidden.length?fold('setArch','Archived activities',plural(hidden.length,'activity','activities'),`<div class="card">${hidden.map(a=>`<div class="item static"><span><b>${a.icon} ${esc(a.name)}</b></span><button class="btn" data-restore="${a.id}">Restore</button></div>`).join('')}</div>`):''}
    ${helpHtml()}</div>
    <p class="fn ver"><img src="logo.svg" alt="" width="56" height="56">Time Tracker · version 2.2.0</p>`;
}
const fmtDT=t=>{const d=new Date(t);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
function exportText(kind){
  if(kind==='json')return JSON.stringify({app:'waktu',version:1,exported:new Date().toISOString(),
    acts:S.acts.map(a=>({id:a.id,name:a.name,icon:a.icon,color:a.color,order:a.order,hidden:!!a.hidden,...Data.goalOf(a)})),
    entries:[...S.entries].sort((p,q)=>p.s-q.s).map(({id,a,s,e,n,l,w})=>({id,a,s,e:e??null,n:n||'',...(l?{l}:{}),...(w?{w}:{})}))});
  // koma: standar CSV, langsung terbagi ke kolom di Excel berbahasa Inggris & Google Sheets
  const cell=v=>{v=String(v??'');return /[,"\n\r]/.test(v)?`"${v.replace(/"/g,'""')}"`:v};
  const rows=[['Date','Activity','Start','End','Duration (min)','Note','Over-limit reason']];
  [...S.entries].sort((p,q)=>p.s-q.s).forEach(x=>rows.push([fmtDT(x.s),act(x.a).name,hm(x.s),x.e==null?'':(sod(x.e)!==sod(x.s)?fmtDT(x.e)+' ':'')+hm(x.e),x.e==null?'':Math.round((x.e-x.s)/6e4),x.n,whyL(x.w||'')]));
  return '﻿'+rows.map(r=>r.map(cell).join(',')).join('\r\n');
}
// simpan berkas; false bila dibatalkan atau ditolak
async function saveFile(file){
  if(Native.on)try{await Native.saveDoc(file);return true}catch(e){console.warn(e);return false}
  // di HP pakai menu Bagikan (bisa langsung simpan ke Files / Google Drive); di laptop unduh biasa
  if(/iPhone|iPad|Android/.test(Data.deviceName())&&navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file],title:file.name});return true}catch(e){if(e.name==='AbortError')return false}
  }
  const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);return true;
}
const IN_DOCS=Native.on?' in Documents/Time Tracker':'';
// Android: cadangan otomatis sekali sebulan, saat aplikasi dibuka
async function autoBackup(){
  const m=fmtDT(Date.now()).slice(0,7);let done='';try{done=localStorage.getItem(KEY+'-auto')}catch{}
  if(!Native.on||!NT.backup||!S.entries.length||done===m)return;
  if(await download('json',true)&&await download('csv',true))store('auto',m);
}
async function download(kind,quiet){
  const text=exportText(kind),ext=kind==='json'?'json':'csv',name=`time-tracker-${kind==='json'?'backup':'entries'}-${fmtDT(Date.now())}.${ext}`;
  const type=kind==='json'?'application/json':'text/csv';
  if(!await saveFile(new File([text],name,{type})))return quiet||Native.on&&toast('File not saved');
  if(kind==='json'){U.lastBackup=Date.now();Data.setLastBackup(U.lastBackup);render()}if(!quiet)toast((kind==='json'?'Backup saved':'CSV saved')+IN_DOCS);return true;
}
async function importFile(file){
  try{
    const d=JSON.parse(await file.text());
    if(!Array.isArray(d.acts)||!Array.isArray(d.entries))throw 0;
    const prev=S.acts.map(a=>({goals:{},sess:0,kind:'',...a})),track=trackUndo();
    const safe=v=>/^[^<>&"']+$/.test(v); // id, ikon, dan warna ditampilkan apa adanya, jadi tidak boleh berisi HTML
    const ok=d.entries.filter(x=>x&&safe(x.id)&&safe(x.a)&&x.id&&x.a&&typeof x.s==='number'&&(x.e==null||typeof x.e==='number'));
    d.acts.forEach(a=>{if(!a||!a.id||!a.name||!safe(a.id))return;const v={id:a.id,name:String(a.name),icon:a.icon&&safe(a.icon)?a.icon:'⭐',color:/^#[0-9a-f]{6}$/i.test(a.color)?a.color:COLORS[0],order:a.order??99,hidden:!!a.hidden,...Data.goalOf(a)};
      const i=S.acts.findIndex(y=>y.id===a.id);if(i<0)S.acts.push(v);else Object.assign(S.acts[i],v,v.goals&&{goals:{...S.acts[i].goals,...v.goals}})}); // target yang lebih baru dari backup tetap ada, sama seperti di server
    S.acts.sort((p,q)=>(p.order??99)-(q.order??99));
    const ids=new Map(S.entries.map((x,i)=>[x.id,i]));
    ok.forEach(x=>{const v={id:x.id,a:x.a,s:x.s,e:x.e??null,n:String(x.n||''),...(x.l>0?{l:Math.round(x.l)}:{}),...(x.w&&typeof x.w==='string'?{w:x.w.slice(0,40)}:{})};const i=ids.get(x.id);if(i==null)S.entries.push(v);else Object.assign(S.entries[i],v)});
    Data.adoptOld([]); // backup lama di perangkat baru: bawaan umum yang belum dipakai tidak ikut menumpuk; commit() mengirim perubahannya
    const undo=track(),added=S.acts.filter(a=>!prev.some(p=>p.id===a.id)).map(a=>a.id);
    commit();
    toast(`${plural(ok.length,'entry','entries')} restored`,()=>{undo();
      S.acts=S.acts.filter(a=>!added.includes(a.id));
      // server hanya bisa menambah tanggal target, jadi tanggal dari backup diisi target yang berlaku sebelumnya
      prev.forEach(p=>{const a=S.acts.find(x=>x.id===p.id);if(!a)S.acts.push({...p});else Object.assign(a,p,{goals:{...Object.fromEntries(Object.keys(a.goals||{}).map(k=>[k,goalAt(p,+new Date(k+'T00:00'))])),...p.goals}})});
      S.acts.sort((p,q)=>(p.order??99)-(q.order??99));commit()});
  }catch{toast('This file is not a valid Time Tracker backup')}
}

function render(){
  if(!sync.ready||pinch)return; // selama mencubit jadwal tidak diganti; pinchStop() menggambar ulang
  $('#demo').hidden=!Data.DEMO;document.body.classList.toggle('demo',Data.DEMO);
  const ts=$('#todayScroll'),keep=ts?ts.scrollTop:null;
  const vals={};document.querySelectorAll('#app input[id]').forEach(i=>{if(i.type!=='file')vals[i.id]=i.value});
  const focus=document.activeElement?.id;
  H=U.view==='history'?H0*U.zoom:H0;
  $('#app').innerHTML=({timer:vTimer,history:vHistory,report:vReport,settings:vSettings})[U.view]();
  const nt=$('#todayScroll');
  if(nt)nt.scrollTop=keep??Math.max(0,((Date.now()-sod(Date.now()))/6e4-150)*H/60);
  for(const [k,v] of Object.entries(vals)){const i=document.getElementById(k);if(i)i.value=v}
  if(focus&&document.getElementById(focus)?.matches('input'))document.getElementById(focus).focus();
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===U.view));
  updateTitle();armSession();backSync();Native.push();
  if(U.view==='timer')fitTiles();
  if(U.view==='history')fitWeek();
}
// HP: atur tinggi ubin supaya semua ubin muat satu layar tanpa scroll,
// lalu kecilkan huruf nama yang tidak muat (kata tidak pernah dipotong di tengah).
function fitTiles(){
  const g=document.querySelector('.grid');if(!g)return;
  const tiles=[...g.children];
  if(innerWidth>=768){g.style.removeProperty('--tile-h');g.style.removeProperty('--emo');tiles.forEach(t=>{const n=t.querySelector('.nm');if(n)n.style.fontSize=''});return}
  const cols=4,rows=Math.ceil(tiles.length/cols),gap=8;
  const top=g.getBoundingClientRect().top+scrollY,nav=document.getElementById('nav').offsetHeight;
  const avail=innerHeight-top-nav-12-(touring()?$('.tcard').offsetHeight:0);
  const h=Math.max(64,Math.min(120,Math.floor((avail-gap*(rows-1))/rows)));
  g.style.setProperty('--tile-h',h+'px');
  g.style.setProperty('--emo',Math.round(Math.max(18,Math.min(28,h*.3)))+'px');
  let tall=0;
  for(const t of tiles){
    const n=t.querySelector('.nm');if(!n)continue;n.textContent=n.textContent.replaceAll('\u00ad','');n.style.letterSpacing='';
    let size=12.5;n.style.fontSize=size+'px';const tg=t.querySelector('.tg');
    const over=()=>n.scrollWidth>n.clientWidth+.5||n.scrollHeight>n.clientHeight+.5||t.scrollHeight>t.clientHeight+.5||(tg&&n.getBoundingClientRect().bottom>tg.getBoundingClientRect().top+.5);
    while(size>11&&over()){size-=.5;n.style.fontSize=size+'px'}
    if(n.scrollWidth>n.clientWidth+.5)n.style.letterSpacing='-.03em';
    if(n.scrollWidth>n.clientWidth+.5)n.textContent=n.textContent.replace(/(\p{L}{4,})(ment|tion|ness|ing)\b/gu,'$1\u00ad$2');
    // HP sangat sempit (mis. iPhone SE lama): kalau tetap tidak muat, baru boleh dipotong
    n.style.overflowWrap=n.scrollWidth>n.clientWidth+.5?'anywhere':'';
    tall=Math.max(tall,t.scrollHeight-t.clientHeight,tg?n.getBoundingClientRect().bottom-tg.getBoundingClientRect().top+2:0);
  }
  if(tall>0)g.style.setProperty('--tile-h',Math.ceil(h+tall)+'px'); // nama panjang: semua ubin sedikit lebih tinggi, huruf tidak dikecilkan lagi
}
// Weekly di HP: nama ditulis di bawah ikon hanya bila semua katanya muat utuh
function fitWeek(){
  if(innerWidth>640)return;
  const l=[...document.querySelectorAll('.wk .ev em')];l.forEach(e=>e.classList.remove('no'));
  l.map(e=>{const b=e.closest('.ev');return e.scrollWidth>e.clientWidth||b.scrollHeight>b.clientHeight||e.parentNode.scrollHeight>e.parentNode.clientHeight+1}).forEach((x,i)=>l[i].classList.toggle('no',x));
}
let fitT;addEventListener('resize',()=>{clearTimeout(fitT);fitT=setTimeout(()=>{if(U.view==='timer')fitTiles();if(U.view==='history')fitWeek()},120)});
document.fonts?.ready?.then(()=>{if(U.view==='timer')fitTiles()});

// judul tab & tanda di ikon aplikasi saat ada timer berjalan
let lastBadge=null;
function updateTitle(){
  const r=runs()[0];
  const t=r?`${dur(Date.now()-r.s)} ${act(r.a).icon} ${act(r.a).name}`:'Time Tracker';if(document.title!==t)document.title=t;
  if(lastBadge!==!!r){lastBadge=!!r;try{r?navigator.setAppBadge?.():navigator.clearAppBadge?.()}catch{}}
}
function tick(){
  updateTitle(); // tiap kali, karena browser memperlambat tab di latar belakang
  if(typeof lp!=='undefined'&&lp)return; // jangan gambar ulang saat ubin sedang ditahan/digeser
  if(U.view==='timer'&&sod(Date.now())!==U.lastDay)return render();
  checkSession();
  const n=Date.now();
  if((U.view==='history'||U.view==='timer')&&Math.floor(n/6e4)!==U.lastMin){U.lastMin=Math.floor(n/6e4);return render()}
  document.querySelectorAll('[data-from]').forEach(el=>{el.textContent=dur(+el.dataset.base+n-+el.dataset.from,el.dataset.sec)});
}
setInterval(tick,1000);
document.addEventListener('visibilitychange',async()=>{if(document.hidden)return;render();if(Native.on){await Native.sync();render();openRoute()}});

/* ---------- toast ---------- */
let tT;
function toast(msg,undo){
  const el=$('#toast');
  el.innerHTML=`<span>${esc(msg)}</span>${undo?'<button type="button">Undo</button>':''}`;
  if(undo)el.querySelector('button').onclick=()=>{undo();el.classList.remove('show')};
  el.classList.toggle('low',U.view==='timer');
  el.classList.add('show');clearTimeout(tT);tT=setTimeout(()=>el.classList.remove('show'),3500);
}

/* ---------- sheet (form bawah) ---------- */
function sheet(html,bind){
  const r=$('#sheetRoot');
  r.innerHTML=`<div class="sheet"><form novalidate>${html}</form></div>`;
  const wrap=r.firstChild,form=wrap.firstChild;
  const opened=Date.now();
  // ubin bereaksi saat jari diangkat; klik susulan dari sentuhan itu jatuh di lembar yang baru terbuka, jadi abaikan klik yang tidak diawali tekanan di sini
  let pressed=false,onWrap=false; // onWrap: tekanan dimulai di latar; lembar bisa pindah di tengah ketukan
  wrap.addEventListener('pointerdown',e=>{pressed=true;onWrap=e.target===wrap},true);
  wrap.addEventListener('mousedown',e=>{if(!pressed)e.preventDefault()},true); // sentuhan yang sama juga tidak boleh memilih kolom isian
  wrap.addEventListener('click',e=>{if(e.detail&&!pressed){e.stopImmediatePropagation();e.preventDefault()}},true);
  wrap.addEventListener('click',e=>{if(e.target===wrap&&onWrap&&Date.now()-opened>450)closeSheet()});
  wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');if(form.querySelector('h2'))wrap.setAttribute('aria-label',form.querySelector('h2').textContent);
  // Layar sentuh: selama mengetik isi lembar naik ke atas keyboard, latarnya tetap sampai ke dasar layar supaya tidak ada celah.
  // Tinggi keyboard diambil dari browser; di dalam bingkai artifact tidak tersedia, jadi dipakai perkiraan 45% layar
  const H=innerHeight,typing=i=>!!i?.matches?.('input:not([type=time]):not([type=color]):not([type=date]):not([type=file]),textarea');
  form.addEventListener('focusin',e=>{if(!typing(e.target)||!matchMedia('(pointer:coarse)').matches)return;
    const lift=()=>{const v=visualViewport,k=innerHeight-v.height*v.scale;document.documentElement.style.setProperty('--kb',(H-innerHeight>100?0:k>100?k:H*.45)+'px')};
    lift();wrap.classList.add('kb');e.target.scrollIntoView({block:'center'});
    if(!wrap.kbR){wrap.kbR=1;const r=()=>{if(!wrap.isConnected)return visualViewport.removeEventListener('resize',r);lift()};visualViewport.addEventListener('resize',r)}});
  form.addEventListener('focusout',()=>setTimeout(()=>{if(!typing(document.activeElement))wrap.classList.remove('kb')},250));
  form.addEventListener('mousedown',e=>{if(wrap.classList.contains('kb')&&e.target.closest('button'))e.preventDefault()}); // keyboard tidak menutup di tengah ketukan
  bind(form);backSync();
  form.querySelector('input:not(#wt)')?.focus({preventScroll:true}); // kolom alasan tidak wajib, jadi keyboard tidak langsung dibuka
}
const closeSheet=()=>{$('#sheetRoot').innerHTML='';backSync()};
/* ---------- tombol Back: tutup lembar, lalu detail, lalu Settings/tab lain, baru keluar dari aplikasi ---------- */
try{history.scrollRestoration='manual'}catch{} // tanpa ini browser menggeser ubin di bawah jari setelah lembar ditutup
let backOn=false,backWait=0,backT;
const deep=()=>touring()||!!$('#sheetRoot').firstChild||U.view!=='timer';
// satu entri riwayat dipasang selama ada yang bisa ditutup, dan dilepas begitu kembali ke Timer
function backSync(){clearTimeout(backT);backT=setTimeout(()=>{
  if(backWait||deep()===backOn)return;
  try{if(!backOn){history.pushState({waktu:1},'');backOn=true}
    else{backOn=false;backWait=setTimeout(()=>{backWait=0;backSync()},2000);history.back()}}catch{}},0)}
addEventListener('popstate',()=>{
  if(backWait){clearTimeout(backWait);backWait=0;return backSync()}
  backOn=false;
  if(touring())backTour();
  else if($('#sheetRoot').firstChild)closeSheet();
  else if(U.view==='report'&&U.detail){U.detail=null;render();scrollTo(0,0)}
  else if(U.view!=='timer'){U.view='timer';U.detail=null;render();scrollTo(0,0)}
  backSync()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
function picker(form,sel,cb){form.addEventListener('click',e=>{const b=e.target.closest(sel);if(!b)return;form.querySelectorAll(sel).forEach(x=>x.classList.toggle('sel',x===b));cb(b)})}

function editAct(aid){
  const a=aid?act(aid):{id:uid(),name:'',icon:'⭐',color:COLORS[S.acts.length%COLORS.length],order:S.acts.length,hidden:false};
  let icon=a.icon,color=a.color,kind=a.kind||'';const G=goalAt(a);
  sheet(`<h2>${aid?'Edit activity':'New activity'}</h2>
    <label class="fld"><span>Name</span><input id="f-name" maxlength="30" value="${esc(a.name)}" placeholder="e.g. Reading"></label>
    <div class="fld"><span>Icon</span><div class="pick">${EMO.map(e=>`<button type="button" class="e${e===icon?' sel':''}" data-emo="${e}">${e}</button>`).join('')}<input class="e${EMO.includes(icon)?'':' sel'}" id="f-emo" value="${EMO.includes(icon)?'':esc(icon)}" placeholder="+" autocomplete="off" aria-label="Your own icon: type an emoji"></div></div>
    <div class="fld"><span>Color</span><div class="pick">${COLORS.map(c=>`<button type="button" class="c${c===color?' sel':''}" data-col="${c}" style="--c:${c}" aria-label="Color ${c}"></button>`).join('')}<button type="button" class="c rb${COLORS.includes(color)?'':' sel'}" id="f-rb" aria-label="Your own color"></button></div>
      <div class="qrow" id="f-cx"${COLORS.includes(color)?' hidden':''}><input type="color" id="f-cp" value="${color.toLowerCase()}" aria-label="Pick a color"><input id="f-hex" class="ti" maxlength="7" value="${color}" placeholder="#4F7CE8" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Hex code"></div></div>
    <div class="two"><label class="fld"><span>Minimum hours / week</span><input id="f-min" type="number" inputmode="decimal" min="0.5" max="168" step="0.5" value="${G.min||''}" placeholder="No minimum"></label>
      <label class="fld"><span>Maximum hours / week</span><input id="f-max" type="number" inputmode="decimal" min="0.5" max="168" step="0.5" value="${G.max||''}" placeholder="No limit"></label></div>
    <p class="fn" style="margin:-6px 0 0">Applies from this week. Past weeks keep their old goal.</p>
    <label class="fld"><span>Session limit in minutes (set each time you start)</span><input id="f-sess" type="number" inputmode="numeric" min="1" max="1440" step="1" value="${a.sess||''}" placeholder="No session limit"></label>
    <div class="fld"><span>Label</span><div class="pick">${KINDS.map(([k,l])=>`<button type="button" class="a${k===kind?' sel':''}" data-kind="${k}">${l}</button>`).join('')}</div></div>
    <p class="err" id="f-err"></p>
    <div class="btns">${aid?'<button type="button" class="ghost danger" id="f-del">Archive</button>':''}<button type="button" class="ghost" id="f-x">Cancel</button><button class="pri">Save</button></div>`,form=>{
    const q=s=>form.querySelector(s),em=q('#f-emo'),rb=q('#f-rb'),cx=q('#f-cx'),hex=q('#f-hex'),cp=q('#f-cp');let badHex=false;
    const only=(sel,el)=>{form.querySelectorAll(sel).forEach(x=>x.classList.toggle('sel',x===el))};
    picker(form,'[data-emo]',b=>{icon=b.dataset.emo;em.value='';em.classList.remove('sel')});
    em.onfocus=()=>em.select();
    em.oninput=()=>{ // ambil satu emoji (atau huruf) terakhir yang diketik
      const l=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter().segment(em.value.trim())].map(x=>x.segment):[...em.value.trim()];
      if(!l.length)return;icon=em.value=l[l.length-1];only('.e',em)};
    picker(form,'[data-col]',b=>{color=b.dataset.col;rb.classList.remove('sel');cx.hidden=true;badHex=false});
    rb.onclick=()=>{only('.c',rb);cx.hidden=false;hex.value=color;cp.value=color.toLowerCase();hex.focus()};
    cp.oninput=()=>{color=hex.value=cp.value.toUpperCase();badHex=false};
    hex.oninput=()=>{let v=hex.value.trim().replace(/^#?/,'#');if(/^#[0-9a-f]{3}$/i.test(v))v='#'+[...v.slice(1)].map(c=>c+c).join('');
      badHex=!/^#[0-9a-f]{6}$/i.test(v);if(!badHex){color=v.toUpperCase();cp.value=v.toLowerCase();q('#f-err').textContent=''}};
    picker(form,'[data-kind]',b=>kind=b.dataset.kind);
    form.querySelector('#f-x')?.addEventListener('click',closeSheet);
    form.querySelector('#f-del')?.addEventListener('click',()=>{
      a.hidden=true;S.entries.forEach(x=>{if(x.a===a.id&&x.e==null)x.e=Date.now()});closeSheet();commit();
      toast(`${a.name} archived`,()=>{a.hidden=false;commit()});
    });
    form.onsubmit=e=>{e.preventDefault();const name=form.querySelector('#f-name').value.trim();
      if(!name){form.querySelector('#f-err').textContent='Enter an activity name.';return}
      if(badHex){form.querySelector('#f-err').textContent='Color code: # and 6 digits, for example #4F7CE8.';return}
      const mn=form.querySelector('#f-min'),mx=form.querySelector('#f-max'),min=+mn.value,max=+mx.value;
      if(!mn.validity.valid||!mx.validity.valid){form.querySelector('#f-err').textContent='Use 0.5–168 in steps of 0.5, or leave empty.';return}
      const se=form.querySelector('#f-sess');if(!se.validity.valid){form.querySelector('#f-err').textContent='Session limit: whole minutes, 1–1440, or empty.';return}
      if(max&&min>max){form.querySelector('#f-err').textContent='Minimum cannot be more than maximum.';return}
      Object.assign(a,{name,icon,color,kind,sess:+se.value});if(min!==G.min||max!==G.max)a.goals={...a.goals,[Data.dayKey(weekStart(Date.now()))]:{min,max}};if(!aid)S.acts.push(a);closeSheet();commit()};
  });
}

// rapikan catatan lain yang bertumpuk dengan x: potong, belah, atau hapus
function resolveOverlaps(x){
  const a=x.s,b=x.e??Date.now();let n=0;const add=[];
  S.entries=S.entries.filter(y=>{
    if(y===x)return true;
    const ys=y.s,ye=y.e??Infinity;
    if(ye<=a||ys>=b)return true;                 // tidak bertumpuk
    n++;
    if(ys>=a&&ye<=b)return false;                // tertutup penuh -> hapus
    if(ys<a&&ye>b){add.push({...y,id:uid(),s:b,w:''});y.e=a;return true} // x di tengah y -> belah dua
    if(ys<a){y.e=a;return true}                  // potong bagian akhir y
    y.s=b;return true;                           // potong bagian awal y
  });
  S.entries.push(...add);
  return n;
}
// gap: isi waktu kosong, ketuk aktivitas = langsung simpan
function editEntry(eid,preset,gap){
  const now=Date.now(),isNew=!eid;
  const x=eid?S.entries.find(y=>y.id===eid):preset?{a:acts()[0].id,n:'',...preset}:(U.day===sod(now)?{a:acts()[0].id,s:now-30*6e4,e:now,n:''}:{a:acts()[0].id,s:U.day+9*36e5,e:U.day+10*36e5,n:''});
  let aid=gap?null:x.a;
  const tv=t=>t==null?'':hm(t);
  // yang paling sering dipakai 30 hari terakhir
  const cnt={},from=now-30*DAY;S.entries.forEach(y=>{if(y.s>from)cnt[y.a]=(cnt[y.a]||0)+1});
  const freq=acts().map(a=>a.id).sort((p,q)=>(cnt[q]||0)-(cnt[p]||0)).slice(0,6);
  let all=false;
  const pickHtml=()=>{const ids=all?acts().map(a=>a.id):isNew?[...new Set([...(aid?[aid]:[]),...freq])].slice(0,6):[aid];
    return ids.map(k=>`<button type="button" class="a${k===aid?' sel':''}" data-aid="${k}">${act(k).icon} ${esc(act(k).name)}</button>`).join('')+(all?'':`<button type="button" class="a mo" id="f-all">${isNew?'More':'Change'}</button>`)};
  sheet(`<h2>${gap?'Fill empty time':isNew?'Add entry':'Edit entry'}</h2>
    <div class="two"><label class="fld"><span>Start</span><input id="f-s" type="time" value="${tv(x.s)}"></label>
      <label class="fld"><span>End${x.e==null&&!isNew?' (empty = still running)':''}</span><input id="f-e" type="time" value="${tv(x.e)}"></label></div>
    <div class="fld"><span>Activity</span><div class="pick" id="f-a">${pickHtml()}</div></div>
    <label class="fld"><span>Note (optional)</span><input id="f-n" maxlength="80" value="${esc(x.n)}" placeholder="e.g. Project meeting"></label>
    <p class="err" id="f-err"></p>
    <div class="btns">${isNew?'':'<button type="button" class="ghost danger" id="f-del">Delete</button>'}<button type="button" class="ghost" id="f-x">Cancel</button><button class="pri">Save</button></div>`,form=>{
    form.querySelector('#f-a').onclick=e=>{const b=e.target.closest('button');if(!b)return;
      if(b.id==='f-all')all=true;else{aid=b.dataset.aid;all=false}
      const box=form.querySelector('#f-a');box.innerHTML=pickHtml();(box.querySelector('.sel')||box.firstChild).focus({preventScroll:true})};
    form.querySelector('#f-x')?.addEventListener('click',closeSheet);
    form.querySelector('#f-del')?.addEventListener('click',()=>{
      S.entries=S.entries.filter(y=>y!==x);closeSheet();commit();
      toast('Entry deleted',()=>{S.entries.push(x);commit()});
    });
    form.onsubmit=e=>{e.preventDefault();
      const err=m=>form.querySelector('#f-err').textContent=m;
      if(!aid)return err('Pick an activity.');
      const sv=form.querySelector('#f-s').value,ev=form.querySelector('#f-e').value;
      if(!sv)return err('Enter a start time.');
      const base=sod(x.s??U.day),at=v=>{const [h,m]=v.split(':').map(Number);return base+(h*60+m)*6e4};
      let s=sv===tv(x.s)?x.s:at(sv), en=null;
      if(ev){
        if(ev===sv&&!(sv===tv(x.s)&&ev===tv(x.e)))return err('End time must be different from start time.');
        en=ev===tv(x.e)?x.e:at(ev);
        if(en<=s){en=addD(en,1); // lewat tengah malam, mis. tidur 22:30–06:00
          if(en-s>16*36e5)return err('End time is earlier than start time. Please check the times.')}
      }
      else if(isNew||x.e!=null)return err('Enter an end time.');
      if(en!=null&&en>Date.now())return err('End time is in the future.');
      if(en==null&&s>Date.now())return err('Start time is in the future.');
      const track=trackUndo();
      if(aid!==x.a)x.w=''; // alasan melewati batas milik aktivitas lama
      Object.assign(x,{a:aid,s,e:en,n:form.querySelector('#f-n').value.trim()});
      if(isNew){x.id=uid();S.entries.push(x)}
      const fixed=resolveOverlaps(x),undo=track();
      closeSheet();commit();
      if(fixed)toast(`${fixed} other ${fixed>1?'entries':'entry'} adjusted`,()=>{undo();commit()});
      else toast(gap?`${act(aid).icon} ${act(aid).name} added`:isNew?'Entry added':'Saved',gap&&(()=>{undo();commit()}));
    };
  });
}

/* ---------- input: ketuk vs tahan ---------- */
const app=$('#app');let lp=null;
// ketuk = mulai/ganti/berhenti · tahan lalu lepas = ubah · tahan lalu geser = pindah posisi
app.addEventListener('pointerdown',e=>{
  const t=e.target.closest('.tile[data-act]');if(!t||e.button>0)return;
  const r=t.getBoundingClientRect();
  lp={el:t,id:t.dataset.act,x:e.clientX,y:e.clientY,gx:e.clientX-r.left,gy:e.clientY-r.top,pid:e.pointerId,fired:false,moved:false};
  lp.timer=setTimeout(()=>{if(!lp)return;lp.fired=true;navigator.vibrate?.(25);
    t.classList.add('lift');try{t.setPointerCapture(lp.pid)}catch{}},450);
});
app.addEventListener('pointermove',e=>{
  if(!lp)return;
  if(!lp.fired){if(Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>10){clearTimeout(lp.timer);lp=null}return}
  if(!lp.moved&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)<8)return;
  lp.moved=true;
  const el=lp.el,grid=el.parentNode;if(!el.isConnected)return endPress(true);
  // cari ubin di bawah jari, lalu pindahkan posisi di grid
  const over=document.elementsFromPoint(e.clientX,e.clientY).map(n=>n.closest?.('.tile[data-act]')).find(n=>n&&n!==el);
  if(over){const tiles=[...grid.querySelectorAll('.tile[data-act]')];
    grid.insertBefore(el,tiles.indexOf(over)>tiles.indexOf(el)?over.nextSibling:over)}
  el.style.transform='none';const r=el.getBoundingClientRect();
  el.style.transform=`translate(${e.clientX-lp.gx-r.left}px,${e.clientY-lp.gy-r.top}px) scale(1.06)`;
});
// cegah layar ikut ter-scroll saat ubin sedang digeser
document.addEventListener('touchmove',e=>{if(lp&&lp.fired)e.preventDefault()},{passive:false});
function endPress(cancel){
  if(!lp)return;clearTimeout(lp.timer);const {el,id,fired,moved}=lp;lp=null;
  el.classList.remove('lift');el.style.transform='';
  if(!fired){if(!cancel)tap(id);return}
  if(!moved){if(!cancel)editAct(id);return}
  const order=[...app.querySelectorAll('.tile[data-act]')].map(n=>n.dataset.act);
  S.acts.sort((a,b)=>{const i=order.indexOf(a.id),j=order.indexOf(b.id);return (i<0?1e9:i)-(j<0?1e9:j)});
  commit();
}
app.addEventListener('change',e=>{if(e.target.id==='imp'&&e.target.files[0]){importFile(e.target.files[0]);e.target.value=''}});
app.addEventListener('toggle',e=>{const k=e.target.dataset?.fold;if(k){U.open[k]=e.target.open;store('open',JSON.stringify(U.open))}},true); // pilihan buka-tutup diingat
app.addEventListener('pointerup',()=>endPress(false));
app.addEventListener('pointercancel',()=>endPress(true));
app.addEventListener('contextmenu',e=>{if(e.target.closest('.tile'))e.preventDefault()});
app.addEventListener('click',e=>{
  if(e.target.dataset.yd){const c=e.target,o=$('#ydOut');app.querySelector('.yg .pick1')?.classList.remove('pick1');c.classList.add('pick1');
    o.innerHTML=`${fmtShort(+c.dataset.yd)} · <b class="num">${dur(+c.dataset.v)}</b> <button data-goto="${c.dataset.yd}">Open ›</button>`;return}
  const el=e.target.closest('[data-act],[data-do],[data-day],[data-gap],[data-entry],[data-period],[data-pnav],[data-lane],[data-hmode],[data-goday],[data-detail],[data-goto],[data-restore],[data-rmdev],[data-sess],[data-kind],[data-wk],[data-by],[data-mm],[data-nt]');if(!el)return;
  const d=el.dataset;
  if(d.act){if(e.detail===0)tap(d.act);return}           // keyboard Enter/Space
  if(d.do==='newAct')return editAct(null);
  if(d.do==='syncnow'){
    if(!sync.enabled||!sync.user){U.view='settings';U.open.setSync=true;render();return toast(Data.DEMO?'Sample data is never synced':sync.enabled?'Sign in first to sync':'Sync is not set up')}
    if(sync.status==='syncing'&&U.syncBusy)return;
    U.syncBusy=true;el.classList.add('spin');
    Data.syncNow().then(()=>{devCache=null;toast(`Synced · ${hm(Date.now())}`)}).catch(err=>toast(err.message)).finally(()=>{U.syncBusy=false;render()});
    return;
  }
  if(d.sess){const x=runs()[0];if(x){x.l=x.l===+d.sess?0:+d.sess;commit()}return}   // ketuk lagi = hapus batas
  if(d.do==='sessx')return openSess();
  if(d.do==='webnotif')return askNotif();
  if(d.do==='review')return openReview();
  if(d.do==='compare')return openCompare();
  if(d.do==='csv')return download('csv');
  if(d.do==='json')return download('json');
  if(d.do==='signin'||d.do==='signup'||d.do==='reset'){e.preventDefault();return auth(d.do,el)}
  if(d.do==='signout')return confirmSignOut();
  if(d.do==='demo'){el.disabled=true;el.textContent='Loading…';return Data.startDemo().catch(()=>{render();toast('Sample data needs browser storage, which is off here')})}
  if(d.do==='undemo')return exitDemo();
  if(d.do==='perm')return Native.fix(d.p).then(loadPerm);
  if(d.do==='settings'){U.view='settings';U.detail=null;devCache=null;if(Native.on)loadPerm();render();return scrollTo(0,0)}
  if(d.do==='closeSettings'){U.view='timer';render();return scrollTo(0,0)}
  if(d.rmdev)return removeDevice(d.rmdev);
  if(d.restore){act(d.restore).hidden=false;commit();return toast('Activity restored')}
  if(d.do==='zoom'){
    // jam yang sedang terlihat di tengah layar tetap di tengah setelah zoom
    const lane=$('.lane'),top=lane?lane.getBoundingClientRect().top+scrollY:0,mid=(scrollY+innerHeight/2-top)/H;
    U.zoom=[2,4,8].find(z=>z>U.zoom+.05)||1;store('zoom',U.zoom)
    render();
    const l2=$('.lane');if(l2)scrollTo(0,Math.max(0,l2.getBoundingClientRect().top+scrollY+mid*H-innerHeight/2));
    return;
  }
  if(d.do==='find')return openFind();
  if(d.do==='cal')return openCal();
  if(d.do==='rpick'){
    if(U.period==='day')return openCal(U.anchor,t=>t===sod(U.anchor),t=>{U.anchor=t;render()});
    if(U.period==='week')return openCal(U.anchor,t=>weekStart(t)===weekStart(U.anchor),t=>{U.anchor=t;render()});
    return U.period==='month'?openMonthPick():openYearPick();
  }
  if(d.do==='back'){U.detail=null;render();return scrollTo(0,0)}
  if(d.detail){U.detail=d.detail;render();return scrollTo(0,0)}
  if(d.goto){U.view='history';U.hmode='day';U.day=+d.goto;render();return scrollDay(d.ov)}
  if(d.lane!==undefined||d.gap){
    if(!acts().length)return toast('Add an activity first on the Timer page');
    if(d.gap){const [s,e]=d.gap.split('-').map(Number);return editEntry(null,{s,e},true)}
    const snap=U.zoom>=4?5:15,mins=Math.floor((e.clientY-el.getBoundingClientRect().top)/H*60/snap)*snap,s=+d.lane+mins*6e4,now=Date.now();
    if(s>=now)return toast('That time is in the future');
    return editEntry(null,{s,e:Math.min(s+36e5,now)});
  }
  if(d.day){U.day=addD(U.day,(U.hmode==='week'?7:1)*d.day);if(U.day>sod(Date.now()))U.day=sod(Date.now());render();return scrollDay()}
  if(d.hmode){U.hmode=d.hmode;store('mode',d.hmode);render();return scrollDay()}
  if(d.goday){U.day=+d.goday;U.hmode='day';render();return scrollDay()}
  if(d.entry)return editEntry(d.entry);
  if(d.mm){U.mm=U.mm===d.mm?'':d.mm;const x=el.parentNode.scrollLeft;render();const n=document.querySelector(`[data-mm="${d.mm}"]`);n.parentNode.scrollLeft=x;return n.focus({preventScroll:true})}
  if(d.nt)return setNt(d.nt,d.val);
  if(d.by!==undefined){U.open.byLabel=!!d.by;store('open',JSON.stringify(U.open));return render()}
  if(d.kind!==undefined)return openKind(d.kind);
  if(d.wk){U.anchor=+d.wk;render();return scrollTo(0,0)}
  if(d.period){U.period=d.period;U.anchor=Date.now();return render()}
  if(d.pnav){const t=new Date(U.anchor);if(U.period==='day')t.setDate(t.getDate()+ +d.pnav);else if(U.period==='week')t.setDate(t.getDate()+7*d.pnav);else if(U.period==='month'){t.setDate(1);t.setMonth(t.getMonth()+ +d.pnav)}else t.setFullYear(t.getFullYear()+ +d.pnav);U.anchor=+t;return render()}
});
app.addEventListener('change',e=>{const k=e.target.dataset.ntt;if(k&&e.target.value){NT[k]=e.target.value;store('notif',JSON.stringify(NT));Native.push()}});
app.addEventListener('submit',e=>{if(e.target.id==='loginForm'){e.preventDefault();auth('signin',e.target.querySelector('.pri'))}});
// layar lebar: menu kiri bisa diciutkan menjadi ikon saja, dan diingat
function navMini(on){document.body.classList.toggle('mini',on);const b=$('#navT');b.setAttribute('aria-expanded',!on);b.title=on?'Open menu':'Close menu';b.setAttribute('aria-label',b.title);
  document.querySelectorAll('#nav [data-v]').forEach(x=>on?x.title=x.textContent.trim():x.removeAttribute('title'))}
{let m='';try{m=localStorage.getItem(KEY+'-nav')}catch{}navMini(m==='mini')}
$('#navT').addEventListener('click',()=>{const on=!document.body.classList.contains('mini');navMini(on);store('nav',on?'mini':'')});
$('#nav').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;
  if(b.dataset.v==='history'&&U.view==='history')U.day=sod(Date.now());
  if(b.dataset.v==='settings')devCache=null;
  U.view=b.dataset.v;U.detail=null;render();scrollTo(0,0);if(U.view==='history')scrollDay()});

/* ---------- akun ---------- */
async function auth(kind,btn){
  // normalize('NFKC'): ubah karakter lebar (mis. ＠ dari keyboard Jepang/Cina) menjadi karakter biasa
  const email=($('#lg-email')?.value||'').normalize('NFKC').replace(/\s+/g,'').toLowerCase(),pw=$('#lg-pw')?.value||'';
  const setErr=m=>{U.authErr=m;const el=$('#lg-err');if(el)el.textContent=m};
  if(!email)return setErr('Enter your email.');
  if(kind!=='reset'&&pw.length<6)return setErr('Password must be at least 6 characters.');
  setErr('');btn.disabled=true;
  try{
    if(kind==='signin')await Data.signIn(email,pw);
    else if(kind==='signup')await Data.signUp(email,pw);
    else{await Data.resetPassword(email);toast('Password reset link sent to your email')}
    if(kind!=='reset'){U.authErr='';toast('Signed in. Syncing…')}
  }catch(err){setErr(err.message)}finally{btn.disabled=false}
}
// catatan yang dibuat sendiri selama mode contoh ikut terhapus, jadi tanyakan dulu
function exitDemo(){
  const own=S.entries.filter(x=>!Data.isSample(x)).length;
  if(!own)return Data.exitDemo();
  $('#toast').classList.remove('show'); // jangan menutupi tombol lembar
  sheet(`<h2>Exit sample data?</h2><p class="fn" style="margin:0">All sample data is deleted, including ${plural(own,'entry','entries')} you added here. Your own entries are not affected.</p>
    <div class="btns"><button type="button" class="ghost" id="f-x">Cancel</button><button type="button" class="pri danger-bg" id="f-ok">Exit and delete</button></div>`,form=>{
    form.querySelector('#f-x').onclick=closeSheet;form.querySelector('#f-ok').onclick=()=>Data.exitDemo()});
}
$('#demoX').onclick=exitDemo;
// apa pun yang dicoba di langkah sebelumnya, aktivitas yang disorot tur harus ada dan Study harus sedang berjalan
function tourReady(){
  const now=Date.now(),need=['d-study','d-social','d-internet','d-sleep','d-chores','d-planning'].map(act).filter(a=>a.hidden),run=runs();let ch=need.length;
  need.forEach(a=>a.hidden=false);
  if(tourDemo==='pause'||tourDemo==='over')for(const a of [act('d-social'),act('d-internet')])if(a.kind!=='bad'){a.kind='bad';ch=1}
  if(run.length!==1||run[0].a!=='d-study'){ch=1;
    S.entries=S.entries.filter(x=>x.e!=null||now-x.s>=MIN_KEEP);run.forEach(x=>x.e=now);
    S.entries.push({id:'sample-'+uid(),a:'d-study',s:now,e:null,n:'',l:45,w:''})}
  // satu catatan yang bertumpuk di hari Rabu minggu lalu, hanya selama langkah "Counted twice"
  const n=S.entries.length;S.entries=S.entries.filter(x=>x.id!=='sample-twice');ch+=n-S.entries.length;
  if(tourDemo==='twice'){const s=addD(weekStart(now),-5)+9*36e5;ch=1;S.entries.push({id:'sample-twice',a:'d-break',s,e:s+27e5,n:'',l:0,w:''})}
  if(ch)commit();
}
// tur fitur: pindah layar sendiri, lalu mengembalikan layar dan pilihan semula. Report memakai minggu lalu supaya datanya lengkap
function tour(){
  if(touring())return;
  const keep={open:{...U.open},period:U.period,anchor:U.anchor,day:U.day,hmode:U.hmode,zoom:U.zoom};let editing;
  closeSheet();$('#toast').classList.remove('show');store('tour',1);
  startTour({own:exitDemo,
    show({v='timer',p='week',h='day',id=null,open,edit,demo=''},tried){
      tourDemo=demo;tourReady();$('#toast').classList.remove('show'); // Undo dari langkah sebelumnya sudah tidak berlaku
      if(editing!==edit||tried){closeSheet();editing=edit;if(edit)editAct(edit)}
      if(edit)return;
      Object.assign(U,{view:v,period:p,hmode:h,zoom:1,detail:id,open:open?{[open]:true}:{},anchor:p==='month'?+new Date(new Date().getFullYear(),new Date().getMonth(),0):addD(sod(Date.now()),-7),day:addD(sod(Date.now()),-1)});
      render();scrollTo(0,0);
      // hari terdekat yang punya waktu kosong, supaya langkah itu ada contohnya
      if(v==='history'&&h==='day')for(let i=2;i<30&&!$('.gap');i++){U.day=addD(sod(Date.now()),-i);render()}
    },
    done(){tourDemo='';tourReady();closeSheet();Object.assign(U,keep,{view:'timer',detail:null});store('open',JSON.stringify(U.open));render();scrollTo(0,0)}});
}
$('#demoT').onclick=tour;
function confirmSignOut(){
  const warn=sync.pending?`<p class="err">${sync.pending} changes have not been uploaded yet and will be lost. Sync first if you can.</p>`:'';
  sheet(`<h2>Sign out?</h2><p class="fn" style="margin:0">Data on this device will be removed. Your data on the server stays safe and comes back when you sign in again.</p>${warn}
    <div class="btns"><button type="button" class="ghost" id="f-x">Cancel</button><button type="button" class="pri danger-bg" id="f-ok">Sign out</button></div>`,form=>{
    form.querySelector('#f-x').onclick=closeSheet;
    form.querySelector('#f-ok').onclick=async()=>{form.querySelector('#f-ok').disabled=true;await Data.signOut()};
  });
}

/* ---------- mulai ---------- */
let renderQueued=false;
Data.onFail(e=>toast(e?.name==='QuotaExceededError'?'Not saved. Storage is full: free up space on this device':'Not saved. Close the app and open it again'));
Data.listen(()=>{ // data baru dari perangkat lain
  if(lp||renderQueued)return;renderQueued=true;
  requestAnimationFrame(()=>{renderQueued=false;if(U.view!=='settings'||!document.querySelector('#loginForm'))render()});
},()=>{ // status sinkron berubah
  const b=document.querySelector('.syncb');
  if(b){b.classList.toggle('spin',sync.status==='syncing');b.classList.toggle('warn',sync.status==='error'||sync.status==='offline');b.title=syncLabel()}
  if(U.view==='settings'&&!document.querySelector('#loginForm'))render();
  else if(U.view==='settings'&&sync.user)render();
});
Data.init().then(async()=>{
  U.lastBackup=await Data.getLastBackup();
  if(Native.on&&!Data.DEMO){ // widget dan notifikasi tetap memakai catatan asli selama mode contoh
    Native.connect(nativeState,async ops=>{await Data.applyNative(ops);render()});
    await Native.sync();perm=await Native.status().catch(()=>null);if(perm)Data.setModel(perm.model);
  }
  render();
  if(Data.DEMO&&!localStorage.getItem(KEY+'-tour'))tour(); // sekali, saat data contoh pertama kali dibuka
  if(Native.on){openRoute();if(Data.DEMO)return;autoBackup();if(perm&&!perm.notif&&!localStorage.getItem(KEY+'-asked')){store('asked',1);Native.fix('notif').then(loadPerm)}}
  else if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
});
/* ---------- Android: data untuk widget dan notifikasi (lihat native.js) ---------- */
function nativeState(){
  const from=weekStart(Date.now())-15*DAY,first={};S.entries.forEach(x=>{if(!(x.s>=first[x.a]))first[x.a]=x.s});
  return {acts:S.acts.map(({id,name,icon,color,hidden,kind,sess,goals})=>({id,name,icon,color,hidden:!!hidden,kind:kind||'',sess:sess||0,goals:goals||{}})),
    entries:S.entries.filter(x=>x.e==null||x.e>from).map(({id,a,s,e,n,l,w,u})=>({id,a,s,e:e??null,n:n||'',l:l||0,w:w||'',u:u||0})),first,nt:{...NT,sel:ntSel()},auth:Data.nativeAuth()};
}
async function openRoute(){const r=await Native.route().catch(()=>null);if(r?.view){closeSheet();U.view=r.view;U.detail=null;if(r.view==='report'){U.period='week';U.anchor=r.at||Date.now()}render();scrollTo(0,0)}}
