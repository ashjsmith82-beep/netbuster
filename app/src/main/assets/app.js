{
const C = window.NB_CONFIG, $ = i => document.getElementById(i), app = $('app'), droid = window.NB;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('nb2.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('nb2.' + k, JSON.stringify(v)); } catch {} };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const dayNo = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const weekNo = () => Math.floor((dayNo() + 3) / 7), DOW = () => (dayNo() + 3) % 7; // Monday = 0
const newSeed = () => Math.floor(Math.random() * 36 ** 5);

/* what's kept on the phone */
const U = Object.assign({ name: '', streak: 0, last: 0, best: 0, seasons: 0, titles: 0, unbeaten: 0, goals: 0, top: 0, signed: {}, packs: {}, dailies: 0, perfect: 0, duels: 0, dwins: 0, parties: 0, maxr: 0, blind: 0, xp: 0, seen: 0 }, load('user', {}));
let lad = load('ladder', {}), daily = load('daily', {}), cur = load('cur', null), duels = load('duels', []), me = load('session', null), pend = load('pend', []);
if (cur && (cur.mode === 'season' && cur.fok === undefined)) cur = null; // drafts from older versions
if (daily.d !== dayNo()) daily = { d: dayNo() };
const keep = () => { save('user', U); save('ladder', lad); save('daily', daily); save('duels', duels); };
const played = () => { const d = dayNo(); if (U.last !== d) { U.streak = U.last === d - 1 ? U.streak + 1 : 1; U.last = d; U.days = [...(U.days || []).filter(x => x > d - 14), d]; U.best = Math.max(U.best, U.streak); } keep(); };
const streakNow = () => U.last >= dayNo() - 1 ? U.streak : 0;

const POSN = { GK: 'Goalkeeper', RB: 'Right-back', LB: 'Left-back', CB: 'Centre-back', DM: 'Defensive midfield', CM: 'Central midfield', AM: 'Attacking midfield', RW: 'Right wing', LW: 'Left wing', ST: 'Striker', RWB: 'Right wing-back', LWB: 'Left wing-back' };
/* sound: made on the phone, no files */
let ac = null;
const snd = (kind) => {
  if (U.mute) return; try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
    const tone = (f, at, len, v, type = 'sine') => { const o = ac.createOscillator(), k = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); k.gain.setValueAtTime(0, t + at); k.gain.linearRampToValueAtTime(v, t + at + .008); k.gain.exponentialRampToValueAtTime(.0008, t + at + len); o.connect(k); k.connect(g); o.start(t + at); o.stop(t + at + len + .02); };
    const noise = (len, f, v, up) => { const n = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const b = ac.createBufferSource(), q = ac.createBiquadFilter(), k = ac.createGain(); b.buffer = n; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .7; k.gain.setValueAtTime(.0008, t); k.gain.linearRampToValueAtTime(v, t + up); k.gain.exponentialRampToValueAtTime(.0008, t + len); b.connect(q); q.connect(k); k.connect(g); b.start(t); };
    ({ tick: () => tone(1500, 0, .03, .05, 'square'), land: () => { tone(520, 0, .12, .16); tone(780, .08, .2, .16); }, place: () => tone(300, 0, .09, .22, 'triangle'), kick: () => tone(120, 0, .11, .35), goal: () => { noise(1.7, 900, .32, .12); }, against: () => noise(.7, 380, .1, .1), whistle: () => { tone(2350, 0, .16, .1, 'square'); tone(2500, .2, .36, .1, 'square'); }, win: () => { noise(2.6, 950, .34, .3); [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .13, .5, .14, 'triangle')); }, ok: () => { tone(660, 0, .1, .14); tone(990, .09, .18, .14); }, no: () => tone(190, 0, .22, .16, 'sawtooth') })[kind]?.();
  } catch {}
};
const buzz = n => { try { navigator.vibrate?.(n); } catch {} };
/* drawings */
let kn = 0;
function kit(k) {
  const [a, b, p] = k, id = 'k' + ++kn, B = 'M8 3 2 7l3 7 4-2v17h14V12l4 2 3-7-6-4-4 2h-8z';
  const pat = { s: `<path d="M12 0v32M20 0v32" stroke="${b}" stroke-width="3.6"/>`, h: `<path d="M0 13h32M0 21h32M0 29h32" stroke="${b}" stroke-width="3.6"/>`, v: `<path d="M16 0h16v32H16z" fill="${b}"/>`, l: `<path d="M0 0h9v16H0zM23 0h9v16h-9z" fill="${b}"/>` }[p] || '';
  return `<svg class="kit" viewBox="0 0 32 32" aria-hidden="true"><clipPath id="${id}"><path d="${B}"/></clipPath><g clip-path="url(#${id})"><path fill="${a}" d="M0 0h32v32H0z"/>${pat}<path d="M11 3q5 6 10 0" fill="none" stroke="${b}" stroke-width="2.6"/></g><path d="${B}" fill="none" stroke="#2b0a3d" stroke-width="1.3" stroke-linejoin="round"/></svg>`;
}
let MINE = U.kit || ['#19f59a', '#2b0a3d', 'l'];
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
const pitch = (d, o = {}) => `<div class="pitch">${LINES}${d.xi.map((x, i) => { const [l, t] = SPOTS[d.form][i], p = x != null && PL[x], f = FORMS[d.form][i], can = o.can?.includes(i), at = `style="left:${l}%;top:${t}%"`; return p ? `<div class="slot ${o.fresh === i ? 'new' : ''}" ${at}>${kit(SQ[p.q].kit)}<span>${esc(p.s)}</span><i>${o.hide ? '?' : eff(x, f)}</i></div>` : `<button class="slot ${can ? 'can' : ''}" ${at} ${can ? `data-a="place" data-i="${i}"` : 'disabled'} aria-label="${POSN[f] || f}${can ? ', place here' : ''}"><span class="o">${f}</span>${can && !o.hide ? `<i>${eff(o.sel, f)}</i>` : ''}</button>`; }).join('')}</div>`;

