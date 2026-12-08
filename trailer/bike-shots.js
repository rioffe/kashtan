// "A Year on the Orlyonok" (make_bike.py): my bike through a year, every season, every time of day, every weather, round the yard and out
// into the town, five blocks and no further. Run after shots.js and holiday-shots.js, whose helpers it uses (world, look, V, vmix, ease, mix;
// the bike got on and off at once, the rider's face and fur hat seen from outside, the natural spline, the camera's roll). The cut is
// counted in bars of its music (bike-music.mjs: 120 a minute, four beats to the bar, so a bar is 2 s); each shot's plan entry says on which
// bar it starts (bar0) and how far ahead of it, for a dissolve (lead), so a ride knows where it is in the music and rings its bell on a beat.
var BBAR = 2, BBEAT = 0.5;
var BK = window.BK || (window.BK = {}), BC = { bar0: 0, lead: 0, dur: 1, frames: 30 };
// seconds since the shot's own bar at u (as render.mjs steps a shot: u 0 on its first frame, 1 on its last)
var bt = u => -(BC.lead || 0) + u * BC.dur * (A() ? 1 : Math.max(1, BC.frames - 1) / Math.max(1, BC.frames));
var bclamp = (x, a, b) => Math.max(a, Math.min(b, x)), bsm = x => x * x * (3 - 2 * x);

// ---------------------------------------------------------------- a ride
// Through the points [x, z], a natural spline (so the curvature, and with it the steering and the lean, never jumps), at the speeds keyed
// [[t, v], ...] (straight between them, held before the first and after the last; or one speed), t the ride's own clock: 0 on its shot's
// bar. at: [t, k], where it is at t (point k; default at 0 at the first). coast: true to coast all the way, or [[t0, t1], ...] (it coasts
// too through the tighter turns, and as it slows). Before its first point and after its last it goes on straight.
function mkRide(pts, vk, o = {}){ const P = pts, c = [0];
  for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const fx = natSpline(c, P.map(p => p[0])), fz = natSpline(c, P.map(p => p[1])), CL = c[c.length - 1];
  const N = Math.ceil(CL / 0.02), X = [], Z = [], S = [0], H = [];
  for (let i = 0; i <= N; i++){ const q = CL * i / N; X.push(fx(q)); Z.push(fz(q)); if (i) S.push(S[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1])); }
  for (let i = 0; i <= N; i++){ const j = Math.min(N, i + 1), k = Math.max(0, i - 1); H.push(Math.atan2(-(X[j] - X[k]), -(Z[j] - Z[k]))); }
  for (let i = 1; i <= N; i++){ while (H[i] - H[i - 1] > Math.PI) H[i] -= 2 * Math.PI; while (H[i] - H[i - 1] < -Math.PI) H[i] += 2 * Math.PI; }
  const SL = S[N], KY = X.map((x, i) => T.kerbY(x, Z[i])), KYs = KY.map((_, i) => { let s = 0, n = 0; for (let j = -5; j <= 5; j++){ s += KY[bclamp(i + j, 0, N)]; n++; } return s / n; });
  const idx = q => { let lo = 0, hi = N; while (hi - lo > 1){ const m = (lo + hi) >> 1; if (S[m] < q) lo = m; else hi = m; } return [lo, (q - S[lo]) / ((S[hi] - S[lo]) || 1)]; };
  const lerpA = (arr, i, k) => arr[i] + (arr[Math.min(N, i + 1)] - arr[i]) * k;
  // where along it at arc length s (straight on past either end): x, z, heading, the kerb's height there
  const pos = s => { if (s < 0 || s > SL){ const e = s < 0 ? 0 : N, d = s < 0 ? s : s - SL, h = H[e]; return { x: X[e] - Math.sin(h) * d, z: Z[e] - Math.cos(h) * d, h, ky: KYs[e] }; }
    const [i, k] = idx(s); return { x: lerpA(X, i, k), z: lerpA(Z, i, k), h: lerpA(H, i, k), ky: lerpA(KYs, i, k) }; };
  const curv = s => (pos(Math.min(SL, s + 0.05)).h - pos(Math.max(0, s - 0.05)).h) / 0.1 * (s > 0.05 && s < SL - 0.05 ? 1 : 0);
  const vOf = typeof vk === 'number' ? () => vk : t => { if (t <= vk[0][0]) return vk[0][1]; for (let i = 1; i < vk.length; i++) if (t <= vk[i][0]) return vk[i - 1][1] + (vk[i][1] - vk[i - 1][1]) * (t - vk[i - 1][0]) / (vk[i][0] - vk[i - 1][0]); return vk[vk.length - 1][1]; };
  // sampled at 120 a second from TA to TB: the distance (from the speeds, put so it is at point k at t), the lean (balanced for the turn:
  // tan lean = v^2 k / g, smoothed so it leans into a turn as it comes), the steering, the cranks (going round while it pedals)
  const DT = 1 / 120, TA = o.ta ?? -4, TB = o.tb ?? 14, M = Math.ceil((TB - TA) / DT), R = { t: [], s: [], v: [], lean: [], steer: [], crank: [], coast: [] };
  let s = 0; for (let i = 0; i <= M; i++){ const t = TA + i * DT; if (i) s += (vOf(t - DT) + vOf(t)) / 2 * DT; R.t.push(t); R.s.push(s); }
  const [at0, atK] = o.at || [0, 0], sAtK = S[Math.round(c[atK] / CL * N)], sAt0 = R.s[Math.round((at0 - TA) / DT)], off = sAtK - sAt0;
  let crank = o.crank0 ?? 0;
  for (let i = 0; i <= M; i++){ const t = R.t[i], v = vOf(t); R.s[i] += off; const k = curv(R.s[i]);
    const slowing = vOf(t + 0.25) < v - 0.08, coast = o.coast === true || (Array.isArray(o.coast) && o.coast.some(([a, b]) => t >= a && t <= b)) || Math.abs(k) > (o.coastK ?? 0.16) || slowing || v < 0.05;
    if (i && !coast) crank -= (R.s[i] - R.s[i - 1]) / 0.6996;
    R.v.push(v); R.lean.push(-Math.atan(v * v * k / 9.8)); R.steer.push(Math.atan(0.9987 * k)); R.crank.push(crank); R.coast.push(coast ? 1 : 0); }
  const box = (a, w) => a.map((_, i) => { let q = 0, n = 0; for (let j = -w; j <= w; j++){ q += a[bclamp(i + j, 0, M)]; n++; } return q / n; });
  R.lean = box(box(R.lean, 18), 18).map(l => bclamp(l, -0.5, 0.5)); R.steer = box(R.steer, 10);
  R.get = t => { const f = bclamp((t - TA) / DT, 0, M - 1), i = Math.floor(f), k = f - i, g = a => a[i] + (a[i + 1] - a[i]) * k, s = g(R.s), p = pos(s);
    return { t, s, x: p.x, z: p.z, head: p.h, ky: p.ky, v: g(R.v), steer: g(R.steer), lean: g(R.lean), crank: g(R.crank), coast: R.coast[i] }; };
  R.pos = pos; R.len = SL; R.ta = TA; R.tb = TB; return R; }
