#!/usr/bin/env python3
"""Happy Hanukkah! for Kashtan, straight from the game: eight nights of Hanukkah in our window, Rīga, December 1984, a candle more each
night in the menorah on the sill, and the yard cat a step nearer each night, until on the eighth it is inside, by the latkes. To Maoz Tzur
and Oy Chanukah (both traditional) for a small klezmer band.

    python3 make_hanukkah.py                          # 1920x1080, in English -> kashtan-hanukkah-en-1920x1080-landscape-57s.mp4
    python3 make_hanukkah.py --lang ru                # the words in Russian (lv: Latvian)
    python3 make_hanukkah.py --stills                 # look at the shots first (first, middle and last frame of each)
    python3 make_hanukkah.py --progress   # now and then, how far the drawing has got and when it will finish
    python3 make_hanukkah.py --music-only             # just the music -> work/hanukkah/music.wav
    python3 make_hanukkah.py --synth fluidsynth       # the band through FluidSynth, the drum and the sounds the web synth's
    python3 make_hanukkah.py --new-cat                # with the game's new cat (models/cat.glb) -> ...-57s-newcat.mp4

It uses the trailer's machinery (make_trailer.py, render.mjs, audio.mjs, cards.mjs) and the holiday and cat films' helpers, with its own
shots (hanukkah-shots.js) and music (hanukkah-music.mjs). The edit is counted in bars of the music, so every cut falls on a bar line.
"""
import argparse, json, math, os, shutil, subprocess, sys, time, urllib.request

import make_trailer as mt
import smf

HERE = mt.HERE
SOUNDFONT = 'https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf3'
BPM = 144
BAR = 240 / BPM                     # 5/3 s: 50 frames at 30 fps, 100 at 60
# The edit: (shot in hanukkah-shots.js, bars, how it comes in: 0 is a cut on its first bar line, more is a dissolve that long, centred on it).
# The music (hanukkah-music.mjs) is laid out on the same bars.
EDIT = [
    ('hn-yard',    4, 0),   # Rīga, December 1984: the yard at night, snowing; in on our window; a match, the shamash and the first candle
    ('hn-cat1',    4, 0),   # night one: from the window, the cat in the snow looking up, its eyes shining
    ('hn-two',     2, 0),   # two: the cat on the chestnut's limb, near the trunk
    ('hn-three',   2, 0),   # three: further out along it, level with our window
    ('hn-sill4',   4, 0),   # night four, inside: along the sill, the latkes, the conkers, the menorah, the cactus
    ('hn-dreidel', 2, 0),   # the dreidel on the desk falls on shin
    ('hn-eyes',    2, 0),   # over the menorah: two green eyes from the limb; the band stops
    ('hn-five',    1, 0),   # five: the limb's tip
    ('hn-six',     1, 0),   # six: on our tin sill, nose to the glass
    ('hn-seven',   2, 0),   # seven: the sill empty, paw prints in its snow, the window open a crack
    ('hn-eight',   2, 0),   # night eight, inside: down the sill to the cat by the plate
    ('hn-gimel',   2, 0),   # the cat bats the dreidel: gimel
    ('hn-plate',   1, 0),   # the plate empty
    ('hn-end',     4, 0),   # out over the yard; Happy Hanukkah!
]
TAIL = 2.0          # seconds after the last bar: the last chord ringing under the end card
# the words: [card in cards.mjs, comes in on this bar (fraction allowed), goes on this one, fade]; None: stays to the end
CARDS = [('hn-riga', 0.6, 3.75, 0.5), ('hn-n1', 4.6, 7.8, 0.45), ('hn-n2', 8.2, 9.85, 0.3), ('hn-n3', 10.2, 11.85, 0.3), ('hn-n4', 12.5, 15.8, 0.45),
         ('hn-shin', 17.45, 17.97, 0.25), ('hn-n5', 20.1, 20.93, 0.2), ('hn-n6', 21.1, 21.93, 0.2), ('hn-n7', 22.2, 23.85, 0.3), ('hn-n8', 24.2, 25.85, 0.35),
         ('hn-gimel', 27.6, 28.95, 0.3), ('hn-last', 29.3, 31.3, 0.45), ('hn-end', 31.45, None, 0.8)]


def fetch(url, dest):
    if not os.path.exists(dest):
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        print(f'  downloading {url}')
        urllib.request.urlretrieve(url, dest + '.part'); os.replace(dest + '.part', dest)
    return dest


# the music, played by FluidSynth (--synth fluidsynth): the same composition as music.mjs, collected as notes by
# music.mjs --midi and played through the MuseScore General SoundFont (brew install fluid-synth) — the electric
# piano, the horns, the plucked double bass, the held strings, the woodblock and the kick. The glockenspiel, the sleigh bells, the brushes and the
# crashes are left out of the MIDI: they are the web synth's own (inharmonic partials and their rattle, noise swishes), rendered by
# music.mjs --glock, --bells and --noise and mixed in
FLUID = {'violin': [(0, 40, 100, 20, 0)], 'clar': [(1, 71, 115, 50, 0)], 'acc': [(2, 21, 80, 84, 0)], 'bass': [(3, 32, 100, 64, 0)]}   # (channel, program, volume, pan, octave shift)
# the velocity each instrument's gain is normalized to, over the film: the gains are the synthesis's own (the electric
# piano 0.035-0.13, the horns 0.022-0.03, the bass 0.07-0.12, the strings 0.004-0.006, the woodblock 0.05-0.07,
# the kick 0.09-0.12)
TARGET = {'violin': (55, 95), 'clar': (70, 108), 'acc': (40, 80), 'bass': (60, 95)}


