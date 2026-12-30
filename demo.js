// Data contoh untuk pemakai baru (mode "Sample data"): 1 Januari tahun lalu sampai sekarang.
// Hanya dimuat saat mode itu dinyalakan. Semua id catatannya diawali "sample-".
const MIN = 6e4, H = 36e5;
const day = (t, n = 0) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return +d; };
const monday = t => day(t, -((new Date(t).getDay() + 6) % 7));
const key = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// acak tetapi tetap: hasilnya sama setiap kali dibuka
const rnd = (...k) => { let h = 2166136261; for (const c of k.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

// urutan satu hari mulai bangun: [aktivitas, menit, peluang dilakukan]; '-' = tidak dicatat
const MORNING = [['prayer', 12], ['sleep', 75, .8], ['social', 15, .7], ['shower', 18]];
const WORK = [['ready', 18], ['commute', 35], ['work', 235], ['prayer', 14], ['meals', 32], ['internet', 13, .75], ['social', 12, .5], ['work', 130], ['prayer', 12], ['work', 95], ['commute', 42], ['break', 18, .7], ['social', 12, .5], ['shower', 16], ['prayer', 12], ['meals', 28]];
const NIGHT = { // Senin–Jumat
  1: [['planning', 20], ['study', 50], ['internet', 20], ['exercise', 40], ['planning', 15, .6], ['social', 60], ['reading', 22]],
  2: [['study', 50], ['internet', 20], ['hobby', 32], ['exercise', 40], ['social', 60], ['reading', 22]],
  3: [['-', 10], ['study', 80], ['internet', 20], ['exercise', 40], ['social', 60], ['reading', 22, .8]],
  4: [['study', 50], ['internet', 20], ['hobby', 20, .7], ['exercise', 40], ['social', 60], ['reading', 22]],
  5: [['friends', 80, .6], ['study', 40, .7], ['internet', 20], ['social', 70], ['family', 45, .5]],
};
const WEEKEND = {
  6: [['chores', 40], ['cooking', 45, .8], ['meals', 30], ['chores', 55], ['study', 75], ['prayer', 14], ['meals', 30], ['internet', 35], ['shopping', 60, .7], ['prayer', 12], ['friends', 100, .6], ['-', 25], ['prayer', 12], ['meals', 35], ['exercise', 60], ['social', 85], ['family', 60, .6], ['reading', 30]],
  0: [['cooking', 40], ['meals', 30], ['family', 150], ['prayer', 14], ['meals', 35], ['sleep', 60, .4], ['study', 75], ['prayer', 12], ['hobby', 22, .6], ['internet', 35], ['prayer', 12], ['meals', 30], ['exercise', 60], ['planning', 35], ['break', 20, .5], ['social', 85], ['reading', 30]],
};
const NOTES = {
  work: ['Project meeting', 'Monthly report', 'Design review', 'Client call', 'Fix bug', '', '', ''], study: ['Flashcards', 'Grammar', 'Listening', 'Mock test', '', ''],
  reading: ['Atomic Habits', 'Dune', 'Deep Work', ''], exercise: ['Running', 'Gym', 'Yoga', ''], hobby: ['Piano', 'Drawing', ''],
  shopping: ['Market', 'Groceries', ''], friends: ['Coffee', 'Football', ''], cooking: ['Curry', 'Fried rice', ''],
};
const WHY = ['bored', 'bored', 'bored', 'tired', 'tired', 'avoid', 'other', 'Waiting for someone'];
// pengali menit untuk minggu ini, minggu lalu, dan seterusnya; minggu yang lebih lama diacak
const WEEKS = {
  study: [.72, 1.25, 1.2, 1.15, .8, 1.2, 1.15, .7], exercise: [1, 1.75, 1.25, 1.2, 1.2, 1.15, 1.2, .8], reading: [1, .6, 1.1, 1.2, .7, 1.2, 1.1, 1.2],
  social: [1.3, .6, 1.3, .7, 1.2, 1.1, .75, 1.3], internet: [2.3, 1.2, .6, 1.4, .65, 1.1, .6, 1.3], hobby: [3.4, .7, 1, .8, 1.1, .7, .9, 1],
};
function factor(a, ago) {
  if (a === 'work' || a === 'commute' || a === 'ready') return ago === 19 || ago === 71 ? 0 : 1; // dua minggu cuti
  const w = WEEKS[a]; if (!w) return 1;
  if (ago < w.length) return w[Math.max(0, ago)];
  const old = Math.min(1, ago / 100);  // dulu: lebih banyak media sosial, lebih sedikit belajar
  return (.75 + .5 * rnd('w', a, ago)) * (a === 'social' || a === 'internet' ? 1 + .5 * old : 1 - .4 * old);
}
const bed = d => d + (new Date(d).getDay() % 6 ? -15 : 25) * MIN + Math.round(rnd('bed', d) ** 2 * 110 - 30) * MIN;

function fill(S, from, to) {
  const now0 = monday(Date.now()), acts = new Map(S.acts.map(a => [a.id, a])), sum = {};
  for (let d = day(from); d <= to + 3 * H; d = day(d, 1)) {
    const wd = new Date(d).getDay(), ago = Math.round((now0 - monday(d)) / (7 * 24 * H)), end = bed(day(d, 1));
    const list = [['sleep', 298], ...MORNING, ...(wd % 6 === 0 || !factor('work', ago) ? WEEKEND[wd % 6 ? 0 : wd] : [...WORK, ...NIGHT[wd]])];
    let t = bed(d);
    list.forEach(([n, m, p = 1], i) => {
      if (rnd('p', d, i) > p) return;
      const s = t, e = Math.min(end, t + Math.round(m * (.85 + .3 * rnd('m', d, i)) * (n === '-' ? 1 : factor(n, ago))) * MIN);
      t = Math.max(t, e) + (rnd('g', d, i) < .12 ? 20 * MIN : rnd('g', d, i) < .5 ? 3 * MIN : 0); // sesekali ada jeda kosong
      const s1 = Math.max(s, from), e1 = Math.min(e, to);
      if (n === '-' || e1 - s1 < 2 * MIN) return;
      const a = acts.get('d-' + n), N = NOTES[n], k = n + monday(s1);
      const g = Object.keys(a.goals || {}).filter(q => q <= key(monday(s1))).sort().pop(), max = g && a.goals[g].max;
      const over = max && (sum[k] || 0) >= max * H;
      sum[k] = (sum[k] || 0) + e1 - s1;
      S.entries.push({ id: `sample-${n}-${s1}`, a: a.id, s: s1, e: e1, n: N ? N[Math.floor(rnd('n', d, i) * N.length)] : '', l: a.sess || 0, w: over ? WHY[Math.floor(rnd('y', d, i) * WHY.length)] : '' });
    });
  }
}
export function seed(S) {
  const now = Date.now(), w0 = monday(now), A = id => S.acts.find(a => a.id === 'd-' + id);
  for (const id of ['work', 'exercise', 'planning', 'study', 'reading', 'hobby']) A(id).kind = 'good';
  for (const id of ['social', 'internet']) A(id).kind = 'bad';
  // target; beberapa pernah diubah, supaya riwayatnya terlihat: [minggu lalu ke-n, min, maks]
  const goal = (id, ...g) => { A(id).goals = Object.fromEntries(g.map(([n, min, max]) => [key(day(w0, -7 * n)), { min, max }])); };
  goal('work', [104, 35, 45]); goal('sleep', [104, 42, 56]); goal('study', [104, 3, 0], [60, 5, 0], [10, 7, 0]);
  goal('exercise', [80, 4, 0], [12, 5, 0]); goal('reading', [52, 2, 0]); goal('hobby', [30, 1, 0]);
  goal('social', [104, 0, 16], [40, 0, 12], [9, 0, 8], [0, 0, 4]); goal('internet', [70, 0, 4], [12, 0, 2]);
  A('study').sess = 45; A('social').sess = 30;
  const start = now - 40 * MIN;   // Study sedang berjalan, sesi 45 menit hampir habis
  fill(S, +new Date(new Date(now).getFullYear() - 1, 0, 1), start);
  S.entries.push({ id: 'sample-run', a: 'd-study', s: start, e: null, n: '', l: 45, w: '' });
}