// a shot's ride, made the first time it's needed
var rideOf = sh => sh.R || (sh.R = mkRide(sh.ride.pts, sh.ride.v, sh.ride));

// the bike and its rider where the ride has them at t (the game's own bike moved there and posed: the steering, the lean, the cranks and
// the legs on them, the wheels turned by the distance); the freewheel ticking as it coasts, in the sound pass
function rideAt(R, t, seen = true){ const q = R.get(t), st = T.BIKE.st;
  Object.assign(st, { x: q.x, z: q.z, head: q.head, v: 0, steer: q.steer, lean: q.lean, crank: q.crank, ky: q.ky, bump: 0 }); window.__bs = 0;
  T.BIKE.step(0, 0, 0); st.v = q.v; for (const w of HOL.wheels || []) w.rotation.z = -q.s / 0.2915;   // (stepped standing still, so nothing ahead stops it; then its speed)
  riderHead(seen);
  if (A()){ if (BK.tickT != null && q.coast && q.v > 0.6 && t > BK.tickT){ BK.tick = (BK.tick || 0) + (t - BK.tickT) * q.v * 9; while (BK.tick > 1){ BK.tick -= 1; T.sfx.tick(Math.min(1, q.v / 4)); } } BK.tickT = t; }
  return q; }
// the bell, rung at t (once, in the sound pass)
function bell(t, at){ BK.rung = BK.rung || {}; const k = BC.bar0 + ':' + at; if (A() && t >= at && t < at + 0.5 && !BK.rung[k]){ BK.rung[k] = 1; T.BIKE.bell(); } }
var fwdOf = q => V(-Math.sin(q.head), 0, -Math.cos(q.head)), rightOf = q => V(Math.cos(q.head), 0, -Math.sin(q.head));
var at3 = (q, y = 0) => V(q.x, q.ky + y, q.z);
// through my eyes: the eye where the game puts it, turned dy from straight ahead (left is +), pitched p, leaning with the bike, bobbing a
// little as I pedal
function bpov(R, t, dy = 0, p = -0.2){ const q = rideAt(R, t, false), e = T.camera.position.clone(); if (!q.coast) e.y += Math.sin(q.crank * 2) * 0.006;
  withRoll(T.BIKE.roll * 0.5); return [e, q.head + dy, p]; }
// behind on the path: back metres back along it, up high, looking at the rider (and ahead of him by ahead, at height ly)
function chase(R, t, back, up, ly = 1.0, ahead = 2){ const q = rideAt(R, t), b = R.pos(q.s - back), a = R.pos(q.s + ahead);
  return look(V(b.x, b.ky + up, b.z), V((q.x * 2 + a.x) / 3, q.ky + ly, (q.z * 2 + a.z) / 3)); }
// beside him: off metres to his right (left if less than 0), ahead metres forward, up high, looking at him at height ly
function beside(R, t, off, ahead, up, ly = 0.9){ const q = rideAt(R, t), f = fwdOf(q), r = rightOf(q);
  return look(V(q.x + r.x * off + f.x * ahead, q.ky + up, q.z + r.z * off + f.z * ahead), V(q.x, q.ky + ly, q.z)); }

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
// In the cold the fur hat instead (the game's own rule: under 0.95 or over 3.4)
var BHAIR = {};
// the sideburns: a band just in front of each ear (its front edge at x 0.0065), where the hair comes down to the middle of the ear (y -0.025)
BHAIR.sb = x => sstep_(0.005, 0.01, x) * sstep_(0.032, 0.024, x);
BHAIR.line = (x, z) => { const kF = sstep_(0.028, 0.062, x), kB = sstep_(-0.028, -0.078, x);
  const front = 0.03 + 0.0035 * Math.sin(z * 210 + 1.3) + 0.0018 * Math.sin(z * 470 + 0.4);
  return (0.0065 + (front - 0.0065) * kF) * (1 - kB) + (-0.054) * kB - 0.025 * BHAIR.sb(x); };
// the cap under the strands: a few millimetres over the skull, clear of the ears, its edge a little above the hairline all round (well
// above it, and straight, over the forehead), so the strands make the edge of the hair and the cap's never shows through them
BHAIR.sdf = (x, y, z) => { const az = Math.abs(z), L = BHAIR.line(x, z), kF = sstep_(0.03, 0.07, x);
  const th = 0.0026 + 0.001 * kF + 0.0024 * sstep_(L, L + 0.04, y);
  let d = ell_(x, y, z, -0.01, 0.014, 0, 0.094, 0.098, 0.072) - th;
  d = smax_(d, mix(L + 0.012, 0.062, kF) - y, 0.0025);              // (up from over the hairline)
  d = smax_(d, -(FACE.ear(x, y, az) - 0.0045), 0.002);             // (clear of the ears)
  return d; };
BHAIR.col = (() => { const DARK = C3_('#0c0a08'), MID = C3_('#1c1511');
  return (x, y, z) => mixc_(DARK, MID, 0.5 + 0.5 * n3_(x * 0.4, y * 0.4, z * 0.4)); })();
// where the haircut stops a hair (rag, 0 to 1, how far short of the line this one is): the fringe just over the brows, clear of the
// glasses; the temples down past the top of the ears, the sideburns to the middle of them, over them, and behind them down to the nape
// (below the edge of the hair the face has painted on it for under the hat, which would show as a line); round the sides most of them
// near the line, a few well short (the sideburns trimmed neater)
BHAIR.cut = (x, y, z, rag) => { if (x > 0.045 && Math.abs(z) < 0.055) return y < 0.007 + 0.014 * rag;
  const sb = BHAIR.sb(x), c = mix(mix(mix(-0.014, -0.006, sstep_(0.022, 0.008, x)), -0.027, sb), -0.064, sstep_(-0.022, -0.072, x));
  return y < c + mix(0.022, 0.005, sb) * rag * rag; };
