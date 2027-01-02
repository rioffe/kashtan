# Architecture

How Kashtan is put together, as of December 2026.

Line numbers below are approximate and drift with every change. Each section of `index.html` opens with a banner comment
(`/* ====== name ====== */` for the big ones, `/* ---------- name … */` for the parts inside them), so search for the banner.

## At a glance

- **One page, no build step.** The whole game is `index.html`: about 20,800 lines and 3.2 MB, of which the first hundred are the
  HTML and CSS of the overlay and the rest is a single `<script type="module">`.
- **Three.js 0.160 from unpkg**, through an import map. The page also imports `mergeGeometries` / `mergeVertices` / `toCreasedNormals` from the addons,
  and fetches `GLTFLoader` and the meshopt decoder only when the room needs the figurine or the synagogue's hall its ark. Two `modulepreload` links (after the
  import map, which must come first) start fetching `three.module.js` and `BufferGeometryUtils.js` while the rest of the page is
  still downloading. Otherwise the fetch would wait for the whole inline script, which is most of the page's 2.9 MB.
- **Everything is made in code at load time.** Geometry is built vertex by vertex, every texture is painted on a canvas, and all
  sound is synthesised with the Web Audio API. The binary assets are `models/bather.glb` (the porcelain figurine on the table),
  `models/ark-meshy.glb` (the synagogue's ark), `models/synagogue-meshy.glb` (a model of the synagogue, only with `?meshy`) and a
  few pictures in `textures/`.
  Besides that, the only download is the Google Fonts stylesheet, until a game of chess is started on Dad's board.
- **Chess, fetched when first wanted.** The rules are [chess.js](https://github.com/jhlywa/chess.js) 1.4.0, from unpkg through
  the same import map, imported the first time you sit down by the board. The other side is Stockfish 19
  ([Stockfish.js](https://github.com/nmrugg/stockfish.js), the lite net, single-threaded) in `stockfish/`, started as a Web Worker
  when the first game begins. A worker must come from the page's own origin, so the engine is kept in the repository rather than
  fetched from a CDN; the single-threaded build needs no `SharedArrayBuffer`, and so no cross-origin isolation headers, which
  GitHub Pages cannot send. It talks UCI over `postMessage`.
- **Deterministic.** One seeded random stream builds the same world on every load.
- **No server and no saved game.** What is kept between visits, all in the browser: the language
  (`localStorage['kashtan-lang']`), my Zenit's state (`localStorage['kashtan-zenit']`: the roll in it, the rolls at the lab and
  printed, the dials), and the pictures taken with it (IndexedDB `kashtan-photos`). See [My Zenit and the album](#my-zenit-and-the-album).
- **Hosting.** It is published as static files on GitHub Pages (https://rioffe.github.io/kashtan/), built by
  `.github/workflows/pages.yml` on every push to `main`: the repository as Pages' own Jekyll build makes it, with the cat's
  model, `models/cat.glb`, copied in from a private repository (see [Files](#files)). Locally, serve the folder
  (`python3 -m http.server 8765`), because a browser won't fetch the `.glb` for a page opened as a file.

## Files

| Path                | What it is                                                              |
|---------------------|-------------------------------------------------------------------------|
| `index.html`        | the game                                                                |
| `models/bather.glb` | the *Young bather* figurine (1.3 MB, meshopt-compressed, ~90k triangles) |
| `calc/b3-34.js`     | the calculator's insides: its two processors and two shift registers, run on their own microcode (17 KB of ROM and code; GPL v3, in `calc/COPYING`, not MIT). A worker, started by `calc.wake` |
| `calc/test.js`      | `node calc/test.js`: sums, programs and a result published in 1983, checked |
| `textures/parochet.webp` | the ark's parochet, a picture made for it (751 by 1163 pixels, 200 KB), its white ground cleared where it reached in between the braid's knots and the fringe's strands |
| `models/ark-meshy.glb` | the synagogue's ark: a Meshy AI model of one (9.2 MB, meshopt-compressed, 491,618 triangles; its colour picture 4096 by 4096, its normal and metal-roughness 2048, in WebP). Made from Meshy's export (`models/Meshy_AI_Torah_Ark_Model_20261217_image-to-3d-texture.blend`, 3.28M triangles, not in the repository) with glTF-Transform 4.5.1 and Blender: `simplify --ratio 0.15 --error 0.0005`, its normals made again in Blender (custom normals cleared, smooth by angle at 35°), its pictures resized, `webp --quality 88`, then `optimize --simplify false --texture-compress false --texture-size 4096 --compress meshopt`; its tablets painted by `tools/ark_tablets.py`. The model whole (`models/ark-meshy-hq.glb`, 170 MB, for `?meshyark-hq`) is not in the repository |
| `models/synagogue-meshy.glb` | a Meshy AI model of the synagogue, shown only with `?meshy` in place of the one built in `index.html` (9.98 MB, meshopt-compressed, 567,894 triangles; its colour picture 4096 by 4096, its normal and metal-roughness 2048, in WebP). Made from Meshy's export (`models/Meshy_AI_Baroque_Grandeur_20261214_texture-3.blend`, 5.68M triangles, not in the repository), its two holes closed by `tools/meshy_patch.py`, then slimmed as the ark is; the commands are in that script's docstring. The model whole (`models/synagogue-meshy-hq.glb`, 240 MB, for `&meshyhq` and the films' `--meshy-hq`) is not in the repository |
| `tools/meshy_patch.py` | Blender script: closes the Meshy synagogue's two holes (tunnels from its outer surface into its hollow hall: the back's middle round window, a patch of the roof's right slope) with faces copied, UVs and all, from parts of it that are whole; `--check` fires rays from the hall to prove nothing escapes; `--renormal` makes the slimmed mesh's normals again |
| `tools/ark_tablets.py`, `tools/ark_tablets_glb.py` | the Ten Commandments on the ark's parochet's tablets, in real letters where Meshy painted letter-like shapes: the first paints them into the whole model's 8192 colour picture (each texel set on the model, the two panels found, their navy made again, the ten lines set in Noto Sans Hebrew), the second puts that picture into each glb (marking it, so neither is painted twice); the commands are in the first's docstring |
| `textures/marble-red.webp`, `marble-white.webp` | the ark's platform's marble: photographs of Rosso Levanto (dark red, white veins) and Carrara (white, soft grey veins), cropped square, 1024 by 1024 pixels (180 KB, 20 KB) |
| `models/cat.glb`    | the cat: "Cats - Simple" by Radik Bilalov, bought on Fab (2.8 MB, meshopt-compressed, 11,344 triangles, and 6,002 for far off and phones, 50 bones, 83 clips, the pack's ginger coat for the tom); made from the pack by `tools/cat_export.py`. Neither the pack (`models/catsimple/`) nor `models/cat.glb` is in the repository (`.gitignore`). The model is licensed to us under the Fab Standard License, which lets it be shared on its own only with collaborators, through a private repository (fab.com/eula, 5(a)), and has us restrict players from taking it out of the game (4(c)): so it is kept in the private `rioffe/kashtan-assets`, the site's deploy copies it in, and the licence is written into it (`asset.copyright`), at the top of `index.html` and in the README. Without the model (in a clone of this repository, or with `?oldcat`) the cat modelled in `index.html` walks |
| `models/me.glb`     | me at twelve, on the bike, from outside and from my own eyes (2 MB, meshopt-compressed, 94,741 triangles, 52 bones, a blink and a smile as morph targets, three tops of which one shows): made in Humanoit, then `tools/me_shrink.mjs` (hair, glasses, simplifying) and `tools/me_pack.mjs` (compression). It holds Epic's MetaHuman material, so it is not in the repository (`.gitignore`) but in the private `rioffe/kashtan-assets`, beside the cat; the site's deploy does not copy it in, so there, as in a clone, the figure built in `index.html` is shown |
| `.github/workflows/pages.yml` | the site's deploy, on every push to `main` (or `gh workflow run pages.yml`): Pages' Jekyll build of the repository, with `models/cat.glb` copied in from `rioffe/kashtan-assets`, read with a deploy key (the secret `ASSETS_DEPLOY_KEY`). Without the secret, as in a fork, the site is built without the model |
| `tools/cat_export.py` | Blender script: the pack's tuxedo coat repainted as ours, the clips the game plays, exported to glTF and pruned of the channels that never move; the glTF-Transform commands that compress it are in its docstring |
| `stockfish/`        | the chess engine for a game on Dad's board: Stockfish.js 19.0.1, lite and single-threaded (28 KB of script, a 1.8 MB `.wasm`), GPLv3 (`Copying.txt`; where its source is, in its `README.md`) |
| `tools/worldmap.py`  | packs Natural Earth's countries (public domain), as the world was in 1984, into `index.html`'s `WORLD` for the map on my wall |
| `tools/column.py`    | Blender script: a white marble column in the Renaissance Revival manner, Vignola's Corinthian order on its pedestal (6.75 m), with its marble, a studio and six cameras; `--render` renders them, `--cabled` cables the flutes of the shaft's lower third, `--no-pedestal` leaves the pedestal off. The synagogue's columns (`corinthian` in `index.html`) are made after it |
| `models/column.blend` | the column `tools/column.py` makes (17 MB, ~620k vertices); not used by the game |
| `docs/designs/synagogue-elevations/` | the synagogue's outside after three elevation drawings: `DIMENSIONS.md` (its numbers, measured from the three elevation drawings, the drawings themselves not in the repository), `ortho.cjs` and `overlay.py` (the building drawn square-on and laid over a drawing), `coplanar.cjs` (a search for faces that lie in one plane and flicker) |
| `README.md`         | for players: what there is, the controls, the three-tap secrets         |
| `setting.md`        | the original brief                                                      |
| `ARCHITECTURE.md`   | this file                                                               |

## Map of `index.html`

The script runs from top to bottom, and the sections below are in that order.

| Line   | Banner                                    | What's there |
|-----:|---------------------|--------------------------------------|
| 1      | `<head>`, `<body>`                        | CSS; the import map; the DOM overlay (title card, HUD, caption, button bar, touch controls, the chess and Zenit cards, the Zenit's finder, the album, fade) |
| 274    | utilities                                 | seeded RNG (`rng`, `rnd`, `pick`, `mkRng`), math (`clamp`, `smooth`, `lerp`, `wrapA`, `yawTo`), noise (`vnoise`, `fbm`, `stainNoise`), `tex()`, `phoneSized`, `spent`, the window-light ranks (`rankAlpha`, `winLit`, `winShare`), canvas painters (`stains`, `reflect`) |
| 380    | renderer                                  | `renderer`, `scene`, `camera`; the shared uniforms; the base material hooks (`snowify`, `swayify`, `bendify`) and several chained ones (`roofWear`, `wetRoof`, `leafGlow`, `leafWet`); chimneys |
| 636    | textures                                  | shared canvas textures: grass, dirt, bark, the blossom candles, `dotTex` (the soft dot every particle uses), flame |
| 1028   | world layout                              | the coordinates and dimensions everything else reads; the region tests (`inHome`, `onStreet`, `synWalk`, `inChurch`); the street lamps (`LAMP`, `lampLit`) |
| 1181   | lights & sky                              | hemisphere light, `sun` plus the far shadow map (`sunFar`) and its `ShaderChunk` patch; sky dome; stars |
| 1304   | ground & road                             | the ground, the lane, verges |
| 1511   | the building                              | the apartment house, its entrances and windows, the entrance lamp; then paths and overgrowth |
| 1864   | my room                                   | the room behind the third-floor window: furniture, books, desk lamp, calculator, Easter cactus, figurine, Salvo Ferrari and Cēsis tower, Dad's chess set; desk views; picking |
| 3555   | the chestnut tree                         | branch growth, leaves, blossom candles, husks, leaf litter, the climbing perches (`PERCH`) |
| 3958   | the road: garages                         | the garage row |
| 4034   | gardens                                   | plots, sheds, orchard, the leafy bushes (`LEAFY`), fruit trees, beds and crops, the rowan, the workshops |
| 5280   | what you can stand on                     | `surf()`, `bedY()`, `catSurf()`, ladders |
| 5320   | Virginia creeper … snowmen                | the creeper, lying snow, flowers (`FLORA`), peonies and dahlias (`BORDER`), bulbs, snowmen |
| 6537   | the old city                              | the Art Nouveau facade sheet (`AN`), the town in relief (`KITS`), houses assembled from them, balconies, `buildBlock` over the grid; the back lots |
| 9693   | St. Gertrude's                            | the church, its square and lindens, `CHURCH_CLOCK` |
| 10302  | the Great Choral Synagogue                | the synagogue, its yard, railing and lindens; its middle doors (`SYN.door`); the outside after the elevation drawings (`DRAWN`), and with `?oldsyn` the one before it; with `?meshy` (`MESHY`), the Meshy model of it |
| 12370  | the synagogue: inside                     | `IN`, the ark (`ARKM`, `arkLoad`), `SYN.floor`, `SYN.inner`; `SYN.build` (the hall, made on the first visit); `SYN.enter`, `leave`, `stairs`, `walkIn`, `update`; the three taps on it are under *camera & controls* |
| 14684  | smoke from the chimneys                   | `CHSMOKE` |
| 14740  | weather                                   | clouds, rain, puddles, `updateWeather` |
| 14866  | icicles                                   | |
| 14908  | particles & creatures                     | `class Fall`, snowfall, fireflies, falling leaves, chestnuts, birds, the fire; fallen leaves and `LEAFCOV` |
| 15409  | the lawn: blade by blade                  | `LAWNMAP`, `lawnAt`, `LAWN` (the blades and the grass in flower), the turf's colour under them; the dandelions (`DANDY`, `updateDandelions`) |
| 16042  | the neighbourhood cat                     | `cat`; the cat modelled here (`catOldBuild`, built only for `?oldcat` or when the model does not load), the mouse and the sparrow; the model (`catModel`, `cmPlay`, `catModelPre`, `catModelPost`); `POSES`, `catEpisode`, `catRoute`, `CAT_EPS`, `updateCat`, `catOldBody`; the saucer (`SAUCER`), the ginger tom (`TOM`) |
| 17363  | my Orlyonok                               | the bicycle, `BIKE` |
| 18200  | Hanukkah                                  | `HK`: the menorah, its candles and flames, the latkes, the dreidel and the kopecks, made on the first three taps on the sill in December; `hkTap`, `hkCatIn`, `hkFeedAt`, `hkHold`, `hkUpdate`; `roomWin`, `hkView`: my window seen through from the yard |
| 18926  | New Year trees in the windows             | `XMAS`, `xmasTrees`, `xmasAt`: the holiday film's trees in four windows, mid-December to mid-January |
| 19016  | season & time                             | `S`, `TOD`, the sun over Rīga, `SP()`, colour keys, `WEATHERS`, `updateEnv`, `updateSeasonal` |
| 19176  | camera & controls                         | `mode`, input handlers, `setMode`, `goBack`, climbing, jumping, the tall house's roof; J to the synagogue and Shift+J back (`synJump`, `synBack`) |
| 19432  | interactions                              | `shake` (kick the trunk), `roast` |
| 19454  | audio                                     | `sfx` |
| 19653  | UI / languages                            | `I18N`, `tr`, `caption`, the button bar, HUD, `syncButtons`, `syncCtx` |
| 20026  | touch                                     | the stick and buttons |
| 20045  | my Zenit                                  | `FILMS`; the darkroom, `develop` (run in a worker by `DARKROOM`); `PHOTOS` (IndexedDB); `photoCaption`, `photoSettings`; `ZENIT`: carrying it, the finder, the dials and the exposure, the depth pass, `capture`, the lab; `ALBUM` |
| 20540  | begin                                     | the Begin button |
| 20552  | main loop                                 | `walkStep`, the shaders compiled ahead (`compileFor`, `inSight`, `WARM`, `warmShaders`), `freeCanvases`, `frame()`, the URL debug harness, start-up |

## Lifecycle

### Load

Nearly all of the script is top-level code that builds something and adds it to `scene` when it is reached. There is no asset
pipeline and no asynchronous world building, so by the last line of the script the whole town exists. Source order is
execution order, and that matters for the random stream (see [The seeded world](#the-seeded-world)).

Function declarations are hoisted, which is why a hook like `shaderChain` (defined around line 5054) can be used by `winLit`
near the top of the file.

The last lines call `setLang(LANG)`, `updateNutHUD()` and `syncButtons()`, then start the loop with `frame()`. While the title
card is up, `mode` is `'intro'` and the camera circles the tree.

### Begin

The Begin button sets `started`, starts the audio (an `AudioContext` needs a user gesture), hides the title card, and fades to
the player standing on Stabu iela in front of the gateway.

### The first frame

Three.js compiles a material's shader the first time that material is drawn. Every shader a frame needs is compiled during that
frame, and the picture stops until they are all done. So the first frame is not drawn straight away. When the first call to
`frame()` reaches the render, it does three things and returns:

1. It starts compiling the shaders for everything in view (`compileFor(inSight())`, a frustum test like the renderer's own).
   Where the browser has `KHR_parallel_shader_compile`, they compile side by side, off the main thread.
2. It runs `freeCanvases()` while they compile. That function collects every canvas texture used by a material in the scene,
   uploads each to the GPU with `renderer.initTexture`, then shrinks its canvas to 1×1 so the browser can free the pixels. That
   is what lets a phone hold the town (see [Devices and memory](#devices-and-memory)). The cost is that the textures can't be
   uploaded again, so if the WebGL context is lost (iOS does this to pages in the background) the page reloads itself, but once a
   minute at most (the time is kept in `sessionStorage`). A browser whose graphics have gone bad loses every new context within
   seconds of the first frame, and the page would reload for ever, flickering on the title card: Safari did, after a week open
   (its GPU process at 2.7 GB), with versions of the game it had run that morning. A second loss within the minute shows a
   caption over everything instead, to quit the browser and open it again.
3. It sets `firstUp`. Later frames run as usual but skip the render until the shaders are ready (or 5 s have passed).

### Shaders compiled ahead

From the twentieth frame on, `warmShaders()` runs after each render and compiles the rest ahead of time, one new shader per
frame. It goes in this order:

1. My room's materials. The room is hidden until the eye comes up to it, so until this existed the first trip to my window
   compiled all of the room's shaders in one frame.
2. `CHESS.warm`, the pieces' shaders for the lacquer's reflection. That pass draws into a render target, which needs its own
   variants of the shaders.
3. While the title card is up (`mode === 'intro'`), the rest of the town, nearest my window first. Once you are walking,
   whatever comes into view is compiled when it first appears, as before.

The queue (`warmList`) holds one object per distinct material and kind of object (plain or instanced, with or without
instance colours, vertex colours, and so on), because each of those makes a different shader. Compiling an object whose
shader already exists costs next to nothing, so `warmShaders` moves on to the next object until something new has compiled or
3 ms have passed. It then waits for that shader to be ready and calls `getUniforms()` on it. In a browser that can't compile
in the background, that call is where the work happens, and it happens here rather than the first time the object is drawn.
The figurine loads later, so `warmAlso(g.scene)` puts it next in line when it arrives. `warmAlso` also takes functions
(Hanukkah's mirror pass in my window's glass queues one per object). Whatever it is given goes next in line and runs in any
mode, and anything that arrives before the queue exists waits in `WARM.pre`.

`compileFor(list, cam)` compiles just the objects listed, not their children, by passing `compile` a stand-in for the scene.
It calls `compileAsync` only where the browser has the extension; elsewhere `compileAsync` would log a warning on every call.

On an M5 Max in Chrome, the time from the end of the script to the first picture went from about 0.85 s to 0.5 s. The first
trip into my room went from compiling 112 shaders in one frame (1.5 s with the picture stopped) to compiling one.

### Every frame

`frame()` does this, in order:

1. Clamps `dt` to 50 ms and sets `timeU`, the clock all shaders see.
2. Moves the year and the day: either drift, or ease `S` toward `sTarget` and `TOD` toward `todTarget`. Then it ages the cactus,
   sets St. Gertrude's clock hands, and recomputes the button times for the date (`rigaTimes`).
3. Computes `sp = SP(S)`, then calls `updateSeasonal(sp)` (which does nothing unless `S` has moved), `updateEnv(sp)` (sun, sky,
   fog, lights and the shared uniforms), `updateSeasonHUD()` and `updateCandles(t)`.
4. Moves the camera for the current mode (see [The player](#the-player)).
5. Keeps the sky dome and stars centred on the camera, and shows the room only when the camera is in it or close by. Then
   `hkView()`, and `ZENIT.update(dt)`: the finder's narrower view as the camera comes up or down, the dials, the ground glass's
   blur and brightness (`glass`), and the rolls at the lab.
6. Runs the tree shake; spawns falling leaves, chestnuts and petals; updates the particle systems; runs the per-frame LOD (sets
   `lodU.eye` and calls each `lod()`); advances chess playback, the bike, falling petals and chimney smoke.
7. Runs the weather (`updateWeather`), picks random weather while drifting, and moves the snowfall around the camera.
8. Updates the fireflies, the falling and fallen leaves, chestnut gathering, birds, the cat, Hanukkah's things (`hkUpdate`), the New Year trees (`xmasAt`),
   snowmen, the window sashes, and the lit window as seen from outside.
9. Updates the fire and its sparks.
10. Calls `syncCtx()` for the context buttons, applies any debug overrides, and sets the leaf-glow uniforms.
11. Calls `ZENIT.capture()`, which draws a picture taken this frame and reads it back (see
    [Taking a picture](#taking-a-picture)), or else, with the camera up, takes the finder's last measure of the middle's
    distance and starts the next one when it is due (see [The focusing ring and the ground glass](#the-focusing-ring-and-the-ground-glass)); returns here if the album is open, since nothing behind it shows. Then calls
    `CHESS.reflect()`, which renders the pieces into a small render target for the board's lacquer, and
    `HK.refl.draw()`, which renders the cat, the cactus, the latkes and the conkers for my window's glass at Hanukkah, and
    `MIRROR.step(dt)`, which draws a part of the street for its windows when one is due, then
    `renderer.render(scene, camera)` (but not until the first frame's shaders are ready; see [The first frame](#the-first-frame)).
12. Calls `warmShaders()`, which compiles the next shader ahead of time (see [Shaders compiled ahead](#shaders-compiled-ahead)).

## The state that drives everything

### The year: `S`

`S` is a float in [0, 4). 0 is the middle of December, each whole unit is a season (winter, spring, summer, autumn), and a month
is a third of a unit. The season buttons go to `SEASON_MID`.

Nothing decides what is in bloom by comparing `S` with a date. Instead, `SP(S)` returns a profile of named weights in [0, 1]:
`snow`, `leaf`, `blossom`, `snowfall`, `birds`, `veg`, `flowers`, `sunfl`, `lilac`, `fireflies`, `petals`, `husk`, `litter`,
`nutfall` and `leaffall`. Each is a smooth trapezoid built by `bump(s, a, b, c, d)`. Colours that change through the year
interpolate keyframes with `cyc(S, keys)` (`groundKeys`, `shrubKeys`, …). Systems with timings of their own, such as a bush's
leafing and turning or one flower's season, call `bump()` with their own breakpoints.

### The day: `TOD`

`TOD` is a float in [0, 1): the time on a Rīga clock in 1984. That is Moscow time, with summer time from 1 April to 30
September. `rigaSun(S, hour)` gives the true sun direction at 56.95° N for that date and hour, and `rigaTimes` sets the
Dawn / Day / Dusk / Night buttons from that day's sunrise and sunset, so Dusk falls at a different hour in December than in June.
The moon's direction is derived from the sun's. `env` holds `e` (the sine of the sun's elevation), `day` and `night` (each 0–1).

### The weather

`weather` is the chosen name: `fair`, `cloudy` or `rain`. `WEATHERS` holds each one's targets, and `W` holds the eased actual
state: `cloud` and `rain`; `wet`, the ground, which dries slowly; `leafWet`, which dries faster; and `drip`. `updateWeather` eases
these and moves the clouds, rain and puddles. In deep winter the rain button brings heavy wet snow.

### Drift

The Drift button advances `S` by one season every 150 s (a year in ten minutes) and `TOD` by one day every 240 s, and picks new weather
every 45–100 s.

While Hanukkah's candles burn (see *Actors*), `hkHold` keeps the drift from carrying `S` past December's last moment until the
morning has put them out, and a few seconds more: a month drifts by in 50 s and a night takes three minutes, so otherwise
January would always come first.

```mermaid
flowchart TD
    IN["keys, buttons, drift"] --> S["S (year)"] & TOD["TOD (day)"] & WX["weather"]
    S --> SP["SP(S): named seasonal weights"]
    S & TOD --> SUN["rigaSun: sun and moon directions"]
    WX --> W["W: cloud, rain, wet, leafWet (eased)"]
    SP --> US["updateSeasonal (only when S moves)"] --> INST["instance matrices and colours: leaves, blossom, bushes, flowers"]
    SP & SUN & W --> UE["updateEnv (every frame)"]
    UE --> LIGHTS["sun, hemisphere, fog, sky, exposure, lamps"]
    UE --> UNI["shared uniforms: snowU, wetU, roofWetU, LAMP.k, WINLIT, liftU …"] --> MATS["every hooked material"]
```

## Rendering

### Renderer, camera, sky

- `WebGLRenderer` with antialiasing, ACES filmic tone mapping and PCF soft shadows. The pixel ratio is capped at 2, or 1.5 on
  touch screens.
- One `PerspectiveCamera`: 62°, near 0.1, far 2500, Euler order `YXZ`. The player's view is `cam.yaw` / `cam.pitch`. At the desk
  the camera instead orbits a target (`desk.views[…]`), except while the Zenit is up: then it stays where it is and turns by
  `desk.look`. Through the Zenit's finder the field of view narrows to the lens's (see [Carrying it](#carrying-it)).
- `FogExp2`, its colour and density following the sky, snow, night and rain.
- The sky is an 1800 m sphere with a gradient shader (horizon to zenith by the sun's elevation, a sun disc and glow, the moon)
  that follows the camera, plus two `Points` star fields.

### Sun, moon and two shadow maps

One `DirectionalLight`, `sun`, is the sun by day and the moon by night. Its 2048² shadow map covers 96 m around a point 18 m
ahead of the camera (pulled toward the tree when you are near it). The map moves only in whole texels, so shadows don't shimmer
as you walk.

A second directional light, `sunFar`, has zero intensity and exists only for its shadow map: 4096² (2048² on phones) over 520 m,
re-rendered only when its snapped centre or the sun moves (`shadow.autoUpdate = false`). The two maps are blended by a patch to
`THREE.ShaderChunk.lights_fragment_begin`, applied at start-up. With two shadowed directional lights, light 0 uses the near map,
falls back to the far map over the near map's outer tenth, and light 1 adds nothing. The patch matches the chunk's exact text in
Three 0.160. If the text ever differs, the console warns `far shadows: the lights chunk has changed` and the far map goes unused.

The entrance lamp is a real `PointLight` whose shadow is re-rendered at most once a second.

### Material hooks

Most of the look comes from small GLSL patches injected into Three's standard materials through `onBeforeCompile`. They are
written as decorators that take a material and return it, for example
`wetRoof(snowify(new THREE.MeshStandardMaterial({ … })))`.

There are two kinds:

- **Base hooks** assign `onBeforeCompile` outright, replacing whatever was there: `snowify`, `swayify`, `bendify`. Apply them
  first (innermost).
- **Chained hooks** wrap the existing hook and extend `customProgramCacheKey`. `shaderChain(mat, key, fn)` is the general helper;
  `leafGlow`, `leafWet` and `lodify` chain by hand in the same way.

| Hook | What it does |
|------|--------------|
| `snowify(mat, k)` | whitens faces that point up, by `snowU`; declares `vSnowN` |
| `swayify(mat, amp, flut)` | sways instanced foliage in the wind (`windU`, `timeU`), optionally with leaf flutter; adds `liftU` |
| `bendify(mat, amp, lift)` | bends each plant from its base (`aBase` instance attribute, set by `bendBases`) |
| `roofWear(mat)` | tin sheets, standing seams, rust and grime laid out in world space, so no two roofs match |
| `wetRoof(mat, k, flatPud)` | wet darkening, gloss, sky sheen, raindrop rings, puddles on flat roofs (needs `snowify`'s `vSnowN`) |
| `leafGlow(mat)` | light through leaves when the sun is behind them (`leafU`) |
| `leafReal(mat, {gloss, under, age, vary, scale})` | each leaf its own green, mottled, browning with age (`leafU.age`), paler and duller underneath, a sheen of sky on top |
| `petalGlow`, `flowerify` | the same as `leafGlow`, gentler, for petals; flowers opening toward their centres, and darker down in their hearts (`aDk`, worked out in `flGeo`) |
| `leafWet(mat, drops, onGround)` | wet leaves: darker, glossy, with beads of water near the eye (`wetU`) |
| `earthy(mat, damp)` | drier and damper patches of earth by the place in the world, so its tile doesn't show; dark when wet (`wetU.ground`) |
| `lodify(mat, near)` | collapses instances nearer or farther than `lodU.d` from `lodU.eye` |
| `leafCover(mat)` | discards plant fragments that would poke up through a fallen leaf (`LEAFCOV`) |
| `lampLit(mat)` | street-lamp light, computed in the shader (below) |
| `winLit(mat, lod0, seedCol)` | lights windows one at a time by the hour (below) |
| `keepAlpha(mat)` | keeps thin alpha-tested bars (railings) from vanishing at distance |

Rules for hooks:

- They patch Three's shaders by string-replacing chunk includes such as `#include <color_fragment>`,
  `#include <emissivemap_fragment>`, `#include <roughnessmap_fragment>`, `#include <project_vertex>` and
  `#include <worldpos_vertex>`. All of these are Three 0.160's. Upgrading Three means checking each one.
- Any value baked into the GLSL text must be part of the cache key. Otherwise Three reuses a program compiled for a different
  variant. The existing hooks follow this (`'wetRoof' + k + …`, `'winLit' + lod0 + seedCol`).
- Uniform values are shared objects: `snowU`, `timeU`, `windU`, `liftU`, `wetU`, `roofWetU`, `roofRainU`, `leafU`, `lodU`,
  `LAMP.k`, `WINLIT`, `LEAFCOV.lit`. Every material holds a reference to the same object, so `updateEnv` or `frame` sets each value
  once and every material sees it.

### Light without lights

There are hundreds of street lamps and thousands of windows, far too many for Three's lights.

- **Street lamps.** There is one over every crossing and one halfway along every block. `lampLit(mat)` adds a loop to the fragment
  shader: from the fragment's world position it finds the nearest lamps on three lattices `CELL` apart (2×2 cells on each),
  skips the places that have no lamps (our yard, the church square, the synagogue's sides, past `CITY`), and adds every lamp within 32 m as a
  direct light. Which lamps are dead (one in 29) and which flicker (one in 31) is the same hash in GLSL (`LAMP_GLSL`) and in
  JavaScript (`LAMP.dead`, used for the lamp heads' glow). If you change one, change both. The `[` / `]` debug panel scales
  `LAMP.b`.
- **Windows.** Each window that can light gets a turn, a rank from 0 to 1, written into the alpha channel of its material's
  emissive texture (`rankAlpha`). `WINLIT.value` is the share of windows lit at this hour: `winShare` estimates who is home and
  awake, times how dark it is. `winLit(mat)` lights a window once the share passes its rank. At a distance, where mip levels blur
  the windows together, it fades to the average.
- **Inside the synagogue.** No Three lights there either. Every material of the inside goes through `synLit`, which replaces the
  indirect light before `lights_fragment_end`: the day come in (`SL.day`, from the sky's colour, a little less under the galleries
  and low down), five soft point lamps (`SL.P`: the ring over the bimah, the two chandeliers, the ner tamid and the ark's lamps,
  the vestibule's), and four rows of sconces along the walls worked out as line lights (`SL.S`, `SL.SP`), all in `SL.lampC`, which
  `SYN.tick` sets from how far the lamps are lit (`SYN.lit`). The image-based light of the yard is zeroed. The sun still comes in
  through the windows by the shadow maps. The glass, seen from inside, glows with the sky and the sun behind it (`synGlassIn`).
  From outside, its windows glow in the evening, and while its doors stand open (`SYN.litOut`).

### Procedural textures

`tex(w, h, draw, opts)` makes a canvas, lets `draw(g, w, h)` paint it with the 2D canvas API, shrinks it on phones if it is over
2048 px, and wraps it in a repeating sRGB `CanvasTexture`. The painters shared across the file are `speckle`, `blot`, `stains`
(layered value noise drawn at quarter resolution, used for damp, soot, rust and moss) and `reflect` (what a window pane mirrors).
The town's houses share two 4096×3072 sheets of facade designs, `AN` (the plaster ones, the brick ones), plus masks for glass, storey and tint.

What is looked at from a hand's breadth is painted with `hiTex(w, h, k, draw)`: the same drawing at `k` times the size (the notebook
and the Post machine book four times, the map on the wall four times, 4096×2400), filtered at 16× anisotropy.

Because `freeCanvases` discards the canvases after the first frame, textures are painted once, at load, and never redrawn.
Whatever changes at runtime changes through uniforms, instance attributes or a `DataTexture` (`LEAFCOV`).

### Geometry, instancing and LOD

- Buildings and street furniture are built as raw vertex lists, `{ p, n, uv, c, i }` arrays filled by helpers such as `cface` and
  `chimneyInto`, and turned into a few large `BufferGeometry` meshes. `mergeGeometries` joins parts. `spent(...)` empties the
  source arrays once a geometry is made, so they aren't kept twice. The town further out's meshes also let go of their attribute
  arrays once they are on the GPU (`onUpload`, after their bounds are worked out): nothing reads them again, and the page reloads
  if the context is lost.
- Anything numerous is an `InstancedMesh`: the chestnut's leaves and blossom, every bush's shoots, flowers, fruit, falling leaves,
  chimney smoke. Seasons change these by rewriting instance matrices (scale 0 hides one) and instance colours. An instanced mesh whose
  instances all start at scale 0 (the cactus's new segments, buds and flowers) has `frustumCulled = false`: three.js bounds it by its
  instances as they first are, a point, and would hide it whenever that point leaves the frame.
- LOD has two halves. In the shader, `lodify` draws an instance only on one side of `lodU.d` (12 m) from `lodU.eye`, so a plant can
  have a detailed near mesh and a cheap far mesh drawn from the same instance list. On the CPU, systems split into spatial blocks
  expose `lod()`, called every frame, which hides the near meshes of blocks out of range. Many fine details (roof seams, raindrop
  rings, beads on leaves) also fade with distance inside their shaders.

### What lies on the ground

The town's ground is laid in thin layers: the ground at 0, the roads 1.2 cm over it, the church's ring and its paving 1.6 and 2 cm, the
zebras and the puddles 2 cm, the pavements 14 cm, the kerbs' tops 15. With the camera's near plane at 0.1 m, the depth buffer tells 1.5 mm
apart at 50 m, 6 mm at 100 m and 2.4 cm at 200 m, so far off and from above a centimetre is not enough. Two rules keep them from
flickering:

- **No layer lies under another it doesn't have to.** The pavement stops where the kerb's top begins.
- **A layer over another is pulled to the eye by a fixed few steps of depth** (`polygonOffsetUnits`, `polygonOffsetFactor` 0): the roads 2
  over the ground, the church's ring 4, its paving 5, the zebras 6, the puddles 8. A fixed step is the same few steps of the depth buffer
  at any distance, so the order holds far off and from above, and near it lifts a layer by a fraction of a millimetre. An offset by the
  slope (`polygonOffsetFactor`) is not used in the town: seen low along the ground it pulled the pavement in front of the kerb's top, and
  the church's ring up through the pavements its ends run under. (The yard's decals, `flatMat`, keep a quarter of one.)

### Particles and falling things

`class Fall` is a ring-buffer `Points` system with gravity, sway and wind. Its instances are `petals` (blossom), `snowPuff` (snow
shaken off the tree) and `sparks` (the fire). Snowfall and fireflies are their own `Points` fields around the camera.

Falling leaves are instanced meshes: `fallAir` while in the air, `fallDown` once landed. A leaf comes to rest on whatever is under
it (`layFallen`) and stamps itself into `LEAFCOV`, a float `DataTexture` covering 30 m around the tree. `leafCover` reads it so
grass and dandelions don't poke through.

### The lawn and the dandelions

The yard, the lane's verges, the gardens and the gateway to Stabu are real blades of grass (`LAWN`), instanced and placed in the
vertex shader. `LAWNMAP`, painted once at load, says where they grow (r, how thick; g, how high; b, how pale and dry): nothing on
paths, ruts, soil or inside a wall, short along trodden edges, long at the foot of walls and where the wild tufts are. `lawnAt`
reads it. The ground's own texture is a turf in the same colours (`lawnturf`, on `groundMat`), so it goes on where blades are few.

Nothing switches as you walk. Each blade has a rank (`aB.z`), and the further off, the fewer ranks stand (`lawnRho`): a blade
whose turn it is to go sinks into the turf by degrees, and those left widen. The 3 m cells only pick a buffer with enough ranks in
it. (An earlier version changed whole cells from one fineness to another, and the grass jumped.) Desktops draw it to 75 m, tablets
to 45, phones to 26. The lots round the workshops have the same blades, from `LOTMAP` (see "The wooden house on Stabu, and the back doors").

The dandelions are each a flower, a bud, a clock or a bald head by the season, shut at night, their leaves in a rosette: a plain
set for far off and two finer ones near (`DAND_R`), all from `DANDS`, where they always stood.

### Earth

`earthMaps(trod)` piles up clods into one height map and takes both the colour and the normal map from it: dug earth for the beds
(`SOIL.mat`), trampled earth for the ring round the chestnut (`SOIL.trod`). `earthBump` roughens the beds' meshes a little, but what is
planted, and the cat, stand by the smooth shape (`hy`, `bedY`). Loose clods, small stones and twigs are instanced (`crumbs`,
`bedCrumbs`), drawn only near and never under snow (`earthLod`). The earth banked up at the foot of the trunk follows the line where the
trunk and its roots cross the ground; `layerTop` doesn't count it, as it lies only within 40 cm of the wood.

The lane and the lots' dirt roads are `earthMaps('lane')` with `rutted`: two pale wheel ruts, the middle and the sides darker. The lane's
mesh is flat, as `layerTop`, the puddles and the fallen leaves reckon; only its normals have the ruts in them. `LANE_RAG(side, z)` says
where its earth ends on either side. Both the dirt's edge (`LANE_EDGE`) and the grass (`LAWNMAP`) follow it: change one and the other
must follow, or the grass starts in a straight line beside a ragged road. The border is frayed in the shader, near only. The old
`dirtTex` is still painted, though not shown, because it draws from `rng()`.

### The wooden house on Stabu, and the back doors

Its walls are pictures; its two entrances, base, corner boards and drainpipes are modelled. `STOOP` (the street door) and `STOOPB` (the
back one) hold each door's place and steps, and `entrance` builds both. Everything reads them: the openings cut in the walls (`holed`),
`stoopY` (so `surf`, for you and the cat), `LAWNMAP`, the gaps in the base; the bike keeps off the street steps. A fanlight is a piece of
the wall's own picture set back with the door, so it reflects and lights as the windows do. The steps are plastered with the base's own
materials (`baseM`), so a change to the base changes them too.

The lots' houses have their doors from `lotDoor`: the door's bay is drawn in pieces round an opening (`around`), the door set back in it,
all of them one mesh. They draw from their own numbers, never from `br()`. The wooden houses' windows (`lotWin`: the glass is the picture's,
set back; frames, casings and sills modelled) and bases (`plinth`, of the red house's `baseM`) are in the same way. The brick houses'
windows and the rows of garages, doors and all, are still pictures.

The lots' grass is the yard's blades on a map of its own, `LOTMAP` over `LOTBOX`, coarser than `LAWNMAP`, drawn as far as `LOT_R` and not at
all while you are down in the yard, where the workshops hide it. `LOTS` hands it the houses' footprints, the doorsteps and the zones.


### What the cat carries

`cat.mouse` and `cat.bird` hang from the bite, between the teeth, in the frame of the head (`mouthAt`); the jaw opens as far as each
is thick (`.jaw`). The mouse is modelled there, with the cat's own kind of fur. The bird is the yard's sparrow (`birdMesh`), a cock or a
hen as it was caught (`cat.bird.kind`), its shader changed so that one wing hangs open. `catPrey` swings them as the cat goes. While
`catHolds()`, the cat doesn't wash, yawn, meow, doze or hunt.

## The world

### Coordinates

Units are metres. x is east, y is up, z is south, so north is −z.

| Constant | Value | What it is |
|----------|-------|------------|
| `TREE` | (12, 0, −137) | the chestnut |
| `BZ` | −150 | the apartment building's front face |
| `HOME` | (5.4, 8.95, −150) | my window, third floor, centre right |
| `ROAD_X` | −8.4 | the lane, running north from Stabu iela to the courtyard |
| `STABU_FRONT`, `STABU_FAR` | −45, −30 | the Stabu house fronts on our side and across the street |
| `GATE_X0`, `GATE_X1` | −11.1, −4.7 | the gateway through the Stabu houses, the only way between the yard and the town |

The town is a grid of blocks, `BLOCK = 44` m square on a `CELL = 59` m pitch, with 15 m streets between the house fronts.
`bx0(gx)` and `bz0(gz)` give a block's lowest x and z. Our home block is 3×3 cells with no streets through it (`homeCell`,
`inHome`). `blockOn(gx, gz)` says which cells have houses, out to about 440 m. St. Gertrude's (`CHURCH_SQ`) and the synagogue
(`SYN`) take over cells of their own, and the cobbled street behind ours is 5 m wider (`WIDE`). `TOWN` is what can be walked and
ridden: the streets of the five blocks every way from ours. Past `blockOn`'s blocks is the town further out: `blockOut(gx, gz)` is
every other cell of `OUT`, five blocks on past the furthest of them every way (a rectangle, `gx` −12 to 12, `gz` −14 to 12), out to
`CITY`, the far side of the streets round it (about 750 m east and west, 870 m north, 740 m south). It is only to be seen, down the
streets from the edge of `TOWN` (59 m off at the nearest) and over the roofs: `onStreet`, the bike and the cat stop at `TOWN` as
before. All of these live in *world layout*, and the later sections read them, so change them there.

### The seeded world

All of the world's randomness comes from `rng()` (and `rnd`, `pick`), a single global stream seeded with 1984 and drawn in
source order while the world is built. Adding or removing a single draw moves every house, flower and cloud built after it. The
code guards against this in two ways, and new code should too:

- Self-contained systems use their own generator, `mkRng(seed)` (there are over a hundred), or their own hash (`stainNoise`, "so
  the world's sequence is untouched").
- Where a section's number of draws had to change, it saves `seed`, does its work, and restores or fast-forwards it. The town
  does both: the near blocks draw from the world's stream, which is then advanced by exactly the count it had before the blocks
  were resized (`seed = sv + Math.imul(11561, 0x6D2B79F5)`), and the far blocks use a seed of their own (19841117).
- The town further out is laid after the rest of each of its kinds, so that nothing of the town as it was moves: its houses from a
  seed of their own (19841119), after every other house; its streets, pavements, zebras and lamps after the town's, from the same
  generators where those left off (its streets' setts from `mkRng(19840912)`); its chimneys' smoke after every other chimney's.
  The lamps are placed by one function, `place(gx, gz, K, add)`, run first over the town as it was, then over the town further
  out, which adds only the lamps that were not there and, on the crossings round the town as it was, the wires to its new corners.
- The back lots' houses come from their own stream (`mkRng(19840611)`), drawn house by house. The green house with two dormers
  behind ours (`greenHouse`, in place of a grey wooden one) takes the sixteen numbers the grey house took and builds itself from
  `mkRng(19841208)`, its cells in the lots' picture painted from `mkRng(19841209)`. It keeps the grey house's footprint, its eaves'
  length and its chimney's place in `CHIMNEYS`, so the grass and the lilacs round it, the other houses' icicles and the other
  chimneys' smoke are as they were.
- The green house's parts are knobs (`GH`), read once, where the house is built, from the `?gh=` pairs of `debug-greenhouse.html`
  at the root: where it stands, the walls' height, the door's place, the plinth, the windows' top with the door's top in line
  with it, the roof, the dormers, the paints and the chimney. The atlas cell each face is drawn in is scaled to fill the wall at
  whatever its height, and the boards are spaced 15 cm apart in the world on every face, so the walls run unbroken from the
  plinth to the eaves at any of them. The page tunes them and reloads the game in the frame beside them, its camera held on the
  house through the debug harness's `?s`, `?tod` and `?cam`; the defaults are as tweaked in it.

New building code should take its own `mkRng`. Calls to `rng()` from runtime code (picking a caption, spawning a leaf) don't
matter, because by then the world is built.

### How the big systems are organised

- **The tree.** A recursive `grow()` lays down branch segments and collects `tree.tips`. The tips seed `LEAVES`, `CANDLES`
  (blossom) and `HUSKS`. Once the twigs are laid, `onShoots` moves each candle and husk to the end of the nearest free leafy shoot
  (`tree.shoots`), so none hangs in the air. `LITTER` is the leaf carpet. `PERCH` lists the places you can climb to, some with a path along the branch.
- **Bushes and fruit trees.** These are `LEAFY`: lilac, hazel, elder, mock orange, currant, gooseberry, apple, pear, plum and
  the rowan, their blossom and berries, and the beds' crops (`VEG`). They come from a few shared factories, and each instance
  exposes `update(S)` and `lod()`.
- **Wood and twigs.** `limbTubes(segs)` makes a tree's straight pieces into smooth limbs with collars and a root flare; `BARKS` paints
  the linden's, the rowan's and the fruit trees' bark (use `fruitBark()`, painted once). `twigsFor(segs, nodes)` joins every leafy
  shoot to the wood by instanced twigs, with the year's shoots and the winter buds; `twigsLod()` shows only those near. `leafShade`
  says how much sky each leaf sees through the others. The chestnut's own limbs keep their old geometry, as the cat's ways go by it.
- **Leaves and petals, painted.** `paintBlade` with `veinNet` paints a leaf. A cut-out's texture should be made with `{ bleed: true }`, which
  carries its colours out under the clear part, so no dark rim shows. The flowers' atlas `FLA` is laid out in cells of 128, but painted
  three times as large (`FLAK`; twice on phones). `corymb` makes the rowan's and the elder's heads flower by flower, near to.
- **Flowers.** `FLORA`, `BORDER` (peonies and dahlias), `TOMATO`, `GLAD`, `PANSY`, `MARIGOLD` and the bulbs, each with its own
  `update(S)`.
- **The town.** `AN` is the facade sheet, and `buildBlock(gx, gz)` puts each block together (`townBlock` for houses, `ghostBlock`
  for the cells given to the landmarks). `EAVES` keeps every house's box and roof. It is used for picking the tall house and for
  walking on its roof. The town further out's houses are built after the town's meshes are made, into meshes of their own (of the
  same materials, `TM`), one set for each square of 5×5 blocks, so that what is out of sight, or out of the near shadow map's
  reach, is not drawn (as one mesh, all of it went into the near shadow map every frame). Their chimneys are plain stacks
  (`chimneyInto(…, 'box')`: the courses a pixel or less so far off), they are left out of `EAVES` and `BIC` (no icicles, nothing to
  stand on), and only their chimneys within 150 m of `TOWN`, which can be among the nearest 150, are given to the smoke (`OUTCHIM`).
- **The town in relief** (`KITS`). While `AN` is painted, every part laid down with `part()` is also noted, its outline, kind and
  relief, in `AN.recs`; masks, lions, garlands and wreaths are noted by name (`sculpt`). `KITS` makes each column of the sheet into
  a bay 3.6 m wide from its notes: the wall with its openings cut in it, glass 20 cm back behind raised glazing bars, surrounds,
  sills and pilasters raised, belts and cornices moulded, the sculptures modelled (`SCULPT`). It keeps the sheet's UVs, so its
  paint, night windows, damp and snow are the picture's. `building` and `cornerTower` note where each bay stands (`addBay`, in `BAYS`).
  `KITS.lod()`, once a frame, fills instanced meshes with the bays round the eye: whole within `R1` (55 m), plainer to `R2` (140 m), each going
  back only a little further out than it came. How far each has gone over is in a small texture, `BAYEYE.st`, by its number in `BAYS`; the flat
  faces carry that number (`aBay`) and are dropped in the vertex shader (`bayHide`) once their bay stands. A bay changing over fades in
  `FADE` seconds (0.6), the two sharing the pixels by a dither, in meshes of their own (`bayFade`, `BAYEYE.fades`), so that only what is fading
  pays for the `discard`; after a jump of over 25 m there is no fading. Kinds of bay are made when first in reach, 5 ms a frame; until then the
  flat one stands. The rooms and curtains behind the glass are one shader's at every distance: the modelled panes know where in their window
  each point is, the picture's look it up in `paneMap`.
  The balconies are kits too, but made from nothing in the picture (`balc(what, type, v)`, sizes in `BAL`): `bal` the stone (slab,
  consoles, balustrade), `rail` the wrought iron in three patterns, `box` the flower boxes and `flor` the flowers, which are out only while
  `BLOOMS()` says so (April to September or so). Their stone takes the house's own trim colour (`T.trim`), or on
  the yellow brick houses, whose sills are brick, a sandstone near the brick. Only within `R1`; further off stand the plain ones `balcony` and `farBalcony` make, hidden by `bayHide` near by.
  A part drawn sunk (negative relief) is taken for an opening, unless it runs right across the bay: then it is a course in the wall, and what
  lies between two of them is raised.
  Courses and single stones are cut round whatever stands in the wall (`fit`): an opening with all that frames it (`FR`) is one shape, and the
  stones stop at its line, so an arch keeps all its stones. The courses run a hair past the bay's edges, so no seam shows from bay to bay.
  Where a wall ends at a street corner or a tower's edge, all that stands out from it is mitred to meet the next side's (`mitre`; how far is
  in the piece's key, after `body` or the tower's strip).
  A bay window takes the wall's bands round with it in one piece (`ROUND`); on a brick house its brickwork is the picture's own, moved over by whole
  bricks where the picture has a window (`bricked`). The brick patterns are a bay wide, fourteen bricks, so the
  bond runs on from bay to bay. The uv run to the bay's very edge for it, and the shader keeps each bay to its own column (`anUv`); a ground floor's
  cell stands on the same course as its house (a multiple of six pixels, its pattern shifted to match).
  Glazed tiles (`tiles()`) are noted a whole field at a time and built tile by tile (`tiled`); their glaze, embossing and reflections are in
  `facadeMat`'s shader, told by `vKit.y` 0.7 (`aKit` is kept as bytes: only 0 to 1 gets through).
  `cornerTower` stands clear of the corner house's cornice and as high as its roof needs; its sides against the roof have no windows.
  So a new ornament drawn with `part()` or `sculpt()` in a column is in relief without more work. Nothing is modelled for the
  blind walls, or past `TOWN`'s outskirts. The flat walls still cast the houses' shadows.
  A ground floor can be swapped: `pieces()` draws more of them (a gateway, a second kind of doorway, a shop design's plain ground floor)
  in cells of their own, and a bay is then made in two (`gnd`, `up`), cut at `splitAt(D)`. `building` chooses them bay by bay (`GF`), with a random
  stream of its own (`vary`), so the world's stays where it was. No two neighbours get the same way in, nor two houses within 110 m the women (`ENTRIES`). A gateway is one car wide, with setts, guard stones and a dropped kerb before it (`apron`).
  `frontBay` sets out a bay of a front, and of a corner house's side front, which has letters of its own (an axis, plain bays, a shop at the corner).
  Things that are no part of a picture are `PROPS`, made by `props(kind, v)`, only within `R1`: shop windows' goods (`shop`, `pane`) and hanging signs, stained
  glass, awnings, the sphinxes, and the yard side's doors, wooden balconies and washing (fourteen lines of it; each house gets
  the one whose like is furthest off: `LINES`). The yard side has a staircase behind the front door:
  its windows are the picture's, half a storey up, in strips (`tower` pieces).
  A bay whose house stands between it and the eye is left flat (`hid`, in `lod`).
- **The doors** (`doorKit(v, L)`): where a doorway, a shop door, a gateway or folding shop doors are painted, `leafAt` notes their place (`REC.leaf`), and
  within `DOOR_R` (34 m) carved ones stand there: families `door:<style>:<sheet>:<column>`, eight styles for the houses (the four showpieces have their
  own), four for shops, gateways and shut shops (a house's gateway in the wood and the metal of its door), and plank doors in the yards. The timber is one of `TIMBER`, the fittings brass in the even
  styles, iron in the odd. Their uv holds no picture: x says what a face is of (0 wood, 1 wood lying across, 2 brass, 3 iron, 4 stained glass, 5 plain) for
  `mats.door`, which draws the grain. The stained glass (`leaded`) is panes in lead, by day lit from the sky, in the evening by a lamp within (`WINLIT`);
  a flower's petals lie side by side, and what lies over other panes lies `UP_` higher, clear of their leads: nearer, the leads come through it and flicker.
  No two panes may lie in one plane where they overlap: they flicker (`rose` sets its petals side by side, `petal` lifts each a hair over the last).
  Further off the painted doors are seen. What a door has in it goes by the house's design (`glazeOf`, kept as `REC.leaf.glz`), so the painted door and
  the carved one agree: stained glass (the showpieces, the `stain` doorway, about a quarter of the doors in all), plain thick glass with a ground edge, some
  behind an iron grille, or no glass at all, only carved wood, under a light in wooden bars. The yellow brick houses (`YB`) have two plain styles of
  their own (8 panels, 9 boards), never stained glass, and a plain low arch for their other doorway.
- **The windows' glass**: what a pane gives back is worked out in the shader (`GLASS`, its uniforms `GLASSU`, set with the sky's), not drawn: the sky of the hour with
  its clouds and sun, and against it the houses that do stand over the way (`glassSees`: in the sun or in our side's shadow, their windows lit by `WINLIT`, the
  gaps at the crossings where they are), or over a yard, a garden or a square a line of trees and roofs (`glassYard`). Which bay of which house is opposite it
  looks up in a table, a float texture, `REFL`, that `frontBay` fills as the town is built: where the bay begins and ends, its columns in the sheets, its colour,
  its height, its mansard or gable; the front itself it reads from the houses' own two sheets, so a new design is in the glass by itself. It is their picture,
  flat: their balconies and bay windows as painted there, no traffic, no churches. Close by, `MIRROR` puts the real thing over it (next). How much, `glassFr` says: little from in front,
  nearly all from along the street. Each casement stands a hair out of true. Used by `facadeMat` (with the room behind the curtains worked out too), the shops'
  panes, the doors' plain glass, and, through `paneGlass`, by the walls that are pictures: our house, the wooden houses, the back yards; there the glass is
  where the emissive picture has light. `paneGlass(mat, true)` is for the walls round our yard and the lots: see `glassHome`, below. `?oldtown`'s facades have none of it.
- **The street in its windows, in relief** (`MIRROR`): when I stand or walk in a street, a picture is taken of its other side, carved doors, balconies, signs and
  road, from where my eye would be behind the glass, and `glassSees` reads that where it has it, `glassFlat` elsewhere. The panes along one side lie nearly in one
  plane, so one picture serves them all. It is kept, and taken again when I have gone half a metre or so, or the light has changed, or houses have come up in
  relief; drawn in parts, one to a frame (`PART` triangles, on layer 9), since all of it at once would treble the frame's time, and faded in over the one before
  (`shots`, `uGV0`, `uGV1`). After a jump or a film's cut it is taken whole, at once. It is drawn as the screen is, so that nothing is compiled anew, and its
  tone mapping undone after. Groups that stand somewhere else than the origin, and meshes never culled (the greenery), are left out: no people, cars, cat or grass
  in it. Not on touch screens, in `?oldtown`, or on the bicycle at speed; `?nomirror` turns it off.
- **The yards in their windows** (`glassHome`): our house and the wooden and brick houses in the lots give back what stands before them. Near a wall it is a
  picture taken as the streets' are, by the same `MIRROR`, for the wall I look at (`YPANES` lists them); here the chestnut, the bushes and the garages are in it, but not
  the grass, the flowers, the birds or the cat (`skip`). At any distance there are pictures taken all round from four places (`uGEp`: our yard, behind our house, a lot
  either side), four faces each in one texture (`uGE`), looked up where the ray meets a ball round the place, the live sky where nothing stands. They are taken a face at
  a time when nothing else is due (`envStep`), and again as the light or the season changes. `far` is held under 2.5 m, since beyond that the picture is let go.
- **What stands by the doors**: the columns and the women stand at the sill's height on `SCULPT.pedestal`; the sphinxes, and the women's arms, hair and
  knotted drapery (`SCULPT.herm`), are made of `SCULPT.loft`s (rounds along a line, closed at both ends); the women's bodies are one sheet.
- **The wear of 1984**: the trim, the doorways' stucco, the window frames and the houses painted white are greyed and stained in `facadeMat`: `anGrey` by the
  house (T.trim does the same sum for the balconies' stone, so change both), `anStain` by the place (rain, soot under ledges, blotches, chips). From
  afar the picture's mask tells it what is trim; near by the parts themselves do (`M.kind`, in `vKit.z` where there is no pane). The doors' wear is in
  `mats.door`: the varnish worn grey low down and round the handles, scratches (`dScrF`), brass tarnished but where it is handled, iron rusting; each door
  its own (`vDoorI`). `?oldtown` has none of it.
- **A corner is one room**: a shop there goes round it (`cp` in `frontBay`: the side face all window, the door on the front only), and both faces sell
  the same (`s.of` in `SHOPS`). A house's way in is moved off its corner bay where there is another bay for it.
- **The showpieces** (`AN.sdesigns`, drawn by `scolumn`): four houses there is one each of, at Stabu 88 and 70, and at the two places in `show`
  in `building`, which finds them by their coordinates: move the streets, and those must move too. Their openwork attics are built in `building` (`D.show`).
- **What the shops sell** (`SHOPS`) is settled once every house stands, before the bays are set out: no two of a kind close together, those near our
  house settled among themselves first (a short annealing, with random numbers of its own), the rest one by one, outwards. A house built after that
  would not be in it.
- **The blind ends** (`BLIND`, after the houses): where a house stands clear of its neighbour's roof, an old painted advertisement (`AN.ads`),
  a flue, a small window or two.
- **Brick near by** is drawn again in `facadeMat`, brick by brick, where the tint mask says 8 (plain brickwork; 4 is brick in relief): from the bond
  in `brickPat`, fourteen to a bay and three pixels to a course. Change the pattern there, and the shader must change with it.
- **The numbers and the years** (`SIGNS`, after the houses). `building` notes each house's plate and year in `HOUSES`. The numbers run along
  each street, even on one side and odd on the other, the sides brought level at every block, and Stabu's shifted so that our house, in the
  yard, is 78: the gateway's place in the row counts as a house. The house beside it is 76, the wooden one 80; ours has its plate by its door. The plates are one mesh; the years' numerals are traced from a serif bold and instanced within 90 m of the eye. Over a door
  they stand on a tablet of their own. A shop's board in `building` goes over a shop's window, never over a door.
- What holds for every house, in `building`: each has one entrance bay (`E`), however narrow; a shop's plain bay has the shop's own
  door (`shopDoor`; `REC.step` gives it its steps). What stands on the eaves (the gable, the year on it) waits in `onRoof` until the
  roof's shape is known, as it stands further out over a mansard's steep foot. A bay window under a gable has a flat roof. Every
  mansard has dormers (`mDormer`), except in a corner bay, where a tower may stand. At a street corner the roof is hipped (`hipM`,
  `hipIn`), and the chimneys keep to the ridge.
- **The landmarks.** St. Gertrude's and the synagogue are each built from a plan in local (u, v) metres around their middles.
  The synagogue has two buildings in the code: the game's own, after three elevation drawings and a plan (`DRAWN`), and the one before
  it, kept behind `?oldsyn` (`?meshy` has its inside too). What follows first is the older one, much of which the newer one uses.
  The synagogue's u runs along it, +u to its front (the portals, facing east up the street), v across it; `SYN.cx`, `SYN.cz` is
  its middle. Its middle doors are real (`SYN.door`: two leaves on hinges, `SYN.door.g`), and it has an inside, built only when it
  is first wanted (`SYN.build`, about 190 ms, into its own group `SYN.G`: 86 meshes, some 510,000 vertices, 27 textures,
  their canvases freed as soon as it is built; with the ark, when it comes, 87, 980,000 and 30; with the old ark, 88, 590,000
  and 28). The constants are in `IN`: the floors (`FL`, the gallery's `GF`), the walls'
  inner faces (`UI`, `WI`), the colonnades' line (`CV`), the entrance gallery's front (`CU`), the vestibule's partition (`PU`), the
  stairs' halls (`SU`). It reads the outside rather than repeating it: the windows' openings in the walls are `HOLES` (pushed by
  `deepWin` and `sideWindow`), their stained glass is `PICS` (the same pictures, drawn on the inner side too), and the middle
  doorway is `DOORWAY`. Inside: a vestibule behind a partition with an arched doorway; the hall in three aisles, two storeys
  of greige marble Corinthian columns carrying the women's galleries (their fronts panelled in mahogany bay by bay between the columns, raised
  panels in a frame, each in a gilt bead, a Star of David carved in a ring in the middle of every bay; the bimah railing's rounded handrail on top, larger, no lattice over it,
  tiered benches behind) along both sides and across the front over the vestibule; the coffered ceiling with a cove (see below); the bimah
  railed in arcades in the middle, a lamp on a carved gilt obelisk at each corner, pews facing the ark from either side, carved and panelled; two chandeliers of gilt and crystal over them; gilt sconces of four candles on the piers between the side windows; and at the back, in an arched niche on a raised
  platform, the ark (see below), the ner tamid
  before it, a menorah (a gilt crown of seven candles) on the rail's post either side of its steps, the choir's stalls either side. Round the niche's arch, gold on blue,
  *Know before Whom you stand*, its letters spaced along it; the arch rises into the cornice, which is broken over it. Nothing is known of how it looked inside: the comment
  over `IN` names the synagogues it is pieced together from.

  The game's own (`DRAWN`: without `?oldsyn` or `?meshy`) has another inside, laid out after a plan of its two floors (`PLAN`, which is `DRAWN`; its measures in `PL`, and in
  DIMENSIONS.md, "The inside"): the ark in an apse with rounded corners through a great arch, its floor coming out into the hall down three steps, their corners quarter
  rounds about one middle; the rabbi's study and the archive either side of it, two rooms over them; the hall with four columns a side, five windows a side, an eight-sided bimah with steps up from
  either side (its corners' posts are bent as the rail bends, `RK.RAILS` carried round them; the carpet stops under the rail, at a round nose of the rail's wood); the vestibule in the front's middle bay, with a stair hall either side of it; and upstairs the women's galleries along
  both sides, their front's corners cut, and benches over the vestibule behind an arch of their own. The old hall's code stands beside
  it in `if (!PLAN)`; the columns, coffers, cornices, friezes, pews, railings and lamps are the same kit in other places. Its walls
  (`WLL`, a wall from a to b with the room on one side) find their own windows: the outside's block keeps each it makes in `SYN.wins`
  (its outline, its tracery), and whichever stand before a wall are cut through it, splayed, and glazed. So a window moved outside
  moves inside. The stairs are walked, up a stone flight round each stair hall's four sides: `SYN.floor` gives the highest floor within
  a step of one's feet (`body.feet`), and `SYN.inner` asks which floor one is on. There is no `SYN.stairs` here. The rooms' furniture
  and the open doors' leaves are in one's way by `PL.OB`. Outside, `SYN.foot` has what one may not walk into (the walls, every pier's base,
  the porches, the steps' cheeks, taken from the numbers they are built by) and the steps, for `synWalk` and `synStepY`; and `SYN.air` what
  the birds fly round or over (`synTop`; `birdOver` has them climb in time, `birdWall` stops them at it), the older building's too. The front doors are the drawn portal's own leaves (`SYN.front`), and while one is
  inside the outside is not drawn (`SYN.skin`; its roof's timbers come down through the hall's ceilings), but for the porch and its
  steps while the doors stand open (`SYN.porch`, those triangles of it alone). The lower side windows have the upper ones' stone tracery
  and leaded glass outside (the drawings have oak ones), the same stone inside, and stained glass there: a star over whole roundels, one to
  each stage between the bars; the menorah in the middle one either side, whose stone is one light outside as in; two rising suns in the
  doors' fanlights, their oak cusped as the stone is, and a star on diamonds in the doors' leaves,
  seen from inside too (the front doors' leaves glazed on both sides, `SYN.door.bk`; the stairs' doors on the hall's side alone). The star's
  medallion fills the dormers' round windows (`RS`). These are painted by `paintAtlas` (`DL`, `DM`, `DF`…, `LF`) to where each window's own bars and rounds are, which `tracery` returns
  (`SYN.glD`), so a window reshaped outside keeps its glass fitting; at night the street sees the windows' glass alight. The other windows'
  glass (`SYN.glD`'s with `q`, one picture for each kind of window) is pale diamonds, a rosette or a star in each stage between the bars, its
  border along the stone's cusps; the rounds have a petal in each of the stone's foils (`foilP`, by the numbers of `foils`: change one, change the other). The books are the study's
  and the archive's: sets in leather on the shelves (`SETS`, one instanced shape, its spine chosen by `aBk`), and on the tables volumes
  shut (`tome`) and open (`spread`), at the Talmud's first page and the first two Psalms.
  The stairs' railings, and those of the bimah's steps, are the bimah's own carried up a slope (`rake`): its rails swept along it, its
  colonnettes upright, its arches sheared to it, one shape for each slope (`RKA`); their posts are taller (`post`'s `dh`), so that a
  rail dies into the shaft, under the cap. The stair halls' ceilings are the galleries', at the same height, coffers, cornice and frieze;
  under the gallery's floor the hall's frieze and cornice run on along their outer walls. In the end of the second flight, under its
  landing, is the door to the cellar: it is shut, and there is no cellar behind it.

  The ark is a Meshy AI model of one, `models/ark-meshy.glb` (`ARKM`, after `IN`): carved and gilt, with its own stepped base,
  balustrades and parochet, its tablets painted with the Ten Commandments. It is fetched when the hall is built (`arkLoad`;
  with `?meshyark` or `?meshyark-hq` in the address, at load, for the trailer) and added to `SYN.G` when it comes
  (`SYN.arkMeshy`): from a local server about 0.8 s after the build, with one frame of some 130 ms as its pictures go to the
  GPU. It stands in the niche, its back 2 cm off the niche's, 7.9 m high to its own proportions (7.33 m broad, 3.3 cm clear of
  the niche's sides, its crest over the foot of the window above; `?meshyark=6.9` keeps it under the window's frame). Its wood,
  Meshy's bright red-orange, is the hall's mahogany (`arkMah`, a `shaderChain` step: wood told by the picture, red-orange and
  not metal; its colour the mahogany's mean as light and dark as the picture is against its own wood's), with the hall's
  lacquer (a `MeshPhysicalMaterial`, its clear coat on the wood alone, mirroring `envLac`); `&arkmah=K` goes K of the way,
  `&noarkmah` leaves Meshy's materials as they are. On a phone its colour picture is redrawn at 2048 and its wood has the
  phone's one sheen. Looking at it, a frame takes about 0.6 ms more than with the old ark (8.5 against 7.8 ms median, 1600 by
  1000, M5 Max). The old ark, built here (`?oldark`; the trailer's films have it): of dark mahogany between paired columns (the
  hall's lower ones, smaller, in mahogany and gilt) under an arched crown, its parochet navy and gold (`textures/parochet.webp`:
  a verse on the valance, the crown of the Torah, the Tablets with the commandments' opening words; hung at the picture's
  proportions, 2.52 m wide, the ark's mahogany showing either side; loaded, for it alone, when the hall is built, and drawn
  once it comes).

  Its steps in stone (the ark's floor's, and those down from it to the study and the archive) are laid by `nosed`: an outline of the
  nose (`cornersO`, its corners rounded), the riser 3 cm back under it, a half round 4.5 cm thick, the tread. The rooms' furniture is
  the bimah's in little (`press`, `table`, `chair`): the railing's colonnettes for the tables' and chairs' legs, the chairs' posts and between
  the bookcases' bays (`colo`: squeezed to a height, or the shaft alone made longer, `RKT`), its arches under the cornices, the desks'
  plinth, cornice and round-headed panels with a gilt bead (`panelR`). No edge is left sharp: `round_` sweeps a profile round a rounded
  rectangle (`rrO`), `lid` closes it, `rbox` is a block with every edge rounded.

  Where each colonnade meets the cross walls stands half a column (`IN.HC`), its axis in the wall's face: `corinthian`'s with `bare`, which
  leaves the capital off and sets a small base, turned over, on the shaft.

  The columns are Vignola's Corinthian order, as `tools/column.py` builds it in Blender, made again in the page by
  `corinthian(M, H, pedestal, q)`: the module `M` (the shaft's lower radius: 0.235 m below, 0.185 m above, 0.181 m at the ark), the height `H` to the
  abacus's top (the shaft is drawn out or in to fit it), a low moulded pedestal below, and `q`, how fine (1 the finest; less on a
  phone). It lays the column out in parts of the module, each part with its own vertices (the pedestal in three: its foot, its die,
  its cap), and gives `at`, the faces' indices where the gilt and the stone take turns: from 0 the pedestal's foot, gilt; its die;
  its cap and the base, gilt; the shaft; from `fc` the capital, gilt. `creased(column, wood)` gives each triangle corner
  the normals of the faces about its vertex that turn less than 40° from its own, and makes the geometry, its faces in groups
  from each of `at` to the next (`goldM` and the stone by turns); it is a function of its own because V8 does not
  optimise a function as long as `SYN.build`, and inside it the loop ran three times slower. One geometry per storey (31,000 triangles below, 27,000 above) is drawn at all 18
  places as an `InstancedMesh`, in a warm greige marble (`colT`: honed, mottled in browns, matched to a photograph), gilt as the
  hall's frames are: the capital, the Attic base and, below, the pedestal's mouldings (above, the base stands on the gilt cap of a
  mahogany pier in the gallery's front). They cast no shadow: the walls and roof
  keep the sun off them, and casting would draw another million triangles a frame. The old ark's four columns are the lower one on its
  pedestal, 0.77 times as large, to stand from the ark's dais to its entablature, and as fine as the upper ones (whose shaft is as
  thick): in the ark's lacquered mahogany (`arkM`), gilt where the hall's are. With `wood`, `creased` lays the grain in metres round
  the column, not a turn to a tile as the marble's. One geometry (27,000 triangles)
  is drawn at the four places as an `InstancedMesh`, casting no shadow, as the hall's. Round the walls below runs a wainscot of the
  bookcases' mahogany (`wainscot`): plinth, an arcade of raised panels each with a gilt bead, a rounded rail. Each wall built by `WLL`
  leaves its run in `DADOS`, stopped at door casings and bookcases, low under a window's sill, cut to the steps of a flight beside it, and
  mitred to the next wall's. It covers the older dado, still to be seen in `?oldsyn`, of the columns' marble: the wall's picture is white below `DADO` but for the joints
  between its slabs, and `wallM`'s shader (`synDado`) multiplies `colT` into it there, laid along the wall by world x + z at the
  lower columns' scale. `colT`'s soft blots are set down from small pictures worked out pixel by pixel, not canvas gradients:
  those are dithered, and thousands of them over each other leave a grid.

  The glass inside is drawn sharper than outside, where nobody comes within a few metres of it. `paintAtlas(g, R)` draws the
  sheet's pictures into any layout `R` (each picture as in `R_`, larger), and `hiGlass` draws each window picture the hall has
  (W2, WM, W3, W4, W4H, W5) on a canvas of its own at `GPM` pixels to the metre (720; 360 on a phone, against the sheet's 110 to 300).
  Only the left half is drawn: the pictures are symmetrical, and the texture mirrors itself (u runs 0 to 2 across the window).
  Which pixels are glass still comes from the sheet's mask, read where the same point lies on the sheet (`uGReg`). The six
  pictures take about 73 MB of video memory with their mipmaps and add a few milliseconds to the build.

  Its colours are kept to the walls' and the columns' greige: the ceiling's and soffits' coffers ivory and taupe with antique gold
  lines, their fields a dusty blue, the friezes' fields too, with gilt guilloches; the band of words round the ark's arch slate.
  The floor's white octagons meet at small black squares (0.09 m). The ark's platform is chequered in polished marble, 0.5 m
  squares of Rosso Levanto and Carrara by turns, from two photographs (`textures/marble-red.webp`, `marble-white.webp`, loaded
  when the hall is built). They do not tile, so `synMarble` cuts each square from its own place in its photograph, half of it
  across (about a pixel to the millimetre), and turns it by quarters as a hash of the square says, reading it with the square's
  own derivatives so the mipmaps hold across the joints; the joint is 1.5 mm and dark. The squares are laid from the platform's nose
  (`mUV`: a full row ends at it), on the niche's floor and the choir's platforms too; each of the four treads is one row of them,
  its nose on a joint, the square cut to the tread's depth behind it, the next row after the one above, so that its colours
  alternate down the steps. The hall shows in it a little (`platM`,
  roughness 0.14, `envIn` at half strength). The bimah's top and steps are dark red velvet (`carpT`, `ICP`), dusky, a small
  lozenge woven in it, 2.5 cm, a dark knot in each; one's steps on it are hushed (`SYN.kind` 'carpet'). The galleries' floors and
  their benches' tiers are parquet (`parqT`): 0.6 m squares of four triangles meeting in the middle, the grain in each along the
  square's edge it meets, so it turns a quarter from each piece to the next, those across the light a shade darker, so the squares
  make diamonds across their joints; teak, honey to amber, sixteen squares to a 2.4 m tile, each its own. It is lacquered as the
  chessboard is, a glassy coat (`clearcoat` 1, its roughness 0.08) over the wood's own soft sheen, but mirroring `envLac` at a
  third of its strength, so the windows show in it dimly (`parqM`; on a phone one sheen). The old chequer and oak boards (`platT`,
  `plankT`) are gone, their random numbers skipped, so the textures after them come out as they did.

  The ceilings are coffered, every one, and moulded where they meet the walls (the block after the cove in `SYN.build`). The nave's is
  in three bays (`COF`): coffers before and behind, and between them the square bay over the bimah, framed by broad beams and sunk
  from their soffits as the coffers are: the glass in its middle in a ring of the coffers' moulding, and in each corner, between the
  ring and the bay's sides, a coffer in a frame. Each corner runs from axis to axis (the ring comes within 0.64 m of the sides there),
  the moulding swept round it to its bead (narrower, `KS`, to fit there) and a flat ledge; in the ledge a panel, cut square across
  where it would be narrower than 0.7 m, with the rest of the moulding round it, its blue field, its gilt line and a rosette at its
  centroid. Each is swept as a closed `cornice`; the ledge and the field are filled flat. Painted fans were there before.
  Under the galleries and over them the ceilings are in bays, one from each column to the wall, and `field` fits each bay's coffers to it exactly, as near square as its sides allow, so that none is cut by a wall, a column or a
  beam: the aisles', the corners under the front gallery, a row of small ones between the front columns, the vestibule (its beams cross
  where its lamp hangs), the galleries' over them. The nave's coffers hang a centimetre under its painted ceiling; the galleries' are
  sunk up into the floor over the aisles and into the space over the galleries (0.4 m and more is clear there), through holes left in
  those surfaces (`SOF`), their beams' soffits at the ceiling, so the columns' capitals meet a flat ceiling. The lamps hang from
  coffers' rosettes, or from where beams cross.

  All of it is swept profiles: `sweepA` draws a profile (insets and heights, a colour and a shade to each point, the deeper the darker)
  along a run of strips, mitred at corners, round a coffer's four sides, round the glass's ring, or along a run of walls (`cornice`,
  open ends capped). A coffer steps up from its beams' soffits by a gilt bead, a fillet, a ledge, an ogee, a gilt fillet and a cove to
  its field, dusty blue, with a gilt line and a rosette in relief (eight petals round a boss). Each size of coffer is made once (the
  nave's profile scaled to its shorter side) and drawn at all its places as an `InstancedMesh`, with its rosette; about 650 in all. The
  rosettes' gilt is not a metal: turned down, a mirror would show the dark floor and pews. The cornices (`CRN`, one high: a gilt bead,
  a cyma reversa, a band of dentils, a gilt ovolo, the corona, a cyma recta) run round the walls under the soffits (0.24 m) and under
  the galleries' ceilings (0.4 m, with a gilt astragal under their frieze); the nave's sits on an architrave over the colonnades; a
  beaded crown runs round the nave's ceiling over the cove. The dentils are one `InstancedMesh` of boxes, kept clear of the corners;
  on a phone there are none under the soffits. The front doorway's arch rises into the vestibule's cornice, which is made in two there:
  the ovolo and all above it run on round, over the doorway too; under them it stops either side, dying into the doorway's frame (its
  ends 2 cm inside it, its dentils one clear of it), and the frame (`archFrame`, given a `top`) stops square under the ovolo, 1 cm over
  the opening's crown.

  Under the cornices, round both storeys, runs a frieze in relief (`frieze3`): a moulded band (`FRZ`: an ivory fillet at the foot,
  over a gilt bead under the soffits, and one at the top) round a field of the coffers' dusty blue, and on the field a guilloche, two
  gilt ribbons, round in section, crossing over and under each other round a row of circles, a gilt rosette in each. `gmod` makes one
  circle, its rosette and the ribbons from one crossing to the next, once for each frieze's height (544 triangles), drawn as an
  `InstancedMesh` and stretched a little along each wall so that a whole number fit it: 379 under the soffits, 225 under the
  galleries' ceilings. The lower runs round the aisles, the vestibule's partition and the vestibule; the upper round the galleries
  (`RU`, the astragal under it with it); both end on the back wall in line with the galleries' handrails, capped. The friezes are a
  mesh of their own and run on unbroken: where an opening's frame rises into one (the lower windows', the front doorway's; `HOLES`
  and `DOORWAY` give their measures), the opening cuts its shape out of it. Each such opening is kept in `CUT` (where its middle is on
  the wall, the wall's way, its arch's centre, its frame's outer radius), and the friezes' two materials throw away whatever lies
  inside one's outline within 0.15 m of its wall, so the frame stands in a clean cut: over a side window the top of the frieze runs
  on, over the back's wider ones and the doorway nothing is left. The painted friezes (slate, a gold wave, terracotta rounds) were
  there before.

  The mahogany is French-polished, dark and glossy (the pews and benches, the galleries' fronts, the bimah, the ark,
  the doors; and outside, the front doors, their polish mirroring the street, `synEnv`, half as shiny as the hall's: `dwdM`'s
  coat and the wood's own sheen half as strong, and on a phone, its one sheen, `specularIntensity` 0.5, the colour as it is). Its picture (`mahT`, made with the outside's
  textures; `wr_` still runs through the 1770 numbers the doors' old wood drew, so those after it are as they were) is a warm brown near chocolate, the grain fine and straight, with pores and a soft ribbon figure;
  `lac` makes it a clear coat near a mirror over the wood's own faint dull sheen (on a phone, one glossier sheen, cheaper). What the
  coat mirrors is `envLac`, the hall drawn roughly round a point among the pews: the ivory ceiling, rings of candles, the windows bright
  down both sides, the ark's blue niche, the galleries' dark fronts, the pews and the aisles; so the ark's columns carry long streaks of
  window light and the pews' rails show the windows. Both have their own random numbers, so the rest of the build draws as before. A
  box of the wood that lies long (a rail, a seat, a board) takes its grain along it, one that stands takes it up (`bx`).

  The bimah and the ark's platform are railed alike, after a drawing of such a railing (its proportions measured off it, 0.95 m to
  the handrail's top): a little arcade of the mahogany on a moulded skirting, under a frieze and a rounded handrail. `railKit` makes
  its two pieces once: a colonnette (a square plinth, an Attic base, a shaft of twelve flutes diminishing upwards, an astragal, a
  bell in two rows of eight leaves curled out at their tips, a moulded abacus, a die, and the impost the arches spring from; 1,648
  triangles) and a bay of the arcade (the board from the springing up into the frieze, a round arch through it, a moulded archivolt
  round the arch on both faces; 582). `arcade` lays out a run between two posts, or from a stile against the wall: the rails'
  profiles swept along it from end to end (`sweep`), into the mahogany's mesh; between the posts' faces as many bays as come nearest 0.157 m,
  stretched or squeezed a few per cent to fit, and a colonnette half sunk in each post. Each piece is drawn at all its places (170
  colonnettes, 160 bays) as an `InstancedMesh`, and each place reads the wood from its own spot in `mahT` (`railUV`), so neighbours'
  grain does not repeat. They cast shadows: that costs nothing measurable a frame. On a phone, fewer sides, flutes and leaves (688
  and 198 triangles). The platform's side rails stand flush with its sides.

  The galleries' fronts are capped with its handrail too: the part of its top profile over the frieze (a cove flaring out, a roll,
  the top), swept along them by `sweep`, 2.76 times as wide and 2.35 times as high: 0.32 m wide and 0.1 m high, its top just under
  the piers' gilt caps (8.75 m). Its foot covers the front and the panelling's frieze rail, which stands 3.5 cm proud on the hall's
  side, so it is set that much off the front's middle. It runs into the piers and the back wall, and the runs meet inside the corner
  piers. The flat slab that capped the fronts is gone.

  The posts are of the railing too (`RK.newel(free, top)`, in the wood's own coordinates, its spot in `mahT` its own): the skirting,
  its cap and the sill run round each, 4.3 cm proud of the rails' (`PO`), and the frieze and the handrail round its top, so a rail
  dies into a post whole; on each face no rail meets (`free`) a sunk panel with a round head, its sides sloped. They stand 3.5 cm in
  from the rails' line, so their bases come out flush with the platforms' edges. Over the handrail a moulded die and cap with a gilt
  ball, at the platform's corners and beside the bimah's steps; beside the ark's steps the menorahs (see below). On the bimah's four corners stands a lamp, after a
  photograph of one: over the handrail a carved capital (a gilt astragal, a necking, a band of gilt dentils, a bell flaring out), a
  wide slab with a gilt edge, a carved cushion, an obelisk 0.77 m tall tapering from 0.17 m to 0.06 m, and on it a gilt cup holding a
  frosted glass acorn (`globeM`, brightened with the lamps). The carving is a picture of its own (`carveT`; its metal and sheen
  `carveMR`; its relief, as a bump map, `carveB`; with its own random numbers): foliage in relief, a stem up each face with lobed
  leaves curling off it by turns and berries between, in old gilding, dark with grime in its crevices and rubbed through to the
  dark ground in patches. It is worked out pixel by pixel, 96 by 384 (64 by 256 on a phone), about 6 ms of the build: its blurs
  are running sums and its noise is read off a coarse grid (at 128 pixels across, 3 by 3 boxes and finer noise took 10 ms, these 7).

  The benches are all of one design, carved, neo-Renaissance, in the hall's vein (`PEW`): the pews, the galleries' benches, the
  choir's stalls and the desk before them. Their ends are one board, made once in its own metres and drawn at all 256 places as two
  `InstancedMesh`es, 248 in the pews' wood and 8 in the ark's (`PEW.wood`, `PEW.ark`: where each stands and which way it faces). It
  is 0.67 m long, 1.04 m high and 5 cm through, its edges rounded: a small scroll at the front ends the armrest, a great one tops the
  back, and between them the top sweeps down in a hollow; it stands on a moulded plinth. On each face is a round-headed panel in a
  moulding 8 mm proud, as the railing's arches are, and under the seat a square one; the scrolls' spirals are raised a turn and a
  half, their eyes bossed. Its faces are shaded flat and only its rounded edges smooth: smoothed with the edges, the faces' long
  triangles carried the tilt far in, a smear of light across them. The finer carving is a picture of its relief, 256 by 367 (128 by
  183 on a phone), in the board's metres: in the round-headed panel a Star of David in a ring, as on the galleries' fronts, over a
  candelabrum of acanthus scrolling out of a vase; in the square one a rosette in a ring, as in the coffers, leaves into its
  corners; the front fluted. Drawn white on black and blurred round, it is the wood's bump map, and where it stands over what is
  round about it, the crevices beside it are darkened (its `aoMap`). Each end takes its grain from its own spot in the wood, as the
  railing does.

  The body between two ends (`PEW.body`) is one section swept along the bench (`SEC`, in the end's frame), every piece of it inside
  the end's outline, so that it dies into the ends: the seat, its front rounded, an apron with a bead under it; the back, leaning
  back 15°, a rounded rail along its top meeting the end under the great scroll; behind it the book box for the row behind, its lid
  sloping down to them, a roll along its edge to stop the books, its front and its shelf. (When they were boxes, the upright back
  stood 15 cm over the end's top.) Panels in mouldings as the ends' run along it, round-headed on the back's face and square on the
  box's front. The choir's desk (`PEW.desk`) is the book box alone, its front upright to the floor with tall round-headed panels,
  between ends that are the end's back half with a scroll on top (`PEW.dgeo`). The panels of a kind are all one width, the stiles
  between them sharing out what is left, so each kind is made once (`PEW.PAN`) and instanced (`PEW.pans`): 1,076 on the backs, 834
  on the boxes, 14 on the desks; built one by one into the wood they took 30 ms, instanced 2. The ends are 1,400 triangles each (440
  on a phone, square-edged); the benches take about 15 ms more of the build than the plain boxes did, 8 meshes, and 470,000
  triangles a frame more (180,000 on a phone); frame times are within the machine's noise, perhaps 0.2 ms more where they fill
  the view.

  The three desks, the bimah's, the amud before the ark and the pulpit at the platform's corner, are of one design too, in the
  railing's and the benches' vein (`lectern`, in the ark's mahogany): a cabinet on a moulded plinth (a block, a torus, a hollow up
  to a ledge), a colonnette of the railing's at each corner, 1.25 times as large and drawn out to stand from the ledge to the
  cornice's soffit (pushed onto `RLC`, whose places now carry a scale up and across too); in each face round-headed panels, as
  many as come nearest 0.42 m apart, in the benches' raised moulding (`PEW.ring`, now with a profile to pass), a gilt bead inside it,
  and in the middle one of the faces toward the congregation or the ark a gilt Star of David in a ring (the galleries' fronts'
  `starG` and `ringG`, now shared); a cornice (a soffit, a cyma, a roll). On it the desk stands whole, nothing in the air: a wedge
  between two cheeks, boards shaped as the benches' ends are, 2 cm over the slope and rising behind into a scroll, its spiral
  raised and its eye bossed; red velvet on the slope. The bimah's (1.3 by 0.96 m, 0.82 m high, its slope 0.94 to 1.06 m over its
  floor) faces the ark, its velvet falling 7.5 cm over the front onto a gilt galloon and fringe; the amud (0.6 by 0.5 m) faces the
  ark, the pulpit (a hexagon, one face to the hall) the hall, each with a ledge along the foot of its slope. They take about 11 ms
  of the build.

  The hall's candles are brass, cast and gilt, neo-Renaissance, in one vein: `candleKit` makes each kind once, in its own metres,
  as { gilt, wax, flame }. Its pieces are turned profiles (`turn`: broken where the profile turns more than 40°, its radius drawn
  in and out round it for the gadroons and scallops, and scaled by `k`), tubes swept along curves in an upright plane, tapering
  (`tube`), and leaves laid along them (`leaf`, `calyx`), each a grid of rings (`sheet`) whose normals are smoothed over it. Out of
  them it builds a body (`body`: an urn in a cup of eight acanthus leaves and gadrooned over them, the collar the arms spring from,
  a baluster stem up to the middle candle, and under the urn a drop or a foot), arms (`arm`: each dips from the collar and sweeps up
  into its cup, an acanthus leaf over its root and a volute curling under its elbow) and cups (`cup`: a knop, a drip pan scalloped
  in six, a nozzle in a calyx of leaves, its candle and flame), each `k` times the sconce's size. An arm can be drawn out of the
  sconce's (`X`: so many times as long, as high and as thick, its cup so many times the sconce's, with a volute or none), and gives
  back where its cup stands.

  The sconces on the piers between the side windows, under the galleries and up in them (32), are after photographs of one, front
  and side: four candles, a tall one on the stem in the middle and three lower round it, one before it and one either side; 0.47 m
  across, 0.62 m from the drop under it to the middle flame's tip, 0.44 m out from the pier. In its frame (x along the wall, y up from
  the collar, z out from the pier's face) an oval cartouche on the wall (a moulded rim, a rosette, a finial over it and a drop under
  it), an arm dipping out from it to the body and a scroll under the arm; the body with its drop, three arms. The gilt (10,000
  triangles; 5,000 on a phone) is drawn at all 32 places as one `InstancedMesh` in `goldM`; the candles and flames go in with the
  hall's wax and bulbs. Their collars are at 5.1 m and 11.1 m, so the flames burn about where the old two-candle sconces' did and the
  line lights (`SL.S`) stand as they were. They add about 330,000 triangles a frame (160,000 on a phone) and 0.1 ms on an M5 Max;
  casting shadows costs nothing measurable.

  The two menorahs at the head of the ark's steps are after photographs of a pair: a crown of seven candles, a tall one in the middle
  and six round it in a hexagon (one either side as the hall sees it, two before and two behind), on the rail's posts either side of
  the steps, which are made up as the bimah's lamps' posts are (`RK.newel` with `top` 'menorah': the carved capital, the slab with its
  gilt edge and the carved cushion, closed on top). The crown (`crown`) is the sconce's body on a foot and six of its arms, half as
  large again: its collar 0.27 m over the cushion, its cups 0.29 m out, 0.70 m across; the candles 4.8 cm thick, 0.46 m long; 2.35 m
  from the platform to the middle flame's tip. 12,800 triangles each, merged with the hall's gilt; frame times as before. The lamp
  standards that stood there, a frosted globe on a turned gilt pole, are gone, and so are the menorahs' old places beside the ark.

  The two chandeliers over the pews either side of the bimah are after a photograph of one, of gilt bronze and crystal
  (`chandelier`). It is drawn 1.25 times its kit's size: 2.5 m across the lowest pans, 2.9 m from the great drop to the corona's top,
  its lowest collar 9.4 m up, hung on a rod from the rosette in a coffer's middle. Its body is the sconce's drop and urn, 4.4 times as
  large, with their acanthus and gadroons. Over it a turned column carries the collars of three tiers of arms, each tier higher and
  nearer in than the one under it: 12 arms reaching 0.95 m (with the volutes), 8 reaching 0.6 m and 6 reaching 0.32 m, in the kit's
  metres, 26 candles in all. Over the arms six C-scrolls go round the column, a leaf up each one's back, and at its top is a corona of
  leaves. The crystal hangs everywhere: festoons of beads from pan to pan in each tier (two on the lowest), strands and drops hung
  from them; drops round every drip pan; two gilt hoops under the arms (the inner one on spokes from the urn), each with a curtain
  of strands, longer nearer the middle; swags round the urn's belly; strands round the drop and a great drop under it all; festoons
  from the column to the top tier's pans; a fountain of 24 beaded sprays arching out of the corona. The kit gives the crystal as
  lists, 2,964 beads and 461 drops, drawn for both chandeliers as two `InstancedMesh`es (`CRYSTAL.bead`, a bicone of 12 facets;
  `CRYSTAL.drop`, a flattened almond of 80, 60 on a phone). The gilt (50,900 triangles; 22,400 on a phone) is a third, in `goldM`;
  the candles and flames go in with the hall's. The old chandeliers (two rings of eight candles on plain arms round a turned stem)
  are gone.

  Three small ones (`lustre`), where plain globes were, hang in the entry (1.15 times the kit's size, its collar 5.75 m up) and over
  the wells of the two stairs (1.3 times, 10.3 m): one tier of six arms round a baluster column, a tent of beaded festoons from the
  corona to the pans, two fringed hoops, a drop. Their places are `SYN.lustres`; the same loop hangs them and the great ones. Of the
  three only the entry's is a lamp in `SL.P` (its last). The old synagogue (`?oldsyn`) keeps its globe.

  The crystal's material (`crystalM`) is a `MeshBasicMaterial` with the hall's `envIn` as its map, its `envmap_fragment` replaced.
  What lies past the glass is seen through its flat facets, bent, each colour a little its own way (so the windows' colours fringe),
  and squared for contrast. The hall is mirrored in it more at a slant (Fresnel). The chandeliers' own lamps (the second and third
  of `SL.P`, at 10.2 m among their candles, and the entry's) glint off its facets and through them, sharply and broadly, and a little of their
  light is caught in it. At 0.9 opacity a little of what is behind shows through. It does not go through `synLit`, but reads
  `SL.lampC` and `SL.envK`, so it follows the day and the lamps. The chandeliers add about 10 ms to the build and 250,000 triangles
  a frame (160,000 on a phone); where one is in view a frame takes about 0.4 ms more on an M5 Max, elsewhere no measurable time.

  The windows' glass is drawn on the sheet by `paintAtlas`, in the stained glass's colours (`SG`), leaded. The menorah window (`WM`)
  is in the middle bay of each long side, below and above, and the two-light window (`W2`) in the other six. The menorah window has
  the side windows' outline, frame and head over one round-headed light: in it the menorah, gold on rays of blue, its seven candles
  rising to the middle in a shallow gable, and under it the Star of David on a ledge; round it a cream border set with red dots. Its
  measures are `MW`, and `W2` shares them: its two lights spring so low that the tops of their arches stand as high as the top of
  the menorah window's, and its head has the same middle round in the same place and the same fan. The back's middle windows, below
  and above, are the menorah's too (`W4H`): the four-light window's opening as one light, with no tracery. Its blue field fills the
  arch, a cream border set with red dots round it down to a ledge; the menorah is as large as lets every flame's glow clear the
  arch; under the ledge, on cream, four Stars of David in their rings, the middle two warm, as in the four-light window's lights.
  The front's upper middle window keeps the four lights (`W4`). The two share what was W4's place on the sheet, each half as tall as
  the other pictures there (384 by 512 pixels: as sharp across as before, half as sharp up and down, about 110 to 135 pixels a
  metre). One function draws both windows' menorahs (`menorah`, its cups narrower in W4H), another the rays behind them (`rays`).
  Every other window's head has a five-petalled round in the middle and a three-petalled one either side, each as large as fits
  between the head, the lights' arches and the middle round (`roundIn`: the best on a coarse grid, then on finer ones round it; one
  grid fine enough from the start cost 30 ms more in `SYN.build`). Nothing grey is painted over the glass: no glazing bars across
  the lights and no shading down the colonnettes, which are carried up into the lights' arches so that no seam shows where they
  meet.

  The glass in the nave's ceiling is a laylight made with the windows: the sheet's painter draws it (`L`, never on the sheet itself)
  with the windows' own glass colours (`SG`), their leading and their figures: their Star of David large in the middle, a ring of their
  interlaced circles, a fan of their pink, cream, blue and gold, the twelve tribes' rounds as in the windows' heads, a deep blue border
  set with gold. It shines as their glass does, by the sky's light and the sun's (`synLay`), so it is dark at night.
  Two things found on the way: the inside glass sits no deeper than 0.65 m behind the wall's face (in the deep bays the masonry
  outside crosses the reveal further out and showed in front of it), and the vestibule's arch takes the wall's picture by height
  (`f.ext`'s `UVGenerator`), not by depth, which wrapped the frieze round it.

### Seasonal updates

`updateSeasonal(sp)` returns immediately unless `S` has moved more than 0.0015 since its last run. When it does run, it rescales
and recolours the tree's leaves, candles and husks (a husk that passes its drop time falls as a chestnut), updates the icicles and
the leaf litter, and calls every garden system: `updateOrchard` (which also updates `LEAFY`), `updateVines`, `updateTufts`,
`updateDandelions`, `updateBulbs`, `FLORA.update(S)`, `BORDER.update(S)`, `TOMATO`, `GLAD`, `PANSY`, `MARIGOLD`, and the lilac
blossom. Each `update(S)` remembers its last input and returns early when nothing would change.

To add something seasonal, follow the same pattern:

1. Build it once at load, with all of its instances.
2. Give it an `update(S)` that sets instance scales and colours from `bump()` weights, and call it from `updateSeasonal`.
3. If it has near and far meshes, add its `lod()` to the per-frame line in `frame()`.

## The player

### Modes

`mode` is one of `'intro'`, `'walk'`, `'window'`, `'climb'` or `'lie'`. Debug views also use `'free'`, which no code handles, so
the camera stays where it was put. Some state lives inside a mode:

- **In `walk`:** `BIKE.riding`; `body.roof`, set while on the tall house's roof; `body.mantle`, set while clambering onto
  something; `body.vy`, while jumping or falling; `SYN.inside`, set while in the synagogue, and `SYN.up`, on its gallery;
  `SYN.busy`, while it walks me in or out on its own.
- **In `window`:** `desk.on`, set while sitting at the table or on the sofa; `desk.f`, the object being looked at; `winOpen`, the
  sash; `desk.look`, the eye's own yaw and pitch while sitting with the Zenit up.

The Zenit at the eye (`ZENIT.up`) is not a mode: it comes up over any of them where `canUp()` allows it.
- **In `climb`:** `perch`, an index into `PERCH`, and the offset along the branch on perches that have one.

`setMode(m)` makes the transitions. Short moves tween the camera (`goTo`, eased over about two seconds), and moves between
distant places fade to black and jump (`fadeThen` calling `place`). `goBack()` is the one "back" action, bound to Esc, G and
the touch screen's back button. It unwinds the innermost state first: the Zenit down from the eye, the chess position, then the desk view, then standing up,
getting off the bike, coming down from the roof, out of the synagogue, and finally back to walking.

Three taps (or clicks) on the synagogue, from within 60 m, call `SYN.enter`: a fade to its landing, the middle doors swing open,
and a walk in, through the vestibule into the hall, as a tween (`SYN.busy` meanwhile; `SYN.seq` cancels its steps if something
else happens first). Inside, `SYN.walkIn` says a line the first time at the gallery, the bimah and the ark, and takes me up or
down the stairs (`SYN.stairs`) after half a second of facing the stair door at either end of the front; `goBack` (`SYN.leave`)
fades back out to the landing and shuts the doors. One can also walk out through the open doors, and they shut on their own
once I am 9 m away. `SYN.update(dt)`, called from `frame()`, swings the doors, keeps `SYN.inside` and `SYN.up`, shows the
inside only while the doors are open or I am in it, and brings the exposure up a little in there.

```mermaid
stateDiagram-v2
    [*] --> intro
    intro --> walk : Begin
    walk --> window : V
    walk --> climb : E or C at the trunk
    walk --> lie : L
    window --> walk : Esc
    climb --> walk : Esc, or below the first perch
    lie --> walk : Esc

    state walk {
        [*] --> on_foot
        on_foot --> riding : click the bike
        riding --> on_foot : Esc (bike back at the door) or P (parked here)
        on_foot --> tall_roof : three taps on the tall house
        tall_roof --> on_foot : Esc
        on_foot --> synagogue : three taps on the synagogue
        synagogue --> on_foot : Esc, or out by its doors
    }

    state window {
        [*] --> standing
        standing --> seated : X, or click the chair or the chessboard
        seated --> looking : click a thing on the table
        looking --> seated : Esc
        seated --> standing : Esc
    }
```

### Walking and collision

`walkStep(dt, mx, mz, speed)` moves the player on foot. It uses no physics engine and no collision meshes:

- **Ground height is a function.** `surf(x, z)` returns the height of the highest surface you can stand on at that point: garage
  roofs, workshop roofs, sheds, the synagogue's steps, and the Stabu houses as a 40 m wall. It also sets the global `surfKind`
  (`ground`, `tar` or `tin`), which picks the footstep sound.
- **Moves are taken one axis at a time.** A move is refused if the surface ahead is more than 0.45 m above your feet. Pushing
  forward into something less than 2.95 m high for 0.45 s, or pressing Space, starts a mantle: an eased climb onto it, up to
  4.2 m. Ladders (`LADDERS`) reach the workshop roofs from the ground. Gravity is 17 m/s², and a drop of more than 3.2 m earns a
  caption.
- **Region tests keep you in bounds.** `inHome` is our 3×3 block, entered only through the gateway. `onStreet` covers the streets
  and pavements, never the inside of a block. `synWalk` and `inChurch` handle the two landmarks. The trunks of the chestnut and
  the rowan push you out.
- **The synagogue's inside is two functions too.** Once it is built, `surf` asks `SYN.floor(u, v)` first: the hall's floor, the
  steps and tops of the bimah and the ark's platform, or the gallery's floor when the eye is above 6.5 m; it sets `SYN.kind`
  (`stone`, `wood` or `carpet`) for the footsteps. `synWalk` asks `SYN.inner(u, v, m)` first: false against the walls, the columns, the pews,
  the bimah's rails and desk, the platform's rail and what stands on it, and the partition but for its doorway; out by the
  front wall only through the doorway while the doors are open. Upstairs one walks only behind the parapets and across the front.
  There is no mantling inside: Space is a hop.

On the tall house's roof, `roofStep` takes over, using `roofTop` for the roof's profile and `roofFree` for its edges, chimneys and
dormers. While riding, `BIKE.step` takes over, with its own steering, lean, braking and collisions. The cat walks the same world
through `catSurf`, which is `surf` plus, on the ground, the soil of the garden beds and what is laid there, and the pavements in
the streets (`catGround`: `bedY`, and `kerbY`, which is `layerTop` in our yard), and on a roof in winter the top of the snow lying
on it. On the ground its height may change no faster than a slope of 3 in 5, so it climbs a kerb or a bed's edge over a stride
rather than in one frame.

### Input

- **Keyboard.** `keys` is the set of held key codes, read every frame for movement. The `keydown` handler maps one-shot keys to
  actions. Alt + a letter feeds the cat secret. Z raises and lowers the Zenit; through its finder Space and Enter are the release (held, on B; the
  `keyup` shuts it), `,` `.` turn the speed, `-` `=` the aperture and `[` `]` the distance (four steps with Shift). The handler
  stops `[` `]` there (`stopImmediatePropagation`), so the lamps' debug panel, whose listener comes after it, does not see them
  while the camera is up. While the album is open, `ALBUM.key` takes every key.
- **Pointer.** Dragging turns `cam.yaw` / `cam.pitch`, or orbits the view at the desk, where the wheel zooms. Two fingers on a
  touch screen walk forward. Through the Zenit's finder a drag turns more slowly, by as much as the view is narrower
  (`ZENIT.lookK`), and sitting it turns `desk.look`. The finder's own listeners are on `window` in the capture phase, so they
  see the pointer before anything else does: a click on the canvas is the release or the wind-on lever and goes no further
  (it never picks a chess piece), B's press opens the shutter and its release shuts it, and the wheel turns the dials (the
  speed; with Shift the aperture, with Alt the distance).
- **Touch.** The stick (`stick.x`, `stick.y`, `stick.m`) is read alongside the keys. The jump, park and back buttons call the same
  functions as the keys.
- **Picking.** In the room, a `Raycaster` tests a short list of objects: books, lamp parts, window parts, calculator parts, and
  invisible hit proxies in `desk.pick`. Each object's `userData` says what it is; the hit itself is kept in `desk.hit`, for the
  chessboard's squares. Outside, the tall house is found by intersecting
  the ray with each house's box in `EAVES` directly, without raycasting the town's meshes.
- **Three-tap secrets.** Each counts its own taps: the season name (under 450 ms between taps), the tall house (three within
  1.2 s), and the chessboard (`CHESS.tap`, only while no game of my own is on it: then a tap is a move).
- **Links out.** The book opens the Post machine, the Ferrari opens Riga Downhill and the brick tower opens The Black Dog of Cēsis
  (`POST_URL`, `RACE_URL`, `CESIS_URL`), each in a new tab.

### Contextual UI

`syncCtx()` runs every frame. It computes a short state string (can kick, can roast, can build a snowman, which perch) and
rebuilds the context buttons only when that string changes. `syncButtons()` highlights the bar's buttons and sets the hint line.
Call it after changing the mode, season, time, weather or language.

## Actors

- **The cat** (`cat`, in *the neighbourhood cat*) is hidden most of the time. When its timer runs out, `catEpisode()` picks where
  it turns up (the garage roofs, the gardens, the tree) and fills `cat.q` with a queue of steps: `{ type: 'go', p, speed, jump |
  climb | tree }` and `{ type: 'pose', pose, dur }`. `updateCat` plays the steps one at a time, moving `cat.root`, and hides the cat
  again when the queue is empty. `catRoute` plans its paths, going round the trunk with `treeDetour`. `summonCat` is the secret,
  and `catScare` runs when you kick the tree. A call brings the cat to 2 m in front of you, or nearer, or beside or behind you,
  wherever there is room for it (25 cm each way) at your level as the cat stands (on a roof, on its snow): always on something,
  never past an eave in the air. It walks to half a metre past the place and back to it, so it sits down facing you. Sitting
  near you, it turns to face you; the model only once it has sat down, and slowly. Its first appearance waits for its model (`cat.loading`), and the URL debug
  parameters for the cat wait for `cat.ready`.
  **The model** (`models/cat.glb`, "Cats - Simple" by Radik Bilalov, bought on Fab) is loaded at start-up, as the bather is, with
  GLTFLoader and the meshopt decoder. `tools/cat_export.py` made it from the pack's Blender file: the tuxedo coat repainted as
  ours (white stockings on the hind legs from mid-shin, the tail black to its tip), 83 of the pack's clips, each its own NLA track,
  and the channels that never move pruned away (7,813 of 12,450). The coat's alpha cuts out the fur's ragged edge and the whiskers:
  `alphaTest` with alpha to coverage, so it stays opaque and casts its shadow. `catModel` sets it up under `cat.root`: an `eyeK`
  attribute, from the skin weights on the eye bones, lets the eyes glow at night (`CM.eye`, an `onBeforeCompile` hook); the
  eyelids' blink is taken from `Idle_1`; and an empty at the mouth (`mouthAt`, on the head bone, at the old head's scale) takes
  the mouse and the sparrow. Its fur is the old cat's shells (`catModelFur`, `furShellMat`, below), drawn on the model's skin: a
  second `SkinnedMesh` on the same skeleton whose geometry is the skin's as an `InstancedBufferGeometry` (`instanceCount`
  `FUR_N`), so every shell is skinned in the vertex shader and all of them go in one draw call. The shells take the coat's
  colours from its albedo. The step out is made in the skin's bind space, along the normal as it was before the bones bent it,
  and its length (8 mm, as the old cat's body) and the hairs' cells are turned into the skin's units by a bone's length. What the
  shells need is worked out once, when the model loads. `furD` is the way each bone combs: down the legs to the paws, along
  the tail and the ears to their tips, back towards the tail everywhere else. `furK` is how long the fur is on each bone: 1.25 on
  the tail, less on the head, the feet and the ears. The skin's separate pieces (its UV islands) left bare are the fur cards
  whose alpha cuts out, the pink ones (the mouth with its teeth, the tongue, the nose, the pads), the eyes and the eyelids, and
  the whiskers. The whiskers are found by their bones, or, for the eyebrows' (on the head's), as strips drawn along a line of
  the coat. Pink vertices elsewhere are bare too, and fur on skin facing down is short. With the cat near enough to fill a
  1920×1080 frame the shells take about 4 ms a frame on an M5 Max, as the old cat's do. They are hidden beyond 14 m.
  Up the chestnut it goes by `catTreeRoute`, worked out for each limb while the title card is up: up the trunk, a leap to the limb,
  out along it. Both sides of the limb, the heights to leap from, the places to land and the curves between are tried against the
  tree's `segs`, and the way that keeps its body out of the wood is taken, up and down. A limb where it would have to squeeze
  between two branches of a fork (`tight`) is passed over.
  Its clips are played by hand: every action's time scale is 0, and `cmPlay` sets each one's time and
  weight, crossfading and chaining them (`next`, `end`, `loop`) on its own clock. A clip played once is held at its last frame as it
  fades under the next; only a loop wraps round (wrapped, `Sit_start` flashed its standing first frame as the cat sat down). The queue's steps become clips in two
  places. `catModelPre`, before the step moves the cat, turns the step into a state (`go`, `jump`, `sit`, `lie`, `stand`,
  `ready`, `eat`) and plays the clips that take it there. Out of a sit or a lie it plays the clip that gets it up, and holds
  the going still (`CM.hold`) until it stands. A long sit chains `Sit_loop` variants (the third washes the left forepaw), a long lie
  the `Lie_*_loop`s (two of them are long yawns); `CM.calm`, which the films set, leaves out the wash and the yawns. A long lie may doze off into
  `Lie_*_sleep`. Off the tree it sometimes lies on its side. Up the tree, lying or sitting, `catOnBark` rests it on the bark:
  lying, its belly (a ray down under the chest and one under the haunches), the left fore leg hung over the side (`cmLimbs`), the tail laid down the limb's
  right (`CM.tailW`); sitting, held up, tipped
  0.12 rad at most and stood on the paws that would go in deepest (tipped as far as the limb climbs, its haunches and tail went
  into the bark). `catModelPost`, after the move, advances the clips. The going is
  four gaits (`CAT_GAITS`: walk, trot, run, fast run) blended by speed on one phase, so the paws keep step through a change
  of gait. A leap draws `JumpFw_IP` through its frames 6 to 33 as the step's `k` goes from 0 to 1. A short pause before a
  leap crouches for it, standing in `Idle_1`; `Idle_3`'s meows play only in a pause long enough for all of them. Then it turns the head to look at you (neck and head, clamped; not while it washes or bats), or at
  `CM.lookP` where a film sets it, blinks, lights the eyes, and opens its mouth when it meows (`catMeow` sets `CM.meow`: the jaw
  open with the sound, as far as the pack's `Idle_3` opens it for its own two meows, which get the sound when you are near).
  All of that is done by hand on the pose the clips give, and
  undone at the start of the next `catModelPost`: every bone is put back as the clips last left it (`cat.model.posed`) before
  anything else. The mixer writes a bone only when its clips give it a new value, so a bone they hold still (a held frame, a
  frame drawn twice, the neck in `Idle_1`, which no channel drives) would otherwise keep the last frame's turn and take this
  frame's on top of it: the head twisted further each frame, rolled on its side. On the
  Hanukkah sill a latke is eaten with the pack's own clips (`hkFeed`: up, `EatDrink_start`, `Eating`, `EatDrink_end`, `Lick`,
  and down to sit again).
  **What it does of its own accord** (all of it only when `cmFree()`: the model has the clips, `cat.more`, and the cat is the game's own,
  `cat.free`, which `catEpisode`, `summonCat` and `hkCatIn` set; a film that fills `cat.q` itself gets the cat as it was). `catChoose()` picks
  an episode from the month, the weather and the hour, or leaves it to the usual three; `CAT_EPS` fills the queue: `garden` (sniffing about,
  a sparrow stalked, a mouse pounced on, claws sharpened on a shed, something batted at), `puddle` (after rain, over the garages to drink
  in the lane; `PUDS`), `saucer` (the milk by the cellar window, `SAUCER`: March to November), `roofs` (the steps between garages at a running
  leap; in summer stretched out in the sun, `catSunny`), `tom` (March). The tree's is as it was, with its claws sharpened at the foot, a
  heave-by-heave climb, and its legs let hang over the limb when it lies there. A step may carry `start`, `say` (a caption, once), `tick`,
  `eye` (what it looks at), `hunt` (dropped when it turns false); `catAct(name)` queues one of `CM_ACTS`.
  Going, it turns on the spot with the pack's `Turn_*` and rounds its corners (`catGoOn`, `catCurve`) with the gaits' left and right clips
  mixed in by the curve (`CM.bend`). `catRoute` makes a rise of more than 0.8 m a `ledge` (a leap, its paws on the edge, a pull-up) and a fall of more
  than 0.9 m a `drop`; `catLeap` moves the root through both and through the `pounce`. `cmLimbs` then solves the legs (`cmIK`, two bones and
  the paw) onto the ground, the wall or the bark, and adds the ears and the tail; `catHear` turns an ear to a bell, a bird or the shaken tree.
  Three taps on it within 2.8 m stroke it (`catStroke`). The sparrow is one of `BIRDS` asked down (`birdDown`, `b.hold`), and flies from you too.
  The ginger tom (`TOM`) is a clone of the model in the pack's ginger coat (the material of `Cat_LOD2` carries it), made the first time it is March;
  he has clips of his own playing but no queue. The two yowl and hiss (`sfx.yowl`, `sfx.hiss`). Beyond 15 m, and always on a phone, `Cat_LOD2` (6,002 triangles) is drawn.
  **The cat modelled here** walks with `?oldcat`, or when the model does not load. `catOldBuild()` builds it only then, and
  `catOldBody` poses it each frame. It is a jointed model with `POSES`. Its proportions are the walking film's (`walking cat.mov`,
  traced side on and overlaid): the legs `CAT_LEG` long against the
  body (the walk's solver reaches its paws with the same lengths), the head `HEAD_S` big, the back highest mid-back and the rump
  one round end, the hind legs black down to mid-shin. The body's sections stand upright along the back and the rump and lean
  square to the spine only where the neck rises (tilted big rings over a dip would fold the skin over itself), and every limb is
  turned on a lathe with rings all along it, so a stocking's edge can sit partway down a shin.
  Its head (`HEAD`) is one sculpted skin after a photograph of a tuxedo cat: a smooth union of ellipsoids (cranium, jowls, nose
  bridge, muzzle, whisker pads, chin) with the eye sockets carved out, onto which a sphere's points are pushed along their rays;
  the tuxedo's white is painted on it, and the nose, the mouth, the almond eyes in their rims, the cupped ears (`earShell`) and the
  whiskers are set on it with `HEAD.front(x, y)`. Its fur is shells (`furShells`, each skin's material made by `furShellMat`,
  which the model's fur uses too): each skin drawn again `FUR_N` times (8 on
  phones) as one instanced mesh, each copy pushed out along the surface and combed (`furD`), a fragment kept only where a hair
  seeded on `furP` (a place on the skin that doesn't move as it bends) reaches that high. `furK` shortens it per vertex: clear of
  the eyes, bare at the nose and the muzzle (fur that short is left off: its shells would flicker on the skin), and away where a
  smaller part of the other colour overlaps (a sock over a leg). The shells cast no shadow and are hidden beyond 14 m.
- **Birds** (`BIRDS`, `FLOCKS`) are house sparrows, great tits, pigeons (two coats), hooded crows, rooks, jackdaws, magpies and barn swallows. A kind (`BKIND`: its sizes;
  `BCOAT`: its colours) is one model at life size, about 8,200 triangles near (`BIRD_NEAR`, 14 m) and far fewer beyond, built feather by feather in
  `birdGeo` and drawn by one InstancedMesh for each fineness (`BMESH`). It is posed in the vertex shader (`birdPose`) from four numbers-by-four a bird
  (`iA` to `iD`: how far the wing is folded, its beat, the wrist, the head, the tail, the legs, the bill); a wing's vertex has two places,
  open (`aOpen`) and folded (`position`), and the shadow's material uses the same pose. `updateBirds` moves them. A flock picks a
  place (`flockMove`: the ground, the chestnut's limbs, the garages' roofs, our chimneys, the lamps' wires), each bird its spot in it
  (`birdSpot`), and there `birdAct` picks what it does: peck, walk or hop, preen, call, look about. They fly off when you or the cat come
  within a kind's distance (`BWAYS[kind].shy`), and those in the chestnut when the trunk is kicked. `birdAbout` says who is here when: rooks from
  March to October, swallows from late April to mid-September, the rest all year. The tits sing (`b.sings`) from late January to June, and only call otherwise. The pigeons keep you company: out in the town `flockMove` puts them on
  a pavement near you (`onStreet`, `kerbY`), and left 45 m behind they come down from the roofs where you are now. A pigeon's neck changes from green to
  violet with the view, as far as its picture's alpha says. On foot, `birdFoot` corrects each pose before it is drawn, so that no
  bill, breast, wing or tail goes into the ground, and `birdStand` keeps them off steps. Nobody sits on a chimney with a fire under it
  (`birdCold`, from `CHSMOKE.CH`). They use their own random numbers (`bR`). To put a
  bird somewhere, set `b.tgt` and `b.perch`, and `b.state = 'fly'`; `b.p` is where its feet are.
- **The bike** (`BIKE`) is a closure module with its own model, physics and interface: `mount`, `dismount`, `step`, `update`,
  `parkHere`, `bell`, `riding`, `roll`. Its reflectors (front, back, the pedals') are retroreflective: their material
  (`retro`) wraps three's `RE_Direct`, so every light, the street lamps' too, sends some of its light straight back, and a
  reflector blazes in its colour only when that light is right behind the eye. Under the smooth face, a normal map of
  corner-cube prisms makes them glint. In our yard and lane it rides on what is laid on the ground (`layerTop`: the lane's
  dirt, the trodden ring round the chestnut, the paths, each a centimetre or two up), not through it. Those layers
  (`flatMat`) are pulled towards the eye mostly by a fixed depth step and only a little by their slope, so seen low
  along the ground they don't draw over the bottom of the tyres.
  **From outside** (O, `BIKE.view`): `ME` loads `models/me.glb` as I come within 12 m of the bike; `poseMe` sets its
  bones each frame from the bike's own saddle, grips and pedals; `outside` keeps the camera behind, short of walls; the season picks the top.
  `face` blinks every few seconds and smiles for the bell (`ME.glad`) and after a second and a half near full speed.
  From my own eyes it is the same body, its head only casting a shadow (`hideHead`), the camera at its eyes (`ME.eye`).
- **The fire and chestnuts.** `fire` and `updateFire` handle the flames, embers, smoke and sparks once you roast. The ground in
  the ring is a low mound (`bedY`) of the trodden earth's texture, its ash, soot and glowing cracks worked out in the shader (`firebed`,
  `glowU`), with charcoal and crumbs lying on it. Chestnuts
  (`NUTs`, `spawnNut`, `updateNuts`) are gathered by walking over them.
- **Snowmen** (`SNOWMEN`, `makeSnowman`, `updateSnowmen`) are built in stages and melt as `S` moves into spring.
- **The calculator** (`calc`) is two programs. `calc/b3-34.js` runs in a worker of its own and is the machine: `Chip` is a К145ИК13xx,
  `Shift` a К145ИР2, `B334` the four of them in their ring, a `sweep` being one pass over the display, 26.9 ms (`SWEEP`, from a
  program timed on a real one in 1983). The page sends it key codes, the Р-Г switch and the power, and gets back twelve numbers for
  the display's places (`calc.d`). Keep it so: the worker is GPL, the page MIT, and they share no code. `feed` holds each key down until the chips have seen it and keeps
  the next waiting; any key stops a running program, and `ЕГГОГ` takes some 4.5 s: that is the microcode, not a fault. In the page, `calc.hit` says which key or switch
  is under the pointer, `calc.press`/`release` sink the key and send it, `calc.key` takes the keyboard while `desk.f` is `'calc'`
  (all but Esc), and `calcCard` is the card. The display's canvas has `userData.live`, or `freeCanvases` would empty it. Opened as a file, the page may not
  start a worker, and the calculator shows π and does nothing.
- **The room.** It holds the desk lamp, the calculator, and the window (`winOpen`). The Easter cactus (`CACTUS.update(age, day)`)
  has an age, `PLANT_A`, that runs on with the year. Its flowers stand on their tips on a short tube and open as stars; one whose
  petals would run into a stem, the pot or a flower open at the same time is turned further up and out, then made a little smaller,
  and left off if it still has no room (its random numbers drawn all the same, so the others keep theirs). The map of the world over
  the sofa (`worldMap`) is drawn from `WORLD`, which `tools/worldmap.py` packs from Natural Earth: the countries of 1984 on Miller's
  projection, cut as Soviet maps cut it, through the Bering Strait (168.5 W), so the Soviet Union is one mass; the Soviet Union pink and the rest in colours their neighbours have not, Moscow, and Rīga on its gulf. The three
  conkers on the sill each rest on their own lowest point. The chess set (`CHESS`) has lathe-turned pieces from `CH_PROF`; `play(dt)`
  replays game 6 of Fischer–Spassky 1972, and `reflect()` mirrors the pieces in the board.
  **A game on it** (`CHESS.GM`, in the chess set's block after the replay). Sitting by the board, the card `#chess` (drawn by `ui()`,
  again only when what is on it changes) takes a side and a level, 1 to 8, and Play (`newGame`). The rules are a chess.js `Chess`
  (`GM.cj`), the source of truth; the board follows it. Every move, the player's or the engine's, goes through `move(uci)`, which plays
  it in chess.js and then hands it to `ply(uci)`, the replay's own mover made general: a capture goes off to the taker's end, castling
  brings the rook round, en passant takes the pawn beside, and a pawn at the far end is lifted off and replaced by one of its side's
  taken pieces of that kind lying there, or else by a spare. The spares, eight queens, rooks, bishops and knights a side, are extra
  instances at the end of each kind's `InstancedMesh`, drawn at zero scale and beyond its `count` until called for, so they cost
  nothing until then. A move made while another is still being drawn waits in `G.queue`: two moves' tracks run together would each
  start from where the pieces stood before either. The engine (`engine()`, a Worker on `stockfish/stockfish-19-lite-single.js`) is
  held back by `LEVELS`: its `Skill Level`, a search depth (and at 7 and 8 a time cap), and at levels 1 and 2 a move now and then at
  random from chess.js's legal moves. Played against each other in Node, each level won 10 to 12 games of 12 from the one below.
  `ask()` sends `position fen` and `go`; answers are matched to requests by `GM.ask`, so one that comes after a resignation or a new
  game is dropped; `reply()` plays it after a moment's thought, never sooner. A click (`choose`) resolves to two squares: that of
  the piece hit and that of the board under the pointer (a tall piece in front can stand over the square meant); a legal
  destination among them is played, else a piece of mine among them is picked up, lifted 9 mm (`lift`). The marks (`MK`, four
  `InstancedMesh`es of a square's quad, Lambert-lit so they darken with the room) show the last move, the piece picked up, a dot
  where it may go, a ring round what it may take, and a red glow under a king in check. Three keeps an `InstancedMesh`'s bounding
  sphere from the first raycast and tests clicks against it, so `place` clears it whenever a piece moves. `goBack` asks
  `CHESS.reset()` first, which during a game declines: Esc gets up and leaves the game as it stands, and `CHESS.seat()` puts the
  eye at my end of the board when I sit down again (further back on a phone held upright, so all eight files fit).
  The brick tower beside the Ferrari (`desk.views.castle`) is the West Tower of Cēsis Castle, 374 bricks laid by the code, course by
  course, from a rule for which studs are filled (`full`): the drum, its openings (`HOLES`), the broken masonry's heights (`HT`)
  and the roof's discs (`R2`). It shares the car's brick shapes (`rbox3`, `slopeBrick`, `studG`) and is one mesh, coloured by
  vertex (63,000 triangles). Its seed was chosen so that every brick is held by another; after changing the shape, check that again.
  The figurine is a glTF loaded after the
  room is built. Each object on the table has a camera preset in `desk.views[k]`, with its orbit limits. The Zenit-3M on the
  bookshelf (`desk.views.zenit`) is built in millimetres and scaled down; its `dmax` keeps the orbit out of the books round its gap
  (`ZEN`), and its metal mirrors an environment of its own, set through `desk.envM` by `CHESS.lod`. Taken off the shelf it is
  `ZENIT`'s (see [My Zenit and the album](#my-zenit-and-the-album)); the album it stands on opens `ALBUM`.
  The books on the shelf are cloth-bound hardbacks (rounded spine, boards proud of the page block, headbands, foil bands, some
  with a label) and a few paperbacks, all in two merged meshes, cloth and pages. Their sizes and colours still come from the world's
  `rng`; their styles from a sequence of their own. A book leans only into a real gap (never the Zenit's), turned about its bottom
  edge until it rests on its neighbour, which then stands; no book is placed where it would run into the case's side. Each title is set from `sdfAtlas`, a single-channel distance-field atlas with one
  cell per title layout, drawn by the cloth material's shader with a smoothstep, so the lettering stays sharp at any distance. An
  invisible box per book in `BOOKS` takes the pointer, and its `userData.glow` lights that book through the shader's `uHi`.
- **St. Gertrude's clock.** `CHURCH_CLOCK(hour)` turns its hands.
- **Hanukkah** (`HK`, in *Hanukkah*). In December (`hkMonth()`), three taps on the sill (`desk.sill`) set it for Hanukkah
  (`hkArrange`): the menorah and the plate of latkes on the sill, the conkers (`desk.nuts`) moved along for them, and the dreidel
  and the kopecks on my table. They are the Hanukkah film's things (`trailer/hanukkah-shots.js`), built in millimetres and
  scaled to metres, at about half the film's density, and only on that first tap (`hkBuild`, under half a second); their canvases
  are released at once with `freeCanvases(group)`. Invisible proxies (material `HK.hitM`) take the pointer: `hkPick()` adds
  them to `pickBook`'s list, and `hkClick` takes the click. A click on the menorah (or a candle), the plate, the dreidel or the
  kopecks looks closer at it, as at the things on my table: its view is `desk.views.hkMen`, `hkPlate`, `hkDr` or `hkKop`. The
  menorah and the plate are looked at standing, like the chess set and the Zenit (`deskHome`), and Esc steps back to where you
  stood (`desk.stand`). The dreidel and the kopecks sit you down at the table, and Esc goes back to the seat's view first.
  These views are `wide`: on a phone held upright `deskView` takes them from further off, so they still fit across. Looking at
  the thing, `hkTap` counts the taps (the sill is tapped as it is, with no view of its own). Three on the menorah stand one more
  candle in it (`HK.n`, up to the eighth night's, with the shamash); three on a candle light it if `hkDark()` (from dusk until
  dawn). Each flame is a shader quad turned to the eye (`hkFlameMat`) with two glow sprites; one `PointLight` (`HK.light`)
  stands at the lit flames' middle. With the window open there is a draft (`HK.draft`: how far open, times how windy the
  weather is, rain or snow the most) and its gusts (`HK.gust`, shared by all nine, as if through the window). The flames
  flutter faster and wider and their tips tear; in a gust they are pressed down, dimmed and bent into the room (`uLean`, the
  draft's way across each quad as it turns to the eye; the quad is 25 mm wide to lean in). Their glows and the light follow
  them. The light is in the scene from load at intensity 0, because a light added later would have every
  material compiled again. At night the candles are mirrored in my window's shut glass (`hkReflect`, `hkReflAt`). Each flame
  and its glows is drawn again faintly at its mirror image across the glass's plane (`HK_GLASS_Z`), sharing the candle's time
  and seed so the two flicker together. The menorah and the candles' wax are drawn again too: the same geometry under one
  mirror matrix (three.js turns the winding round for a negative determinant), with clones of their materials added over the
  view through the glass (`AdditiveBlending`), so their dark is never darker than the night behind. The cat (once it is in
  the room), the cactus (`CACTUS.g`), the plate of latkes and the three conkers (`desk.nuts`) can't all be copied that way: the cat moves, and its fur is a shader
  of its own that a cloned material would lose. So `HK.refl.draw()`, called just before the main render, draws them as they
  are, lit as they are, from the eye's mirror image across the glass (z flips, nothing else does, since the glass is square to
  z) into a HalfFloat render target with one pixel per CSS pixel. They are put on layer 6 for it, and the lights are too. A
  plane at the glass adds that picture over the panes through a projective lookup, a little stronger than the brass (0.5
  against 0.3). The window's bars are nearer the eye, so they hide it where they stand. Its shaders, which are render-target
  variants, are queued in the warm-up when Hanukkah's things are built (`warmAlso(HK.refl.warm())`, one object per entry), and
  the pass draws nothing until the last of them is ready. All of it is seen only from in the room, stronger slantwise, fading
  by day and as the window opens.
  The chess set's lacquer is glossy enough to mirror a light as a spot, so there the one `HK.light` showed as one blob. The
  board's and the pieces' materials (`hkFlamesOn`) leave it out, recognised in the shader by its position (`HKF.one`), and
  instead light themselves from each lit flame on its own: `HKF.pos` and `HKF.col`, set in `hkCandlesAt` with each candle's
  own flicker and draft. Only those few materials pay for the nine extra lights.
  The brass, the dreidel and the coins (`HK.envMats`) mirror `desk.roomEnv` by day and the
  candle-lit room (`HK.env`) by night; the two are the same size, so changing one for the other compiles nothing. With all nine
  lit, `hkCatIn` brings the cat (`cat.where = 'room'`) in by my door, across the room and up onto the sill by the plate, where it
  sits until January (`summonCat` leaves it there). Three taps on the plate feed it a latke (`hkFeedAt`: it turns to the plate,
  bends over it, then licks its chops with a tongue hung on `cat.head`); three on the dreidel spin it (`hkDrSpin`, `hkDrAt`),
  and it falls on any of its four letters. In the morning the candles go out; in January `hkPutAway` hides it all, puts the
  conkers back and sends the cat off to the gardens (`cat.force = 'garden'`), and backs out of any of its close views.
- **My window from the yard** (`hkView`, every frame, and `ROOMPIC`). The front's picture is cut open at the window: a discard on
  `buildingFront`, hooked at load so that opening it compiles nothing. The window's own niche is drawn there (`roomWin`): the wall
  round the opening, the frame, casements and glass, the sill and all that is on it. Leaning out, the room itself is drawn behind
  it. From the yard (`HK.far`) the room is too heavy to draw every frame, so a box behind the sill (`HK.back`) shows a picture of
  it, drawn through the window's opening from my eye (`ROOMPIC`, layer 10). The box's shader looks each point up by where the eye's
  ray meets the room's walls, so between pictures the walls keep their places. It is taken again when I have gone a hundredth of the
  way there, when the light changes, and once a second near by. The first is drawn a few things to a frame, as the room goes to the
  GPU. The glass, from outside, gives back the yard (`glassHome`). The wall round the window is 3 mm behind the front, so from the
  yard its plaster is pushed back in depth (`polygonOffset`), and the niche's shadows are left out of the sun's maps.
  On touch screens and with `?nomirror` no picture is taken: my window is then `homeWin`, a stand-in with a little painted room,
  and only while the menorah is in is the niche drawn, the box plain. `homeWin` and the niche are the same window, never both. The
  Hanukkah film cuts its own hole and sets `ROOMPIC.hold`.
- **New Year trees in the windows** (`XMAS`, `xmasTrees`, `xmasAt`, in *New Year trees in the windows*). From the middle
  of December to the middle of January (`S % 4 < 1/3`) a lit tree stands in four of the house's windows. They are the
  holiday film's trees (`trailer/holiday-shots.js`), with the same windows, seeds and drawing. The front's windows are
  painted on it, so each tree is a panel laid a hair proud of its window. The panel redraws the window as the game does,
  with the tree behind the glass: a day picture in the map, and a night picture (the room and the tree's glow) in the
  emissive map, lit as the front's windows are. Three additive layers of bulbs twinkle over it on the game's clock
  (`timeU`). `xmasAt`, called from the loop, builds the group the first time the season comes round (about 30 ms, once),
  lets its canvases go (`freeCanvases`) and shows it only in the season. The films that draw their own trees (holiday,
  Hanukkah, the cat) are set after mid-January (`S` 0.42–0.45), so the two sets never meet.

## My Zenit and the album

Everything to do with the camera is in *my Zenit*, after the touch controls: `FILMS`; the darkroom, `develop`, run in a worker by
`DARKROOM`; the store, `PHOTOS`; what is written under a print, `photoCaption` and `photoSettings`; the camera, `ZENIT`; and the
album, `ALBUM`.

```mermaid
flowchart TD
    SHELF["the shelf: its card (load a roll, Take it, Rewind)"] --> CARRY["carried: n/36 at the top"]
    CARRY -- "Z, or the camera button" --> UP["at the eye: the finder, the dials"]
    UP -- "every 0.25 s" --> PV["measure(): the middle's distance, read back a frame later"] --> GL["glass(): the canvas's blur and brightness"]
    UP -- "click or Space (B: held)" --> CAP["capture(): drawn into the canvas and read back; the depth pass"]
    CAP --> DEV["develop(), in a worker"] --> DB["PHOTOS (IndexedDB)"]
    CARRY -- "the 36th frame, or Rewind" --> LAB["st.rolls: at the lab, developed at night, printed by morning"]
    LAB & DB --> ALB["ALBUM"]
```

### Carrying it

The Zenit-3M stands on the bookshelf (`desk.zen`, built with the room). Looking at it (`desk.f === 'zenit'`), the card `#zcard`
loads a roll (`load`), takes the camera (`take`: the shelf's model hidden, `Z.carried` set), rewinds a roll before its end
(`rewind`), or opens the album. A click on its place on the shelf while it is carried puts it back (`putBack`). `ZENIT.st()` is
the state kept in `localStorage['kashtan-zenit']`: the roll in the camera (`{ id, film, n }`), the rolls taken out of it
(`rolls`, each `{ id, film, n, stage, t }`), and the dials (`set`).

`canUp()` says whether it can come to the eye: carried, not on the bike, the album shut, no tween or fade running, in any mode
(though not while clambering onto something). `raise()` and `lower()` toggle `body.finder`, which hides the bar and the other
controls and shows `#finder`: a 3:2 frame (`rect()`, as large as fits with room for the caption and the dials), the dark of the
eyepiece round it, the info line (`#finfo`) and the dials (`#fset`). Over 0.3 s `ZENIT.update` narrows `camera.fov` to
`fovFor()`, the angle at which the frame shows just what the Industar-50 sees on a 36 × 24 frame (27° high), and scales
`lodU.d` by the zoom, so the near meshes are drawn as far as they now look. Sitting (`desk.on`), the camera stops orbiting its
target: `raise` reads the eye's direction into `desk.look`, a drag turns that, and `lower` puts `desk.ct` along the last look,
so the eye eases back to the view's target.

### Settings and exposure

The dials are the Zenit-3M's speeds (`SPEEDS`: B, 1/30 to 1/500), the Industar-50's stops (`STOPS`: f/3.5 to f/16) and its
focusing ring (`st.set.ring`, see the next section). With `st.set.auto` the first two follow `TABLE`, the exposure table on the film's box, read from `sceneEV(Z.lp)`. `sceneEV(place)` is the
light as a meter would have read it, in EV at ISO 100 (the Zenit-3M had no meter): by day from the weather and the snow; by
night our dark yard, a lit street or the fire; in my room the larger of the window's light and the lamp's (or the candles').
Below about EV 10 the table has nothing, and it gives 1/30 at f/3.5. While the camera is up, two things are refreshed every
0.3 s: `Z.lp`, whose light it is (`lightOf(describe())`: a thing in my room, such as the chessboard, by the room's light even
with the window behind it), and `Z.br`, whether the camera is rested on something (`braced()`). Turning any dial while by the
table goes over to by hand (`handSet`: the table's speed and aperture, the ring on the step nearest the middle's distance), and
the pill puts all three back on the table.

A picture's error in stops is `sceneEV − ISO − log2(N² / t)`, plus a little noise (more by the table). It is softened (`se`:
far under, the film still catches a little; over, the negative's latitude, then pale) and added to `base(place)`, how much
brighter a rightly exposed print is than the game's own picture of the moment. The sum is the exposure the picture is drawn at,
through `renderer.toneMappingExposure`, so nothing is compiled for it. The darkroom's printer then makes up most of an
under-exposure and some of an over-exposure (`gain`), and the grain coarsens the more it was under.

B is held: the canvas's `pointerdown` (or Space's `keydown`) opens it (`openB`), and letting go shuts it (`closeB`, at least
0.05 s and at most 30 s). The picture is drawn at the close, as one frame, so what moves while it is open is not blurred. Not
braced, a shutter open longer than a hand can hold still is smeared along `shakePath`: about 60 px of drift for a second open,
a straight line for a short smear and a wandering one for a long one.

`braced()` is true in every mode but walking; walking, it is true on a roof, near the chestnut's trunk or the rowan's, and where
any of eight probes 0.75 m round the eye finds a place you can't walk (`walkable`, the walking's own bounds) or a surface
(`surf`) more than 0.9 m above your feet.

### The focusing ring and the ground glass

The ring turns in `RN` = 24 steps even in 1/distance, `ringDist(i) = 0.65 / (1 − i / 24)` metres, 24 being infinity (1e4):
0.65, 0.68, 0.71 … 3.12, 3.9, 5.2, 7.8, 15.6 m, ∞. `ringOf(d)` is the step nearest a distance. Even steps in 1/distance because
the depth of field is about even in it: wide open it spans 2Nc / f² ≈ 0.084 per metre (c = 0.03 mm), and a step is 0.064 per metre, so
anything from 0.65 m to infinity is within half a step, and sharp, at one of them. The marks engraved on the shelf model's ring
are further apart than the depth of field up to 3 m, so the ring does not stop at them. The dial shows two figures (`fDist`,
with a decimal comma in Russian and Latvian). By the table it shows, dimmed, the step nearest the middle's distance; a picture
by the table is focused on that distance itself, as before. A saved `st.set` without `ring` loads with 19 (3.12 m).

The finder shows the focus. While the camera is up, with the mirror down and B shut, `update` marks a measure due every 0.25
s, and `capture` (when there is no picture to take that frame) runs it: `measure()` draws the depth through the lens at 48 × 32
into `DEP.pv`, the finder's own targets, with the same formats as the picture's (`depthDraw`), copies the packed bytes into a
pixel-pack buffer (`o.pbo`) and sets a fence. A frame or two later, when the fence has signalled, `collect()` reads the buffer
(`getBufferSubData`), decodes it (`depthOf`) and sets `Z.fd`, the middle's distance by `focusOf`. It is not read back at once:
a plain `readPixels` held the frame until the GPU had drawn the pass, 3 to 4 ms of it nearly all triangles (7.8 million in the
yard), and one frame in fifteen missed at 60 Hz. Read later, the frames with a measure in them took no longer than the others
(p95 18.1 ms against 17.3 at 1920 × 1080). `glass(dt)` then sets the canvas's CSS filter: by hand, `blur(σ)` with σ a quarter
of the circle the middle makes in the finder, `coc(Z.fd, ringDist(ring), N)` mm on the film times the frame's width over 36
mm, nothing under 0.3 px and at most 12; and `brightness((N / 3.5)^−0.7)`, a third of the stops the lens is closed by (f/16
about a stop and a half darker), since the Industar-50 has no automatic diaphragm. Both ease over 0.15 s, and the filter is
taken off as the camera comes down. `#finder` is drawn over the canvas, so the frame and the dials stay sharp; the blur is
one amount over the whole frame, telling whether the middle is sharp. A CSS filter changes only how the canvas is shown, so a
picture drawn into it and read back is not blurred.

### Taking a picture

A click through the finder sets `Z.pending`, and `ZENIT.capture()` draws the picture in that same frame, before the main render:

1. The camera is set to the lens (`FOV`, aspect 1.5), the pixel ratio raised on small screens (so a print is up to 1800 px
   wide), the viewport set to a 3:2 corner of the canvas, and the scene drawn there at the exposure above, the chess lacquer's
   and the window glass's passes first.
2. The corner is copied out of the canvas into a 2D canvas (`drawImage`) before the page shows the canvas. It is not drawn into
   a render target: in three.js 0.160 a render target without the screen's tone mapping and colour space gets shader variants
   of its own, and the first picture would compile every material in view.
3. The depth pass (`depthMap`) draws the scene again, at half size, into `DEP.pic.rt`, a render target dressed as the screen.
   `isXRRenderTarget` and the screen's colour space make three.js choose the screen's own programs. Its buffers match the
   canvas's (as many samples, RGBA8 colour, depth with stencil as `UnsignedInt248Type`), because ANGLE on Metal builds a
   pipeline for each program and each set of attachment formats: with other formats the first picture rebuilt every pipeline
   in view and stopped the game for 3.4 s on a cold cache, against 57 ms now. A small `ShaderMaterial`, compiled when the
   camera comes up, copies the depth texture into `DEP.pic.rt2` packed into RGB bytes; that is read back, decoded into metres
   and stretched to full size. The shadow maps are not redrawn for it. `dropDepth()` lets it all go, the finder's targets with
   it, when the camera comes down.
4. `focusOf` finds where the middle is: the 30th percentile of the depth in the middle of the frame (the nearer of what is
   there), no nearer than 0.65 m, and infinity beyond 600 m. By the table the lens is focused there; by hand at the ring's
   distance (`P.s`, from `ringSet()`). The first time a picture by hand comes out with the middle's circle over 2 px across on an
   1800 px print, a caption says it would come out soft.
5. The camera and the viewport are put back, and the frame is drawn as usual.

`develop(px, w, h, P)` prints it. It is a self-contained function, so `DARKROOM` runs its source in a worker made from a Blob
(or, where a worker can't be made, on the main thread a moment later). In order: the depth of field (`P.dof`), the shake
(`P.shake`), halation; then for each pixel the lens's softness and darkening towards the corners, the printer's gain, the
first frame's light-struck edge (`P.fog`), the film's curve and the paper (Svema Foto-64 black and white on a warm, contrasty
paper; ORWO NC 19 colour, less saturated, its shadows towards cyan) and the grain; and last the dust and, now and then, a hair.
The depth of field is the thin lens's circle of confusion for 50 mm on a 36 mm-wide frame,
`K = 2500 / (N (s − 50)) · (w / 36) / 2` px per unit of `(d − s) / d`, capped at 40 px on an 1800 px print, worked out in
layers at a half and a quarter of the size with box blurs: the far field drawn only from what is behind (so a sharp thing in
front doesn't bleed into the blur round it), the near field laid over everything round it with soft edges.

The finished picture goes to `PHOTOS.put` as a JPEG, with a 720 px copy for the album's pages (`thumb`) and `meta`:
`describe()`'s place and subject (the biggest thing in the frame, the nearer its middle the better), the date and the time,
`ev` and `err`, and `set` (the speed, the aperture, by the table or not, B, braced, `s` the focus distance, `d` the middle's
distance, and by hand `ring`). By hand, `photoSettings` adds the distance: "1/30 · f/3.5 · 0.82 m · braced".

### The lab and the album

At the 36th frame, or on Rewind, the roll goes into `st.rolls` at the `'lab'` stage. `lab()` moves it to `'dev'` at night by
the game's clock (21:30 to 4:00), with a caption, and to `'printed'` by day from 5:00, with another. A roll left at the lab
more than eight hours of real time is printed when the page next opens. `PHOTOS` is IndexedDB `kashtan-photos`, store `frames`,
keyed `roll:n`; where it can't be opened (a private window), and until a frame is safely in, frames are kept in memory.

`ALBUM` is a book in the DOM (`#album`): leatherette boards, black card leaves turned with CSS transforms, prints in corner
slits (deckled for black and white), each captioned in hand by `photoCaption` in the language of the moment. A click shows a
print large (`#lb`) with its settings line (`photoSettings`, its f-numbers with a decimal comma in Russian and Latvian), Save
(the full JPEG) and Take it out, which asks first, then deletes the frame from IndexedDB, revokes its object URLs and lays the
leaves out again round the gap. While the album is open, `frame()` skips the main render.

## Audio

All sound is in `sfx`, a closure module created when you press Begin. Nothing is sampled: every sound is built from oscillators,
filtered noise and gain envelopes.

- **The graph.** `master` (fading in over five seconds) runs through a compressor to the speakers. The `music` bus feeds a dry gain
  and a convolution reverb, whose impulse is generated noise with a five-second decay. A feedback delay is sent from the bells.
  The `amb` bus (ambience) goes to `master`, with a little into the reverb.
- **Scheduling.** `setInterval(tick, 100)` runs on the audio context's own clock, and each tick schedules whatever falls due in the
  next fraction of a second.
- **Music.** Each season has a mood, `MOODS[floor(S)]`, made of a scale, four chords, a density and a filter cutoff. A pad chord
  starts every nine seconds and lasts twelve, and bell notes wander the scale at random intervals. At night it is darker, quieter
  and sparser.
- **The synagogue.** From about 30 m away, a gain fades the pads out and *Oyfn Pripetshik* in, reaching full strength within
  6 m. The tune is stored in `LAMENT` as bars of melody and chords, played by `violin()` and `strings()`. Inside it, the wind is
  muffled to a fifth and the rain to a quarter, the steps are `stone` on the floor and the ark's platform, `carpet` (hushed) on the bimah and `wood` on the gallery, and
  its doors `creak` open and `thunk` shut.
- **Ambience.** Birdsong plays from spring to autumn by day; besides, each bird that opens its bill is heard from where it is (`birdVoice`, `sfx.bird`); there are crickets on summer nights and a distant crow. Looped
  filtered noise makes the wind (louder up the tree), the rustling leaves, the rain and the fire, each with its gain set from the
  game state. In the room these are muffled unless the window is open.
- **The wind.** The gusts that sway the plants (`windU`) are set by the audio tick. Until Begin, the wind holds at its starting
  value.
- **One-shots.** The game calls `thump`, `step(kind)`, `crunch`, `pop`, `pick`, `meow`, `creak`, `click`, `tick`, `tock`,
  `bell`, `flutter` and `thunk`; the Zenit `shutter`, `load` and `rewind`, and `tick` for a click of its dials; the album
  `page`.

## UI and languages

The DOM overlay is in the HTML at the top of the file:

- `#intro` (the title card)
- `#hudtop` (season and month)
- `#nuts`
- `#caption`
- `#ui`, which holds the context buttons (`#ctx`), the bar (`#bar`, with groups for season, time, weather, view and options) and
  the hint line (`#hint`)
- the touch controls (`#stick`, `#jumpBtn`, `#parkBtn`, `#backBtn`, and `#zenBtn`, which raises the Zenit)
- the cards: `#chess` (a game on Dad's board) and `#zcard` (my Zenit on the shelf)
- `#zen` (the Zenit's frame counter, top right), and `#finder`: the 3:2 frame, its info line `#finfo` and the dials `#fset`
  (`#fdT` the speed, `#fdN` the aperture, `#fdS` the distance, `#fmode` the pill)
- `#album`, the album, with `#lb` for a print looked at large
- `#fade`
- `#lampdbg`

All strings in the code are English. `I18N` maps each English string to `[Russian, Latvian]`, and `tr(s)` translates, falling
back to English. `btn()` keeps a button's English label in `data-en`, so `setLang` can relabel everything. Every caption goes
through `caption(text, hold)`, which translates it and fades it in.

To add a line, write it in English where it is used, then add the same English string as a key in `I18N` with both
translations. If the key is missing, the line shows in English in all three languages.

The language comes from `?lang=`, then `localStorage`, then `navigator.language`, and otherwise defaults to English.

The body's classes say what is on screen, and the CSS lays the overlay out from them: `touch`, `finder` (the Zenit at the eye:
the bar, the pills, the cards and the stick hidden, the caption above the frame), `album`, and `sit` (sitting: on a touch screen
the camera button (`#zenBtn`) goes under the back button, clear of the cards). Phone layouts are checked at several sizes, upright and on their side, for
anything drawn over anything else.

## Devices and memory

- `TOUCH` is true on a touch screen, or with `?touch`. It brings the touch controls and touch hints, and caps the pixel ratio
  at 1.5.
- `PHONE` is true on a touch screen under 600 points across, or with `?phone`. Canvases over 2048 px are redrawn at 2048
  (`phoneSized`), and so is the synagogue's ark's colour picture (22 MB on the GPU rather than 89); the far shadow map is 2048².

An iPhone once ran out of memory loading the page (commit `0795c05`). The fixes are now load-bearing:

- textures are uploaded and their canvases released on the first frame (`freeCanvases`);
- geometry source arrays are emptied once used (`spent`), and the town further out's attribute arrays are let go once uploaded;
- the page reloads when the context is lost (once a minute at most).

The town further out holds about 87 MB of geometry on the GPU and 13 MB in JavaScript (its streets, pavements and lamps,
in the town's meshes); it added about 0.2 s to loading and 0.1 to 0.3 ms to a frame on an M5 Max.

Hanukkah's things are built only when the sill is first set for it, and then hold about 17 MB of geometry; on phones their
canvases are smaller (coin faces 256², the dreidel's sides 256 wide).

The Zenit's depth pass holds two render targets and a readback buffer only while the camera is up (`dropDepth` on lowering).
A picture is at most 1800 px wide, its canvases shrunk to 1×1 once encoded, and the album revokes its object URLs when it
shuts or a print is taken out.

The bays in relief are drawn less far on a phone (20 m whole, 45 m plainer) and on a tablet (34 m, 85 m), and their arrays are let go once
uploaded. On an M5 Max they add about 1 ms to a frame, some 1 to 2 million triangles in a street.

So don't hold on to canvases or vertex arrays after building, and try changes on a phone, or at least with `?phone`.

## Debugging and checking changes

There are no automated tests. Changes are checked by looking at them, either in the browser or in headless screenshots of chosen
states.

**URL parameters.** `?s=` skips the title screen and starts walking. Most other parameters work only together with `s`.

| Parameter | Effect |
|-----------|--------|
| `s=<0..4>` | start in that season, past the title card (use a number: `s=1.6`, not `s=spring`) |
| `tod=<0..1>` | time of day |
| `x=`, `z=`, `yaw=`, `pitch=` | where to start walking, and which way to look (default: on the lane at z = −110, looking up it) |
| `w=fair`, `w=cloudy`, `w=rain` | weather, already fully in effect |
| `m=window`, `m=climb`, `m=lie` | switch to that mode shortly after start |
| `cam=x,y,z,yaw,pitch` | lock the camera to a fixed view; yaw = atan2(−dx, −dz), pitch = atan2(dy, horizontal distance) |
| `noui` | hide the overlay |
| `desk=seat`, `desk=chess`, `desk=<object>` | sit at the table, looking at that object (after `m=window`); `desk=zenit` stands at the shelf by the Zenit's card |
| `zenit=svema`, `zenit=orwo` | the Zenit carried, a roll of that film loaded |
| `window.__k.CHESS` | the chess set from the console: `GM` (the game: `cj`, `side`, `lv`, `on`, `over`), `G` (the board: `at`, `tracks`, `queue`), `move('e2e4')`, `play(dt)` to run its clock by hand |
| `lang=en`, `lang=ru`, `lang=lv`, `phone`, `touch` | language and device class (these work without `s`) |
| `lamps`, `lampb=<k>` | the street-lamp panel, and a brightness multiplier |
| `cactus=<age>`, `wo=1`, `lamp=0` | the cactus's age in seasons, window open, desk lamp off |
| `cat=<episode>` | the cat turns up at once: `tree`, `roofs`, `garden`, `puddle`, `saucer`, or `tom` (the page waits for him to be made; `s=0.95` is his March) |
| `oldcat` | the cat modelled in `index.html` instead of `models/cat.glb` (works without `s`) |
| `oldtown` | the town's houses flat everywhere, their fronts only painted (`KITS` off), for comparison (works without `s`) |
| `oldark` | the synagogue's ark built in `index.html` instead of `models/ark-meshy.glb` (works without `s`) |
| `meshyark=<H>`, `meshyark-hq[=<H>]` | the ark H m high (7.9 by default); `-hq`, the model whole, `models/ark-meshy-hq.glb` (not in the repository); with either, the model is fetched at load, not when the hall is built (`SYN.ark.loading`) |
| `arkmah=<K>`, `noarkmah` | the ark's wood K of the way from Meshy's red to the hall's mahogany (1 by default); Meshy's own materials |
| `oldsyn` | the synagogue the game had before, outside and in, in place of the one after the elevation drawings and the plan (`DRAWN` off; works without `s`). The films are made with it, but for `trailer/make_rebuilt.py`'s. `?drawn`, which showed the new one while it was being built, does nothing now |
| `meshy`, `meshy=u` | the Meshy model of the synagogue, `models/synagogue-meshy.glb` (`MESHY`, `SYN.meshy`), in place of the one the game has: bare, stretched to its plan (1.2 across and up, 1.351 along); `u`, its own proportions (1.2 every way); the yard, its railing and the inside as they are, the model hidden while you are inside |
| `meshyhq` | with `meshy`: the model whole instead, `models/synagogue-meshy-hq.glb` (240 MB, not in the repository), for films |
| `synin=hall`, `gallery`, `ark`, `door`, `enter` | in the synagogue: standing in the hall, on the gallery or before the ark, outside its open doors (held open), or walked in as by three taps (`SYN.debugIn`) |
| `at=syn1`, `syn2`, `syn3`, `syn4` | standing at the synagogue: across the street from its middle doors (its whole front), at its gate, on its steps before the middle doors (where three taps take you in), at the far corner of the crossing before its south-east corner; J's four places (`synSpot`) |
| `*at`, `*log` and others (`catat`, `bushat`, `flowat`, `gladat`, `bulblog`, `catlog`, `bikeride`, `talltap`, `chessct`, …) | place the camera at a given plant or the cat, fast-forward a system, or log its numbers; see the block at the end of *main loop* |

**J.** Not on the controls line, nor in the README: from anywhere (off the bike, up from the desk, away from the window, down from the tree
or a roof, out of the hall) to the synagogue on foot, at the first of `at=`'s four places; J again, while still within 3 m of where it
put you, to the next; Shift+J back to where you were before the first (`synJump`, `synBack`). The captions are in `I18N`.

**Console.** `window.__k` exposes `S`, `TOD`, `setMode`, `setSeason`, `setTime` and `camera`, and the Zenit (`ZENIT`: `raise`,
`lower`, `press`, `dial(k, d)`, `cur()`, `sceneEV(place)`, `braced()`, `st()`, `rolls()`) and the store (`PHOTOS.roll(id)`), and the cat (`cat`, `CM`, the model's clips and state; `updateCat`) and Hanukkah's (`HK`, `hkArrange`, `hkCatIn`, `hkFeed`), the synagogue's (`SYN`: `enter`, `leave`, `stairs`, `door`, `SL`, `G`), and `walkStep`, `cam` and `body` to walk by hand. Several `window.__*` overrides are
read every frame: `__camLock`, `__wk` (wind), `__wt` (shader clock), `__glowk`, `__catFreeze`, `__fallHold`, `__studio`.

**Headless screenshots.** Headless Chrome with software GL works:
`--headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=25000 --screenshot=out.png`, with a
separate `--user-data-dir` for each parallel run. Serve the page from a port other than the one you play on. Rendering on the CPU
is slow (the street-lamp shader can take minutes a frame), so run it in the background and wait for the PNG.

Headless Chrome on the real GPU is far quicker and shows what a player's machine does: `--headless=new --use-angle=metal
--enable-gpu --ignore-gpu-blocklist` on a Mac (ANGLE's Metal backend, the same family as Safari's), driven by Puppeteer. Wrap
`WebGL2RenderingContext.prototype.createProgram` and `requestAnimationFrame` in `evaluateOnNewDocument` to count the shaders
compiled and time the frames. To see what a first visit costs on Metal, start with an empty shader cache: a fresh
`--user-data-dir`, and every fragment shader's text changed a little (a dead `discard` with a number of the run's own), so
nothing already built is reused.

## Things to keep true

- **Keep the world's random stream.** Give new building code its own `mkRng(seed)`, and don't change how often existing code
  calls `rng()`.
- **Apply base hooks before chained ones**, and put every value baked into a shader's text in its cache key.
- **Keep Three.js pinned to 0.160.** The material hooks and the far-shadow patch depend on its exact shader text.
- **Change the dead and flickering lamps in both places** (`LAMP_GLSL` and `LAMP.dead`).
- **Paint textures once, at load.** After the first frame their canvases are gone. What is built later (Hanukkah's things)
  releases its own with `freeCanvases(group)` as soon as it is built.
- **Run seasonal changes through `update(S)`** called from `updateSeasonal`, with `lod()` called per frame.
- **Send every caption and button label through `I18N`**, with Russian and Latvian.
- **Change dimensions in *world layout*.** That is where every other section reads them from.
- **Release what you build.** Call `spent()` on geometry sources, keep no canvases, and remember the phone.
- **Give the cat a new clip in `tools/cat_export.py`'s `CLIPS`,** make `models/cat.glb` again, and play it through `cmPlay`.
  To publish it, commit the new file to `rioffe/kashtan-assets` and run the deploy again (`gh workflow run pages.yml`): a push
  there does not rebuild the site. The
  model's mixer never runs on its own clock: every action's time scale stays 0. Turn its bones by hand only after
  `K.mixer.update(0)` in `catModelPost` (or after `updateCat`, in a film); `posed` undoes it next frame.
- **Keep the synagogue's outside out of its inside.** The inside takes its windows and doorway from the outside (`HOLES`,
  `PICS`, `DOORWAY`), so a window moved outside moves inside too. But nothing built for the outside may reach into the hall's box
  (|u| < 17.3, |v| < 11.3, up to 17.2 m, and the ark's niche, to u −17.97): it would show inside, as the dormers' vaults once did.
- **Never let two faces of the inside share a plane.** A gilt bead, cap or edging whose top is level with the top it trims, or
  two boxes overlapping with a face in common, flicker against each other as the eye moves (z-fighting). Stop a box under the cap
  it carries, sink an edging 4 or 5 mm below the floor it edges, and end one wall where the one it meets begins.
- **Put what stands in my window's niche in `roomWin`, not `room`.** It is the part of the room drawn from the yard while the
  menorah is in.
- **Keep the ground's layers in their order** (see *What lies on the ground*): a new one gets its own height and its own fixed steps of depth.
- **Draw extra passes with the screen's programs and buffers.** A render target with its own tone mapping or colour space
  gets its own shader variants (the first use compiles every material in view); one with buffers of other formats than the
  canvas's makes Metal build every pipeline again. The Zenit draws its picture into the canvas itself and reads it back, and
  its depth pass uses a target dressed as the screen (`isXRRenderTarget`, the screen's colour space, its sample count, RGBA8
  and depth with stencil). Check with the shader count before and after, and on Metal with a cold cache. A pass made every few
  frames, as the finder's measure, is read back through a buffer and a fence a frame later, never with a plain `readPixels`.
- **Keep the finder's input in the capture phase on `window`,** so a click through it is never also a click on the room's
  things or a chess move.
- **Keep the number of lights the same in every view.** Every lit material's shader is compiled for the lights in view, and a
  light inside a group that is hidden and shown (the room, say) changes that count whenever the group appears or disappears.
  The calculator's glow used to live inside the room, and the first trip to my window recompiled every lit material in sight.
  Add a light to `scene` at load with intensity 0, as `HK.light` and the calculator's glow are, and change only its intensity
  and position. To check a change, compare `renderer.info.programs.length` before and after going up to my window: it should go
  up by about one.
