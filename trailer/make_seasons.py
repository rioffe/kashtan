#!/usr/bin/env python3
"""The Four Seasons: Kashtan's year, a season at a time, to Vivaldi's own Four Seasons. Each season opens on the chestnut from the same
place over the old ladies' gardens and goes on round the yard, the gardens and the town, cut on the bar lines of its concerto: Spring's
first movement, its opening ritornello; Summer's drowsy heat (its first movement), then its storm (its last); Autumn's country dance;
Winter's shivering, the chord built up from the bass and the solo's chattering teeth; and the year turned back to May at the same place,
to Spring's opening again.

    python3 make_seasons.py               # -> kashtan-seasons-en-1920x1080-landscape-119s.mp4
    python3 make_seasons.py --lang ru     # the words in Russian (lv: Latvian)
    python3 make_seasons.py --stills      # look at the shots first (first, middle and last frame of each)
    python3 make_seasons.py --progress   # now and then, how far the drawing has got and when it will finish
    python3 make_seasons.py --music-only  # just the music -> work/seasons/music.wav
    python3 make_seasons.py --synth web   # the music played by the SoundFont in Chrome instead of FluidSynth -> ...-120s-web.mp4
    python3 make_seasons.py --synth web --reuse   # the same, keeping the last render's pictures, words and sound (only the music new)
    python3 make_seasons.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC

The music is Antonio Vivaldi's Le quattro stagioni (Op. 8 Nos. 1-4) from the Mutopia Project's editions, licensed CC BY-SA 3.0, which
this downloads into work/mutopia/ the first time; it is played through the MuseScore General SoundFont (MIT), downloaded into
work/soundfont/, by FluidSynth (brew install fluid-synth), or with --synth web by seasons-music.mjs in Chrome's Web Audio (sf2.mjs reads
the SoundFont for it); smf.py reads the scores and writes FluidSynth's MIDI. It uses the trailer's machinery (make_trailer.py,
render.mjs, audio.mjs, cards.mjs) with its own shots (seasons-shots.js).
"""
import argparse, json, math, os, shutil, subprocess, sys, time, urllib.request, zipfile

import make_trailer as mt
import smf

