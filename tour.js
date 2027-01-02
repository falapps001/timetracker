// Tur semua fitur, dibuka dari pita "Sample data". Nama tombol ditulis sama persis dengan yang ada di layar.
// Satu langkah: [judul, teks, bagian yang disorot (yang pertama ditemukan), layar]. Setiap langkah harus punya sorotan yang nyata.
// layar: v = tampilan, p = periode Report, h = Daily/Weekly, id = detail aktivitas, open = kartu yang dibuka, edit = lembar ubah aktivitas, look = hanya dilihat,
// demo = contoh yang disiapkan app.js supaya yang dijelaskan selalu benar-benar tampil, apa pun hari dan isi datanya
const HIST = { v: 'history' }, REP = { v: 'report' }, SET = { v: 'settings' };
const det = (id, open) => ({ v: 'report', id, open });
const CHAPTERS = [
  ['Timer', [
    ['Start and stop', 'Tap an activity to start its timer. Tap it again to stop. Only one runs at a time, so starting another stops the first. Entries under 1 minute are dropped.', ['.tile.on', '.tile[data-act=d-study]']],
    ['Add an activity', 'Make your own, with any name, icon and color.', ['.tile.add']],
    ['Weekly goals', 'Hold a tile to open this. Set minimum hours for things you want to do more, and maximum hours for things you want to do less.', ['.sheet .two'], { edit: 'd-study' }],
    ['Your own session limit', 'With this set, every session of the activity starts with the same time limit.', ['.sheet #f-sess'], { edit: 'd-study' }],
    ['Labels', 'Mark an activity as Productive, Neutral or Wasted. Report uses these labels to show where your time goes.', ['.sheet .fld:has([data-kind])'], { edit: 'd-study' }],
    ['Archive', 'Hides an activity you no longer use. Its entries are kept, and you can bring it back in Settings.', ['.sheet #f-del'], { edit: 'd-study' }],
    ['Move a tile', 'Hold a tile, then drag it to a new place.', ['.tile[data-act=d-planning]']],
    ['The line on a tile', 'Progress on this week’s goal. Green: reached. Orange: the limit will run out before the week ends. Red: over the limit.', ['.tile:has(.tg.over)', '.tile:has(.tg)']],
    ['Days since last time', 'A mark such as 6d means you last did it 6 days ago, longer than usual for you. Wasted activities never get this mark.', ['.tile:has(.ago)'], { demo: 'late' }],
    ['Left today and To do today', 'Left today is what remains of today’s share of a weekly limit. To do today is what you still need to do to reach your minimums.', ['.tleft'], { look: true }],
    ['Session', 'A time limit for the running session. Tap + for your own number. The timer keeps running after the limit.', ['.sess', '.tile[data-act=d-study]']],
    ['A 10-second pause', 'Before a Wasted activity starts, a countdown gives you time to change your mind.', ['.tile[data-act=d-social]'], { demo: 'pause' }],
    ['When a limit is used up', 'Starting anyway asks for a reason and suggests what to do instead. Report adds up your reasons.', ['.tile:has(.tg.over)', '.tile[data-act=d-internet]'], { demo: 'over' }],
  ]],
  ['History', [
    ['Your day as a schedule', 'Each block is one entry. Tap a block to change its time, add a note or delete it.', ['.ev:not(.short)', '.ev'], HIST],
    ['Fill empty time', 'Forgot to start the timer? Tap an empty slot to fill it in.', ['.gap'], HIST],
    ['Daily and Weekly', 'Switch between one day and the whole week.', ['.hrow .seg'], { v: 'history', h: 'week' }],
    ['Pick a date', 'Tap the date to jump to any day.', ['.dtitle'], HIST],
    ['Search', 'Find entries by activity or note, within any dates. The total time is shown too.', ['[data-do=find]'], HIST],
    ['Zoom', 'Make the schedule taller, so short entries are easy to read. Pinch it with two fingers, use Ctrl + scroll on a computer, or tap this button.', ['[data-do=zoom]'], HIST],
  ]],
  ['Report', [
    ['Day, Week, Month, Year', 'Choose a period, then use the arrows to go back in time.', ['.stick.rs'], REP],
    ['Chart', 'Activity uses the color of each activity. Label uses Productive, Neutral and Wasted.', ['.chart'], REP],
    ['Productive, Neutral, Wasted', 'Tap one to see its busiest hours, top activities, and highest and lowest days.', ['.kinds'], REP],
    ['In review', 'A summary of the period as one picture you can save. Hide names keeps your activities private.', ['.rvb'], REP],
    ['Weekly goals', 'Which goals you reached, went over or fell short of.', ['[data-fold=goals]'], { v: 'report', open: 'goals' }],
    ['All activities', 'Time per activity, compared with what is usual for you. Green: better. Red: worse. Untracked is time without an entry.', ['[data-fold=all]'], { v: 'report', open: 'all' }],
    ['Timeline', 'When each activity happens, from 00 to 24. Tap an activity to highlight it, or a row to open that day.', ['[data-fold=mmap]'], { v: 'report', open: 'mmap' }],
    ['Counted twice', 'Two entries here run at the same time, so that time is counted twice. Tap the day to open it in History and fix it.', ['.totr.bad'], { v: 'report', open: 'all', demo: 'twice' }],
    ['Started over the limit', 'How often you started after a limit was used up, and why.', ['[data-fold=why]'], { v: 'report', p: 'month', open: 'why' }],
    ['Compare periods', 'Compare the daily average of any two date ranges.', ['[data-do=compare]'], REP],
  ]],
  ['Activity details', [
    ['Open an activity', 'Tap an activity in Report to open its own page.', ['[data-fold=all] [data-detail=d-study]'], { v: 'report', open: 'all' }],
    ['Totals and averages', 'Total time, average per day, and when you usually start and end.', ['.kpis'], det('d-study')],
    ['Peak hours', 'The hours you do this activity most.', ['.peak'], det('d-study')],
    ['Best and Worst', 'Your record day, week, month or year. Only periods with an entry count.', ['.rec'], det('d-study')],
    ['Last 8 weeks', 'Whether you reached the goal each week, and your best streak.', ['[data-fold=weeks]'], det('d-study', 'weeks')],
    ['The whole year', 'One square per day. A stronger color means more time.', ['[data-fold=year]'], det('d-study', 'year')],
    ['Daily timeline', 'Every session, day by day. Tap a day to open it in History.', ['[data-fold=days]'], det('d-study', 'days')],
    ['Sleep regularity', 'How steady your bedtime and wake-up are. ±0:27 means they shift by 27 minutes on average.', ['[data-fold=sleep]'], det('d-sleep', 'sleep')],
  ]],
  ['Android app', [
    ['Notifications', 'A plan each morning, a warning before a limit runs out, an alert when a session ends, and a summary every Monday. Turn each one on or off here.', ['[data-fold=setNotif]'], { v: 'settings', open: 'setNotif' }],
    ['Widgets', 'Start and stop timers from your home screen without opening the app. A second widget shows your weekly goals. Choose the activities here.', ['[data-fold=setWidget]'], { v: 'settings', open: 'setWidget' }],
  ]],
  ['Your data', [
    ['Sync', 'Sign in with the same account to see your entries on every device. Sample data is never synced.', ['[data-fold=setSync]'], { v: 'settings', open: 'setSync', look: true }],
    ['Backup and export', 'Save everything to one file, restore it later, or export a CSV for Excel or Google Sheets. This part appears once you use your own data.', ['[data-fold=setData]'], { v: 'settings', open: 'setData', demo: 'data', look: true }],
    ['Help', 'Every feature is explained here, whenever you need it.', ['[data-fold=setFeat]'], SET],
    ['Ready', 'Explore the sample data, or start with your own. Tap Tour at the top to see this again.', ['#demoT'], { look: true }],
  ]],
];
export const STEPS = CHAPTERS.flatMap(([c, l]) => l.map(([title, text, at, go = {}]) => ({ c, title, text, at, go })));

