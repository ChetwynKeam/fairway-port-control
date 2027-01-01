// ═════════════════════════ the port: ships, clearances and what happens to them ═════════════════════════
const CLS = {       // service speed kn, acceleration and braking m/s², turn rate °/min, how much wind catches it
  ferry: { vs: 19, acc: .07, dec: .035, rot: 42, sail: 1.3 }, cruise: { vs: 17, acc: .05, dec: .03, rot: 28, sail: 1.7 }, cargo: { vs: 15, acc: .04, dec: .025, rot: 18, sail: .9 },
  coaster: { vs: 11.5, acc: .05, dec: .03, rot: 34, sail: .7 }, ship: { vs: 14, acc: .03, dec: .02, rot: 12, sail: .8 }, yacht: { vs: 6, acc: .2, dec: .2, rot: 240, sail: 1 }, fishing: { vs: 9, acc: .2, dec: .2, rot: 200, sail: .5 } };
const seatName = k => PORT.seats[k].n, berthOf = id => PORT.berths.find(b => b.id === id), bName = b => b.n || `Berth ${b.id}`, entN = e => PORT.entrances[e].n + ' Entrance';
const routeN = k => PORT.routes[k].n;
let VID = 0;
function reset(opt){
  seed(opt.seed || Math.floor(Math.random()*1e9)); VID = 0; STREAM.at = -1e9;
  Object.assign(S, { opt, ships: [], visits: [], log: [], needT: {}, seat: { CH: 'ai', PC: 'me', TM: 'ai', ...opt.seat }, ent: {}, out: {}, shutDest: {}, lines: PORT.craft.lines, score: { pts: 0, mov: 0, arr: 0, dep: 0, late: 0, inc: 0, shel: 0, yacht: 0 }, inc: [], ev: [], craft: [], run: false, speed: 1, over: false, lastThru: -1e9, tick: 0, sel: null, guard: {}, atis: 0, lesson: null });
  for (const e in PORT.entrances) S.ent[e] = { mode: 'auto' };
  for (const t of PORT.craft.tugs) S.craft.push({ k: 'tug', ...t, hx: t.x, hy: t.y, hh: t.h, v: 0, job: null });
  S.craft.push({ k: 'pilot', ...PORT.craft.pilot, hx: PORT.craft.pilot.x, hy: PORT.craft.pilot.y, hh: PORT.craft.pilot.h, v: 0, job: null }, { k: 'patrol', ...PORT.craft.patrol, hx: PORT.craft.patrol.x, hy: PORT.craft.patrol.y, hh: PORT.craft.patrol.h, v: 0, job: null });
  const d = opt.date ? new Date(opt.date) : new Date(); S.day0 = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); S.tz = tzOffset(S.day0 + 432e5); S.day0 -= 864e5; S.t = 86400 + (opt.start ?? 10*3600) - S.tz*3600;     // the clock starts a day in, so it is never negative
  S.wx = { ...PORT.weather[opt.wx || 'sw'], id: opt.wx || 'sw' }; S.wx0 = { ...S.wx }; S.st = null;
  harbourInit(); galeTugs(true);
}
// ── the day's visits from the timetable ──
const parseT = s => { const [h, m] = s.split(':'); return 86400 + (h*60 + +m)*60 - S.tz*3600; };
function buildDay(){
  const V = [], last = {}, t0 = S.t - 3*3600, t1 = S.t + 20*3600, lvl = S.opt.level || 'normal';
  for (const sv of PORT.services) {
    let n = Math.floor((Math.sin(sv.dep.length*7.3) + 1)*3);
    for (let day = -1; day <= 1; day++) {
      let deps = sv.dep.map(d => parseT(d) + day*86400); if (lvl === 'busy') deps = deps.flatMap((d, i) => i % 3 === 1 ? [d, d + 40*60] : [d]); if (lvl === 'quiet') deps = deps.filter((_, i) => i % 2 === 0);
      for (const dep of deps) {
        const cyc = (PORT.routes[sv.to].min*2 + sv.turn*2)*60*.9; let ship = null;
        for (let k = 0; k < sv.ships.length; k++) { const c = sv.ships[(n + k) % sv.ships.length]; if ((last[c] ?? -1e9) + cyc <= dep) { ship = c; n += k + 1; break; } }
        if (!ship) continue; last[ship] = dep; if (dep < t0 || dep > t1) continue;
        V.push({ id: 'v' + V.length, kind: 'ferry', ship, op: sv.op, from: sv.to, to: sv.to, arr: dep - sv.turn*60, dep, pref: sv.pref, berth: null, st: 'due' });
      }
    }
  }
  if (S.opt.level !== 'ferries') for (const o of PORT.occasional) for (let day = -1; day <= 1; day++) { const a = parseT(o.arr) + day*86400; let d = parseT(o.dep) + day*86400; if (d < a) d += 86400; if (d < t0 || a > t1 || (S.opt.level === 'quiet' && o.k === 'cargo')) continue; V.push({ id: 'v' + V.length, kind: o.k, ship: o.n, code: o.c, o, op: '', from: o.from, to: o.to, arr: a, dep: d, pref: [o.berth], berth: null, st: 'due' }); }
  V.sort((a, b) => a.arr - b.arr); S.visits = V; for (const v of V) v.berth = freeBerth(v) || v.pref[0];
}
const visT = v => { const s = S.ships.find(s => s.visit === v); return [s && s.fastAt || Math.max(v.arr, s ? etaBerth(s) : v.arr), Math.max(v.dep, s && s.st === 'ALONGSIDE' ? S.t : 0, (s && s.fastAt || v.arr) + 25*60)]; };
function berthClash(id, v){ v = v.visit || v; const [a, d] = visT(v); return S.visits.find(o => o !== v && o.berth === id && o.st !== 'gone' && (([x, y]) => x < d + 480 && y + 480 > a)(visT(o))); }
function freeBerth(v, skip){ const s = (PORT.ships[v.ship] || [])[1] || (v.o && v.o.loa) || 100, k = v.kind === 'coaster' ? 'cargo' : v.kind; const c = [...v.pref, ...PORT.berths.filter(b => b.k === k || (k === 'ferry' && b.k === 'layby')).map(b => b.id)];
  return c.find(id => { const b = berthOf(id); return id !== skip && b.loa >= s && !(S.out[id] > visT(v)[0]) && !berthClash(id, v); }); }
