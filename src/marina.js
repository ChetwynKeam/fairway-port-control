// ═════════════════════════ boats that live here: the marina's berths, boats out sailing, and ferries lying at the far port ═════════════════════════
// PORT.marina: track (sea to the fairway), fairway (past the pontoon ends), pontoons [shore end, outer end]. A port without pontoons gets boats from sea only.
const MARS = PORT.marinas || (PORT.marina ? [PORT.marina] : []), BAY = PORT.bay || (PORT.marina || {}).bay;
let SLOTS = null;
function slots(){
  if (SLOTS) return SLOTS; SLOTS = []; MARS.forEach((M, mi) => { const A = M.aisle || 24, st = M.step || 5.4, c0 = M.off || 7.2; (M.pontoons || []).forEach(([a, b, only], k) => { const L = dist(a, b), h = brg(b, a); for (const s of only ? [only] : [1, -1]) for (let d = 7; d < L - 9; d += st) { const p = off(b, h, d), side = h + 90*s, c = off(p, side, c0), aisle = off(p, side, A), mouth = off(off(b, h, -13), side, A);
    if ([c, aisle, off(p, side, 14), off(p, side, A + 5), mouth].some(q => isLand(...q)) || lineOnLand(aisle, mouth, 3)) continue; SLOTS.push({ i: SLOTS.length, k, ...(mi ? { m: mi } : {}), c, h: norm(side + 180), aisle, mouth, out: norm(h + 180) }); } }); });
  return SLOTS; }
const BOATN = ['Saltwind', 'Merry Dancer', 'Puffin', 'Blue Heron', 'Wavelength', 'Sea Holly', 'Tern', 'Moonraker', 'Curlew', 'Sandpiper', 'Windrush', 'Kittiwake', 'Driftwood', 'Solent Lass', 'Petrel', 'Avocet', 'Bluebell', 'Cloud Nine', 'Daydream', 'Evening Star', 'Firecrest', 'Gannet', 'Halcyon', 'Ibis', 'Jolly Swagman', 'Kingfisher', 'Lapwing', 'Meadowlark', 'Night Heron', 'Osprey', 'Plover', 'Quickstep', 'Redshank', 'Seaspray', 'Turnstone', 'Undine', 'Velvet', 'Whimbrel', 'Yellowhammer', 'Zephyr', 'Silver Spray', 'Dawn Treader', 'Fair Winds', 'Golden Plover', 'Little Auk', 'Sea Thrift', 'White Cliffs', 'Morning Mist', 'Seventh Wave', 'Black Swan'];
function marinaInit(){
  const Z = slots(), N = []; S.marina = {}; S.away = {}; let q = 0; for (const z of Z) if (rand() < (MARS[z.m || 0].full || .82)) { const i = q++, n = BOATN[i % BOATN.length] + (i >= BOATN.length ? ' ' + (['II', 'III', 'IV', 'V', 'VI'][Math.floor(i/BOATN.length) - 1] || Math.floor(i/BOATN.length) + 1) : ''); N.push([z.i, n]); }
  for (const [i, n] of N) S.marina[i] = { n, fish: rand() < .1, motor: rand() < .28, loa: +rnd(8.5, 12.5).toFixed(1), hue: Math.floor(rand()*6) };
  if (S.opt.lesson || S.opt.level === 'ferries' || !Z.length) return; const w = S.wx; if (w.kn < 24 && w.vis > 1500 && sunAlt() > 3) for (let k = 0; k < (w.kn < 19 ? 5 : 2); k++) { const v = putToSea(); if (v) { const p = sailPt(); v.leg = 'DEP'; v.passed = S.t - 600; v.called = S.t; v.freq = 'PC'; v.clr.exit = 1; v.st = 'OUT'; v.need = null; Object.assign(v.m, { x: p[0], y: p[1], h: rnd(0, 360), v: 2.2 }); cruise(v, rnd(1200, 7500)); } } }
