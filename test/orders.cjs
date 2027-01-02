// two ships stopped one behind the other get away from each other, whatever gap they start with; and ships given one order
// after another by somebody who keeps changing their mind do not end up stuck. node test/orders.cjs [seed ...]
process.env.PORT = process.env.PORT || 'portsmouth'; const A = require('./engine.cjs')(), S = A.S; let bad = 0;
const gap = (a, b) => A.hullGap(a.T, [a.m.x, a.m.y, a.m.h], b.T, [b.m.x, b.m.y, b.m.h]), seat = { CH: 'ai', PC: 'me', TM: 'ai', ...(A.PORT.naval ? { NV: 'ai' } : {}) }, AN = A.PORT.anchorages.filter(a => !a.in).flatMap(a => a.at.map((_, i) => a.id + (i + 1)));
const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', t); };
function scene(d){
  A.start({ wx: 'sw', level: 'normal', start: 9*3600, seed: 37, seat, date: '2027-01-02' }); const get = n => S.ships.find(v => v.n === n);
  while (A.hm() < '10:30') { A.tick(1); for (const n of ['Arrow Trader', 'Costa Platano']) { const v = get(n); if (v && v.need && v.need.k === 'PLAN') A.command(v, 'PLAN'); } }
  const a = get('Arrow Trader'), b = get('Costa Platano'), put = (v, x, y, h) => Object.assign(v.m, { x, y, h, cog: h, v: 0 }), both = () => { put(a, 1560, -5600, 349); put(b, 1560 + d*.19, -5600 - d, 344); };
  both(); A.command(a, 'ANCHOR', 'N2'); A.command(b, 'ANCHOR', 'M1'); both(); const g0 = Math.round(gap(a, b)); let t = 0; for (; t < 2400 && !(a.st === 'ANCHORED' && b.st === 'ANCHORED'); t++) A.tick(1);
  say(t < 2400, `${g0} m apart and stopped: both at anchor after ${Math.round(t/60)} minutes`);
}
function orders(seed){
  let R = seed*7919%2147483647, n = 0; const rnd = () => (R = R*48271%2147483647)/2147483647, st = new Map(), near = new Set();
  A.start({ wx: ['sw', 'calm', 'ne', 'fog'][seed%4], level: 'busy', start: 9*3600, seed, seat, date: '2027-01-02' });
  for (let i = 0; i < 3*3600; i++) { A.tick(1); if (i%10) continue; const Q = S.ships.filter(v => !v.small && !v.gone && v.kind !== 'ship');
    if (i%60 === 0) for (const v of Q) { if (v.freq !== 'PC' || v.kind === 'naval') continue; const q = rnd(); let k = '', a; if (v.need && q < .35) k = (A.NEXT[v.need.k] || [])[0]; else if (v.leg === 'ARR' && !v.passed && q > .9) { const z = rnd(); k = z < .5 ? 'ANCHOR' : z < .7 ? 'HOLD' : z < .85 ? 'SPEED' : 'ENTER'; if (k === 'ANCHOR') a = AN[Math.floor(rnd()*AN.length)]; if (k === 'SPEED') a = [0, 8, 12, 16][Math.floor(rnd()*4)]; } else if (v.st === 'ANCHORED' && q > .93) k = 'WEIGH'; if (k && A.command(v, k, a)[0]) n++; }
    for (const v of Q) { const on = A.moving(v) && v.m.v < .1 && !v.nuc && v.st === 'TOANCH', q = st.get(v.n) || { t: 0, mx: 0 }; q.t = on ? q.t + 10 : 0; q.mx = Math.max(q.mx, q.t); st.set(v.n, q); }
    for (let x = 0; x < Q.length; x++) for (let y = x + 1; y < Q.length; y++) { const a = Q[x], b = Q[y]; if (a.st === 'ALONGSIDE' || b.st === 'ALONGSIDE' || !A.moving(a) && !A.moving(b) || Math.hypot(a.m.x - b.m.x, a.m.y - b.m.y) > 500) continue; if (gap(a, b) < 0) near.add(`${a.n} and ${b.n}`); } }
  const s = [...st].filter(x => x[1].mx > 1200); say(!s.length, `seed ${seed}, ${n} orders: ${s.length ? s.map(x => `${x[0]} stopped for ${Math.round(x[1].mx/60)} minutes`).join(', ') : 'nobody stuck on the way to an anchorage'}${near.size ? '; touched: ' + [...near].join(', ') : ''}`);
}
(async () => { await A.loadMasks(); if (A.PORT.naval) for (const d of [190, 140, 60]) scene(d); for (const s of process.argv.slice(2).length ? process.argv.slice(2) : [6, 8, 12]) orders(+s); process.exit(bad ? 1 : 0); })();
