// "My hair" — the strand hair over the face, shared by the bike and the holiday films (and any other film that shows the rider).
// Run after holiday-shots.js (which defines the face it lies on and the helpers it uses) and before bike-shots.js.
// ---------------------------------------------------------------- my hair
// Seen from outside, out of the cold: short black hair, a boy's, over the same head as the face (in its frame: x forward, y up, z across),
// in strands. They all grow out of the crown (a whorl a little behind the top and to one side, the hair round it turning), over the top,
// forward and down into a fringe over the forehead, down the sides and the back. Each lock is grown as a guide: up out of the skull at
// its own angle, then along the comb, bending under its own weight, kept off the head at its own height (so the locks lie over each
// other and the hair has a body), curling a little, some flicked up at the tips, some standing up round the crown, until the haircut stops
// it: the fringe just over the brows and the glasses, over the ears, down the back of the neck, the edge ragged. Its strands grow beside
// it the same way and are drawn in to it towards the tips, so the locks come to points; a few strays don't. Under them a thin dark cap
// over the skull, its edge tucked under theirs, so no scalp shows between them. Each strand a ribbon turned to the eye, shaded with the
// long highlight of hair, the roots darker, cut ends blunt and grown ends tapered; the tips stirring in the wind of the ride.
// The fur hat in the cold is the game's own rule (under 0.95 or over 3.4); this is the strand hair under it, in every season.
// Over the top, the hair lies under the hat: where the hat is on, the strands are clipped to its crown (the hat's own ellipsoid,
// in the head's frame), so no strand pokes through it; below the hat's edge the hair is untouched, as it is with the hat off.
var HAIR = window.HAIR || (window.HAIR = {});
// The appearance of the strand hair, tuned by debug-head-hair.html (the debug page) and copied back into this block when it's liked.
// Every film uses the defaults, so a film made before the block existed looks exactly as it did.
HAIR.params = Object.assign({
  roots: 1200,                 // the most locks
  spread: 0.006,               // how far apart the locks' roots are
  perLock: 2,                  // the strands per lock, as a multiplier
  length: 1.25,                // the locks' length, as a multiplier
  width: 1.0,                  // the strands' half width, as a multiplier
  whorl: [-0.05, 0.105, 0.02], // where the whorl is: back, up, across
  dark: '#0e0b09', mid: '#2b2019', tip: '#4a3829',   // the strands: roots, mid, tips
  capDark: '#0c0a08', capMid: '#1c1511',              // the cap under the strands
  capTh: 0.0026,               // the cap's thickness over the skull
  fringe: 1,                   // how far the fringe comes down, as a multiplier
  roughness: 0.42, anisotropy: 0.8,   // the strands' material
  wind: 1.0,                   // the tips stirring in the wind, as a multiplier
  domeX: 11.9,                 // the hat's dome: curvature in x, the crown's own curvature at the top
  domeZ: 18.0,                 // the hat's dome: curvature in z, the crown's own curvature at the top
  wobble: 0.65,                // the dome edge's wobble, as a multiplier
  wobbleF1: 0,                 // the dome edge's wobble frequency, z (fine)
  wobbleF2: 430,               // the dome edge's wobble frequency, z (coarse)
  wobbleF3: 430,               // the dome edge's wobble frequency, x
}, window.HAIR.params || {});
// the head's skull the hair lies on: the face's own, so a skull tuned in the debug page carries the hair with it
function skull(){ const p = (window.FACE && FACE.params) || {}, s = p.skullScale ?? 1;
  return { C: [-0.01, 0.014 + (p.skullY ?? 0), 0], R: [0.094 * s, 0.098 * s, 0.072 * s] }; }
var BHAIR = {};
// the sideburns: a band just in front of each ear (its front edge at x 0.0065), where the hair comes down to the middle of the ear (y -0.025)
BHAIR.sb = x => sstep_(0.005, 0.01, x) * sstep_(0.032, 0.024, x);
BHAIR.line = (x, z) => { const kF = sstep_(0.028, 0.062, x), kB = sstep_(-0.028, -0.078, x);
  const front = 0.03 + 0.0035 * Math.sin(z * 210 + 1.3) + 0.0018 * Math.sin(z * 470 + 0.4);
  return (0.0065 + (front - 0.0065) * kF) * (1 - kB) + (-0.054) * kB - 0.025 * BHAIR.sb(x); };
