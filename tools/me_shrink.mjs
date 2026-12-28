// Makes models/me.glb, me at twelve on the Orlyonok, from two "Game-ready GLB" exports of my Humanoit project (Kashtan Me 12):
//   node tools/me_shrink.mjs <me.glb> /tmp/me.glb <folder with node_modules/{three,meshoptimizer}> scalp=#15110f tops=tee,knit,flannel wardrobe=<folder with knit.glb>
//   node tools/me_pack.mjs <the same folder with node_modules> /tmp/me.glb     (needs cwebp; then copy it to models/me.glb)
// Adapted from tools/shrink-character.mjs in github.com/rioffe/riga-downhill; what is new here is the unruly hair (tousle) and the
// glasses. The T-shirt is the export's own; the sweater comes from knit.glb, the same body in the Slouch knit, and the checked shirt is that
// shape with a collar. Needs ffmpeg for the textures. Keeps only what the camera can see: no teeth, of the 51 facial shapes only a blink and a smile (FACES), no skin far
// underneath the clothes. The exports and the project hold Epic's MetaHuman material: they are never committed, nor is models/me.glb.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [src, out, deps, ...opts] = process.argv.slice(2), lite = opts.includes('lite'), num = (k, d) => +(opts.find(o => o.startsWith(k + '='))?.split('=')[1] ?? d), S_ = num('size', 1), GIRTH = num('girth', 1), HEAD = num('head', 1), few = (a, b) => lite ? b : a, req = createRequire(resolve(deps, 'x.js'));
const THREE = await import(pathToFileURL(req.resolve('three')).href.replace('three.cjs', 'three.module.js'));
const { MeshoptSimplifier: S } = await import(pathToFileURL(req.resolve('meshoptimizer')).href);
await S.ready;

// ---- read
let J, bin; const open = f => { const buf = readFileSync(f), jl = buf.readUInt32LE(12); J = JSON.parse(buf.subarray(20, 20 + jl)); bin = buf.subarray(28 + jl); }; open(src);
const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
function read(i) {
  const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = TYPES[a.componentType], n = SIZE[a.type], w = T.BYTES_PER_ELEMENT, stride = v.byteStride || n * w, o = (v.byteOffset || 0) + (a.byteOffset || 0), r = new Float32Array(a.count * n);
  const k = a.normalized ? { 5121: 255, 5123: 65535, 5120: 127, 5122: 32767 }[a.componentType] : 1, dv = new DataView(bin.buffer, bin.byteOffset), get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
  for (let e = 0; e < a.count; e++) for (let c = 0; c < n; c++) r[e * n + c] = dv[get](o + e * stride + c * w, true) / k;
  return r;
}
const world = [], M4 = () => new THREE.Matrix4();
(function walk(i, p) { const n = J.nodes[i], m = n.matrix ? M4().fromArray(n.matrix) : M4().compose(new THREE.Vector3(...n.translation || [0, 0, 0]), new THREE.Quaternion(...n.rotation || [0, 0, 0, 1]), new THREE.Vector3(...n.scale || [1, 1, 1])); world[i] = p.clone().multiply(m); for (const c of n.children || []) walk(c, world[i]); })(J.scenes[0].nodes[0], M4());
for (const r of J.scenes[0].nodes.slice(1)) world[r] = M4();
const joints = J.skins[0].joints, bone = joints.map(i => J.nodes[i].name.replace(/^mixamorig:?/, '')), at = Object.fromEntries(bone.map((b, i) => [b, new THREE.Vector3().setFromMatrixPosition(world[joints[i]])]));
{ let worst = 0; for (const s of J.skins) { if (s.joints.join() !== joints.join()) throw Error('skins differ'); const ib = read(s.inverseBindMatrices); s.joints.forEach((q, i) => { const m = world[q].clone().multiply(M4().fromArray(ib, i * 16)).elements; for (let k = 0; k < 16; k++) worst = Math.max(worst, Math.abs(m[k] - (k % 5 ? 0 : 1))); }); } console.log('rest pose vs bind pose, largest difference', worst.toFixed(5)); if (worst > .01) throw Error('The export is posed; expected a neutral pose.'); }

/** Expressions: of the 51 shapes the export's face has, the few the game needs, mixed into one each. */
const FACES = { blink: { eyeBlinkLeft: 1, eyeBlinkRight: 1 }, smile: { mouthSmileLeft: .62, mouthSmileRight: .55, mouthDimpleLeft: .12, mouthDimpleRight: .12, cheekSquintLeft: .4, cheekSquintRight: .4, eyeSquintLeft: .25, eyeSquintRight: .25 } }, FN = Object.keys(FACES).length;
/** Adds an accessor's offsets, times k, to `to`; the export stores most as only the vertices that move. */
function offsets(i, k, to, at, step) {
  const a = J.accessors[i], add = (e, x, y, z) => { const o = e * step + at; to[o] += x * k; to[o + 1] += y * k; to[o + 2] += z * k; };
  if (a.bufferView != null) { const d = read(i); for (let e = 0; e < a.count; e++) add(e, d[e * 3], d[e * 3 + 1], d[e * 3 + 2]); }
  if (a.sparse) { const { count, indices: x, values: y } = a.sparse, dv = new DataView(bin.buffer, bin.byteOffset), xo = (J.bufferViews[x.bufferView].byteOffset || 0) + (x.byteOffset || 0), yo = (J.bufferViews[y.bufferView].byteOffset || 0) + (y.byteOffset || 0), w = TYPES[x.componentType].BYTES_PER_ELEMENT, get = { 1: 'getUint8', 2: 'getUint16', 4: 'getUint32' }[w];
    if (a.bufferView != null || a.componentType !== 5126) throw Error('sparse offsets over a base, or not floats'); for (let e = 0; e < count; e++) add(dv[get](xo + e * w, true), ...[0, 4, 8].map(b => dv.getFloat32(yo + e * 12 + b, true))); }
}
/** One primitive as plain arrays, everything skinned to the shared skeleton. */
const mix = opts.find(o => o.startsWith('face='))?.slice(5).split(':'), onlyHair = opts.includes('only=hair');
function part(meshName, matName) {
  const out = part_(meshName, matName); if (!mix || !/body|eye|brow|lashes/i.test(meshName)) return out;
  const keep = [J, bin]; open(mix[0]); const other = part_(meshName, matName); [J, bin] = keep;
  out.forEach((g, i) => { const o = other[i]; if (o?.pos.length !== g.pos.length) throw Error(`${meshName} differs between the two exports`); for (const k of ['pos', 'nor']) for (let q = 0; q < g[k].length; q++) g[k][q] += (o[k][q] - g[k][q]) * +mix[1]; }); return out;
}
function part_(meshName, matName) {
  const node = J.nodes.find(n => n.name === meshName && n.mesh != null), out = [], ni = J.nodes.indexOf(node);
  for (const p of J.meshes[node.mesh].primitives) {
    const mat = J.materials[p.material]; if (matName && mat.name !== matName) continue;
    if ((mat.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1) === 0) continue; // hidden in the editor
    const A = p.attributes, g = { mat, pos: read(A.POSITION), nor: read(A.NORMAL), uv: read(A.TEXCOORD_0), col: A.COLOR_0 != null ? read(A.COLOR_0) : null, colN: A.COLOR_0 != null ? SIZE[J.accessors[A.COLOR_0].type] : 0, idx: Uint32Array.from(read(p.indices)) };
    const n = g.pos.length / 3, shapes = J.meshes[node.mesh].extras?.targetNames;
    if (p.targets && /body|brow|lashes/i.test(meshName)) { g.mo = new Float32Array(n * FN * 6); Object.values(FACES).forEach((f, q) => { for (const [s, k] of Object.entries(f)) { const t = p.targets[shapes.indexOf(s)]; if (!t) throw Error('no ' + s); offsets(t.POSITION, k, g.mo, q * 6, FN * 6); if (t.NORMAL != null) offsets(t.NORMAL, k, g.mo, q * 6 + 3, FN * 6); } }); }
    if (A.JOINTS_0 != null) { g.ji = read(A.JOINTS_0); g.jw = read(A.WEIGHTS_0); }
    else { const h = bone.indexOf('Head'), m = world[ni], nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(); g.ji = new Float32Array(n * 4); g.jw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { v.fromArray(g.pos, i * 3).applyMatrix4(m).toArray(g.pos, i * 3); v.fromArray(g.nor, i * 3).applyMatrix3(nm).normalize().toArray(g.nor, i * 3); g.ji[i * 4] = h; g.jw[i * 4] = 1; }
      if (g.mo) for (let i = 0; i < g.mo.length; i += 6) v.fromArray(g.mo, i).applyMatrix3(new THREE.Matrix3().setFromMatrix4(m)).toArray(g.mo, i); }
    out.push(g);
  }
  return out;
}
const vertexColor = (g, k = 1) => { const n = g.pos.length / 3, f = g.mat.pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1], c = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) c[i * 3 + q] = Math.min(1, f[q] * k * (g.col ? g.col[i * g.colN + q] : 1)); g.col = c; g.colN = 3; return g; };
const keepTris = (g, f) => { const o = []; for (let i = 0; i < g.idx.length; i += 3) if (f(g.idx[i], g.idx[i + 1], g.idx[i + 2])) o.push(g.idx[i], g.idx[i + 1], g.idx[i + 2]); g.idx = Uint32Array.from(o); return g; };
function compact(g, smooth = false) { // also welds vertices that are identical in every attribute; on smooth surfaces normals needn't match
  const map = new Map(), n = g.pos.length / 3, to = new Int32Array(n).fill(-1), from = [], q = (a, s, i, k) => { let r = ''; for (let c = 0; c < s; c++) r += Math.round(a[i * s + c] * k) + ','; return r; };
  g.idx = g.idx.map(i => { if (to[i] < 0) { const key = q(g.pos, 3, i, 1e5) + (smooth ? '' : q(g.nor, 3, i, 60)) + q(g.uv, 2, i, 2048) + (g.col ? q(g.col, g.colN, i, 100) : '') + (g.mo ? q(g.mo, FN * 6, i, 2e3) : ''); let t = map.get(key); if (t == null) { t = from.length; map.set(key, t); from.push(i); } to[i] = t; } return to[i]; });
  const pick = (a, s) => { const r = new Float32Array(from.length * s); from.forEach((f, i) => { for (let c = 0; c < s; c++) r[i * s + c] = a[f * s + c]; }); return r; };
  g.pos = pick(g.pos, 3); g.nor = pick(g.nor, 3); g.uv = pick(g.uv, 2); g.ji = pick(g.ji, 4); g.jw = pick(g.jw, 4); if (g.col) g.col = pick(g.col, g.colN); if (g.mo) g.mo = pick(g.mo, FN * 6); return g;
}
function join_(list) { const r = { idx: [], base: 0 }, keys = ['pos', 'nor', 'uv', 'ji', 'jw', ...(list[0].col ? ['col'] : []), ...(list.every(g => g.mo) ? ['mo'] : [])]; for (const k of keys) { r[k] = new Float32Array(list.reduce((s, g) => s + g[k].length, 0)); let o = 0; for (const g of list) { r[k].set(g[k], o); o += g[k].length; } } for (const g of list) { for (const i of g.idx) r.idx.push(i + r.base); r.base += g.pos.length / 3; } r.idx = Uint32Array.from(r.idx); r.colN = list[0].colN; return r; }
/** The legs as they are on the pedals, for the simplifier to judge by: standing, they are so straight that it leaves long thin triangles down across the knee, which stand up as teeth when it bends. */
function pedalling(g) {
  const out = g.pos.slice(), X = new THREE.Vector3(1, 0, 0), M = {};
  for (const S of ['Left', 'Right']) { const about = (c, a) => new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).multiply(new THREE.Matrix4().makeRotationAxis(X, a)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)); M[S + 'UpLeg'] = about(joint[S + 'UpLeg'], -1.25); M[S + 'Leg'] = M[S + 'Foot'] = M[S + 'ToeBase'] = M[S + 'UpLeg'].clone().multiply(about(joint[S + 'Leg'], 1.6)); }
  const v = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i < out.length; i += 3) { q.set(0, 0, 0); let sum = 0; for (let c = 0; c < 4; c++) { const w = g.jw[i / 3 * 4 + c]; if (!w) continue; v.fromArray(g.pos, i); const m = M[bone[g.ji[i / 3 * 4 + c]]]; if (m) v.applyMatrix4(m); q.addScaledVector(v, w); sum += w; } q.multiplyScalar(1 / sum).toArray(out, i); }
  return out;
}
const joint = at;
function simplify(g, tris, weights = .5, smooth = false, pose = null) {
  compact(g, smooth); const before = g.idx.length / 3; if (before <= tris) return g;
  const n = g.pos.length / 3, K = g.mo ? 5 + FN * 3 : 5, at = new Float32Array(n * K); // (what moves in an expression counts too, so the lids, folded away when open, keep enough to close with)
  for (let i = 0; i < n; i++) { at.set(g.nor.subarray(i * 3, i * 3 + 3), i * K); at.set(g.uv.subarray(i * 2, i * 2 + 2), i * K + 3); if (g.mo) for (let q = 0; q < FN; q++) at.set(g.mo.subarray((i * FN + q) * 6, (i * FN + q) * 6 + 3), i * K + 5 + q * 3); }
  const [idx, err] = S.simplifyWithAttributes(g.idx, pose ? pose(g) : g.pos, 3, at, K, Array.from({ length: K }, (_, i) => i < 5 ? weights : 3), null, tris * 3, few(.02, .06), []);
  g.idx = idx; console.log('  simplified', before, '->', idx.length / 3, 'error', err.toFixed(4)); return compact(g, smooth);
}
const islands = (g, every) => { compact(g); const p = Array.from({ length: g.pos.length / 3 }, (_, i) => i), f = i => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; }; for (let i = 0; i < g.idx.length; i += 3) { p[f(g.idx[i])] = f(g.idx[i + 1]); p[f(g.idx[i + 1])] = f(g.idx[i + 2]); } const id = new Map(); return compact(keepTris(g, a => { const r = f(a); if (!id.has(r)) id.set(r, id.size); return id.get(r) % every === 0; })); };

