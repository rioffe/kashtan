#!/usr/bin/env python3
"""A Year on the Orlyonok: my bike through a year, every season, every time of day and every weather, round the yard and out into the
town, five blocks and no further, to its own original music.

    python3 make_bike.py                  # -> kashtan-bike-en-1920x1080-landscape-100s.mp4
    python3 make_bike.py --lang ru        # the words in Russian (lv: Latvian)
    python3 make_bike.py --stills         # look at the shots first (first, middle and last frame of each)
    python3 make_bike.py --progress   # now and then, how far the drawing has got and when it will finish
    python3 make_bike.py --music-only     # just the music -> work/bike/music.wav
    python3 make_bike.py --synth fluidsynth --music-only  # the music through FluidSynth -> work/bike/music-fluidsynth.wav
    python3 make_bike.py --synth fluidsynth  # the same music through FluidSynth, in the film -> ...-100s-fluidsynth.mp4
    python3 make_bike.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC

It uses the trailer's machinery (make_trailer.py, render.mjs, audio.mjs, cards.mjs) with its own shots (bike-shots.js, after the holiday
promo's holiday-shots.js, whose bike, rider and face it uses) and music (bike-music.mjs). The edit is counted in bars of the music, so
every cut falls on a bar line and the bell rings on a beat.
"""
import argparse, json, math, os, shutil, subprocess, sys, time, urllib.request

import make_trailer as mt
import smf
from make_yard import plan_edit as yard_plan

HERE = mt.HERE
SOUNDFONT = 'https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf3'
# the music's tempo and beats to the bar; the edit (shot in bike-shots.js, bars, how it comes in: 0 a cut on its first bar line, more a
# dissolve that long centred on it); the seconds after the last bar; the words ([card in cards.mjs, in on this bar, out on this one
# (None: to the end), fade])
FILM = {'bpm': 120, 'beats': 4, 'tail': 3.6, 'edit': [
    ('b-door', 2, 0),       # A May morning: my bike against the wall by our door, the name on its down tube. The title
    ('b-off', 2, 0),        # SPRING. Through my eyes: off from the door, the chestnut in flower. The game's own words for it
    ('b-candles', 2, 0),    #   round the chestnut under its candles, the bell
    ('b-lilac', 2, 0),      #   down the lane by the gardens, the lilac out
    ('b-gate', 2, 0),       #   through the gateway, out into Stabu iela
    ('b-syn', 2, 0.6),      # SUMMER. A July morning: past the Great Choral Synagogue
    ('b-stabu', 2, 0),      #   noon on Stabu iela, fast
    ('b-look', 1, 0),       #   through my eyes, looking up at the houses
    ('b-cross', 1, 0),      #   from straight above, round the corner
    ('b-shower', 2, 0),     #   a summer shower: through the puddles in the lane
    ('b-sunset', 2, 0.6),   #   evening: the low sun behind him on the lot's dirt road
    ('b-flies', 2, 0.6),    #   night in the yard, the fireflies: coasting round the tree
    ('b-white', 2, 0.6),    #   the white night: along Ģertrūdes iela from St. Gertrude's
    ('b-gold', 2, 0.6),     # AUTUMN. October, the chestnut gold, the leaves coming down
    ('b-rain', 2, 0),       #   rain on the cobbles, the spray
    ('b-dusk', 2, 0),       #   dusk, the lamps coming on, the bell
    ('b-limit', 2, 0),      #   the edge of the five blocks: round, and back. The game's line
    ('b-snow', 2, 0.6),     # WINTER. Snowing in the yard
    ('b-snowpov', 2, 0),    #   through my eyes, down the lane in the snow
    ('b-church', 2, 0),     #   a clear frosty day: round St. Gertrude's in the snow
    ('b-night', 2, 0),      #   night, snowing, under the lamps
    ('b-year', 4, 0.6),     # THE YEAR, round the chestnut: the seasons going round with me
    ('b-home', 4, 1.0),     # A May evening again: my bike against the chestnut. The game's line; the end card
], 'cards': [('bike-title', 0.35, 1.85, 0.6), ('bike-l-own', 2.35, 3.9, 0.45), ('bike-l-limit', 30.3, 31.9, 0.45),
             ('bike-l-lean', 44.4, 45.85, 0.5), ('bike-end', 46.0, None, 1.0)]}


def fetch(url, dest):
    if not os.path.exists(dest):
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        print(f'  downloading {url}')
        urllib.request.urlretrieve(url, dest + '.part'); os.replace(dest + '.part', dest)
    return dest


