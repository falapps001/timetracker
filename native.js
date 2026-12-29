// Jembatan ke aplikasi Android (android/). Di browser biasa `on` bernilai false dan semua fungsi di sini diam.
// Android menyimpan salinan kecil (3 minggu terakhir) untuk widget dan notifikasi. Perubahan dari widget masuk
// antrean `ops` di sana, diterapkan di sini, lalu dikonfirmasi lewat `ack`.
const cap = globalThis.Capacitor;
export const on = !!cap?.isNativePlatform?.();
const call = (m, o = {}) => cap.nativePromise('TimeNative', m, o);

let get = null, apply = null, ack = 0, last = '', timer = 0, busy = null;
// get(): salinan data untuk Android; apply(ops): terapkan perubahan dari widget, selesai setelah tersimpan
export function connect(getState, applyOps) {
  if (!on) return;
  get = getState; apply = applyOps;
  cap.Plugins.TimeNative?.addListener?.('changed', () => sync());
}
export const push = () => { if (get) { clearTimeout(timer); timer = setTimeout(sync, 300); } };
export function sync() {
  if (!get) return Promise.resolve();
  return busy ??= run().catch(e => console.warn(e)).finally(() => { busy = null; });
}
async function run() {
  for (let i = 0; i < 5; i++) {
    const state = JSON.stringify(get());
    const r = await call('push', { state: state === last ? '' : state, ack });
    if (!r.ops?.length) { last = state; return; }
    await apply(r.ops);                       // ada perubahan dari widget: terapkan dulu, baru kirim salinan baru
    ack = Math.max(ack, ...r.ops.map(o => o.k)); last = '';
  }
}
// berkas ke Documents/Time Tracker
export async function saveDoc(file) {
  const data = await new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result.split(',')[1] || ''); f.onerror = () => rej(f.error); f.readAsDataURL(file); });
  return call('saveDoc', { name: file.name, mime: file.type, data });
}
export const status = () => call('status');           // {notif, battery, model}
export const fix = what => call('fix', { what });      // buka izin: 'notif' atau 'battery'
export const route = () => call('route');             // {view} bila dibuka dari widget atau notifikasi
