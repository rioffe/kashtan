#!/usr/bin/env python3
"""The yard's two films: the old ladies' gardens, flower by flower from the last snow to the first, and our chestnut through a year, in
the game's own words. Each with its own original music.

    python3 make_yard.py --film gardens          # -> kashtan-gardens-en-1920x1080-landscape-95s.mp4
    python3 make_yard.py --film chestnut         # -> kashtan-chestnut-en-1920x1080-landscape-110s.mp4
    python3 make_yard.py --film gardens --lang ru          # the words in Russian (lv: Latvian)
    python3 make_yard.py --film chestnut --stills          # look at the shots first (first, middle and last frame of each)
    python3 make_yard.py --film gardens --music-only       # just the music -> work/gardens/music.wav
    python3 make_yard.py --film gardens --synth fluidsynth --music-only  # the music through FluidSynth -> work/gardens/music-fluidsynth.wav
    python3 make_yard.py --film chestnut --synth fluidsynth              # the same music through FluidSynth, in the film -> ...-110s-fluidsynth.mp4

It uses the trailer's machinery (make_trailer.py, render.mjs, audio.mjs, cards.mjs) with its own shots (yard-shots.js) and music
(yard-music.mjs: a pastoral for oboe, flute, clarinet, harp and strings for the gardens; a piano and strings for the chestnut). The edits
are counted in bars of the music, so every cut falls on a bar line.
"""
import argparse, json, math, os, shutil, subprocess, sys, time, urllib.request

import make_trailer as mt
import smf

HERE = mt.HERE
# Each film: its music's tempo and beats to the bar, its edit (shot in yard-shots.js, bars, how it comes in: 0 a cut on its first bar line,
# more a dissolve that long centred on it), the seconds after the last bar, and its words ([card in cards.mjs, in on this bar, out on this
# one (None: to the end), fade])
FILMS = {
    # a pastoral in 6/8, two beats (dotted crotchets) to the bar at 46 a minute: a bar 2.61 s
    'gardens': {'bpm': 46, 'beats': 2, 'tail': 3.4, 'edit': [
        ('gd-open', 3, 0),      # MARCH: the gardens from over the fence, the last snow going. The title
        ('gd-snowdrop', 2, 1.2),  #   snowdrops at the edge of the round bed
        ('gd-crocus', 2, 1.2),  # APRIL: crocuses
        ('gd-bulbs', 3, 1.2),   # MAY: the tulips and daffodils coming out (the season running on through the shot)
        ('gd-apple', 2, 0),     #   up into an apple tree in blossom, the lilac under it
        ('gd-lilac', 2, 0),     #   evening: the bench among the lilacs
        ('gd-peony', 2, 1.2),   # JUNE: the peonies by the lane's fence
        ('gd-pansy', 2, 0),     #   pansies round the round bed
        ('gd-above', 2, 0),     # JULY: over the plots, the beds full
        ('gd-roses', 2, 0),     #   the round bed: roses, phlox, dahlias
        ('gd-sun', 2, 1.2),     # AUGUST: sunflowers over the fence, against the sky
        ('gd-glad', 2, 0),      # SEPTEMBER: the gladioli, for the first of September
        ('gd-dahlia', 2, 0),    #   dahlias by the fence
        ('gd-apples', 2, 1.2),  #   the apples ripe
        ('gd-aster', 2, 0),     # OCTOBER: asters
        ('gd-snow', 3, 1.2),    # NOVEMBER: the first snow, at dusk. The end card
    ], 'cards': [('gardens-title', 0.35, 2.6, 0.8), ('gd-l-snowdrop', 3.35, 4.85, 0.4), ('gd-l-crocus', 5.35, 6.85, 0.4),
                 ('gd-l-bulbs', 7.6, 9.85, 0.4), ('gd-l-apple', 10.25, 11.85, 0.4), ('gd-l-lilac', 12.25, 13.85, 0.4),
                 ('gd-l-peony', 14.35, 15.85, 0.4), ('gd-l-pansy', 16.25, 17.85, 0.4), ('gd-l-roses', 20.25, 21.85, 0.4),
                 ('gd-l-sun', 22.35, 23.85, 0.4), ('gd-l-glad', 24.25, 25.85, 0.4), ('gd-l-dahlia', 26.25, 27.85, 0.4),
                 ('gd-l-apples', 28.35, 29.85, 0.4), ('gd-l-aster', 30.25, 31.85, 0.4), ('yard-end', 33.2, None, 1.0)]},
    # four beats to the bar at 72 a minute: a bar 3.33 s
    'chestnut': {'bpm': 72, 'beats': 4, 'tail': 3.3, 'edit': [
        ('k-road', 3, 0),       # WINTER: down the lane to the tree, the snow. The title; the game's first words
        ('k-ink', 2, 0),        #   dusk: bare and black against the snow
        ('k-snow', 2, 0),       #   snowing: up in the crown, snow on every branch
        ('k-buds', 3, 1.5),     # SPRING: a twig, the buds opening into leaves (the season running on through the shot)
        ('k-candles', 2, 0),    #   May: the candles
        ('k-ladies', 2, 0),     #   from the gardens, the tree in flower over the lilac
        ('k-dawn', 2, 1.5),     # SUMMER: dawn, under it, the birds
        ('k-inside', 2, 0),     #   up in it, hidden in the leaves
        ('k-eve', 2, 0),        #   a summer evening
        ('k-stars', 2, 0),      #   night, lying in the grass under it
        ('k-gold', 3, 1.5),     # AUTUMN: the crown turning, yellow, rust, tea (the season running on through the shot)
        ('k-conkers', 2, 0),    #   the chestnuts falling
        ('k-fire', 2, 0),       #   dusk: roasting them
        ('k-window', 3, 1.5),   # THE YEAR, from my window: winter, spring, May again. The end card
    ], 'cards': [('chestnut-title', 0.3, 1.55, 0.7), ('k-l-road', 1.7, 2.9, 0.5), ('k-l-ink', 3.25, 4.85, 0.5), ('k-l-snow', 5.25, 6.85, 0.5),
                 ('k-l-buds', 7.6, 9.85, 0.5), ('k-l-candles', 10.25, 11.85, 0.5), ('k-l-ladies', 12.25, 13.85, 0.5),
                 ('k-l-dawn', 14.35, 15.85, 0.5), ('k-l-inside', 16.25, 17.85, 0.5), ('k-l-eve', 18.25, 19.85, 0.5),
                 ('k-l-stars', 20.25, 21.85, 0.5), ('k-l-gold', 22.6, 24.85, 0.5), ('k-l-conkers', 25.25, 26.85, 0.5),
                 ('k-l-fire', 27.25, 28.85, 0.5), ('k-l-window', 29.5, 30.9, 0.5), ('yard-end', 31.0, None, 1.0)]},
}