// the strands: [pos, dir, out, uv, hw and phase, colour] for each point of each, two vertices to a point (either edge of its ribbon)
function hairStrands(){ const t0 = performance.now(), r = rng_(4242), C = [-0.01, 0.014, 0], R = [0.094, 0.098, 0.072], Wh = [-0.05, 0.1, 0.012], M = 12;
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
  const SP = 0.0085, roots = [], grid = new Map(), key = p => p.map(v => Math.floor(v / SP)).join();
  for (let k = 0; k < 30000 && roots.length < 900; k++){ const u = nz([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]), p = onSkull(u);
    if (p[1] < BHAIR.line(p[0], p[2]) + 0.002 || FACE.ear(p[0], p[1], Math.abs(p[2])) < 0.006) continue;
    let near = false; const c = p.map(v => Math.floor(v / SP));
    for (let i = -1; i <= 1 && !near; i++) for (let j = -1; j <= 1 && !near; j++) for (let l = -1; l <= 1 && !near; l++)
      for (const o of grid.get([c[0] + i, c[1] + j, c[2] + l].join()) || []) if (len(sub(o, p)) < SP){ near = true; break; }
    if (near) continue; roots.push(p); const kk = key(p); grid.has(kk) ? grid.get(kk).push(p) : grid.set(kk, [p]); }
  const DARK = C3_('#0e0b09'), MID = C3_('#2b2019'), TIP = C3_('#4a3829'), strands = [];
  for (const p of roots){ const n = nrm(p), dw = len(sub(p, Wh)), top = sstep_(0.02, 0.1, p[1]), rebel = r() < 0.06 + 0.1 * top, sb = BHAIR.sb(p[0]) * sstep_(0.012, -0.004, p[1]);
    // the lock's ways: how steeply out of the skull, how far turned off the comb, how much it curls a step and waves, flicks up at the
    // tip, sags under its weight, follows the comb; how high over the head it lies; how close its strands come in to it (closer round
    // the edge, the fringe and over the ears, so it ends in points); how long. The sideburns' lie flat and close, under the glasses' arms
    const o = { lift: (0.4 + 0.35 * r() + 0.8 * Math.exp(-dw / 0.022) + (rebel ? 0.5 : 0)) * (1 - 0.7 * sb), az: (r() - 0.5) * 0.7 * (1 - 0.6 * sb), curl: (r() - 0.5) * 0.16, wv: 0.1 + 0.2 * r(), wph: r() * 6.28,
      flick: !sb && r() < 0.3 + 0.2 * top ? 1 + 2.5 * r() : 0, sag: (35 + 20 * r()) * (rebel ? 0.45 : 1), pull: 25, lay: (0.0005 + 0.009 * r() * (0.3 + 0.7 * top)) * (1 - 0.8 * sb),
      clump: mix(mix(0.45 + 0.4 * r(), 0.75 + 0.2 * r(), Math.max(sstep_(0.03, 0.07, p[0]), sstep_(0.05, 0.02, p[1]))), 0.3, sb), rag: r() }, base = mixc_(DARK, MID, 0.2 + 0.5 * r()), phase = r();
    // (long over the top at the front, to come forward and down over the hairline into the fringe; short at the sides and the back, so
    // many stop short of the cut)
    const fr = sstep_(-0.01, 0.05, p[0]) * sstep_(0.02, 0.07, p[1]), sd = sstep_(0.045, 0.06, Math.abs(p[2])) * sstep_(0.06, 0.03, p[1]) * (1 - fr);
    const L = mix(mix(p[1] < 0 ? 0.036 : 0.045, 0.088, fr), 0.04, sd) * (0.7 + 0.6 * r());
    const G = grow(p, L, o), e1 = nz(tan([0, 0, 1], n)), e2 = crs(n, e1);
    strands.push({ pts: G, base, phase, lay: o.lay });
    for (let c = 0, nc = Math.round(22 + 14 * fr + 20 * sb); c < nc; c++){ const rr = 0.0055 * Math.sqrt(r()), a = r() * Math.PI * 2, stray = r() < 0.03;   // (the fringe and the sideburns thicker)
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
  for (const s of strands){ const P = s.pts, n = P.length; if (n < 2) continue; const hw = 0.0001 * (0.8 + 0.4 * r()), taper = P.cut ? 0.3 : 0.85, deep = 0.55 + 0.45 * clampV(s.lay / 0.005, 0, 1), pick = r();
    for (let i = 0; i < n; i++){ const d = nz(sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)])), t = i / (n - 1), g = nrm(P[i]);
      const c = mixc_(s.base, TIP, 0.35 * t * t).map(x => x * (0.55 + 0.45 * sstep_(0, 0.4, t)) * deep);   // (darker at the roots and down under the others)
      for (const sd of [-1, 1]){ A.pos.set(P[i], v * 3); A.dir.set([...d, 1], v * 4); A.out.set(g, v * 3); A.uv.set([sd, t], v * 2); A.hw.set([hw * (1 - taper * t), s.phase, pick], v * 3); A.col.set(c, v * 3); v++; }
      if (i < n - 1){ const a = v - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } }
  if (new URLSearchParams(location.search).has('bikelog')) console.log('HAIR', strands.length, 'strands', NP, 'points in', (performance.now() - t0).toFixed(0), 'ms');
  return { A, idx }; }