let end = null, back = null;
export const touring = () => !!end;
export const backTour = () => back?.(); // tombol Back HP: kembalikan layar langkah ini kalau sudah dicoba, kalau belum tutup tur
// Kartu penjelasan menempel di dasar layar dan tidak pernah hilang; seluruh aplikasi naik setinggi kartu (--tour) dan bebas dipakai.
// show(go, tried) membuka layar satu langkah, tried = pemakai sudah menyentuh aplikasi; done() mengembalikan layar semula; own() = mulai dengan data sendiri
export function startTour({ show, done, own }) {
  if (end) return;
  let i = 0, el = null, raf = 0, tried = false, down = false;
  const html = document.documentElement, root = document.createElement('div');
  root.className = 'tour';
  root.innerHTML = `<div class="tspot"></div><section class="tcard" aria-label="Tour">
    <div class="tprog" aria-hidden="true"><i></i></div><div class="ttext" aria-live="polite"><small id="tC"></small><h2 id="tT"></h2><p id="tP"></p><p id="tH"></p></div>
    <div class="tbtns"><button type="button" class="tskip"></button><button type="button" class="ghost" id="tB">Back</button><button type="button" class="pri" id="tN"></button></div></section>`;
  const q = s => root.querySelector(s), spot = q('.tspot'), card = q('.tcard');
  const find = () => { for (const s of STEPS[i].at) { const e = document.querySelector(s); if (e) return e; } return null; };
  const size = () => html.style.setProperty('--tour', card.offsetHeight + 'px'), sizes = new ResizeObserver(() => {
    size(); if (document.querySelector('.sheet.kb')) document.activeElement.scrollIntoView({ block: 'center' }); // kartu naik ke atas keyboard: kolom yang diketik tetap terlihat
  });
  // batas atas dan bawah yang tidak tertutup kepala layar yang menempel, menu bawah dan kartu
  const edges = () => {
    const nav = document.querySelector('#nav').getBoundingClientRect(), floor = card.getBoundingClientRect().top;
    if (el.closest('.sheet')) return [0, floor];
    const head = [...document.querySelectorAll('.stick,.demob')].filter(e => !e.contains(el) && getComputedStyle(e).position === 'sticky');
    return [Math.max(0, ...head.map(e => e.getBoundingClientRect().bottom)), nav.top > innerHeight / 3 ? nav.top : floor];
  };
  const place = () => { // layar bisa digambar ulang kapan saja, jadi posisinya dihitung terus selama tur
    raf = requestAnimationFrame(place);
    if (!el?.isConnected) el = find();
    const r = el?.getBoundingClientRect(), p = 5, sheet = document.querySelector('.sheet');
    if (!r?.width || sheet && !sheet.contains(el)) return spot.classList.add('none'); // sedang membuka layar atau lembar lain
    const [min, max] = edges(), nav = el.closest('nav,.demob'), top = nav ? r.top - p : Math.max(r.top - p, min), bot = nav ? r.bottom + p : Math.min(r.bottom + p, max);
    spot.classList.toggle('none', bot - top < 8);
    Object.assign(spot.style, { left: r.left - p + 'px', top: top + 'px', width: r.width + 2 * p + 'px', height: bot - top + 'px' });
  };
  const usable = () => !!el && !STEPS[i].go.look && (el.matches('button,input') || !!el.querySelector('button,input,summary'));
  const TOUCH = ['pointerdown', 'pointerup', 'pointercancel', 'click', 'input'];
  const touch = e => {
    if (root.contains(e.target)) return;
    if (e.type === 'pointercancel') return void (down = false); // hanya menggulir layar
    const inside = !!el?.contains(e.target);
    if (e.type === 'pointerdown') return void (down = inside);
    tried = true;
    if ((inside || down) && usable() && i < STEPS.length - 1) { q('#tH').textContent = '✓ You tried it. Tap Next to go on.'; q('#tH').classList.add('ok'); }
  };
  const go = n => {
    i = n; const s = STEPS[i], last = i === STEPS.length - 1, was = tried; tried = down = false;
    q('#tC').textContent = `${s.c} · ${i + 1} of ${STEPS.length}`; q('#tT').textContent = s.title; q('#tP').textContent = s.text;
    q('.tprog i').style.width = (i + 1) / STEPS.length * 100 + '%';
    q('#tB').disabled = !i; q('#tN').textContent = last ? 'Explore' : 'Next'; q('.tskip').textContent = last ? 'Use my own data' : 'Skip tour';
    q('#tH').hidden = last; q('#tH').classList.remove('ok'); q('#tH').textContent = 'Just a look here. Tap Next to go on.';
    q('.ttext').scrollTop = 0; size(); show(s.go, was); el = find();
    if (usable()) q('#tH').textContent = 'Tap the highlighted part to try it.';
    document.querySelector('.sheet.kb')?.classList.remove('kb');
    q('#tN').focus({ preventScroll: true }); // lembar yang baru dibuka tidak memunculkan keyboard HP
    if (!el) return;
    const [min, max] = edges();
    el.style.scrollMarginTop = min + 12 + 'px'; el.style.scrollMarginBottom = (el.closest('.sheet') ? 0 : innerHeight - max) + 14 + 'px';
    el.scrollIntoView({ block: innerHeight < 480 || el.offsetHeight > (max - min) * .7 ? 'start' : 'center' });
  };
  const key = e => {
    if (e.key === 'Escape') return back?.();
    if (e.target !== document.body && !root.contains(e.target)) return; // panah milik kolom atau tombol yang sedang dipakai
    if (e.key === 'ArrowRight' && i < STEPS.length - 1) go(i + 1); else if (e.key === 'ArrowLeft' && i) go(i - 1);
  };
  end = () => { end = back = null; cancelAnimationFrame(raf); sizes.disconnect(); document.removeEventListener('keydown', key); TOUCH.forEach(t => removeEventListener(t, touch, true)); root.remove(); html.classList.remove('touring'); html.style.removeProperty('--tour'); done(); };
  q('#tN').onclick = () => i === STEPS.length - 1 ? end() : go(i + 1);
  q('#tB').onclick = () => go(i - 1);
  q('.tskip').onclick = () => { const last = i === STEPS.length - 1; end(); if (last) own(); };
  back = () => tried ? go(i) : end();
  TOUCH.forEach(t => addEventListener(t, touch, true));
  document.body.append(root); html.classList.add('touring'); document.addEventListener('keydown', key); sizes.observe(card);
  go(0); place();
}