// the cap under the strands: a few millimetres over the skull, clear of the ears, its edge a little above the hairline all round (well
// above it, and straight, over the forehead), so the strands make the edge of the hair and the cap's never shows through them
BHAIR.sdf = (x, y, z) => { const az = Math.abs(z), L = BHAIR.line(x, z), kF = sstep_(0.03, 0.07, x), sk = skull();
  const th = HAIR.params.capTh + 0.001 * kF + 0.0024 * sstep_(L, L + 0.04, y);
  let d = ell_(x, y, z, sk.C[0], sk.C[1], 0, sk.R[0], sk.R[1], sk.R[2]) - th;
  d = smax_(d, mix(L + 0.012, 0.062, kF) - y, 0.0025);              // (up from over the hairline)
  d = smax_(d, -(FACE.ear(x, y, az) - 0.0045), 0.002);             // (clear of the ears)
  return d; };
BHAIR.col = (() => { const DARK = C3_(HAIR.params.capDark), MID = C3_(HAIR.params.capMid);
  return (x, y, z) => mixc_(DARK, MID, 0.5 + 0.5 * n3_(x * 0.4, y * 0.4, z * 0.4)); })();
// where the haircut stops a hair (rag, 0 to 1, how far short of the line this one is): the fringe just over the brows, clear of the
// glasses; the temples down past the top of the ears, the sideburns to the middle of them, over them, and behind them down to the nape
// (below the edge of the hair the face has painted on it for under the hat, which would show as a line); round the sides most of them
// near the line, a few well short (the sideburns trimmed neater)
BHAIR.cut = (x, y, z, rag) => { if (x > 0.045 && Math.abs(z) < 0.055) return y < 0.007 + 0.014 * rag * HAIR.params.fringe;
  const sb = BHAIR.sb(x), c = mix(mix(mix(-0.014, -0.006, sstep_(0.022, 0.008, x)), -0.027, sb), -0.064, sstep_(-0.022, -0.072, x));
  return y < c + mix(0.022, 0.005, sb) * rag * rag; };
