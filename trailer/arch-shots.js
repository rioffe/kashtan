// "Five Blocks Out" (make_arch.py): the town's houses, five blocks out from the yard every way and no further, in one day at the end of
// May: out through the gateway in the morning, round the best house of each kind as the sun comes round onto its front, and up onto the
// tall house's roof at dusk.
// Run after shots.js, whose helpers it uses (world, look, V, vmix, ease, mix, tiltUp). The cut is counted in bars of its music
// (arch-music.mjs: a promenade at 96 a minute, four beats to the bar, so a bar is 2.5 s). St. Gertrude's and the synagogue are kept out of
// every shot: they have films of their own.
var AB = 2.5;          // a bar, in seconds
var MAY = 1.74;        // the season: the last week of May (the 23rd), the chestnut in flower and the lindens in new leaf; the sun up at six by the
                       // clock, 53° up at its noon (half past two: Moscow time and its summer hour) and down at twenty to eleven
// the houses, as the town builds them: [cx, cz, ry, width, eaves, top]: the middle of the house; which way its front faces (all 13 m deep);
// how wide it is; how high its eaves are and the top of its gable. Each is filmed when the sun is full on its front, down to the ground
// floor: the ones facing south from late morning, the ones facing east only about midday (before that the houses across the street shade
// them), the one facing west in the afternoon; so the kinds come in the order the sun reaches them
var HSE = {
  ecl:    [-20.1, -51.5, 0, 18, 18.45, 23],      // Stabu iela, our side, by the gateway: the bay window up it, the bell gable
  perp:   [185.2, -233.5, 0, 21.6, 18.23, 22.3],   // pilasters running up into the two arched gables, iron balconies, shops along the street
  rom:    [110, -169.5, 0, 18, 19.04, 24],         // a rock-faced stone ground floor, the bay window, the steep gable with its finial
  yellow: [138.5, 51, Math.PI / 2, 18, 18.36, 23.6],   // yellow brick, the gable on its piers, the mansard's dormers
  frame:  [138.5, -303, Math.PI / 2, 18, 20.25, 24.5], // glazed red brick in fields between stucco pilasters over a rusticated ground floor
  bands:  [-229.6, -169.5, 0, 18, 16.36, 19.7],    // plaster banded with red brick, the arched ground floor, the attic
  castle: [-128.5, -67, -Math.PI / 2, 18, 16.34, 21.2],  // red brick over stone, the bay window, the Flemish gable, the mansard's dormers
  shop:   [26.4, -51.5, 0],                         // Stabu iela, our side: the dairy, PIENS · МОЛОКО
};
var TOWER = [102.2, -228.2, 1, -1];               // a corner tower, pink, with its red onion dome: its middle, and which way into its block the corner is
// where a point on a front is: x across it from its middle (as you look at it, to the right), y up, out: in front of it
var onE = (cx, cz, ry, x, y = 0, out = 0) => { const co = Math.cos(ry), si = Math.sin(ry), z = 6.5 + out; return V(cx + x * co + z * si, y, cz - x * si + z * co); };
var on = (h, x, y = 0, out = 0) => onE(HSE[h][0], HSE[h][1], HSE[h][2], x, y, out);
// where the camera is at k (0 to 1, eased). A house: from the far pavement (13.3 m out: as far back as a balcony over it lets one stand),
// gliding along it from l0 to l1 m off the middle (side: +1 to the house's right as you face it), rising from eye height. A tower: round it
// from the crossing, a little, from one side of its corner towards the other. Either aimed at its middle and tilted so its foot and its top
// (the gable; the tower's dome) sit as far inside the frame, the lens just wide enough for them all the way
var frontPath = (r, side, l0, l1, y0 = 1.8, y1 = 2.6) => k => { const [cx, cz, ry, , , top] = r, p = onE(cx, cz, ry, side * mix(l0, l1, k), mix(y0, y1, k), 13.3), c = onE(cx, cz, ry, 0, 0);
  return { p, c, d: hdist(p, c), top }; };
