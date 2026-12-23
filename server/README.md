# Weekly league

Runs as the Cloudflare Worker `netbuster`, with the D1 database `netbuster` connected as `DB`.

- `cloudflare/worker.js` is the code; `node build.mjs` adds `privacy.html` and writes `league.js`, which is what gets pasted into the Worker.
- `node test.mjs` checks it locally (needs `npm i miniflare@4`).
- `/api` is the league, `/privacy` is the privacy policy.
