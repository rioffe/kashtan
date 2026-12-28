#!/usr/bin/env python3
"""Five Blocks Out: the town's architecture, five blocks out from the yard every way and no further, in one day at the end of May, from the
morning in the gateway to dusk on the tall house's roof: St. Gertrude's and the synagogue with the morning sun on them; the best house of
each kind, each when the sun is full on its front (Eclectic Art Nouveau, Perpendicular Art Nouveau, National Romanticism; yellow brick,
glazed brick and stucco, plaster banded with brick; the castle kind of red brick and stone); the four showpieces; and what they are made
of, close to: carved doors and leaded glass, balconies, masks, tiles, brickwork, shop windows, a gateway, a yard, a corner tower. What it is
under each; the game's own lines where it has them; an original promenade for piano and strings.

    python3 make_arch.py                         # 1920x1080, in English -> kashtan-arch-en-1920x1080-landscape-190s.mp4
    python3 make_arch.py --lang ru               # the words in Russian (lv: Latvian)
    python3 make_arch.py --stills                # look at the shots first (first, middle and last frame of each)
    python3 make_arch.py --progress   # now and then, how far the drawing has got and when it will finish
    python3 make_arch.py --music-only            # just the music -> work/arch/music.wav
    python3 make_arch.py --synth fluidsynth --music-only  # the music through FluidSynth -> work/arch/music-fluidsynth.wav
    python3 make_arch.py --synth fluidsynth      # the same music through FluidSynth, in the film -> ...-190s-fluidsynth.mp4
    python3 make_arch.py --options               # five houses of each kind to choose from -> kashtan-arch-options-en-1920x1080-landscape-238s.mp4
    python3 make_arch.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC

It uses the trailer's machinery (make_trailer.py, render.mjs, audio.mjs, cards.mjs) with its own shots (arch-shots.js) and its own music
(arch-music.mjs). The edit is counted in bars of the promenade, so every cut falls on a bar line.
"""
import argparse, json, math, os, shutil, subprocess, sys, time, urllib.request

import make_trailer as mt
import smf

HERE = mt.HERE
BPM = 96
BEATS = 4                            # a promenade, four to the bar
BAR = BEATS * 60 / BPM              # 2.5 s: 75 frames at 30 fps, 150 at 60
# The edit: (shot in arch-shots.js, bars, how it comes in: 0 is a cut on its first bar line, more is a dissolve that long, centred on it).
# The music (arch-music.mjs) is laid out on the same bars: the day's four parts, the three changes of light dissolves.
EDIT = [
    ('a-gate',    3, 0),    # MORNING: through the gateway into Stabu iela. The title
    ('a-stabu',   2, 0),    #   down Stabu iela with a long lens
    ('a-church',  3, 0),    #   St. Gertrude's, the sun on its tower
    ('a-syn',     3, 0),    #   the Great Choral Synagogue, the sun on its front
    ('a-ecl',     3, 0),    #   the house by our gateway. "Eclectic Art Nouveau"
    ('n-door1',   1, 0),    #   four carved doors with their leaded glass, a bar each
    ('n-door2',   1, 0),
    ('n-door3',   1, 0),
    ('n-door4',   1, 0),
    ('a-perp',    3, 0),    #   the pilasters into the gables. "Perpendicular Art Nouveau"
    ('n-balc',    2, 0),    #   the balconies: carved stucco,
    ('n-iron',    1, 0),    #   and iron
    ('a-rom',     2, 0),    #   the stone and the steep gable. "National Romanticism"
    ('a-masks',   3, 0),    #   the first of the four showpieces,
    ('n-mask',    2, 0),    #   and up it to its faces and its openwork
    ('a-blue',    3, 1.2),  # MIDDAY: the blue one,
    ('n-key',     2, 0),    #   and its keyhole
    ('a-yellow',  3, 0),    #   the sun round on the fronts facing east: the whole house. "Yellow brick"
    ('n-brick',   2, 0),    #   and close to
    ('a-frame',   2, 0),    #   "Glazed brick and stucco"
    ('a-bands',   2, 0),    #   "Art Nouveau in plaster and brick"
    ('n-tiles',   2, 0),    #   the glazed tiles
    ('a-shops',   3, 1.2),  # AFTERNOON: the shops, in two languages, and what is in their windows
    ('n-gate',    2, 0),    #   a gateway a car wide
    ('n-yard',    2, 0),    #   round the back: wooden balconies, washing
    ('n-blind',   1, 0),    #   an old advertisement on a blind wall
    ('a-castle',  3, 0),    #   on the fronts facing west: red brick and stone. "Eclecticism"
    ('a-sphinx',  3, 0),    #   the third showpiece,
    ('n-sphinx',  2, 0),    #   and the two at its door
    ('a-towers',  3, 0),    #   a corner tower against the sky. "Corner towers"
    ('a-lions',   3, 1.2),  # EVENING: the last showpiece, its stained glass lit from inside
    ('a-works',   2, 0),    #   home, the workshops. "The workshop roofs: tin that boomed under our feet..."
    ('a-roof',    4, 0),    #   the tall house's roof at dusk: "Six flights up...". The end card
]
TAIL = 2.5          # seconds after the last bar: the last chord ringing under the end card as it fades
# the words: [card in cards.mjs, comes in on this bar (fraction allowed), goes on this one, fade]; None: stays to the end
_AT = {}
for _n, _b, _x in EDIT:
    _AT[_n] = sum(_AT[k][1] for k in _AT), _b


