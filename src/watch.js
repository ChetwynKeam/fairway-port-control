// ═════════════════════════ the watch as a game: ships that chase, what to do first, berth trouble, targets and the report ═════════════════════════
const mine = v => v.need && S.seat[v.need.pos] === 'me';
const occupant = v => S.ships.find(s => s !== v && s.visit && s.berth === v.berth && !(s.leg === 'DEP' && s.passed) && (s.st === 'ALONGSIDE' || s.leg === 'DEP' || (s.leg === 'ARR' && s.passed)));
// when the ship on a berth should be off it: at once if it only waits for leave, else when it is due to sail
function berthClear(o){ if (o.leg === 'DEP') return S.t + (o.clr.letgo ? 240 : 480) + (S.shutDest[o.to] > S.t ? S.shutDest[o.to] - S.t : 0); const q = o.visit.tm; let t = Math.max(o.dep, S.t + 600);
  if (q && q.k !== 'ferry' && ['docked', 'work'].includes(q.st)) t = Math.max(t, S.t + (1 - q.done)*Math.max(1800, (o.dep - o.arr - 2700)*.82)/(q.k === 'cruise' ? 1 : .55 + (q.gangs || .3)*.45) + (q.stop ? 5400 : 0)); return t + 480; }
// ── a ship whose berth is not ready: how long, and the ways out ──
function berthHelp(v){
  if (!v.visit || v.leg !== 'ARR' || v.passed || v.kind === 'yacht' || v.clr.enter || S.shut && S.shut.id === v.id) return null; const o = occupant(v), out = S.out[v.berth] > S.t; if (!o && !out) return null;
  const at = v.st === 'ANCHORED' || v.m.v < .5 ? S.t + 900 : etaBerth(v), free = Math.max(o ? berthClear(o) : 0, out ? S.out[v.berth] : 0), wait = Math.round((free - at)/60); if (wait < 12) return null;
  const alt = freeBerth(v.visit, v.berth), a = wait > 35 && !v.small && v.st !== 'ANCHORED' && !v.anch ? bestAnchorage(v) : null;
  return { o, out, wait, free, alt, anch: a, why: out ? `${bName(berthOf(v.berth))} is out of service until about ${hm(free)}.` : `${o.n} is on ${bName(berthOf(v.berth))} until about ${hm(free)}.` }; }
// a visiting ship at anchor asks to come in again when there is a berth for it
function anchoredVisit(v){
  if (S.t - v.ancAt < 600 || v.need || S.shut || closingFor(v) && closingFor(v).t - S.t < legGuess(v) + 900 || v.kind === 'naval' && (v.arr - legGuess(v) - 1500 > S.t || v.mv && navalStops(v.mv, S.t).some(x => x[0] === 'wind'))) return; const near = Math.max(900, legGuess(v)), o = occupant(v), busy = o && berthClear(o) > S.t + near || S.out[v.berth] > S.t + near;
  if (busy) { const b = freeBerth(v.visit, v.berth); if (!b) return; v.visit.berth = v.berth = b; v.ent = berthOf(b).ent; }
  if (need(v, 'WEIGH', v.freq, `${bName(berthOf(v.berth))} is ready for it`)) ship(v, `${v.n}, at anchor, ${Math.round((S.t - v.ancAt)/60)} minutes. Request to weigh and proceed to ${bName(berthOf(v.berth))}.`); }
const legGuess = v => dist(pos(v), PORT.entrances[v.ent].mid)/(v.T.vs*KN*.7);
// ── what stops a call being answered, when it is not the player's doing ──
const inWay = v => usingEnt(v.ent, v.leg === 'DEP' ? 'out' : 'in') && usingEnt(v.ent, v.leg === 'DEP' ? 'in' : 'out').find(o => o !== v && !o.small && meets(v, o));
function blocked(v){
  const k = v.need.k; if (['ENTER', 'SAIL'].includes(k) && v.visit && v.st !== 'ANCHORED') { const q = berthStop(v); if (q && !(k === 'ENTER' && S.out[v.berth] > S.t)) return q[0].toLowerCase() + q.slice(1).replace(/\.$/, ''); } if (k === 'SAIL' || k === 'EXIT') { if (S.shutDest[v.to] > S.t) return `${routeN(v.to)} is closed until ${hm(S.shutDest[v.to])}`; }
  if (['ENTER', 'SAIL', 'EXIT'].includes(k) && shutFor(v, k === 'ENTER' ? 'in' : 'out')) return `the channel is closed for ${S.shut.n}`; if (k[0] === 'N' && k !== 'NOPEN') return navalBlock(v);
  if (k === 'ENTER' && v.visit) { const o = occupant(v); if (o) return o.leg === 'DEP' && o.need ? null : `waiting for ${o.n} to leave ${bName(berthOf(v.berth))}`; if (S.wx.kn > 52) return 'too much wind to enter'; }
  if (['ENTER', 'SAIL', 'EXIT'].includes(k)) { const o = inWay(v); if (o) return `after ${o.n} clears the ${entN(v.ent)}`; if (v.pilotReq && v.pilot !== 'on') return 'the pilot is on the way'; if (!v.small && v.tugs.length < tugsNeeded(v) && S.craft.filter(freeTug).length < tugsNeeded(v) - v.tugs.length) return 'no tug is free yet'; }
  return null; }
