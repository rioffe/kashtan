// overlapping coplanar triangles in the ?drawn building that can be seen from outside (z-fighting)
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
      if (bb.min.x > CX - 21.5 && bb.max.x < CX + 21.5 && bb.min.z > CZ - 14.5 && bb.max.z < CZ + 14.5) meshes.push(o); });
    const tris = [];
    meshes.forEach((m, mi) => { const P = m.geometry.attributes.position, I = m.geometry.index.array;
      for (let k = 0; k < I.length; k += 3){ const a = new T.Vector3().fromBufferAttribute(P, I[k]), b = new T.Vector3().fromBufferAttribute(P, I[k + 1]), c = new T.Vector3().fromBufferAttribute(P, I[k + 2]);
        const n = new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(c, a)), ar = n.length() / 2; if (ar < 1e-6) continue; n.normalize();
        const ax = Math.abs(n.x) >= Math.abs(n.y) && Math.abs(n.x) >= Math.abs(n.z) ? 'x' : Math.abs(n.y) >= Math.abs(n.z) ? 'y' : 'z'; if (n[ax] < 0) n.negate();
        tris.push({ mi, a, b, c, n, d: n.dot(a), ax, ar }); } });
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
        hits.push({ pt, n: t.n.clone(), ar, mi: [A.t.mi, C.t.mi] }); } }
    // seen from outside? a ray off the overlap along either side of its plane, out 60 m, meeting nothing of the building
    const rc = new T.Raycaster(); rc.far = 60; const vis = [], seenAt = new Set();
    for (const h of hits){ let seen = false; const at = [h.pt.x, h.pt.y, h.pt.z].map(v => Math.round(v * 20)).join(',') + h.n.toArray().map(v => Math.round(v * 10)).join(',');   // (one ray per 5 cm)
      if (seenAt.has(at)) continue; seenAt.add(at);
      for (const s of [1, -1]){ const dir = h.n.clone().multiplyScalar(s); if (dir.y < -0.3) continue;   // (down is the ground)
        rc.set(h.pt.clone().addScaledVector(dir, 0.004), dir); if (!rc.intersectObjects(meshes, false).length){ seen = true; break; } }
      if (seen) vis.push(h); }
    const fmt = h => `u ${(h.pt.x - CX).toFixed(2)} v ${(h.pt.z - CZ).toFixed(2)} h ${(h.pt.y - 0.143).toFixed(2)} n ${h.n.toArray().map(x => x.toFixed(2)).join(',')} area ${h.ar.toFixed(3)} meshes ${h.mi}`;
    return { meshes: meshes.length, tris: tris.length, overlaps: hits.length, visible: vis.length, list: [...new Set(vis.sort((a, b) => b.ar - a.ar).map(h => fmt(h).replace(/area [0-9.]+ /, '')))].slice(0, 80) }; });
  console.log(JSON.stringify(out, null, 1));
  await b.close(); })();