// the strands: [pos, dir, out, uv, hw and phase, colour] for each point of each, two vertices to a point (either edge of its ribbon)
function hairStrands(){ const t0 = performance.now(), r = rng_(4242), sk = skull(), C = sk.C, R = sk.R, Wh = HAIR.params.whorl, M = 12;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]), nz = a => { const l = len(a); return l > 1e-9 ? sc(a, 1 / l) : [0, 1, 0]; }, tan = (v, n) => sub(v, sc(n, dot(v, n)));
  const rot = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a); return add(add(sc(v, c), sc(crs(k, v), s)), sc(k, dot(k, v) * (1 - c))); };
  const lerp = (a, b, k) => add(a, sc(sub(b, a), k));
  const onSkull = u => { const k = 1 / Math.hypot(u[0] / R[0], u[1] / R[1], u[2] / R[2]); return add(C, sc(u, k)); };
  const nrm = p => nz([(p[0] - C[0]) / R[0] ** 2, (p[1] - C[1]) / R[1] ** 2, (p[2] - C[2]) / R[2] ** 2]);
  const hd = p => Math.min(FACE.sdf(p[0], p[1], p[2]), BHAIR.sdf(p[0], p[1], p[2]));   // (the head with its cap: what the hair lies on)
  const out = p => { const e = 0.0006; return nz([hd([p[0] + e, p[1], p[2]]) - hd([p[0] - e, p[1], p[2]]), hd([p[0], p[1] + e, p[2]]) - hd([p[0], p[1] - e, p[2]]), hd([p[0], p[1], p[2] + e]) - hd([p[0], p[1], p[2] - e])]); };
  // the comb: out from the crown along the skull, turning round it; the fringe forward and down, swept to one side
  const comb = (p, n) => { let v = tan(sub(p, Wh), n); const dw = len(v); v = dw > 1e-4 ? sc(v, 1 / dw) : nz(tan([-1, 0, 0], n));
    v = nz(add(v, sc(crs(n, v), 0.9 * Math.exp(-dw / 0.03)))); const kf = sstep_(0.02, 0.07, p[0]);
    return nz(add(sc(v, 1 - 0.5 * kf), sc(nz(tan([0.4, -1, 0.35], n)), 0.5 * kf))); };
  // a hair from p on the skull (o: the lock's ways, see below), as M + 1 points or fewer, if it's cut (then marked cut: blunt at its end)
  const grow = (p, L, o) => { const st = L / M, pts = [p]; let q = p, n = nrm(p), dir = rot(comb(p, n), n, o.az);
    dir = nz(add(sc(dir, Math.cos(o.lift)), sc(n, Math.sin(o.lift))));
    for (let i = 1; i <= M; i++){ const t = i / M; n = nrm(q);
      dir = nz(add(add(dir, [0, -o.sag * st, 0]), sc(rot(comb(q, n), n, o.az + o.curl * i), o.pull * st)));
      dir = rot(dir, n, o.wv * Math.sin(i * 0.9 + o.wph));   // (a wave in it)
      if (t > 0.6) dir = nz(add(dir, sc(n, o.flick * (t - 0.6))));
      let nq = add(q, sc(dir, st)); const h = hd(nq), want = 0.0008 + o.lay * Math.min(1, i / 3);
      if (h < want){ const g = out(nq); nq = add(nq, sc(g, want - h)); const dn = dot(dir, g); if (dn < 0) dir = nz(sub(dir, sc(g, dn))); }
      if (BHAIR.cut(nq[0], nq[1], nq[2], o.rag)){ let a = 0, b = 1; for (let k = 0; k < 5; k++){ const m = (a + b) / 2, w = lerp(q, nq, m); if (BHAIR.cut(w[0], w[1], w[2], o.rag)) b = m; else a = m; }
        if (a > 0.05) pts.push(lerp(q, nq, a)); pts.cut = true; break; }
      pts.push(nq); q = nq; }
    return pts; };
  // the locks' roots: spread over the skull above the hairline, clear of the ears, none nearer another than SP
  const SP = HAIR.params.spread, roots = [], grid = new Map(), key = p => p.map(v => Math.floor(v / SP)).join();
  for (let k = 0; k < 30000 && roots.length < HAIR.params.roots; k++){ const u = nz([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]), p = onSkull(u);
    if (p[1] < BHAIR.line(p[0], p[2]) + 0.002 || FACE.ear(p[0], p[1], Math.abs(p[2])) < 0.006) continue;
    let near = false; const c = p.map(v => Math.floor(v / SP));
    for (let i = -1; i <= 1 && !near; i++) for (let j = -1; j <= 1 && !near; j++) for (let l = -1; l <= 1 && !near; l++)
      for (const o of grid.get([c[0] + i, c[1] + j, c[2] + l].join()) || []) if (len(sub(o, p)) < SP){ near = true; break; }
    if (near) continue; roots.push(p); const kk = key(p); grid.has(kk) ? grid.get(kk).push(p) : grid.set(kk, [p]); }
  const DARK = C3_(HAIR.params.dark), MID = C3_(HAIR.params.mid), TIP = C3_(HAIR.params.tip), strands = [];
  for (const p of roots){ const n = nrm(p), dw = len(sub(p, Wh)), top = sstep_(0.02, 0.1, p[1]), rebel = r() < 0.06 + 0.1 * top, sb = BHAIR.sb(p[0]) * sstep_(0.012, -0.004, p[1]);
    // the lock's ways: how steeply out of the skull, how far turned off the comb, how much it curls a step and waves, flicks up at the
    // tip, sags under its weight, follows the comb; how high over the head it lies; how close its strands come in to it (closer round
    // the edge, the fringe and over the ears, so it ends in points); how long. The sideburns' lie flat and close, under the glasses' arms
    const o = { lift: (0.4 + 0.35 * r() + 0.8 * Math.exp(-dw / 0.022) + (rebel ? 0.5 : 0)) * (1 - 0.7 * sb), az: (r() - 0.5) * 0.7 * (1 - 0.6 * sb), curl: (r() - 0.5) * 0.16, wv: 0.1 + 0.2 * r(), wph: r() * 6.28,
      flick: !sb && r() < 0.3 + 0.2 * top ? 1 + 2.5 * r() : 0, sag: (35 + 20 * r()) * (rebel ? 0.45 : 1), pull: 25, lay: (0.003 + 0.008 * r() * (0.3 + 0.7 * top)) * (1 - 0.8 * sb),   // (the locks lie above the cap's own thickness, so the hair -- not the smooth cap -- forms the visible edge)
      clump: mix(mix(0.45 + 0.4 * r(), 0.75 + 0.2 * r(), Math.max(sstep_(0.03, 0.07, p[0]), sstep_(0.05, 0.02, p[1]))), 0.3, sb), rag: r() }, base = mixc_(DARK, MID, 0.2 + 0.5 * r()), phase = r();
    // (long over the top at the front, to come forward and down over the hairline into the fringe; short at the sides and the back, so
    // many stop short of the cut)
    const fr = sstep_(-0.01, 0.05, p[0]) * sstep_(0.02, 0.07, p[1]), sd = sstep_(0.045, 0.06, Math.abs(p[2])) * sstep_(0.06, 0.03, p[1]) * (1 - fr);
    const L = mix(mix(p[1] < 0 ? 0.036 : 0.045, 0.088, fr), 0.04, sd) * (0.7 + 0.6 * r()) * HAIR.params.length;
    const G = grow(p, L, o), e1 = nz(tan([0, 0, 1], n)), e2 = crs(n, e1);
    strands.push({ pts: G, base, phase, lay: o.lay });
    for (let c = 0, nc = Math.round((22 + 14 * fr + 20 * sb) * HAIR.params.perLock); c < nc; c++){ const rr = 0.0055 * Math.sqrt(r()), a = r() * Math.PI * 2, stray = r() < 0.03;   // (the fringe and the sideburns thicker)
      const cp = onSkull(nz(sub(add(p, add(sc(e1, rr * Math.cos(a)), sc(e2, rr * Math.sin(a)))), C)));
      const oc = Object.assign({}, o, { az: o.az + (r() - 0.5) * 0.15 + (stray ? (r() - 0.5) * 1.4 : 0), lift: o.lift + (r() - 0.5) * 0.15 + (stray ? 0.5 : 0),
        curl: o.curl + (r() - 0.5) * 0.04 + (stray ? (r() - 0.5) * 0.3 : 0), lay: o.lay * (0.6 + 0.6 * r()), rag: clampV(o.rag + (r() - 0.5) * 0.5, 0, 1) });
      const P = grow(cp, L * (0.85 + 0.2 * r()) * (stray ? 1.15 : 1), oc);
      if (!stray) for (let i = 1; i < P.length && i < G.length; i++){ P[i] = lerp(P[i], G[i], o.clump * (i / M) ** 1.3);   // (in to the guide towards the tip)
        const h = hd(P[i]); if (h < 0.0006) P[i] = add(P[i], sc(out(P[i]), 0.0006 - h)); }
      for (let i = 2; i < P.length; i++) P[i] = add(P[i], sc([r() - 0.5, r() - 0.5, r() - 0.5], 0.0008 * i / M));   // (a little frizz)
      strands.push({ pts: P, base: mixc_(base, MID, (r() - 0.5) * 0.3), phase, lay: oc.lay }); } }
  let NP = 0; for (const s of strands) if (s.pts.length > 1) NP += s.pts.length;
  const A = { pos: new Float32Array(NP * 6), dir: new Float32Array(NP * 8), out: new Float32Array(NP * 6), uv: new Float32Array(NP * 4), hw: new Float32Array(NP * 6), col: new Float32Array(NP * 6) }, idx = [];
  let v = 0;
  for (const s of strands){ const P = s.pts, n = P.length; if (n < 2) continue; const hw = 0.0001 * (0.8 + 0.4 * r()) * HAIR.params.width, taper = P.cut ? 0.3 : 0.85, deep = 0.55 + 0.45 * clampV(s.lay / 0.005, 0, 1), pick = r();
    for (let i = 0; i < n; i++){ const d = nz(sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)])), t = i / (n - 1), g = nrm(P[i]);
      const c = mixc_(s.base, TIP, 0.35 * t * t).map(x => x * (0.55 + 0.45 * sstep_(0, 0.4, t)) * deep);   // (darker at the roots and down under the others)
      for (const sd of [-1, 1]){ A.pos.set(P[i], v * 3); A.dir.set([...d, 1], v * 4); A.out.set(g, v * 3); A.uv.set([sd, t], v * 2); A.hw.set([hw * (1 - taper * t), s.phase, pick], v * 3); A.col.set(c, v * 3); v++; }
      if (i < n - 1){ const a = v - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } }
  HAIR.lastStrands = strands.length; HAIR.lastPoints = NP;   // (the debug page reads these)
  if (new URLSearchParams(location.search).has('bikelog')) console.log('HAIR', strands.length, 'strands', NP, 'points in', (performance.now() - t0).toFixed(0), 'ms');
  return { A, idx }; }
