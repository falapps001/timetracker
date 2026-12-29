// Cloudflare Worker: mengabari HP Android bahwa data berubah, supaya widget dan notifikasinya langsung ikut.
// Dipanggil web dan aplikasi setelah mengirim perubahan ke Firestore. Tidak menyimpan dan tidak melihat isi catatan.
// Rahasia yang dibutuhkan (Settings > Variables and Secrets): SERVICE_ACCOUNT = isi file kunci akun layanan Firebase.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'POST' };
const reply = (status, text = null) => new Response(text, { status, headers: CORS });
const b64 = x => btoa(typeof x === 'string' ? x : String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

let access = null; // {token, end}
async function googleToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  if (access && access.end > now + 60) return access.token;
  const head = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })), body = b64(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${head}.${body}`)));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${body}.${sig}` }) });
  if (!r.ok) throw new Error('token Google: ' + r.status);
  const j = await r.json();
  access = { token: j.access_token, end: now + j.expires_in };
  return access.token;
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return reply(204);
    const auth = req.headers.get('Authorization') || '', id = auth.replace(/^Bearer /, '');
    if (req.method !== 'POST' || !id) return reply(401);
    const from = (await req.text()).slice(0, 100), sa = JSON.parse(env.SERVICE_ACCOUNT);
    let uid;
    try { uid = JSON.parse(atob(id.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).user_id; } catch {}
    if (!/^[\w-]{1,128}$/.test(uid || '')) return reply(401);
    // Firestore sendiri yang memeriksa token ini: token palsu atau milik akun lain ditolak aturan keamanan
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/users/${uid}/devices?pageSize=50`, { headers: { Authorization: auth } });
    if (!r.ok) return reply(r.status === 401 || r.status === 403 ? 403 : 502);
    const to = ((await r.json()).documents || []).filter(d => d.name.split('/').pop() !== from).map(d => d.fields?.fcm?.stringValue).filter(Boolean);
    if (!to.length) return reply(200, '0');
    const token = await googleToken(sa);
    const sent = await Promise.all(to.map(t => fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, { method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { token: t, data: { type: 'sync' }, android: { priority: 'HIGH' } } }) }).then(x => x.ok)));
    return reply(200, String(sent.filter(Boolean).length));
  }
};
