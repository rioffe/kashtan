#!/usr/bin/env python3
"""worldmap.py: the political map of the world on the wall of my room, from Natural Earth's countries (public domain), as the world was in
1984: the Soviet republics one country, and Yugoslavia's, Czechoslovakia's, Ethiopia with Eritrea, Sudan with South Sudan. Writes the
data into index.html between its WORLD markers (the drawing is index.html's own: `worldMap`).

    curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
    python3 tools/worldmap.py ne_50m_admin_0_countries.geojson

Each country's outlines are simplified (Douglas-Peucker, to under a pixel of the map's texture), islands too small to see left out, the
points kept to 0.02 degrees; each country given one of six colours, its neighbours others (the Soviet Union its own pink); the whole packed
as base64 VLQ, the way source maps pack theirs: each country's colour; which countries were made of several (their inner borders are
not drawn); and the rings, each its country's number and then its points, the first one whole and each after it a step from the last.
"""
import json, math, os, re, sys

Q = 0.02          # degrees a step of the packed points
TOL = 0.035       # Douglas-Peucker's tolerance, in degrees (the texture has 11.4 pixels to a degree across)
MIN_AREA = 0.06   # square degrees: an island smaller than this is left out
UNITED = {   # 1984's countries from today's
    'SU': ['RUS', 'UKR', 'BLR', 'EST', 'LVA', 'LTU', 'MDA', 'GEO', 'ARM', 'AZE', 'KAZ', 'UZB', 'TKM', 'KGZ', 'TJK'],
    'YU': ['SVN', 'HRV', 'BIH', 'SRB', 'MNE', 'MKD', 'KOS'], 'CS': ['CZE', 'SVK'], 'ETH': ['ETH', 'ERI'], 'SDN': ['SDN', 'SSD'],
}
B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'


def vlq(n):
    v = (-n << 1) | 1 if n < 0 else n << 1; out = ''
    while True:
        d = v & 31; v >>= 5
        out += B64[d | (32 if v else 0)]
        if not v:
            return out


def dp(pts, tol):
    """Douglas-Peucker on an open chain"""
    if len(pts) < 3:
        return pts
    (x0, y0), (x1, y1) = pts[0], pts[-1]; dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1e-12
    i, dm = 0, -1.0
    for k in range(1, len(pts) - 1):
        x, y = pts[k]; d = abs(dy * x - dx * y + x1 * y0 - y1 * x0) / L if math.hypot(dx, dy) > 1e-12 else math.hypot(x - x0, y - y0)
        if d > dm:
            i, dm = k, d
    if dm <= tol:
        return [pts[0], pts[-1]]
    return dp(pts[:i + 1], tol)[:-1] + dp(pts[i:], tol)


def area(r):
    return abs(sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1))) / 2


def main(path):
    feats = json.load(open(path))['features']
    member = {a: g for g, ms in UNITED.items() for a in ms}
    groups, rings = {}, []
    for f in feats:
        p = f['properties']; a3 = p.get('ADM0_A3') or p.get('ISO_A3')
        if a3 == 'ATA':
            continue   # (Antarctica is below the map's edge)
        g = member.get(a3, a3); groups.setdefault(g, len(groups))
        geo = f['geometry']; polys = geo['coordinates'] if geo['type'] == 'MultiPolygon' else [geo['coordinates']]
        for poly in polys:
            for ring in poly[:1]:   # (the outer ring: no country's holes are big enough to show)
                if area(ring) < MIN_AREA:
                    continue
                far = max(range(len(ring)), key=lambda k: (ring[k][0] - ring[0][0]) ** 2 + (ring[k][1] - ring[0][1]) ** 2)
                s = dp(ring[:far + 1], TOL)[:-1] + dp(ring[far:], TOL)
                q = []
                for x, y in s:
                    pt = (round(x / Q), round(y / Q))
                    if not q or q[-1] != pt:
                        q.append(pt)
                if len(q) >= 4:
                    rings.append((groups[g], q))
    # neighbours: countries sharing a point (to a few steps); then six colours, the Soviet Union apart, each country not its neighbours'
    cell = {}
    for gi, q in rings:
        for x, y in q:
            cell.setdefault((x // 8, y // 8), set()).add(gi)
    nb = {i: set() for i in groups.values()}
    for gs in cell.values():
        for a in gs:
            nb[a] |= gs - {a}
    colour, order = {}, sorted(groups.values(), key=lambda i: -len(nb[i]))
    su = groups['SU']; colour[su] = 6
    for i in order:
        if i in colour:
            continue
        used = {colour.get(j) for j in nb[i]}
        colour[i] = next((c for c in range(6) if c not in used), (i * 7) % 6)
    names = [None] * len(groups)
    for g, i in groups.items():
        names[i] = g
    data = ','.join(B64[colour[i]] for i in range(len(names))) + '|' + ','.join(str(groups[g]) for g in UNITED) + '|' + ';'.join(vlq(gi) + ''.join(vlq(v) for v in (q[0][0], q[0][1])) +
        ''.join(vlq(b[0] - a[0]) + vlq(b[1] - a[1]) for a, b in zip(q, q[1:])) for gi, q in rings)
    print(f'{len(groups)} countries, {len(rings)} rings, {sum(len(q) for _, q in rings)} points, {len(data) / 1000:.0f} KB', file=sys.stderr)
    html = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'index.html')
    s = open(html).read()
    new = f"/* WORLD:begin (tools/worldmap.py: Natural Earth's countries of 1984) */ const WORLD = '{data}'; /* WORLD:end */"
    s2, n = re.subn(r"/\* WORLD:begin .*?/\* WORLD:end \*/", lambda m: new, s, flags=re.S)
    if n != 1:
        sys.exit('index.html has no WORLD markers to write between')
    open(html, 'w').write(s2)


if __name__ == '__main__':
    main(sys.argv[1])
