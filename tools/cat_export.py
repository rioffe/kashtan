"""The neighbourhood cat's model, models/cat.glb, made from the purchased "Cats - Simple" (Radik Bilalov, on Fab).

The pack itself (models/catsimple/, 486 MB) stays out of the repository. Run this in Blender, headless, on its in-place
animations (the game moves the cat itself), then slim the result for the web as the bather was slimmed:

  /Applications/Blender.app/Contents/MacOS/Blender -b --disable-autoexec --factory-startup \
      models/catsimple/catsimple_blend/Cat_Simple_Anim_IP.blend --python tools/cat_export.py -- /tmp/cat-raw.glb
  npx @gltf-transform/cli@4.5.1 optimize /tmp/cat-raw.glb models/cat.glb --compress meshopt \
      --texture-compress webp --texture-size 1024 --simplify false --flatten false --join false --instance false

What it does:
 - keeps the full mesh (Cat: 11,344 triangles), skinned to its 50 bones, and one level of detail (Cat_LOD2: 6,002) for far off
   and phones, whose material carries the pack's ginger coat (Albedo_5, at 512) for the tom; leaves the others out;
 - paints the pack's tuxedo (CatSimple_Albedo_3) into our cat: white stockings on the hind legs from mid-shin down, as
   ours has, and the tail black to its tip. The pack's six coats share one layout, so the white is taken from the white
   cat's coat (Albedo_2) and the black from the black cat's (Albedo_1), fur and all, blended in where the mesh says;
 - exports the clips the game uses (CLIPS), each as its own animation, sampled at the pack's 24 frames a second;
 - drops from the file every channel that holds its bone's rest value through a whole clip (7,813 of 12,450), which the
   mixer would put back anyway: the file 2.84 MB;
 - writes the licence into the file (asset.copyright, which gltf-transform keeps): the model is the pack's, licensed to us
   under the Fab Standard License, for use in the game only. The licence (fab.com/eula, section 5(a)) lets us share it on its
   own only with collaborators, through a private repository: so it is kept in one (rioffe/kashtan-assets), never in this
   one, and the site's deploy (.github/workflows/pages.yml) copies it in. Section 4(c) has us restrict players from taking it
   out of the game: hence the notice, here, in index.html and in the README.
"""
import bpy, os, sys
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else '/tmp/cat-raw.glb'
NOTICE = ('"Cats - Simple" by Radik Bilalov, licensed from Fab under the Fab Standard License for use in Kashtan only '
          '(https://rioffe.github.io/kashtan/). Not covered by Kashtan\'s MIT licence: not to be extracted from the game or used outside it.')
BLEND_DIR = os.path.dirname(bpy.data.filepath)
TEX = os.path.normpath(os.path.join(BLEND_DIR, '..', 'catsimple_textures', 'texture')) + os.sep

GINGER = 'CatSimple_Albedo_5.png'   # the second cat's coat

