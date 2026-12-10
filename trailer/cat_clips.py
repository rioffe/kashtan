"""More of the cat pack's clips for the films than the game takes: the skeleton and its clips only, no mesh, no coat.

Run in Blender, headless, on the pack's in-place animations, as tools/cat_export.py is (make_carnival.py runs it when the file
is missing or older than the pack or this script):

  /Applications/Blender.app/Contents/MacOS/Blender -b --disable-autoexec --factory-startup \
      models/catsimple/catsimple_blend/Cat_Simple_Anim_IP.blend --python trailer/cat_clips.py -- trailer/work/cat-clips.glb

The film loads it beside models/cat.glb and plays its clips on that model's skeletons: the two come from the same armature, so
the clips' tracks name the same bones. The pack is licensed for use in the game only (see the notice at the top of index.html):
the file is written under trailer/work/, which git ignores, and is never committed, as models/cat.glb is not.
"""
import bpy, sys

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else '/tmp/cat-clips.glb'

CLIPS = [
    # creeping low, belly to the bark: along a limb, the carrot in its teeth
    'Crouch_F_IP', 'CrouchIdle_start', 'CrouchIdle_loop_1', 'CrouchIdle_end',
    # leaps up onto something higher (a head, a limb), and the landings up there
    'JumpAir_up_F', 'JumpAir_high_F', 'JumpUp1_end_IP', 'JumpUp3_end_IP',
    # a jump straight up and down where it stands (at the streamers)
    'JumpStart_place_IP', 'JumpPlace_IP', 'JumpLand_Place',
    # a swipe down at something, and the play-fight's swipes (a bauble, a streamer)
    'Attack_down', 'Co_attack_F', 'Co_attack_L', 'Co_attack_R',
    # looking about, sitting and standing
    'Idle_2', 'Idle_4', 'Idle_5', 'Idle_6', 'Idle_7',
    # turning where it stands
    'Turn_L_IP', 'Turn_R_IP',
]

for o in list(bpy.data.objects):
    if o.type != 'ARMATURE': bpy.data.objects.remove(o, do_unlink=True)
arm = bpy.data.objects['Arm_Cat']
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

opts = dict(filepath=OUT, export_format='GLB', use_selection=False, export_animations=True, export_animation_mode='NLA_TRACKS',
            export_force_sampling=True, export_frame_step=1, export_optimize_animation_size=False, export_skins=True,
            export_all_influences=False, export_morph=False, export_lights=False, export_cameras=False, export_apply=False,
            export_yup=True, export_def_bones=False, export_reset_pose_bones=True, export_extras=False)
known = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
bpy.ops.export_scene.gltf(**{k: v for k, v in opts.items() if k in known})
print('CLIPS written: %d to %s' % (len(CLIPS), OUT))
