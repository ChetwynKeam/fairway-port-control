// ═════════════════════════ voices and sounds ═════════════════════════
const AU = { on: true, ctx: null, q: [], busy: false };
function audioInit(){ try { AU.ctx = AU.ctx || new (window.AudioContext || window.webkitAudioContext)(); AU.ctx.resume(); } catch (e) { AU.ctx = null; } }
function beep(f = 880, d = .07, g = .05, type = 'sine', at = 0){ if (!AU.on || !AU.ctx) return; const c = AU.ctx, o = c.createOscillator(), a = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .01); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(c.destination); o.start(t); o.stop(t + d + .02); }
const chime = () => { beep(740, .12, .05); beep(988, .16, .05, 'sine', .11); }, alarm = () => { for (let i = 0; i < 3; i++) beep(i % 2 ? 620 : 830, .16, .06, 'square', i*.18); };
function horn(){ if (!AU.on || !AU.ctx) return; for (const f of [98, 123, 147]) { beep(f, 1.5, .05, 'sawtooth'); } }
const hash = s => [...s].reduce((a, c) => (a*31 + c.charCodeAt(0)) >>> 0, 7);
function speakable(t){ return t.replace(/\b(\d)(\d)(\d)\b(?! m)/g, '$1 $2 $3').replace(/\bETA\b/g, 'E T A').replace(/\bkn\b/g, 'knots').replace(/Côte/g, 'Coat').replace(/\bHMS\b/g, 'H M S').replace(/\bRFA\b/g, 'R F A').replace(/\bKHM\b/g, 'K H M').replace(/(\d)\.(\d)/g, '$1 decimal $2'); }
function onSay(who, text, v, kind){
  if (typeof uiSay === 'function') uiSay(who, text, v, kind); if (kind === 'bad') alarm(); if (!AU.on || !who || S.speed > 5 || !window.speechSynthesis) return;
  const mine = v ? (v.freq === 'PC' && S.seat.PC === 'me') || (v.freq === 'CH' && S.seat.CH === 'me') || (v.freq === 'TM' && S.seat.TM === 'me') || (v.kind === 'naval' && S.seat.NV === 'me') || v === S.sel : false; if (!mine) return; if (AU.q.length > 2) AU.q.splice(0, AU.q.length - 2); AU.q.push([who, text]); speak();
}
function speak(){ if (AU.busy || !AU.q.length) return; const [who, text] = AU.q.shift(), u = new SpeechSynthesisUtterance(speakable(text)), vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)), h = hash(who); if (vs.length) u.voice = vs[h % vs.length]; u.rate = 1.08 + (h % 5)*.03; u.pitch = .85 + (h % 7)*.06; u.volume = .9; AU.busy = true; beep(1250, .04, .025, 'square'); const end = () => { if (!AU.busy) return; AU.busy = false; beep(900, .05, .02, 'square'); setTimeout(speak, 200); }; u.onend = end; u.onerror = end; setTimeout(end, 15000); try { speechSynthesis.speak(u); } catch (e) { AU.busy = false; } }
function mute(){ AU.q = []; AU.busy = false; try { speechSynthesis.cancel(); } catch (e) { } }
