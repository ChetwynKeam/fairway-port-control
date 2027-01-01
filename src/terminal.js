// ═════════════════════════ the terminal: lorries and cars on the port's own roads, ramps, loading and cargo ═════════════════════════
// Every vehicle drives the mapped one-way network (ROADS): town → border booths → check-in → assembly lane → linkspan, and off again.
let TM = null; const GAP = { H: 19.5, C: 7.5 };
const ROUTES = new Map(); let RADJ = null;
function roadRoute(a, b){
  const key = a + '>' + b; if (ROUTES.has(key)) return ROUTES.get(key);
  // 'B6' is the ship on berth 6: the road to its linkspan, then over the ramp and in through the stern
  const bs = typeof a === 'string' ? a : typeof b === 'string' ? b : ''; if (bs) { const q = berthOf(bs.slice(1)), g = bs === b ? roadRoute(a, ROADS.berth[q.id]) : roadRoute(ROADS.berth[q.id], b); if (!g) return null; const e = [off(q.at, q.out, 3), off(q.at, q.out, 16)], p = bs === b ? [...g.p, ...e] : [...e.reverse(), ...g.p], c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i-1] + Math.max(.01, dist(p[i-1], p[i]))); const r = { p, c, L: c[c.length-1] }; ROUTES.set(key, r); return r; }
  if (!RADJ) { RADJ = ROADS.nodes.map(() => []); for (let i = 0; i < ROADS.edges.length; i += 3) { const [x, y, k] = ROADS.edges.slice(i, i + 3); RADJ[x].push([y, dist(ROADS.nodes[x], ROADS.nodes[y])*k]); } }
  const D = new Float64Array(ROADS.nodes.length).fill(1e18), pv = new Int32Array(ROADS.nodes.length).fill(-1), h = [[0, a]]; D[a] = 0;
  const push = it => { let i = h.length; h.push(it); while (i) { const p = (i - 1) >> 1; if (h[p][0] <= it[0]) break; h[i] = h[p]; i = p; } h[i] = it; }, pop = () => { const t = h[0], l = h.pop(), n = h.length; if (n) { let i = 0; for (;;) { let c = 2*i + 1; if (c >= n) break; if (c + 1 < n && h[c+1][0] < h[c][0]) c++; if (h[c][0] >= l[0]) break; h[i] = h[c]; i = c; } h[i] = l; } return t; };
  while (h.length) { const [d, u] = pop(); if (u === b) break; if (d > D[u]) continue; for (const [v, l] of RADJ[u]) if (d + l < D[v]) { D[v] = d + l; pv[v] = u; push([d + l, v]); } }
  let r = null; if (D[b] < 1e18) { const p = []; let u = b; while (u >= 0) { p.push(ROADS.nodes[u]); u = pv[u]; } p.reverse(); const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i-1] + Math.max(.01, dist(p[i-1], p[i]))); r = { p, c, L: c[c.length-1] }; if (p.length < 2) r = { p: [p[0], [p[0][0] + .1, p[0][1]]], c: [0, .1], L: .1 }; } ROUTES.set(key, r); return r;
}
const OPCK = PORT.checkin;
// a lane the map does not have (d: 1) is a straight line between two points of the road network
const laneWay = l => { if (!l.d) return roadRoute(l.a, l.b); const p = [ROADS.nodes[l.a], ROADS.nodes[l.b]]; return { p, c: [0, dist(...p)], L: dist(...p) }; };
function termInit(){
  TM = { border: ROADS.border.map(n => ({ n, q: [], t: 0, open: true })), ck: {}, lanes: ROADS.lanes.map((l, i) => ({ ...l, i, path: laneWay(l), vis: null, k: '', veh: [], used: 0 })), veh: [], tap: false, tapQ: [], slow: 1, off: 0, on: 0, gangs: 3, qm: 0, left: 0 };
  TM.border.forEach((b, i) => b.open = i < 4); for (const k in ROADS.checkin) TM.ck[k] = ROADS.checkin[k].map((n, i) => ({ n, q: [], t: 0, open: i < 4 }));
  for (const vis of S.visits) if (vis.st !== 'gone' && !vis.tm) termVisit(vis, true);
  for (const v of S.ships) if (v.st === 'ALONGSIDE' && v.visit && v.kind !== 'naval') { const q = v.visit.tm, el = (S.t - v.fastAt)/60; if (q.k === 'ferry') { q.st = el < 4 ? 'docked' : el < 20 ? 'unload' : 'load'; if (el >= 4) { const f = clamp((el - 4)/16, 0, 1); q.offH = Math.round(q.offH0*(1 - f)); q.offC = Math.round(q.offC0*(1 - f)); } if (q.st === 'load') { const f = clamp((el - 20)/18, 0, .95); for (const l of TM.lanes) if (l.vis === v.visit) { const n = Math.floor(l.veh.length*f); for (const x of l.veh.splice(0, n)) { q[x.k === 'H' ? 'onH' : 'onC']++; x.gone = true; } } TM.veh = TM.veh.filter(x => !x.gone); } } else { q.st = 'work'; q.done = clamp((S.t - v.fastAt)/Math.max(1, v.dep - v.fastAt - 1800), 0, .95); } }
}
function termVisit(vis, pre){
  if (vis.kind === 'naval') { vis.tm = { k: 'naval', st: 'lay', done: 0 }; return; }
  if (vis.kind !== 'ferry') { vis.tm = { k: vis.kind, st: 'due', done: 0, gangs: vis.kind === 'cruise' ? 0 : 1, unit: vis.kind === 'cruise' ? ['passengers', Math.round(vis.o.loa*8)] : ['tonnes', Math.round(vis.o.loa*vis.o.loa/6)] }; return; }
  const d = PORT.ships[vis.ship], K = (S.opt.level === 'busy' ? 1.1 : S.opt.level === 'quiet' ? .55 : .8)*rnd(.8, 1.1), H = Math.round(d[4]*K), C = Math.round(d[5]*K); const q = vis.tm = { k: 'ferry', st: 'due', H, C, onH: 0, onC: 0, offH0: Math.round(d[4]*K*rnd(.75, 1.05)), offC0: Math.round(d[5]*K*rnd(.6, 1)), arr: [], i: 0, tOff: 0, tOn: 0, way: 0 }; q.offH = q.offH0; q.offC = q.offC0;
  for (let i = 0; i < H + C; i++) q.arr.push([vis.dep - (48 + 82*(rand() + rand())/2)*60, i < H ? 'H' : 'C']); q.arr.sort((a, b) => a[0] - b[0]);
  if (pre && vis.dep < S.t + 140*60) while (q.i < q.arr.length && q.arr[q.i][0] < S.t - 540) { const x = { k: q.arr[q.i][1], vis, st: 'lane', s: 0, v: 0, hue: Math.floor(rand()*8) }; TM.veh.push(x); toLane(x, true); q.i++; }
}
function laneFor(vis, k){
  const g = GAP[k], ok = l => l.vis === vis && l.k === k && l.used + g < l.path.L - 4; let l = TM.lanes.find(ok); if (l) return l; const b = berthOf(vis.berth) ? vis.berth : vis.pref[0], far = l => l.to[b] ?? (2000 + Math.min(...Object.values(l.to)));
  let best = null; for (const q of TM.lanes) if (!q.vis && (!best || far(q) < far(best))) best = q; if (best) { best.vis = vis; best.k = k; } return best; }
