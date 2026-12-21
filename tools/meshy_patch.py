"""Closing the two holes in the Meshy synagogue (models/Meshy_AI_Baroque_Grandeur_20261214_texture-3.blend, not in the repository,
and the game's models/synagogue-meshy.glb made from it, which is).

The model is one closed mesh (every edge has two faces) of a hollow building: an outer surface, and inside it a hall, its own
surface facing in. Two tunnels join them, and they are the holes: the small round window at the top of the back's middle
gable (through to the hall: from behind one sees the inside of the front wall), and an opening in the roof's right slope
(x > 0) where it meets the back of the front's middle gable, about 1.0 x 0.95 m, beside the gable's right pier. Neither is
missing paint: they are open to the hall. So each is closed by new faces just under the surface round it (WIN_P, ROOF_P: 3 and
2 cm, so that the edges of the new faces stay hidden under the old ones, and never lie within a few millimetres of them over
any breadth, which would flicker), copied, with their UVs, from a part of the model that is whole:

 - the back window: the front's middle round window (its glass, the frame round it, and the dish out to 0.70 m), turned
   half round about the upright to face back, set on the back window's middle (the two match: the front window's frame is
   0.496 m across the middle, the back's hole 0.604, its widest 0.626, and their dishes agree to a centimetre, measured by
   depth maps of both);
 - the roof: its twin on the left slope, mirrored over the ridge (the building is symmetrical; the left slope, registered on
   the right one round the hole, agrees to 0.9 cm on average). Its tin's seams run down the slope, so they carry on through.
   Round the hole the right slope is not quite its twin (up to 5 cm higher near the gable, sagging 5-20 cm along the hole's
   back edge and downhill lip), so the copy is bent to it where they differ a little and bridges the sags (roof_bend). Near
   the gable the copy's last 8 cm are drawn 5 cm into the gable's back, so no slit is left between them. Only the outer
   surface is copied: the shell is a few centimetres thick, and the hall's surface behind it is left (outer_sheet).

What it added (2026-12-18): 1,183 faces in the window, 3,589 on the roof. Rays from eleven points in the hall, 66,000, none
escaping (before, 20 of 33,000 did, all through the two holes); none from outside reaching the hall through either. Where a
copy and the old surface meet within 4 mm: the window 3 rays of 87,300 (the least gap 1.3 mm), the roof about 1,000 of
86,390, in two bands 1-2 cm broad where the old roof rises through the copy at the sags' edges, crossing it at about 16
degrees (a line, not a flicker). Its colours are its donors': the left slope's tin is painted a shade lighter than the
right's (Meshy's light baked in), not to be seen in the game's light.

Blender frame (z up; the game's glTF frame is x, z, -y of it): the front at -y, the back at +y, the ridge along y at x = 0.

    blender --background models/Meshy_AI_Baroque_Grandeur_20261214_texture-3.blend --python tools/meshy_patch.py -- --check
    blender --background models/Meshy_AI_Baroque_Grandeur_20261214_texture-3.blend --python tools/meshy_patch.py -- \\
        --patch models/Meshy_AI_Baroque_Grandeur_20261214_texture-3-patched.blend --glb /tmp/meshy-raw.glb
    blender --background --python tools/meshy_patch.py -- --check --in models/Meshy_AI_..._texture-3-patched.blend

--check fires rays from points in the hall and says where any escape (before: through the two holes; after: none), and
whether rays from outside still reach the hall through either; on a patched .blend also how close the copies come to the old
surface (--where: in which 10 cm squares). --patch adds the copies (joined into the one mesh, its one material), saves the
patched .blend and, with --glb, exports the raw glb (without normals: see patch()). --dry --check, with --set NAME VALUE
(say ROOF_P 0.025), tries a setting without saving anything. The glb is slimmed for the game as before (glTF-Transform 4.5.1;
the result 567,894 triangles, 648,682 vertices, 9.98 MB, as the unpatched one's 567,418, 647,556, 9.97 MB):

    npx @gltf-transform/cli@4.5.1 simplify /tmp/meshy-raw.glb /tmp/meshy-s.glb --ratio 0.1 --error 0.0005
    blender --background --python tools/meshy_patch.py -- --renormal /tmp/meshy-s.glb /tmp/meshy-n.glb
    npx @gltf-transform/cli@4.5.1 resize /tmp/meshy-n.glb /tmp/meshy-r1.glb --pattern "Image_[12]" --width 2048 --height 2048
    npx @gltf-transform/cli@4.5.1 resize /tmp/meshy-r1.glb /tmp/meshy-r2.glb --pattern "Image_0" --width 4096 --height 4096
    npx @gltf-transform/cli@4.5.1 webp /tmp/meshy-r2.glb /tmp/meshy-w.glb --quality 88
    npx @gltf-transform/cli@4.5.1 optimize /tmp/meshy-w.glb models/synagogue-meshy.glb --simplify false \\
        --texture-compress false --texture-size 4096 --compress meshopt

For films, models/synagogue-meshy-hq.glb (the game's &meshyhq, the trailer's --meshy-hq) is the patched .blend exported whole, nothing
slimmed: 5,682,772 triangles, 3,469,399 vertices, Meshy's own normals, its JPEGs as they are (8192 colour, 4096 normal and
metal-roughness), 240 MB (2026-12-18):

    blender --background models/Meshy_AI_Baroque_Grandeur_20261214_texture-3-patched.blend --python-expr "import bpy, os; \\
        bpy.ops.export_scene.gltf(filepath=os.path.abspath('models/synagogue-meshy-hq.glb'), export_format='GLB', \\
        export_image_format='AUTO', export_yup=True, export_apply=False, export_animations=False, export_normals=True)"

(--renormal: normals made for the simplified mesh, smooth below 35 degrees; high-poly ones kept through the simplifying would
streak across its big triangles. webp before optimize: optimize caps the pictures at 2048 unless told, and webp after it
undoes the meshopt compression.)
"""
import argparse, math, os, sys
import numpy as np
import bpy, mathutils
from mathutils.bvhtree import BVHTree