def _over(card, first, last=None, a=0.4, b=0.3, fade=0.4):
    """a card over a shot, or from one shot to another: in `a` bars after the first's start, gone `b` before the last's end"""
    last = last or first
    return (card, _AT[first][0] + a, _AT[last][0] + _AT[last][1] - b, fade)


CARDS = [('arch-title', 0.5, 2.7, 0.7), _over('arch-church', 'a-church'), _over('arch-synagogue', 'a-syn'), _over('arch-ecl', 'a-ecl'),
         _over('arch-doors', 'n-door1', 'n-door4'), _over('arch-perp', 'a-perp'), _over('arch-balconies', 'n-balc', 'n-iron'), _over('arch-rom', 'a-rom', a=0.3),
         _over('arch-masks', 'a-masks', 'n-mask'), _over('arch-blue', 'a-blue', 'n-key', a=0.6), _over('arch-yellow', 'a-yellow', 'n-brick'),
         _over('arch-frame', 'a-frame', a=0.3), _over('arch-bands', 'a-bands', a=0.3), _over('arch-tiles', 'n-tiles', a=0.3, b=0.4),
         _over('arch-shops', 'a-shops', a=0.6), _over('arch-gates', 'n-gate', a=0.3), _over('arch-yard', 'n-yard', a=0.3),
         _over('arch-castle', 'a-castle'), _over('arch-sphinx', 'a-sphinx', 'n-sphinx'), _over('arch-towers', 'a-towers', b=0.4),
         _over('arch-lions', 'a-lions', a=0.7), _over('arch-works', 'a-works', a=0.3, b=0.1), (
             'arch-roof', _AT['a-roof'][0] + 0.4, _AT['a-roof'][0] + 2.9, 0.5), ('arch-end', _AT['a-roof'][0] + 3.2, None, 0.9)]


# THE OPTIONS (--options): five houses of each kind to choose the film's from (arch-shots.js, AOPT), each on a July day at the hour the sun
# is full on its front; each kind's name on a dark card before its five, each house's number over it; no music. Each shot carries its own
# cards, laid over it alone (dozens of cards over a four-minute film, each looped over the whole of it, would be slow), and the shots are
# then joined end to end
OPT_KINDS = ['castle', 'perp', 'rom', 'ecl', 'bands', 'frame', 'yellow', 'towers']
OPT_DUR, OPT_CARD = 5.5, 2.2        # the seconds each house is seen; each kind's card before its first


SOUNDFONT = 'https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf3'


def fetch(url, dest):
    if not os.path.exists(dest):
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        print(f'  downloading {url}')
        urllib.request.urlretrieve(url, dest + '.part'); os.replace(dest + '.part', dest)
    return dest


# the music, played by FluidSynth (--synth fluidsynth): the same composition as arch-music.mjs, collected as notes by
# arch-music.mjs --midi and played through the MuseScore General SoundFont (brew install fluid-synth) — the piano, the
# violins, the cellos (the walking bass an octave under them) and the held strings
FLUID = {'piano': [(0, 0, 100, 0, 0)], 'violin': [(1, 40, 110, 0, 0)], 'cello': [(2, 42, 90, 0, 0)],
         'strings': [(3, 49, 60, 0, 0)], 'bass': [(4, 43, 90, 0, 0)]}   # (channel, program, volume, pan, octave shift)