def fluid_music(work, events, total, soundfont, out, glock=None, bells=None, noise=None):
    """the notes from music.mjs --midi into a MIDI file (120 a minute, 960 to the crotchet: a tick is 1/1920 s, so each
    note keeps its time to the sample's half-millisecond), played by FluidSynth through the SoundFont, peak-normalized to -1 dBFS;
    the glockenspiel (music.mjs --glock), the sleigh bells (music.mjs --bells) and the brushes and the crashes (music.mjs --noise) are mixed in at the same level as the rest"""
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
    tracks = [[(0, 'meta', (0x51, (500000).to_bytes(3, 'big'))), (0, 'meta', (0x58, bytes([4, 2, 24, 8])))]]
    for part, voices in FLUID.items():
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
    mixed = None
    extra = [p for p in (glock, bells, noise) if p]
    if extra:
        # the web-synthesized parts of the composition (the glockenspiel, the sleigh bells and the brushes and the crashes), mixed in at the same level
        # as the rest — they are the web synth's own, with no SoundFont analog worth using
        peak_of = lambda path: float(subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-t', f'{total + 0.5:.3f}', '-af', 'volumedetect', '-f', 'null', '-'],
                                                    capture_output=True, text=True).stderr.split('max_volume:')[1].split('dB')[0])
        raw_peak = peak_of(raw)
        inputs, filters, parts = ['-i', raw], [], ['[0:a]']
        for i, path in enumerate(extra):
            inputs += ['-i', path]
            filters.append(f'[{i + 1}:a]volume={raw_peak - peak_of(path):.2f}dB[m{i}]')
            parts.append(f'[m{i}]')
        filter_complex = ';'.join(filters) + ';' + ''.join(parts) + f'amix=inputs={len(parts)}:normalize=0[m]'
        mixed = os.path.join(work, 'music-fluidsynth-mixed.wav')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inputs, '-filter_complex', filter_complex, '-map', '[m]', mixed], check=True)
        raw = mixed
    # a gentle compressor over the raw render (the web version's compressor), then the peak normalized to -1 dBFS
    comp = os.path.join(work, 'music-fluidsynth-comp.wav')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-t', f'{total + 0.5:.3f}', '-af',
                    'acompressor=threshold=0.03:ratio=2.5:attack=20:release=400', comp], check=True)
    vd = subprocess.run(['ffmpeg', '-hide_banner', '-i', comp, '-t', f'{total + 0.5:.3f}', '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    peak = float(vd.split('max_volume:')[1].split('dB')[0])
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', comp, '-t', f'{total + 0.5:.3f}', '-af', f'volume={-1 - peak:.2f}dB',
                    '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', out], check=True)
    os.remove(comp)
    if mixed:
        os.remove(mixed)
    print(f'  {len(notes)} notes through FluidSynth, {total:.1f} s; peak {peak:.1f} dBFS before normalizing')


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
    ap = argparse.ArgumentParser(description='Make Happy Hanukkah! for Kashtan.', formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--lang', default='en', choices=['en', 'ru', 'lv'], help="the end card's language (and the game's): English, Russian, Latvian")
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
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/hanukkah/music.wav)')
    ap.add_argument('--synth', default='web', choices=['web', 'fluidsynth'], help="what plays the music: Chrome's Web Audio (music.mjs), or FluidSynth through the SoundFont (the same composition as MIDI); fluidsynth goes in the name")
    ap.add_argument('--ambient', type=float, default=1.5, help="how loud the game's own sound is under the music (3: the bike bell as loud as the tune)")
    ap.add_argument('--new-cat', action='store_true', help="the game's new cat (models/cat.glb, the model bought on Fab and its clips) instead of the one modelled in index.html; newcat goes in the name")
    ap.add_argument('--out', help='output file (default: kashtan-hanukkah-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', default=os.path.join(HERE, 'work', 'hanukkah'), help='folder for the intermediate files')
    ap.add_argument('--port', type=int, default=0, help='port to serve the game on (default: any free one)')
    a = ap.parse_args()
    sys.stdout.reconfigure(line_buffering=True)
    if a.list_shots:
        plan, _, total = plan_edit(a.fps)
        print(f'hanukkah: {len(plan)} shots, {total:.1f} s, {BPM} a minute')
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
    layout = 'scope' if w / h > 2.1 else 'landscape' if w > h else 'square' if w == h else 'portrait'
    tag = ('-fluidsynth' if a.synth == 'fluidsynth' else '') + ('-newcat' if a.new_cat else '')
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-hanukkah-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s{tag}.mp4'))
    work = os.path.abspath(a.work)
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}, {codec} CRF {crf}; {total:.1f} s, {len(plan)} shots, {BPM} a minute ({BAR:.3f} s a bar)')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music-fluidsynth.wav' if a.synth == 'fluidsynth' else 'music.wav')
    sf = fetch(SOUNDFONT, os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3')) if a.synth == 'fluidsynth' else None
    plan_json = {'newCat': a.new_cat, 'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.97 if a.best else 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'holiday-shots.js', 'cat-shots.js', 'hanukkah-shots.js'], 'gameMusic': False,
                 'music': {'bpm': BPM, 'beats': 4, 'bars': sum(e[1] for e in EDIT), 'tail': TAIL, 'out': music}}
    t0 = time.time()

    def make_music():
        if a.synth == 'fluidsynth':
            mt.node('hanukkah-music.mjs', work, '--midi')
            mt.node('hanukkah-music.mjs', work, '--fx')
            fluid_music(work, json.load(open(os.path.join(work, 'midi-events.json'))), total, sf, music, noise=os.path.join(work, 'fx.wav'))
        else:
            mt.node('hanukkah-music.mjs', work)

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
