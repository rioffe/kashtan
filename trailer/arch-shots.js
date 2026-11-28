// "Five Blocks Out" (make_arch.py): the town's houses, five blocks out from the yard every way and no further, in one October day:
// out through the gateway in the morning, round the best houses of each kind as the sun goes over, and up onto the tall house's roof at dusk.
// Run after shots.js, whose helpers it uses (world, look, V, vmix, ease, mix, tiltUp). The cut is counted in bars of its music
// (arch-music.mjs: a promenade at 96 a minute, four beats to the bar, so a bar is 2.5 s). St. Gertrude's and the synagogue are kept out of
// every shot: they have films of their own.
var AB = 2.5;          // a bar, in seconds
var OCT = 3.3;         // the season: the first days of October (the sun at most 24° up, the chestnut and the lindens gone gold)
// the houses, as the town builds them (cx, cz: the middle of the house; ry: which way its front faces; all 13 m deep), and where a point on
// a front is: x across it from its middle (as you look at it, to the right), y up, out: in front of it
var HSE = {
  castle: [-47.2, -23.5, Math.PI],    // Stabu iela: red brick and stone, Flemish gables, a mansard with dormers
  perp:   [17.2, -23.5, Math.PI],     // Stabu iela: pilasters running up into the arched gable
  rom:    [-34.5, -51.5, 0],          // Stabu iela, our side: a rock-faced stone ground floor, the stepped gable
  ecl:    [52.8, 7.5, 0],             // the grand balconies on their consoles, two axes of them
  bands:  [61.8, 66.5, 0],            // plaster banded with red brick, the doorway's great hood, the attic with the year on it
  frame:  [-165.2, 7.5, 0],           // glazed red brick in fields between stucco pilasters, over two storeys of stucco
  ygable: [-65.2, -23.5, Math.PI],    // Stabu iela: two yellow brick houses with crow-stepped gables, the corner tower beyond
  shop:   [26.4, -51.5, 0],           // Stabu iela, our side: the dairy, PIENS · МОЛОКО
};
var on = (h, x, y = 0, out = 0) => { const [cx, cz, ry] = HSE[h], co = Math.cos(ry), si = Math.sin(ry), z = 6.5 + out;   // (the house's own frame: x to the right as you face its front)
  return V(cx + x * co + z * si, y, cz - x * si + z * co); };
