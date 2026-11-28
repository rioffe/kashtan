// The yard's two films (make_yard.py --film gardens|chestnut): the old ladies' gardens from the last snow to the first, a flower to a shot,
// and our chestnut through a year in the game's own words. Run after shots.js, whose helpers it uses (world, look, V, vmix, ease, mix, A).
// Each film's cut is counted in bars of its own music (yard-music.mjs): the gardens' pastoral at 46 dotted crotchets a minute, two to the
// bar (a bar 2.61 s); the chestnut's at 72, four to the bar (3⅓ s).
// The season by the game's S (0 the middle of December, a month a third of it): when each thing flowers is the game's own (FLOWER_KINDS,
// FLORA's windows, FRUIT_TYPES' bloomS, SP()), and each shot is put inside its window. Where a shot runs the season on through itself, the
// sound pass (A()) holds it still, at a season that sounds right, as the trailer's own 'year' does.
var seasonRun = (u, s0, s1, sHold) => { T.S = A() ? sHold : (s0 + (s1 - s0) * ease(Math.min(1, u))) % 4; T.sTarget = null; };
// the gardens' places, from the game: the round flower beds (x −1.85; z −119.8, −97.5, −82.6, −64.9), the bulbs' clumps between x 0 and 3.5
// in the first plot, the sunflowers at the beds' ends by the round bed (x −0.43), the gladioli's rows (x 0.3, 0.8; z −122…−117), the bench
// in its nook of lilacs (17.35, −93.5), the apple trees (5.5, −107.3; −2.1, −96.9)
var YSHOTS = [
  // ---------------- THE OLD LADIES' GARDENS ----------------
  // MARCH. Over the fence from the end of the lane, the last of the snow going off the beds, the bushes bare: down towards the first plot
  { name: 'gd-open', setup(){ world({ S: 0.9, tod: 0.4, fov: 50 }); },
    cam: u => { const e = ease(u); return look(vmix(V(4, 7, -131), V(2.6, 3.0, -123.5), e), vmix(V(5, 0, -105), V(-1.2, 0.1, -113), e)); } },
  // snowdrops at the edge of the round bed, in the last snow
  { name: 'gd-snowdrop', setup(){ world({ S: 0.94, tod: 0.42, fov: 35 }); },
    cam: u => { const e = ease(u); return look(vmix(V(-0.8, 0.56, -118.9), V(-1.1, 0.48, -119.2), e), V(-1.8, 0.08, -120.0)); } },
  // APRIL. Crocuses on the round bed in the second plot
  { name: 'gd-crocus', setup(){ world({ S: 1.3, tod: 0.5, fov: 40 }); },
    cam: u => { const e = ease(u); return look(vmix(V(-0.2, 0.5, -95.6), V(-0.6, 0.36, -96.2), e), V(-1.7, 0.04, -97.3)); } },
  // MAY. The bulbs in the first plot coming out, tulips and daffodils, the plum's blossom going over and the pear's coming
  { name: 'gd-bulbs', setup(){ world({ S: 1.44, tod: 0.42, fov: 45 }); },
    cam: u => { seasonRun(u, 1.44, 1.66, 1.58); const e = ease(u); return look(vmix(V(4.6, 0.7, -110.5), V(4.2, 0.62, -112.3), e), vmix(V(1.5, 0.2, -116), V(1.4, 0.2, -118), e)); } },
  // up into an apple tree in blossom, the lilac flowering under it
  { name: 'gd-apple', setup(){ world({ S: 1.68, tod: 0.55, fov: 45 }); },
    cam: u => { const e = ease(u); return look(vmix(V(2.5, 1.4, -103.5), V(3.0, 2.3, -104.2), e), V(5.5, 2.6, -107.3)); } },
  // the evening: the bench in its nook among the lilacs
  { name: 'gd-lilac', setup(){ world({ S: 1.72, tod: 0.76, fov: 45 }); },
    cam: u => { const e = ease(u); return look(vmix(V(11.5, 1.5, -93.5), V(12.9, 1.42, -93.6), e), V(16.5, 1.2, -93.5)); } },
  // JUNE. The peonies by the lane's fence, red and white
  { name: 'gd-peony', setup(){ world({ S: 2.0, tod: 0.42, fov: 42 }); },
    cam: u => { const e = ease(u); return look(vmix(V(-1.2, 1.0, -106.0), V(-1.75, 0.85, -106.45), e), V(-3.2, 0.5, -107.8)); } },
  // pansies round the edge of the round bed (from its west side: the sunflowers' stalks are at its east)
  { name: 'gd-pansy', setup(){ world({ S: 2.2, tod: 0.45, fov: 38 }); },
    cam: u => { const e = ease(u); return look(vmix(V(-3.2, 0.5, -118.3), V(-2.85, 0.45, -118.0), e), vmix(V(-2.3, 0.05, -119.0), V(-2.1, 0.05, -119.1), e)); } },
  // JULY. Over the plots, the beds full, the lane beyond the fence
  { name: 'gd-above', setup(){ world({ S: 2.3, tod: 0.45, fov: 55 }); },
    cam: u => { const e = ease(u); return look(vmix(V(6, 9, -132), V(4, 9.6, -126), e), vmix(V(5, 0, -100), V(4, 0, -97), e)); } },
  // round the round bed: roses, phlox, dahlias
  { name: 'gd-roses', setup(){ world({ S: 2.4, tod: 0.5, fov: 42 }); },
    cam: u => { const e = ease(u), a = mix(0.55, 0.95, e), c = V(-1.85, 0.5, -97.53); return look(V(c.x + Math.sin(a) * 2.9, 1.1, c.z + Math.cos(a) * 2.9), c); } },
  // AUGUST. The sunflowers at the beds' ends, over the fence, against the sky (and St. Gertrude's far off)
  { name: 'gd-sun', setup(){ world({ S: 2.8, tod: 0.6, fov: 45 }); },
    cam: u => { const e = ease(u); return look(vmix(V(1.8, 0.9, -98.5), V(1.55, 0.8, -100.3), e), vmix(V(-0.4, 2.1, -101.9), V(-0.4, 2.0, -103), e)); } },
  // SEPTEMBER. The gladioli, every colour, for the first of September (the children carried armfuls of them to school)
  { name: 'gd-glad', setup(){ world({ S: 2.97, tod: 0.4, fov: 42 }); },
    cam: u => { const e = ease(u); return look(vmix(V(2.2, 1.0, -116.2), V(2.0, 1.0, -117.3), e), vmix(V(0.5, 0.8, -120), V(0.5, 0.8, -121), e)); } },
  // dahlias by the lane's fence, the garages over it
  { name: 'gd-dahlia', setup(){ world({ S: 3.08, tod: 0.5, fov: 42 }); },
    cam: u => { const e = ease(u); return look(vmix(V(-2.0, 1.0, -79.5), V(-2.3, 0.95, -80.3), e), V(-4.0, 0.9, -82)); } },
  // the apples ripe
  { name: 'gd-apples', setup(){ world({ S: 3.2, tod: 0.62, fov: 40 }); },
    cam: u => { const e = ease(u); return look(vmix(V(3.5, 1.7, -104.5), V(4.0, 1.95, -105.2), e), V(5.5, 2.4, -107.3)); } },
  // OCTOBER. Asters on the round bed in the last plot, pink, purple and white, the marigolds behind them
  { name: 'gd-aster', setup(){ world({ S: 3.35, tod: 0.55, fov: 40 }); },
    cam: u => { const e = ease(u); return look(vmix(V(-0.25, 0.7, -63.74), V(-0.6, 0.62, -63.95), e), V(-1.85, 0.25, -64.94)); } },
  // NOVEMBER. The first snow at dusk, the gardens bare, the windows lit: the end card
  { name: 'gd-snow', setup(){ world({ S: 3.96, tod: 0.66, fov: 50 }); },
    cam: u => { const e = ease(u); return look(vmix(V(-6.5, 2.5, -130), V(-6.5, 3.3, -127.5), e), V(5, 0.5, -95)); } },

  // ---------------- OUR CHESTNUT ----------------
  // WINTER. Down the lane from the gateway, snow on it, the tree at the end of it, to the right. The title; the game's first words
  { name: 'k-road', setup(){ world({ S: 0.42, tod: 0.45, fov: 50 }); },
    cam: u => look(vmix(V(T.ROAD_X + 0.3, 1.62, -58), V(T.ROAD_X + 0.3, 1.62, -80), ease(u)), V(T.TREE.x - 6, 5.5, T.TREE.z)) },
  // dusk: bare and black against the snow, from the lane, over the gardens' fence
  { name: 'k-ink', setup(){ world({ S: 0.48, tod: 0.68, fov: 45 }); },
    cam: u => look(vmix(V(-6.6, 1.7, -117), V(-6.6, 1.7, -121), ease(u)), V(12, 8, -137)) },
  // snowing: up in the crown, snow lying along every branch
  { name: 'k-snow', setup(){ world({ S: 0.3, tod: 0.45, fov: 45, weather: 'cloudy' }); },
    cam: u => { const e = ease(u); return look(vmix(V(6.5, 10.5, -131.5), V(7.6, 10.1, -132.6), e), V(12, 8, -137)); } },
  // SPRING. A twig at the crown's edge: the buds open, the leaves unfold, the candles start
  { name: 'k-buds', setup(){ world({ S: 1.12, tod: 0.55, fov: 35 }); },
    cam: u => { seasonRun(u, 1.12, 1.52, 1.4); const e = ease(u); return look(vmix(V(0.9, 6.5, -136.9), V(0.25, 6.4, -136.5), e), V(2.45, 6.69, -138.05)); } },
  // May: the candles
  { name: 'k-candles', setup(){ world({ S: 1.68, tod: 0.62, fov: 45 }); },
    cam: u => look(vmix(V(T.TREE.x - 19, 5, T.TREE.z + 13), V(T.TREE.x - 17, 9.5, T.TREE.z + 11), ease(u)), V(T.TREE.x - 2, 10, T.TREE.z)) },
  // from the gardens, up at the tree in flower over the lilac
  { name: 'k-ladies', setup(){ world({ S: 1.7, tod: 0.5, fov: 50 }); },
    cam: u => { const e = ease(u); return look(vmix(V(8, 1.55, -117), V(8.5, 1.6, -118.6), e), V(12, mix(9, 10, e), -137)); } },
  // SUMMER. Dawn, under it, looking up into it against the sky
  { name: 'k-dawn', setup(){ world({ S: 2.15, tod: 0.235, fov: 55 }); },
    cam: u => { const e = ease(u); return look(vmix(V(8, 1.6, -130), V(8.6, 1.5, -131.2), e), V(12, mix(9, 10.5, e), -137)); } },
  // up in it, at the observation post, hidden in the leaves, the town beyond them
  { name: 'k-inside', setup(){ world({ S: 2.3, tod: 0.55, fov: 58 }); },
    cam: u => { const P = T.PERCH[2]; return [P.p.clone(), P.yaw + mix(-0.7, 0, ease(u)), P.pitch + 0.1]; } },
  // a summer evening, the light going gold
  { name: 'k-eve', setup(){ world({ S: 2.32, tod: 0.885, fov: 48 }); },
    cam: u => { const e = ease(u); return look(vmix(V(-6, 1.6, -122), V(-4.8, 1.6, -124.2), e), V(12, 8, -137)); } },
  // night, lying in the grass under it, the stars between the leaves (a clear August night, fireflies)
  { name: 'k-stars', setup(){ world({ S: 2.7, tod: 0.99, fov: 62, cloud: 0.05 }); },
    cam: u => [V(T.TREE.x - 3.2, 0.35, T.TREE.z + 3.5), mix(0.15, 0.5, ease(u)), 1.0] },
  // AUTUMN. The crown turning, yellow, then rust, then the colour of strong tea, and going bare
  { name: 'k-gold', warm: 90, setup(){ world({ S: 3.1, tod: 0.5, fov: 48 }); },
    cam: u => { seasonRun(u, 3.1, 3.72, 3.35); const e = ease(u); return look(vmix(V(-2, 3, -118), V(-1.2, 3.2, -119.6), e), V(12, 9, -137)); } },
  // the chestnuts on the ground under it, and more dropping and splitting their husks (as the trailer's 'conkers' does)
  { name: 'k-conkers', setup(){ world({ S: 3.38, tod: 0.5, fov: 40 }); const G = this.G = V(T.TREE.x - 3.2, 0, T.TREE.z + 3.6);
      for (let i = 0; i < 14; i++) T.spawnNut(V(G.x + (Math.random() - 0.5) * 2.2, 1.5 + Math.random() * 3, G.z + (Math.random() - 0.5) * 2.2), false);
      for (let i = 0; i < 240; i++) T.updateNuts(1 / 60, false); this.drops = [0.1, 0.32, 0.55, 0.74]; },
    cam(u){ const G = this.G;
      while (this.drops.length && u >= this.drops[0]){ this.drops.shift(); T.spawnNut(V(G.x + (Math.random() - 0.5) * 1.2, 4.5, G.z + (Math.random() - 0.5) * 1.2), false); }
      return look(orbit(G, mix(1.8, 1.45, ease(u)), mix(-0.95, -0.6, ease(u)), 0.45), V(G.x, 0.05, G.z)); } },
  // dusk: the fire, the chestnuts roasting in it
  { name: 'k-fire', setup(){ world({ S: 3.42, tod: 0.79 }); const F = T.fire; T.nutsHeld = 12; F.on = F.lit = true; F.t = 20; F.flameK = 1; F.emberK = 1; F.roastT = 999; for (let i = 0; i < 200; i++) T.updateFire(1 / 30, i / 30, 0); },
    cam: u => { const a = mix(-0.55, -0.2, ease(u)); return look(orbit(T.FIRE, 2.5, a, 0.85), V(T.FIRE.x, 0.45, T.FIRE.z)); } },
  // THE YEAR, from my window, open on the tree: the last leaves going, the snow, the spring, and May again
  { name: 'k-window', setup(){ world({ S: 3.72, tod: 0.55, fov: 55, lamp: false, mode: 'window' }); near(0.03); T.winOpen.target = T.winOpen.v = 1; this.cleared = false; },
    cam(u){ seasonRun(u / 0.85, 3.72, 5.68, 1.66); if (!this.cleared && T.S > 0.85 && T.S < 1.2){ this.cleared = true; for (const L of T.FLs) L.on = false; for (const n of T.NUTs){ n.on = false; n.h = 0; } }
      const e = ease(u); return look(vmix(V(5.25, 8.85, -150.9), V(5.3, 8.85, -150.2), e), V(8.5, mix(9.5, 10.5, e), T.TREE.z)); } },
];
SHOTS = SHOTS.concat(YSHOTS);
window.SHOT_BEGIN = async (i, s) => { const sh = SHOTS[i]; await sh.setup(); window.__camLock = sh.cam ? () => sh.cam(U.u, U.f) : null; };
window.SHOT_END = () => { T.keys.clear(); T.mode = 'free'; near(0.1); };
