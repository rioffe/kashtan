"""A white marble column in the Renaissance Revival manner: Vignola's Corinthian order, built in Blender from his rule.

  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python tools/column.py -- models/column.blend \
      [--render DIR] [--shots full,capital,base] [--samples 128] [--percent 100] [--no-pedestal] [--cabled]

It writes the .blend (the column, its marble, a studio of lights, a floor and its cameras) and, with --render, a PNG from
each camera named in --shots into DIR: full (the whole column), capital (three-quarter, at its height), front (the capital
square on, as the books draw it), below (the capital as seen from the floor), cabling (the lower shaft, where with --cabled the cabling stops), base (the
pedestal and the base). The first render of a session waits a few minutes for Cycles to compile its Metal kernels.

The order, as the Renaissance revivals of the 19th century took it from Vignola's Regola delli cinque ordini (1562):
 - the module M is the shaft's lower radius, cut into 18 parts. Here M = 0.25 m: a shaft 0.5 m across, the column
   20 M = 5 m high, on a pedestal of 7 M (1.75 m), 6.75 m in all;
 - the pedestal: a base of 2/3 M (a plinth, a torus, a cyma reversa), a die 5 M 10 parts high and as wide as the column's
   plinth, a cornice of 14 parts (a bead, a cyma reversa, the corona, a cyma reversa and its fillet);
 - the Attic base, 1 M high: a square plinth of a third of it, then a torus, a scotia between two fillets, a smaller torus;
 - the shaft, 16 M 12 parts, with a fillet and apophyge at its foot and an apophyge, fillet and astragal at its head.
   Its lower third is upright; above, it diminishes to 5/6 of its diameter along Vignola's first curve (the radius at a
   height is the lower radius times the cosine of an angle growing evenly with it). It has 24 semicircular flutes with
   fillets between, ending in quarter spheres. With --cabled the flutes of its lower third are cabled, a rod laid in each
   and rounded off at the top, as Renaissance shafts sometimes are; seen whole, the cabling's end reads as a seam
   across the shaft, so it is left off unless asked for;
 - the capital, 2 1/3 M: the bell, its lip under the abacus; two rows of eight acanthus leaves, the lower a third of the
   bell high, the upper two thirds, each leaf lobed and toothed with its midrib and its top turned over; between the upper
   leaves the eight fluted caulicoli, each with its collar and a calyx of two small leaves, from which spring a corner
   volute running out under a corner of the abacus and a helix curling in under its middle; the abacus 1/7 of the capital,
   its four sides hollowed on arcs struck from the apex of an equilateral triangle, its corners cut, its diagonal 4 M,
   moulded with a fascia, a fillet, an ovolo and a fillet; a rosette on the middle of each face, its stalk rising between
   the helices.

Everything is laid out in parts (1 part = M / 18) and scaled to metres when the meshes are made. All the parts are separate
objects under the empty "Column", at the world's origin, so the marble's veins (in object space, the same for all) run on
across them. The material: white Carrara-like marble, its fine grey veins from the 0.5 level set of a fractal noise,
a little clouding, subsurface scattering of about a centimetre, and a honed, slightly glossy surface.
"""
import bpy, bmesh, math, sys
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def opt(name, default=None):
    if name in argv:
        i = argv.index(name); v = argv[i + 1]; del argv[i:i + 2]; return v
    return default
RENDER = opt('--render')
SHOTS = opt('--shots', 'full,capital,base').split(',')
SAMPLES = int(opt('--samples', 128))
PERCENT = int(opt('--percent', 100))
PEDESTAL = '--no-pedestal' not in argv
CABLED = '--cabled' in argv
argv = [a for a in argv if a not in ('--no-pedestal', '--cabled')]
OUT = argv[0] if argv else None

M = 0.25                      # the module: the shaft's lower radius, in metres
P = M / 18                    # a part
TAU = 2 * math.pi
Z0 = 126.0 if PEDESTAL else 0.0   # the column's foot above the floor, in parts (the pedestal is 7 M = 126 parts)
UP = np.array([0., 0., 1.])

# ---------------------------------------------------------------- meshes
def grid(nr, nc, closed=True):
    i, j = np.meshgrid(np.arange(nr - 1), np.arange(nc if closed else nc - 1), indexing='ij')
    j1 = (j + 1) % nc
    return np.stack([i * nc + j, i * nc + j1, (i + 1) * nc + j1, (i + 1) * nc + j], -1).reshape(-1, 4)

class Acc:
    """Pieces of one mesh: vertices in parts, faces as 2-D arrays of indices (one array per polygon size)."""
    def __init__(s): s.V, s.F, s.n = [], [], 0
    def add(s, V, F):
        V = np.asarray(V, float).reshape(-1, 3)
        s.V.append(V); s.F += [np.asarray(f) + s.n for f in F]; s.n += len(V)
        return s

def make(name, acc, coll, mat, smooth=35, recalc=True, parent=None):
    V = np.concatenate(acc.V) * P
    loops = np.concatenate([f.ravel() for f in acc.F]).astype(np.int32)
    sizes = np.concatenate([np.full(len(f), f.shape[1]) for f in acc.F])
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel())
    me.loops.add(len(loops)); me.loops.foreach_set('vertex_index', loops)
    me.polygons.add(len(sizes)); me.polygons.foreach_set('loop_start', np.r_[0, np.cumsum(sizes)[:-1]].astype(np.int32))
    me.update(calc_edges=True); me.validate()
    if recalc:   # closed pieces: point every face outwards
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    me.shade_smooth()
    if smooth: me.set_sharp_from_angle(angle=math.radians(smooth))
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me); coll.objects.link(o)
    if parent: o.parent = parent
    return o

