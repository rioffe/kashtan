# Proposal: a focus ring for my Zenit

> - **Status:** proposal, 2026-12-06; D-01, D-02, D-03 and D-04 confirmed the same day with the recommended options, and
>   built (see *As built* below, before the appendix). There is **no `SPEC.md` version**: kashtan has no `SPEC.md`. This is a
>   change to `index.html`'s `ZENIT`, to the README's "My Zenit" section and to ARCHITECTURE.md's "My Zenit and the album"
>   section.
> - **Applies to:** `index.html` at 9ee5ca7: `ZENIT`'s dials (`SPEEDS`, `STOPS`, `st.set`, `dial`, `autoMode`, `setUI`,
>   `index.html:12827-12877`), the picture's focus (`focusOf`, `index.html:12982`; `meta.set.s`, `index.html:13003`), the
>   depth pass (`DEP`, `depthMap`, `dropDepth`, `index.html:12960-12980`), the finder's markup and CSS (`#finder`,
>   `index.html:238` and `121-135`), the Zenit's keys (`index.html:11988`) and wheel (`index.html:13031`), and the street
>   lamps' debug panel (`lampDbg`, `index.html:12010`). No other proposal is pending in the repository.
> - **Notation:** the R-, C-, T- and D- ids are this proposal's own, numbered from 01. If kashtan ever has a `SPEC.md`,
>   they are renumbered into it.
> - **Evidence:** three probes of the game on the real GPU: headless Chrome 158 with ANGLE on Metal, an Apple M5 Max,
>   1280 × 720 at a pixel ratio of 1, October (S = 3.3) at noon, the Zenit at the eye. Each probe used five views (§1,
>   Table 1). A single raycast from the middle of the finder took **44.9–64.7 ms** (median of 9), against a whole frame's
>   **7.7–9.5 ms**. A grid of 35 rays over the region `focusOf` reads took **1569–2281 ms**. A depth pass of the finder's
>   view at **48 × 32 took 5.0–6.4 ms** (median of 8), and the print's own pass at 900 × 600 took 18.7–21.3 ms. In four
>   views of five the small pass's distance agreed with the print's to within 2%. The way to repeat the measurements is
>   in the appendix.

## 1. The problem

The Zenit-3M had no autofocus and no meter. Its owner set three things by hand: the speed on the dial on top, the
aperture on the Industar-50's ring, and the distance on the lens's focusing ring. Since b0e5d2d the game gives the first
two to the player: the dials under the frame, By the table or By hand. The third it still does itself. `focusOf`
(`index.html:12982`) takes the 30th percentile of the depth in the middle of the frame, no nearer than 0.65 m and
infinity beyond 600 m. `capture` records that as `meta.set.s` (`index.html:13003`), and the darkroom blurs the print
round it. `dial()` turns only `'t'` and `'N'` (`index.html:12868`), and the keys turn only the speed (`<` `>`) and the
aperture (`-` `+`) (`index.html:11988`).

So the depth of field the darkroom draws can be steered only through the aperture and by where the camera points. The
player cannot:

- focus on a near piece of the chessboard and frame it to one side. The automatic focus follows whatever is in the
  middle when the shutter goes;
- set the ring ahead of time for something that moves: the birds off the chestnut, the cat;
- miss focus at all. The prints are never soft for that reason, which takes away half of what depth of field is for.

The lens on the shelf already has the scale. The shelf model's distance ring is engraved ∞, 20, 10, 7, 5, 4, 3, 2,
1,5, 1,2, 1, 0,9, 0,8, 0,7 and 0,65 (`index.html:2608`), and its depth-of-field scale 3,5 to 16 on each side of the red
mark (`index.html:2606`).

**What a focus preview can be measured with.** A ring is only worth having if the finder shows whether the middle is
sharp. Otherwise a mistake shows up only in the album the next morning. Before writing this proposal I suggested
measuring the middle's distance with a raycast a few times a second. That was measured and is rejected. Table 1 has
the figures from the same five views.

Table 1: what each way of measuring the middle's distance costs, and what it returns.

