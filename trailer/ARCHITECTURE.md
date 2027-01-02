# Trailer architecture

How the trailer scripts fit together. [README.md](README.md) covers how to run and change them. This file covers
what each part does, what they agree on, and why it's built this way.

## The shape of it

One Python driver plans the cut and orchestrates. Three Node scripts each drive their own headless Chrome running
a lightly patched copy of the game. ffmpeg does all the video and audio work.

```mermaid
flowchart LR
  subgraph driver["make_trailer.py"]
    P["plan_edit()<br>EDIT · DROP · TIMING"] --> J[("work/plan.json")]
    B["build_site()<br>../index.html + one hook line"] --> S[("work/site/")]
    H["serve()<br>http.server on 127.0.0.1"]
    A["assemble()<br>ffmpeg filtergraph"]
  end
  S --> H
  J --> R & U & C
  H --> R & U & C
  R["render.mjs<br>Chrome on a virtual clock"] -->|JPEG per frame| F1["ffmpeg<br>scale down"] --> CL[("work/clips/&lt;shot&gt;.mp4")]
  U["audio.mjs<br>Chrome in real time"] --> W[("work/audio.webm → audio.wav")]
  C["cards.mjs<br>Chrome, HTML → PNG"] --> CA[("work/cards/&lt;card&gt;.png")]
  CL & W & CA --> A --> O[("kashtan-trailer-….mp4")]
```

The stages run one after another: pictures, sound, captions, assembly. They share `work/`, and the sound pass has
to run in real time. Two runs must never use the same work folder at once.

## Processes

| process | started by | lives for | notes |
|---|---|---|---|
| `make_trailer.py` | you | the whole run | Plans the cut, prepares `work/`, starts and stops everything else, runs the final ffmpeg. |
| `python -m http.server` | `serve()` | the whole run | Serves `work/site/` on 127.0.0.1 at a free port (or `--port`). It's stopped in a `finally`, even on failure. |
| `node render.mjs` | the driver | the pictures stage | One headless Chrome (Metal GPU), plus one ffmpeg child per shot fed through a pipe. |
| `node audio.mjs` | the driver | the length of the trailer | One headless Chrome, playing the cut in real time. |
| `node cards.mjs` | the driver | seconds | One headless Chrome, screenshotting HTML. |
| `ffmpeg` | the driver | assembly | One filtergraph: crossfades, overlays, fades, audio processing, final encode. |

Each Chrome gets its own profile in `work/chrome-<tag>`, so no state carries between stages. `lib.mjs` holds what
the three Node scripts share:
- **`loadPuppeteer()`:** uses a local `node_modules/puppeteer` if there is one, else the global install.
- **`launch()`:** starts Chrome with Metal ANGLE, the GPU blocklist ignored and autoplay allowed. `CHROME=…`
  overrides which Chrome.
- **`openGame()`:** opens the game, waits for it to start, then lets it settle for 6 s.
- **`SHIM`:** the virtual clock (below), injected before any page script by `render.mjs` and by Watch the Birdie!'s
  `photo-prints.mjs`, which has to play its shots exactly as `render.mjs` will.

## The contract: `work/plan.json`

The driver decides everything once and writes it down. The scripts read only this file, plus `shots.js` and
`cards.mjs`.