var ACUR = null;
var ASHOTS = [
  // MORNING. From the yard through the gateway in the Stabu houses, the only way into the town, and out into Stabu iela: the title
  { name: 'a-gate', setup(){ world({ S: OCT, tod: 0.42, fov: 52 }); },
    cam: u => { const e = ease(u), z = mix(-74, -42.5, e), up = ease(Math.max(0, (z + 50) / 7.5));   // (straight down the passage; looking up once out of it)
      return look(V(-7.9, 1.62, z), V(mix(-7.9, -1, up), mix(2.2, 13, up), -30)); } },
  // Stabu iela, a long lens down it: gables, bay windows and balconies stacked up into the haze
  { name: 'a-stabu', setup(){ world({ S: OCT, tod: 0.43, fov: 19 }); },
    cam: u => look(V(mix(60, 54, u), 1.7, mix(-37.8, -37.2, u)), V(-80, mix(6.5, 7.5, u), -37.5)) },
  // the castle kind: red brick over a grey stone ground floor, pale stone at every sill, Flemish gables, the mansard's dormers. A crane up it
  { name: 'a-castle', setup(){ world({ S: OCT, tod: 0.44, fov: 54 }); },
    cam: u => { const e = ease(u); return look(vmix(on('castle', -4.5, 1.3, 11), on('castle', -3.2, 6.2, 12.5), e), on('castle', 0, mix(4.5, 15.5, e))); } },
  // Perpendicular Art Nouveau: a tilt up the pilasters, unbroken from the belt to the arched gable
  { name: 'a-perp', setup(){ world({ S: OCT, tod: 0.455, fov: 56 }); },
    cam: u => tiltUp({ from: on('perp', 3.2, 1.6, 12), to: on('perp', 1.4, 1.6, 11), yawAt: on('perp', 0, 0), base: on('perp', 0, 2), top: on('perp', 0, 22.5), low: 3 }, u) },
  // National Romanticism: the stone ground floor rough as a cliff, the steep stepped gable, the sun on the top of it. Along the front
  { name: 'a-rom', setup(){ world({ S: OCT, tod: 0.47, fov: 54 }); },
    cam: u => { const e = ease(u); return look(on('rom', mix(-6, 4, e), 1.6, 12.5), on('rom', mix(-1.5, 1.5, e), mix(7, 11, e))); } },
  // MIDDAY. Eclectic Art Nouveau: in to the grand balconies, their masked consoles and painted parapets
  { name: 'a-ecl', setup(){ world({ S: OCT, tod: 0.53, fov: 50 }); },
    cam: u => { const e = ease(u); return look(vmix(on('ecl', 9.5, 1.6, 13.5), on('ecl', 7.5, 3.4, 9), e), vmix(on('ecl', 5.4, 9), on('ecl', 5.4, 6.5), e)); } },
  // the brick bands: from the doorway under its great hood with two round eyes, up the bands of red brick to the attic and its year
  { name: 'a-bands', setup(){ world({ S: OCT, tod: 0.555, fov: 58 }); },
    cam: u => { const e = ease(u), p = vmix(on('bands', -4.5, 1.6, 12.8), on('bands', -2.5, 1.6, 12.2), e), q = on('bands', mix(-3.4, -0.4, e), 0); q.y = p.y + Math.tan(mix(0.06, 0.78, e)) * hdist(p, q);
      return look(p, q); } },
  // glazed brick and stucco: along the front
  { name: 'a-frame', setup(){ world({ S: OCT, tod: 0.575, fov: 52 }); },
    cam: u => { const e = ease(u); return look(on('frame', mix(-8, 3, e), 1.6, 12.5), on('frame', mix(-4, 2, e), 9)); } },
  // AFTERNOON. Yellow brick: the crow-stepped gables, then across to the tower on the corner
  { name: 'a-yellow', setup(){ world({ S: OCT, tod: 0.61, fov: 46 }); },
    cam: u => { const e = ease(u); return look(on('ygable', mix(-9, -4, e), 1.6, 12), vmix(on('ygable', -1, 15.5), V(-76.5, 19, -30.5), e)); } },
  // the shops, in Latvian and in Russian, as everything was then: along the ground floors with a long lens
  { name: 'a-shops', setup(){ world({ S: OCT, tod: 0.625, fov: 30 }); },
    cam: u => { const e = ease(u); return look(on('shop', mix(6, -2, e), 1.6, 9), on('shop', mix(-1, -5, e), 2.8)); } },
  // a corner tower against the sky: its windows round the corner, its helmet, up from the crossing as the sun goes west
  { name: 'a-towers', setup(){ world({ S: OCT, tod: 0.66, fov: 44 }); },
    cam: u => { const e = ease(u), c = V(25.8, 0, 12.8), a = mix(0.05, 0.42, e); return look(V(c.x + Math.sin(a) * 14, mix(1.6, 3.2, e), c.z + Math.cos(a) * 14), V(c.x, mix(13.5, 17.5, e), c.z)); } },
  // DUSK. Home: up on the workshops' roof, into the sunset, the town's roofs and towers black against it. "The workshop roofs: tin that
  // boomed under our feet, and the whole city to the horizon." (Looking south of west: St. Gertrude's, north-west, stays out of it)
  { name: 'a-works', setup(){ world({ S: OCT, tod: 0.738, fov: 46 }); },
    cam: u => { const e = ease(u), x = -26.2, z = mix(-101, -103.5, e), p = V(x, T.surf(x, z) + 1.6, z), a = -1.95, pt = mix(-0.34, 0.07, ease(Math.min(1, u * 1.25)));   // (down at the tin, up to the skyline)
      return [p, Math.atan2(-Math.sin(a), Math.cos(a)), pt]; } },
  // the roof of the tall house on Stabu: all of Rīga's roofs, the towers and the chimneys smoking, the windows coming on, and our chestnut
  // over the roofs. (Turned from the east round to the north: St. Gertrude's, north-west, stays out of it.) The end card
  { name: 'a-roof', setup(){ world({ S: OCT, tod: 0.757, fov: 34 }); this.E = T.tallHouse(); },
    cam(u){ const E = this.E, e = ease(u), p = T.toWorld(E, mix(2.5, -1.5, e), 1.2); p.y = T.roofTop(E, 1.2) + 1.6;
      const toTree = Math.atan2(T.TREE.x - p.x, -(T.TREE.z - p.z)), a = mix(0.95, toTree, e), tp = Math.atan2(8 - p.y, hdist(p, T.TREE));   // (a: from north round by east)
      T.camera.fov = mix(34, 24, ease(Math.max(0, (u - 0.55) / 0.45))); T.camera.updateProjectionMatrix();   // (in on the chestnut at the end)
      return [p, Math.atan2(-Math.sin(a), Math.cos(a)), mix(-0.08, tp - mix(0, 0.105, ease(Math.max(0, (u - 0.55) / 0.45))), e)]; } },   // (the tree high in the frame at the end: the end card under it)
];
SHOTS = SHOTS.concat(ASHOTS);
window.SHOT_BEGIN = async (i, s) => { if (s) ACUR = s; const sh = SHOTS[i]; await sh.setup(); window.__camLock = sh.cam ? () => sh.cam(U.u, U.f) : null; };
window.SHOT_END = () => { T.keys.clear(); T.mode = 'free'; near(0.1); };