HERE = mt.HERE
MUTOPIA = 'https://www.mutopiaproject.org/ftp/VivaldiA/O8/{0}/{0}-mids.zip'   # (the four concertos, each a zip of its movements' MIDI)
SOUNDFONT = 'https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf3'
PARTS = {1: 'solo', 2: 'v1', 3: 'v2', 4: 'va', 5: 'vc'}   # (the Mutopia scores' tracks: the solo violin, the first and second violins, the violas, the cellos)
# The film, by its music: each segment an excerpt of a movement, from bar `from` to bar `to` (as the score counts them, from 1), its shots
# cut on its bar lines (shot in seasons-shots.js, bars, how it comes in: 0 a cut, more a dissolve that long centred on the bar line), its
# words in its bars ([card in cards.mjs, in, out (None: to the end), fade], counted in bars from the segment's start); `chord`: the next bar's
# first chord held this many seconds to close it
SEGMENTS = [
    {'name': 'spring', 'score': 'spring/spring-score.mid', 'from': 1, 'to': 14, 'shots': [   # Spring, I. Allegro: the ritornello
        ('f-sp-tree', 3, 0),        # the chestnut in flower from over the gardens. The title, the season's name
        ('f-sp-candles', 3, 0),     # up along the crown, the candles (the ritornello's echo)
        ('f-sp-apple', 2, 0),       # an apple tree in blossom
        ('f-sp-lilac', 2, 0),       # the lilacs by our house
        ('f-sp-tulips', 3, 0),      # the tulips and daffodils in the first plot (the ritornello's close)
    ], 'cards': [('fs-title', 0.2, 2.6, 0.7), ('fs-spring', 0.7, 2.85, 0.45)]},
    {'name': 'heat', 'score': 'summer/summer-score.mid', 'from': 1, 'to': 12, 'shots': [   # Summer, I. Allegro non molto: the languor of the heat
        ('f-su-tree', 6, 1.0),      # the chestnut in full leaf, a July noon
        ('f-su-sun', 5, 0),         # the sunflowers against the sky
    ], 'cards': [('fs-summer', 0.6, 5.6, 0.45)]},
    {'name': 'storm', 'score': 'summer/summer-score-2.mid', 'from': 1, 'to': 11, 'chord': 0.9, 'shots': [   # Summer, III. Presto: the storm
        ('f-su-storm', 5, 0),       # the storm breaking over the yard (and the bar's silence in it)
        ('f-su-rain', 5, 0),        # the rain on the lane, the scales rushing down
    ], 'cards': []},
    {'name': 'autumn', 'score': 'autumn/autumn-score.mid', 'from': 1, 'to': 14, 'shots': [   # Autumn, I. Allegro: the country dance
        ('f-au-tree', 3, 1.0),      # the chestnut gone gold
        ('f-au-conkers', 3, 0),     # the conkers falling and splitting
        ('f-au-creeper', 2, 0),     # the creeper crimson on the workshop's wall
        ('f-au-church', 2, 0),      # St. Gertrude's in the gold lindens
        ('f-au-fire', 3, 0),        # dusk, the fire, the chestnuts roasting
    ], 'cards': [('fs-autumn', 0.3, 2.85, 0.45)]},
    {'name': 'winter', 'score': 'winter/winter-score.mid', 'from': 1, 'to': 15, 'shots': [   # Winter, I. Allegro non molto: the cold
        ('f-wi-tree', 4, 1.0),      # the chestnut bare in the snow, snowing (the chord built up from the bass)
        ('f-wi-snowman', 3, 0),     # a snowman
        ('f-wi-crown', 4, 0),       # snow along every branch
        ('f-wi-night', 3, 0),       # the lane at night under the lamps (the solo's chattering teeth)
    ], 'cards': [('fs-winter', 0.35, 3.7, 0.45)]},
    {'name': 'year', 'score': 'spring/spring-score.mid', 'from': 1, 'to': 7, 'chord': 3.2, 'shots': [   # Spring again, to its first cadence
        ('f-year', 6, 1.0),         # the year turned back to May at the same place over the gardens. The end card
    ], 'cards': [('fs-end', 2.6, None, 1.0)]},
]
TAIL = 1.2          # seconds after the last chord's hold: its ring under the end card


def fetch(url, dest):
    if not os.path.exists(dest):
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        print(f'  downloading {url}')
        urllib.request.urlretrieve(url, dest + '.part'); os.replace(dest + '.part', dest)
    return dest


def scores():
    """the four concertos' MIDI files from the Mutopia Project, each into its own folder under work/mutopia/"""
    base = os.path.join(HERE, 'work', 'mutopia')
    for s in ('spring', 'summer', 'autumn', 'winter'):
        z = fetch(MUTOPIA.format(s), os.path.join(base, s, f'{s}-mids.zip'))
        if not os.path.exists(os.path.join(base, s, f'{s}-score.mid')):
            zipfile.ZipFile(z).extractall(os.path.join(base, s))
    return base


def excerpt(path, a, b, chord=0.0):
    """the notes of bars a..b-1 of a score (bars counted from 1), as [start s, length s, key, velocity, part], from the excerpt's start;
    with `chord`, the notes that start on bar b's first beat too, held that long. -> (notes, seconds per bar, length in seconds)"""
    m = smf.read(path); B = smf.bars(m); t0, t1 = B[a - 1], B[b - 1]
    s0, s1 = smf.seconds(m, t0), smf.seconds(m, t1); notes = []
    for ti, ev in enumerate(m['tracks']):
        if ti not in PARTS:
            continue
        on = {}
        for t, k, d in ev:
            if not isinstance(k, int) or k & 0xf0 not in (0x80, 0x90):
                continue
            if k & 0xf0 == 0x90 and d[1] > 0:
                on[d[0]] = (t, d[1])
            elif d[0] in on:
                st, v = on.pop(d[0])
                if t0 <= st < t1:
                    ss, se = smf.seconds(m, st), smf.seconds(m, t)
                    notes.append([round(ss - s0, 4), round(min(se, s1 + 0.15) - ss, 4), d[0], v, PARTS[ti]])
                elif chord and st == t1:
                    notes.append([round(s1 - s0, 4), chord, d[0], v, PARTS[ti]])
    return sorted(notes), (s1 - s0) / (b - a), s1 - s0 + chord


