// "A Life of a Cat" (make_cat.py): a year in the life of our cat, spring to winter, in the game's own cat, run after shots.js and
// holiday-shots.js, whose helpers it uses (world, look, V, vmix, ease, mix, near; CUR, st_, xmasTrees). The cut is counted in bars of
// its music (cat-music.mjs: a waltz at 90 a minute, so a bar is 2 s, 60 frames at 30 fps).
// The cat is the game's own (its model, its gait, its poses, its routes over roofs, beds and the chestnut): each shot puts it somewhere and
// queues what it does with the game's catGo / catPose / catRoute, and the shot drives it by the music's clock (updateCat with the game's
// own update held), so the pictures and the sound pass see the same cat at the same moment. Which cat: the one modelled in index.html
// (?oldcat, as the films were made), or with --new-cat the model bought on Fab (models/cat.glb: T.cat.model, its clips played by T.CM),
// whose clips the game chooses among by its own seeded draw (T.CM.s), set again for each shot so that a shot is the same alone or in the film.
var CB = 2.0;   // a bar, in seconds
var CAT = window.CAT || (window.CAT = {});
var ct = u => u * CUR.dur - (CUR.lead || 0);   // seconds since the shot's own bar
var catNew = () => !!T.cat.model;               // (the new cat: the model, not the one modelled in index.html)

// the cat put down somewhere, in a pose, its queue empty; its noticing (the game's captions) already done
function catStart(at, yaw, pose = 'sit', where = 'garden', prey = null){ const c = T.cat;
  c.q = []; c.state = 'on'; c.root.visible = true; c.where = where; c.root.position.copy(at); c.root.rotation.set(0, yaw, 0);
  c.cur = JSON.parse(JSON.stringify(T.POSES[pose])); c.cur.wk = pose === 'walk' ? 1 : 0; c.cur.sitT = pose === 'sit' ? 1 : 0;
  c.mouse.visible = prey === 'mouse'; c.bird.visible = prey === 'bird'; c.seen = c.preySeen = c.treeSeen = true; c.meowT = 2; CAT.t = null; CAT.look = null; CAT.kicked = false;
  if (c.model) Object.assign(T.CM, { s: 0x2545F491, lookP: null, lookK: 0, lookSnap: false, calm: true }); }   // (the model: its draws from the start, looking where the game has it look; calm: sitting, it only looks about, never washing a paw with its head down)
// what it does, queued with the game's own steps (its routes' little pauses drawn from a fixed seed, the same every run)
function catPlan(fn){ const s0 = T.seed; T.seed = 19841984; fn(); T.seed = s0; }
// the cat as it is at shot time t: the game's update run for the time since the last frame (the game's own call to it held)
function catAt(t){ const dt = CAT.t == null ? 0 : Math.max(0, Math.min(0.1, t - CAT.t)); CAT.t = t; window.__catFreeze = false; T.updateCat(dt, t); window.__catFreeze = true; return T.cat.root.position; }
// a point to look at that follows the cat smoothly (k: how quickly), dy above it
function follow(t, k = 3, dy = 0.15){ const p = T.cat.root.position.clone(); p.y += dy; if (!CAT.look) CAT.look = p; else CAT.look.lerp(p, Math.min(1, k * (CAT.dtc || 1 / 30))); return CAT.look.clone(); }
function lookAtCat(eye, t, k, dy){ return look(eye, follow(t, k, dy)); }
// the head turned to look at a point (the game turns it to the camera only within 9 m); the model's by the game's own look, aimed there
function catLooks(p, k = 1){ if (catNew()){ T.CM.lookP = p.clone(); T.CM.lookK = 3; return; } const c = T.cat, h = c.head; h.parent.updateMatrixWorld(true); const q = h.parent.worldToLocal(p.clone()).sub(h.position);
  h.rotation.y += (Math.max(-1.1, Math.min(1.1, Math.atan2(q.x, q.z))) - h.rotation.y) * k; h.rotation.x += (Math.max(-0.9, Math.min(1.2, -Math.atan2(q.y, Math.hypot(q.x, q.z)))) - h.rotation.x) * k; }
