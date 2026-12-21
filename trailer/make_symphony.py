#!/usr/bin/env python3
"""The symphony "Kashtan" in D major: the films' tunes made into six movements (symphony-music.mjs), played by FluidSynth through the
MuseScore General SoundFont (brew install fluid-synth); and its film, the films' own shots cut on its bar lines.

    python3 make_symphony.py --movement 1     # -> kashtan-symphony-1-the-yard-fluidsynth.wav (and work/symphony/mvt1.wav)
    python3 make_symphony.py --movement all   # -> kashtan-symphony-fluidsynth.wav: all six, at their own levels, the lament, the rowan and the finale played straight on;
                                              #    and kashtan-symphony-fluidsynth.mp3, tagged (MP3_TAGS), a chapter to each movement (CHAPTERS)
    python3 make_symphony.py --video          # -> kashtan-symphony-1920x1080-landscape-1208s.mp4: the whole symphony's film
    python3 make_symphony.py --video --movement 3          # one movement's film, over that movement alone
    python3 make_symphony.py --video --movement 1,4,6 --stills   # some movements at a time, comma-separated, in the order given (here: their shots as stills)
    python3 make_symphony.py --video --stills --size 720p  # look at the shots first (work/symphony/film/*/stills/)
    python3 make_symphony.py --video --progress   # now and then, how far the drawing has got and when the film will finish
    python3 make_symphony.py --video --tuned camera-debug-state.json   # each tuned shot (the landmarks' debug page) gets its tuned start and end poses and fovs
    python3 make_symphony.py --video --new-cat                # with the game's new cat (models/cat.glb, as the cat film's new-cat version has it) -> ...-newcat.mp4
    python3 make_symphony.py --video --meshy                 # the Meshy synagogue in place of the one built here (-> ...-meshy.mp4; --meshy u: its own proportions)
    python3 make_symphony.py --video --meshy-hq              # the full Meshy model, models/synagogue-meshy-hq.glb (-> ...-meshy-hq.mp4)
    python3 make_symphony.py --video --size 5160x2160 --fps 60 --best   # the highest quality: drawn at 8875x3715, 10-bit HEVC

symphony-music.mjs writes each movement's notes (work/symphony/mvtN.json: part, time and length in seconds, note, velocity; and when
each bar begins); this puts them in a MIDI file, an instrument to each part, plays it and normalizes it. For the film it draws each
film's shots with that film's own shot files, a pass of render.mjs to a film and a movement, puts each movement together, a dark card
with the next one's name in the silence between them, and lays the symphony under it.
"""
import argparse, json, math, os, random, shutil, subprocess, sys, time

import make_trailer as mt
import smf
from make_yard import fetch, SOUNDFONT
from make_landmarks import load_tuned, tuned_js

HERE = os.path.dirname(os.path.abspath(__file__))
MOVEMENTS = {1: 'the-yard', 2: 'the-gardens', 3: 'the-cat', 4: 'the-synagogue', 5: 'the-rowan', 6: 'our-chestnut'}
# each movement's seed for the small variations in timing and velocity (the rowan's as its film's)
SEED = {1: 1985, 2: 1986, 3: 1987, 4: 1988, 5: 1972, 6: 1989}


def parse_movement(s):
    """--movement: one movement, a comma-separated list of them (e.g. 1,4,6), or all; in the order given"""
    if s == 'all':
        return list(MOVEMENTS)
    try:
        which = [int(x) for x in s.split(',')]
    except ValueError:
        sys.exit(f'--movement {s}: want a movement number, a comma-separated list of them (e.g. 1,4,6), or all')
    bad = [n for n in which if n not in MOVEMENTS]
    if bad:
        sys.exit(f'--movement {s}: no movement {bad[0]} (the movements: 1 to 6, or all)')
    if len(set(which)) != len(which):
        sys.exit(f'--movement {s}: a movement is listed twice')
    return which
# each part: General MIDI program, volume, pan (0 left, 64 centre, 127 right), reverb send; the orchestra seated as on a stage
PARTS = {
    'vln1': (48, 108, 30, 70), 'vln2': (48, 96, 44, 70), 'vc': (42, 104, 92, 70), 'cb': (43, 100, 100, 70),
    'pad': (49, 72, 60, 80), 'pizz': (45, 96, 84, 55), 'harp': (46, 84, 26, 75), 'piano': (0, 92, 56, 55),
    'flute': (73, 92, 54, 70), 'oboe': (68, 90, 70, 70), 'clar': (71, 92, 50, 70), 'bsn': (70, 92, 78, 70), 'horn': (60, 96, 88, 85),
    'timp': (47, 100, 64, 75), 'glock': (9, 76, 40, 75), 'celesta': (8, 92, 40, 80), 'solo': (40, 112, 60, 75),
    'drums': (0, 64, 52, 40),   # (the shaker and the woodblock, on the drum channel)
}
# parts sharing another's channel (a MIDI file has fifteen besides the drums'): the violas play on the second violins' string patch
SHARE = {'vla': 'vln2'}