def plan_edit(fps, only=None):
    """the segments laid end to end; each shot from half its dissolve before its bar line to half the next one's after; the words"""
    base, t, shots, cards, notes, sections = scores(), 0.0, [], [], [], {}
    for g in SEGMENTS:
        ns, bar, dur = excerpt(os.path.join(base, g['score']), g['from'], g['to'], g.get('chord', 0))
        if g is SEGMENTS[-1]:
            dur += TAIL
        sections[g['name']] = round(t, 3)
        notes += [{'t': round(t + n[0], 4), 'd': n[1], 'm': n[2], 'v': n[3], 'part': n[4]} for n in ns]
        b = 0
        for name, bars, xf in g['shots']:
            shots.append({'name': name, 'at': t + b * bar, 'xf': xf}); b += bars
        cards += [{'card': c, 'in': t + i * bar, 'out': None if o is None else t + o * bar, 'fade': f} for c, i, o, f in g['cards']]
        t += dur
    total = t
    for i, s in enumerate(shots):
        a = s['at'] - s['xf'] / 2; nxt = shots[i + 1] if i + 1 < len(shots) else None
        e = (nxt['at'] + nxt['xf'] / 2) if nxt else total
        fa, fb = round(a * fps), round(e * fps)
        s.update({'start': fa / fps, 'frames': fb - fa, 'dur': (fb - fa) / fps, 'lead': s['at'] - fa / fps, 'bar0': 0, 'card': None, 'move': 1})
    if only:
        names = [s['name'] for s in shots]
        bad = [n for n in only if n not in names]
        if bad:
            mt.die(f"no shot called {', '.join(bad)} (the shots: {', '.join(names)})")
        shots = [s for s in shots if s['name'] in only]; t = 0.0
        for s in shots:
            s['start'], s['xf'] = t, 0; t += s['dur']
        total, cards = t, []
    for c in cards:
        if c['out'] is None:
            c['out'] = total + 1
    return shots, cards, total, notes, sections


# the music, played by FluidSynth (as the film is made unless --synth web says Chrome): the parts on their own MIDI channels with the same instruments as seasons-music.mjs (the solo
# violin; the first and second violins and the violas on the string section; the cellos, the double basses an octave under them, the
# harpsichord on the bass line), their levels and places as controllers, FluidSynth's own reverb over them
FLUID = {'solo': [(0, 40, 112, 64, 0)], 'v1': [(1, 48, 96, 34, 0)], 'v2': [(2, 48, 92, 96, 0)], 'va': [(3, 48, 86, 74, 0)],
         'vc': [(4, 42, 102, 86, 0), (5, 43, 78, 94, -12), (6, 6, 70, 54, 0)]}   # (channel, program, volume, pan, octave shift)