# the music, played by FluidSynth (--synth fluidsynth): the same composition as bike-music.mjs, collected as notes by
# bike-music.mjs --midi and played through the MuseScore General SoundFont (brew install fluid-synth) — the piano, the violins,
# the cellos, the flute, the clarinet, the celesta, the glockenspiel, the harp, the pizzicato bass, the kick and the shaker
# (the brushes, a noise swish with no SoundFont analog, are left out)
FLUID = {'piano': [(0, 0, 100, 0, 0)], 'vln': [(1, 40, 110, 0, 0)], 'cel': [(2, 42, 90, 0, 0)], 'flute': [(3, 73, 110, 0, 0)],
         'clar': [(4, 71, 100, 0, 0)], 'celesta': [(5, 8, 100, 0, 0)], 'glock': [(6, 9, 90, 0, 0)], 'harp': [(7, 46, 90, 0, 0)],
         'pizz': [(8, 45, 100, 0, 0)], 'kick': [(12, 47, 110, 0, 0)], 'shaker': [(10, 13, 70, 0, 0)], 'strings': [(11, 49, 60, 0, 0)]}   # (channel, program, volume, pan, octave shift)
# the velocity each instrument's gain is normalized to, over the film: the gains are the synthesis's own (the piano 0.011-0.03,
# the violins 0.05-0.07, the cellos 0.036-0.039, the flute 0.028-0.048, the clarinet 0.022-0.032, the celesta 0.035-0.05,
# the glockenspiel 0.028-0.03, the harp 0.034-0.036, the pizzicato 0.075-0.12, the kick 0.075-0.1, the shaker 0.006-0.011,
# the strings 0.0042-0.008)
TARGET = {'piano': (60, 95), 'vln': (60, 95), 'cel': (55, 85), 'flute': (70, 100), 'clar': (60, 90), 'celesta': (60, 95),
          'glock': (60, 95), 'harp': (60, 90), 'pizz': (60, 95), 'kick': (70, 100), 'shaker': (50, 80), 'strings': (35, 60)}


def fluid_music(work, events, total, soundfont, out):
    """the notes from bike-music.mjs --midi into a MIDI file (120 a minute, 960 to the crotchet: a tick is 1/1920 s, so each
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


def plan_edit(fps, only=None):
    from make_yard import FILMS
    FILMS['bike'] = FILM
    return yard_plan(fps, 'bike', only)


def main():
    ap = argparse.ArgumentParser(description='Make A Year on the Orlyonok.', formatter_class=argparse.ArgumentDefaultsHelpFormatter)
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
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/bike/music.wav)')
    ap.add_argument('--synth', default='web', choices=['web', 'fluidsynth'], help="what plays the music: Chrome's Web Audio (bike-music.mjs), or FluidSynth through the SoundFont (the same composition as MIDI); fluidsynth goes in the name")
    ap.add_argument('--ambient', type=float, default=2.6, help="how loud the game's own sound is under the music (the bell, the freewheel, the rain, the birds)")
    ap.add_argument('--out', help='output file (default: kashtan-bike-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', help='folder for the intermediate files (default: work/bike)')
    ap.add_argument('--port', type=int, default=0, help='port to serve the game on (default: any free one)')
    a = ap.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(line_buffering=True)  # type: ignore[attr-defined]

    if a.list_shots:
        plan, _, total = plan_edit(a.fps)
        print(f'bike: {len(plan)} shots, {total:.1f} s, {FILM["bpm"]} a minute')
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
    plan, cards, total = plan_edit(a.fps, only)
    poster = mt.choose_poster(a, total, a.fps, mt.poster_time(plan, cards, total, a.fps))
    BPM, BEATS, TAIL = FILM['bpm'], FILM['beats'], FILM['tail']; BAR = BEATS * 60 / BPM
    layout = 'scope' if w / h > 2.1 else 'landscape' if w > h else 'square' if w == h else 'portrait'
    tag = '-fluidsynth' if a.synth == 'fluidsynth' else ''
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-bike-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s{tag}.mp4'))
    work = os.path.abspath(a.work or os.path.join(HERE, 'work', 'bike'))
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}, {codec} CRF {crf}; {total:.1f} s, {len(plan)} shots, {BPM} a minute ({BAR:.3f} s a bar)')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music-fluidsynth.wav' if a.synth == 'fluidsynth' else 'music.wav')
    sf = fetch(SOUNDFONT, os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3')) if a.synth == 'fluidsynth' else None
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.97 if a.best else 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'holiday-shots.js', 'hair.js', 'bike-shots.js'], 'gameMusic': False,
                 'music': {'film': 'bike', 'bpm': BPM, 'beats': BEATS, 'bars': sum(e[1] for e in FILM['edit']), 'tail': TAIL, 'out': music}}
    t0 = time.time()

    def make_music():
        if a.synth == 'fluidsynth':
            mt.node('bike-music.mjs', work, '--midi')
            fluid_music(work, json.load(open(os.path.join(work, 'midi-events.json'))), total, sf, music)
        else:
            mt.node('bike-music.mjs', work)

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
        mt.assemble(work, plan, cards, total, w, h, a.fps, crf, out, a.silent, best=a.best, codec=codec, music=None if a.silent else music, ambient=a.ambient, poster=poster)
    finally:
        srv.terminate()
    print(f'\n{out}\n{w}x{h}, {total:.1f} s, {os.path.getsize(out) / 1e6:.0f} MB, made in {time.time() - t0:.0f} s')


if __name__ == '__main__':
    main()
