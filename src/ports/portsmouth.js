// ═════════════════════════ Portsmouth: the harbour, the naval base and the eastern Solent ═════════════════════════
// Layout, channel marks, piers, pontoons and lights from OpenStreetMap (portsmouth.geo.js). VHF channels, the closed channel for the carriers, the exclusion
// zones, passing areas, small boat channel and jetty codes from published harbour directions and notices (README). Ships of the base are real names; every
// move, time, load, wind limit and tug count is representative. Nothing here describes real movements. Not for navigation.
const PORT = {
  id: 'portsmouth', name: 'Portsmouth', full: 'Portsmouth Harbour', locode: 'GBPME', tz: 'Europe/London', origin: [50.8, -1.11], centre: [-25, -1115],
  harbour: [[-130, -1120], [-420, -1250], [-900, -1100], [-1100, 500], [-900, 1900], [200, 2400], [1700, 1900], [1500, 600], [500, -300], [420, -800], [90, -1070]],
  channels: { CH: ['Solent VTS', '12'], PC: ['Harbour Control', '11'], TM: ['International Port', '11'], NV: ['Naval Movements', '11'] },
  seats: {
    CH: { n: 'Solent', d: 'Solent VTS, Channel 12: ships in from sea, the Southampton traffic through the forts, and the anchorages.' },
    PC: { n: 'Harbour', d: 'Harbour Control, Channel 11: the channel and the narrow entrance, every clearance, pilots and tugs, and closing the channel.' },
    NV: { n: 'Naval', d: 'The day’s movement programme: approve each warship’s move for a time with enough tide, tugs and escorts.' },
    TM: { n: 'Terminal', d: 'Ferry port: ramps, unloading, loading, border and check-in booths, and the lorry park.' } },
  lead: 'Take the watch: fit warships, ferries and everyone else through one narrow entrance.', thruTitle: 'Southampton traffic',
  credits: '<p>Radio channels, the closed channel and the zones kept clear round warships, the small boat channel, the passing rules and the jetty codes follow the published directions of the harbour authority. Ships of the naval base are real; every movement, time and load is made up, and visiting warships are invented.</p>', notWith: 'the Royal Navy, the King’s Harbour Master, the ferry port or the ferry companies',
  tide: { z0: 2.8, M2: [1.43, 326], S2: [.44, 11], N2: [.28, 304], M4: [.18, 22] }, tideTop: 5.2,
  // the eastern Solent sets east and west; gap: the stream through the entrance, from how fast the tide rises and falls
  stream: { dir: 300, near: .9, off: 2.2, peakAfterHW: -3, meanHW: 4.5, springExtra: .6, gap: { at: [-25, -1115], r: 900, k: 2.6, flood: 340, ebb: 160 } },
  zone: { sea: 3900, guard: 4300, probe: 6800, plan: 4300, look: 2100, cpa: 330, hand: 6.4, force: 3.5, call: 10800, gap: 32, near: 26, yield: 260, swap: 1500, off: 5200, ch: 9500, drift: 1500 }, runIn: 2600,
  words: { again: 'Call again one mile from the Outer Spit Buoy.', will: 'Will call again before the Outer Spit Buoy.' },
  views: { strait: { n: 'Solent', c: [2500, -8500], w: 34000 }, approach: { n: 'Channel', c: [700, -3400], w: 9500 }, harbour: { n: 'Naval base', c: [120, 560], w: 2500 }, terminal: { n: 'Ferry port', c: [1090, 1240], w: 1150 } },
  tiles: { size: 512, levels: [{ res: .5, x0: -1536, y0: 2048, w: 3584, h: 4096 }, { res: 2, x0: -4096, y0: 4096, w: 8192, h: 9216 }, { res: 5, x0: -7680, y0: 5120, w: 17920, h: 17920 }, { res: 30, x0: -24576, y0: 15360, w: 61440, h: 46080 }] },
  // chan: the buoyed channel in from the Outer Spit Buoy, along its eastern side; chanOut: the western side, for ships leaving; pass: metres from the gap beyond which two ships may pass
  // lim: top speeds by distance from the gap; gates: where a ship waits for the channel, and the last place it can stop; meet: where tugs meet a carrier; open: when a closed channel can be opened behind a ship
  entrances: {
    H: { n: 'Harbour', mid: [-25, -1115], out: [1900, -6050], away: [1560, -6050], hold: [3500, -8200], wait: [[3500, -8200, 65]], lights: [-150, -1130], face: 160, wide: 200,
      chan: [[1900, -6050, 500], [1620, -4600, 900], [1420, -3500, 900], [800, -2420, 700], [310, -1800, 600], [35, -1230, 500]], chanOut: [[10, -1230, 400], [230, -1800, 600], [640, -2380, 700], [1230, -3500, 900], [1400, -4600, 900], [1560, -6050, 700]],
      lim: [[-9200, 17, 1], [-5200, 14, 1], [-3000, 12, 1], [-1700, 10], [-500, 8], [700, 6.5], [2400, 5]], limOut: [[-1500, 6.5], [-300, 8.5], [500, 10], [2400, 13, 1], [5300, 30, 1]], gates: [8000, 5200], near: 900, pass: 2700, clear: 2700, open: 4700, meet: [1560, -4300] } },
  // points ships steer by inside: coming in, and going out a little further west
  inner: { ent: [-100, -868, 500], spur: [-140, -500, 600], rail: [-268, 300, 600], base: [-278, 760, 400], corner: [-235, 930, 260], turn: [-70, 1130, 260], north: [150, 1228, 400], fleet: [480, 1248, 500], uh: [-380, 1300, 200], lockW: [100, 951, 200], lockE: [700, 951, 120], dock: [860, 1110, 300], quay: [1000, 1095, 200] },
  innerOut: { ent: [-120, -868, 500], spur: [-215, -500, 600], rail: [-343, 300, 600], base: [-353, 760, 400], corner: [-315, 950, 220], turn: [-110, 1205, 260], north: [150, 1302, 400], fleet: [480, 1322, 500] },
  // No 3 Basin is behind a lock: gates at both ends, w metres wide
  locks: { C: { n: 'the lock', mid: [463, 951], len: 210, secs: 620, gates: [[332, 951], [596, 951]], w: 33 } },
  berths: [
    { id: '2', k: 'ferry', also: ['cruise'], at: [1196, 1230], out: 251, swing: 400, turn: [690, 1195], back: [290], loa: 232, depth: 8.5, ent: 'H', via: ['ent', 'spur', 'rail', 'base', 'corner', 'turn', 'north', 'fleet'], tug: -1 },
    { id: '3', k: 'ferry', at: [1046, 1243], out: 257.6, swing: 350, turn: [700, 1190], back: [260], loa: 190, depth: 7.5, ent: 'H', via: ['ent', 'spur', 'rail', 'base', 'corner', 'turn', 'north', 'fleet'], tug: -1 },
    { id: '4', k: 'ferry', at: [1048, 1312], out: 259, swing: 350, turn: [705, 1235], back: [290], loa: 215, depth: 8, ent: 'H', via: ['ent', 'spur', 'rail', 'base', 'corner', 'turn', 'north', 'fleet'], tug: 1 },
    { id: '5', k: 'ferry', at: [1134, 1468], out: 214, swing: 320, turn: [735, 1318], back: [[870, 1357], [1006, 1366], 110], loa: 130, depth: 6.5, ent: 'H', via: ['ent', 'spur', 'rail', 'base', 'corner', 'turn', 'north', 'fleet'], tug: 1 },
    { id: 'AJQ', n: 'Albert Johnson Quay', short: 'AJQ', k: 'cargo', face: [1335, 1092], nrm: 279, hdg: 189, sw: [[1232, 1092]], loa: 145, depth: 8, ent: 'H', via: ['ent', 'spur', 'rail', 'base', 'corner', 'turn', 'north', 'fleet', 'dock', 'quay'] },
    { id: 'FHQ', n: 'Flathouse Quay', short: 'FHQ', k: 'cargo', face: [1236, 978], nrm: 343, hdg: 253, sw: [[1205, 1072]], loa: 165, depth: 9, ent: 'H', via: ['ent', 'spur', 'rail', 'base', 'corner', 'turn', 'north', 'fleet', 'dock'] },
    // the naval base, with the jetty codes of the published programme
    { id: 'PRJ', n: 'Princess Royal Jetty', k: 'naval', big: 1, carrier: 1, face: [-110, 600], nrm: 270, hdg: 0, sw: [[-290, 600]], loa: 300, depth: 12.5, ent: 'H', via: ['ent', 'spur', 'rail'] },
    { id: 'VJ', n: 'Victory Jetty', k: 'naval', big: 1, carrier: 1, face: [-122, 255], nrm: 270, hdg: 0, sw: [[-290, 262]], loa: 300, depth: 12.5, ent: 'H', via: ['ent', 'spur'] },
    { id: 'SRJ', n: 'South Railway Jetty', k: 'naval', face: [-103, -50], nrm: 262, hdg: 352, sw: [[-215, -66]], loa: 205, depth: 9.5, ent: 'H', via: ['ent', 'spur'] },
    { id: 'NCJ', n: 'North Corner Jetty', k: 'naval', face: [25, 772], nrm: 0, hdg: 90, sw: [[25, 890]], loa: 170, depth: 9, ent: 'H', via: ['ent', 'spur', 'rail', 'base', 'corner'] },
    { id: 'NWW', n: 'North West Wall', k: 'naval', face: [342, 1068], nrm: 309.6, hdg: 219.6, sw: [[250, 1142]], loa: 180, depth: 8.5, ent: 'H', via: ['ent', 'spur', 'rail', 'base', 'corner', 'turn'] },
    { id: 'FLJ1', n: 'Fountain Lake Jetty 1', short: 'FLJ1', k: 'naval', face: [509, 1140], nrm: 15.5, hdg: 105.5, sw: [[535, 1236]], loa: 160, depth: 8.5, ent: 'H', via: ['ent', 'spur', 'rail', 'base', 'corner', 'turn', 'north'] },
    { id: 'FLJ2', n: 'Fountain Lake Jetty 2', short: 'FLJ2', k: 'naval', face: [668, 1096], nrm: 15.5, hdg: 105.5, sw: [[694, 1192]], loa: 160, depth: 8.5, ent: 'H', via: ['ent', 'spur', 'rail', 'base', 'corner', 'turn', 'north', 'fleet'] },
    { id: 'FLJ3', n: 'Fountain Lake Jetty 3', short: 'FLJ3', k: 'naval', face: [827, 1052], nrm: 15.5, hdg: 285.5, sw: [[848, 1130]], loa: 150, depth: 7.5, ent: 'H', via: ['ent', 'spur', 'rail', 'base', 'corner', 'turn', 'north', 'fleet'] },
    { id: 'FLJ4', n: 'Fountain Lake Jetty 4', short: 'FLJ4', k: 'naval', face: [965, 1013], nrm: 15.5, hdg: 285.5, sw: [[982, 1078]], loa: 100, depth: 6, ent: 'H', via: ['ent', 'spur', 'rail', 'base', 'corner', 'turn', 'north', 'fleet', 'dock'] },
    { id: 'UHAF', n: 'Upper Harbour Ammunitioning Facility', short: 'UHAF', k: 'naval', only: 1, face: [-563, 1311], nrm: 41, hdg: 131, sw: [[-492, 1394]], loa: 215, depth: 9, ent: 'H', via: ['ent', 'spur', 'rail', 'base', 'corner', 'uh'] },
    { id: 'OFJ', n: 'Oil Fuel Jetty', k: 'naval', only: 1, face: [-455, -132], nrm: 68, hdg: 338, sw: [[-366, -96]], loa: 90, depth: 9.5, ent: 'H', via: ['ent', 'spur'] },
    { id: 'BN', n: 'No 3 Basin north', short: 'Basin N', k: 'naval', face: [925, 838], nrm: 0, hdg: 90, sw: [[890, 905]], loa: 140, depth: 8, ent: 'H', lock: 'C', via: ['ent', 'spur', 'rail', 'base', 'corner', 'lockW', 'lockE'] },
    { id: 'BE', n: 'No 3 Basin east', short: 'Basin E', k: 'naval', face: [1007, 690], nrm: 270, hdg: 0, sw: [[790, 760], [930, 690]], loa: 160, depth: 8, ent: 'H', lock: 'C', via: ['ent', 'spur', 'rail', 'base', 'corner', 'lockW', 'lockE'] }],
  coastguard: 'Solent Coastguard', fire: 'Hampshire Fire and Rescue',
  craft: {
    tugs: [{ n: 'SD Tempest', x: 172, y: 858, h: 90 }, { n: 'SD Bountiful', x: 172, y: 842, h: 90 }, { n: 'SD Independent', x: 172, y: 826, h: 90 }, { n: 'SD Indulgent', x: 172, y: 810, h: 90 }, { n: 'SD Reliable', x: 208, y: 850, h: 90 }, { n: 'SD Impulse', x: 208, y: 834, h: 90 }, { n: 'SD Christina', x: 208, y: 818, h: 90 }],
    gale: { at: [33, 27], sea: [-5200, -2900], say: 'They come down from Southampton.', tugs: [{ n: 'Solent Warden', x: 208, y: 802, h: 90 }, { n: 'Itchen Guardian', x: 172, y: 794, h: 90 }] },
    via: [[-100, -868], [-140, -500], [-240, 0], [-250, 300], [-300, 640], [-262, 800], [-150, 920], [60, 920], [200, 960], [-180, 1040], [0, 1180], [300, 1240], [600, 1220], [800, 1180], [960, 1100], [1180, 1085], [860, 1290], [-380, 1300], [-330, -250], [-300, -560], [-330, -800], [20, -380], [5, -660], [60, -752],
      [-10, -1230], [300, -1800], [720, -2380], [1320, -3500], [1500, -4600], [1700, -6000], [2700, -7200], [4300, -9200], [5400, -12500], [60, -2000], [-900, -2900], [-3000, -3500], [-5200, -2900], [-9000, -2700], [-1900, -4450], [-300, -5200], [-4300, -5000], [3400, -4600], [4600, -6000], [6500, -5200], [2000, -2300], [2600, -10000], [7800, -11000]],
    lifeboat: { n: 'Portsmouth lifeboat', x: 84, y: -692, h: 330 }, rescue: { n: 'Coastguard launch', x: 2, y: -640, h: 340 }, barge: { n: 'Fuel barge Solent Lady', x: -420, y: 40, h: 0 }, dredger: { n: 'Dredger Sand Heron', x: -690, y: 62, h: 84 },
    pilot: { n: 'Pilot boat Spitfire', x: 36, y: -420, h: 350 }, patrol: { n: 'Harbour launch', x: 36, y: -450, h: 350 }, police: [{ n: 'Police launch 1', x: 232, y: 866, h: 90 }, { n: 'Police launch 2', x: 232, y: 856, h: 90 }, { n: 'Police launch 3', x: 232, y: 846, h: 90 }, { n: 'Police launch 4', x: 232, y: 836, h: 90 }], lines: 4 },
  // small craft keep to the small boat channel on the western side (way, sea to harbour)
  small: { ent: 'H', keep: 9, sea: [[-3200, -3900], [-900, -5200], [3600, -4300], [5600, -3600]], way: [[150, -2300], [60, -2000], [10, -1750], [-75, -1330], [-112, -1130], [-185, -920], [-262, -740]], round: p => p[0] > 2600 && p[1] > -3600, via: [[1500, -2500]] },
  bay: [-3800, -5600, 5200, -2700], nexts: ['west', 'caen'], closes: ['caen', 'isles', 'cherbourg'],
  marinas: [
    { n: 'Haslar Marina', ent: 'H', free: 1, near: 1, full: .84, track: [[-325, -790], [-345, -870], [-385, -911]], fairway: [[-418, -908], [-423, -885], [-423, -850], [-421, -828]], pontoons: [[[-517, -815], [-437, -840]], [[-531, -852], [-437, -882]], [[-549, -890], [-402, -934], -1]] },
    { n: 'Haslar Marina', ent: 'H', free: 1, near: 1, full: .84, track: [[-325, -790], [-345, -900], [-372, -985]], fairway: [[-416, -990], [-438, -974], [-452, -1012]], pontoons: [[[-549, -890], [-412, -931], 1], [[-570, -932], [-452, -992]], [[-594, -968], [-462, -1043], -1]] },
    { n: 'Haslar Marina', ent: 'H', free: 1, near: 1, full: .8, track: [[-325, -790], [-345, -900], [-380, -1080], [-440, -1185], [-512, -1188]], fairway: [[-512, -1168], [-540, -1146], [-566, -1152], [-598, -1150]], pontoons: [[[-612, -994], [-476, -1094], 1], [[-644, -1017], [-522, -1116]], [[-687, -1041], [-582, -1135]]] },
    { n: 'Royal Clarence Marina', ent: 'H', free: 1, near: 1, aisle: 17, off: 6.2, full: .78, track: [[-315, -560], [-350, -250], [-385, 20], [-470, 140], [-640, 165], [-800, 140]], fairway: [[-838, 150], [-838, 190], [-838, 230], [-838, 270], [-838, 310], [-838, 350], [-841, 385], [-846, 420]], pontoons: [440, 403, 368, 332, 293, 251, 214, 163].map(y => [[-961, y], [-862, y]]) },
    { n: 'Premier Marina', ent: 'H', free: 1, near: 1, aisle: 18, off: 6.4, full: .86, track: [[-315, -560], [-365, -260], [-430, -185]], fairway: [[-478, -140], [-500, -112], [-535, -145], [-562, -172], [-590, -205]], pontoons: [[[-697, -218], [-597, -114]], [[-660, -248], [-567, -149]], [[-630, -280], [-544, -192]], [[-600, -312], [-534, -240]]] },
    { n: 'Gunwharf Quays', ent: 'H', near: 1, aisle: 17, off: 6, full: .7, ask: ['cross the channel to Gunwharf', 'cross the channel and leave by the small boat channel'], track: [[-185, -690], [40, -655], [104, -638]], fairway: [[110, -612], [108, -596]], pontoons: [[[117, -535], [119, -573]], [[172, -577], [152, -592]], [[160, -562], [140, -577]]] }],
  anchorages: [
    { id: 'N', n: 'Spithead', good: [150, 320], max: 400, at: [[-250, -4150], [-900, -4050]] },
    { id: 'T', n: 'St Helens Roads', good: [200, 330], max: 400, at: [[2300, -9300], [2600, -10500], [3100, -11500], [1900, -8500]] },
    { id: 'M', n: 'Mother Bank', good: [110, 280], max: 250, at: [[-4300, -5000], [-5300, -4900], [-6300, -4700], [-3500, -5200]] },
    { id: 'H', n: 'Upper Harbour', good: [0, 360], max: 60, in: 1, at: [[-430, 1640], [-360, 1760], [-450, 1860], [-340, 1940], [-420, 2060]], way: [[-262, -740], [-300, -500], [-330, 200], [-320, 760], [-300, 1000], [-330, 1300]] }],
  ways: {
    toAnchor: (me, g, a) => { const F = me[1] < -13600 ? [[6300, -13400]] : [], N = [3300, -7700]; return a.id === 'T' ? [...F, [Math.max(4200, g[0] + 1300), g[1] - 200]] : me[1] < -9000 ? [...F, [4700, -9900], N, ...wayBy(N, g)] : wayBy(me, g); }, leave: (a, nx, back) => a.id === 'T' ? [[4700, -10200], ...back.slice(2)] : [...wayBy(a.at[0], [2050, -7200]), ...back],
    back: a => a.id === 'T' ? [[4200, -9700], [3500, -8300]] : a.id === 'M' ? [[-1900, -4700], [500, -5050]] : [[500, -5000]], shelterFrom: d => d > 90 && d < 300 ? ['west', 'caen', 'west'] : ['caen', 'west'] },
  // sea tracks, from the edge of the chart to the forts. Ships come in on the eastern side and leave on the western
  routes: {
    caen: { n: 'Caen', far: [[14500, -30500], [9800, -20500], [7000, -13800], [4600, -9500]], back: [[2050, -7200], [3500, -9400], [5600, -13000], [8300, -20500], [12800, -30500]], min: 345 },
    cherbourg: { n: 'Cherbourg', far: [[-300, -30500], [5600, -19500], [6900, -14000], [4600, -9500]], back: [[2050, -7200], [3500, -9400], [5400, -13200], [3600, -19500], [-2600, -30500]], min: 180 },
    isles: { n: 'the Channel Islands', far: [[-1500, -30500], [5200, -19800], [6800, -14100], [4600, -9500]], back: [[2050, -7200], [3500, -9400], [5300, -13300], [3000, -19800], [-3800, -30500]], min: 420 },
    stmalo: { n: 'St Malo', far: [[-900, -30500], [5400, -19600], [6900, -14000], [4600, -9500]], back: [[2050, -7200], [3500, -9400], [5400, -13200], [3300, -19600], [-3200, -30500]], min: 540 },
    spain: { n: 'Spain', far: [[-2500, -30500], [4900, -20000], [6700, -14200], [4600, -9500]], back: [[2050, -7200], [3500, -9400], [5200, -13400], [2600, -20000], [-4800, -30500]], min: 1500 },
    west: { n: 'the western Channel', far: [[-3500, -30500], [4600, -20200], [6700, -14200], [4600, -9500]], back: [[2050, -7200], [3500, -9400], [5200, -13400], [2300, -20200], [-5500, -30500]], min: 900 },
    sea: { n: 'sea', far: [[21000, -30500], [12600, -20000], [8200, -13000], [4900, -9500]], back: [[2050, -7200], [3600, -9500], [6400, -13000], [11000, -20500], [19000, -30500]], min: 900 } },
  lanes: {      // ships for Southampton pass between the forts and along the north side of Ryde Middle
    IN: [[22500, -30500], [10500, -14500], [9000, -10200], [5800, -8350], [3600, -7250], [1850, -6000], [-300, -5050], [-1900, -4400], [-5600, -2700], [-9000, -2500], [-12700, -2750], [-16000, -1000]],
    OUT: [[-15500, -1350], [-12700, -3100], [-9000, -2900], [-5500, -3100], [-1900, -4800], [-200, -5450], [1850, -6280], [3600, -7600], [5700, -8750], [8300, -10500], [9700, -14500], [20800, -30500]] },
  laneN: { IN: 'inbound for Southampton', OUT: 'outbound from Southampton' }, laneShow: false, thru: { start: 2, every: [800, 2300], wide: 40, tight: 1, call: .7 },
  services: [
    { op: 'BF', n: 'Brittany Ferries Caen', to: 'caen', turn: 85, pref: ['2', '4', '3'], ships: ['Mont St Michel', 'Guillaume de Normandie'], dep: ['08:15', '14:45', '22:45'] },
    { op: 'BF', n: 'Brittany Ferries St Malo', to: 'stmalo', turn: 110, pref: ['4', '2'], ships: ['Saint-Malo'], dep: ['20:15'] },
    { op: 'BF', n: 'Brittany Ferries Cherbourg', to: 'cherbourg', turn: 80, pref: ['3', '4', '2'], ships: ['Barfleur'], dep: ['09:30', '18:20'] },
    { op: 'BF', n: 'Brittany Ferries Spain', to: 'spain', turn: 150, pref: ['4', '2'], ships: ['Santoña', 'Galicia', 'Salamanca'], dep: ['11:45', '17:15'] },
    { op: 'BF', n: 'Brittany Ferries Guernsey', to: 'isles', turn: 100, pref: ['5', '3'], ships: ['Commodore Goodwill', 'Islander'], dep: ['09:45', '19:15'] },
    { op: 'DF', n: 'DFDS Jersey', to: 'isles', turn: 100, pref: ['3', '5'], ships: ['Stena Vinga', 'Arrow Trader'], dep: ['12:30', '21:20'] }],
  ships: {
    'Mont St Michel': ['MSMI', 173.9, 28.5, 6.2, 48, 190], 'Guillaume de Normandie': ['GUIL', 194.7, 27.8, 6.5, 52, 180], 'Saint-Malo': ['SMAL', 194.7, 27.8, 6.5, 50, 170], 'Barfleur': ['BARF', 158, 23.3, 5.8, 42, 130],
    'Santoña': ['SNTO', 214.5, 27.8, 6.4, 60, 150], 'Galicia': ['GALI', 214.5, 27.8, 6.4, 60, 150], 'Salamanca': ['SALA', 214.5, 27.8, 6.4, 60, 150], 'Commodore Goodwill': ['GOOD', 126.4, 21, 5.8, 46, 24], 'Islander': ['ISLA', 124.9, 23.4, 5.2, 44, 30], 'Stena Vinga': ['VING', 124.2, 21, 5.8, 46, 26], 'Arrow Trader': ['ARRO', 122.3, 19.8, 5.3, 42, 18] },
  ops: { BF: { n: 'Brittany Ferries', hull: '#f5f7f8', top: '#fdfdfc', fun: '#2a5d9f', ink: '#2a5d9f' }, DF: { n: 'DFDS', hull: '#0c2340', top: '#eef1f4', fun: '#0c2340', ink: '#1a5d78' } },
  checkin: { BF: 'BF', DF: 'DFDS' }, tap: { n: 'Lorry holding area', at: 'at the lorry park off the motorway' },
  occasional: [
    { k: 'cruise', n: 'Silver Meridian', c: 'SMER', loa: 205, beam: 27, dr: 6.8, arr: '06:10', dep: '12:40', berth: '2', from: 'west', to: 'caen' }, { k: 'cargo', n: 'Costa Platano', c: 'PLAT', loa: 158, beam: 24, dr: 7.8, arr: '10:50', dep: '23:30', berth: 'FHQ', from: 'west', to: 'west' },
    { k: 'coaster', n: 'Wight Trader', c: 'WGHT', loa: 89, beam: 13, dr: 5, arr: '12:10', dep: '19:40', berth: 'AJQ', from: 'caen', to: 'west' }, { k: 'coaster', n: 'Langstone Bay', c: 'LANG', loa: 99, beam: 15, dr: 5.5, arr: '21:30', dep: '05:20', berth: 'AJQ', from: 'west', to: 'caen' }],
  tugWind: { ferry: [37, 46], cruise: [20, 30] },
  smallBoat: { x: [5200, 11500], y: [-15500, -9500], n: [2, 7], to: [3200, -8000], say: 'A yacht has sunk and its life raft is drifting, # people aboard' }, giveUp: { n: 'Cowes', way: [[-900, -4700], [-3600, -4600]] },
  stray: { ent: 'H', pts: [[3300, -2500], [1420, -3450], [-500, -4500], [-900, -4900]], stop: 1640, say: 'is crossing the main channel without calling.', need: 'Crossing the main channel' },
  // ── ferries that cross all day. a and b: each ship's own place at the two ends; narrow: the part it shares with ships
  shuttles: [
    { id: 'car', n: 'Isle of Wight car ferry', t: 'car', loa: 89.7, beam: 18.5, kn: 11.5, every: 60, hours: [5, 24], dwell: 9, from: 'the Camber', to: 'Fishbourne', slow: 3.5, near: 8, nearR: 1900, clear: 330, wind: 48, narrow: [-2450, -700, 560, 1700], keep: 25,
      ships: [{ n: 'Victoria of Wight', a: [176, -788, 0], b: [-7130, -7170] }, { n: 'St Clare', a: [176, -788, 0], b: [-7130, -7170] }],
      way: [[118, -783, 0], [62, -752, 0], [-5, -745, 0], [-62, -800, 0], [-62, -880], [-30, -1115], [249, -1640], [215, -1850], [115, -2183], [-26, -2477], [-1208, -3559], [-1821, -3862], [-5800, -6150], [-6960, -7040]] },
    { id: 'cat', n: 'Ryde catamaran', t: 'cat', loa: 40.9, beam: 12, kn: 20, every: 30, hours: [5, 24], dwell: 7, from: 'the Harbour station', to: 'Ryde Pier', slow: 5, near: 10, nearR: 1900, clear: 150, wind: 42, narrow: [-2450, -700, 270, 1500, 470], keep: 30,
      ships: [{ n: 'Wight Ryder I', a: [44, -440], b: [-3468, -6700] }, { n: 'Wight Ryder II', a: [44, -440], b: [-3468, -6700] }], way: [[46, -500, 0], [28, -590, 0], [-45, -710, 0], [-70, -820], [-55, -900], [-30, -1115], [278, -1596], [262, -1880], [205, -2450], [-880, -3640], [-3294, -6112]] },
    { id: 'hover', n: 'Hovercraft', t: 'hover', loa: 22.4, beam: 12.9, kn: 40, every: 30, hours: [6.5, 21], dwell: 9, from: 'Southsea', to: 'Ryde', slow: 9, near: 40, wind: 30, keep: 60, ships: [{ n: 'Solent Flyer', a: [700, -1690], b: [-3385, -7390] }, { n: 'Island Flyer', a: [735, -1715], b: [-3350, -7405] }], way: [[640, -2000, 0], [-2900, -6500]] },
    { id: 'gos', n: 'Gosport ferry', t: 'small', loa: 32.6, beam: 10, kn: 8, every: 15, hours: [5.5, 24], dwell: 3, from: 'the Hard', to: 'Gosport', slow: 4, near: 8, clear: 50, wind: 50, narrow: [1e9, 1e9, 60], keep: 15, ships: [{ n: 'Spirit of Gosport', a: [33, -322], b: [-415, -590] }, { n: 'Harbour Spirit', a: [33, -322], b: [-415, -590] }], way: [[-60, -365], [-375, -500], [-403, -540, 0]] }],
  // ── the naval base. at: where each ship lies when the day starts (@N1: at anchor at Spithead; SEA: out)
  naval: {
    fleet: [
      { n: 'HMS Queen Elizabeth', c: 'QNLZ', pn: 'R08', cls: 'carrier', at: 'PRJ', loa: 284, beam: 39, dr: 11, T: { deck: 73, fend: 17, vs: 15, acc: .035, dec: .02, rot: 14, sail: 1.6 } }, { n: 'HMS Prince of Wales', c: 'PWLS', pn: 'R09', cls: 'carrier', at: 'VJ', loa: 284, beam: 39, dr: 11, T: { deck: 73, fend: 17, vs: 15, acc: .035, dec: .02, rot: 14, sail: 1.6 } },
      ...[['HMS Dauntless', 'DAUN', 'D33', 'FLJ1'], ['HMS Diamond', 'DIAM', 'D34', 'NWW'], ['HMS Dragon', 'DRGN', 'D35', 'FLJ2'], ['HMS Defender', 'DFND', 'D36', 'SEA'], ['HMS Duncan', 'DUNC', 'D37', 'BE']].map(([n, c, pn, at]) => ({ n, c, pn, at, cls: 'destroyer', loa: 152.4, beam: 21.2, dr: 7.4 })),
      { n: 'HMS Kent', c: 'KENT', pn: 'F78', cls: 'frigate', at: 'BN', loa: 133, beam: 16.1, dr: 7 }, { n: 'HMS Iron Duke', c: 'IRON', pn: 'F234', cls: 'frigate', at: 'SEA', loa: 133, beam: 16.1, dr: 7 },
      ...[['HMS Tyne', 'TYNE', 'P281', 'SEA'], ['HMS Mersey', 'MERS', 'P283', 'FLJ3']].map(([n, c, pn, at]) => ({ n, c, pn, at, cls: 'opv', loa: 79.5, beam: 13.5, dr: 3.8 })), { n: 'HMS Ledbury', c: 'LEDB', pn: 'M30', cls: 'mcmv', at: 'FLJ4', loa: 60, beam: 10, dr: 3.4 }, { n: 'HMS Hurworth', c: 'HURW', pn: 'M39', cls: 'mcmv', at: 'SEA', loa: 60, beam: 10, dr: 3.4 },
      { n: 'RFA Tidespring', c: 'TSPR', pn: 'A136', cls: 'rfa', at: 'SEA', loa: 200.9, beam: 28.6, dr: 8.5, T: { vs: 15, acc: .045, rot: 24, sail: 1.1 } },
      { n: 'Vaillante', c: 'VAIL', pn: 'F 790, visiting', cls: 'frigate', at: '@N1', loa: 142, beam: 20, dr: 5.9 }, { n: 'Nereid', c: 'NERE', pn: 'visiting submarine', cls: 'submarine', at: 'SEA', loa: 72, beam: 7.5, dr: 6.8, T: { vs: 11, rot: 30, sail: .2 } }],
    // the day's moves. to: SEA or a jetty; HW: an hour's work round the next high water; cold: no engines, moved by tugs; lvl: core always, busy only when busy
    day: [
      { n: 'HMS Dauntless', at: '07:35', to: 'SEA', rem: 'Sea trials' }, { n: 'HMS Mersey', at: '08:15', to: 'SEA', rem: 'Patrol' }, { n: 'HMS Diamond', at: '08:50', to: 'UHAF', rem: 'Ammunition, red flag flying', lvl: 'core' }, { n: 'HMS Tyne', at: '09:40', to: 'FLJ3', rem: 'From fishery patrol' }, { n: 'HMS Ledbury', at: '10:25', to: 'SEA', rem: 'Exercise off the Nab' },
      { n: 'HMS Queen Elizabeth', at: 'HW', to: 'SEA', rem: 'Channel closed', lvl: 'core' }, { n: 'HMS Kent', at: '11:30', to: 'NCJ', rem: 'Cold move out of the basin', cold: 1 }, { n: 'Vaillante', at: '13:10', to: 'FLJ1', rem: 'Three-day visit', lvl: 'core' }, { n: 'RFA Tidespring', at: '14:20', to: 'SRJ', rem: 'Stores', lvl: 'core' },
      { n: 'HMS Dragon', at: '15:30', to: 'SEA', rem: 'Work-up' }, { n: 'HMS Ledbury', at: '16:40', to: 'OFJ', rem: 'Fuel' }, { n: 'HMS Diamond', at: '17:20', to: 'NWW', rem: 'Ammunition finished', lvl: 'core' }, { n: 'HMS Ledbury', at: '18:40', to: 'FLJ4', rem: 'Fuelled' }, { n: 'Nereid', at: '19:30', to: 'FLJ2', rem: 'Channel closed' },
      { n: 'HMS Iron Duke', at: '20:30', to: 'BN', rem: 'Into the basin for work' }, { n: 'HMS Defender', at: '21:40', to: 'FLJ4', rem: 'Home from sea', lvl: 'busy' }, { n: 'HMS Hurworth', at: '05:50', to: 'FLJ4', rem: 'Home from sea', lvl: 'busy' }],
    closed: [[-180, -700], [60, -760], [130, -1200], [420, -1700], [900, -2260], [1560, -3600], [1760, -4450], [1900, -4950], [1250, -4950], [1180, -4050], [1040, -3350], [500, -2500], [60, -2050], [-130, -1400], [-170, -1150], [-260, -900]], closedAt: [700, -2900] },
  weather: {
    sw: { n: 'South-westerly', d: 'A fresh breeze over the Isle of Wight. A working day.', dir: 230, kn: 15, gust: 21, vis: 12000, sea: 1 }, calm: { n: 'High pressure', d: 'Light winds, warm, and every yacht in the Solent is out.', dir: 150, kn: 5, gust: 7, vis: 18000, sea: 0, yachts: 1.6 },
    gale: { n: 'South-west gale', d: 'Too much wind for the carriers. Tugs for most ships, and boats running for shelter.', dir: 225, kn: 37, gust: 48, vis: 7000, sea: 3 }, ne: { n: 'North-easterly', d: 'Strong, cold and on the beam along the jetties. Near the limits for big ships.', dir: 50, kn: 24, gust: 31, vis: 9000, sea: 2 },
    fog: { n: 'Solent fog', d: 'Under half a mile. Ships slow down and need more room.', dir: 160, kn: 4, gust: 5, vis: 650, sea: 0 } },
  limit: () => [[-1238, -8267], [685, -5347], [1235, -4469], [790, -3269], [-706, -1678]], limitN: 'Dockyard Port limit',
  lamps: [[-90, 200], [-90, 600], [60, 740], [300, 1080], [520, 1110], [700, 1060], [900, 1005], [1120, 1260], [1180, 1330], [1260, 1440], [1380, 1100], [1000, 760], [60, -380], [150, -640], [-480, 1290], [-600, 1300]],
  roadNames: ['M275', 'A3'], credit: 'Contains modified Copernicus Sentinel data 2023-2026 · © Environment Agency LIDAR (OGL v3) · Layout © OpenStreetMap contributors', mapCredit: '© OpenStreetMap contributors',
  sources: 'Harbour directions, local notices and the jetty codes: King’s Harbour Master Portsmouth.'
};
