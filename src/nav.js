// ═════════════════════════ tracks and how ships move along them ═════════════════════════
// A plan is a list of legs: track (ahead, or astern), swing (turn on the spot) and shift (bodily sideways with thrusters or
// tugs). Corners are always curves of a radius the ship can turn in.
function curve(pts, R){       // pts: [x, y, radius?]; → { p: points, c: distances along, L }
  const o = [pts[0].slice(0, 2)];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i-1], b = pts[i], c = pts[i+1], h1 = brg(a, b), h2 = brg(b, c), t = angDiff(h1, h2), la = dist(a, b), lc = dist(b, c);
    if (Math.abs(t) < 2 || la < 1 || lc < 1) { o.push(b.slice(0, 2)); continue; }
    const r = b[2] || R, k = Math.tan(Math.min(Math.abs(t), 170)/2*D2R), T = Math.min(r*k, la*.48, lc*.48), rr = T/k, p = off(b, h1 + 180, T), n = Math.max(3, Math.ceil(Math.abs(t)/5)), ct = off(p, h1 + 90*Math.sign(t), rr);
    for (let q = 0; q <= n; q++) o.push(off(ct, h1 - 90*Math.sign(t) + t*q/n, rr));
  }
  o.push(pts[pts.length-1].slice(0, 2));
  const p = [o[0]], c = [0]; for (const q of o) { const d = dist(p[p.length-1], q); if (d > .5) { c.push(c[c.length-1] + d); p.push(q); } }
  if (p.length < 2) { p.push([p[0][0], p[0][1] + 1]); c.push(1); }
  return { p, c, L: c[c.length-1] };
}
function at(path, s){ const { p, c } = path; s = clamp(s, 0, path.L); let a = 0, b = c.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (c[m] <= s) a = m; else b = m; } const k = (s - c[a])/Math.max(c[b] - c[a], 1e-6); return [lerp(p[a][0], p[b][0], k), lerp(p[a][1], p[b][1], k), brg(p[a], p[b])]; }
function nearestS(path, q){ let bs = 0, bd = 1e18; const { p, c } = path; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i-1], dx = p[i][0] - ax, dy = p[i][1] - ay, L = dx*dx + dy*dy || 1, u = clamp(((q[0] - ax)*dx + (q[1] - ay)*dy)/L, 0, 1), d = Math.hypot(ax + dx*u - q[0], ay + dy*u - q[1]); if (d < bd) { bd = d; bs = c[i-1] + u*Math.sqrt(L); } } return [bs, bd]; }
const track = (pts, R, lim = [], dir = 1) => { const path = curve(pts, R); return { k: 'track', path, L: path.L, lim, dir }; };
const swing = (to, sgn = 0) => ({ k: 'swing', to, sgn, L: 0 });
const shift = (a, b, h, v = 1.2) => ({ k: 'shift', a, b, h, L: dist(a, b), v });