def render(events, total, soundfont, work, out, seed, normalize=True, fade=2.0):
    """the notes into a MIDI file (120 a minute, 960 to the crotchet: a tick is 1/1920 s), played by FluidSynth, a gentle compressor over
    it, the peak normalized to -1 dBFS"""
    exe = shutil.which('fluidsynth')
    if not exe:
        sys.exit('no fluidsynth on the PATH: brew install fluid-synth')
    rng, tk = random.Random(seed), lambda sec: max(0, round(sec * 1920))
    events = [dict(e, i=SHARE.get(e['i'], e['i'])) for e in events]
    used = sorted({e['i'] for e in events}, key=list(PARTS).index)
    unknown = [p for p in used if p not in PARTS]
    if unknown:
        sys.exit(f"no instrument for {', '.join(unknown)}")
    chans = iter(c for c in range(16) if c != 9)
    tracks: list[list[tuple]] = [[(0, 'meta', (0x51, (500000).to_bytes(3, 'big'))), (0, 'meta', (0x58, bytes([4, 2, 24, 8])))]]
    for part in used:
        prog, vol, pan, rev = PARTS[part]
        ch = 9 if part == 'drums' else next(chans)
        ev: list[tuple] = [(0, 0xc0 | ch, bytes([prog])), (0, 0xb0 | ch, bytes([7, vol])), (0, 0xb0 | ch, bytes([10, pan])), (0, 0xb0 | ch, bytes([91, rev])), (0, 0xb0 | ch, bytes([93, 0]))]
        for e in events:
            if e['i'] != part:
                continue
            t = e['t'] + (rng.random() - 0.5) * 0.008
            v = max(1, min(127, round(e['v'] * (0.95 + 0.1 * rng.random()))))
            ev += [(tk(t), 0x90 | ch, bytes([e['m'], v])), (tk(t + e['d']), 0x80 | ch, bytes([e['m'], 0]))]
        tracks.append(sorted(ev, key=lambda x: (x[0], x[1] & 0xf0 == 0x90)))   # (at the same tick, a note's end before the next one's start)
    tracks[0].append((tk(total), 'meta', (0x2f, b'')))
    mid, raw, comp = (os.path.join(work, os.path.basename(out).replace('.wav', x)) for x in ('.mid', '-raw.wav', '-comp.wav'))
    smf.write({'fmt': 1, 'div': 960, 'tracks': tracks}, mid)
    subprocess.run([exe, '-ni', '-q', '-F', raw, '-r', '48000', '-g', '0.5', '-o', 'synth.polyphony=1024', '-o', 'synth.reverb.active=1',
                    '-o', 'synth.reverb.room-size=0.75', '-o', 'synth.reverb.damp=0.3', '-o', 'synth.reverb.width=1.0', '-o', 'synth.reverb.level=0.6',
                    '-o', 'synth.chorus.active=0', soundfont, mid], check=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-t', f'{total:.3f}', '-af', 'acompressor=threshold=0.05:ratio=2:attack=30:release=500', comp], check=True)
    vd = subprocess.run(['ffmpeg', '-hide_banner', '-i', comp, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    peak = float(vd.split('max_volume:')[1].split('dB')[0])
    gain = -1 - peak if normalize else 0   # (unnormalized for the whole symphony, which is normalized once, so its movements keep their levels)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', comp, '-af', f'volume={gain:.2f}dB,afade=t=out:st={total - fade:.3f}:d={fade}',
                    '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', out], check=True)
    os.remove(raw); os.remove(comp)
    print(f'  {len(events)} notes, {len(used)} parts through FluidSynth, {total:.1f} s; peak {peak:.1f} dBFS' + (' before normalizing' if normalize else ''))


# the silence after each movement in the whole symphony: the lament goes straight on into the rowan, the rowan into the finale
GAP = {1: 6.0, 2: 6.0, 3: 6.0, 4: 0.0, 5: 0.0}


# the MP3's tags (ID3v2.4), and each movement's chapter title
MP3_TAGS = {'title': 'Symphony "Kashtan" in D major', 'artist': 'Robert Ioffe', 'album_artist': 'Robert Ioffe', 'composer': 'Robert Ioffe',
            'album': 'Kashtan', 'genre': 'Classical', 'date': '2026', 'track': '1/1', 'language': 'zxx',
            'comment': 'Six movements on the tunes of the game Kashtan (Engelsa iela 78, Rīga, 1984): I The Yard, II The Old Ladies’ Gardens, '
                       'III The Cat / My Room, IV The Great Choral Synagogue, V The Rowan, VI Our Chestnut. Played by FluidSynth, MuseScore General SoundFont. '
                       'rioffe.github.io/kashtan'}
CHAPTERS = {1: 'I. The Yard (Andante – Allegro)', 2: 'II. The Old Ladies’ Gardens (Pastorale)', 3: 'III. Scherzo: The Cat – Trio: My Room',
            4: 'IV. Lament: The Great Choral Synagogue', 5: 'V. Elegy: The Rowan', 6: 'VI. Finale: Our Chestnut'}


def mp3(wav, lengths, out):
    """the WAV as a VBR MP3 (V0), its tags, and a chapter to each movement (each with the silence after it), from `lengths`: each
    movement's seconds, its silence included"""
    meta, t = [';FFMETADATA1'], 0.0
    for n, d in lengths.items():
        meta += ['[CHAPTER]', 'TIMEBASE=1/1000', f'START={round(t * 1000)}', f'END={round((t + d) * 1000)}', f'title={CHAPTERS[n]}']
        t += d
    chap = out + '.chapters.txt'
    open(chap, 'w', encoding='utf-8').write('\n'.join(meta) + '\n')
    tags = [x for k, v in MP3_TAGS.items() for x in ('-metadata', f'{k}={v}')]
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-i', chap, '-map', '0:a', '-map_chapters', '1', '-c:a', 'libmp3lame', '-q:a', '0',
                    '-id3v2_version', '4', *tags, out], check=True)
    os.remove(chap)