// a boat leaves its own berth
function boatShip(b, slot){ const u = S.ships.some(s => s.n === b.n), v = mkShip({ kind: b.fish ? 'fishing' : 'yacht', n: u ? b.n + ' ' + Math.ceil(rnd(1, 9)) : b.n, c: codeOf(b.n), ent: marOf(slot).ent, freq: 'PC', leg: 'DEP', boat: b, slot2: slot, ...(marOf(slot).free ? { free: true } : {}), ...(marOf(slot).ask ? { ask: marOf(slot).ask[1] } : {}), T: { loa: b.loa, beam: 3.8, dr: 2, vs: b.motor ? 7.5 : 5.5 } }); v.wps = []; return v; }
const marOf = i => MARS[slots()[i].m || 0], seaWay = (e, out) => { if (!PORT.small.way) return [e.out]; const W = PORT.small.way, k = (PORT.small.keep || 0)*(out ? -1 : 1); return W.map((p, i) => off(p, brg(W[Math.max(0, i - 1)], W[Math.min(W.length - 1, i + 1)]) + 90, k)); };
// the way in from the sea as far as this berth's row
const fairTo = z => { const M = MARS[z.m || 0], F = M.fairway; if (!M.near) return [...M.track, ...F.filter(p => p[0] > z.mouth[0] + 8)]; let k = 0; F.forEach((p, i) => { if (dist(p, z.mouth) < dist(F[k], z.mouth)) k = i; }); return [...M.track, ...F.slice(0, k + 1)]; };
function putToSea(){
  const Z = slots(), ids = Object.keys(S.marina).filter(i => S.marina[i] && !(S.marina[i].rest > S.t)); if (!ids.length) return null; const i = pick(ids), b = S.marina[i], z = Z[i], v = boatShip(b, +i), e = PORT.entrances[v.ent]; S.marina[i] = null;
  const t = track([z.aisle, [...z.mouth, 9], ...fairTo(z).reverse(), ...seaWay(e, 1).reverse(), sailPt()], 25); t.stop = false; t.sE = nearestS(t.path, e.mid)[0]; t.lim = [[0, 2.5], [dist(z.aisle, z.mouth) + 20, 3.5], [t.sE, v.T.vs]];
  v.legs = [shift(z.c, z.aisle, z.h, 1), swing(z.out), t]; v.gates = [gate('exit', 2, t.sE - 330)]; Object.assign(v.m, { x: z.c[0], y: z.c[1], h: z.h, cog: z.h, v: 0, i: 0, s: 0 }); v.st = 'LEAVING'; return v; }
// ── out in the bay ──
function sailPt(){ const [x0, y0, x1, y1] = BAY; for (let k = 0; k < 30; k++) { const p = [rnd(x0, x1), rnd(y0, y1)]; if (!isLand(...p) && dist(p, seaWay(PORT.entrances[PORT.small.ent])[0]) > 700) return p; } return seaWay(PORT.entrances[PORT.small.ent])[0]; }
function cruise(v, secs){ v.home = S.t + secs; nextTack(v); }
function nextTack(v){ const me = pos(v); let p = null; for (let k = 0; k < 20 && !p; k++) { const q = sailPt(); if (dist(me, q) > 500 && dist(me, q) < 3200 && !lineOnLand(me, q, 60) && !S.ships.some(s => s.st === 'ANCHORED' && !s.small && nearSeg(pos(s), me, q) < 260)) p = q; } p = p || sailPt(); const t = track([me, off(me, v.m.h, 25), p], 40); t.stop = false; v.legs = [t]; v.gates = []; v.m.i = 0; v.m.s = 0; }
// ── and home again, to its own berth, or a visitor to a free one ──
function goHome(v){
  const Z = slots(); let i = v.slot2; if (i === undefined || S.marina[i]) { const f = Z.filter(z => !S.marina[z.i] && !S.ships.some(s => s !== v && s.slot2 === z.i)); if (!f.length) { v.slot2 = undefined; return false; } i = v.slot2 = pick(f).i; }
  const z = Z[i], M = marOf(i), e = PORT.entrances[M.ent], me = pos(v), sw = seaWay(e); v.ent = M.ent; if (M.free) v.free = true; else delete v.free; if (M.ask) v.ask = M.ask[0]; v.leg = 'ARR'; v.passed = 0; v.clr = {}; v.called = 0; v.home = 0; v.st = 'APPR'; v.need = null; const via = lineOnLand(me, sw[0], 60) || PORT.small.round && PORT.small.round(me) ? PORT.small.via : [];
  const t = track([me, off(me, v.m.h, 25), ...via, ...sw, ...fairTo(z), [...z.mouth, 9], z.aisle], 25); t.sE = nearestS(t.path, e.mid)[0]; t.lim = [[t.sE - 200, 4], [t.L - dist(z.mouth, z.aisle) - 20, 2.2]];
  v.legs = [t, swing(z.h), shift(z.aisle, z.c, z.h, .8)]; v.gates = [gate('enter', 0, t.sE - 420)]; v.m.i = 0; v.m.s = 0; return true; }