# ---- the back window, from the front's ----
WIN_F = (0.0008, 14.3220)   # the front window's middle (x, z): its frame's circle
WIN_B = (-0.0055, 14.3181)  # the back window's middle: its hole's circle
WIN_R = 0.70                # the copy's radius (the hole's widest 0.626)
WIN_Y = (-12.80, -12.40)    # the front window's glass, frame and dish lie between these (its ring and carving further out)
WIN_S = 2.8704              # y_back + y_front of the dishes at one radius (0.62-0.72 m)
WIN_P = 0.030               # the copy this far in from the back's dish (2.6 cm needed to hide its edge everywhere)

# ---- the roof, from its twin over the ridge ----
ROOF_X = (1.95, 3.58)       # the copy's extent on the right slope (the hole x 2.25-3.28, the sagging lip to 3.5)
ROOF_Y = (-12.02, -10.70)   # (the hole y -11.97 to -11.03; the gable's back at about -11.97)
ROOF_Z = (14.5, 16.3)
ROOF_PLANE = (16.7615, 0.4251, 0.0230)   # the slopes' plane, z = a - b|x| + c y (the faces taken lie within 12 cm over it)
ROOF_AX = -0.005            # the mirror's axis (x), and the left slope's offsets, from registering it on the right one
ROOF_DY, ROOF_DZ = 0.01, -0.0093
ROOF_P = 0.020              # the copy this far under the roof, once bent to it (below)
ROOF_SMOOTH = 3             # the difference between the slope and its twin smoothed over 7 cm (their seams 1-2 cm apart)
ROOF_SAG = 0.03
ROOF_TUCK = (-11.86, 0.08, 0.05)   # from this y, over this much, drawn up to this far further into the gable

HALL = [(0, 0, 5), (0, 0, 10), (0, 6, 12), (0, -6, 12), (4, 0, 8), (-4, 0, 8), (0, 12, 13), (2.5, -10, 13), (0, -11, 9),
        (6, 8, 6), (-6, -8, 6)]


def the_mesh():
    obs = [o for o in bpy.data.objects if o.type == 'MESH']
    if len(obs) != 1: sys.exit(f'expected one mesh, found {len(obs)}')
    return obs[0]


def arrays(me):
    nv, nf = len(me.vertices), len(me.polygons)
    co = np.empty(nv * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    lt = np.empty(nf, np.int32); me.polygons.foreach_get('loop_total', lt)
    if (lt != 3).any(): sys.exit('expected triangles only')
    cv = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', cv); tri = cv.reshape(-1, 3)
    uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2)
    fn = np.empty(nf * 3, np.float32); me.polygons.foreach_get('normal', fn); fn = fn.reshape(-1, 3)
    return co, tri, uv, fn