// ── ships ──
function mkShip(o){ const c = CLS[o.kind] || CLS.ship; const v = { id: 's' + (++VID), st: 'SEA', need: null, legs: [], gates: [], order: 0, tugs: [], log: [], clr: {}, m: { i: 0, s: 0, v: 0, x: 0, y: 0, h: 0, cog: 0 }, trail: [], ...o, T: { ...c, loa: 90, beam: 14, dr: 5, ...o.T } }; v.small = v.kind === 'yacht' || v.kind === 'fishing'; S.ships.push(v); return v; }
const pos = v => [v.m.x, v.m.y], moving = v => !['ALONGSIDE', 'ANCHORED', 'MOORED'].includes(v.st), nmTo = (v, p = PORT.centre) => dist(pos(v), p)/NM;
function berthPose(b, T){ return b.at ? { p: off(b.at, b.out, T.loa/2 + 3), h: b.out } : { p: off(b.face, b.nrm, T.beam/2 + 3), h: b.hdg }; }
const swingPt = (b, T) => b.at ? [off(b.at, b.out, Math.max(b.swing, T.loa/2 + 205))] : b.sw;
function slotOf(v){ const u = S.ships.filter(o => o.id !== v.id && !o.gone && o.leg === "ARR" && o.visit && !o.passed && o.ent === v.ent && o.st !== 'ALONGSIDE' && o.slot !== undefined).map(o => o.slot); if (v.slot === undefined || u.includes(v.slot)) { let k = 0; while (u.includes(k)) k++; v.slot = k; } return v.slot; }
const gate = (id, leg, s, open = false) => ({ id, leg, s, open });
const fogK = () => S.wx.vis < 1000 ? .78 : 1;
// the plan in: the sea track (v.wps, which you can change), the entrance, the swing and the berth
function planIn(v, keepS){
  const b = berthOf(v.berth), e = PORT.entrances[v.ent], T = v.T, sw = swingPt(b, T), P = berthPose(b, T), me = pos(v), g0 = v.gates, k = fogK();
  const pts = keepS ? [me, off(me, v.m.h, Math.max(150, v.m.v*40))] : []; pts.push(...v.wps);
  // each ship waits in its own place beside the approach line, so one that is cleared can pass those that are not
  const from = pts[pts.length-1] || off(e.out, e.face, 3000), dO = dist(from, e.out); let wait = null; if (dO > 2300 && (!keepS || dist(me, e.out) > 2600)) { const W = e.wait.reduce((a, b) => dist(from, b) < dist(from, a) ? b : a); wait = off(W, W[2], slotOf(v)*250); pts.push([...wait, 450]); }
  pts.push([...e.out, 700], [...e.mid, 320], sw[0]);
  const t = track(pts, 600), sE = nearestS(t.path, e.mid)[0]; t.sE = sE; t.lim = [[sE - 7400, 17*k], [sE - 3900, 13*k], [sE - 1600, 11*k], [sE - 250, 9.5], [sE + 120, 7]];
  v.legs = [t, swing(P.h)]; if (b.at) v.legs.push(track([sw[0], P.p], 50, [[0, 3.2], [Math.max(0, dist(sw[0], P.p) - 90), 1.6]], -1)); else for (let i = 0; i < sw.length; i++) v.legs.push(shift(sw[i], sw[i+1] || P.p, P.h, i + 1 < sw.length ? 2 : 1.3));
  const old = id => !!(g0.find(g => g.id === id) || {}).open; v.gates = [gate('hold', 0, wait ? nearestS(t.path, wait)[0] : sE - 2600, old('hold') || (keepS && !wait && v.m.v > 1 && dist(me, e.out) < 1500)), gate('enter', 0, sE - 950, old('enter'))];
}
// and out again
function planOut(v, keepS){
  const b = berthOf(v.berth), e = PORT.entrances[v.ent], T = v.T, k = fogK(), g0 = v.gates, old = id => !!(g0.find(g => g.id === id) || {}).open;
  if (keepS && v.passed) { const me = pos(v), t = track([me, off(me, v.m.h, Math.max(200, v.m.v*40)), ...v.wps], 900, [[0, v.passed > S.t - 300 ? 12*k : 99]]); t.stop = false; v.legs = [t]; v.m.i = 0; v.m.s = 0; v.gates = []; return; }
  const sw = swingPt(b, T), P = berthPose(b, T); let legs = [], from = P.p, h = P.h; if (!b.at) { const q = [...sw].reverse(); if (q.length > 1) q.pop(); for (const p of q) { legs.push(shift(from, p, h, 1.8)); from = p; } if (Math.abs(angDiff(h, brg(from, e.mid))) > 55) { h = brg(from, e.mid); legs.push(swing(h)); } }
  const pts = b.at ? [P.p, [...off(b.at, b.out, b.swing + 90), 190]] : [from];     // clear of the pier head before the stern swings
  pts.push([...e.mid, 320], [...e.away, 700], ...v.wps); const t = track(pts, 800), sE = nearestS(t.path, e.mid)[0]; t.stop = false; t.sE = sE;
  t.lim = [[0, b.at ? 4 : 6], [b.at ? T.loa*.8 : 60, 7.5], [sE - 120, 10], [sE + 700, 14*k], [sE + 2600, 30*k]]; legs.push(t); v.legs = legs; v.gates = [gate('letgo', 0, 0, old('letgo')), gate('exit', legs.length - 1, sE - 360, old('exit'))]; v.m.i = 0; v.m.s = 0;
}
const wpsIn = r => PORT.routes[r].far.map(p => p.slice()), wpsOut = r => PORT.routes[r].back.map(p => p.slice());
function legTime(v, leg, s0, s1 = leg.L){ let t = 0, s = s0; const vs = (v.order || v.T.vs)*KN; const L = [...leg.lim, [1e9, 0]]; while (s < s1 - 1) { let cap = vs, next = s1; for (const [a, kn] of L) { if (a <= s) cap = Math.min(vs, kn*KN); else { next = Math.min(next, a); break; } } t += (next - s)/Math.max(cap, .5); s = next; } return t; }
const etaEnt = v => v.legs[0] && v.legs[0].sE && v.m.i === 0 && v.leg !== 'DEP' ? S.t + legTime(v, v.legs[0], v.m.s, v.legs[0].sE) : null;
function etaBerth(v){ if (v.fastAt) return v.fastAt; if (v.kind === 'yacht' || !v.visit || v.leg !== 'ARR') return v.arr || S.t; const e = etaEnt(v); return e ? e + 760 : S.t + 420; }
function spawnVisit(vis){
  const d = PORT.ships[vis.ship], T = d ? { loa: d[1], beam: d[2], dr: d[3] } : { loa: vis.o.loa, beam: vis.o.beam, dr: vis.o.dr }; const b = berthOf(vis.berth);
  const v = mkShip({ kind: vis.kind, n: vis.ship, c: d ? d[0] : vis.code, op: vis.op, T, visit: vis, leg: 'ARR', berth: vis.berth, ent: b.ent, freq: 'CH', from: vis.from, to: vis.to, arr: vis.arr, dep: vis.dep, pec: vis.kind === 'ferry', pob: vis.kind === 'cruise' ? Math.round(T.loa*9) : vis.kind === 'ferry' ? 180 + Math.floor(rand()*900) : 14 }); vis.st = 'sea';
  v.wps = wpsIn(vis.from); planIn(v); const [x, y, h] = at(v.legs[0].path, 0); Object.assign(v.m, { x, y, h, cog: h, v: v.T.vs*KN }); return v;
}
const runIn = (vis) => { const k = CLS[vis.kind]; const R = PORT.routes[vis.from].far; let L = 0; for (let i = 1; i < R.length; i++) L += dist(R[i-1], R[i]); return L/(k.vs*KN) + 1400; };
function needPilot(v){ return !v.pec && !v.small && v.T.loa > 80; }
function tugsNeeded(v){ if (v.small) return 0; const w = Math.max(S.wx.kn, S.wx.gust*.82); const q = { ferry: [39, 47], cruise: [22, 31], cargo: [0, 24], coaster: [27, 60] }[v.kind]; return !q ? 0 : w >= q[1] ? 2 : w >= q[0] ? 1 : 0; }
// ── talk ──
function say(who, text, v, kind){ S.log.push({ t: S.t, who, text, v: v && v.id, kind: kind || '' }); if (S.log.length > 260) S.log.shift(); if (v) v.log.push([S.t, who, text]); if (typeof onSay === 'function') onSay(who, text, v, kind); }
const ship = (v, text, k) => say(v.n, text, v, k || 'ship'), ctl = (pos, text, v) => say(PORT.channels[pos][0], text, v, 'ctl'), note = (text, k, v) => say('', text, v, k || 'note');
function need(v, k, pos, label){ if (v.need && v.need.k === k) return false; v.need = { k, pos, label, t: S.t }; return true; }
const met = (v, k) => { if (v.need && (!k || v.need.k === k)) { if (S.seat[v.need.pos] === 'me' && S.st) answered(v); const w = S.t - v.need.t; if (S.seat[v.need.pos] === 'me' && w < 90) S.score.pts += 2; v.need = null; } };
function incident(text, pts, v){ S.score.inc++; S.score.pts -= pts; S.inc.push({ t: S.t, text, pts }); note(text, 'bad', v); }
const short = v => v.n;
// ── who has an entrance: one direction at a time ──
function usingEnt(e, dir){ return S.ships.filter(v => v.ent === e && !v.small && (dir === 'in' ? v.leg === 'ARR' && v.clr.enter && !v.passed : v.leg === 'DEP' && v.clr.exit && !v.passed)); }
function signal(e, side){     // what the port signals show on each side: R stop, W proceed when told (green white green), F emergency
  const M = S.ent[e].mode; if (M === 'shut') return 'F'; if (M !== 'auto') return (M === 'in') === (side === 'out') ? 'W' : 'R'; return usingEnt(e, side === 'out' ? 'in' : 'out').length || S.ships.some(v => v.small && v.ent === e && !v.passed && (side === 'out' ? v.leg === 'ARR' && v.clr.enter : v.leg === 'DEP' && v.clr.exit)) ? 'W' : 'R'; }
// Port Control can set the signals by hand: auto follows the clearances, in and out keep the entrance for one direction, shut closes it
function setSignal(e, mode){
  const E = S.ent[e], was = E.mode; if (!E || !['auto', 'in', 'out', 'shut'].includes(mode)) return [false, 'Set the signals to automatic, in, out or closed.']; if (was === mode) return [true, ''];
  const stop = mode === 'in' ? usingEnt(e, 'out') : mode === 'out' ? usingEnt(e, 'in') : mode === 'shut' ? [...usingEnt(e, 'in'), ...usingEnt(e, 'out')] : [], on = [];
  for (const v of stop) { const r = command(v, 'HOLD'); if (!r[0]) on.push(v.n); } if (on.length && mode !== 'shut') return [false, `${on.join(' and ')} cannot stop now. Change the signals when it is through.`];
  E.mode = mode; const T = { auto: 'signals follow the clearances again', in: 'signals set for ships coming in. Nobody may leave', out: 'signals set for ships leaving. Nobody may enter', shut: 'closed to all ships' }[mode];
  ctl('PC', `All ships, Dover Port Control. ${entN(e)}: ${T}.`.replace('Dover Port Control', PORT.channels.PC[0])); return [true, on.length ? `${entN(e)} closed. ${on.join(' and ')} is too close to stop and will finish.` : '']; }
