// "Happy Hanukkah!" (make_hanukkah.py): eight nights of Hanukkah in our window, one candle more each night, and the yard cat one step
// nearer the light each night, until on the eighth it is inside. Run after shots.js, holiday-shots.js and cat-shots.js, whose helpers it
// uses (world, look, V, vmix, ease, mix, near; CUR, xmasTrees, sdfMesh, ell_, cap_, smin_, smax_; catStart, catPlan, catAt, follow, catLooks).
// The cut is counted in bars of its music (hanukkah-music.mjs: Maoz Tzur and Oy Chanukah at 144 a minute, so a bar is 5/3 s, 50 frames
// at 30 fps), and each shot knows where it falls in it (CUR, from its plan entry). The cat is the one modelled in index.html, or with
// --new-cat the model bought on Fab (T.cat.model; hnNew): its eyes, its look, its paw at the dreidel and its tongue each have a way of
// their own for it, and on the eighth night it sits where the game sits it (hnSill).
var HN = window.HN || (window.HN = {}); HN.LK = HN.LK || 0.0055;   // (LK: the light of one candle)
var HNB = 240 / 144;                                         // a bar, in seconds
var hnT = u => u * CUR.dur - (CUR.lead || 0);                // seconds since the shot's own bar
var hnC = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), hnS = (a, b, x) => { const t = hnC((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ============================================================ the menorah ============================================================
   Our Hanukkah lamp, as the old brass ones cast and turned in Warsaw and Lemberg in the last century came down in families like ours:
   the candelabrum kind, the Temple's menorah of the Arch of Titus with a ninth light, and its ornament after the Temple's own as Exodus
   gives it (25:31-36): "three cups made like almond blossoms in one branch, a knop and a flower", and "a knop under two branches of
   the same". All in millimetres, the whole scaled to metres at the end.
   - It stands 33 cm to the shamash's rim and 33 cm across the outer cups: eight branches, four each side, in one plane, each a quarter
     of an ellipse (3/4 as tall as it is wide) from a knop on the stem out and up to a short riser, so the eight cups stand in a row at
     one height, 37 mm apart (as the law has them: in a row, at one height, the flames not running together). The ninth light, the
     shamash that lights the rest, stands higher on the stem's top, apart from them.
   - The stem is turned: a vase over the foot, rings, then a knop at each pair of branches, smaller as they go up, rings over and under
     each; and, between the two inner branches, a Magen David of two interlaced triangles of flat bar, each over and under the other.
   - The foot: a round base, a bead at its edge, a shelf, and a dome of gadroons (24 lobes) up to a collar, standing on three cast
     lion's paws.
   - Each branch carries its knops and flowers along it (one on the two inner pairs, two on the outer), and ends in a cup: a knop, a
     ring, and a calyx opening in five petals like an almond blossom, the candle's socket in its middle; the shamash's the same, larger.
   - The brass is old: polished bright where it stands out, gone brown-black in every hollow (between the gadroons, inside the cups,
     where the knops meet the stem), as old brass is that is cleaned with a rag before the holiday and never into the corners.
   ===================================================================================================================================== */
var HN_S = 37, HN_YC = 246, HN_RY = 0.75, HN_YR = 258;     // the branches' spacing, the height of the ellipses' centres, their height to width, the risers' tops
var HN_JY = k => HN_YC - HN_RY * k * HN_S;                 // where branch k (1-4, from the middle out) leaves the stem
var HN_CUP = { h: 26.4, sock: 13, rim: 15.3 }, HN_SHAM = { y: 296, k: 1.16 };   // the cups (their height, the socket's floor, the rim), the shamash's (its foot, its size)

// a lathe of its own (so the radius can be fluted, petalled, and the vertices shaded): P is the profile [r, y] from the bottom up,
// sampled already; n round; mod(i, a, r, y) -> [radius factor, height offset]; shade(i, a, k) -> the patina, 0 black to 1 bright
function hnLathe(P, n, mod, shade){ const THREE = T.THREE, m = P.length, pos = [], col = [], idx = [], K = hnCavity(P);
  for (let i = 0; i < m; i++){ const [r, y] = P[i];
    for (let j = 0; j < n; j++){ const a = j / n * Math.PI * 2, q = mod ? mod(i, a, r, y) : null, kr = q ? q[0] : 1, dy = q ? q[1] : 0;
      pos.push(Math.cos(a) * r * kr, y + dy, Math.sin(a) * r * kr); const k = shade ? shade(i, a, K[i]) : K[i]; col.push(k, k, k); } }
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++){ const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g; }
// the patina along a profile: how far each point stands out (convex, polished) or in (a groove, a neck between two swellings: dark)
function hnCavity(P){ const m = P.length, turn = new Float32Array(m), out = [];
  for (let i = 1; i < m - 1; i++){ const a = P[i - 1], b = P[i], c = P[i + 1], d1 = [b[0] - a[0], b[1] - a[1]], d2 = [c[0] - b[0], c[1] - b[1]], l = Math.hypot(...d1) * Math.hypot(...d2) || 1;
    turn[i] = (d1[0] * d2[1] - d1[1] * d2[0]) / l; }
  for (let i = 0; i < m; i++){ let s = 0, w = 0, rMax = P[i][0];   // (the turning, blurred over 2.5 mm of the profile; the widest within 6 mm above and below)
    for (let j = Math.max(0, i - 40); j < Math.min(m, i + 40); j++){ const dd = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]); if (dd < 2.5){ const ww = 1 - dd / 2.5; s += turn[j] * ww; w += ww; } if (Math.abs(P[j][1] - P[i][1]) < 6) rMax = Math.max(rMax, P[j][0]); }
    const tn = w ? s / w : 0, neck = hnC((rMax - P[i][0]) / 7);
    out.push(hnC(0.86 + 1.6 * tn - 0.75 * neck, 0.18, 1.08)); }
  return out; }
// a profile drawn as a lathe drawing is: key points [r, y, corner?], a smooth curve through them (centripetal Catmull-Rom), kept sharp at
// the corners, sampled every `step` mm
function hnProfile(keys, step = 0.35){ const out = [], n = keys.length, P = k => keys[Math.max(0, Math.min(n - 1, k))];
  for (let i = 0; i < n - 1; i++){ const p1 = keys[i], p2 = keys[i + 1], p0 = p1[2] ? p1 : P(i - 1), p3 = p2[2] ? p2 : P(i + 2);
    const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), N = Math.max(1, Math.ceil(L / step));
    for (let s = 0; s < N; s++){ const t = s / N, t2 = t * t, t3 = t2 * t;   // (uniform Catmull-Rom; the keys are close enough together for it)
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([Math.max(0, f(p0[0], p1[0], p2[0], p3[0])), f(p0[1], p1[1], p2[1], p3[1])]); } }
  out.push([keys[n - 1][0], keys[n - 1][1]]); return out; }