def whole(work, sf, out, which):
    """the movements `which`, in order, each rendered at its own level, joined with their silences, the whole normalized once to -1 dBFS; and the
    same as an MP3 beside it, tagged, a chapter to each movement"""
    lengths = {}
    parts, lst = [], os.path.join(work, 'symphony-list.txt')
    for n in which:
        subprocess.run(['node', os.path.join(HERE, 'symphony-music.mjs'), work, '--movement', str(n)], check=True)
        score = json.load(open(os.path.join(work, f'mvt{n}.json')))
        lengths[n] = score['total'] + (GAP.get(n, 0) if n != which[-1] else 0)   # (no silence after the last movement of the run)
        wav = os.path.join(work, f'mvt{n}-level.wav')
        render(score['events'], score['total'], sf, work, wav, SEED[n], normalize=False, fade=0.3 if GAP.get(n) == 0 else 2.0)
        parts.append(wav)
        if GAP.get(n) and n != which[-1]:
            gap = os.path.join(work, f'gap{n}.wav')
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', str(GAP[n]), '-c:a', 'pcm_s16le', gap], check=True)
            parts.append(gap)
    with open(lst, 'w') as f:
        f.writelines(f"file '{p}'\n" for p in parts)
    joined = os.path.join(work, 'symphony-joined.wav')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', joined], check=True)
    vd = subprocess.run(['ffmpeg', '-hide_banner', '-i', joined, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    peak = float(vd.split('max_volume:')[1].split('dB')[0])
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', joined, '-af', f'volume={-1 - peak:.2f}dB', '-c:a', 'pcm_s16le', out], check=True)
    for p in parts + [lst, joined]:
        os.remove(p)
    print(f'  the symphony: peak {peak:.1f} dBFS before normalizing')
    mp3(out, lengths, os.path.splitext(out)[0] + '.mp3')
    print('  ' + os.path.splitext(out)[0] + '.mp3')


# ---- the film (--video): the films' own shots, cut on the symphony's bar lines
# Each movement's edit: [shot, the bar it comes in on, how (0 a cut on the bar line, more a dissolve that long centred on it)], each shot
# running to the next one's bar, the last to the movement's end; '-' is black. The cat's and the bike's shots keep time in seconds (the
# cat's steps, the ride), so they go where a bar is as long as in their own films (2 s: the Allegro, the scherzo) for as many bars;
# the rest follow the shot from start to end however long it is.
EDIT = {
    1: [('k-road', 0, 0), ('k-ink', 3, 1.5), ('k-snow', 5, 1.5),                                     # INTRODUCTION: the tune in B minor, winter
        ('b-door', 8, 0), ('b-off', 10, 0), ('b-candles', 12, 0), ('b-lilac', 14, 0),                 # the groove; the first subject
        ('k-candles', 16, 0), ('k-ladies', 20, 0), ('k-dawn', 24, 1.0),                              #   its second half; everyone
        ('b-gate', 28, 0), ('b-syn', 30, 0), ('b-stabu', 32, 0), ('b-look', 34, 0), ('b-cross', 35, 0),   # the transition: out into the town
        ('b-shower', 36, 0), ('b-sunset', 38, 0.6), ('b-flies', 40, 0.6), ('b-white', 42, 0.6),        # the second subject: the bike's tune
        ('b-gold', 44, 0.6), ('b-rain', 46, 0), ('b-dusk', 48, 0), ('b-snow', 50, 0.6),                #   on the violins
        ('b-snowpov', 52, 0), ('b-church', 54, 0), ('b-year', 56, 0.6), ('b-home', 60, 0),            # the closing; the codetta
        ('b-night', 64, 1.0), ('k-eve', 66, 1.0), ('k-stars', 69, 0),                                # DEVELOPMENT: B minor on the cellos
        ('k-gold', 72, 1.0), ('k-conkers', 76, 0), ('autumn', 80, 0),                                #   through the keys; the bike's bridge
        ('b-limit', 84, 0), ('s-front', 86, 0.6), ('k-buds', 88, 1.0), ('gate', 92, 0),              #   the brake; the synagogue far off; back
        ('candles', 96, 0), ('climb', 100, 0), ('bike', 104, 0), ('lilac', 108, 0),                  # RECAPITULATION
        ('roof', 112, 1.0), ('lie', 116, 0), ('year', 120, 1.0), ('window', 128, 1.0)],              #   the bridge, x; CODA
    2: [('gd-open', 0, 0), ('gd-snowdrop', 4, 1.2), ('gd-crocus', 6, 1.2), ('gd-bulbs', 8, 1.2),      # the opening; the oboe's tune
        ('gd-apple', 12, 1.2), ('gd-lilac', 14, 0), ('gd-peony', 16, 1.2), ('gd-pansy', 18, 0),       # the violins'
        ('gd-glad', 20, 0), ('gd-dahlia', 22, 1.2),                                                  # the first of September
        ('r-open', 24, 1.2), ('r-summer', 28, 1.2), ('gd-above', 32, 1.2), ('gd-roses', 36, 0),       # the room's tune: from my window
        ('gd-apples', 40, 1.2), ('gd-sun', 44, 1.2), ('gd-aster', 48, 1.2),                          # the way back; everyone
        ('f-sp-tree', 52, 1.2), ('gd-snow', 56, 1.5)],                                               # the chestnut under the oboe; the end
    3: [('c-dawn', 0, 0), ('c-spring', 4, 0), ('c-garden', 8, 1.0), ('cat', 11, 1.0), ('garden', 15, 0),   # SCHERZO: the cat's tune
        ('c-hunt', 18, 0), ('c-tree', 22, 1.0), ('c-kick', 27, 0), ('c-window', 29, 0),              #   the strut; autumn; the kick
        ('r-door', 32, 1.2), ('r-cactus', 35, 0), ('r-note', 37, 1.2), ('r-book', 39, 0), ('r-car', 41, 0),   # TRIO: the room's tune
        ('r-fig', 44, 0), ('r-map', 46, 0), ('r-shelf', 48, 1.2), ('r-conkers', 51, 0), ('r-autumn', 53, 0),  #   A minor in the cellos
        ('r-lamp', 56, 1.2), ('r-chess', 59, 0), ('r-winter', 62, 0),                                #   the celesta again
        ('c-kis', 64, 1.0), ('b-off', 68, 0), ('b-lilac', 70, 0), ('c-spring', 72, 0),               # the scherzo again: the bike answering
        ('c-hunt', 76, 0), ('autumn', 80, 0), ('c-kick', 84, 0), ('c-window', 86, 0), ('c-end', 89, 0),   #   the strut; the kick; the end
        ('snownight', 93, 1.0)],
    4: [('s-front', 0, 0), ('s-corner', 4, 1.5), ('s-snowroof', 7, 0),                              # the drone; the violin's tune
        ('k-ink', 9, 1.5), ('s-railing', 13, 1.5),                                                   # the chestnut in freygish
        ('s-gable', 17, 1.5), ('s-glass', 21, 1.5), ('s-orbit', 25, 0), ('s-plan', 28, 0),           # G minor; pressing
        ('s-rise', 30, 1.0), ('-', 34, 0), ('s-night', 35, 1.5), ('synagogue', 40, 2.0)],            # the fire; the silence; the close
    5: [('rw-snow', 0, 0), ('rw-roof', 10, 1.5), ('rw-scarlet', 14, 1.2),                           # the celesta's tune; the climb
        ('rw-bare', 18, 1.2), ('rw-birds', 21, 1.2), ('rw-snow', 24, 1.5)],                          # the berries in the snow; the close
    6: [('f-wi-tree', 0, 0), ('k-road', 4, 1.5), ('f-wi-crown', 8, 1.0),                             # out of the rowan; the tune
        ('f-wi-snowman', 12, 1.0), ('f-wi-night', 16, 1.0),                                          # winter
        ('k-buds', 20, 1.5), ('f-sp-candles', 24, 1.0), ('f-su-tree', 28, 1.5), ('k-inside', 32, 1.0),   # spring; summer
        ('k-stars', 36, 1.5), ('f-au-tree', 40, 1.5), ('f-au-conkers', 44, 0),                       # night; autumn
        ('cat', 48, 0), ('bike', 50, 0), ('f-sp-tulips', 52, 0), ('r-open', 54, 0),                  # back to the tree: the cat, the bike,
        ('s-glass', 56, 1.0), ('s-gable', 60, 0),                                                    #   the gardens, the room; the synagogue
        ('f-year', 63, 1.5), ('k-candles', 72, 1.0), ('k-window', 76, 1.5)],                         # everyone; its height; the end
}
# the words: [card in cards.mjs, in on this bar, out on this one (None: to the end), fade]; and each silence's card, the movement that follows it in this run
FILM_CARDS = {1: [('sym-title', 0.3, 2.7, 0.8), ('sym-l-1', 0.6, 2.8, 0.5)], 4: [('synagogue-history', 35.6, 39.6, 0.8)],
              6: [('sym-l-6', 0.3, 2.6, 0.5), ('sym-end', 78.4, None, 1.2)]}
# each shot's film, by its name, and the shot files its page needs (each film's own after the trailer's, whose helpers they use); the
# trailer's own shots (no prefix) are drawn with the yard's
FILMS = [('k-', 'yard'), ('gd-', 'yard'), ('rw-', 'yard'), ('r-', 'room'), ('s-', 'landmark'), ('g-', 'landmark'), ('c-', 'cat'), ('b-', 'bike'), ('f-', 'seasons')]
SHOT_FILES = {'yard': ['shots.js', 'yard-shots.js'], 'room': ['shots.js', 'room-shots.js'], 'landmark': ['shots.js', 'landmark-shots.js'],
              'cat': ['shots.js', 'holiday-shots.js', 'cat-shots.js'], 'bike': ['shots.js', 'holiday-shots.js', 'hair.js', 'bike-shots.js'],
              'seasons': ['shots.js', 'seasons-shots.js']}
film_of = lambda name: next((f for p, f in FILMS if name.startswith(p)), 'yard')


def bar_time(bars, x):
    """the time of a bar, or of a point part of the way through one"""
    i = min(int(x), len(bars) - 2)
    return bars[i] + (x - i) * (bars[i + 1] - bars[i])


def plan_movement(n, score, fps):
    """each shot of a movement: from half its dissolve in before its bar to half the next one's after its last, in whole frames; the
    cards' times"""
    bars, total, E, shots = score['bars'], score['total'], EDIT[n], []
    for k, (name, bar0, xf) in enumerate(E):
        nxt = E[k + 1] if k + 1 < len(E) else None
        a, b = bars[bar0] - xf / 2, (bars[nxt[1]] + nxt[2] / 2) if nxt else total
        fa, fb = round(a * fps), round(b * fps)
        shots.append({'name': name, 'bar0': bar0, 'bars': (nxt[1] if nxt else len(bars) - 1) - bar0, 'xf': xf, 'start': fa / fps, 'frames': fb - fa,
                      'dur': (fb - fa) / fps, 'lead': bars[bar0] - fa / fps, 'card': None, 'move': 1})
    cards = [{'card': c, 'in': bar_time(bars, i), 'out': total + 1 if o is None else bar_time(bars, o), 'fade': f} for c, i, o, f in FILM_CARDS.get(n, [])]
    return shots, cards


def passes_of(n, shots):
    """the movement's shots by the film they come from, a pass of render.mjs each; a shot used twice in a movement in a second pass"""
    out = {}
    for s in shots:
        if s['name'] == '-':
            continue
        f, k = film_of(s['name']), 1
        while any(x['name'] == s['name'] for x in out.get((f, k), [])):
            k += 1
        out.setdefault((f, k), []).append(s)
    return {(f'm{n}-{f}' + (f'-{k}' if k > 1 else '')): (f, v) for (f, k), v in out.items()}


def black(path, frames, w, h, fps):
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', f'color=black:s={w}x{h}:r={fps}', '-frames:v', str(frames),
                    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '6', '-pix_fmt', 'yuv444p', path], check=True)


