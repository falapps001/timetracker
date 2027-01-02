// Menjalankan semua tes tampilan di Chromium dengan data contoh dan jam simulasi (tests/fixtures).
// npm test            semua tes
// npm test -- gg fb   tes tertentu
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { availableParallelism, tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = fileURLToPath(new URL('.', import.meta.url)), ROOT = join(HERE, '..');
const FILES = ['app.js', 'data.js', 'help.js', 'demo.js', 'native.js', 'tour.js', 'style.css', 'logo.svg', 'index.html'];
const once = (s, from, to) => { if (s.split(from).length !== 2) throw new Error('tidak ditemukan tepat sekali: ' + from); return s.replace(from, () => to); };

function site(seed) {
  const d = mkdtempSync(join(tmpdir(), 'tt-'));
  for (const f of FILES) cpSync(join(ROOT, f), join(d, f));
  const fresh = !seed;   // tanpa seed: seperti baru dipasang
  for (const [f, to] of [[seed || 'seed.js', 'seed.js'], ['clock.js', 'clock.js'], ['controls.js', 'controls.js']]) cpSync(join(HERE, 'fixtures', f), join(d, to));
  writeFileSync(join(d, 'sw.js'), '');   // tanpa cache: tiap tes memakai berkas terbaru
  writeFileSync(join(d, 'firebase-config.js'), "export const CONFIG = null, SDK = '', EMULATOR = null, PUSH_URL = '';");
  let s = readFileSync(join(d, 'data.js'), 'utf8');
  s = once(s, "import * as Native from './native.js';", "import * as Native from './native.js';\nimport { seed, extras } from './seed.js';");
  s = once(s, '  if (CONFIG) await startFirebase();\n', `  if (${!fresh} && !S.entries.length) { S.acts = OLD_ACTS.map(a => ({ ...a })); seed(S); commit(); }\n  if (extras(S)) commit();\n`);
  writeFileSync(join(d, 'data.js'), s);
  s = readFileSync(join(d, 'index.html'), 'utf8');
  s = once(s, '<body>', '<body>\n<div class="pv" style="height:48px"><span id="pvTab"></span><button id="pvMin">+15</button><button id="pvDay">+1</button><button id="pvReset">0</button></div>');
  s = once(s, '<script type="module" src="app.js"></script>', '<script src="clock.js"></script>\n<script type="module" src="app.js"></script>\n<script type="module" src="controls.js"></script>');
  writeFileSync(join(d, 'index.html'), s);
  return d;
}
const TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml' };
const serve = (dir, port) => createServer((q, r) => {
  const f = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html';
  try { const b = readFileSync(join(dir, f)); r.writeHead(200, { 'content-type': TYPE[extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(port);
const servers = [serve(site('seed.old.js'), 8767), serve(site('seed.js'), 8769), serve(site(null), 8771)];

const ALL = 'm gg fb ex fk ux sc t n mg c r v y i g k h s j w avg ca df wb dk rw na sa dm pz nt tu'.split(' ');
const list = process.argv.slice(2).length ? process.argv.slice(2) : ALL, bad = [];
const run = t => new Promise(res => {
  const c = spawn('node', [t + '.js'], { cwd: join(HERE, 'web'), env: { ...process.env, D: join(HERE, 'web') } }); let out = '';
  c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d);
  const kill = setTimeout(() => c.kill('SIGKILL'), 58e3);
  c.on('close', code => { clearTimeout(kill); console.log(code === 0 ? 'ok   ' : 'GAGAL', t); if (code !== 0) { bad.push(t); console.log(out.slice(-1500)); } res(); });
});
const queue = [...list];
await Promise.all(Array.from({ length: availableParallelism() * 2 }, async () => { while (queue.length) await run(queue.shift()); }));
servers.forEach(s => s.close());
console.log(bad.length ? `${bad.length} gagal: ${bad.join(' ')}` : `${list.length} tes lolos`);
process.exit(bad.length ? 1 : 0);