// ── what to do first: a number for each call and the reason ──
const BASE = { NUC: 200, INTRUDE: 170, WARN: 160, ANCHOR: 70, ENTER: 45, PLAN: 40, SAIL: 42, EXIT: 48, TRANSFER: 34, REPORT: 26, OUTCALL: 22, HANDOVER: 24, WEIGH: 28, RAMP: 44, UNLOAD: 44, LOAD: 44, CLOSE: 46, NPLAN: 40, NSHUT: 62, NOPEN: 64, NMOVE: 50 };
function urgency(v){
  const n = v.need, k = n.k; let p = BASE[k] || 30, why = ''; const b = blocked(v); if (b) return { p: 5 + (n.w || 0)/600, why: b, wait: true };
  if (k === 'NUC') return { p, why: 'drifting: send a tug' }; if (k === 'WARN' || k === 'INTRUDE') return { p, why: 'danger to other ships' };
  if (k === 'ANCHOR' && v.st === 'ANCHORED') return { p: 180, why: 'its anchor is dragging' };
  if ((k === 'ENTER' || k === 'PLAN') && moving(v) && v.m.v > 1) { const g = v.gates.find(g => !g.open && g.leg === v.m.i && g.s > v.m.s); if (g) { const t = (g.s - v.m.s)/v.m.v/60; if (t < 12) { p += 30 - t*2; why = t < 1.5 ? 'stopping now' : `has to stop in ${Math.round(t)} min`; } } }
  if (k === 'SAIL' || k === 'EXIT') { const w = !v.small && S.ships.find(s => s !== v && s.visit && s.leg === 'ARR' && !s.passed && s.berth === v.berth && (etaEnt(s) || S.t) < S.t + 1800), l = Math.round((S.t - v.dep)/60); if (!v.small && l > 0) { p += Math.min(25, l); why = `${l} min late`; } if (w) { p += 28; why = `frees ${bName(berthOf(v.berth))} for ${w.n}`; } if (k === 'EXIT' && !why) why = 'waiting inside the entrance'; }
  if (['RAMP', 'UNLOAD', 'LOAD', 'CLOSE'].includes(k) && v.dep) { const l = (v.dep - S.t)/60; if (l < 40) { p += Math.min(30, 40 - l); why = l < 0 ? `${Math.round(-l)} min late` : `sails in ${Math.round(l)} min`; } }
  if (v.fire) { p += 75; why = 'on fire: bring it straight in'; } if (v.med) { p += 60; why = 'medical emergency on board'; }
  const c = n.n || 0; p += c*14 + Math.min(18, (n.w || 0)/60); if (!why) why = c ? `has called ${c + 1} times` : (n.w || 0) > 120 ? `waiting ${Math.round(n.w/60)} min` : ''; if (n.sb > S.t) { p -= 30; why = `standing by until ${hm(n.sb)}`; } if (v.small && k !== 'ANCHOR') p -= 12;
  return { p, why }; }