def lathe(prof, n, cap0=True, cap1=True):
    prof = np.asarray(prof, float); K = len(prof)
    th = np.arange(n) * TAU / n
    V = np.zeros((K, n, 3))
    V[..., 0] = prof[:, :1] * np.cos(th); V[..., 1] = prof[:, :1] * np.sin(th); V[..., 2] = prof[:, 1:2]
    F = [grid(K, n)]
    if cap0: F.append(np.arange(n)[::-1][None])
    if cap1: F.append(((K - 1) * n + np.arange(n))[None])
    return V.reshape(-1, 3), F

def plan_sweep(ring, prof, cap0=True, cap1=True):
    """A moulding run round a plan: ring(offset) gives the plan's outline (counter-clockwise) moved out by offset."""
    rings = [ring(o) for o, z in prof]; m = len(rings[0])
    V = np.concatenate([np.column_stack([rg, np.full(m, z)]) for rg, (o, z) in zip(rings, prof)])
    F = [grid(len(prof), m)]
    if cap0: F.append(np.arange(m)[::-1][None])
    if cap1: F.append(((len(prof) - 1) * m + np.arange(m))[None])
    return V, F

def offset_poly(pts, d):
    e = np.roll(pts, -1, 0) - pts
    n = np.column_stack([e[:, 1], -e[:, 0]]) / np.linalg.norm(e, axis=1)[:, None]
    vn = n + np.roll(n, 1, 0); vn /= np.linalg.norm(vn, axis=1)[:, None]
    return pts + vn * (d / np.sum(vn * n, axis=1))[:, None]

def square(h): return np.array([[h, -h], [h, h], [-h, h], [-h, -h]], float)

def sweep(C, Nd, prof_ab, cap=True):
    """A tube along the points C (n, 3): prof_ab (n, m, 2) its cross-sections, a along the binormal, b along Nd."""
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    N = Nd - np.sum(Nd * T, 1)[:, None] * T; N /= np.linalg.norm(N, axis=1)[:, None]
    W = np.cross(T, N)
    V = C[:, None, :] + prof_ab[..., :1] * W[:, None, :] + prof_ab[..., 1:] * N[:, None, :]
    n, m = prof_ab.shape[:2]
    F = [grid(n, m)]
    if cap: F += [np.arange(m)[::-1][None], ((n - 1) * m + np.arange(m))[None]]
    return V.reshape(-1, 3), F, T, N, W

def xform(V, origin, ex, ey, ez):
    V = np.asarray(V, float)
    return origin + V[:, :1] * ex + V[:, 1:2] * ey + V[:, 2:3] * ez

def catmull(pts, per=40):
    Q = np.asarray(pts, float); Q = np.vstack([2 * Q[0] - Q[1], Q, 2 * Q[-1] - Q[-2]])
    t = np.linspace(0, 1, per, endpoint=False)[:, None]; out = []
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1:i + 3]
        out.append(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    out.append(Q[-2][None]); return np.vstack(out)

def resample(poly, n):
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(poly, axis=0), axis=1))]
    s = np.linspace(0, d[-1], n)
    return np.column_stack([np.interp(s, d, poly[:, k]) for k in range(poly.shape[1])])

