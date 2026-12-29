// Data palsu untuk pratinjau: 1 Januari tahun lalu sampai sekarang (Rabu 20:00), supaya semua fitur punya isi.
const MIN = 6e4, H = 36e5;
const day = (t, n = 0) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return +d; };
const monday = t => day(t, -((new Date(t).getDay() + 6) % 7));
const key = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// acak tetapi tetap: hasilnya sama setiap kali dibuka
const rnd = (...k) => { let h = 2166136261; for (const c of k.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

// urutan satu hari mulai bangun: [aktivitas, menit, peluang dilakukan]; '-' = tidak dicatat
const MORNING = [['sholat', 12], ['tidur', 75, .8], ['scroll-gajelas', 15, .7], ['mandi', 18], ['skincare', 8, .7]];
const WORK = [['get-ready', 18], ['otw', 35], ['kerja', 235], ['sholat', 14], ['makan', 32], ['internet', 13, .75], ['scroll-gajelas', 12, .5], ['kerja', 130], ['sholat', 12], ['kerja', 95], ['otw', 42], ['ngasoh', 18, .7], ['scroll-gajelas', 12, .5], ['mandi', 16], ['sholat', 12], ['makan', 28]];
const NIGHT = { // Senin–Jumat
  1: [['self-management', 20], ['nihonggo', 50], ['internet', 20], ['self-development', 40], ['file-management', 15, .6], ['scroll-gajelas', 60], ['baca-buku', 22]],
  2: [['nihonggo', 50], ['internet', 20], ['piano', 32], ['self-development', 40], ['scroll-gajelas', 60], ['baca-buku', 22]],
  3: [['-', 10], ['nihonggo', 50], ['research', 30], ['internet', 20], ['self-development', 40], ['scroll-gajelas', 60], ['baca-buku', 22, .8]],
  4: [['nihonggo', 50], ['internet', 20], ['piano', 20, .7], ['self-development', 40], ['bokep', 15, .3], ['scroll-gajelas', 60], ['baca-buku', 22]],
  5: [['sosial', 80, .6], ['nihonggo', 40, .7], ['internet', 20], ['scroll-gajelas', 70], ['love', 45, .5]],
};
const WEEKEND = {
  6: [['umbah', 40], ['masak', 45, .8], ['makan', 30], ['home-cleaning', 55], ['nihonggo', 75], ['sholat', 14], ['makan', 30], ['internet', 35], ['blonjo', 60, .7], ['sholat', 12], ['sosial', 100, .6], ['-', 25], ['sholat', 12], ['makan', 35], ['self-development', 60], ['scroll-gajelas', 85], ['love', 60, .6], ['baca-buku', 30]],
  0: [['masak', 40], ['makan', 30], ['family', 150], ['sholat', 14], ['makan', 35], ['tidur', 60, .4], ['nihonggo', 75], ['sholat', 12], ['piano', 22, .6], ['research', 45, .4], ['internet', 35], ['sholat', 12], ['makan', 30], ['self-development', 60], ['self-management', 35], ['ngasoh', 20, .5], ['scroll-gajelas', 85], ['baca-buku', 30]],
};
const NOTES = {
  kerja: ['Project meeting', 'Laporan bulanan', 'Review desain', 'Call client', 'Fix bug', '', '', ''],
  nihonggo: ['Kanji', 'Grammar N3', 'Listening', 'JLPT mock test', '', ''],
  'baca-buku': ['Atomic Habits', 'Laskar Pelangi', 'Deep Work', ''],
  'self-development': ['Kursus online', 'Olahraga', 'Jurnal', ''],
  blonjo: ['Pasar', 'Minimarket', ''], sosial: ['Ngopi', 'Futsal', ''], masak: ['Rendang', 'Nasi goreng', ''], piano: ['Canon in D', ''],
};
const WHY = ['bored', 'bored', 'bored', 'tired', 'tired', 'avoid', 'other', 'Nunggu orang'];
// pengali menit untuk minggu ini, minggu lalu, dan seterusnya; minggu yang lebih lama diacak
const WEEKS = {
  nihonggo: [.72, 1.25, 1.2, 1.15, .8, 1.2, 1.15, .7], 'self-development': [1, 1.75, 1.25, 1.2, 1.2, 1.15, 1.2, .8],
  'baca-buku': [1, .6, 1.1, 1.2, .7, 1.2, 1.1, 1.2], 'scroll-gajelas': [1.3, .6, 1.3, .7, 1.2, 1.1, .75, 1.3],
  internet: [2.3, 1.2, .6, 1.4, .65, 1.1, .6, 1.3], piano: [3.4, .7, 1, .8, 1.1, .7, .9, 1],
};
function factor(a, ago) {
  if (a === 'kerja' || a === 'otw' || a === 'get-ready') return ago === 19 || ago === 71 ? 0 : 1; // dua minggu cuti
  const w = WEEKS[a]; if (!w) return 1;
  if (ago < w.length) return w[Math.max(0, ago)];
  const old = Math.min(1, ago / 100);  // dulu: lebih banyak scroll, lebih sedikit belajar
  return (.75 + .5 * rnd('w', a, ago)) * (a === 'scroll-gajelas' || a === 'internet' ? 1 + .5 * old : 1 - .4 * old);
}
const bed = d => d + (new Date(d).getDay() % 6 ? -15 : 25) * MIN + Math.round(rnd('bed', d) ** 2 * 110 - 30) * MIN;

// isi catatan di antara dua waktu
export function fill(S, from, to) {
  const now0 = monday(Date.now()), acts = new Map(S.acts.map(a => [a.id, a])), sum = {};
  for (const x of S.entries) if (x.s >= monday(from)) { const k = x.a + monday(x.s); sum[k] = (sum[k] || 0) + (x.e ?? from) - x.s; }
  for (let d = day(from); d <= to + 3 * H; d = day(d, 1)) {
    const wd = new Date(d).getDay(), ago = Math.round((now0 - monday(d)) / (7 * 24 * H)), end = bed(day(d, 1));
    const off = !(wd % 6) || !factor('kerja', ago);
    const list = [['tidur', 298], ...MORNING, ...(off ? WEEKEND[wd % 6 ? 0 : wd] : [...WORK, ...NIGHT[wd]])];
    let t = bed(d);
    list.forEach(([a, m, p = 1], i) => {
      if (rnd('p', d, i) > p) return;
      const s = t, e = Math.min(end, t + Math.round(m * (.85 + .3 * rnd('m', d, i)) * (a === '-' ? 1 : factor(a, ago))) * MIN);
      t = Math.max(t, e) + (rnd('g', d, i) < .12 ? 20 * MIN : rnd('g', d, i) < .5 ? 3 * MIN : 0); // sesekali ada jeda kosong
      const s1 = Math.max(s, from), e1 = Math.min(e, to);
      if (a === '-' || e1 - s1 < 2 * MIN) return;
      const N = NOTES[a], k = a + monday(s1), act = acts.get(a);
      const g = Object.keys(act?.goals || {}).filter(q => q <= key(monday(s1))).sort().pop(), max = g && act.goals[g].max;
      const over = max && (sum[k] || 0) >= max * H;
      sum[k] = (sum[k] || 0) + e1 - s1;
      S.entries.push({ id: `contoh-${a}-${s1}`, a, s: s1, e: e1, n: N ? N[Math.floor(rnd('n', d, i) * N.length)] : '', l: act?.sess || 0, w: over ? WHY[Math.floor(rnd('y', d, i) * WHY.length)] : '' });
    });
  }
}
export function seed(S) {
  const now = Date.now(), w0 = monday(now), y0 = +new Date(new Date(now).getFullYear() - 1, 0, 1), at = n => key(day(w0, -7 * n));
  const A = id => S.acts.find(a => a.id === id);
  // label
  for (const id of ['kerja', 'self-development', 'self-management', 'nihonggo', 'baca-buku', 'research', 'piano']) A(id).kind = 'good';
  for (const id of ['scroll-gajelas', 'internet', 'bokep']) A(id).kind = 'bad';
  // target; beberapa pernah diubah, supaya riwayatnya terlihat
  const goal = (id, ...g) => { A(id).goals = Object.fromEntries(g.map(([n, min, max]) => [at(n), { min, max }])); };
  goal('kerja', [104, 35, 45]); goal('tidur', [104, 42, 56]); goal('nihonggo', [104, 3, 0], [60, 5, 0], [10, 7, 0]);
  goal('self-development', [80, 4, 0], [12, 5, 0]); goal('baca-buku', [52, 2, 0]); goal('piano', [30, 1, 0]);
  goal('scroll-gajelas', [104, 0, 16], [40, 0, 12], [9, 0, 8], [0, 0, 4]); goal('internet', [70, 0, 4], [12, 0, 2]);
  A('nihonggo').sess = 45; A('scroll-gajelas').sess = 30;
  // Rabu ini: Nihonggo sedang berjalan sejak 19:20, sesi 45 menit hampir habis
  const start = now - 40 * MIN;
  fill(S, y0, start);
  S.entries.push({ id: 'contoh-jalan', a: 'nihonggo', s: start, e: null, n: '', l: 45, w: '' });
  // Sabtu lalu: satu catatan bertumpuk
  const m = S.entries.find(x => x.a === 'home-cleaning' && x.s >= day(w0, -2) && x.s < day(w0, -1));
  if (m) S.entries.push({ id: 'contoh-tumpuk', a: 'family', s: m.s + 10 * MIN, e: m.s + 35 * MIN, n: 'Telepon ibu', l: 0, w: '' });
  // aktivitas yang sudah dihapus, catatannya masih ada
  S.acts.push({ id: 'gitar', name: 'Gitar', icon: '🎸', color: '#A0794F', order: S.acts.length, hidden: true, u: 1 });
  const free = S.entries.filter(x => x.a === 'piano' && x.s < +new Date(new Date(now).getFullYear() - 1, 3, 1));
  free.forEach(x => { x.a = 'gitar'; x.n = ''; });
}
export function extras() { return false; }