// the strands' material: the ribbons turned to the eye, at least 0.6 of a pixel wide; one thinner than that covers less of its pixel, by
// alpha to coverage, and thinner still than a quarter of it (which four samples can't show) only some of them are drawn, a quarter
// covered, as many fewer as they are thinner (aHair: its half width, its lock's phase, its pick among them). Shaded as the head's surface
// under them is, a little round across each, with the long highlight of hair (the roughness stretched along the strand), the tips
// stirring in the wind (hWind, in the head's frame: never into the head)
function hairMat(U){ const THREE = T.THREE, m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, anisotropy: 0.8, specularIntensity: 0.5, sheen: 0.3, sheenRoughness: 0.45, sheenColor: new THREE.Color('#5a4a3e') });
  m.alphaToCoverage = true;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    const vary = 'varying float vHA;\nvarying float vHS;\nvarying float vHP;\nvarying vec3 vHSide;\n';
    sh.vertexShader = 'attribute vec3 aOut;\nattribute vec3 aHair;\nuniform vec3 hCam;\nuniform float hPx;\nuniform vec3 hWind;\nuniform float hTime;\n' + vary + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `vec3 hT = normalize(tangent.xyz); float ht = uv.y, hs = uv.x;
        vec3 hWo = hWind - aOut * min(0.0, dot(hWind, aOut));
        vec3 hP = position + hWo * (0.65 + 0.35 * sin(hTime * 10.0 + aHair.y * 6.2832 + ht * 3.0)) * ht * ht;
        vec3 hS = cross(hT, normalize(hCam - hP)); float hSl = length(hS); hS = hSl > 1e-4 ? hS / hSl : normalize(cross(hT, vec3(0.0, 1.0, 0.0001)));
        vec3 objectNormal = normalize(aOut - hT * dot(aOut, hT)), objectTangent = hT;`)
      .replace('#include <begin_vertex>', `float hd = max(-(modelViewMatrix * vec4(hP, 1.0)).z, 1e-3), hw = aHair.x, hwU = max(hw, 0.3 * hPx * hd);
        vHA = hw / hwU; vHS = hs; vHP = aHair.z; vHSide = normalMatrix * hS;
        vec3 transformed = hP + hS * hs * hwU;`);
    sh.fragmentShader = vary + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (vHP > vHA * 4.0) discard;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + normalize(vHSide) * vHS * 0.35);`)   // (a little round, across the ribbon)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.a = max(vHA, 0.25);`); };
  return m; }
function hair(){ if (BK.hair) return BK.hair; const THREE = T.THREE, g = new THREE.Group();
  const cap = sdfMesh(BHAIR.sdf, BHAIR.col, [-0.13, -0.075, -0.1, 0.235, 0.215, 0.2], 0.0019, new THREE.MeshLambertMaterial({ vertexColors: true }));   // (no shine: it's hair seen down in itself)
  cap.castShadow = true; g.add(cap);
  const { A, idx } = hairStrands(), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(A.pos, 3)); geo.setAttribute('tangent', new THREE.BufferAttribute(A.dir, 4)); geo.setAttribute('aOut', new THREE.BufferAttribute(A.out, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(A.uv, 2)); geo.setAttribute('aHair', new THREE.BufferAttribute(A.hw, 3)); geo.setAttribute('color', new THREE.BufferAttribute(A.col, 3)); geo.setIndex(idx);
  const U = BK.hairU = { hCam: { value: new THREE.Vector3() }, hPx: { value: 0.001 }, hWind: { value: new THREE.Vector3() }, hTime: { value: 0 } }, px = new THREE.Vector2();
  const s = new THREE.Mesh(geo, hairMat(U)); s.frustumCulled = false; s.receiveShadow = true;
  s.onBeforeRender = (ren, sc, cam) => { s.worldToLocal(U.hCam.value.setFromMatrixPosition(cam.matrixWorld)); ren.getDrawingBufferSize(px);
    U.hPx.value = cam.isPerspectiveCamera ? 2 * Math.tan(cam.fov * Math.PI / 360) / cam.zoom / px.y : 0; U.hTime.value = performance.now() / 1000; };
  g.add(s);
  return BK.hair = g; }
// the head seen or not; the fur hat in the cold, the strand hair in every season (blown back and up a little by the ride)
function riderHead(seen){ riderSeen(seen); const F = face(), Hm = hair(); if (Hm.parent !== F) F.add(Hm);
  const cold = T.S < 0.95 || T.S > 3.4; Hm.visible = true; for (const m of F.children) if (m.material === HOL.fur) m.visible = cold;
  BK.hairU.hWind.value.set(-0.6, 0.8, 0).multiplyScalar(0.004 * Math.min(1, Math.abs(T.BIKE.st.v || 0) / 5)); }

// ---------------------------------------------------------------- spray
// Water thrown up by the tyres: through a puddle, a fan to either side off the front wheel and a tail off the back one, a splash heard; on
// a wet road a fine tail off the back; in the snow, a little powder off both. Worked out for the whole ride at once from where its wheels
// go (every sixtieth of a second, through the game's own puddles), each drop from where and when it was thrown, so any frame can be drawn
var bpuds = () => { if (BK.puds) return BK.puds; const out = [];
  for (const m of T.puddles.children){ const P = m.geometry.attributes.position, Ap = m.geometry.attributes.aPud; let i = 0;
    while (i < P.count){ const sd = Ap.getZ(i); let j = i; while (j < P.count && Ap.getZ(j) === sd) j++; const N1 = Math.round(Math.sqrt(j - i)), N = N1 - 1;
      if (N1 * N1 === j - i){ const c = i + (N / 2) * N1 + N / 2, ex = i + (N / 2) * N1 + N, ez = i + N * N1 + N / 2, cx = P.getX(c), cz = P.getZ(c);
        out.push({ x: cx, z: cz, y: P.getY(c), ax: (P.getX(ex) - cx) / 1.3, az: (P.getZ(ex) - cz) / 1.3, bx: (P.getX(ez) - cx) / 1.3, bz: (P.getZ(ez) - cz) / 1.3 }); }
      i = j; } }
  return BK.puds = out; };
var inPud = (x, z) => { for (const p of bpuds()){ const dx = x - p.x, dz = z - p.z; if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue;
  const a2 = p.ax * p.ax + p.az * p.az, b2 = p.bx * p.bx + p.bz * p.bz, u = (dx * p.ax + dz * p.az) / a2, v = (dx * p.bx + dz * p.bz) / b2; if (u * u + v * v < 0.8) return p; } return null; };