function moored(v){ const b = v.boat || { n: v.n, fish: v.kind === 'fishing', motor: false, loa: +v.T.loa.toFixed(1), hue: Math.floor(rand()*6) }; b.rest = S.t + rnd(1.5, 6)*3600; if (v.slot2 !== undefined) S.marina[v.slot2] = b; v.gone = true; }
const wildSea = () => S.wx.kn > 25 || S.wx.vis < 1200 || sunAlt() < 1;
// small boats that belong here, each step of the way. True when it has dealt with the boat
function boatStep(v){
  if (v.shel || v.rogue || v.slot2 === undefined) return false;
  if (v.leg === 'DEP' && v.passed && v.home) { if (S.t > v.home || wildSea()) { if (!goHome(v)) v.home = S.t + 1e9; } else if (v.m.i >= v.legs.length) nextTack(v); return true; }
  if (v.leg === 'DEP' && v.passed && dist(pos(v), PORT.entrances[v.ent].mid) > 1300) { cruise(v, rnd(1, 3.2)*3600*(S.wx.kn > 20 ? .5 : 1)); return true; }
  if (v.leg === 'ARR' && v.passed && v.m.i >= v.legs.length) { S.score.mov++; S.score.yacht++; S.score.pts += 3; moored(v); return true; }
  if (v.leg === 'ARR' && !v.passed && v.m.i >= v.legs.length) { goHome(v); return true; }
  return false; }
// ═════════════════════════ ferries between visits ═════════════════════════
// PORT.routes[x].port: the far port's berths and the way in, for one that is on the chart. Ferries lie there until their next crossing.
const farPort = k => PORT.routes[k] && PORT.routes[k].port;
const nextOf = n => S.visits.find(v => v.ship === n && v.st === 'due');
function farInit(){ S.away = S.away || {}; for (const n in PORT.ships) if (!S.ships.some(s => s.n === n)) berthAway(n, (nextOf(n) || S.visits.slice().reverse().find(v => v.ship === n) || {}).from, null); }
function berthAway(n, k, v){ const P = farPort(k); if (!k) return; const a = S.away[n] = { k, since: S.t }; if (!P) return; const used = Object.values(S.away).filter(o => o !== a && o.k === k).map(o => o.i); let i = 0; while (used.includes(i) && i < P.at.length - 1) i++; a.i = i; const [x, y, h] = P.at[i]; Object.assign(a, v ? { x: v.m.x, y: v.m.y, h: v.m.h, v: v.m.v, go: [...P.way, [x, y]] } : { x, y, h, v: 0, go: [] }); }
// true when the ship is ready at the start of the route; false keeps the visit waiting for it
function farReady(vis){ const a = S.away && S.away[vis.ship]; if (S.ships.some(s => s.n === vis.ship)) return false; if (!a) return true; if (!farPort(a.k)) { if (S.t - a.since < 1500 && a.since > S.t00) return false; delete S.away[vis.ship]; return true; }
  if (!a.leave) { if (a.go.length || a.since > S.t00 && S.t - a.since < 2100) return false; a.leave = true; a.go = farPort(a.k).way.slice().reverse().map(p => p.slice()); return false; } if (a.go.length) return false; delete S.away[vis.ship]; return true; }
function farStep(dt){ for (const n in S.away) { const a = S.away[n]; if (a.x === undefined) continue; if (!a.go.length) { if (!a.leave) { const h = farPort(a.k).at[a.i][2]; a.h = norm(a.h + clamp(angDiff(a.h, h), -.6*dt, .6*dt)); a.v = 0; } continue; } const g = a.go[0], d = dist([a.x, a.y], g); if (d < 30 + (a.go.length > 1 ? 40 : 0)) { if (a.go.length === 1 && !a.leave) { a.x = g[0]; a.y = g[1]; } a.go.shift(); continue; } const w = a.go.length === 1 && !a.leave ? Math.min(4.5, d/60 + .6) : 5; a.v += clamp(w - a.v, -.05*dt, .05*dt); a.h = norm(a.h + clamp(angDiff(a.h, brg([a.x, a.y], g)), -1.2*dt, 1.2*dt)); const u = brg([a.x, a.y], g); a.x += Math.sin(u*D2R)*a.v*dt; a.y += Math.cos(u*D2R)*a.v*dt; } }