# ---------------------------------------------------------------- mouldings, in (radius or offset, height)
class Prof:
    def __init__(s, r, z): s.p = [(float(r), float(z))]
    def to(s, r, z): s.p.append((float(r), float(z))); return s
    def up(s, h): r, z = s.p[-1]; return s.to(r, z + h)
    def out(s, d): r, z = s.p[-1]; return s.to(r + d, z)
    def arc(s, cr, cz, ar, az, a0, a1, n):
        for a in np.radians(np.linspace(a0, a1, n + 1)[1:]): s.p.append((cr + ar * math.cos(a), cz + az * math.sin(a)))
        return s
    def torus(s, h, n=18):        # a half round, h high, standing out of the line it starts from
        r, z = s.p[-1]; return s.arc(r, z + h / 2, h / 2, h / 2, -90, 90, n)
    def ovolo(s, dr, h, n=10):    # a quarter round: flat below, upright above
        r, z = s.p[-1]; return s.arc(r, z + h, dr, h, -90, 0, n)
    def cavetto(s, dr, h, n=10):  # a hollow quarter: upright below, flat above
        r, z = s.p[-1]; return s.arc(r + dr, z, dr, h, 180, 90, n)
    def bez(s, c1, c2, e, n=14):
        p0 = np.array(s.p[-1]); c1, c2, e = map(np.array, (c1, c2, e))
        for t in np.linspace(0, 1, n + 1)[1:]:
            s.p.append(tuple((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * c1 + 3 * (1 - t) * t ** 2 * c2 + t ** 3 * e))
        return s
    def cyma_reversa(s, dr, h, n=16):   # an S, upright at both ends
        r, z = s.p[-1]; return s.bez((r, z + 0.55 * h), (r + dr, z + 0.45 * h), (r + dr, z + h), n)
    def arr(s, dz=0.0): a = np.array(s.p); a[:, 1] += dz; return a

# ---------------------------------------------------------------- the pedestal and the base
def pedestal():
    p = Prof(32.85, 0).to(33.0, 0.15).up(5.85)        # plinth
    p.out(-1.2).torus(2.4).out(-0.8).up(0.4)          # torus, fillet
    p.cyma_reversa(-4.4, 2.6).up(0.6).out(-1.6)       # cyma reversa, fillet, into the die
    p.to(25.0, 112.0)                                 # the die
    p.out(0.5).torus(1.2).out(0.3).up(0.4)            # bead, fillet
    p.cyma_reversa(3.6, 3.4).out(0.3).up(0.4)         # bed moulding
    p.out(2.5).up(4.4)                                # corona
    p.cyma_reversa(1.0, 2.8).up(1.25).out(-0.15).to(33.05, 126.0)   # cyma, fillet
    return plan_sweep(square, p.arr())

def base_plinth():
    pr = [(24.85, Z0), (25.0, Z0 + 0.15), (25.0, Z0 + 5.85), (24.85, Z0 + 6.0)]
    return plan_sweep(square, pr)

def base_tori():
    b = Prof(22.25, 6.0).torus(4.5, 24)               # lower torus
    b.out(-1.65).up(0.75)                             # fillet
    b.bez((18.7, 11.35), (17.7, 14.05), (20.0, 14.25), 20)   # scotia
    b.up(0.75).torus(3.0, 20).out(-1.0)               # fillet, upper torus
    return lathe(b.arr(Z0), 256)

# ---------------------------------------------------------------- the shaft
FLUTES = 24
PHI_F = (math.pi / FLUTES) * 0.78        # a flute's half width, as an angle (its fillet is ~0.28 of its width)
ZF0, ZF1, ZCAB = 24.0, 311.8, 118.0      # flutes from, to; the cabling up to a third of the shaft

def shaft_radius(z):
    alpha = math.acos(15 / 18)
    u = np.clip((z - 118.0) / (313.0 - 118.0), 0, 1)
    return 18.0 * np.cos(alpha * u)

def shaft():
    st = [(18.0, 19.5), (19.5, 19.5)]                                    # the cincture
    st += [(22.5 - 3 * math.cos(t), 19.5 - 1.5 * math.sin(t)) for t in np.linspace(0, math.pi / 2, 13)[1:]]   # apophyge
    f0, f1 = 18 * PHI_F, 15 * PHI_F
    zs = [np.arange(22.5, 313.0, 1.2)]
    for a, b in [(ZF0 - 0.3, ZF0 + 2.4 * f0), (ZF1 - 2.4 * f1, ZF1 + 0.3), (ZCAB - 2.4 * 0.8 * 18 * PHI_F, ZCAB + 0.3)]:
        zs.append(np.arange(a, b, 0.1))
    zf = np.unique(np.round(np.concatenate(zs), 4)); zf = zf[(zf > 22.5) & (zf < 313.0)]
    st += [(z, float(shaft_radius(z))) for z in zf]
    st += [(313 + 2 * math.sin(t), 16.2 - 1.2 * math.cos(t)) for t in np.linspace(0, math.pi / 2, 13)]   # apophyge
    st += [(316.0, 16.2)] + [(317 + math.sin(a), 16.2 + math.cos(a)) for a in np.radians(np.linspace(-90, 90, 21))]  # astragal
    Z = np.array([s[0] for s in st]); R = np.array([s[1] for s in st])

    ff, K = 0.11, 20
    u = np.r_[0, ff, ff + (1 - 2 * ff) * (1 - np.cos(np.pi * np.arange(1, K) / K)) / 2, 1 - ff]
    per = TAU / FLUTES
    th = (np.arange(FLUTES)[:, None] + u[None, :]).ravel() * per
    ang = np.abs((u - 0.5) * per); ang = np.tile(ang, FLUTES)

    fluted = (Z > 22.4) & (Z < 313.1)
    f = (R * PHI_F)[:, None]; s = R[:, None] * ang[None, :]
    zc0, zc1 = ZF0 + f0, ZF1 - f1
    e = np.maximum(0, np.maximum(zc0 - Z, Z - zc1))[:, None]
    D = np.sqrt(np.clip(f ** 2 - s ** 2 - e ** 2, 0, None))
    rho = 0.8 * f; c = rho + 0.05 * f
    ec = np.maximum(0, Z - (ZCAB - rho[:, 0]))[:, None]
    q = rho ** 2 - s ** 2 - ec ** 2
    Drod = np.where(q > 0, c - np.sqrt(np.clip(q, 0, None)), np.inf)
    if CABLED: D = np.where((Z < ZCAB + 0.01)[:, None], np.minimum(D, Drod), D)
    D[~fluted] = 0
    r = R[:, None] - D
    V = np.stack([r * np.cos(th), r * np.sin(th), np.broadcast_to(Z[:, None] + Z0, r.shape)], -1).reshape(-1, 3)
    n = len(th); Kz = len(Z)
    F = [grid(Kz, n), np.arange(n)[::-1][None], ((Kz - 1) * n + np.arange(n))[None]]
    return V, F

# ---------------------------------------------------------------- the capital
def bell():
    c = Prof(15.0, 318.0)
    for r, z in [(15.03, 321), (15.12, 325), (15.32, 330), (15.65, 336), (16.15, 342), (16.6, 347), (16.9, 350.8)]:
        c.to(r, z)
    c.ovolo(1.0, 0.8).up(1.4).out(-0.4).cavetto(-0.9, 0.6)   # its lip
    c.to(16.4, 354.0)
    return lathe(c.arr(Z0), 256)

def abacus_plan(n_face=48):
    S = 36 / math.sqrt(2); Ra = 2 * S; cx = S + math.sqrt(Ra ** 2 - S ** 2)
    xa = lambda y: cx - math.sqrt(Ra ** 2 - y ** 2)
    lo, hi = 0.0, S                                   # where the hollow side meets the cut corner, 34 parts out
    for _ in range(60):
        mid = (lo + hi) / 2
        if xa(mid) + mid < 34 * math.sqrt(2): lo = mid
        else: hi = mid
    y = np.linspace(-lo, lo, n_face); face = np.column_stack([[xa(v) for v in y], y])
    out = []
    for k in range(4):
        c, s = math.cos(k * math.pi / 2), math.sin(k * math.pi / 2)
        out.append(face @ np.array([[c, s], [-s, c]]))
    return np.vstack(out)

def abacus():
    plan = abacus_plan()
    a = Prof(-1.4, 354.0).up(3.0).out(0.35).up(0.35).ovolo(1.05, 1.95).up(0.7)
    return plan_sweep(lambda o: offset_poly(plan, o), a.arr(Z0))

def leaf(spine, Wmax, env, lobes, n_v=240, n_u=33, cup=0.17, rib=0.3, curl=0.12, tooth=0.2, pipes=0.05, bulge=0.2, notch=0.025):
    """An acanthus leaf: (out, lateral, along) grids of shape (n_v, n_u), its spine in the (out, along) plane.

    Its outline is lobed and fingered (lobes = (from, to, fingers, depth of the notch at its start) along it). Only
    a band along the edge follows the fingers, its middle staying smooth, so no notch draws a crease across the leaf."""
    C = resample(catmull(spine), n_v)
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    N = np.column_stack([T[:, 1], -T[:, 0]])                       # its face's side
    v = np.linspace(0, 1, n_v)
    env = np.asarray(env, float); E = np.interp(v, env[:, 0], env[:, 1]) * Wmax
    mult = np.ones(n_v); fin = np.zeros(n_v); lp = np.zeros(n_v)
    for va, vb, nt, deep in lobes:       # olive-leaf fingers: rounded, pointed, sharp notches between; a deep one between lobes
        m = (v >= va) & (v < vb + (1e-9 if vb >= 1 else 0))
        q = (v[m] - va) / (vb - va); g = ((q * nt) % 1.0) ** 1.9      # each finger leaning towards the tip
        mult[m] = 1 - tooth * np.abs(2 * g - 1) ** 1.5
        fin[m] = 1 - np.abs(2 * g - 1) ** 1.5; lp[m] = q
        mult -= deep * np.exp(-((v - va) / notch) ** 2)
    c0 = 0.33; mult = np.maximum(mult, c0)
    u = np.linspace(-1, 1, n_u); a = np.abs(u)[None, :]
    X = np.sign(u)[None, :] * E[:, None] * (c0 * a + (mult[:, None] - c0) * a ** 3)
    Y = (cup * E[:, None] * a ** 2                                 # cupped, its edges forward
         + rib * np.exp(-(X / 0.45) ** 2) * (1 - 0.5 * v[:, None])  # the midrib
         - 0.08 * E[:, None] * np.exp(-((a - 0.18) / 0.09) ** 2)  # a channel either side of it
         - pipes * E[:, None] * (0.5 - 0.5 * np.cos(TAU * 2 * a)) * (1 - 0.7 * v[:, None])   # the pipes into the lobes
         + bulge * E[:, None] * a ** 2.5 * np.sin(np.pi * lp)[:, None] ** 0.7   # each lobe's edge turned out between its notches
         + curl * E[:, None] * a ** 4 * fin[:, None])              # the fingers turned out
    px = C[:, :1] + Y * N[:, :1]; pz = C[:, 1:] + Y * N[:, 1:]
    return px, X, pz

def wrap(px, X, pz, phi):
    ang = phi + X / px
    return np.stack([px * np.cos(ang), px * np.sin(ang), pz + Z0], -1).reshape(-1, 3)

LOW_ENV = [(0, .55), (.12, .62), (.32, .85), (.48, 1.), (.62, .95), (.75, .72), (.88, .42), (1, .03)]
LOW_LOBES = [(.08, .34, 3, 0.), (.34, .60, 3, .4), (.60, 1., 4, .4)]
UP_ENV = [(0, .3), (.15, .36), (.38, .72), (.55, .97), (.66, 1.), (.78, .78), (.9, .45), (1, .03)]
UP_LOBES = [(.12, .38, 3, 0.), (.38, .63, 3, .4), (.63, 1., 4, .4)]
CALYX_ENV = [(0, .4), (.4, .9), (.65, 1.), (.85, .6), (1, .03)]
CALYX_LOBES = [(.15, .45, 2, 0.), (.45, .7, 2, .3), (.7, 1., 3, .3)]

def capital_leaves(acc):
    lower = [(15.6, 318.0), (16.0, 321.5), (16.9, 325.0), (18.2, 328.0), (19.7, 330.4), (21.3, 331.2), (22.7, 330.5), (23.4, 328.8), (23.4, 327.3)]
    upper = [(15.3, 319.0), (15.5, 325.0), (15.9, 331.0), (16.8, 336.4), (18.2, 340.2), (19.8, 342.6), (21.5, 343.2), (22.9, 342.4), (23.5, 340.6), (23.4, 339.0)]
    for k in range(8):
        px, X, pz = leaf(lower, 7.6, LOW_ENV, LOW_LOBES)
        acc.add(wrap(px, X, pz, math.radians(22.5 + 45 * k)), [grid(*px.shape, closed=False)])
    for k in range(8):
        sp = np.array(upper)
        if k % 2: sp[:, 0] = 15.3 + (sp[:, 0] - 15.3) * 1.3          # the corner leaves stand further out
        px, X, pz = leaf(sp, 7.6, UP_ENV, UP_LOBES)
        acc.add(wrap(px, X, pz, math.radians(45 * k)), [grid(*px.shape, closed=False)])

def ribbon_prof(w, th, m=28, chan=0.35):
    psi = np.linspace(0, TAU, m, endpoint=False)
    c, s = np.cos(psi), np.sin(psi)
    a = 0.5 * w[:, None] * np.sign(c) * np.abs(c) ** 0.5
    b = 0.5 * th[:, None] * np.sign(s) * np.abs(s) ** 0.5
    k = np.clip(1 - (a / (0.34 * w[:, None])) ** 2, 0, 1)
    b = np.where(b > 0, b - chan * th[:, None] * k * (b / (0.5 * th[:, None])), b)   # a channel down its outer face
    return np.stack([a, b], -1)

def scroll(start, start_dir, eye, rho0, turns, q, cw, n_app=50, n_sp=300):
    """A scroll's line in its face: (s', z), from the calyx over the top and round into its eye."""
    start, eye = np.array(start, float), np.array(eye, float)
    top = eye + [0, rho0]; ed = np.array([1., 0.]) if cw else np.array([-1., 0.])
    sd = np.array(start_dir, float); sd /= np.linalg.norm(sd)
    L = np.linalg.norm(top - start); t = np.linspace(0, 1, n_app)[:, None]
    c1, c2 = start + sd * 0.5 * L, top - ed * 0.45 * L
    app = (1 - t) ** 3 * start + 3 * (1 - t) ** 2 * t * c1 + 3 * (1 - t) * t ** 2 * c2 + t ** 3 * top
    k = np.linspace(0, turns, n_sp); a = math.pi / 2 + (-1 if cw else 1) * k * TAU
    rho = rho0 * q ** k
    sp = eye + np.column_stack([rho * np.cos(a), rho * np.sin(a)])
    frac = np.r_[np.linspace(0, 1, n_app)[:-1], np.ones(n_sp)]
    return np.vstack([app[:-1], sp]), np.r_[np.full(n_app - 1, rho0), rho], frac, (n_app - 1)

def bell_r(z):
    zz = np.array([318, 321, 325, 330, 336, 342, 347, 350.8, 354.0]); rr = np.array([15, 15.03, 15.12, 15.32, 15.65, 16.15, 16.6, 16.9, 17.0])
    return np.interp(z, zz, rr)

def capital_ornament(acc, leaves):
    S0 = (6.85, 342.5)
    for f in range(4):
        tf = f * math.pi / 2
        n = np.array([math.cos(tf), math.sin(tf), 0.]); t = np.array([-math.sin(tf), math.cos(tf), 0.])
        for sigma in (1, -1):
            # the corner volute
            path, rho, frac, na = scroll(S0, (0.35, 1), (19.4, 349.9), 3.7, 1.6, 0.45, True)
            sp = path[:, 0]
            d = np.where(sp < 19.4, 16.5 + (sp - 6.85) * (21.3 - 16.5) / (19.4 - 6.85), 21.3 + (sp - 19.4) * 0.6)
            w = np.where(np.arange(len(sp)) < na, 3.0 - 0.4 * frac, 2.6 - 0.9 * (1 - rho / 3.7))
            th = np.where(np.arange(len(sp)) < na, 1.8 - 0.3 * frac, np.minimum(1.5, 0.42 * rho))
            ribbon(acc, path, d, sigma, n, t, w, th, cw=True, eye=(19.4, 349.9), eye_r=1.1)
            # the helix
            path, rho, frac, na = scroll(S0, (-0.25, 1), (3.4, 350.6), 2.4, 1.5, 0.45, False)
            sp = path[:, 0]
            d = np.sqrt(np.clip((bell_r(path[:, 1]) + 1.3) ** 2 - sp ** 2, 1, None))
            w = np.where(np.arange(len(sp)) < na, 2.3 - 0.3 * frac, 2.0 - 0.6 * (1 - rho / 2.4))
            th = np.where(np.arange(len(sp)) < na, 1.25 - 0.3 * frac, np.minimum(0.95, 0.42 * rho))
            ribbon(acc, path, d, sigma, n, t, w, th, cw=False, eye=(3.4, 350.6), eye_r=0.8)
        # the rosette's stalk, from behind the middle leaf up between the helices
        st = resample(catmull([(17.3, 340.5), (17.7, 346.0), (18.3, 351.5), (18.8, 355.2)]), 40)
        C = st[:, :1] * n + st[:, 1:] * UP; C[:, 2] += Z0
        rr = np.linspace(0.55, 0.5, 40)
        psi = np.linspace(0, TAU, 16, endpoint=False)
        prof = np.stack([rr[:, None] * np.cos(psi), rr[:, None] * np.sin(psi)], -1)
        V, F, *_ = sweep(C, np.tile(n, (40, 1)), prof); acc.add(V, F)
        # the rosette
        V, F = rosette(); centre = 18.1 * n + 357.0 * UP + Z0 * UP
        leaves.add(xform(V, centre, t, UP, n), F)
        V, F = lathe(Prof(0.01, -0.3).to(0.8, -0.3).arc(0.0, -0.3, 0.8, 1.1, 0, 86, 12).arr(), 32)   # its boss
        acc.add(xform(V, centre + 0.5 * n, t, UP, n), F)

    # the caulicoli, each with its collar and its calyx
    for k in range(8):
        phi = math.radians(22.5 + 45 * k)
        rad = np.array([math.cos(phi), math.sin(phi), 0.]); tan = np.array([-math.sin(phi), math.cos(phi), 0.])
        st = resample(catmull([(16.0, 331.0), (16.4, 335.5), (17.1, 339.5), (17.6, 341.8)]), 40)
        C = st[:, :1] * rad + st[:, 1:] * UP; C[:, 2] += Z0
        rr = np.linspace(1.35, 1.6, 40)
        psi = np.linspace(0, TAU, 48, endpoint=False)
        fl = 1 - 0.09 * (0.5 + 0.5 * np.cos(8 * psi))
        prof = np.stack([rr[:, None] * fl * np.cos(psi), rr[:, None] * fl * np.sin(psi)], -1)
        V, F, T, N, W = sweep(C, np.tile(rad, (40, 1)), prof); acc.add(V, F)
        top, Tt, Nt, Wt = C[-1], T[-1], N[-1], W[-1]
        V, F = lathe(Prof(1.3, -0.55).torus(1.1, 16).arr(), 48)
        acc.add(xform(V, top, Nt, Wt, Tt), F)
        base = top + 0.35 * Tt
        for sgn in (1, -1):
            b = math.radians(50) * sgn
            along = math.cos(b) * Tt + math.sin(b) * Wt; lat = -math.sin(b) * Tt + math.cos(b) * Wt
            px, X, pz = leaf([(0, 0), (0.3, 2.0), (0.9, 3.8), (1.9, 5.0), (2.9, 5.4)], 2.4, CALYX_ENV, CALYX_LOBES,
                             n_v=120, n_u=21, rib=0.2, pipes=0.05)
            L = np.stack([px.ravel() - 0.3, X.ravel(), pz.ravel()], -1)
            leaves.add(xform(L, base, Nt, lat, along), [grid(*px.shape, closed=False)])

def ribbon(acc, path, d, sigma, n, t, w, th, cw, eye, eye_r):
    s = sigma * path[:, 0]; z = path[:, 1]
    C = d[:, None] * n + s[:, None] * t + (z + Z0)[:, None] * UP
    T2 = np.gradient(path, axis=0); T2 /= np.linalg.norm(T2, axis=1)[:, None]
    N2 = np.column_stack([-T2[:, 1], T2[:, 0]]) if cw else np.column_stack([T2[:, 1], -T2[:, 0]])
    Nd = (sigma * N2[:, :1]) * t + N2[:, 1:] * UP
    V, F, T, N, W = sweep(C, Nd, ribbon_prof(w, th)); acc.add(V, F)
    # the eye: a boss filling the scroll's middle
    es, ez = eye
    ctr = d[-1] * n + sigma * es * t + (ez + Z0) * UP
    ax = W[-1]; e1 = np.cross(ax, UP); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1)
    hw = 0.5 * w[-1]
    V, F = lathe(Prof(0.01, -hw).to(0.85 * eye_r, -hw).arc(0.85 * eye_r, -0.6 * hw, 0.15 * eye_r, 0.4 * hw, -90, 0, 4)
                 .to(eye_r, 0.6 * hw).arc(0.85 * eye_r, 0.6 * hw, 0.15 * eye_r, 0.4 * hw, 0, 90, 4)
                 .arc(0.01, hw, 0.84 * eye_r, 0.25 * hw, 0, 90, 8).arr(), 32)
    acc.add(xform(V, ctr, e1, e2, ax), F)