var roofAt = (z, x = T.GAR_X - 0.1) => V(x, T.catSurf(x, z), z);   // (on the garage roofs: on the snow in winter, as the game's cat walks)
// the easiest limb of the chestnut and the cat's way up it (as the game's own episode picks it), out to where the limb is some 6 m up
function treeWay(){ if (CAT.way) return CAT.way; const slope = g => g ? Math.abs(Math.atan2(g.b.y - g.a.y, Math.hypot(g.b.x - g.a.x, g.b.z - g.a.z))) : 9, spots = [];
  for (const L of T.tree.limbs){ const fork = L[L.length - 1]; for (const g of T.tree.segs) if (g.depth === 2 && g.a.distanceTo(fork) < 1e-6){ const g2 = T.tree.segs.find(h => h.depth === 2 && h.a.distanceTo(g.b) < 1e-6); spots.push({ L, g1: g, g2, s: Math.min(slope(g), slope(g2)) }); } }
  spots.sort((A, B) => A.s - B.s); const o = spots[0], W = T.catTreeRoute(o.L, o.g1, o.g2); let n = W.length; for (let i = 2; i < W.length; i++) if (W[i].kind === 't' && W[i].p.y > 6.3){ n = i + 1; break; }
  return CAT.way = W.slice(0, n); }
// up the chestnut: a spring onto the bark, the climb, the leap to the fork, out along the limb (its speeds the game's, the limb a little brisker)
function climbTree(W){ T.catGo(W[1].p.clone(), 5, { jump: true, arc: 0.25, nrm: W[1].n });
  for (let i = 2; i < W.length; i++) T.catGo(W[i].p.clone(), W[i].kind === 'c' ? 1.4 : W[i].kind === 'j' ? 4 : 1.8, W[i].kind === 'c' ? { climb: true, nrm: W[i].n } : W[i].kind === 'j' ? { jump: true, arc: 0.3, bulge: W[i].bulge } : { tree: true, nrm: W[i].n }); }
// a small jolt of the camera (the kick), dying away
var jolt = (t, t0) => t < t0 ? V(0, 0, 0) : V(Math.sin((t - t0) * 61) * 0.025, Math.sin((t - t0) * 47) * 0.02, 0).multiplyScalar(Math.exp(-(t - t0) * 7));