// a tube swept along a path (points every ~0.4 mm) with its radius along it, rad(s) (s the length so far); its frames carried along it
// without twisting; shade(s) the patina
function hnSweep(path, rad, n, shade){ const THREE = T.THREE, pos = [], col = [], idx = [], m = path.length, V3 = THREE.Vector3;
  const tan = path.map((p, i) => path[Math.min(m - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize());
  let nrm = new V3(0, 0, 1).cross(tan[0]).normalize(); if (nrm.lengthSq() < 0.5) nrm = new V3(1, 0, 0); let s = 0;
  for (let i = 0; i < m; i++){ if (i){ s += path[i].distanceTo(path[i - 1]); const ax = tan[i - 1].clone().cross(tan[i]), sn = ax.length(); if (sn > 1e-6) nrm.applyAxisAngle(ax.normalize(), Math.asin(Math.min(1, sn))); }
    const bin = tan[i].clone().cross(nrm).normalize(), r = rad(s), k = shade ? shade(s) : 1;
    for (let j = 0; j < n; j++){ const a = j / n * Math.PI * 2, d = nrm.clone().multiplyScalar(Math.cos(a)).addScaledVector(bin, Math.sin(a));
      pos.push(path[i].x + d.x * r, path[i].y + d.y * r, path[i].z + d.z * r); col.push(k, k, k); } }
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++){ const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g; }
// smooth bumps for a radius along a length: an ellipsoid's (a knop, a bead) and a flower's (a calyx flaring out along it to a lip)
// the baluster over the foot: a pear, fullest a third of the way up, drawn in to a neck with a ring under it
var hnBaluster = y => { if (y < 70 || y > 116) return 0; const t = (y - 70) / 46; return 9.5 + 12.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 1.15) * (1 - 0.35 * t) + 3.2 * Math.exp(-(((y - 112.5) / 1.3) ** 2)); };
var hnKnop = (x, x0, half, R) => { const q = (x - x0) / half; return Math.abs(q) < 1 ? R * Math.sqrt(1 - q * q) : 0; };
var hnFlower = (x, x0, len, R, r0) => { const q = (x - x0) / len; return q < 0 || q > 1.06 ? 0 : q > 1 ? R * (1 - (q - 1) / 0.06) * 0.97 : r0 + (R - r0) * Math.pow(q, 2.2); };

// the brass: old brass in a dark room, and what it gives back of it (the room at night, warm and dark; the window's dim blue; the row of
// flames along it)
function hnBrass(){ if (HN.brass) return HN.brass; const THREE = T.THREE, c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#16100c'); gr.addColorStop(0.35, '#2a1c12'); gr.addColorStop(0.48, '#5a3a1e'); gr.addColorStop(0.53, '#3a2414'); gr.addColorStop(0.6, '#1c120a'); gr.addColorStop(1, '#0a0604');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = '#121a26'; g.fillRect(400, 130, 230, 120); g.fillStyle = '#0a0e16'; g.fillRect(512, 130, 6, 120); g.fillRect(400, 188, 230, 5);   // (the window behind it, the night in it)
  for (let k = 0; k < 9; k++){ const x = 300 + k * 52 + (k > 4 ? 40 : 0), y = 238 - (k === 4 ? 30 : 0), rg = g.createRadialGradient(x, y, 0, x, y, 46); rg.addColorStop(0, 'rgba(255,226,170,.9)'); rg.addColorStop(0.25, 'rgba(255,196,120,.35)'); rg.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = rg; g.fillRect(x - 46, y - 46, 92, 92); }
  const rg = g.createRadialGradient(512, 250, 0, 512, 250, 380); rg.addColorStop(0, 'rgba(255,200,130,.26)'); rg.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = rg; g.fillRect(0, 0, 1024, 512);
  const env = new THREE.CanvasTexture(c); env.mapping = THREE.EquirectangularReflectionMapping; env.colorSpace = THREE.SRGBColorSpace;
  return HN.brass = new THREE.MeshStandardMaterial({ color: '#eed390', metalness: 1, roughness: 0.27, vertexColors: true, envMap: env, envMapIntensity: 2.3 }); }
// the patina as a colour: the vertex shade k (0-1.08) between the brown-black of the hollows and the polished metal
function hnPatina(g){ const c = g.attributes.color, TARN = [0.16, 0.11, 0.06], W = [1, 0.97, 0.92];
  for (let i = 0; i < c.count; i++){ const f = Math.pow(hnC(c.getX(i), 0, 1.08), 1.4); c.setXYZ(i, TARN[0] + (W[0] - TARN[0]) * f, TARN[1] + (W[1] - TARN[1]) * f, TARN[2] + (W[2] - TARN[2]) * f); }
  return g; }

function menorah(){ if (HN.men) return HN.men; const THREE = T.THREE, V3 = THREE.Vector3, geos = [], t0 = performance.now();
  const add = (g, x = 0, y = 0, z = 0) => { g.translate(x, y, z); geos.push(hnPatina(g)); return g; };
  // ---- the foot: the underside, the bead round its edge, a shelf, a little round, the gadrooned dome, the collar
  const footP = hnProfile([[0, 12, 1], [60.5, 12, 1], [62.6, 12.9], [63.8, 15.4], [62.7, 17.9], [60.5, 19, 1], [57.4, 19, 1], [57.4, 20.3], [56.2, 22.6], [53.6, 24, 1],
    [50.6, 24.6], [45.5, 27.2], [39.5, 31.8], [34.2, 37.6], [30.6, 43.5], [28.6, 48.5], [28.4, 52.4], [30.2, 55.4], [31.6, 56.6, 1], [31.6, 58.2, 1], [28.6, 58.8, 1],
    [27.4, 59.6], [26.8, 61.6], [27.2, 63.4], [25.6, 64.8, 1], [15.5, 65.2, 1]]);
  const GAD = 24, lobe = a => Math.pow(Math.abs(Math.cos(GAD * a / 2)), 0.55);   // (a gadroon: rounded across, the groove between two sharp)
  const domeW = y => hnS(24.4, 30, y) * (1 - hnS(44, 51, y));
  add(hnLathe(footP, 192, (i, a, r, y) => [1 + 0.05 * domeW(y) * (lobe(a) - 0.62), 0], (i, a, k) => { const w = domeW(footP[i][1]); return k * (1 - w * 0.62 * (1 - lobe(a))) * (footP[i][1] < 12.5 ? 0.5 : 1); }));
  // ---- the stem, turned: from the collar, a vase, rings, a knop at each pair of branches (smaller as they go up) with a ring over and
  // under each, the slim column between them, a ring and a little vase under the shamash's cup
  const stemR = y => { let r = 6.6;
    r = Math.max(r, y < 72 ? 15.5 - (y - 65.2) * 0.62 : 0, hnBaluster(y), hnKnop(y, 118.5, 2.2, 14.6), hnKnop(y, 123.5, 1.6, 12));
    for (let k = 1; k <= 4; k++){ const jy = HN_JY(k), R = 9.6 + k * 1.15; r = Math.max(r, hnKnop(y, jy, R * 0.86, R), hnKnop(y, jy - R * 0.86 - 1.6, 1.4, 8.4), hnKnop(y, jy + R * 0.86 + 1.6, 1.4, 8.4)); }
    r = Math.max(r, hnKnop(y, 250, 1.3, 8.2), hnKnop(y, 279, 12, 10.2), hnKnop(y, 292.5, 1.6, 9)); return r; };
  const stemP = []; for (let y = 65.2; y <= HN_SHAM.y + 0.6; y += 0.3) stemP.push([stemR(y), y]);
  add(hnLathe(stemP, 64));
  // ---- the branches: each a quarter ellipse from the stem out and up, then the riser; a knop and a flower (one on the inner two pairs,
  // two on the outer two), and a ring where it comes out of its knop
  const cups = [];
  for (let k = 1; k <= 4; k++) for (const sd of [-1, 1]){ const Rx = k * HN_S, Ry = HN_RY * Rx, path = [], N = Math.ceil((Rx + Ry) * 1.6 / 0.45);
    for (let i = 0; i <= N; i++){ const ph = -Math.PI / 2 + Math.PI / 2 * i / N; path.push(new V3(sd * Rx * Math.cos(ph), HN_YC + Ry * Math.sin(ph), 0)); }
    for (let y = HN_YC + 0.45; y <= HN_YR + 0.01; y += 0.45) path.push(new V3(sd * Rx, y, 0));
    let L = 0; for (let i = 1; i < path.length; i++) L += path[i].distanceTo(path[i - 1]);
    const jR = 9.6 + k * 1.15, ring = jR * 0.95 + 1.2, orn = k <= 2 ? [0.55] : [0.4, 0.72], base = 4.3;
    const rad = s => Math.max(base, s > ring - 1.2 && s < ring + 2 ? hnKnop(s, ring + 0.4, 1.4, 6.4) : 0, ...orn.map(f => Math.max(hnKnop(s, f * L, 5.2, 8.6), hnFlower(s, f * L + 6.0, 7.6, 8.4, base))));
    const shade = s => { let k2 = 0.95; for (const f of orn){ const d = s - f * L; if (d > 3.4 && d < 7.4) k2 = Math.min(k2, 0.42 + 0.12 * Math.abs(d - 5.4)); if (d > 13.2 && d < 15) k2 = Math.min(k2, 0.4); } if (s < ring + 3) k2 = Math.min(k2, 0.55 + 0.1 * (s - ring)); return k2; };
    add(hnSweep(path, rad, 24, shade)); cups.push({ k, sd, x: sd * Rx }); }
  // ---- the cups: a knop, a ring, and a calyx opening in five petals, its socket in the middle; the shamash's larger, on the stem's top
  const cupP = hnProfile([[4.3, -2, 1], [4.3, 0], [6.1, 1.1], [7.2, 3.4], [6.2, 5.7], [4.6, 7, 1], [4.6, 7.7, 1], [6.1, 8.2], [6.3, 9.1], [5.0, 9.8, 1], [5.2, 10.6],
    [7.4, 13], [10.4, 16.2], [12.9, 19.6], [14.4, 22.8], [15.2, 25], [14.9, 26.3], [14.0, 26.6, 1], [12.6, 25.8], [10.2, 23.7], [7.9, 21.6], [6.5, 20.4, 1], [6.0, 19.4, 1], [6.0, HN_CUP.sock, 1], [0, HN_CUP.sock, 1]], 0.45);
  const petal = a => 2 * Math.pow(Math.abs(Math.cos(5 * a / 2)), 0.6) - 1;   // (five petals, a notch between each two)
  const cupMod = (i, a, r, y) => { const w = hnS(12, 24, y) * (cupP[i][0] > 6.05 || y > 20 ? 1 : 0); return [1 + 0.085 * w * petal(a), 1.9 * hnS(21, 26, y) * petal(a)]; };
  const rimI = cupP.findIndex(q => q[1] > 26.5), cupShade = (i, a, k) => { const p = cupP[i], inside = i > rimI && p[1] < 26.2; return inside ? 0.22 + 0.5 * hnS(19, 26, p[1]) : k * (0.8 + 0.2 * petal(a) * hnS(14, 24, p[1])); };
  const cupG = hnLathe(cupP, 70, cupMod, cupShade);
  for (const c of cups) add(cupG.clone(), c.x, HN_YR, 0);
  const shamG = hnLathe(cupP.map(([r, y]) => [r * HN_SHAM.k, y * HN_SHAM.k]), 88, (i, a, r, y) => cupMod(i, a, r, y / HN_SHAM.k), cupShade); add(shamG, 0, HN_SHAM.y, 0);
  // ---- the three lion's paws it stands on, cast: a pad, four toes in a fan, the knuckles, the leg rising into the foot; each the same
  const paw = (x, y, z) => { let d = ell_(x, y, z, 1.5, 5.2, 0, 9.5, 5.6, 8.6);
    for (const [tx, tz, s] of [[9.6, -6.2, 0.9], [11.2, -2.1, 1], [11.2, 2.1, 1], [9.6, 6.2, 0.9]]) d = smin_(d, ell_(x, y, z, tx, 3.4 * s, tz, 3.4 * s, 3.5 * s, 2.5 * s), 1.6);
    d = smin_(d, cap_(x, y, z, -1, 6, 0, -6.5, 17, 0, 6.4, 5.2), 3.2); d = smax_(d, -y, 0.6);   // (the leg; the sole flat on the sill)
    for (const tz of [-4.2, 0, 4.2]) d = smax_(d, -ell_(x, y, z, 9.4, 6.6, tz, 4.6, 1.1, 0.55), 0.5);   // (the grooves between the toes)
    return d; };
  const pawAO = (x, y, z) => { const e = 0.3, gx = paw(x + e, y, z) - paw(x - e, y, z), gy = paw(x, y + e, z) - paw(x, y - e, z), gz = paw(x, y, z + e) - paw(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; let o = 0;
    for (const d of [0.8, 1.8, 3.2]) o += Math.max(0, d - paw(x + gx / l * d, y + gy / l * d, z + gz / l * d)) / d; return hnC(1.02 - 0.55 * o, 0.25, 1.05) * (y < 1.2 ? 0.5 : 1); };
  const pawM = sdfMesh(paw, (x, y, z) => { const k = pawAO(x, y, z); return [k, k, k]; }, [-14, -0.5, -12, 28, 20, 24], 0.32, null);
  for (let f = 0; f < 3; f++){ const a = -Math.PI / 2 + f * Math.PI * 2 / 3, g = pawM.geometry.clone(); g.rotateY(-a); g.translate(Math.cos(a) * 46, 0, Math.sin(a) * 46); geos.push(hnPatina(g)); }   // (one forward, towards the room)
  // ---- the Magen David between the two inner branches, two triangles of flat bar interlaced, over and under each other, on a boss
  geos.push(hnPatina(hnStar(16.8, 2.7, 1.7, 0.75).translate(0, 266, -10.5)));
  add(hnFlat(new THREE.CylinderGeometry(2.8, 2.8, 8, 20).rotateX(Math.PI / 2), 0.4), 0, 266, -5.5);
  // the whole as one mesh, in metres
  const all = T.mergeGeometries(geos.map(g => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }), false);
  all.scale(0.001, 0.001, 0.001);
  const mesh = new THREE.Mesh(all, hnBrass()); mesh.castShadow = true; mesh.receiveShadow = true;
  const grp = new THREE.Group(); grp.name = 'menorah'; grp.add(mesh);
  // the candles' places, in the group's own frame (metres): the eight from right to left as you face it (the first night's at your
  // right), the shamash last
  const slots = cups.slice().sort((a, b) => a.x - b.x).map(c => new V3(c.x * 0.001, (HN_YR + HN_CUP.sock) * 0.001, 0));
  slots.push(new V3(0, (HN_SHAM.y + HN_CUP.sock * HN_SHAM.k) * 0.001, 0));
  HN.men = { grp, mesh, slots }; console.log(`menorah: ${all.attributes.position.count} vertices in ${(performance.now() - t0).toFixed(0)} ms`); return HN.men; }
// a mesh's vertices all one shade
function hnFlat(g, k){ g.setAttribute('color', new T.THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(k), 3)); return g; }
// a Magen David of two triangles of flat bar (R: to the bars' middles; w: their width; th: their thickness), interlaced: each bar goes
// over the other triangle's at one crossing and under it at the next, all the way round (lift: how far over or under)
function hnStar(R, w, th, lift){ const THREE = T.THREE, tri = up => [0, 1, 2].map(i => { const a = (up ? Math.PI / 2 : -Math.PI / 2) + i * Math.PI * 2 / 3; return [Math.cos(a) * R, Math.sin(a) * R]; });
  const A = tri(true), B = tri(false), cross = [];   // (the six crossings: a third and two thirds along each side; A over at its first on each side, under at its second)
  for (let i = 0; i < 3; i++){ const p = A[i], q = A[(i + 1) % 3]; for (const [t, s] of [[1 / 3, 1], [2 / 3, -1]]) cross.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, s]); }
  const zOf = (x, y, isA) => { let z = 0; for (const [cx, cy, s] of cross){ const d2 = ((x - cx) ** 2 + (y - cy) ** 2) / (w * 1.6) ** 2; z += (isA ? s : -s) * lift * Math.exp(-d2); } return z; };
  const geos = [];
  for (const [T3, isA] of [[A, true], [B, false]]){ // the frame of one triangle: its outer edge and its inner (w in from it), sampled every 0.6 mm
    const off = (P, d) => P.map(([x, y]) => [x * (1 + d / R * 2), y * (1 + d / R * 2)]), outer = off(T3, w / 2), inner = off(T3, -w / 2), ring = (P) => { const o = []; for (let i = 0; i < 3; i++){ const p = P[i], q = P[(i + 1) % 3], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(L / 0.6); for (let s = 0; s < n; s++) o.push(new THREE.Vector2(p[0] + (q[0] - p[0]) * s / n, p[1] + (q[1] - p[1]) * s / n)); } return o; };
    const sh = new THREE.Shape(ring(outer)); sh.holes.push(new THREE.Path(ring(inner).reverse()));
    const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 1, curveSegments: 1 }).toNonIndexed();
    const p = g.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) - th / 2 + zOf(x, y, isA)); }
    g.deleteAttribute('uv'); g.computeVertexNormals(); hnFlat(g, 0.95);
    const c = g.attributes.color, n = g.attributes.normal; for (let i = 0; i < p.count; i++){ const facing = Math.abs(n.getZ(i)); c.setXYZ(i, ...Array(3).fill(facing > 0.7 ? 0.98 : 0.5)); }   // (the faces bright, the edges dark)
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.count * 2), 2)); geos.push(T.mergeVertices(g)); }
  return T.mergeGeometries(geos); }

/* ---------------------------------------------------------------- the candles and their flames
   Plain white candles, a centimetre thick and 8.6 cm long, each its own and none quite true (a slow swell, a little out of round, a
   little leaning), the rim burnt down unevenly and wax run down from it in lumpy, beaded runs, some short and some far down; the wick
   black and curled, its tip a coal. The flame: a picture drawn each frame by its own little program, turned to face the camera, as the
   campfire's flames are (a noise field rising through it, its colour from how hot it is there), in a taper's flame's shape: a slim
   almond about 6 mm by 22, round below and drawn to a point, white in its heart, pale yellow, warmer at its edge and tip, its root blue
   round the wick, steady at its root, breathing and leaning as a flame does in a still room, its tip licking; a glow round it, and a wider one, as the eye sees a flame in the dark (kept a few pixels across however far
   off, so from the yard each is still a point of light). The light they give: a warm light at the middle of each side's flames and one at
   the shamash's, as bright as the candles lit, with the flames' flicker in it; the middle one casts shadows. */
var HN_CANDLE = { r: 5.4, h: 86 };
function hnCandleGeo(seed){ const THREE = T.THREE, r = rng_(seed), R = HN_CANDLE.r, H = HN_CANDLE.h, ang = x => Math.atan2(Math.sin(x), Math.cos(x));
  const P = hnProfile([[0, 0, 1], [R - 0.3, 0, 1], [R, 0.4], [R, H - 1.6, 1], [R - 0.1, H - 0.6], [R - 0.6, H, 1], [R - 1.3, H - 0.45], [2.6, H - 1.5], [0.8, H - 1.8], [0, H - 1.8, 1]], 0.4);
  // (the wax that has run: four to seven runs from the rim, each a lumpy rope of wax a millimetre or two across, wandering a little as it
  // went, thinner as it goes, ending in a bead; most short, some a good way down)
  const nd = 4 + Math.floor(r() * 3.5), drips = Array.from({ length: nd }, (_, j) => { const long = r() < 0.45;
    return { a: (j + 0.15 + r() * 0.7) / nd * Math.PI * 2, len: long ? 24 + r() * 40 : 5 + r() * 16, w: 1.0 + r() * 0.9, t: 0.7 + r() * 0.6,
      mea: 0.2 + r() * 0.6, wf: 0.1 + r() * 0.15, ph: r() * 6.3, bead: 1.4 + r() * 0.5, lf: 0.35 + r() * 0.35, lp: r() * 6.3 }; });
  // (and the candle not quite true: a slow swell along it and a little out of round; the rim burnt down unevenly, lower where wax ran over)
  const sw = [r() * 6.3, r() * 6.3, r() * 6.3], ov = 0.01 + r() * 0.015, oa = r() * 3.14;
  const g = hnLathe(P, 72, (i, a, rr, y) => {
    let k = 1 + 0.012 * Math.sin(y * 0.11 + sw[0]) + 0.007 * Math.sin(y * 0.29 + sw[1]) + ov * Math.cos(2 * (a - oa)) * hnC(y / 3), dy = 0, out = 0;
    if (y > H - 2.4){ let rim = 0.3 * Math.sin(a * 2 + sw[2]) + 0.18 * Math.sin(a * 5 + sw[0]);
      for (const d of drips) rim -= 0.8 * Math.exp(-((ang(a - d.a) * R / (d.w * 1.8)) ** 2));
      dy = hnC((y - (H - 2.4)) / 2.4) * rim; }
    for (const d of drips){ const along = H - y, q = along / d.len; if (q < -0.04 || q > 1.2) continue;
      const lat = d.mea * Math.sin(along * d.wf + d.ph) * hnC(q * 4), bead = q > 0.78 ? Math.sin(hnC((q - 0.78) / 0.22) * Math.PI / 2) : 0;
      let th = d.t * (1 - 0.3 * hnC(q)) * (1 + (d.bead - 1) * bead) * (1 + 0.5 * hnC(1 - q * 12)) * (1 + 0.22 * Math.sin(along * d.lf + d.lp) * hnC(q * 3)),   // (lumpy, one flow over another)
        wq = d.w * (1 + 0.3 * bead) * (1 + 0.6 * hnC(1 - q * 10));
      if (q > 1){ const c = (along - d.len) / (wq * 1.1); if (c >= 1) continue; th *= Math.sqrt(1 - c * c); wq *= Math.sqrt(1 - c * c); }   // (its end rounded)
      const sd = (ang(a - d.a) * R - lat) / wq; if (Math.abs(sd) < 1) out = Math.max(out, th * Math.sqrt(1 - sd * sd)); }
    return [k + out / R, dy]; }, () => 1);
  const tilt = (r() - 0.5) * 0.04, tz = (r() - 0.5) * 0.04; g.rotateZ(tilt); g.rotateX(tz);
  const wick = new THREE.CatmullRomCurve3([new THREE.Vector3(0, H - 2.5, 0), new THREE.Vector3(0.2, H + 2.5, 0), new THREE.Vector3(0.9, H + 5.6, 0.2), new THREE.Vector3(1.6, H + 7, 0.4)]);
  const top = new THREE.Vector3(0, H + 0.3, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), tilt).applyAxisAngle(new THREE.Vector3(1, 0, 0), tz);
  return { g, wick: new THREE.TubeGeometry(wick, 12, 0.42, 6).rotateZ(tilt).rotateX(tz), tip: top.clone().add(new THREE.Vector3(1.3, 6.6, 0.3)), top }; }