def transplant(co, tri, uv, sel, xf, flip):
    """The selected faces copied: their own vertices (moved by xf), their UVs, their winding reversed if mirrored."""
    vids = tri[sel]; uniq, inv = np.unique(vids, return_inverse=True)
    P = xf(co[uniq].astype(np.float64)); F = inv.reshape(-1, 3); U = uv[sel].copy()
    if flip: F = F[:, ::-1].copy(); U = U[:, ::-1].copy()
    return P, F, U


def outer_sheet(tri, sel, bvh, origins, d):
    """Of the selected faces, those of the outer surface. The shell is thin (the hall's surface a few centimetres behind
    the outside's), so a box takes both: the faces that rays from outside (origins, along d) see first, and every selected
    face joined to them edge to edge. The hall's surface joins the outside's only through the holes, never here."""
    idx = np.nonzero(sel)[0]; pos = {f: i for i, f in enumerate(idx)}
    seen = set()
    for o in origins:
        h = bvh.ray_cast(mathutils.Vector(o), mathutils.Vector(d))
        if h[2] is not None and h[2] in pos: seen.add(pos[h[2]])
    t = tri[idx]; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e.sort(1)
    f = np.tile(np.arange(len(idx)), 3)
    o = np.lexsort((e[:, 1], e[:, 0])); e, f = e[o], f[o]
    same = (e[1:] == e[:-1]).all(1)
    par = np.arange(len(idx))
    def root(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for a, b in zip(f[:-1][same], f[1:][same]):
        ra, rb = root(a), root(b)
        if ra != rb: par[ra] = rb
    keep = {root(i) for i in seen}
    out = np.zeros_like(sel); out[idx[[root(i) in keep for i in range(len(idx))]]] = True
    return out


def roof_bend(bvh, step=0.01):
    """The right slope is not quite its twin round the hole: near the gable it stands up to 4 cm higher, along the hole's
    back edge and on its downhill lip it sags, 5 to 20 cm. So the copy is bent to it: the height of the slope less its twin's,
    measured all round the hole (from above, every centimetre), smoothed, carried smoothly over the hole and the sags (each
    unknown point the mean of its neighbours, as a membrane would lie), and added to the copy's heights. Its edges then lie
    ROOF_P under the old roof, and it bridges the sags."""
    xs = np.arange(ROOF_X[0] - 0.05, ROOF_X[1] + 0.05, step); ys = np.arange(ROOF_Y[0] - 0.05, ROOF_Y[1] + 0.05, step)
    down = mathutils.Vector((0, 0, -1)); d = np.full((len(ys), len(xs)), np.nan)
    for i, y in enumerate(ys):
        for j, x in enumerate(xs):
            r = bvh.ray_cast(mathutils.Vector((x, y, 60)), down)
            l = bvh.ray_cast(mathutils.Vector((2 * ROOF_AX - x, y - ROOF_DY, 60)), down)
            if r[0] is not None and l[0] is not None and r[0].z > ROOF_Z[0] + 0.1: d[i, j] = r[0].z - (l[0].z + ROOF_DZ)
    # not the hole, nor where the gables' feet differ; and the copy follows the slope where it stands higher than its twin
    # or a little lower, but bridges its sags (more than ROOF_SAG lower, round the hole's edges), covering them
    dd = np.nan_to_num(d, nan=-1.0); known = ~np.isnan(d) & (dd > -ROOF_SAG) & (dd < 0.15)
    k = ROOF_SMOOTH; v = np.where(known, d, 0.0); w = known.astype(float)
    vs = np.zeros_like(v); ws = np.zeros_like(w)
    for di in range(-k, k + 1):
        for dj in range(-k, k + 1):
            vs += np.roll(np.roll(v, di, 0), dj, 1); ws += np.roll(np.roll(w, di, 0), dj, 1)
    f = np.where(known, vs / np.maximum(ws, 1e-9), np.nanmean(np.where(known, d, np.nan)))
    for _ in range(4000):   # the membrane over the unknown points
        m = 0.25 * (np.roll(f, 1, 0) + np.roll(f, -1, 0) + np.roll(f, 1, 1) + np.roll(f, -1, 1))
        m[0], m[-1], m[:, 0], m[:, -1] = f[1], f[-2], f[:, 1], f[:, -2]
        f = np.where(known, f, m)
    print(f'roof bend: {known.mean() * 100:.0f}% of the grid measured, the bend {f.min() * 100:.1f} to {f.max() * 100:.1f} cm')
    def at(x, y):   # bilinear, clamped to the grid
        fx = np.clip((x - xs[0]) / step, 0, len(xs) - 1.001); fy = np.clip((y - ys[0]) / step, 0, len(ys) - 1.001)
        j, i = fx.astype(int), fy.astype(int); tx, ty = fx - j, fy - i
        return (f[i, j] * (1 - tx) * (1 - ty) + f[i, j + 1] * tx * (1 - ty) + f[i + 1, j] * (1 - tx) * ty + f[i + 1, j + 1] * tx * ty)
    return at


def patches(co, tri, uv, fn, bvh):
    cen = co[tri].mean(1)
    # the back window: the front window's middle, turned half round about the upright (x and y reversed: a turn, not a mirror)
    r = np.hypot(cen[:, 0] - WIN_F[0], cen[:, 2] - WIN_F[1])
    sw = (r <= WIN_R) & (cen[:, 1] > WIN_Y[0]) & (cen[:, 1] < WIN_Y[1])
    g = np.arange(-WIN_R, WIN_R, 0.005)
    sw = outer_sheet(tri, sw, bvh, [(WIN_F[0] + x, -40, WIN_F[1] + z) for x in g for z in g], (0, 1, 0))
    def xw(p):
        q = p.copy(); q[:, 0] = WIN_B[0] + WIN_F[0] - p[:, 0]; q[:, 1] = WIN_S - WIN_P - p[:, 1]; q[:, 2] = p[:, 2] - WIN_F[1] + WIN_B[1]
        return q
    # the roof: the left slope's twin of the hole's surroundings, mirrored over the ridge (so its winding reversed); not the
    # back of its gable (upright, facing back, at its foot), which would come within millimetres of the right gable's
    x0, x1 = 2 * ROOF_AX - ROOF_X[1], 2 * ROOF_AX - ROOF_X[0]
    plane = ROOF_PLANE[0] - ROOF_PLANE[1] * np.abs(cen[:, 0]) + ROOF_PLANE[2] * cen[:, 1]
    sr = ((cen[:, 0] >= x0) & (cen[:, 0] <= x1) & (cen[:, 1] >= ROOF_Y[0] - ROOF_DY) & (cen[:, 1] <= ROOF_Y[1] - ROOF_DY)
          & (cen[:, 2] >= ROOF_Z[0]) & (cen[:, 2] <= plane + 0.12) & ~((cen[:, 1] < -11.88) & (fn[:, 1] > 0.6)))
    sr = outer_sheet(tri, sr, bvh, [(x, y, 60) for x in np.arange(x0, x1, 0.005)
                                    for y in np.arange(ROOF_Y[0] - ROOF_DY, ROOF_Y[1] - ROOF_DY, 0.005)], (0, 0, -1))
    bend = roof_bend(bvh)
    def xr(p):
        q = p.copy(); q[:, 0] = 2 * ROOF_AX - p[:, 0]; q[:, 1] = p[:, 1] + ROOF_DY; q[:, 2] = p[:, 2] + ROOF_DZ - ROOF_P
        q[:, 2] += bend(q[:, 0], q[:, 1])
        y0, span, d = ROOF_TUCK; q[:, 1] -= d * np.clip((y0 - q[:, 1]) / span, 0, 1)
        return q
    return [('back window', transplant(co, tri, uv, sw, xw, False)), ('roof', transplant(co, tri, uv, sr, xr, True))]


def patch(a):
    ob = the_mesh(); me = ob.data
    co, tri, uv, fn = arrays(me)
    ps = patches(co, tri, uv, fn, BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get()))
    V, F, U, n = [], [], [], 0
    for name, (P, Fs, Us) in ps:
        nm = np.cross(P[Fs[:, 1]] - P[Fs[:, 0]], P[Fs[:, 2]] - P[Fs[:, 0]]); nm = nm.sum(0) / np.linalg.norm(nm, axis=1).sum()
        print(f'{name}: {len(Fs)} faces, {len(P)} vertices, mean facing ({nm[0]:.2f},{nm[1]:.2f},{nm[2]:.2f}), x {P[:,0].min():.2f}..{P[:,0].max():.2f} y {P[:,1].min():.2f}..{P[:,1].max():.2f} '
              f'z {P[:,2].min():.2f}..{P[:,2].max():.2f}')
        V.append(P); F.append(Fs + n); U.append(Us); n += len(P)
    V, F, U = np.concatenate(V), np.concatenate(F), np.concatenate(U)
    pm = bpy.data.meshes.new('patches'); pm.from_pydata(V.tolist(), [], F.tolist())
    pm.uv_layers.new(name=me.uv_layers.active.name).data.foreach_set('uv', U.ravel())
    pm.materials.append(me.materials[0]); pm.shade_smooth()
    po = bpy.data.objects.new('patches', pm); po.matrix_world = ob.matrix_world
    bpy.context.scene.collection.objects.link(po)
    nf0 = len(me.polygons)
    with bpy.context.temp_override(active_object=ob, object=ob, selected_objects=[ob, po], selected_editable_objects=[ob, po]):
        bpy.ops.object.join()
    if len(ob.data.polygons) != nf0 + len(F) or len([o for o in bpy.data.objects if o.type == 'MESH']) != 1:
        sys.exit('the copies were not joined into the mesh')
    print(f'joined: {nf0} + {len(F)} = {len(ob.data.polygons)} faces (the copies from face {nf0} on)')
    ob['meshy_patch_first_face'] = nf0   # (for --check)
    if a.patch:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.patch), check_existing=False, copy=False)
        print('saved', a.patch)
    if a.glb:
        # without normals: --renormal makes them again after the simplifying, and the .blend's (custom, and flat on 110,000
        # faces) would split vertices that the simplifying then keeps (835,000 vertices in the end instead of 650,000)
        bpy.ops.export_scene.gltf(filepath=os.path.abspath(a.glb), export_format='GLB', export_image_format='AUTO',
                                  export_yup=True, export_apply=False, export_animations=False, export_normals=False)
        print('exported', a.glb)