// would this ship, sent now, pass too close to anyone?
function probe(v, open, delay = 0){
  const A = lookAhead(v, 1500, 10, open, delay); for (const o of S.ships) {
    if (o.id === v.id || o.gone || o.small || o.kind === 'ship' || dist(pos(o), PORT.centre) > 5200 || (o.st === 'ALONGSIDE' && !o.clr.letgo && o.berth !== v.berth)) continue;
    const B = o.legs.length ? lookAhead(o, 1500, 10) : null;
    for (let k = 0; k < A.length; k++) { const a = A[k], b = B ? B[Math.min(k, B.length - 1)] : [0, o.m.x, o.m.y, o.m.h]; if (Math.hypot(a[1] - b[1], a[2] - b[2]) > 600) continue;
      const still = o.m.v < .1 && (!B || B.length < 2 || dist([B[0][1], B[0][2]], [b[1], b[2]]) < 2); if (dist([a[1], a[2]], [v.m.x, v.m.y]) < 3) continue; const g = hullGap(v.T, a.slice(1), o.T, b.slice(1)); if (g < (still ? 6 : 55)) return { o, g: Math.max(0, g), t: a[0] }; } }
  return null;
}
// ── clearances: each returns [ok, text]. The same code answers the buttons, the command line, the microphone and the AI ──
function warnOnce(v, k, text){ if (v.ask && v.ask.k === k && S.t - v.ask.t < 60*Math.max(1, S.speed/2)) { v.ask = null; return null; } v.ask = { k, t: S.t }; return [false, text + ' Give it again to override.']; }
const CMD = {
  ACK(v){ if (!v.need || !['REPORT', 'OUTCALL', 'INFO'].includes(v.need.k)) return [false, 'Nothing to acknowledge.']; const k = v.need.k; met(v); ctl('CH', k === 'REPORT' ? `${short(v)}, Channel VTS. Information: identified on radar, ${nmTo(v).toFixed(0)} miles from Dover. ${trafficLine(v)} Visibility ${visTxt()}.` : `${short(v)}, Channel VTS. Information: ${trafficLine(v)} Good watch.`, v); ship(v, 'Channel VTS, thank you, standing by eleven.'); return [true]; },
  PORT(v){ if (v.leg !== 'ARR' || v.freq !== 'CH') return [false, 'Only for ships inbound on Channel 11.']; met(v); v.freq = 'PC'; v.st = 'APPR'; ctl('CH', `${short(v)}, contact ${PORT.channels.PC[0]} on Channel ${PORT.channels.PC[1]}.`, v); ship(v, `Changing to ${PORT.channels.PC[1]}.`); v.callAt = S.t + 15; return [true]; },
  CHAN(v){ if (v.leg !== 'DEP' || v.freq !== 'PC' || !v.passed) return [false, 'Only once a ship is clear of the entrance, outbound.']; met(v); v.freq = 'CH'; ctl('PC', `${short(v)}, you are clear of port limits. Contact Channel VTS on Channel 11. Good watch.`, v); ship(v, 'Channel eleven. Good watch.'); v.outAt = S.t + 40; return [true]; },
  BERTH(v, id){ const b = berthOf(String(id || '').toUpperCase()), vis = v.visit; if (!b || !vis) return [false, 'No such berth here.']; if (v.leg !== 'ARR' || v.m.i > 0 || v.passed) return [false, 'Too late to change the berth.']; const k = v.kind === 'coaster' ? 'cargo' : v.kind;
    if (b.loa < v.T.loa) return [false, `${bName(b)} takes ships up to ${b.loa} m.`]; if (b.k !== k && !(k === 'ferry' && b.k === 'layby')) return [false, `${bName(b)} is not for this kind of ship.`]; if (S.out[b.id] > S.t) return [false, `${bName(b)} is out of service until ${hm(S.out[b.id])}.`];
    const o = berthClash(b.id, v); if (o) { const w = warnOnce(v, 'B' + id, `${o.ship} is planned on ${bName(b)} at that time.`); if (w) return w; } vis.berth = v.berth = b.id; if (b.ent !== v.ent) v.ent = b.ent; replan(v); if (v.freq === 'PC') { ctl('PC', `${short(v)}, your berth is now ${bName(b)}.`, v); ship(v, `${bName(b)}, understood.`); } if (typeof termBerth === 'function') termBerth(v); return [true, `${v.n}: ${bName(b)}`]; },
  PLAN(v){      // the passage plan: berth, entrance, track, pilot and tugs, and the ship's turn
    if (v.leg !== 'ARR' || v.freq !== 'PC') return [false, v.freq === 'CH' ? `${v.n} is still with Channel VTS.` : 'Only for ships coming in.']; if (v.small) return [false, 'Small craft only need leave to enter.']; if (v.kind === 'shelter') return [false, 'Give it an anchorage.'];
    const b = berthOf(v.berth); if (S.out[b.id] > etaBerth(v)) return [false, `${bName(b)} is out of service until ${hm(S.out[b.id])}. Give another berth.`]; const o = berthClash(b.id, v); if (o && !(S.ships.find(s => s.visit === o) || {}).clr?.letgo) { const w = warnOnce(v, 'P', `${o.ship} has ${bName(b)} until ${hm(visT(o)[1])}.`); if (w) return w; }
    met(v); v.clr.plan = true; v.held = false; if (needPilot(v) && !v.pilot) callPilot(v); v.tugReq = Math.max(tugsNeeded(v), v.tugs.length); const ahead = S.ships.filter(s => s !== v && s.leg === 'ARR' && !s.small && s.clr.plan && !s.passed && (etaEnt(s) || 0) < (etaEnt(v) || 0)).length;
    ctl('PC', `${short(v)}, Dover Port Control. Your plan is approved: ${bName(b)}, ${entN(v.ent)}, number ${ahead + 1}. Wind ${deg3(S.wx.dir)}, ${Math.round(S.wx.kn)} knots, gusting ${Math.round(S.wx.gust)}. ${streamTxt(v.ent)}${v.pilotReq ? ' Pilot boards at the waiting area.' : ''}${v.tugReq ? ` ${v.tugReq} tug${v.tugReq > 1 ? 's' : ''} will meet you inside.` : ''} Call again at two miles.`, v); ship(v, `${bName(b)}, ${PORT.entrances[v.ent].n} Entrance, number ${ahead + 1}. Will call at two miles.`); return [true]; },
  ENTER(v, _, auto){
    if (v.leg !== 'ARR' || v.freq !== 'PC') return [false, v.freq === 'CH' ? `${v.n} is still with Channel VTS.` : 'Only for ships coming in.']; if (v.clr.enter) return [false, 'Already cleared in.']; if (!v.small && !v.clr.plan) return [false, 'Approve its passage plan first.']; if (v.anch && v.anch.a.id !== 'H') return [false, 'It is going to an outside anchorage.'];
    { const q = berthStop(v); if (q) return [false, q]; } if (S.ent[v.ent].mode === 'shut') return [false, `You have closed the ${entN(v.ent)}.`]; if (S.ent[v.ent].mode === 'out') return [false, `The signals at the ${entN(v.ent)} are set for ships leaving.`]; const cl = usingEnt(v.ent, 'out').filter(o => !v.small || etaLeave(o) < 400); if (cl.length) return [false, `The signals are locked: ${cl[0].n} is cleared out through the ${entN(v.ent)}.`];
    if (needPilot(v) && v.pilot !== 'on') { callPilot(v); return [false, 'The pilot is not on board yet.']; }
    if (!v.small) { const o = S.ships.find(s => s !== v && s.berth === v.berth && (s.st === 'ALONGSIDE' || (s.leg === 'ARR' && s.passed)) && s.visit); if (o && !(o.clr.letgo)) return [false, `${bName(berthOf(v.berth))} is still occupied by ${o.n}.`];
      const tn = tugsNeeded(v); v.tugReq = tn; if (v.tugs.length < tn) { reqTugs(v); if (v.tugs.length < tn) return [false, `The master needs ${tn} tug${tn > 1 ? 's' : ''} in this wind, and ${S.craft.filter(c => freeTug(c)).length} are free.`]; }
      if (S.wx.kn > 52) return [false, 'The master will not enter in this wind.']; const p = probe(v, ['hold', 'enter']); if (p) { const w = warnOnce(v, 'E', `It would pass ${p.o.n} at ${Math.round(p.g)} m, ${Math.round(p.t/60)} minutes from now.`); if (w) return w; } }
    met(v); v.clr.enter = S.t; v.held = false; setGate(v, 'hold', true); setGate(v, 'enter', true); v.st = v.small ? v.st : 'INB';
    ctl('PC', v.small ? `${short(v)}, you may enter through the ${entN(v.ent)}. Keep clear of ferries${v.anch ? `, and anchor in the ${v.anch.a.n}` : ', then call the marina on Channel 80'}.` : `${short(v)}, instruction: you may enter through the ${entN(v.ent)}. Signals are green, white, green. Proceed to ${bName(berthOf(v.berth))}.`, v); ship(v, `Entering through the ${PORT.entrances[v.ent].n}${v.small ? '' : `, for ${bName(berthOf(v.berth))}`}.`); return [true]; },
  LETGO(v){ return depart(v, false); }, SAIL(v){ return depart(v, true); },
  HOLD(v){ if (v.freq !== 'PC' && v.freq !== 'CH') return [false, 'Not on frequency.'];
    if (v.leg === 'ARR') { const g = v.gates.filter(g => g.leg === v.m.i && g.s > v.m.s + stopDist(v)); if (!g.length) return [false, 'Too close in to stop safely.']; g.forEach(x => x.open = false); v.clr.enter = 0; if (g.some(x => x.id === 'hold')) { v.held = true; } ctl('PC', `${short(v)}, instruction: do not enter. Wait ${g[0].id === 'hold' ? 'in the waiting area' : 'outside the entrance'}.`, v); ship(v, 'Holding. Will wait for your call.'); v.need = null; v.waitAt = S.t; return [true]; }
    if (v.leg === 'DEP' && !v.passed) { const g = v.gates.find(g => g.id === 'exit'); if (v.st === 'ALONGSIDE') { if (!v.clr.letgo) return [false, 'Still alongside.']; v.clr.letgo = v.clr.exit = 0; v.gates.forEach(x => x.open = false); v.leg = 'DEP'; need(v, 'SAIL', 'PC', 'Ready to sail'); } else { if (v.m.i === g.leg && g.s < v.m.s + stopDist(v)) return [false, 'Too close to the entrance to stop safely.']; g.open = false; v.clr.exit = 0; need(v, 'EXIT', 'PC', 'Holding inside'); } ctl('PC', `${short(v)}, instruction: wait, do not leave the harbour.`, v); ship(v, 'Holding.'); return [true]; } return [false, 'Nothing to hold.']; },
  SPEED(v, kn){ kn = +kn; if (!(kn >= 3 && kn <= 30)) { v.order = 0; } else v.order = Math.min(kn, v.T.vs + 2); if (v.kind === 'ship') return [false, 'Ships passing through only take information and advice.']; ctl(v.freq === 'PC' ? 'PC' : 'CH', v.order ? `${short(v)}, advice: reduce to ${v.order} knots${etaEnt(v) ? ', to arrive at the entrance at ' + hm(etaEnt(v)) : ''}.`.replace('reduce to', v.m.v/KN < v.order - .5 ? 'make' : 'reduce to') : `${short(v)}, resume normal speed.`, v); ship(v, v.order ? `${v.order} knots.` : 'Resuming normal speed.'); return [true]; },
  TUGS(v, n){ n = clamp(Math.round(+n || 0), 0, 2); v.tugWant = n; while (v.tugs.length > n) { const t = v.tugs.pop(); t.job = null; } reqTugs(v, n); return [v.tugs.length >= n, v.tugs.length >= n ? `${n} tug${n === 1 ? '' : 's'} for ${v.n}` : 'No more tugs are free.']; },
  ANCHOR(v, id){ id = String(id || '').toUpperCase(); const a = PORT.anchorages.find(a => a.id === id[0]), n = +id.slice(1) - 1; if (!a) return [false, 'No such anchorage.']; if (!(v.kind === 'shelter' || v.shel || v.small || (v.leg === 'ARR' && !v.passed && v.m.i === 0))) return [false, 'It is not looking for an anchorage.'];
    const i = a.at[n] ? n : a.at.findIndex((_, i) => !anchUsed(a, i, v)); if (i < 0 || anchUsed(a, i, v)) return [false, `${a.n} ${id} is taken.`]; if (v.T.loa > a.max) return [false, `${a.n} is for ships up to ${a.max} m.`]; if (a.in && !v.shel && !v.small) return [false, 'The outer harbour is for small craft.']; met(v); if (v.visit && !v.was) { v.was = v.freq; v.clr = {}; } toAnchor(v, a, i);
    ctl(v.freq === 'PC' ? 'PC' : 'CH', `${short(v)}, information: anchor at ${a.n}, position ${a.id}${i + 1}, bearing ${deg3(brg(pos(v), a.at[i]))}, ${(dist(pos(v), a.at[i])/NM).toFixed(1)} miles.${sheltered(a) ? '' : ' It is open to this wind.'} Report when brought up.`, v); ship(v, `Anchorage ${a.id}${i + 1}, will report when anchored.`); return [true]; },
  WEIGH(v){ if (v.st !== 'ANCHORED') return [false, 'Not at anchor.']; met(v); ctl(v.freq === 'PC' ? 'PC' : 'CH', `${short(v)}, you may weigh anchor and proceed. ${trafficLine(v)}`, v); ship(v, 'Weighing anchor, thank you.'); leaveAnchor(v); return [true]; },
  WARN(v){ if (!v.rogue) return [false, 'It is where it should be.']; if (v.need && v.need.k !== 'WARN' && v.need.k !== 'INTRUDE') return [false]; met(v); const in_ = v.kind === 'yacht' || v.kind === 'fishing'; ctl(in_ ? 'PC' : 'CH', in_ ? `${short(v)}, warning: you are in the approach to the ${entN(v.ent)} without permission. Turn away to the south now.` : `${short(v)}, warning: you are in the wrong lane of the separation scheme. Alter course to starboard and leave it.`, v); ship(v, 'Sorry, altering course now.'); v.rogue = false; if (v.fix) FIXES[v.fix](v); S.score.pts += 5; return [true]; },
  ASSIST(v){ if (!v.nuc) return [false, 'It is not in difficulty.']; const t = S.craft.find(c => freeTug(c)); if (!t) return [false, 'No tug is free.']; t.job = { v, k: 'assist' }; v.tugs.push(t); met(v, 'NUC'); ctl('PC', `${short(v)}, ${t.n} is on the way to you. Keep me informed.`, v); ship(v, 'Thank you, standing by for the tug.'); return [true]; },
  ROUTE(v, pts){ if (v.st === 'ALONGSIDE' && v.leg === 'ARR' && v.visit) { v.nextWps = pts; return [true, `${v.n}: track out saved for its sailing.`]; } if (!v.wps) return [false, 'It has no plan to change.']; if (v.kind === 'ship') return [false, 'Ships passing through only take information and advice.']; if (v.passed && v.leg === 'ARR') return [false, 'Already in the harbour.']; v.wps = pts; replan(v, true); if (moving(v) || v.leg === 'ARR') { ctl(v.freq === 'PC' ? 'PC' : 'CH', `${short(v)}, advice: new track, ${pts.length} waypoint${pts.length > 1 ? 's' : ''}, first course ${deg3(brg(pos(v), pts[0] || PORT.entrances[v.ent].out))}.`, v); ship(v, 'New track received, altering now.'); } return [true]; },
  RAMP: v => termCmd(v, 'RAMP'), UNLOAD: v => termCmd(v, 'UNLOAD'), LOAD: v => termCmd(v, 'LOAD'), CLOSE: v => termCmd(v, 'CLOSE') };