// the wax: white, a little translucent; lit from within near a burning wick, as a candle's top glows round its pool of wax
function hnWax(){ if (HN.wax) return HN.wax; const m = new T.THREE.MeshStandardMaterial({ color: '#f2ebdc', roughness: 0.5, metalness: 0 });
  m.userData.glow = { value: 0 };
  m.onBeforeCompile = sh => { sh.uniforms.uGlow = m.userData.glow; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH; uniform float uGlow;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.55, 0.22) * uGlow * (exp(-(${HN_CANDLE.h.toFixed(1)} - vH) / 9.0) * 1.6 + 0.05);`); };
  m.customProgramCacheKey = () => 'hn-wax'; return HN.wax = m; }
function hnFlameMat(seed){ const THREE = T.THREE;
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uT: { value: 0 }, uSeed: { value: seed }, uOn: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // (as the campfire's flames are drawn: a noise field rising through the flame's shape, its colour from how hot it is there; but a
    // candle's in a still room, so held steady at its root, the flicker only towards its tip, and the shape a candle flame's)
    fragmentShader: `varying vec2 vUv; uniform float uT, uSeed, uOn;
      float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * n2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
      void main(){ float t = uT + uSeed * 17.3;
        // (the flicker: its height breathing, a quicker tremor in it, and now and then a stretch, a flare, the flame thinner as it stretches;
        // a sway from side to side, more at its tip; the tip licking. The flame drawn in the lower 0.78 of its plane, for room to stretch)
        float br = 0.16 * (n2(vec2(t * 1.7, uSeed * 7.0)) - 0.5) + 0.12 * (n2(vec2(t * 6.5, uSeed * 3.0 + 5.0)) - 0.5) + 0.14 * smoothstep(0.72, 0.95, n2(vec2(t * 0.9, uSeed + 2.0)));
        float y = vUv.y / (0.78 * (1.0 + br)), lean = 0.13 * (n2(vec2(t * 0.9, uSeed + 11.0)) - 0.5) + 0.06 * (n2(vec2(t * 4.1, uSeed + 4.0)) - 0.5);
        float x = (vUv.x - 0.5) * 1.25 / (1.0 - 0.45 * br) - lean * y * y;
        float N = fbm(vec2(x * 7.0 + uSeed * 3.1, y * 2.6 - t * 3.4));
        x += (N - 0.5) * 0.16 * smoothstep(0.35, 1.0, y);                                      // (the tip licking; the root steady)
        // the shape (as a taper's flame is): a slim almond, round below, widest a third of the way up, its sides full and then drawn in
        // to a point
        float yw = 0.32, W = 0.25, q = clamp((yw - y) / (yw - 0.02), 0.0, 1.0), s = clamp((y - yw) / (1.0 - yw), 0.0, 1.0);
        float w = y < yw ? W * sqrt(max(0.0, 1.0 - q * q)) : W * pow(max(0.0, 1.0 - pow(s, 1.55)), 1.25);
        float e = abs(x) / max(w, 1e-4), f = 1.0 - e + (N - 0.5) * 0.3 * smoothstep(0.45, 1.0, y);
        float a = smoothstep(0.0, 0.26, f) * step(0.02, y);
        float c = clamp(f * 1.4, 0.0, 1.0);
        // (its colour: the body white in its heart, pale yellow, a warmer yellow-orange at its edge and towards its tip; under it, round
        // the wick, the blue of the flame's root, brightest at its rim, and the body's bottom rounded down into it)
        float yb = 0.25 + 0.09 * e * e, lum = smoothstep(yb - 0.04, yb + 0.07, y) * (1.0 - 0.4 * smoothstep(0.7, 1.0, y));
        vec3 col = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.8, 0.38), smoothstep(0.05, 0.45, c));
        col = mix(col, vec3(1.0, 0.97, 0.86), smoothstep(0.4, 0.88, c) * smoothstep(yb, yb + 0.14, y) * (1.0 - smoothstep(0.6, 0.92, y)));
        float blue = a * (1.0 - lum) * smoothstep(0.02, 0.07, y) * (0.45 + 0.55 * smoothstep(0.55, 0.05, f));
        vec3 o = col * a * lum * (0.6 + 0.55 * c) + vec3(0.05, 0.3, 1.0) * blue * 0.55;
        gl_FragColor = vec4(o * uOn * (0.88 + 0.12 * n2(vec2(t * 7.0, uSeed)) + 0.1 * br), 1.0); }` }); }
function hnGlowTex(){ if (HN.glowT) return HN.glowT; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,255,255,.55)'); gr.addColorStop(0.35, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return HN.glowT = new T.THREE.CanvasTexture(c); }
// the candles in the menorah, its flames, the light: built once; set to the night (how many candles stand in it) and to what is lit
function candles(){ if (HN.cand) return HN.cand; const THREE = T.THREE, M = menorah(), C = [];
  const variants = Array.from({ length: 9 }, (_, i) => hnCandleGeo(4471 + i * 31)),   // (each candle its own)
    wickM = new THREE.MeshStandardMaterial({ color: '#1a1410', roughness: 0.9 });
  const tipM = new THREE.MeshBasicMaterial({ color: '#ff7a2a', toneMapped: false });
  M.slots.forEach((s, i) => { const v = variants[i], g = new THREE.Group(), k = 0.001;
    const sham = i === 8, sc = sham ? 1.04 : 1;
    const wax = new THREE.Mesh(v.g, hnWax()); wax.castShadow = true; g.add(wax); g.add(new THREE.Mesh(v.wick, wickM));
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), tipM); tip.position.copy(v.tip); g.add(tip);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(15, 31).translate(0, 15.5 - 2.0, 0), hnFlameMat(i * 1.37 + 0.3)); fl.position.copy(v.top).add(new THREE.Vector3(0.3, 1.2, 0)); fl.renderOrder = 5; g.add(fl);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: hnGlowTex(), color: '#ffb468', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false }));
    const bloom = new THREE.Sprite(new THREE.SpriteMaterial({ map: hnGlowTex(), color: '#ff8a3c', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false }));
    for (const sp of [halo, bloom]){ sp.position.copy(v.top).add(new THREE.Vector3(0.3, 10.5, 0)); sp.renderOrder = 6; g.add(sp); }
    g.scale.setScalar(k * sc); g.position.copy(s); M.grp.add(g);
    const c = { g, wax, fl, halo, bloom, tip, on: 0, seed: i * 1.37 + 0.3, flameW: new THREE.Vector3() };
    // (the flame turned to the camera about its own upright; the glows kept some pixels across from far off)
    fl.onBeforeRender = (r, sc_, cam) => { fl.getWorldPosition(c.flameW); const p = cam.position; fl.rotation.y = Math.atan2(p.x - c.flameW.x, p.z - c.flameW.z) - g.getWorldQuaternion(new THREE.Quaternion()).y * 0; fl.updateMatrixWorld(); fl.material.uniforms.uT.value = performance.now() / 1000; };
    halo.onBeforeRender = (r, sc_, cam) => { const D = cam.position.distanceTo(c.flameW), px = 2 * Math.tan(cam.fov * Math.PI / 360) * D / r.getDrawingBufferSize(new THREE.Vector2()).y;   // (a pixel's size there, in metres)
      const far = hnS(2, 12, D); halo.scale.setScalar(Math.max(0.05, (9 + 5 * far) * px) / (k * sc)); bloom.scale.setScalar(Math.max(0.22, (26 + 20 * far) * px) / (k * sc));
      const tt = performance.now() / 1000, fk = 1 + 0.12 * Math.sin(tt * 7.3 + c.seed * 4.1) + 0.07 * Math.sin(tt * 15.9 + c.seed * 2.3);   // (the glow flickering as the flame does)
      halo.material.opacity = 0.55 * c.on * (1 + 0.5 * far) * fk; bloom.material.opacity = 0.16 * c.on * (1 + 1.2 * far) * fk; };
    C.push(c); });
  // the light: one at the middle of each side's lit flames (the right's casting the shadows), and one at the shamash's
  const lights = [0, 1, 2].map(i => { const L = new THREE.PointLight(0xffbe78, 0, 7, 2); if (i === 0){ L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.camera.near = 0.02; L.shadow.camera.far = 6; L.shadow.bias = -0.002; L.shadow.radius = 3; } T.scene.add(L); return L; });
  return HN.cand = { C, lights, night: 0 }; }
// how many candles stand in it tonight (n, 0-8: the first night's at the right as you face it, each night's added to the left of
// the last), and how far each is lit: lit(i) 0-1 for the candles counted from the right, sham 0-1 for the shamash; a candle not lit
// yet stands white and cold. t: the time for the flicker
function setNight(n, lit = () => 1, sham = 1){ const K = candles(), t = performance.now() / 1000;
  K.C.forEach((c, i) => { const here = i === 8 || i < n, on = here ? hnC(i === 8 ? sham : lit(i)) : 0; c.g.visible = here; c.on = on;
    c.fl.visible = on > 0.001; c.fl.material.uniforms.uOn.value = on; c.halo.material.opacity = 0.55 * on; c.bloom.material.opacity = 0.16 * on; c.tip.visible = here; });
  hnWax().userData.glow.value = 1;   // (each candle's own glow is in its flame's light: the wax's lit top shows only where the flame is)
  const side = (a, b) => K.C.slice(a, b).reduce((s, c) => s + c.on, 0), wsum = (a, b) => { const p = new T.THREE.Vector3(); let w = 0; for (const c of K.C.slice(a, b)) if (c.on > 0){ c.fl.getWorldPosition(p); w += c.on; } return w; };
  const at = (a, b, L) => { const p = new T.THREE.Vector3(), q = new T.THREE.Vector3(); let w = 0; for (const c of K.C.slice(a, b)) if (c.on > 0.01){ c.g.updateWorldMatrix(true, false); c.fl.getWorldPosition(q); p.addScaledVector(q, c.on); w += c.on; }
    if (w > 0){ L.position.copy(p.multiplyScalar(1 / w)); L.position.y += 0.012; L.position.z -= 0.11; } return w; };   // (a little towards the room: the flames light the menorah's face and the room, and leave the window's frame behind them out of the glare that so near a light gives)
  const fl = 1 + 0.09 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 13.1 + 1.1) + 0.03 * Math.sin(t * 23.1);   // (the room's light flickering with them)
  K.lights[0].intensity = HN.LK * at(0, 4, K.lights[0]) * fl; K.lights[1].intensity = HN.LK * at(4, 8, K.lights[1]) * fl; K.lights[2].intensity = HN.LK * 1.1 * at(8, 9, K.lights[2]) * fl;
  K.night = n; }

/* ---------------------------------------------------------------- our window, from the yard
   The house's front is a picture, our window painted on it among the rest, with the game's little picture of the room behind its glass
   (homeWin) for when you are out in the yard. Here the room itself is to be seen through it, the menorah on its sill: the front is cut
   open where our window is (its picture's fragments within the window's frame let go), the painted room put away, and the room the game
   builds for the window view shown, its own frame, glass and casements in the opening, its wall's thickness the reveal round them. */
function hnHole(on){ const F = T.buildingFront; if (!HN.hole){ HN.hole = { value: new T.THREE.Vector4(0, 0, 0, 0) };
    const x0 = T.HOME.x - 0.7 + T.BW / 2, x1 = T.HOME.x + 0.7 + T.BW / 2, y0 = 8.1, y1 = 9.8;   // (the window's opening, as the room cuts it)
    HN.hole.rect = [x0 / T.BW, y0 / T.BH, x1 / T.BW, y1 / T.BH];
    const prev = F.onBeforeCompile, key = F.customProgramCacheKey;
    F.onBeforeCompile = function (sh, r){ if (prev) prev.call(this, sh, r); sh.uniforms.uHnHole = HN.hole;
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec4 uHnHole;\nvoid main() {')
        .replace('#include <map_fragment>', '#include <map_fragment>\n  if (uHnHole.z > uHnHole.x && vMapUv.x > uHnHole.x && vMapUv.x < uHnHole.z && vMapUv.y > uHnHole.y && vMapUv.y < uHnHole.w) discard;'); };
    F.customProgramCacheKey = function (){ return (key ? key.call(this) : '') + '|hn-hole'; }; F.needsUpdate = true; }
  if (T.ROOMPIC) T.ROOMPIC.hold = on;   // (the game's own way of showing the room from the yard put by)
  const R = HN.hole.rect; HN.hole.value.set(...(on ? R : [0, 0, 0, 0])); }

// our window's tin sill, out over the yard: galvanized iron sloping off the wall, its front edge turned down, snow lying on it (the
// cat sits on it on the sixth night; on the seventh it is gone, and its paw prints are left in the snow)
function tinSill(){ if (HN.tin) return HN.tin; const THREE = T.THREE, g = new THREE.Group(), x0 = T.HOME.x - 0.78, x1 = T.HOME.x + 0.78, D = 0.17, y0 = 8.075;
  const iron = new THREE.MeshStandardMaterial({ color: '#7c8286', roughness: 0.55, metalness: 0.6 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.004, D), iron); top.rotation.x = 0.12; top.position.set(T.HOME.x, y0, T.BZ + D / 2 - 0.01); g.add(top);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.03, 0.004), iron); lip.position.set(T.HOME.x, y0 - 0.025, T.BZ + D - 0.008); g.add(lip);
  // the snow on it: a soft mound along it, a little lower at its ends; its prints pressed in where a cat has been
  const snowM = new THREE.MeshStandardMaterial({ color: '#eef2f8', roughness: 0.92 }), N = 120, M = 10, pos = [], idx = [];
  const prints = Array.from({ length: 8 }, (_, i) => [T.HOME.x - 0.54 + 0.08 * i, T.BZ + (i % 2 ? 0.105 : 0.072)]);   // (evenly, from where it sat)
  HN.tinH = (x, z, pr) => { const u = (x - x0) / (x1 - x0), v = (z - T.BZ) / D; let h = 0.028 * Math.pow(Math.sin(Math.PI * hnC(u)), 0.3) * Math.pow(Math.sin(Math.PI * hnC(v * 0.92 + 0.04)), 0.6) * (1 - 0.25 * v);
    if (pr) for (const [px, pz] of prints){ const d2 = ((x - px) / 0.022) ** 2 + ((z - pz) / 0.026) ** 2; if (d2 < 1) h -= 0.018 * (1 - d2); } return Math.max(0.002, h); };
  const mk = pr => { const pos = [], idx = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++){ const x = x0 + (x1 - x0) * i / N, z = T.BZ + 0.005 + (D - 0.02) * j / M, y = y0 + 0.002 - (z - T.BZ) * 0.12 + HN.tinH(x, z, pr); pos.push(x, y, z); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++){ const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, snowM); m.receiveShadow = true; return m; };
  const snow = mk(false), printed = mk(true); printed.visible = false; g.add(snow, printed); T.scene.add(g);
  return HN.tin = { g, snow, printed, y: x => y0 + 0.002 - 0.08 * 0.12 + HN.tinH(x, T.BZ + 0.08, false) }; }
// the cat put somewhere, sitting (or lying), turned to face a point; held there (the game's own update still breathes it and blinks it)
function catSit(at, face, pose = 'sit', where = 'roofs'){ const yaw = Math.atan2(face.x - at.x, face.z - at.z);
  catPlan(() => { catStart(at, yaw, pose, where); T.catPose(pose, T.cat.model ? 20 : 600); }); }   // (the model: held 20 s, which keeps it from dozing off)

/* ---------------------------------------------------------------- the dreidel, the kopecks, the latkes
   A dreidel carved by hand from a block of beech, as the old ones were: a body 24 mm square and flat on top, its bottom rounded (each side a
   shield, square above and round below, the four meeting in the point it spins on), a dark dowel for a stem. On each side a shield-shaped
   cartouche is cut down into the wood and stained dark, and in it the side's letter stands in the bare wood, scrolls curling round it: nun,
   gimel, hei and shin, each on its side, spinning or not. It spins, slows, wobbles, leans wider and falls on its side, the letter it falls on
   uppermost. */
var HN_LETTERS = ['נ', 'ג', 'ה', 'ש'];   // (on its sides +z, +x, -z, -x: in their order round it)
var HN_DR = { W: 12, H: 30, yc: 13, C: 0.6 };   // (mm: its half-width; the body's height; how high its sides begin to round in, a quarter ellipse down to the point; the top's chamfer)
function hnDrW(y){ const { W, H, yc, C } = HN_DR; return (y >= yc ? W : W * Math.sqrt(Math.max(0, 1 - ((yc - y) / yc) ** 2))) - Math.max(0, y - (H - C)); }
// a canvas's red channel as heights (0-1), blurred by so many pixels
function hnHeights(c, blur = 0){ let s = c; if (blur){ s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const g = s.getContext('2d'); g.drawImage(c, 0, 0); g.filter = `blur(${blur}px)`; g.drawImage(c, 0, 0); }
  const d = s.getContext('2d').getImageData(0, 0, c.width, c.height).data, hf = new Float32Array(c.width * c.height); for (let i = 0; i < hf.length; i++) hf[i] = d[i * 4] / 255; return hf; }
// heights (w x h) as a tangent-space normal map; s: how many pixels high a height of 1 stands
function hnNormals(hf, w, h, s){ const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  const H = (x, y) => hf[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){
    const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x - 1, y) - H(x - 1, y + 1)) / 8, dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x, y - 1) - H(x + 1, y - 1)) / 8;
    const nx = -dx * s, ny = dy * s, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4; d[i] = 128 + 127 * nx / l; d[i + 1] = 128 + 127 * ny / l; d[i + 2] = 128 + 127 / l; d[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new T.THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
// beech: pale, its grain in fine wavy lines, its rays little dark flecks
function hnBeech(seed, w, h, base = '#dcb07a'){ const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), r = rng_(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++){ const y = r() * h, a = 0.04 + r() * 0.1, ph = r() * 6; g.strokeStyle = `rgba(${120 + r() * 30 | 0},${70 + r() * 20 | 0},30,${a})`; g.lineWidth = 0.8 + r() * 3;
    g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 12) g.lineTo(x, y + Math.sin(x / 70 + ph) * 5); g.stroke(); }
  for (let i = 0; i < w * h / 300; i++){ g.fillStyle = `rgba(${130 + r() * 30 | 0},${70 + r() * 20 | 0},30,${0.12 + r() * 0.22})`; g.fillRect(r() * w, r() * h, 3 + r() * 6, 1 + r() * 1.5); }
  return c; }
// a side of the dreidel: its colour, its carving as a normal map, its roughness (mm on the side, seen from outside: x across, y up from the point)
function hnDrSide(letter){ HN.drS = HN.drS || {}; if (HN.drS[letter]) return HN.drS[letter]; const THREE = T.THREE, { W, H, yc } = HN_DR, PX = 512 / (2 * W), w = 512, h = Math.round(H * PX);
  const X = x => w / 2 + x * PX, Y = y => (H - y) * PX, IN = 1.7;
  const shield = (g, ins) => { g.beginPath(); g.moveTo(X(-(W - ins)), Y(H - ins)); g.lineTo(X(W - ins), Y(H - ins)); g.lineTo(X(W - ins), Y(yc)); g.ellipse(X(0), Y(yc), (W - ins) * PX, (yc - ins) * PX, 0, 0, Math.PI); g.closePath(); };
  // the carving as heights: the side's face white, the cartouche cut down (black), the letter and the scrolls left standing in it
  const hc = document.createElement('canvas'); hc.width = w; hc.height = h; const g = hc.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); shield(g, IN); g.fillStyle = '#000'; g.fill(); g.save(); shield(g, IN); g.clip();
  g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
  // the letter: bold and square, 12.5 mm high, a little above the middle
  g.font = 'bold 100px "Times New Roman", serif'; let m = g.measureText(letter); const sz = 100 * Math.min(12.5 * PX / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent), 14 * PX / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight));
  g.font = `bold ${sz}px "Times New Roman", serif`; g.textAlign = 'center'; m = g.measureText(letter);
  g.fillText(letter, X(0) + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, Y(17) + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  // the scrolls: a spiral from (x, y), heading a, curling in (hand: +1 to the left), its stroke tapering; and leaves, almond-shaped
  const curl = (x, y, a, R0, turns, hand, wd) => { const n = 48; let px = X(x), py = Y(y), rr = R0;
    for (let i = 0; i < n; i++){ const da = hand * turns * 2 * Math.PI / n, ds = rr * Math.abs(da); x += Math.cos(a) * ds; y += Math.sin(a) * ds; a += da; rr *= 0.96;
      g.lineWidth = wd * PX * (1 - 0.65 * i / n); g.beginPath(); g.moveTo(px, py); px = X(x); py = Y(y); g.lineTo(px, py); g.stroke(); } };
  const leaf = (x, y, a, L, wd) => { const c = Math.cos(a), s = Math.sin(a), tip = [x + c * L, y + s * L], n = [-s * wd, c * wd];
    g.beginPath(); g.moveTo(X(x), Y(y)); g.quadraticCurveTo(X(x + c * L / 2 + n[0]), Y(y + s * L / 2 + n[1]), X(tip[0]), Y(tip[1])); g.quadraticCurveTo(X(x + c * L / 2 - n[0]), Y(y + s * L / 2 - n[1]), X(x), Y(y)); g.fill(); };
  g.lineWidth = 0.5 * PX; shield(g, IN + 0.95); g.stroke();                   // (a fillet round inside the cartouche's edge)
  for (const sd of [-1, 1]){ const A = a => sd > 0 ? a : Math.PI - a;
    curl(sd * 0.4, 2.9, A(1.2), 3.3, 1.2, -sd, 0.85);                       // (from the shield's foot, up and outwards, rolling over and down)
    leaf(sd * 1.3, 5.6, A(1.95), 3.0, 0.85); leaf(sd * 3.0, 4.6, A(0.75), 2.6, 0.7);   // (leaves off it: one up towards the letter, one out)
    curl(sd * 9.0, 11.0, A(1.75), 2.4, 1.1, sd, 0.7);                      // (up each side, rolling in towards the letter)
    curl(sd * 8.7, 25.6, A(-1.6), 1.5, 1.05, -sd, 0.6); }                   // (and down from the top corners, rolling in)
  g.restore();
  // the colour: the bare wood where it stands, the cartouche's floor stained dark, darker still in under its walls
  const hf = hnHeights(hc, 1.6), ao = hnHeights(hc, 9), wood = hnBeech(letter.charCodeAt(0), w, h), wd = wood.getContext('2d'), im = wd.getImageData(0, 0, w, h), d = im.data;
  const rc = document.createElement('canvas'); rc.width = w; rc.height = h; const rg = rc.getContext('2d'), rim = rg.createImageData(w, h), rd = rim.data, r = rng_(letter.charCodeAt(0) + 5);
  for (let i = 0; i < w * h; i++){ const k = hnS(0.25, 0.8, hf[i]), cav = Math.max(0, ao[i] - hf[i]), n = 0.85 + 0.3 * r(), j = i * 4;
    for (let ch = 0; ch < 3; ch++){ const stain = [64, 36, 18][ch] * n * (d[j + ch] / [220, 176, 122][ch]); d[j + ch] = (stain + (d[j + ch] - stain) * k) * (1 - 0.55 * cav); }
    rd[j] = rd[j + 1] = rd[j + 2] = 255 * (0.52 + 0.3 * (1 - k)); rd[j + 3] = 255; }
  wd.putImageData(im, 0, 0); rg.putImageData(rim, 0, 0);
  const map = new THREE.CanvasTexture(wood); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const rough = new THREE.CanvasTexture(rc);
  return HN.drS[letter] = { map, rough, nrm: hnNormals(hf, w, h, 1.2 * PX * 0.45) }; }
function dreidel(){ if (HN.dr) return HN.dr; const THREE = T.THREE, { W, H } = HN_DR, grp = new THREE.Group(), body = new THREE.Group(); grp.add(body);
  const env = hnBrass().envMap, NS = 40, NY = 90, dd = 0.07,   // (env: the warm room round it, lighting its sides as it lights the brass)
    q = s => Math.max(0, (Math.abs(s) - 0.8) / 0.2) ** 2, UP = new THREE.Vector3(0, 1, 0), hull = [];
  const N = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]].map(a => new THREE.Vector3(...a));
  // a point of side k: s across it (-1 to 1, its edges a little rounded), y up from the point
  const ptAt = (k, s, y) => { const n = N[k], t = UP.clone().cross(n), w = hnDrW(y), e = 1 - dd * q(s); return n.clone().multiplyScalar(w * e).addScaledVector(t, w * s * e).setY(y); };
  const mesh = (pos, uv, idx, mat) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; body.add(m); return m; };
  HN_LETTERS.forEach((L, k) => { const pos = [], uv = [], idx = [];
    for (let j = 0; j <= NY; j++){ const y = H * j / NY; for (let i = 0; i <= NS; i++){ const s = -1 + 2 * i / NS, p = ptAt(k, s, y); pos.push(p.x, p.y, p.z); uv.push(0.5 + s * (1 - dd * q(s)) * hnDrW(y) / (2 * W), y / H); if (i % 5 === 0 && j % 6 === 0) hull.push(p); } }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NS; i++){ const a = j * (NS + 1) + i, b = a + NS + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const S = hnDrSide(L); mesh(pos, uv, idx, new THREE.MeshStandardMaterial({ map: S.map, normalMap: S.nrm, roughnessMap: S.rough, roughness: 1, envMap: env, envMapIntensity: 0.9 })); });
  // the top: the bare end of the block, its edges chamfered
  { const pos = [0, H, 0], uv = [0.5, 0.5], idx = []; let n = 0; for (let k = 0; k < 4; k++) for (let i = 0; i < NS; i++){ const p = ptAt(k, -1 + 2 * i / NS, H); pos.push(p.x, p.y, p.z); uv.push(0.5 + p.x / (2 * W), 0.5 - p.z / (2 * W)); n++; }
    for (let i = 0; i < n; i++) idx.push(0, 1 + i, 1 + (i + 1) % n);
    const t = new THREE.CanvasTexture(hnBeech(91, 512, 512, '#c4945c')); t.colorSpace = THREE.SRGBColorSpace; mesh(pos, uv, idx, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, envMap: env, envMapIntensity: 0.5 })); }
  // the stem: a dark dowel, its end rounded
  { const c = hnBeech(17, 64, 256, '#6a3c1c'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.rotation = Math.PI / 2; const dark = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, envMap: env, envMapIntensity: 0.9 });
    for (const g of [new THREE.CylinderGeometry(2.3, 2.3, 24, 24, 1, true).translate(0, H + 11, 0), new THREE.SphereGeometry(2.3, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1).translate(0, H + 23, 0)]){ const m = new THREE.Mesh(g, dark); m.castShadow = true; body.add(m); }
    for (let i = 0; i < 8; i++) hull.push(new THREE.Vector3(2.3 * Math.cos(i * Math.PI / 4), H + 23.5, 2.3 * Math.sin(i * Math.PI / 4))); }
  body.scale.setScalar(0.001); grp.visible = false; T.scene.add(grp);
  return HN.dr = { grp, body, hull, base: new THREE.Vector3() }; }
// the dreidel at time t of its spin (set by dreidelSpin): standing till t0, spinning, falling at t0 + dur on the letter asked for. w0: how fast
// it is spun (radians a second): slow enough that its letters still read from frame to frame
function dreidelSpin(base, t0, dur, letter, psiEnd, w0 = 22){ const D = dreidel(); D.base.copy(base); Object.assign(D, { t0, dur, letter, psiEnd, w0 }); D.grp.visible = true; dreidelAt(t0 - 1); return D; }
function dreidelAt(t){ const D = dreidel(), THREE = T.THREE, s = hnC((t - D.t0) / D.dur), after = Math.max(0, t - D.t0 - D.dur);
  const phiF = D.psiEnd + Math.PI - [0, Math.PI / 2, Math.PI, -Math.PI / 2][D.letter], phiRaw = D.w0 * D.dur * (1 - Math.pow(1 - s, 2.2)) / 2.2, phiRawEnd = D.w0 * D.dur / 2.2;
  const phi = t < D.t0 ? phiF - phiRawEnd : phiF - phiRawEnd + phiRaw;
  const psi = D.psiEnd - 7 * Math.pow(1 - s, 0.7), fallS = hnC((s - 0.72) / 0.28);
  let th = t < D.t0 ? 0 : 0.035 + 0.05 * s + 0.025 * Math.sin(s * 40) * s + (Math.PI / 2 - 0.1 * s) * Math.pow(fallS, 2.4);
  if (s >= 1) th = Math.PI / 2 - 0.09 * Math.exp(-after * 9) * Math.abs(Math.cos(after * 26));   // (it lands, and rocks once or twice on its side)
  const ax = new THREE.Vector3(Math.cos(psi), 0, -Math.sin(psi));
  const q = new THREE.Quaternion().setFromAxisAngle(ax, th).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), phi));
  D.body.quaternion.copy(q); let lo = Infinity; const p = new THREE.Vector3(); for (const h of D.hull){ p.copy(h).applyQuaternion(q); lo = Math.min(lo, p.y); }
  const drift = t < D.t0 ? 0 : 0.004 * Math.sin(s * 9) * (1 - fallS);
  D.grp.position.set(D.base.x + drift * Math.cos(s * 7), D.base.y - lo * 0.001, D.base.z + drift * Math.sin(s * 7)); return D; }

/* the kopecks: brass ones (aluminium bronze), 1, 2, 3 and 5, and a cupronickel 10, as they were struck from 1961 on: the value big, under it
   КОПЕЕК (КОПЕЙКИ, КОПЕЙКА) and the year, in a wreath of wheat ears on oak leaves that meet over a rising sun; a raised rim; the edge
   reeded. Each is turned to its profile (the rim, the field, the edge chamfered and reeded); its relief a normal map from a height map
   drawn to the coins' own proportions; its colour from the same heights, the hollows tarnished, the high points rubbed bright */
var HN_COIN = { 1: [15, 0.8, 'КОПЕЙКА', 1984, '#c49a4c'], 2: [18, 1.05, 'КОПЕЙКИ', 1976, '#a98242'], 3: [22, 1.05, 'КОПЕЙКИ', 1980, '#bd9446'], 5: [25, 1.35, 'КОПЕЕК', 1972, '#d0a654'], 10: [17.3, 0.95, 'КОПЕЕК', 1979, '#c2c1bb'] };
function hnCoinFace(v){ HN.coinF = HN.coinF || {}; if (HN.coinF[v]) return HN.coinF[v]; const THREE = T.THREE, [D, , word, year, base] = HN_COIN[v], N = 1024, big = v === 5 || v === 10;
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = rng_(v * 977 + 1), P = (x, y) => [N / 2 + x * N / 2, N / 2 - y * N / 2], K = N / 2, gray = l => `rgb(${l * 255 | 0},${l * 255 | 0},${l * 255 | 0})`;
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighten'; g.lineCap = g.lineJoin = 'round';
  // lettering fitted to a box (in the coin's radii), its strokes flat-topped
  const fit = (s, x0, x1, y0, y1, l = 0.9) => { g.save(); g.font = 'bold 200px Charter, "Times New Roman", serif'; const m = g.measureText(s), wd = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, ht = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const [ax, ay] = P(x0, y1), [bx, by] = P(x1, y0); g.translate(ax, ay); g.scale((bx - ax) / wd, (by - ay) / ht); g.fillStyle = g.strokeStyle = gray(l); g.lineWidth = 7; g.textAlign = 'left'; g.fillText(s, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); g.strokeText(s, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); g.restore(); };   // (stroked as well: the coins' letters are heavier than the type's)
  // a dome: an ellipse (radii rx, ry) at (x, y), its long axis at a, highest (l0) in the middle
  const dome = (x, y, a, rx, ry, l0, l1) => { const [px, py] = P(x, y); g.save(); g.translate(px, py); g.rotate(-a); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx * K); gr.addColorStop(0, gray(l0)); gr.addColorStop(1, gray(l1)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx * K, 0, 7); g.fill(); g.restore(); };
  const line = (pts, wd, l) => { g.strokeStyle = gray(l); g.lineWidth = wd * K; g.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = P(x, y); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); };
  // one side of the wreath (the right; the left is it mirrored)
  const side = () => {
    // the branch's stem, from the sun up round the rim
    line([...Array(12)].map((_, i) => { const a = -1.42 + i * 0.1; return [0.79 * Math.cos(a), 0.79 * Math.sin(a)]; }), 0.024, 0.62);
    // the oak leaves: three, overlapping up the rim, lobed, their veins sunk
    for (const [a0, L, W] of [[-1.2, 0.27, 0.13], [-0.82, 0.28, 0.135], [-0.42, 0.27, 0.13]]){ const bx = 0.76 * Math.cos(a0), by = 0.76 * Math.sin(a0), dir = a0 + Math.PI / 2 + 0.12, c = Math.cos(dir), s = Math.sin(dir), pts = [];
      for (let i = 0; i <= 24; i++){ const t = i / 24, hw = W / 2 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.08)), 0.75) * (0.82 + 0.18 * Math.cos(t * Math.PI * 7)); pts.push([bx + c * L * t - s * hw, by + s * L * t + c * hw]); }
      for (let i = 24; i >= 0; i--){ const t = i / 24, hw = W / 2 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.08)), 0.75) * (0.82 + 0.18 * Math.cos(t * Math.PI * 7 + 0.6)); pts.push([bx + c * L * t + s * hw, by + s * L * t - c * hw]); }
      g.fillStyle = gray(0.74); g.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = P(x, y); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.fill();
      g.globalCompositeOperation = 'darken'; line([[bx, by], [bx + c * L * 0.92, by + s * L * 0.92]], 0.009, 0.52);
      for (let k = 1; k <= 3; k++) for (const sd of [-1, 1]){ const t = k * 0.22, ox = bx + c * L * t, oy = by + s * L * t; line([[ox, oy], [ox + c * 0.04 - sd * s * W * 0.36, oy + s * 0.04 + sd * c * W * 0.36]], 0.006, 0.6); }
      g.globalCompositeOperation = 'lighten'; }
    // the wheat ear: its axis bowed out along the rim from its base to its tip; seven pairs of grains and one at the tip, each a dome set
    // aslant either side of the stalk; a few awns from its upper grains, inside
    const B = [0.71, -0.06], C = [0.83, 0.27], E = big ? [0.56, 0.6] : [0.55, 0.66], at = u => [(1 - u) ** 2 * B[0] + 2 * u * (1 - u) * C[0] + u * u * E[0], (1 - u) ** 2 * B[1] + 2 * u * (1 - u) * C[1] + u * u * E[1]];
    const tan = u => { const a = at(Math.max(0, u - 0.01)), b = at(Math.min(1, u + 0.01)); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    line([...Array(10)].map((_, i) => at(i / 10)), 0.02, 0.66);
    for (let i = 0; i < 7; i++){ const u = 0.17 + i * 0.118, [x, y] = at(u), a = tan(u), sz = 1 - 0.12 * i / 6;
      for (const sd of [-1, 1]){ const n = a + sd * Math.PI / 2, aa = a + sd * 0.62; dome(x + Math.cos(n) * 0.036 * sz + Math.cos(a) * 0.014, y + Math.sin(n) * 0.036 * sz + Math.sin(a) * 0.014, aa, 0.062 * sz, 0.033 * sz, 0.98, 0.6); } }
    { const a = tan(1), [x, y] = at(1); dome(x + Math.cos(a) * 0.02, y + Math.sin(a) * 0.02, a, 0.05, 0.028, 0.96, 0.6); }
    for (let i = 4; i < 7; i++){ const u = 0.17 + i * 0.118, [x, y] = at(u), a = tan(u) + 0.25, n = tan(u) + Math.PI / 2; line([[x + Math.cos(n) * 0.06, y + Math.sin(n) * 0.06], [x + Math.cos(n) * 0.06 + Math.cos(a) * 0.15, y + Math.sin(n) * 0.06 + Math.sin(a) * 0.15]], 0.009, 0.7); } };
  side(); g.save(); g.translate(N, 0); g.scale(-1, 1); side(); g.restore();
  // the sun rising at the bottom between the branches: a half disc, its rays grooved
  { const [cx, cy] = P(0, -0.8); g.fillStyle = gray(0.7); g.beginPath(); g.arc(cx, cy, 0.15 * K, Math.PI, 0); g.fill(); g.globalCompositeOperation = 'darken';
    for (let k = 1; k < 12; k++){ const a = Math.PI * k / 12; line([[0.035 * Math.cos(a), -0.8 + 0.035 * Math.sin(a)], [0.155 * Math.cos(a), -0.8 + 0.155 * Math.sin(a)]], 0.008, 0.48); } g.globalCompositeOperation = 'lighten'; dome(0, -0.8, 0, 0.035, 0.035, 0.85, 0.65); }
  // the value, the word, the year
  if (big){ fit(String(v), v === 10 ? -0.36 : -0.26, v === 10 ? 0.36 : 0.26, -0.04, 0.83, 1); fit(word, -0.52, 0.52, -0.31, -0.14); fit(String(year), -0.27, 0.27, -0.58, -0.42); }
  else { fit(String(v), -0.2, 0.2, 0.2, 0.84, 1); fit(word, -0.58, 0.58, -0.14, 0.07); fit(String(year), -0.43, 0.43, -0.4, -0.2); }
  // heights; the rim is the coin's own shape, so flat here
  const hf = hnHeights(c, 1.3), hb = hnHeights(c, 7); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot(x - K, y - K) > 0.91 * K) hf[y * N + x] = hb[y * N + x] = 0;
  // the colour: brass (or cupronickel), the field a little tarnished and darker still in under the relief, the high points rubbed bright, a
  // few hairline scratches; the roughness from the same
  const sm = document.createElement('canvas'); sm.width = sm.height = 16; { const x = sm.getContext('2d'); for (let i = 0; i < 256; i++){ const l = 120 + r() * 135 | 0; x.fillStyle = `rgb(${l},${l},${l})`; x.fillRect(i % 16, i / 16 | 0, 1, 1); } }
  const nc = document.createElement('canvas'); nc.width = nc.height = N; const ng = nc.getContext('2d'); ng.imageSmoothingQuality = 'high'; ng.drawImage(sm, 0, 0, N, N); const nz = ng.getImageData(0, 0, N, N).data;
  const cc = document.createElement('canvas'); cc.width = cc.height = N; const cg = cc.getContext('2d'), im = cg.createImageData(N, N), d = im.data, col = new THREE.Color(base);
  const rc = document.createElement('canvas'); rc.width = rc.height = N; const rg = rc.getContext('2d'), rim = rg.createImageData(N, N), rd = rim.data;
  for (let i = 0; i < N * N; i++){ const x = i % N, y = i / N | 0, rr = Math.hypot(x - K, y - K) / K, h = rr > 0.91 ? 1 : hf[i], cav = rr > 0.91 ? 0 : Math.max(0, hb[i] - hf[i]), n = nz[i * 4] / 255, j = i * 4;
    const k = (0.6 + 0.48 * h) * (1 - 1.3 * cav) * (0.82 + 0.25 * n);
    d[j] = 255 * Math.min(1, Math.pow(col.r, 1 / 2.2) * k); d[j + 1] = 255 * Math.min(1, Math.pow(col.g, 1 / 2.2) * k); d[j + 2] = 255 * Math.min(1, Math.pow(col.b, 1 / 2.2) * k); d[j + 3] = 255;
    rd[j] = rd[j + 1] = rd[j + 2] = 255 * (0.46 - 0.2 * h + 0.12 * (1 - n)); rd[j + 3] = 255; }
  cg.putImageData(im, 0, 0); rg.putImageData(rim, 0, 0);
  cg.globalAlpha = 0.18; cg.strokeStyle = '#fff6dc'; for (let i = 0; i < 26; i++){ cg.lineWidth = 0.6 + r(); const a = r() * 6.28, x0 = K + (r() - 0.5) * N * 0.8, y0 = K + (r() - 0.5) * N * 0.8, L = 30 + r() * 140; cg.beginPath(); cg.moveTo(x0, y0); cg.lineTo(x0 + Math.cos(a) * L, y0 + Math.sin(a) * L); cg.stroke(); }
  const map = new THREE.CanvasTexture(cc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const rough = new THREE.CanvasTexture(rc);
  return HN.coinF[v] = { map, rough, nrm: hnNormals(hf, N, N, 0.12 * N / D) }; }
// a coin's body, in mm, its face up at y = its thickness: the field, the rim, the chamfered edge, the reeds round its side, its underside
function hnCoinGeo(v){ const THREE = T.THREE, [D, Tk] = HN_COIN[v], R = D / 2, rim = 0.045 * D, f = 0.1, SEG = 160, pos = [], uv = [], idx = [];
  const ring = (r, y, rr = () => r) => { const o = pos.length / 3; for (let j = 0; j <= SEG; j++){ const a = j / SEG * Math.PI * 2, q = rr(j); pos.push(q * Math.cos(a), y, q * Math.sin(a)); uv.push(0.5 + q * Math.cos(a) / (2 * R), 0.5 - q * Math.sin(a) / (2 * R)); } return o; };
  const strip = (a, b, up) => { for (let j = 0; j < SEG; j++) up ? idx.push(a + j, a + j + 1, b + j, a + j + 1, b + j + 1, b + j) : idx.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1); };
  const prof = [[0, Tk - f]]; for (let i = 1; i <= 16; i++) prof.push([(R - rim - 0.15) * i / 16, Tk - f]); prof.push([R - rim, Tk - 0.025], [R - rim * 0.55, Tk], [R - 0.22, Tk], [R - 0.04, Tk - 0.16]);
  let prev = ring(...prof[0]); for (let i = 1; i < prof.length; i++){ const o = ring(...prof[i]); strip(prev, o, true); prev = o; }
  // the reeds round the side, some 0.75 mm apart, square-cut (with their own segments: four to a reed)
  const top = idx.length, ribs = Math.round(Math.PI * D / 0.75), S2 = ribs * 4, o0 = pos.length / 3; for (const y of [Tk - 0.16, 0.16]) for (let j = 0; j <= S2; j++){ const a = j / S2 * Math.PI * 2, q = R - (j % 4 >= 2 ? 0.06 : 0); pos.push(q * Math.cos(a), y, q * Math.sin(a)); uv.push(0, 0); }
  for (let j = 0; j < S2; j++){ const a = o0 + j, b = o0 + S2 + 1 + j; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  prev = ring(R - 0.04, 0.16); for (const [r_, y] of [[R - 0.22, 0], [R - rim, 0.06], [0, 0.06]]){ const o = ring(r_, y); strip(prev, o, true); prev = o; }   // (the underside: outer ring to inner, so facing down)
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  geo.addGroup(0, top, 0); geo.addGroup(top, idx.length - top, 1); return geo; }
function kopecks(){ if (HN.kop) return HN.kop; const THREE = T.THREE, g = new THREE.Group(), env = hnBrass().envMap;
  [2, 3, 1, 5, 10, 2, 1].forEach(v => { const F = hnCoinFace(v), [D, Tk, , , base] = HN_COIN[v];
    const face = new THREE.MeshStandardMaterial({ map: F.map, normalMap: F.nrm, roughnessMap: F.rough, roughness: 1, metalness: 1, envMap: env, envMapIntensity: 1.6 });
    const edge = new THREE.MeshStandardMaterial({ color: base, roughness: 0.34, metalness: 1, envMap: env, envMapIntensity: 1.6 });
    const c = new THREE.Mesh(hnCoinGeo(v), [face, edge]); c.scale.setScalar(0.001); c.castShadow = c.receiveShadow = true; c.userData.t = Tk * 0.001; g.add(c); });
  g.visible = false; T.scene.add(g); return HN.kop = g; }
// the coins scattered round a point, flat on a surface (a few in a little pile: the pot)
function kopecksAt(p, seed = 3){ const g = kopecks(), r = rng_(seed); let up = 0; g.visible = true; g.children.forEach((c, i) => { const pile = i < 3, a = r() * 6.28, rr = pile ? 0.006 * i : 0.05 + r() * 0.06;
  c.position.set(p.x + (pile ? -0.06 : 0) + Math.cos(a) * rr, p.y + 0.00005 + (pile ? up : 0), p.z + Math.sin(a) * rr); c.rotation.set(0, r() * 6.28, 0); if (pile) up += c.userData.t; }); return g; }
// a plate of latkes: a white plate with a cobalt band, potato pancakes golden-brown with dark lacy edges, a spoon of sour cream on the top one
function latkes(){ if (HN.lat) return HN.lat; const THREE = T.THREE, g = new THREE.Group(), k = 0.001;
  const P = hnProfile([[0, 0, 1], [55, 0, 1], [58, 1.2], [60, 3, 1], [64, 4.5], [88, 10], [95, 14, 1], [96, 15.5], [94.5, 15.5], [87, 11.2], [62, 6.2], [58, 5.4], [0, 5.4, 1]], 0.5);
  const plateG = hnLathe(P, 96, () => [1, 0], () => 1), col = plateG.attributes.color, pos = plateG.attributes.position;
  for (let i = 0; i < pos.count; i++){ const rr = Math.hypot(pos.getX(i), pos.getZ(i)), band = rr > 84 && rr < 89.5 && pos.getY(i) > 8 ? 1 : rr > 92.5 ? 0.6 : 0; col.setXYZ(i, mix(0.96, 0.12, band), mix(0.95, 0.22, band), mix(0.93, 0.62, band)); }
  const plate = new THREE.Mesh(plateG, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.18, clearcoat: 0.6 })); plate.castShadow = plate.receiveShadow = true; plate.scale.setScalar(k); g.add(plate);
  const cakeG = seed => { const r = rng_(seed), R = 30 + r() * 6, ph = [r() * 6, r() * 6, r() * 6], H = 7.5 + r() * 2;
    const Q = hnProfile([[0, 0, 1], [R - 4, 0], [R, 2.5], [R - 1, H - 2], [R - 5, H], [0, H + 0.6, 1]], 0.5);
    const geo = hnLathe(Q, 72, (i, a, rr, y) => [1 + 0.07 * Math.sin(a * 3 + ph[0]) + 0.05 * Math.sin(a * 7 + ph[1]) + 0.04 * Math.sin(a * 13 + ph[2]) + (rr > R - 6 ? 0.05 * (r() - 0.5) : 0), (rr < R - 6 ? 0.6 * (r() - 0.5) : 0)], () => 1);
    const c = geo.attributes.color, p = geo.attributes.position; for (let i = 0; i < p.count; i++){ const rr = Math.hypot(p.getX(i), p.getZ(i)) / R, n = r();
      const edge = hnS(0.7, 1.05, rr), b = 0.75 - 0.4 * edge + 0.15 * (n - 0.5); c.setXYZ(i, 0.78 * b + 0.05, 0.48 * b, 0.16 * b); }
    geo.computeVertexNormals(); return geo; };
  const fried = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), cakes = [];
  [[-22, 12, 0, 0.2], [24, 8, 0, 1.4], [-4, -26, 0, 2.6], [6, 4, 9, 0.9], [-14, -4, 17, 3.8]].forEach(([x, z, y, a], i) => { const m = new THREE.Mesh(cakeG(77 + i * 13), fried);
    m.position.set(x, 5.4 + y, z); m.rotation.set((i % 2 ? 0.08 : -0.06) * (y ? 1 : 0.5), a, (i % 3 ? 0.07 : -0.05) * (y ? 1 : 0.4)); m.castShadow = true; m.scale.setScalar(1); plate.add(m); cakes.push(m); });
  // the sour cream: a big spoonful on the top one, its soft peak folded over, and more on the two others that show; a smear of it on the plate
  // once they are eaten (with the crumbs)
  const creamM = new THREE.MeshPhysicalMaterial({ color: '#f7f3ea', roughness: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.4 });
  const dollop = seed => { const r = rng_(seed), ph = r() * 6, Q = hnProfile([[0, 0, 1], [15, 0], [16.5, 2.2], [15, 5.6], [10.5, 8.6], [5.5, 11.2], [2.4, 13.6], [0.9, 15.6], [0, 16.2, 1]], 0.5);
    const geo = hnLathe(Q, 64, (i, a, rr, y) => [1 + 0.07 * Math.sin(2 * a + ph + y * 0.25) + 0.035 * Math.sin(5 * a + y * 0.4), 0], () => 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++){ const y = p.getY(i), k = hnS(9, 16, y); p.setX(i, p.getX(i) + 3.2 * k); }   // (the peak folded over to one side)
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, creamM); m.castShadow = true; return m; };
  const cream = dollop(3); cream.position.set(1, 8.2, 2); cream.scale.set(1.15, 1.0, 1.15); cakes[4].add(cream);
  for (const [i, x, z, k, a] of [[3, -6, 4, 0.72, 1.2], [1, 4, -3, 0.62, 2.6]]){ const m = dollop(10 + i); m.position.set(x, 8.4, z); m.scale.set(k, k * 0.85, k); m.rotation.y = a; cakes[i].add(m); }
  const crumbs = new THREE.Group(), crumbM = new THREE.MeshStandardMaterial({ color: '#a8702e', roughness: 0.7 }); { const r = rng_(5); for (let i = 0; i < 26; i++){ const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + r() * 1.6, 0), crumbM); const a = r() * 6.28, rr = r() * 48; m.position.set(Math.cos(a) * rr, 6, Math.sin(a) * rr); crumbs.add(m); } }
  { const sm = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10), creamM); sm.scale.set(17, 1.3, 9); sm.position.set(10, 6.2, 14); sm.rotation.y = 0.7; crumbs.add(sm); }
  crumbs.visible = false; plate.add(crumbs); g.visible = false; T.scene.add(g);
  return HN.lat = { g, cakes, crumbs, cream, left(n){ cakes.forEach((c, i) => c.visible = i < n); crumbs.visible = n < 5; } }; }

/* ---------------------------------------------------------------- the cat's eyes in the dark
   The game's cat's eyes shine at night (their own light, as a cat's eyes give back a light); from across the yard they are a pair of points,
   kept a few pixels across, when it looks towards us */
function hnEyes(){ if (HN.eyes) return HN.eyes; const THREE = T.THREE, sp = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: hnGlowTex(), color: '#c8f060', transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false })); s.renderOrder = 7; T.scene.add(s); return s; });
  const W = new THREE.Vector3(), F = new THREE.Vector3(), Qh = new THREE.Quaternion();
  sp[0].onBeforeRender = (r, sc, cam) => { const c = T.cat, M = c.model; for (let i = 0; i < 2; i++){ const e = M ? M.B[i ? 'eyeR' : 'eyeL'] : c.eyes[i], s = sp[i]; e.getWorldPosition(W);
      if (M) F.copy(M.fwd).applyQuaternion(M.B.head.getWorldQuaternion(Qh)); else c.head.getWorldDirection(F);   // (the model's eyes are bones; its head looks along fwd)
      const to = cam.position.clone().sub(W), D = to.length(), facing = hnS(0.15, 0.6, F.dot(to.normalize())), px = 2 * Math.tan(cam.fov * Math.PI / 360) * D / r.getDrawingBufferSize(new THREE.Vector2()).y;
      s.position.copy(W).addScaledVector(to, 0.012); s.scale.setScalar(Math.max(0.025, 7 * px)); s.material.opacity = (HN.eyesOn ?? 0) * facing * c.root.visible; } };
  return HN.eyes = sp; }

/* ================================================================ the film ================================================================
   Eight nights. Outside, from the yard, the cat one step nearer each night: under the window, the chestnut's fork, a limb level with the
   window, the limb's tip, our tin sill, gone (its prints in the sill's snow, the window open a crack); inside, the fourth night and the
   eighth, the cat at last on the sill by the latkes. */
var HN_MEN = () => V(5.4, 8.115, -150.45);                                   // the menorah, on the middle of the inner sill
// the chestnut's limb that reaches towards our window, from the trunk's fork out to its tip, and its thickness along it
var HN_LIMB = [V(10.13, 7.04, -138.04), V(9.19, 8.25, -138.54), V(8.44, 8.65, -139.28), V(7.73, 9.04, -140.07), V(7.12, 9.46, -140.93), V(6.76, 9.37, -142.27), V(6.24, 9.2, -143.54)];
var HN_LIMB_R = [0.3, 0.19, 0.175, 0.16, 0.1, 0.09, 0.08];
var hnOnLimb = (i, f) => vmix(HN_LIMB[i], HN_LIMB[i + 1], f).add(V(0, mix(HN_LIMB_R[i], HN_LIMB_R[i + 1], f) - 0.012, 0));  // a point on top of it
// the three conkers on the sill (the game's own), found once, to be moved aside on the eighth night
function hnConkers(){ if (HN.conk) return HN.conk; const out = []; T.scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.geometry === T.nutGeo && o.position.y > 8 && o.position.y < 8.3 && Math.abs(o.position.z + 150.45) < 0.15) out.push(o); });
  return HN.conk = out.map(o => ({ o, p: o.position.clone() })); }
function hnConkersAt(dx, dz = 0){ for (const c of hnConkers()) c.o.position.copy(c.p).add(V(dx, 0, dz)); }
// the night: dark, snowing gently, the New Year trees in the windows; our window open into the room (the front cut away there), the
// room's lamp on or off, the menorah on the sill and the night's candles in it, the cat away until a shot puts it somewhere
function hnWorld({ fov = 40, tallFov, lamp = false, night = 1, tod = 0.88, snow = true, inside = false }){ world({ S: 0.45, tod, fov, tallFov, lamp, mode: 'window', weather: snow ? 'rain' : 'fair' }); near(inside ? 0.01 : 0.1);
  hnWall();
  if (snow) T.W.cloud = 0;   // (snow falling out of a clear sky, the stars out)
  hnVeil(night, lamp);
  xmasTrees().visible = true; hnHole(true); T.homeWin.userData.glass.opacity = 0.16;   // (the outer casements' glass: less of the sky's grey on it, the room behind it to be seen)
  tinSill(); HN.tin.snow.visible = true; HN.tin.printed.visible = false;
  const M = menorah(); if (!M.grp.parent) T.scene.add(M.grp); M.grp.position.copy(HN_MEN()); candles(); setNight(night);
  dreidel().grp.visible = false; kopecks().visible = false; latkes().g.visible = false; hnConkersAt(0); hnEyes(); HN.eyesOn = 0; HN.lit = null; HN.night = night; window.__catFreeze = true; CAT.t = null; }
// the room behind the sill, seen from the yard: the game lights it with the sky's light, as it lights the yard, so that from outside it
// would show as pale as by day. A veil hung behind the sill, seen only from outside (from in the room it is its back), darkens it to a
// room at night, warmed by the candles: the more of them, the warmer, and on the eighth night ours is the warmest window on the house
function hnVeil(night, lamp){ const THREE = T.THREE; if (!HN.veil){ const c = document.createElement('canvas'); c.width = 256; c.height = 300; const g = c.getContext('2d');
    // (the candles' warmth round the menorah, low in the middle of the window, dying into the room's dark)
    const gr = g.createRadialGradient(128, 230, 4, 128, 220, 230); gr.addColorStop(0, 'rgb(255,170,90)'); gr.addColorStop(0.3, 'rgb(150,80,34)'); gr.addColorStop(0.7, 'rgb(40,20,10)'); gr.addColorStop(1, 'rgb(8,6,6)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 300); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    HN.veil = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.8), new THREE.MeshBasicMaterial({ map: tx, color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
    HN.veil.position.set(T.HOME.x, 8.95, -150.66); HN.veil.renderOrder = 2; T.scene.add(HN.veil); }
  const k = lamp ? 0.9 : hnC(night / 9), m = HN.veil.material; m.color.setScalar(0.06 + 0.3 * k); m.opacity = 0.9; }
// the room's front wall, round the window, ends 3 mm behind the house's front, which from across the yard is no distance at all: the two
// would flicker in and out of each other. It is set back 2 cm, behind the front (inside, it stands 2 cm proud of the wall: unseen)
function hnWall(){ if (HN.wall) return; HN.wall = []; T.scene.traverse(o => { if (!o.isMesh) return; const b = new T.THREE.Box3().setFromObject(o); if (b.isEmpty()) return;
    if (Math.abs(b.max.z + 150.003) < 0.002 && Math.abs(b.min.z + 150.42) < 0.003 && b.min.x > 4.3 && b.max.x < 6.5 && b.min.y >= 7.1 && b.max.y <= 10.2) HN.wall.push(o); });
  for (const o of HN.wall) o.position.z -= 0.02; }
// the candles lit as the night's lighting goes: lit(i) for the candle i nights in, sham for the shamash (each from 0 to 1 as it catches)
var hnCatch = (t, t0) => hnS(t0, t0 + 0.35, t);
/* ---------------------------------------------------------------- the cat, put down, held, looking
   hnCat puts it down at p facing towards q, and the shot settles it before it begins (hnSettle: the game's update run for a second and a
   half, so that it is already sitting on its limb or sill, not settling into it on screen). hnAt runs the game's update for the shot's time
   (breathing, blinking, its ears and tail) and holds it facing as it was put: the game turns a sitting cat to face you when you are near, but
   here a cut must find it as the last shot left it. hnLook turns its head */
function hnCat(p, q, pose = 'sit', where = 'tree'){ catSit(p, q, pose, where); T.cat.root.position.copy(p); CAT.yaw = T.cat.root.rotation.y; CAT.placed = true; }
function hnSettle(){ const c = T.cat, t0 = c.model ? -1.5 : -2; window.__catFreeze = false; for (let k = 0; k < 45; k++){ T.updateCat(1 / 30, k / 30 + t0); c.root.rotation.y = CAT.yaw; } window.__catFreeze = true; c.head.rotation.z = 0; CAT.t = null; }   // (the model's clock running on to the shot's, so its clips carry on into it)
function hnAt(t){ catAt(t); T.cat.root.rotation.y = CAT.yaw; return T.cat.root.position; }
// where it looks: keys [[t0, point or point(t)], ...], each looked at from its t0. The head turns to it as a cat's does, briskly and settling
// (a spring a little short of critical damping), and holds there: the point stays put even as we move (a cat does not follow the lens round
// like an owl). Its angles are worked out in the head's own Euler order (the nod, then the turn), within the game's limits; and the body
// is skinned again after, so the neck goes with the head
function hnLook(keys, t){ let p = null; for (const [t0, q] of keys) if (t >= t0) p = q; if (!p) return; if (typeof p === 'function') p = p(t);
  if (hnNew()){ const M = T.CM, first = !CAT.gz; CAT.gz = CAT.gz || {}; M.lookP = p.clone(); M.lookK = 9;   // (the model: the game's own look, aimed here, turning briskly;
    if (first){ M.lookSnap = true; window.__catFreeze = false; T.updateCat(0, CAT.t ?? t); window.__catFreeze = true; } return; }   //  at a cut, already turned: the frame drawn again with it)
  const c = T.cat, h = c.head; h.parent.updateMatrixWorld(true); const d = h.parent.worldToLocal(p.clone()).sub(h.position).normalize();
  const ax = hnC(Math.atan2(-d.y, d.z), c.cur.hx - 0.9, c.cur.hx + 0.5), ay = hnC(Math.asin(hnC(d.x, -1, 1)), -1.15, 1.15),   // (nodding down no further than the game lets it, or its nose goes into its fur)
    dt = CAT.dtc ?? 1 / 30, w = 11, z = 0.8;
  const G = CAT.gz || (CAT.gz = { x: ax, y: ay, vx: 0, vy: 0 });
  const n = Math.min(240, Math.ceil(dt * 240)), h_ = dt / Math.max(1, n);   // (in steps of at most 1/240 s, so that it holds steady however far the clock jumps)
  for (let i = 0; i < n; i++){ G.vx += (w * w * (ax - G.x) - 2 * z * w * G.vx) * h_; G.x += G.vx * h_; G.vy += (w * w * (ay - G.y) - 2 * z * w * G.vy) * h_; G.y += G.vy * h_; }
  h.rotation.set(G.x, G.y, 0); hnReskin(t); }
function hnReskin(t){ if (hnNew()) return; const st = T.cat.q[0], lie = st && st.pose === 'lie'; T.cat.skin(1 + Math.sin(t * (lie ? 1.3 : 2.2)) * 0.012); }

// the eighth night's sill: the plate (the latkes left on it), the cat by it, the dreidel between them, the conkers moved along; and the camera
// that the eighth night's shot ends on and gimel's begins on, back far enough for all of the cat and the shamash's flame
var HN_PLATE = [5.1, 8.115, -150.4], HN_CATP = [4.87, 8.115, -150.42], HN_DRP = [4.99, 8.115, -150.565];
// the new cat sits where the game sits it: out on the part of the sill that stands proud of the wall, at its end, facing along it to the
// plate and the candles (in the window's recess its back and its tail went into the frame and the wall); the plate before it, the
// dreidel by its left forepaw, where the paw comes down (hnBatNew)
var hnNew = () => !!T.cat.model;
var HN_NEWSILL = { cat: [4.86, 8.115, -150.51], face: [6, 8.115, -150.51], plate: [5.09, 8.115, -150.51], dr: [4.885, 8.115, -150.57] };
var hnSill = () => hnNew() ? { cat: V(...HN_NEWSILL.cat), face: V(...HN_NEWSILL.face), plate: HN_NEWSILL.plate, dr: HN_NEWSILL.dr }
  : { cat: V(...HN_CATP), face: V(4.95, 8.3, -151.6), plate: HN_PLATE, dr: HN_DRP };
var HN_LOOKM = V(5.4, 8.42, -150.45);   // (where the cat looks on the eighth night: aside, at the menorah's flames, not down at the dreidel, which it bats without looking)
var HN_CAMG = { fov: 42, eye: V(5.1, 8.435, -151.3), at: V(5.08, 8.325, -150.45) };
function hnSet8(left){ const S = hnSill(); hnConkersAt(0.66, 0.08); const L = latkes(); L.g.visible = true; L.left(left); L.g.position.set(...S.plate); L.g.rotation.y = 0.4; hnCat(S.cat, S.face, 'sit', 'room'); }
// a phone's tall frame (1080x1920) sees far less across than 16:9 does: the shots whose two subjects sit side by side (the cat on the limb
// and our window; the cat and the menorah on the sill) have a camera of their own for it (hnTall), aiming between the two (hnBetween) or
// at the cat, the dreidel and the plate alone
var hnTall = () => T.camera.aspect < 1;
var HN_CAT1F = 5.9, HN_CAT1Y = 0.14;   // (night one: the lens drawn in to this, in degrees top to bottom, the cat then a third of the frame's height, tall or wide)
// (the new cat, a sixth smaller, drawn in further to stand as high; the aim nearer the wall, which is up in this frame looking down)
var HN_EYESDY = 0.03;
var hnCat1 = () => hnNew() ? { f: 5.1, off: V(0, 0.14, 0.12) } : { f: HN_CAT1F, off: V(0, HN_CAT1Y, 0) };
function hnBetween(e, a, b, w = 0.5){ const da = a.clone().sub(e).normalize(), db = b.clone().sub(e).normalize(); return e.clone().add(da.multiplyScalar(1 - w).add(db.multiplyScalar(w)).multiplyScalar(5)); }
var HN_CAMT = { fov: 42, eye: V(4.94, 8.43, -151.47), at: V(4.96, 8.3, -150.45) };   // (night eight and gimel in a tall frame: the cat, the dreidel and the plate)
var HSHOTS_HN = [
  // 1 · Rīga, December 1984. The yard at night, snowing, the New Year trees in the windows; in on our window, dark among the lit ones; a
  // match, and the shamash and the first candle catch
  { name: 'hn-yard', warm: 60, setup(){ hnWorld({ fov: 30, night: 1 }); },
    cam(u){ const t = hnT(u); setNight(1, i => hnCatch(t, 4.55), hnCatch(t, 3.75)); HN.match = t > 3.25 && t < 4.9 ? hnS(3.25, 3.35, t) * (1 - hnS(4.6, 4.9, t)) : 0; hnMatch(t);
      // (the room dark until the match: a dark window among the lit ones, warmed a little by the match, then by the shamash and the candle)
      const w = 0.5 * (hnCatch(t, 3.75) + hnCatch(t, 4.55)), g = 0.022 * (HN.match || 0), n1 = 0.06 + 0.3 / 9;
      HN.veil.material.color.setRGB(mix(0.02, n1, w) + g, mix(0.022, n1, w) + 0.8 * g, mix(0.03, n1, w) + 0.5 * g);
      // (up and in to our window, level with it, in the first half while the words are up, to be near it when the match is struck; then a slow creep)
      const k = 0.88 * ease(Math.min(1, u / 0.55)) + 0.12 * u;
      // (from a little to the left: the menorah stands behind the window's middle bar, and from in front of it the bar hides the shamash; from
      // here the shamash and the first candle are both in the left pane. And it keeps the camera to the left of the chestnut's limb)
      return hnTall() ? look(vmix(V(3.4, 1.75, -127.5), V(3.85, 8.75, -145.9), k), vmix(V(5.4, 7.0, -150), V(5.3, 8.7, -150.1), k))   // (tall: further back, for all of the window across, so further left as well for the shamash to clear the bar)
        : look(vmix(V(3.4, 1.75, -127.5), V(4.3, 8.75, -147.0), k), vmix(V(5.4, 7.0, -150), V(5.25, 8.58, -150.1), k)); } },
  // 2 · Night one. One candle. One cat. Low in the snow, the cat under our window looking up at it, its eyes shining; up with its look to
  // the window and the one candle
  { name: 'hn-cat1', warm: 60, setup(){ hnWorld({ fov: 10.5, night: 1 }); HN.fov0 = T.camera.fov; HN.eyesOn = 1; hnCat(V(5.75, T.catSurf(5.75, -146.2), -146.2), V(5.4, 8.8, -150), 'sit', 'garden'); },
    cam(u){ const t = hnT(u); setNight(1); hnAt(t); const e = vmix(V(5.37, 8.74, -150.08), V(5.39, 8.7, -150.0), ease(u)); hnLook([[-9, V(5.6, 1.2, -150)], [0.7, V(5.38, 8.72, -150.04)]], t);   // (looking at the wall ahead, then up at the window)   // (from between the double window's panes, looking down)
      // (then, once it has looked up, the lens drawn in on it, nine metres down, till it stands a third of the frame high: the shine let
      // go as its eyes come near, for the slits in them)
      const z = ease(hnC((u - 0.3) / 0.62)), C1 = hnCat1(); T.camera.fov = HN.fov0 * Math.pow(C1.f / HN.fov0, z); T.camera.updateProjectionMatrix(); HN.eyesOn = 1 - hnS(0.3, 0.8, z);
      return look(e, follow(t, 2, 0.08).add(C1.off.clone().multiplyScalar(z))); } },
  // 3 · Two. The chestnut's fork, the cat sitting in it, two candles in our window across the yard
  { name: 'hn-two', setup(){ hnWorld({ fov: 34, tallFov: 56, night: 2 }); hnCat(hnOnLimb(1, 0.05), V(5.4, 8.9, -150), 'sit', 'roofs'); },   // ('roofs': sitting still where it is put, not turned to the bark as a climbing cat is)
    cam(u){ const t = hnT(u); hnAt(t); hnLook([[-9, V(5.4, 8.9, -150)]], t); const e = vmix(V(10.45, 9.25, -136.55), V(10.3, 9.22, -136.8), ease(u));
      return look(e, hnTall() ? hnBetween(e, T.cat.root.position.clone().add(V(0, 0.1, 0)), V(5.4, 8.7, -150)) : V(6.5, 7.4, -148)); } },
  // 4 · Three. Up the limb, level with our window, three candles
  { name: 'hn-three', setup(){ hnWorld({ fov: 34, tallFov: 56, night: 3 }); hnCat(hnOnLimb(3, 0.1), V(5.4, 8.9, -150), 'sit', 'tree'); },
    cam(u){ const t = hnT(u); hnAt(t); hnLook([[-9, V(5.4, 8.9, -150)]], t); const e = vmix(V(8.95, 9.95, -137.9), V(8.8, 9.9, -138.2), ease(u));
      return look(e, hnTall() ? hnBetween(e, T.cat.root.position.clone().add(V(0, 0.1, 0)), V(5.4, 8.7, -150)) : V(5.9, 8.5, -148.5)); } },
  // 5 · Night four, inside, the desk lamp on: along the sill from the latkes past the menorah's four candles and the conkers to the cactus (the
  // plate and the conkers where they are on the eighth night)
  { name: 'hn-sill4', setup(){ hnWorld({ fov: 40, night: 4, lamp: true, inside: true }); hnConkersAt(0.66, 0.08); const L = latkes(); L.g.visible = true; L.left(5); L.g.position.set(...hnSill().plate); L.g.rotation.y = 0.4; },
    cam(u){ setNight(4); const k = ease(u), x = mix(5.04, 5.74, k); return look(V(x, 8.4, mix(-151.08, -151.18, k)), V(x + 0.08, 8.33, -150.45)); } },   // (near enough for the latkes, far enough for the menorah's flames)
  // 6 · Shin. On the desk, the dreidel among the kopecks: it spins, wobbles and falls on shin. Put one in
  { name: 'hn-dreidel', setup(){ hnWorld({ fov: 30, night: 4, lamp: true, inside: true }); kopecksAt(V(4.82, 7.95, -151.42), 5); dreidelSpin(V(4.9, 7.95, -151.36), 0.25, 2.05, 3, 0.95); },
    cam(u){ const t = hnT(u); setNight(4); dreidelAt(t); const k = ease(hnC((t - 1.6) / 1.4));
      return look(vmix(V(5.0, 8.07, -151.51), V(4.975, 8.125, -151.47), k), hnTall() ? vmix(V(4.89, 7.968, -151.37), V(4.922, 7.962, -151.346), k) : V(4.89, 7.968, -151.37)); } },   // (tall: on to the fallen dreidel, which lies out to one side)
  // 7 · Over the menorah and out through the glass: two green eyes from the limb. The band stops
  // (the new cat, lower lying than the old, a little higher: seen along the limb from below, the limb's top before it shows as a white
  // edge, and its fore paws showed under that edge, in its shadow on the limb)
  { name: 'hn-eyes', setup(){ hnWorld({ fov: 11, night: 4, inside: true }); HN.eyesOn = 1; hnCat(hnOnLimb(4, 0.45).add(V(0, hnNew() ? HN_EYESDY : 0, 0)), V(5.4, 8.6, -150.5), 'lie', 'tree'); },
    cam(u){ const t = hnT(u); setNight(4); hnAt(t); const e = vmix(V(5.33, 8.62, -153.0), V(5.34, 8.62, -152.75), ease(u)), c = T.cat.root.position; hnLook([[-9, V(5.335, 8.62, -152.9)]], t); return look(e, V(c.x, c.y - mix(0.72, 0.62, ease(u)), c.z)); } },   // (from the back of the room: the flames low in the frame, the cat high)
  // 8 · Five. The limb's tip, the cat crouched to spring
  { name: 'hn-five', setup(){ hnWorld({ fov: 32, tallFov: 56, night: 5 }); HN.eyesOn = 1; hnCat(hnOnLimb(5, 0.75), V(5.4, 8.9, -150), 'sit', 'tree'); },
    cam(u){ const t = hnT(u); hnAt(t); hnLook([[-9, V(5.4, 8.6, -150)]], t); const e = vmix(V(10.5, 10.15, -138.5), V(10.3, 10.1, -138.8), ease(u));
      return look(e, hnTall() ? hnBetween(e, T.cat.root.position.clone().add(V(0, 0.1, 0)), V(5.4, 8.7, -150)) : V(6.2, 9.1, -146.2)); } },
  // 9 · Six. On our tin sill, outside, its nose to the glass
  { name: 'hn-six', setup(){ hnWorld({ fov: 30, night: 6 }); HN.eyesOn = 0; const y = HN.tin.y(5.05); hnCat(V(5.05, y, -149.9), V(6.5, y, -149.9), 'sit', 'roofs'); },
    cam(u){ const t = hnT(u); hnAt(t); hnLook([[-9, V(5.4, 8.45, -150.45)]], t); return look(vmix(V(6.55, 8.75, -146.9), V(6.45, 8.73, -147.1), ease(u)), V(5.25, 8.55, -150.1)); } },
  // 10 · Seven. The sill empty, the prints in its snow; the window open a crack
  { name: 'hn-seven', setup(){ hnWorld({ fov: 30, night: 7 }); HN.tin.snow.visible = false; HN.tin.printed.visible = true; T.winOpen.target = T.winOpen.v = 0.3; },   // (open far enough for the gap to show)
    cam(u){ setNight(7); return look(vmix(V(6.55, 8.75, -146.9), V(6.3, 8.7, -147.5), ease(u)), V(5.25, 8.5, -150.1)); } },
  // 11 · Night eight, all the candles: down the sill past the cactus, the conkers and the menorah to the cat by the plate, one latke left on
  // it, the cat looking aside at the candles. It ends where the next shot begins (HN_CAMG)
  { name: 'hn-eight', setup(){ hnWorld({ fov: HN_CAMG.fov, night: 8, inside: true }); hnSet8(1); dreidelSpin(V(...hnSill().dr), 99, 2.05, 1, 1.75); },
    cam(u){ const t = hnT(u); setNight(8); hnAt(t); dreidelAt(t); hnLook([[-9, HN_LOOKM]], t);
      const k = ease(u), G = hnTall() ? HN_CAMT : HN_CAMG; return look(vmix(V(5.95, 8.46, -151.32), G.eye, k), vmix(V(5.86, 8.31, -150.45), G.at, k)); } },
  // 12 · Gimel. The cat bats the dreidel: it spins, wobbles and falls on gimel
  { name: 'hn-gimel', setup(){ hnWorld({ fov: HN_CAMG.fov, night: 8, inside: true }); hnSet8(1); dreidelSpin(V(...hnSill().dr), 0.45, 2.05, 1, 1.75); },
    cam(u){ const t = hnT(u); setNight(8); hnAt(t); hnBat(t, 0.12); dreidelAt(t); hnLook([[-9, HN_LOOKM]], t);
      const G = hnTall() ? HN_CAMT : HN_CAMG; return look(vmix(G.eye, G.eye.clone().add(V(-0.01, -0.006, 0.035)), ease(u)), G.at); } },   // (only edging in: all of the cat and the menorah's flames stay in)
  // 13 · The plate empty, the dreidel on its side; the cat licking its chops
  { name: 'hn-plate', setup(){ hnWorld({ fov: 42, night: 8, inside: true }); hnSet8(0); dreidelSpin(V(...hnSill().dr), -9, 2.05, 1, 1.75); },
    cam(u){ const t = hnT(u); setNight(8); hnAt(t); dreidelAt(t); hnLook([[-9, V(4.98, 8.43, -151.36)]], t); hnLick(t); const x = hnTall() ? -0.07 : 0; return look(vmix(V(4.98 + x, 8.43, -151.36), V(4.99 + x, 8.425, -151.31), ease(u)), V(5.07 + x, 8.335, -150.45)); } },   // (all of the cat, ears and all)
  // 14 · Out of the window and back across the yard: nine flames in ours among the New Year trees, the cat beside them, the snow falling on
  // the chestnut. In May the chestnut lights its candles; in December, we light ours. Happy Hanukkah!
  { name: 'hn-end', warm: 60, setup(){ hnWorld({ fov: 32, night: 8 }); hnConkersAt(0.66, 0.08); const S = hnSill(), L = latkes(); L.g.visible = true; L.left(0); L.g.position.set(...S.plate);
      hnCat(S.cat, hnNew() ? S.face : V(5.4, 8.5, -148), 'sit', 'room'); },
    cam(u){ const t = hnT(u); setNight(8); hnAt(t); hnLook([[-9, V(5.55, 8.85, -147.6)]], t); const k = ease(hnC(u * 1.1)); return look(vmix(V(5.55, 8.85, -147.6), V(9.5, 3.0, -122.5), k), vmix(V(5.35, 8.6, -150.2), V(6.8, 7.6, -146), k)); } },
];
// the match: a flare at the shamash, then its small flame, carried to the first candle
function hnMatch(t){ const K = candles(); if (!HN.matchS){ const THREE = T.THREE; HN.matchS = new THREE.Sprite(new THREE.SpriteMaterial({ map: hnGlowTex(), color: '#ffc070', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false })); HN.matchS.frustumCulled = false; HN.matchS.renderOrder = 6; T.scene.add(HN.matchS); }   // (drawn after the veil, as the flames are, or from the yard the veil dims it to nothing)
  const s = HN.matchS, a = K.C[8].fl.getWorldPosition(new T.THREE.Vector3()), b = K.C[0].fl.getWorldPosition(new T.THREE.Vector3()), k = hnS(3.9, 4.5, t);
  s.position.copy(a.lerp(b, k)).add(V(0, 0.01, -0.03)); const flare = hnS(3.25, 3.3, t) * (1 - hnS(3.3, 3.6, t)); s.material.opacity = (HN.match || 0) * (0.5 + 0.5 * flare);
  s.scale.setScalar(0.08 + 0.35 * flare); }
// a paw at the dreidel: the cat's right foreleg lifted, the elbow bent; swept in against the dreidel's side and on through, setting it spinning
// (t0 + 0.33, as dreidelSpin has it), and put down again. The strike's angles are those that bring the paw to the dreidel where it stands
// (the shoulder 0.4 forward and 0.3 out, from its sitting stance)
var HN_BAT = [[0, 0, 0, 0, 0], [0.18, -0.9, -0.12, 1.0, 0.5], [0.3, -0.4, -0.3, 0.1, 0.1], [0.36, -0.42, -0.36, 0.12, 0.1], [0.65, 0, 0, 0, 0]];   // (s; shoulder forward, out; elbow; wrist)
function hnBat(t, t0){ if (hnNew()) return hnBatNew(t, t0); const L = T.cat.F[0], s = t - t0; L.s.rotation.z = 0; if (s <= 0 || s >= 0.65) return; let i = 0; while (i < HN_BAT.length - 2 && s > HN_BAT[i + 1][0]) i++;
  const [ta, ...A] = HN_BAT[i], [tb, ...B] = HN_BAT[i + 1], k = hnS(ta, tb, s), v = A.map((a, j) => mix(a, B[j], k));
  L.s.rotation.x += v[0]; L.s.rotation.z = v[1]; L.e.rotation.x += v[2]; L.w.rotation.x += v[3]; L.paw.rotation.x -= v[0] + v[2] + v[3]; }
// the new cat's paw at the dreidel: its left foreleg (the shoulder and the elbow solved together, hnIK) takes the wrist up and out, in
// through the dreidel's side and down again, on the old cat's timings. The pack's swipes are made standing, at a face's height: over a
// sitting cat they go higher still, never down to the sill. Its keys: (s; forward, left, up), added to where the wrist rests in the sit
var HN_BATN = [[0, 0, 0, 0], [0.18, 0.04, 0.05, 0.06], [0.3, 0.085, 0.058, -0.004], [0.36, 0.09, 0.028, 0], [0.65, 0, 0, 0]];
function hnBatNew(t, t0){ const s = t - t0; if (s <= 0 || s >= 0.65) return; const B = T.cat.model.B, R = T.cat.root; let i = 0; while (i < HN_BATN.length - 2 && s > HN_BATN[i + 1][0]) i++;
  const [ta, ...a] = HN_BATN[i], [tb, ...b] = HN_BATN[i + 1], k = hnS(ta, tb, s), d = a.map((x, j) => mix(x, b[j], k)), y = R.rotation.y;
  R.updateMatrixWorld(true); hnIK(B.hip_fL, B.leg_fL, B.foot_fL, B.foot_fL.getWorldPosition(V()).addScaledVector(V(Math.sin(y), 0, Math.cos(y)), d[0]).addScaledVector(V(Math.cos(y), 0, -Math.sin(y)), d[1]).add(V(0, d[2], 0))); }
// two bones (up, lo) bent and swung so that the end of the second (wr's root) comes to tgt: the elbow first, to the reach the law of
// cosines asks, in the plane it bends in; then the whole about the shoulder onto the target. Each turn in the world (T.cmTurn)
function hnIK(up, lo, wr, tgt){ const Q = T.THREE.Quaternion, A = up.getWorldPosition(V()), E = lo.getWorldPosition(V()), C = wr.getWorldPosition(V());
  const l1 = A.distanceTo(E), l2 = E.distanceTo(C), d = hnC(A.distanceTo(tgt), Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4);
  const ea = A.clone().sub(E), ec = C.clone().sub(E), n = ec.clone().cross(ea); if (n.lengthSq() < 1e-12) return;
  T.cmTurn(lo, new Q().setFromAxisAngle(n.normalize(), ea.angleTo(ec) - Math.acos(hnC((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1))));
  T.cmTurn(up, new Q().setFromUnitVectors(wr.getWorldPosition(V()).sub(A).normalize(), tgt.clone().sub(A).normalize())); }
// licking its chops, done with the latkes: the tongue out over the upper lip and away to the side, twice, the eyes half shut, the chin up a
// little with each lick (licks: their start times; each 0.42 s)
function hnTongue(){ if (HN.tongue) return HN.tongue; const THREE = T.THREE, g = new THREE.SphereGeometry(1, 20, 12).scale(0.0064, 0.0019, 0.0095).translate(0, 0, 0.0095), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 18 * p.getZ(i) ** 2);   // (curling up towards its tip)
  g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e7a0a8', roughness: 0.38 })); m.position.set(0, -0.0275, 0.036); m.visible = false; T.cat.head.add(m); return HN.tongue = m; }
function hnLick(t, licks = [0.3, 1.0]){ if (hnNew()) return hnLickNew(t, licks); const m = hnTongue(); let e = 0, s = 0, sd = 1;
  licks.forEach((t0, i) => { const k = (t - t0) / 0.42; if (k > 0 && k < 1){ e = Math.sin(Math.PI * k); s = k; sd = i % 2 ? -1 : 1; } });
  m.visible = e > 0.02; m.scale.set(1, 1, 0.15 + 0.85 * e); m.rotation.set(mix(0.55, -0.55, s), sd * mix(0.55, -0.35, s), 0);   // (out and down from under the lip, then up and across it)
  const h = T.cat.head; h.rotation.x -= 0.07 * e; hnReskin(t); for (const ey of T.cat.eyes) ey.scale.y = Math.min(ey.scale.y, 1 - 0.5 * e); }
// the new cat's own tongue (its bones: the jaw, mouth, and tongue_01..03 on it), the same licks: the jaw a little open, the tongue slid out
// from under the upper lip, its tip curled up over it and swept across, the eyes half shut, the chin up a little. Done each frame on the
// pose the clips give (catModelPost puts every bone back as they left it before anything is done by hand)
function hnLickNew(t, licks){ const K = T.cat.model, B = K.B, R = T.cat.root, Q = T.THREE.Quaternion; let e = 0, s = 0, sd = 1;
  licks.forEach((t0, i) => { const k = (t - t0) / 0.42; if (k > 0 && k < 1){ e = Math.sin(Math.PI * k); s = k; sd = i % 2 ? -1 : 1; } });
  if (e < 0.002) return;
  const ax = () => { const F = K.fwd.clone().applyQuaternion(B.head.getWorldQuaternion(new Q())), L = V(0, 1, 0).cross(F).normalize(); return { F, L, U: F.clone().cross(L).normalize() }; };
  T.cmTurn(B.head, new Q().setFromAxisAngle(ax().L, -0.07 * e)); const { F, L, U } = ax();
  T.cmTurn(B.mouth, new Q().setFromAxisAngle(L, 0.2 * e));
  const t1 = B.tongue_01; t1.position.copy(t1.parent.worldToLocal(t1.getWorldPosition(V()).addScaledVector(F, 0.05 * e).addScaledVector(U, 0.004 * e))); t1.updateMatrixWorld(true);
  T.cmTurn(t1, new Q().setFromAxisAngle(U, sd * mix(0.4, -0.4, s) * e)); T.cmTurn(B.tongue_02, new Q().setFromAxisAngle(L, mix(-0.25, -0.55, s) * e)); T.cmTurn(B.tongue_03, new Q().setFromAxisAngle(L, mix(-0.45, -0.85, s) * e));
  for (const sn of ['L', 'R']) if (K.blink[sn]) B['eyelid' + sn].quaternion.slerp(B['eyelid' + sn].quaternion.clone().multiply(K.blink[sn]), 0.5 * e); }
SHOTS = SHOTS.concat(HSHOTS_HN);
window.SHOT_BEGIN = async (i, s) => { if (s) CUR = s; const sh = SHOTS[i]; xmasTrees(); window.__catFreeze = true; CAT.tPrev = null; CAT.placed = false; CAT.gz = null; if (HN.tongue) HN.tongue.visible = false;
  if (hnNew()) Object.assign(T.CM, { lookP: null, lookK: 0, lookSnap: false });
  await sh.setup(); if (CAT.placed) hnSettle();
  window.__camLock = sh.cam ? () => { const tt = hnT(U.u); CAT.dtc = CAT.tPrev == null ? 1 / 30 : Math.max(0, tt - CAT.tPrev); CAT.tPrev = tt; return sh.cam(U.u, U.f); } : null; };
window.SHOT_END = () => { T.keys.clear(); T.mode = 'free'; near(0.1); T.winOpen.target = T.winOpen.v = 0; hnHole(false); if (HN.matchS) HN.matchS.material.opacity = 0; };