def video(a, work, sf, which):
    presets = {'720p': (1280, 720), '1080p': (1920, 1080), '1440p': (2560, 1440), '4k': (3840, 2160), '2160p': (3840, 2160)}
    try:
        w, h = presets.get(a.size.lower()) or tuple(int(v) for v in a.size.lower().split('x'))
    except ValueError:
        mt.die(f'--size {a.size}: want WIDTHxHEIGHT, e.g. 1920x1080')
    w, h, fps = w + w % 2, h + h % 2, a.fps
    ss = a.supersample or (2 if a.best or w * h <= 2560 * 1440 else 1)
    ss = min(ss, max(1.0, math.floor(math.sqrt(mt.MAX_DRAWN / (w * h)) * 100) / 100))
    layout = 'scope' if w / h > 2.1 else 'landscape' if w > h else 'square' if w == h else 'portrait'
    # as the trailer's: H.264 where it plays, 10-bit HEVC for frames larger than H.264 plays on most machines; --best at CRF 12 (x264) or 14
    # (x265, about the same), its frames grabbed at JPEG 0.97, and each movement kept near-lossless until the last encode
    codec = a.codec or ('hevc' if w > 4096 or h > 2304 or w * h > 4096 * 2304 else 'h264')
    crf = (14 if codec == 'hevc' else 12) if a.best and a.crf == 16 else a.crf
    mid = 4 if a.best else 10   # (the movements' and the silences' CRF, before the last encode)
    film = os.path.join(work, 'film')
    os.makedirs(film, exist_ok=True)
    t0 = time.time()
    # the music first: the notes give the bar lines; one movement alone at its own level, or the whole symphony
    scores = {}
    for n in which:
        subprocess.run(['node', os.path.join(HERE, 'symphony-music.mjs'), work, '--movement', str(n)], check=True)
        scores[n] = json.load(open(os.path.join(work, f'mvt{n}.json')))
    if not a.stills:
        print('\nmusic')
        if len(which) == 1:
            n = which[0]; music = os.path.join(work, f'mvt{n}.wav')
            render(scores[n]['events'], scores[n]['total'], sf, work, music, SEED[n])
        else:
            music = os.path.join(HERE, 'kashtan-symphony-fluidsynth.wav') if which == list(MOVEMENTS) else os.path.join(work, 'symphony.wav')   # (the whole symphony's recording is a file of its own; a subset's stays in work)
            whole(work, sf, music, which)
    plans = {n: plan_movement(n, scores[n], fps) for n in which}
    passes = {k: v for n in which for k, v in passes_of(n, plans[n][0]).items()}
    tuned = load_tuned(a.tuned) if a.tuned else {}
    if tuned:
        in_run = {s['name'] for n in which for s in plans[n][0]}
        for name in tuned:
            if name not in in_run:
                print(f'  note: tuned shot {name} is not in this run, ignored')
    total = sum(scores[n]['total'] + (GAP.get(n, 0) if n != which[-1] else 0) for n in which)
    poster = mt.choose_poster(a, total, fps, mt.poster_time(*plans[which[0]], scores[which[0]]['total'], fps))   # (the first movement's title)
    print(f'\n{w}x{h} {layout} at {fps} fps, drawn at {int(w * ss)}x{int(h * ss)}, {codec} CRF {crf}; {total:.1f} s, {sum(len(plans[n][0]) for n in which)} shots in {len(passes)} passes')
    env = None   # (--progress: render.mjs then counts the run's frames in a file of its own, across the passes, and its lines are the run's whole)
    prog = os.path.join(film, 'progress.json') if a.progress else None
    if prog:
        json.dump({'total': sum(s['frames'] for _, ss in passes.values() for s in ss), 'drawn': 0, 'ms': 0, 'at': round(time.time() * 1000)}, open(prog, 'w'))
        env = {**os.environ, 'TRAILER_PROGRESS': prog}

    site = mt.build_site(film)
    srv, port = mt.serve(site, a.port)
    base = {'newCat': a.new_cat, 'lang': 'en', 'width': w, 'height': h, 'fps': fps, 'supersample': ss, 'xf': 0, 'layout': layout, 'jpegq': 0.97 if a.best else 0.94, 'gameMusic': False, 'meshy': a.meshy, 'meshyHQ': a.meshy_hq, 'port': port, 'site': site}
    try:
        print('\npictures' if not a.stills else '\nstills')
        drawn = set()   # (the passes drawn again this run: a movement made from any of them is made again)
        for name, (f, shots) in passes.items():
            d, pj = os.path.join(film, name), os.path.join(film, name, 'plan.json')
            pt = {k: v for k, v in tuned.items() if k in {s['name'] for s in shots}}   # (this pass's tuned shots, by name)
            files = SHOT_FILES[f] + (['tuned.js'] if pt else [])
            want = {k: base[k] for k in ('width', 'height', 'fps', 'supersample', 'jpegq', 'newCat', 'meshy', 'meshyHQ')} | {'shots': shots, 'shotFiles': files}
            if a.reuse and not a.stills and os.path.exists(pj) and all(os.path.exists(os.path.join(d, 'clips', s['name'] + '.mp4')) for s in shots):
                old = json.load(open(pj))
                old.setdefault('newCat', False)   # (plans from before --new-cat opened the game with ?oldcat: the old cat, which False says)
                old.setdefault('meshy', None)   # (plans from before --meshy had no Meshy synagogue, which None says)
                old.setdefault('meshyHQ', False)   # (and before --meshy-hq, the slimmed model)
                if {k: old.get(k) for k in want} == want:
                    print(f'  {name}: {len(shots)} shots, kept from the last render')
                    if prog:
                        st = json.load(open(prog)); st['total'] -= sum(s['frames'] for s in shots); json.dump(st, open(prog, 'w'))   # (the kept pass's frames are not drawn again: out of the run's total)
                    continue
            shutil.rmtree(os.path.join(d, 'clips' if not a.stills else 'stills'), ignore_errors=True)
            os.makedirs(d, exist_ok=True)
            if pt:
                with open(os.path.join(d, 'tuned.js'), 'w') as tf:
                    tf.write(tuned_js(pt))
                print(f'  tuned: {len(pt)} shots from {a.tuned}')
            json.dump({**base, 'total': sum(s['dur'] for s in shots), 'shots': shots, 'cards': [], 'shotFiles': files}, open(pj, 'w'), indent=1)
            print(f'  {name}: {len(shots)} shots')
            drawn.add(name)
            mt.node('render.mjs', 'stills' if a.stills else 'render', d, env=env)
            if a.stills:
                mt.contact_sheets(d, shots)
        if a.stills:
            return
        print('\nwords')
        cards = sorted({c['card'] for n in which for c in plans[n][1]} | {f'sym-m-{which[i + 1]}' for i, n in enumerate(which[:-1]) if GAP.get(n)})
        json.dump({**base, 'total': total, 'shots': [], 'cards': [{'card': c} for c in cards]}, open(os.path.join(film, 'plan.json'), 'w'), indent=1)
        mt.node('cards.mjs', film)
    finally:
        srv.terminate()

    # each movement put together from its passes' clips (and black where its edit has '-'), its cards over it, faded from and to black;
    # between movements, the dark card with the next one's name for the silence
    print('\ntogether')
    segs = []
    for i, n in enumerate(which):
        shots, cards = plans[n]
        d = os.path.join(film, f'm{n}')
        seg, stamp = os.path.join(d, 'movement.mp4'), os.path.join(d, 'movement.json')
        want = {'shots': shots, 'cards': cards, 'width': w, 'height': h, 'fps': fps, 'crf': mid, 'total': scores[n]['total']}
        if (a.reuse and not any(p.startswith(f'm{n}-') for p in drawn) and os.path.exists(seg) and os.path.exists(stamp)
                and json.load(open(stamp)) == json.loads(json.dumps(want))):
            print(f'  movement {n}: kept from the last render')
        else:
            shutil.rmtree(d, ignore_errors=True)
            os.makedirs(os.path.join(d, 'clips'))
            os.symlink(os.path.join(film, 'cards'), os.path.join(d, 'cards'))
            plan, used = [], {}
            for k, s in enumerate(shots):
                clip = os.path.join(d, 'clips', f'{k:02d}-{s["name"]}.mp4')
                if s['name'] == '-':
                    black(clip, s['frames'], w, h, fps)
                else:
                    f = film_of(s['name']); j = used[(f, s['name'])] = used.get((f, s['name']), 0) + 1
                    os.symlink(os.path.join(film, f'm{n}-{f}' + (f'-{j}' if j > 1 else ''), 'clips', s['name'] + '.mp4'), clip)
                plan.append({**s, 'name': f'{k:02d}-{s["name"]}'})
            mt.assemble(d, plan, cards, scores[n]['total'], w, h, fps, mid, seg, True)
            json.dump(want, open(stamp, 'w'), indent=1)   # (written only once the movement is whole)
        segs.append(seg)
        if n != which[-1] and GAP.get(n):
            gap, g = os.path.join(film, f'gap{n}.mp4'), GAP[n]
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-loop', '1', '-framerate', str(fps), '-t', f'{g:.3f}', '-i', os.path.join(film, 'cards', f'sym-m-{which[i + 1]}.png'),
                            '-vf', f'scale={w}:{h},format=yuv420p,fade=t=in:st=0:d=0.8,fade=t=out:st={g - 0.8:.3f}:d=0.8', '-c:v', 'libx264', '-crf', str(mid), '-r', str(fps), gap], check=True)
            segs.append(gap)
    tag = '' if which == list(MOVEMENTS) else ('-' + '-'.join(map(str, which)) if len(which) > 1 else f'-{which[0]}-{MOVEMENTS[which[0]]}')
    model_tag = ('-newcat' if a.new_cat else '') + (('-meshy-hq' if a.meshy_hq else '-meshy') if a.meshy else '')   # (as the cat film's and the landmarks': the variant goes in the name)
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-symphony{tag}-{w}x{h}{mt.rate_tag(fps)}-{layout}-{round(total)}s{model_tag}.mp4'))
    ins = [x for s in segs for x in ('-i', s)]
    pix = 'yuv420p10le' if codec == 'hevc' else 'yuv420p'
    if codec == 'hevc':   # (10-bit HEVC, tagged hvc1 so QuickTime and Apple's decoders take it)
        venc = ['-c:v', 'libx265', '-preset', 'slow', '-crf', str(crf), '-profile:v', 'main10', '-tag:v', 'hvc1',
                '-x265-params', f'keyint={2 * fps}:min-keyint={fps}:colorprim=bt709:transfer=bt709:colormatrix=bt709:log-level=error']
    else:
        venc = ['-c:v', 'libx264', '-preset', 'slower' if a.best else 'slow', *(['-tune', 'film'] if a.best else []), '-crf', str(crf), '-profile:v', 'high', '-g', str(2 * fps)]
    M = len(segs)   # (the music's input)
    cat = ''.join(f'[{i}:v]setsar=1[s{i}];' for i in range(M)) + ''.join(f'[s{i}]' for i in range(M)) + f'concat=n={M}:v=1:a=0,fps={fps}'
    if poster is None:
        g, amap, end = f'{cat},format={pix}[v]', f'{M}:a', total
    else:   # (the frame at `poster`, raw from the movements as the last encode gets them, put first; the music a frame later)
        k, still = round(poster * fps), os.path.join(film, 'poster.yuv')
        print(f'  poster: the frame at {k / fps:.2f} s, put first')
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *ins, '-filter_complex', f'{cat},trim=start_frame={k}:end_frame={k + 1}[p]',
                        '-map', '[p]', '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', still], check=True)
        ins += ['-f', 'rawvideo', '-pixel_format', 'yuv420p', '-video_size', f'{w}x{h}', '-framerate', str(fps), '-i', still]
        g = (f'{cat},tpad=start=1:start_mode=add:color=black[later];[{M + 1}:v]setsar=1,format=yuv420p[still];'   # (as make_trailer.assemble's)
             f'[later][still]overlay=eof_action=pass:repeatlast=0:format=yuv420,format={pix}[v];'
             f'[{M}:a]adelay=delays={round(48000 / fps)}S:all=1[a]')
        amap, end = '[a]', total + 1 / fps
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-stats', '-y', *ins[:2 * M], '-i', music, *ins[2 * M:],
                    '-filter_complex', g, '-map', '[v]', '-map', amap, *venc, '-pix_fmt', pix,
                    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '320k',
                    '-movflags', '+faststart', '-t', f'{end:.3f}', out], check=True)
    print(f'\n{out}\n{w}x{h}, {total:.1f} s, {os.path.getsize(out) / 1e6:.0f} MB, made in {time.time() - t0:.0f} s')