function sprayOf(R){ if (R.spray) return R.spray; const ev = [], sp = T.SP(T.S), wet = T.W.wet > 0.5 && sp.snow < 0.3, snowy = sp.snow > 0.5, inside = new Map();
  for (let t = Math.max(R.ta, -3); t < Math.min(R.tb, 12); t += 1 / 60){ const q = R.get(t); if (q.v < 1) continue; const f = fwdOf(q);
    for (const [w, d] of [['f', 0.52], ['r', -0.47]]){ const x = q.x + f.x * d, z = q.z + f.z * d, p = wet ? inPud(x, z) : null, seed = Math.round(t * 600) * 7 + (w === 'f' ? 1 : 2);
      if (p){ const first = inside.get(w) !== p; inside.set(w, p); ev.push({ t, x, z, fx: f.x, fz: f.z, v: q.v, k: w === 'f' ? 'fan' : 'tail', n: w === 'f' ? 22 : 15, seed, first: first && w === 'f' }); }
      else { inside.set(w, null); if (wet && w === 'r') ev.push({ t, x, z, fx: f.x, fz: f.z, v: q.v, k: 'mist', n: 4, seed }); else if (snowy) ev.push({ t, x, z, fx: f.x, fz: f.z, v: q.v, k: 'snow', n: 2, seed }); } } }
  return R.spray = ev; }
function sprayPts(){ if (BK.spray) return BK.spray; const THREE = T.THREE, mk = (col, size, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 3000), 3)); g.setDrawRange(0, 0);
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color: col, size, map: T.dotTex, transparent: true, opacity: op, depthWrite: false, sizeAttenuation: true })); p.frustumCulled = false; p.renderOrder = 4; T.scene.add(p); return p; };
  return BK.spray = { water: mk('#dfe7ec', 0.055, 0.8), snow: mk('#ffffff', 0.05, 0.85) }; }
var brnd = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
function spray(R, t){ const SP_ = sprayPts(), W = SP_.water.geometry.attributes.position, Sn = SP_.snow.geometry.attributes.position; let nw = 0, ns = 0;
  const lit = 0.25 + 0.75 * T.env.day; SP_.water.material.color.set('#dfe7ec').multiplyScalar(lit); SP_.snow.material.color.set('#ffffff').multiplyScalar(0.35 + 0.65 * T.env.day);
  for (const e of sprayOf(R)){ const tau = t - e.t; if (tau < 0 || tau > 0.9) continue;
    if (A() && e.first && !BK.splash?.[e.seed]){ (BK.splash = BK.splash || {})[e.seed] = 1; splashSound(e.v); }
    const r = brnd(e.seed + 1), px = -e.fz, pz = e.fx, snow = e.k === 'snow';
    for (let i = 0; i < e.n; i++){ const a = r(), b = r(), c = r(), d = r(); let vx, vy, vz, x0 = e.x, z0 = e.z, y0 = 0.03, life;
      if (e.k === 'fan'){ const sd = i % 2 ? 1 : -1, lat = (0.7 + 1.6 * a) * Math.min(1.5, e.v / 4), fw = e.v * (0.15 + 0.3 * b); vx = px * sd * lat + e.fx * fw; vz = pz * sd * lat + e.fz * fw; vy = 0.7 + 1.5 * c; life = 0.75; }
      else if (e.k === 'tail'){ const bk = e.v * (0.15 + 0.3 * a); vx = -e.fx * bk + px * (b - 0.5) * 0.7; vz = -e.fz * bk + pz * (b - 0.5) * 0.7; vy = 1.1 + 1.6 * c; y0 = 0.25; x0 -= e.fx * 0.22; z0 -= e.fz * 0.22; life = 0.85; }
      else if (e.k === 'mist'){ const bk = e.v * (0.08 + 0.15 * a); vx = -e.fx * bk + px * (b - 0.5) * 0.4; vz = -e.fz * bk + pz * (b - 0.5) * 0.4; vy = 0.5 + 0.9 * c; y0 = 0.3; x0 -= e.fx * 0.24; z0 -= e.fz * 0.24; life = 0.45; }
      else { const bk = e.v * (0.05 + 0.1 * a); vx = -e.fx * bk + px * (b - 0.5) * 0.8; vz = -e.fz * bk + pz * (b - 0.5) * 0.8; vy = 0.25 + 0.5 * c; life = 0.55; }
      if (e.k === 'snow' || e.k === 'mist'){ x0 += (r() - 0.5) * 0.16; z0 += (r() - 0.5) * 0.16; }   // (spread, so a trail of it isn't a dotted line)
      if (tau > life * (0.7 + 0.3 * d)) continue; const g = snow ? 2.5 : 9.8, y = y0 + vy * tau - 0.5 * g * tau * tau; if (y < 0.005) continue;
      const k = snow ? Math.exp(-tau * 1.5) : 1, X = x0 + vx * tau * k, Z = z0 + vz * tau * k;
      if (snow){ if (ns < 3000) Sn.setXYZ(ns++, X, y + T.kerbY(X, Z), Z); } else if (nw < 3000) W.setXYZ(nw++, X, y + T.kerbY(X, Z), Z); } }
  SP_.water.geometry.setDrawRange(0, nw); SP_.snow.geometry.setDrawRange(0, ns); W.needsUpdate = true; Sn.needsUpdate = true; }
function sprayOff(){ if (!BK.spray) return; BK.spray.water.geometry.setDrawRange(0, 0); BK.spray.snow.geometry.setDrawRange(0, 0); }
// a splash, made on the game's own sound (its context, which the sound pass records): a slap of water and the drops falling after it
function splashSound(v){ const c = window.__tapNode && window.__tapNode.context; if (!c) return; const t = c.currentTime, k = Math.min(1.3, v / 4);
  if (!BK.noise){ const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; BK.noise = b; }
  const hit = (t0, type, f, q, v, tau, len) => { const s = c.createBufferSource(), bf = c.createBiquadFilter(), g = c.createGain(); s.buffer = BK.noise; bf.type = type; bf.frequency.value = f; bf.Q.value = q;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.006); g.gain.setTargetAtTime(0, t0 + 0.006, tau); s.connect(bf); bf.connect(g); g.connect(c.destination); s.start(t0, Math.random() * 0.5); s.stop(t0 + len); };
  hit(t, 'bandpass', 700, 0.8, 0.22 * k, 0.09, 0.5); hit(t + 0.01, 'highpass', 2500, 0.5, 0.07 * k, 0.16, 0.7);
  for (let i = 0; i < 7; i++) hit(t + 0.12 + Math.random() * 0.45, 'bandpass', 1800 + Math.random() * 2600, 4, 0.03 * k, 0.02, 0.1); }

// ---------------------------------------------------------------- the season running on through a shot (the sound pass holds it)
function bseason(u, s0, s1, sHold){ T.S = A() ? sHold : (s0 + (s1 - s0) * u) % 4; T.sTarget = null; }