# the velocity each instrument's gain is normalized to, over the film: the gains are the synthesis's own (the piano 0.026-0.13,
# the violins 0.012-0.04, the cellos 0.02-0.05, the held strings 0.0024-0.0057, the basses 0.011-0.018)
TARGET = {'piano': (60, 100), 'violin': (55, 95), 'cello': (55, 90), 'strings': (35, 60), 'bass': (55, 85)}


def fluid_music(work, events, total, soundfont, out):
    """the notes from arch-music.mjs --midi into a MIDI file (120 a minute, 960 to the crotchet: a tick is 1/1920 s, so each
    note keeps its time to the sample's half-millisecond), played by FluidSynth through the SoundFont, peak-normalized to -1 dBFS"""
    exe = shutil.which('fluidsynth')
    if not exe:
        mt.die('no fluidsynth on the PATH to play the music: brew install fluid-synth, or --synth web to play it in Chrome instead')
    import random
    rng, tk = random.Random(1725), lambda sec: max(0, round(sec * 1920))
    lo, hi = {}, {}
    for e in events:
        lo[e['i']] = min(lo.get(e['i'], e['v']), e['v']); hi[e['i']] = max(hi.get(e['i'], e['v']), e['v'])
    vel = {}
    for i, (tlo, thi) in TARGET.items():
        if i not in lo:
            continue
        a, b = lo[i], hi[i]
        if b > a:
            vel[i] = lambda v, tlo=tlo, thi=thi, a=a, b=b: round(tlo + (thi - tlo) * (v - a) / (b - a))
        else:
            vel[i] = lambda v, tlo=tlo, thi=thi: (tlo + thi) // 2
    notes = [{'t': e['t'], 'd': min(e['d'], max(0.05, total + 1.5 - e['t'])), 'm': e['m'], 'v': vel[e['i']](e['v']), 'part': e['i']} for e in events]
    tracks: list[list[tuple]] = [[(0, 'meta', (0x51, (500000).to_bytes(3, 'big'))), (0, 'meta', (0x58, bytes([4, 2, 24, 8])))]]
    for part, voices in FLUID.items():
        for ch, prog, vol, pan, octv in voices:
            ev: list[tuple] = [(0, 0xc0 | ch, bytes([prog])), (0, 0xb0 | ch, bytes([7, vol])), (0, 0xb0 | ch, bytes([10, pan])), (0, 0xb0 | ch, bytes([91, 64])), (0, 0xb0 | ch, bytes([93, 0]))]
            for n in notes:
                if n['part'] != part:
                    continue
                t = n['t'] + (rng.random() - 0.5) * 0.008
                v = max(1, min(127, round(n['v'] * (0.94 + 0.12 * rng.random()))))
                ev += [(tk(t), 0x90 | ch, bytes([n['m'] + octv, v])), (tk(t + n['d']), 0x80 | ch, bytes([n['m'] + octv, 0]))]
            if len(ev) > 5:   # (the five channel-setup events, and the notes: an empty track is left out)
                tracks.append(sorted(ev, key=lambda e: (e[0], e[1] & 0xf0 == 0x90)))   # (at the same tick, a note's end before the next one's start)
    tracks[0].append((tk(total + 1.5), 'meta', (0x2f, b'')))
    mid, raw = os.path.join(work, 'music-fluidsynth.mid'), os.path.join(work, 'music-fluidsynth-raw.wav')
    smf.write({'fmt': 1, 'div': 960, 'tracks': tracks}, mid)
    subprocess.run([exe, '-ni', '-q', '-F', raw, '-r', '48000', '-g', '0.6', '-o', 'synth.polyphony=512', '-o', 'synth.reverb.active=1',
                    '-o', 'synth.reverb.room-size=0.62', '-o', 'synth.reverb.damp=0.35', '-o', 'synth.reverb.width=0.9', '-o', 'synth.reverb.level=0.55',
                    '-o', 'synth.chorus.active=0', soundfont, mid], check=True)
    # a gentle compressor over the raw render (the web version's compressor), then the peak normalized to -1 dBFS
    comp = os.path.join(work, 'music-fluidsynth-comp.wav')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-t', f'{total + 0.5:.3f}', '-af',
                    'acompressor=threshold=0.03:ratio=2.5:attack=20:release=400', comp], check=True)
    vd = subprocess.run(['ffmpeg', '-hide_banner', '-i', comp, '-t', f'{total + 0.5:.3f}', '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    peak = float(vd.split('max_volume:')[1].split('dB')[0])
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', comp, '-t', f'{total + 0.5:.3f}', '-af', f'volume={-1 - peak:.2f}dB',
                    '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', out], check=True)
    os.remove(comp)
    print(f'  {len(notes)} notes through FluidSynth, {total:.1f} s; peak {peak:.1f} dBFS before normalizing')