var towerPath = ([cx, cz, ix, iz], side) => k => { const a = Math.atan2(-ix, -iz) + side * mix(-0.14, 0.14, k), d = mix(15, 14, k), p = V(cx + Math.sin(a) * d, mix(1.8, 2.6, k), cz + Math.cos(a) * d);
  return { p, c: V(cx, 0, cz), d, top: 27 }; };
var fitOf = ({ p, d, top }) => [Math.atan2(top - p.y, d), Math.atan2(-p.y, d)];
var fovOf = (path, m = 1.08) => { let s = 0; for (const k of [0, 1]){ const [a, b] = fitOf(path(k)); s = Math.max(s, a - b); } return Math.min(76, Math.max(46, s * 180 / Math.PI * m)); };
var aimAt = P => { const [a, b] = fitOf(P), q = P.c.clone(); q.y = P.p.y + Math.tan((a + b) / 2) * hdist(P.p, q); return look(P.p, q); };
// how far off the edge of the frame St. Gertrude's and the synagogue are, at the start and the end (< 0: in it); as wide as the frame is
// (a scope frame keeps 16:9's height of view and sees far more to the sides)
var clearOf = (path, fov) => { const half = Math.atan(Math.tan(fov * Math.PI / 360) * Math.max(16 / 9, T.camera.aspect)); let m = Infinity;
  for (const k of [0, 1]){ const { p, c } = path(k), f = Math.atan2(c.x - p.x, c.z - p.z);
    for (const L of [T.CHURCH_SQ, T.SYN]){ if (Math.hypot(L.cx - p.x, L.cz - p.z) > 330) continue; let d = Math.atan2(L.cx - p.x, L.cz - p.z) - f; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); m = Math.min(m, d - half - 0.12); } }
  return m; };
// a shot along a front: from this side, unless a landmark shows from it and not from the other (fixed: from this side whatever the
// reckoning, which knows nothing of the houses in between, says)
var alongShot = (name, mk, side, S, hour, m, fixed) => ({ name,
  setup(){ const a = mk(side), b = mk(-side), fa = fovOf(a, m), fb = fovOf(b, m), ca = clearOf(a, fa), cb = clearOf(b, fb);
    this.P = !fixed && ca < 0 && cb > ca ? b : a; world({ S, tod: hour / 24, fov: fovOf(this.P, m) }); },
  cam(u){ const pre = (ACUR && ACUR.pre) || 0; return aimAt(this.P(ease(clamp01((u - pre) / (1 - pre))))); } });   // (pre: the options' part under the kind's card)