SOUNDFONT = 'https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf3'


def fetch(url, dest):
    if not os.path.exists(dest):
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        print(f'  downloading {url}')
        urllib.request.urlretrieve(url, dest + '.part'); os.replace(dest + '.part', dest)
    return dest


# the music, played by FluidSynth (--synth fluidsynth): the same compositions as yard-music.mjs, collected as notes by
# yard-music.mjs --midi and played through the MuseScore General SoundFont (brew install fluid-synth) — the gardens' oboe, flute,
# clarinet, harp and strings (the held strings on Strings Slow, the basses on Contrabass, the pizzicato basses on Strings Pizzicato,
# the harp on Harp); the chestnut's piano and strings (the violins on Violin, the cellos on Cello, the held strings on Strings Slow,
# the basses on Contrabass, the pizzicato basses on Strings Pizzicato) — the bow's hair and the breath, noise swishes with no SoundFont
# analog, left out
FLUID = {
    'gardens': {'oboe': [(0, 68, 100, 0, 0)], 'flute': [(1, 73, 100, 0, 0)], 'clar': [(2, 71, 100, 0, 0)], 'violin': [(3, 40, 110, 0, 0)],
                'strings': [(4, 49, 60, 0, 0)], 'bass': [(5, 43, 70, 0, 0)], 'harp': [(6, 46, 50, 0, 0)], 'pizz': [(7, 45, 100, 0, 0)]},
    'chestnut': {'piano': [(0, 0, 100, 0, 0)], 'violin': [(1, 40, 110, 0, 0)], 'cello': [(2, 42, 90, 0, 0)], 'strings': [(3, 49, 60, 0, 0)],
                 'bass': [(4, 43, 90, 0, 0)], 'pizz': [(5, 45, 100, 0, 0)]},
}   # (channel, program, volume, pan, octave shift)
# the velocity each instrument's gain is normalized to, over the film: the gains are the synthesis's own (the gardens' oboe 0.055-0.075,
# the flute 0.035-0.05, the clarinet 0.035-0.05, the violins 0.006-0.011, the strings 0.0022-0.0037, the basses 0.0039-0.0063, the harp
# 0.021-0.042, the pizzicato basses 0.05-0.075; the chestnut's piano 0.014-0.055, the violins 0.016-0.02, the cellos 0.011-0.024,
# the strings 0.0027-0.005, the basses 0.0036-0.01, the pizzicato basses 0.06-0.08)
TARGET = {
    'gardens': {'oboe': (60, 100), 'flute': (60, 100), 'clar': (55, 90), 'violin': (55, 95), 'strings': (35, 60), 'bass': (55, 85), 'harp': (55, 90), 'pizz': (60, 90)},
    'chestnut': {'piano': (60, 105), 'violin': (55, 95), 'cello': (55, 90), 'strings': (35, 60), 'bass': (55, 85), 'pizz': (60, 90)},
}