def rosette(R=3.4, petals=6, nr=16, nt=180):
    th = np.linspace(0, TAU, nt, endpoint=False) + math.pi / 2
    lob = np.abs(np.cos(petals * th / 2))
    rim = R * (0.62 + 0.38 * lob ** 0.6)
    rr = np.linspace(0.14, 1, nr)
    rho = rr[:, None] * rim[None, :]
    h = (0.55 * np.sqrt(1 - rr) [:, None] + 0.9 * (rr ** 2)[:, None] * (0.5 + 0.5 * lob)[None, :]
         - 0.3 * rr[:, None] * np.exp(-((1 - lob) / 0.06) ** 2)[None, :])
    V = np.stack([rho * np.cos(th), rho * np.sin(th), h], -1).reshape(-1, 3)
    return V, [grid(nr, nt)[:, ::-1]]

# ---------------------------------------------------------------- the marble
def node(nt, kind, loc, **inputs):
    nd = nt.nodes.new(kind); nd.location = loc
    for k, v in inputs.items():
        if k in nd.inputs: nd.inputs[k].default_value = v
        else: setattr(nd, k, v)
    return nd

def rgba(sockets, name): return next(k for k in sockets if k.name == name and k.type == 'RGBA')

def marble():
    m = bpy.data.materials.new('White marble')
    if m.node_tree is None: m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    out = node(nt, 'ShaderNodeOutputMaterial', (1400, 0))
    bsdf = node(nt, 'ShaderNodeBsdfPrincipled', (1100, 0))
    tc = node(nt, 'ShaderNodeTexCoord', (-1200, 0))
    mp = node(nt, 'ShaderNodeMapping', (-1000, 0)); mp.inputs['Rotation'].default_value = (0.35, 0.6, 0.2)
    L(tc.outputs['Object'], mp.inputs['Vector'])

    mp.inputs['Scale'].default_value = (1.0, 1.0, 0.3)          # the veins drawn out along one slant

    def ramp(src, loc, stops):
        r = node(nt, 'ShaderNodeValToRGB', loc); cr = r.color_ramp; cr.interpolation = 'EASE'
        while len(cr.elements) < len(stops): cr.elements.new(0.5)
        for el, (pos, val) in zip(cr.elements, stops): el.position = pos; el.color = (val, val, val, 1)
        L(src, r.inputs['Fac']); return r.outputs['Color']

    def veins(scale, width, loc, detail=3.0, distortion=0.9):
        """1 along the 0.5 level set of a warped noise, fading off either side: a vein and its haze."""
        nz = node(nt, 'ShaderNodeTexNoise', loc, **{'Scale': scale, 'Detail': detail, 'Roughness': 0.55, 'Distortion': distortion})
        L(mp.outputs['Vector'], nz.inputs['Vector'])
        sub = node(nt, 'ShaderNodeMath', (loc[0] + 200, loc[1]), operation='SUBTRACT'); sub.inputs[1].default_value = 0.5
        ab = node(nt, 'ShaderNodeMath', (loc[0] + 400, loc[1]), operation='ABSOLUTE')
        L(nz.outputs['Fac'], sub.inputs[0]); L(sub.outputs[0], ab.inputs[0])
        return ramp(ab.outputs[0], (loc[0] + 600, loc[1]), [(0, 1), (width, 0.32), (width * 5, 0.0)])

    def fade(scale, loc):   # where along its length a vein shows and where it dies away
        nz = node(nt, 'ShaderNodeTexNoise', loc, **{'Scale': scale, 'Detail': 2.0, 'Roughness': 0.5})
        L(mp.outputs['Vector'], nz.inputs['Vector'])
        return ramp(nz.outputs['Fac'], (loc[0] + 200, loc[1]), [(0.35, 0), (0.65, 1)])

    def times(a, b, loc):
        m_ = node(nt, 'ShaderNodeMath', loc, operation='MULTIPLY'); L(a, m_.inputs[0]); L(b, m_.inputs[1]); return m_.outputs[0]

    v1 = times(veins(0.9, 0.012, (-800, 500)), fade(0.7, (-800, 700)), (-100, 600))
    v2 = times(veins(2.4, 0.008, (-800, 200), detail=4.0), fade(1.6, (-800, 0)), (-100, 200))
    cl = node(nt, 'ShaderNodeTexNoise', (-800, -300), **{'Scale': 3.0, 'Detail': 4, 'Roughness': 0.5})
    L(mp.outputs['Vector'], cl.inputs['Vector'])
    vm = node(nt, 'ShaderNodeMix', (200, 300), data_type='RGBA', blend_type='LIGHTEN')
    vm.inputs['Factor'].default_value = 0.5
    L(v1, rgba(vm.inputs, 'A')); L(v2, rgba(vm.inputs, 'B'))
    white = node(nt, 'ShaderNodeMix', (500, 200), data_type='RGBA', blend_type='MIX')
    rgba(white.inputs, 'A').default_value = (0.86, 0.855, 0.83, 1); rgba(white.inputs, 'B').default_value = (0.84, 0.835, 0.815, 1)
    L(cl.outputs['Fac'], white.inputs['Factor'])
    col = node(nt, 'ShaderNodeMix', (800, 200), data_type='RGBA', blend_type='MIX')
    L(rgba(white.outputs, 'Result'), rgba(col.inputs, 'A'))
    rgba(col.inputs, 'B').default_value = (0.42, 0.44, 0.47, 1)
    # the veins only part-way to grey
    fac = node(nt, 'ShaderNodeMath', (650, 400), operation='MULTIPLY'); fac.inputs[1].default_value = 0.75
    L(rgba(vm.outputs, 'Result'), fac.inputs[0]); L(fac.outputs[0], col.inputs['Factor'])
    L(rgba(col.outputs, 'Result'), bsdf.inputs['Base Color'])
    rough = node(nt, 'ShaderNodeMapRange', (800, -200), **{'From Min': 0.3, 'From Max': 0.7, 'To Min': 0.2, 'To Max': 0.3})
    L(cl.outputs['Fac'], rough.inputs['Value']); L(rough.outputs['Result'], bsdf.inputs['Roughness'])
    grain = node(nt, 'ShaderNodeTexNoise', (600, -500), **{'Scale': 400.0, 'Detail': 2})
    L(tc.outputs['Object'], grain.inputs['Vector'])
    bump = node(nt, 'ShaderNodeBump', (900, -500), **{'Strength': 0.04, 'Distance': 0.0005})
    L(grain.outputs['Fac'], bump.inputs['Height']); L(bump.outputs['Normal'], bsdf.inputs['Normal'])
    for k, v in {'Subsurface Weight': 1.0, 'Subsurface Radius': (1.0, 0.82, 0.62), 'Subsurface Scale': 0.012,
                 'IOR': 1.55, 'Specular IOR Level': 0.5}.items():
        if k in bsdf.inputs: bsdf.inputs[k].default_value = v
    L(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return m

def plain(name, color, rough):
    m = bpy.data.materials.new(name)
    if m.node_tree is None: m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough
    return m

# ---------------------------------------------------------------- build
def build():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    scene = bpy.context.scene
    col = bpy.data.collections.new('Column'); scene.collection.children.link(col)
    studio = bpy.data.collections.new('Studio'); scene.collection.children.link(studio)
    mat = marble()
    root = bpy.data.objects.new('Column', None); col.objects.link(root); root.empty_display_size = 1.0

    if PEDESTAL: make('Pedestal', Acc().add(*pedestal()), col, mat, parent=root)
    make('Base plinth', Acc().add(*base_plinth()), col, mat, parent=root)
    make('Base', Acc().add(*base_tori()), col, mat, parent=root)
    make('Shaft', Acc().add(*shaft()), col, mat, smooth=40, parent=root)
    make('Capital bell', Acc().add(*bell()), col, mat, parent=root)
    make('Abacus', Acc().add(*abacus()), col, mat, parent=root)
    leaves, orn = Acc(), Acc()
    capital_leaves(leaves); capital_ornament(orn, leaves)
    lv = make('Capital leaves', leaves, col, mat, smooth=70, recalc=False, parent=root)
    sm = lv.modifiers.new('Thickness', 'SOLIDIFY'); sm.thickness = 0.75 * P; sm.offset = -1; sm.use_even_offset = False
    make('Capital volutes', orn, col, mat, smooth=50, parent=root)

    # the studio
    fl = plain('Floor', (0.03, 0.03, 0.034), 0.32)
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); floor = bpy.context.object; floor.name = 'Floor'
    floor.data.materials.append(fl)
    for c in floor.users_collection: c.objects.unlink(floor)
    studio.objects.link(floor)
    world = scene.world or bpy.data.worlds.new('World'); scene.world = world
    if world.node_tree is None: world.use_nodes = True
    bg = world.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value = (0.018, 0.02, 0.024, 1); bg.inputs['Strength'].default_value = 1.0

    def light(name, kind, loc, target, energy, size=None, color=(1, 1, 1), angle=None):
        ld = bpy.data.lights.new(name, kind); ld.energy = energy; ld.color = color
        if size: ld.size = size
        if angle is not None: ld.angle = math.radians(angle)
        o = bpy.data.objects.new(name, ld); o.location = loc; studio.objects.link(o)
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        return o
    H = (Z0 + 360) * P
    light('Sun', 'SUN', (-6, -5, 8), (0, 0, 0), 3.2, color=(1.0, 0.96, 0.9), angle=1.5)
    light('Fill', 'AREA', (7, -6, 4), (0, 0, H * 0.5), 900, size=5, color=(0.85, 0.9, 1.0))
    light('Rim', 'AREA', (-3, 7, 7), (0, 0, H * 0.6), 1200, size=3, color=(0.95, 0.95, 1.0))

    def camera(name, az, dist, height, target, lens):
        cd = bpy.data.cameras.new(name); cd.lens = lens; cd.sensor_width = 36
        o = bpy.data.objects.new(name, cd); studio.objects.link(o)
        a = math.radians(az); o.location = (dist * math.cos(a), dist * math.sin(a), height)
        o.rotation_euler = (Vector(target) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler()
        return o
    cams = {
        'full': (camera('Camera full', -65, 12.5, 3.0, (0, 0, H * 0.5), 50), (1200, 2000)),
        'capital': (camera('Camera capital', -62, 2.3, (Z0 + 330) * P, (0, 0, (Z0 + 339) * P), 60), (1600, 1200)),
        'front': (camera('Camera capital front', -90, 2.4, (Z0 + 339) * P, (0, 0, (Z0 + 339) * P), 60), (1600, 1200)),
        'cabling': (camera('Camera cabling', -62, 1.5, (Z0 + 110) * P, (0, 0, (Z0 + 110) * P), 50), (1600, 1200)),
        'below': (camera('Camera from below', -62, 3.2, 1.7, (0, 0, (Z0 + 338) * P), 50), (1200, 1600)),
        'base': (camera('Camera base', -62, 4.8, 1.4, (0, 0, (Z0 + 40) * P - 0.35), 50), (1600, 1200)),
    }
    scene.camera = cams['full'][0]

    scene.render.engine = 'CYCLES'
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type = 'METAL'; prefs.get_devices()
        for d in prefs.devices: d.use = d.type == 'METAL'
        scene.cycles.device = 'GPU'
    except Exception as e: print('no GPU:', e)
    scene.cycles.samples = SAMPLES; scene.cycles.use_denoising = True
    scene.render.resolution_percentage = PERCENT
    scene.render.resolution_x, scene.render.resolution_y = cams['full'][1]
    try: scene.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    scene.unit_settings.system = 'METRIC'

    nv = sum(len(o.data.vertices) for o in col.objects if o.type == 'MESH')
    print(f'COLUMN {nv} vertices, {H:.3f} m high')
    if OUT: bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath(OUT), compress=True)
    if RENDER:
        for s in SHOTS:
            cam, (rx, ry) = cams[s]
            scene.camera = cam; scene.render.resolution_x, scene.render.resolution_y = rx, ry
            scene.render.filepath = f'{RENDER}/{s}.png'
            bpy.ops.render.render(write_still=True)
            print('RENDERED', scene.render.filepath)

build()