def fluid_music(work, notes, total, soundfont, out):
    """the notes into a MIDI file (120 a minute, 960 to the crotchet: a tick is 1/1920 s, so each note keeps its time to the
    sample's half-millisecond), played by FluidSynth through the SoundFont, peak-normalized to -1 dBFS"""
    exe = shutil.which('fluidsynth')
    if not exe:
        mt.die('no fluidsynth on the PATH to play the music: brew install fluid-synth, or --synth web to play it in Chrome instead')
    import random
    rng, tk = random.Random(1725), lambda sec: max(0, round(sec * 1920))
    tracks = [[(0, 'meta', (0x51, (500000).to_bytes(3, 'big'))), (0, 'meta', (0x58, bytes([4, 2, 24, 8])))]]
    for part, voices in FLUID.items():
        for ch, prog, vol, pan, octv in voices:
            ev = [(0, 0xc0 | ch, bytes([prog])), (0, 0xb0 | ch, bytes([7, vol])), (0, 0xb0 | ch, bytes([10, pan])), (0, 0xb0 | ch, bytes([91, 64])), (0, 0xb0 | ch, bytes([93, 0]))]
            for n in notes:
                if n['part'] != part:
                    continue
                t = n['t'] + (rng.random() - 0.5) * 0.008; v = max(1, min(127, round(n['v'] * (0.94 + 0.12 * rng.random()))))
                ev += [(tk(t), 0x90 | ch, bytes([n['m'] + octv, v])), (tk(t + n['d']), 0x80 | ch, bytes([n['m'] + octv, 0]))]
            tracks.append(sorted(ev, key=lambda e: (e[0], e[1] & 0xf0 == 0x90)))   # (at the same tick, a note's end before the next one's start)
    tracks[0].append((tk(total + 1.5), 'meta', (0x2f, b'')))
    mid, raw = os.path.join(work, 'music-fluidsynth.mid'), os.path.join(work, 'music-fluidsynth-raw.wav')
    smf.write({'fmt': 1, 'div': 960, 'tracks': tracks}, mid)
    subprocess.run([exe, '-ni', '-q', '-F', raw, '-r', '48000', '-g', '0.6', '-o', 'synth.polyphony=512', '-o', 'synth.reverb.active=1',
                    '-o', 'synth.reverb.room-size=0.62', '-o', 'synth.reverb.damp=0.35', '-o', 'synth.reverb.width=0.9', '-o', 'synth.reverb.level=0.55',
                    '-o', 'synth.chorus.active=0', soundfont, mid], check=True)
    vd = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-t', f'{total + 0.5:.3f}', '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    peak = float(vd.split('max_volume:')[1].split('dB')[0])
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-t', f'{total + 0.5:.3f}', '-af', f'volume={-1 - peak:.2f}dB',
                    '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', out], check=True)
    print(f'  {len(notes)} notes through FluidSynth, {total:.1f} s; peak {peak:.1f} dBFS before normalizing')


