"use strict";
// ═════════════════════════ geometry, time, tide ═════════════════════════
// Everything is in metres east and north of the port's origin (PORT.origin), times in seconds from the session's midnight UTC.
const D2R = Math.PI/180, R2D = 180/Math.PI, NM = 1852, KN = 1852/3600, TAU = Math.PI*2;
const [LAT0, LON0] = PORT.origin, MLAT = 111120, MLON = MLAT*Math.cos(LAT0*D2R);
const ll2xy = (la, lo) => [(lo - LON0)*MLON, (la - LAT0)*MLAT], xy2ll = (x, y) => [LAT0 + y/MLAT, LON0 + x/MLON];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a)*k;
const norm = a => ((a % 360) + 360) % 360, angDiff = (a, b) => { const d = norm(b - a); return d > 180 ? d - 360 : d; };
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), brg = (a, b) => norm(Math.atan2(b[0] - a[0], b[1] - a[1])*R2D);
const off = (p, h, d) => [p[0] + Math.sin(h*D2R)*d, p[1] + Math.cos(h*D2R)*d];
const pad = (n, k = 2) => String(Math.floor(n)).padStart(k, '0'), deg3 = h => pad(Math.round(norm(h)) % 360, 3);
let RS = 1; const seed = n => { RS = n >>> 0 || 1; }, rand = () => { RS = (RS*1664525 + 1013904223) >>> 0; return RS/4294967296; };
const rnd = (a, b) => a + rand()*(b - a), pick = a => a[Math.floor(rand()*a.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// land or water: bit masks made from the map (4 m over the harbour, 90 m over the whole chart)
const MASK = [];
async function loadMasks(){
  const L = Object.values(PORT.locks || {}).flatMap(q => q.gates.map(([x, y]) => [x - 9, y - q.w/2 + 3, x + 9, y + q.w/2 - 3]));
  for (const m of [GEO.mask, GEO.wide]) {
    const b = Uint8Array.from(atob(m.z), c => c.charCodeAt(0));
    const u = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    if (m === GEO.mask) for (const [x0, y0, x1, y1] of L) for (let i = Math.floor((x0 - m.x0)/m.res); i <= (x1 - m.x0)/m.res; i++) for (let j = Math.floor((m.y0 - y1)/m.res); j <= (m.y0 - y0)/m.res; j++) u[(j*m.w + i) >> 3] &= ~(128 >> ((j*m.w + i) & 7));      // lock gates open and close: not land
    MASK.push({ ...m, bit: (i, j) => (u[(j*m.w + i) >> 3] >> (7 - ((j*m.w + i) & 7))) & 1 });
  }
}
function isLand(x, y){
  for (const m of MASK) { const i = Math.floor((x - m.x0)/m.res), j = Math.floor((m.y0 - y)/m.res); if (i >= 0 && j >= 0 && i < m.w && j < m.h) return !!m.bit(i, j); }
  return false;
}
const lineOnLand = (a, b, step = 40) => { const n = Math.max(1, Math.ceil(dist(a, b)/step)); for (let k = 0; k <= n; k++) if (isLand(lerp(a[0], b[0], k/n), lerp(a[1], b[1], k/n))) return true; return false; };
const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi)*(p[1] - yi)/(yj - yi) + xi) c = !c; } return c; };

