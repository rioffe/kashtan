# The making-of pictures

These scripts make the pictures in [MAKING-OF.md](../MAKING-OF.md). Every picture is a frame from the game itself at
1920×1080, drawn at 3840×2160 and scaled down.

```sh
cd docs/making-of/tools
python3 make_images.py                   # everything: about 15 minutes on an M-series Mac
python3 make_images.py --step compose    # only rebuild ../images/ from what's already in work/
python3 make_images.py --step stills --films room,cat
node snap.mjs pairs.json                 # only the then-and-now pairs -> work/snap/out/*.png
```

You need what the trailer needs ([trailer/README.md](../../../trailer/README.md#what-you-need)): macOS with Google
Chrome, Node 18+ with puppeteer, ffmpeg, Python 3 and internet access. The compose step also needs Pillow.
Intermediate files go in `work/`, which git ignores.

## The three steps

| step | what it does | output |
|---|---|---|
| `stills` | runs each film's `--stills` (`trailer/make_*.py`), which draws the first, middle and last frame of every shot on the trailer's virtual clock | `work/stills/<film>/stills/NN-<shot>-{a,b,c}.jpg` |
| `pairs` | `node snap.mjs pairs.json`: the same camera at an old commit and at `7c2fb60` | `work/snap/out/<name>.png` |
| `compose` | picks the frames listed in `make_images.py` (`SINGLE`, `GRIDS`), scales them to 1920×1080, tiles the two composites | `../images/NN-<name>.jpg` |

The pictures of the game as it is now are the films' own shots, with their own camera work. Nothing new was framed for
them. The stills step uses the working tree's `index.html`, so check out `7c2fb60` to make them exactly as the article
has them. The pairs pin their commits in `pairs.json`.

## `snap.mjs`: the game at any commit

`snap.mjs` takes a commit's `index.html` (`git show <commit>:index.html`), appends one hook before its last
`</script>`, serves it locally and screenshots it in headless Chrome. The game is never changed. The hook does two
things:

- **`window.__T`**, a proxy onto the game's module scope, the same trick the trailer uses: a direct `eval` inside the
  module reads and assigns its variables, so `__T.mode = 'free'` or `__T.camera` work at any commit.
- **A wrapper round `renderer.render`** that calls `window.__lock()` just before the main camera draws. A job with
  `cam` sets the game's mode to `'free'`, which no movement code handles at any commit, and `__lock` puts the camera at
  `cam.p` looking at `cam.t`.

Early commits have no `?noui`, so the overlay is hidden by hiding every element of the page that isn't the canvas.
Early commits also know fewer URL switches: the first had only `s`, `tod`, `x`, `z`, `yaw`, `pitch`, `m` and `p`. A pinned
camera works everywhere. The cat pair uses `catpose`, `cl`, `ca` and `ch`, which are the same from 11 November on.

These shots run in real time, so wind and falling leaves make every run a little different. The cat also comes and goes
on its own timer: in the article's yard picture it happened to be out on a garage roof. The film stills, drawn on the
trailer's virtual clock, come out the same every time.

### Jobs

```json
{ "out": "candles-today", "commit": "7c2fb60", "query": "s=1.66&tod=0.5&w=fair",
  "cam": { "p": [24.4, 5.2, -139.6], "t": [22.7, 6.2, -140.5], "fov": 45 },
  "pre": 3, "wait": 8 }
```

| field | |
|---|---|
| `out` | the picture's name in `work/snap/out/` |
| `commit` | any commit-ish `git show` takes |
| `query` | the game's URL switches; `s=` skips the title screen at every commit |
| `cam` | optional: pin the camera at `p`, looking at `t`, with lens `fov` |
| `pre`, `wait` | seconds to wait before setting the camera (default 3), and after it before the picture (default 8) |
| `js` | optional: code run in the page once the camera is set (the game is `window.__T`) |
| `probe` | optional: an expression evaluated in the page and printed as JSON, with no picture taken |

Each picture's line in the log gives the camera it was taken from, so a view found with the game's own controls
(`m=window`, `catpose=…`) can be pinned at another commit.

### Finding the same thing at two commits

The world is built from one random stream seeded with 1984, and the code takes care never to shift it. So whatever was
placed at random sits in the same place at every commit since it was added. The candle pair relies on this. A probe
lists the lowest of the chestnut's 2,270 candles (in the tree's own coordinates; the tree stands at x 12, z −137):

```json
{ "out": "find", "commit": "7c2fb60", "query": "s=1.66", "pre": 1,
  "probe": "window.__T.CANDLES.map((c, i) => [i, c.p.x, c.p.y, c.p.z]).sort((a, b) => a[2] - b[2]).slice(0, 8)" }
```

The same probe at `23a4127` returns the same positions.