def plan_options(fps, only=None):
    shots, t = [], 0.0
    for st in OPT_KINDS:
        for n in range(1, 6):
            name = f'ao-{st}-{n}'
            if only and name not in only and st not in only:
                continue
            pre = OPT_CARD if n == 1 else 0
            fr = round((pre + OPT_DUR) * fps)
            cards = ([{'card': f'ao-{st}', 'in': 0, 'out': pre, 'fade': 0.3}] if pre else []) + [{'card': name, 'in': pre, 'out': fr / fps, 'fade': 0.25}]
            shots.append({'name': name, 'start': t, 'frames': fr, 'dur': fr / fps, 'bar0': 0, 'lead': 0, 'xf': 0, 'card': None, 'move': 1,
                          'pre': pre / (pre + OPT_DUR), 'cards': cards})
            t += fr / fps
    if only and not shots:
        mt.die(f"no option called {', '.join(only)} (the kinds: {', '.join(OPT_KINDS)}; a house: ao-castle-1 and so on)")
    return shots, t


def assemble_options(work, plan, w, h, fps, crf, out, codec='h264', best=False):
    """Each shot with its own cards over it (a kind's card from the cut, fading out to show its first house; a house's number fading in
    over it and kept to the cut), then all of them joined as they are."""
    segs = os.path.join(work, 'segs')
    shutil.rmtree(segs, ignore_errors=True); os.makedirs(segs)
    for k, s in enumerate(plan):
        args = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', os.path.join(work, 'clips', s['name'] + '.mp4')]
        for c in s['cards']:
            args += ['-loop', '1', '-framerate', str(fps), '-t', f"{s['dur']:.3f}", '-i', os.path.join(work, 'cards', c['card'] + '.png')]
        g, prev = [f'[0:v]settb=AVTB,fps={fps},format=yuv444p,setpts=PTS-STARTPTS[b0]'], 'b0'
        for j, c in enumerate(s['cards']):
            a, b, f = c['in'], c['out'], c['fade']
            fades = ([f'fade=t=in:st={a:.3f}:d={f:.2f}:alpha=1'] if a > 0 else []) + ([f'fade=t=out:st={b - f:.3f}:d={f:.2f}:alpha=1'] if b < s['dur'] - 0.01 else [])
            g.append(f'[{j + 1}:v]' + ','.join([f'scale={w}:{h}', 'format=rgba'] + fades) + f'[c{j}]')
            g.append(f"[{prev}][c{j}]overlay=enable='between(t,{a:.3f},{b:.3f})':format=auto[b{j + 1}]")
            prev = f'b{j + 1}'
        pix = 'yuv420p10le' if codec == 'hevc' else 'yuv420p'
        g.append(f'[{prev}]format={pix}[v]')
        seg = os.path.join(segs, f'{k:02d}-{s["name"]}.mp4')
        if codec == 'hevc':   # (10-bit HEVC, tagged hvc1 so QuickTime and Apple's decoders take it)
            venc = ['-c:v', 'libx265', '-preset', 'slow', '-crf', str(crf), '-profile:v', 'main10', '-tag:v', 'hvc1',
                     '-x265-params', f'keyint={2 * fps}:min-keyint={fps}:colorprim=bt709:transfer=bt709:colormatrix=bt709:log-level=error']
        else:
            venc = ['-c:v', 'libx264', '-preset', 'slower' if best else 'slow', *(['-tune', 'film'] if best else []), '-crf', str(crf)]
        subprocess.run(args + ['-filter_complex', ';'.join(g), '-map', '[v]', *venc, '-r', str(fps), seg], check=True)
        print(f'  {s["name"]}', end='\n' if k % 5 == 4 else '', flush=True)
    lst = os.path.join(segs, 'list.txt')
    open(lst, 'w').write(''.join(f"file '{f}'\n" for f in sorted(os.listdir(segs)) if f.endswith('.mp4')))
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', out], check=True)


