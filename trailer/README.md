# Kashtan trailer

These scripts make the Kashtan trailer straight from the game: any size, any length, with the game's own music.
`make_trailer.py` is the one to run. It renders the shots in headless Chrome, records the soundtrack live, sets
the captions in the game's type and puts it all together with ffmpeg. [ARCHITECTURE.md](ARCHITECTURE.md) explains
how the parts fit together.

The videos aren't kept in the repository (`.gitignore` leaves out `*.mp4` and `work/`). These commands make the
current ones. The music is generative, so it's never quite the same twice.

| video | command |
|---|---|
| standard cut, 1080p, 69.8 s | `python3 make_trailer.py --size 1080p --duration 69.8` |
| Instagram Reel, 30 s | `python3 make_trailer.py --size 1080x1920 --duration 30 --crf 18` |
| extended cut, 4K, 104 s | `python3 make_trailer.py --size 4k --duration 104 --crf 18` |
| extended cut, 2.39:1 master | `python3 make_trailer.py --size 3840x1608 --duration 104 --best` |
| extended cut, 2.39:1 master, 2160 high | `python3 make_trailer.py --size 5160x2160 --duration 104 --best` (HEVC) |
| YouTube copy of the 4K cut | see [For YouTube](#for-youtube) |
| holiday promo, 1080p, 51 s | `python3 make_holiday.py`, `--lang ru` or `--lang lv` for the end card in Russian or Latvian (see [The holiday promo](#the-holiday-promo)) |
| Happy Hanukkah!, 1080p, 57 s | `python3 make_hanukkah.py`, `--lang ru` or `--lang lv` for the words in Russian or Latvian (see [Happy Hanukkah!](#happy-hanukkah)) |
| Carnival in Kashtan, 1080p, 114 s | `python3 make_carnival.py`, `--lang ru` or `--lang lv` for the words in Russian or Latvian (see [Carnival in Kashtan](#carnival-in-kashtan)) |
| A Life of a Cat, 1080p, 65 s | `python3 make_cat.py`, `--lang ru` or `--lang lv` for the words in Russian or Latvian (see [A Life of a Cat](#a-life-of-a-cat)) |
| Five Blocks Out, 1080p, 190 s | `python3 make_arch.py`, `--lang ru` or `--lang lv` likewise (see [Five Blocks Out](#five-blocks-out)) |
| St. Gertrude's, 1080p, 107 s; the Great Choral Synagogue, 98 s | `python3 make_landmarks.py --film church` or `--film synagogue` (see [The landmarks](#the-landmarks)) |
| Inside the Great Choral Synagogue, 1080p, 120 s | `python3 make_inside.py`, `--lang ru` or `--lang lv` for the words in Russian or Latvian (see [Inside the Great Choral Synagogue](#inside-the-great-choral-synagogue)) |
| The Great Choral Synagogue, built anew, 1080p, 120 s | `python3 make_rebuilt.py`, `--lang ru` or `--lang lv` likewise (see [The Great Choral Synagogue, built anew](#the-great-choral-synagogue-built-anew)) |
| The Old Ladies' Gardens, 1080p, 95 s; Our Chestnut, 110 s | `python3 make_yard.py --film gardens` or `--film chestnut` (see [The yard's films](#the-yards-films)) |
| A Year on the Orlyonok, 1080p, 100 s | `python3 make_bike.py`, `--lang ru` or `--lang lv` for the words in Russian or Latvian (see [A Year on the Orlyonok](#a-year-on-the-orlyonok)) |
| My Room, 1080p, 111 s | `python3 make_room.py`, `--lang ru` or `--lang lv` likewise (see [My Room](#my-room)) |
| The Four Seasons, 1080p, 120 s | `python3 make_seasons.py`, `--lang ru` or `--lang lv` likewise (see [The Four Seasons](#the-four-seasons)) |
| Watch the Birdie!, 1080p, 116 s | `python3 make_photo.py`, `--lang ru` or `--lang lv` likewise (see [Watch the Birdie!](#watch-the-birdie)) |
| Symphony "Kashtan", 20 min: the music; its film, 1080p | `python3 make_symphony.py --movement all`, or `--movement 1` to `6`, or a comma-separated list of them, for one or more movements; `python3 make_symphony.py --video` for the film (see [The symphony](#the-symphony)) |

## What you need

- **macOS with Google Chrome.** Chrome draws the frames on the GPU through Metal. To use another Chrome, set
  `CHROME=/path/to/chrome`.
- **Node 18+ and puppeteer.** Either `npm i -g puppeteer` or a `node_modules/puppeteer` next to these scripts.
- **ffmpeg** with libx264.
- **Python 3.**
- **Internet access.** The game loads Three.js from unpkg, and the captions use Google Fonts.

The game itself (`../index.html`) is never changed. The scripts work on a copy of it in `work/site/`.

## Making a trailer

```sh
cd trailer
python3 make_trailer.py --size 1920x1080 --duration 60            # -> kashtan-trailer-1920x1080-landscape-60s.mp4
python3 make_trailer.py --size 4k --duration 104 --crf 18         # the extended cut in 4K: all 25 shots
python3 make_trailer.py --size 3840x1608 --duration 104 --best    # the same at 2.39:1, at the highest quality
python3 make_trailer.py --size 1080x1920 --duration 30 --crf 18   # an Instagram Reel -> kashtan-trailer-1080x1920-portrait-30s.mp4
python3 make_trailer.py --size 720p --duration 30 --stills        # look at the shots first (see below)
```

| option | default | |
|---|---|---|
| `--size` | `1920x1080` | `WIDTHxHEIGHT`, or `720p`, `1080p`, `1440p`, `4k` (also `2160p`) |
| `--duration` | `60` | length in seconds (8 at least) |
| `--fps` | `30` | frames per second. `60` for smoother motion: twice the frames to draw (A Life of a Cat at 1080p took 6½ minutes instead of 4), and a file about a fifth bigger (157 MB instead of 131). Anything but 30 goes in the name (`-60fps`). The shots don't depend on it: they are timed in seconds, and the game's clock steps 1/fps a frame. |
| `--supersample` | 2 up to 1440p, 1 above | draws each frame up to 2× larger (any factor from 1 to 2) and scales it down. Leaves and fences come out much sharper. Capped so the drawn frame stays within Chrome's limit of 7680×4320 worth of pixels: 5160×2160 is drawn at 1.72×. |
| `--best` | | the highest quality, for a master: supersample 2 at any size (or as near as Chrome allows), frames passed along at JPEG quality 0.97 instead of 0.94, CRF 12 with x264's slower preset and film tuning (CRF 14 with x265's slow preset for HEVC) unless `--crf` says otherwise, 320 kbit/s audio. Slow, and a big file. |
| `--codec` | `h264`, or `hevc` above 4096×2304 | `h264` plays everywhere. `hevc` is 10-bit HEVC tagged `hvc1` (QuickTime plays it); the script picks it for frames larger than H.264 plays on most machines, such as 5160×2160. |
| `--crf` | `16` | x264 quality. 16 is close to lossless (about 25 Mbit/s at 1080p); 20–22 gives a lighter file for the web. |
| `--shots` | chosen to fit | only these shots, comma-separated, e.g. `--shots gate,candles,cat,year` |
| `--silent` | | no soundtrack. Skips the real-time sound pass. |
| `--poster` | the title card | the frame put first, before the film, for the players and sites that show a video's first frame (the film's own is black: it fades in). By default the title card fully up, 0.1 s before it starts to fade out, clear of the fades and the crossfades: in the trailer the title over May near the end, in A Year on the Orlyonok 3.0 s. A film with no title card takes its first card (the holiday film's greeting, at 49.3 s); a `--shots` cut has none. `--poster SECONDS` takes the frame at that time instead. The sound starts a frame later, with the film. Every `make_*.py` takes it, and `--no-poster`. |
| `--no-poster` | | no poster frame: the film starts from black |
| `--stills` | | draws only the first, middle and last frame of each shot, then tiles them |
| `--out` | `kashtan-trailer-WxH-LAYOUT-Ns.mp4` | output file. The layout is `landscape`, `scope`, `portrait` or `square`; at a frame rate other than 30 it follows the size, as in `1920x1080-60fps`. |
| `--work` | `work/` | folder for the intermediate files |
| `--port` | any free one | port the copy of the game is served on (127.0.0.1 only) |

### How it fits the length

There are 25 shots. 16 make the standard cut, which runs 69.8 s. The other 9 belong to the extended cut and bring it
to 103.5 s:

- **Spring:** the lilacs in front of the house; the window swinging open onto the tree.
- **Summer:** a crane over the gardens to an apple tree; the view from the top of the chestnut.
- **Autumn:** the creeper gone crimson; conkers dropping and splitting their husks.
- **Winter:** the lane on a snowy night.
- **Room:** the Salvo Ferrari on the desk.
- **Town:** St. Gertrude's clock.

Each shot's camera move is defined from start to finish, so a shot can run longer or shorter and the camera just
moves faster or slower over the same path.

- **Up to 69.8 s you get the standard cut.** An extended shot is only used when every shot can run at its full
  length, so they come in one by one above 69.8 s, in this order: the tree view, the conkers, the window, the
  Ferrari, the lilacs, the creeper, the clock, the apples, the snowy night. All 25 fit from 103.5 s.
- **Shorter than about 59 s:** standard shots are dropped rather than cut below 85% of their length. They go in the
  order of `DROP` in `make_trailer.py`: rain, room, church, lie, garden, fire, synagogue, bike, cat, roof, chess. The
  gateway, candles, autumn, winter and the closing year always stay.
- **Then the rest are stretched or shrunk** so the total comes out exactly right.
- **Captions** sit inside their shot, coming in once the fade into it is over and leaving as the next shot fades
  in. A caption that would have less than 2 s on screen is left out. The title card always comes in over the last
  shot. The synagogue carries a longer caption on its history, set a little smaller so it stays at three lines. The
  extended cut has three more: over the tree view, the conkers and the Ferrari.

| duration | what you get |
|---|---|
| 15 s | 5 shots (gateway, candles, autumn, winter, year), title only |
| 30 s | 7 shots: those plus chess and roof, with all their captions |
| 45 s | 10 shots: the standard cut without rain, room, church, lie, garden and fire |
| 60 s | the standard 16, each at 0.87× |
| 69.8 s | the standard 16 at their natural length |
| 75 s | 17: the standard cut plus the tree view |
| 90 s | 21: plus the conkers, the window, the Ferrari and the lilacs |
| 104 s | all 25, each at 1.01× |

The script prints the plan before it starts: which shots, how long each, what was left out.

### Other sizes

Any size works. The script picks a layout from the shape of the frame and puts it in the file name.

- **Landscape** (wider than tall): the shots as framed, with the captions low in the frame as in the game. The
  captions are laid out for 1920×1080 and scaled to fit.
- **Scope** (wider than 2.1:1, like a 2.39:1 film at `3840x1608` or `5160x2160`): the landscape captions and the 16:9
  frame widened. Each shot keeps the 16:9 lens, so it sees just as much above and below (the church's spire, the
  synagogue's gables) and far more to the sides: a 50° lens sees about 96° across, a little stretched at the edges.
  A shot can set `scopeFov` to see less.
- **Portrait and square** (Instagram Reels, Stories, TikTok, YouTube Shorts): the captions get their own layout.
  It's 1080 wide with larger type, and lines wrap where they fit. Everything stays clear of the top tenth and the
  buttons down the right. A square frame keeps its captions above the bottom quarter (the app's name, caption and
  sound). A portrait frame sets them halfway between there and the bottom, 13.5% of the height up, so they stay off the
  middle of the picture.
  - **A wider lens.** A tall frame sees far less across than a 16:9 one at the same lens, so each shot gets a wider
    one: its `tallFov`, or 1.3× its `fov`. That shows more sky and ground instead of losing the sides.
  - **Two shots set it themselves.** The chess close-up uses a much wider lens so the whole board fits. The closing
    shot centres on the tree so its crown sits over the title.

For Instagram, a Reel at `--size 1080x1920 --duration 30 --crf 18` is about 70 MB. A feed post at `1080x1350` (4:5)
crops less of each view. Check a new size with `--stills` first.

### For YouTube

YouTube takes the 4K extended cut as it is (1.1 GB at about 84 Mbit/s). For a faster upload, this makes a copy at
about 46 Mbit/s, just over the top of YouTube's recommended 35–45 Mbit/s for 4K at 30 fps, at roughly half the size:

```sh
ffmpeg -i kashtan-trailer-extended-3840x2160-landscape-104s.mp4 -map 0:v:0 -map 0:a:0 \
  -c:v libx264 -preset slow -tune film -profile:v high -level:v 5.1 -pix_fmt yuv420p \
  -crf 17 -maxrate 50M -bufsize 100M -g 60 -keyint_min 30 -bf 2 -flags +cgop \
  -x264-params colorprim=bt709:transfer=bt709:colormatrix=bt709 -color_range tv \
  -c:a copy -movflags +faststart kashtan-trailer-extended-3840x2160-landscape-104s-youtube.mp4
```

At 1:1 the copy is a little softer than the master in the finest detail (leaf veins, corrugated roofs). YouTube
re-encodes everything to well under this bitrate, so after processing the two look much the same. A keyframe
every 2 s (`-g 60`) matters: one every half second spends a large part of the bitrate on keyframes at 4K.

For a thumbnail, take a frame from the end card after the title is fully in and before the fade to black (about
3 s before the end of the 104 s cut, 2.6 s before the end of the 30 s Reel):

```sh
ffmpeg -sseof -3 -i kashtan-trailer-extended-3840x2160-landscape-104s.mp4 -frames:v 1 -vf scale=1280:720 thumbnail.jpg
ffmpeg -sseof -2.6 -i kashtan-reel-1080x1920-portrait-30s.mp4 -frames:v 1 reel-cover.jpg   # a Reel's cover
```

### How long it takes

On an M5 Max, a 60 s trailer takes:

- **Pictures:** about 3 minutes at 1080p with supersampling. 4K takes longer.
- **Sound:** as long as the trailer, because it's recorded live.
- **Captions:** a few seconds.
- **Putting it together:** about 30 s.

Whole runs, start to finish: the 30 s Reel about 2½ minutes, the 69.8 s standard cut about 5, the 104 s extended
cut in 4K about 10, the same at 2.39:1 with `--best` (3840×1608, drawn at 7680×3216) about 18, and at 5160×2160
(drawn at 8875×3715, encoded HEVC) about 32.

## Looking before rendering

```sh
python3 make_trailer.py --size 1080p --duration 60 --stills
```

This writes `work/stills/NN-<shot>-{a,b,c}.jpg` (first, middle and last frame of each shot) at the supersampled
size, plus `work/stills/sheet-N.jpg`, which tiles four shots to an image. It takes under a minute. Use it after
changing a shot, or after changing the game, since a new bush can end up in front of a camera.

## Camera debug

```sh
node debug-g-snowtop.mjs          # opens the page on the g-snowtop shot
node debug-g-snowtop.mjs g-clock  # or any other church or synagogue shot
```

This serves the game (with the trailer hook) and the camera debug page on a local port and opens it in the
browser. Pick any church or synagogue shot from the dropdown; its setup (season, time of day, weather, shadows)
is fixed, and only the camera is yours. In Shot mode the shot plays at u 0→1 (the u slider scrubs it). In Free
mode the shot's own camera is off and the camera is a blend of a Start and an End pose — switch between them
with the tabs; the u slider and Play blend between them (the default Start/End poses are the shot's own camera
at u 0 and u 1, each with the shot's own lens). Each pose has its own fov; the lens blends with u like the
camera. Screenshots save as `<shot>.png`. The page talks to the game through `window.__T`.

Stop it with Ctrl-C in the terminal where it runs (or close the browser tab and stop the server).

## The holiday promo

```sh
python3 make_holiday.py                         # -> kashtan-holiday-en-1920x1080-landscape-51s.mp4
python3 make_holiday.py --lang ru               # the end card in Russian -> kashtan-holiday-ru-1920x1080-landscape-51s.mp4
python3 make_holiday.py --lang lv               # in Latvian -> kashtan-holiday-lv-...
python3 make_holiday.py --size 4k               # 3840x2160
python3 make_holiday.py --size 1080x1920        # for Instagram Reels: portrait, the end card in the tall layout
python3 make_holiday.py --size 720p --stills    # look at its shots first (work/holiday/stills/)
python3 make_holiday.py --music-only            # just the music -> work/holiday/music.wav
python3 make_holiday.py --synth fluidsynth      # the music through FluidSynth instead of Chrome's Web Audio -> ...-51s-fluidsynth.mp4
python3 make_holiday.py --shots h-front,h-pov2  # a few shots alone, cut together, no end card
python3 make_holiday.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC
```

A 51 s holiday promo, 13 shots. On a winter morning my window swings open onto the snowy yard. I run out of the door,
and a snowman goes up on each bar I stop on. The rest go up round the yard and down the gravel lane, one on each
beat. Then the ride on the Orlyonok: round the chestnut, weaving the three before the house, left into the lane and
down it between the eight. The end card, Happy Holidays and then Play Kashtan for more fun, comes over the yard at
dusk, full of snowmen, the windows lit, New Year trees in a few of them, and snow falling.

It uses the trailer's machinery with its own shots (`holiday-shots.js`, loaded after `shots.js`), the strand hair in
`hair.js` and its own music (`music.mjs`). Its intermediate files go in `work/holiday/`.

- **The music.** Jingle Bells (James Lord Pierpont, 1857, public domain), arranged for the cut and played on
  synthesized instruments in Chrome's Web Audio, offline. So it's the same every run and sits on the cut's bars to the
  sample. The arrangement has glockenspiel (the game's own bell), electric piano, horns, a plucked bass, strings,
  sleigh bells, a woodblock and brushes. 144 beats a minute puts a bar on exactly 50 frames.
  - 2 bars of intro: the last line, "one horse open sleigh".
  - 8 bars of the verse while the snowmen go up.
  - 16 bars of the chorus for the ride.
  - A 4-bar ending under the end card.

  The game's own generative music is left out. Its other sounds stay under the tune at `--ambient` (3, so the bike bell rings as loud as the tune): the wind,
  my steps, the crunch of each snowman going up, the freewheel ticking and the bike bell, rung on "Jingle", on
  "hey!" and on the last "sleigh".

  With `--synth fluidsynth` the same composition is played through FluidSynth instead (`music.mjs --midi` collects
  the notes; `make_holiday.py` writes them into a MIDI file and renders it through the MuseScore General SoundFont: the electric
  piano on FM Electric Piano, the horns on Trumpet, the plucked bass on Acoustic Bass, the held strings on Strings Slow, the woodblock
  on Xylophone and the kick on Timpani). The glockenspiel, the sleigh bells, the brushes and the crashes are the
  web synth's own — a handful of inharmonic partials and their rattle, noise swishes, with no SoundFont analog worth using — so they
  are rendered by `music.mjs --glock`, `--bells` and `--noise` and mixed in at the same level as the rest. The film is named `-fluidsynth`.
  The synthesized version stays the default, and its film keeps its name.
- **Cut to the bar.** `EDIT` in `make_holiday.py` counts in bars, and every cut lands on a bar line. The one dissolve
  is into the dusk shot, centred on its bar. Each shot is told where it falls in the music, so beats line up inside
  shots too: the snowmen going up on the beat, and the ride passing one lane snowman on each bar of the chorus's
  second half.
- **One ride.** The ride is a single path, a natural cubic spline through `RIDE_PTS` in `holiday-shots.js`. Its
  timing goes through `RIDE_KEYS`, with each lane snowman passed on its bar. The ride's clock is the music's, so the
  eight ride shots are eight views of the same ride and it carries on across the cuts. The steering and the lean come
  from the path's curvature and the speed, with the lean balanced for the turn (tan lean = v²κ/g). The rider pedals on
  the straights and coasts through the tighter turns. The game's bike draws him: `BIKE.step` with no time passing,
  given the ride's position, heading, steering, lean and cranks.
- **Seen from outside**, the rider has a face. In the game his head is only a shadow (an egg with a nose, and a hat
  of boxes), colour-masked so it never gets in the eye's way, and it stays that way, casting the shadow. Over it go
  a twelve-year-old's head and an ushanka with its ear flaps tied up over the top (`FACE`, `HAT` in
  `holiday-shots.js`), with the strand hair of `hair.js` over it in every season (the fur hat in the cold, under 0.95 or
  over 3.4). Each is one smooth surface, a signed distance field meshed by surface nets as the game meshes
  the torso, coloured in its vertices: the cheeks and nose red with the cold, the lips red and full, the brows, the lashes, the
  black hair under the hat, the hat's fur darker on the crown than on the band and flaps. The eyes are glossy balls
  of their own, hazel, looking a little down the road, behind my glasses (round dark plastic rims close before
  the eyes, the arms back over the ears). The first-person shots hide it all and roll with the bike, at half the game's roll.
- **New Year trees** stand lit in four of our house's windows (`XMAS`), each its own: a tall one with coloured bulbs
  and the red star, a bushy one in warm white with a gold star in a dark room, a small one on a table in blue and
  white with tinsel and a glass spire, another with coloured bulbs and tinsel in the dark. The front's windows are
  painted on it, so each is a panel over its window: the window drawn again as the game draws it (from the same
  seeds) with the tree behind the glass, by day and by night, lit as the front's windows are lit. The bulbs are layers
  of their own, added on, in three groups that twinkle (in step, slowly, or at random), dimmer by day.
- **In three languages.** `--lang` (`en`, `ru`, `lv`) picks the end card's words (`HOLIDAY` in `cards.mjs`) and the
  game's language, and goes into the file's name. The pictures are the same in all three.
- **The snowmen** are the game's own (`makeSnowman`), sixteen of them at `SPOTS`, seeded so they come out the same
  every run. They're posed as far built as the shot wants through the game's `updateSnowmen`, and are kept out of
  its list of snowmen, which holds eight at most.

## Happy Hanukkah!

```sh
python3 make_hanukkah.py                        # -> kashtan-hanukkah-en-1920x1080-landscape-57s.mp4
python3 make_hanukkah.py --lang ru              # the words in Russian (lv: Latvian) -> kashtan-hanukkah-ru-...
python3 make_hanukkah.py --size 1080x1920       # for Instagram Reels: portrait, the words in the tall layout
python3 make_hanukkah.py --size 720p --stills   # look at its shots first (work/hanukkah/stills/)
python3 make_hanukkah.py --music-only           # just the music -> work/hanukkah/music.wav
python3 make_hanukkah.py --synth fluidsynth     # the band through FluidSynth -> ...-57s-fluidsynth.mp4
python3 make_hanukkah.py --new-cat              # with the game's new cat (models/cat.glb) -> ...-57s-newcat.mp4
```

Eight nights of Hanukkah in our window, Rīga, December 1984, 57 s, 14 shots. Up across the yard to our window, dark among the
lit ones; a match is struck, and the shamash and the first candle catch; each night there is one more candle in the menorah on the sill, and the yard cat
is one step nearer the light: in the snow under the window, looking up, its eyes shining, and the lens drawn in from the window
until it stands a third of the frame high; on the chestnut's limb by the
trunk; further out, level with the window; two green eyes in the dark beyond the glass; the limb's tip; our tin sill,
nose to the glass; gone, its prints in the sill's snow (evenly spaced, from where it sat) and the window open a crack. On the fourth night, inside, the
latkes on the sill and the dreidel falling on shin; on the eighth, the cat is in, by the plate with one latke left; it
bats the dreidel, which falls on gimel, and the plate is empty. Then back out over the yard, our window warm among the
New Year trees: Happy Hanukkah! The words are in the game's three languages (`--lang`).

In a tall frame (`--size 1080x1920`) the shots whose subjects sit side by side have cameras of their own (`hnTall`): on the
chestnut's limb the camera aims between the cat and our window with a wider lens (`hnBetween`), and on the sill the end of night
eight, gimel and the empty plate keep to the cat, the dreidel and the plate (`HN_CAMT`), the menorah's light coming in from the side.

It uses the trailer's machinery and the holiday and cat films' helpers (`holiday-shots.js`, `cat-shots.js`), with its own
shots (`hanukkah-shots.js`) and music (`hanukkah-music.mjs`). Its intermediate files go in `work/hanukkah/`.

The cat is the one modelled in the game's code (`?oldcat`), as the film was made. With `--new-cat` it is the game's new cat,
the model bought on Fab (`models/cat.glb`, which is not in the repository: `tools/cat_export.py` makes it from the pack), and
the film waits for it to load. A sixth smaller than the old cat, it is drawn in to further on the first night (`hnCat1`), and lies
a little higher on the limb on the fourth (`HN_EYESDY`), where its fore paws showed under the limb's snowy top seen from below.
On the eighth night it sits where the game sits it, out on the sill's end in front of the
wall, facing along it, with the plate and the dreidel in front of it (`hnSill`). It looks at the flames and into the lens
by the game's own look (`CM.lookP`), bats the dreidel with its left forepaw on the old cat's timing (`hnBatNew`: the shoulder and
elbow solved to put the paw where the keys say, as the pack's swipes are at head height), and licks its chops with its own jaw and
tongue (`hnLickNew`).

- **The menorah** is modelled like the synagogue, in millimetres: a Temple-menorah candelabrum in old brass, its arms
  swept round as half-ellipses, each with almond-blossom cups, knops and flowers; a baluster stem, an interlaced Magen
  David over the arms, a fluted domed foot on three lion's paws; the patina dark in every hollow and neck and bright on
  what stands out (from each lathe profile's curvature, as vertex colours), its reflections from a painted room at night.
  Plain white household candles, each its own and none quite true, the rim burnt down unevenly and wax run down from
  it in lumpy runs, each ending in a bead. Their flames are drawn as the campfire's are, a noise field rising through
  the flame's shape and coloured by how hot it is there, but held to a taper's: a slim almond about 6 mm by 22, round
  below and drawn to a point, white at its heart, pale yellow, warmer at its edge and tip, blue at its root round the
  wick; steady at the root, breathing and leaning, the flicker only at the tip. Each has a glow
  kept a few pixels across from the yard, and there is a light at each side's flames. The first
  night's candle is at the right as you face the menorah from the room, each night's added to its left.
- **Our window from the yard** shows the real room: the house's front is cut open there (the facade's own shader drops its
  fragments inside the window), and a veil hung behind the sill, seen only from outside, darkens the room the game lights
  by the sky into a room at night, warmer with each night's candles.
- **The cat is the game's**, put somewhere each night (the snow, along the limb that reaches towards our window, the tin
  sill, the inner sill), settled into its pose before the shot begins and held there by the music's clock, facing as it
  was put (so a cut finds it as the last shot left it: night eight ends on the very camera, cat and pose that gimel
  begins on). Its head turns as a cat's does (`hnLook`): briskly to what it looks at, settling, then still, not following
  the lens round; the body is skinned again after, so the neck goes with the head. Its eyes shine at night as the game's
  do, kept a few pixels across from far off. It bats the dreidel with its right forepaw, the strike's angles found for
  the paw to meet the dreidel where it stands, and licks its chops with a tongue of its own, eyes half shut.
- **The dreidel** is carved from beech like the old ones: 24 mm square, flat on top, its bottom rounded (each side a
  shield, the four meeting in the point it spins on), a dark dowel stem. On each side a cartouche is cut down and stained
  dark, and the letter stands in the bare wood with scrolls round it (heights drawn on a canvas, made a normal map and a
  colour map; bold Times New Roman for the letters). It spins slowly enough for its letters to read from frame to frame,
  slows, wobbles wider and falls on the letter the shot asks for, its fall worked out from where its hull touches the
  surface; its sound (`dreidelSound`) is timed to the same spin.
- **The kopecks** are the 1961-1991 coins: the 5 of 1972 and the 2 of 1976 (and a 1, a 3 and a 10 in the pot), each
  turned to its profile (a raised rim, the field, a chamfered and reeded edge) with its relief, the value, КОПЕЕК or
  КОПЕЙКИ, the year and the wreath of wheat ears on oak leaves over the rising sun, drawn to the coins' own proportions
  as a height map (Charter Bold for the lettering) and made a normal map; the hollows tarnished, the high points rubbed
  bright.
- **The music** is Maoz Tzur and Oy Chanukah (both traditional) for a small klezmer band at 144 a minute (a bar is 5/3 s):
  Maoz Tzur's first line slow on a lone violin, Oy Chanukah with the clarinet on the tune over an oom-pah of accordion,
  plucked bass and frame drum, a sob down the clarinet for shin, a bar of silence for the eyes, a whoop for gimel, and
  Maoz Tzur's last line for the whole band. The match is a dry scratch and a soft flare, quiet (it is struck across the yard
  behind glass). With `--synth fluidsynth` the violin, clarinet, accordion and bass are played
  through FluidSynth (`hanukkah-music.mjs --midi`), and the drum, the match, the dreidels and the coin, the web synth's
  own, are mixed in (`hanukkah-music.mjs --fx`).

## Carnival in Kashtan

```sh
python3 make_carnival.py                        # -> kashtan-carnival-en-1920x1080-landscape-114s.mp4
python3 make_carnival.py --lang ru              # the words in Russian (lv: Latvian) -> kashtan-carnival-ru-...
python3 make_carnival.py --size 720p --stills   # look at its shots first (work/carnival/stills/)
python3 make_carnival.py --shots cv-dress,cv-freeze   # only these shots, cut together, with their own stretches of the music
python3 make_carnival.py --music-only           # just the music -> work/carnival/music.wav
python3 make_carnival.py --size 1080x1920 --fps 60   # for YouTube Shorts: portrait, the words in the tall layout
```

New Year's Eve 1984 in the yard, 1:54, 24 shots, as the script in `carnival-script.md` has it. At midnight the
chimes come through the windows, my window opens and a popper fills the yard with confetti and streamers. The snowmen
wake and dance a polka: the three before the door, then the whole yard; the eight from the lane in a kicking chorus
line, the yard's eight spinning in pairs, and the little one late on every hop until his carrot nose flies off. Our
cat catches it in the air from a garage roof, and five cats run the roofs and leap across the eight snowmen's heads
like a xylophone. To a waltz, the cats carry garlands from the chestnut to the house, lanterns and jam jars light up
along the garages, the cats dress the chestnut (ours hangs the carrot from a twig and carries the red star to the top),
and on bar 81 the tree lights up. The sixteen waltz round it; our cat sits in the fork by my window and looks in.
Sparklers at every window, streamers, a galop; then everything freezes, the carrot drops back onto the little one's
face, and the end card says Merry Christmas and Happy New Year!

It uses the trailer's machinery and the holiday promo's helpers (`holiday-shots.js`: its sixteen snowmen at `SPOTS`,
its trees in the windows), with its own shots (`carnival-shots.js`) and music (`carnival_music.py`). Its intermediate
files go in `work/carnival/`.

- **A bar is a second.** The polka and the galop are 2/4 at 120, the waltz 3/4 at 180, so the edit (`EDIT` in
  `make_carnival.py`) and everything in the shots is timed in seconds that are also bars: every hop, landing, light
  and freeze falls on a beat. The performance is a pure function of that time (`perform(t)` in `carnival-shots.js`),
  so any frame can be drawn alone.
- **The tall frame.** A phone's 1080x1920 sees far less across than 16:9, and the carnival is full of things side by
  side. Every camera is made for the wide frame; in a tall one its lens is made 1.3 times taller, and where people
  stand side by side (the pairs, the row, the little one and his partner) it is drawn back along its own line of sight
  until the tall frame keeps that much of the wide one's width (`TALLW`). Four shots have a tall camera of their own
  (`TALLCAM`): the three at the door seen along their row, the catch rising to look down the roofs, the cats coming at
  us along the garages one behind another, and the xylophone going with our cat along the heads.
- **The snowmen** are the game's own (`makeSnowman`), built whole, then posed by hand: hops with squash and stretch on
  the bottom ball, a tilt, a lean, the arms on a hinge, a blink. Each one's dance (`manP`) is written out bar by bar;
  their costumes are made when the film loads (`costume`, `DRESS`).
- **The cats** are the game's new cat (`models/cat.glb`), loaded five times: ours (black, white socks and
  shirt-front), a ginger tabby, a brown tabby, a white one and a tortoiseshell. The four others wear the coats of the
  pack the model is made from (`models/catsimple/`, which no repository holds: the tortoiseshell is its black with its
  ginger in patches), and the game's fur takes its colour from them; without the pack they are ours repainted. Besides
  the game's clips they have 22 more of the pack's (a crouched creep, leaps up, idles), which `cat_clips.py` has Blender
  write into `work/cat-clips.glb` when it is missing or older than the pack or the script; like the pack, it is never
  committed. Each cat runs on a track of poses, walks and leaps (`trk`, `buildTracks`), its clips played at the track's
  time.
- **In the chestnut the cats keep to the bark.** They climb by the game's own ways up the tree (`treeWays`), walked in
  steps of 12 cm held out of the wood (`onBark`); where a way rounds the crotch, among the limbs crowded there, and where
  one crouches or clings, the cat is lifted out of any limb its head or body is in (`unstick`). They sit on the level
  stretch of a limb with the most room round it, across it (`flatSeat`), let down onto the bark under their paws and
  leaned to it (`settle`).
- **Ours opens its mouth on the carrot and the star** (`jaw`, as the game's meow does), the carrot down between its
  teeth. The star (`makeStar`) is faceted red glass in gold wire along every edge, ridge and crease, with a gold coil
  under it that sits over the topmost twig; ours carries it by a notch, a point either side of its muzzle.
- **No one walks through anyone.** The lane's eight come into the row as a train, each on the one path, and the
  sixteen's walk into the ring (`ringWalk`) is planned a twentieth of a hop at a time: each steps towards its place and
  gives way to the others, the trunk and the benches.
- **The music** is the score in the script, read from its ABC: the lead line and the chords, arranged for a band of
  General MIDI instruments (clarinet, accordion, tuba, trumpet, trombone, flute, bassoon, pizzicato strings, xylophone,
  glockenspiel, celesta, strings, horns, harp, timpani, the drum kit with sleigh bells and woodblock) and played by
  FluidSynth through the MuseScore General SoundFont (`brew install fluid-synth`; the SoundFont is downloaded once into
  `work/soundfont/`). The slide whistle is a whistle bent two octaves; the chimes, the cheer and the glasses are played
  the same way and then muffled, as if through the double windows. The snow crunches under every snowman's landing (the
  Brush kit, louder the more land together), from the landing times written out in `LANDINGS`, so it falls on the
  sample. The game's own sound is left out (`--ambient`, default 0): on a winter night it is only the wind, a steady hiss
  the mix's leveller lifts in the quiet parts (the chimes, the freeze), and the music carries the snow and the windows
  itself. (`filter_wind.py` is no help here: with nothing but the wind in that track, what it subtracts leaves only
  its own residue.)

## A Life of a Cat

```sh
python3 make_cat.py                             # -> kashtan-cat-en-1920x1080-landscape-65s.mp4
python3 make_cat.py --lang ru                   # the words in Russian (lv: Latvian) -> kashtan-cat-ru-...
python3 make_cat.py --size 4k                   # 3840x2160
python3 make_cat.py --size 1080x1920            # for Instagram Reels: portrait, the words in the tall layout
python3 make_cat.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC (drawn at 1.72x)
python3 make_cat.py --fps 60                    # 60 frames a second -> kashtan-cat-en-1920x1080-60fps-landscape-65s.mp4
python3 make_cat.py --size 720p --stills        # look at its shots first (work/cat/stills/)
python3 make_cat.py --progress                   # now and then, how far the drawing has got and when it will finish
python3 make_cat.py --music-only                # just the music -> work/cat/music.wav
python3 make_cat.py --synth fluidsynth         # the music through FluidSynth instead of Chrome's Web Audio -> ...-65s-fluidsynth.mp4
python3 make_cat.py --new-cat                   # with the game's new cat (models/cat.glb) -> ...-65s-newcat.mp4
```

A year in the life of our cat, spring to winter, 65 s, 9 shots. At dawn in May it comes along the garage roofs' edge
against the sky, then up to us under the chestnut in candles, sits and looks into the lens. In summer it threads the
old ladies' gardens and flops down between the beds, and in the evening comes up the path with a sparrow. In autumn it
climbs the chestnut and drapes itself over a limb, until I kick the trunk: conkers, leaves, and the cat gone. In winter
it comes across the snow to "kis-kis-kis" and sits at my feet; at night it sits under my window, looking up, its eyes
shining; and it walks away along the snowy roofs, looks back once, and goes on. The words are the game's own lines about
the cat (in its three languages, `--lang`), and the end card the game's own title.

It uses the trailer's machinery and the holiday promo's helpers (`holiday-shots.js`: its trees in the windows, its
timing), with its own shots (`cat-shots.js`) and music (`cat-music.mjs`). Its intermediate files go in `work/cat/`.

- **The cat is the game's.** Its model, its gait, its poses and its routes over roofs, beds and the chestnut are the
  game's own (the cat modelled in its code, `?oldcat`; with `--new-cat`, the model in `models/cat.glb` and its clips,
  sitting calmly while a shot has it look at something, `CM.calm`): each shot puts it somewhere and queues what it does with the game's `catGo`, `catPose` and `catRoute`
  (the routes' little pauses from a fixed seed). The shot then drives it by the music's clock, running `updateCat`
  itself with the game's own update held, so the pictures and the sound pass see the same cat at the same moment.
  Up the chestnut it takes the game's way (`catTreeRoute`, the easiest limb); the kick is the game's own (`shake`):
  the thump, the conkers and leaves, and the cat's leap and flight (`catScare`). The new cat, a sixth smaller than the
  old and lower on its legs, walks the garage roofs' very edge at dawn (`c-dawn`: half a metre in, the edge hid it
  from the lane, all but its blaze), a little later in the dawn, the sky lighter behind it, and through a lens drawn in
  by the sixth.
- **The music** is an original waltz (3/4, 90 a minute, so a bar is 2 s), synthesized like the holiday promo's. The
  cat's tune is the clarinet's, over a pizzicato waltz: a harp at dawn, the flute in summer and a strutting bassoon for
  the hunter, the tune turned minor in autumn, a thump and a scamper down the scale for the kick, the celesta in
  winter, and the clarinet once more at the end. Each season gets its own part of the tune, and each cut lands on a
  bar line; the three changes of season are dissolves.

  The music is synthesized in Chrome's Web Audio (`cat-music.mjs`) by default, the same every run, and on the cut's bars to the
  sample. With `--synth fluidsynth` the same composition is played through FluidSynth instead (`cat-music.mjs --midi` collects
  the notes; `make_cat.py` writes them into a MIDI file and renders it through the MuseScore General SoundFont, like the landmarks
  and the Four Seasons: the clarinet on Clarinet, the flute on Flute, the bassoon on Bassoon, the pizzicato strings on Strings
  Pizzicato, the harp on Harp, the celesta on Celesta, the held strings on Strings Slow, the timpani on Timpani and the woodblock
  on Xylophone), and the film is named `-fluidsynth`. The synthesized version stays the default, and its film keeps its name.

## Five Blocks Out

```sh
python3 make_arch.py                            # -> kashtan-arch-en-1920x1080-landscape-190s.mp4
python3 make_arch.py --lang ru                  # the words in Russian (lv: Latvian) -> kashtan-arch-ru-...
python3 make_arch.py --size 720p --stills       # look at its shots first (work/arch/stills/)
python3 make_arch.py --music-only               # just the music -> work/arch/music.wav
python3 make_arch.py --synth fluidsynth         # the music through FluidSynth instead of Chrome's Web Audio -> ...-190s-fluidsynth.mp4
python3 make_arch.py --options                  # five houses of each kind to choose from -> kashtan-arch-options-en-1920x1080-landscape-238s.mp4
python3 make_arch.py --options --stills --shots castle,ao-perp-2   # some of them, first, middle and last frame
python3 make_arch.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC
```

The town's architecture, 190 s, 33 shots, in one day at the end of May, the chestnut in flower: five blocks out from
the yard every way, as far as I was allowed to go. In the morning, out through the gateway in the Stabu houses and
down Stabu iela with a long lens; St. Gertrude's and the Great Choral Synagogue, the sun on their fronts; the house by
our gateway (Eclectic Art Nouveau), and four carved doors with their leaded glass, a bar to each; Perpendicular Art
Nouveau, the balconies, National Romanticism; the first of the four showpieces, and up it to its faces and the
openwork over its eaves. At midday the blue one and its keyhole window, yellow brick, the whole house and then close to,
glazed brick and stucco, a front banded in red brick, glazed tiles. In the afternoon the shop windows, a gateway one car
wide, a yard with its wooden balconies and washing, an old advertisement on a blind wall, the castle kind of red brick
and stone, the sphinxes, a corner tower against the sky. In the evening the last showpiece, from the lions' heads under
its eaves down to its door, the stained glass lit from inside; then home: up on the workshops' tin roof over the gardens
in flower, and at dusk on the roof of the tall house on Stabu, the windows coming on and our chestnut in flower over the
roofs, with the game's own lines about both. Most have what they are written under them. (The first cut of it, from before the
town was built in relief, was 90 s and 13 shots, with neither landmark.)

- **The houses are the town's own.** The town builds each house from a design picked by the world's seeded
  stream, so each shot names its house by where it stands (`HSE` in `arch-shots.js`: its middle, the way its front
  faces, how wide it is, its eaves and the top of its gable) and frames it from there (`onE()`, `on()`: a point on a
  front, across it, up it and out from it). The houses were chosen from the options (below): castle 2, perp 4,
  rom 4, ecl 4, bands 3, frame 3, yellow 3, towers 3.
- **Close to** (`piece()` in `arch-shots.js`): the eye's path and what it looks at, both given in metres across a house's
  front, up it and out from it. The film builds the houses in relief 120 m out and their carved doors as far, where
  the game stops at 55 and 34 m (`KITS.reach`, and each kind's `r`): it can wait for its frames.
- **The light is late May's**, the 23rd (`MAY`, 1.74 on the season axis). In a 15 m street a front is lit down to
  its ground floor only when the sun is high and on it: the fronts facing south from late morning, the ones facing
  east only around midday, the one facing west in the afternoon. So the kinds come in the order the sun gets round
  to them, each a little later in the day than the one before (October's sun, at most 24° up, never cleared the
  houses across the street). Each house is filmed from the far pavement, as far back as one can stand, gliding
  along it, aimed at its middle and tilted, the lens just wide enough to keep its foot and the top of its gable in
  the frame all the way. The changes of light (to midday, to the afternoon, to the evening) are dissolves.
- **The music** is an original promenade for piano and strings (4/4, 96 a minute, so a bar is 2.5 s): the piano
  alone in the gateway; its tune with the cellos and basses walking under it, high and light on the piano for the
  doors, in octaves for the masks; a broader tune on the violins at midday, in G, and again on the piano; the cellos in
  B minor in the afternoon, the first tune come back, then everyone for the tower; and the piano alone again in the
  evening, to the last chord under the end card. (Chrome takes six minutes to play it, FluidSynth a few seconds.)

  The music is synthesized in Chrome's Web Audio (`arch-music.mjs`) by default, the same every run, and on the cut's bars to the
  sample. With `--synth fluidsynth` the same composition is played through FluidSynth instead (`arch-music.mjs --midi` collects
  the notes; `make_arch.py` writes them into a MIDI file and renders it through the MuseScore General SoundFont, like the landmarks
  and the Four Seasons: the piano on Piano, the violins on Violin, the cellos on Cello, the held strings on Strings Slow and the
  basses on Contrabass), and the film is named `-fluidsynth`. The synthesized version stays the default, and its film keeps its name.
- **The options** (`--options`): to choose the houses from, five of each kind (`AOPT` in `arch-shots.js`), each
  numbered over it, its kind named on a dark card before the five, no sound. They are seen on a July day, each at the
  hour the sun is full on its front down to its ground floor (October's sun never clears the houses across a 15 m
  street, and never reaches a front facing north), found by tracing the sun past the other houses as boxes, then
  looked at; from the far pavement, as far back as one can stand, gliding in towards square on, the lens fitted to
  the front and its gable; a corner tower from its crossing. The camera stands on the other side of a house if
  St. Gertrude's or the synagogue would show from the sun's side. Each shot gets its own cards laid over it alone,
  and the shots are joined as they are.

## The landmarks

```sh
python3 make_landmarks.py --film church          # -> kashtan-church-en-1920x1080-landscape-107s.mp4
python3 make_landmarks.py --film synagogue       # -> kashtan-synagogue-en-1920x1080-landscape-98s.mp4
python3 make_landmarks.py --film synagogue --meshy       # the Meshy model in place of the one built here (-> ...-98s-meshy.mp4; --meshy u: its own proportions)
python3 make_landmarks.py --film synagogue --meshy-hq    # the full Meshy model, models/synagogue-meshy-hq.glb (-> ...-98s-meshy-hq.mp4)
python3 make_landmarks.py --film church --lang ru          # the words in Russian (lv: Latvian)
python3 make_landmarks.py --film synagogue --size 720p --stills   # look at its shots first (work/synagogue/stills/)
python3 make_landmarks.py --film church --music-only       # just the music -> work/church/music.wav
python3 make_landmarks.py --film church --synth fluidsynth # the music through FluidSynth instead of Chrome's Web Audio -> ...-107s-fluidsynth.mp4
python3 make_landmarks.py --film church --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC
```

Two films, one for each of the town's landmarks, St. Gertrude's Church and the Great Choral Synagogue, each through a
year from winter to winter and through the day from dawn to night: from the streets round it, and from above (round
it, straight down on its plan, up its tower or its gable, and back from it over the town). Twelve shots each. The
words are its name, what the game knows of it (from the comments over its code: its architect, its years, its size),
for the synagogue its burning in 1941 in the trailer's own words, and the game's title at the end.

- **The Meshy shell** (`--meshy`, the synagogue only): the film with the Meshy AI model of the synagogue in place of
  the one built in the game — the game's own `?meshy`, `models/synagogue-meshy.glb`; bare, it
  is stretched to the built plan, `--meshy u` keeps its own proportions. The same twelve shots, music and words; the
  film is named `-meshy` and its work folder `work/synagogue-meshy`. `--meshy-hq` (with or without `--meshy`) loads
  the full model instead, `models/synagogue-meshy-hq.glb` (the game's `&meshyhq`; not in the repository: too big): every
  one of its 5.68M triangles, Meshy's own normals and its full-size pictures (8192 colour, 4096 normal and roughness),
  240 MB, where the game's is cut to a tenth, its normals made again and its pictures halved and in WebP. Close up
  its carving is sharper and its outlines round; from across the street the two look the same. Named `-meshy-hq`,
  its work folder `work/synagogue-meshy-hq`.
- **The seasons** are the game's: the middle of January (snow lying and falling), the middle of May (the lindens in
  new leaf), the middle of July (their blossom), the end of October (gold). Each season's three shots are at
  different times of day; the changes of season are dissolves.
- **The music** is original, each its own. For the church, organ music in the manner of Bach, in D minor, on a full
  organ (principals, fifth, mixture, trumpets, a 16' under the manuals and a 32' under the pedal, each stop a sum of
  harmonics): the tower's bells, then flourishes and chords over the 32' as the camera climbs to the cross; a
  prelude in sixteenths over a held pedal; a chorale in F with its tune in the pedal's trumpets; a trio for two
  manuals and pedal; a bass stepping down under suspensions; and the chorale's close on the full organ, its last chord
  turned to D major under the bells. For the synagogue a violin over strings and a harp, in the freygish mode on D, turning to G minor in
  spring and D major in summer. The game's own music, *Oyfn Pripetshik* by the synagogue among it, is left out.

  The music is synthesized in Chrome's Web Audio (`landmark-music.mjs`) by default, the same every run, and on the cut's bars to the
  sample. With `--synth fluidsynth` the same composition is played through FluidSynth instead (`landmark-music.mjs --midi` collects
  the notes; `make_landmarks.py` writes them into a MIDI file and renders it through the MuseScore General SoundFont, like the Four
  Seasons: the organ and its pedal on the Church Organ, the bells on Tubular Bells, the violin on Violin, the strings on Strings
  Fast, the harp on Harp), and the film is named `-fluidsynth`. The synthesized version stays the default, and its film keeps its name.

## Inside the Great Choral Synagogue

```sh
python3 make_inside.py                          # -> kashtan-synagogue-inside-en-1920x1080-landscape-120s.mp4
python3 make_inside.py --fps 60                 # -> kashtan-synagogue-inside-en-1920x1080-60fps-landscape-120s.mp4
python3 make_inside.py --size 1080x1920 --fps 60   # for Shorts and Reels: portrait, the words in the tall layout
python3 make_inside.py --lang ru                # the words in Russian (lv: Latvian)
python3 make_inside.py --size 720p --stills     # look at its shots first (work/inside/stills/)
python3 make_inside.py --shots in-ark,in-paroch # only these shots, cut together, each with its own stretch of the music
python3 make_inside.py --music-only             # just the music -> work/inside/music.wav
python3 make_inside.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC
python3 make_inside.py --meshyark               # the game's ark, the Meshy model, in place of the one built here (-> ...-120s-meshyark.mp4)
python3 make_inside.py --meshyark-hq            # the full Meshy ark (-> ...-120s-meshyark-hq.mp4)
python3 make_inside.py --meshyark --no-arkmah   # its wood Meshy's own red, as the model came (-> ...-120s-meshyark-noarkmah.mp4)
```

A day in May in the synagogue's prayer hall, as the game builds it (`SYN.build`), from the morning to the night: twelve
shots, 2:00. From over the finial on its front gable the camera comes down the front, top to bottom, to the middle
doors; they swing open, and it flies in, level over the steps and the landing, through the vestibule and its arched
doorway, into the hall, to look down it to the bimah and the ark. Then straight up
from the bimah at the coffered ceiling and the glass in its middle, turning; along the north aisle under the gallery,
past the stained glass and the sconces; up beside a column to its gilt capital and the gallery's front; along the
women's gallery; round a chandelier, the menorah's window over the ark behind it; round the bimah; along the carved ends
of the pews towards the ark; down the nave to the ark and up it to its crown and the words round its arch; the parochet
and the eternal light; the platform's steps in red and white marble; and at night, its lamps lit, the whole hall from
the front gallery, under the end card.

- **The words** are its title over the doors (*Inside*, the Great Choral Synagogue, Rīga, 1871–1941) and the game's
  own: what it says as one walks in (that no photograph of the prayer hall survives, and this is pieced together from
  the synagogues of its time), and its lines on the women's gallery, the bimah and the ark, in the game's three
  languages (`INSIDEW` in `cards.mjs`). The end card is the landmarks' (`landmark-end`).
- **The day** is the game's clock, morning to night. The game lights the hall by its own light (`synLit`), so it changes
  little with the hour but in the windows: bright through the day, dark at night, the lamps carrying the hall. Every
  shot lights the lamps as the game does while one is in it (`SYN.lit`: 0.55 by day, up to 1 at night), at once rather
  than easing in, and holds the eye as the game opens it in here (`SYN.inK`); all but the first, which comes in from
  outside as the game does. The near shadows are held over the hall.
- **The cameras** are in the synagogue's own metres (`L(u, y, v)` in `inside-shots.js`): u along it, +u to its front and
  its doors, v across it, y up from the ground as in the town; the hall's floor is 1.8 m up, the galleries' 7.6 m.
  The opening's moves are smooth curves through keys in seconds (`curve`: a cubic between keys that never overshoots
  one), so it neither stops short nor jolts; following the steps' heights, it had jolted up each.
- **The tall frame.** A phone's 1080x1920 sees far less across than 16:9. Every shot gets the taller lens (`tallFov`,
  or 1.3 times its `fov`), which shows more above and below in place of the sides, and most need nothing more: the
  front top to bottom, the ceiling, the chandelier, the ark, the parochet and the marble. Four have a tall camera of
  their own (`tall`, used in place of `cam`): along the aisle, turned to the wall so a window and its sconces go by;
  beside the column, starting a little higher, over the pew's back; the women's gallery down its length, its benches
  and the columns on its front going away to the ark (across the hall, a column stood in the middle of the frame); and
  at night from a little to one side, so the chandelier before the bimah and the ark hangs beside them.
- **The music** (`inside_music.py`) is original: an anthem in D major for choir and orchestra, 80 a minute (a bar 3 s),
  39 bars and the last chord's three seconds. Down the front on the cellos' D and the clarinet's call, the harp as the doors open,
  its B flat and C sharp a step and a half apart (the synagogue's own mode in the landmarks' film), turned to B natural
  and up into the light; into the hall on the tune, on the solo violin; the tune again, the choir singing it, the
  violin's descant over it; the celesta for the chandelier; the middle in B minor, up through G, E minor and C (D's
  flattened seventh) to A, the horns answering, the timpani rolling, a cymbal drawn in reverse; the tune with everyone
  at the ark; and at night its head two octaves up on the violin alone over the choir's Amen (G, then G minor, over D).
  It is written note by note in Python and played by FluidSynth through the MuseScore General SoundFont, in a large
  hall's reverb. The game's own sound is left out: in there it is only one's steps.
- **The hall's pictures.** The films' copy of the game links the game's `textures/` beside `models/` (`build_site`):
  the hall loads its parochet and the platform's marble from there, and without them the ark showed bare mahogany and
  the platform dark.
- **The ark** is the one built in the game's code (`?oldark`), as the film was made. With `--meshyark` it is the
  game's own, the Meshy AI model of one, `models/ark-meshy.glb`, with its own stepped base, balustrades and parochet;
  the eternal light, the menorahs and the choir's stalls stay. Bare, it is as the game has it, 7.9 m high and as broad
  as the niche (7.33 m), its crest over the foot of the window above; `--meshyark 6.9` makes it as high as the old one
  (6.4 m broad), under the window's frame. `--meshyark-hq` (with or without `--meshyark`) loads the full model,
  `models/ark-meshy-hq.glb` (the game's `?meshyark-hq`; not in the repository): all 3.28M triangles, Meshy's own
  normals, its full-size pictures (8192 colour, 4096 normal and metal-roughness), 170 MB, where the game's is cut to
  15%, its normals made again and its pictures halved and in WebP; close up its carving is sharper. Its wood is the
  hall's mahogany, polished as the hall's is, its gilding and parochet as they are, as the game has it; `--arkmah 0.5`
  (the game's `&arkmah=0.5`) takes it half way from Meshy's bright red-orange, `--no-arkmah` (`&noarkmah`) leaves it
  Meshy's. The film waits for the model to load (`openGame`). The same twelve shots, music and words; the film and its
  work folder are named after it (`-meshyark`, `-meshyark-hq`, and what is not the game's: `-6.9m`, `-arkmah0.5`,
  `-noarkmah`; e.g. `work/inside-meshyark-hq-6.9m`).

## The Great Choral Synagogue, built anew

```sh
python3 make_rebuilt.py                          # -> kashtan-synagogue-rebuilt-en-1920x1080-landscape-120s.mp4
python3 make_rebuilt.py --size 1080x1920 --fps 60   # for Shorts and Reels: portrait, the words in the tall layout
python3 make_rebuilt.py --size 2580x1080         # 2.39:1 widescreen
python3 make_rebuilt.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC
python3 make_rebuilt.py --lang ru                # the words in Russian (lv: Latvian)
python3 make_rebuilt.py --size 720p --stills     # look at its shots first (work/rebuilt/stills/)
python3 make_rebuilt.py --shots r-ark,r-night    # only these shots, cut together
```

The synagogue as the game has it now, built after the drawings of its front, side and back and the plan of its two floors: seventeen shots, 2:00.
Outside, on a May morning: the front, the porch and its doors, up the middle gable past the star in its round window, the south wall's
windows, and round it from above, from the back to the front. In, as the doors swing open, through the vestibule into the hall; the
aisle's stained glass, the gallery, the ceiling, up the well of the stairs, the rabbi's study, the bimah, the ark and its Tablets, the whole
hall with its lamps lit. Then a winter's dusk outside, a little snow falling, the glass alight: the menorah's window, and the front.

- **The synagogue and the ark** are the game's own (`newSyn` and `meshyArk` in the plan); the other films ask for the ones the game had before
  (`?oldsyn`, `?oldark`).
- **The sun** reaches the whole front, over the houses across the street, from about half past eleven by the game's clock in May (`tod`
  0.475); earlier their shadows lie across it.
- **The glass at dusk** (`glow`) is lit at 0.55 of what the game gives it: at the whole its colours go towards white in the picture.
- **The words** are its own title and what it was built after (`REBW` in `cards.mjs`), the game's lines from *Inside*, its burning in 1941 from
  the landmarks' film, and the game's title at the end. Over the two shots of the whole front they stand beside it, on the right (`side` in
  `cards.mjs`, `.side` in the wide layout), so that they cover none of it.
- **The whole front** (`front`), from the steps to the finial, is in the picture all through the first shot and the last: a wide lens (73°), as
  the houses across the street let the camera no further back. A tall frame cannot take it all in from there, and keeps a nearer view.
- **The music** is that of *Inside the Great Choral Synagogue* (`inside_music.py`), cut to anew: the choir comes in as the doors open, the
  climax is at the ark, the Amen over the front at dusk.

## The yard's films

```sh
python3 make_yard.py --film gardens          # -> kashtan-gardens-en-1920x1080-landscape-95s.mp4
python3 make_yard.py --film chestnut         # -> kashtan-chestnut-en-1920x1080-landscape-110s.mp4
python3 make_yard.py --film gardens --lang ru            # the words in Russian (lv: Latvian)
python3 make_yard.py --film chestnut --size 720p --stills   # look at its shots first (work/chestnut/stills/)
python3 make_yard.py --film gardens --music-only         # just the music -> work/gardens/music.wav
python3 make_yard.py --film gardens --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC
```

Two films of the yard. **The Old Ladies' Gardens** (the game's own words for them) goes through the gardens from the last
snow in March to the first in November, a flower to a shot, each named under it: snowdrops, crocuses, the tulips and
daffodils coming out, apple blossom, the lilacs round the bench, peonies, pansies, the plots from above in July, roses and
phlox, sunflowers, gladioli for the first of September, dahlias, the apples ripe, asters. **Our Chestnut** (as the game
says it from the roof) goes through the tree's year from winter to May again, a line of the game's to a shot: down the
lane to it in the snow, bare like a drawing in ink, the buds opening, the candles, the dawn, up in its leaves, the night
under it, the leaves turning, the chestnuts falling, the fire, and the whole year turning from my window.

- **When things flower is the game's own.** Each flower's window on the season is in the game (`FLOWER_KINDS`, `FLORA`'s
  windows, `FRUIT_TYPES`' `bloomS`, `SP()`), and each shot is put inside it. Three shots run the season on through
  themselves (`seasonRun` in `yard-shots.js`): the bulbs coming out, the twig's buds opening into leaves and the first
  candles, the crown going yellow, rust and tea-brown; and from my window the year turns from November to May. The sound
  pass holds each of them at one season, as the trailer's own `year` does.
- **The music** is original. For the gardens, a pastoral in 6/8 (46 dotted crotchets a minute, a bar 2.61 s) for oboe,
  flute, clarinet, harp and strings in F major, its tune a siciliana's lilt: the flute alone in March, the oboe's whole
  tune in May, the violins in B♭ through the summer, a little staccato march for the first of September, the tune in D
  minor in October, the flute alone again over the last chord. For the chestnut, a piano and strings (4/4, 72 a minute), one
  eight-bar tune in D major through the year (falling 3, 2, 1, answered, rising to its height and home) and its shape in B
  minor: the piano alone with it in the winter, the cellos singing it as the leaves open and the violins taking it up for
  the candles, the piano again in the summer, only the strings' soft chords and the piano's high notes at night, the
  cellos in B minor as the leaves turn, the chestnuts dropping a note at a time, and its height and close, everyone
  together, as the year turns.

### Filtering the wind

The game's own sound (the wind, the birds, the fire) is recorded into `work/FILM/audio.wav` and mixed under the music.
The wind is a low-level, constant bandpass noise (~380 Hz) — the floor of that track — and it can be filtered out without
losing the birds, the rustle, the rain and the fire's transients:

```sh
python3 filter_wind.py kashtan-chestnut-en-1920x1080-landscape-110s-fluidsynth.mp4
```

It spectrally subtracts the noise floor from the ambient track (the wind and the fire's steady rumble go; the rest
survives), re-mixes it with the music through the same chain the film was made with (amix, acompressor, loudnorm, afade),
and re-muxes with the video copied unchanged — a new `<name>-windless.mp4` next to the original, which is never modified.
`--alpha` and `--beta` tune how hard the floor is subtracted (default 3.5 and 0.08).

## A Year on the Orlyonok

```sh
python3 make_bike.py                  # -> kashtan-bike-en-1920x1080-landscape-100s.mp4
python3 make_bike.py --lang ru        # the words in Russian (lv: Latvian)
python3 make_bike.py --size 720p --stills   # look at its shots first (work/bike/stills/)
python3 make_bike.py --music-only     # just the music -> work/bike/music.wav
python3 make_bike.py --synth fluidsynth   # the music through FluidSynth instead of Chrome's Web Audio -> ...-100s-fluidsynth.mp4
python3 make_bike.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC
```

My bike, the red-orange Orlyonok, through a year: every season, the times of day from morning to the small hours, and
fair, rain, a summer shower and falling snow, round the yard and out into the town, five blocks and no further. It opens
on the bike against the wall by our door and closes on it leaned against the chestnut, with the game's own lines between:
getting it the year I turned twelve, and the edge of the five blocks. Spring: through my eyes off from the door, round the
chestnut under its candles, down the lane by the lilacs, out through the gateway. Summer: past the synagogue, fast down
Stabu iela at noon, looking up at the houses, round a corner from above, through the lane's puddles in a shower, the
evening sun on Stabu, the yard at night, St. Gertrude's on the white night. Autumn: the chestnut gold and its leaves
coming down, rain on the cobbles of Ģertrūdes iela, dusk and the lamps, the edge of the town. Winter: round the chestnut
in the snow, through my eyes down the lane in the snow, weaving from side to side, a turn on every two beats, round St. Gertrude's on a clear frosty day, Stabu at night under the
lamps. Then the whole year in one ride round the chestnut, the seasons running on as I go, and the bike leaned against
the trunk, close enough to fill the frame, the lens widening as it pulls back to the whole tree.

- **The rides are the game's own bike**, moved along a spline through each shot's points at the speeds it gives
  (`mkRide` in `bike-shots.js`): the steering and the lean come from the curve and the speed, the cranks go round while it
  pedals and stop as it coasts or slows, the freewheel ticks and the bell rings in the sound pass. Seen from outside the
  rider has the holiday promo's face (`holiday-shots.js`) with its fur hat in the cold and the strand hair of `hair.js`
  in every season, and the game dresses him for the season.
- **Spray**: through a puddle (the game's own, found from its meshes) the front wheel throws a fan of water and the back
  wheel a tail, and a splash is heard; on a wet road a fine tail comes off the back wheel; in the snow, a little powder.
  Each drop is worked out from where and when it was thrown, so any frame can be drawn on its own.
- **The music** is original, 4/4 at 120 a minute (a bar 2 s): one ride's tune in G major with a bridge in E minor, the
  flute in spring, the violins and the glockenspiel in summer, the bridge on the clarinet for the evening, the tune in E
  minor in the autumn rain, everyone stopping on D's seventh as I brake at the edge of the five blocks, the celesta in the
  winter, and the bridge for the year, up into A major, with the tune's first half on the flute for home.

  The music is synthesized in Chrome's Web Audio (`bike-music.mjs`) by default, the same every run, and on the cut's bars to the
  sample. With `--synth fluidsynth` the same composition is played through FluidSynth instead (`bike-music.mjs --midi` collects
  the notes; `make_bike.py` writes them into a MIDI file and renders it through the MuseScore General SoundFont, like the
  landmarks and the Four Seasons: the piano on Grand Piano, the violins on Violin, the cellos on Cello, the flute on Flute, the
  clarinet on Clarinet, the celesta on Celesta, the glockenspiel on Glockenspiel, the harp on Harp, the pizzicato bass on Strings
  Pizzicato, the kick on Timpani and the shaker on Xylophone — the brushes, a noise swish with no SoundFont analog, are left
  out), and the film is named `-fluidsynth`. The synthesized version stays the default, and its film keeps its name.

## My Room

```sh
python3 make_room.py                  # -> kashtan-room-en-1920x1080-landscape-111s.mp4
python3 make_room.py --lang ru        # the words in Russian (lv: Latvian)
python3 make_room.py --size 720p --stills   # look at its shots first (work/room/stills/)
python3 make_room.py --music-only     # just the music -> work/room/music.wav
python3 make_room.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC
```

The treasures of my room and the view from its window: the room through one day, the window through one year. A spring
morning: from the doors at the back, the whole room, 2 m wide and 5 m deep, the window at the end of it full of the
chestnut in flower; the Easter cactus on the sill in flower with the candles beyond it; the window swinging out over the
yard. A summer midday, the window open: the notebook with the tree in pencil and the Post machine's exercises,
Uspensky's book, my Ferrari of Salvo bricks, the porcelain Young Bather, the political map of the world over the sofa
and Rīga's red dot on it, and out of the window the tree in full leaf. An autumn evening, the lamp on: along the
bookshelf to my Zenit, the three conkers on the sill, the tree gold at sunset. A winter night: the desk lamp and the
B3-34's green figures, Dad's chess set on the sofa-bed, the snow falling on the tree with the windows lit round the yard,
and back from the window into the lamp-lit room. The treasures are named under them; the game's own lines where it has
them.

- **The room is the game's own**, seen in its window mode, where the room is lit and the desk lamp can be on
  (`room()` in `room-shots.js`). The things on the table and the shelf are found where the game's own close views look
  at them (`T.desk.views`), so the camera stays on them if the room changes.
- **The seasons** are the game's: the cactus flowers in April and May, so the spring is the middle of May, when the
  chestnut's candles are out too; July; early October, the tree gold; January, snowing.
- **The music** is original, a theme in F in waltz time (3/4 at 72 a minute, a bar 2.5 s) and a variation for each
  season: the celesta over the piano's waltz in spring, the violins with the piano running in summer, the cello in D
  minor in autumn, the piano alone on the winter night, the celesta coming back for the close and over the last chord.

## The Four Seasons

```sh
python3 make_seasons.py               # -> kashtan-seasons-en-1920x1080-landscape-120s.mp4
python3 make_seasons.py --lang ru     # the words in Russian (lv: Latvian)
python3 make_seasons.py --size 720p --stills   # look at its shots first (work/seasons/stills/)
python3 make_seasons.py --music-only  # just the music -> work/seasons/music.wav
python3 make_seasons.py --synth web   # the music played in Chrome instead of FluidSynth -> ...-120s-web.mp4
python3 make_seasons.py --synth web --reuse   # the same, keeping the last render's pictures, words and sound: only the music new
python3 make_seasons.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC
```

Kashtan's year, a season at a time, to Vivaldi's own Four Seasons. Each season opens on the chestnut from the same place
over the old ladies' gardens, the same frame four times over, so the year shows in the one tree: in flower, in full
leaf, gone gold, bare in the snow. Then round the yard, the gardens and the town, cut on the bar lines of its concerto.
Spring, to the first movement's ritornello: up the crown to the candles, an apple tree in blossom, the lilacs by our
house, the tulips. Summer, to the first movement's drowsy heat: the tree at noon, the sunflowers; then, to the last
movement's storm, the storm breaking over the yard and the rain on the lane. Autumn, to the country dance: the conkers
falling and splitting, the creeper crimson on the workshop's wall, St. Gertrude's in the gold lindens, the fire at dusk.
Winter, to the shivering of its first movement: a snowman, snow along every branch, the lane at night under the lamps.
Last, at the same place over the gardens, the year turns from the snow back to May, to Spring's opening again. Each
season's name comes up as it begins.

- **The music** is Antonio Vivaldi's *Le quattro stagioni* (Op. 8 Nos. 1–4), from the [Mutopia
  Project](https://www.mutopiaproject.org/)'s editions of the four concertos, which are licensed [CC BY-SA
  3.0](https://creativecommons.org/licenses/by-sa/3.0/): the end card credits them, and the film's soundtrack is shared
  under the same licence. `make_seasons.py` downloads their MIDI files into `work/mutopia/` the first time (they are not
  in the repository), cuts the excerpts at their bar lines (`SEGMENTS`) and lays the shots on those bar lines; each
  movement keeps the tempo its edition gives it. The notes are played through the recorded samples of the
  [MuseScore General](https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/) SoundFont (MIT licence:
  FluidR3 by Frank Wen, FluidR3Mono by Michael Cowgill, adapted by S. Christian Collins), downloaded into
  `work/soundfont/`: the solo violin, the first and second violins and the violas as a string section, the cellos with
  the double basses an octave under them and the harpsichord on the bass line. By default
  [FluidSynth](https://www.fluidsynth.org/) plays them (`brew install fluid-synth`): `fluid_music` writes them into a
  MIDI file, each part on its own channel with its instrument, level and place, and FluidSynth renders it with its own
  reverb, the same every run. With `--synth web` Chrome's Web Audio plays them instead (`seasons-music.mjs`, with
  `sf2.mjs` reading the SoundFont), for when FluidSynth isn't installed; it does the SoundFont's essentials, where
  FluidSynth knows the format fully. `smf.py` reads the scores and writes FluidSynth's MIDI. `--reuse` keeps the
  pictures, the words and the game's sound from the last render in the work folder, so trying the other player takes
  a minute, not ten.

## Watch the Birdie!

```sh
python3 make_photo.py                 # -> kashtan-photo-en-1920x1080-landscape-116s.mp4
python3 make_photo.py --lang ru       # the words in Russian (lv: Latvian); the game's own words, in the finder and the album, too
python3 make_photo.py --stills        # look at its shots first (work/photo/stills/)
python3 make_photo.py --music-only    # just the music -> work/photo/music.wav
python3 make_photo.py --synth fluidsynth      # the same music through FluidSynth -> ...-116s-fluidsynth.mp4
python3 make_photo.py --reprint       # take the film's pictures again
```

*Сейчас вылетит птичка! / Tūlīt izlidos putniņš!* The joys of photography in Kashtan, one October day with my Zenit, from
the shelf in the morning to the album the morning after. At the open window the finder comes up on the chestnut, by the
table, and the shutter goes; the print. Under the tree, the same picture on Svema black and white and on ORWO colour,
side by side. The cat on the garage roof gets up and goes just as the shutter does: its print is its tail ("The cat would
not wait"). I kick the trunk and the birds burst out of the crown, at the lens. At Dad's chessboard, wide open at 1/30,
the focusing ring turned until the board comes up sharp in the finder, then the aperture clicked to f/11 and the speed to
B, held half a second: the two prints, how much of the board each has sharp. Three prints that did not come out, pale, dark and shaken, to a muted trumpet. At dusk on Stabu the dials go down
to B; under the street lamps B held in my hands, the lamps drawn in loops; at my window B rested on the sill, held four
seconds, the music holding its breath; lying in the grass by the fire, on ORWO. That night Dad and I make my room a
darkroom: a blanket over the window, the red lamp, the enlarger's light on the paper, the picture coming up in the tray,
the prints pegged on a line to dry. The morning after, the album: it opens, its leaves turn, and the birds, large.

- **Every picture it shows is taken in the game, with the game's own Zenit.** `photo-prints.mjs` runs before the
  pictures: for each entry in `PRINTS` (in `photo-shots.js`) it plays the shot it is taken in on the virtual clock, frame
  by frame as `render.mjs` will, up to the moment the shutter goes in it, and releases it there. So each print is what the
  finder showed at that moment, with the game's exposure, depth of field, shake and darkroom: the chessboard's two really
  differ in depth of field, the hand-held B really is smeared. The three that did not come out, and the colour copy of
  the tree, have views of their own. The prints are kept in `work/photo/prints/` (the full JPEG, the album's copy and
  what the game knows of each, for the captions) and taken again only when their entry or their shot's code changes, or
  with `--reprint`. Math.random is seeded for each, so the grain and the dust come out the same every time.
- **The finder, its dials, the prints and the album are the game's own DOM**, so those shots are captured from the page
  rather than the canvas (`dom: true` in a shot: see [ARCHITECTURE.md](ARCHITECTURE.md)). The finder is driven from the
  shot's timeline (the mirror, the counter, B's seconds, a dial clicked to each setting, the game's own shutter, lever
  and dial sounds). The distance shows as the game shows it: by the table where the lens finds the middle, dimmed, and by
  hand where the focusing ring is, the finder as soft as it leaves the middle and darker as the lens is stopped down. The
  prints are dealt over it on the album's own card; the album is the game's, filled with the film's prints and its
  leaves turned by the shot. An upright frame (1080×1920) has the prints laid out for it: one alone most of the width,
  two or three one above another, their film and settings lines larger; the open album as wide as the frame, and the
  birds' caption larger.
- **The darkroom is the film's own**, built in my room for the night and taken away after: the plaid blanket over the
  window, the enlarger on the table with its beam and the negative's picture on the easel, three trays (the print in
  the developer a shader that brings the picture up out of the white, the darks first), the tongs, and the drying line
  across the room with six prints on it; the lamp and the room's light red. Nothing in the game is changed for it.
- **The music** is original, a foxtrot in F (4/4 at 120 a minute, a bar 2 s) for clarinet, piano, plucked bass, brushes
  and xylophone, with a muted trumpet, vibraphone and strings, accordion, flute and a bird. Every shutter falls on a
  beat, with a stab and a rest after it. At night it goes into D minor on the vibraphone, and stops on the sill while
  B is held. The darkroom is a tango, ending chan-chan. The album has the tune again, with the flute running up the
  scale as each leaf turns. `--synth fluidsynth` plays the same notes through the MuseScore General SoundFont.

## The symphony

```sh
python3 make_symphony.py --movement all   # -> kashtan-symphony-fluidsynth.wav and .mp3 (tagged, a chapter to each movement), 20 min
python3 make_symphony.py --movement 4     # one movement -> kashtan-symphony-4-the-synagogue-fluidsynth.wav
python3 make_symphony.py --video          # its film -> kashtan-symphony-1920x1080-landscape-1208s.mp4
python3 make_symphony.py --video --movement 3          # one movement's film, over that movement alone
python3 make_symphony.py --video --movement 1,4,6   # some movements at a time, comma-separated, in the order given
python3 make_symphony.py --video --new-cat          # with the game's new cat (models/cat.glb); newcat goes in the name
python3 make_symphony.py --video --meshy           # the Meshy synagogue (models/synagogue-meshy.glb); meshy goes in the name
python3 make_symphony.py --video --meshy-hq        # the full Meshy model (models/synagogue-meshy-hq.glb); meshy-hq goes in the name
python3 make_symphony.py --video --tuned camera-debug-state.json   # the tuned cameras from the game's debug page
python3 make_symphony.py --video --stills --size 720p  # look at its shots first (work/symphony/film/*/stills/)
python3 make_symphony.py --video --progress            # now and then, how far the drawing has got and when the film will finish
python3 make_symphony.py --video --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC
```

A symphony in D major in six movements, made from the films' own tunes, with the chestnut's tune as its main theme.
I The Yard: the chestnut's tune and the bike's, in sonata form. II The Old Ladies' Gardens: a siciliana on the gardens'
tune, the room's tune in its middle. III Scherzo: The Cat, with a trio on the room's waltz. IV Lament: The Great Choral
Synagogue, the synagogue's violin in the freygish mode and the chestnut's tune with its E lowered to E♭, up to the fire of
4 July 1941. V Elegy: The Rowan, straight on from the lament: the rowan's tune in A minor on the celesta, its berries in
the snow, its first note the E given back. VI Finale: Our Chestnut, straight on from the rowan: the minor third rises to
F♯, the tune goes through the year, and all the films' tunes come back over it. [SYMPHONY.md](SYMPHONY.md) has the
movements bar by bar, the motifs and the orchestra.

- **The music** is played by FluidSynth (`brew install fluid-synth`) through the MuseScore General SoundFont, which is
  downloaded into `work/soundfont/` the first time, as for the yard's films.
- **The score** is `symphony-music.mjs`, one function per movement, run by Node without Chrome. It writes each
  movement's notes into `work/symphony/mvtN.json`, and `make_symphony.py` plays them.
- **The levels:** one movement on its own is normalized to −1 dBFS. The whole symphony is normalized once, so each
  movement keeps its own level. It has 6 s between the movements, and none after the lament or the rowan.
- **Orchestra additions:** two horns and a solo violin, which none of the films has. The violas share the second
  violins' channel, because a MIDI file has fifteen channels besides the drums'.
- **The film** is the films' own shots, cut on the symphony's bar lines (`EDIT` in `make_symphony.py`): the chestnut's,
  the bike's, the gardens', the rowan's, the cat's, the room's, the synagogue's, the Four Seasons' and the trailer's. Each film's shots
  are drawn in a page with that film's own shot files, a pass of `render.mjs` for each film in each movement. The cat's
  and the bike's shots keep time in seconds, so they go where the symphony's bar is 2 s, as in their own films (the
  first movement's Allegro, the scherzo). The rest follow their camera from start to end however long they're held.
  Each movement is put together on its own and faded from and to black. In the silence between movements, a dark card
  gives the next one's name (`cards.mjs`). There is no game sound, only the symphony. At 1080p a whole run takes about
  an hour (61 minutes, 2.9 GB at the default `--crf 16`); `--reuse` keeps the pictures, so changing the words or the
  music takes a few minutes.
- **The cat** is the one modelled in the game's code (`?oldcat`), as the film was made. With `--new-cat` it is the game's
  new cat, the model bought on Fab (`models/cat.glb`, which is not in the repository: `tools/cat_export.py` makes it), and
  `cat-shots.js` frames it as the cat film's new-cat version has it (`catNew()`).

## The files

| file | what it does |
|---|---|
| `make_trailer.py` | The driver. It holds the edit (`EDIT`: the shots in order, each one's natural length, the caption over it, and whether it belongs to the extended cut only) and the drop order (`DROP`). It plans the cut and writes `work/plan.json`. Then it serves the copy of the game, runs the three scripts below, and puts the trailer together with ffmpeg: 0.6 s crossfades (slower where `TIMING` says), the captions faded in and out, a fade from and to black, and the sound compressed and normalized to −16 LUFS. |
| `shots.js` | The shots. Each one sets the world up (season, time of day, weather, the fire, a snowman, the cat…) and gives the camera for each moment of the shot. It runs inside the game's page. |
| `render.mjs` | The pictures. It steps the game one frame at a time on a virtual clock and pipes each frame to ffmpeg as a JPEG; ffmpeg scales it down into `work/clips/<shot>.mp4`, encoded near-losslessly. A frame that comes back wholly black is drawn again. A shot marked `dom: true` is captured from the page instead, so the game's own overlays (Watch the Birdie!'s finder, prints and album) are in it. |
| `audio.mjs` | The sound. It plays the same shots through in real time and records the game's audio output into `work/audio.webm`. |
| `cards.mjs` | The captions and the title card, as transparent PNGs in `work/cards/`. The wording lives here. |
| `lib.mjs` | Shared helpers: finds puppeteer and Chrome, opens the game, and the virtual clock's shim (`SHIM`) that `render.mjs` and `photo-prints.mjs` put in the page. |
| `make_holiday.py` | The holiday promo's driver: its edit in bars (`EDIT`), its end card (`CARDS`), its language (`--lang`). It plans the cut and runs the same scripts, plus `music.mjs`, then mixes the game's sound under the music. |
| `holiday-shots.js` | The holiday promo's shots: the snowmen, the ride, the bike posed along it, the rider's face, the trees in the windows. Loaded after `shots.js`, whose helpers it uses. |
| `hair.js` | The strand hair over the face (`BHAIR`, `hairStrands`, `hairMat`, `hair`): the locks, the strands and the cap, in the head's frame. Loaded after `holiday-shots.js`, which defines the face it lies on. |
| `music.mjs` | The holiday promo's music, Jingle Bells, synthesized offline into `work/holiday/music.wav`. |
| `make_hanukkah.py` | Happy Hanukkah!'s driver: its edit in bars (`EDIT`), its words (`CARDS`), its language (`--lang`). |
| `hanukkah-shots.js` | Happy Hanukkah!'s shots, and its menorah, candles, dreidel, kopecks, latkes and tin sill. Loaded after `cat-shots.js`. |
| `hanukkah-music.mjs` | Happy Hanukkah!'s music, Maoz Tzur and Oy Chanukah for a klezmer band, into `work/hanukkah/music.wav`; `--midi` for FluidSynth, `--fx` for the drum and the sounds alone. |
| `make_carnival.py` | Carnival in Kashtan's driver: its edit in bars (`EDIT`), its words (`CARDS`), its language (`--lang`). |
| `carnival-shots.js` | Carnival in Kashtan's shots: the snowmen's dances and costumes, the five cats and their tracks, the confetti, streamers, garlands, lanterns, sparklers and the chestnut's dress and lights, all a function of the time. Loaded after `holiday-shots.js`. |
| `carnival_music.py` | Carnival in Kashtan's music: the score in `carnival-script.md`, arranged and played through FluidSynth into `work/carnival/music.wav`. |
| `cat_clips.py` | Blender, on the cat's pack: writes 22 more of its clips into `work/cat-clips.glb` for Carnival in Kashtan's cats (never committed). |
| `carnival-script.md` | Carnival in Kashtan's script: the shots bar by bar, the score, the words. |
| `make_cat.py` | A Life of a Cat's driver: its edit in bars (`EDIT`), its words (`CARDS`), its language (`--lang`). |
| `cat-shots.js` | A Life of a Cat's shots: the cat put down, its steps queued, driven by the music's clock. Loaded after `holiday-shots.js`. |
| `cat-music.mjs` | A Life of a Cat's music, an original waltz, synthesized offline into `work/cat/music.wav`; with `--midi`, the same notes into `work/cat/midi-events.json` for FluidSynth (`--synth fluidsynth`). |
| `make_arch.py` | Five Blocks Out's driver: its edit in bars (`EDIT`), its words (`CARDS`), its language (`--lang`). |
| `arch-shots.js` | Five Blocks Out's shots: the houses by where they stand, the time of day for each, the cameras. Loaded after `shots.js`. |
| `arch-music.mjs` | Five Blocks Out's music, an original promenade for piano and strings, synthesized offline into `work/arch/music.wav`. |
| `make_landmarks.py` | The landmarks' films' driver: `--film church` or `--film synagogue`, each film's tempo, edit in bars and words (`FILMS`). |
| `landmark-shots.js` | The landmarks' shots: the seasons, the times of day, the cameras round, over and up each. Loaded after `shots.js`. |
| `landmark-music.mjs` | Their music: the church's organ chorale and bells, the synagogue's violin, strings and harp, into `work/FILM/music.wav`; with `--midi`, the same notes into `work/FILM/midi-events.json` for FluidSynth (`--synth fluidsynth`). |
| `make_inside.py` | Inside the Great Choral Synagogue's driver: its edit in bars (`EDIT`), its words (`CARDS`), its language (`--lang`). |
| `inside-shots.js` | Its shots: the hall in the synagogue's own metres (`L`), lit and shown (`inside`), the doors opening, the cameras (`ISHOTS`). Loaded after `shots.js`. |
| `inside_music.py` | Its music: an anthem in D major for choir and orchestra, written note by note and played through FluidSynth into `work/inside/music.wav`. |
| `make_rebuilt.py` | The Great Choral Synagogue, built anew: its driver, its edit in bars (`EDIT`), its words (`CARDS`). Its music is `inside_music.py`'s. |
| `rebuilt-shots.js` | Its shots, outside (`outside`) and in (`indoors`), the glass alight at dusk (`glow`), the cameras (`RSHOTS`). Loaded after `inside-shots.js`, whose helpers it uses. |
| `make_yard.py` | The yard's films' driver: `--film gardens` or `--film chestnut`, each film's tempo, edit in bars and words (`FILMS`). |
| `yard-shots.js` | The yard's shots: each flower in its season, the tree through its year, the shots that run the season on. Loaded after `shots.js`. |
| `yard-music.mjs` | Their music: the gardens' pastoral for oboe, flute, clarinet, harp and strings; the chestnut's piano and strings, into `work/FILM/music.wav`. |
| `make_bike.py` | A Year on the Orlyonok's driver: its tempo, its edit in bars and its words (`FILM`). |
| `bike-shots.js` | Its shots: the rides (`mkRide`), the spray, the seasons and the cameras. Loaded after `shots.js`, `holiday-shots.js` and `hair.js`. |
| `bike-music.mjs` | Its music: the ride's tune for flute, clarinet, strings, piano, celesta, glockenspiel, harp, plucked bass and soft drums, into `work/bike/music.wav`; with `--midi`, the same notes into `work/bike/midi-events.json` for FluidSynth (`--synth fluidsynth`). |
| `make_room.py` | My Room's driver: its tempo, its edit in bars and its words (`FILM`). |
| `room-shots.js` | Its shots: the room in the game's window mode, the treasures where the game's close views find them, the seasons and the cameras. Loaded after `shots.js`. |
| `room-music.mjs` | Its music: a theme for piano, celesta and cello in waltz time and its four variations, into `work/room/music.wav`. |
| `make_seasons.py` | The Four Seasons' driver: its segments of Vivaldi, each an excerpt of a movement with the shots on its bar lines and its words (`SEGMENTS`); it downloads the scores and the SoundFont into `work/`, and has FluidSynth play the music (`fluid_music`). |
| `seasons-shots.js` | Its shots: the chestnut from the same place each season (`treeCam`), the yard, the gardens and the town in each, the year turning back to May. Loaded after `shots.js`. |
| `seasons-music.mjs` | Its music played in Chrome instead (`--synth web`): the excerpts' notes through the SoundFont's samples, into `work/seasons/music-web.wav`. |
| `make_photo.py` | Watch the Birdie!'s driver: its tempo, its edit in bars and its words (`FILM`), the FluidSynth band (`FLUID`); it runs `photo-prints.mjs` before the pictures. |
| `photo-shots.js` | Its shots: the finder over the game (`phFinder`), the prints dealt (`phDeal`), the darkroom (`phDark`), the album (`phAlbum`, `phLeaves`), the cameras (`PSHOTS`), and the prints it shows (`PRINTS`, `PHOTO_TAKE`). Loaded after `cat-shots.js`. |
| `photo-prints.mjs` | Takes the film's prints in the game, with the game's own Zenit, at the moment each shot's shutter goes, into `work/photo/prints/`; keeps those whose entry hasn't changed. |
| `photo-music.mjs` | Its music: a foxtrot for a small band, into `work/photo/music.wav`; with `--midi`, the same notes into `work/photo/midi-events.json` for FluidSynth (`--synth fluidsynth`). |
| `make_symphony.py` | The symphony's driver: `--movement 1` to `6`, a comma-separated list of them, or `all` for the whole; each part's General MIDI instrument, level and place (`PARTS`), the silences between the movements (`GAP`); FluidSynth plays it. With `--video`, its film: each movement's shots on its bar lines (`EDIT`), the words (`FILM_CARDS`), drawn a film at a time (`SHOT_FILES`). |
| `symphony-music.mjs` | The symphony's score, a function for each movement, into `work/symphony/mvtN.json`: each note's part, time, length, pitch and velocity. |
| `sf2.mjs` | Reads a SoundFont (SF2, or SF3 with its samples Ogg-compressed): a General MIDI instrument's zones and samples. |
| `smf.py` | Reads and writes Standard MIDI Files: a score's tracks, notes, tempo and bars; the MIDI FluidSynth plays. |
| `filter_wind.py` | Filters the wind out of a film's soundtrack: spectral subtraction of the noise floor from the ambient track (the game's own sound), then the same re-mix chain, re-muxed with the video copied unchanged. |
| `prepend_frame.py` | Prepends a frame from a given time in a video to its beginning: `python3 prepend_frame.py VIDEO SECONDS` writes `<name>-prepend-frame.mp4`, the frame at SECONDS as the first frame and the original audio delayed by one frame. The films now get their poster as they are made (`--poster`); this is for the ones made before, and it encodes the film a second time. |
| `ARCHITECTURE.md`, `.pdf` | How the parts fit together. The PDF is built from the Markdown with `spec2pdf.sh --no-click ARCHITECTURE.md`, run in this folder (pandoc, XeLaTeX and mermaid-filter; the script is in the speccheck project). |
| `work/` | Everything intermediate. Safe to delete. |

## Changing the trailer

- **A shot's length, the order, or which caption goes where:** edit `EDIT` in `make_trailer.py`.
- **What's left out of short trailers first:** edit `DROP`.
- **A shot that should stop and hold its last view:** add it to `TIMING` in `make_trailer.py` with `hold` (seconds to
  hold once its camera has stopped) and `fade` (how slowly to fade into the next shot). The synagogue holds 2 s and
  fades over 1.8 s. These seconds aren't stretched or shrunk with the rest. The shot after a slow fade is made
  longer by what the fade takes beyond the usual 0.6 s, so it keeps its own time on screen and its caption.
- **A caption's wording:** edit `CARDS` in `cards.mjs`. To add a caption, add a card there and name it in `EDIT`.
- **A camera or the state of the world:** edit the shot in `shots.js`. A shot looks like this:

  ```js
  { name: 'autumn', warm: 150,
    setup(){ world({ S: 3.36, tod: 0.45 }); },
    cam: u => look(vmix(V(2.3, 1.75, -128.3), V(3.9, 1.75, -130.2), ease(u)), V(T.TREE.x, mix(6.5, 7.5, u), T.TREE.z)) },
  ```

  `u` goes from 0 at the shot's first frame to 1 at its last (or to where it starts holding, for a shot in
  `TIMING`). `look(from, to)` points the camera. `vmix` / `ease` / `orbit` move it, and `tiltUp` tilts from the foot
  of a building to its top (the church and synagogue shots). `V(x, y, z)` is a point in metres: the tree is at
  `T.TREE` (12, 0, −137), the house front is at z = −150, the lane runs along x = −8.4, and Stabu iela is at
  z ≈ −37.
- **The settings `world()` takes:**
  - `S` is the season: 0 is December, 1 March, 2 June, 3 September. Mid-winter is about 0.42, May about 1.65.
  - `tod` is the time of day (0.5 is noon).
  - `weather` is `fair`, `cloudy` or `rain` (snow in winter).
  - `fov` is the lens for a 16:9 frame (vertical, so scope frames use it too and see more to the sides);
    `tallFov` (optional) is the one for portrait and square frames, `scopeFov` (optional) for scope.
  - `mode`: `free` (the default) leaves the camera to the shot. The desk shots use `window`, the only mode in which
    the desk lamp lights the room; the bike shot uses `walk`, and the bike steers and carries the eye.
  - `lamp`: whether the desk lamp is on (default on); `cloud` overrides the weather's cloud cover.
- **Other shot fields:**
  - `warm`: frames (at 30 fps) to run before the shot starts, to let leaves fall, rain soak in or a fire catch.
  - `acam`: where the shot is heard from in the sound pass. The church and synagogue shots use it to carry the
    synagogue's violin under the town.
  - Anything in the game is reachable through `T`. For example, `T.cat`, `T.fire`, `T.CHESS` and `T.BIKE`.
- **A new shot:** add it to `SHOTS` in `shots.js` and to `EDIT`. Mark it `True` there if it should only appear in
  extended cuts, and give it a place in `DROP`.

## How it works

- **A copy of the game.** `make_trailer.py` copies `../index.html` into `work/site/` and adds one line. That line
  lets the scripts read and set the game's own variables through `window.__T`. The game's `?s=…&noui` debug
  switches skip the title screen and hide the interface.
- **The pictures run on a virtual clock.** `performance.now()` and `requestAnimationFrame` are replaced, so time
  only moves when `render.mjs` says so, exactly 1/fps per frame. Each frame is taken from the canvas right after
  it's drawn. The motion is perfectly smooth whether a frame takes 5 ms or 500 ms to draw.
- **The sound can't be stepped like that.** The game's music is generative and runs on the audio clock. So
  `audio.mjs` plays the trailer through once in real time and records the output. Every connection the game makes
  to the speakers is also wired to a recorder. Ambient sounds (birds, rain, the fire, the bike bell, the violin)
  follow the shots. The music changes key with the season, which is why the cut runs through the year in order.

## When something goes wrong

- **"index.html has changed where the trailer hooks in"**: the line the hook goes before was edited. Update
  `anchor` in `build_site()`.
- **Captions in Georgia instead of Cormorant Garamond**: Google Fonts didn't load. `cards.mjs` says so when it
  happens.
- **A black or empty shot, or the camera inside a bush after changing the game**: check with `--stills`, then move
  the camera in `shots.js`. (A single black frame is drawn again automatically, up to three times.)
- **The desk dark in a room shot**: the lamp only lights the room in the game's `window` mode; give the shot
  `mode: 'window'` in `world()`.
- **To see what Chrome is drawing with**: open `chrome://gpu` in the same Chrome. Headless Chrome on a Mac uses
  the Apple GPU through Metal.