// The shirt gets the game's own painted texture: u runs around the chest (the number, in the middle, goes on the back), v from hem to collar.
// Sleeves and hems sample a plain patch and the collar samples the contrast stripe along the texture's top edge.
/** The pattern goes round the body as paper round a tube, so where the cloth turns in towards the armpits a stripe smeared into a wedge. There it's laid out afresh, every triangle its true size and shape, held by the good part around it. */
function unsmear(g, body, H) {
  const n = g.pos.length / 3, id = new Map(), ref = Int32Array.from({ length: n }, (_, i) => { if (!body(i)) return -1; const k = [0, 1, 2].map(c => Math.round(g.pos[i * 3 + c] * 2e3)).join(); if (!id.has(k)) id.set(k, i); return id.get(k); });
  const T = [], P = [0, 1, 2].map(() => new THREE.Vector3()), e = new THREE.Vector3(), f = new THREE.Vector3(), SV = .9 / H; let area = 0, turn = 0;
  for (let t = 0; t < g.idx.length; t += 3) { const r = [0, 1, 2].map(k => ref[g.idx[t + k]]); if (r.some(x => x < 0) || new Set(r).size < 3) continue; const u = r.map(i => g.uv[i * 2]); if (Math.max(...u) - Math.min(...u) > .5) continue;
    r.forEach((i, k) => P[k].fromArray(g.pos, i * 3)); e.subVectors(P[1], P[0]); f.subVectors(P[2], P[0]); const l = e.length(), x = f.dot(e) / l, y = Math.sqrt(Math.max(0, f.lengthSq() - x * x)); if (l * y < 1e-8) continue; T.push({ r, q: [[0, 0], [l, 0], [x, y]] }); }
  // the scale round the body is that of the chest and back, where the tube fits
  { const R = []; for (const { r, q } of T) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const du = Math.abs(g.uv[r[a] * 2] - g.uv[r[b] * 2]), dv = Math.abs(g.uv[r[a] * 2 + 1] - g.uv[r[b] * 2 + 1]) / SV, L = Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1]); if (dv < L * .3) R.push(du / L); } R.sort((a, b) => a - b); turn = R[R.length >> 1]; }
  const X = new Float32Array(n * 2); for (const i of id.values()) { X[i * 2] = g.uv[i * 2] / turn; X[i * 2 + 1] = g.uv[i * 2 + 1] / SV; } const X0 = X.slice();
  const free = new Float32Array(n); for (const i of id.values()) for (const S of ['Left', 'Right']) { const a = at[S + 'Arm']; free[i] = Math.max(free[i], 1 - THREE.MathUtils.smoothstep(Math.hypot(g.pos[i * 3] - a.x, g.pos[i * 3 + 1] - a.y + .06, g.pos[i * 3 + 2] - a.z), .11, .17)); }
  const stretch = () => { let m = 0, c = 0; for (const { r, q } of T) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const L = Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1]), D = Math.hypot(X[r[a] * 2] - X[r[b] * 2], X[r[a] * 2 + 1] - X[r[b] * 2 + 1]); if (free[r[a]] > .5 && L > .004) { c++; if (D < L * .4) m++; } } return `${m} of ${c}`; }, was = stretch();
  for (let k = 0; k < 300; k++) { const E = new Float32Array(n * 2), W = new Float32Array(n);
    for (const { r, q } of T) { if (!r.some(i => free[i])) continue; const cx = (q[0][0] + q[1][0] + q[2][0]) / 3, cy = q[2][1] / 3, ux = (X[r[0] * 2] + X[r[1] * 2] + X[r[2] * 2]) / 3, uy = (X[r[0] * 2 + 1] + X[r[1] * 2 + 1] + X[r[2] * 2 + 1]) / 3;
      let best = null; for (const m of [1, -1]) { let c = 0, s = 0; r.forEach((i, j) => { const x = q[j][0] - cx, y = (q[j][1] - cy) * m, a = X[i * 2] - ux, b = X[i * 2 + 1] - uy; c += x * a + y * b; s += x * b - y * a; }); const h = Math.hypot(c, s); if (m === hand(g)) best = [c / (h || 1), s / (h || 1), m]; }
      const [c, s, m] = best; r.forEach((i, j) => { const x = q[j][0] - cx, y = (q[j][1] - cy) * m; E[i * 2] += ux + x * c - y * s; E[i * 2 + 1] += uy + x * s + y * c; W[i]++; }); }
    for (const i of id.values()) if (free[i] && W[i]) for (let c = 0; c < 2; c++) X[i * 2 + c] = X0[i * 2 + c] + (E[i * 2 + c] / W[i] - X0[i * 2 + c]) * free[i]; }
  function hand() { if (g.hand) return g.hand; let p = 0; for (const { r } of T) p += Math.sign((X0[r[1] * 2] - X0[r[0] * 2]) * (X0[r[2] * 2 + 1] - X0[r[0] * 2 + 1]) - (X0[r[2] * 2] - X0[r[0] * 2]) * (X0[r[1] * 2 + 1] - X0[r[0] * 2 + 1])); return g.hand = Math.sign(p) || 1; } // (which way round the pattern runs)
  console.log('  pattern: smeared edges by the armpits', was, '->', stretch());
  for (let i = 0; i < n; i++) if (ref[i] >= 0 && free[ref[i]]) { g.uv[i * 2] = X[ref[i] * 2] * turn; g.uv[i * 2 + 1] = X[ref[i] * 2 + 1] * SV; } delete g.hand;
}
function shirt(list, tris = few(6500, 1400), flat = { sleeves: [.1, .3], collar: [.1, .995], trim: [.1, .3] }) {
  let lo = 9, hi = -9; for (const g of list) for (let i = 1; i < g.pos.length; i += 3) { lo = Math.min(lo, g.pos[i]); hi = Math.max(hi, g.pos[i]); }
  const g = simplify(join_(list.map(q => { for (let i = 0; i < q.uv.length / 2; i++) { const f = flat[q.mat.name]; q.uv[i * 2] = f ? f[0] : .5; q.uv[i * 2 + 1] = f ? f[1] : .06 + .9 * (q.pos[i * 3 + 1] - lo) / (hi - lo); } return q; })), tris, .1);
  const body = i => g.uv[i * 2] > .3, n = g.pos.length / 3; // only front and back are wrapped; done after welding so the seam at the front can be split
  for (let i = 0; i < n; i++) if (body(i)) g.uv[i * 2] = .5 + Math.atan2(-g.pos[i * 3], at.Spine1.z - g.pos[i * 3 + 2]) / (Math.PI * 2) + 10;
  unsmear(g, body, hi - lo);
  const extra = new Map(), src = []; // vertices left of the seam, repeated one turn further on
  for (let t = 0; t < g.idx.length; t += 3) { const c = [0, 1, 2].map(k => g.idx[t + k]), u = c.map(i => g.uv[i * 2]); if (u.every(x => x > 5) && Math.max(...u) - Math.min(...u) > .5) c.forEach((i, k) => { if (u[k] < 10.5) { if (!extra.has(i)) { extra.set(i, n + src.length); src.push(i); } g.idx[t + k] = extra.get(i); } }); }
  for (const [k, s] of [['pos', 3], ['nor', 3], ['uv', 2], ['ji', 4], ['jw', 4]]) { const r = new Float32Array((n + src.length) * s); r.set(g[k]); src.forEach((i, j) => { for (let c = 0; c < s; c++) r[(n + j) * s + c] = g[k][i * s + c]; if (k === 'uv') r[(n + j) * s]++; }); g[k] = r; }
  for (let i = 0; i < g.uv.length; i += 2) if (g.uv[i] > 5) g.uv[i] -= 10; return g;
}