function setGate(v, id, o){ const g = v.gates.find(g => g.id === id); if (g) g.open = o; }
const stopDist = v => v.m.v*v.m.v/(2*v.T.dec*.8) + 25;
function etaLeave(v){ const g = v.legs[v.legs.length-1]; if (!g || !g.sE) return 1e9; let t = 0; for (let i = v.m.i; i < v.legs.length - 1; i++) t += 120; return t + legTime(v, g, v.m.i === v.legs.length - 1 ? v.m.s : 0, g.sE); }
function depart(v, out){
  const inside = v.st !== 'ALONGSIDE'; if (v.leg !== 'DEP' || v.passed) return [false, v.st === 'ALONGSIDE' ? 'It is not ready to sail yet.' : 'Only for ships leaving.']; if (v.freq !== 'PC') return [false, 'It is not on your channel.']; if (v.small) out = true; { const q = berthStop(v); if (q && v.st === 'ALONGSIDE') return [false, q]; }
  if (out && S.ent[v.ent].mode === 'shut') return [false, `You have closed the ${entN(v.ent)}.`]; if (out && S.ent[v.ent].mode === 'in') return [false, `The signals at the ${entN(v.ent)} are set for ships coming in.`]; if (S.shutDest[v.to] > S.t) return [false, `${routeN(v.to)} is closed until ${hm(S.shutDest[v.to])}.`]; if (out && v.clr.exit) return [false, 'Already cleared.'];
  if (!v.small) { if (needPilot(v) && v.pilot !== 'on') { callPilot(v); return [false, 'The pilot is on the way to the ship.']; } const tn = tugsNeeded(v); v.tugReq = tn; if (v.tugs.length < tn) { reqTugs(v, tn); if (v.tugs.length < tn) return [false, `The master needs ${tn} tug${tn > 1 ? 's' : ''} in this wind.`]; } }
  if (out) { const cl = usingEnt(v.ent, 'in').filter(o => !v.small || (etaEnt(o) || S.t) - S.t < 300); if (cl.length) return [false, `The signals are locked: ${cl[0].n} is cleared in through the ${entN(v.ent)}.`]; }
  if (!v.small) { const p = probe(v, out ? ['letgo', 'exit'] : ['letgo']); if (p) { const w = warnOnce(v, 'S' + out, `It would pass ${p.o.n} at ${Math.round(p.g)} m, ${Math.round(p.t/60)} minutes from now.`); if (w) return w; } }
  met(v); v.clr.letgo = v.clr.letgo || S.t; setGate(v, 'letgo', true); if (out) { v.clr.exit = S.t; setGate(v, 'exit', true); }
  ctl('PC', inside ? `${short(v)}, you may leave through the ${entN(v.ent)}. Signals are green, white, green.` : out ? `${short(v)}, you may let go and sail through the ${entN(v.ent)}. Wind ${deg3(S.wx.dir)}, ${Math.round(S.wx.kn)} knots. ${streamTxt(v.ent)}` : `${short(v)}, you may leave the berth. Wait inside the ${entN(v.ent)}.`, v); ship(v, inside ? `Leaving through the ${PORT.entrances[v.ent].n}.` : out ? `Letting go, sailing through the ${PORT.entrances[v.ent].n}.` : 'Letting go, will wait inside.'); return [true]; }