| View (eye → target) | Frame | 1 ray | 35 rays | Ray's first hit (first visible hit) | Depth pass 48 × 32 | Print's pass 900 × 600 |
| --- | --- | --- | --- | --- | --- | --- |
| chestnut crown (12.9, 1.62, −126.0) → (12, 6, −137) | 8.7 ms | 64.0 ms | 2281 ms | invisible mesh at 0.00 m (10.61 m) | 6.1 ms, 10.89 m | 21.3 ms, 10.88 m |
| rowan (−7.2, 1.62, −132.2) → (−14.7, 3.3, −131.15) | 7.7 ms | 54.1 ms | 1893 ms | 6.16 m | 5.0 ms, 6.18 m | 18.9 ms, 6.23 m |
| street (−13.5, 1.62, −36.4) → (20, 5.2, −37.6) | 9.5 ms | 44.9 ms | 1569 ms | invisible `Points` at 10.16 m (a `LineSegments` at 78.04 m) | 5.9 ms, 65.83 m | 18.7 ms, 115.73 m |
| yard (3.5, 1.62, −127.5) → (12, 5, −137) | 8.2 ms | 64.7 ms | 2260 ms | 12.56 m | 6.4 ms, 12.52 m | 21.2 ms, 12.55 m |
| chessboard, from the film's p-chess eye | 8.0 ms | 54.1 ms | 1893 ms | 0.78 m | 5.2 ms, 0.79 m | 20.4 ms, 0.78 m |

What the table shows:

- **The raycast costs too much.** One ray takes five to seven frames' worth of main-thread time, because three.js
  tests every mesh and instance in the scene with no acceleration structure. Four of them a second would drop a frame
  every quarter second.
- **The raycast is also wrong where it matters.** It hits what is never drawn: an invisible mesh round the eye (0.00 m
  in the chestnut view), and invisible pick boxes such as the Zenit's own (`index.html:2614`), which the game's clicks rely on rays hitting. It also hits lines and
  points within a world unit of the ray, which is three.js's default threshold for them: a `LineSegments` 78 m off in
  the street, where the depth pass saw 116–141 m. With invisible hits filtered out it agreed with the depth pass in the
  other four views (10.61 against 10.7 m, 6.16 against 6.18 m, 12.56 against 12.44 m, 0.78 against 0.80 m). So the
  geometry is right, but the cost and the special cases are not.
- **The small depth pass is cheap and agrees with the print.** At 48 × 32 it costs 5.0–6.4 ms, less than a frame's
  draw, and its distance is within 2% of the print's pass in four views of five. The street disagrees: 65.83 against
  115.73 m. That doesn't matter, because wide open the depth of field at infinity reaches in to 23.8 m (§2, Part A).
  The print's own distance for that view moved between runs too, from 140.95 m in the raycast run to 115.73 m in this
  one, as the traffic moved. In the four views that followed a print-sized pass, the first small pass, its render
  target made anew at the other size, cost 5.3–7.1 ms: a change of size, with the screen's formats kept, cost nothing
  that showed.

## 2. The change

Four parts, cheapest first. Part A stands on its own. B needs A. C needs A, and is the part that makes A worth having.
D is a line of CSS on top of C.

### Part A: the ring

A third dial, `#fdS`, follows the aperture's under the frame: ‹ nearer, › further, the distance between them. It works
like the other two:

- **By the table** (as now): the focus is `focusOf`'s, and the dial shows that distance dimmed, taken from Part C's
  measurement.
- **By hand:** turning any of the three dials goes over to By hand. It copies the speed and the aperture the table gave
  (as `dial()` does now) and puts the ring on the step nearest the distance it was showing. The pill goes back to By
  the table for all three (D-01).

**The ring turns in 24 steps, even in 1/distance, from 0.65 m to ∞, not from mark to mark.** A real ring is
continuous. Stopping only at the engraved marks would leave subjects that cannot be made sharp wide open. At f/3.5 the
depth of field, taking the 0.03 mm circle the lens's scale is engraved for, spans

$$\Delta\!\left(\tfrac{1}{s}\right) \approx \frac{2Nc}{f^2} = \frac{2 \cdot 3.5 \cdot 0.03\ \text{mm}}{(50\ \text{mm})^2} = 0.084\ \text{m}^{-1}.$$