// ---- skin: head, neck and the arms below the sleeves
const strongest = (g, i) => { let b = 0; for (let c = 1; c < 4; c++) if (g.jw[i * 4 + c] > g.jw[i * 4 + b]) b = c; return bone[g.ji[i * 4 + b]]; };
const v = new THREE.Vector3(), d = new THREE.Vector3(), along = (g, i, a, b) => { d.subVectors(at[b], at[a]); return v.fromArray(g.pos, i * 3).sub(at[a]).dot(d) / d.lengthSq(); };
const [body] = part('Fitted body');
const bare = i => { const b = strongest(body, i); if (/^(Head|Neck)$/.test(b) || /Hand|ForeArm/.test(b)) return true; const s = /^(Left|Right)Arm$/.exec(b); if (s) return along(body, i, b, s[1] + 'ForeArm') > .3; if (/Spine|Shoulder/.test(b)) return body.pos[i * 3 + 1] > at.Neck.y - .19 && Math.abs(body.pos[i * 3]) < .15; return false; };
keepTris(body, (a, b, c) => bare(a) && bare(b) && bare(c));
// The skin goes on well below every neckline, or you could look down a loose collar into an empty shirt. What the cloth covers is drawn in a little, to stay under it.
for (let i = 0; i < body.pos.length / 3; i++) if (/Spine|Shoulder/.test(strongest(body, i))) {
  const k = Math.max(THREE.MathUtils.smoothstep(at.Neck.y - .05 - body.pos[i * 3 + 1], 0, .06), THREE.MathUtils.smoothstep(Math.abs(body.pos[i * 3]), .07, .095) * 3) * .012; for (let c = 0; c < 3; c++) body.pos[i * 3 + c] -= body.nor[i * 3 + c] * k;
}
// ---- tops
const tops = (opts.find(o => o.startsWith('tops='))?.slice(5) || 'tee').split(','), ward = opts.find(o => o.startsWith('wardrobe='))?.slice(9), wear = {};
/** The cloth round the neck and over the shoulders evened out, where the simulation left it standing up in points. */
function evened(list) {
  const id = new Map(), P = [], ref = list.map(g => { const r = new Int32Array(g.pos.length / 3); for (let i = 0; i < r.length; i++) { const k = [0, 1, 2].map(c => Math.round(g.pos[i * 3 + c] * 2e3)).join(); if (!id.has(k)) { id.set(k, P.length / 3); P.push(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]); } r[i] = id.get(k); } return r; }), N = P.length / 3, was = Float32Array.from(P); let A = was.slice();
  const E = []; list.forEach((g, q) => { for (let t = 0; t < g.idx.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => ref[q][g.idx[t + k]]); E.push(a, b, b, c, c, a); } });
  for (let k = 0; k < 14; k++) { const S_ = A.slice(), W = new Float32Array(N).fill(1); for (let e = 0; e < E.length; e += 2) for (const [i, j] of [[E[e], E[e + 1]], [E[e + 1], E[e]]]) { for (let c = 0; c < 3; c++) S_[i * 3 + c] += A[j * 3 + c]; W[i]++; } for (let i = 0; i < N; i++) { const f = THREE.MathUtils.smoothstep(was[i * 3 + 1], at.Neck.y - .1, at.Neck.y - .05) * THREE.MathUtils.smoothstep(.17 - Math.abs(was[i * 3]), 0, .05); for (let c = 0; c < 3; c++) A[i * 3 + c] += (S_[i * 3 + c] / W[i] - A[i * 3 + c]) * f; } }
  list.forEach((g, q) => { for (let i = 0; i < ref[q].length; i++) { const over = was[ref[q][i] * 3 + 1] - A[ref[q][i] * 3 + 1]; const k = THREE.MathUtils.smoothstep(over, .0005, .009); for (let c = 0; c < 3; c++) g.pos[i * 3 + c] += (A[ref[q][i] * 3 + c] - g.pos[i * 3 + c]) * k; } }); return list;
}
const copy = g => ({ ...g, ...Object.fromEntries(['pos', 'nor', 'uv', 'ji', 'jw', 'idx'].map(k => [k, g[k].slice()])) }), only = (list, ...names) => list.filter(g => names.includes(g.mat.name)).map(copy);
const tee = part('Tour tee'), sleeve = n => /Arm|Hand/.test(n);
/** Lets a loose garment follow what's under it: never closer than `gap`, and only `loose` of the billow. Sleeves stay as they are. */
function follow(list, under, gap, loose) {
  const C = .03, cell = new Map(), id = (x, y, z) => (x + 99) * 40000 + (y + 99) * 200 + z + 99, f = x => Math.floor(x / C), n = new THREE.Vector3(), u = new THREE.Vector3();
  for (const g of under) for (let i = 0; i < g.pos.length; i += 3) { const k = id(f(g.pos[i]), f(g.pos[i + 1]), f(g.pos[i + 2])); if (!cell.has(k)) cell.set(k, []); cell.get(k).push([g, i]); }
  // The pieces move as one garment, so the seams between them stay shut.
  const start = []; let N = 0; for (const g of list) { start.push(N); N += g.pos.length / 3; }
  const same = new Int32Array(N), at_ = new Map(), P = new Float32Array(N * 3); list.forEach((g, q) => P.set(g.pos, start[q] * 3));
  for (let i = 0; i < N; i++) { const k = [0, 1, 2].map(c => Math.round(P[i * 3 + c] * 2e3)).join(); if (!at_.has(k)) at_.set(k, i); same[i] = at_.get(k); }
  let D = new Float32Array(N * 3);
  list.forEach((g, q) => { for (let j = 0; j < g.pos.length / 3; j++) {
    const i = start[q] + j; if (same[i] !== i) continue; let arm = 0; for (let c = 0; c < 4; c++) if (sleeve(bone[g.ji[j * 4 + c]])) arm += g.jw[j * 4 + c];
    v.fromArray(P, i * 3); let best = .01, B = null; const R = 3; for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) for (const e of cell.get(id(f(v.x) + x, f(v.y) + y, f(v.z) + z)) || []) { const q = (e[0].pos[e[1]] - v.x) ** 2 + (e[0].pos[e[1] + 1] - v.y) ** 2 + (e[0].pos[e[1] + 2] - v.z) ** 2; if (q < best) { best = q; B = e; } }
    if (!B) continue; n.fromArray(B[0].nor, B[1]); u.fromArray(B[0].pos, B[1]); const h = v.sub(u).dot(n), t = h < gap ? gap : gap + (h - gap) * loose; n.multiplyScalar((t - h) * Math.max(0, 1 - arm * 1.2)).toArray(D, i * 3);
  } });
  for (let k = 0; k < 6; k++) { const E = D.slice(), W = new Float32Array(N).fill(1); list.forEach((g, q) => { for (let t = 0; t < g.idx.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const i = same[start[q] + g.idx[t + a]], j = same[start[q] + g.idx[t + b]]; for (let c = 0; c < 3; c++) { E[i * 3 + c] += D[j * 3 + c]; E[j * 3 + c] += D[i * 3 + c]; } W[i]++; W[j]++; } }); for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) E[i * 3 + c] /= W[i]; D = E; }
  // the neckband isn't sewn on but lies over the edge of the body, so it goes where the cloth under it goes
  const b = list.findIndex(g => g.mat.name === 'body');
  list.forEach((g, q) => { for (let j = 0; j < g.pos.length / 3; j++) {
    const i = start[q] + j; let from = [[same[i], 1]];
    if (g.mat.name === 'neck') { from = []; for (let e = start[b]; e < start[b] + list[b].pos.length / 3; e++) { const r = (P[e * 3] - P[i * 3]) ** 2 + (P[e * 3 + 1] - P[i * 3 + 1]) ** 2 + (P[e * 3 + 2] - P[i * 3 + 2]) ** 2; from.push([same[e], 1 / (r + 1e-5) ** 2]); } }
    let w = 0; for (const e of from) w += e[1]; for (const [e, k] of from) for (let c = 0; c < 3; c++) g.pos[j * 3 + c] += D[e * 3 + c] * k / w;
    if (g.mat.name === 'neck') for (let c = 0; c < 3; c++) g.pos[j * 3 + c] += g.nor[j * 3 + c] * .004; // a little plumper, to cover that edge
  } });
  return list;
}
/** The jeans' creases, simulated standing, eased out round the knees, with the way the cloth bends there: on the pedals one of them stood up as a sharp point. */
const knees = list => ease(list, (x, y) => 1 - THREE.MathUtils.smoothstep(Math.abs(y - (at.LeftLeg.y + at.RightLeg.y) / 2 + .02), .1, .2), 'knees');
/** The same for the cloth in the armpits, simulated with the arms out: with the hands on the bars it stood out in torn-looking points. */
const armpits = list => ease(list, (x, y, z) => { const a = x * at.LeftArm.x > 0 ? at.LeftArm : at.RightArm; return 1 - THREE.MathUtils.smoothstep(Math.hypot(x - a.x, y - a.y + .075, z - a.z), .06, .125); }, 'armpits');
function ease(list, where, what) {
  const id = new Map(), P = [], ref = list.map(g => Int32Array.from({ length: g.pos.length / 3 }, (_, i) => { const k = [0, 1, 2].map(c => Math.round(g.pos[i * 3 + c] * 2e3)).join(); if (!id.has(k)) { id.set(k, P.length); P.push([g, i]); } return id.get(k); })), N = P.length, W = 3 + bone.length;
  let A = new Float32Array(N * W); P.forEach(([g, i], n) => { for (let c = 0; c < 3; c++) A[n * W + c] = g.pos[i * 3 + c]; for (let c = 0; c < 4; c++) A[n * W + 3 + g.ji[i * 4 + c]] += g.jw[i * 4 + c]; });
  const amt = Float32Array.from({ length: N }, (_, n) => where(A[n * W], A[n * W + 1], A[n * W + 2])), E = new Set();
  list.forEach((g, q) => { for (let t = 0; t < g.idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = ref[q][g.idx[t + k]], b = ref[q][g.idx[t + (k + 1) % 3]]; if (a !== b && (amt[a] || amt[b])) E.add(Math.min(a, b) * N + Math.max(a, b)); } });
  const e = [...E].map(x => [Math.floor(x / N), x % N]), deg = new Float32Array(N); let len = 0; for (const [a, b] of e) { deg[a]++; deg[b]++; len += Math.hypot(A[a * W] - A[b * W], A[a * W + 1] - A[b * W + 1], A[a * W + 2] - A[b * W + 2]) / e.length; }
  const runs = Math.min(400, Math.round(4 * (.026 / len) ** 2)); console.log(what + ': edges of', (len * 1000).toFixed(1), 'mm, eased', runs, 'times');
  for (let r = 0; r < runs; r++) { const D = new Float32Array(N * W); for (const [a, b] of e) for (let c = 0; c < W; c++) { const d = A[b * W + c] - A[a * W + c]; D[a * W + c] += d; D[b * W + c] -= d; } for (let n = 0; n < N; n++) if (deg[n] && amt[n]) for (let c = 0; c < W; c++) A[n * W + c] += D[n * W + c] / deg[n] * .6 * amt[n]; }
  const nor = new Float32Array(N * 3), p = [0, 1, 2].map(() => new THREE.Vector3()), v = new THREE.Vector3();
  list.forEach((g, q) => { for (let t = 0; t < g.idx.length; t += 3) { const r = [0, 1, 2].map(k => ref[q][g.idx[t + k]]); r.forEach((n, k) => p[k].fromArray(A, n * W)); v.crossVectors(p[1].sub(p[0]), p[2].sub(p[0])); for (const n of r) for (let c = 0; c < 3; c++) nor[n * 3 + c] += v.getComponent(c); } });
  list.forEach((g, q) => ref[q].forEach((n, i) => { const f = amt[n]; if (!f) return; for (let c = 0; c < 3; c++) g.pos[i * 3 + c] = A[n * W + c];
    v.fromArray(nor, n * 3).normalize().multiplyScalar(f); for (let c = 0; c < 3; c++) g.nor[i * 3 + c] = g.nor[i * 3 + c] * (1 - f) + v.getComponent(c);
    const w = bone.map((_, j) => [A[n * W + 3 + j], j]).sort((x, y) => y[0] - x[0]).slice(0, 4), sum = w.reduce((s, x) => s + x[0], 0); w.forEach(([x, j], c) => { g.jw[i * 4 + c] = x / sum; g.ji[i * 4 + c] = j; }); }));
  return list;
}
/** Keeps the top of the jeans inside whatever hangs over it. */
function tuck(under, over, gap) {
  const A = 40, B = .012, c = at.Hips, low = new Map(), key = (x, y, z) => [Math.round(y / B), Math.floor((Math.atan2(x, z - c.z) / Math.PI / 2 + .5) * A) % A], rad = (x, z) => Math.hypot(x, z - c.z);
  for (const g of over) for (let i = 0; i < g.pos.length; i += 3) { const [y, a] = key(g.pos[i], g.pos[i + 1], g.pos[i + 2]), k = y * 100 + a, r = rad(g.pos[i], g.pos[i + 2]); if (!(low.get(k) <= r)) low.set(k, r); }
  for (const g of under) for (let i = 0; i < g.pos.length; i += 3) {
    const x = g.pos[i], z = g.pos[i + 2], r = rad(x, z), [y, a] = key(x, g.pos[i + 1], z); let m = 9; for (const dy of [-1, 0, 1]) for (const da of [A - 1, 0, 1]) m = Math.min(m, low.get((y + dy) * 100 + (a + da) % A) ?? 9);
    if (r > m - gap) { const f = Math.max(.3, (m - gap) / r); g.pos[i] = x * f; g.pos[i + 2] = c.z + (z - c.z) * f; }
  }
  return under;
}
/** A shirt collar folded down over the neckline, with points at the front. */
function collar(ring, cloth) {
  const N = few(56, 28), ROWS = 4, c = at.Neck, top = [], g = { mat: ring.mat, pos: [], nor: [], uv: [], ji: [], jw: [], idx: [] }, p = new THREE.Vector3(), q = new THREE.Vector3();
  const cz = (() => { let a = 9, b = -9; for (let i = 2; i < ring.pos.length; i += 3) { a = Math.min(a, ring.pos[i]); b = Math.max(b, ring.pos[i]); } return (a + b) / 2; })();
  for (let i = 0; i < ring.pos.length; i += 3) { const k = Math.floor((Math.atan2(ring.pos[i], ring.pos[i + 2] - cz) / Math.PI / 2 + 1) % 1 * 24); if (!top[k] || ring.pos[i + 1] > top[k][1]) top[k] = [Math.hypot(ring.pos[i], ring.pos[i + 2] - cz), ring.pos[i + 1]]; }
  const rim = t => { const u = t * 24 - .5, a = (Math.floor(u) + 24) % 24, f = u - Math.floor(u), A = top[a], B = top[(a + 1) % 24]; return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]; };
  const near = (x, y, z) => { let b = 9, k = 0; for (let i = 0; i < cloth.pos.length; i += 3) { const e = (cloth.pos[i] - x) ** 2 + (cloth.pos[i + 1] - y) ** 2 + (cloth.pos[i + 2] - z) ** 2; if (e < b) { b = e; k = i; } } return k; };
  for (let j = 0; j <= N; j++) {
    const t = .012 + .976 * j / N, th = t * Math.PI * 2, [R0, Y0] = rim(t), f = Math.min(t, 1 - t), point = Math.max(0, 1 - f / .13); // 1 at the front edges
    for (let r = 0; r <= ROWS; r++) {
      const w = r / ROWS, back = THREE.MathUtils.smoothstep(f, .3, .45), out_ = R0 - .004 + w * (.034 + .012 * point + .006 * back), y = Y0 + .012 * Math.sin(Math.min(1, w * 2.2) * Math.PI) + .004 - w * (.018 + .05 * point + .022 * back); p.set(Math.sin(th) * out_, y, Math.cos(th) * out_ + cz); const k = near(p.x, p.y, p.z);
      g.pos.push(p.x, p.y, p.z); g.nor.push(0, 1, 0); g.uv.push(j / N * 5, w * .6); const e = k / 3 * 4; for (let c = 0; c < 4; c++) { g.ji.push(cloth.ji[e + c]); g.jw.push(cloth.jw[e + c]); }
      if (j < N && r < ROWS) { const a = j * (ROWS + 1) + r, b = a + ROWS + 1; g.idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }
  }
  // lift it clear of the shirt: each point needs to go up and out by so much, evened out along the collar so it stays a smooth fold
  const W = ROWS + 1, C = (N + 1) * W; let need = new Float32Array(C); const dir = i => { const t = .012 + .976 * Math.floor(i / W) / N; return q.set(Math.sin(t * Math.PI * 2) * .6, .8, Math.cos(t * Math.PI * 2) * .6); };
  for (let i = 0; i < C; i++) {
    const r = i % W; if (!r) continue; dir(i); const least = .006 + .003 * r / ROWS;
    for (let e = 0; e < cloth.pos.length; e += 3) { d.fromArray(cloth.pos, e); v.fromArray(g.pos, i * 3).sub(d); const h = v.dot(q); if (h < least && h > -.05 && v.addScaledVector(q, -h).lengthSq() < .009 ** 2) need[i] = Math.max(need[i], least - h); }
  }
  for (let k = 0; k < 3; k++) { const E = need.slice(), o = (j, r) => need[Math.max(0, Math.min(N, j)) * W + r]; for (let j = 0; j <= N; j++) for (let r = 1; r < W; r++) E[j * W + r] = Math.max(k ? 0 : need[j * W + r], (o(j - 1, r) + o(j, r) * 2 + o(j + 1, r)) / 4); need = k ? E : E.map((x, i) => Math.max(x, o(Math.floor(i / W) - 1, i % W), o(Math.floor(i / W) + 1, i % W))); }
  for (let i = 0; i < C; i++) { dir(i).multiplyScalar(need[i]); for (let c = 0; c < 3; c++) g.pos[i * 3 + c] += q.getComponent(c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); geo.setIndex(g.idx); geo.computeVertexNormals();
  for (const k of ['pos', 'uv', 'ji', 'jw']) g[k] = Float32Array.from(g[k]); g.nor = Float32Array.from(geo.attributes.normal.array); g.idx = Uint32Array.from(g.idx); return g;
}
/** The T-shirt's neckband made anew along the old one's line, evened out: as simulated it dipped in and out of the cloth it's sewn to, and the edge looked torn. */
function neckband(list, skin) {
  const old = list.find(g => g.mat.name === 'collar'), cloth = list.filter(g => /front|back/.test(g.mat.name)), c = at.Neck, A = 48, bins = Array.from({ length: A }, () => []), N = few(72, 36), used = new Set(old.idx);
  let z0 = 9, z1 = -9; for (const i of used) { z0 = Math.min(z0, old.pos[i * 3 + 2]); z1 = Math.max(z1, old.pos[i * 3 + 2]); } const cz = (z0 + z1) / 2;
  for (const i of used) { const x = old.pos[i * 3], y = old.pos[i * 3 + 1], z = old.pos[i * 3 + 2] - cz; bins[Math.floor((Math.atan2(x, z) / Math.PI / 2 + 1) % 1 * A)].push([Math.hypot(x, z), y]); }
  // each way out from the neck: the band's inner edge and its outer one
  let E = bins.map(b => { if (!b.length) return null; b.sort((p, q) => p[0] - q[0]); const m = Math.max(1, b.length >> 3), avg = l => [0, 1].map(k => l.reduce((s, p) => s + p[k], 0) / l.length); return [...avg(b.slice(0, m)), ...avg(b.slice(-m))]; });
  E = E.map((e, i) => { for (let d = 0; !e; d++) e = E[(i + d) % A] || E[(i - d + A) % A]; return e; });
  for (let k = 0; k < 6; k++) E = E.map((e, i) => e.map((x, j) => (E[(i + A - 1) % A][j] + 2 * x + E[(i + 1) % A][j]) / 4));
  const edge = t => { const u = t * A - .5, a = (Math.floor(u) + A) % A, f = u - Math.floor(u); return E[a].map((x, j) => x + (E[(a + 1) % A][j] - x) * f); };
  const near = [], push = (g, idx, w) => { for (const i of idx) { const y = g.pos[i * 3 + 1]; if (y > c.y - .16 && Math.abs(g.pos[i * 3]) < .16) near.push([g, i, w]); } }; for (const g of cloth) push(g, new Set(g.idx), 1); push(skin, new Set(skin.idx), 0);
  const R = [[.0, -.005, -.001], [0, .0015, 0], [.25, .0035, 1], [.55, .0038, 1], [.85, .0032, 1], [1, -.001, 0]], W = R.length, P = [], up = [], q = new THREE.Vector3(), I = new THREE.Vector3(), O = new THREE.Vector3(), need = new Float32Array(N);
  for (let j = 0; j < N; j++) { const t = j / N, th = t * Math.PI * 2, [ri, yi, ro, yo] = edge(t), s = Math.sin(th), k = Math.cos(th); I.set(s * (ri - .002), yi, k * (ri - .002) + cz); O.set(s * ro, yo, k * ro + cz); const across = O.clone().sub(I); if (across.length() < .014) O.copy(I).add(across.setLength(.014)); if (O.clone().sub(I).length() > .02) O.copy(I).add(O.clone().sub(I).setLength(.02));
    const n = new THREE.Vector3(k, 0, -s).cross(across).normalize(); if (n.y < 0) n.negate(); up.push(n); P.push([I.clone(), O.clone()]);
    for (const [g, i] of near) { d.fromArray(g.pos, i * 3).sub(I); const l = O.clone().sub(I), a = d.dot(l) / l.lengthSq(); if (a < -.1 || a > 1.1) continue; const h = d.dot(n); if (h > .02 || h < -.02) continue; if (q.copy(d).addScaledVector(l, -a).addScaledVector(n, -h).length() < .007) need[j] = Math.max(need[j], h); } }
  let L = need; for (let k = 0; k < 5; k++) L = L.map((x, j) => Math.max(k < 2 ? x : 0, (L[(j + N - 1) % N] + 2 * x + L[(j + 1) % N]) / 4));
  const g = { mat: old.mat, pos: [], nor: [], uv: [], ji: [], jw: [], idx: [] }, C = near.filter(e => e[2]);
  for (let j = 0; j < N; j++) { const [i0, o0] = P[j]; let b = 9, w = null; q.lerpVectors(i0, o0, .6); for (const [m, i] of C) { const e = (m.pos[i * 3] - q.x) ** 2 + (m.pos[i * 3 + 1] - q.y) ** 2 + (m.pos[i * 3 + 2] - q.z) ** 2; if (e < b) { b = e; w = [m, i]; } }
    R.forEach(([a, h, l], r) => { q.lerpVectors(i0, o0, a).addScaledVector(up[j], h + (l < 0 ? 0 : L[j] * (r === W - 1 ? .5 : 1))); g.pos.push(q.x, q.y, q.z); g.nor.push(0, 1, 0); g.uv.push(0, 0); for (let k = 0; k < 4; k++) { g.ji.push(w[0].ji[w[1] * 4 + k]); g.jw.push(w[0].jw[w[1] * 4 + k]); }
      if (r < W - 1) { const v0 = j * W + r, v1 = (j + 1) % N * W + r; g.idx.push(v0, v0 + 1, v1, v0 + 1, v1 + 1, v1); } }); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); geo.setIndex(g.idx); geo.computeVertexNormals();
  for (const k of ['pos', 'uv', 'ji', 'jw']) g[k] = Float32Array.from(g[k]); g.nor = Float32Array.from(geo.attributes.normal.array); g.idx = Uint32Array.from(g.idx); console.log('  neckband: lifted up to', (Math.max(...L) * 1000).toFixed(1), 'mm');
  return list.map(m => m === old ? g : m);
}
let knit = null;
const scaleUV = (list, k) => { for (const g of list) for (let i = 0; i < g.uv.length; i++) g.uv[i] *= k; return list; };
if (tops.some(t => t !== 'tee')) {
  const jeans = part('Cargo jeans'), names = J.skins[0].joints.map(i => J.nodes[i].name).join();
  const fetch_ = (f, mesh) => { open(join(ward, f)); if (J.skins[0].joints.map(i => J.nodes[i].name).join() !== names) throw Error(f + ' has another skeleton'); const l = part(mesh); open(src); return l; };
  // a sweater and a buttoned flannel are the same shape in different cloth, plus a collar
  const k = follow(fetch_('knit.glb', 'Slouch knit'), [...only(tee, 'front', 'back'), ...jeans], .014, .6); knit = k;
  // the slouch knit's wide neck taken in to mine: in towards the neck, and up the slope of the shoulders as it goes
  for (const g of k) for (let i = 0; i < g.pos.length; i += 3) { const f = THREE.MathUtils.smoothstep(g.pos[i + 1], at.Neck.y - .085, at.Neck.y - .01) * THREE.MathUtils.smoothstep(.15 - Math.abs(g.pos[i]), 0, .05), x = g.pos[i], z = g.pos[i + 2] - at.Neck.z; g.pos[i] -= x * .26 * f; g.pos[i + 2] -= z * .16 * f; g.pos[i + 1] += Math.abs(x) * .26 * f * .55; }
  // the sleeves, long enough to swallow the hands, drawn back along the forearm till they end just short of the wrist, and closer round it there
  for (const S of ['Left', 'Right']) { const e = at[S + 'ForeArm'], d = at[S + 'Hand'].clone().sub(e), len = d.length(), v = new THREE.Vector3(), from = .3, to = .83; d.divideScalar(len); let end = 0;
    const each = fn => { for (const g of k.filter(g => /sleeves|cuffs/.test(g.mat.name))) for (let i = 0; i < g.pos.length; i += 3) { v.fromArray(g.pos, i); if (Math.sign(v.x) !== Math.sign(e.x)) continue; v.sub(e); const t = v.dot(d) / len; if (t > from) fn(g, i, t); } };
    each((g, i, t) => { end = Math.max(end, t); }); console.log(S, 'sleeve ended at', end.toFixed(2), 'of the forearm');
    const fore = bone.indexOf(S + 'ForeArm'), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;   // (what lay over the hand no longer goes with it, and the cuff ends evenly)
    each((g, i, t) => { const u = (t - from) / (end - from), n = Math.min(to - .03, from + (to - from) * u), near = THREE.MathUtils.smoothstep(u, .1, .6); v.addScaledVector(d, -t * len); const r = v.length() || 1e-6; v.multiplyScalar(lerp(r, clamp(r, .035, .043), near) / r).addScaledVector(d, n * len).add(e).toArray(g.pos, i);
      const o = i / 3 * 4; for (let c = 0; c < 4; c++) if (bone[g.ji[o + c]].startsWith(S + 'Hand')) g.ji[o + c] = fore; }); }
  armpits(k);
  wear.knit = shirt(only(k, 'body', 'neck', 'welt'), few(7000, 1300), { neck: [.1, .98] }); wear.knitSleeves = simplify(join_(scaleUV(only(k, 'sleeves', 'cuffs'), 1 / .09)), few(3000, 600), .1);
  if (tops.includes('flannel')) wear.collar = collar(only(k, 'neck')[0], join_(only(k, 'body', 'neck')));
}
if (tops.includes('tee')) wear.tee = shirt(neckband(armpits(evened(tee)), body));
// Long sleeves hide the arms, so bare arms are a mesh of their own; the skin keeps the head, the hands and a bit of wrist, which the arms overlap, so no crack shows between them.
const armOnly = (i, to = .78) => { const s = /^(Left|Right)(Arm|ForeArm)$/.exec(strongest(body, i)); return !!s && (s[2] === 'Arm' || along(body, i, s[1] + 'ForeArm', s[1] + 'Hand') < to); };
// (inside the T-shirt's sleeves the arms are drawn in a little, to stay under them)
const inSleeve = g => { for (let i = 0; i < g.pos.length / 3; i++) { const s = /^(Left|Right)Arm$/.exec(strongest(g, i)); if (!s) continue; const k = (1 - THREE.MathUtils.smoothstep(along(g, i, s[0], s[1] + 'ForeArm'), .5, .68)) * .012; for (let c = 0; c < 3; c++) g.pos[i * 3 + c] -= g.nor[i * 3 + c] * k; } return g; };
if (tops.includes('tee')) wear.arms = simplify(keepTris(inSleeve({ ...copy(body), mo: undefined }), (a, b, c) => armOnly(a, .86) && armOnly(b, .86) && armOnly(c, .86)), few(2700, 750), .35, true);
keepTris(body, (a, b, c) => !(armOnly(a) && armOnly(b) && armOnly(c)));
/** Combed hair made unruly: whole locks bend their own way, more the further they are from the scalp, their ends curl, and a few fall over the forehead. */
function tousle(g, skin) {
  compact(g); const n = g.pos.length / 3, p = Array.from({ length: n }, (_, i) => i), f = i => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; };
  const same = new Map(); for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(c => Math.round(g.pos[i * 3 + c] * 1e5)).join(); if (same.has(k)) p[f(i)] = f(same.get(k)); else same.set(k, i); }
  for (let i = 0; i < g.idx.length; i += 3) { p[f(g.idx[i])] = f(g.idx[i + 1]); p[f(g.idx[i + 1])] = f(g.idx[i + 2]); }
  const C = .02, cell = new Map(), key = (x, y, z) => `${x},${y},${z}`, fl = x => Math.floor(x / C); for (let i = 0; i < skin.pos.length; i += 3) if (skin.pos[i + 1] > at.Head.y) { const k = key(fl(skin.pos[i]), fl(skin.pos[i + 1]), fl(skin.pos[i + 2])); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(i); }
  const off = q => { let b = .06 ** 2; const [x, y, z] = [fl(q.x), fl(q.y), fl(q.z)]; for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) for (let e = -3; e <= 3; e++) for (const i of cell.get(key(x + a, y + c, z + e)) || []) b = Math.min(b, (skin.pos[i] - q.x) ** 2 + (skin.pos[i + 1] - q.y) ** 2 + (skin.pos[i + 2] - q.z) ** 2); return Math.sqrt(b); };
  const cards = new Map(); for (let i = 0; i < n; i++) { const r = f(i); if (!cards.has(r)) cards.set(r, []); cards.get(r).push(i); }
  const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); }, q = new THREE.Vector3(), o = new THREE.Vector3(), mid = at.Head.clone().add(new THREE.Vector3(0, .1, .01));
  // taller than it is wide: the sides drawn in to the head, what they lose given to the top
  { let top = 0, half = 0; for (let i = 0; i < skin.pos.length; i += 3) { top = Math.max(top, skin.pos[i + 1]); if (skin.pos[i + 1] > at.Head.y + .12) half = Math.max(half, Math.abs(skin.pos[i])); } const size = () => { let X = 0, Y = 0; for (let i = 0; i < g.pos.length; i += 3) { X = Math.max(X, Math.abs(g.pos[i])); Y = Math.max(Y, g.pos[i + 1]); } return `${(X * 2000).toFixed(0)} mm wide, ${((Y - top) * 1000).toFixed(0)} mm over the skull`; }; const was = size();
    for (let i = 0; i < g.pos.length; i += 3) { const y = g.pos[i + 1], a = Math.abs(g.pos[i]), free = THREE.MathUtils.smoothstep(off(q.fromArray(g.pos, i)), .002, .022), up = free * THREE.MathUtils.smoothstep(y, top - .07, top + .02); if (a > half) g.pos[i] = Math.sign(g.pos[i]) * (half + (a - half) * .3); g.pos[i] *= 1 - .06 * up; g.pos[i + 1] += up * (.012 + Math.max(0, y - top) * .15) * THREE.MathUtils.smoothstep(g.pos[i + 2], at.Head.z - .09, at.Head.z + .05); if (g.pos[i + 2] < at.Head.z - .1) g.pos[i + 2] = at.Head.z - .1 + (g.pos[i + 2] - at.Head.z + .1) * .5; }
    console.log('  hair:', was, '->', size(), `(the head ${(half * 2000).toFixed(0)} mm)`); }
  let locks = 0, fell = 0; const LK = .024;
  delete g.col;
  for (const ids of cards.values()) {
    // a card is a ribbon: rows of two points, from the root on
    const rows = new Map(); for (const i of ids) { const k = Math.round(g.uv[i * 2 + 1] * 4096); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(i); }
    let R = [...rows].sort((a, b) => a[0] - b[0]).map(([, is]) => { const c = new THREE.Vector3(); for (const i of is) c.add(q.fromArray(g.pos, i * 3)); return { is, c: c.divideScalar(is.length) }; }); if (R.length < 2) continue;
    if (off(R[0].c) > off(R.at(-1).c)) R.reverse(); const root = R[0].c.clone(); let len = 0; R.forEach((r, k) => { if (k) len += r.c.distanceTo(R[k - 1].c); r.l = len; });
    const u0 = Math.min(...ids.map(i => g.uv[i * 2])), u1 = Math.max(...ids.map(i => g.uv[i * 2])), L = [root.x, root.y, root.z].map(x => Math.round(x / LK)), h = k => hash(L[0] + k * 17, L[1] - k * 5, L[2] + k * 3), own = k => hash(ids[0], k); locks++;
    const col = Math.floor(own(3) * 8); for (const r of R) for (const i of r.is) { const s = (g.uv[i * 2] - u0) / (u1 - u0 || 1); g.uv[i * 2] = (col + .03 + .94 * s) / 8; g.uv[i * 2 + 1] = .01 + .98 * r.l / (len || 1); } // one of eight painted locks
    if (len < .008) continue;
    const out_ = root.clone().sub(mid).normalize(), side = new THREE.Vector3(h(1) - .5, h(2) - .35, h(3) - .5).multiplyScalar(2), front = root.z > at.Head.z + .055 && root.y > at.Head.y + .1 && Math.abs(root.x - .01) < .05, falls = front && h(4) < .8 && own(2) < .85;
    const u = new THREE.Vector3().crossVectors(out_, new THREE.Vector3(.2, 1, .3)).normalize(), w = new THREE.Vector3().crossVectors(out_, u), turns = 1 + h(5) * 1.2, ph = h(6) * 6.28, wild = own(1) < .1 ? 1.8 : 1, reach = .036 + .016 * h(9) + .008 * own(4); if (falls) fell++;
    for (const r of R) {
      const l = r.l, t = Math.min(1, l / Math.max(len, .03)), t2 = t * t;
      if (falls) { const a = l / len; o.set(root.x + (.014 + (h(7) - .5) * .034) * a * a + (own(5) - .5) * .008 * a, root.y + .02 * Math.sin(Math.min(1, a * 1.7) * Math.PI) * (1 - a) - reach * a * a, root.z + .02 * Math.sin(Math.min(1, a * 1.35) * Math.PI / 2) + .004 * h(8)); } // over the forehead: up and out, then down, the tips a little to one side
      else o.copy(r.c).addScaledVector(side, .0135 * t2 * wild).addScaledVector(out_, (h(10) - .4) * .016 * t2 * wild);
      const c = .0045 * t * (falls ? .7 : 1); o.addScaledVector(u, (Math.cos(ph + turns * 6.28 * t) - Math.cos(ph)) * c).addScaledVector(w, (Math.sin(ph + turns * 6.28 * t) - Math.sin(ph)) * c);
      for (const i of r.is) { q.fromArray(g.pos, i * 3).sub(r.c); if (falls) q.set((g.uv[i * 2] * 8 - col - .5) * .011, 0, 0); q.add(o).toArray(g.pos, i * 3); if (falls) { g.nor[i * 3] = out_.x * .8; g.nor[i * 3 + 1] = .75; g.nor[i * 3 + 2] = .5; } }
    }
  }
  console.log('  hair:', locks, 'strands in', cards.size, 'cards,', fell, 'over the forehead'); return g;
}

