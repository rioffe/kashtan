# What the new cat makes possible

> - **Status:** a list, 2026-12-07. Item 17 (the fur) was built the same day; items 1 to 16 and 18 to 23 on 2026-12-26 (how they
>   work: ARCHITECTURE.md, *Actors*). C stays left out. The text below is as it was written, before they were built.
> - **Applies to:** the cat's model as first built in: `models/cat.glb` (made by `tools/cat_export.py` from "Cats - Simple",
>   bought on Fab), played by `catModel`, `cmPlay`, `catModelPre` and `catModelPost` in `index.html` (see ARCHITECTURE.md,
>   *Actors*).
> - **Cost of a clip:** the 44 clips in the model take 382 KB of its 1.71 MB (meshopt-compressed), so about 9 KB each. A clip is
>   added by naming it in `CLIPS` in `tools/cat_export.py` and making the GLB again.

The pack holds 123 clips. The model carries 44 of them, and the game plays 35: the four forward gaits, sitting, lying on
the belly and on the side, sleeping, the transitions between them, a forward leap, eating, washing, and two idles. The other
nine were exported for items below and are not played yet: the leap's separate take-offs, flights and landing
(`JumpStart_F_IP`, `JumpStart_Down_IP`, `JumpAir_up_F`, `JumpAir_low_F`, `JumpAir_horiz`, `JumpLand_F_IP`), a pull-up
(`JumpUp2_end_IP`), and two batting swipes (`Attack_L`, `Attack_R`). The clip names are the pack's. What each looks like was
checked against renders of the clips.

## A. With clips already in the pack

1. **Sharpening its claws on the chestnut** (`SharpenClaws_Vert`, 113 frames). It rears up on its hind legs with its forepaws
   high on a vertical surface and drags them down. It would happen at the foot of the trunk, before a climb, or on its own in a
   tree episode. It could also use the shed's door and the fence posts. `SharpenClaws_Horiz` does the same on a flat surface,
   such as a log or a doormat. This needs a new pose state in `cmEnter`, facing the trunk (the pose step's `face`, as the
   Hanukkah plate uses), and the queue's `catEpisode('tree')` to ask for it.
2. **A stretch on waking** (`Idle_4`, 157 frames). It bows with the forelegs out and the rump up, then stretches each hind leg
   back. It would play after `Lie_*_sleep_end` and `Lie_*_end` when the cat gets up from a long sleep (`CM.sleep`), before it
   goes. It goes into the getting-up chain in `cmEnter`.
3. **Scratching behind the ear** (`Scratching`, 125 frames, seated, a hind leg going at the ear). It is idle variety in a long
   sit, chained in `cmSitLoop` now and then among the `Sit_loop` variants. `Lick` (already in) can join it there: washing
   without a meal first.
4. **Sniffing about** (`Idle_5`, `Idle_6`, `Idle_7`: the head down, nosing along the ground, a step or two). Before a garden
   episode's first walk, or at the end of a go step in the gardens and the lane. `Idle_2` (standing, looking round) varies the
   short stands that `cmIdle` fills now.
5. **Drinking from a puddle after rain** (`EatDrink_start`, `Drinking` 100 frames, `EatDrink_end`). The weather already lays
   puddles (`updateWeather`). After rain, an episode could walk the cat to one, lap, and go on. It is the same shape as
   `hkFeed`, with `Drinking` in place of `Eating`.
6. **Being stroked** (`Caress_sit`, `Caress_lie`, `Caress_idle`: it leans its cheek into a hand and rubs along it). Sit down
   or crouch near the sitting or lying cat and tap it three times, as the game's other secrets go, and it leans into the hand. That needs a pick target on the cat (its root, or a sphere round it). The look-at already turns its
   head to you. A purr goes in `sfx`.
7. **Stalking a bird** (`CrouchIdle_start`, `CrouchIdle_loop_1`/`_2`, `Crouch_F_IP` to creep, `Attack_Crouch_IP` to pounce,
   `CrouchIdle_end`). `BIRDS` perch on the ground. The cat creeps low towards one, waits with its rump wiggling, and pounces;
   the bird flies off (most of the time). Now and then it comes away with the sparrow it carries in the garden episodes,
   which would then have a story. The creep is a gait like the others (blended by speed in `cmGaits`, a crouch set beside
   the upright one).
8. **Pouncing on a mouse in the grass** (`Attack_down`: up on the hind legs and down onto both forepaws). It goes in a
   garden episode, before it walks off with the mouse in its mouth.
9. **Batting at things** (`Attack_L`/`Attack_R`, already in the model, and `Attack_F`). It could bat at a leaf falling past in autumn
   (`Fall`), at snowflakes, at fireflies on a summer evening, or at a chestnut rolling by after a kick.
10. **Turning on the spot** (`Turn_L_IP`, `Turn_R_IP`, `Turn180_L_IP`, `Turn180_R_IP`). A go step that starts more than about
    60° off the cat's heading now turns the root as it walks. With these clips it would turn where it stands first, its feet
    stepping round. They are played by the turn's progress, as the leap's frames are.
11. **Curving gaits** (`Walk_L_IP`/`_R`, `Trot_L/R`, `Run_L/R`, `RunFast_L/R`). On a curved path (round the trunk by
    `treeDetour`, the corners of the lane), the gaits bend with the path: blended left or right by the turn rate, on the same
    phase as the forward gait.