def plan_edit(fps, only=None):
    shots, bar = [], 0
    for name, bars, xf in EDIT:
        shots.append({'name': name, 'bar0': bar, 'bars': bars, 'xf': xf})
        bar += bars
    total = bar * BAR + TAIL
    # each shot from half its dissolve in before its bar to half the next one's after its last; in whole frames from the start
    for i, s in enumerate(shots):
        a = s['bar0'] * BAR - s['xf'] / 2
        nxt = shots[i + 1] if i + 1 < len(shots) else None
        b = (nxt['bar0'] * BAR + nxt['xf'] / 2) if nxt else total
        fa, fb = round(a * fps), round(b * fps)
        s.update({'start': fa / fps, 'frames': fb - fa, 'dur': (fb - fa) / fps, 'lead': s['bar0'] * BAR - fa / fps, 'card': None, 'move': 1})
    if only:
        names = [s['name'] for s in shots]
        bad = [n for n in only if n not in names]
        if bad:
            mt.die(f"no shot called {', '.join(bad)} (the shots: {', '.join(names)})")
        shots = [s for s in shots if s['name'] in only]
        t = 0.0   # (a few shots alone: one after another, cut; each still knows its own place in the music)
        for s in shots:
            s['start'], s['xf'] = t, 0
            t += s['dur']
        total = t
    cards = [] if only else [{'card': c, 'in': b * BAR, 'out': total + 1 if e is None else e * BAR, 'fade': f} for c, b, e, f in CARDS]
    return shots, cards, total