Between 0.65 and 3 m every gap between neighbouring marks is wider than that: 0.65 to 0.7 is 0.110 $\text{m}^{-1}$, 0.8 to 0.9 is
0.139 $\text{m}^{-1}$, and 1 to 1.2, 1.2 to 1.5, 1.5 to 2 and 2 to 3 are each 0.167 $\text{m}^{-1}$. A chess piece at 0.85 m would be soft wide
open at either neighbouring mark. Twenty-four even steps of 1.538 / 24 = 0.064 $\text{m}^{-1}$ leave at most 0.032 $\text{m}^{-1}$ to the nearest
step. That is under the 0.042 $\text{m}^{-1}$ half-depth wide open, so anything from 0.65 m to ∞ can be made sharp at any aperture.
The steps fall at 0.65, 0.68, 0.71, 0.74, 0.78, 0.82, 0.87, 0.92, 0.98, 1.04, 1.11, 1.2, 1.3, 1.42, 1.56, 1.73, 1.95,
2.23, 2.6, 3.12, 3.9, 5.2, 7.8 and 15.6 m, then ∞. The dial shows two significant figures ("0.74 m", "1.6 m", "16 m",
"∞"), with the decimal comma in Russian and Latvian.

Zone focusing, the way a Zenit was used in the street, comes out of the same steps. At f/11 the hyperfocal distance is
7.6 m, so the ring at 7.8 m holds everything from about 3.8 m to infinity sharp. At f/16 the hyperfocal distance is
5.2 m, and the ring at 5.2 m holds 2.6 m to infinity. Focus-and-recompose works by hand too: point at the subject, turn
until it is sharp, then turn the camera. The ring stays where it was put.

**Input.**

- The ring's ‹ ›.
- `[` nearer and `]` further, while the Zenit is at the eye. `lampDbg`'s listener (`index.html:12010`) answers `[` and
  `]` anywhere today, so it yields while `ZENIT.up` (D-04).
- **Alt + wheel**, a step a notch. Alt + a letter is the cat's secret (`index.html:11976`), but Alt + the wheel is free.
- On a touch screen, the same ‹ › buttons. On a low screen the three dials stand in a column beside the frame, as the
  two do now.

**The picture.** By hand, `capture` takes the ring's distance as the depth of field's `s` (`P.dof.s`, and `meta.set.s`
as now, 1e4 for ∞). `focusOf` is still worked out and kept as `meta.set.d`, the middle's distance, for Part B's caption.

### Part B: what the print says

By hand, the settings line under a print shown large (`photoSettings`, `index.html:12816`) adds the distance:
"1/125 · f/11 · 7.8 m", "1/30 · f/3,5 · 0,74 м". The first time a by-hand picture's middle comes out soft (the circle
there over 2 px across on an 1800 px print), a caption says so, once, the way the shaken one does (`say`,
`index.html:12849`): *I hadn't turned the ring to where it was: it would come out soft.*

### Part C: the finder shows the focus

While the camera is at the eye, with the mirror down, B not open and the album shut, every 0.25 s:

1. A depth pass of the finder's view at 48 × 32 goes into a render target of its own, `DEP.pv`, with the same formats
   as `DEP.rt`. `focusOf` reads the middle's distance $d$ from it. Measured: 5.0–6.4 ms, once every fifteen frames at
   60 fps.
2. The circle that distance makes in the finder, with the ring at $s$ and the aperture at $N_p$ (D-02), $f$ = 50 mm and
   the frame $w_f$ CSS pixels wide for 36 mm of film, is

   $$c_{px} = \frac{f^2\,|d - s|}{N_p\, d\,(s - f)} \cdot \frac{w_f}{36\ \text{mm}}.$$

3. The canvas is blurred with CSS, `filter: blur(σ px)`, with $\sigma = c_{px}/4$. That is a uniform disc's standard
   deviation, eased over 0.15 s, nothing under 0.3 px and at most 12 px. `#finder` is drawn over the canvas, so the
   frame, the info line and the dials stay sharp.

By the table, $s = d$, and the finder is sharp, as it is now. The whole frame blurs by the one amount, so the finder
answers one question: is what is in the middle sharp? How the rest falls off is left to the print. The game's finder is
already drawn as a ground glass (its grain, `--gg`), and on a ground glass focus is judged by how sharp the picture
looks.

