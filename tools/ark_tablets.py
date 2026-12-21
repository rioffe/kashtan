"""The Meshy ark's tablets: Meshy painted the Ten Commandments on the parochet's tablets as garbled letter-like shapes.
This paints the real words over them, in the colour picture of models/ark-meshy-hq.glb (8192), and writes the patched
picture out for both glbs (ark_tablets_glb.py puts it in).

The tablets lie flat on the parochet (the model's geometry and its normal and metal-roughness pictures carry no
letters), so only the colour picture changes. It works in the model's own frame (glTF: x right, y up, front +z):
  1. a straight-on picture of the tablets, drawn from the glb's own triangles and uv (a texel for each point);
  2. each panel (the dark arch inside a gold frame) found by flood fill, the old letters found in it and painted out
     (its navy's smooth shading and grain filled in);
  3. the ten lines set in Noto Sans Hebrew, bold and condensed, gold as the old letters, each where an old line was;
  4. every texel of the tablets' triangles in the 8192 picture given the new picture's colour at its point, and the
     texels just outside them (the charts' gutters, which mipmaps and filtering read) too, where no other triangle
     owns them.

Needs numpy, Pillow with raqm (right-to-left text) and the Noto Sans Hebrew of macOS's Supplemental fonts. From the
repository's root, with the glbs as made from the .blend (the -hq glb's colour picture is the one to paint):
  python3 -I tools/ark_tablets.py models/ark-meshy-hq.glb /tmp/tablets
  python3 -I tools/ark_tablets_glb.py models/ark-meshy-hq.glb /tmp/tablets/colour.png models/ark-meshy-hq.glb
  python3 -I tools/ark_tablets_glb.py models/ark-meshy.glb /tmp/tablets/colour.png models/ark-meshy.glb
(ark_tablets_glb.py marks a glb it writes, asset.extras.tablets, and this paints no glb so marked.)

python3 -I ark_tablets.py <ark-meshy-hq.glb> <out-dir>  ->  <out-dir>/colour.png (8192), tablets-before.png,
tablets-after.png (the straight-on pictures, for a look)
"""
import io, json, os, struct, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
Image.MAX_IMAGE_PIXELS = None

# The words, as the picture the model was made from has them (its letters' slips mended: it has ח for ת in תרצח,
# תענה, תחמד and תשא, ר for ה in ה׳, תהיה for יהיה, נ for ג in תגנב): the first tablet on the right, as Hebrew reads.
RIGHT = ['אנכי ה׳', 'לא יהיה', 'לא תשא', 'שמור את', 'כבד את']
LEFT = ['לא תרצח', 'לא תנאף', 'לא תגנב', 'לא תענה', 'לא תחמד']
FONT = '/System/Library/Fonts/Supplemental/NotoSansHebrew[wdth,wght].ttf'
# bold, and condensed to 80% (the old letters and the picture's are narrower than Noto's)
AXES = lambda f: [{b'Weight': 700, 'Weight': 700, b'Width': 80, 'Width': 80}.get(a['name'], a['default']) for a in f.get_variation_axes()]

# The straight-on picture: 1280 px over 0.0096 model units about (0, 0.029): twice the 8192 picture's density there.
G, S, X0, YT = 1280, 0.0096 / 1280, -0.0048, 0.029 + 0.0048
SEEDS = [(-0.00175, 0.0303), (0.00175, 0.0303)]   # a point of each panel's navy (between its first two lines)


def glb(path):
    d = open(path, 'rb').read(); L = struct.unpack('<I', d[12:16])[0]
    return d, json.loads(d[20:20 + L]), 20 + L + 8