function command(v, k, arg){ const f = CMD[k]; if (!f) return [false, 'Unknown instruction.']; if (!v) return [false, 'Which ship?']; if (v.gone) return [false, 'It has gone.']; const r = f(v, arg) || [true]; if (S.lesson && r[0]) S.lesson.did(k, v, arg); return r; }
const visTxt = () => S.wx.vis < 1900 ? `${Math.round(S.wx.vis/100)*100} metres` : `${Math.round(S.wx.vis/NM)} miles`;
function streamTxt(e){ const E = PORT.entrances[e], [r, d] = streamAt(...E.out); return r < .4 ? 'Slack water at the entrance.' : `The stream sets ${deg3(d)} at ${r.toFixed(1)} knots across the entrance.`; }
function trafficLine(v){ let b = null; for (const o of S.ships) { if (o === v || o.gone || !moving(o) || !moving(v)) continue; const [d, t] = cpa(v.m, o.m); if (d < 1500 && t > 60 && t < 2400 && (!b || t < b.t)) b = { o, d, t }; } return b ? `Traffic: ${b.o.n}, bearing ${deg3(brg(pos(v), pos(b.o)))}, ${(dist(pos(v), pos(b.o))/NM).toFixed(1)} miles, closest at ${(b.d/NM).toFixed(1)} miles in ${Math.round(b.t/60)} minutes.` : 'No close traffic.'; }
// the waypoints it has not reached yet
function restWps(v){ const l = v.legs[v.m.i], w = v.wps || []; if (!l || l.k !== 'track' || v.st === 'ALONGSIDE') return w.slice(); return w.filter(p => { const [s, d] = nearestS(l.path, p); return s > v.m.s + Math.max(250, v.m.v*45) || d > 3000; }); }
function replan(v, fresh){ if (!fresh) v.wps = restWps(v); if (v.leg === 'ARR' && v.visit && !v.passed) { const o = v.clr.enter; if (o && v.ent) v.clr.enter = o; planIn(v, true); v.m.i = 0; v.m.s = 0; } else if (v.leg === 'DEP') { if (v.passed) planOut(v, true); else if (v.st === 'ALONGSIDE') planOut(v); else { const t = v.legs[v.legs.length-1], e = PORT.entrances[v.ent]; if (v.m.i === v.legs.length - 1) { const n = track([pos(v), off(pos(v), v.m.h, 40), [...e.mid, 320], [...e.away, 700], ...v.wps], 800), sE = nearestS(n.path, e.mid)[0], d = sE - t.sE + v.m.s; n.stop = false; n.sE = sE; n.lim = t.lim.map(([s, k]) => [s - t.sE + sE, k]); v.gates.forEach(g => { if (g.id === 'exit') g.s = sE - 360; }); v.legs[v.m.i] = n; v.m.s = 0; } } } else if (v.anch) toAnchor(v, v.anch.a, v.anch.i, v.wps); }
// ── pilots, tugs and the other harbour craft ──
function callPilot(v){ v.pilotReq = true; const b = S.craft.find(c => c.k === 'pilot'); if (v.pilot) return; v.pilot = 'asked'; if (v.leg === 'DEP') { v.pilotT = S.t + rnd(150, 420); return; } (b.q = b.q || []).push(v); }
function reqTugs(v, n){ const tn = n ?? Math.max(tugsNeeded(v), v.tugWant || 0); v.tugReq = tn; const f = S.craft.filter(c => freeTug(c)); if (f.length < tn - v.tugs.length) return; while (v.tugs.length < tn) { const t = f.shift(); t.on = false; t.job = { v, k: 'berth' }; v.tugs.push(t); } }
// a port can call in more tugs for a gale: there already when one is forecast, in from sea when the wind gets up, and away again after
const tugWind = () => Math.max(S.wx0.kn, S.wx0.gust*.82);
function galeTugs(first){
  const G = PORT.craft.gale; if (!G) return; const w = tugWind(), X = S.craft.filter(c => c.extra);
  if (w >= G.at[0]) { if (!X.length) { G.tugs.forEach((t, i) => { const p = first ? [t.x, t.y] : [G.sea[0] + i*90, G.sea[1] - i*60]; S.craft.push({ k: 'tug', extra: true, ...t, x: p[0], y: p[1], hx: t.x, hy: t.y, hh: t.h, v: 0, job: null }); }); note(first ? `Gale: ${G.tugs.length} more tugs are standing by, ${S.craft.filter(c => c.k === 'tug').length} in all.` : `${G.tugs.length} more tugs are on the way for the gale. They come in from the east.`); }
    for (const c of X) if (c.off) { const t = G.tugs.find(t => t.n === c.n); c.off = false; c.hx = t.x; c.hy = t.y; } }
  else if (w < G.at[1]) { for (const c of X) if (!c.off && !c.job) { c.off = true; [c.hx, c.hy] = G.sea; } S.craft = S.craft.filter(c => !(c.off && dist([c.x, c.y], G.sea) < 150)); }
}
const freeTug = c => c.k === 'tug' && !c.job && !c.off;
function freeTugs(v){ for (const t of v.tugs) t.job = null; v.tugs = []; }
// small craft find their way between points of open water: both sides of each entrance, and PORT.craft.via
let VIA = null;
const wet = (a, b, ea, eb) => { const d = dist(a, b); if (d <= ea + eb) return true; const p = k => [lerp(a[0], b[0], k/d), lerp(a[1], b[1], k/d)]; return !lineOnLand(p(ea), p(d - eb), 8); };
function wayBy(a, b){     // the turning points from a to b, without b. The last few metres may be beside a quay
  if (wet(a, b, 15, 25)) return [];
  if (!VIA) { const P = [...(PORT.craft.via || [])]; for (const e of Object.values(PORT.entrances)) P.push(off(e.mid, e.face + 180, 160), e.mid, off(e.mid, e.face, 300)); VIA = { P, E: P.map(p => P.map(q => wet(p, q, 0, 0) ? dist(p, q) : 1e9)) }; }
  const { P, E } = VIA, n = P.length, D = P.map(p => wet(a, p, 15, 0) ? dist(a, p) : 1e9), from = P.map(() => -1), done = P.map(() => false), end = P.map(p => wet(p, b, 0, 25) ? dist(p, b) : 1e6 + dist(p, b)*9);
  if (!D.some(d => d < 1e9)) P.forEach((p, k) => D[k] = 1e5 + dist(a, p)*9);
  for (;;) { let k = -1; for (let i = 0; i < n; i++) if (!done[i] && D[i] < 1e9 && (k < 0 || D[i] < D[k])) k = i; if (k < 0) break; done[k] = true; for (let i = 0; i < n; i++) if (D[k] + E[k][i] < D[i]) { D[i] = D[k] + E[k][i]; from[i] = k; } }
  let k = 0; for (let i = 1; i < n; i++) if (D[i] + end[i] < D[k] + end[k]) k = i; const way = []; for (; k >= 0; k = from[k]) way.unshift(P[k]); return way; }
function craftStep(c, dt){
  let tx = c.hx, ty = c.hy, th = c.hh, kn = c.kn || 9, arrive = 12; const j = c.job;
  if (c.k === 'pilot') { if (!j && c.q && c.q.length) { const v = c.q.shift(); if (!v.gone && v.pilot === 'asked') c.job = { v, k: v.leg === 'DEP' ? 'dep' : 'arr' }; } }
  if (j && j.v && j.v.gone) { c.job = null; c.onJob = false; return; }
  const e = j && j.v && PORT.entrances[j.v.ent];
  if (j && j.to) { [tx, ty] = j.to; kn = j.kn; th = j.h ?? c.h; arrive = 5; }
  if (j && j.v) { const v = j.v, k = c.k === 'tug' ? v.tugs.indexOf(c) : 0;
    if (c.k === 'tug' && j.k === 'berth') { const ready = v.leg === 'ARR' ? v.clr.enter && (etaEnt(v) === null || etaEnt(v) - S.t < 420) : true; if (!ready) { /* waits at its berth */ } else if (v.leg === 'ARR' && !v.passed) { [tx, ty] = off(off(e.mid, e.face + 180, 330), e.face + 90, 75*(k ? 1 : -1)); } else { [tx, ty] = off(off(pos(v), v.m.h, (k ? -1 : 1)*v.T.loa*.36), v.m.h + 90*(tugSide(v)), v.T.beam/2 + 9); th = norm(v.m.h - 90*tugSide(v)); kn = 12; arrive = 3; c.on = dist([c.x, c.y], [tx, ty]) < 25; if (v.leg === 'DEP' && v.passed) c.job = null; } }
    if (c.k === 'tug' && j.k === 'assist') { [tx, ty] = off(pos(v), v.m.h + 90, v.T.beam/2 + 10); kn = 13; if (dist([c.x, c.y], [tx, ty]) < 60) v.towed = true; if (!v.nuc) c.job = null; }
    if (['fire', 'hold', 'push'].includes(j.k)) { [tx, ty] = j.k === 'push' ? sideOf(v, 2) : off(pos(v), v.m.h + 90, v.T.beam/2 + (j.k === 'fire' ? 30 : 12)); th = j.k === 'push' ? norm(v.m.h - 90*tugSide(v)) : v.m.h; kn = 13; arrive = 4; c.onJob = dist([c.x, c.y], [tx, ty]) < (j.k === 'fire' ? 80 : 16); }
    if (c.k === 'pilot') { if (j.k === 'dep') { [tx, ty] = off(pos(v), v.m.h + 90*tugSide(v), v.T.beam/2 + 8); kn = 14; if (dist([c.x, c.y], [tx, ty]) < 30) { j.w = (j.w || 0) + dt; if (j.w > 60) { v.pilot = 'on'; v.pilotReq = false; ship(v, 'Pilot on board.'); c.job = null; } } } else { [tx, ty] = off(pos(v), v.m.h + 90, v.T.beam/2 + 9); kn = 18; if (dist([c.x, c.y], [tx, ty]) < 60) { j.w = (j.w || 0) + dt; c.h = v.m.h; if (j.w > 100) { v.pilot = 'on'; v.pilotReq = false; ship(v, 'Pilot on board, ready to proceed.'); c.job = null; } } } }
    if (c.k === 'patrol') { [tx, ty] = off(pos(v), v.m.h + 180, 60); kn = 20; if (!v.rogue) c.job = null; } }
  // the shortest way there by water
  const me = [c.x, c.y], to = [tx, ty]; if (!c.way || S.t > c.wayT || dist(to, c.wayTo) > 25) { c.way = wayBy(me, to); c.wayTo = to; c.wayT = S.t + 20; } while (c.way.length && dist(me, c.way[0]) < 12) c.way.shift(); const goal = c.way[0] || to;
  const d = dist(me, goal), last = goal[0] === tx && goal[1] === ty, w = last ? Math.min(kn*KN, Math.sqrt(2*.15*Math.max(0, d - 1)) + (j && j.v && d > 3 ? j.v.m.v : 0)) : kn*KN; c.v += clamp(w - c.v, -.4*dt, .25*dt); if (d < 2) c.v = 0; const hb = d > arrive ? brg(me, goal) : th; c.h = norm(c.h + clamp(angDiff(c.h, hb), -7*dt, 7*dt)); const st = Math.min(d, c.v*dt); if (d > .2) { c.x += (goal[0] - c.x)/d*st; c.y += (goal[1] - c.y)/d*st; }
}
const tugSide = v => { const b = berthOf(v.berth); if (!b) return 1; const P = berthPose(b, v.T), q = b.at ? b.at : b.face; if (!b.at) return Math.sign(angDiff(b.hdg, b.nrm)) || 1; return ({ 2: -1, 3: 1, 5: -1, 6: 1, 7: 1, 8: -1, 9: 1 })[b.id] || 1; };
// ── shelter ──
const anchUsed = (a, i, v) => S.ships.some(s => s !== v && !s.gone && s.anch && s.anch.a === a && s.anch.i === i);
function sheltered(a){ const [f, t] = a.good, d = S.wx.dir; return t - f >= 360 || (f <= t ? d >= f && d <= t : d >= f || d <= t); }
const nearSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((p[0] - a[0])*dx + (p[1] - a[1])*dy)/(dx*dx + dy*dy || 1), 0, 1); return dist(p, [a[0] + dx*k, a[1] + dy*k]); };
function toAnchor(v, a, i, wps){
  const me = pos(v), g = a.at[i]; v.anch = { a, i }; v.shel = true; v.st = 'TOANCH'; v.fastAt = 0; let w = wps; if (!w) { w = []; if (a.in) { const e = PORT.entrances[v.ent = v.ent || 'W']; w = [e.out, e.mid, off(e.mid, e.face + 180, 350)]; } else if (nearSeg(PORT.centre, me, g) < 3600) { w = [[2600, -5400], [7200, -1600]]; if (g[0] < me[0]) w.reverse(); w = w.filter(p => dist(me, p) < dist(me, g) + 4000 && dist(p, g) < dist(me, g) + 1500); } else if (lineOnLand(me, g, 150)) w = [[9000, 600]]; if (!a.in && w.length && lineOnLand(w[0], g, 150)) w.push([8600, 5200]); }
  v.wps = w; const t = track([me, off(me, v.m.h, 120), ...w, g], v.small ? 60 : 500); t.sE = a.in ? nearestS(t.path, PORT.entrances[v.ent].mid)[0] : 0; t.lim = [[t.L - 2500, 9], [t.L - 700, 5]]; v.legs = [t]; v.m.i = 0; v.m.s = 0; v.gates = a.in ? [gate('enter', 0, t.sE - 500, !!v.clr.enter)] : []; v.leg = 'ARR'; if (a.in) v.freq = 'PC'; v.passed = a.in ? v.passed : 0; v.drag = v.dragP = 0; v.loose = false; }