// ── clock ──
const S = { t: 0, day0: 0, tz: 0 };
const nowMs = (t = S.t) => S.day0 + t*1000;
const hm = (t = S.t) => { const m = Math.floor((((t + S.tz*3600) % 86400) + 86400) % 86400/60); return pad(m/60) + ':' + pad(m % 60); };           // local time
const hmz = (t = S.t) => { const m = Math.floor(((t % 86400) + 86400) % 86400/60); return pad(m/60) + ':' + pad(m % 60); };
function tzOffset(ms){ try { const f = new Intl.DateTimeFormat('en-GB', { timeZone: PORT.tz, hour: '2-digit', minute: '2-digit', day: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)); const g = k => +f.find(p => p.type === k).value, d = new Date(ms); let h = g('hour') - d.getUTCHours(); if (g('day') !== d.getUTCDate()) h += h < 0 ? 24 : -24; return h; } catch (e) { return 0; } }
// height of the sun, for day and night
function sunAlt(ms = nowMs()){
  const d = ms/864e5 + 2440587.5 - 2451545, g = (357.529 + .98560028*d)*D2R, q = 280.459 + .98564736*d, L = (q + 1.915*Math.sin(g) + .02*Math.sin(2*g))*D2R, e = 23.439*D2R;
  const ra = Math.atan2(Math.cos(e)*Math.sin(L), Math.cos(L)), de = Math.asin(Math.sin(e)*Math.sin(L)), st = (280.46061837 + 360.98564737*d + LON0)*D2R, H = st - ra;
  return Math.asin(Math.sin(LAT0*D2R)*Math.sin(de) + Math.cos(LAT0*D2R)*Math.cos(de)*Math.cos(H))*R2D;
}
// ── tide: the port's main harmonic constituents (PORT.tide), metres above chart datum ──
function tideArg(ms){ const d = (ms/864e5 + 2440587.5) - 2451545, T = (ms % 864e5)/36e5*15; return { T, s: 218.3165 + 13.17639648*d, h: 280.4661 + .98564736*d, p: 83.3532 + .11140353*d }; }
function tideAt(t = S.t){
  const { T, s, h, p } = tideArg(nowMs(t)), K = PORT.tide, c = ([a, g], v) => a*Math.cos((v - g)*D2R);
  return K.z0 + c(K.M2, 2*(T + h - s)) + c(K.S2, 2*T) + c(K.N2, 2*T - 3*s + 2*h + p) + (K.M4 ? c(K.M4, 4*(T + h - s)) : 0);
}
function nextTides(t = S.t, n = 4){ const o = []; let a = tideAt(t - 300), b = tideAt(t); for (let k = t + 300; o.length < n && k < t + 100000; k += 300) { const c = tideAt(k); if ((b - a)*(c - b) <= 0 && (b !== a)) o.push({ t: k - 300, h: b, hw: b > a }); a = b; b = c; } return o; }
function lastHW(t = S.t){ let best = t, h = -1; for (let k = t - 46000; k <= t + 1200; k += 600) { const v = tideAt(k); if (v > h) { h = v; best = k; } } return best; }
let STREAM = { at: -1e9, k: 0 };
// the tidal stream in the strait: turns about the time the port's pilot notes give, strongest off the entrances at springs
function streamRate(t = S.t){        // −1 … 1 along PORT.stream.dir (positive: the flood direction given there)
  const K = PORT.stream; if (Math.abs(t - STREAM.at) > 120) { const hw = lastHW(t); STREAM = { at: t, hw, amp: clamp((tideAt(hw) - K.meanHW)/K.springExtra*.35 + .8, .45, 1.15) }; }
  return STREAM.amp*Math.cos((t - STREAM.hw - K.peakAfterHW*3600)/(12.42*3600)*TAU);
}
function streamAt(x, y, t = S.t){    // knots: [rate, direction it sets towards]
  const K = PORT.stream; if (K.gap) { const g = K.gap, d = dist([x, y], g.at); if (d < g.r) { const k = (tideAt(t + 600) - tideAt(t - 600))*3*g.k*(1 - (d/g.r)**2); return [Math.abs(k), k >= 0 ? g.flood : g.ebb]; } } if (inPoly([x, y], PORT.harbour)) return [0, 0];
  const d = Math.max(0, dist([x, y], PORT.centre) - 1500), r = streamRate(t)*lerp(K.near, K.off, clamp(d/12000, 0, 1)); return [Math.abs(r), r >= 0 ? K.dir : norm(K.dir + 180)];
}
