// Netbuster weekly league on Cloudflare (Worker + D1). Keeps a scrambled Google ID, a manager name and weekly points. No email, no photo.
// Binding: DB = the D1 database. AUD and CERTS are only overridden in tests.
const APP = '501303998565-rbopbku4vla52h7idotl7dcpr748j9i6.apps.googleusercontent.com';
const HEAD = { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'no-store' };
const out = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: HEAD });
const now = () => Math.floor(Date.now() / 1000);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const part = s => JSON.parse(new TextDecoder().decode(b64(s)));

// Monday to Sunday, UK time
function weekNo() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).map(x => [x.type, +x.value]));
  return Math.floor((Date.UTC(p.year, p.month - 1, p.day) / 864e5 + 3) / 7);
}
const RUDE = ['fuck', 'shit', 'cunt', 'nigg', 'fagg', 'rape', 'nazi', 'hitler', 'paki', 'wank', 'slut', 'whore', 'penis', 'pussy', 'porn', 'kike', 'spastic', 'retard', 'admin', 'netbuster'];
function cleanName(n) {
  n = String(n ?? '').replace(/[^A-Za-z0-9 ]/g, '').slice(0, 12).trim();
  const flat = n.replace(/ /g, '').replace(/[013457]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' })[c]).toLowerCase();
  return !n || RUDE.some(b => flat.includes(b)) ? 'Manager' : n;
}

let keys = null, keysAt = 0;
// Checks the sign-in token really came from Google, was made for this app, and hasn't expired.
async function google(jwt, env) {
  try {
    const p = String(jwt).split('.'); if (p.length !== 3) return null;
    const h = part(p[0]), c = part(p[1]); if (h.alg !== 'RS256' || !h.kid) return null;
    const find = () => keys?.find(k => k.kid === h.kid);
    if (!find() || now() - keysAt > 21600) {
      if (now() - keysAt > 60) { const r = await fetch(env.CERTS || 'https://www.googleapis.com/oauth2/v3/certs'); if (r.ok) { keys = (await r.json()).keys; keysAt = now(); } }
    }
    const k = find(); if (!k) return null;
    const key = await crypto.subtle.importKey('jwk', { kty: k.kty, n: k.n, e: k.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(p[2]), new TextEncoder().encode(p[0] + '.' + p[1]))) return null;
    if (c.aud !== (env.AUD || APP) || !['accounts.google.com', 'https://accounts.google.com'].includes(c.iss) || !(c.exp >= now()) || !c.sub) return null;
    return c.sub;
  } catch { return null; }
}

let ready = false;
async function setup(db) {
  if (ready) return;
  await db.batch([
    'CREATE TABLE IF NOT EXISTS nb_users (id INTEGER PRIMARY KEY AUTOINCREMENT, gid TEXT UNIQUE, name TEXT, token TEXT, made INTEGER)',
    'CREATE TABLE IF NOT EXISTS nb_scores (id INTEGER PRIMARY KEY AUTOINCREMENT, user INTEGER, week INTEGER, pts INTEGER, pack TEXT, at INTEGER)',
    'CREATE INDEX IF NOT EXISTS nb_wk ON nb_scores (week, user)',
    'CREATE INDEX IF NOT EXISTS nb_us ON nb_scores (user, at)',
    'CREATE INDEX IF NOT EXISTS nb_tk ON nb_users (token)',
  ].map(s => db.prepare(s)));
  ready = true;
}

async function api(req, env) {
  const raw = await req.text(); if (raw.length > 8192) return out({ error: 'bad request' }, 400);
  let i; try { i = JSON.parse(raw); } catch { } if (!i || typeof i !== 'object') return out({ error: 'bad request' }, 400);
  const db = env.DB, q = (s, ...p) => db.prepare(s).bind(...p);
  await setup(db);
  if (i.a === 'login') {
    const sub = await google(i.cred, env); if (!sub) return out({ error: 'sign-in not accepted' }, 401);
    const gid = await sha((env.AUD || APP) + '|' + sub), t = hex(crypto.getRandomValues(new Uint8Array(24))), name = cleanName(i.name);
    await q('INSERT INTO nb_users (gid,name,token,made) VALUES (?,?,?,?) ON CONFLICT(gid) DO UPDATE SET name=excluded.name, token=excluded.token', gid, name, await sha(t), now()).run();
    return out({ t, name });
  }
  const u = await q('SELECT id FROM nb_users WHERE token=?', await sha(String(i.t ?? ''))).first(); if (!u) return out({ error: 'signed out' }, 401);
  const id = u.id, week = weekNo();
  if (i.a === 'score') {
    if (!Number.isInteger(i.pts) || i.pts < 0 || i.pts > 1200 || typeof i.k !== 'string' || !/^[A-Z]$/.test(i.k)) return out({ error: 'bad score' }, 400);
    if (i.w !== week) return out({ error: 'old week' }, 409);
    if ((await q('SELECT COUNT(*) c FROM nb_scores WHERE user=? AND at>?', id, now() - 86400).first()).c >= 100) return out({ error: 'limit reached' }, 429);
    await q('INSERT INTO nb_scores (user,week,pts,pack,at) VALUES (?,?,?,?,?)', id, week, i.pts, i.k, now()).run(); return out({ ok: 1 });
  }
  if (i.a === 'table') { // best three seasons each
    const { results } = await q(`WITH r AS (SELECT user, pts, ROW_NUMBER() OVER (PARTITION BY user ORDER BY pts DESC, id) n FROM nb_scores WHERE week=?1),
      s AS (SELECT user, SUM(CASE WHEN n<=3 THEN pts ELSE 0 END) pts, COUNT(*) c FROM r GROUP BY user),
      o AS (SELECT s.user, u.name, s.pts, s.c, ROW_NUMBER() OVER (ORDER BY s.pts DESC, s.c, s.user) p, COUNT(*) OVER () total FROM s JOIN nb_users u ON u.id=s.user)
      SELECT * FROM o WHERE p<=100 OR user=?2 ORDER BY p`, week, id).all();
    return out({ rows: results.map(x => ({ p: x.p, n: x.name, s: x.c, pts: x.pts, me: x.user === id })), total: results[0]?.total ?? 0, week });
  }
  if (i.a === 'name') { await q('UPDATE nb_users SET name=? WHERE id=?', cleanName(i.name), id).run(); return out({ ok: 1 }); }
  if (i.a === 'delete') { await db.batch([q('DELETE FROM nb_scores WHERE user=?', id), q('DELETE FROM nb_users WHERE id=?', id)]); return out({ ok: 1 }); }
  return out({ error: 'unknown request' }, 400);
}

const PRIVACY = `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Netbuster privacy policy</title><style>body{font:17px/1.6 system-ui,sans-serif;max-width:640px;margin:40px auto;padding:0 20px;color:#25093a}</style></head><body> <h1>Netbuster privacy policy</h1><p>Last updated 23 December 2026</p> <p>Netbuster is a football game for Android. You can play it without an account, and then nothing about you leaves your phone.</p> <h2>If you join the weekly league</h2><p>You sign in with Google. Our server keeps a scrambled version of your Google account ID, the manager name you choose, and the points, league and time of each season you finish. We don't keep your email address, real name or photo. Your manager name and points are shown to other players in the league table.</p> <h2>What we use it for</h2><p>Only to run the league table. We don't sell it or share it with advertisers. Cloudflare, our hosting company, stores it for us, and like any website its logs may briefly record your internet address.</p> <h2>On your phone</h2><p>Your teams, results and streaks are saved on your phone. Android's own backup may copy them to your Google account.</p> <h2>Adverts and links</h2><p>The game shows an advert for music by ASYNCHY. The advert doesn't track you. If you tap it, Spotify opens and Spotify's own privacy policy applies.</p> <h2 id="delete">Deleting your account</h2><p>In the game, open Manager and tap Delete my account. Your account and scores are deleted straight away. If you no longer have the game, write to the developer contact email on its Google Play page, giving your manager name.</p> </body></html>`;
export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
    if (req.method === 'GET' && (path === '/' || path === '/privacy')) return new Response(PRIVACY, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
    if (path !== '/api') return out({ error: 'not found' }, 404);
    if (req.method !== 'POST') return out({ error: 'post only' }, 405);
    try { return await api(req, env); } catch (e) { console.error(e); return out({ error: 'server problem' }, 500); }
  },
};