var house = (name, h, hour, side, l0, l1, more = {}) => alongShot(name, s => frontPath(HSE[h], s, l0, l1, more.y0, more.y1), side, MAY, hour, more.m || 1.1, more.fixed);
var ACUR = null;
var ASHOTS = [
  // MORNING. From the yard through the gateway in the Stabu houses, the only way into the town, and out into Stabu iela: the title
  { name: 'a-gate', setup(){ world({ S: MAY, tod: 9 / 24, fov: 52 }); },
    cam: u => { const e = ease(u), z = mix(-74, -42.5, e), up = ease(Math.max(0, (z + 50) / 7.5));   // (straight down the passage; looking up once out of it)
      return look(V(-7.9, 1.62, z), V(mix(-7.9, -1, up), mix(2.2, 13, up), -30)); } },
  // Stabu iela, a long lens down it: gables, bay windows and balconies stacked up into the haze, the morning sun behind us
  { name: 'a-stabu', setup(){ world({ S: MAY, tod: 9.8 / 24, fov: 19 }); },
    cam: u => look(V(mix(60, 54, u), 1.7, mix(-37.8, -37.2, u)), V(-80, mix(6.5, 7.5, u), -37.5)) },
  // Eclectic Art Nouveau, the house by our gateway: in along it from the east, to nearly square on
  house('a-ecl', 'ecl', 11.35, 1, 7, 1.8),
  // Perpendicular Art Nouveau: out along it from nearly square on, the pilasters running up into the gables
  house('a-perp', 'perp', 11.75, -1, 2.2, 8),
  // National Romanticism: the stone ground floor rough as a cliff, the steep gable. In along it
  house('a-rom', 'rom', 12.1, 1, 7, 1.8),
  // MIDDAY. Yellow brick, the sun round on the fronts facing east: the whole house, its gable and the dormers, from down the street towards it
  house('a-yellow', 'yellow', 12.6, -1, 16, 9, { y0: 1.7, y1: 2.1 }),
  // glazed brick and stucco
  house('a-frame', 'frame', 13, 1, 7, 1.8),
  // the brick bands
  house('a-bands', 'bands', 14.5, -1, 7, 1.8),
  // AFTERNOON. Red brick and stone, the castle kind, the sun round on the fronts facing west. From its north side: from the south, St.
  // Gertrude's spire shows at the top of a scope frame, which reaches round further there (and the synagogue, which the reckoning finds
  // from the north, is 290 m off behind the whole town)
  house('a-castle', 'castle', 15.85, -1, 7, 1.8, { fixed: true }),
  // the shops, in Latvian and in Russian, as everything was then: along the ground floors with a long lens
  { name: 'a-shops', setup(){ world({ S: MAY, tod: 16.3 / 24, fov: 30 }); },
    cam: u => { const e = ease(u); return look(on('shop', mix(6, -2, e), 1.6, 9), on('shop', mix(-1, -5, e), 2.8)); } },
  // a corner tower against the sky: its windows round the corner, its dome, from the crossing as the sun goes west
  alongShot('a-towers', s => towerPath(TOWER, s), 1, MAY, 17, 1.08),
  // EVENING. Home: up on the workshops' roof, over the gardens and the lilacs in flower to the houses beyond in the last of the sun. "The
  // workshop roofs: tin that boomed under our feet, and the whole city to the horizon." (Looking east, the sun low behind us: St.
  // Gertrude's is north-west, where it goes down)
  { name: 'a-works', setup(){ world({ S: MAY, tod: 21.5 / 24, fov: 46 }); },
    cam: u => { const e = ease(u), x = -26.2, z = mix(-101, -103.5, e), p = V(x, T.surf(x, z) + 1.6, z), a = 1.9, pt = mix(-0.34, 0.07, ease(Math.min(1, u * 1.25)));   // (down at the tin, up to the skyline)
      return [p, Math.atan2(-Math.sin(a), Math.cos(a)), pt]; } },
  // the roof of the tall house on Stabu at dusk: all of Rīga's roofs, the towers and the chimneys, the windows coming on, and our chestnut
  // in flower over the roofs. (Turned from the east round to the north: St. Gertrude's, north-west, stays out of it.) The end card
  { name: 'a-roof', setup(){ world({ S: MAY, tod: 22.9 / 24, fov: 34 }); this.E = T.tallHouse(); },
    cam(u){ const E = this.E, e = ease(u), p = T.toWorld(E, mix(2.5, -1.5, e), 1.2); p.y = T.roofTop(E, 1.2) + 1.6;
      const toTree = Math.atan2(T.TREE.x - p.x, -(T.TREE.z - p.z)), a = mix(0.95, toTree, e), tp = Math.atan2(8 - p.y, hdist(p, T.TREE));   // (a: from north round by east)
      T.camera.fov = mix(34, 24, ease(Math.max(0, (u - 0.55) / 0.45))); T.camera.updateProjectionMatrix();   // (in on the chestnut at the end)
      return [p, Math.atan2(-Math.sin(a), Math.cos(a)), mix(-0.08, tp - mix(0, 0.105, ease(Math.max(0, (u - 0.55) / 0.45))), e)]; } },   // (the tree high in the frame at the end: the end card under it)
];
// THE OPTIONS (make_arch.py --options): five houses of each kind to choose the film's from, each on a July day at the hour the sun is full
// on its front and down to its ground floor (October's sun, at most 25° up, never clears the houses across a 15 m street: the fronts
// facing north never see it at all). A house: [cx, cz, ry, width, eaves, hour by the clock, side]: side, where the camera stands, +1 to its
// right as you face it (the sun's side, so the light is on what we see). A tower: [cx, cz, ix, iz, hour]. (The film's: castle 2, perp 4,
// rom 4, ecl 4, bands 3, frame 3, yellow 3, towers 3)
var AOPT_S = 2.3;
var AOPT = {
  castle: [[-69.5, -109.4, -1.57, 18, 16.34, 16.5, 1], [-128.5, -67, -1.57, 18, 16.34, 16.5, 1], [-10.5, -362, -1.57, 18, 16.34, 16.5, 1], [197.5, -70.6, 1.57, 10.8, 20.21, 12.25, -1], [198.2, -51.5, 0, 11.6, 16.34, 15.75, -1]],
  perp: [[-128.5, -8, -1.57, 18, 22.14, 16.5, 1], [-69.5, -185, -1.57, 18, 19.51, 16.5, 1], [61.8, -287.5, 0, 18, 18.61, 15.5, -1], [185.2, -233.5, 0, 21.6, 18.23, 14.5, -1], [169, 7.5, 0, 18, 18.23, 14.5, -1]],
  rom: [[71.4, -51.5, 0, 21.6, 15.89, 14.5, -1], [-67, -287.5, 0, 18, 19.13, 12.5, 1], [-54.4, -233.5, 0, 21.6, 18.62, 14.5, -1], [110, -169.5, 0, 18, 19.04, 14.5, -1], [194.6, -110.5, 0, 18.8, 15.89, 14.5, -1]],
  ecl: [[138.5, -185, 1.57, 18, 21.43, 12.25, -1], [111.8, -233.5, 0, 21.6, 18.65, 14.5, -1], [-8, -233.5, 0, 18, 22.76, 14.5, -1], [-20.1, -51.5, 0, 18, 18.45, 14.5, -1], [170.8, -51.5, 0, 21.6, 18.65, 14.5, -1]],
  bands: [[-113.4, -233.5, 0, 14.4, 20.05, 14.5, -1], [-54.4, -346.5, 0, 21.6, 20.05, 14.5, -1], [-229.6, -169.5, 0, 18, 16.36, 14.5, -1], [181.6, -287.5, 0, 21.6, 16.36, 13.5, 1], [61.8, 66.5, 0, 10.8, 16.36, 14.5, -1]],
  frame: [[-128.5, -185, -1.57, 18, 16.36, 18.25, 1], [166.5, -126, -1.57, 18, 16.36, 16.5, 1], [138.5, -303, 1.57, 18, 20.25, 13.25, -1], [141, -169.5, 0, 8, 16.36, 14.5, -1], [108.2, 125.5, 0, 14.4, 20.25, 14.5, -1]],
  yellow: [[-231.4, -233.5, 0, 21.6, 15.14, 14.5, 1], [256.5, -185, 1.57, 18, 18.99, 12.75, -1], [138.5, 51, 1.57, 18, 18.36, 12.5, -1], [107.5, -126, -1.57, 18, 19.32, 16.5, 1], [-97.5, 110, 1.57, 18, 15.06, 13, -1]],
  towers: [[202.8, -46.2, -1, -1, 12.75], [143.8, -164.2, -1, -1, 12.75], [102.2, -228.2, 1, -1, 16.5], [220.2, -164.2, 1, -1, 16.5], [-74.8, -228.2, 1, -1, 16.5]],
};
// each from the far pavement, in from a little off to one side to nearly square on, the lens fitted to the eaves and a little over
for (const [st, rows] of Object.entries(AOPT)) rows.forEach((r, n) => ASHOTS.push(st === 'towers' ? alongShot(`ao-${st}-${n + 1}`, s => towerPath(r, s), 1, AOPT_S, r[4], 1.08)
  : alongShot(`ao-${st}-${n + 1}`, s => frontPath([r[0], r[1], r[2], r[3], r[4], r[4] + 3.4], s, 0.25 * r[3] + 2.5, 0.1 * r[3]), r[6], AOPT_S, r[5], 1.08)));
SHOTS = SHOTS.concat(ASHOTS);
window.SHOT_BEGIN = async (i, s) => { if (s) ACUR = s; const sh = SHOTS[i]; await sh.setup(); window.__camLock = sh.cam ? () => sh.cam(U.u, U.f) : null; };
window.SHOT_END = () => { T.keys.clear(); T.mode = 'free'; near(0.1); };
