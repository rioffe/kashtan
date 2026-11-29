// "The Four Seasons" (make_seasons.py): Kashtan's year, a season at a time, to an original concerto in Vivaldi's manner for solo violin,
// strings and harpsichord. Each season opens on the chestnut from the same place over the old ladies' gardens (the frame the trailer's
// 'year' shot turns the year in), then goes round the yard, the gardens and the town; the last shot turns the year at that place, from the
// snow back to May. Run after shots.js, whose helpers it uses (world, look, V, vmix, ease, mix, orbit, A). The cut is counted in bars of
// its music (seasons-music.mjs: 4/4 at 100 a minute, so a bar is 2.4 s).
// The season by the game's S (0 the middle of December, a month a third of it): the candles 1.6 to 1.74, the fireflies 2.25 to 2.85,
// the conkers falling 3.12 to 3.6, the leaves 3.2 to 3.85, the snow lying below 0.8 and falling below 0.6.
var FS = { spring: 1.66, summer: 2.36, autumn: 3.4, winter: 0.42 };
// the chestnut from over the gardens, a slow push towards it: the same frame for every season
var treeCam = e => look(vmix(V(-13, 5.2, -108), V(-11.6, 5.5, -110.2), e), vmix(V(9, 6.5, -140), V(10, 7, -139.5), e));
var FSHOTS = [
  // ---------------- SPRING ----------------
  // the chestnut in flower, a May morning. The title, and the season's name
  { name: 'f-sp-tree', setup(){ world({ S: FS.spring, tod: 0.42, fov: 45 }); }, cam: u => treeCam(ease(u)) },
  // up along the crown's edge, the candles standing on it
  { name: 'f-sp-candles', setup(){ world({ S: FS.spring, tod: 0.6, fov: 34 }); },
    cam: u => { const e = ease(u), X = T.TREE.x, Z = T.TREE.z; return look(vmix(V(X - 20, 6, Z + 14), V(X - 17.5, 10, Z + 12), e), vmix(V(X - 4, 10, Z + 2), V(X - 3, 11.5, Z + 1), e)); } },
  // up into an apple tree in blossom in the gardens, the lilac under it
  { name: 'f-sp-apple', setup(){ world({ S: 1.68, tod: 0.5, fov: 45 }); },
    cam: u => { const e = ease(u); return look(vmix(V(2.4, 1.3, -103.3), V(3.0, 2.3, -104.2), e), V(5.5, 2.6, -107.3)); } },
  // the lilacs in front of our house
  { name: 'f-sp-lilac', setup(){ world({ S: 1.7, tod: 0.48, fov: 45 }); },
    cam: u => look(vmix(V(4.2, 1.25, -143.6), V(1.6, 1.3, -144.0), ease(u)), V(mix(1.5, -0.5, ease(u)), 1.5, -148.2)) },
  // a spring shower on the lane, the chestnut's petals coming down in it
  { name: 'f-sp-rain', setup(){ world({ S: 1.82, tod: 0.55, weather: 'rain' }); },
    cam: u => look(vmix(V(T.ROAD_X + 0.6, 0.55, -96), V(T.ROAD_X + 0.6, 0.6, -100), ease(u)), V(T.ROAD_X - 0.5, 0.2, -112)) },
  // ---------------- SUMMER ----------------
  // the chestnut in full leaf, a July noon
  { name: 'f-su-tree', setup(){ world({ S: FS.summer, tod: 0.55, fov: 45 }); }, cam: u => treeCam(ease(u)) },
  // up in it at the top perch, hidden in the leaves, the town beyond
  { name: 'f-su-perch', setup(){ world({ S: FS.summer, tod: 0.56, fov: 55 }); },
    cam: u => { const P = T.PERCH[T.PERCH.length - 1]; return [P.p.clone(), P.yaw + mix(0.25, -0.2, ease(u)), P.pitch + 0.05]; } },
  // the sunflowers at the beds' ends, against the sky
  { name: 'f-su-sun', setup(){ world({ S: 2.7, tod: 0.58, fov: 45 }); },
    cam: u => { const e = ease(u); return look(vmix(V(1.8, 0.9, -98.5), V(1.55, 0.8, -100.3), e), vmix(V(-0.4, 2.1, -101.9), V(-0.4, 2.0, -103), e)); } },
  // the storm: the rain coming down in the yard, the tree heavy with it
  { name: 'f-su-storm', setup(){ world({ S: 2.45, tod: 0.62, weather: 'rain', fov: 50 }); },
    cam: u => look(vmix(V(2.3, 1.7, -128.3), V(3.6, 1.75, -129.8), ease(u)), V(T.TREE.x, mix(7, 8, u), T.TREE.z)) },
  // a summer evening, the tree in the last of the sun (low in the north-west, behind us)
  { name: 'f-su-eve', setup(){ world({ S: 2.5, tod: 0.895, fov: 45 }); },
    cam: u => look(vmix(V(2.1, 1.65, -127.3), V(3.0, 1.7, -128.6), ease(u)), V(T.TREE.x, mix(6.5, 7.5, ease(u)), T.TREE.z)) },
  // ---------------- AUTUMN ----------------
  // the chestnut gone gold, the leaves coming down
  { name: 'f-au-tree', setup(){ world({ S: FS.autumn, tod: 0.58, fov: 45 }); }, cam: u => treeCam(ease(u)) },
  // conkers on the ground under it, and more dropping and splitting their husks
  { name: 'f-au-conkers', setup(){ world({ S: 3.38, tod: 0.5, fov: 40 }); const G = this.G = V(T.TREE.x - 3.2, 0, T.TREE.z + 3.6);
      for (let i = 0; i < 14; i++) T.spawnNut(V(G.x + (Math.random() - 0.5) * 2.2, 1.5 + Math.random() * 3, G.z + (Math.random() - 0.5) * 2.2), false);
      for (let i = 0; i < 240; i++) T.updateNuts(1 / 60, false); this.drops = [0.1, 0.35, 0.6, 0.8]; },
    cam(u){ const G = this.G;
      while (this.drops.length && u >= this.drops[0]){ this.drops.shift(); T.spawnNut(V(G.x + (Math.random() - 0.5) * 1.2, 4.5, G.z + (Math.random() - 0.5) * 1.2), false); }
      return look(orbit(G, mix(1.75, 1.45, ease(u)), mix(-0.6, -0.95, ease(u)), 0.5), V(G.x, 0.05, G.z)); } },
  // the Virginia creeper gone crimson on the workshop's yard wall
  { name: 'f-au-creeper', setup(){ world({ S: 3.32, tod: 0.45, fov: 45 }); },
    cam: u => look(vmix(V(11.0, 1.7, -128.2), V(11.8, 1.8, -131), ease(u)), V(18, 2.4, mix(-132, -135, ease(u)))) },
  // St. Gertrude's, the lindens gold: from the steps of the portal up its gable
  { name: 'f-au-church', setup(){ world({ S: 3.4, tod: 0.585, fov: 50 }); },
    cam: u => { const e = ease(u); return look(V(mix(-133, -131, e), mix(1.5, 8, e), -217.8), V(-145, mix(4, 17, e), -217)); } },
  // dusk: the fire, the chestnuts roasting in it
  { name: 'f-au-fire', setup(){ world({ S: 3.42, tod: 0.79 }); const F = T.fire; T.nutsHeld = 12; F.on = F.lit = true; F.t = 20; F.flameK = 1; F.emberK = 1; F.roastT = 999; for (let i = 0; i < 200; i++) T.updateFire(1 / 30, i / 30, 0); },
    cam: u => { const a = mix(-0.2, -0.55, ease(u)); return look(orbit(T.FIRE, 2.5, a, 0.8), V(T.FIRE.x, 0.45, T.FIRE.z)); } },
  // ---------------- WINTER ----------------
  // the chestnut bare in the snow, snowing, at dusk
  { name: 'f-wi-tree', setup(){ world({ S: FS.winter, tod: 0.66, fov: 45, weather: 'rain' }); }, cam: u => treeCam(ease(u)) },
  // a snowman by the tree
  { name: 'f-wi-snowman', setup(){ world({ S: 0.42, tod: 0.68, weather: 'rain' });
      if (!this.sm){ this.sm = T.makeSnowman(V(1.8, 0, -140.5), 0.55); } this.sm.g.visible = true; this.sm.build = 1; this.sm.melt = 0; },
    cam: u => look(vmix(V(-1.2, 1.3, -134.2), V(-0.1, 1.35, -135.3), ease(u)), V(2.2, 1.5, -141.5)) },
  // up in the crown, snow lying along every branch
  { name: 'f-wi-crown', setup(){ world({ S: 0.3, tod: 0.45, fov: 45, weather: 'cloudy' }); },
    cam: u => { const e = ease(u); return look(vmix(V(6.5, 10.5, -131.5), V(7.6, 10.1, -132.6), e), V(12, 8, -137)); } },
  // the lane at night, snowing, under the lamps
  { name: 'f-wi-night', setup(){ world({ S: 0.45, tod: 0.9, weather: 'rain' }); },
    cam: u => look(vmix(V(T.ROAD_X + 0.4, 1.6, -104), V(T.ROAD_X + 0.4, 1.6, -109.5), ease(u)), V(T.ROAD_X + 4, 3.5, -150)) },
  // THE YEAR: at the same place over the gardens, the snow going, the spring coming, and the chestnut in flower again. The end card
  { name: 'f-year', setup(){ world({ S: FS.winter, tod: 0.5, fov: 45 }); this.cleared = false; },
    cam(u){ if (!A()){ T.S = FS.winter + (FS.spring - FS.winter) * ease(Math.min(1, u / 0.7)); T.sTarget = null;
        if (!this.cleared && T.S > 0.85){ this.cleared = true; for (const L of T.FLs) L.on = false; for (const n of T.NUTs){ n.on = false; n.h = 0; } } } else T.S = FS.spring;
      return treeCam(0.35 + 0.65 * ease(u)); } },
];
SHOTS = SHOTS.concat(FSHOTS);
window.SHOT_BEGIN = async (i, s) => { const sh = SHOTS[i]; await sh.setup(); window.__camLock = sh.cam ? () => sh.cam(U.u, U.f) : null; };
window.SHOT_END = () => { T.keys.clear(); T.mode = 'free'; near(0.1); for (const sm of T.SNOWMEN) sm.g.visible = false; };