### Part D: the finder darkens as the lens stops down

The Industar-50 has no automatic diaphragm: the aperture ring closes the diaphragm itself. So the finder shows the
picture at the set aperture, and dimmer. If D-02 takes the set aperture, the same `filter` gets
`brightness(2^(−0.35 · 2 log2(N / 3.5)))`: f/8 is 0.83 of a stop darker, f/16 1.5 stops (D-03). That is gentler than the
real 4.4 stops at f/16, so a night finder stays usable. It is the cue that the lens is stopped down, and the reason
photographers focus wide open.

```mermaid
flowchart TB
    RING["ring: st.set.ring (Part A)"] --> S["s, the focus distance"]
    AUTO["By the table: focusOf(D)"] --> S
    PV["DEP.pv: 48 × 32 every 0.25 s (Part C)"] --> D["d, the middle's distance"]
    D --> AUTO
    D --> BLUR["canvas filter: blur(σ), brightness (Parts C, D)"]
    S --> BLUR
    S --> CAP["capture(): P.dof.s, meta.set.s"]
    CAP --> DEV["develop(): depth of field"]
    CAP --> LINE["photoSettings · 7.8 m, the caption (Part B)"]
```

*Figure 1: where the ring's distance and the measured distance go (Parts A to D).*

Proposed rows, drafted for ARCHITECTURE.md (the design) and the README (how to use it):

| Family | Draft |
| --- | --- |
| **C-01** | `st.set` MUST be `{ auto, t, N, ring }`, `ring` an integer 0–24. Its distance MUST be `ring === 24 ? ∞ : 1 / ((1 / 0.65) · (1 − ring / 24))` metres. A stored `st.set` without a valid `ring` MUST load with `ring = 19` (3.12 m) and its `auto`, `t` and `N` unchanged. Source: §2 Part A. |
| **C-02** | A picture's `meta.set` MUST keep `s`, the focus distance used (metres, 1e4 for ∞), in both modes. By hand it MUST also carry `ring`, and in both modes `d`, `focusOf`'s distance of the middle. Prints stored before the change MUST still be read, with `ring` and `d` absent. Source: §1 (`index.html:13003`). |
| **R-01** | By the table, the focus MUST be `focusOf`'s, as now, and the focus dial MUST show the last measured `d` (Part C), dimmed like the other two. Source: §2 Part A. |
| **R-02** | Turning any of the three dials while By the table MUST go over to By hand, keeping the table's `t` and `N` and setting `ring` to the step nearest `d` in 1/distance. The pill MUST put all three back on the table (D-01). Source: §2 Part A. |
| **R-03** | By hand, `capture` MUST use the ring's distance as `P.dof.s` and `meta.set.s`. Source: §2 Part A. |
| **R-04** | While `ZENIT.up`, `[` MUST step the ring nearer and `]` further, and Alt + the wheel MUST step it a notch at a time; `lampDbg` MUST ignore `[` and `]` while `ZENIT.up` and behave as now otherwise. `#fdS`'s ‹ › MUST do the same by click and by touch, and on a low screen MUST stand in the column with the others. Source: §2 Part A, `index.html:12010`. |
| **R-05** | By hand, `photoSettings` MUST end with ` · ` and the distance at two significant figures and `tr(' m')`, or `∞`, with a decimal comma in Russian and Latvian. Source: §2 Part B. |
| **R-06** | The first by-hand picture whose middle's circle exceeds 2 px across on an 1800 px print MUST raise the caption *I hadn't turned the ring to where it was: it would come out soft.* once (`say('focus', …)`). Source: §2 Part B. |
| **R-07** | While the camera is up, the mirror down, B not open and the album shut, the middle's distance MUST be measured every 0.25 s by a depth pass at 48 × 32 into `DEP.pv`, a target with `DEP.rt`'s formats, read by `focusOf`. It MUST be read back through a pixel-pack buffer and a fence, a frame or more after it is drawn, never with a synchronous `readPixels` (as built: see *As built*). `dropDepth` MUST dispose of it. Source: §1, Table 1. |
| **R-08** | While the camera is up, the canvas MUST carry `filter: blur(σ px)` with σ = c_px / 4 from §2 Part C, eased over 0.15 s, none under 0.3 px, at most 12 px. The filter MUST be removed when the camera comes down. Source: §2 Part C. |
| **R-09** | If D-03 is confirmed, the same filter MUST carry `brightness(2^(−0.35 · 2 log2(N / 3.5)))`. Source: §2 Part D. |
| **T-01** | A stored `st.set` without `ring` loads with `ring = 19`; ‹ at ring 0 and › at ring 24 do nothing; the dial reads "0.65 m", "3.1 m", "16 m", "∞" in English and "0,65 м" in Russian. |
| **T-02** | From the film's p-chess eye at f/3.5 by hand, a picture with `ring` at 0.78 m has `meta.set.s = 0.78`, and with `ring = 24` its middle is visibly softer (the variance of the Laplacian over the middle lower by more than half). |
| **T-03** | With the browser's Metal shader cache cleared, the first finder frame with the preview running takes under 100 ms, as the first picture's 57 ms in ARCHITECTURE.md. |
| **T-04** *(recorded)* | Median and 95th-percentile frame time with the Zenit up, preview on against off, in Table 1's five views, on this Mac and on a phone, recorded. |
| **T-05** *(recorded)* | The CSS blur's own cost: frame interval with σ = 12 px against none, in headed Chrome and in Safari on an iPhone, recorded. |
| **T-06** | `[` and `]` with the Zenit up turn the ring and do not show the lamp panel; with it down they work the lamp panel as before. |
| **T-07** | Upright and on its side on a phone, at the eye, with the caption showing: the three dials, the pill, the info line and the caption overlap nothing, as checked for 4b8d963. |

