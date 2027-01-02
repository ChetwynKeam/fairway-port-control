// ═════════════════════════ Port of Dover ═════════════════════════
// Layout, lights, buoys and traffic lanes from OpenStreetMap (dover.geo.js). VHF channels, entry signals, reporting distance and
// stern-to berthing from published sources (README). Timetable, loads, wind limits and depths are representative. Not for navigation.
const PORT = {
  id: 'dover', name: 'Dover', full: 'Port of Dover', locode: 'GBDVR', tz: 'Europe/London', origin: [51.12, 1.33], centre: [200, 0],
  harbour: [[936, 205], [936, 0], [950, -100], [800, -300], [0, -775], [-150, -955], [-760, -960], [-1200, -600], [-1180, 200], [-560, 620], [-100, 660], [560, 1000], [890, 800]],
  channels: { CH: ['Channel VTS', '11'], PC: ['Dover Port Control', '74'], TM: ['Terminal Control', 'UHF'] },
  seats: {
    CH: { n: 'Channel', d: 'Channel VTS, Channel 11: ships reporting in the strait, ferries handed to and from the port.' },
    PC: { n: 'Port Control', d: 'Dover Port Control, Channel 74: both entrances, the harbour, berths, pilots and tugs.' },
    TM: { n: 'Terminal', d: 'Ramps, unloading, loading, border and check-in booths, assembly lanes and the A20.' } },
  tide: { z0: 3.67, M2: [2.25, 331], S2: [.71, 22], N2: [.42, 308] },
  stream: { dir: 48, near: 2.4, off: 3.4, peakAfterHW: 1.5, meanHW: 6.0, springExtra: .8 },
  views: { strait: { n: 'Strait', c: [14500, -3500], w: 47000 }, approach: { n: 'Approaches', c: [2600, -900], w: 11500 }, harbour: { n: 'Harbour', c: [-60, -40], w: 2650 }, terminal: { n: 'Terminal', c: [330, 700], w: 1250 } },
  tiles: { size: 512, levels: [{ res: .5, x0: -2048, y0: 1536, w: 4096, h: 3072 }, { res: 2, x0: -3072, y0: 2560, w: 5120, h: 5120 }, { res: 5, x0: -6000, y0: 6000, w: 12000, h: 12000 }, { res: 30, x0: -9000, y0: 20000, w: 51000, h: 44000 }] },
  // mid: the middle of the gap; out: where the approach lines up; away: where ships leaving pass; wait: waiting places and the way they spread; hold: waiting area outside; lights: where the port signals stand
  entrances: {
    E: { n: 'Eastern', mid: [936, 98], out: [2150, -165], away: [2050, -540], hold: [4300, -1250], wait: [[4150, -880, 15]], lights: [922, 212], face: 95, wide: 195 },
    W: { n: 'Western', mid: [-78, -857], out: [270, -1750], away: [560, -1690], hold: [1500, -3600], wait: [[150, -3700, 275], [2300, -1250, 280]], lights: [-150, -942], face: 157, wide: 240 } },
  // ferry berths: the linkspan, the way the berth points out to sea, and how far out ships swing
  berths: [
    { id: '2', k: 'ferry', tug: -1, at: [604, 771], out: 162, swing: 350, loa: 215, depth: 7.5, ent: 'E' },
    { id: '3', k: 'ferry', tug: 1, at: [560, 754], out: 162, swing: 355, loa: 215, depth: 7.5, ent: 'E' },
    { id: '5', k: 'ferry', tug: -1, at: [442, 668], out: 156, swing: 320, loa: 215, depth: 7.5, ent: 'E' },
    { id: '6', k: 'ferry', tug: 1, at: [397, 650], out: 156, swing: 320, loa: 215, depth: 7.5, ent: 'E' },
    { id: '7', k: 'ferry', tug: 1, at: [265, 564], out: 137.6, swing: 345, loa: 235, depth: 8, ent: 'E' },
    { id: '8', k: 'ferry', tug: -1, at: [208, 451], out: 138, swing: 355, loa: 235, depth: 8, ent: 'E' },
    { id: '9', k: 'ferry', tug: 1, at: [164, 413], out: 138, swing: 360, loa: 235, depth: 8, ent: 'E' },
    { id: 'LB', n: 'Eastern Arm lay-by', short: 'Lay-by', k: 'layby', face: [903, 470], nrm: 273.5, hdg: 176.5, sw: [[735, 395]], loa: 235, depth: 8, ent: 'E' },
    { id: 'CT1', n: 'Cruise Terminal 1', k: 'cruise', face: [-917, -766], nrm: 38, hdg: 128, sw: [[-690, -712]], loa: 300, depth: 9, ent: 'W' },
    { id: 'CT2', n: 'Cruise Terminal 2', k: 'cruise', face: [-572, -885], nrm: 2.6, hdg: 92.6, sw: [[-225, -625], [-335, -785]], loa: 330, depth: 10.5, ent: 'W' },
    { id: 'WD4', n: 'Cargo east face', k: 'cargo', face: [-614, -393], nrm: 59, hdg: 149, sw: [[-400, -330]], loa: 240, depth: 10, ent: 'W' },
    { id: 'WD5', n: 'Cargo west face', k: 'cargo', face: [-873, -497], nrm: 127, hdg: 37, sw: [[-735, -622]], loa: 150, depth: 9, ent: 'W' }],
  coastguard: 'Dover Coastguard', fire: 'Kent Fire and Rescue',
  craft: {      // harbour craft and where they lie
    tugs: [{ n: 'DHB Doughty', x: -585, y: -226, h: 60 }, { n: 'DHB Dauntless', x: -612, y: -242, h: 60 }],
    // tugs brought in for a gale (invented names): in at this wind, away again below the second, from and to this point at sea
    gale: { at: [33, 27], sea: [3600, -2300], tugs: [{ n: 'Kent Guardian', x: -578, y: -239, h: 60 }, { n: 'Channel Warden', x: -605, y: -255, h: 60 }] },
    via: [[-300, 20], [-420, -170], [-250, -380], [-430, -620], [-700, -680], [200, 0], [450, 250], [700, 420], [800, 150], [520, -250], [1500, -150], [1300, -700], [700, -900], [200, -1100], [-500, -1250], [1900, 900], [3600, 300], [6000, 900], [8300, 3000], [8400, 6000], [-2200, -2500], [-4200, -3600]],      // open water, for small craft finding their way
    // rescue and work boats (names and where they lie are representative)
    lifeboat: { n: 'Dover lifeboat', x: -522, y: -193, h: 60 }, rescue: { n: 'Coastguard rescue ship', x: 340, y: -522, h: 59 }, barge: { n: 'Fuel barge Medway', x: 420, y: -474, h: 59 }, dredger: { n: 'Dredger Sandgate', x: 500, y: -426, h: 59 },
    pilot: { n: 'DHB Diligent', x: -636, y: -258, h: 60 }, patrol: { n: 'Harbour patrol', x: -553, y: -207, h: 60 }, lines: 3 },
  marina: { track: [[-25, -924], [-251, -503], [-512, -95], [-540, -69], [-565, -82], [-600, -141], [-632, -177], [-658, -194], [-690, -202]], ent: 'W',
    fairway: [[-728, -176], [-757, -163], [-817, -143], [-868, -125], [-918, -108], [-967, -91], [-1010, -77], [-1052, -64], [-1088, -52]],      // past the pontoon ends
    pontoons: [[[-787, -269], [-757, -180]], [[-851, -262], [-817, -160]], [[-898, -242], [-866, -143]], [[-949, -223], [-917, -126]], [[-995, -199], [-966, -109]], [[-1036, -173], [-1010, -95]], [[-1073, -143], [-1052, -80]], [[-1103, -115], [-1087, -69]]],
    bay: [-4200, -6200, 2200, -2100] },
  // where ships wait or shelter: good: the winds (from, to, clockwise) each one is sheltered from; max: longest ship
  anchorages: [
    { id: 'D', n: 'The Downs', good: [200, 340], max: 400, at: [[7000, 8300], [7350, 9500], [6900, 10800], [7500, 12000], [6950, 13300], [8300, 10200]] },
    { id: 'M', n: "St Margaret's Bay", good: [230, 20], max: 200, at: [[5600, 2100], [6300, 3100], [6900, 4300]] },
    { id: 'F', n: 'Folkestone Roads', good: [300, 75], max: 400, at: [[-5300, -4300], [-6700, -5600], [-3900, -5400], [-7600, -7200], [-5300, -6900], [-8300, -5200], [-6400, -8300]] },
    { id: 'H', n: 'Outer Harbour', good: [0, 360], max: 60, in: 1, at: [[-420, 190], [-300, 330], [-610, 130], [-180, 420], [-470, 330]] }],
  // sea tracks, from far out to the entrance; the mapped ferry lines, kept apart so ships pass port to port
  routes: {
    calais: { n: 'Calais', far: [[35300, -16420], [34467, -16100], [31247, -16820], [28900, -16950], [26434, -15900], [22244, -12600], [18532, -9650], [13766, -6350], [8286, -3050], [4900, -1250]], back: [[4300, -1650], [8100, -3900], [13500, -7200], [18200, -10500], [22000, -13400], [26000, -16700], [28900, -17900], [31300, -17500], [34500, -16700], [35400, -16500]], min: 90,
      port: { way: [[35500, -16100], [36400, -15850]], at: [[37150, -15650, 262], [37250, -15870, 262], [37050, -15990, 262], [36900, -15500, 262], [37400, -15480, 262], [36750, -16060, 262], [36600, -15650, 262], [36500, -15980, 262], [37000, -15780, 262], [36700, -15820, 262]] } },
    dunkirk: { n: 'Dunkirk', far: [[41500, -8900], [32509, -8100], [26158, -6950], [23287, -5150], [18827, -450], [12500, 850], [8425, 620], [4900, -250]], back: [[4300, -1350], [8600, -450], [13500, -300], [18400, -1700], [20700, -3900], [23000, -6100], [26158, -7800], [32509, -8800], [41500, -9600]], min: 120 },
    west: { n: 'Channel, west', far: [[-8500, -23000], [-4200, -14500], [-900, -7500], [700, -4200]], back: [[1500, -4600], [-300, -8000], [-3300, -15000], [-7600, -23500]] },
    north: { n: 'North Sea', far: [[13500, 19500], [10800, 12500], [7600, 4200], [5600, 900], [3900, -1700]], back: [[3600, -2100], [6300, 500], [8300, 4000], [11700, 12500], [14400, 19500]] } },
  lanes: {      // through traffic in the separation scheme, from the charted lanes
    SW: [[36200, 23200], [34018, 19053], [30460, 12155], [23614, 5628], [16769, -907], [9565, -7575], [2362, -14252], [-4842, -20937], [-8500, -24300]],
    NE: [[8100, -24300], [8794, -22121], [14570, -16065], [20345, -10015], [26121, -3972], [32776, 1288], [41230, 5526], [43500, 6700]] },
  services: [
    { op: 'PO', n: 'P&O Ferries', to: 'calais', turn: 50, pref: ['8', '9', '7', '5', '6'], ships: ['P&O Pioneer', 'P&O Liberté', 'Spirit of Britain', 'Spirit of France'], dep: ['01:40', '04:25', '06:30', '08:20', '10:10', '12:05', '14:00', '16:00', '18:10', '20:20', '22:35'] },
    { op: 'DF', n: 'DFDS Calais', to: 'calais', turn: 50, pref: ['6', '5', '3', '2', '7'], ships: ["Côte d'Opale", 'Côte des Dunes', 'Côte des Flandres'], dep: ['00:10', '02:45', '05:10', '06:50', '08:30', '10:05', '11:35', '13:05', '14:35', '16:05', '17:35', '19:10', '21:10'] },
    { op: 'DF', n: 'DFDS Dunkirk', to: 'dunkirk', turn: 60, pref: ['2', '3', '5', '6'], ships: ['Dover Seaways', 'Delft Seaways', 'Dunkerque Seaways'], dep: ['02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00', '23:59'] },
    { op: 'IF', n: 'Irish Ferries', to: 'calais', turn: 50, pref: ['7', '5', '6', '3', '8'], ships: ['Isle of Innisfree', 'Isle of Inisheer', 'Isle of Inishmore'], dep: ['00:50', '03:30', '05:45', '07:40', '09:20', '11:10', '13:35', '15:25', '17:10', '19:35', '21:50'] }],
  ships: {      // code, length, beam, draught, lorries, cars
    'P&O Pioneer': ['PION', 230.5, 30.9, 6.7, 78, 90], 'P&O Liberté': ['LIBE', 230.5, 30.9, 6.7, 78, 90], 'Spirit of Britain': ['SBRI', 213, 31.4, 6.7, 82, 100], 'Spirit of France': ['SFRA', 213, 31.4, 6.7, 82, 100],
    "Côte d'Opale": ['OPAL', 214.5, 27.8, 6.4, 74, 90], 'Côte des Dunes': ['DUNE', 186, 28, 6.5, 62, 100], 'Côte des Flandres': ['FLAN', 186, 28, 6.5, 62, 100],
    'Dover Seaways': ['DVSW', 187, 28.4, 6.7, 64, 70], 'Delft Seaways': ['DLSW', 187, 28.4, 6.7, 64, 70], 'Dunkerque Seaways': ['DKSW', 187, 28.4, 6.7, 64, 70],
    'Isle of Innisfree': ['INFR', 186, 28, 6.5, 60, 95], 'Isle of Inisheer': ['INSH', 187, 27, 6.3, 58, 60], 'Isle of Inishmore': ['INMO', 182.5, 27.8, 5.8, 50, 110] },
  ops: { PO: { n: 'P&O Ferries', ink: '#2c55b5', hull: '#1d3f8f', top: '#f4f6f8', fun: '#1b3b86' }, DF: { n: 'DFDS', ink: '#1a5d78', hull: '#0c2340', top: '#eef1f4', fun: '#0c2340' }, IF: { n: 'Irish Ferries', ink: '#2c8257', hull: '#f2f4f3', top: '#fbfcfb', fun: '#1f7a4d' } },
  occasional: [     // cruise calls and cargo; invented names
    { k: 'cruise', n: 'Ocean Meridian', c: 'OMER', loa: 294, beam: 32.2, dr: 8.1, arr: '06:20', dep: '17:30', berth: 'CT2', from: 'west', to: 'north' }, { k: 'cruise', n: 'Crystal Fjord', c: 'CRFJ', loa: 238, beam: 30, dr: 7.4, arr: '07:25', dep: '18:20', berth: 'CT1', from: 'north', to: 'west' },
    { k: 'cargo', n: 'Costa Banana', c: 'BANA', loa: 190, beam: 30, dr: 9.1, arr: '11:20', dep: '21:30', berth: 'WD4', from: 'west', to: 'north' }, { k: 'coaster', n: 'Kentish Trader', c: 'KENT', loa: 90, beam: 13.6, dr: 5.2, arr: '09:10', dep: '15:20', berth: 'WD5', from: 'north', to: 'west' }, { k: 'coaster', n: 'Baltic Heron', c: 'BALH', loa: 112, beam: 16.5, dr: 6.1, arr: '19:15', dep: '23:20', berth: 'WD5', from: 'north', to: 'north' }],
  weather: {
    sw: { n: 'South-westerly', d: 'The usual Channel weather: a fresh breeze and a slight sea.', dir: 230, kn: 16, gust: 22, vis: 12000, sea: 1 }, calm: { n: 'High pressure', d: 'Light winds, good visibility, yachts about.', dir: 120, kn: 5, gust: 7, vis: 18000, sea: 0, yachts: 1 },
    gale: { n: 'South-west gale', d: 'Gale force 8 on the Western Entrance. Tugs for most ships, slow berthing.', dir: 225, kn: 38, gust: 50, vis: 7000, sea: 3 }, ne: { n: 'North-easterly', d: 'Strong on the beam at the Eastern Entrance, with the stream across it.', dir: 50, kn: 31, gust: 40, vis: 9000, sea: 2 },
    fog: { n: 'Channel fog', d: 'Under half a mile. Ships slow down and need more room.', dir: 180, kn: 4, gust: 5, vis: 600, sea: 0 } },
  // ── things only this port has, for the shared engine ──
  checkin: { PO: 'PO', DF: 'DFDS', IF: 'IF' }, tap: { n: 'A20 lorry queue (TAP)', at: 'at the edge of town' },
  // small: the entrance small craft use, and where they come from; via: round the headland when round says so
  small: { ent: 'W', sea: [[-3800, -3600], [-1200, -5200], [2600, -4700], [5200, -2600]], via: [[1700, -2300]], round: p => p[0] > 1500 && p[1] > -1600 }, nexts: ['west', 'north'], closes: ['calais', 'dunkirk'],
  smallBoat: { x: [6500, 14500], y: [-8500, -3800], n: [14, 46], to: [1500, 3500], say: 'A small open boat with about # people aboard' }, giveUp: { n: 'Ramsgate', way: [[4200, -3800], [9000, -1500]] },
  rogue: { lane: 'SW', as: 'NE', say: 'is heading north-east in the south-west lane.', fix: [[26000, -3900], [32776, 1288], [41230, 5526], [43500, 6700]] },
  stray: { ent: 'E', pts: [[2900, 1500], [2150, -165], [1264.744250370276, 69.23860489327278], [1000, -900], [300, -2100]], stop: 2646.122942192009, say: 'is crossing the Eastern approach without calling.', need: 'In the ferry approach' },
  // ways to and from the anchorages
  ways: {
    toAnchor(me, g, a){ const c = [200, 0]; let w = []; if (nearSeg(c, me, g) < 3600) { w = [[2600, -5400], [7200, -1600]]; if (g[0] < me[0]) w.reverse(); w = w.filter(p => dist(me, p) < dist(me, g) + 4000 && dist(p, g) < dist(me, g) + 1500); } else if (lineOnLand(me, g, 150)) w = [[9000, 600]]; if (w.length > 1) { const h = brg(w[0], w[1]) + 90; w = w.map(p => off(p, h, 260)); } if (w.length && lineOnLand(w[0], g, 150)) w.push([8600, 5200]); return w; },
    back: a => a.id === 'D' || a.id === 'M' ? [[8600, 3200], [5600, 700]] : [[1500, -4200]],
    leave: (a, nx, back) => a.id === 'F' ? nx === 'north' ? [[3600, -4800], ...back.slice(1)] : back.slice(2) : nx === 'north' ? back.slice(3) : [[9200, 2600], [7200, -2600], ...back.slice(1)],
    shelterFrom: dir => dir > 90 && dir < 300 ? ['west', 'north', 'west'] : ['north', 'west'] },
  // one nautical mile off the breakwaters; and the lamps drawn at night
  limit(){ const a = []; for (let h = 42; h <= 235; h += 4) { const p = off([150, -250], h, 850 + NM + 250*Math.cos((h - 90)*D2R)); if (!isLand(...p)) a.push(p); } return a; },
  lamps: [[560, 790], [430, 700], [250, 610], [180, 480], [700, 830], [330, 740], [60, 640], [-560, -370], [-700, -430], [-890, -700], [-560, -920]],
  roadNames: ['A20', 'A2'], credit: 'Contains modified Copernicus Sentinel data 2023-2026 · © Environment Agency LIDAR (OGL v3) · Layout © OpenStreetMap contributors', mapCredit: '© OpenStreetMap contributors',
  sources: 'VHF and signals: published pilot notes. Accident reports of the MAIB for the swing and stern-to berthing.'
};
