// Membuat kasus uji untuk CoreTest.java: jawaban app.js yang asli pada data contoh dan acak.
// Jalankan lagi bila goalInfo atau todayLeft berubah:  node tests/cases.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
const ROOT = new URL('../', import.meta.url), src = readFileSync(new URL('app.js', ROOT), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('tidak ditemukan: ' + a); return src.slice(i, j); };
process.env.TZ = 'Asia/Jakarta';
let now = 0, S = { acts: [], entries: [] };
class Jam extends Date { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } }
const ctx = vm.createContext({ Date: Jam, Math, Object, get S() { return S; }, DAY: 864e5, esc: s => s,
  Data: { dayKey: t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; } } });
const line = re => { const m = src.match(re); if (!m) throw new Error('tidak ditemukan: ' + re); return m[0]; };
vm.runInContext([line(/^const pad=.*$/m), line(/^const sod=.*$/m), line(/^const addD=.*$/m), line(/^const weekStart=.*$/m), line(/^const dur=.*$/m), line(/^const ov=.*$/m), 'const acts=()=>S.acts.filter(a=>!a.hidden);',
  cut('function paceOf(', '/* ---------- aksi utama'), cut('function todayLeft(', '// hari sejak terakhir')].join('\n') + '\nthis.run=ws=>({info:S.acts.map(a=>goalInfo(a,ws)),today:todayLeft(),weekStart:weekStart(Date.now())})', ctx);
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)];
const cases = [];
for (let n = 0; n < 120; n++) {
  now = +new Date(2026, 11, 21) + Math.floor(rnd() * 14 * 864e5);
  if (n % 10 === 0) now = +new Date(2026, 11, 28) + n % 3 * 59e3;      // tepat setelah Senin tengah malam
  if (n % 10 === 1) now = +new Date(2027, 0, 4) - 30e3;                // sesaat sebelum minggu berganti
  const acts = [0, 1, 2, 3, 4].map(i => ({ id: 'a' + i, name: 'A' + i, icon: String(i), color: '#123456', hidden: false, kind: '', sess: 0,
    goals: rnd() < .15 ? {} : { '2026-12-07': { min: pick([0, 0, 2, 5.5, 10]), max: pick([0, 0, 3, 8, 12.5]) }, ...(rnd() < .4 ? { '2026-12-28': { min: pick([0, 1, 7]), max: pick([0, 4, 9]) } } : {}) } }));
  for (const a of acts) for (const g of Object.values(a.goals)) if (g.max && g.min > g.max) g.min = 0;
  const entries = []; let t = now - (4 + rnd() * 17) * 864e5, k = 0;
  while (t < now - 6e4) { const e = Math.min(now, t + 6e4 + Math.floor(rnd() * (n % 4 ? 1.5 : 5) * 36e5)); entries.push({ id: 'e' + k++, a: pick(acts).id, s: Math.floor(t), e: Math.floor(e), n: '', l: 0, w: '', u: 1 }); t = e + rnd() * 5 * 36e5; }
  if (rnd() < .6 && entries.length) entries[entries.length - 1].e = null;
  S = { acts, entries };
  const cur = ctx.run(undefined), prev = ctx.run(+new Date(cur.weekStart) - 7 * 864e5), f = g => g && { t: g.t, text: g.text, cls: g.cls, over: g.over, warn: g.warn, behind: g.behind };
  const plain = cur.today.replace(/<span class="sr">.*?<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  cases.push({ now, state: { acts, entries, nt: {} }, cur: cur.info.map(f), prev: prev.info.map(f), today: plain });
}
writeFileSync(new URL('android/app/src/test/resources/cases.json', ROOT), JSON.stringify(cases));
console.log(cases.length, 'kasus');