// the fastest a ship may go here: limits ahead are met in time, and it stops for the next gate that is shut
function wantSpeed(v, m, leg, gates, slow){
  const T = v.T, dec = T.dec; let want = (v.order || T.vs)*KN*(slow || 1);
  const meet = (s, kn) => { want = Math.min(want, Math.sqrt((kn*KN)**2 + 2*dec*(s - m.s))); };
  let cur = 1e9; for (const [s, kn] of leg.lim) { if (m.s >= s) cur = kn; else meet(s, kn); } want = Math.min(want, cur*KN);
  for (const g of gates) if (!g.open && g.leg === m.i && g.s > m.s - 5) { const d = Math.max(0, g.s - m.s - 6); want = Math.min(want, Math.sqrt(2*dec*.8*d)); }
  const last = Math.sqrt(2*dec*.7*Math.max(0, leg.L - m.s)) + .25; return Math.min(want, leg.stop === false ? want : last);
}
// one step of a ship's movement; the same code plays the real thing and looks ahead for conflicts
function stepMotion(v, m, legs, gates, dt, slow){
  const leg = legs[m.i]; if (!leg) { m.v = 0; return; }
  if (gates.some(g => !g.open && g.leg === m.i && g.s <= 0 && m.s <= 0)) { m.v = 0; return; }
  const rot = v.T.rot/60;
  if (leg.k === 'swing') {
    m.v = 0; let d = angDiff(m.h, leg.to); if (!m.sg) m.sg = leg.sgn || Math.sign(d) || 1; if (leg.sgn && Math.sign(d) !== leg.sgn && Math.abs(d) > 20) d += 360*leg.sgn;
    m.r = Math.min((m.r || 0) + rot*dt/20, rot, Math.sqrt(Math.abs(d)*rot/12) + .03); const st = Math.min(Math.abs(d), m.r*dt); m.h = norm(m.h + Math.sign(d)*st);
    if (Math.abs(d) < .3) { m.h = leg.to; m.i++; m.s = 0; m.sg = 0; m.r = 0; } return;
  }
  if (leg.k === 'shift') {
    const w = Math.min(leg.v*KN, Math.sqrt(2*.006*Math.max(0, leg.L - m.s)) + .08); m.v += clamp(w - m.v, -.02*dt, .01*dt); m.s += m.v*dt; const k = clamp(m.s/Math.max(leg.L, .1), 0, 1);
    m.x = lerp(leg.a[0], leg.b[0], k); m.y = lerp(leg.a[1], leg.b[1], k); m.h = norm(m.h + clamp(angDiff(m.h, leg.h), -rot*dt, rot*dt)); m.cog = brg(leg.a, leg.b);
    if (m.s >= leg.L - .05) { m.i++; m.s = 0; m.v = 0; } return;
  }
  const w = wantSpeed(v, m, leg, gates, slow); m.v = Math.max(0, m.v + clamp(w - m.v, -v.T.dec*dt, v.T.acc*dt)); m.s += m.v*dt;
  for (const g of gates) if (!g.open && g.leg === m.i && m.s > g.s && m.s - g.s < 30) { m.s = g.s; m.v = 0; }
  const [x, y, h] = at(leg.path, m.s); m.x = x; m.y = y; m.cog = leg.dir < 0 ? h : h;
  let hd = leg.dir < 0 ? h + 180 : h;
  if (leg.dir > 0 && !v.small) {       // crab into the stream and the wind
    const [cr, cd] = streamAt(x, y), a = Math.sin((cd - h)*D2R)*cr*KN, lee = (S.wx ? Math.sin((S.wx.dir + 180 - h)*D2R)*(S.wx.kn/40)**2*(v.T.sail || 1)*1.1 : 0);
    hd = h - Math.asin(clamp((a + lee)/Math.max(m.v, 3), -.42, .42))*R2D*clamp(m.v/2, 0, 1)*(leg.still ? clamp((m.s - leg.still)/150, 0, 1) : 1);
  }
  m.h = norm(m.h + clamp(angDiff(m.h, hd), -rot*1.6*dt, rot*1.6*dt));
  if (m.s >= leg.L - .3) { m.i++; m.s = 0; if (!legs[m.i] || legs[m.i].k !== 'track') m.v = Math.min(m.v, .2); }
}
// where a ship will be: [[t, x, y, h], ...] every dt seconds. open: the gates it would have been let through
function lookAhead(v, secs, dt = 10, open = [], at0){
  const m = { ...v.m }, g = (v.gates || []).map(q => ({ ...q, open: q.open || open === true || open.includes(q.id) })), o = [[0, m.x, m.y, m.h, m.i]]; const sub = 2.5; let wait = at0 || 0;
  for (let t = 0; t < secs; t += dt) { for (let q = 0; q < dt; q += sub) { if (wait > 0) { wait -= sub; continue; } stepMotion(v, m, v.legs, g, sub, v.slow); } o.push([t + dt, m.x, m.y, m.h, m.i]); if (!v.legs[m.i]) break; }
  return o;
}
// clear water between two hulls, each a rounded bar as long and wide as the ship
function segGap(a, b, c, d){ const f = (p, u, w) => { const dx = w[0] - u[0], dy = w[1] - u[1], L = dx*dx + dy*dy || 1e-9, k = clamp(((p[0] - u[0])*dx + (p[1] - u[1])*dy)/L, 0, 1); return Math.hypot(u[0] + dx*k - p[0], u[1] + dy*k - p[1]); };
  const cr = (p, q, r) => (q[0] - p[0])*(r[1] - p[1]) - (q[1] - p[1])*(r[0] - p[0]); if (cr(a, b, c)*cr(a, b, d) < 0 && cr(c, d, a)*cr(c, d, b) < 0) return 0; return Math.min(f(a, c, d), f(b, c, d), f(c, a, b), f(d, a, b)); }
function hullGap(A, pa, B, pb){ const e = (T, [x, y, h]) => { const k = Math.max(1, (T.loa - T.beam)/2); return [off([x, y], h, k), off([x, y], h, -k)]; }; const [a, b] = e(A, pa), [c, d] = e(B, pb); return segGap(a, b, c, d) - (A.beam + B.beam)/2; }
// closest point of approach of two ships holding course and speed: [metres, seconds]
function cpa(a, b){ const va = [Math.sin(a.cog*D2R)*a.v, Math.cos(a.cog*D2R)*a.v], vb = [Math.sin(b.cog*D2R)*b.v, Math.cos(b.cog*D2R)*b.v], dx = b.x - a.x, dy = b.y - a.y, ux = vb[0] - va[0], uy = vb[1] - va[1], q = ux*ux + uy*uy, t = q < 1e-6 ? 0 : Math.max(0, -(dx*ux + dy*uy)/q); return [Math.hypot(dx + ux*t, dy + uy*t), t]; }