function leaveAnchor(v){ v.st = 'SEA'; v.leg = 'DEP'; const a = v.anch.a; v.anch = null; v.passed = a.in ? 0 : S.t; v.shel = false; const nx = v.next || 'west'; v.to = v.to || nx; const e = PORT.entrances[v.ent]; if (v.visit && v.was) { v.leg = 'ARR'; v.passed = 0; v.freq = v.was; v.st = v.was === 'PC' ? 'APPR' : 'SEA'; v.wps = a.id === 'D' || a.id === 'M' ? [[8600, 3200], [5600, 700]] : [[1500, -4200]]; if (v.was === 'PC') v.callAt = S.t + 60; v.was = ''; v.held = false; replan(v, true); return; }
  const back = PORT.routes[nx].back.map(p => p.slice()); v.wps = a.in ? [off(e.mid, e.face + 180, 200), e.mid, e.out, ...back.slice(1)] : a.id === 'F' ? (nx === 'north' ? [[3600, -4800], ...back.slice(1)] : back.slice(2)) : nx === 'north' ? back.slice(3) : [[9200, 2600], [7200, -2600], ...back.slice(1)];
  const t = track([pos(v), ...v.wps], v.small ? 60 : 500); t.stop = false; t.sE = a.in ? nearestS(t.path, e.mid)[0] : 0; if (a.in) t.lim = [[0, 5], [t.sE + 400, 30]]; v.legs = [t]; v.m.i = 0; v.m.s = 0; v.gates = []; v.clr.exit = a.in ? S.t : 0; v.order = 0; }
// ── made-up names for ships passing through ──
const NAMES = ['Aurora Star', 'Baltic Crane', 'Cape Valiant', 'Delta Hope', 'Eastern Promise', 'Fjord Runner', 'Golden Meridian', 'Hansa Lübeck', 'Iberian Sun', 'Jutland Trader', 'Kestrel Bay', 'Lena River', 'Maersa Tide', 'Nordic Ivy', 'Orient Pearl', 'Pacific Lily', 'Queen Astrid', 'Rhine Spirit', 'Sable Point', 'Thames Courier', 'Ursa Major', 'Valletta Dawn', 'Westerhaven', 'Xanthe', 'Yellow Sea', 'Zeeland Pride', 'Amber Coast', 'Bright Horizon', 'Coral Trader', 'Dogger Light', 'Elbe Carrier', 'Frisian Lady', 'Grand Atlas', 'Humber Bridge', 'Ionian Breeze', 'Jade Empress', 'Kattegat', 'Lizard Point', 'Mistral', 'North Foreland'];
const YACHTS = ['Saltwind', 'Merry Dancer', 'Puffin', 'Blue Heron', 'Wavelength', 'Sea Holly', 'Tern', 'Moonraker', 'Curlew', 'Sandpiper', 'Windrush', 'Kittiwake', 'Driftwood', 'Solent Lass', 'Petrel'];
const THRU = [['Container ship', 300, 42, 18], ['Container ship', 210, 32, 16], ['Tanker', 245, 42, 12.5], ['Bulk carrier', 225, 32, 12], ['Car carrier', 200, 32, 16], ['General cargo', 110, 16, 12], ['General cargo', 88, 13, 10.5], ['Product tanker', 180, 32, 13], ['Gas carrier', 285, 44, 16]];
const freshName = L => { const u = S.ships.map(s => s.n), f = L.filter(n => !u.includes(n)); return f.length ? pick(f) : pick(L) + ' ' + Math.ceil(rnd(1, 9)); };
const codeOf = n => { const u = S.ships.map(s => s.c); let c = n.toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '').slice(0, 4); let k = 1; while (u.includes(c)) c = c.slice(0, 3) + (++k); return c; };
function spawnThru(dir, frac = 0){ const q = pick(THRU), n = freshName(NAMES), o = rnd(-700, 700), L = PORT.lanes[dir], v = mkShip({ kind: 'ship', typ: q[0], n, c: codeOf(n), leg: 'THRU', freq: 'CH', lane: dir, T: { loa: q[1], beam: q[2], dr: q[1]/24, vs: q[3]*rnd(.85, 1.08) } }); const t = track(L.map(([x, y]) => [x + o*.8, y - o*.6]), 1500); t.stop = false; v.legs = [t]; v.m.s = frac*t.L; v.m.v = v.T.vs*KN; const [x, y, h] = at(t.path, v.m.s); Object.assign(v.m, { x, y, h, cog: h }); v.calls = frac < .1 && rand() < .55; return v; }
function spawnYacht(out){ if (out && slots().length) { const v = putToSea(); if (v) return v; } const n = freshName(YACHTS), v = mkShip({ kind: rand() < .2 ? 'fishing' : 'yacht', n, c: codeOf(n), ent: PORT.marina.ent, freq: 'PC', leg: out ? 'DEP' : 'ARR', T: { loa: rnd(9, 14), beam: 4, dr: 2 } }), e = PORT.entrances[v.ent], M = PORT.marina.track;
  const sea = pick([[-3800, -3600], [-1200, -5200], [2600, -4700], [5200, -2600]]); const pts = out ? [...[...M].reverse(), e.out, sea] : [sea, e.out, ...M]; v.wps = []; const t = track(pts, 35); t.sE = nearestS(t.path, e.mid)[0]; t.lim = out ? [[0, 3.5], [t.sE, 6]] : [[t.sE + 500, 4]]; if (out) t.stop = false; v.legs = [t]; v.gates = [gate(out ? 'exit' : 'enter', 0, out ? t.sE - 330 : t.sE - 420)]; const [x, y, h] = at(t.path, 0); Object.assign(v.m, { x, y, h, cog: h }); v.st = out ? 'LEAVING' : 'APPR'; if (!out && slots().length) goHome(v); return v; }
function spawnShelter(){ const H = PORT.anchorages.find(a => a.in), big = rand() < .6 || H && S.ships.filter(v => v.small && v.shel).length >= H.at.length, n = freshName(big ? NAMES : YACHTS), from = S.wx.dir > 90 && S.wx.dir < 300 ? pick(['west', 'north', 'west']) : pick(['north', 'west']); const v = mkShip({ kind: big ? 'coaster' : rand() < .5 ? 'fishing' : 'yacht', n, c: codeOf(n), typ: big ? 'General cargo' : '', shel: true, leg: 'ARR', freq: big ? 'CH' : 'PC', ent: 'W', next: pick(['west', 'north']), T: big ? { loa: rnd(75, 145), beam: 16, dr: 5.5, vs: 9 } : { loa: 12, beam: 4, dr: 2, vs: 5.5 } });
  const R = big ? PORT.routes[from].far : [pick([[-3800, -3600], [-1200, -5200], [2600, -4700], [5200, -2600]]), PORT.entrances.W.out]; v.wps = R.map(p => p.slice()); const t = track(R, 300); v.legs = [t]; v.gates = [gate('wait', 0, t.L*(big ? .55 : .7))]; const [x, y, h] = at(t.path, 0); Object.assign(v.m, { x, y, h, cog: h, v: 3 }); v.st = 'SHELTER'; v.stay = rnd(1.2, 4)*3600; return v; }
