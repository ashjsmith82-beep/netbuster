// Rules: positions, the draw, and match simulation. No screen code in here.
const FORMS = { '4-3-3': 'GK RB CB CB LB DM CM CM RW ST LW', '4-4-2': 'GK RB CB CB LB RW CM CM LW ST ST', '4-2-3-1': 'GK RB CB CB LB DM CM RW AM LW ST', '3-5-2': 'GK CB CB CB RWB DM CM LWB AM ST ST', '3-4-3': 'GK CB CB CB RWB CM CM LWB RW ST LW', '5-3-2': 'GK CB CB CB RWB DM CM CM LWB ST ST', '4-3-1-2': 'GK RB CB CB LB DM CM CM AM ST ST' };
Object.keys(FORMS).forEach(k => FORMS[k] = FORMS[k].split(' '));
// where each slot stands on the pitch: x%, y% from the top
const SPOTS = { '4-3-3': [[50,88],[87,71],[63,73],[37,73],[13,71],[50,56],[74,44],[26,44],[84,20],[50,13],[16,20]], '4-4-2': [[50,88],[87,71],[63,73],[37,73],[13,71],[87,41],[62,47],[38,47],[13,41],[66,14],[34,14]], '4-2-3-1': [[50,88],[87,71],[63,73],[37,73],[13,71],[34,55],[66,55],[86,31],[50,34],[14,31],[50,11]], '3-5-2': [[50,88],[76,74],[50,69],[24,74],[88,49],[50,57],[70,42],[12,49],[36,36],[66,13],[34,13]], '3-4-3': [[50,88],[76,74],[50,69],[24,74],[88,47],[63,50],[37,50],[12,47],[82,20],[50,13],[18,20]], '5-3-2': [[50,88],[72,76],[50,69],[28,76],[89,62],[50,56],[71,42],[29,42],[11,62],[66,14],[34,14]], '4-3-1-2': [[50,88],[87,71],[63,73],[37,73],[13,71],[50,58],[76,48],[24,48],[50,33],[68,13],[32,13]] };
// what each spot on the pitch accepts, and how many rating points a player loses there
const PEN = { GK: { GK: 0 }, RB: { RB: 0 }, LB: { LB: 0 }, CB: { CB: 0 }, DM: { DM: 0, CM: 1 }, CM: { CM: 0, DM: 1, AM: 1 }, AM: { AM: 0, CM: 2, RW: 2, LW: 2 }, RW: { RW: 0, LW: 1, AM: 2 }, LW: { LW: 0, RW: 1, AM: 2 }, ST: { ST: 0, RW: 3, LW: 3 }, RWB: { RB: 0, RW: 2 }, LWB: { LB: 0, LW: 2 } };
const fits = (p, slot) => p.pos[0] in PEN[slot];
const eff = (i, slot) => PL[i].r - (PEN[slot][PL[i].pos[0]] ?? 6);
const rand = (seed, k = 0) => { let t = (Math.imul(seed | 0, 2654435761) + Math.imul(k + 1, 1597334677)) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rng = seed => { let k = 0; return () => rand(seed, k++); };
const shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const packSquads = k => SQ.filter(s => s.k.includes(k));
const openSlots = (d, p) => FORMS[d.form].map((s, i) => i).filter(i => d.xi[i] == null && fits(p, FORMS[d.form][i]));
const taken = (d, p) => d.xi.some(i => i != null && PL[i].n === p.n);
const pickable = (d, q) => SQ[q].ps.filter(p => !taken(d, p) && openSlots(d, p).length);
// next team out of the hat: skips any that couldn't help, and repeats only once every team has come up
function draw(d) {
  const all = packSquads(d.k).map(s => s.q);
  for (let round = 0; round < 2; round++) for (let t = 0; t < 400; t++) {
    const q = all[Math.floor(rand(d.seed, d.c++) * all.length)];
    if ((round || !d.used.includes(q)) && pickable(d, q).length) { d.used.push(q); return q; }
  }
  return all.find(q => pickable(d, q).length);
}
const newDraft = o => ({ xi: Array(11).fill(null), used: [], c: 0, rr: 0, q: null, ...o });
// a side's strongest line-up; if a role is empty the best spare outfielder fills in, slightly out of position
const bestXI = q => Object.keys(FORMS).map(form => {
  const d = { form, xi: Array(11).fill(null), off: 0 }, ps = [...SQ[q].ps].sort((a, b) => b.r - a.r);
  ps.forEach(p => { const o = openSlots(d, p).filter(n => PEN[FORMS[form][n]][p.pos[0]] === 0); if (o.length) d.xi[o[0]] = p.i; });
  ps.forEach(p => { if (d.xi.includes(p.i)) return; const o = openSlots(d, p); if (o.length) d.xi[o[0]] = p.i; });
  d.xi.forEach((x, i) => { if (x == null) { const p = ps.find(p => !d.xi.includes(p.i) && p.pos[0] !== 'GK'); if (p) { d.xi[i] = p.i; d.off++; } } });
  return d;
}).sort((a, b) => a.off - b.off || avg(b) - avg(a))[0];
function power(d) {
  const g = { A: [0, 0], M: [0, 0], D: [0, 0] }, W = { GK: { D: 1.6 }, RB: { D: 1, A: .15 }, LB: { D: 1, A: .15 }, CB: { D: 1.2 }, RWB: { D: .7, A: .4 }, LWB: { D: .7, A: .4 }, DM: { D: .5, M: 1.1 }, CM: { M: 1.2 }, AM: { M: .7, A: .8 }, RW: { A: 1, M: .2 }, LW: { A: 1, M: .2 }, ST: { A: 1.4 } };
  d.xi.forEach((i, n) => { const r = i == null ? 60 : eff(i, FORMS[d.form][n]); Object.entries(W[FORMS[d.form][n]]).forEach(([k, w]) => { g[k][0] += r * w; g[k][1] += w; }); });
  const b = MGR[d.mgr]?.b || [0, 0, 0], f = .55, t = { a: [2.2, 0, -2.2], d: [-2.2, 0, 2.2] }[d.tac] || [0, 0, 0]; // manager boost and tactics
  return { A: g.A[0] / g.A[1] + b[0] * f + t[0], M: g.M[0] / g.M[1] + b[1] * f, D: g.D[0] / g.D[1] + b[2] * f + t[2], h: STAD[d.std]?.h || 3 };
}
const EDGE = {"Y": 0.2, "Z": -0.7, "A": -1.6, "B": -0.9, "C": -2.2, "D": 0.0, "E": -3.5, "F": -0.5, "G": -2.4, "H": 0.2, "I": -0.7, "J": 0.0, "K": -3.1, "L": -1.3, "M": 0.2, "N": -4.2, "O": -2.7, "P": -3.1}, POW = {}; // EDGE: how much better drilled the real clubs are, set per league by check.js
 const squadPower = (q, k = '') => { const p = POW[q] ||= power(bestXI(q)), e = EDGE[k] || 0; return { A: p.A + e, M: p.M + e, D: p.D + e, h: STAD[q]?.h || 3 }; };
const xg = (a, b, home) => 1.32 * Math.exp((a.A * .6 + a.M * .4 - b.D * .7 - b.M * .3) * .052) * (home ? 1.03 + a.h * .03 : .92);
const poisson = (l, r) => { let k = 0, p = Math.exp(-l), s = p, u = r(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; };
const play = (a, b, r, neutral) => [poisson(xg(a, b, !neutral), r), poisson(xg(b, a, false), r)];
const scorer = (d, r) => { const w = { GK: 0, CB: .5, RB: .3, LB: .3, RWB: .6, LWB: .6, DM: .5, CM: 1.1, AM: 2.4, RW: 2.6, LW: 2.6, ST: 5 }, l = d.xi.map((i, n) => w[FORMS[d.form][n]] * Math.max(4, PL[i].r - 50)); let u = r() * l.reduce((a, b) => a + b); for (let n = 0; n < 11; n++) if ((u -= l[n]) <= 0) return d.xi[n]; return d.xi[10]; };
// a whole season, home and away against every side in the pack
function season(d, seed) {
  const r = rng(seed), me = power(d), qs = packSquads(d.k).map(s => s.q), T = { me: { q: 'me', pl: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, p: 0 } };
  qs.forEach(q => T[q] = { ...T.me, q });
  const add = (a, b, [x, y]) => [[T[a], x, y], [T[b], y, x]].forEach(([t, f, g]) => { t.pl++; t.gf += f; t.ga += g; if (f > g) { t.w++; t.p += 3; } else if (f === g) { t.d++; t.p++; } else t.l++; });
  const games = [], goals = {}, n = qs.length, order = [...shuffle(qs, r).map((q, i) => [q, i % 2 === 0]), ...[]];
  order.push(...shuffle(order, r).map(([q, h]) => [q, !h])); if (n < 13) order.push(...shuffle(order, r)); // small leagues meet four times
  const rest = []; qs.forEach(a => qs.forEach(b => a !== b && rest.push([a, b]))); if (n < 13) rest.push(...rest); const others = shuffle(rest, r), per = others.length / order.length; let o = 0;
  const rank = () => Object.values(T).sort((a, b) => b.p - a.p || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf);
  order.forEach(([q, h], i) => {
    const opp = squadPower(q, d.k), s = h ? play(me, opp, r) : play(opp, me, r).reverse();
    add('me', q, s); for (; o < Math.round(per * (i + 1)); o++) add(others[o][0], others[o][1], play(squadPower(others[o][0], d.k), squadPower(others[o][1], d.k), r));
    const ev = [], ox = bestXI(q);
    for (let g = 0; g < s[0]; g++) { const p = scorer(d, r); ev.push({ me: 1, p }); goals[p] = (goals[p] || 0) + 1; }
    for (let g = 0; g < s[1]; g++) ev.push({ me: 0, p: scorer(ox, r) });
    ev.forEach(e => { e.m = 1 + Math.floor(r() * 93); e.x = r(); e.y = r(); }); ev.sort((a, b) => a.m - b.m);
    const R = rank(), at = R.findIndex(t => t.q === 'me'), from = Math.max(0, Math.min(at - 2, R.length - 5));
    games.push({ q, h, s, ev, pos: at + 1, tb: R.slice(from, from + 5).map((t, n) => [from + n + 1, t.q, t.pl, t.gf - t.ga, t.p]) });
  });
  const m = T.me, top = Object.entries(goals).sort((a, b) => b[1] - a[1])[0], pos = games[games.length - 1].pos;
  const pts = Math.round(m.p / m.pl * 300) + (pos === 1 ? 100 : 0) + (m.l === 0 ? 200 : 0);
  return { games, table: rank(), me: m, pos, top: top && [+top[0], top[1]], pts };
}
// two legs then penalties; same answer on both phones because the seed comes from both teams
function tie(a, b, seed) {
  const r = rng(seed), A = power(a), B = power(b), l1 = play(A, B, r), l2 = play(B, A, r).reverse(), agg = [l1[0] + l2[0], l1[1] + l2[1]];
  let pens = null; if (agg[0] === agg[1]) pens = r() < .5 ? [5, 4] : [4, 5];
  return { l1, l2, agg, pens, win: (pens || agg)[0] > (pens || agg)[1] };
}
const avg = d => d.xi.reduce((t, i, n) => t + eff(i, FORMS[d.form][n]), 0) / 11;
if (typeof module !== 'undefined') module.exports = { FORMS, SPOTS, fits, rand, rng, shuffle, packSquads, openSlots, taken, pickable, draw, newDraft, bestXI, power, squadPower, season, tie, avg };