// the strands' material: the ribbons turned to the eye, at least 0.6 of a pixel wide; one thinner than that covers less of its pixel, by
// alpha to coverage, and thinner still than a quarter of it (which four samples can't show) only some of them are drawn, a quarter
// covered, as many fewer as they are thinner (aHair: its half width, its lock's phase, its pick among them). Shaded as the head's surface
// under them is, a little round across each, with the long highlight of hair (the roughness stretched along the strand), the tips
// stirring in the wind (hWind, in the head's frame: never into the head)
function hairMat(U){ const THREE = T.THREE, m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: HAIR.params.roughness, anisotropy: HAIR.params.anisotropy, specularIntensity: 0.5, sheen: 0.3, sheenRoughness: 0.45, sheenColor: new THREE.Color('#5a4a3e') });
  m.alphaToCoverage = true;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    const vary = 'varying float vHA;\nvarying float vHS;\nvarying float vHP;\nvarying vec3 vHSide;\nvarying vec3 vHPos;\n';
    sh.vertexShader = 'attribute vec3 aOut;\nattribute vec3 aHair;\nuniform vec3 hCam;\nuniform float hPx;\nuniform vec3 hWind;\nuniform float hTime;\nuniform float uWind;\nuniform float uHat;\n' + vary + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `vec3 hT = normalize(tangent.xyz); float ht = uv.y, hs = uv.x;
        vec3 hWo = hWind * uWind - aOut * min(0.0, dot(hWind * uWind, aOut));
        vec3 hP = position + hWo * (0.65 + 0.35 * sin(hTime * 10.0 + aHair.y * 6.2832 + ht * 3.0)) * ht * ht;
        vec3 hS = cross(hT, normalize(hCam - hP)); float hSl = length(hS); hS = hSl > 1e-4 ? hS / hSl : normalize(cross(hT, vec3(0.0, 1.0, 0.0001)));
        vec3 objectNormal = normalize(aOut - hT * dot(aOut, hT)), objectTangent = hT;`)
      .replace('#include <begin_vertex>', `float hd = max(-(modelViewMatrix * vec4(hP, 1.0)).z, 1e-3), hw = aHair.x, hwU = max(hw, 0.3 * hPx * hd);
        vHA = hw / hwU; vHS = hs; vHP = aHair.z; vHSide = normalMatrix * hS; vHPos = hP;
        vec3 transformed = hP + hS * hs * hwU;`);
    sh.fragmentShader = 'uniform float uHat;\nuniform float uDomeX;\nuniform float uDomeZ;\nuniform float uWob;\nuniform float uWobF1;\nuniform float uWobF2;\nuniform float uWobF3;\nuniform vec3 uSkirtC;\nuniform vec3 uSkirtR;\n' + vary + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (vHP > vHA * 4.0) discard;
        if (uHat > 0.5) {   // (the hat on: a strand is dropped where it is out of the hat -- crown or band -- and above the hat's inverted parabolic dome, its peak at the crown and dropping steeply, on the crown's own curvature at the top, round the vertical axis through the crown's top; below it the hair hangs as it does with the hat off)
          vec3 hh = vHPos - vec3(-0.008, 0.03, 0.0);
          float crown = (hh.x/0.103)*(hh.x/0.103) + (hh.y/0.1)*(hh.y/0.1) + (hh.z/0.09)*(hh.z/0.09) - 1.0;
          float nr = sqrt((hh.x/0.101)*(hh.x/0.101) + (vHPos.z/0.088)*(vHPos.z/0.088));
          float band = sqrt(((nr - 1.0)*0.094)*((nr - 1.0)*0.094) + (vHPos.y - 0.031)*(vHPos.y - 0.031)) - 0.019;
          float dx = vHPos.x + 0.008;   // (the vertical axis through the top of the hat: the crown's centre, x -0.008, z 0)
          float dome = 0.135 - uDomeX*dx*dx - uDomeZ*vHPos.z*vHPos.z   // (the crown's own curvature at the top: 0.05 / 0.103^2 in x, 0.05 / 0.09^2 in z)
            + 0.014*uWob*sin(vHPos.z*uWobF1+1.3) + 0.008*uWob*sin(vHPos.z*uWobF2+0.4) + 0.012*uWob*sin(vHPos.x*uWobF3+0.7);   // (the wobble as big as the strands' own rag, so the cut falls as a ragged hair edge, not a smooth arc)
          if (min(crown, band) > 0.0 && (vHPos.y > 0.012 || vHPos.y > dome)) discard; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + normalize(vHSide) * vHS * 0.35);`)   // (a little round, across the ribbon)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.a = max(vHA, 0.25);`); };
  return m; }