## 3. What it costs

- **No new dependencies.** No shader is compiled: the preview's pass draws with the screen's own programs through a
  target with the screen's formats, and its depth-to-bytes material, `DEP.mat`, already exists.
- **Per frame:** 5.0–6.4 ms once every 15 frames at 60 fps on this Mac (Table 1), and nothing while the camera is down.
  **Not measured:** a phone, where the pass costs more, and the CSS blur's compositing. T-04 and T-05 record both. If a
  phone can't afford 4 Hz, the pass can run only when the view has turned more than about a degree since the last one,
  or at 2 Hz.
- **The capture is unchanged** but for where `s` comes from.
- **Saved state:** `st.set` gains `ring` (C-01). Old saves and old prints still load (C-01, C-02).
- **The film.** *Watch the Birdie!*'s prints are taken with the game (`trailer/photo-prints.mjs`). Its by-hand entries
  in `PRINTS` (`trailer/photo-shots.js`) would need a `ring` to keep their focus when they are next taken. They are
  kept in `work/photo/prints` and taken again only if their entry changes or with `--reprint`. Its finder shots would
  show the third dial.
- **Translation:** the caption in R-06, the unit, and the dial's `aria-label`s, "Nearer" and "Further", in Russian and
  Latvian.
- **Guaranteed and not.** Everything here is deterministic code: nothing depends on a model's judgement. What can turn
  out wrong is cost on slower hardware, and T-04 and T-05 measure that. Parts A and B are worth doing without C, but a
  ring without the preview means finding out at breakfast.

## 4. Alternatives considered

