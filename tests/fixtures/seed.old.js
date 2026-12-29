// Data contoh untuk pratinjau: minggu lalu dan minggu ini sampai sekarang.
const DAILY = [
  ['scroll-gajelas', 0, 0.75], ['tidur', 1, 7.5], ['sholat', 7.6, 7.8], ['kerja', 8, 12, 'wd'], ['makan', 12, 12.6],
  ['kerja', 13, 17, 'wd'], ['family', 14, 16.5, 'we'], ['internet', 17.25, 18.25], ['nihonggo', 19, 19.75], ['scroll-gajelas', 20, 21.25],
  ['baca-buku', 21.5, 22], ['self-development', 22, 22.75],
];
// tambahkan catatan contoh di antara dua waktu
export function fill(S, from, to, scale = {}) {
  const d = new Date(from); d.setHours(0, 0, 0, 0);
  for (; +d < to; d.setDate(d.getDate() + 1)) {
    const kind = d.getDay() % 6 ? 'wd' : 'we';
    for (const [a, h0, h1, only] of DAILY) {
      if (only && only !== kind) continue;
      const s = Math.max(+d + h0 * 36e5, from), e = Math.min(+d + (h0 + (h1 - h0) * (scale[a] || 1)) * 36e5, to);
      if (e - s >= 6e4) S.entries.push({ id: `contoh-${a}-${s}`, a, s, e, n: '' });
    }
  }
}
export function seed(S) {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (d.getDay() + 6) % 7 - 7);
  const last = +d, monday = n => { const x = new Date(last); x.setDate(x.getDate() + 7 * n); return x; };
  // 7 minggu sebelumnya berbeda-beda, supaya ringkasan dan riwayat punya isi
  [[1.3, 0.6], [1.05, 1.4], [1.1, 1.35], [1.2, 0.9], [1.3, 0.8], [1.25, 0.5], [1.3, 0.4]].forEach(([scroll, nihonggo], i) =>
    fill(S, +monday(-i - 1), +monday(-i), { 'scroll-gajelas': scroll, nihonggo, kerja: 0.9 }));
  fill(S, last, Date.now());
  const key = n => { const x = monday(n); return [x.getFullYear(), x.getMonth() + 1, x.getDate()].map(v => String(v).padStart(2, '0')).join('-'); };
  const goals = {
    'scroll-gajelas': { min: 0, max: 8 }, internet: { min: 0, max: 2 }, nihonggo: { min: 7, max: 0 },
    'self-development': { min: 5, max: 0 }, 'baca-buku': { min: 2, max: 0 }, tidur: { min: 42, max: 56 },
  };
  for (const a of S.acts) if (goals[a.id]) a.goals = { [key(-5)]: a.id === 'scroll-gajelas' ? { min: 0, max: 16 } : goals[a.id], [key(0)]: goals[a.id] };
}
// contoh label dan teks catatan; sekali saja, supaya pilihan yang sudah diubah tidak tertimpa
export function extras(S) { return [labels(S), reasons(S), nights(S)].some(Boolean); }
// jam tidur contoh dibuat tidak teratur di minggu-minggu sebelum minggu ini; id menyimpan jam aslinya
function nights(S) {
  const list = S.entries.filter(x => x.id.startsWith('contoh-tidur-'));
  if (list.some(x => x.s !== +x.id.slice(13))) return false;
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  const late = [10, 45, 0, 60, 15, 0, 30];
  let n = 0;
  for (const x of list) if (x.e && x.e <= +d) {
    const i = (new Date(x.s).getDay() + 6) % 7;
    x.s += late[i] * 6e4; if (i === 2) x.e -= 15 * 6e4; n++;
  }
  return n > 0;
}
// contoh alasan: Internet dan Scroll malam, Kamis–Minggu
function reasons(S) {
  if (S.entries.some(x => x.w)) return false;
  const W = ['bored', 'tired', 'avoid', 'bored', 'bored', 'tired', 'other'];
  let i = 0;
  for (const x of [...S.entries].sort((p, q) => p.s - q.s)) {
    const d = new Date(x.s);
    if (x.id.startsWith('contoh-') && (d.getDay() + 6) % 7 > 2 && (x.a === 'internet' || (x.a === 'scroll-gajelas' && d.getHours() > 12))) x.w = W[i++ % W.length];
  }
  return i > 0;
}
function labels(S) {
  if (S.acts.some(a => a.kind !== undefined)) return false;
  const kinds = { kerja: 'good', 'self-development': 'good', nihonggo: 'good', 'baca-buku': 'good', 'scroll-gajelas': 'bad', internet: 'bad' };
  S.acts.forEach(a => { a.kind = kinds[a.id] || ''; });
  for (const x of S.entries) if (x.id.startsWith('contoh-') && !x.n) {
    const d = new Date(x.s);
    if (x.a === 'kerja' && d.getHours() === 8 && d.getDay() % 2) x.n = 'Project meeting';
    if (x.a === 'nihonggo' && d.getDay() % 3 === 0) x.n = 'Kanji';
  }
  return true;
}
