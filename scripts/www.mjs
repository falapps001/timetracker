// Menyiapkan www/ untuk APK: berkas web yang sama, ditambah library Firebase dan font supaya jalan tanpa internet.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const W = 'www/', read = f => readFileSync(f, 'utf8');
rmSync(W, { recursive: true, force: true }); mkdirSync(W + 'firebase', { recursive: true }); mkdirSync(W + 'fonts');
for (const f of ['app.js', 'data.js', 'help.js', 'demo.js', 'native.js', 'tour.js', 'firebase-config.js', 'style.css', 'logo.svg']) cpSync(f, W + f);

// nomor versi di layar Settings, cache web, dan APK harus sama
const ver = JSON.parse(read('package.json')).version;
for (const [f, t] of [['app.js', `version ${ver}<`], ['sw.js', `'waktu-${ver}'`], ['android/app/build.gradle', `versionName "${ver}"`]]) if (!read(f).includes(t)) throw new Error(`${f} belum versi ${ver}`);

const sdk = read('firebase-config.js').match(/SDK = '([\d.]+)'/)[1];
if (JSON.parse(read('node_modules/firebase/package.json')).version !== sdk) throw new Error(`firebase di package.json harus ${sdk}, sama dengan firebase-config.js`);
for (const f of ['app', 'auth', 'firestore'].map(n => `firebase-${n}.js`)) {
  const out = read('node_modules/firebase/' + f).replaceAll(`https://www.gstatic.com/firebasejs/${sdk}/`, './');
  if (out.includes('gstatic.com/firebasejs')) throw new Error(f + ' masih mengambil dari internet');
  writeFileSync(W + 'firebase/' + f, out);
}
let css = '';
for (const [pkg, name, weights] of [['inter', 'Inter', [400, 500, 600]], ['space-grotesk', 'Space Grotesk', [500, 600]]]) for (const w of weights) {
  const f = `${pkg}-latin-${w}-normal.woff2`; cpSync(`node_modules/@fontsource/${pkg}/files/${f}`, W + 'fonts/' + f);
  css += `@font-face{font-family:"${name}";font-weight:${w};font-display:swap;src:url(${f}) format("woff2")}\n`;
}
writeFileSync(W + 'fonts/fonts.css', css);
const html = read('index.html').replace(/<link rel="preconnect"[^>]*>\n/g, '').replace(/<link rel="manifest"[^>]*>\n/, '').replace(/<link rel="apple-touch-icon"[^>]*>\n/, '')
  .replace(/https:\/\/fonts\.googleapis\.com[^"]*/, 'fonts/fonts.css');
if (/https?:\/\//.test(html)) throw new Error('index.html masih memakai alamat internet');
writeFileSync(W + 'index.html', html);
console.log('www/', readdirSync(W).join(' '));