// ── each ship's story, step by step ──
const quiet = v => S.seat[v.need ? v.need.pos : 'PC'] !== 'me';
function shipStep(v, dt){
  const e = PORT.entrances[v.ent], m = v.m;
  if (v.nuc) { const [cr, cd] = streamAt(m.x, m.y), h = (S.wx.dir + 180); if (!v.towed) { const p = off(off(pos(v), cd, cr*KN*dt), h, S.wx.kn*.02*KN*dt); if (!isLand(...p)) { m.x = p[0]; m.y = p[1]; } m.v = Math.max(0, m.v - .02*dt); } v.nuc -= dt; if (v.nuc <= 0) { v.nuc = 0; v.towed = false; met(v, 'NUC'); ship(v, 'Engines are running again. Ready to continue.'); freeTugs(v); replan(v); } return; }
  if (moving(v) && v.legs.length) { v.slow = v.guard || v.pause ? 0.0001 : v.avoid || 1; stepMotion(v, m, v.legs, v.gates, dt, v.slow); }
  if (S.tick % 10 < dt && moving(v) && m.v > .15) { v.trail.push([m.x, m.y, S.t]); if (v.trail.length > 720) v.trail.shift(); }
  if (v.leg === 'THRU') { if (v.calls && m.s > 2500) { v.calls = false; if (need(v, 'REPORT', 'CH', 'Reporting in')) ship(v, `Channel VTS, this is ${v.n}, ${v.typ.toLowerCase()}, ${Math.round(v.T.loa)} metres, draught ${v.T.dr.toFixed(1)}, ${v.lane === 'SW' ? 'south-west' : 'north-east'} bound.`); } if (m.i > 0 || m.s > v.legs[0]?.L - 200) v.gone = true; return; }
  const dE = e ? dist(pos(v), e.mid) : 1e9;
  if (v.leg === 'ARR') {
    if (v.shel) return shelterStep(v, dt);
    if (v.small) { if (boatStep(v)) return; if (!v.called && (v.home === undefined || v.legs[0].sE - m.s < 3400) && (v.called = S.t)) { ship(v, `Dover Port Control, yacht ${v.n}, two miles off, request to enter for the marina.`.replace('yacht', v.kind === 'fishing' ? 'fishing vessel' : 'yacht')); need(v, 'ENTER', 'PC', 'Wants to enter'); } if (!v.passed && m.s > v.legs[0].sE) v.passed = S.t; if (m.i > 0 && v.slot2 === undefined) { v.gone = true; S.score.mov++; S.score.yacht++; S.score.pts += 3; } return; }
    if (v.st === 'ALONGSIDE') return;
    if (v.freq === 'CH') { const d = nmTo(v); if (!v.called && m.s > 400) { v.called = S.t; if (v.fresh !== false && need(v, 'REPORT', 'CH', 'Reporting in')) ship(v, `Channel VTS, ${v.n}, from ${routeN(v.from)} to Dover, ETA ${hm(etaEnt(v))}.`); } if (d < 8.5 && !(v.need && v.need.k === 'TRANSFER')) { met(v, 'REPORT'); need(v, 'TRANSFER', 'CH', 'Hand to Port Control'); } if (d < 4.5) { v.freq = 'PC'; v.callAt = S.t; v.need = null; v.st = 'APPR'; } return; }
    if (v.callAt && S.t > v.callAt) { v.callAt = 0; v.st = 'APPR'; ship(v, `Dover Port Control, ${v.n}, ${nmTo(v).toFixed(1)} miles, ETA ${entN(v.ent)} ${hm(etaEnt(v))}, ${v.pob} persons, draught ${v.T.dr} metres${needPilot(v) ? ', pilot required' : ''}.`); if (!v.clr.plan) need(v, 'PLAN', 'PC', 'Needs a passage plan'); }
    if (!v.passed) {
      const s1 = v.legs[0].sE; if (v.clr.plan && !v.clr.enter && !v.held && !v.need && m.i === 0 && s1 - m.s < 4700 && (!needPilot(v) || v.pilot === 'on')) { ship(v, `Port Control, ${v.n}, ${((s1 - m.s)/NM).toFixed(1)} miles from the ${entN(v.ent)}, request to enter.`); need(v, 'ENTER', 'PC', 'Wants to enter'); }
      if (v.held && m.v < .5 && S.t - v.waitAt > 420 && !v.need) need(v, v.clr.plan ? 'ENTER' : 'PLAN', 'PC', 'Waiting outside');
      if (m.v < .3 && m.i === 0 && !v.clr.enter) v.waited = (v.waited || 0) + dt;
      if (m.i === 0 && m.s > s1) { v.passed = S.t; v.st = 'HARB'; if (!v.clr.enter) incident(`${v.n} entered without permission`, 20, v); } }
    else { if (m.i > 0 && v.st === 'HARB') { v.st = 'BERTHING'; v.linesAt = S.lines > 0 ? (S.lines--, v.hasLines = true, S.t + 60) : 0; }
      if (v.st === 'BERTHING' && !v.hasLines && S.lines > 0) { S.lines--; v.hasLines = true; v.linesAt = S.t + 150; }
      if (m.i >= v.legs.length && v.st === 'BERTHING') { if (!v.hasLines || S.t < v.linesAt) return; v.st = 'MOORING'; v.moorT = S.t + 150; m.v = 0; }
      if (v.st === 'MOORING' && S.t > v.moorT) allFast(v); }
    return; }
  if (v.leg === 'DEP') {
    if (v.small) { if (boatStep(v)) return; const L = v.legs[m.i]; if (!v.called && v.legs[v.legs.length-1].sE && !v.anchOut) { v.called = S.t; if (!v.clr.exit) { ship(v, `Dover Port Control, ${v.n}, leaving the marina, request to leave through the ${entN(v.ent)}.`); need(v, 'SAIL', 'PC', 'Wants to leave'); } } if (L && L.sE && m.s > L.sE && !v.passed) { v.passed = S.t; S.score.mov++; S.score.yacht++; S.score.pts += 3; } if (v.slot2 === undefined && (m.i >= v.legs.length || (v.passed && dE > 5200))) v.gone = true; return; }
    if (v.pilot === 'asked' && S.t > v.pilotT) { v.pilot = 'on'; v.pilotReq = false; ship(v, 'Pilot on board.'); }
    if (v.st === 'ALONGSIDE') { if (v.clr.letgo) { if (v.tugs.some(t => !t.on) && S.t - v.clr.letgo < 480) return; v.st = 'LEAVING'; v.fastOff = S.t; v.visit.st = 'gone'; if (v.hasLines) { v.hasLines = false; } ship(v, 'All gone and clear.'); if (typeof termLeft === 'function') termLeft(v); } return; }
    const t = v.legs[m.i]; if (!v.passed) { if (v.st === 'LEAVING' && !v.clr.exit && m.v < .2 && m.i === v.legs.length - 1 && m.s > 50) need(v, 'EXIT', 'PC', 'Waiting to leave'); if (t && t.sE && m.s > t.sE) { v.passed = S.t; v.st = 'OUT'; S.score.mov++; S.score.dep++; const late = (S.t - v.dep)/60 - 9; S.score.pts += late < 6 ? 12 : late < 20 ? 6 : 0; v.late = Math.round(late); S.score.late += Math.max(0, late); S.sailed.push({ n: v.n, to: v.to, late: Math.max(0, v.late) }); if (late < 3 && S.wx.kn > 30) good(`Got ${v.n} away on time in ${Math.round(S.wx.kn)} knots of wind`, 5, v); freeTugs(v); if (!v.clr.exit) incident(`${v.n} left without permission`, 20, v); if (v.pilot === 'on') v.pilot = ''; } }
    else { if (v.freq === 'PC' && dE > 2300 && need(v, 'HANDOVER', 'PC', 'Clear, hand to Channel')) ship(v, `Port Control, ${v.n}, clear of the entrance, outbound for ${routeN(v.to)}.`); if (v.freq === 'PC' && dE > 9000) { v.freq = 'CH'; v.need = null; }
      if (v.freq === 'CH' && v.outAt && S.t > v.outAt) { v.outAt = 0; need(v, 'OUTCALL', 'CH', 'Outbound, wants traffic'); ship(v, `Channel VTS, ${v.n}, outbound from Dover for ${routeN(v.to)}.`); } if (m.i >= v.legs.length || m.s > v.legs[m.i].L - 400) v.gone = true; } }
}
function allFast(v){ v.st = 'ALONGSIDE'; v.fastAt = S.t; v.visit.st = 'in'; S.score.mov++; S.score.arr++; const late = (S.t - v.arr)/60; S.score.pts += late < 8 ? 12 : late < 20 ? 6 : 2; if (v.med) { v.med = false; if (!v.waited) { S.score.pts += 15; good(`Brought ${v.n} straight in with a medical emergency`, 10, v); } } if (v.moved) good(`Moved ${v.n} to ${bName(berthOf(v.berth))} instead of waiting ${v.moved} min`, 7, v); freeTugs(v); if (v.hasLines) { S.lines++; v.hasLines = false; } if (v.pilot === 'on') v.pilot = ''; ship(v, `Port Control, ${v.n}, all fast on ${bName(berthOf(v.berth))} at ${hm()}.`); v.legs = []; v.gates = []; v.clr = {}; v.passed = 0; v.need = null; v.order = 0; if (typeof termArrived === 'function') termArrived(v); }
function readyToSail(v){ if (v.leg === 'DEP') return; v.trail = []; v.leg = 'DEP'; v.ent = berthOf(v.berth).ent; v.freq = 'PC'; v.wps = v.nextWps || wpsOut(v.to); planOut(v); v.need = null; if (needPilot(v)) callPilot(v); need(v, 'SAIL', 'PC', 'Ready to sail'); ship(v, `Dover Port Control, ${v.n}, ${bName(berthOf(v.berth))}, ready to sail for ${routeN(v.to)}.`); }
function shelterStep(v, dt){
  const m = v.m; if (v.st === 'SHELTER') { if (!v.called && m.s > 300) { v.called = S.t; const pc = v.freq === 'PC'; ship(v, `${pc ? 'Dover Port Control' : 'Channel VTS'}, ${v.n}, ${Math.round(v.T.loa)} metres, the weather is too much for us. Request shelter and an anchorage.`); need(v, 'ANCHOR', pc ? 'PC' : 'CH', 'Wants shelter'); } return; }
  if (v.st === 'TOANCH') { const e = PORT.entrances[v.ent]; if (v.anch.a.in) { if (!v.clr.enter && !v.passed && !v.need && v.legs[0].sE - m.s < 1800) { ship(v, `Port Control, ${v.n}, request to enter for the outer harbour.`); need(v, 'ENTER', 'PC', 'Wants to enter'); } if (!v.passed && m.s > v.legs[0].sE) v.passed = S.t; }
    if (m.i > 0) { v.st = 'ANCHORED'; m.v = 0; v.need = null; v.ancAt = S.t; v.stay = v.stay || rnd(1, 3)*3600; ship(v, `${v.n} brought up to the anchor, ${v.anch.a.n}, position ${v.anch.a.id}${v.anch.i + 1}.`); if (!v.shelOk) { v.shelOk = true; S.score.shel++; S.score.pts += sheltered(v.anch.a) ? 10 : 3; S.score.mov++; if (sheltered(v.anch.a)) good(`Found ${v.n} shelter in ${v.anch.a.n}`, 4, v); } v.out0 = null; } return; }
  if (v.st === 'ANCHORED') { const a = v.anch.a, g = a.at[v.anch.i], [cr, cd] = streamAt(...g), W = S.wx.kn/12, hx = Math.sin(S.wx.dir*D2R)*W - Math.sin(cd*D2R)*cr, hy = Math.cos(S.wx.dir*D2R)*W - Math.cos(cd*D2R)*cr, h = norm(Math.atan2(hx, hy)*R2D), sw = v.small ? 25 : v.T.loa*.7 + 110;
    v.drag = v.drag || 0; m.h = norm(m.h + clamp(angDiff(m.h, h), -.12*dt, .12*dt)); const p = off(off(g, m.h + 180, sw), S.wx.dir + 180, v.drag); m.x += clamp(p[0] - m.x, -.5*dt, .5*dt); m.y += clamp(p[1] - m.y, -.5*dt, .5*dt);
    if ((v.loose || !sheltered(a) && S.wx.gust > 36) && !v.small && !S.craft.some(c => c.onJob && c.job && c.job.v === v)) { v.dragP = (v.dragP || 0) + dt*(S.wx.gust - 34)/40000; if (v.dragP > 1 || v.drag > 0) { v.drag += .22*dt; if (need(v, 'ANCHOR', v.freq, 'Dragging anchor')) { ship(v, `${v.n}, my anchor is dragging. Request another anchorage.`, 'bad'); } if (isLand(...off(pos(v), S.wx.dir + 180, 250)) && !v.aground) { v.aground = true; incident(`${v.n} dragged ashore`, 60, v); v.gone = true; } } }
    if (S.t - v.ancAt > v.stay && !v.need) { if (v.visit) return; ship(v, `${v.n}, the weather has eased for us. Request to weigh anchor and sail ${v.next === 'north' ? 'north' : 'west'}.`); need(v, 'WEIGH', v.freq, 'Wants to leave the anchorage'); } }
}
// ── keeping ships apart ──
const toGo = v => v.leg === 'ARR' && !v.passed && v.m.i === 0 && v.legs[0] && v.legs[0].sE ? v.legs[0].sE - v.m.s : null;
function guard(){
  const A = S.ships.filter(v => !v.gone && moving(v) && v.m.v >= 0 && !v.small && v.kind !== 'ship' && v.legs.length);
  for (const v of A) v.avoid = 1;
  for (const v of A) {     // out at sea: give way to through traffic and keep back from a ship ahead on the same track
    const dh = dist(pos(v), PORT.centre); if (dh < 1500 || v.nuc) continue; let worst = null;
    for (const o of S.ships) { if (o === v || o.gone || !moving(o) || o.small) continue; const d = dist(pos(v), pos(o)); if (d > 9000) continue;
      if (o.kind !== 'ship') { const ra = toGo(v), ro = toGo(o); if (ra !== null && ro !== null && o.ent === v.ent && ro > ra) continue; if (o.m.v < .6 && (v.stuck || 0) > 240) continue; const rb = Math.abs(angDiff(v.m.cog, brg(pos(v), pos(o)))); if (d < 1400 && rb < 28 && d*Math.sin(rb*D2R) < (o.m.v < .6 ? 90 : 330) && Math.abs(angDiff(v.m.cog, o.m.cog)) < 60) v.avoid = Math.min(v.avoid, d < 650 ? .0001 : clamp(o.m.v/(v.T.vs*KN)*.9, .05, 1)); continue; }
      const [c, t] = cpa(v.m, o.m); if (c < 950 && t < 900 && t > 0) { worst = worst || []; worst.push(o); } }
    if (v.avK && !worst) { v.avoid = Math.min(v.avoid, v.avK); if (!v.avOk) v.avOk = S.t; const clear = S.ships.every(o => o.kind !== 'ship' || o.gone || (() => { const q = { ...v.m, v: v.T.vs*KN }, [c, t] = cpa(q, o.m); return c > 950 || t > 1100; })()); if (clear) v.avK = 0; continue; } 
    if (worst) { let best = 1, bc = 0; for (const k of [1, .8, .62, .45, .3]) { const q = { ...v.m, v: v.T.vs*KN*k }; let c0 = 1e9; for (const o of S.ships) { if (o.kind !== 'ship' || o.gone || dist(pos(v), pos(o)) > 9000) continue; const [c, t] = cpa(q, o.m); if (t < 1500) c0 = Math.min(c0, c); } if (c0 > bc + 60) { bc = c0; best = k; } if (c0 > 1000) break; } v.avK = best; v.avoid = Math.min(v.avoid, best); } }
  for (const v of A) v.stuck = v.m.v < .5 && v.clr.enter && !v.passed && v.avoid < .1 ? (v.stuck || 0) + 5 : v.m.v > 3 ? 0 : v.stuck;
  const H = A.filter(v => dist(pos(v), PORT.centre) < 2600), P = new Map(H.map(v => [v, lookAhead(v, 170, 10)])), hold = new Set();
  for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) {
    const a = H[i], b = H[j], g0 = hullGap(a.T, [a.m.x, a.m.y, a.m.h], b.T, [b.m.x, b.m.y, b.m.h]), k = a.id + b.id;
    if (g0 < 15 && (a.m.v > .4 || b.m.v > .4) && !S.guard[k + 'x']) { S.guard[k + 'x'] = 1; incident(g0 < 1 ? `Contact between ${a.n} and ${b.n}` : `${a.n} and ${b.n} passed at ${Math.round(g0)} m`, g0 < 1 ? 60 : 25, a); }
    if (g0 < 90 && a.m.v > 1 && b.m.v > 1) { const q = S.near[k]; if (!q || g0 < q.g) S.near[k] = { a: a.n, b: b.n, g: Math.round(g0), t: S.t }; }
    const A1 = P.get(a), B1 = P.get(b); let hit = false; for (let q = 0; q < A1.length; q++) if (hullGap(a.T, A1[q].slice(1), b.T, B1[Math.min(q, B1.length-1)].slice(1)) < 50) { hit = true; break; } if (!hit) { S.guard[k] = 0; continue; }
    const rank = v => (v.m.i > 0 && v.leg === 'ARR' ? 3 : 0) + (v.leg === 'DEP' && v.passed ? 4 : 0) + (v.leg === 'ARR' && v.passed ? 1.5 : 0) - (v.clr.enter || v.clr.letgo || S.t)/1e6; let w = rank(a) < rank(b) ? a : b; S.guard[k] = (S.guard[k] || 0) + 5; if (S.guard[k] > 300) w = w === a ? b : a; if (S.guard[k] > 500) S.guard[k] = 0; hold.add(w); }
  for (const v of A) { const was = v.guard; v.guard = hold.has(v); if (v.guard && !was && S.t - (v.gSay || -1e9) > 300) { v.gSay = S.t; ship(v, 'Stopping, there is a ship too close ahead.'); } }
}
// ── one second of the port ──
function tick(dt = 1){
  S.t += dt; S.tick += dt; if (S.tick % 5 < dt) guard();
  for (const v of S.ships) if (!v.gone) shipStep(v, dt); for (const c of S.craft) craftStep(c, dt); jobStep(dt); farStep(dt); if (S.tick % 60 < dt) galeTugs();
  if (S.tick % 10 < dt) { for (const vis of S.visits) if (vis.st === 'due' && S.t >= vis.arr - runIn(vis) + (vis.j = vis.j ?? rnd(-240, 420)) - (farPort(vis.from) && !S.opt.lesson ? 480 : 0) && (S.opt.lesson || farReady(vis)) && S.t >= vis.arr - runIn(vis) + vis.j - 60) { const q = S.t - (vis.arr - runIn(vis)) - 900; if (q > 0) { const turn = vis.dep - vis.arr; vis.arr += q; vis.dep = Math.max(vis.dep, vis.arr + turn*.85); note(`${vis.ship} is running ${Math.round(q/60)} minutes late from ${routeN(vis.from)}.`); } spawnVisit(vis); }
    if (S.ships.some(v => v.gone)) { for (const v of S.ships) if (v.gone && v.visit && v.kind === 'ferry' && !S.opt.lesson) berthAway(v.n, v.to, v); S.ships = S.ships.filter(v => !v.gone); if (S.sel && !S.ships.includes(S.sel)) S.sel = null; } }
  if (!S.opt.lesson) { if (S.t - S.lastThru > 0) { S.lastThru = S.t + rnd(230, 520); spawnThru(rand() < .5 ? 'SW' : 'NE'); } if (typeof eventStep === 'function') eventStep(dt); jobDay(); }
  if (typeof termStep === 'function') termStep(dt); if (typeof aiStep === 'function') aiStep(dt); if (S.tick % 10 < dt) chaseStep(); if (S.lesson) S.lesson.step();
}
function start(opt){
  reset(opt); if (opt.lesson) { watchInit(opt); marinaInit(); if (typeof termInit === 'function') termInit(); opt.lesson.setup(); S.run = true; return; }
  buildDay(); for (const vis of S.visits) { if (vis.dep < S.t - 60) { vis.st = 'gone'; continue; } if (vis.arr <= S.t) { alreadyIn(vis); continue; } const r = runIn(vis), el = S.t - (vis.arr - r); if (el > 0) { const v = spawnVisit(vis); vis.j = 0; v.fresh = false; v.called = S.t; const t = v.legs[0]; let s = 0; const stp = 20; for (let q = 0; q < el; q += stp) { v.m.s = s; s += Math.min(wantSpeed(v, v.m, t, [], 1), v.T.vs*KN)*stp; } v.m.s = Math.min(s, v.gates[0].s - 1200 - S.ships.length%7*300); const [x, y, h] = at(t.path, v.m.s); Object.assign(v.m, { x, y, h, cog: h, v: wantSpeed(v, v.m, t, [], 1) }); if (nmTo(v) < 7) { v.freq = 'PC'; v.callAt = S.t + rnd(5, 120); v.st = 'APPR'; } } }
  for (let i = 0; i < 7; i++) { spawnThru('SW', rnd(.02, .95)); spawnThru('NE', rnd(.02, .95)); } S.lastThru = S.t + 120; if (typeof termInit === 'function') termInit(); if (typeof eventInit === 'function') eventInit(); watchInit(opt); marinaInit(); farInit(); for (const v of S.ships) if (!v.trail.length && moving(v) && v.m.i === 0 && v.legs[0] && v.legs[0].path && v.legs[0].dir > 0) for (let s = Math.max(0, v.m.s - 9000); s < v.m.s; s += 90) { const [x, y] = at(v.legs[0].path, s); v.trail.push([x, y, S.t - (v.m.s - s)/Math.max(2, v.m.v)]); }      // where it has come from
  S.run = true; note(`${PORT.full}. ${S.wx.n}, wind ${deg3(S.wx.dir)} ${Math.round(S.wx.kn)} knots. You have ${Object.keys(S.seat).filter(k => S.seat[k] === 'me').map(seatName).join(', ') || 'nobody: the AI runs the port'}.`);
}
function alreadyIn(vis){ const v = spawnVisit(vis), P = berthPose(berthOf(vis.berth), v.T); Object.assign(v.m, { x: P.p[0], y: P.p[1], h: P.h, v: 0, i: 0, s: 0 }); v.st = 'ALONGSIDE'; v.fastAt = vis.arr; vis.st = 'in'; v.legs = []; v.gates = []; v.freq = 'TM'; v.called = S.t; return v; }