/** Squarish plastic frames of the early eighties, measured to the face: lenses before the eyes, the bridge on the nose, the temples past the temples to the ears. */
function glasses(skin) {
  const H = bone.indexOf('Head'), eye = n => { const [g] = part(n), a = new THREE.Vector3(9, 9, 9), b = new THREE.Vector3(-9, -9, -9); for (let i = 0; i < g.pos.length; i += 3) { q.fromArray(g.pos, i); a.min(q); b.max(q); } return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: b.z }; }, q = new THREE.Vector3();
  const E = [eye('Left eye'), eye('Right eye')], ex = (Math.abs(E[0].x) + Math.abs(E[1].x)) / 2, ey = (E[0].y + E[1].y) / 2 - .003, W = .0245, Hh = .0195, D = .0042, cz0 = E[0].z;
  const near = (x, y, r) => { let z = -9; for (let i = 0; i < skin.pos.length; i += 3) if (Math.abs(skin.pos[i] - x) < r && Math.abs(skin.pos[i + 1] - y) < r) z = Math.max(z, skin.pos[i + 2]); return z; };
  const nose = near(0, ey + .004, .005), brow = Math.max(near(ex, ey + Hh, .006), near(-ex, ey + Hh, .006)), cheek = Math.max(near(ex, ey - Hh, .006), near(-ex, ey - Hh, .006)), z0 = Math.max(cz0 + .0105, brow + .002, cheek + .002);
  console.log('  glasses: eyes', (ex * 2000).toFixed(1), 'mm apart, lens', ((z0 - cz0) * 1000).toFixed(1), 'mm before the eye, nose', ((nose - z0) * 1000).toFixed(1), 'mm');
  const cxL = ex + .001, wrap = x => z0 - 1.6 * Math.max(0, Math.abs(x) - .012) ** 2 * 1.2, F = { pos: [], nor: [], uv: [], idx: [] }, G_ = { pos: [], nor: [], uv: [], idx: [] };
  const push = (T, x, y, z) => { T.pos.push(x, y, z); return T.pos.length / 3 - 1; }, quad = (T, a, b, c, d) => T.idx.push(a, b, c, a, c, d);
  // a rounded square, wider above than below
  const N = 56, rim = (a, w, h) => { const c = Math.cos(a), s = Math.sin(a), e = 2 / 4.6, x = Math.sign(c) * Math.abs(c) ** e * w, y = Math.sign(s) * Math.abs(s) ** e * h; return [x * (1 + .05 * y / h), y]; };
  for (const s of [1, -1]) {
    const ring = []; for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2, top = Math.max(0, Math.sin(a)), t = .0026 + .0016 * top, [xi, yi] = rim(a, W, Hh), [xo, yo] = rim(a, W + t, Hh + t), P = (x, y, dz) => push(F, s * cxL + x, ey + y, wrap(s * cxL + x) + dz);
      const r = .0007; const mx = (k) => xi + (xo - xi) * k, my = k => yi + (yo - yi) * k; ring.push([P(mx(0), my(0), D / 2 - r), P(mx(.25), my(.25), D / 2), P(mx(.75), my(.75), D / 2), P(mx(1), my(1), D / 2 - r), P(mx(1), my(1), -D / 2 + r), P(mx(.75), my(.75), -D / 2), P(mx(.25), my(.25), -D / 2), P(mx(0), my(0), -D / 2 + r)]); }
    for (let j = 0; j < N; j++) for (let k = 0; k < 8; k++) { const A = ring[j], B = ring[(j + 1) % N]; quad(F, A[k], A[(k + 1) % 8], B[(k + 1) % 8], B[k]); }
    const c = push(G_, s * cxL, ey, wrap(s * cxL) + .0012), l = []; for (let j = 0; j < N; j++) { const [x, y] = rim(j / N * Math.PI * 2, W + .0004, Hh + .0004); l.push(push(G_, s * cxL + x, ey + y, wrap(s * cxL + x))); } for (let j = 0; j < N; j++) G_.idx.push(c, l[j], l[(j + 1) % N]);
  }
  /** a bar of rounded section along a path of [x, y, z, half height, half thickness], `up` its height's way */
  const bar = path => { const M = 10, rows = path.map(([x, y, z, h, t], i) => { const A = path[Math.max(0, i - 1)], B = path[Math.min(path.length - 1, i + 1)], T = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(), up = new THREE.Vector3(0, 1, 0).addScaledVector(T, -T.y).normalize(), sd = new THREE.Vector3().crossVectors(T, up); return Array.from({ length: M }, (_, k) => { const a = k / M * Math.PI * 2, c = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .6, s = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .6; return push(F, x + up.x * c * h + sd.x * s * t, y + up.y * c * h + sd.y * s * t, z + up.z * c * h + sd.z * s * t); }); });
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < M; k++) quad(F, rows[i][k], rows[i][(k + 1) % M], rows[i + 1][(k + 1) % M], rows[i + 1][k]);
    for (const [r, s] of [[rows[0], 1], [rows.at(-1), 0]]) for (let k = 1; k + 1 < M; k++) s ? F.idx.push(r[0], r[k + 1], r[k]) : F.idx.push(r[0], r[k], r[k + 1]); };
  const bx = cxL - W - .001; bar([-1, -.6, -.2, .2, .6, 1].map(t => [t * bx, ey + .0075 + .0022 * (1 - t * t), Math.max(wrap(0), nose + .0022) * (1 - t * t) + wrap(bx) * t * t, .0026, D / 2 * .85]));
  // the temples: straight back, clear of the head, then bent down behind the ears
  const wide = (y, z) => { let x = 0; for (let i = 0; i < skin.pos.length; i += 3) if (Math.abs(skin.pos[i + 1] - y) < .006 && Math.abs(skin.pos[i + 2] - z) < .008) x = Math.max(x, Math.abs(skin.pos[i])); return x; };
  let ear = { x: 0 }; for (let i = 0; i < skin.pos.length; i += 3) if (skin.pos[i + 1] > ey - .05 && skin.pos[i + 1] < ey + .03 && Math.abs(skin.pos[i]) > ear.x) ear = { x: Math.abs(skin.pos[i]), y: skin.pos[i + 1], z: skin.pos[i + 2] };
  let topY = -9, topZ = 0; for (let i = 0; i < skin.pos.length; i += 3) if (Math.abs(skin.pos[i]) > ear.x - .012 && skin.pos[i + 1] < ey + .04 && skin.pos[i + 1] > topY) { topY = skin.pos[i + 1]; topZ = skin.pos[i + 2]; }
  console.log('  ears', (ear.x * 1000).toFixed(0), 'mm out, their tops', ((topY - ey) * 1000).toFixed(0), 'mm above the eyes,', ((z0 - topZ) * 1000).toFixed(0), 'mm behind the lenses');
  const hx = cxL + W + .0035, hy = ey + .0125, zh = wrap(hx), zb = topZ + .004, yb = Math.min(topY + .001, hy + .012), xb = Math.max(ear.x - .013, wide(yb, zb) * .9);
  for (const s of [1, -1]) { const path = []; for (let k = 0; k <= 8; k++) { const t = k / 8, z = zh + (zb - zh) * t, y = hy + (yb - hy) * t; path.push([s * Math.max(hx + (xb - hx) * t, t < .8 ? wide(y, z) + .0025 : 0), y, z, .0034 - .0012 * t, .0014]); } for (let k = 1; k <= 4; k++) path.push([s * (xb - .0012 * k), yb - .0022 * k * k, zb - .0075 * k, .0023, .0014]); bar(path); }
  const done = (T, name) => { const n = T.pos.length / 3, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(T.pos, 3)); geo.setIndex(T.idx); geo.computeVertexNormals(); const r = { mat: { name }, pos: Float32Array.from(T.pos), nor: Float32Array.from(geo.attributes.normal.array), uv: new Float32Array(n * 2), ji: new Float32Array(n * 4), jw: new Float32Array(n * 4), idx: Uint32Array.from(T.idx) }; for (let i = 0; i < n; i++) { r.ji[i * 4] = H; r.jw[i * 4] = 1; } return r; };
  return { frames: done(F, 'frames'), lenses: done(G_, 'lenses') };
}