def accessor(d, J, base, i):
    a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; o = base + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; dt = np.dtype({5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']])
    return np.frombuffer(d, dt, a['count'] * n, o).reshape(-1, n).astype(np.float64 if dt == np.float32 else np.int64)


def raster(t, margin=0.0):
    """Pixels (x, y) whose centres lie in, or within `margin` px of, each triangle of t (n, 3, 2) given in pixel units:
    their x, y, triangle (index into t) and barycentrics (n, 3)."""
    lo = np.floor(t.min(1) - margin - 0.5).astype(int); hi = np.ceil(t.max(1) + margin - 0.5).astype(int)
    S_ = int((hi - lo + 1).max()); out = []
    for oy in range(S_):
        for ox in range(S_):
            c = lo + np.array([ox, oy]); k = np.where((c[:, 0] <= hi[:, 0]) & (c[:, 1] <= hi[:, 1]))[0]
            if not len(k): continue
            p = c[k] + 0.5; a, b, cc = t[k, 0], t[k, 1], t[k, 2]; v0, v1, v2 = b - a, cc - a, p - a
            den = v0[:, 0] * v1[:, 1] - v1[:, 0] * v0[:, 1]; den = np.where(np.abs(den) < 1e-12, 1e-12, den)
            l1 = (v2[:, 0] * v1[:, 1] - v1[:, 0] * v2[:, 1]) / den; l2 = (v0[:, 0] * v2[:, 1] - v2[:, 0] * v0[:, 1]) / den
            bc = np.stack([1 - l1 - l2, l1, l2], 1)
            edge = np.stack([np.linalg.norm(cc - b, axis=1), np.linalg.norm(cc - a, axis=1), np.linalg.norm(b - a, axis=1)], 1)
            out_by = np.max(-bc * (np.abs(den)[:, None] / np.maximum(edge, 1e-9)), 1)   # how far outside, px
            m = out_by <= margin + 1e-9
            out.append((c[k[m], 0], c[k[m], 1], k[m], bc[m]))
    return [np.concatenate(z) for z in zip(*out)]


def bilinear(img, x, y):
    """img (h, w, c) float at pixel-centre coordinates x, y (clamped)."""
    h, w = img.shape[:2]; x = np.clip(x - 0.5, 0, w - 1.001); y = np.clip(y - 0.5, 0, h - 1.001)
    x0, y0 = x.astype(int), y.astype(int); fx, fy = (x - x0)[:, None], (y - y0)[:, None]
    return (img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy) + img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy)


def blur(a, sigma):
    """Gaussian blur of a 2D array (FFT, edges wrapped: used well inside the picture)."""
    h, w = a.shape; fy = np.fft.fftfreq(h)[:, None]; fx = np.fft.fftfreq(w)[None, :]
    return np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * sigma) ** 2 * (fx ** 2 + fy ** 2))))


def dilate(m, r):
    out = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy <= r * r: out |= np.roll(np.roll(m, dy, 0), dx, 1)
    return out