CLIPS = [
    # going: the game moves the cat; these keep it in place and are played as fast as it goes (their own speeds, measured on
    # the pack's root-motion twins: 0.47, 1.18, 2.41 and 3.40 m/s)
    'Walk_F_IP', 'Trot_F_IP', 'Run_F_IP', 'RunFast_F_IP',
    # sitting
    'Sit_start', 'Sit_loop_1', 'Sit_loop_2', 'Sit_loop_3', 'Sit_end',
    # lying on its belly (on the ground and along a limb of the chestnut), dozing
    'Lie_belly_start', 'Lie_belly_loop_1', 'Lie_belly_loop_2', 'Lie_belly_loop_3', 'Lie_belly_end',
    'Lie_belly_sleep_start', 'Lie_belly_sleep', 'Lie_belly_sleep_end',
    # lying on its side (on the ground)
    'Lie_side_start', 'Lie_side_loop_1', 'Lie_side_loop_2', 'Lie_side_end',
    'Lie_side_sleep_start', 'Lie_side_sleep', 'Lie_side_sleep_end',
    # from sitting to lying and back, without standing up
    'Trans_Sit_LieBelly', 'Trans_LieBelly_Sit', 'Trans_Sit_LieSide', 'Trans_LieSide_Sit',
    # leaping
    'JumpFw_IP', 'JumpStart_F_IP', 'JumpStart_Down_IP', 'JumpAir_up_F', 'JumpAir_low_F', 'JumpAir_horiz', 'JumpLand_F_IP', 'JumpUp2_end_IP',
    # eating (a latke on my sill), licking its chops, looking round
    'EatDrink_start', 'Eating', 'EatDrink_end', 'Lick', 'Idle_1', 'Idle_3',
    # a pat at something with a fore paw; up on the hind legs and down on something with both
    'Attack_L', 'Attack_R', 'Attack_F', 'Attack_down',
    # sharpening its claws: up a trunk or a door, and on the flat
    'SharpenClaws_Vert', 'SharpenClaws_Horiz',
    # standing: looking round, a long stretch, nosing about; scratching behind an ear, sitting
    'Idle_2', 'Idle_4', 'Idle_5', 'Idle_6', 'Idle_7', 'Scratching',
    # drinking (a puddle, a saucer)
    'Drinking',
    # its cheek rubbed along a hand
    'Caress_idle', 'Caress_sit', 'Caress_lie',
    # stalking: down into a crouch, waiting in it, creeping, the pounce, up again
    'CrouchIdle_start', 'CrouchIdle_loop_1', 'CrouchIdle_loop_2', 'CrouchIdle_end', 'Crouch_F_IP', 'Attack_Crouch_IP',
    # turning where it stands; the gaits on a curve
    'Turn_L_IP', 'Turn_R_IP', 'Turn180_L_IP', 'Turn180_R_IP',
    'Walk_L_IP', 'Walk_R_IP', 'Trot_L_IP', 'Trot_R_IP', 'Run_L_IP', 'Run_R_IP', 'RunFast_L_IP', 'RunFast_R_IP',
    # leaps: pulled up over an edge, a landing where it stands, and on the run
    'JumpUp1_end_IP', 'JumpUp3_end_IP', 'JumpLand_Place', 'JumpRun_IP',
    # two cats facing off
    'Combat_start', 'Combat_loop', 'Combat_end',
]

# ---- the coat ----
def load(name):
    img = bpy.data.images.load(TEX + name, check_existing=True)
    w, h = img.size; a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a)
    return img, a.reshape(h, w, 4)

base_img, A3 = load('CatSimple_Albedo_3.png')
_, A2 = load('CatSimple_Albedo_2.png')   # the white cat
_, A1 = load('CatSimple_Albedo_1.png')   # the black cat
H, W = A3.shape[:2]

ob = bpy.data.objects['Cat']; me = ob.data; arm = bpy.data.objects['Arm_Cat']
gname = {g.index: g.name for g in ob.vertex_groups}
nv = len(me.vertices)
hind = np.zeros(nv, np.float32); tail = np.zeros(nv, np.float32); z = np.zeros(nv, np.float32)
for v in me.vertices:
    z[v.index] = v.co.z
    for g in v.groups:
        n = gname.get(g.group, '')
        if n.startswith(('leg_b.', 'foot_b.', 'claw_b.')): hind[v.index] += g.weight
        if n.startswith('tail_'): tail[v.index] += g.weight
# mid-shin: 30% of the way up from the hock to the stifle (in the rest pose: hock 9.1 cm up, stifle 18.4 cm)
hock = arm.data.bones['foot_b.L'].head_local.z; knee = arm.data.bones['leg_b.L'].head_local.z
SOCK = hock + 0.3 * (knee - hock)