const parts = {
  skin: simplify(body, few(13000, 5000), .35, true),
  eyes: simplify(join_([...part('Right eye'), ...part('Left eye')]), few(1500, 300)),
  hair: tousle(part('Baked hair cards')[0], body),
  lashes: join_([islands(vertexColor(part('Individual brow hairs')[0]), few(2, 5)), islands(vertexColor(part('Articulated lashes')[0]), few(2, 9))]),
  jeans: simplify(join_(tuck(knees(part('Cargo jeans')), [...(tops.includes('tee') ? only(tee, 'front', 'back') : []), ...(knit ? only(knit, 'body', 'welt') : [])], few(.006, .012))), few(9000, 1500), .1, false, pedalling),
  shoes: simplify(join_(part('Canvas high-tops').map(g => vertexColor(g))), few(9000, 1600), .1),
  ...wear, ...glasses(body),
};
for (const g of [parts.jeans]) for (let i = 0; i < g.uv.length; i += 2) { const k = i / 2 * 3; g.uv[i] = (Math.atan2(g.pos[k] - Math.sign(g.pos[k]) * .09, g.pos[k + 2]) / Math.PI) * .5; g.uv[i + 1] = g.pos[k + 1]; }

// ---- scalp=#rrggbb: colour the skin under short hair, so gaps between the strands don't look bald
if (onlyHair) for (const k of Object.keys(parts)) if (k !== 'hair') delete parts[k];
if (onlyHair) { // the export's own hair colour sits in the vertices: keep just its light and dark, averaging a half
  const g = parts.hair, n = g.pos.length / 3, l = new Float32Array(n); let sum = 0; for (let i = 0; i < n; i++) { const [r, y, b] = [0, 1, 2].map(k => g.col[i * g.colN + k]); sum += l[i] = .2126 * r + .7152 * y + .0722 * b; }
  g.col = new Float32Array(n * 3); g.colN = 3; for (let i = 0; i < n; i++) g.col.fill(Math.min(1, l[i] / (sum / n) * .5), i * 3, i * 3 + 3);
}
if (opts.includes('hair=none')) delete parts.hair;
const scalp = opts.find(o => o.startsWith('scalp='))?.slice(6);
if (scalp) {
  const g = parts.skin, h = parts.hair, C = .009, cell = new Map(), key = (x, y, z) => `${Math.floor(x / C)},${Math.floor(y / C)},${Math.floor(z / C)}`, tint = new THREE.Color(scalp), under = [tint.r / .62, tint.g / .4, tint.b / .3]; // relative to the skin
  for (let i = 0; i < h.pos.length; i += 3) { const k = key(h.pos[i], h.pos[i + 1], h.pos[i + 2]); cell.set(k, (cell.get(k) || 0) + 1); }
  g.colN = 3; g.col = new Float32Array(g.pos.length).fill(1);
  for (let i = 0; i < g.pos.length; i += 3) { if (g.pos[i + 1] < at.Head.y + (g.pos[i + 2] > at.Head.z + .035 ? .085 : .02)) continue; /* not on the face */ let n = 0; for (const x of [-C, 0, C]) for (const y of [-C, 0, C]) for (const z of [-C, 0, C]) n += cell.get(key(g.pos[i] + x, g.pos[i + 1] + y, g.pos[i + 2] + z)) || 0; const k = THREE.MathUtils.smoothstep(n, 2, few(14, 7)) * .85; for (let c = 0; c < 3; c++) g.col[i + c] = 1 + (Math.min(1, under[c]) - 1) * k; }
}