// ---------------------------------------------------------------- the shots
var MAY = 1.62, JUL = 2.36, OCT = 3.38, JAN = 0.35;
// round the chestnut on the trodden ring: west to east along its south side, past the bench, and up its east side (or the other way)
var RING_WE = [[6.6, -140.6], [5.9, -137], [6.9, -133.6], [9.2, -131.6], [12.4, -131.3], [15.6, -132.6], [17.6, -136.2], [18.6, -140.5]], RING_EW = RING_WE.slice().reverse();
var TREEC = () => V(11.5, 5.2, -137);   // (the crown, to look up into)
var BSHOTS = [
  // INTRO (bars 0-1). A May morning: my Orlyonok against the wall to the right of our door; low, the whole of it, coming round from its
  // back wheel to square on, the name on its down tube. The title
  { name: 'b-door', setup(){ world({ S: MAY, tod: 0.45, fov: 34 }); onBike(false); },
    cam: u => { const e = ease(u); return look(vmix(V(10.1, 0.66, -147.45), V(10.95, 0.58, -147.35), e), vmix(V(10.9, 0.55, -149.66), V(10.98, 0.57, -149.66), e)); } },
  // SPRING (bars 2-9). Through my eyes: off from the door, the yard ahead, the chestnut in flower to the left. The game's own words for it
  { name: 'b-off', setup(){ world({ S: MAY, tod: 0.45, fov: 70 }); near(0.04); onBike(true); },
    ride: { pts: [[10.6, -148.3], [10.3, -146.2], [9.2, -143.9], [7.4, -141.8], [5.9, -139.4], [5.2, -136.6], [5.4, -133.8], [6.2, -131.4]], v: [[-1, 0], [0.1, 0.3], [2.5, 3.4], [4.5, 4.0]] },
    cam(u){ const t = bt(u), k = bsm(bclamp((t - 1.0) / 2.8, 0, 1)); return bpov(rideOf(this), t, 0.75 * k, mix(-0.32, 0.22, k)); } },
  // round the chestnut under its candles, the bell rung
  { name: 'b-candles', setup(){ world({ S: MAY, tod: 0.46, fov: 50 }); onBike(true); },
    ride: { pts: RING_WE, v: 4.2, at: [0.4, 2] },
    cam(u){ const t = bt(u), q = rideAt(rideOf(this), t); bell(t, 2.0); const e = ease(u);
      return look(V(mix(16.5, 16.1, e), mix(0.85, 0.95, e), mix(-127.3, -127.8, e)), vmix(at3(q, 1.2), TREEC(), 0.5)); } },
  // down the lane by the old ladies' gardens, the lilac out over their fence: from in front, a long lens
  { name: 'b-lilac', setup(){ world({ S: MAY, tod: 0.42, fov: 24 }); onBike(true); },
    ride: { pts: [[-7.9, -130], [-8.2, -124], [-8.45, -116], [-8.5, -106], [-8.4, -94], [-8.3, -84]], v: 4.4, at: [0, 1] },
    cam(u){ const t = bt(u), q = rideAt(rideOf(this), t); bell(t, 3.0); return look(V(-7.1, 1.05, q.z + mix(15, 8, ease(u))), V(q.x + 0.3, 1.05, q.z)); } },
  // through the gateway in the Stabu houses and out into the street, round to the left: behind him
  { name: 'b-gate', setup(){ world({ S: MAY, tod: 0.43, fov: 52 }); onBike(true); },
    ride: { pts: [[-8.4, -74], [-8.15, -62], [-7.95, -52], [-7.6, -45], [-6.4, -40.6], [-3.6, -37.6], [0.5, -36.4], [6, -36.1], [14, -36.1]], v: 4.6, at: [0, 1] },
    cam(u){ const t = bt(u); return chase(rideOf(this), t, 3.4, 1.35, 1.1, 2.5); } },
  // SUMMER (bars 10-23). A July morning: up the street past the Great Choral Synagogue, its front in the sun: alongside
  { name: 'b-syn', setup(){ world({ S: JUL, tod: 0.36, fov: 50 }); onBike(true); },
    ride: { pts: [[31.2, 196], [31.2, 182], [31.2, 168], [31.2, 154], [31.4, 140]], v: 4.6, at: [0, 1] },
    cam(u){ const t = bt(u), q = rideAt(rideOf(this), t); return look(V(38, 1.2, q.z - 1.5), V(q.x - 1.2, mix(2.4, 3.4, ease(u)), q.z)); } },
  // noon on Stabu iela, fast: alongside, our side's houses in the sun behind him
  { name: 'b-stabu', setup(){ world({ S: JUL, tod: 0.55, fov: 40 }); onBike(true); },
    ride: { pts: [[60, -39.3], [40, -39.3], [20, -39.3], [0, -39.3], [-20, -39.3]], v: 5.6, at: [0, 1] },
    cam(u){ const t = bt(u), q = rideAt(rideOf(this), t); return look(V(q.x - 2.4, 0.95, -33.4), V(q.x - 0.3, 1.05, q.z)); } },
  // through my eyes, looking up at the houses going by
  { name: 'b-look', setup(){ world({ S: JUL, tod: 0.56, fov: 70 }); near(0.04); onBike(true); },
    ride: { pts: [[30, -36.6], [45, -36.6], [60, -36.6], [75, -36.6]], v: 5.4, at: [0, 0] },
    cam(u){ const t = bt(u); return bpov(rideOf(this), t, mix(0.75, 1.0, ease(u)), mix(0.28, 0.38, ease(u))); } },
  // from straight above, leaning round the corner
  { name: 'b-cross', setup(){ world({ S: JUL, tod: 0.57, fov: 46 }); onBike(true); },
    ride: { pts: [[12, -37.2], [22, -37], [28.5, -35.2], [31.6, -30.5], [32.3, -22], [32.4, -12]], v: 4.8, at: [0, 1] },
    cam(u){ const t = bt(u), q = rideAt(rideOf(this), t); return [V(mix(q.x, 29, 0.45), 10.5, mix(q.z, -34, 0.45)), mix(0.3, -0.2, u), -Math.PI / 2 + 0.002]; } },
  // a summer shower: down the lane through its puddles, low beside it
  { name: 'b-shower', warm: 120, setup(){ world({ S: 2.3, tod: 0.6, fov: 36, weather: 'rain' }); onBike(true); },
    ride: { pts: [[-8.1, -131], [-8.06, -125], [-8.06, -120.9], [-8.1, -117.8], [-8.38, -112.35], [-8.4, -104], [-8.3, -96]], v: 4.8, at: [0, 1] },
    cam(u){ const t = bt(u), R = rideOf(this), q = rideAt(R, t); spray(R, t); return look(V(-6.55, 0.75, -109.2), V(q.x, 0.65, q.z)); } },
  // the end of the summer, the evening sun low down Stabu iela: alongside him in it
  { name: 'b-sunset', setup(){ world({ S: 2.9, tod: 0.8, fov: 46 }); onBike(true); },
    ride: { pts: [[-60, -36.6], [-40, -36.6], [-20, -36.6], [0, -36.6], [20, -36.6]], v: 4.6, at: [0, 2] },
    cam(u){ const t = bt(u), q = rideAt(rideOf(this), t); return look(V(q.x + mix(2.6, 0.8, ease(u)), 1.0, -32.6), V(q.x - 1, 1.6, q.z)); } },
  // a summer night in the yard, the sky still light over the house: coasting round the chestnut, the freewheel ticking
  { name: 'b-flies', setup(){ world({ S: 2.3, tod: 0.955, fov: 50, cloud: 0.1 }); onBike(true); },
    ride: { pts: RING_EW, v: [[-1, 3.0], [4, 2.5]], at: [0.6, 2], coast: true },
    cam(u){ const t = bt(u), q = rideAt(rideOf(this), t); return look(V(16.4, 0.9, -127.6), vmix(at3(q, 1.1), V(11, 3.5, -139), 0.55)); } },
  // the white night, one in the morning: along Ģertrūdes iela from St. Gertrude's, the lamps lit, its tower behind him
  { name: 'b-white', setup(){ world({ S: JUL, tod: 0.03, fov: 46 }); onBike(true); },
    ride: { pts: [[-140, -219.6], [-125, -219.6], [-110, -219.6], [-95, -219.6]], v: 4.2, at: [0, 1] },
    cam(u){ const t = bt(u), q = rideAt(rideOf(this), t); return look(V(q.x + mix(6.5, 5, ease(u)), 0.75, -217.3), V(q.x - 2, 3.2, q.z - 0.4)); } },
  // AUTUMN (bars 24-31). October, the chestnut gold, its leaves coming down: low beside him, the crown over him
  { name: 'b-gold', warm: 150, setup(){ world({ S: OCT, tod: 0.47, fov: 54 }); onBike(true); },
    ride: { pts: [[14.6, -142.0], [12.4, -142.4], [8.8, -141.8], [6.2, -139.4], [5.6, -136], [6.2, -132.8]], v: 3.8, at: [-0.4, 0] },
    cam(u){ const t = bt(u); return beside(rideOf(this), t, -1.7, 0.6, 0.38, 1.25); } },
  // rain on the cobbles of Ģertrūdes iela, the spray off the back wheel, through a puddle: behind him, low, St. Gertrude's ahead
  { name: 'b-rain', warm: 120, setup(){ world({ S: 3.4, tod: 0.5, fov: 46, weather: 'rain' }); onBike(true); },
    ride: { pts: [[-96, -214.2], [-107, -214.0], [-118.4, -213.88], [-128, -214.1], [-138, -214.6]], v: 4.6, at: [0, 1] },
    cam(u){ const t = bt(u), R = rideOf(this); const c = chase(R, t, 3.6, 0.8, 0.9, 6); spray(R, t); return c; } },
  // dusk, the lamps coming on down the street, the windows lit: coming at us, the bell
  { name: 'b-dusk', setup(){ world({ S: 3.42, tod: 0.745, fov: 22, weather: 'cloudy' }); onBike(true); },
    ride: { pts: [[37, 70], [37, 55], [37, 40], [37, 25], [37, 10]], v: 4.6, at: [0, 1] },
    cam(u){ const t = bt(u), q = rideAt(rideOf(this), t); bell(t, 1.5); return look(V(36.2, 1.15, q.z - mix(17, 11, ease(u))), V(q.x, 1.0, q.z)); } },
  // the edge of the five blocks: away down the street to the last corner, slowing, round, and back. The game's line
  { name: 'b-limit', setup(){ world({ S: 3.44, tod: 0.62, fov: 34, weather: 'cloudy' }); onBike(true); },
    ride: { pts: [[37, 232], [37, 244], [37.6, 250.5], [38.2, 254.6], [36.2, 258.2], [33, 257.4], [32, 253], [32, 245], [32, 235]], v: [[-1, 4.4], [0.8, 4.2], [1.8, 3.0], [3.6, 3.0], [4.6, 4.0]], at: [0, 1] },
    cam(u){ const t = bt(u), q = rideAt(rideOf(this), t); return look(V(34.6, 1.5, mix(235.5, 237, ease(u))), vmix(at3(q, 1.2), V(35.4, 1.4, 262), 0.4)); } },
  // WINTER (bars 32-39). January, snowing: round the chestnut as in May, snow on every branch
  { name: 'b-snow', warm: 120, setup(){ world({ S: JAN, tod: 0.46, fov: 50, weather: 'rain' }); onBike(true); },
    ride: { pts: RING_WE, v: 3.3, at: [0.4, 2] },
    cam(u){ const t = bt(u), R = rideOf(this), q = rideAt(R, t); spray(R, t); const e = ease(u);
      return look(V(mix(16.5, 16.1, e), mix(0.85, 0.95, e), mix(-127.3, -127.8, e)), vmix(at3(q, 1.2), TREEC(), 0.45)); } },
  // through my eyes, down the lane towards Stabu iela in the snow, weaving from side to side of it: a turn to every two beats, the bars
  // turning under my hands, leaning into each; my eyes held more on the lane ahead than the bike's swing
  { name: 'b-snowpov', warm: 120, setup(){ world({ S: JAN, tod: 0.5, fov: 70, weather: 'rain' }); near(0.04); onBike(true); },
    ride: { pts: (() => { const P = []; for (let z = -128; z <= -92; z += 0.5) P.push([-8.4 + 0.6 * Math.sin((z + 128) / 8 * 2 * Math.PI), z]); return P; })(), v: 4.0, at: [0, 0] },
    cam(u){ const t = bt(u), R = rideOf(this), dh = Math.PI - R.get(t).head; return bpov(R, t, Math.atan2(Math.sin(dh), Math.cos(dh)) * 0.45, -0.37); } },
  // a clear frosty day: round St. Gertrude's on the ring of Baznīcas iela, the snow on its roofs, the sky blue: alongside, looking up at it
  { name: 'b-church', setup(){ world({ S: 0.42, tod: 0.5, fov: 52, cloud: 0.08 }); onBike(true); },
    ride: { pts: (() => { const P = []; for (let k = 0; k <= 12; k++){ const a = 2.25 - k * 0.11; P.push([-172 + Math.cos(a) * 34, -217 + Math.sin(a) * 23.5]); } return P; })(), v: 4.2, at: [0, 3] },
    cam(u){ const t = bt(u), R = rideOf(this), q = rideAt(R, t); spray(R, t); const f = fwdOf(q), r = rightOf(q), e = ease(u);
      return look(V(q.x + f.x * mix(2.6, 1.2, e) + r.x * 6.3, 0.9, q.z + f.z * mix(2.6, 1.2, e) + r.z * 6.3), V(q.x - r.x * 4, mix(3.0, 3.8, e), q.z - r.z * 4)); } },
  // night, snowing, under the street lamps on Stabu
  { name: 'b-night', warm: 120, setup(){ world({ S: 0.45, tod: 0.955, fov: 30, weather: 'rain' }); onBike(true); },
    ride: { pts: [[40, -36.2], [25, -36.2], [10, -36.2], [-5, -36.2], [-20, -36.2]], v: 4.2, at: [0, 1] },
    cam(u){ const t = bt(u), R = rideOf(this), q = rideAt(R, t); spray(R, t); return look(V(q.x - mix(15, 10, ease(u)), 1.2, -37.2), V(q.x, 1.1, q.z)); } },
  // THE YEAR (bars 40-43). Round the chestnut, the seasons going round with me, spring to spring: from over the yard
  { name: 'b-year', setup(){ world({ S: 1.15, tod: 0.55, fov: 50 }); onBike(true); this.cleared = false; },
    ride: { pts: (() => { const P = []; for (let k = 0; k <= 30; k++){ const a = Math.PI * 0.75 - k / 12 * Math.PI * 2; P.push([12 + Math.cos(a) * 5.3, -137 - Math.sin(a) * 5.3]); } return P; })(), v: 4.4, at: [0, 0], coastK: 0.3 },
    cam(u){ const t = bt(u); bseason(bclamp(t / 8, 0, 1), 1.15, 5.1, 2.3);
      if (!this.cleared && T.S > 0.3 && T.S < 0.9){ this.cleared = true; for (const L of T.FLs) L.on = false; for (const n of T.NUTs){ n.on = false; n.h = 0; } }   // (the last leaves down by the new year)
      rideAt(rideOf(this), t); const e = ease(u); return look(V(mix(4, 5.5, e), mix(5.6, 6.3, e), mix(-126, -125, e)), V(12, 2.8, -137.5)); } },
  // HOME (bars 44-47). A May evening again: my bike against the chestnut, where I leaned it. The game's line; the end card
  // Close on it first, square to its side, the whole bike filling the frame on a long lens; then out from the trunk past it, and up, the
  // lens widening, to the whole tree
  { name: 'b-home', setup(){ world({ S: 1.68, tod: 0.86, fov: 70 }); parkAt(10.0, -136.4, Math.PI);
      const R = T.BIKE.root, B = visBox(R).getCenter(V(0, 0, 0)), c = V(12, 0, -137), d = V(R.position.x - c.x, 0, R.position.z - c.z).normalize(), a = V(1, 0, 0).transformDirection(R.matrixWorld).setY(0).normalize();
      let n = V(-a.z, 0, a.x); if (n.dot(d) < 0) n.negate(); Object.assign(this, { B, c, d, n, fov: T.camera.fov }); },   // (its middle; out from the trunk; square out from its side; the lens it ends on)
    cam(u){ const e = ease(u), { B, c, d, n } = this, r = V(-d.z, 0, d.x);
      T.camera.fov = this.fov * mix(0.5, 1, e); T.camera.updateProjectionMatrix();
      const near_ = V(B.x, 0.6, B.z).addScaledVector(n, 1.75), far_ = c.clone().addScaledVector(d, 11.5).addScaledVector(r, 3.2).setY(3.4);
      return look(vmix(near_, far_, e), vmix(V(B.x, 0.47, B.z), V(12, 4.8, -137), bsm(bclamp((e - 0.1) / 0.9, 0, 1)))); } },   // (up to the tree only as it backs off, the bike kept in)
];
// the bike leaned where the game would lean it from (x, z), heading h: on it there, then the game's own "park it here" (against the
// chestnut, fitted to its trunk and roots), at once
function parkAt(x, z, h){ const cam = T.camera, fov = cam.fov, nr = cam.near; onBike(true); const st = T.BIKE.st; Object.assign(st, { x, z, head: h, v: 0, steer: 0, lean: 0 }); window.__bs = 0; T.BIKE.step(0, 0, 0);
  const f = T.fadeThen; T.fadeThen = fn => fn(); T.BIKE.parkHere(); T.fadeThen = f; T.mode = 'free'; riderHead(false); T.BIKE.root.updateMatrixWorld(true);
  cam.fov = fov; cam.near = nr; cam.updateProjectionMatrix(); }   // (the shot's own lens: getting off puts back the one from when I last got on)
// the box round what of o is seen (not its hidden parts: the rider's, when it stands on its own)
function visBox(o){ const THREE = T.THREE, b = new THREE.Box3(), g = new THREE.Box3(); o.updateMatrixWorld(true);
  o.traverseVisible(m => { if (!m.isMesh || !m.geometry) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(g.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); }); return b; }
SHOTS = SHOTS.concat(BSHOTS);
window.SHOT_BEGIN = async (i, s) => { if (s) BC = s; const sh = SHOTS[i];
  if (!BK.warm){ BK.warm = 1; face(); hair(); onBike(true); for (const S of [0.3, 2.3, 1.6]){ T.S = S; T.BIKE.update(); } onBike(false); }   // (the head, the hair, the hands, the jacket and the shirt made before the first shot: the sound pass keeps time)
  BK.tickT = null; await sh.setup(); window.__camLock = sh.cam ? () => sh.cam(U.u, U.f) : null; };
window.SHOT_END = () => { T.keys.clear(); T.mode = 'free'; near(0.1); sprayOff(); };
