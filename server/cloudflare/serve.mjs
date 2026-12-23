import { Miniflare } from 'miniflare'; import { createPublicKey } from 'crypto'; import fs from 'fs'; import http from 'http';
const k = createPublicKey(fs.readFileSync('/tmp/nbt/c.pem')).export({ format: 'jwk' });
http.createServer((q, r) => r.end(JSON.stringify({ keys: [{ ...k, kid: 'kid1' }] }))).listen(8314);
const mf = new Miniflare({ host: '127.0.0.1', port: 8313, modules: true, scriptPath: new URL('league.js', import.meta.url).pathname, compatibilityDate: '2025-09-01', d1Databases: ['DB'], bindings: { AUD: 'app1', CERTS: 'http://127.0.0.1:8314/' } }); await mf.ready; console.log('ready');