me.calc_loop_triangles()
uvl = me.uv_layers.active.data
white = np.zeros((H, W), np.float32); black = np.zeros((H, W), np.float32)
rng = np.random.default_rng(1984)
noise = rng.random((H, W), np.float32) - 0.5   # (a ragged edge, as a coat's is)
def sstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)
for tri in me.loop_triangles:
    vi = tri.vertices
    hw = hind[list(vi)]; tw = tail[list(vi)]
    if hw.max() < 0.3 and tw.max() < 0.3: continue
    uv = np.array([uvl[l].uv[:] for l in tri.loops], np.float64) * [W, H]
    x0, y0 = np.floor(uv.min(0)).astype(int) - 1; x1, y1 = np.ceil(uv.max(0)).astype(int) + 1
    x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W - 1), min(y1, H - 1)
    if x1 < x0 or y1 < y0: continue
    X, Y = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
    (ax, ay), (bx, by), (cx, cy) = uv
    d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(d) < 1e-12: continue
    l0 = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / d; l1 = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / d; l2 = 1 - l0 - l1
    inside = (l0 > -0.02) & (l1 > -0.02) & (l2 > -0.02)
    if not inside.any(): continue
    zz = l0 * z[vi[0]] + l1 * z[vi[1]] + l2 * z[vi[2]]
    hh = l0 * hw[0] + l1 * hw[1] + l2 * hw[2]; tt = l0 * tw[0] + l1 * tw[1] + l2 * tw[2]
    nz = noise[y0:y1 + 1, x0:x1 + 1]
    wm = sstep(SOCK + 0.006, SOCK - 0.006, zz + 0.008 * nz) * sstep(0.35, 0.6, hh)
    bm = sstep(0.3, 0.7, tt + 0.1 * nz)
    sl = (slice(y0, y1 + 1), slice(x0, x1 + 1))
    white[sl] = np.where(inside, np.maximum(white[sl], wm), white[sl]); black[sl] = np.where(inside, np.maximum(black[sl], bm), black[sl])
# grown a few pixels past the islands' edges, so no seam shows where the texture is filtered
def grow(m, n=4):
    for _ in range(n):
        p = np.pad(m, 1, mode='edge')
        m = np.maximum.reduce([m, p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]])
    return m
white = grow(white)[..., None]; black = grow(black)[..., None]
out = A3.copy()
out[..., :3] = out[..., :3] * (1 - white) + A2[..., :3] * white
out[..., :3] = out[..., :3] * (1 - black) + A1[..., :3] * black
img = bpy.data.images.new('Cat_Kashtan_Albedo', W, H, alpha=True)
img.pixels.foreach_set(out.ravel())
img.filepath_raw = os.path.join(os.path.dirname(OUT), 'Cat_Kashtan_Albedo.png'); img.file_format = 'PNG'; img.save()
print('CAT coat painted: sock line %.3f m (hock %.3f, stifle %.3f), %d px white, %d px black' % (SOCK, hock, knee, int((white > 0.5).sum()), int((black > 0.5).sum())))

# ---- the material: the coat (its alpha the fur's ragged edges and the whiskers), roughness, normals ----
mat = bpy.data.materials['Cat']; nt = mat.node_tree
for n in nt.nodes:
    if n.type == 'TEX_IMAGE':
        fn = os.path.basename(n.image.filepath) if n.image else ''
        if n.name == 'Image Texture': n.image = img
        elif fn and os.path.exists(TEX + fn): n.image.filepath = TEX + fn
bsdf = nt.nodes['Principled BSDF']
for l in list(bsdf.inputs['Specular IOR Level'].links): nt.links.remove(l)

# ---- the full mesh and one level of detail ----
# (Cat_LOD2: for far off, and for phones. On the same skeleton and laid out on the coat as the full mesh is, so the game gives it our
# cat's own material; the one it carries here brings the second cat's coat, the ginger, half as large)
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.name not in ('Cat', 'Cat_LOD2'): bpy.data.objects.remove(o, do_unlink=True)
lod = bpy.data.objects['Cat_LOD2']; lod.hide_render = False; lod.hide_set(False); lod.hide_viewport = False
tom = bpy.data.materials.new('Cat_Ginger'); tom.use_nodes = True; tn = tom.node_tree
gi = bpy.data.images.load(TEX + GINGER, check_existing=True); gi.scale(512, 512); gi.name = 'Cat_Ginger_Albedo'
gi.filepath_raw = os.path.join(os.path.dirname(OUT), 'Cat_Ginger_Albedo.png'); gi.file_format = 'PNG'; gi.save()
tx = tn.nodes.new('ShaderNodeTexImage'); tx.image = gi; tn.links.new(tx.outputs['Color'], tn.nodes['Principled BSDF'].inputs['Base Color'])
tn.links.new(tx.outputs['Alpha'], tn.nodes['Principled BSDF'].inputs['Alpha'])
lod.data.materials.clear(); lod.data.materials.append(tom)