def main():
    ap = argparse.ArgumentParser(description='Make Five Blocks Out.', formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--lang', default='en', choices=['en', 'ru', 'lv'], help="the words' language (and the game's): English, Russian, Latvian")
    ap.add_argument('--size', default='1920x1080', help='WIDTHxHEIGHT, or 720p, 1080p, 1440p, 4k')
    ap.add_argument('--fps', type=int, default=30, help='frames per second: 30, or 60 for smoother motion (twice the frames to draw); not 30 goes in the name, e.g. -60fps')
    ap.add_argument('--supersample', type=float, help='draw each frame this many times larger and scale it down (default 2 up to 1440p, 1 above)')
    ap.add_argument('--crf', type=int, default=16, help='quality: lower is better and bigger')
    ap.add_argument('--best', action='store_true', help='highest quality: supersample 2 at any size, CRF 12 with x264 (CRF 14 with x265) preset slower and film tuning, 320 kbit/s audio (for a master; slow, and a big file)')
    ap.add_argument('--codec', choices=['h264', 'hevc'], help='h264 (plays everywhere) or hevc (10-bit, for frames larger than 4096x2304; default: h264, or hevc for frames too large for H.264 to play on most machines)')
    ap.add_argument('--shots', help='only these shots, comma-separated (cut together, without the end card)')
    ap.add_argument('--list-shots', action='store_true', help="list this film\u2019s shots and exit")
    ap.add_argument('--stills', action='store_true', help='only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--progress', action='store_true', help='now and then, how far the drawing has got and when it will finish')
    ap.add_argument('--silent', action='store_true', help='no sound at all')
    mt.poster_args(ap)
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/arch/music.wav)')
    ap.add_argument('--synth', default='web', choices=['web', 'fluidsynth'], help="what plays the music: Chrome's Web Audio (arch-music.mjs), or FluidSynth through the SoundFont (the same composition as MIDI); fluidsynth goes in the name")
    ap.add_argument('--options', action='store_true', help='not the film: five houses of each kind to choose its from, numbered, without sound (--shots: kinds or houses, e.g. castle,ao-perp-2)')
    ap.add_argument('--ambient', type=float, default=2.0, help="how loud the game's own sound is under the music (the town: the wind, the birds, a dog, the yard)")
    ap.add_argument('--out', help='output file (default: kashtan-arch-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', help='folder for the intermediate files (default: work/arch, or work/arch-options)')
    ap.add_argument('--port', type=int, default=0, help='port to serve the game on (default: any free one)')
    a = ap.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(line_buffering=True)  # type: ignore[attr-defined]

    if a.list_shots:
        plan, _, total = plan_edit(a.fps)
        print(f'arch: {len(plan)} shots, {total:.1f} s, {BPM} a minute')
        for s in plan:
            print(f'  {s["name"]:<12} {s["bars"]} bars  {s["dur"]:.2f} s  starts at {s["start"]:.2f} s  ({"dissolve" if s["xf"] else "cut"})')
        return

    presets = {'720p': (1280, 720), '1080p': (1920, 1080), '1440p': (2560, 1440), '4k': (3840, 2160), '2160p': (3840, 2160)}
    try:
        w, h = presets.get(a.size.lower()) or tuple(int(v) for v in a.size.lower().split('x'))
    except ValueError:
        mt.die(f'--size {a.size}: want WIDTHxHEIGHT, e.g. 1920x1080')
    w, h = w + w % 2, h + h % 2
    ss = a.supersample or (2 if a.best or w * h <= 2560 * 1440 else 1)
    ss = min(ss, max(1.0, math.floor(math.sqrt(mt.MAX_DRAWN / (w * h)) * 100) / 100))
    codec = a.codec or ('hevc' if w > 4096 or h > 2304 or w * h > 4096 * 2304 else 'h264')
    if codec == 'hevc' and not a.codec:
        print(f'note: {w}x{h} is larger than H.264 plays on most machines (4096x2304); encoding HEVC (10-bit) instead')
    crf = (14 if codec == 'hevc' else 12) if a.best and a.crf == 16 else a.crf   # (x265's 14 is about x264's 12)
    only = [s.strip() for s in a.shots.split(',')] if a.shots else None
    if a.options:
        plan, total = plan_options(a.fps, only)
        cards = [c for s in plan for c in s['cards']]   # (for cards.mjs to draw: each shot lays its own over itself)
        a.silent, poster = True, None
    else:
        plan, cards, total = plan_edit(a.fps, only)
        poster = mt.choose_poster(a, total, a.fps, mt.poster_time(plan, cards, total, a.fps))
    layout = 'scope' if w / h > 2.1 else 'landscape' if w > h else 'square' if w == h else 'portrait'
    film = 'arch-options' if a.options else 'arch'
    tag = '-fluidsynth' if a.synth == 'fluidsynth' and not a.options else ''
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-{film}-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s{tag}.mp4'))
    work = os.path.abspath(a.work or os.path.join(HERE, 'work', film))
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}, {codec} CRF {crf}; {total:.1f} s, {len(plan)} shots, {BPM} a minute ({BAR:.3f} s a bar)')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music-fluidsynth.wav' if a.synth == 'fluidsynth' else 'music.wav')
    sf = fetch(SOUNDFONT, os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3')) if a.synth == 'fluidsynth' and not a.options else None
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.97 if a.best else 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'arch-shots.js'], 'gameMusic': False,
                 'music': {'bpm': BPM, 'beats': BEATS, 'bars': sum(e[1] for e in EDIT), 'tail': TAIL, 'out': music}}
    t0 = time.time()

    def make_music():
        if a.synth == 'fluidsynth':
            mt.node('arch-music.mjs', work, '--midi')
            fluid_music(work, json.load(open(os.path.join(work, 'midi-events.json'))), total, sf, music)
        else:
            mt.node('arch-music.mjs', work)

    if a.music_only:
        json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
        make_music()
        print(f'\n{music}  ({time.time() - t0:.0f} s)')
        return
    for sub in ('clips', 'cards', 'stills'):
        shutil.rmtree(os.path.join(work, sub), ignore_errors=True)
    site = mt.build_site(work)
    srv, port = mt.serve(site, a.port)
    env = {**os.environ, 'TRAILER_PROGRESS': '1'} if a.progress else None   # (--progress: render.mjs then reports how far the drawing has got)
    plan_json.update({'port': port, 'site': site})
    json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
    try:
        if a.stills:
            print('\nstills')
            mt.node('render.mjs', 'stills', work, env=env)
            mt.contact_sheets(work, plan)
            return
        print('\npictures')
        mt.node('render.mjs', 'render', work, env=env)
        if not a.silent:
            print('\nmusic')
            make_music()
            print('\nsound')
            mt.node('audio.mjs', work)
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', os.path.join(work, 'audio.webm'), '-c:a', 'pcm_s16le',
                            os.path.join(work, 'audio.wav')], check=True)
        if cards:
            print('\nwords')
            mt.node('cards.mjs', work)
        print('\ntogether')
        if a.options:
            assemble_options(work, plan, w, h, a.fps, crf, out, codec, a.best)
        else:
            mt.assemble(work, plan, cards, total, w, h, a.fps, crf, out, a.silent, best=a.best, codec=codec, music=None if a.silent else music, ambient=a.ambient, poster=poster)
    finally:
        srv.terminate()
    print(f'\n{out}\n{w}x{h}, {total:.1f} s, {os.path.getsize(out) / 1e6:.0f} MB, made in {time.time() - t0:.0f} s')


if __name__ == '__main__':
    main()