def fluid_music(work, film, events, total, soundfont, out):
    """the notes from yard-music.mjs --midi into a MIDI file (120 a minute, 960 to the crotchet: a tick is 1/1920 s, so each
    note keeps its time to the sample's half-millisecond), played by FluidSynth through the SoundFont, peak-normalized to -1 dBFS"""
    exe = shutil.which('fluidsynth')
    if not exe:
        mt.die('no fluidsynth on the PATH to play the music: brew install fluid-synth, or --synth web to play it in Chrome instead')
    import random
    rng, tk = random.Random(1955 if film == 'gardens' else 1984), lambda sec: max(0, round(sec * 1920))
    lo, hi = {}, {}
    for e in events:
        lo[e['i']] = min(lo.get(e['i'], e['v']), e['v']); hi[e['i']] = max(hi.get(e['i'], e['v']), e['v'])
    vel = {}
    for i, (tlo, thi) in TARGET[film].items():
        if i not in lo:
            continue
        a, b = lo[i], hi[i]
        if b > a:
            vel[i] = lambda v, tlo=tlo, thi=thi, a=a, b=b: round(tlo + (thi - tlo) * (v - a) / (b - a))
        else:
            vel[i] = lambda v, tlo=tlo, thi=thi: (tlo + thi) // 2
    notes = [{'t': e['t'], 'd': min(e['d'], max(0.05, total + 1.5 - e['t'])), 'm': e['m'], 'v': vel[e['i']](e['v']), 'part': e['i']} for e in events]
    tracks = [[(0, 'meta', (0x51, (500000).to_bytes(3, 'big'))), (0, 'meta', (0x58, bytes([4, 2, 24, 8])))]]
    for part, voices in FLUID[film].items():
        for ch, prog, vol, pan, octv in voices:
            ev = [(0, 0xc0 | ch, bytes([prog])), (0, 0xb0 | ch, bytes([7, vol])), (0, 0xb0 | ch, bytes([10, pan])), (0, 0xb0 | ch, bytes([91, 64])), (0, 0xb0 | ch, bytes([93, 0]))]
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