| field | meaning |
|---|---|
| `width`, `height`, `fps` | the output frame and rate |
| `supersample` | the device pixel ratio the frames are drawn at, 1 to 2, capped by Chrome's buffer limit |
| `layout` | `landscape`, `scope`, `portrait` or `square`, chosen from the aspect ratio |
| `jpegq` | JPEG quality of the frames passed from Chrome to ffmpeg (0.94, or 0.97 with `--best`) |
| `port`, `site` | where the patched game is served from, and its folder |
| `xf`, `total` | the default crossfade and the exact length |
| `shots[]` | per shot: `name`, `frames`, `dur`, `start` (on the trailer's timeline), `xf` (fade in from the previous shot), `move` (fraction of the shot over which the camera moves; after that it holds), `card` |
| `cards[]` | per caption: `card`, `in`, `out`, `fade` (seconds on the trailer's timeline) |
| `shotFiles` | (holiday promo and the films after it) the shot files to load, in order: `['shots.js', 'holiday-shots.js', 'hair.js']`; A Year on the Orlyonok adds `bike-shots.js` after them; My Room loads `['shots.js', 'room-shots.js']`, The Four Seasons `['shots.js', 'seasons-shots.js']`. Absent means `shots.js` alone |
| `gameMusic` | (holiday promo) `false`: the sound pass turns the game's own music off and lets its sound come up for 5.5 s before recording |
| `music` | (holiday promo, A Life of a Cat, Happy Hanukkah!, Five Blocks Out, the landmarks, the yard's films, A Year on the Orlyonok, My Room, The Four Seasons) `bpm`, `bars`, `tail` and `out` (The Four Seasons: its `notes`, `sections`, `total` and `soundfont` instead) for `music.mjs`, `cat-music.mjs`, `hanukkah-music.mjs`, `arch-music.mjs`, `landmark-music.mjs`, `yard-music.mjs`, `bike-music.mjs`, `room-music.mjs` or `seasons-music.mjs` (and `beats` to a bar; `film`, for the landmarks and the yard's films) |
| `shots[].bar0`, `.lead` | (holiday promo, A Year on the Orlyonok) the bar a shot starts on, and how many seconds before that bar its first frame is (half a dissolve) |
| `lang` | (holiday promo) `en`, `ru` or `lv`: the end card's words (`HOLIDAY` in `cards.mjs`), and the game's language (`openGame` adds `&lang=` to its address) |
| `newCat` | (A Life of a Cat, Happy Hanukkah!, with `--new-cat`) `true`: the game's new cat, the model in `models/cat.glb`; `openGame` waits for it to load and stops if it did not. Absent or `false`: the game is opened with `oldcat`, the cat modelled in `index.html`, as every film was made |

The holiday promo (`make_holiday.py`) writes the same file with these extras. `SHOT_BEGIN(i, s)` gets the shot's
plan entry as its second argument, so a shot cut to music knows where it falls in it. `assemble()` cuts instead of
crossfading where a shot's `xf` is 0, and with `music` mixes the recorded game sound under that WAV.

## The game side

### The patched copy

`build_site()` copies `../index.html` into `work/site/` and inserts one line just before the game starts its frame
loop. In essence:

```js
window.__T = new Proxy({}, { get: (_, k) => eval(k), set: (_, k, v) => eval(k + ' = v') });
```

The game is a single ES module, and its variables live in module scope. A direct `eval` inside that module can
read and assign them, so `T.S = 1.65` sets the game's own season, and `T.cat`, `T.fire`, `T.CHESS` or
`T.tallHouse()` work as they do in the game's own code. Nothing else in the game is changed. `models/` and `textures/` are symlinks
to the real ones (the cat's model; the synagogue's parochet and marble).

The game is opened with its debug switches `?s=1.62&tod=0.36&noui&oldcat`. `s` skips the title screen and marks the game
started (without starting its audio). `noui` hides every DOM overlay, leaving only the canvas. `oldcat` puts in the cat
modelled in `index.html`, which every film was made with; it is left off when the plan asks for the new cat (`newCat`).

### Three hooks in the game's frame loop

- **`window.__camLock`** is read at the end of every frame, just before rendering. If set, it returns
  `[position, yaw, pitch]` and the camera is put there. Shots drive the camera through it.
- **`window.__shadowAt`**, if set, holds the sun's near shadow map (96 m across) centred over that point instead
  of 18 m ahead of the player. An orbit shot sets it so the map's edge doesn't sweep across what it looks at.
  `world()` clears it.
- **`mode = 'free'`** is a mode none of the game's movement code handles. With it the walking, climbing and window
  logic leave the camera alone. The exceptions:
  - **`window`:** desk shots use it, because the desk lamp lights the room only in that mode.
  - **`walk`:** the bike shot uses it, because the bike steers and carries the eye.

### `shots.js`

This runs in the page after load. It defines:

- **`SHOTS[]`**, entries of `{ name, setup(), cam(u), warm?, acam(u)? }`.
  - **`setup()`:** puts the world in the state the shot needs. It always starts with `world({...})`, which sets
    season, time of day, weather and lens, and resets every transient thing a previous shot could leave behind:
    falling leaves, conkers, the fire, snowmen, the cat, held keys, the window, the lamp.
  - **`cam(u)`:** gives the camera at $u \in [0, 1]$.
  - **`warm`:** frames, counted at 30 fps, to run before the first kept frame.
  - **`acam(u)`:** where the sound pass listens from, if not from where the shot looks.
- **`SHOT_BEGIN(i)`** and **`SHOT_END()`**. These run setup, install the `__camLock` closure, and tidy up after a
  shot (keys released, bike parked, near plane back).
- **`__setU(u, f)`**. The Node side calls it before each step to tell the camera closure where in the shot it is.
- **Camera helpers:** `look`, `vmix`, `ease`, `orbit`, `tiltUp`.
- **`world()`**, which also sets the lens per layout (see below).
- **`A()`**. It's true during the sound pass, where a few shots behave differently: the chess game isn't started,
  and the bike rings its bell.

`shots.js` knows nothing about durations. A shot only knows `u`, so the planner can stretch or shrink it freely.

## Planning the cut: `plan_edit()`

There are four inputs:
- **`EDIT`:** the shots in order, each with a natural length, a caption, and whether it belongs to the extended cut
  only.
- **`DROP`:** the order in which shots leave.
- **`TIMING`:** per-shot `hold` and slow `fade`.
- **`XF`**, the 0.6 s default crossfade.

Each shot contributes stretchable seconds `d·k`, where `k` is one factor shared by the whole cut, plus fixed
seconds:
- **Its own hold and slow fade-out**, from `TIMING`.
- **Extra time after a slow fade.** If the shot before it fades in slowly, it gets `fade − XF` more, so the long
  crossfade doesn't eat into its own time on screen (or its caption).

Shots overlap by the crossfade into the next one:

$$\text{total} = k\sum_i d_i + \sum_i \text{fixed}_i - \sum_{i<n} \text{fade}_i$$

The planner works in four steps:

1. **Drop.** Walk `DROP`. An extended-only shot stays only if every shot still fits at full length (`k = 1`). A
   standard shot stays as long as everything fits at $k \ge$ `MIN_STRETCH` (0.85). So up to the standard cut's natural
   length you get exactly the standard cut. Above it, extended shots join one by one, and below it, standard shots
   leave one by one.
2. **Stretch.** Solve the formula for `k` so the total comes out at the requested duration.
3. **Frames.** Each shot gets `round(seconds · fps)` frames. The rounding remainder is carried into the next shot,
   so the total lands on the exact length, not a few hundred milliseconds off.
4. **Captions.** A caption comes in once the fade into its shot is over and leaves as the next shot starts to fade
   in. If that leaves it less than `MIN_CAPTION` (2 s), it's dropped. The title card comes in at 43% of the last
   shot and stays to the end.

The planner is pure Python with no I/O, so `plan_edit(duration, fps)` can be called on its own to check a cut
without rendering anything.

## The pictures: `render.mjs`

### The virtual clock

Before any page script runs, `render.mjs` injects a shim:
- **`performance.now()`** returns `base + vt` once the virtual clock is on.
- **`requestAnimationFrame`** queues its callback instead of handing it to the browser.
- **`__step(ms)`** advances `vt` and runs the queued callbacks, which draws exactly one game frame.

The game's own clock (`THREE.Clock`) reads `performance.now()`. So every frame is exactly 1/fps after the last,
however long it took to draw: 5 ms or 500 ms gives the same motion. When the virtual clock takes over, any frame
the browser was about to draw is handed to the queue. Otherwise the first step after loading drew nothing and the
first frame came out black.

The game's timers (`setTimeout`, captions, fades) still run on real time. In the trailer, `noui` hides their DOM
output and no shot depends on them. *Watch the Birdie!*'s shots taken off the page show the game's own overlays,
so any game timer that changes one must be over before the shot begins. Otherwise it goes off between a frame's step
and its screenshot, and that one frame shows it. The album turns its cover 450 ms after it opens and puts the cover
under the other leaves 950 ms later, so in one render the cover vanished for a frame. `phAlbum` now waits for both.

### Per shot

1. **`SHOT_BEGIN(i)`**, then `warm × fps/30` steps that aren't kept.
2. **For each frame `f`:**
   - `u = min(1, (f / (frames−1)) / move)`, so the camera finishes its move at `move` and holds after.
   - `__setU(u)`, then `__step(1000/fps)`.
   - The canvas is read with `toDataURL('image/jpeg', jpegq)` in the same task as the draw, before the browser
     composites and clears it.
   - A 32×18 probe checks the frame isn't wholly black. If it is, it's drawn again, up to three times.
3. **The JPEG goes down a pipe** to an ffmpeg process per shot: `image2pipe` (MJPEG) in, Lanczos scaling from
   `width·supersample` to `width`, then x264 at CRF 6, 4:4:4, `veryfast` into `work/clips/<shot>.mp4`. Near-lossless,
   so the only real compression is the final encode.
4. **`SHOT_END()`.**

`stills` mode runs the same loop but keeps only frames `0`, the middle and the last, as JPEGs in `work/stills/`. The
driver then tiles them into contact sheets.

### DOM shots

The canvas has only the 3D scene. A shot that shows the game's own HTML over it, such as Watch the Birdie!'s finder and
dials, the prints dealt over the finder, or the album, sets `dom: true`. Its frames are taken with `page.screenshot` as
JPEG (at the plan's quality, `optimizeForSpeed`) after the same `__step`, so the page is composited with the canvas
under it. The shot must undo `noui`'s rule that hides everything but the canvas, and show only what belongs in the
picture. Transitions and animations must be off, because they run on the browser's clock, not the virtual one. The shot
sets every changing style itself, from `u`. Screenshots are slower than reading the canvas: at 1080p drawn
at 2×, a DOM shot took about 95 ms a frame, and a canvas shot about 50. The black-frame probe doesn't apply to them.

## The film's own pictures: `photo-prints.mjs`

Watch the Birdie! shows the prints the game's Zenit makes. `photo-prints.mjs` makes them before the pictures stage, in
its own Chrome at 1920×1080 and device scale 2, so the game draws them at 1800 px as on a large screen. For each
entry in `PRINTS` (in `photo-shots.js`), `PHOTO_TAKE` does this:

1. It begins the shot the print is taken in, as `render.mjs` would, with the cut's own timing from `plan.every`. Or,
   for a print with no shot, it runs the entry's own setup and view.
2. It steps the shot frame by frame up to the shutter's moment.
3. It seeds `Math.random`, deletes any earlier frame with the same key from the game's store, and sets the game's
   `ZENIT.Z.pending` with the entry's film, frame and settings, so the game's `capture()` draws the picture in the next
   frame and its darkroom worker prints it.
4. It waits for the frame to appear in `PHOTOS` and reads it back.

Each print goes into `work/photo/prints/` as `<id>.jpg`, `<id>-t.jpg` (the album's copy) and `<id>.json` (the game's
`meta`, for the captions). The json has a key: the entry and its shot's code. If the key hasn't changed, the print is
kept on the next run. The shots then fetch the prints from `site/prints`, a link to that folder. The album shot gives
the game's `PHOTOS` the same frames and opens the game's own album, so its captions are the game's own, in the film's
language.

## The sound: `audio.mjs`

The game's music is generative. It schedules notes on the Web Audio clock from a 100 ms `setInterval` and can't be
stepped, so the sound pass plays the cut through once in real time at a small viewport:

- **The tap.** Before the page loads, `AudioNode.prototype.connect` is wrapped. Whenever the game connects
  something to the speakers, the same node is also connected to a `MediaStreamAudioDestinationNode`. A
  `MediaRecorder` records that stream as 320 kbit/s Opus.
- **The timeline.** The plan's start times are followed on the wall clock. Each shot is switched in at the middle
  of its crossfade, and a 30 ms interval keeps `u` in step with the shot's progress. Shots with `acam` are heard
  from that position instead. The church, clock and synagogue use it to put the listener by the synagogue, whose
  violin the game plays when you come near.
- **Output.** At the end the recording comes back to Node as base64 and is written to `audio.webm`. The driver
  converts it to `audio.wav`.

The pictures and the sound come from two separate runs of the game. They agree on the scene (season, weather,
place), so ambient sounds like rain, birds and the fire follow the cut. They don't agree sample for sample, and
don't need to.

## The words: `cards.mjs`

Each caption is HTML, written as `card.html` into the served site so Google Fonts load the same way as in the game.
Chrome screenshots it with a transparent background. There are two layouts:

- **Wide** (landscape and scope): laid out for 1920×1080 and fitted to the frame. Chrome draws it larger with
  `deviceScaleFactor` for big frames; ffmpeg scales it down for small ones.
- **Tall** (portrait and square): laid out 1080 wide, with larger type. Line breaks are removed so the text wraps
  to fit, and everything stays clear of the phone apps' own overlays.

Fonts are loaded explicitly and checked. If they didn't load, the card is still made and the script says so.

## Putting it together: `assemble()`

One ffmpeg run, one filtergraph (two runs with a poster):

- **Video:**
  - Each clip is normalised (`settb`, `fps`, `setpts`).
  - The clips are chained with `xfade`, each starting at its planned `start`, each lasting its own `xf`.
  - The chain is trimmed to `total`.
  - Each card is looped to the trailer's length, its alpha faded in and out, and overlaid only between `in` and
    `out`.
  - A global fade from and to black, then the output pixel format.
  - **The poster** (`poster_time()`; on unless `--no-poster`), for the players and sites that show a video's first
    frame: a first run takes the finished frame at the poster's time, raw, decoding only up to it; the main run pads the
    film with a frame at its start (`tpad`) and lays the still over it (`overlay`). `concat` would not do: it takes a
    one-frame segment to last no time at all.
- **Audio:** trimmed to the trailer, then a gentle compressor, `loudnorm` to −16 LUFS (true peak −1.5 dB), and fades
  in and out; with a poster, a frame's worth of samples later.
- **Encoding:**
  - **H.264** by default: High profile, `slow`, CRF 16. With `--best`: `slower`, `film` tuning, CRF 12.
  - **HEVC** (10-bit Main 10, tagged `hvc1`, x265 `slow`) for frames larger than H.264 plays on most machines,
    above 4096×2304.
  - Every output is tagged BT.709, with the header at the front of the file (`+faststart`).

## Layouts and lenses

The layout is chosen from the frame's aspect ratio. It decides the caption layout (`cards.mjs`) and the lens
(`world()` in `shots.js`):

| layout | aspect | captions | lens |
|---|---|---|---|
| landscape | wider than tall, up to 2.1:1 | wide | the shot's `fov` (vertical, for 16:9) |
| scope | wider than 2.1:1 | wide | the same `fov`, or `scopeFov`: as much above and below as 16:9, far more to the sides |
| portrait, square | as tall as wide, or taller | tall | `tallFov`, or 1.3× `fov`, capped at 75° |

The camera's `fov` is vertical, so the same lens sees a different amount across at each aspect ratio. A scope frame
keeps the 16:9 lens: the 16:9 frame widened, with the same height of view, so whatever a shot frames from top to
bottom (a spire, a gable) stays in. A tall frame at the 16:9 lens would be tunnel-like, so it gets a wider one.

## What is and isn't reproducible

- **Reproducible:** timing. Every frame is at its exact time, every shot starts at its planned frame, and the cut
  is the same length every run.
- **Not reproducible:**
  - **Some of what happens in a shot.** The game uses its own random numbers: which branch the cat picks, where
    conkers fall, how leaves tumble.
  - **The music.** It's generative, so every sound pass is a new performance.

`--stills` shows what a run will look like before committing to a full render.

## Things that bit, and the rules they left

- **The desk lamp lights the room only in `window` mode.** Room shots must use `mode: 'window'`.
- **The first frame after the game loads could be black.** The virtual clock now takes over the pending frame, and
  a black frame is redrawn.
- **Every shot must undo the last.** Falling leaves, conkers, the fire, snowmen, a cat mid-episode or a held key
  leak into the next shot. `world()` resets them all.
- **A slow crossfade overlaps the next shot.** The planner lengthens that shot to make up for it.
- **A camera must stand where a person could.** The synagogue's first camera stood inside a house across the street;
  in 16:9 the wall seen from inside was a sliver at the edge, and the wider scope frame showed it plainly. Check
  new cameras against the town's blocks, not just the view.
- **The sound pass is live.** Nothing CPU-heavy should run beside it. The pictures stage doesn't mind contention;
  it only gets slower.
- **H.264 has a frame-size ceiling** in practice (4096×2304 on most decoders, including Apple's), which is why HEVC
  is used above it.
- **Chrome won't draw more than an 8K frame's worth of pixels.** A WebGL drawing buffer may be up to 16384 on a side,
  but Chrome grants at most 7680×4320 worth of pixels (33.2 million). Asked for more, it quietly hands back a smaller
  buffer, and the game, drawing to the whole canvas, shows only the lower left of every frame: the first 5160×2160
  masters, supersampled 2× (10320×4320), were cropped that way. The driver caps the supersampling to fit
  (5160×2160 is drawn at 1.72×, 8875×3715), and `render.mjs` refuses to start if the buffer is smaller than the
  canvas. A blank test canvas got the full size, so test with the game's own.
- **Chrome's tile memory has to be raised for a big frame taken off the page.** A page's layers get 512 MB of tiles
  (1 GB on a 4K-wide screen). At 8875×3715 each of *Watch the Birdie!*'s full-screen overlays (the finder's surround,
  a print, the album) needs about 132 MB, and past the budget some tiles were never drawn. The screenshot showed the
  game's canvas through them, in strips and blocks. In a render of the first four shots, dozens of the 1440 frames
  had them. `launch` passes `--force-gpu-mem-available-mb=4096`, and the same four shots came out without one. At
  1920×1080 (3840×2160) a layer is 33 MB, so those renders never had them.

- **The new cat is played, not posed.** The old cat is parts the films set by hand (`cat.head`, `cat.F`, `cat.eyes`);
  the new one is a skinned model whose clips the game plays (`cat.model`, `CM`). So with `--new-cat` the films ask the game
  instead: what it looks at (`CM.lookP`, turned to at `CM.lookK`, at once on a cut with `CM.lookSnap`), and to sit calmly
  (`CM.calm`: no washing a paw, its head down at it, which the look pulled up off the paw, twisted; and no yawning, its eyes
  narrowed). What the game cannot do is done on the bones after its update, on the pose its clips give: the
  paw at the dreidel (`hnIK`, a two-bone solve) and the lick (`hnLickNew`: the jaw, the tongue's three bones, the eyelids).
  The game undoes it before the next frame's clips (see ARCHITECTURE.md, *Actors*, the cat), so a frame drawn twice
  does not do it twice.

## Where to change what

| to change | look at |
|---|---|
| which shots, their order, length, captions | `EDIT`, `DROP`, `TIMING` in `make_trailer.py` |
| a camera, or the state of the world in a shot | `SHOTS` in `shots.js` |
| a caption's words or type | `CARDS` and the CSS in `cards.mjs` |
| how frames are captured | `render.mjs` |
| how the sound is captured | `audio.mjs` |
| transitions, overlays, loudness, encoding | `assemble()` in `make_trailer.py` |
| a new layout | `layout` in `main()`, `world()` in `shots.js`, the CSS choice in `cards.mjs` |
| where the trailer hooks into the game | `anchor` in `build_site()` |
| the holiday promo's shots, in bars | `EDIT`, `CARDS` in `make_holiday.py` |
| its snowmen, the ride's path and timing, its cameras | `SPOTS`, `RIDE_PTS`, `RIDE_KEYS`, `HSHOTS` in `holiday-shots.js` |
| the rider's face and hat, the trees in the windows | `FACE`, `HAT`, `XMAS` in `holiday-shots.js`; the strand hair in `hair.js` |
| the holiday card's words, by language | `HOLIDAY` in `cards.mjs` |
| its music | `music.mjs` (the score and the instruments) |
| Happy Hanukkah!'s shots, in bars, and its words | `EDIT`, `CARDS` in `make_hanukkah.py`; `HANUKKAHW` in `cards.mjs` |
| the menorah, the candles, the dreidel, the latkes, and each night's cameras | `menorah`, `candles`, `dreidel`, `latkes`, `HSHOTS_HN` in `hanukkah-shots.js` |
| its music | `hanukkah-music.mjs` |
| Carnival in Kashtan's shots, in bars, and its words | `EDIT`, `CARDS` in `make_carnival.py`; `CARNIVALW` in `cards.mjs` |
| the snowmen's dances and costumes, the cats' tracks, the cameras | `manP`, `DRESS`, `buildTracks`, `CSHOTS` in `carnival-shots.js` |
| the cats' coats, their extra clips | `packCoats` in `carnival-shots.js`; `CLIPS` in `cat_clips.py` (Blender, on the pack) |
| its music | `carnival_music.py` (the score itself is the ABC in `carnival-script.md`) |
| A Life of a Cat's shots, in bars, and its words | `EDIT`, `CARDS` in `make_cat.py`; `CATW` in `cards.mjs` |
| what the cat does in each shot, and the cameras | `CSHOTS` in `cat-shots.js` |
| its music | `cat-music.mjs` |
| Five Blocks Out's shots, in bars, and its words | `EDIT`, `CARDS` in `make_arch.py`; `ARCHW` in `cards.mjs` |
| its houses, the time of day of each shot, the cameras, how far out the town is in relief for it | `HSE`, `ASHOTS`, `piece`, the `KITS.reach` line in `arch-shots.js` |
| its options to choose the houses from, and the framing they share with the film | `AOPT`, `frontPath`, `fovOf`, `alongShot` in `arch-shots.js`; `plan_options`, `assemble_options` in `make_arch.py` |
| its music | `arch-music.mjs` (and `--midi`, for `make_arch.py --synth fluidsynth`) |
| the landmarks' films: their shots, in bars, and their words | `FILMS` in `make_landmarks.py`; `LANDW` in `cards.mjs` |
| their seasons, times of day and cameras | `LSHOTS` in `landmark-shots.js` |
| their music | `landmark-music.mjs` (the organ and bells; the violin, strings and harp) |
| Inside the Great Choral Synagogue's shots, in bars, and its words | `EDIT`, `CARDS` in `make_inside.py`; `INSIDEW` in `cards.mjs` |
| the hall's lighting and doors in each shot, the cameras (a shot's `tall` camera in a tall frame) | `inside`, `held`, `ISHOTS` in `inside-shots.js` |
| its music | `inside_music.py` (the tune, its lines and the harmony as data; `arrange` the parts; `PARTS` each one's General MIDI instrument) |
| The Great Choral Synagogue, built anew: its shots, in bars, and its words | `EDIT`, `CARDS` in `make_rebuilt.py`; `REBW` in `cards.mjs` |
| its light outside and in, the cameras | `outside`, `indoors`, `glow`, `RSHOTS` in `rebuilt-shots.js` (after `inside-shots.js`); its music is `inside_music.py`'s |
| the yard's films: their shots, in bars, and their words | `FILMS` in `make_yard.py`; `YARDW` in `cards.mjs` |
| each flower's season, the tree's year, the cameras | `YSHOTS` in `yard-shots.js` |
| their music | `yard-music.mjs` (the pastoral; the piano and strings) |
| A Year on the Orlyonok: its shots, in bars, and its words | `FILM` in `make_bike.py`; `BIKEW` in `cards.mjs` |
| its rides, the spray, the cameras | `mkRide`, `spray` and `BSHOTS` in `bike-shots.js`; the strand hair in `hair.js` |
| its music | `bike-music.mjs` |
| My Room: its shots, in bars, and its words | `FILM` in `make_room.py`; `ROOMW` in `cards.mjs` |
| the room, its treasures, the seasons, the cameras | `room()`, `RM`, `RSHOTS` in `room-shots.js` |
| its music | `room-music.mjs` |
| Watch the Birdie!: its shots, in bars, its words, its FluidSynth band | `FILM`, `FLUID` in `make_photo.py`; `PHOTOW` in `cards.mjs` |
| the prints it shows: which shot and moment, the film, the settings | `PRINTS` in `photo-shots.js`; `photo-prints.mjs` |
| the finder's timeline, the prints dealt, the darkroom, the album's leaves, the cameras | `phFinder`, `phDeal`, `phDark`, `phLeaves`, `PSHOTS` in `photo-shots.js` |
| its music | `photo-music.mjs` (and `--midi`, for `make_photo.py --synth fluidsynth`) |
| The Four Seasons: its excerpts of Vivaldi, the shots on their bar lines, and its words | `SEGMENTS` in `make_seasons.py`; `SEASONSW` in `cards.mjs` |
| the seasons, the tree's one frame, the cameras | `FS`, `treeCam`, `FSHOTS` in `seasons-shots.js` |
| its music: the scores' notes through a SoundFont's samples | `fluid_music` and `FLUID` (each part's channel, instrument, level and place) in `make_seasons.py`, played by FluidSynth; or, with `--synth web`, `seasons-music.mjs` (`PARTS`) and `sf2.mjs`; `smf.py` |