function hair(){ if (HAIR.hair) return HAIR.hair; const THREE = T.THREE, g = new THREE.Group();
  const cap = sdfMesh(BHAIR.sdf, BHAIR.col, [-0.13, -0.075, -0.1, 0.235, 0.215, 0.2], 0.0019, new THREE.MeshLambertMaterial({ vertexColors: true }));   // (no shine: it's hair seen down in itself)
  cap.castShadow = true; g.add(cap);
  const { A, idx } = hairStrands(), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(A.pos, 3)); geo.setAttribute('tangent', new THREE.BufferAttribute(A.dir, 4)); geo.setAttribute('aOut', new THREE.BufferAttribute(A.out, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(A.uv, 2)); geo.setAttribute('aHair', new THREE.BufferAttribute(A.hw, 3)); geo.setAttribute('color', new THREE.BufferAttribute(A.col, 3)); geo.setIndex(idx);
  const U = HAIR.hairU = { hCam: { value: new THREE.Vector3() }, hPx: { value: 0.001 }, hWind: { value: new THREE.Vector3() }, hTime: { value: 0 }, uWind: { value: HAIR.params.wind }, uHat: { value: 0 }, uDomeX: { value: HAIR.params.domeX }, uDomeZ: { value: HAIR.params.domeZ }, uWob: { value: HAIR.params.wobble }, uWobF1: { value: HAIR.params.wobbleF1 }, uWobF2: { value: HAIR.params.wobbleF2 }, uWobF3: { value: HAIR.params.wobbleF3 }, uSkirtC: { value: new THREE.Vector3() }, uSkirtR: { value: new THREE.Vector3() } }, px = new THREE.Vector2();
  const s = new THREE.Mesh(geo, hairMat(U)); s.frustumCulled = false; s.receiveShadow = true;
  s.onBeforeRender = (ren, sc, cam) => { s.worldToLocal(U.hCam.value.setFromMatrixPosition(cam.matrixWorld)); ren.getDrawingBufferSize(px);
    U.hPx.value = cam.isPerspectiveCamera ? 2 * Math.tan(cam.fov * Math.PI / 360) / cam.zoom / px.y : 0; U.hTime.value = performance.now() / 1000;
    let hat = false; const grp = s.parent && s.parent.parent;   // (the face group, or the scene: where the fur hat lives)
    if (grp && grp.children) for (const m of grp.children) if (!hat && m.material && m.material === HOL.fur && m.visible) hat = true;   // (the material must be there: HOL.fur is undefined until the hat is first built, and lights and groups have none)
    U.uHat.value = hat ? 1 : 0;
    const sk = skull(); U.uSkirtC.value.set(sk.C[0], sk.C[1], sk.C[2]); U.uSkirtR.value.set(sk.R[0], sk.R[1], sk.R[2]); };
  g.add(s);
  return HAIR.hair = g; }
// the strands, the cap and the uniforms again, from the params as they stand: the debug page calls this after setting HAIR.params
// (the old group is disposed by the page before this runs; the films keep the cache and never rebuild)
HAIR.rebuild = () => { HAIR.hair = null; HAIR.hairU = null; return hair(); };