def check(a):
    ob = the_mesh(); me = ob.data
    bvh = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())
    up = mathutils.Vector((0, 0, -1))
    def outside(p):   # above the building's top surface at p, or beside it
        h = bvh.ray_cast(mathutils.Vector((p.x, p.y, 60)), up)
        return h[0] is None or p.z > h[0].z + 0.02
    rng = np.random.default_rng(7); D = rng.normal(size=(a.rays, 3)); D /= np.linalg.norm(D, axis=1)[:, None]
    esc, hits = [], 0
    for c in HALL:
        o = mathutils.Vector(c); f = b = m = 0
        for d in D:
            d = mathutils.Vector(d); h = bvh.ray_cast(o, d)
            if h[0] is None:
                m += 1
                for t in np.arange(0.5, 45, 0.02):
                    p = o + d * t
                    if outside(p): esc.append(tuple(p)); break
            elif h[1].dot(d) < 0: f += 1
            else: b += 1
        print(f'hall point {c}: {f} rays end on the hall\'s walls, {b} on a back face, {m} escape')
    print(f'escaping rays: {len(esc)} of {len(HALL) * a.rays}')
    if esc:
        E = np.array(esc); key = np.floor(E / 1.0).astype(int); groups = {}
        for k, e in zip(map(tuple, key), E): groups.setdefault(k, []).append(e)
        seen, out = set(), []
        for k in groups:   # cells of 1 m joined with their neighbours
            if k in seen: continue
            st, cl = [k], []
            while st:
                q = st.pop()
                if q in seen or q not in groups: continue
                seen.add(q); cl += groups[q]
                st += [(q[0] + i, q[1] + j, q[2] + l) for i in (-1, 0, 1) for j in (-1, 0, 1) for l in (-1, 0, 1)]
            out.append(np.array(cl))
        for cl in sorted(out, key=len, reverse=True):
            print(f'  out near ({cl[:,0].mean():6.2f},{cl[:,1].mean():6.2f},{cl[:,2].mean():6.2f}), {len(cl)} rays, '
                  f'x {cl[:,0].min():.2f}..{cl[:,0].max():.2f} y {cl[:,1].min():.2f}..{cl[:,1].max():.2f} z {cl[:,2].min():.2f}..{cl[:,2].max():.2f}')
    # from outside, square on, through the two holes: does anything reach the hall?
    n = 0; deep = 0
    for x in np.arange(-0.75, 0.75, 0.01):
        for z in np.arange(13.55, 15.1, 0.01):
            h = bvh.ray_cast(mathutils.Vector((x, 40, z)), mathutils.Vector((0, -1, 0))); n += 1
            if h[0] is not None and h[0].y < 15.2: deep += 1
    print(f'back window, rays along -y: {deep} of {n} reach past the dish (y < 15.2)')
    n = 0; deep = 0
    for x in np.arange(2.0, 3.5, 0.01):
        for y in np.arange(-12.05, -10.9, 0.01):
            h = bvh.ray_cast(mathutils.Vector((x, y, 40)), up); n += 1
            if h[0] is not None and h[0].z < 14.6: deep += 1
    print(f'roof, rays down: {deep} of {n} reach under the roof (z < 14.6)')
    # where the copies lie under or over the old surface: the nearest surface and the next behind it, one of each
    nf0 = ob.get('meshy_patch_first_face')
    if nf0 is None: return
    for name, origins, d in (('back window', [(x, 40, z) for x in np.arange(-0.75, 0.75, 0.005) for z in np.arange(13.6, 15.05, 0.005)], (0, -1, 0)),
                             ('roof', [(x, y, 60) for x in np.arange(ROOF_X[0], ROOF_X[1], 0.005) for y in np.arange(ROOF_Y[0], ROOF_Y[1], 0.005)], (0, 0, -1))):
        d = mathutils.Vector(d); seen = close = 0; gaps = []; where = []
        for o in origins:
            h = bvh.ray_cast(mathutils.Vector(o), d)
            if h[0] is None: continue
            new = h[2] >= nf0; seen += new
            h2 = bvh.ray_cast(h[0] + d * 1e-5, d)
            if h2[0] is not None and (h2[2] >= nf0) != new and h2[3] < 0.05: gaps.append(h2[3]); where.append((o[0], o[1] if name == 'roof' else o[2], new))
        g = np.array(gaps) * 1000
        if a.where and len(g):   # where they are, in 10 cm squares
            W = np.array(where)[g < 4]
            if len(W):
                key, cnt = np.unique(np.floor(W[:, :2] / 0.1).astype(int), axis=0, return_counts=True)
                for (i, j), c in sorted(zip(map(tuple, key), cnt), key=lambda t: -t[1])[:12]:
                    sel = (np.floor(W[:, 0] / 0.1) == i) & (np.floor(W[:, 1] / 0.1) == j)
                    print(f'   near ({i / 10 + 0.05:.2f}, {j / 10 + 0.05:.2f}): {c} rays, the copy first in {int(W[sel, 2].sum())}')
        print(f'{name}: the copy seen by {seen} of {len(origins)} rays; where one surface lies within 5 cm of the other, '
              f'{len(g)} rays: gap under 4 mm {int((g < 4).sum())}, under 1 mm {int((g < 1).sum())}'
              + (f', least {g.min():.1f} mm' if len(g) else ''))