def plan_edit(fps, film, only=None):
    F = FILMS[film]; EDIT, TAIL, CARDS, BAR = F['edit'], F['tail'], F['cards'], F['beats'] * 60 / F['bpm']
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
    ap = argparse.ArgumentParser(description="Make the yard's films.", formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--film', required=True, choices=list(FILMS), help='which: the old ladies\' gardens, or our chestnut')
    ap.add_argument('--lang', default='en', choices=['en', 'ru', 'lv'], help="the words' language (and the game's): English, Russian, Latvian")
    ap.add_argument('--size', default='1920x1080', help='WIDTHxHEIGHT, or 720p, 1080p, 1440p, 4k')
    ap.add_argument('--fps', type=int, default=30, help='frames per second: 30, or 60 for smoother motion (twice the frames to draw); not 30 goes in the name, e.g. -60fps')
    ap.add_argument('--supersample', type=float, help='draw each frame this many times larger and scale it down (default 2 up to 1440p, 1 above)')
    ap.add_argument('--crf', type=int, default=16, help='x264 quality: lower is better and bigger')
    ap.add_argument('--shots', help='only these shots, comma-separated (cut together, without the end card)')
    ap.add_argument('--stills', action='store_true', help='only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--silent', action='store_true', help='no sound at all')
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/FILM/music.wav)')
    ap.add_argument('--synth', default='web', choices=['web', 'fluidsynth'], help="what plays the music: Chrome's Web Audio (yard-music.mjs), or FluidSynth through the SoundFont (the same composition as MIDI); fluidsynth goes in the name")
    ap.add_argument('--ambient', type=float, default=2.0, help="how loud the game's own sound is under the music (the wind, the birds, the fire)")
    ap.add_argument('--out', help='output file (default: kashtan-FILM-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', help='folder for the intermediate files (default: work/FILM)')
    ap.add_argument('--port', type=int, default=0, help='port to serve the game on (default: any free one)')
    a = ap.parse_args()
    sys.stdout.reconfigure(line_buffering=True)

    presets = {'720p': (1280, 720), '1080p': (1920, 1080), '1440p': (2560, 1440), '4k': (3840, 2160), '2160p': (3840, 2160)}
    try:
        w, h = presets.get(a.size.lower()) or tuple(int(v) for v in a.size.lower().split('x'))
    except ValueError:
        mt.die(f'--size {a.size}: want WIDTHxHEIGHT, e.g. 1920x1080')
    w, h = w + w % 2, h + h % 2
    ss = a.supersample or (2 if w * h <= 2560 * 1440 else 1)
    ss = min(ss, max(1.0, math.floor(math.sqrt(mt.MAX_DRAWN / (w * h)) * 100) / 100))
    only = [s.strip() for s in a.shots.split(',')] if a.shots else None
    plan, cards, total = plan_edit(a.fps, a.film, only)
    F = FILMS[a.film]; BPM, BEATS, TAIL = F['bpm'], F['beats'], F['tail']; BAR = BEATS * 60 / BPM
    layout = 'scope' if w / h > 2.1 else 'landscape' if w > h else 'square' if w == h else 'portrait'
    tag = '-fluidsynth' if a.synth == 'fluidsynth' else ''
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-{a.film}-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s{tag}.mp4'))
    work = os.path.abspath(a.work or os.path.join(HERE, 'work', a.film))
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}; {total:.1f} s, {len(plan)} shots, {BPM} a minute ({BAR:.3f} s a bar)')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music-fluidsynth.wav' if a.synth == 'fluidsynth' else 'music.wav')
    sf = fetch(SOUNDFONT, os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3')) if a.synth == 'fluidsynth' else None
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'yard-shots.js'], 'gameMusic': False,
                 'music': {'film': a.film, 'bpm': BPM, 'beats': BEATS, 'bars': sum(e[1] for e in F['edit']), 'tail': TAIL, 'out': music}}
    t0 = time.time()

    def make_music():
        if a.synth == 'fluidsynth':
            mt.node('yard-music.mjs', work, '--midi')
            fluid_music(work, a.film, json.load(open(os.path.join(work, 'midi-events.json'))), total, sf, music)
        else:
            mt.node('yard-music.mjs', work)

    if a.music_only:
        json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
        make_music()
        print(f'\n{music}  ({time.time() - t0:.0f} s)')
        return
    for sub in ('clips', 'cards', 'stills'):
        shutil.rmtree(os.path.join(work, sub), ignore_errors=True)
    site = mt.build_site(work)
    srv, port = mt.serve(site, a.port)
    plan_json.update({'port': port, 'site': site})
    json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
    try:
        if a.stills:
            print('\nstills')
            mt.node('render.mjs', 'stills', work)
            mt.contact_sheets(work, plan)
            return
        print('\npictures')
        mt.node('render.mjs', 'render', work)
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
        mt.assemble(work, plan, cards, total, w, h, a.fps, a.crf, out, a.silent, music=None if a.silent else music, ambient=a.ambient)
    finally:
        srv.terminate()
    print(f'\n{out}\n{w}x{h}, {total:.1f} s, {os.path.getsize(out) / 1e6:.0f} MB, made in {time.time() - t0:.0f} s')


if __name__ == '__main__':
    main()
