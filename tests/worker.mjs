// Menguji worker/worker.js dengan server Google palsu.  node tests/worker.mjs
import assert from 'node:assert';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import worker from '../worker/worker.js';
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
const env = { SERVICE_ACCOUNT: JSON.stringify({ project_id: 'p', client_email: 'x@p', private_key: privateKey }) };
const jwt = uid => 'h.' + Buffer.from(JSON.stringify({ user_id: uid })).toString('base64url') + '.s';
const sent = []; let tokens = 0;
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  if (url.includes('oauth2')) { tokens++; const [h, b, s] = o.body.get('assertion').split('.'); assert(createVerify('RSA-SHA256').update(h + '.' + b).verify(publicKey, s, 'base64url')); return Response.json({ access_token: 'g', expires_in: 3600 }); }
  if (url.includes('firestore')) return url.includes('/users/u1/') && o.headers.Authorization === 'Bearer ' + jwt('u1')
    ? Response.json({ documents: [{ name: 'a/laptop', fields: {} }, { name: 'a/hp', fields: { fcm: { stringValue: 'T1' } } }, { name: 'a/pad', fields: { fcm: { stringValue: 'T2' } } }] }) : new Response('', { status: 403 });
  assert.equal(o.headers.Authorization, 'Bearer g'); sent.push(JSON.parse(o.body).message); return new Response('{}', { status: sent.at(-1).token === 'T2' ? 404 : 200 });
};
const call = (o) => worker.fetch(new Request('https://w/', { method: 'POST', ...o }), env);
let r = await call({ headers: { Authorization: 'Bearer ' + jwt('u1') }, body: 'laptop' });
assert.equal(r.status, 200); assert.equal(await r.text(), '1'); assert.deepEqual(sent.map(m => m.token), ['T1', 'T2']); assert.equal(sent[0].data.type, 'sync'); assert.equal(sent[0].android.priority, 'HIGH');
sent.length = 0; await call({ headers: { Authorization: 'Bearer ' + jwt('u1') }, body: 'hp' }); assert.deepEqual(sent.map(m => m.token), ['T2']); assert.equal(tokens, 1);
sent.length = 0; for (const h of [{}, { Authorization: 'Bearer x' }, { Authorization: 'Bearer ' + jwt('../u1') }]) assert.equal((await call({ headers: h })).status, 401);
assert.equal((await call({ headers: { Authorization: 'Bearer ' + jwt('u2') }, body: '' })).status, 403); assert.equal(sent.length, 0);
assert.equal((await worker.fetch(new Request('https://w/', { method: 'OPTIONS' }), env)).status, 204);
console.log('worker ok');