def main():
    ap = argparse.ArgumentParser(description='Make The Four Seasons.', formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--lang', default='en', choices=['en', 'ru', 'lv'], help="the words' language (and the game's): English, Russian, Latvian")
    ap.add_argument('--size', default='1920x1080', help='WIDTHxHEIGHT, or 720p, 1080p, 1440p, 4k')
    ap.add_argument('--fps', type=int, default=30, help='frames per second: 30, or 60 for smoother motion (twice the frames to draw); not 30 goes in the name, e.g. -60fps')
    ap.add_argument('--supersample', type=float, help='draw each frame this many times larger and scale it down (default 2 up to 1440p, 1 above)')
    ap.add_argument('--crf', type=int, default=16, help='quality: lower is better and bigger')
    ap.add_argument('--best', action='store_true', help='highest quality: supersample 2 at any size, CRF 12 with x264 (CRF 14 with x265) preset slower and film tuning, 320 kbit/s audio (for a master; slow, and a big file)')
    ap.add_argument('--codec', choices=['h264', 'hevc'], help='h264 (plays everywhere) or hevc (10-bit, for frames larger than 4096x2304; default: h264, or hevc for frames too large for H.264 to play on most machines)')
    ap.add_argument('--shots', help='only these shots, comma-separated (cut together, without the words)')
    ap.add_argument('--list-shots', action='store_true', help="list this film\u2019s shots and exit")
    ap.add_argument('--stills', action='store_true', help='only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--progress', action='store_true', help='now and then, how far the drawing has got and when it will finish')
    ap.add_argument('--silent', action='store_true', help='no sound at all')
    mt.poster_args(ap)
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/seasons/music.wav)')
    ap.add_argument('--synth', default='fluidsynth', choices=['fluidsynth', 'web'], help="what plays the music through the SoundFont: FluidSynth (brew install fluid-synth), or Chrome's Web Audio (seasons-music.mjs); web goes in the name")
    ap.add_argument('--reuse', action='store_true', help="keep the last render's pictures, words and game sound in the work folder: only make the music and put the film together again")
    ap.add_argument('--ambient', type=float, default=1.4, help="how loud the game's own sound is under the music (the birds, the rain, the wind, the fire)")
    ap.add_argument('--out', help='output file (default: kashtan-seasons-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', help='folder for the intermediate files (default: work/seasons)')
    ap.add_argument('--port', type=int, default=0, help='port to serve the game on (default: any free one)')
    a = ap.parse_args()
    sys.stdout.reconfigure(line_buffering=True)

    if a.list_shots:
        plan, _, total, _, _ = plan_edit(a.fps)
        bars = {s[0]: s[1] for g in SEGMENTS for s in g['shots']}
        print(f'seasons: {len(plan)} shots, {total:.1f} s')
        for s in plan:
            print(f'  {s["name"]:<12} {bars[s["name"]]} bars  {s["dur"]:.2f} s  starts at {s["start"]:.2f} s  ({"dissolve" if s["xf"] else "cut"})')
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
    plan, cards, total, notes, sections = plan_edit(a.fps, only)
    poster = mt.choose_poster(a, total, a.fps, mt.poster_time(plan, cards, total, a.fps))
    layout = 'scope' if w / h > 2.1 else 'landscape' if w > h else 'square' if w == h else 'portrait'
    tag = '-web' if a.synth == 'web' else ''
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-seasons-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s{tag}.mp4'))
    work = os.path.abspath(a.work or os.path.join(HERE, 'work', 'seasons'))
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}, {codec} CRF {crf}; {total:.1f} s, {len(plan)} shots, {len(notes)} notes of Vivaldi')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music-web.wav' if a.synth == 'web' else 'music.wav')
    sf = fetch(SOUNDFONT, os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3'))
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.97 if a.best else 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'seasons-shots.js'], 'gameMusic': False,
                 'music': {'film': 'seasons', 'notes': notes, 'sections': sections, 'total': total, 'soundfont': sf, 'out': music}}
    t0 = time.time()
    make_music = lambda: fluid_music(work, notes, total, sf, music) if a.synth == 'fluidsynth' else mt.node('seasons-music.mjs', work)
    if a.music_only:
        json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'))
        make_music()
        print(f'\n{music}  ({time.time() - t0:.0f} s)')
        return
    if a.reuse:   # (the pictures, the words and the game's sound as the last render left them: the same plan, so the same frames)
        need = [os.path.join(work, 'clips', s['name'] + '.mp4') for s in plan] + [os.path.join(work, 'audio.wav')]
        missing = [p for p in need if not os.path.exists(p)]
        if missing or a.silent or a.stills:
            mt.die(f"--reuse: the last render's {os.path.relpath(missing[0], HERE) if missing else 'sound'} is not there to keep; render without --reuse first")
        print('\nmusic'); json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w')); make_music()
        print('\ntogether')
        mt.assemble(work, plan, cards, total, w, h, a.fps, crf, out, False, best=a.best, codec=codec, music=music, ambient=a.ambient, poster=poster)
        print(f'\n{out}\n{w}x{h}, {total:.1f} s, {os.path.getsize(out) / 1e6:.0f} MB, made in {time.time() - t0:.0f} s')
        return
    for sub in ('clips', 'cards', 'stills'):
        shutil.rmtree(os.path.join(work, sub), ignore_errors=True)
    site = mt.build_site(work)
    srv, port = mt.serve(site, a.port)
    env = {**os.environ, 'TRAILER_PROGRESS': '1'} if a.progress else None   # (--progress: render.mjs then reports how far the drawing has got)
    plan_json.update({'port': port, 'site': site})
    json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'))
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
        mt.assemble(work, plan, cards, total, w, h, a.fps, crf, out, a.silent, best=a.best, codec=codec, music=None if a.silent else music, ambient=a.ambient, poster=poster)
    finally:
        srv.terminate()
    print(f'\n{out}\n{w}x{h}, {total:.1f} s, {os.path.getsize(out) / 1e6:.0f} MB, made in {time.time() - t0:.0f} s')


if __name__ == '__main__':
    main()