// ---- body shape: swell the torso and limbs about their bones, the head about its joint, then scale everything
{
  const child = { Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Hips: 'Spine' }; for (const s of ['Left', 'Right']) Object.assign(child, { [s + 'Arm']: s + 'ForeArm', [s + 'ForeArm']: s + 'Hand', [s + 'UpLeg']: s + 'Leg', [s + 'Leg']: s + 'Foot' });
  const how = bone.map(b => child[b] ? [at[b], at[child[b]].clone().sub(at[b]), (GIRTH - 1) * (/ForeArm|Leg$/.test(b) && !/UpLeg/.test(b) ? .5 : 1)] : null), H = bone.indexOf('Head'), q = new THREE.Vector3(), sum = new THREE.Vector3();
  for (const g of Object.values(parts)) for (let i = 0; i < g.pos.length / 3; i++) {
    v.fromArray(g.pos, i * 3); sum.set(0, 0, 0); let w = 0; for (let c = 0; c < 4; c++) w += g.jw[i * 4 + c];
    for (let c = 0; c < 4; c++) { const b = g.ji[i * 4 + c], k = g.jw[i * 4 + c] / (w || 1), h = how[b]; if (!k) continue; if (b === H) sum.addScaledVector(q.subVectors(v, at.Head), k * (HEAD - 1)); else if (h) { q.subVectors(v, h[0]); q.addScaledVector(h[1], -q.dot(h[1]) / h[1].lengthSq()); sum.addScaledVector(q, k * h[2]); } }
    v.add(sum).multiplyScalar(S_).toArray(g.pos, i * 3);
  }
  for (const m of new Set(world)) if (m) for (const e of [12, 13, 14]) m.elements[e] *= S_;
}

