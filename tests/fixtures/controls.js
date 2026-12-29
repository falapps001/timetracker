import { S, commit } from './data.js';
import { fill } from './seed.js';
document.getElementById('pvMin').onclick = () => {   // timer tetap jalan
  previewClock.add(15 * 6e4);
  document.dispatchEvent(new Event('visibilitychange'));
};
document.getElementById('pvDay').onclick = async () => {
  const now = Date.now();
  S.entries.forEach(x => { if (x.e == null) x.e = now; });   // timer dihentikan dulu, supaya tidak terhitung 24 jam
  previewClock.add(864e5);
  fill(S, now, Date.now());   // hari yang dilewati memakai kebiasaan contoh
  await commit();
  document.dispatchEvent(new Event('visibilitychange'));       // app.js menggambar ulang
};
document.getElementById('pvReset').onclick = () => { previewClock.reset(); location.reload(); };
// judul tab tidak terlihat dari dalam artifact, jadi contohnya ditampilkan di baris pratinjau
const tab = document.getElementById('pvTab'), showTab = () => { tab.textContent = document.title; };
new MutationObserver(showTab).observe(document.head, { subtree: true, childList: true, characterData: true }); showTab();