def main(src, outdir):
    os.makedirs(outdir, exist_ok=True)
    d, J, base = glb(src)
    if J['asset'].get('extras', {}).get('tablets'):
        raise SystemExit(f'{src}: its tablets are painted already (asset.extras.tablets): paint a glb as made from the .blend')
    prim = J['meshes'][0]['primitives'][0]
    P = accessor(d, J, base, prim['attributes']['POSITION']); UV = accessor(d, J, base, prim['attributes']['TEXCOORD_0'])
    I = accessor(d, J, base, prim['indices']).reshape(-1, 3)
    ci = J['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']; im = J['textures'][ci]['source']
    bv = J['bufferViews'][J['images'][im]['bufferView']]; o = base + bv.get('byteOffset', 0)
    col = np.asarray(Image.open(io.BytesIO(d[o:o + bv['byteLength']])).convert('RGB')); W = col.shape[1]
    print(f'colour picture {W}x{col.shape[0]}, {len(I)} triangles')

    # The tablets' triangles: facing front, their middles in the straight-on picture's square.
    c = P[I].mean(1); n = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); nz = n[:, 2] / np.maximum(np.linalg.norm(n, axis=1), 1e-30)
    sel = np.where((c[:, 0] > X0) & (c[:, 0] < X0 + G * S) & (c[:, 1] < YT) & (c[:, 1] > YT - G * S) & (nz > 0.2))[0]
    to_pic = lambda x, y: ((x - X0) / S, (YT - y) / S)

    # 1. The straight-on picture: the front-most triangle at each pixel, its texel there.
    px, py = to_pic(P[I[sel]][..., 0], P[I[sel]][..., 1])
    gx, gy, k, bc = raster(np.stack([px, py], -1))
    tri = sel[k]; pos = np.einsum('nk,nkd->nd', bc, P[I[tri]]); uv = np.einsum('nk,nkd->nd', bc, UV[I[tri]])
    ok = (gx >= 0) & (gx < G) & (gy >= 0) & (gy < G); gx, gy, pos, uv = gx[ok], gy[ok], pos[ok], uv[ok]
    order = np.argsort(pos[:, 2]); gx, gy, pos, uv = gx[order], gy[order], pos[order], uv[order]   # the nearest written last
    pic = np.zeros((G, G, 3)); zpic = np.full((G, G), np.nan)
    pic[gy, gx] = bilinear(col.astype(float), uv[:, 0] * W, uv[:, 1] * W); zpic[gy, gx] = pos[:, 2]
    Image.fromarray(pic.astype(np.uint8)).save(f'{outdir}/tablets-before.png')

    # 2. The panels: the navy around each seed, flood-filled through what is not gold, its rows closed over the letters.
    # (gold: yellow to orange, so the grey flecks Meshy left along the frames' feet fall in the panels)
    gold = ((pic[..., 0] > 60) & (pic[..., 0] - pic[..., 2] > 50)) | np.isnan(zpic)
    panels = []
    for sx, sy in SEEDS:
        # (a copy: Pillow 13 shares the array's memory, and a flood fill there is lost)
        m = Image.fromarray(np.where(gold, 255, 0).astype(np.uint8)).copy(); x, y = map(int, to_pic(sx, sy))
        if gold[y, x]: raise SystemExit(f'the seed {sx, sy} is not on the navy')
        ImageDraw.floodfill(m, (x, y), 128); reg = np.asarray(m) == 128
        ys, xs = np.where(reg); print(f'panel at {sx:+.5f}: {reg.sum()} px, x {xs.min()}..{xs.max()}, y {ys.min()}..{ys.max()}')
        if reg.sum() > 0.2 * G * G: raise SystemExit('the flood leaked out of the panel')
        full = np.zeros_like(reg)
        for r in range(ys.min(), ys.max() + 1):
            xr = np.where(reg[r])[0]
            if len(xr): full[r, xr.min():xr.max() + 1] = True
        panels.append(full)
    panel = panels[0] | panels[1]
    zp = np.nanmedian(zpic[panel]); panel &= np.abs(zpic - zp) < 3e-5   # (3 mm in the hall: not a lion's paw before it)
    print(f'panels at z {zp:.6f}; {panel.sum()} px')

    # The navy made anew: its smooth shading, from the navy well clear of the old letters and their soft bluish glow
    # (the navy is blue: red and blue tell it from them), and a grain as its own. All of the panel but the 10 px along
    # its frame, where the shadow at the frame's foot is kept as it is (no letter comes near it).
    medb = np.median(pic[panel][:, 2])
    old = dilate(panel & ((pic[..., 0] > 10) | (pic[..., 2] > medb + 10)), 8) & panel
    bg = panel & ~old; wgt = blur(bg.astype(float), 16)
    smooth = np.stack([blur(np.where(bg, pic[..., i], 0), 16) / np.maximum(wgt, 1e-6) for i in range(3)], -1)
    g = (pic - smooth)[bg]
    rng = np.random.default_rng(7); noise = rng.normal(0, 1, (G, G, 3)) * g.std(0)
    inner = ~dilate(~panel, 10)
    w = np.maximum(np.clip(blur(inner.astype(float), 3), 0, 1), old & ~dilate(~panel, 2))[..., None]
    clean = pic * (1 - w) + (smooth + noise) * w
    print('navy: mean', pic[bg].mean(0).round(1), 'grain sd', g.std(0).round(2), f'(clear of the old letters: {bg.sum() / panel.sum():.0%} of the panels)')

    # 3. The new lines: where the old ones were (their rows of gold in each panel), one size for all ten.
    font = ImageFont.truetype(FONT, 100, layout_engine=ImageFont.Layout.RAQM)
    font.set_variation_by_axes(AXES(font))
    oldg = panel & (pic[..., 0] > 120)
    lines = []
    for p, words in zip(panels, (LEFT, RIGHT)):
        prof = (oldg & p).sum(1) > 3; rows = np.where(prof)[0]
        runs = np.split(rows, np.where(np.diff(rows) > 12)[0] + 1); runs = [r for r in runs if len(r) > 20]
        if len(runs) != 5: raise SystemExit(f'found {len(runs)} lines of old letters in a panel, not 5')
        xs = np.where(p.any(0))[0]
        for r, w in zip(runs, words):
            cols = np.where((oldg & p)[r].any(0))[0]
            lines.append(dict(words=w, top=r.min(), bottom=r.max(), x0=cols.min(), x1=cols.max(), mid=(xs.min() + xs.max()) / 2, panel_w=xs.max() - xs.min()))
    # the size: the letters' body (the height of ת) as tall as the old letters' (their rows' median height, less the
    # strays above), and no line wider than the old lines' widest
    tb = font.getbbox('ת', direction='rtl'); body = tb[3] - tb[1]
    old_h = np.median([l['bottom'] - l['top'] for l in lines]); size = 100 * 0.80 * old_h / body
    widest = max(font.getbbox(l['words'], direction='rtl')[2] - font.getbbox(l['words'], direction='rtl')[0] for l in lines) * size / 100
    old_w = max(l['x1'] - l['x0'] for l in lines); size = min(size, size * old_w / widest)
    font = ImageFont.truetype(FONT, int(round(size * 4)), layout_engine=ImageFont.Layout.RAQM)
    font.set_variation_by_axes(AXES(font))
    print(f'old letters {old_h:.0f} px high, lines up to {old_w} px wide; font {size:.1f} px (set at 4x)')
    big = Image.new('L', (G * 4, G * 4), 0); dr = ImageDraw.Draw(big)
    tb = font.getbbox('ת', anchor='ls', direction='rtl')   # (from the baseline)
    for l in lines:
        # the body's middle on the old line's middle (taken over its gold, less ascenders: the lower 80%)
        cy = (l['top'] + 0.2 * (l['bottom'] - l['top']) + l['bottom']) / 2
        dr.text((l['mid'] * 4, cy * 4 - (tb[1] + tb[3]) / 2), l['words'], font=font, fill=255, anchor='ms', direction='rtl')
    ink = np.asarray(big.resize((G, G), Image.BOX)).astype(float) / 255 * panel
    # gold as the old letters': their colours' spread, lit from the upper left by the letters' own edges (a low relief)
    og = pic[panel & (pic[..., 0] > 150)]; lo, mid, hi = np.percentile(og, 10, 0), np.median(og, 0), np.percentile(og, 95, 0)
    h = blur(ink, 1.6); sh = np.clip((np.roll(h, 1, 1) - h) * 0.7 + (np.roll(h, 1, 0) - h) * 0.7, -1, 1) * 6
    shade = np.clip(sh, -1, 1)[..., None]
    gcol = np.where(shade > 0, mid + (hi - mid) * shade, mid + (mid - lo) * shade)
    shadow = np.clip(blur(np.roll(np.roll(ink, 2, 0), 2, 1), 1.5) - ink, 0, 1)[..., None] * 0.6   # a soft shadow, down right
    new = clean * (1 - shadow) * (1 - ink[..., None]) + gcol * ink[..., None]
    new = np.where(panel[..., None], new, pic)
    Image.fromarray(np.clip(new, 0, 255).astype(np.uint8)).save(f'{outdir}/tablets-after.png')
    print('old gold: p10', lo.round(), 'median', mid.round(), 'p95', hi.round())

    # 4. Into the colour picture: each texel of the tablets' triangles (and their gutters, 2.5 texels out) at its point.
    tu = UV[I[sel]] * W
    cx, cy, k, bc = raster(tu, margin=2.5)
    tri = sel[k]; pos = np.einsum('nk,nkd->nd', bc, P[I[tri]])
    fx, fy = to_pic(pos[:, 0], pos[:, 1])
    inside = (fx >= 0) & (fx < G) & (fy >= 0) & (fy < G)
    cx, cy, pos, fx, fy, k, bc = cx[inside], cy[inside], pos[inside], fx[inside], fy[inside], k[inside], bc[inside]
    pm = bilinear(panel[..., None].astype(float), fx, fy)[:, 0]
    keep = (pm > 0.999) & (np.abs(pos[:, 2] - zp) < 3e-5)
    # the gutters: not where another triangle is (any triangle whose uv box meets these texels' 64-texel tiles)
    strict = (np.max(-bc, 1) <= 1e-9)
    tiles = np.zeros((W // 64 + 1, W // 64 + 1), bool); tiles[cy[keep] // 64, cx[keep] // 64] = True
    tiles = dilate(tiles, 1)
    allt = UV[I] * W; tlo = (allt.min(1) // 64).astype(int); thi = (allt.max(1) // 64).astype(int)
    near = np.zeros(len(I), bool)
    for ty in range(2):
        for tx in range(2):
            yy = np.clip(np.where(ty, thi[:, 1], tlo[:, 1]), 0, W // 64); xx = np.clip(np.where(tx, thi[:, 0], tlo[:, 0]), 0, W // 64)
            near |= tiles[yy, xx]
    near[sel] = False; others = np.where(near)[0]
    owned = np.zeros((W, W), bool)
    ox, oy, _, _ = raster(allt[others]); okk = (ox >= 0) & (ox < W) & (oy >= 0) & (oy < W); owned[oy[okk], ox[okk]] = True
    keep &= strict | ~owned[np.clip(cy, 0, W - 1), np.clip(cx, 0, W - 1)]
    keep &= (cx >= 0) & (cx < W) & (cy >= 0) & (cy < W)
    print(f'{len(others)} other triangles near; {keep.sum()} texels written ({(keep & ~strict).sum()} in gutters)')
    val = bilinear(new, fx[keep], fy[keep])
    out = col.copy(); out[cy[keep], cx[keep]] = np.clip(np.round(val), 0, 255).astype(np.uint8)
    Image.fromarray(out).save(f'{outdir}/colour.png')
    print(f'wrote {outdir}/colour.png')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
