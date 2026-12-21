"""Put a new colour picture (ark_tablets.py's colour.png) into one of the Meshy ark's glbs, in the picture's own
format and size there: models/ark-meshy-hq.glb's JPEG 8192, models/ark-meshy.glb's WebP 4096 (meshopt-compressed:
its compressed views' places in the binary, kept in EXT_meshopt_compression, move with the rest).

python3 -I ark_tablets_glb.py <in.glb> <colour.png> <out.glb>
"""
import io, json, struct, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None


def main(src, png, dst):
    d = open(src, 'rb').read(); L = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + L])
    base = 20 + L + 8; blen = struct.unpack('<I', d[20 + L:24 + L])[0]; BIN = d[base:base + blen]
    t = J['textures'][J['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]
    src_i = t.get('extensions', {}).get('EXT_texture_webp', {}).get('source', t.get('source'))
    img = J['images'][src_i]; target = img['bufferView']; bv = J['bufferViews'][target]
    old = Image.open(io.BytesIO(BIN[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]))
    new = Image.open(png).convert('RGB')
    if new.size != old.size: new = new.resize(old.size, Image.LANCZOS)
    out = io.BytesIO()
    if img['mimeType'] == 'image/webp': new.save(out, 'WEBP', quality=88, method=6)
    else:   # the original's own quantization tables and chroma sampling: the rest of the picture as it was
        from PIL import JpegImagePlugin
        new.save(out, 'JPEG', qtables=old.quantization, subsampling=JpegImagePlugin.get_sampling(old), optimize=True)
    data = out.getvalue()
    print(f'{src}: colour picture {old.size[0]}x{old.size[1]} {img["mimeType"]}, {bv["byteLength"]} -> {len(data)} bytes')

    # every range of buffer 0 (the GLB's binary): views on it, and compressed views' data on it
    ranges = []
    for i, v in enumerate(J['bufferViews']):
        if v.get('buffer', 0) == 0: ranges.append((v.get('byteOffset', 0), v['byteLength'], v, i))
        m = v.get('extensions', {}).get('EXT_meshopt_compression')
        if m and m.get('buffer', 0) == 0: ranges.append((m.get('byteOffset', 0), m['byteLength'], m, None))
    ranges.sort(key=lambda r: r[0])
    nb = bytearray()
    for off, ln, owner, i in ranges:
        while len(nb) % 4: nb.append(0)
        chunk = data if (i == target and owner is bv) else BIN[off:off + ln]
        owner['byteOffset'] = len(nb); owner['byteLength'] = len(chunk); nb += chunk
    while len(nb) % 4: nb.append(0)
    J['buffers'][0]['byteLength'] = len(nb)
    J['asset'].setdefault('extras', {})['tablets'] = 'the Ten Commandments painted in by tools/ark_tablets.py'   # (it paints no glb twice)
    js = json.dumps(J, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    total = 12 + 8 + len(js) + 8 + len(nb)
    with open(dst, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total)); f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
        f.write(struct.pack('<I4s', len(nb), b'BIN\x00')); f.write(nb)
    print(f'wrote {dst} ({total} bytes)')


if __name__ == '__main__':
    main(*sys.argv[1:4])
