// overlapping coplanar triangles in the ?drawn building that can be seen from outside (z-fighting): a pair counts only from a side both are
// drawn from (their materials' sides, the way each faces), and only if a ray off it that way, out 60 m, meets nothing of the building and
// does not pass through the hall's room (the inside of the shell is never seen). Needs the game served at localhost:8765; prints JSON
const puppeteer = require('/opt/homebrew/lib/node_modules/@mermaid-js/mermaid-cli/node_modules/puppeteer');
(async () => {
  const b = await puppeteer.launch({ headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'], protocolTimeout: 1800000 });
  const p = await b.newPage(); await p.setViewport({ width: 600, height: 400 });
  await p.goto('http://localhost:8765/index.html?s=1.5&tod=0.45&noui&drawn&cam=40,1.7,169,1.57,0', { waitUntil: 'load', timeout: 120000 });
  await new Promise(r => setTimeout(r, 8000));
  const out = await p.evaluate(async () => {
    const T = await import('https://unpkg.com/three@0.160.0/build/three.module.js');
    const CX = 3.4, CZ = 169, scene = window.__k.SYN.door.g[0].parent, meshes = [];
    scene.children.forEach(o => { if (!o.isMesh || o.isInstancedMesh || !o.visible || !o.geometry.index || !o.geometry.attributes.position.array || !o.geometry.index.array) return; o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox;
      if (bb.min.x > CX - 23.5 && bb.max.x < CX + 23.5 && bb.min.z > CZ - 15.5 && bb.max.z < CZ + 15.5) meshes.push(o); });
    const tris = [];
    meshes.forEach((m, mi) => { const P = m.geometry.attributes.position, I = m.geometry.index.array;
      for (let k = 0; k < I.length; k += 3){ const a = new T.Vector3().fromBufferAttribute(P, I[k]), b = new T.Vector3().fromBufferAttribute(P, I[k + 1]), c = new T.Vector3().fromBufferAttribute(P, I[k + 2]);
        const n = new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(c, a)), ar = n.length() / 2; if (ar < 1e-6) continue; n.normalize();
        const ax = Math.abs(n.x) >= Math.abs(n.y) && Math.abs(n.x) >= Math.abs(n.z) ? 'x' : Math.abs(n.y) >= Math.abs(n.z) ? 'y' : 'z', fl = n[ax] < 0 ? -1 : 1; if (fl < 0) n.negate();
        tris.push({ mi, a, b, c, n, d: n.dot(a), ax, ar, fl, sd: Array.isArray(m.material) ? T.DoubleSide : m.material.side }); } });   // (fl: which way it faces along n; sd: the sides drawn)
    const key = t => [Math.round(t.n.x * 300), Math.round(t.n.y * 300), Math.round(t.n.z * 300), Math.round(t.d * 200)].join(',');
    const B = new Map(); for (const t of tris){ const k = key(t); if (!B.has(k)) B.set(k, []); B.get(k).push(t); }
    const to2 = (t, v) => t.ax === 'x' ? [v.y, v.z] : t.ax === 'y' ? [v.x, v.z] : [v.x, v.y];
    const area = (q) => { let s = 0; for (let i = 0; i < q.length; i++){ const [x1, y1] = q[i], [x2, y2] = q[(i + 1) % q.length]; s += x1 * y2 - x2 * y1; } return s / 2; };
    const clip = (S, C) => { const ccw = area(C) > 0; let o = S;   // (Sutherland-Hodgman: S clipped by the convex C)
      for (let i = 0; i < C.length && o.length; i++){ const A = C[i], Bq = C[(i + 1) % C.length], inside = (P_) => { const cr = (Bq[0] - A[0]) * (P_[1] - A[1]) - (Bq[1] - A[1]) * (P_[0] - A[0]); return ccw ? cr > 1e-9 : cr < -1e-9; };
        const inp = o; o = []; for (let j = 0; j < inp.length; j++){ const P0 = inp[j], P1 = inp[(j + 1) % inp.length], i0 = inside(P0), i1 = inside(P1);
          if (i0) o.push(P0); if (i0 !== i1){ const d0 = (Bq[0] - A[0]) * (P0[1] - A[1]) - (Bq[1] - A[1]) * (P0[0] - A[0]), d1 = (Bq[0] - A[0]) * (P1[1] - A[1]) - (Bq[1] - A[1]) * (P1[0] - A[0]), s = d0 / (d0 - d1); o.push([P0[0] + s * (P1[0] - P0[0]), P0[1] + s * (P1[1] - P0[1])]); } } } return o; };
    const hits = [];
    for (const L of B.values()){ if (L.length < 2) continue;
      const Q = L.map(t => { const q = [to2(t, t.a), to2(t, t.b), to2(t, t.c)]; return { t, q, x0: Math.min(...q.map(v => v[0])), x1: Math.max(...q.map(v => v[0])), y0: Math.min(...q.map(v => v[1])), y1: Math.max(...q.map(v => v[1])) }; });
      Q.sort((a, b) => a.x0 - b.x0);   // (swept along x: only those whose spans in x meet are tried)
      for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length && Q[j].x0 < Q[i].x1; j++){ const A = Q[i], C = Q[j];
        if (A.y1 <= C.y0 || C.y1 <= A.y0) continue;
        const o = clip(A.q, C.q); if (o.length < 3) continue; const ar = Math.abs(area(o)); if (ar < 2e-4) continue;
        const cx = o.reduce((s, v) => s + v[0], 0) / o.length, cy = o.reduce((s, v) => s + v[1], 0) / o.length, t = A.t;
        // back to 3D: the plane's point with those two coordinates
        const pt = new T.Vector3(); const k2 = t.ax === 'x' ? ['y', 'z', 'x'] : t.ax === 'y' ? ['x', 'z', 'y'] : ['x', 'y', 'z'];
        pt[k2[0]] = cx; pt[k2[1]] = cy; pt[k2[2]] = (t.d - t.n[k2[0]] * cx - t.n[k2[1]] * cy) / t.n[k2[2]];
        hits.push({ pt, n: t.n.clone(), ar, mi: [A.t.mi, C.t.mi], pr: [A.t, C.t] }); } }
    // seen from outside? a ray off the overlap along either side of its plane, out 60 m, meeting nothing of the building
    // (the rays marched through a grid of 0.5 m cells holding the triangles, Amanatides and Woo's walk, and each triangle in a cell
    // tried as three's Raycaster tries it: a FrontSide face only from its front, a BackSide one only from its back; casting them with
    // the Raycaster itself tried every triangle of the building's merged meshes for each, which took the scan past half an hour)
    const NT = tris.length; let nT = 0; const TV = new Float64Array(NT * 9), TS = new Int8Array(NT), LO = [Infinity, Infinity, Infinity], HI = [-Infinity, -Infinity, -Infinity];
    meshes.forEach(m => { const P = m.geometry.attributes.position.array, I = m.geometry.index.array, side = Array.isArray(m.material) ? T.DoubleSide : m.material.side;
      for (let k = 0; k < I.length; k += 3){ for (let j = 0; j < 3; j++) for (let c = 0; c < 3; c++){ const v = P[I[k + j] * 3 + c]; TV[nT * 9 + j * 3 + c] = v; if (v < LO[c]) LO[c] = v; if (v > HI[c]) HI[c] = v; }
        TS[nT++] = side; } });
    const G = 0.5, N3 = [0, 1, 2].map(c => Math.max(1, Math.ceil((HI[c] - LO[c]) / G))), cellOf = (c, v) => Math.min(N3[c] - 1, Math.max(0, Math.floor((v - LO[c]) / G)));
    const span = (i) => [0, 1, 2].map(c => [cellOf(c, Math.min(TV[i * 9 + c], TV[i * 9 + 3 + c], TV[i * 9 + 6 + c])), cellOf(c, Math.max(TV[i * 9 + c], TV[i * 9 + 3 + c], TV[i * 9 + 6 + c]))]);
    const ST = new Int32Array(N3[0] * N3[1] * N3[2] + 1);
    for (let pass = 0; pass < 2; pass++){ if (pass) for (let i = 1; i < ST.length; i++) ST[i] += ST[i - 1];
      var LS = pass ? new Int32Array(ST[ST.length - 1]) : null; const fill = pass ? ST.slice() : null;
      for (let i = 0; i < nT; i++){ const [[x0, x1], [y0, y1], [z0, z1]] = span(i);
        for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++){ const cl = x + N3[0] * (y + N3[1] * z); if (pass) LS[fill[cl]++] = i; else ST[cl + 1]++; } } }
    const mark = new Int32Array(nT); let stamp = 0;
    const triHit = (i, o, d, far) => { const q = i * 9, ax = TV[q], ay = TV[q + 1], az = TV[q + 2], e1x = TV[q + 3] - ax, e1y = TV[q + 4] - ay, e1z = TV[q + 5] - az, e2x = TV[q + 6] - ax, e2y = TV[q + 7] - ay, e2z = TV[q + 8] - az;
      const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x; let DdN = d[0] * nx + d[1] * ny + d[2] * nz, sg;
      if (DdN > 0){ if (TS[i] === T.FrontSide) return false; sg = 1; } else if (DdN < 0){ if (TS[i] === T.BackSide) return false; sg = -1; DdN = -DdN; } else return false;
      const qx = o[0] - ax, qy = o[1] - ay, qz = o[2] - az;
      const b1 = sg * (d[0] * (qy * e2z - qz * e2y) + d[1] * (qz * e2x - qx * e2z) + d[2] * (qx * e2y - qy * e2x)); if (b1 < 0) return false;
      const b2 = sg * (d[0] * (e1y * qz - e1z * qy) + d[1] * (e1z * qx - e1x * qz) + d[2] * (e1x * qy - e1y * qx)); if (b2 < 0 || b1 + b2 > DdN) return false;
      const t = -sg * (qx * nx + qy * ny + qz * nz) / DdN; return t >= 0 && t <= far; };
    // (the hall is inside: no ray goes through it, the drawn walls never seen from within (the outside hidden when one is in the hall), as a
    // ray into the empty shell, out through the gap at a door's edge, would have it)
    const HB = [[CX - 17.3, CX + 17.3], [0.643, 14.143], [CZ - 11.3, CZ + 11.3]];
    const inHall = (o, d, far) => { let a0 = 0, a1 = far; for (let c = 0; c < 3; c++){ const [lo, hi] = HB[c];
      if (Math.abs(d[c]) < 1e-12){ if (o[c] < lo || o[c] > hi) return false; continue; } let a = (lo - o[c]) / d[c], b = (hi - o[c]) / d[c]; if (a > b) [a, b] = [b, a]; a0 = Math.max(a0, a); a1 = Math.min(a1, b); } return a0 < a1; };
    const blocked = (o, d, far) => { if (inHall(o, d, far)) return true; let t0 = 0, t1 = far;
      for (let c = 0; c < 3; c++){ if (Math.abs(d[c]) < 1e-12){ if (o[c] < LO[c] || o[c] > HI[c]) return false; continue; }
        let a = (LO[c] - o[c]) / d[c], b = (HI[c] - o[c]) / d[c]; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
      if (t0 > t1) return false;
      const ix = [0, 1, 2].map(c => cellOf(c, o[c] + d[c] * t0)), sx = [0, 1, 2].map(c => d[c] > 0 ? 1 : d[c] < 0 ? -1 : 0);
      const tM = [0, 1, 2].map(c => sx[c] === 0 ? Infinity : (LO[c] + (ix[c] + (sx[c] > 0 ? 1 : 0)) * G - o[c]) / d[c]), tD = [0, 1, 2].map(c => sx[c] === 0 ? Infinity : G / Math.abs(d[c]));
      stamp++;
      for (;;){ const cl = ix[0] + N3[0] * (ix[1] + N3[1] * ix[2]);
        for (let k = ST[cl]; k < ST[cl + 1]; k++){ const i = LS[k]; if (mark[i] === stamp) continue; mark[i] = stamp; if (triHit(i, o, d, far)) return true; }
        const c = tM[0] < tM[1] ? (tM[0] < tM[2] ? 0 : 2) : (tM[1] < tM[2] ? 1 : 2); if (tM[c] > t1) return false;
        ix[c] += sx[c]; if (ix[c] < 0 || ix[c] >= N3[c]) return false; tM[c] += tD[c]; } };
    const vis = [], seenAt = new Set();
    for (const h of hits){ let seen = false; const at = [h.pt.x, h.pt.y, h.pt.z].map(v => Math.round(v * 20)).join(',') + h.n.toArray().map(v => Math.round(v * 10)).join(',');   // (one ray per 5 cm)
      if (seenAt.has(at)) continue; seenAt.add(at);
      for (const s of [1, -1]){ const dir = h.n.clone().multiplyScalar(s); if (dir.y < -0.3) continue;   // (down is the ground)
        if (!h.pr.every(t => t.sd === T.DoubleSide || (t.sd === T.BackSide ? t.fl * s < 0 : t.fl * s > 0))) continue;   // (from this side only one of them drawn: no fight to see, as a wall's face and the back of a sill on it)
        const o = h.pt.clone().addScaledVector(dir, 0.004); if (!blocked([o.x, o.y, o.z], [dir.x, dir.y, dir.z], 60)){ seen = true; break; } }
      if (seen) vis.push(h); }
    const fmt = h => `u ${(h.pt.x - CX).toFixed(2)} v ${(h.pt.z - CZ).toFixed(2)} h ${(h.pt.y - 0.143).toFixed(2)} n ${h.n.toArray().map(x => x.toFixed(2)).join(',')} area ${h.ar.toFixed(3)} meshes ${h.mi}`;
    return { meshes: meshes.length, tris: tris.length, overlaps: hits.length, visible: vis.length, list: [...new Set(vis.sort((a, b) => b.ar - a.ar).map(h => fmt(h).replace(/area [0-9.]+ /, '')))].slice(0, 80) }; });
  console.log(JSON.stringify(out, null, 1));
  await b.close(); })();