# ---- the clips, one NLA track each ----
ad = arm.animation_data or arm.animation_data_create()
ad.action = None
for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
missing = [c for c in CLIPS if c not in bpy.data.actions]
if missing: raise SystemExit('missing clips: %s' % missing)
for name in CLIPS:
    act = bpy.data.actions[name]; tr = ad.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, int(act.frame_range[0]), act)
    if hasattr(st, 'action_slot') and st.action_slot is None and len(act.slots): st.action_slot = act.slots[0]
    tr.mute = False

# ---- export ----
opts = dict(filepath=OUT, export_format='GLB', use_selection=False, export_animations=True, export_animation_mode='NLA_TRACKS',
            export_force_sampling=True, export_frame_step=1, export_optimize_animation_size=True, export_skins=True,
            export_all_influences=False, export_morph=False, export_lights=False, export_cameras=False, export_apply=False,
            export_yup=True, export_texcoords=True, export_normals=True, export_tangents=False, export_materials='EXPORT',
            export_image_format='AUTO', export_def_bones=False, export_reset_pose_bones=True, export_extras=False)
known = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
skipped = [k for k in opts if k not in known]
bpy.ops.export_scene.gltf(**{k: v for k, v in opts.items() if k in known})
print('CAT exported', OUT, os.path.getsize(OUT), 'bytes; options not known to this Blender:', skipped)

# ---- channels that never leave the rest pose, dropped ----
# The exporter samples every bone's translation, rotation and scale in every clip: 150 channels a clip, most of them still
# (the bones' lengths never change, nor anything's scale). A channel that holds its bone's rest value the whole clip says
# nothing three.js's mixer would not do itself (a property no playing clip drives goes back to the value it had when it was
# bound, the rest pose), so it is left out, and the file's index with it.
import json, struct
def prune_still(path):
    raw = open(path, 'rb').read()
    jl = struct.unpack_from('<I', raw, 12)[0]; g = json.loads(raw[20:20 + jl]); off = 20 + jl
    bl, bt = struct.unpack_from('<II', raw, off); assert bt == 0x004E4942; binc = raw[off + 8:off + 8 + bl]
    def values(ai):
        a = g['accessors'][ai]; assert a['componentType'] == 5126 and not a.get('normalized')
        bv = g['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        return np.frombuffer(binc, np.float32, a['count'] * n, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], n)
    REST = {'translation': [0, 0, 0], 'rotation': [0, 0, 0, 1], 'scale': [1, 1, 1]}
    kept = dropped = 0
    for an in g.get('animations', []):
        chans, samps = [], []
        for c in an['channels']:
            s = an['samplers'][c['sampler']]; path_ = c['target']['path']; node = g['nodes'][c['target']['node']]
            rest = np.array(node.get(path_, REST[path_]), np.float32); v = values(s['output'])
            still = (1 - np.abs(v @ rest)).max() < 1e-7 if path_ == 'rotation' else np.abs(v - rest).max() < 1e-5
            if still: dropped += 1; continue
            samps.append(s); c = dict(c); c['sampler'] = len(samps) - 1; chans.append(c); kept += 1
        an['channels'], an['samplers'] = chans, samps
    g['asset']['copyright'] = NOTICE   # (the licence, written into the file while its index is open)
    js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + bl) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', bl, 0x004E4942) + binc
    open(path, 'wb').write(out)
    print('CAT still channels dropped: %d of %d' % (dropped, dropped + kept))
prune_still(OUT)