// ── calling again ──
const URG = ['NUC', 'WARN', 'INTRUDE'], STEPS = [1, 2.1, 3.4, 5, 7, 9.5, 12.5], COST = [1, 3, 5, 5, 5, 5, 5];
const AGAIN = { PLAN: 'still waiting for our plan', ENTER: 'request to enter, please', SAIL: 'still ready to sail', EXIT: 'waiting to leave the harbour', ANCHOR: 'we still need an anchorage', WEIGH: 'request to weigh anchor', NUC: 'we are still drifting, we need a tug now', HANDOVER: 'clear of the port, may we change channel', RAMP: 'waiting for the ramp', UNLOAD: 'ramp is down, ready to unload', LOAD: 'empty, ready to load', CLOSE: 'ready to close up', NPLAN: 'request approval for our move', NSHUT: 'ready for the channel to be closed', NOPEN: 'we are clear, the channel can be opened', NMOVE: 'request to start our move' };
function chaseStep(){      // every ten seconds
  if (S.opt.lesson) return;
  for (const v of S.ships) { if (v.st === 'ANCHORED' && v.visit) anchoredVisit(v);
    const n = v.need; if (!mine(v) || v.gone) continue; if (n.sb > S.t || blocked(v)) continue; n.w = (n.w || 0) + 10; const lim = URG.includes(n.k) ? 120 : 300, i = n.n || 0; if (i >= STEPS.length || n.w < lim*STEPS[i]) continue;
    if (v.leg === 'THRU' && !URG.includes(n.k) && i) continue; n.n = i + 1; n.c = S.t; S.score.pts -= COST[i]; S.st.chase++; S.st.cost += COST[i]; const who = PORT.channels[n.pos] ? PORT.channels[n.pos][0] : PORT.full;
    if (URG.includes(n.k) && n.k !== 'NUC') note(`${v.n} still needs a warning.`, 'bad', v); else ship(v, `${who}, ${v.n}${i ? `, calling for the ${['third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][i - 1]} time` : ', calling again'}: ${AGAIN[n.k] || n.label.toLowerCase()}.${i >= 2 && v.visit ? ' The company is asking why we are waiting.' : ''}`, i ? 'again' : 'ship');
    if (i >= 2 && v.small && !v.shel && v.leg === 'ARR' && n.k === 'ENTER') giveUp(v); }
}
function giveUp(v){ ship(v, `No answer from ${PORT.name}. ${v.n} is going on to ${PORT.giveUp.n}.`); v.need = null; v.leg = 'DEP'; v.passed = S.t; v.st = 'OUT'; S.st.gone.push(v.n); const t = track([pos(v), off(pos(v), v.m.h + 120, 300), ...PORT.giveUp.way], 60); t.stop = false; v.legs = [t]; v.gates = []; v.m.i = 0; v.m.s = 0; }
CMD.STANDBY = v => { const n = v.need; if (!n) return [false, `${v.n} has not asked for anything.`]; if (URG.includes(n.k) || v.st === 'ANCHORED' && n.k === 'ANCHOR') return [false, 'This cannot wait.']; if ((n.sbn || 0) >= 2) return [false, `${v.n} has stood by twice already. It needs an answer.`]; n.sbn = (n.sbn || 0) + 1; n.sb = S.t + 600; ctl(n.pos === 'TM' ? 'PC' : n.pos, `${short(v)}, stand by. I will call you back.`, v); ship(v, 'Standing by.'); return [true]; };
// ── length, targets and the report ──
function watchInit(opt){
  S.st = { n: 0, w: 0, chase: 0, cost: 0, gone: [] }; S.best = []; S.sailed = []; S.near = {}; S.end = opt.len ? S.t + opt.len : 0; S.t00 = S.t; S.tg = null; if (!opt.len || opt.lesson) return;
  const f = { gale: .6, ne: .7, fog: .6 }[S.wx0.id] || .85, small = S.wx.kn < 20 && S.wx.vis > 1500 && sunAlt() > 3 && MARS.length && opt.level !== 'ferries' ? Math.round(opt.len/3600*2.5) : 0, e = S.end, c = S.visits.reduce((n, v) => n + (v.arr > S.t && v.arr < e - 300) + (v.st !== 'gone' && v.dep > S.t - 60 && v.dep < e - 300), 0);
  S.tg = { mov: Math.max(2, Math.round(c*f) + small), late: { gale: 20, ne: 15, fog: 20 }[S.wx0.id] || 7, chase: Math.max(2, Math.round(opt.len/3600*1.5)) }; }
function lateness(){ const w = S.ships.filter(v => v.visit && v.leg === 'DEP' && !v.passed).map(v => ({ n: v.n, to: v.to, late: Math.max(0, Math.round((S.t - v.dep)/60 - 9)), still: true })).filter(x => x.late > 0), L = [...S.sailed, ...w]; return { L, avg: L.length ? L.reduce((a, x) => a + x.late, 0)/L.length : 0 }; }
function targets(){ const T = S.tg; if (!T) return []; const l = lateness(), a = Math.round(l.avg);
  return [{ n: `${T.mov} movements`, now: `${S.score.mov} made`, ok: S.score.mov >= T.mov, sofar: true }, { n: `Sailings no more than ${T.late} min late on average`, now: l.L.length ? `${a} min` : 'none yet', ok: l.L.length > 0 && a <= T.late, bad: a > T.late }, { n: 'No incidents', now: S.score.inc ? `${S.score.inc}` : 'none', ok: !S.score.inc, bad: S.score.inc > 0 }, { n: `Ships call again ${T.chase} times at most`, now: `${S.st.chase}`, ok: S.st.chase <= T.chase, bad: S.st.chase > T.chase }]; }
// decisions worth a mention in the report: kept with a weight
function good(text, w, v){ if (S.opt && !S.opt.lesson) S.best.push({ t: S.t, text, w, v: v && v.n }); }
function answered(v){ const n = v.need; S.st.n++; S.st.w += n.w || 0; const s = S.t - n.t; if (n.k === 'NUC' && s < 120) good(`Sent a tug to ${v.n} within ${Math.max(1, Math.ceil(s/60))} min of its engine failure`, 9, v); if ((n.k === 'WARN' || n.k === 'INTRUDE') && s < 120) good(`Warned ${v.n} off before it got close to anyone`, 8, v); }
CMD.IDENT = v => { if (!v.small || v.known) return [false, `${v.n} is known already.`]; v.known = true; ctl('PC', `Small craft ${nmTo(v).toFixed(1)} miles ${compass(brg(PORT.centre, pos(v)))} of ${PORT.name}, this is ${PORT.channels.PC[0]} on Channel 16. What is your name, and where are you going?`, v); ship(v, `${v.n}, ${Math.round(v.T.loa)} metre ${v.kind === 'fishing' ? 'fishing boat' : 'yacht'}, ${v.leg === 'DEP' ? 'outbound' : 'for the marina'}.`); if (S.opt.radar) S.score.pts += 1; return [true]; };
