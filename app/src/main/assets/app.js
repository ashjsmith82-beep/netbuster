{
const $ = i => document.getElementById(i), app = $('app'), droid = window.NB;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('nb2.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('nb2.' + k, JSON.stringify(v)); } catch {} };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const dayNo = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const weekNo = () => Math.floor((dayNo() + 3) / 7), DOW = () => (dayNo() + 3) % 7; // Monday = 0
const newSeed = () => Math.floor(Math.random() * 36 ** 5);

/* what's kept on the phone */
const U = Object.assign({ name: '', streak: 0, last: 0, best: 0, seasons: 0, titles: 0, unbeaten: 0, goals: 0, top: 0, signed: {}, packs: {}, dailies: 0, perfect: 0, duels: 0, dwins: 0, parties: 0, maxr: 0, blind: 0 }, load('user', {}));
let lad = load('ladder', {}), daily = load('daily', {}), cur = load('cur', null), duels = load('duels', []);
if (daily.d !== dayNo()) daily = { d: dayNo() };
const keep = () => { save('user', U); save('ladder', lad); save('daily', daily); save('duels', duels); };
const played = () => { const d = dayNo(); if (U.last !== d) { U.streak = U.last === d - 1 ? U.streak + 1 : 1; U.last = d; U.best = Math.max(U.best, U.streak); } keep(); };
const streakNow = () => U.last >= dayNo() - 1 ? U.streak : 0;

/* drawings */
let kn = 0;
function kit(k) {
  const [a, b, p] = k, id = 'k' + ++kn, B = 'M8 3 2 7l3 7 4-2v17h14V12l4 2 3-7-6-4-4 2h-8z';
  const pat = { s: `<path d="M12 0v32M20 0v32" stroke="${b}" stroke-width="3.6"/>`, h: `<path d="M0 13h32M0 21h32M0 29h32" stroke="${b}" stroke-width="3.6"/>`, v: `<path d="M16 0h16v32H16z" fill="${b}"/>`, l: `<path d="M0 0h9v16H0zM23 0h9v16h-9z" fill="${b}"/>` }[p] || '';
  return `<svg class="kit" viewBox="0 0 32 32" aria-hidden="true"><clipPath id="${id}"><path d="${B}"/></clipPath><g clip-path="url(#${id})"><path fill="${a}" d="M0 0h32v32H0z"/>${pat}<path d="M11 3q5 6 10 0" fill="none" stroke="${b}" stroke-width="2.6"/></g><path d="${B}" fill="none" stroke="#2b0a3d" stroke-width="1.3" stroke-linejoin="round"/></svg>`;
}
const MINE = ['#19f59a', '#2b0a3d', 'l'];
const lum = h => { const n = parseInt(h.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11; };
const scarf = s => `<div class="strip" style="--a:${s.kit[0]};--b:${s.kit[1]}">${kit(s.kit)}<b>${esc(s.n)}</b></div>`;
const net = (() => { const bx = 276, by = 92, f = (x, y) => { const dx = x - bx, dy = y - by, r = Math.hypot(dx, dy) || 1, k = 40 * Math.exp(-((r / 78) ** 2)); return (x + dx / r * k).toFixed(1) + ' ' + (y + dy / r * k + 10 * Math.sin(x / 70)).toFixed(1); };
  let p = ''; for (let x = -20; x <= 420; x += 20) { p += 'M' + f(x, -30); for (let y = -20; y <= 380; y += 10) p += 'L' + f(x, y); } for (let y = -20; y <= 380; y += 20) { p += 'M' + f(-20, y); for (let x = -10; x <= 420; x += 10) p += 'L' + f(x, y); }
  const pent = (x, y, r, t) => 'M' + [0, 1, 2, 3, 4].map(i => (x + r * Math.sin(t + i * 1.2566)).toFixed(1) + ' ' + (y - r * Math.cos(t + i * 1.2566)).toFixed(1)).join('L') + 'Z';
  let ball = `<circle cx="${bx}" cy="${by}" r="41" fill="#fff"/><clipPath id="bc"><circle cx="${bx}" cy="${by}" r="41"/></clipPath><g clip-path="url(#bc)" fill="#2b0a3d"><path d="${pent(bx, by, 15, .3)}"/>`;
  for (let i = 0; i < 5; i++) { const t = .3 + i * 1.2566, X = bx + 39 * Math.sin(t), Y = by - 39 * Math.cos(t); ball += `<path d="${pent(X, Y, 14, t + Math.PI)}"/><path d="M${bx + 15 * Math.sin(t)} ${by - 15 * Math.cos(t)}L${X} ${Y}" stroke="#2b0a3d" stroke-width="2"/>`; }
  return `<svg class="net" viewBox="0 0 400 350" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${ball}</g><path d="${p}" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="1.6"/></svg>`; })();
const LINES = '<svg class="ln" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"><path vector-effect="non-scaling-stroke" d="M3 2h94v96H3zM3 50h94M26 2v15h48V2M26 98V83h48v15M39 2v6h22V2M39 98v-6h22v6"/><ellipse vector-effect="non-scaling-stroke" cx="50" cy="50" rx="14" ry="11"/></g></svg>';
const lab = s => ({ RWB: 'RWB', LWB: 'LWB' }[s] || s);
const pitch = (d, o = {}) => `<div class="pitch">${LINES}${d.xi.map((x, i) => { const [l, t] = SPOTS[d.form][i], p = x != null && PL[x], can = o.can?.includes(i), at = `style="left:${l}%;top:${t}%"`; return p ? `<div class="slot ${o.fresh === i ? 'new' : ''}" ${at}>${kit(SQ[p.q].kit)}<span>${esc(p.s)}</span><i>${o.hide ? '?' : p.r}</i></div>` : `<button class="slot ${can ? 'can' : ''}" ${at} ${can ? `data-a="put" data-i="${i}"` : 'disabled'} aria-label="${lab(FORMS[d.form][i])} position"><span class="o">${lab(FORMS[d.form][i])}</span></button>`; }).join('')}</div>`;

const tagS = x => `<div class="strip" style="--a:${SQ[x.q].kit[0]};--b:${SQ[x.q].kit[1]}">${kit(SQ[x.q].kit)}<b>${esc(x.n)}</b></div>`;
/* Every ground is drawn from its real size and club colours. An impression, not a likeness. */
function ground(q, tall) {
  const st = STAD[q], [a, b] = SQ[q].kit, r = rng(q * 131 + 7), big = st.cap > 24000, tiers = st.cap > 55000 ? 3 : big ? 2 : 1, roof = big ? Math.floor(r() * 3) : 3, H = tall ? 230 : 150, g = [];
  const seat = lum(a) > 235 ? '#dfe3ea' : a, alt = b, cy = H * .66, id = 'g' + ++kn, dots = [];
  const pitchP = `M200 ${cy - 26}m-104 0h208l44 58h-296z`;
  g.push(`<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#1b0a2e"/><stop offset="1" stop-color="#5a2a86"/></linearGradient><radialGradient id="${id}l"><stop stop-color="#fff"/><stop offset=".18" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><path fill="url(#${id})" d="M0 0h400v${H}H0z"/>`);
  if (big) {
    const rx = 176 + tiers * 6, ry = 40 + tiers * 11;
    g.push(`<path fill="#24103a" d="M0 ${cy + 4}h400v${H}H0z"/><ellipse cx="200" cy="${cy}" rx="${rx + 14}" ry="${ry + 9}" fill="#c9c2d6"/><ellipse cx="200" cy="${cy + 2}" rx="${rx + 8}" ry="${ry + 5}" fill="#3a2352"/>`);
    for (let t = tiers; t > 0; t--) { const x = 124 + t * 19, y = 22 + t * 12; g.push(`<ellipse cx="200" cy="${cy + 2}" rx="${x}" ry="${y}" fill="${seat}"/><ellipse cx="200" cy="${cy + 2}" rx="${x}" ry="${y}" fill="#000" opacity="${.08 + (t - 1) * .1}"/>`); for (let i = 0; i < 90; i++) { const an = r() * 6.283, k = 1 - r() * .13; dots.push([200 + Math.cos(an) * x * k, cy + 2 + Math.sin(an) * y * k, r() < .55 ? alt : r() < .5 ? '#fff' : '#f4c7a1']); } if (t > 1) g.push(`<ellipse cx="200" cy="${cy + 3}" rx="${x - 18}" ry="${y - 11}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/>`); }
    g.push(dots.map(d => `<circle cx="${d[0].toFixed(1)}" cy="${d[1].toFixed(1)}" r="1.3" fill="${d[2]}"/>`).join(''));
    g.push(`<ellipse cx="200" cy="${cy + 4}" rx="118" ry="23" fill="#0b6e3d"/><ellipse cx="200" cy="${cy + 4}" rx="118" ry="23" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="3"/>`);
    g.push(`<g stroke="#fff" stroke-width="1.1" fill="#15914f"><path d="M136 ${cy - 8}h128l22 23h-172z"/><path fill="none" d="M200 ${cy - 8}v23M125 ${cy + 3}l16 0 -4 7h-19M275 ${cy + 3}l-16 0 4 7h19"/><ellipse fill="none" cx="200" cy="${cy + 3}" rx="16" ry="5"/></g>`);
    if (roof === 0) g.push(`<path d="M${200 - rx - 12} ${cy - 4}A${rx + 12} ${ry + 9} 0 0 1 ${200 + rx + 12} ${cy - 4}L${200 + rx - 22} ${cy - 5}A${rx - 22} ${ry - 9} 0 0 0 ${200 - rx + 22} ${cy - 5}z" fill="#f3f0f8" opacity=".93"/>`);
    if (roof === 1) g.push(`<path d="M34 ${cy - 6}Q200 ${cy - ry * 2.7} 366 ${cy - 6}" fill="none" stroke="#fff" stroke-width="4"/>` + [70, 110, 150, 200, 250, 290, 330].map(x => `<path d="M${x} ${cy - ry * .78 * Math.sqrt(1 - ((x - 200) / 205) ** 2)}V${cy - 6 - (ry * 1.32) * (1 - ((x - 200) / 166) ** 2)}" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/>`).join(''));
    if (roof === 2) g.push([[42, cy - 14], [358, cy - 14], [96, cy - ry + 2], [304, cy - ry + 2]].map(([x, y]) => `<path d="M${x} ${y + 12}V${y - 40}" stroke="#d9d2e6" stroke-width="3"/><path fill="#fff" d="M${x - 11} ${y - 52}h22v13h-22z"/><circle cx="${x}" cy="${y - 45}" r="34" fill="url(#${id}l)" opacity=".8"/>`).join(''));
    else g.push([80, 160, 240, 320].map(x => `<circle cx="${x}" cy="${(cy - ry * Math.sqrt(1 - ((x - 200) / (rx + 6)) ** 2)).toFixed(0)}" r="20" fill="url(#${id}l)" opacity=".7"/>`).join(''));
  } else {
    let hs = ''; for (let x = -6; x < 400; x += 26 + r() * 14) { const h = 14 + r() * 16; hs += `<path fill="#2c1445" d="M${x} ${cy - 18}v${-h}l12 -9 12 9v${h}z"/>${r() < .6 ? `<path fill="#ffd98a" d="M${x + 7} ${cy - 12 - h}h4v5h-4z"/>` : ''}`; }
    g.push(hs, `<path fill="#24103a" d="M0 ${cy - 20}h400v${H}H0z"/><path fill="#15914f" stroke="#fff" stroke-width="1.3" d="M112 ${cy + 4}h176l44 34H68z"/><path fill="none" stroke="#fff" stroke-width="1.2" d="M200 ${cy + 4}v34M93 ${cy + 18}h22l-8 12H78M307 ${cy + 18}h-22l8 12h29"/><ellipse cx="200" cy="${cy + 20}" rx="22" ry="7" fill="none" stroke="#fff" stroke-width="1.2"/>`);
    g.push(`<path fill="${seat}" d="M100 ${cy}l10 -30h180l10 30z"/><path fill="#f3f0f8" d="M96 ${cy - 34}h208l-8 -9H104z"/><path fill="${seat}" d="M60 ${cy + 34}l36 -34V${cy - 14}L40 ${cy + 24}zM340 ${cy + 34}l-36 -34V${cy - 14}l56 ${38}z"/><path fill="#f3f0f8" d="M34 ${cy + 22}l62 -40v5l-56 38zM366 ${cy + 22}l-62 -40v5l56 38z"/>`);
    for (let i = 0; i < 95; i++) { const x = 114 + r() * 172, y = cy - 26 + r() * 23; dots.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.6" fill="${r() < .5 ? alt : r() < .5 ? '#fff' : '#f4c7a1'}"/>`); } g.push(dots.join(''));
    g.push([[84, cy - 6], [316, cy - 6]].map(([x, y]) => `<path d="M${x} ${y}V${y - 56}" stroke="#d9d2e6" stroke-width="2.5"/><path fill="#fff" d="M${x - 9} ${y - 68}h18v11h-18z"/><circle cx="${x}" cy="${y - 62}" r="32" fill="url(#${id}l)" opacity=".85"/>`).join(''));
  }
  return `<svg class="grd" viewBox="0 0 400 ${H}" role="img" aria-label="Drawing of ${esc(st.n)}">${g.join('')}</svg>`;
}
/* the goal: ball flies in, net gives where it lands */
function shot(cv, e, t, kits) {
  const w = cv.width, h = cv.height, c = cv.getContext('2d'), u = w / 400, gx = 70 * u, gw = 260 * u, gy = h * .2, gh = h * .55, X = e ? gx + gw * (.1 + e.x * .8) : 0, Y = e ? gy + gh * (.14 + e.y * .66) : 0;
  const hit = .42, k = e ? Math.min(1, t / hit) : 0, z = e && t > hit ? Math.exp(-(t - hit) * 5) * Math.cos((t - hit) * 17) : 0;
  const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#1b0a2e'); sky.addColorStop(1, '#4a2170'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const a = rand(5, i), b = rand(6, i); c.fillStyle = [kits[1][0], kits[1][1], '#ffffff', '#c7b6d8'][i % 4]; c.globalAlpha = .75; c.beginPath(); c.arc(a * w, b * h * .5 + (e && e.me && t > hit ? Math.sin(t * 22 + i) * 3 * u : 0), 3.1 * u, 0, 7); c.fill(); } c.globalAlpha = 1;
  c.fillStyle = '#138a4a'; c.fillRect(0, gy + gh, w, h); c.fillStyle = '#0f7a41'; c.fillRect(0, gy + gh + (h - gy - gh) * .45, w, h);
  c.fillStyle = '#ffffff14'; c.fillRect(gx, gy, gw, gh);
  const f = (x, y) => { if (!z) return [x, y]; const dx = x - X, dy = y - Y, q = Math.exp(-(dx * dx + dy * dy) / (2 * (42 * u) ** 2)) * z; return [x + dx * q * .75, y + dy * q * .75 - q * 9 * u]; };
  c.strokeStyle = '#e9e2f5b0'; c.lineWidth = 1.1 * u; const s = 13 * u;
  for (let x = gx; x <= gx + gw + 1; x += s) { c.beginPath(); for (let y = gy; y <= gy + gh; y += 6 * u) c.lineTo(...f(x, y)); c.stroke(); } for (let y = gy; y <= gy + gh; y += s) { c.beginPath(); for (let x = gx; x <= gx + gw; x += 6 * u) c.lineTo(...f(x, y)); c.stroke(); }
  c.strokeStyle = '#fff'; c.lineWidth = 7 * u; c.lineJoin = 'round'; c.beginPath(); c.moveTo(gx, gy + gh); c.lineTo(gx, gy); c.lineTo(gx + gw, gy); c.lineTo(gx + gw, gy + gh); c.stroke();
  // keeper goes the right way about half the time, but never gets there
  const kd = e ? ((e.x < .5) === (e.y < .55) ? -1 : 1) : 0, kp = e ? Math.min(1, t / .5) : 0, kx = w / 2 + kd * kp * 74 * u, ky = gy + gh - 34 * u - Math.sin(kp * 2.2) * 15 * u;
  c.save(); c.translate(kx, ky); c.rotate(kd * kp * 1.15); c.lineCap = 'round'; c.strokeStyle = '#2b0a3d'; c.lineWidth = 9 * u; c.beginPath(); c.moveTo(-6 * u, 12 * u); c.lineTo(-9 * u, 33 * u); c.moveTo(6 * u, 12 * u); c.lineTo(9 * u, 33 * u); c.stroke(); c.strokeStyle = '#ff9f1c'; c.lineWidth = 8 * u; c.beginPath(); c.moveTo(-9 * u, -10 * u); c.lineTo(-21 * u, (-10 - 20 * kp) * u); c.moveTo(9 * u, -10 * u); c.lineTo(21 * u, (-10 - 20 * kp) * u); c.stroke(); c.fillStyle = '#ff9f1c'; c.beginPath(); c.roundRect ? c.roundRect(-12 * u, -17 * u, 24 * u, 32 * u, 6 * u) : c.rect(-12 * u, -17 * u, 24 * u, 32 * u); c.fill(); c.fillStyle = '#e0ac85'; c.beginPath(); c.arc(0, -25 * u, 8 * u, 0, 7); c.fill(); c.restore();
  if (!e) return; const fall = t > hit + .12 ? Math.min(1, (t - hit - .12) / .3) ** 2 : 0, bx = w / 2 + (X - w / 2) * k, y0 = h * 1.04, by = (y0 + (Y - y0) * k - Math.sin(k * Math.PI) * 26 * u) + (gy + gh - 7 * u - Y) * fall, R = (19 - 10.5 * k) * u;
  c.save(); c.translate(bx, by); c.rotate(t * 13); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); c.clip(); c.fillStyle = '#1b0a2e'; for (let i = 0; i < 6; i++) { c.beginPath(); const a = i * 1.2566, d = i < 5 ? R * .92 : 0; for (let j = 0; j < 5; j++) c.lineTo(Math.sin(a) * d + Math.sin(j * 1.2566) * R * .36, -Math.cos(a) * d - Math.cos(j * 1.2566) * R * .36); c.fill(); } c.restore();
}
/* navigation */
const TABS = { home: ['Play', 'M12 3a9 9 0 1 0 .01 0M12 8l4 3-1.5 4.500h-5L8 11z'], ladder: ['Ladder', 'M6 21V3M18 21V3M6 7h12M6 12h12M6 17h12'], quests: ['Quests', 'M7 4h10v5a5 5 0 0 1-10 0zM12 14v4M8 21h8M7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4'], me: ['Manager', 'M12 4a4 4 0 1 0 .01 0M4 21c0-5 4-7 8-7s8 2 8 7'] };
let view = 'home', arg = null, deep = false;
function show(v, a, keepScroll) {
  view = v; arg = a; const tab = v in TABS;
  if (!tab && !deep) { deep = true; try { history.pushState({ n: 1 }, ''); } catch {} }
  $('nav').parentElement.hidden = !tab; app.className = 'w' + (tab ? ' tabbed' : '');
  $('nav').innerHTML = Object.entries(TABS).map(([k, [n, p]]) => `<button data-a="tab" data-v="${k}" ${k === v ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>${n}</button>`).join('');
  app.innerHTML = V[v](a); if (!keepScroll) scrollTo(0, 0);
}
const goHome = () => { stop(); if (deep) { deep = false; try { history.back(); } catch {} } show('home'); };
addEventListener('popstate', () => { if (!deep) return; deep = false; stop(); show('home'); });
let tt; const toast = s => { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 2600); };
const share = t => { if (droid) droid.share(t); else navigator.clipboard?.writeText(t).then(() => toast('Copied. Paste it to a mate.'), () => toast('Press and hold the code to copy it.')); };
const bar = (t, r = '') => `<div class="top"><button class="back" data-a="home">‹ Back</button><b>${t}</b><span style="min-width:64px;text-align:right">${r}</span></div>`;
const ord = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');

/* ladder: eight divisions, a new table every Monday, your best three seasons count */
const DIV = ['Park Pitch', 'Sunday League', 'County League', 'Semi-Pro', 'Third Division', 'Second Division', 'First Division', 'Hall of Fame'];
const BOSS = ['Big Baz', 'Tactics Tina', 'Gaffer Glyn', 'Route One Ron', 'Magic Mo', 'Clipboard Clive', 'Nutmeg Nia', 'Offside Olu', 'Dugout Dai', 'Rabona Rosa', 'Sheepskin Sid', 'False Nine Fi', 'Long Ball Lou', 'Overlap Omar', 'Half-Time Hal', 'Panenka Pat'];
const mine = L => [...L.b].sort((a, b) => b - a).slice(0, 3).reduce((t, x) => t + x, 0);
function boardOf(k, L, frac) {
  const r = rng(L.w * 97 + k.charCodeAt(0) * 13 + L.t), names = shuffle(BOSS, r).slice(0, 11);
  const rows = names.map((n, i) => { const full = (500 + L.t * 185) + (11 - i) * 62 + r() * 90, lag = .7 + r() * .6; return { n, p: Math.round(full * Math.min(1, Math.pow(frac, lag))) }; });
  return [...rows, { n: U.name || 'You', me: 1, p: mine(L) }].sort((a, b) => b.p - a.p || (a.me ? 1 : -1));
}
const weekFrac = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return (DOW() * 24 + h) / 168; };
let news = '';
function ladder(k) {
  let L = lad[k] ||= { t: 0, w: weekNo(), b: [] };
  if (L.w !== weekNo()) {
    if (L.b.length) { const pos = boardOf(k, L, 1).findIndex(x => x.me) + 1, was = L.t; if (pos <= 3) L.t = Math.min(7, L.t + 1); else if (pos > 9) L.t = Math.max(0, L.t - 1); U.top = Math.max(U.top, L.t); news = `${PACKS[k].n}: you finished ${ord(pos)}. ${L.t > was ? `Promoted to ${DIV[L.t]}!` : L.t < was ? `Down to ${DIV[L.t]}.` : `Staying in ${DIV[L.t]}.`}`; }
    L.w = weekNo(); L.b = []; keep();
  }
  return L;
}
const place = k => boardOf(k, ladder(k), weekFrac()).findIndex(x => x.me) + 1;

/* quests */
const QS = [['First whistle', 'Finish a season', 1, () => U.seasons], ['Regular starter', 'Finish 25 seasons', 25, () => U.seasons], ['Silverware', 'Win a title', 1, () => U.titles], ['Trophy room', 'Win 10 titles', 10, () => U.titles], ['Hard to beat', 'Finish a season with three defeats or fewer', 1, () => U.unbeaten], ['Grand tour', 'Play a season in all 17 leagues', 17, () => Object.keys(U.packs).length], ['Scouting network', 'Sign 100 different players', 100, () => Object.keys(U.signed).length], ['Full album', 'Sign 1,000 different players', 1000, () => Object.keys(U.signed).length], ['Goal machine', 'Score 500 goals', 500, () => U.goals], ['Galacticos', 'Draft a team rated 86 or more', 86, () => U.maxr], ['Hat-trick', 'Play three days in a row', 3, () => U.best], ['Ever-present', 'Play 14 days in a row', 14, () => U.best], ['Puzzle fan', 'Finish 15 daily puzzles', 15, () => U.dailies], ['Eagle eye', 'Get a perfect Odd Man Out', 1, () => U.perfect], ['Good feeling', 'Finish 7 Blind XIs', 7, () => U.blinds || 0], ['Bragging rights', 'Win a duel', 1, () => U.dwins], ['Host with the most', 'Finish a party draft', 1, () => U.parties], ['Going up', 'Reach Semi-Pro in any ladder', 3, () => U.top], ['Immortal', 'Reach the Hall of Fame', 7, () => U.top]];

const poolX = (d, m) => packSquads(d.k).map(s => (m ? MGR : STAD)[s.q]).filter(Boolean);
const gamesIn = k => { const n = packSquads(k).length; return n * (n < 13 ? 4 : 2); };
const POSN = { GK: 'Goalkeeper', RB: 'Right-back', LB: 'Left-back', CB: 'Centre-back', DM: 'Defensive midfield', CM: 'Central midfield', AM: 'Attacking midfield', RW: 'Right wing', LW: 'Left wing', ST: 'Striker' };
/* screens */
const V = {
  home() {
    Object.keys(PACKS).forEach(ladder); const n = news; news = '';
    const st = streakNow(), left = 3 - ['sheet', 'odd', 'blind'].filter(x => daily[x] != null).length;
    const res = cur && (cur.mode !== 'blind' || cur.day === dayNo());
    const dl = (k, t, s) => `<button data-a="daily" data-v="${k}" class="${daily[k] != null ? 'done' : ''}">${t}<small>${daily[k] != null ? s(daily[k]) : 'Play'}</small></button>`;
    return `<div class="hero">${net}<div class="in"><div class="top" style="padding:4px 0"><b>${st ? `${st}-day streak` : 'Play today to start a streak'}</b></div><h1>Netbuster</h1><p>This season's players. Your XI. Win the league.</p>${res ? `<button class="go" data-a="resume">Carry on your draft</button>` : `<button class="go" data-a="pack" data-v="${(PACKS[U.lastPack] ? U.lastPack : 'A')}">Play</button>`}</div></div>
    ${n ? `<p class="pad" style="background:var(--go);color:var(--dark);font-weight:750">${n}</p>` : ''}
    <div class="sec"><h2>Today's puzzles</h2><span class="dim">${left ? left + ' to go' : 'All done'}</span></div><div class="trio">${dl('sheet', 'Team Sheet', x => x + ' out of 6')}${dl('odd', 'Odd Man Out', x => x + ' out of 8')}${dl('blind', 'Blind XI', x => x + ' pts')}</div>
    <div class="sec"><h2>Choose a league</h2></div>${Object.entries(PACKS).map(([k, p]) => `<button class="pack" data-a="pack" data-v="${k}"><span class="fan">${[...packSquads(k)].sort((a, b) => b.t - a.t).slice(0, 3).map(s => kit(s.kit)).join('')}</span><span><b>${p.n}</b><span class="dim">${k === 'Z' ? p.s : `${p.s}, ${packSquads(k).length} clubs`}</span></span><span class="num rank">${lad[k].b.length ? ord(place(k)) : 'New'}</span></button>`).join('')}
    <div class="sec"><h2>Play your mates</h2></div><div class="pad gap" style="padding-top:0"><button class="go two" data-a="duels">Duel a friend</button><button class="go two" data-a="party">Party draft on one phone</button></div>`;
  },
  form(k) {
    const L = ladder(k); return bar(PACKS[k].n) + `<div class="pad gap"><h1>Pick your shape</h1><p class="dim">${packSquads(k).length} clubs with their 2026/27 squads. You're in ${DIV[L.t]}.</p><div class="forms num">${Object.keys(FORMS).map(f => `<button data-a="form" data-v="${f}">${f}</button>`).join('')}</div><p class="dim">Each spin gives you one club and two of its players. Pick one. Then spin for a manager and a stadium. You have 11 re-spins.</p></div>`;
  },
  draft(o = {}) {
    const d = cur, left = d.xi.filter(x => x == null).length, hide = d.mode === 'blind', who = d.mode === 'party' ? esc(d.who[d.t]) : '';
    const title = d.mode === 'party' ? who : { season: PACKS[d.k].n, duel: 'Duel', blind: 'Blind XI' }[d.mode];
    let h = bar(title, `<span class="num">${11 - left}/11</span>`) + pitch(d, { hide, fresh: o.fresh });
    if (d.q == null) return h + `<div class="reel" id="reel"><div id="strip">${packSquads(d.k).slice(0, 3).map(s => scarf(s)).join('')}</div></div><div class="pad" style="padding-top:0"><button class="go" data-a="spin">${d.mode === 'party' && o.pass ? `Pass to ${who}, then spin` : 'Spin'}</button></div>`;
    const s = SQ[d.q];
    return h + `<div class="club">${ground(d.q)}<div>${kit(s.kit)}<span><b>${esc(s.n)}</b>${esc(STAD[d.q].n)}</span></div></div><div class="pair">${d.two.map(i => PL[i]).map(p => `<button data-a="pick" data-i="${p.i}"><small>${POSN[p.pos[0]]}</small><b>${esc(p.n)}</b><span class="num">${hide ? '?' : p.r}</span></button>`).join('')}</div>${d.rr ? `<div class="pad" style="padding-top:0"><button class="go two2" data-a="respin">Re-spin (${d.rr} left)</button></div>` : ''}`;
  },
  extra() {
    const d = cur, m = d.mgr == null || !d.mok, c = m ? MGR[d.mgr] : STAD[d.std], has = m ? d.mgr != null : d.std != null, L = poolX(d, m);
    let h = bar(m ? 'Your manager' : 'Your stadium', `<span class="num">${m ? 12 : 13}/13</span>`) + (has && !m ? '' : pitch(d));
    if (!has) return h + `<div class="reel" id="reel"><div id="strip">${L.slice(0, 3).map(tagS).join('')}</div></div><div class="pad" style="padding-top:0"><button class="go" data-a="xspin">Spin for a ${m ? 'manager' : 'stadium'}</button></div>`;
    h += m ? `<div class="pad gap"><h1>${c.n}</h1><p class="dim">Manager of ${esc(SQ[c.q].n)} this season</p></div><div class="three">${['Attack', 'Midfield', 'Defence'].map((n, i) => `<div><b class="num">+${c.b[i]}</b><span class="dim">${n}</span></div>`).join('')}</div>` : ground(c.q, 1) + `<div class="pad gap" style="padding-bottom:0"><h1>${esc(c.n)}</h1><p class="dim">${esc(SQ[c.q].n)}${SQ[c.q].n.includes(c.c) ? '' : ', ' + esc(c.c)}. Holds ${c.cap.toLocaleString('en-GB')}. Home boost ${c.h} out of 5.</p></div>`;
    return h + `<div class="pad gap"><button class="go" data-a="xkeep">${m ? 'Give them the job' : 'Make it home'}</button>${d.rr ? `<button class="go two" data-a="xagain">Re-spin (${d.rr})</button>` : ''}</div>`;
  },
  ready() { const d = cur; return bar('Your XI') + pitch(d) + `<div class="pad gap"><div class="row"><h1>Rated ${avg(d).toFixed(1)}</h1></div><p class="dim">${MGR[d.mgr].n} is in charge and you play at ${STAD[d.std].n}. ${gamesIn(d.k)} games to come.</p><button class="go" data-a="kick">Kick off the season</button></div>`; },
  season(z) {
    const g = z.r.games, i = z.i, m = g[i], s = SQ[m.q], w = g.slice(0, i), c = f => w.filter(f).length, me = [esc(U.name || 'Your XI'), MINE], op = [esc(s.n), s.kit], [L, R] = m.h ? [me, op] : [op, me];
    return `<div class="top"><b>Game ${i + 1} of ${g.length}</b><span><button data-a="fast">${z.fast ? 'Normal speed' : 'Speed up'}</button><button data-a="skip" style="margin-left:18px">Skip</button></span></div><div class="prog"><i style="width:${i / g.length * 100}%"></i></div>
    <div class="score"><div class="vs"><div>${kit(L[1])}${L[0]}</div><div><div class="num big" id="sc">0–0</div><span class="dim" id="min">1′</span></div><div>${kit(R[1])}${R[0]}</div></div></div><div class="goalbox"><canvas id="cv" width="800" height="420" role="img" aria-label="Goals from this match"></canvas><div id="call" hidden></div></div>
    <div class="three"><div><b class="num">${i ? ord(g[i - 1].pos) : '–'}</b><span class="dim">In the table</span></div><div><b class="num">${c(x => x.s[0] > x.s[1])}-${c(x => x.s[0] === x.s[1])}-${c(x => x.s[0] < x.s[1])}</b><span class="dim">Won, drew, lost</span></div><div><b class="num">${w.reduce((t, x) => t + x.s[0], 0)}</b><span class="dim">Goals</span></div></div>${w.slice(-5).reverse().map(resRow).join('')}`;
  },
  end(z) {
    const r = z.r, m = r.me, champ = r.pos === 1;
    return `<div class="hero">${champ ? net : ''}<div class="in"><h1 style="${champ ? '' : 'margin-top:44px;'}font-size:clamp(38px,11.500vw,60px)">${champ ? (m.l ? 'Champions' : 'Unbeaten!') : ord(r.pos) + ' place'}</h1><p>${m.w} won, ${m.d} drawn, ${m.l} lost. ${m.gf} scored, ${m.ga} let in.</p><div class="gap"><button class="go" data-a="pack" data-v="${z.d.k}">Play again</button><button class="go two" data-a="sharexi">Share your season</button></div></div></div>
    <div class="three"><div><b class="num">+${r.pts}</b><span class="dim">Ladder points</span></div><div><b class="num">${r.top ? r.top[1] : 0}</b><span class="dim">${r.top ? esc(PL[r.top[0]].s) + ' goals' : 'Goals'}</span></div><div><b class="num">${avg(z.d).toFixed(1)}</b><span class="dim">Team rating</span></div></div>
    <p class="pad dim" style="padding-top:0">${z.counts ? `That's one of your best three this week. You're ${ord(place(z.d.k))} in ${DIV[lad[z.d.k].t]}.` : `Your best three seasons this week already beat this one. You're ${ord(place(z.d.k))} in ${DIV[lad[z.d.k].t]}.`}</p>${pitch(z.d)}
    <div class="sec"><h2>Final table</h2></div><table><thead><tr><th></th><th class="n">Team</th><th>GD</th><th>Pts</th></tr></thead><tbody>${r.table.map((t, i) => `<tr class="${t.q === 'me' ? 'me' : ''}"><td>${i + 1}</td><td class="n">${t.q === 'me' ? esc(U.name || 'Your XI') : SQ[t.q].n}</td><td>${t.gf - t.ga > 0 ? '+' : ''}${t.gf - t.ga}</td><td><b>${t.p}</b></td></tr>`).join('')}</tbody></table><div class="pad"><button class="go two" data-a="home">Back to the start</button></div>`;
  },
  ladder(k) {
    k = k || (PACKS[U.lastPack] ? U.lastPack : 'A'); const L = ladder(k), b = boardOf(k, L, weekFrac()), left = 7 - DOW();
    return `<div class="pad gap"><h1>${DIV[L.t]}</h1><p class="dim">Top three go up${L.t ? ', bottom three go down' : ''}. ${left === 1 ? 'Ends tonight.' : left + ' days left.'} Your best three seasons count.</p><div><label for="lad">League</label><select id="lad">${Object.entries(PACKS).map(([x, p]) => `<option value="${x}" ${x === k ? 'selected' : ''}>${p.n}</option>`).join('')}</select></div></div><table><thead><tr><th></th><th class="n">Manager</th><th>Points</th></tr></thead><tbody>${b.map((x, i) => `<tr class="${x.me ? 'me' : ''} ${i === 3 || (i === 9 && L.t) ? 'cut' : ''}"><td>${i + 1}</td><td class="n">${esc(x.n)}</td><td class="num">${x.p}</td></tr>`).join('')}</tbody></table><p class="pad dim">The other managers are run by the game.</p><div class="pad" style="padding-top:0"><button class="go" data-a="pack" data-v="${k}">Play ${PACKS[k].n}</button></div>`;
  },
  quests() { const L = QS.map(([n, d, g, f]) => ({ n, d, g, v: Math.min(g, Math.floor(f())) })), c = L.filter(x => x.v >= x.g).length; return `<div class="pad gap"><h1>${c} of ${L.length} quests done</h1></div>` + L.sort((a, b) => (a.v >= a.g) - (b.v >= b.g)).map(x => `<div class="q ${x.v >= x.g ? 'done' : ''}"><div><span>${x.d}</span><span class="num">${x.v}/${x.g}</span></div><p class="dim">${x.n}</p><div class="bar"><i style="width:${x.v / x.g * 100}%"></i></div></div>`).join(''); },
  me() { const s = [['Seasons', U.seasons], ['Titles', U.titles], ['Goals', U.goals], ['Best streak', U.best], ['Players signed', Object.keys(U.signed).length], ['Duels won', U.dwins]]; return `<div class="pad gap"><h1>${esc(U.name || 'Your manager')}</h1><div><label for="name">Manager name</label><input id="name" maxlength="12" autocomplete="off" value="${esc(U.name)}"></div></div>${[0, 3].map(i => `<div class="three">${s.slice(i, i + 3).map(([n, v]) => `<div><b class="num">${v}</b><span class="dim">${n}</span></div>`).join('')}</div>`).join('')}<p class="pad dim">Netbuster works offline and collects nothing. Your progress lives on this phone only. Squads are from autumn 2026 and player ratings are our own opinion. Stadium pictures are drawings, not photos. This is an independent game with no link to any player, club, league or federation.</p>`; },
  duels() {
    return bar('Duel a friend') + `<div class="pad gap"><h1>Same spins, two managers</h1><p class="dim">Draft a team and send the code. Your friend drafts from the same run of teams, then you meet over two legs.</p><button class="go" data-a="newduel">Start a duel</button><div><label for="code">Got a code? Paste it here</label><input id="code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Duel code"></div><button class="go two" data-a="usecode">Play this code</button></div>${duels.length ? `<div class="sec"><h2>Your duels</h2></div>${duels.slice(0, 15).map((x, i) => `<button class="res" style="width:100%" data-a="seeduel" data-i="${i}"><i class="${x.w == null ? '' : x.w ? 'W' : 'L'}">${x.w == null ? '…' : x.w ? 'W' : 'L'}</i><span>${x.w == null ? 'Waiting for a reply' : 'Against ' + esc(x.o)}</span><b class="num">${x.a || 'Send code'}</b></button>`).join('')}` : ''}`;
  },
  sent(x) { return bar('Duel') + pitch(x.d) + `<div class="pad gap"><h1>Send this to your friend</h1><div class="code" id="mycode">${x.code}</div><button class="go" data-a="sharecode">Send code</button><p class="dim">When they've played, they send you a code back. Paste it in Duel a friend to see the result.</p></div>`; },
  tie(z) {
    const t = z.t, side = (n, d, k) => `<div>${kit(k)}${esc(n)}<br><span class="dim">Rated ${avg(d).toFixed(1)}</span></div>`;
    return bar('Duel') + `<div class="score"><h1 style="margin-bottom:12px">${t.win ? 'You win' : esc(z.on) + ' wins'}</h1><div class="vs">${side(U.name || 'You', z.a, MINE)}<div class="num big" style="font-size:64px">${t.agg.join('–')}</div>${side(z.on, z.b, ['#a9dcf5', '#2b0a3d', ''])}</div><p class="dim" style="margin-top:12px">First leg ${t.l1.join('–')}, second leg ${t.l2.join('–')}${t.pens ? `, penalties ${t.pens.join('–')}` : ''}</p></div><div class="pad gap"><button class="go" data-a="sharecode">Send the result back</button><div class="code" id="mycode">${z.code}</div></div><div class="sec"><h2>${esc(z.on)}'s team</h2></div>${pitch(z.b)}<div class="sec"><h2>Your team</h2></div>${pitch(z.a)}`;
  },
  party() { return bar('Party draft') + `<div class="pad gap"><h1>Who's playing?</h1><p class="dim">Two to four managers take turns to spin and pick on this phone. Then everyone plays everyone.</p>${[1, 2, 3, 4].map(i => `<div><label for="p${i}">Manager ${i}${i > 2 ? ' (optional)' : ''}</label><input id="p${i}" maxlength="12" autocomplete="off" value="${i === 1 ? esc(U.name) : ''}"></div>`).join('')}<div><label for="plg">League</label><select id="plg">${Object.entries(PACKS).map(([k, p]) => `<option value="${k}">${p.n}</option>`).join('')}</select></div><button class="go" data-a="goparty">Start the draft</button></div>`; },
  partyend(z) { return bar('Party result') + `<div class="hero" style="padding-top:26px"><div class="in"><h1 style="margin:0 0 8px;font-size:44px">${esc(z.rows[0].n)} wins</h1></div></div><table><thead><tr><th></th><th class="n">Manager</th><th>Rating</th><th>GD</th><th>Pts</th></tr></thead><tbody>${z.rows.map((r, i) => `<tr class="${i ? '' : 'me'}"><td>${i + 1}</td><td class="n">${esc(r.n)}</td><td>${r.a.toFixed(1)}</td><td>${r.gd}</td><td><b>${r.p}</b></td></tr>`).join('')}</tbody></table><div class="sec"><h2>Results</h2></div>${z.gs.map(g => `<div class="res" style="grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)"><span style="text-align:right">${esc(g[0])}</span><b class="num">${g[1].join('–')}</b><span>${esc(g[2])}</span></div>`).join('')}<div class="pad"><button class="go" data-a="party">Play again</button></div>`; },
  /* puzzles */
  sheet() {
    const z = puz(), s = SQ[z.q], n = z.done ? 6 : z.n;
    return bar('Team Sheet') + `<div class="pad"><h1>${z.done ? (z.won ? `Got it in ${z.n}` : 'Not today') : 'Whose team sheet is this?'}</h1><p class="dim" style="margin-top:6px">${z.done ? `It was ${s.n}.` : `${7 - z.n} points if you get it now. A wrong guess shows another name.`}</p></div>${z.cl.slice(0, 6).map((p, i) => `<div class="clue">${i < n ? esc(PL[p].n) : '<span class="dim">Hidden</span>'}<small>${i < n ? PL[p].pos[0] : ''}</small></div>`).join('')}<div class="pad gap" style="gap:10px">${z.op.map(q => `<button class="opt ${z.done && q === z.q ? 'ok' : z.g.includes(q) ? 'no' : ''}" data-a="guess" data-i="${q}" ${z.done || z.g.includes(q) ? 'disabled' : ''}>${SQ[q].n}</button>`).join('')}${z.done ? again('Team Sheet', daily.sheet + ' out of 6') : ''}</div>`;
  },
  odd() {
    const z = oddZ();
    if (z.done) return bar('Odd Man Out') + `<div class="pad gap"><h1>${z.score} out of 8</h1><p class="dim">${z.score === 8 ? 'Perfect. You know your football.' : 'A new set lands tomorrow.'}</p>${again('Odd Man Out', z.score + ' out of 8')}</div>`;
    const r = z.rs[z.i]; return bar('Odd Man Out', `<span class="num">${z.i + 1}/8</span>`) + scarf(SQ[r.q]) + `<div class="pad gap"><h1>Who doesn't play for this club?</h1>${r.o.map(p => `<button class="opt ${z.pick != null ? (p === r.x ? 'ok' : p === z.pick ? 'no' : '') : ''}" data-a="oddpick" data-i="${p}" ${z.pick != null ? 'disabled' : ''}>${esc(PL[p].n)}${z.pick != null && p === r.x ? `, ${SQ[PL[p].q].n}` : ''}</button>`).join('')}${z.pick != null ? `<button class="go" data-a="oddnext">${z.i === 7 ? 'See your score' : 'Next'}</button>` : ''}<p class="dim">${z.score} right so far</p></div>`;
  },
  blindend(d) { d = d || daily.bd; return bar('Blind XI') + pitch(d) + `<div class="pad gap"><h1>${daily.blind} points</h1><p class="dim">That's your eleven ratings added up, an average of ${avg(d).toFixed(1)}. Everyone gets the same teams today.</p>${again('Blind XI', daily.blind + ' points')}</div>`; }
};
const resRow = m => { const w = m.s[0] > m.s[1] ? 'W' : m.s[0] < m.s[1] ? 'L' : 'D'; return `<div class="res"><i class="${w}">${w}</i><span>${SQ[m.q].n} (${m.h ? 'H' : 'A'})</span><b class="num">${m.s.join('–')}</b></div>`; };
const again = (n, s) => `<button class="go" data-a="sharepuz" data-v="${n}: ${s}">Share your score</button><button class="go two" data-a="home">Back to the start</button>`;

/* daily puzzles: built from the date, so everyone gets the same ones */
const FAME = SQ.filter(s => /^[ACEGI]|^Q/.test(s.k)).map(s => s.q); // puzzle clubs: the five biggest top divisions
function puz() {
  if (daily.ps) return daily.ps; const r = rng(dayNo() * 7919 + 1), q = FAME[Math.floor(r() * FAME.length)], s = SQ[q];
  const cl = [...s.ps].sort((a, b) => a.r + r() * 5 - b.r - r() * 5).slice(0, 3).concat([...s.ps].sort((a, b) => b.r - a.r).slice(0, 5).sort((a, b) => a.r - b.r)).map(p => p.i);
  const six = [...new Set(cl)].slice(0, 5), star = [...s.ps].sort((a, b) => b.r - a.r)[0].i; const c6 = [...six.filter(x => x !== star), ...s.ps.map(p => p.i).filter(x => !six.includes(x) && x !== star)].slice(0, 5).concat(star);
  return daily.ps = { q, cl: c6, op: shuffle([q, ...shuffle(packSquads(s.k[0]).map(x => x.q).filter(x => x !== q), r).slice(0, 7)], r), n: 1, g: [], done: false };
}
function oddZ() {
  if (daily.os) return daily.os; const r = rng(dayNo() * 6151 + 2), qs = shuffle(FAME, r).slice(0, 8);
  const rs = qs.map(q => { const s = SQ[q], o = shuffle([...s.ps].sort((a, b) => b.r - a.r).slice(0, 14), r).slice(0, 3), names = s.ps.map(p => p.n), far = packSquads(s.k[0]).filter(t => t !== s), pool = far.flatMap(t => t.ps).filter(p => !names.includes(p.n)); const x = pool[Math.floor(r() * pool.length)].i; return { q, x, o: shuffle([...o.map(p => p.i), x], r) }; });
  return daily.os = { rs, i: 0, score: 0, pick: null, done: false };
}

/* duel codes: version, pack, shape, seed, eleven players, check letter, name */
const b36 = (n, l) => n.toString(36).padStart(l, '0'), chk = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 46656; return b36(h, 3); };
const clean = s => (s || '').normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').trim().slice(0, 12);
const encode = d => { const s = '2' + d.k + Object.keys(FORMS).indexOf(d.form) + b36(d.seed, 5) + d.xi.map(i => b36(i, 3)).join('') + b36(d.mgr, 2) + b36(d.std, 2); return `NB-${s}${chk(s)}-${clean(U.name).replace(/ /g, '_') || 'Mate'}`; };
function decode(t) {
  const m = String(t).match(/NB-(2([A-Z])([0-3])([0-9a-z]{5})([0-9a-z]{33})([0-9a-z]{2})([0-9a-z]{2}))([0-9a-z]{3})(?:-(\w{1,12}))?/); if (!m || chk(m[1]) !== m[8] || !PACKS[m[2]]) return null;
  const mgr = parseInt(m[6], 36), std = parseInt(m[7], 36); if (!MGR[mgr] || !STAD[std]) return null;
  const form = Object.keys(FORMS)[+m[3]], xi = m[5].match(/.../g).map(x => parseInt(x, 36));
  if (new Set(xi).size < 11 || xi.some((i, n) => !PL[i] || !SQ[PL[i].q].k.includes(m[2]) || !fits(PL[i], FORMS[form][n]))) return null;
  return { k: m[2], form, seed: parseInt(m[4], 36), xi, mgr, std, name: (m[9] || 'Mate').replace(/_/g, ' '), raw: m[0] };
}
// both phones put the two teams in the same order before the tie, so the score always agrees
function settle(d, o) {
  const a = [d.xi, d.mgr, d.std].join(), b = [o.xi, o.mgr, o.std].join(), first = a <= b; let h = d.seed; for (const c of first ? a + b : b + a) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
  const t = first ? tie(d, o, h) : tie(o, d, h); if (first) return t; const f = x => x && [...x].reverse(); return { l1: f(t.l1), l2: f(t.l2), agg: f(t.agg), pens: f(t.pens), win: !t.win };
}
function finishDuel(d, o, rec) {
  const t = settle(d, o), code = encode(d); rec = rec || duels.find(x => x.d.seed === d.seed); if (!rec) duels.unshift(rec = { d, code });
  if (rec.w == null) { U.duels++; if (t.win) U.dwins++; } Object.assign(rec, { w: t.win, o: o.name, od: o, a: t.agg.join('–') }); duels = duels.slice(0, 30); played();
  show('tie', { t, a: d, b: o, on: o.name, code });
}

/* play */
let run = 0, timer = null; const stop = () => { run++; clearTimeout(timer); timer = null; };
const start = d => { cur = d; save('cur', cur); show('draft', { pass: d.mode === 'party' }); };
const strip = d => ({ mode: d.mode, k: d.k, form: d.form, seed: d.seed, xi: d.xi, mgr: d.mgr, std: d.std });
function spin(again) {
  const d = cur; if (d.q != null && !again) return; if (again) { d.rr--; d.q = null; app.innerHTML = V.draft(); } const q = draw(d);
  const all = shuffle(packSquads(d.k), Math.random), run = Array.from({ length: 19 }, (_, i) => all[i % all.length]); run[17] = SQ[q];
  d.q = q; d.two = offer(d, q); save('cur', d); const st = $('strip'), btn = app.querySelector('[data-a=spin]'); btn.disabled = true; st.innerHTML = run.map(s => scarf(s)).join('');
  if (calm) return show('draft', {});
  roll();
  timer = setTimeout(() => { if (view === 'draft') show('draft', {}); }, 1720);
}
function put(i, slot) {
  const d = cur; d.xi[slot] = i; d.q = null; let full = !d.xi.includes(null);
  if (d.mode === 'party') { d.all[d.t] = { xi: d.xi, used: d.used }; if (full && d.t === d.who.length - 1) return endParty(); d.t = (d.t + 1) % d.who.length; const n = d.all[d.t]; save('cur', d); app.innerHTML = V.draft({ fresh: slot }); d.xi = n.xi; d.used = n.used; save('cur', d); app.querySelector('[data-a=spin]')?.setAttribute('disabled', ''); timer = setTimeout(() => view === 'draft' && show('draft', { pass: 1 }), calm ? 0 : 900); return; }
  save('cur', d); if (!full) return show('draft', { fresh: slot });
  if (d.mode === 'season' || d.mode === 'duel') return show('extra');
  cur = null; save('cur', null);
  if (d.mode === 'blind') { daily.blind = d.xi.reduce((t, x) => t + PL[x].r, 0); daily.bd = strip(d); U.dailies++; U.blinds = (U.blinds || 0) + 1; U.blind = Math.max(U.blind, daily.blind); played(); return show('blindend'); }
}
function xspin(redo) {
  const d = cur, m = d.mgr == null || !d.mok, L = poolX(d, m), k = m ? 'mgr' : 'std'; if (redo) { d.rr--; d[k] = null; app.innerHTML = V.extra(); }
  let x; do x = L[Math.floor(rand(d.seed, 900 + d.c++) * L.length)]; while (x.q === d.was && L.length > 1); d.was = x.q; d[k] = x.q; save('cur', d);
  if (calm) return show('extra'); const run = Array.from({ length: 19 }, () => L[Math.floor(Math.random() * L.length)]); run[17] = x;
  app.querySelector('[data-a=xspin]').disabled = true; $('strip').innerHTML = run.map(tagS).join(''); roll();
  timer = setTimeout(() => { if (view === 'extra') show('extra'); }, 1720);
}
const roll = () => $('strip').animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-(17 * 56 - 64)}px)` }], { duration: 1500, easing: 'cubic-bezier(.12,.72,.18,1)', fill: 'forwards' });
function xkeep() {
  const d = cur; if (!d.mok) { d.mok = 1; d.was = null; save('cur', d); return show('extra'); } d.sok = 1; save('cur', d);
  if (d.mode === 'season') return show('ready'); cur = null; save('cur', null);
  if (d.o) return finishDuel(strip(d), d.o);
  const rec = { d: strip(d), code: encode(d) }; duels.unshift(rec); keep(); show('sent', rec);
}
function kick() {
  const d = strip(cur), r = season(d, newSeed()), L = ladder(d.k); cur = null; save('cur', null);
  L.b.push(r.pts); L.b.sort((a, b) => b - a); L.b.length = Math.min(3, L.b.length); const counts = L.b.includes(r.pts);
  U.seasons++; U.titles += r.pos === 1; U.unbeaten += r.me.l <= 3; U.goals += r.me.gf; U.packs[d.k] = 1; U.lastPack = d.k; U.maxr = Math.max(U.maxr, avg(d)); d.xi.forEach(i => U.signed[PL[i].n] = 1); played();
  last = { r, d, counts, i: 0, fast: false }; if (calm) return show('end', last); game();
}
// one match: the clock runs, each goal is played out, then on to the next
function game() {
  show('season', last, last.i > 0); const m = last.r.games[last.i], cv = $('cv'), kits = [MINE, SQ[m.q].kit], sc = [0, 0], id = ++run; let n = 0, clock = 0, t0 = performance.now(), goal = null, gt = 0; shot(cv, null, 0, kits);
  const tick = now => {
    if (view !== 'season' || id !== run) return; const dt = Math.min(.05, (now - t0) / 1000) * (last.fast ? 3.4 : 1); t0 = now;
    if (goal) {
      gt += dt; shot(cv, goal, gt, kits);
      if (gt > .42 && !goal.said) { goal.said = 1; sc[goal.me ? 0 : 1]++; $('sc').textContent = (m.h ? sc : [...sc].reverse()).join('–'); const c = $('call'); c.hidden = false; c.className = goal.me ? 'us' : 'them'; c.textContent = `${goal.me ? 'GOAL! ' : ''}${PL[goal.p].s} ${goal.m}′`; }
      if (gt > 1.15) { goal = null; $('call').hidden = true; shot(cv, null, 0, kits); }
    } else {
      clock += dt * 115; const e = m.ev[n]; if (e && clock >= e.m) { clock = e.m; n++; goal = { ...e }; gt = 0; }
      $('min').textContent = clock > 90 ? (clock > 96 ? 'Full-time' : '90+′') : Math.max(1, Math.floor(clock)) + '′';
      if (clock > 150) { if (++last.i >= last.r.games.length) { last.i--; return show('end', last); } return game(); }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
let last = null;
function endParty() {
  const d = cur, T = d.who.map((n, i) => ({ n, d: { form: d.form, xi: d.all[i].xi }, p: 0, gd: 0 })), gs = [], r = rng(d.seed + 5); T.forEach(t => t.a = avg(t.d));
  T.forEach((a, i) => T.slice(i + 1).forEach(b => { const s = play(power(a.d), power(b.d), r, true); gs.push([a.n, s, b.n]); a.gd += s[0] - s[1]; b.gd += s[1] - s[0]; if (s[0] > s[1]) a.p += 3; else if (s[0] < s[1]) b.p += 3; else { a.p++; b.p++; } }));
  cur = null; save('cur', null); U.parties++; played(); show('partyend', { rows: T.sort((a, b) => b.p - a.p || b.gd - a.gd || b.a - a.a), gs });
}
const A = {
  tab: d => show(d.v), home: goHome, duels: () => show('duels'), party: () => show('party'),
  resume: () => cur.xi.includes(null) ? show('draft', { pass: cur.mode === 'party' }) : show(cur.sok ? 'ready' : 'extra'),
  pack: d => { U.lastPack = d.v; save('user', U); show('form', d.v); },
  form: d => start(newDraft({ mode: 'season', k: arg, form: d.v, seed: newSeed(), rr: 11, mgr: null, std: null })),
  xspin: () => xspin(), xagain: () => xspin(true), xkeep, spin: () => spin(), respin: () => spin(true), kick,
  pick: d => { const p = PL[+d.i], o = openSlots(cur, p), f = FORMS[cur.form]; put(p.i, o.find(i => f[i] === p.pos[0]) ?? o[0]); },
  fast: () => { last.fast = !last.fast; app.querySelector('[data-a=fast]').textContent = last.fast ? 'Normal speed' : 'Speed up'; }, skip: () => { run++; stop(); show('end', last); },
  daily: d => { if (d.v === 'blind') { if (daily.blind != null) return show('blindend'); if (cur?.mode === 'blind' && cur.day === dayNo()) return show('draft'); if (cur) toast('This replaces the draft you had open.'); const r = rng(dayNo() * 4127 + 3); start(newDraft({ mode: 'blind', day: dayNo(), k: 'ZACEGI'[Math.floor(r() * 6)], form: '4-3-3', seed: Math.floor(r() * 1e7) })); } else show(d.v); },
  guess: d => { const z = puz(), q = +d.i; z.g.push(q); if (q === z.q || z.n === 6) { z.done = true; z.won = q === z.q; daily.sheet = z.won ? 7 - z.n : 0; U.dailies++; played(); } else z.n++; keep(); show('sheet', null, true); },
  oddpick: d => { const z = oddZ(); z.pick = +d.i; if (z.pick === z.rs[z.i].x) z.score++; keep(); show('odd', null, true); },
  oddnext: () => { const z = oddZ(); z.pick = null; if (z.i === 7) { z.done = true; daily.odd = z.score; U.dailies++; U.perfect += z.score === 8; played(); } else z.i++; keep(); show('odd'); },
  newduel: () => { const r = Math.random; start(newDraft({ mode: 'duel', k: 'ZACEGIKLMN'[Math.floor(r() * 10)], form: '4-3-3', seed: newSeed(), mgr: null, std: null })); },
  usecode: () => { const o = decode($('code').value); if (!o) return toast("That code doesn't look right. Copy the whole thing and try again."); const rec = duels.find(x => x.d.seed === o.seed); if (rec) return rec.d.xi.join() === o.xi.join() ? toast("That's your own code. Send it to a friend.") : finishDuel(rec.d, o, rec); start(newDraft({ mode: 'duel', k: o.k, form: o.form, seed: o.seed, mgr: null, std: null, o: { form: o.form, xi: o.xi, mgr: o.mgr, std: o.std, name: o.name } })); },
  seeduel: d => { const x = duels[+d.i]; x.w == null ? show('sent', x) : show('tie', { t: settle(x.d, x.od), a: x.d, b: x.od, on: x.o, code: x.code }); },
  sharecode: () => share(`Beat my Netbuster XI. Paste this code in Duel a friend: ${$('mycode').textContent}`),
  sharexi: () => { const r = last.r, m = r.me; share(`Netbuster, ${PACKS[last.d.k].n}: ${r.pos === 1 ? 'champions' : ord(r.pos)}, ${m.w}-${m.d}-${m.l}.\n${last.d.xi.map(i => PL[i].s).join(', ')}`); },
  sharepuz: d => share('Netbuster ' + d.v),
  goparty: d => { const who = [1, 2, 3, 4].map(i => $('p' + i).value.trim()).filter(Boolean); if (who.length < 2) return toast('Add at least two names.'); const all = who.map(() => ({ xi: Array(11).fill(null), used: [] })); start(newDraft({ mode: 'party', k: $('plg').value, form: '4-3-3', seed: newSeed(), who, t: 0, all, xi: all[0].xi, used: all[0].used })); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b.dataset); });
document.addEventListener('input', e => { if (e.target.id === 'name') { U.name = clean(e.target.value); save('user', U); } });
document.addEventListener('change', e => { if (e.target.id === 'lad') show('ladder', e.target.value); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && daily.d !== dayNo()) { daily = { d: dayNo() }; if (view in TABS) show(view); } });
show('home');
}