var SPRING = { S: 1.63 }, SUMMER = { S: 2.4 }, AUTUMN = { S: 3.55 }, WINTER = { S: 0.42 };   // (autumn late enough that the crown has thinned, the conkers still falling)
var CSHOTS = [
  // SPRING, dawn (the waltz's opening bars). From the lane, looking up at the garage roofs' edge: a black shape sitting on it against the
  // morning sky; it gets up and comes along the edge towards us, and sits, looking down. The title over the sky. The new cat, a sixth
  // smaller and lower on its legs, walks the roof's very edge (15 cm from it: half a metre in, the edge hid it from the lane, all but
  // its blaze), a little later in the dawn, the sky lighter behind it (the sun is not on it till full morning: the houses across the
  // lane shade it), and the lens is drawn in by the sixth
  { name: 'c-dawn', setup(){ const nw = catNew(); world({ ...SPRING, tod: nw ? 0.31 : 0.295, fov: nw ? 23 : 27 }); near(0.05); const E = nw ? -11.8 : -12.15;
      catPlan(() => { catStart(roofAt(-106.5, E), 0, 'sit', 'roofs'); T.catPose('sit', 2.4); T.catRoute(roofAt(-106.5, E), roofAt(-100.2, E), 0.95); T.catPose('sit', 30); }); },
    cam(u){ const t = ct(u); catAt(t); return look(vmix(V(-8.4, 0.75, -96.2), V(-8.7, 0.9, -98.4), ease(u)), follow(t, 1.6, 0.55)); } },   // (a long lens, pushing in)
  // SPRING, morning, at its eye level under the chestnut in candles: it walks up to us, sits, and looks into the lens. "Our cat…"
  { name: 'c-spring', setup(){ world({ ...SPRING, tod: 0.36, fov: 36 }); near(0.03);
      catPlan(() => { catStart(V(10.8, 0, -133.8), -1.0, 'walk', 'garden'); T.catGo(V(7.55, 0, -132.25), 1.0); T.catPose('sit', 30); }); },   // (round the bench's right end, in front of it)
    cam(u){ const t = ct(u); catAt(t); const p = T.cat.root.position; return look(V(6.55, 0.2, -131.45), V(mix(p.x, 9, 0.35), 0.45, mix(p.z, -134, 0.35))); } },
  // SUMMER, noon: through the old ladies' gardens, between the beds; it flops down in the sun
  { name: 'c-garden', setup(){ world({ ...SUMMER, tod: 0.53, fov: 40 }); near(0.03);
      catPlan(() => { catStart(V(4.05, 0, -97.2), Math.PI, 'walk', 'garden'); T.catGo(V(4.0, 0, -99.6), 0.95); T.catPose('sit', 0.5); T.catPose('lie', 30); }); },
    cam(u){ const t = ct(u); catAt(t); return lookAtCat(vmix(V(3.95, 0.42, -102.6), V(3.95, 0.5, -102.2), ease(u)), t, 2.5, 0.1); } },
  // SUMMER, evening, the low sun: up the path with a sparrow, past us, as proud as a general. "It had caught a sparrow…"
  { name: 'c-hunt', setup(){ world({ ...SUMMER, tod: 0.82, fov: 30 }); near(0.03);
      catPlan(() => { catStart(V(-1.6, 0, -134.5), 2.4, 'walk', 'garden', 'bird'); T.catGo(V(1.05, 0, -137.45), 1.25); T.catGo(V(3.4, 0, -140.05), 1.25); T.catPose('sit', 30); }); },
    cam(u){ const t = ct(u); catAt(t); return lookAtCat(V(2.3, 0.42, -134.6), t, 4, 0.12); } },
  // AUTUMN: under the chestnut, the leaves turning and falling; it sits at the foot of the trunk, looks up, springs onto the bark, climbs,
  // goes out along a limb and drapes itself over it. "…draped over a limb like a black scarf"
  { name: 'c-tree', warm: 60, setup(){ world({ ...AUTUMN, tod: 0.5, fov: 34 }); near(0.05); const W = treeWay(), foot = W[0].p.clone();
      catPlan(() => { catStart(foot.clone().add(V(0.9, 0, 0.5)), -2.0, 'walk', 'tree'); T.cat.treePath = W; T.catGo(foot.clone(), 1.0); T.catPose('sit', 0.7); climbTree(W); T.catPose('lie', 30); }); },
    cam(u){ const t = ct(u); catAt(t); return lookAtCat(vmix(V(13.9, 1.1, -131.4), V(14.9, 5.3, -132.7), ease(Math.max(0, (t - 1.2) / (CUR.dur - 1.2)))), t, 2.6, 0.12); } },   // (a crane, rising with it as it climbs)
  // AUTUMN: through my eyes, under the tree, the cat up on its limb: I kick the trunk; the thump, the conkers and the leaves raining down,
  // and the cat down and off across the yard. "The cat did not appreciate that…"
  { name: 'c-kick', warm: 60, setup(){ world({ ...AUTUMN, tod: 0.5, fov: 32 }); near(0.05); const W = treeWay(), top = W[W.length - 1];
      catPlan(() => { catStart(top.p.clone(), 0, 'lie', 'tree'); T.cat.treePath = W; const d = W[W.length - 1].p.clone().sub(W[W.length - 2].p); T.cat.root.rotation.set(-Math.atan2(d.y, Math.hypot(d.x, d.z)), Math.atan2(d.x, d.z), 0); T.catPose('lie', 30); }); },
    cam(u){ const t = ct(u); if (t > 0.3 && !CAT.kicked){ CAT.kicked = true; const m = T.mode; T.mode = 'walk'; catPlan(() => T.shake()); T.mode = m; }
      catAt(t); const eye = V(12.8, 1.55, -131.3).add(jolt(t, 0.3)), c = follow(t, 7, 0.1);
      return look(eye, c); } },
  // WINTER, day, through my eyes: "kis-kis-kis", and out of nowhere a black cat across the white snow; it sits at my feet and looks up
  { name: 'c-kis', setup(){ world({ ...WINTER, tod: 0.5, fov: 42 }); near(0.05);
      catPlan(() => { catStart(V(-3.6, 0, -131.2), 2.3, 'walk', 'summoned'); T.catRoute(V(-3.6, 0, -131.2), V(1.15, 0, -136.4), 2.2); T.catPose('sit', 30); }); },
    cam(u){ const t = ct(u); catAt(t); const eye = V(2.25, 1.55, -137.65), c = follow(t, 2.2, 0.1);
      return look(eye, c.add(V(0, mix(0.5, 0.12, Math.min(1, t / 4)), 0))); } },
  // WINTER, night, snowing: from my window, the yard white, the windows lit and a New Year tree in some; it comes and sits under the window
  // and looks up at me, its eyes catching the light. "…it came and sat under the window, looking up"
  { name: 'c-window', warm: 90, setup(){ world({ ...WINTER, tod: 0.79, fov: 17, weather: 'rain', mode: 'window', lamp: true }); near(0.05); T.winOpen.target = T.winOpen.v = 1;
      catPlan(() => { catStart(V(3.1, 0, -145.4), 1.9, 'walk', 'summoned'); T.catGo(V(5.75, 0, -146.1), 1.0); T.catPose('sit', 30); }); },
    cam(u){ const t = ct(u); catAt(t); const eye = vmix(V(5.35, 8.8, -149.82), V(5.38, 8.76, -149.68), ease(u)); if (catNew() ? T.CM.st === 'sit' && !/^Sit_start/.test(T.CM.cur ? T.CM.cur.n : '') : T.cat.cur.sitT > 0.3) catLooks(eye, catNew() ? 1 : Math.min(1, (T.cat.cur.sitT - 0.3) * 2));
      return look(eye, follow(t, 2, 0.05)); } },
  // WINTER, night, snowing, the garage roofs: it walks away along them, stops, looks back once, eyes shining, and goes on into the dark.
  // The end card
  { name: 'c-end', warm: 90, setup(){ world({ ...WINTER, tod: 0.83, fov: 40, weather: 'rain' }); near(0.05);
      catPlan(() => { catStart(roofAt(-96.6), Math.PI, 'walk', 'roofs'); let at = T.catRoute(roofAt(-96.6), roofAt(-100.4), 1.2); T.catPose('sit', 2.3); T.catRoute(at, roofAt(-112), 1.2); T.catPose('sit', 30); }); },
    cam(u){ const t = ct(u), p = catAt(t); if (CAT.endZ == null || t < 0.05) CAT.endZ = -94.2; if (t < 4.2) CAT.endZ = Math.min(CAT.endZ, p.z + 2.4);
      const z = CAT.endZ; return look(V(T.GAR_X - 0.12, T.catSurf(T.GAR_X - 0.12, z) + 0.42, z), V(T.GAR_X - 0.1, T.catSurf(T.GAR_X - 0.1, z - 6) - 0.75, z - 10)); } },   // (tipped down: when it looks back, it sits above the end card)
];
SHOTS = SHOTS.concat(CSHOTS);
window.SHOT_BEGIN = async (i, s) => { if (s) CUR = s; const sh = SHOTS[i]; xmasTrees(); window.__catFreeze = true; CAT.tPrev = null;
  await sh.setup(); xmasTrees().visible = T.S < 0.9 || T.S > 3.85;   // (the New Year trees in the windows only in winter)
  window.__camLock = sh.cam ? () => { const tt = ct(U.u); CAT.dtc = CAT.tPrev == null ? 1 / 30 : Math.max(0, tt - CAT.tPrev); CAT.tPrev = tt; return sh.cam(U.u, U.f); } : null; };
window.SHOT_END = () => { T.keys.clear(); T.mode = 'free'; near(0.1); };