def renormal(a):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(a.renormal[0]))
    ob = the_mesh(); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(a.renormal[1]), export_format='GLB', export_image_format='AUTO')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--rays', type=int, default=3000, help='rays from each hall point (--check)')
    ap.add_argument('--in', dest='inp', help='open this .blend or .glb first (--check)')
    ap.add_argument('--patch', help='write the patched .blend here')
    ap.add_argument('--glb', help='and export the raw glb here')
    ap.add_argument('--where', action='store_true', help='--check: say where the copies come within 4 mm of the old surface')
    ap.add_argument('--dry', action='store_true', help='patch, but save nothing (with --check: to try settings)')
    ap.add_argument('--set', nargs=2, action='append', default=[], metavar=('NAME', 'VALUE'), help='try another value of a setting')
    ap.add_argument('--renormal', nargs=2, metavar=('IN', 'OUT'))
    a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    for k, v in a.set: globals()[k] = type(globals()[k])(float(v) if isinstance(globals()[k], float) else int(v))
    if a.inp:
        if a.inp.endswith('.glb'):
            bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(a.inp))
        else: bpy.ops.wm.open_mainfile(filepath=os.path.abspath(a.inp))
    if a.renormal: renormal(a)
    elif a.patch or a.glb or a.dry: patch(a)
    if a.check: check(a)


if __name__ == '__main__':
    main()
