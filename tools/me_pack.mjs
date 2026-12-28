// Compresses models from me_shrink.mjs for the web, in place (meshopt geometry, WebP hair; needs cwebp):
//   node tools/me_pack.mjs <folder with node_modules/meshoptimizer> <model.glb>...
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
const [root, ...files] = process.argv.slice(2), { MeshoptEncoder } = await import(pathToFileURL(createRequire(join(root, 'package.json')).resolve('meshoptimizer')));
await MeshoptEncoder.ready;
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, EXT = 'EXT_meshopt_compression', WEBP = 'EXT_texture_webp', tmp = mkdtempSync(join(tmpdir(), 'pack-'));
for (const f of files) {
  const b = readFileSync(f), n = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), out = [];
  if (J.extensionsUsed?.includes(EXT)) { console.log(f, 'is packed already'); continue; }
  let size = 0, plain = 0; const put = d => { const at = size; out.push(d); size += d.length; const pad = -size & 3; if (pad) { out.push(Buffer.alloc(pad)); size += pad; } return at; };
  const indices = new Set(J.meshes.flatMap(m => m.primitives.map(p => p.indices))), users = J.bufferViews.map(() => []); J.accessors.forEach((a, i) => users[a.bufferView].push(i));
  let webp = false;
  J.bufferViews = J.bufferViews.map((v, i) => {
    let d = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); const [u, ...more] = users[i];
    const img = J.images?.findIndex(m => m.bufferView === i) ?? -1;
    if (img >= 0 && J.images[img].mimeType === 'image/png') {
      const a = join(tmp, 'a.png'), o = join(tmp, 'a.webp'); writeFileSync(a, d); execFileSync('cwebp', ['-quiet', '-q', '82', '-alpha_q', '90', a, '-o', o]); d = readFileSync(o); J.images[img].mimeType = 'image/webp'; webp = true;
      for (const t of J.textures) if (t.source === img) { delete t.source; t.extensions = { [WEBP]: { source: img } }; }
    }
    const a = J.accessors[u]; if (!a || more.length) return { buffer: 0, byteOffset: put(d), byteLength: d.length, ...(v.byteStride && { byteStride: v.byteStride }) };
    const isIndex = indices.has(u), stride = v.byteStride || SIZE[a.type] * BYTES[a.componentType]; if (!isIndex && (stride & 3 || stride > 256)) return { buffer: 0, byteOffset: put(d), byteLength: d.length };
    d = d.subarray(0, a.count * stride); const mode = isIndex ? 'TRIANGLES' : 'ATTRIBUTES', c = Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(d), a.count, stride, mode)), at = plain; plain += d.length + (-d.length & 3);
    return { buffer: 1, byteOffset: at, byteLength: d.length, ...(!isIndex && v.byteStride && { byteStride: stride }), ...(v.target && { target: v.target }), extensions: { [EXT]: { buffer: 0, byteOffset: put(c), byteLength: c.length, byteStride: stride, count: a.count, mode } } };
  });
  J.buffers = [{ byteLength: size }, { byteLength: plain, extensions: { [EXT]: { fallback: true } } }];
  const more = [EXT, ...(webp ? [WEBP] : [])]; J.extensionsUsed = [...(J.extensionsUsed || []), ...more]; J.extensionsRequired = [...(J.extensionsRequired || []), ...more];
  let j = Buffer.from(JSON.stringify(J)); j = Buffer.concat([j, Buffer.alloc(-j.length & 3, 32)]); const h = Buffer.alloc(20), h2 = Buffer.alloc(8); h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + size, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); h2.writeUInt32LE(size); h2.write('BIN\0', 4);
  writeFileSync(f, Buffer.concat([h, j, h2, ...out])); console.log(f, (b.length / 1e6).toFixed(2), '->', ((28 + j.length + size) / 1e6).toFixed(2), 'MB');
}
rmSync(tmp, { recursive: true });
