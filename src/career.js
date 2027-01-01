// ═════════════════════════ logbook: shared by the console and the site's Career page ═════════════════════════
const store = { get(k, d){ try { const v = localStorage.getItem('fairway.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v){ try { localStorage.setItem('fairway.' + k, JSON.stringify(v)); } catch (e) { } } };
const LESSON_IDS = { dover: ['arrive', 'sail', 'cross', 'route', 'cruise', 'shelter', 'terminal', 'gale', 'closed', 'rush', 'overboard', 'smallboat', 'jobs', 'radar'],
  portsmouth: ['pm_arrive', 'pm_sail', 'pm_cross', 'pm_warship', 'pm_clash', 'pm_carrier', 'pm_submarine', 'pm_cold', 'pm_solent', 'pm_shelter', 'pm_terminal', 'pm_overboard', 'pm_radar'] };
const BADGES = [      // name, how, test(log, lessons done)
  ['First watch', 'Finish one watch', L => L.length > 0], ['Academy', 'Every exercise at one port', (L, d) => Object.values(LESSON_IDS).some(P => P.every(l => d[l]))],
  ['Gale hand', 'Ten movements in a gale', L => L.some(l => l.w === 'gale' && l.mov >= 10)], ['Fog signal', 'Ten movements in fog', L => L.some(l => l.w === 'fog' && l.mov >= 10)],
  ['Safe haven', 'Shelter five ships in a watch', L => L.some(l => l.shel >= 5)], ['Clean sheet', 'Twenty movements, no incident', L => L.some(l => l.mov >= 20 && !l.inc)], ['Full marks', 'Meet all four targets in a watch', L => L.some(l => l.tg === 4)], ['Rescuer', 'Bring people in danger ashore', L => L.some(l => l.res > 0)], ['Night owl', 'Ten movements on a radar watch', L => L.some(l => l.radar && l.mov >= 10)]];