| Alternative | Why not |
| --- | --- |
| A raycast from the middle of the finder, a few times a second (what I suggested before measuring) | 44.9–64.7 ms a ray, five to seven frames' draw, and 1.6–2.3 s for a grid; it hits invisible pick boxes and meshes, and lines and points within a world unit of the ray (Table 1). |
| A raycast sped up with a bounding volume hierarchy (three-mesh-bvh) | A new dependency and a tree to build and keep up for every moving and instanced thing (leaves in the wind, birds, cars, the cat), and it would still miss what shaders move or alpha cuts out. The depth pass sees exactly what is drawn. |
| True depth of field in the finder: a depth pass every frame and a blur shader | The print-sized pass alone is 18.7–21.3 ms (Table 1), twice a frame, and a post-process shader is a new pipeline to compile. The uniform blur answers the question the player has. |
| No preview: the ring only, focus judged in the album | The cheapest, and true to waiting for the prints. But a missed focus can't be put right until the next morning, after the roll is finished. It stays the fallback if T-04 or T-05 fails on a phone. |
| The ring stopping only at the engraved marks | Every gap between marks from 0.65 to 3 m is wider than the depth of field wide open (§2 Part A), so subjects between them could never be sharp at f/3.5. |
| A focusing aid: a split image, or a light that comes on when sharp | That would be another camera's. The game's finder is a ground glass, and judging the picture's sharpness on it is the skill. |
| Focus on a pill of its own, apart from the exposure (D-01's other side) | Two pills under the frame on a phone, and one more state to explain, for a mixture most players won't want. |

## 5. Decisions for the requester (D-01, D-02, D-03, D-04, all to confirm)

| ID | Statement |
| -- | --------- |
| **D-01** | One pill for all three dials, By the table giving the table's exposure and the automatic focus together (recommended: one mode to understand, and one pill on a phone; By hand is the whole camera) versus focus with a pill of its own, so the table's exposure can go with focus by hand (more combinations, two pills under the frame). |
| **D-02** | The finder's blur at the set aperture (recommended: it previews the middle of the print honestly, it is what the Industar-50's finder showed, and it shows what stopping down does before the album; the price is focusing wide open and then stopping down, as photographers did) versus always wide open (a missed focus is easier to see, but the finder shows blur the print at f/11 won't have). |
| **D-03** | The finder darkening softly as the lens stops down, 0.35 of the real stops (recommended: the cue to focus wide open and why, still usable at night) versus not darkening (every finder as bright as now). Only if D-02 takes the set aperture. |
| **D-04** | `[` and `]` for the ring, with the lamps' debug panel yielding them while the Zenit is up (recommended: the natural pair for "less" and "more", and the panel is a debugging tool) versus another pair, such as `9` and `0` (the digits 1 to 4 are the seasons), leaving the panel alone. |

## 6. What the change does not do

- **Stays as it is in every case:** the exposure model, B, the shake and `braced()`, the darkroom's depth of field
  (`develop` already takes `s`), the lab's hours and the album. Prints already taken keep the focus they were taken with.
- **The finder's blur is one amount over the frame.** It tells whether the middle is sharp. A near thing off to the side
  will still look sharp in the finder and come out soft in the print.
- **The preview lags** by up to 0.25 s plus the 0.15 s ease when the camera swings from near to far.
- **The shelf model's distance ring doesn't turn** to the set distance. It is a decal on a fixed mesh, and the camera
  isn't drawn while I carry it. That can be a later change.
- **Phones are unmeasured.** T-04 and T-05 are recorded rather than asserted for that reason. If either comes back bad,
  the measurement runs less often (§3). Failing that, Part C is dropped and the fallback in §4 is taken, rather than
  shipping a finder that stutters.

## As built

Built in `index.html` on 2026-12-06 with D-01 to D-04 as recommended, and the README and ARCHITECTURE.md brought up to
date. Where it differs from §2:

- **The preview's depth is read back late, not at once.** As first built, with `readRenderTargetPixels`, the frames that
  measured held until the GPU had drawn the pass. At 1920 × 1080 in the yard, p95 frame time went from 17.3 ms to 22.8 ms, one
  frame in fifteen missed at 60 Hz, even on this Mac. Split up, the pass was about 1 ms of draw calls and 3–3.5 ms of GPU
  time, nearly all triangles: 7.79 million in the yard, 7.72 million at the chestnut. Drawing only the middle of the frame
  (`setViewOffset`) left 7.78 million and saved about 0.4 ms, so it was not that. The pass now copies its packed bytes into a
  pixel-pack buffer and sets a fence; a frame or two later, when the fence has signalled, `getBufferSubData` reads them.
  The prints keep the synchronous read.
- **Shift with `[` `]` turns the ring four steps at a time**, so 0.65 m to ∞ is six presses rather than twenty-four.
- **The first turn of the ring has a caption of its own:** *The distance is on the lens’s other ring: I turned it until
  what I was taking came up sharp on the ground glass.* It takes the place of the no-meter caption when the ring is the
  first dial turned.
- **R-06's caption reads:** *Out of focus, I thought: the ring was not at its distance. It would come out soft.*, in the
  voice of the under- and over-exposure ones.
- **The film keeps its finder as it was.** *Watch the Birdie!* draws the game's finder itself, and its style hides the third
  dial. Its prints set no ring, so they keep the automatic focus.

The tests, in headless Chrome 158 on Metal, a fresh profile each run:

| Test | Result |
| --- | --- |
| T-01 | A fresh state loads `{ auto: true, t: 125, N: 8, ring: 19 }`. A save from before the ring, `{ auto: false, t: 60, N: 5.6 }`, loads with `ring: 19` and the rest kept. `]` six times with Shift reaches ∞ and stops. The dial reads 0.82 m, 0.87 m, 5.2 m and ∞. Settings lines read "0,82 м" in Russian and "0,82 m" in Latvian. |
| T-02 | From the p-chess eye at 1/30 and f/3.5, braced: the ring at 0.82 m (the middle at 0.80 m) gave a sharpness of 163.5 (the variance of the Laplacian over the middle), the ring at ∞ gave 16.2, and by the table 164.1. The ∞ print raised R-06's caption. |
| T-03 | Cold profile: 144 programs before raising, 145 after the first measures. The one is the depth-packing shader, compiled on raising as before. The first 20 frames after raising stayed at or under 18.8 ms. |
| T-04 *(recorded)* | This Mac, 1920 × 1080, the yard, 300 frames each: by the table, preview on, p95 18.1 ms, max 19.4; off, p95 17.3, max 18.2; by hand with a 9.3 px blur, preview on, p95 18.1, max 19.5. **A phone is still unmeasured.** |
| T-05 *(recorded)* | This Mac: a 9.3 px CSS blur, p95 17.4 ms against 17.6 without. **Safari on an iPhone is still unmeasured.** |
| T-06 | With the Zenit up, `]` turned the ring and the lamp panel stayed hidden; with it down, `]` showed the panel as before. |
| T-07 | 390 × 844 and 844 × 390 on a touch screen, and 1280 × 720 and 1024 × 600, with the ring's caption showing and on B: the dials, the pill, the info line, the caption, the hint, the back button and the camera button overlap nothing. Upright the three dials share one row, the pill under them; on its side they stand in a column beside the frame. |

## Appendix: how the figures were measured

`trailer/work/photo/site/index.html` (the game as the films serve it) was opened in headless Chrome 158 with
`--use-angle=metal`, at `?s=3.3&tod=0.5&noui`, 1280 × 720 at a pixel ratio of 1, with the films' shot helpers loaded
(`look`, `world` from `trailer/shots.js`). For the depth-pass figures the page was served through request interception
with `return { take, putBack, toggle,` replaced by `return { depthMap, focusOf, take, putBack, toggle,`. The game on
disk was not changed. For each view, the eye was locked (`__camLock = look(eye, target)`), the Zenit raised
(`ZENIT.raise()`), and 40 frames drawn. Then:

```js
const gl = T.renderer.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
// a frame: sync(); t0; T.renderer.render(T.scene, T.camera); sync(); t1                     (8 times, median)
// a ray:   rc.setFromCamera({ x: 0, y: 0 }, T.camera); rc.intersectObject(T.scene, true)   (9 times, median; rc.camera = T.camera)
// 35 rays: a 7 × 5 grid over x ±0.14, y ±0.2 in NDC, the nearest hit whose object and ancestors are visible, 30th percentile
// depth:   sync(); t0; const D = ZENIT.depthMap(W, H), s = ZENIT.focusOf(D, W, H); t1      (W × H = 96 × 64 and 1800 × 1200, 9 times, the median of the last 8)
```

The views were those of Table 1. The chessboard view is `world({ S: 3.3, tod: 0.5, fov: 50, mode: 'window' })` and,
with `c = T.desk.views.chess.t`, eye `(c.x + 0.43, c.y + 0.16, c.z + 0.42)` and target `(c.x − 0.03, c.y + 0.03, c.z −
0.03)`. In the raycast run the print's own distance was read back from a picture taken in each view at 1/125 and f/8
(`meta.set.s`: 10.7, 6.18, 140.95, 12.44 and 0.8 m).
