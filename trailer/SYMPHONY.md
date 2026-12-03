# Symphony "Kashtan" in D major

A symphony in six movements built from the films' own tunes, about 20 minutes. The chestnut's tune is the main theme. It is
played by [FluidSynth](https://www.fluidsynth.org/) through the MuseScore General SoundFont, and it has a film made of the
films' own shots (see [The film](#the-film)).

```sh
python3 make_symphony.py --movement all   # -> kashtan-symphony-fluidsynth.wav, the whole symphony, and its .mp3: tagged, a chapter to a movement
python3 make_symphony.py --movement 1     # -> kashtan-symphony-1-the-yard-fluidsynth.wav (2 the-gardens, 3 the-cat,
                                          #    4 the-synagogue, 5 the-rowan, 6 our-chestnut)
python3 make_symphony.py --video          # -> kashtan-symphony-1920x1080-landscape-1208s.mp4, the film
```

| movement | key, tempo | length |
|---|---|---|
| I The Yard | D major; Andante 72, then Allegro 120 | 4:40 |
| II The Old Ladies' Gardens | B♭ major, 6/8, 46 dotted crotchets a minute | 2:43 |
| III Scherzo: The Cat; Trio: My Room | G major at 90, trio in C at 72; 3/4 | 3:29 |
| IV Lament: The Great Choral Synagogue | D freygish (D E♭ F♯ G A B♭ C), Adagio 60 | 2:57 |
| V Elegy: The Rowan | A minor, 3/4 at 66 | 1:22 |
| VI Finale: Our Chestnut | D major, 72 | 4:38 |

## The material

The seven films' tunes share more than their settings. Five motifs come out of them:

| motif | source | notes | its part in the symphony |
|---|---|---|---|
| **x**, the chestnut | `yard-music.mjs`, Our Chestnut, D major | **F♯–E–D**, falling 3, 2, 1; the tune rises to its height in the sixth bar and comes home | the main theme; x drives the whole piece |
| **x♭**, freygish | the synagogue's cadence (`landmark-music.mjs`) | **F♯–G–E♭–D** | x with its E lowered to E♭: the synagogue's tune grows out of the chestnut's |
| **xₘ**, the rowan | the rowan (`yard-music.mjs`), A minor | **E–D–C–B–A**, falling 5 to 1; its close **C–B–A** | x in minor (in D, F–E–D); in D major its head, A–G–F♯–E–D, lands on x |
| **β**, play | the cat (`cat-music.mjs`) and the bike (`bike-music.mjs`), both in G | cat D–B–C–D–G–F♯, bike D–B–D–G–F♯ | one leaping motif of childhood, against x's fall |
| **γ**, home | the room (`room-music.mjs`) and the gardens (`yard-music.mjs`), both in F | room A–C–F–E, gardens A–B♭–C–F–E | the slow, settled material |

The chestnut and the synagogue are both in D, and one note, E against E♭, turns one into the other. The symphony's story
rests on that note: the chestnut's E is lowered to E♭ in the lament; the rowan, in A minor, begins on E, the note given back,
though still in minor; and in the finale the minor third F rises to F♯, and x is whole again.

## I. The Yard

A slow introduction, then a fast movement in sonata form, in D major.

| bars | section | what happens |
|---|---|---|
| 0–7 | Introduction, Andante 72 | the chestnut's tune in B minor on the piano, as in its film's winter, the strings far off; a horn answers with its second half; A's seventh, a timpani roll on A, the violins up the scale as the tempo quickens to 120 |
| 8–19 | First subject | the bike's groove (plucked bass, the piano's chords off the beat, the shaker); the chestnut's tune on the violins, the cellos' parts from its film under it |
| 20–35 | Tutti, transition | the tune for everyone; x down the chords (D, B minor, G, E's seventh), then E's seventh held, the strings running, the horns calling x in A |
| 36–63 | Second subject | the bike's tune in A on the flute, the clarinet answering a sixth under; then the violins, the glockenspiel; the bike's bridge in F♯ minor; x in A passed down the orchestra; the cadence |
| 64–95 | Development | the chestnut's tune in B minor on the cellos, the bike's head on the flute; its first two bars through G, E minor, C and A minor, the strings running; the bike's bridge; everyone stops on D's seventh, as the boy brakes at the edge of the five blocks, and the bike's bell; x♭ on the clarinet, the synagogue far off; the horns over a held A, back |
| 96–119 | Recapitulation | the chestnut's tune for everyone; the bike's tune in D; its bridge in B minor; x down the orchestra |
| 120–131 | Coda | the tune's second half at half speed on the horns and the cellos, the violins running; x three times, slowing; the last chord of D |

## II. The Old Ladies' Gardens

A pastorale, a siciliana in 6/8 in B♭ major; a bar is 2.61 s, as in the gardens' film.

| bars | section | what happens |
|---|---|---|
| 0–3 | Opening | the strings' low B♭, the harp rising, the flute's call from the gardens' film |
| 4–11 | The gardens' tune | the oboe, in B♭ (its film has it in F), the harp's lilting quavers and the strings under it |
| 12–19 | Again | the violins, the seconds a third under; the flute high over its second half; the clarinet's counter-tune; the basses plucked |
| 20–23 | September | the film's little march for the first of September, staccato on the oboe and the flute, to G minor and B♭'s seventh, a horn call |
| 24–39 | The room | the room's waltz tune in E♭ on the clarinet, its beats fitted to 6/8; then the oboe, the clarinet a third under, the horns holding |
| 40–43 | Way back | C minor and F's seventh; the clarinet falling, the flute's call again |
| 44–51 | Everyone | the gardens' tune on the violins, the oboe and the flute, the clarinet's counter-tune, the bassoon's bass, the horns |
| 52–55 | Coda | the oboe softly with the gardens' tune; under it the cellos with the chestnut's first four bars, in B♭ |
| 56–59 | Ending | x in B♭ (D–C–B♭) on the flute, the clarinet, the cellos, slowing; the last chord of B♭ rolled up the harp |

## III. Scherzo: The Cat; Trio: My Room

Three-four.

| bars | section | what happens |
|---|---|---|
| 0–17 | Scherzo, G major, 90 | a plucked waltz; the clarinet's pickup and the cat's tune; then the flute, the clarinet a third under, the strings and the horns |
| 18–21 | The hunter | the bassoon's strut twice, the woodblock ticking |
| 22–26 | Autumn | the tune in E minor on the clarinet over the harp |
| 27–31 | The kick | a timpani thump, a beat of silence, the clarinet scampering down the scale, the plucked strings off across the yard; G's seventh, slowing |
| 32–63 | Trio, C major, 72 | the room's waltz tune on the celesta over the piano's waltz; the violins take its answer; A minor, low in the cellos; the celesta again, quietly; G's seventh, quickening |
| 64–79 | The scherzo again | the cat on the clarinet and the bike on the flute answer each other two bars at a time, the same leap (D–B–D, up to G); both together with the violins; the strut on the bassoon, echoed by the horns |
| 80–85 | | the oboe in E minor; the kick again, bigger, the strings and the flute in the scamper |
| 86–95 | Ending | the cat's tune once more; G with an added sixth and ninth, held, the celesta climbing over it |

The room's tune is in the symphony twice: in the middle of the pastorale, in 6/8, and here, as the waltz its film has.

## IV. Lament: The Great Choral Synagogue

Adagio in D freygish. The synagogue burned on 4 July 1941.

| bars | section | what happens |
|---|---|---|
| 0–1 | Dawn | the cellos and the basses on D and A, the harp up the chord |
| 2–8 | The tune | the solo violin: the synagogue's tune, its answer, its close |
| 9–16 | The chestnut in freygish | the chestnut's tune with E, B and C♯ lowered to E♭, B♭ and C: its first half on the clarinet, far off, as in the first movement; its second half on the violin, so the two make one line |
| 17–24 | G minor | warmer, the harp running, the horns holding; a half close on D |
| 25–29 | Pressing | the tune an octave up, the first violins with it, the tempo pushing from 60 to 68 |
| 30–33 | The fire | everyone, the harp silent: the strings trembling on C's diminished seventh and E♭, the horns with x♭ at half speed, the woodwinds and the violin wailing, the timpani rolling; cut off on D |
| 34 | Silence | one soft timpani D |
| 35–38 | The close | low and soft on the violin, no harp |
| 39–43 | Ending | x♭ once more, high and alone; the bare fifth, D and A, held. No major chord: the rowan begins from it |

## V. Elegy: The Rowan

A slow waltz in A minor, three-four at 66, sung as a Russian romance is, straight on from the lament. The rowan grows by the last
garage; its red berries under the snow follow the synagogue's fire. The ghetto's Jews were shot at Rumbula on 30 November and
8 December 1941, in the snow.

| bars | section | what happens |
|---|---|---|
| 0–1 | Out of the lament | its D falls away, its A held low; the harp up A minor's chord, its E the first E since the lament |
| 2–9 | Winter | the rowan's tune on the celesta, high, over the strings held, far off |
| 10–17 | The climb | its second tune, in C, on the violins, the celesta catching its head, the harp under it; then the cellos, the violins holding over them; to E, a half close |
| 18–23 | The berries in the snow | the tune's middle on the celesta again; single notes, a few at a time, as the birds take the berries; under the last, the solo violin's E, from nothing |
| 24–26 | The close | the tune's close on the solo violin, silent till now, the cellos under it, the harp coming in |
| 27 | Ending | A major, held, the harp up through it, the celesta's high A: the finale's dominant |

## VI. Finale: Our Chestnut

Variations through the year, in D major, straight on from the rowan.

| bars | section | what happens |
|---|---|---|
| 0–3 | Out of the rowan | its A still held in the basses; the violin's F–E–D, x in minor, then its F rising to F♯; the piano finds x over D, the horns D major under it |
| 4–11 | The tune | the chestnut's tune whole, on the piano, as in its film |
| 12–19 | Winter | B minor on the piano, its second half an octave up with the celesta, for the snow |
| 20–27 | Spring | the cellos sing it, the violins take its second half; a bird or two on the flute |
| 28–35 | Summer | the piano has it, the cellos singing a part under it |
| 36–39 | Night | the strings' D and G with their sevenths, the piano's high notes like stars; the rowan's tune far off on the flute, in D, landing on x |
| 40–47 | Autumn | B minor on the cellos; the chestnuts dropping a note at a time on the piano; the basses plucked |
| 48–55 | Back to the tree | the tune on the horns and the cellos; over it, two bars each, all in D: the cat (clarinet and flute), the bike (flute), the gardens (oboe), the room (celesta) |
| 56–63 | The synagogue | the solo violin with its tune now in D major (E♭, B♭, C raised to E, B, C♯), the harp under it; A's seventh, swelling |
| 64–71 | Everyone | the chestnut's tune for the whole orchestra: the violins, the solo violin over them, the woodwinds, the horns on the cellos' parts, the timpani |
| 72–75 | Its height | the tune's height and its close at half speed |
| 76–78 | Ending | x three times, quieter (piano, celesta, clarinet); the last chord of D rolled up the piano, ringing |

## The orchestra

Flute, oboe, clarinet, bassoon, 2 horns, timpani, harp, celesta, glockenspiel, piano (the chestnut's), a solo violin (the
synagogue's), strings, and a shaker and a woodblock. Each part is a General MIDI instrument from the SoundFont, with its
level, its place on the stage and its reverb (`PARTS` in `make_symphony.py`).

- **The violins and the violas** play on the string-section patch (48), the held strings on Strings Slow (49), the plucked
  strings on Pizzicato (45). The violas share the second violins' channel (`SHARE`): a MIDI file has fifteen channels besides
  the drums', and the first movement uses sixteen parts.
- **The finale** uses exactly fifteen, so it has no bassoon, glockenspiel or shaker.
- **The horns** are new: none of the films has them.

## How it is made

- **`symphony-music.mjs`** is the score, one function per movement. It runs in Node, without Chrome, and writes
  `work/symphony/mvtN.json`: each note's part, time and length in seconds, pitch and velocity.
  - **Notation:** melodies are written as `[note, beats]`, harmonies as `[chord name, beats]` (`'Em7'`, `'D/F#'`, `'Cdim7'`).
    Each movement has a tempo map, steady or changing gradually (`score`).
  - **Accompaniments:** the films' ones are shared helpers (`kit`): the strings holding the chords, the bike's groove, the
    harp, the chestnut's left hand on the piano, the horns, the strings running, the timpani rolls.
  - **Themes:** the tunes are taken from the films' own scores and moved by key, by the steps of a scale (`diatonic`), into
    freygish (`frey`) or back into major (`major`).
- **`make_symphony.py`** puts the notes into a MIDI file, an instrument to each part, and has FluidSynth play it with its
  reverb; then a gentle compressor over it.
  - **One movement:** normalized to −1 dBFS on its own.
  - **The whole symphony** (`--movement all`): each movement is rendered at its own level, the movements are joined with
    6 s between them (none after the lament or the rowan), and the whole is normalized once, so the quiet movements
    stay quiet.
  - **Downloads:** the SoundFont is fetched into `work/soundfont/` the first time (`fetch` in `make_yard.py`).
- **The same every run:** the score is written out, not generated, and the small variations in timing and velocity come
  from a fixed seed for each movement (`SEED`).

## Levels in the whole

| movement | mean level |
|---|---|
| I The Yard | −18.7 dB |
| II The Gardens | −20.3 dB |
| III The Cat | −22.7 dB |
| IV The Synagogue | −19.6 dB |
| V The Rowan | −23.1 dB |
| VI Our Chestnut | −19.7 dB |

The whole is −17.0 LUFS, with a loudness range of 11.8 LU. The lament's mean is held down by its silences; the rowan is the
quietest movement; the fire is the loudest point in the symphony.

## The film

```sh
python3 make_symphony.py --video                       # the whole symphony's film, 1080p
python3 make_symphony.py --video --movement 4          # one movement's film, over that movement alone
python3 make_symphony.py --video --stills --size 720p  # the first, middle and last frame of each shot, tiled
python3 make_symphony.py --video --size 4k             # larger (also --fps, --crf, --supersample, --codec)
python3 make_symphony.py --video --size 5160x2160 --fps 60 --best   # the 2.39:1 master: drawn at 8875x3715, 10-bit HEVC
```

The pictures are the films' own shots, cut on the symphony's bar lines. Each movement's edit (`EDIT` in
`make_symphony.py`) gives each shot's name, the bar it comes in on, and whether it cuts or dissolves there.

| movement | its shots |
|---|---|
| I The Yard | the chestnut in winter for the introduction; the whole of the bike's year for the exposition, out from the door to the town and through the seasons; the chestnut's summer night and autumn for the development, the bike braking at the edge of the five blocks, the synagogue far off; the trailer's yard for the recapitulation and the coda |
| II The Old Ladies' Gardens | the gardens' flowers in the order they come out, the gladioli for the September march, the room's window over the yard for the room's tune, the chestnut in flower over the gardens under the cellos, the first snow at the end |
| III The Cat; My Room | the cat's life for the scherzo: the sparrow for the bassoon's strut, the climb in autumn, the kick on the kick; the room's treasures through the day for the trio; the cat again, and the bike answering it, for the scherzo's return |
| IV The Great Choral Synagogue | the synagogue through its year; the chestnut bare in the snow for its tune in freygish; dusk over the town for the fire; a bar of black for the silence; its winter night with its fate in the trailer's words, and its gables held to the end |
| V The Rowan | its berries in the snow for the celesta's tune; up onto the last garage and the scarlet berries for the climb; November's bare branches and the birds' winter for the single notes; the snow again for the close |
| VI Our Chestnut | the chestnut through the year from the Four Seasons and its own film; the cat, the bike, the gardens and the room for their tunes; the synagogue in summer for its violin in major; the year turned back to May for the whole orchestra; the year from my window under the last chord and the end card |

- **Which page draws a shot:** each film's shots need that film's own shot files (`SHOT_FILES`), so each movement is
  drawn a film at a time, a pass of `render.mjs` each. A shot used twice in one movement is drawn in a second pass.
  The trailer's own shots are drawn with the yard's.
- **Time in seconds:** the cat's steps and the bike's ride run on the music's clock, so their shots go where the bar is
  2 s, as in their own films: the first movement's Allegro (4/4 at 120) and the scherzo (3/4 at 90). The other shots
  follow their camera from start to end, however long they're held.
- **The words** (`FILM_CARDS`, in `cards.mjs`):
  - the title over the first shot, and the first and last movements' names as labels;
  - in the 6 s silence after the first three movements, a dark card with the next movement's name;
  - the synagogue's fate in the trailer's words;
  - the game's own title at the end.
- **Assembly:** each movement is put together on its own (`assemble` in `make_trailer.py`) and faded from and to black.
  The movements and the silences' cards are then joined, and the symphony is laid under them as it is, without the
  game's own sound. The poster, the frame put first (`--poster`, as the trailer's), is the first movement's title fully
  up, at 8.1 s, taken from the movements as the last encode gets them; the symphony starts a frame later with the film.
- **How long it takes:** at 1080p with supersampling, a whole run takes about an hour (61 minutes; 2.9 GB at the
  default `--crf 16`, about 20 Mb/s). `--reuse` keeps each pass's pictures where its shots, size and frame rate haven't
  changed, so changing the words or the music takes a few minutes. The 720p stills of every shot take about 8½ minutes.
- **`--best`**, as the trailer's: supersample 2 at any size, as far as Chrome allows (5160×2160 is drawn at 1.72×); the
  frames grabbed at JPEG 0.97; each movement kept near-lossless (CRF 4) until the last encode; then CRF 12 with x264's
  slower preset, or CRF 14 with 10-bit HEVC (tagged `hvc1`), which is picked for frames larger than 4096×2304.