def main():
    ap = argparse.ArgumentParser(description='Make the symphony "Kashtan", through FluidSynth; or its film.', formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--movement', help='which movement, or a comma-separated list of them (e.g. 1,4,6), or all: the whole symphony, one file (with --video: all if not given)')
    ap.add_argument('--video', action='store_true', help="the symphony's film: the films' shots on its bar lines, the symphony under them")
    ap.add_argument('--stills', action='store_true', help='with --video: only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--progress', action='store_true', help='with --video: now and then, how far the drawing has got and when the whole film will finish')
    ap.add_argument('--list-shots', action='store_true', help='list the shots, one movement at a time, and exit')
    ap.add_argument('--size', default='1920x1080', help='with --video: WIDTHxHEIGHT, or 720p, 1080p, 1440p, 4k')
    ap.add_argument('--fps', type=int, default=30, help='with --video: frames per second')
    ap.add_argument('--supersample', type=float, help='with --video: draw each frame this many times larger and scale it down (default 2 up to 1440p, 1 above)')
    ap.add_argument('--crf', type=int, default=16, help='with --video: quality, lower is better and bigger (16 is near transparent)')
    ap.add_argument('--best', action='store_true', help='with --video: highest quality, as the trailer\'s: supersample 2 at any size (as far as Chrome allows), '
                    'CRF 12 with x264 preset slower (CRF 14 with x265), frames grabbed at JPEG 0.97, the movements near-lossless until the last encode')
    ap.add_argument('--codec', choices=['h264', 'hevc'], help='with --video: h264 (plays everywhere) or hevc (10-bit; default for frames larger than 4096x2304)')
    ap.add_argument('--port', type=int, default=0, help='with --video: port to serve the game on (default: any free one)')
    mt.poster_args(ap, 'with --video: ')
    ap.add_argument('--reuse', action='store_true', help="with --video: keep each pass's pictures from the last render where its shots, size and frame rate are the same")
    ap.add_argument('--tuned', help='with --video: tuned camera parameters from the debug page (camera-debug-state.json): each tuned shot gets its tuned start and end poses and fovs')
    ap.add_argument('--new-cat', action='store_true', help="with --video: the game's new cat (models/cat.glb, the model bought on Fab and its clips) instead of the one modelled in index.html; newcat goes in the name")
    ap.add_argument('--meshy', nargs='?', const='fit', choices=['fit', 'u'], help="with --video: the Meshy synagogue in place of the one built here (the game's ?meshy; models/synagogue-meshy.glb); bare: stretched to its plan (fit), u: its own proportions at 1.2")
    ap.add_argument('--meshy-hq', action='store_true', help="with --video --meshy (bare --meshy if not given): the full Meshy model, models/synagogue-meshy-hq.glb (every triangle, Meshy's own normals, its full-size pictures; the game's &meshyhq) in place of the game's slimmed one; meshy-hq goes in the name")
    ap.add_argument('--work', default=os.path.join(HERE, 'work', 'symphony'), help='folder for the intermediate files')
    ap.add_argument('--out', help='output file (default: kashtan-symphony-N-NAME-fluidsynth.wav, or for the film kashtan-symphony-WxH-LAYOUT-Ns.mp4, here)')
    a = ap.parse_args()
    if a.list_shots:
        which = parse_movement(a.movement) if a.movement else list(MOVEMENTS)
        for n in which:
            shots = EDIT[n]
            print(f'movement {n} ({MOVEMENTS[n]}): {len(shots)} shots')
            for name, bar0, xf in shots:
                print(f'  {name:<12} bar {bar0:<4} ({"dissolve" if xf else "cut"})')
        return
    if not a.video and not a.movement:
        ap.error('--movement is needed (or --video)')
    which = parse_movement(a.movement) if a.movement else list(MOVEMENTS)
    if a.meshy_hq and not a.meshy:
        a.meshy = 'fit'
    if a.meshy:
        syn_all = [n for n in EDIT if any(x[0].startswith('s-') for x in EDIT[n])]
        if not any(name.startswith('s-') for n in which for name, _, _ in EDIT[n]):
            mt.die(f"--meshy is for the synagogue's shots; none of movements {', '.join(map(str, which))} has them (they are in {', '.join(map(str, syn_all))})")
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(line_buffering=True)  # type: ignore[attr-defined]
    os.makedirs(a.work, exist_ok=True)
    sf = fetch(SOUNDFONT, os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3'))
    if a.video:
        video(a, a.work, sf, which)
        return
    if which == list(MOVEMENTS):
        out = a.out or os.path.join(HERE, 'kashtan-symphony-fluidsynth.wav')
        whole(a.work, sf, out, which)
        print(out)
        return
    if len(which) > 1 and a.out:
        ap.error('--out is for one movement at a time (or all)')
    for n in which:   # (each movement to its own file, as one alone would be)
        subprocess.run(['node', os.path.join(HERE, 'symphony-music.mjs'), a.work, '--movement', str(n)], check=True)
        score = json.load(open(os.path.join(a.work, f'mvt{n}.json')))
        wav = os.path.join(a.work, f'mvt{n}.wav')
        render(score['events'], score['total'], sf, a.work, wav, SEED[n])
        out = a.out or os.path.join(HERE, f'kashtan-symphony-{n}-{MOVEMENTS[n]}-fluidsynth.wav')   # (--out only with one movement, checked above)
        shutil.copyfile(wav, out)
        print(out)


if __name__ == '__main__':
    main()