12. **Pulling itself up onto a ledge** (`JumpUp1_end_IP`, `JumpUp2_end_IP`, `JumpUp3_end_IP`: the forepaws catch the edge and
    the hind legs scrabble up). For the higher jumps, onto the garage roofs, the shed and my sill, the leap ends in a pull-up
    instead of a landing. `JumpUp2_end_IP` is already in the GLB, unused.
13. **Leaping down** (`JumpStart_Down_IP`, `JumpAir_low_F`, `JumpLand_F_IP`, all three already in the model; and `JumpLand_Place`). A drop from a roof to the
    ground would get its own take-off, a reach down and a landing that gives at the shoulders, instead of `JumpFw_IP` drawn
    through for every leap.
14. **Leaping on the run** (`JumpRun_IP`). The gaps along the garage roofs would be taken without stopping to crouch.
15. **Sunning itself** (`Lie_side_*`, already in). It could lie on its side in the sun on a warm roof or a patch of the yard
    in summer, chosen by the sun (`env`) and the season, where now the side lie is chosen at random.
16. **A cat at the saucer.** The accessories hold `Bowls`. A saucer of milk set out by a neighbour by the cellar window, as
    neighbours did for a yard's cats: the cat would stop at it on its way through and drink (item 5's clips).
    The pack's `Mouse` accessory is a toy, and our mouse is a caught one, so it is not wanted.

## B. Things the pack does not have

17. **Fur on the model (shells).** Built (`catModelFur`; ARCHITECTURE.md, *Actors*). The old cat's shell material
    (`furShellMat`) on a second `SkinnedMesh` on the model's skeleton, its geometry the skin's as an `InstancedBufferGeometry`
    (`instanceCount` = the number of shells, the shell's height from `gl_InstanceID`), so it is one draw call, skinned in the
    vertex shader. It takes its colours from the coat's albedo. The comb (`furD`) and the length (`furK`) come from the bones:
    along the spine, down the legs, out along the tail and the ears. The fur cards, the pink parts, the eyes and the whiskers
    are left bare. Cost: 11,344 triangles × 20 shells (8 on a phone, `PHONE`). With the cat filling a 1920×1080 frame that is
    about 4 ms a frame on an M5 Max, as the old cat's fur was. A painted comb map from `tools/cat_export.py` could follow
    the coat's own lie more closely than the bones do.
18. **Fewer triangles far off and on phones.** The pack has `Cat_Simple_LOD.fbx` and a `LowPoly` mesh on the same skeleton.
    A lower LOD could be exported beside the full mesh, and the cat could use it beyond about 15 m and on phones.
19. **Climbing the trunk.** No clip in the pack climbs. The cat goes up and down the chestnut with the run gait turned up the
    trunk. A climb (forepaws reaching up together, the hind legs pushing in pairs, the claws in the bark) would be made in
    Blender on this skeleton, or posed procedurally from the run.
20. **Draped over a limb.** The chestnut's caption has it "draped over a limb like a black scarf", and the model lies on the
    limb on its belly. A pose with the legs hanging down either side of the limb needs a clip made for it, or the leg bones
    turned down on top of `Lie_belly_sleep`. The limb's slope and thickness are known at its `PERCH`.
21. **Paws that meet the ground.** The clips are made on flat ground. On the garage roofs' pitch, the bark, and the step of
    the sill, a two-bone IK on each leg after the clips (the claw bones to the surface under them, `catSurf`) would plant the
    paws.
22. **Ears and tail that answer.** An additive layer after the clips, like the look-at: the ears turning to a sound (`sfx`'s
    bird calls, the bike's bell, a kick of the trunk), the tail lashing while it stalks, and a slow flick while it is watched.
23. **Other cats in the yard.** The pack has six coats (black, white, tuxedo, piebald, ginger, tabby). A second cat is the
    same GLB with another coat (one more texture, about 0.5 MB as WebP) and its own clone of the skeleton
    (`SkeletonUtils.clone`). A ginger tom on the garage roofs in March, the two facing off (`Combat_start`, `Combat_loop`,
    `Combat_end`) and yowling, is something courtyards had every spring.

## C. Left out on purpose

- `Swim_*`, `Die_*`, `Combat_Die_*`, `Hit_*`, `Co_*` and `Defecate`: not for this game.
- `Carrier`, `CatTray`, `CatHouse`, `CatBed`, `Collar`, `ScratchingPost`, `Ball`: our cat is nobody's and everybody's, and has
  none of them.
- The root-motion clips (`Cat_Simple_Anim_RM.blend`): the queue moves the cat, so the in-place clips suit it better.

## D. The films

Not new behaviours, but what the films needed. `trailer/cat-shots.js` and `trailer/hanukkah-shots.js` drove the old cat's
parts (`cat.skin`, `cat.F`, `cat.head`, `cat.eyes`, a tongue of their own), and the old cat is now built only for `?oldcat`.
The films still open the game with `?oldcat` and come out as they were made. With `--new-cat` (`make_cat.py`,
`make_hanukkah.py`) they wait for the model and go through it instead. They aim its look (`CM.lookP`), keep its sit calm
(`CM.calm`: no washing a paw), and on the eighth night put the cat, the plate and the dreidel where the game puts them
(`hnSill`). The pack's swipes (`Attack_L`/`Attack_R`) bat at a face's height, so the paw at the dreidel is the left foreleg
solved onto keys by hand (`hnIK`). The chop-lick is the model's own jaw and tongue (`hnLickNew`). Item 21's IK could
grow out of `hnIK`.