// ---- write, quantised
const chunks = [], G = { asset: { version: '2.0', generator: 'kashtan tools/me_shrink.mjs', copyright: J.asset.copyright }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0] }], nodes: [], meshes: [], skins: [], accessors: [], bufferViews: [], materials: [], textures: [], images: [], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }] };
let size = 0; const view = (data, extra = {}) => { const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength), pad = (4 - b.length % 4) % 4; G.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: b.length, ...extra }); chunks.push(b, Buffer.alloc(pad)); size += b.length + pad; return G.bufferViews.length - 1; };
const acc = (data, type, componentType, count, extra = {}, vx) => { G.accessors.push({ bufferView: view(data, vx), componentType, count, type, ...extra }); return G.accessors.length - 1; };
const tmp = mkdtempSync(join(tmpdir(), 'kid-'));
const image = (idx, vf, ext, args = []) => { const im = J.images[J.textures[idx].source], bv = J.bufferViews[im.bufferView], a = join(tmp, 'in.png'), o = join(tmp, 'out.' + ext); const png = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength); writeFileSync(a, png.subarray(0, png.lastIndexOf('IEND') + 8)); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', a, '-frames:v', '1', '-vf', vf, ...args, o]); const data = readFileSync(o); G.images.push({ mimeType: ext === 'jpg' ? 'image/jpeg' : 'image/png', bufferView: view(new Uint8Array(data)) }); G.textures.push({ source: G.images.length - 1, sampler: 0 }); console.log('  texture', ext, (data.length / 1024 | 0) + ' KB'); return { index: G.textures.length - 1 }; };
/** A small skin texture for the light models: only what lies on the skin is averaged, then spread into the gaps between the patches, whose dark background would show as specks along the seams. */
const smallSkin = (idx, w, h) => {
  const F = 4, W = w * F, H = h * F, im = J.images[J.textures[idx].source], bv = J.bufferViews[im.bufferView], png = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength), a = join(tmp, 's.png'), raw = join(tmp, 's.raw'), o = join(tmp, 's.jpg'); writeFileSync(a, png.subarray(0, png.lastIndexOf('IEND') + 8));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', a, '-frames:v', '1', '-vf', `scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', raw]); const src = readFileSync(raw), on = new Uint8Array(W * H), [g] = part_('Fitted body');
  for (let t = 0; t < g.idx.length; t += 3) {
    const [A, B, C] = [0, 1, 2].map(k => [g.uv[g.idx[t + k] * 2] * W - .5, g.uv[g.idx[t + k] * 2 + 1] * H - .5]), area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (!area) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]))); y <= Math.min(H - 1, Math.max(A[1], B[1], C[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]))); x <= Math.min(W - 1, Math.max(A[0], B[0], C[0])); x++) {
      const e = (P, Q) => ((Q[0] - P[0]) * (y - P[1]) - (x - P[0]) * (Q[1] - P[1])) / area; if (e(A, B) >= 0 && e(B, C) >= 0 && e(C, A) >= 0) on[y * W + x] = 1;
    }
  }
  let sum = new Float32Array(w * h * 4); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!(on[i] && on[i - 1] && on[i + 1] && on[i - W] && on[i + W])) continue; const q = ((y / F | 0) * w + (x / F | 0)) * 4; for (let c = 0; c < 3; c++) sum[q + c] += src[i * 3 + c]; sum[q + 3]++; } // a patch's outermost pixels are already mixed with the background
  for (let q = 0; q < sum.length; q += 4) if (sum[q + 3]) { for (let c = 0; c < 3; c++) sum[q + c] /= sum[q + 3]; sum[q + 3] = 1; }
  for (let left = true; left;) { left = false; const n = sum.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = (y * w + x) * 4; if (sum[q + 3]) continue; let k = 0; const c = [0, 0, 0]; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const r = (Math.min(h - 1, Math.max(0, y + dy)) * w + Math.min(w - 1, Math.max(0, x + dx))) * 4; if (sum[r + 3]) { k++; for (let j = 0; j < 3; j++) c[j] += sum[r + j]; } } if (k) { for (let j = 0; j < 3; j++) n[q + j] = c[j] / k; n[q + 3] = 1; } else left = true; } sum = n; }
  const d = new Uint8Array(w * h * 3); for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) d[i * 3 + c] = Math.round(sum[i * 4 + c]); writeFileSync(raw, d);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${h}`, '-i', raw, '-frames:v', '1', ...jpg, o]); G.images.push({ mimeType: 'image/jpeg', bufferView: view(new Uint8Array(readFileSync(o))) }); G.textures.push({ source: G.images.length - 1, sampler: 0 }); return { index: G.textures.length - 1 };
};
/** The hair texture in grey, with its average brightness noted so the game can dye it any colour. */
let grey = 0;
const greyHair = idx => {
  const im = J.images[J.textures[idx].source], bv = J.bufferViews[im.bufferView], N = 512, png = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength), a = join(tmp, 'h.png'), raw = join(tmp, 'h.raw'), o = join(tmp, 'o.png'); writeFileSync(a, png.subarray(0, png.lastIndexOf('IEND') + 8));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', a, '-frames:v', '1', '-vf', `scale=${N}:${N}`, '-f', 'rawvideo', '-pix_fmt', 'rgba', raw]); const d = readFileSync(raw), c = new THREE.Color(); let sum = 0, n = 0;
  const lum = new Float32Array(N * N); for (let i = 0; i < N * N; i++) { c.setRGB(d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255, THREE.SRGBColorSpace); lum[i] = .2126 * c.r + .7152 * c.g + .0722 * c.b; }
  const h = parts.hair, w = t => Math.min(N - 1, Math.floor((t - Math.floor(t)) * N)); // average only what the strands use
  for (let t = 0; t < h.idx.length; t += 3) for (const [a, b, c] of [[.34, .33, .33], [.6, .2, .2], [.2, .6, .2], [.2, .2, .6]]) { const [i, j, k] = [0, 1, 2].map(q => h.idx[t + q] * 2), p = w(h.uv[i + 1] * a + h.uv[j + 1] * b + h.uv[k + 1] * c) * N + w(h.uv[i] * a + h.uv[j] * b + h.uv[k] * c); if (d[p * 4 + 3] > 60) { sum += lum[p]; n++; } }
  grey = .3; const k = grey / (sum / n); for (let i = 0; i < N * N; i++) { const v = Math.min(1, lum[i] * k), q = Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = q; }
  writeFileSync(raw, d); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${N}x${N}`, '-i', raw, '-frames:v', '1', o]); G.images.push({ mimeType: 'image/png', bufferView: view(new Uint8Array(readFileSync(o))) }); G.textures.push({ source: G.images.length - 1, sampler: 0 }); return { index: G.textures.length - 1 };
};
/** Eight locks of black hair side by side, roots at the top: strands that part into finer ones towards the tips. */
const paintedHair = () => {
  const W = 1024, H = 512, d = Buffer.alloc(W * H * 4), raw = join(tmp, 'k.raw'), o = join(tmp, 'k.png'), rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(1984); for (let i = 0; i < W * H; i++) { d[i * 4] = 30; d[i * 4 + 1] = 25; d[i * 4 + 2] = 23; }
  for (let k = 0; k < 8; k++) { const tips = Array.from({ length: 4 }, (_, j) => 14 + (j + .2 + rnd() * .6) * 25);
    for (let n = 0; n < 64; n++) { const x0 = 7 + rnd() * 114, tip = tips.reduce((a, b) => Math.abs(b - x0) < Math.abs(a - x0) ? b : a), end = H * (.68 + .31 * rnd()), wide = 1.5 + rnd() * 1.5, sh = .6 + rnd() * 1.1, ph = rnd() * 6, am = 1 + rnd() * 3;
      for (let y = 0; y < end; y++) { const t = y / end, x = x0 + (tip - x0) * .72 * t * t + Math.sin(ph + t * 7) * am * t, w = wide * (1 - .75 * t ** 3); for (let X = Math.max(0, Math.floor(x - w)); X <= Math.min(127, Math.ceil(x + w)); X++) { const a = Math.min(1, Math.max(0, w - Math.abs(X - x) + .5)), i = (y * W + k * 128 + X) * 4; if (a <= 0) continue; const lit = sh * (1 - .35 * Math.abs(X - x) / w); for (let c = 0; c < 3; c++) d[i + c] = d[i + c] * (1 - a) + [38, 32, 30][c] * lit * a; d[i + 3] = Math.max(d[i + 3], a * 255); } } } }
  writeFileSync(raw, d); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', raw, '-frames:v', '1', o]); G.images.push({ mimeType: 'image/png', bufferView: view(new Uint8Array(readFileSync(o))) }); G.textures.push({ source: G.images.length - 1, sampler: 0 }); return { index: G.textures.length - 1 };
};
const jpg = ['-q:v', '3', '-pix_fmt', 'yuvj444p'], M = J.materials, find = n => M.find(m => m.name === n), base = m => m.pbrMetallicRoughness.baseColorTexture.index;
const mats = {
  ...(parts.skin && { skin: { pbrMetallicRoughness: { baseColorTexture: lite ? smallSkin(base(find('Character surface')), 512, 256) : image(base(find('Character surface')), 'scale=2048:1024', 'jpg', jpg), metallicFactor: 0, roughnessFactor: .62 }, normalTexture: lite ? smallSkin(find('Character surface').normalTexture.index, 256, 128) : image(find('Character surface').normalTexture.index, 'scale=1024:512', 'jpg', jpg) } }),
  ...(parts.eyes && { eyes: { pbrMetallicRoughness: { baseColorTexture: image(base(find('Cornea and iris')), 'scale=256:256', 'jpg', jpg), metallicFactor: 0, roughnessFactor: .2 } } }),
  ...(parts.hair && { hair: { pbrMetallicRoughness: { baseColorTexture: onlyHair ? greyHair(base(find('Fitted cards'))) : paintedHair(), metallicFactor: 0, roughnessFactor: .7 }, alphaMode: 'MASK', alphaCutoff: .4, doubleSided: true } }),
  lashes: { pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .8 }, doubleSided: true }, jeans: { pbrMetallicRoughness: { metallicFactor: 0 }, doubleSided: true }, shoes: { pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .75 }, doubleSided: true }, ...Object.fromEntries(['tee', 'knit', 'knitSleeves', 'collar'].map(k => [k, { pbrMetallicRoughness: { metallicFactor: 0 }, doubleSided: true }])),
};
mats.frames = { pbrMetallicRoughness: { baseColorFactor: [.045, .02, .011, 1], metallicFactor: 0, roughnessFactor: .28 }, doubleSided: true };
mats.lenses = { pbrMetallicRoughness: { baseColorFactor: [.9, .95, 1, .1], metallicFactor: 0, roughnessFactor: .04 }, alphaMode: 'BLEND', doubleSided: true };
rmSync(tmp, { recursive: true });
// skeleton first; a skinned mesh ignores its own node transform, so quantised positions are undone in the bind matrices
const idOf = new Map(), addBone = i => { const n = J.nodes[i], k = G.nodes.length, o = { name: n.name.replace(/^mixamorig:?/, '') }; G.nodes.push(o); idOf.set(i, k); if (n.translation) o.translation = n.translation.map(x => x * S_); if (n.rotation) o.rotation = n.rotation; const c = (n.children || []).filter(x => joints.includes(x)).map(addBone); if (c.length) o.children = c; return k; };
G.nodes.push({ name: 'Me', children: [], extras: { size: S_, girth: GIRTH, head: HEAD, unit: 2, ...(onlyHair && { grey: grey * .5 }) } }); G.nodes[0].children.push(addBone(joints[0]));
const R = 2, scale = M4().makeScale(R, R, R), ib = new Float32Array(joints.length * 16); joints.forEach((q, i) => world[q].clone().invert().multiply(scale).toArray(ib, i * 16));
G.skins.push({ joints: joints.map(i => idOf.get(i)), inverseBindMatrices: acc(ib, 'MAT4', 5126, joints.length) });
let total = 0;
for (const [name, g] of Object.entries(parts)) {
  const n = g.pos.length / 3, p = new Int16Array(n * 4), nn = new Int8Array(n * 4), ji = new Uint8Array(n * 4), jw = new Uint8Array(n * 4), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) { const q = p[i * 4 + c] = Math.round(g.pos[i * 3 + c] / R * 32767); lo[c] = Math.min(lo[c], q); hi[c] = Math.max(hi[c], q); nn[i * 4 + c] = Math.round(Math.max(-1, Math.min(1, g.nor[i * 3 + c])) * 127); }
    let s = 0, top = 0; const w = [0, 1, 2, 3].map(c => g.jw[i * 4 + c]), t = w.reduce((a, b) => a + b) || 1; w.forEach((x, c) => { jw[i * 4 + c] = Math.round(x / t * 255); s += jw[i * 4 + c]; if (w[c] > w[top]) top = c; ji[i * 4 + c] = jw[i * 4 + c] ? g.ji[i * 4 + c] : 0; }); jw[i * 4 + top] += 255 - s;
  }
  const v4 = { byteStride: 4 }, A = { POSITION: acc(p, 'VEC3', 5122, n, { normalized: true, min: lo, max: hi }, { byteStride: 8 }), NORMAL: acc(nn, 'VEC3', 5120, n, { normalized: true }, v4), TEXCOORD_0: acc(g.uv, 'VEC2', 5126, n), JOINTS_0: acc(ji, 'VEC4', 5121, n), WEIGHTS_0: acc(jw, 'VEC4', 5121, n, { normalized: true }) };
  if (g.col) { const c = new Uint8Array(n * 4).fill(255); for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) c[i * 4 + q] = Math.round(Math.max(0, Math.min(1, g.col[i * g.colN + q])) * 255); A.COLOR_0 = acc(c, 'VEC4', 5121, n, { normalized: true }); }
  let targets; if (g.mo) targets = Object.keys(FACES).map((_, f) => { const d = new Int16Array(n * 4), dn = new Int8Array(n * 4), lo = [0, 0, 0], hi = [0, 0, 0]; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const o = (i * FN + f) * 6 + c, q = d[i * 4 + c] = Math.round(g.mo[o] * S_ / R * 32767); lo[c] = Math.min(lo[c], q); hi[c] = Math.max(hi[c], q); dn[i * 4 + c] = Math.round(Math.max(-1, Math.min(1, g.mo[o + 3])) * 127); }
    return { POSITION: acc(d, 'VEC3', 5122, n, { normalized: true, min: lo, max: hi }, { byteStride: 8 }), NORMAL: acc(dn, 'VEC3', 5120, n, { normalized: true }, v4) }; });
  const I = n < 65536 ? Uint16Array.from(g.idx) : g.idx; if (name !== 'arms') G.materials.push({ name, ...mats[name] });
  G.meshes.push({ name, ...(targets && { extras: { targetNames: Object.keys(FACES) }, weights: Object.keys(FACES).map(() => 0) }), primitives: [{ attributes: A, ...(targets && { targets }), indices: acc(I, 'SCALAR', n < 65536 ? 5123 : 5125, I.length), material: name === 'arms' ? G.materials.findIndex(m => m.name === 'skin') : G.materials.length - 1 }] }); G.nodes[0].children.push(G.nodes.length); G.nodes.push({ name, mesh: G.meshes.length - 1, skin: 0 });
  total += I.length / 3; console.log(name.padEnd(7), I.length / 3, 'triangles', n, 'vertices');
}
G.buffers = [{ byteLength: size }]; let js = Buffer.from(JSON.stringify(G)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
const head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + size, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16); const bh = Buffer.alloc(8); bh.writeUInt32LE(size, 0); bh.write('BIN\0', 4);
writeFileSync(out, Buffer.concat([head, js, bh, ...chunks])); console.log('total', total, 'triangles,', ((28 + js.length + size) / 1048576).toFixed(2), 'MB');
