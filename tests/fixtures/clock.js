// Jam simulasi untuk tes: mulai Rabu 30 Des 2026 20:00, lalu berjalan normal.
(() => {
  const Real = Date, KEY = 'waktu-pratinjau-6';
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const save = v => { try { v === null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v); } catch {} };
  let off = read();
  if (off === null) {
    const d = new Real(2026, 11, 30); d.setDate(d.getDate() - (d.getDay() + 6) % 7 + 2); d.setHours(20, 0, 0, 0);
    off = d - Real.now(); save(off);
    try { indexedDB.deleteDatabase('waktu'); } catch {}   // mulai dari data contoh yang baru
  }
  off = +off;
  self.Date = class extends Real {
    constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); }
    static now() { return Real.now() + off; }
  };
  self.previewClock = { add(ms) { off += ms; save(off); }, reset() { save(null); } };
})();