function toLane(x, now){ const l = laneFor(x.vis, x.k); if (!l) { x.st = 'over'; x.path = null; TM.left++; x.gone = true; x.vis.tm[x.k]--; return; } x.lane = l; l.veh.push(x); l.used += GAP[x.k]; x.leg = l.path; if (now) { x.st = 'lane'; x.path = l.path; x.s = laneS(l, x); } else { x.path = roadRoute(x.at, l.a); x.s = 0; x.st = 'toL'; if (!x.path) { x.path = l.path; x.st = 'lane'; } } }
function laneS(l, x){ let s = l.path.L - 3; for (const y of l.veh) { if (y === x) return s - GAP[x.k]/2; s -= GAP[y.k]; } return s; }
function joinQ(x, set, from){ const o = set.filter(b => b.open), c = (o.length ? o : set).reduce((a, b) => qLen(b) <= qLen(a) ? b : a); c.q.push(x); x.b = c; x.path = roadRoute(from, c.n); x.s = 0; }
const qLen = b => { let s = 0; for (const x of b.q) s += GAP[x.k]; return s; };
function drive(x, target, dt){ const w = Math.min(x.st === 'lane' ? 5 : 11.5, Math.sqrt(2*1.2*Math.max(0, target - x.s))); x.v += clamp(w - x.v, -3*dt, 1.1*dt); x.s = Math.min(target, x.s + x.v*dt); }
function serve(set, secs, next, dt){ let far = 0; for (const b of set) { let tail = 0; for (const x of b.q) { const tg = x.path.L - tail - GAP[x.k]/2; if (x.s < tg - .2) drive(x, tg, dt); else x.v = 0; tail += GAP[x.k]; } const q = b.q.filter(x => x.v < 1.5 && x.s > 0).length; far = Math.max(far, q*14); const f = b.q[0]; if (f && f.s > f.path.L - 14) { b.t += dt; if (b.t > secs(f)) { b.t = 0; b.q.shift(); f.at = b.n; next(f); } } } return far; }
function termStep(dt){
  // arriving traffic
  for (const vis of S.visits) { const q = vis.tm; if (!q || q.k !== 'ferry' || vis.st === 'gone') continue; while (q.i < q.arr.length && q.arr[q.i][0] <= S.t) { const k = q.arr[q.i][1], x = { k, vis, st: 'qB', s: 0, v: 9, hue: Math.floor(rand()*8) }; q.i++; if (TM.tap && k === 'H') { TM.tapQ.push(x); continue; } enterPort(x); } }
  if (TM.tapQ.length) { TM.tapT = (TM.tapT || 0) + dt; if (TM.tapT > (TM.tap ? 22 : 6)) { TM.tapT = 0; enterPort(TM.tapQ.shift()); } }
  const jam = serve(TM.border, x => (x.k === 'H' ? 26 : 21)*TM.slow, x => { x.st = 'qC'; joinQ(x, TM.ck[OPCK[x.vis.op]] || Object.values(TM.ck)[0], x.at); }, dt);
  TM.qm = Math.round(jam); let cq = 0; for (const k in TM.ck) cq = Math.max(cq, serve(TM.ck[k], x => x.k === 'H' ? 34 : 24, x => toLane(x), dt)); TM.cq = Math.round(cq);
  if (TM.qm > 900 && S.seat.TM === 'me') { TM.jam = (TM.jam || 0) + dt; if (TM.jam > 600) { TM.jam = 0; S.score.pts -= TM.tap ? 2 : 6; note(`Port traffic is queuing back into the town${TM.tap ? '' : `. Turn on the ${PORT.tap.n} or open more border booths`}.`, 'bad'); } } else TM.jam = 0;
  for (const x of TM.veh) { if (x.gone) continue;
    if (x.st === 'toL') { drive(x, x.path.L + 6, dt); if (x.s >= x.path.L - 1) { x.st = 'lane'; x.path = x.lane.path; x.s = 0; } }
    else if (x.st === 'lane') { const t = x.tg === undefined || S.tick % 3 < dt ? (x.tg = laneS(x.lane, x)) : x.tg; if (x.s < t - .2) drive(x, t, dt); else x.v = 0; }
    else if (x.st === 'toS') { drive(x, x.path.L + 30, dt); if (x.s >= x.path.L - 1) { x.gone = true; const q = x.vis.tm; q.way--; q[x.k === 'H' ? 'onH' : 'onC']++; TM.on++; } }
    else if (x.st === 'off') { drive(x, x.path.L + 30, dt); if (x.s >= x.path.L - 1) { x.gone = true; TM.off++; } } }
  if (S.tick % 5 < dt) TM.veh = TM.veh.filter(x => !x.gone);
  for (const v of S.ships) if (v.st === 'ALONGSIDE' && v.visit && v.leg === 'ARR' && !v.adrift && v.kind !== 'naval') shipSide(v, dt);
}
function enterPort(x){ const src = ROADS.in[rand() < (x.k === 'H' ? .8 : .6) ? 0 : ROADS.in.length - 1]; TM.veh.push(x); x.st = 'qB'; joinQ(x, TM.border, src); }
function shipSide(v, dt){
  const vis = v.visit, q = vis.tm; if (q.k !== 'ferry') { const T = Math.max(1800, (v.dep - v.arr - 2700)*.82)/(q.k === 'cruise' ? 1 : q.gangs ? .55 + q.gangs*.45 : 1e9); if (q.st === 'docked') needT(v, 'RAMP', q.k === 'cruise' ? 'Gangway down?' : 'Start the cranes?'); if (q.st === 'work') { q.stop = q.k !== 'cruise' && S.wx.gust > 42; if (!q.stop) q.done = Math.min(1, q.done + dt/T); if (q.done >= 1 && S.t > v.dep - 1500) needT(v, 'CLOSE', q.k === 'cruise' ? 'All aboard' : 'Cargo finished'); } if (q.st === 'closed' && S.t > Math.min(v.dep - 240, q.ct + 1500)) readyToSail(v); return; }
  const node = ROADS.berth[v.berth];
  if (q.st === 'docked') needT(v, 'RAMP', 'Lower the ramp'); else if (q.st === 'ramp' && S.t > q.rt) { q.st = 'open'; } else if (q.st === 'open') needT(v, 'UNLOAD', 'Ready to unload');
  else if (q.st === 'unload') { q.tOff += dt; while (q.tOff >= 4.6 && q.offH + q.offC > 0) { q.tOff -= 4.6; const k = rand()*(q.offH + q.offC) < q.offH ? 'H' : 'C'; q[k === 'H' ? 'offH' : 'offC']--; if (node === undefined) { TM.off++; continue; } TM.veh.push({ k, vis, st: 'off', s: 0, v: 3, path: roadRoute('B' + v.berth, ROADS.out[rand() < .65 ? 0 : ROADS.out.length - 1]), hue: Math.floor(rand()*8) }); } if (q.offH + q.offC <= 0) { q.st = 'empty'; } }
  else if (q.st === 'empty') needT(v, 'LOAD', 'Empty, ready to load');
  else if (q.st === 'load' || q.st === 'closing') {
    if (q.st === 'load') { q.tOn += dt; if (q.tOn >= 4.6) { const l = TM.lanes.filter(l => l.vis === vis && l.veh.length && l.veh[0].st === 'lane' && l.veh[0].s > l.path.L - GAP[l.k] - 3); if (l.length) { q.tOn = 0; const L = l.find(a => a.i === q.cur) || l.sort((a, b) => a.k === b.k ? a.i - b.i : a.k === 'H' ? -1 : 1)[0]; q.cur = L.i; const x = L.veh.shift(); L.used -= GAP[x.k]; x.path = node === undefined ? { ...L.path } : roadRoute(L.b, 'B' + v.berth) || L.path; x.s = 0; x.st = 'toS'; q.way++; } else q.tOn = 4.6; } const left = q.H + q.C - q.onH - q.onC - q.way; if (left <= 0 && q.way <= 0) needT(v, 'CLOSE', 'All loaded'); else if (S.t > v.dep - 300) needT(v, 'CLOSE', `Time to close, ${left} to come`); }
    else if (q.way <= 0) { q.st = 'closed'; q.ct = S.t + 120; leftBehind(vis); } }
  else if (q.st === 'closed' && S.t > q.ct && S.t > v.dep - 420) { if (v.need && v.need.pos === 'TM') v.need = null; readyToSail(v); }
}
function needT(v, k, label){ if (!v.need || v.need.k !== k) { v.need = null; need(v, k, 'TM', label); } else v.need.label = label; }
function leftBehind(vis){ const nx = S.visits.find(o => o !== vis && o.op === vis.op && o.to === vis.to && o.dep > vis.dep && o.st !== 'gone'); let n = 0; for (const x of TM.veh) if (x.vis === vis && !x.gone && x.st !== 'off') { n++; if (nx) { x.vis = nx; nx.tm[x.k]++; if (x.lane) { x.lane.vis = nx; } } else x.gone = true; } const q = vis.tm; while (q.i < q.arr.length) { q.i++; n++; } for (const x of TM.tapQ) if (x.vis === vis && nx) { x.vis = nx; nx.tm[x.k]++; n++; } for (const l of TM.lanes) if (l.vis === vis && !l.veh.length) { l.vis = null; l.k = ''; l.used = 0; } q.H = q.onH; q.C = q.onC; if (n) { if (S.seat.TM === 'me') S.score.pts -= Math.round(n/4); note(`${vis.ship}: ${n} vehicle${n > 1 ? 's' : ''} missed the sailing${nx ? ' and will go on ' + nx.ship : ''}.`, 'note'); } }
function termArrived(v){ v.visit.tm.st = 'docked'; }
function termLeft(v){ for (const l of TM.lanes) if (l.vis === v.visit && !l.veh.length) { l.vis = null; l.k = ''; l.used = 0; } }
function termBerth(v){ /* lanes already filled stay where they are: the lorries drive round to the new berth */ }
function termCmd(v, k){
  const q = v.visit && v.visit.tm; if (!q || v.st !== 'ALONGSIDE' || v.kind === 'naval') return [false, 'It is not alongside the terminal.']; const who = v.visit.ship, b = bName(berthOf(v.berth));
  if (q.k !== 'ferry') { if (k === 'RAMP' && q.st === 'docked') { met(v); q.st = 'work'; say(PORT.channels.TM[0], `${b}: ${q.k === 'cruise' ? 'gangways down' : 'cranes working'} for ${who}.`, v, 'ctl'); return [true]; } if (k === 'CLOSE' && q.st === 'work') { if (q.done < 1) { const w = warnOnce(v, 'C', `Only ${Math.round(q.done*100)}% finished.`); if (w) return w; } met(v); q.st = 'closed'; q.ct = S.t; say(PORT.channels.TM[0], `${b}: ${who} is finished and closing up.`, v, 'ctl'); return [true]; } return [false, 'Not yet.']; }
  const go = (st, text) => { met(v); q.st = st; say(PORT.channels.TM[0], `${b}: ${text}`, v, 'ctl'); return [true]; };
  if (k === 'RAMP') { if (q.st !== 'docked') return [false, 'The ramp is already down.']; q.rt = S.t + 75; return go('ramp', `lowering the linkspan to ${who}.`); } if (k === 'UNLOAD') return q.st === 'open' ? go('unload', `unload ${who}, ${q.offH} lorries and ${q.offC} cars to the exit road.`) : [false, q.st === 'ramp' || q.st === 'docked' ? 'The ramp is not down yet.' : 'Already unloading.'];
  if (k === 'LOAD') return q.st === 'empty' ? go('load', `start loading ${who}, lorries first.`) : [false, q.st === 'unload' ? 'It is still unloading.' : 'Not ready to load.'];
  if (k === 'CLOSE') { if (q.st !== 'load') return [false, 'It is not loading.']; const left = q.H + q.C - q.onH - q.onC - q.way; if (left > 0 && S.t < v.dep - 300) { const w = warnOnce(v, 'C', `${left} vehicles are still to load.`); if (w) return w; } return go('closing', `loading closed for ${who}, raise the ramp after the last vehicle.`); } return [false, ''];
}
// whole-terminal controls: border booths, check-in booths per operator, the A20 lorry queue and crane gangs
function termSet(k, n, id){ if (k === 'BORDER') { n = clamp(n, 1, TM.border.length); TM.border.forEach((b, i) => b.open = i < n); } else if (k === 'CHECKIN') { const c = TM.ck[id]; n = clamp(n, 1, c.length); c.forEach((b, i) => b.open = i < n); } else if (k === 'TAP') { TM.tap = !!n; note(n ? `${PORT.tap.n} on: lorries are held ${PORT.tap.at}.` : `${PORT.tap.n} off.`); } else if (k === 'GANGS') { const q = S.ships.find(v => v.id === id).visit.tm, used = S.ships.reduce((a, v) => a + (v.st === 'ALONGSIDE' && v.visit.tm.gangs && v.visit.tm !== q ? v.visit.tm.gangs : 0), 0); q.gangs = clamp(n, 0, TM.gangs - used); } if (S.lesson) S.lesson.did(k, null, n); }

// how far down a berth's linkspan is: 0 up, 1 on the ship
function rampDown(id){ const v = S.ships.find(s => s.berth === id && s.st === 'ALONGSIDE' && s.visit && s.visit.tm.k === 'ferry'); if (!v) return 0; const q = v.visit.tm; if (v.leg === 'DEP' || q.st === 'docked') return 0; if (q.st === 'ramp') return clamp(1 - (q.rt - S.t)/75, 0, 1); if (q.st === 'closed') return clamp((q.ct - 20 - S.t)/75, 0, 1); return 1; }