const tagS = x => `<div class="strip" style="--a:${SQ[x.q].kit[0]};--b:${SQ[x.q].kit[1]}">${kit(SQ[x.q].kit)}<b>${esc(x.n)}</b></div>`;
/* Every ground is drawn from its real size and club colours. An impression, not a likeness. */
function ground(q, tall) {
  const st = STAD[q] || { n: SQ[q].n, cap: 60000 }, [a, b] = SQ[q].kit, r = rng(q * 131 + 7), big = st.cap > 24000, tiers = st.cap > 55000 ? 3 : big ? 2 : 1, roof = big ? Math.floor(r() * 3) : 3, H = tall ? 230 : 150, g = [];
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
const TABS = { home: ['Play', 'M12 3a9 9 0 1 0 .01 0M12 8l4 3-1.5 4.5h-5L8 11z'], tasks: ['Challenges', 'M7 4h10v5a5 5 0 0 1-10 0zM12 14v4M8 21h8M7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4'], ladder: ['Table', 'M5 21v-8M12 21V3M19 21v-12M3 21h18'], me: ['Manager', 'M12 4a4 4 0 1 0 .01 0M4 21c0-5 4-7 8-7s8 2 8 7'] };
let view = 'home', arg = null, deep = false;
function show(v, a, keepScroll) {
  view = v; arg = a; const tab = v in TABS;
  if (!tab && !deep) { deep = true; try { history.pushState({ n: 1 }, ''); } catch {} }
  $('nav').parentElement.hidden = !tab; app.className = 'w' + (tab ? ' tabbed' : '') + (app.classList.contains('in2') ? ' in2' : '');
  $('nav').innerHTML = Object.entries(TABS).map(([k, [n, p]]) => `<button data-a="tab" data-v="${k}" ${k === v ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>${n}</button>`).join('');
  app.innerHTML = V[v](a); app.dataset.v = v; if (!keepScroll) { scrollTo(0, 0); if (!calm) { app.classList.remove('in2'); void app.offsetWidth; app.classList.add('in2'); } } $('road')?.querySelector('.now')?.scrollIntoView({ inline: 'center', block: 'nearest' });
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
const QS = [['First whistle', 'Finish a season', 1, () => U.seasons], ['Regular starter', 'Finish 25 seasons', 25, () => U.seasons], ['Silverware', 'Win a title', 1, () => U.titles], ['Trophy room', 'Win 10 titles', 10, () => U.titles], ['Hard to beat', 'Finish a season with three defeats or fewer', 1, () => U.unbeaten], ['Grand tour', 'Play a season in all 18 leagues', 18, () => Object.keys(U.packs).length], ['Scouting network', 'Sign 100 different players', 100, () => Object.keys(U.signed).length], ['Full album', 'Sign 1,000 different players', 1000, () => Object.keys(U.signed).length], ['Goal machine', 'Score 500 goals', 500, () => U.goals], ['Galacticos', 'Draft a team rated 88 or more', 88, () => U.maxr], ['Hat-trick', 'Play three days in a row', 3, () => U.best], ['Ever-present', 'Play 14 days in a row', 14, () => U.best], ['Puzzle fan', 'Finish 30 daily puzzles', 30, () => U.dailies], ['Eagle eye', 'Get a perfect Odd Man Out', 1, () => U.perfect], ['Good feeling', 'Finish 7 Blind XIs', 7, () => U.blinds || 0], ['Bragging rights', 'Win a duel', 1, () => U.dwins], ['Host with the most', 'Finish a party draft', 1, () => U.parties], ['Going up', 'Reach Semi-Pro in any ladder', 3, () => U.top], ['Immortal', 'Reach the Hall of Fame', 7, () => U.top]];

const plays = (p, form) => [...new Set(FORMS[form].filter(f => fits(p, f)))].sort((a, b) => PEN[a][p.pos[0]] - PEN[b][p.pos[0]]).map(f => POSN[f]).slice(0, 3).join(', ');
const respinBtn = (d, a, cls = 'mini') => d.mode !== 'season' ? '' : d.rr ? `<button class="${cls}" data-a="${a === 'froll' ? 'froll2' : a}">Re-spin</button>` : d.ad ? '' : `<button class="${cls}" data-a="advert" data-v="${a}">Another go</button>`;
const respinRow = (d, a) => d.mode !== 'season' ? '' : `<div class="pad" style="padding-top:2px">${respinBtn(d, a, 'go two') || '<p class="dim" style="text-align:center">No re-spins left for this squad</p>'}${d.rr ? '<p class="dim" style="text-align:center;margin-top:8px">One re-spin per squad. Use it on anything.</p>' : d.ad ? '' : '<p class="dim" style="text-align:center;margin-top:8px">Watch an 8-second advert to spin again</p>'}</div>`;
const poolX = (d, m) => packSquads(d.k === 'Y' ? 'Z' : d.k).map(s => (m ? MGR : STAD)[s.q]).filter(Boolean);
const gamesIn = k => { const n = packSquads(k).length; return n * (n < 13 ? 4 : 2); };
const tint = r => r >= 86 ? '#19f59a' : r >= 80 ? '#6fe3ff' : r >= 73 ? '#ffd84d' : r >= 66 ? '#ffb27a' : '#cbbbdc';
const rate = r => `<b class="rt num" style="background:${tint(r)}">${r}</b>`;
const TIER = [['#8a6a52', '#5c4333'], ['#b8733f', '#7a4622'], ['#c9ced8', '#7f8796'], ['#e8edf5', '#9aa5b8'], ['#ffd84d', '#b8860b'], ['#6fe3ff', '#1b7fb0'], ['#c79bff', '#6b2fc2'], ['#19f59a', '#0a7a5a']];
const badge = (t, lock) => { const [a, b] = lock ? ['#4b3565', '#33214a'] : TIER[t], id = 'b' + ++kn; return `<svg class="bdg" viewBox="0 0 64 72" aria-hidden="true"><defs><linearGradient id="${id}" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path fill="#12041f" d="M32 1 61 11v29c0 15-13 26-29 31C16 66 3 55 3 40V11z"/><path fill="url(#${id})" d="M32 6 56 14v26c0 12-10 21-24 26C18 61 8 52 8 40V14z"/><path fill="#fff" opacity=".22" d="M32 6 8 14v26c0 6 2 11 6 15z"/>${lock ? '<path fill="none" stroke="#8d76a8" stroke-width="4" d="M25 34v-6a7 7 0 0 1 14 0v6"/><path fill="#8d76a8" d="M21 33h22v16H21z"/>' : t === 7 ? '<path fill="#12041f" d="m32 18 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z"/>' : `<g fill="#12041f">${Array.from({ length: t % 4 + 1 }, (_, i) => `<path d="m32 ${46 - i * 9}-13-7v-5l13 7 13-7v5z"/>`).join('')}</g>`}</svg>`; };
const CUP = '<svg class="cup" viewBox="0 0 120 130" aria-hidden="true"><defs><linearGradient id="cg" x2="1"><stop stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffd84d"/><stop offset="1" stop-color="#b8860b"/></linearGradient></defs><path fill="none" stroke="url(#cg)" stroke-width="8" d="M30 24H12c0 24 10 34 24 36M90 24h18c0 24-10 34-24 36"/><path fill="url(#cg)" d="M28 10h64v26c0 24-14 38-32 38S28 60 28 36z"/><path fill="url(#cg)" d="M54 72h12v22H54zM40 94h40v10H40z"/><path fill="#2b1443" d="M32 104h56v18H32z"/><path fill="#fff" opacity=".55" d="M38 16h8v22c0 10 3 18 8 24-11-5-16-14-16-26z"/></svg>';
const confetti = () => `<div class="conf" aria-hidden="true">${Array.from({ length: 46 }, (_, i) => `<i style="left:${rand(3, i) * 100}%;background:${['#19f59a', '#ff3d8b', '#6fe3ff', '#ffd84d', '#fff'][i % 5]};animation-delay:${(rand(4, i) * 1.6).toFixed(2)}s;animation-duration:${(2.2 + rand(5, i) * 1.8).toFixed(2)}s"></i>`).join('')}</div>`;
/* flags, leagues and the song */
const FL = { world: '<path fill="#1573c9" d="M0 0h30v20H0z"/><circle cx="15" cy="10" r="8" fill="#6fe3ff"/><path fill="#19a866" d="M10 4.5c4-1 5 1 4 3s-4 1-4 4-2 0-2.5-2 .5-4 2.5-5zM17 9c3-1.5 5 0 5 2s-2 5-4 5 0-3-1-4-1-2.5 0-3z"/>', england: '<path fill="#fff" d="M0 0h30v20H0z"/><path fill="#ce1124" d="M12 0h6v20h-6zM0 7h30v6H0z"/>', spain: '<path fill="#aa151b" d="M0 0h30v20H0z"/><path fill="#f1bf00" d="M0 5h30v10H0z"/>', italy: '<path fill="#fff" d="M0 0h30v20H0z"/><path fill="#008c45" d="M0 0h10v20H0z"/><path fill="#cd212a" d="M20 0h10v20H20z"/>', germany: '<path d="M0 0h30v20H0z"/><path fill="#d00" d="M0 6.7h30V20H0z"/><path fill="#ffce00" d="M0 13.3h30V20H0z"/>', france: '<path fill="#fff" d="M0 0h30v20H0z"/><path fill="#0055a4" d="M0 0h10v20H0z"/><path fill="#ef4135" d="M20 0h10v20H20z"/>', netherlands: '<path fill="#fff" d="M0 0h30v20H0z"/><path fill="#ae1c28" d="M0 0h30v6.7H0z"/><path fill="#21468b" d="M0 13.3h30V20H0z"/>', portugal: '<path fill="#da291c" d="M0 0h30v20H0z"/><path fill="#046a38" d="M0 0h12v20H0z"/><circle cx="12" cy="10" r="4" fill="#ffe900"/>', belgium: '<path fill="#fdda24" d="M0 0h30v20H0z"/><path d="M0 0h10v20H0z"/><path fill="#ef3340" d="M20 0h10v20H20z"/>', turkey: '<path fill="#e30a17" d="M0 0h30v20H0z"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.5" cy="10" r="4" fill="#e30a17"/><path fill="#fff" d="m16 10 4-1.300-2.5 3.4V7.900L20 11.3z"/>', greece: '<path fill="#0d5eaf" d="M0 0h30v20H0z"/><path stroke="#fff" stroke-width="2.2" d="M0 3.3h30M0 7.8h30M0 12.2h30M0 16.7h30"/><path fill="#0d5eaf" d="M0 0h11v11H0z"/><path stroke="#fff" stroke-width="2.2" d="M5.5 0v11M0 5.5h11"/>', scotland: '<path fill="#005eb8" d="M0 0h30v20H0z"/><path stroke="#fff" stroke-width="3.6" d="m0 0 30 20M30 0 0 20"/>', europe: '<path fill="#039" d="M0 0h30v20H0z"/><g fill="#fc0">' + Array.from({ length: 12 }, (_, i) => `<circle cx="${(15 + 6 * Math.sin(i * .5236)).toFixed(1)}" cy="${(10 - 6 * Math.cos(i * .5236)).toFixed(1)}" r="1"/>`).join('') + '</g>' };
const flag = k => `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true">${FL[k === 'Y' ? 'world' : k === 'Z' ? 'europe' : PACKS[k].n.replace(' 2', '').toLowerCase()]}</svg>`;
const lgCard = k => `<button class="lg" data-a="pack" data-v="${k}">${flag(k)}<b>${PACKS[k].n}</b><span>${'ZY'.includes(k) ? PACKS[k].s : PACKS[k].s}</span><em>${lad[k]?.b.length ? `${ord(place(k))}, ${DIV[lad[k].t]}` : `${packSquads(k).length} ${k === 'Y' ? 'nations' : 'clubs'}`}</em></button>`;
const wave = (n, c) => { const r = rng(20260905); return `<svg class="wave" viewBox="0 0 ${n * 6} 60" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: n }, (_, i) => { const h = 8 + 46 * Math.abs(Math.sin(i * .31) * .55 + r() * .45); return `<rect x="${i * 6}" y="${30 - h / 2}" width="3.6" height="${h}" rx="1.8" fill="${c}" style="animation-delay:${-i * .09}s"/>`; }).join('')}</svg>`; };
const songCard = () => `<div class="song"><div><b>${C.song.title}</b><span>${C.song.artist}, out now</span></div>${wave(26, '#19f59a')}<button data-a="song">Listen on Spotify</button></div>`;
const openUrl = u => { if (droid?.openUrl) droid.openUrl(u); else { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.click(); } };
// The extra go is for watching this card, never for streaming: paying people to stream breaks Spotify's rules.
function advert(then) {
  const b = document.createElement('div'); b.id = 'ad'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Advert'); let n = 8;
  b.innerHTML = `<small>Advert</small><div class="disc">${wave(34, '#fff')}</div><h1>${C.song.title}</h1><p>New from ${C.song.artist}</p><button class="go" data-a="song">Listen on Spotify</button><button class="go two" id="adgo" disabled>Your re-spin in ${n}</button>`;
  document.body.append(b); b.querySelector('.go').focus();
  const t = setInterval(() => { if (document.hidden) return; if (--n > 0) $('adgo').textContent = `Your re-spin in ${n}`; else { clearInterval(t); $('adgo').disabled = false; $('adgo').textContent = 'Use my re-spin'; $('adgo').onclick = () => { b.remove(); cur.rr++; cur.ad = 1; save('cur', cur); ({ respin: spin, xagain: xspin, froll: roll4 })[then](true); }; } }, 1000);
}

/* challenges and levels */
const level = () => { let n = 1, x = U.xp || 0, to = 150; while (x >= to) { x -= to; n++; to += 50; } return { n, have: x, to }; };
const best = k => [...packSquads(k)].sort((a, b) => b.t - a.t)[0];
const inTop = 'YZACEGIKLMNP';
const POOL = {
  d: [k => ({ t: `Finish in the top three in ${PACKS[k].n}`, k, f: x => x.k === k && x.r.pos <= 3 }), () => ({ t: 'Score 70 goals in one season', f: x => x.r.me.gf >= 70 }), k => ({ t: `Beat ${best(k).n} in ${PACKS[k].n}`, k, f: x => x.k === k && x.r.games.some(g => g.q === best(k).q && g.s[0] > g.s[1]) }), () => ({ t: 'Finish in the top half with a 3-5-2', f: x => x.d.form === '3-5-2' && x.r.pos <= x.r.table.length / 2 }), () => ({ t: 'Finish in the top half without a re-spin', f: x => !x.d.spun && x.r.pos <= x.r.table.length / 2 }), () => ({ t: 'Keep 12 clean sheets in a season', f: x => x.r.games.filter(g => !g.s[1]).length >= 12 }), k => ({ t: `Win 18 games in ${PACKS[k].n}`, k, f: x => x.k === k && x.r.me.w >= 18 }), () => ({ t: 'Have a striker who scores 25', f: x => x.r.top && x.r.top[1] >= 25 && PL[x.r.top[0]].pos[0] === 'ST' }), () => ({ t: 'Win a game by five goals', f: x => x.r.games.some(g => g.s[0] - g.s[1] >= 5) })],
  w: [() => ({ t: 'Win a league title', f: x => x.r.pos === 1 }), () => ({ t: 'Score 300 goals', g: 300, add: x => x.r.me.gf }), () => ({ t: 'Play in four different leagues', g: 4, set: x => x.k }), () => ({ t: 'Finish 10 seasons', g: 10, add: () => 1 }), () => ({ t: 'Go 12 league games unbeaten', f: x => { let n = 0; return x.r.games.some(g => (n = g.s[0] >= g.s[1] ? n + 1 : 0) >= 12); } }), () => ({ t: 'Win a second division', f: x => 'BDFHJ'.includes(x.k) && x.r.pos === 1 }), () => ({ t: 'Win 100 games', g: 100, add: x => x.r.me.w })]
};
let ch = load('ch', {}), board = C.api ? 'week' : 'div', sure = 0, held = null;
function tasks(kind) {
  const now = kind === 'd' ? dayNo() : weekNo(); if (ch[kind]?.n !== now) ch[kind] = { n: now, p: {} };
  const r = rng(now * 733 + (kind === 'd' ? 1 : 2)), pick = shuffle(POOL[kind].map((_, i) => i), r).slice(0, kind === 'd' ? 3 : 4);
  return pick.map((i, n) => { const x = POOL[kind][i](inTop[Math.floor(rand(now * 31 + n, 4) * inTop.length)]), p = ch[kind].p[i]; return { ...x, i, kind, g: x.g || 1, v: Array.isArray(p) ? p.length : p || 0, xp: kind === 'd' ? 50 : 150 }; });
}
const taskRow = x => `<div class="q ${x.v >= x.g ? 'done' : ''}"><div><span>${esc(x.t)}</span>${x.v >= x.g ? '<em>Done</em>' : x.k ? `<button data-a="taskgo" data-v="${x.k}">Play</button>` : `<span class="num">${x.g > 1 ? `${Math.min(x.v, x.g)}/${x.g}` : `+${x.xp}`}</span>`}</div>${x.g > 1 ? `<div class="bar"><i style="width:${Math.min(1, x.v / x.g) * 100}%"></i></div>` : ''}</div>`;
function runTasks(x) { // called after every season; returns what was just finished
  const out = []; ['d', 'w'].forEach(kind => tasks(kind).forEach(t => { if (t.v >= t.g) return; const P = ch[kind].p; if (t.add) P[t.i] = t.v + t.add(x); else if (t.set) { const a = P[t.i] || [], z = t.set(x); if (!a.includes(z)) P[t.i] = [...a, z]; } else if (t.f(x)) P[t.i] = 1; const v = Array.isArray(P[t.i]) ? P[t.i].length : P[t.i] || 0; if (v >= t.g) { out.push(t.t); U.xp += t.xp; } })); save('ch', ch); return out;
}

/* the online weekly league */
async function api(b) { const ac = new AbortController(), k = setTimeout(() => ac.abort(), 12e3); try { const r = await fetch(C.api, { method: 'POST', body: JSON.stringify({ ...b, t: me?.t }), signal: ac.signal }), j = await r.json(); if (r.status === 401 && b.a !== 'login') { me = null; save('session', null); } if (!r.ok) throw Error(j.error || r.status); return j; } finally { clearTimeout(k); } }
window.nbGoogle = async (tok, err) => { if (!tok) return err === 'cancel' ? 0 : toast("Google sign-in didn't work. Try again."); try { me = await api({ a: 'login', cred: tok, name: clean(U.name) }); save('session', me); U.seen = 1; keep(); board = 'week'; deep = false; show('ladder'); toast("You're in. Good luck this week."); flush(); } catch { me = null; toast("Couldn't reach the league. Try again in a minute."); } };
async function flush() { while (me && C.api && pend.length) { try { await api({ a: 'score', ...pend[0] }); } catch (e) { if (!/bad|old|limit/.test(e.message)) return; } pend.shift(); save('pend', pend); } }
let wk = null;
const weekHtml = () => !C.api || !me ? `<div class="card pad gap" style="margin-top:16px;text-align:center"><h2>Play against real managers</h2><p class="dim">${C.api ? 'Sign up with Google and your next season goes straight into this week’s table.' : 'The online table opens once the game’s server is switched on. Until then, climb your divisions.'}</p><button class="go" data-a="${C.api ? 'signin' : 'week'}" data-v="div">${C.api ? 'Sign up with Google' : 'See my divisions'}</button></div>` : !wk ? '<p class="pad dim" style="text-align:center">Loading the table…</p>' : wk.err ? '<p class="pad dim" style="text-align:center">Can’t reach the table. Check your connection.</p>' : `<div class="card" style="margin-top:16px"><table><thead><tr><th></th><th class="n">Manager</th><th>Seasons</th><th>Points</th></tr></thead><tbody>${wk.rows.map(x => `<tr class="${x.me ? 'me' : ''}"><td>${+x.p}</td><td class="n">${esc(x.n)}</td><td>${+x.s}</td><td class="num">${+x.pts}</td></tr>`).join('') || '<tr><td></td><td class="n" colspan="3">Nobody yet. Finish a season and go top.</td></tr>'}</tbody></table></div><p class="pad dim">${+wk.total} ${+wk.total === 1 ? 'manager' : 'managers'} this week. Starts again on Monday.</p>`;
async function loadWeek() { if (!C.api || !me) return; await flush(); try { wk = await api({ a: 'table' }); } catch { wk = { err: 1 }; } if (view === 'ladder' && board === 'week') $('wk').innerHTML = weekHtml(); }

const SHAPE = { '4-3-3': 'Width and pace up front', '4-4-2': 'Two strikers, two banks of four', '4-2-3-1': 'A number ten behind one striker', '3-5-2': 'Wing-backs and a packed midfield', '3-4-3': 'All-out attack', '5-3-2': 'Hard to break down', '4-3-1-2': 'Narrow, with a playmaker' };
const tagF = f => `<div class="strip" style="--a:#19f59a;--b:#ff3d8b;justify-content:center"><b class="num" style="font-size:22px">${f}</b></div>`;
const stage = (d, o = {}) => { const t = d.mode === 'party' ? esc(d.who[d.t]) : { season: PACKS[d.k].n, duel: 'Duel', blind: 'Blind XI' }[d.mode], n = d.xi.filter(x => x != null).length, hide = d.mode === 'blind'; return bar(t, `<span class="num">${n}/11</span>`) + pitch(d, { hide, fresh: o.fresh, sel: o.sel, can: o.sel != null ? openSlots(d, PL[o.sel]) : null }) + (o.sel != null ? `<p class="tip">Tap a green spot to place ${esc(PL[o.sel].s)}</p>` : ''); };
/* screens */
const V = {
  home() {
    Object.keys(PACKS).forEach(ladder); const n = news; news = '';
    const st = streakNow(), k = PACKS[U.lastPack] ? U.lastPack : 'A', res = cur && (cur.mode !== 'blind' || cur.day === dayNo()), T = tasks('d'), lv = level(), t0 = dayNo() - DOW(), days = U.days || [], left = SIX.filter(x => daily[x[0]] == null).length;
    const best = [...packSquads(k)].sort((a, b) => b.t - a.t), hero = best[dayNo() % Math.min(6, best.length)].q, tot = PL.filter(p => SQ[p.q].k !== 'Y').length, got = Object.keys(U.signed).length;
    return `<header class="bar1"><button data-a="tab" data-v="me" class="who">${kit(MINE)}<span><b>${esc(U.name || 'Your club')}</b><small>Level ${lv.n}</small><i class="lvl"><i style="width:${lv.have / lv.to * 100}%"></i></i></span></button><button class="snd" data-a="mute" aria-label="Sound ${U.mute ? 'off' : 'on'}"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/>${U.mute ? '<path d="m17 9 5 6M22 9l-5 6"/>' : '<path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a9 9 0 0 1 0 12"/>'}</svg></button></header>
    <section class="cover">${ground(hero, 1)}<div><h1>Netbuster</h1><p>${PACKS[k].n}, ${DIV[lad[k].t]}</p>${res ? '<button class="go" data-a="resume">Carry on your draft</button>' : `<button class="go" data-a="pack" data-v="${k}">Play</button>`}</div></section>
    ${n ? `<p class="note">${n}</p>` : ''}
    <div class="days" aria-label="${st}-day streak">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => `<span class="${days.includes(t0 + i) ? 'hit' : ''} ${i === DOW() ? 'now' : ''}"><small>${d}</small><i></i></span>`).join('')}<b><span class="num">${st}</span>day streak</b></div>
    <div class="sec"><h2>Leagues</h2><button data-a="leagues">See all ${Object.keys(PACKS).length}</button></div><div class="slide">${[...new Set([k, 'A', 'Y', 'Z', 'C', 'E', 'G', 'I'])].map(lgCard).join('')}</div>
    <div class="sec"><h2>Daily six</h2><span class="dim">${left ? left + ' to play, all free' : 'All done today'}</span></div><div class="six">${SIX.map(([id, t, d, c, ic, f]) => `<button data-a="daily" data-v="${id}" style="--c:${c}" class="${daily[id] != null ? 'done' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><b>${t}</b><span>${daily[id] != null ? f(daily[id]) : d}</span></button>`).join('')}</div>
    <div class="sec"><h2>Today's challenges</h2><button data-a="tab" data-v="tasks">All challenges</button></div><div class="card">${T.map(taskRow).join('')}</div>
    <div class="sec"><h2>Play your mates</h2></div><div class="duo"><button data-a="duels"><b>Duel</b><span>Same spins, two managers</span></button><button data-a="party"><b>Party</b><span>Pass one phone round</span></button></div>
    <button class="card albumbar" data-a="album"><b>Sticker album</b><span>${got.toLocaleString('en-GB')} of ${tot.toLocaleString('en-GB')} players signed</span><i class="bar"><i style="width:${Math.max(1, got / tot * 100)}%"></i></i></button>
    <div class="sec"><h2>On the stereo</h2></div>${songCard()}`;
  },
  album(k) {
    if (!k) return bar('Sticker album') + `<div class="pad"><p class="dim">Every player you draft goes in your album. Fill a club to complete it.</p></div><div class="grid" style="padding-top:0">${Object.keys(PACKS).filter(x => !'YZ'.includes(x)).map(x => { const P = packSquads(x).flatMap(s => s.ps), g = P.filter(p => U.signed[p.n]).length; return `<button class="lg" data-a="album" data-v="${x}">${flag(x)}<b>${PACKS[x].n}</b><span>${g} of ${P.length}</span><i class="bar"><i style="width:${g / P.length * 100}%"></i></i></button>`; }).join('')}</div>`;
    return bar(PACKS[k].n) + `<div class="pad gap">${[...packSquads(k)].sort((a, b) => b.t - a.t).map(s => { const g = s.ps.filter(p => U.signed[p.n]).length; return `<details class="card alb"><summary>${kit(s.kit)}<b>${esc(s.n)}</b><span class="num">${g}/${s.ps.length}</span></summary><div class="stk">${s.ps.map(p => U.signed[p.n] ? `<span class="on" style="--a:${s.kit[0]}">${kit(s.kit)}<b>${esc(p.s)}</b><small>${p.pos[0]} ${p.r}</small></span>` : `<span>${p.pos[0]}</span>`).join('')}</div></details>`; }).join('')}</div>`;
  },
  leagues() { return bar('Choose a league') + `<div class="grid">${Object.keys(PACKS).map(k => lgCard(k)).join('')}</div>`; },
  signin() {
    return `<section class="cover">${ground(packSquads('A').sort((a, b) => b.t - a.t)[4].q, 1)}<div><h1>Netbuster</h1><p>The football draft game</p></div></section><div class="pad gap"><h2 style="font-size:24px">Join the weekly league</h2><ul class="tick"><li>A new table every Monday, against real players</li><li>Your best three seasons of the week count</li><li>Free, and you can delete your account at any time</li></ul><div><label for="name">Manager name, shown in the table</label><input id="name" maxlength="12" autocomplete="off" value="${esc(U.name)}"></div><button class="ggl" data-a="google">Continue with Google</button><button class="go two" data-a="guest">Play without an account</button><p class="dim">We keep your manager name, your weekly points and a scrambled Google ID. We don't keep your email or photo.${C.privacy ? ` <a href="${esc(C.privacy)}" data-a="link" data-v="${esc(C.privacy)}">Privacy policy</a>` : ''}</p></div>`;
  },
  form(k) {
    const L = ladder(k), d = cur?.mode === 'season' && cur.k === k && cur.form && !cur.fok ? cur : null;
    if (d) return bar(PACKS[k].n) + pitch(d) + `<div class="pad gap" style="text-align:center"><h1 class="num" style="font-size:56px">${d.form}</h1><p class="dim">${SHAPE[d.form]}</p><button class="go" data-a="shape">Play this shape</button></div>${respinRow(d, 'froll')}`;
    return bar(PACKS[k].n) + `<section class="cover" style="min-height:0">${ground([...packSquads(k)].sort((a, b) => b.t - a.t)[0].q, 1)}<div style="padding-top:60px"><h1 style="font-size:40px">${PACKS[k].n}</h1><p style="margin-bottom:0">${packSquads(k).length} ${k === 'Y' ? 'nations, drawn from this season’s club squads' : 'clubs with their 2026/27 squads'}</p></div></section><div class="reel"><div id="strip">${Object.keys(FORMS).slice(0, 3).map(tagF).join('')}</div></div><div class="pad" style="padding-top:0"><button class="go" data-a="froll">Roll for your formation</button><p class="dim" style="text-align:center;margin-top:12px">Then 11 players, a manager and a stadium.<br>You get one re-spin to use on anything.</p></div>`;
  },
  draft(o = {}) {
    const d = cur, hide = d.mode === 'blind', who = d.mode === 'party' ? esc(d.who[d.t]) : '';
    let h = `<div class="stage" id="stage">${stage(d, o)}</div>`;
    if (d.q == null) return h + `<div class="reel"><div id="strip">${packSquads(d.k).slice(0, 3).map(s => scarf(s)).join('')}</div></div><div class="pad" style="padding-top:0"><button class="go" data-a="spin">${d.mode === 'party' && o.pass ? `Pass to ${who}, then spin` : 'Spin for a team'}</button></div>`;
    const s = SQ[d.q], ok = pickable(d, d.q), G = [['Goalkeepers', ['GK']], ['Defenders', ['RB', 'CB', 'LB']], ['Midfielders', ['DM', 'CM', 'AM']], ['Forwards', ['RW', 'LW', 'ST']]], r = rng(d.seed + d.q);
    h += `<div class="club">${ground(d.q)}<div>${kit(s.kit)}<span><b>${esc(s.n)}</b>${STAD[d.q] ? esc(STAD[d.q].n) : 'World Draft'}</span>${respinBtn(d, 'respin')}</div></div>`;
    return h + `<div class="sqd">${G.map(([t, P]) => { let l = s.ps.filter(p => P.includes(p.pos[0])); if (!l.length) return ''; l = hide ? shuffle(l, r) : [...l].sort((a, b) => b.r - a.r); const n = l.filter(p => ok.includes(p)).length; return `<h3>${t}${n ? '' : '<span>No room left</span>'}</h3>${l.map(p => `<button data-a="pick" data-i="${p.i}" ${ok.includes(p) ? '' : 'disabled'} style="--a:${s.kit[0]}">${kit(s.kit)}<span><b>${esc(p.n)}</b><small>${ok.includes(p) ? plays(p, d.form) || POSN[p.pos[0]] : POSN[p.pos[0]]}</small></span>${hide ? '<b class="rt num" style="background:#4b3565;color:#fff">?</b>' : rate(p.r)}</button>`).join('')}`; }).join('')}</div>`;
  },
  extra() {
    const d = cur, m = d.mgr == null || !d.mok, c = m ? MGR[d.mgr] : STAD[d.std], has = m ? d.mgr != null : d.std != null, L = poolX(d, m);
    let h = bar(m ? 'Your manager' : 'Your stadium', `<span class="num">${m ? 12 : 13}/13</span>`) + (has && !m ? '' : pitch(d));
    if (!has) return h + `<div class="reel" id="reel"><div id="strip">${L.slice(0, 3).map(tagS).join('')}</div></div><div class="pad" style="padding-top:0"><button class="go" data-a="xspin">Spin for a ${m ? 'manager' : 'stadium'}</button></div>`;
    h += m ? `<div class="pad gap"><h1>${c.n}</h1><p class="dim">Manager of ${esc(SQ[c.q].n)} this season</p></div><div class="three">${['Attack', 'Midfield', 'Defence'].map((n, i) => `<div><b class="num">+${c.b[i]}</b><span class="dim">${n}</span></div>`).join('')}</div>` : ground(c.q, 1) + `<div class="pad gap" style="padding-bottom:0"><h1>${esc(c.n)}</h1><p class="dim">${esc(SQ[c.q].n)}${SQ[c.q].n.includes(c.c) ? '' : ', ' + esc(c.c)}. Holds ${c.cap.toLocaleString('en-GB')}. Home boost ${c.h} out of 5.</p></div>`;
    return h + `<div class="pad gap"><button class="go" data-a="xkeep">${m ? 'Give them the job' : 'Make it home'}</button></div>${respinRow(d, 'xagain')}`;
  },
  ready() {
    const d = cur, P = power(d), t = d.tac || 'b';
    return bar('Your XI') + pitch(d) + `<div class="pad gap"><div class="ovr">${rate(Math.round(avg(d)))}<div>${[['Attack', P.A], ['Midfield', P.M], ['Defence', P.D]].map(([n, v]) => `<span>${n}<i class="bar"><i style="width:${Math.max(8, Math.min(100, (v - 50) * 2))}%"></i></i><b class="num">${Math.round(v)}</b></span>`).join('')}</div></div><h2>Set your tactics</h2><div class="seg3">${[['a', 'Attack', 'More goals at both ends'], ['b', 'Balanced', 'Play your own game'], ['d', 'Defend', 'Tight and patient']].map(([v, n, x]) => `<button data-a="tac" data-v="${v}" aria-pressed="${t === v}"><b>${n}</b><small>${x}</small></button>`).join('')}</div><p class="dim">${esc(MGR[d.mgr].n)} is in charge and you play at ${esc(STAD[d.std].n)}. ${gamesIn(d.k)} games to come.</p><button class="go" data-a="kick">Kick off the season</button></div>`;
  },
  season(z) {
    const g = z.r.games, i = z.i, m = g[i], s = SQ[m.q], w = g.slice(0, i), c = f => w.filter(f).length, me = [esc(U.name || 'Your XI'), MINE], op = [esc(s.n), s.kit], [L, R] = m.h ? [me, op] : [op, me];
    return `<div class="top"><b>Game ${i + 1} of ${g.length}</b><span><button data-a="fast">${z.fast ? 'Normal speed' : 'Speed up'}</button><button data-a="skip" style="margin-left:18px">Skip</button></span></div><div class="prog"><i style="width:${i / g.length * 100}%"></i></div>
    <div class="score"><div class="vs"><div>${kit(L[1])}${L[0]}</div><div><div class="num big" id="sc">0–0</div><span class="dim" id="min">1′</span></div><div>${kit(R[1])}${R[0]}</div></div></div><div class="goalbox"><canvas id="cv" width="800" height="420" role="img" aria-label="Goals from this match"></canvas><div id="call" hidden></div></div>
    <div class="three">${[[i ? ord(g[i - 1].pos) : '–', 'Position'], [`${c(x => x.s[0] > x.s[1])}-${c(x => x.s[0] === x.s[1])}-${c(x => x.s[0] < x.s[1])}`, 'Won, drew, lost'], [w.reduce((t, x) => t + x.s[0], 0), 'Goals']].map(([a, b]) => `<div><b class="num">${a}</b><span class="dim">${b}</span></div>`).join('')}</div>
    <div class="form5">${w.slice(-8).map(x => { const k = x.s[0] > x.s[1] ? 'W' : x.s[0] < x.s[1] ? 'L' : 'D'; return `<i class="${k}">${k}</i>`; }).join('') || '<span class="dim">Results show here</span>'}</div>${i ? `<div class="card live"><table><tbody>${g[i - 1].tb.map(t => `<tr class="${t[1] === 'me' ? 'me' : ''}"><td>${t[0]}</td><td class="n">${t[1] === 'me' ? me[0] : esc(SQ[t[1]].n)}</td><td>${t[2]}</td><td>${t[3] > 0 ? '+' : ''}${t[3]}</td><td><b>${t[4]}</b></td></tr>`).join('')}</tbody></table></div>` : ''}`;
  },
  end(z) {
    const r = z.r, m = r.me, champ = r.pos === 1;
    if (!z.rung) { z.rung = 1; snd(champ ? 'win' : 'whistle'); } const L = lad[z.d.k], pl = place(z.d.k), big = [...r.games].sort((a, b) => (b.s[0] - b.s[1]) - (a.s[0] - a.s[1]) || b.s[0] - a.s[0])[0];
    return `<div class="finish ${champ ? 'gold' : ''}">${champ ? confetti() + CUP : ''}<h1>${champ ? (m.l ? 'Champions' : 'Unbeaten!') : ord(r.pos) + ' place'}</h1><p>${PACKS[z.d.k].n}. ${m.w} won, ${m.d} drawn, ${m.l} lost. ${m.gf} scored, ${m.ga} let in.</p><div class="gap"><button class="go" data-a="pack" data-v="${z.d.k}">Play again</button><button class="go two" data-a="sharexi">Share your season</button></div></div>
    <div class="card mini3" style="margin-top:16px"><button class="lad1" data-a="tab" data-v="ladder">${badge(L.t)}<span><b>${ord(pl)} in ${DIV[L.t]}</b><small>${pl <= 3 ? 'On course to go up' : pl > 9 && L.t ? 'In danger of going down' : 'Top three go up on Sunday'}</small></span></button></div>
    <div class="three"><div><b class="num">+${r.pts}</b><span class="dim">Ladder points</span></div><div><b class="num">${r.top ? r.top[1] : 0}</b><span class="dim">${r.top ? esc(PL[r.top[0]].s) + ' goals' : 'Goals'}</span></div><div><b class="num">${avg(z.d).toFixed(1)}</b><span class="dim">Team rating</span></div></div>
    ${big.s[0] > big.s[1] ? `<p class="pad dim" style="padding-bottom:0">Biggest win: ${big.s.join('–')} against ${esc(SQ[big.q].n)}.</p>` : ''}${z.counts ? '' : '<p class="pad dim" style="padding-bottom:0">Your best three seasons this week already beat this one.</p>'}<div style="height:14px"></div>${z.done.length ? `<div class="note"><b>Challenge complete</b><br>${z.done.map(esc).join('<br>')}</div>` : ''}${pitch(z.d)}
    <div class="sec"><h2>Final table</h2></div><table><thead><tr><th></th><th class="n">Team</th><th>GD</th><th>Pts</th></tr></thead><tbody>${r.table.map((t, i) => `<tr class="${t.q === 'me' ? 'me' : ''}"><td>${i + 1}</td><td class="n">${t.q === 'me' ? esc(U.name || 'Your XI') : SQ[t.q].n}</td><td>${t.gf - t.ga > 0 ? '+' : ''}${t.gf - t.ga}</td><td><b>${t.p}</b></td></tr>`).join('')}</tbody></table><div class="pad"><button class="go two" data-a="home">Back to the start</button></div>`;
  },
  ladder(k) {
    k = k || (PACKS[U.lastPack] ? U.lastPack : 'A'); const left = 7 - DOW(), ends = left === 1 ? 'Ends tonight' : `${left} days left`, seg = `<div class="seg">${[['week', 'Weekly league'], ['div', 'My divisions']].map(([v, n]) => `<button data-a="week" data-v="${v}" aria-pressed="${board === v}">${n}</button>`).join('')}</div>`;
    if (board === 'week') {
      setTimeout(loadWeek);
      return `<div class="phead"><h1>Weekly league</h1><p>${ends}. Best three seasons count.</p>${seg}</div><div id="wk">${weekHtml()}</div>`;
    }
    const L = ladder(k), b = boardOf(k, L, weekFrac());
    return `<div class="phead"><h1>${DIV[L.t]}</h1><p>${ends}. Top three go up${L.t ? ', bottom three go down' : ''}.</p>${seg}</div><div class="road" id="road">${DIV.map((n, i) => `<span class="${i === L.t ? 'now' : ''}">${badge(i, i > L.t)}<small>${n}</small></span>`).join('')}</div><div class="pad" style="padding-bottom:0"><label for="lad">League</label><select id="lad">${Object.entries(PACKS).map(([x, p]) => `<option value="${x}" ${x === k ? 'selected' : ''}>${p.n}</option>`).join('')}</select></div><div class="card" style="margin-top:14px"><table><thead><tr><th></th><th class="n">Manager</th><th>Points</th></tr></thead><tbody>${b.map((x, i) => `<tr class="${x.me ? 'me' : ''} ${i === 3 || (i === 9 && L.t) ? 'cut' : ''}"><td>${i + 1}</td><td class="n">${esc(x.n)}</td><td class="num">${x.p}</td></tr>`).join('')}</tbody></table></div><p class="pad dim">The other managers here are run by the game.</p><div class="pad" style="padding-top:0"><button class="go" data-a="pack" data-v="${k}">Play ${PACKS[k].n}</button></div>`;
  },
  tasks() {
    const Q = QS.map(([n, d, g, f]) => ({ n, d, g, v: Math.min(g, Math.floor(f())) })), c = Q.filter(x => x.v >= x.g).length, left = 7 - DOW();
    return `<div class="phead"><h1>Challenges</h1><p>Finish them to earn points and level up.</p></div><div class="sec"><h2>Today</h2><span class="dim">New set tomorrow</span></div><div class="card">${tasks('d').map(taskRow).join('')}</div><div class="sec"><h2>This week</h2><span class="dim">${left === 1 ? 'Ends tonight' : left + ' days left'}</span></div><div class="card">${tasks('w').map(taskRow).join('')}</div><div class="sec"><h2>Career</h2><span class="dim">${c} of ${Q.length} done</span></div><div class="card">${Q.sort((a, b) => (a.v >= a.g) - (b.v >= b.g)).map(x => `<div class="q ${x.v >= x.g ? 'done' : ''}"><div><span>${x.d}</span><span class="num">${x.v}/${x.g}</span></div><div class="bar"><i style="width:${x.v / x.g * 100}%"></i></div></div>`).join('')}</div>`;
  },
  me() {
    const s = [['Seasons', U.seasons], ['Titles', U.titles], ['Goals', U.goals], ['Best streak', U.best], ['Players signed', Object.keys(U.signed).length], ['Duels won', U.dwins]], lv = level(); sure = 0;
    return `<div class="phead"><div class="who big">${kit(MINE)}<span><b>${esc(U.name || 'Your club')}</b><small>Level ${lv.n}, ${lv.to - lv.have} points to level ${lv.n + 1}</small></span></div><div class="bar" style="background:#5a2a7a"><i style="background:var(--go);width:${lv.have / lv.to * 100}%"></i></div></div><div class="card" style="margin-top:16px">${[0, 3].map(i => `<div class="three">${s.slice(i, i + 3).map(([n, v]) => `<div><b class="num">${v}</b><span class="dim">${n}</span></div>`).join('')}</div>`).join('')}</div><div class="sec"><h2>Your club</h2></div><div class="card pad gap"><div><label for="name">Name</label><input id="name" maxlength="12" autocomplete="off" value="${esc(U.name)}"></div><div class="kitd"><div class="bigk">${kit(MINE)}</div><div class="gap">${[['Shirt', 0], ['Trim', 1]].map(([n, i]) => `<div><small class="dim">${n}</small><div class="sw">${['#19f59a', '#ff3d8b', '#6fe3ff', '#ffd84d', '#d3172c', '#1b52b8', '#17244f', '#0a8a4a', '#f27a1c', '#7a1c38', '#ffffff', '#151515', '#2b0a3d'].map(c => `<button data-a="kitc" data-i="${i}" data-v="${c}" aria-label="${n} colour ${c}" aria-pressed="${MINE[i] === c}" style="background:${c}"></button>`).join('')}</div></div>`).join('')}<div><small class="dim">Pattern</small><div class="sw pat">${[['', 'Plain'], ['s', 'Stripes'], ['h', 'Hoops'], ['v', 'Halves'], ['l', 'Sleeves']].map(([v, n]) => `<button data-a="kitc" data-i="2" data-v="${v}" aria-label="${n}" aria-pressed="${MINE[2] === v}">${kit([MINE[0], MINE[1], v])}</button>`).join('')}</div></div></div></div></div>
    <div class="sec"><h2>Trophy cabinet</h2></div>${Object.keys(U.cups || {}).length ? `<div class="cab">${Object.entries(U.cups).map(([k, n]) => `<div class="card">${CUP}<b>${PACKS[k].n}</b><span class="dim">${n} ${n === 1 ? 'title' : 'titles'}</span></div>`).join('')}</div>` : '<p class="pad dim" style="padding-top:0">Empty for now. Win a league to put your first cup in here.</p>'}
    <div class="sec"><h2>Account</h2></div><div class="pad gap" style="padding-top:0">${me ? `<p class="dim">Signed in with Google. You're in the weekly league.</p><button class="go two" data-a="signout">Sign out</button><button class="go two" data-a="del" id="del" style="color:#b30d4f">Delete my account</button>` : '<p class="dim">Playing without an account.</p><button class="go two" data-a="signin">Sign up with Google</button>'}</div>
    <p class="pad dim">Squads are from autumn 2026, with information from <a href="https://www.footballsquads.co.uk" data-a="link" data-v="https://www.footballsquads.co.uk">FootballSquads.co.uk</a> (© FootballSquads.com). World Draft teams are made from players in our club squads, so they aren't official national squads. Player ratings, and the other positions a player can fill, are our own estimates. Stadium pictures are drawings. Netbuster is independent and has no link to any player, club, league or federation.</p>`;
  },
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
  big() {
    const z = bigZ(); if (z.done) return bar('Bigger Ground') + `<div class="pad gap"><h1>${z.i} out of 12</h1><p class="dim">${z.i === 12 ? 'Perfect run.' : `${esc(STAD[z.qs[z.i]].n)} holds ${STAD[z.qs[z.i]].cap.toLocaleString('en-GB')} and ${esc(STAD[z.qs[z.i + 1]].n)} holds ${STAD[z.qs[z.i + 1]].cap.toLocaleString('en-GB')}.`}</p>${again('Bigger Ground', z.i + ' out of 12')}</div>`;
    const side = (q, shown) => `<button class="gr" data-a="bigpick" data-i="${q}">${ground(q)}<span><b>${esc(STAD[q].n)}</b><small>${esc(SQ[q].n)}</small></span><em class="num">${shown ? STAD[q].cap.toLocaleString('en-GB') : '?'}</em></button>`;
    return bar('Bigger Ground', `<span class="num">${z.i}/12</span>`) + `<div class="pad gap"><h1>Which holds more fans?</h1>${side(z.qs[z.i], 1)}${side(z.qs[z.i + 1], 0)}<p class="dim">One miss ends your run.</p></div>`;
  },
  dug() {
    const z = dugZ(); if (z.done) return bar('In the Dugout') + `<div class="pad gap"><h1>${z.score} out of 8</h1><p class="dim">${z.score === 8 ? 'Perfect. You know every boss.' : 'Eight new managers tomorrow.'}</p>${again('In the Dugout', z.score + ' out of 8')}</div>`;
    const x = z.rs[z.i]; return bar('In the Dugout', `<span class="num">${z.i + 1}/8</span>`) + `<div class="pad gap"><p class="dim">Who does he manage this season?</p><h1 style="font-size:36px">${esc(MGR[x.q].n)}</h1>${x.o.map(q => `<button class="opt kt ${z.pick != null ? (q === x.q ? 'ok' : q === z.pick ? 'no' : '') : ''}" data-a="dugpick" data-i="${q}" ${z.pick != null ? 'disabled' : ''}>${kit(SQ[q].kit)}${esc(SQ[q].n)}</button>`).join('')}${z.pick != null ? `<button class="go" data-a="dugnext">${z.i === 7 ? 'See your score' : 'Next'}</button>` : ''}</div>`;
  },
  myst() {
    const z = mystZ(), t = SQ[z.q], T = STAD[z.q], cell = (ok, x) => `<td class="${ok ? 'ok' : ''}">${x}</td>`, arrow = (a, b) => a === b ? 'Same' : b > a ? '▲ More' : '▼ Less';
    return bar('Mystery Club', `<span class="num">${z.g.length}/6</span>`) + `<div class="pad gap"><h1>${z.done ? (z.won ? `Got it in ${z.g.length}` : 'Not today') : 'Which club is it?'}</h1><p class="dim">${z.done ? `It was ${esc(t.n)}.` : 'Six guesses. Each one tells you how close you are.'}</p>${!z.done && z.g.length > 2 ? `<p class="note" style="margin:0">Clue: ${esc([...t.ps].sort((a, b) => a.r - b.r)[z.g.length].n)} plays there</p>` : ''}</div>${z.g.length ? `<div class="card"><table class="mys"><thead><tr><th class="n">Guess</th><th>League</th><th>Shirt</th><th>Ground</th><th>Squad</th></tr></thead><tbody>${z.g.map(q => { const s = SQ[q]; return `<tr><td class="n"><b>${esc(s.n)}</b></td>${cell(s.k[0] === t.k[0], flag(s.k[0]))}${cell(s.kit[0] === t.kit[0], `<i style="background:${s.kit[0]}"></i>`)}${cell(q === z.q, arrow(STAD[q].cap, T.cap))}${cell(Math.round(s.t) === Math.round(t.t), arrow(Math.round(s.t), Math.round(t.t)))}</tr>`; }).join('')}</tbody></table></div>` : ''}<div class="pad gap">${z.done ? again('Mystery Club', daily.myst + ' out of 6') : `<div><label for="mg">Your guess</label><select id="mg"><option value="">Choose a club</option>${[...'ACEGI'].map(k => `<optgroup label="${PACKS[k].n}">${packSquads(k).filter(s => !z.g.includes(s.q)).sort((a, b) => a.n.localeCompare(b.n)).map(s => `<option value="${s.q}">${esc(s.n)}</option>`).join('')}</optgroup>`).join('')}</select></div><button class="go" data-a="mystgo">Guess</button>`}</div>`;
  },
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

const SIX = [['sheet', 'Team Sheet', 'Name the club', '#ff3d8b', '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>', x => x + ' out of 6'], ['odd', 'Odd Man Out', 'Who isn’t there?', '#6fe3ff', '<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><path d="M2 20c0-4 2-6 5-6s5 2 5 6M14 15l6 6M20 15l-6 6"/>', x => x + ' out of 8'], ['blind', 'Blind XI', 'Ratings hidden', '#ffd84d', '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM4 20 20 4"/>', x => x + ' pts'], ['big', 'Bigger Ground', 'Which holds more?', '#19f59a', '<path d="M2 14c0-5 20-5 20 0v3c0 4-20 4-20 0zM7 14c2-2 8-2 10 0M12 3v5M9.5 5.5 12 3l2.5 2.5"/>', x => x + ' out of 12'], ['dug', 'In the Dugout', 'Name his club', '#c79bff', '<path d="M3 20V8c6-5 12-5 18 0v12M3 15h18M8 15v-3h8v3"/>', x => x + ' out of 8'], ['myst', 'Mystery Club', 'Six guesses', '#ffb27a', '<path d="M12 2 21 5v7c0 5-4 8-9 10-5-2-9-5-9-10V5zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 16v.2"/>', x => x + ' out of 6']];
const fin = (id, v) => { daily[id] = v; U.dailies++; U.xp += 30; played(); };
function bigZ() { if (daily.bz) return daily.bz; const r = rng(dayNo() * 3301 + 5), seen = new Set(), P = shuffle(FAME, r).filter(q => !seen.has(STAD[q].n) && seen.add(STAD[q].n)), qs = [P.shift()]; while (qs.length < 13) { const c = STAD[qs[qs.length - 1]].cap, i = P.findIndex(q => Math.abs(STAD[q].cap - c) / Math.max(c, STAD[q].cap) > Math.max(.06, .42 - qs.length * .03)); qs.push(P.splice(i < 0 ? 0 : i, 1)[0]); } return daily.bz = { qs, i: 0, done: false }; }
function dugZ() { if (daily.dz) return daily.dz; const r = rng(dayNo() * 2903 + 6), M = shuffle(FAME.filter(q => MGR[q] && !/&/.test(MGR[q].n)), r), rs = M.slice(0, 8).map(q => ({ q, o: shuffle([q, ...shuffle(packSquads(SQ[q].k[0]).map(s => s.q).filter(x => x !== q), r).slice(0, 3)], r) })); return daily.dz = { rs, i: 0, score: 0, pick: null, done: false }; }
function mystZ() { if (daily.mz) return daily.mz; const r = rng(dayNo() * 8161 + 7); return daily.mz = { q: FAME[Math.floor(r() * FAME.length)], g: [], done: false, won: false }; }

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
  const m = String(t).match(/NB-(2([A-Z])([0-9])([0-9a-z]{5})([0-9a-z]{33})([0-9a-z]{2})([0-9a-z]{2}))([0-9a-z]{3})(?:-(\w{1,12}))?/); if (!m || chk(m[1]) !== m[8] || !PACKS[m[2]]) return null;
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
const strip = d => ({ spun: d.spun, mode: d.mode, k: d.k, form: d.form, seed: d.seed, xi: d.xi, mgr: d.mgr, std: d.std, tac: d.tac });
function roll4(again) {
  const F = Object.keys(FORMS); if (again) { cur.rr--; cur.spun = 1; } else cur = newDraft({ mode: 'season', k: arg, form: null, seed: newSeed(), rr: 1, ad: 0, spun: 0, mgr: null, std: null });
  const was = cur.form; cur.form = null; app.innerHTML = V.form(arg); let f; do f = F[Math.floor(rand(cur.seed, 5000 + cur.c++) * F.length)]; while (f === was); cur.form = f; save('cur', cur);
  if (calm) return show('form', arg); const L = Array.from({ length: 19 }, (_, i) => F[(i * 3 + 1) % F.length]); L[17] = f; app.querySelector('[data-a=froll]').disabled = true; $('strip').innerHTML = L.map(tagF).join(''); $('strip').parentElement.scrollIntoView({ block: 'center' }); roll();
  timer = setTimeout(() => { if (view === 'form') show('form', arg); }, 1720);
}
function spin(again) {
  const d = cur; if (d.q != null && !again) return; if (again) { d.rr--; d.spun = 1; d.q = null; app.innerHTML = V.draft(); } const q = draw(d);
  const all = shuffle(packSquads(d.k), Math.random), run = Array.from({ length: 19 }, (_, i) => all[i % all.length]); run[17] = SQ[q]; [16, 18].forEach(i => { if (run[i] === run[17]) run[i] = all.find(x => x !== run[17]); });
  d.q = q; save('cur', d); const st = $('strip'), btn = app.querySelector('[data-a=spin]'); btn.disabled = true; st.innerHTML = run.map(s => scarf(s)).join('');
  if (calm) return show('draft', {});
  roll();
  timer = setTimeout(() => { if (view === 'draft') show('draft', {}); }, 1720);
}
function put(i, slot) {
  const d = cur; d.xi[slot] = i; snd('place'); buzz(10); d.q = null; let full = !d.xi.includes(null);
  if (d.mode === 'party') { d.all[d.t] = { xi: d.xi, used: d.used }; if (full && d.t === d.who.length - 1) return endParty(); d.t = (d.t + 1) % d.who.length; const n = d.all[d.t]; save('cur', d); app.innerHTML = V.draft({ fresh: slot }); d.xi = n.xi; d.used = n.used; save('cur', d); app.querySelector('[data-a=spin]')?.setAttribute('disabled', ''); timer = setTimeout(() => view === 'draft' && show('draft', { pass: 1 }), calm ? 0 : 900); return; }
  save('cur', d); if (!full) return show('draft', { fresh: slot });
  if (d.mode === 'season' || d.mode === 'duel') return show('extra');
  cur = null; save('cur', null);
  if (d.mode === 'blind') { daily.blind = d.xi.reduce((t, x) => t + PL[x].r, 0); daily.bd = strip(d); U.dailies++; U.xp += 30; U.blinds = (U.blinds || 0) + 1; U.blind = Math.max(U.blind, daily.blind); played(); return show('blindend'); }
}
function xspin(redo) {
  const d = cur, m = d.mgr == null || !d.mok, L = poolX(d, m), k = m ? 'mgr' : 'std'; if (redo) { d.rr--; d.spun = 1; d[k] = null; app.innerHTML = V.extra(); }
  let x; do x = L[Math.floor(rand(d.seed, 900 + d.c++) * L.length)]; while (x.q === d.was && L.length > 1); d.was = x.q; d[k] = x.q; save('cur', d);
  if (calm) return show('extra'); const run = Array.from({ length: 19 }, () => L[Math.floor(Math.random() * L.length)]); run[17] = x; [16, 18].forEach(i => { if (run[i] === x) run[i] = L.find(y => y !== x); });
  app.querySelector('[data-a=xspin]').disabled = true; $('strip').innerHTML = run.map(tagS).join(''); roll();
  timer = setTimeout(() => { if (view === 'extra') show('extra'); }, 1720);
}
const roll = () => { [0, 60, 125, 195, 270, 355, 450, 560, 690, 850, 1060].forEach(t => setTimeout(() => snd('tick'), t)); setTimeout(() => { snd('land'); buzz(18); $('strip')?.parentElement.classList.add('hit'); }, 1480); $('strip').animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-(17 * 56 - 64)}px)` }], { duration: 1500, easing: 'cubic-bezier(.12,.72,.18,1)', fill: 'forwards' }); };
function xkeep() {
  const d = cur; if (!d.mok) { d.mok = 1; d.was = null; save('cur', d); return show('extra'); } d.sok = 1; save('cur', d);
  if (d.mode === 'season') return show('ready'); cur = null; save('cur', null);
  if (d.o) return finishDuel(strip(d), d.o);
  const rec = { d: strip(d), code: encode(d) }; duels.unshift(rec); keep(); show('sent', rec);
}
function kick() {
  const d = strip(cur), r = season(d, newSeed()), L = ladder(d.k); cur = null; save('cur', null);
  L.b.push(r.pts); L.b.sort((a, b) => b - a); L.b.length = Math.min(3, L.b.length); const counts = L.b.includes(r.pts);
  U.seasons++; U.titles += r.pos === 1; if (r.pos === 1) (U.cups ||= {})[d.k] = (U.cups[d.k] || 0) + 1; U.unbeaten += r.me.l <= 3; U.goals += r.me.gf; U.packs[d.k] = 1; U.lastPack = d.k; U.maxr = Math.max(U.maxr, avg(d)); U.xp += Math.round(r.pts / 10); const done = runTasks({ r, d, k: d.k }); pend.push({ pts: r.pts, k: d.k, w: weekNo() }); pend = me ? pend.slice(-20) : []; save('pend', pend); flush(); d.xi.forEach(i => U.signed[PL[i].n] = 1); played();
  last = { r, d, counts, done, i: 0, fast: false }; if (calm) return show('end', last); game();
}
// one match: the clock runs, each goal is played out, then on to the next
function game() {
  show('season', last, last.i > 0); const m = last.r.games[last.i], cv = $('cv'), kits = [MINE, SQ[m.q].kit], sc = [0, 0], id = ++run; let n = 0, clock = 0, blew = 0, t0 = performance.now(), goal = null, gt = 0; shot(cv, null, 0, kits);
  const tick = now => {
    if (view !== 'season' || id !== run) return; const dt = Math.min(.05, (now - t0) / 1000) * (last.fast ? 3.4 : 1); t0 = now;
    if (goal) {
      gt += dt; shot(cv, goal, gt, kits);
      if (!goal.k) { goal.k = 1; snd('kick'); } if (gt > .42 && !goal.said) { snd(goal.me ? 'goal' : 'against'); if (goal.me) buzz(30); goal.said = 1; sc[goal.me ? 0 : 1]++; $('sc').textContent = (m.h ? sc : [...sc].reverse()).join('–'); const c = $('call'); c.hidden = false; c.className = goal.me ? 'us' : 'them'; c.textContent = `${goal.me ? 'GOAL! ' : ''}${PL[goal.p].s} ${goal.m}′`; }
      if (gt > 1.15) { goal = null; $('call').hidden = true; shot(cv, null, 0, kits); }
    } else {
      clock += dt * 115; const e = m.ev[n]; if (e && clock >= e.m) { clock = e.m; n++; goal = { ...e }; gt = 0; }
      $('min').textContent = clock > 90 ? (clock > 96 ? 'Full-time' : '90+′') : Math.max(1, Math.floor(clock)) + '′';
      if (clock > 96 && !blew) { blew = 1; if (!last.fast) snd('whistle'); } if (clock > 150) { if (++last.i >= last.r.games.length) { last.i--; return show('end', last); } return game(); }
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
  resume: () => cur.mode === 'season' && !cur.fok ? show('form', cur.k) : cur.xi.includes(null) ? show('draft', { pass: cur.mode === 'party' }) : show(cur.sok ? 'ready' : 'extra'),
  pack: d => { U.lastPack = d.v; save('user', U); show('form', d.v); },
  xspin: () => xspin(), xagain: () => xspin(true), xkeep, spin: () => spin(), respin: () => spin(true), kick,
  pick: d => { const p = PL[+d.i], o = openSlots(cur, p); if (new Set(o.map(i => FORMS[cur.form][i])).size === 1) return put(p.i, o[0]); held = p.i; $('stage').innerHTML = stage(cur, { sel: held }); app.querySelectorAll('.sqd button').forEach(b => b.setAttribute('aria-pressed', b.dataset.i === d.i)); snd('tick'); },
  froll: () => roll4(), froll2: () => roll4(true), shape: () => { cur.fok = 1; save('cur', cur); show('draft'); },
  mute: () => { U.mute = !U.mute; keep(); if (!U.mute) snd('ok'); show(view, arg, true); },
  album: d => show('album', d.v), tac: d => { cur.tac = d.v; save('cur', cur); show('ready', null, true); },
  kitc: d => { const k = [...MINE]; k[+d.i] = d.v; MINE = U.kit = k; keep(); show('me', null, true); },
  place: d => put(held, +d.i),
  advert: d => advert(d.v), leagues: () => show('leagues'), link: d => openUrl(d.v), song: () => openUrl(C.song.url),
  guest: () => { U.seen = 1; keep(); deep = false; show('home'); }, signin: () => show('signin'),
  google: () => { if (!C.api || !C.google) return toast("Google sign-in isn't switched on yet. Play without an account for now."); if (!clean(U.name)) { $('name').focus(); return toast('Add a manager name first.'); } if (droid?.signIn) droid.signIn(C.google); else toast('Google sign-in works in the Android app.'); },
  signout: () => { me = null; save('session', null); show('me'); },
  del: async () => { if (!sure) { sure = 1; $('del').textContent = 'Tap again to delete for good'; return; } sure = 0; try { await api({ a: 'delete' }); me = null; pend = []; save('session', null); save('pend', pend); toast('Your account and scores are deleted.'); show('me'); } catch { toast("Couldn't reach the server. Try again."); } },
  week: d => { board = d.v; show('ladder', arg); },
  taskgo: d => { U.lastPack = d.v; save('user', U); show('form', d.v); },
  fast: () => { last.fast = !last.fast; app.querySelector('[data-a=fast]').textContent = last.fast ? 'Normal speed' : 'Speed up'; }, skip: () => { run++; stop(); show('end', last); },
  daily: d => { if (d.v === 'blind') { if (daily.blind != null) return show('blindend'); if (cur?.mode === 'blind' && cur.day === dayNo()) return show('draft'); if (cur) toast('This replaces the draft you had open.'); const r = rng(dayNo() * 4127 + 3); start(newDraft({ mode: 'blind', day: dayNo(), k: 'ZACEGI'[Math.floor(r() * 6)], form: '4-3-3', seed: Math.floor(r() * 1e7) })); } else show(d.v); },
  guess: d => { const z = puz(), q = +d.i; z.g.push(q); if (q === z.q || z.n === 6) { z.done = true; z.won = q === z.q; daily.sheet = z.won ? 7 - z.n : 0; U.dailies++; U.xp += 30; played(); } else z.n++; keep(); show('sheet', null, true); },
  oddpick: d => { const z = oddZ(); z.pick = +d.i; if (z.pick === z.rs[z.i].x) { z.score++; snd('ok'); } else snd('no'); keep(); show('odd', null, true); },
  oddnext: () => { const z = oddZ(); z.pick = null; if (z.i === 7) { z.done = true; daily.odd = z.score; U.dailies++; U.xp += 30; U.perfect += z.score === 8; played(); } else z.i++; keep(); show('odd'); },
  bigpick: d => { const z = bigZ(), [a, b] = [z.qs[z.i], z.qs[z.i + 1]], ok = STAD[+d.i].cap === Math.max(STAD[a].cap, STAD[b].cap); snd(ok ? 'ok' : 'no'); if (ok) z.i++; if (!ok || z.i === 12) { z.done = true; fin('big', z.i); } keep(); show('big'); },
  dugpick: d => { const z = dugZ(); z.pick = +d.i; const ok = z.pick === z.rs[z.i].q; z.score += ok; snd(ok ? 'ok' : 'no'); keep(); show('dug', null, true); },
  dugnext: () => { const z = dugZ(); z.pick = null; if (z.i === 7) { z.done = true; fin('dug', z.score); } else z.i++; keep(); show('dug'); },
  mystgo: () => { const v = $('mg').value; if (!v) return toast('Choose a club first.'); const z = mystZ(); z.g.push(+v); z.won = +v === z.q; snd(z.won ? 'ok' : 'no'); if (z.won || z.g.length === 6) { z.done = true; fin('myst', z.won ? 7 - z.g.length : 0); } keep(); show('myst', null, true); },
  newduel: () => { const L = 'YZACEGIKLMN', F = Object.keys(FORMS); start(newDraft({ mode: 'duel', k: L[Math.floor(Math.random() * L.length)], form: F[Math.floor(Math.random() * F.length)], seed: newSeed(), mgr: null, std: null })); },
  usecode: () => { const o = decode($('code').value); if (!o) return toast("That code doesn't look right. Copy the whole thing and try again."); const rec = duels.find(x => x.d.seed === o.seed); if (rec) return rec.d.xi.join() === o.xi.join() ? toast("That's your own code. Send it to a friend.") : finishDuel(rec.d, o, rec); start(newDraft({ mode: 'duel', k: o.k, form: o.form, seed: o.seed, mgr: null, std: null, o: { form: o.form, xi: o.xi, mgr: o.mgr, std: o.std, name: o.name } })); },
  seeduel: d => { const x = duels[+d.i]; x.w == null ? show('sent', x) : show('tie', { t: settle(x.d, x.od), a: x.d, b: x.od, on: x.o, code: x.code }); },
  sharecode: () => share(`Beat my Netbuster XI. Paste this code in Duel a friend: ${$('mycode').textContent}`),
  sharexi: () => { const r = last.r, m = r.me; share(`Netbuster, ${PACKS[last.d.k].n}: ${r.pos === 1 ? 'champions' : ord(r.pos)}, ${m.w}-${m.d}-${m.l}.\n${last.d.xi.map(i => PL[i].s).join(', ')}`); },
  sharepuz: d => share('Netbuster ' + d.v),
  goparty: d => { const who = [1, 2, 3, 4].map(i => $('p' + i).value.trim()).filter(Boolean); if (who.length < 2) return toast('Add at least two names.'); const all = who.map(() => ({ xi: Array(11).fill(null), used: [] })); start(newDraft({ mode: 'party', k: $('plg').value, form: '4-3-3', seed: newSeed(), who, t: 0, all, xi: all[0].xi, used: all[0].used })); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b?.tagName === 'A') e.preventDefault(); if (b && !b.disabled) A[b.dataset.a](b.dataset); });
document.addEventListener('input', e => { if (e.target.id === 'name') { U.name = clean(e.target.value); save('user', U); } });
document.addEventListener('change', e => { if (e.target.id === 'name' && me) api({ a: 'name', name: clean(U.name) }).catch(() => {}); if (e.target.id === 'lad') show('ladder', e.target.value); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && daily.d !== dayNo()) { daily = { d: dayNo() }; if (view in TABS) show(view); } });
if (U.seen || U.seasons) show('home'); else { $('nav').parentElement.hidden = true; view = 'signin'; app.innerHTML = V.signin(); } flush();
}
