// ═════════════════════════ saving a watch: the whole port as text, and back ═════════════════════════
// Objects met twice go in a table, so links survive. Things from the port's own data are kept as a path to them, not copied.
// Change SAVEV whenever the engine's state changes shape: an old save is then left alone rather than misread.
const SAVEV = 3;
let KNOWN = null; function known(){ if (KNOWN) return KNOWN; const m = new Map(), at = {}, walk = (o, p) => { if (!o || typeof o !== 'object' || m.has(o)) return; m.set(o, p); at[p] = o; for (const k in o) walk(o[k], p + '/' + k); }; walk(PORT, 'P'); walk(ROADS, 'R'); return KNOWN = { m, at }; }
function pack(){
  const { m } = known(), rt = new Map([...ROUTES].map(([k, r]) => [r, k])), cnt = new Map(), id = new Map(), tab = [];
  const fixed = o => m.get(o) || (rt.has(o) ? 'W/' + rt.get(o) : null), count = o => { if (!o || typeof o !== 'object' || fixed(o)) return; const c = cnt.get(o) || 0; cnt.set(o, c + 1); if (!c) for (const k in o) count(o[k]); };
  const body = o => { if (Array.isArray(o)) return o.map(x => x === undefined ? null : enc(x)); const r = {}; for (const k in o) if (o[k] !== undefined && typeof o[k] !== 'function') r[k] = enc(o[k]); return r; };
  const enc = o => { if (typeof o === 'number') return Number.isFinite(o) ? o : { $n: String(o) }; if (!o || typeof o !== 'object') return o; const f = fixed(o); if (f) return { $p: f }; if (cnt.get(o) < 2) return body(o); if (!id.has(o)) { const i = tab.length; id.set(o, i); tab.push(0); tab[i] = Array.isArray(o) ? { $a: body(o) } : body(o); } return { $r: id.get(o) }; };
  const root = { S, TM, RS, VID, STREAM }; count(root); const r = enc(root); return JSON.stringify({ v: SAVEV, port: PORT.id || PORT.name, r, tab }); }
function unpack(text){
  const D = JSON.parse(text); if (D.v !== SAVEV || D.port !== (PORT.id || PORT.name)) throw new Error('old save'); const { at } = known(), tab = D.tab.map(t => t && t.$a ? [] : {}), fix = p => { if (p[0] === 'W') { const [a, b] = p.slice(2).split('>').map(x => x[0] === 'B' ? x : Number(x)); return roadRoute(a, b); } if (!at[p]) throw new Error('port changed'); return at[p]; };
  const dec = x => { if (!x || typeof x !== 'object') return x; if ('$r' in x) return tab[x.$r]; if ('$p' in x) return fix(x.$p); if ('$n' in x) return Number(x.$n); return fill(Array.isArray(x) ? [] : {}, x); }, fill = (o, x) => { for (const k in x) o[k] = dec(x[k]); return o; };
  D.tab.forEach((t, i) => fill(tab[i], t && t.$a || t)); const r = dec(D.r); for (const k in S) delete S[k]; Object.assign(S, r.S); TM = r.TM; RS = r.RS; VID = r.VID; STREAM = r.STREAM; return S; }
