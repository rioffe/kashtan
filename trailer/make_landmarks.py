#!/usr/bin/env python3
"""The two landmarks' films: St. Gertrude's Church and the Great Choral Synagogue, each through a year, winter to winter, at every time
of day, from the streets round it and from above. Each with its name, what the game knows of it, and its own original music.

    python3 make_landmarks.py --film church          # -> kashtan-church-en-1920x1080-landscape-107s.mp4
    python3 make_landmarks.py --film synagogue       # -> kashtan-synagogue-en-1920x1080-landscape-98s.mp4
    python3 make_landmarks.py --film synagogue --meshy       # the Meshy model in place of the one built here (-> ...-98s-meshy.mp4; --meshy u: its own proportions)
    python3 make_landmarks.py --film synagogue --meshy-hq    # the full Meshy model, models/synagogue-meshy-hq.glb (-> ...-98s-meshy-hq.mp4)
    python3 make_landmarks.py --film church --lang ru          # the words in Russian (lv: Latvian)
    python3 make_landmarks.py --film church --stills           # look at the shots first (first, middle and last frame of each)
    python3 make_landmarks.py --progress   # now and then, how far the drawing has got and when it will finish
    python3 make_landmarks.py --film church --tuned camera-debug-state.json   # each tuned shot gets its tuned start and end poses and fovs
    python3 make_landmarks.py --film church --music-only       # just the music -> work/church/music.wav
    python3 make_landmarks.py --film church --synth fluidsynth --music-only  # the music through FluidSynth -> work/church/music-fluidsynth.wav
    python3 make_landmarks.py --film church --synth fluidsynth # the same music through FluidSynth, in the film -> ...-107s-fluidsynth.mp4
    python3 make_landmarks.py --film church --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC

It uses the trailer's machinery (make_trailer.py, render.mjs, audio.mjs, cards.mjs) with its own shots (landmark-shots.js) and music
(landmark-music.mjs: an organ chorale and the tower's bells for the church; a violin over strings and a harp for the synagogue). The
edits are counted in bars of the music, so every cut falls on a bar line; the changes of season are dissolves.
"""
import argparse, json, math, os, shutil, subprocess, sys, time, urllib.request

import make_trailer as mt
import smf

HERE = mt.HERE
SOUNDFONT = 'https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf3'
# Each film: its music's tempo (four beats to the bar), its edit (shot in landmark-shots.js, bars, how it comes in: 0 a cut on its first bar
# line, more a dissolve that long centred on it), the seconds after the last bar, and its words ([card in cards.mjs, in on this bar, out on
# this one (None: to the end), fade])
FILMS = {
    'church': {'bpm': 72, 'tail': 10 / 3, 'edit': [
        ('g-dawn', 4, 0),       # WINTER: dawn, snow falling, down Ģertrūdes iela to the tower, the name; up over the roofs to the cross
        ('g-clock', 2, 0),      #   midday: the clock, close; up to the belfry. What it is
        ('g-snowtop', 3, 0),    #   afternoon: from above, round the snow on its roofs
        ('g-lindens', 2, 1.5),  # SPRING: morning, under the lindens in new leaf
        ('g-spire', 4, 0),      #   midday: round the spire and up it to the cross
        ('g-choir', 2, 0),      #   evening: the choir in the last sun
        ('g-street', 2, 1.5),   # SUMMER: morning, from the north across the square
        ('g-plan', 2, 0),       #   midday: straight down on it
        ('g-white', 2, 0),      #   the white night
        ('g-portal', 2, 1.5),   # AUTUMN: afternoon, up from the portal's steps
        ('g-rise', 3, 0),       #   dusk: back from the cross over the town
        ('g-night', 3, 1.5),    # WINTER: night, snow, the lamplight. The end card
    ], 'cards': [('church-title', 0.45, 2.7, 0.8), ('church-fact', 4.25, 5.85, 0.5), ('landmark-end', 28.8, None, 1.0)]},
    'synagogue': {'bpm': 76, 'tail': 3.2, 'edit': [
        ('s-front', 3, 0),      # WINTER: dawn, snow falling, its front from the street. The name
        ('s-corner', 2, 0),     #   midday: from the corner, as the old photographs have it. What it was
        ('s-snowroof', 3, 0),   #   dusk: from above, round the snow on its yard and roof
        ('s-railing', 2, 1.5),  # SPRING: early morning, along its long side through the railing
        ('s-gable', 3, 0),      #   midday: up the front to the gable's finial
        ('s-orbit', 2, 0),      #   evening: from above, round it
        ('s-glass', 2, 1.5),    # SUMMER: morning, the stained glass, the lindens in flower
        ('s-plan', 2, 0),       #   midday: straight down on it
        ('s-white', 2, 0),      #   the white night
        ('s-leaves', 2, 1.5),   # AUTUMN: afternoon, the lindens gold
        ('s-rise', 3, 0),       #   dusk: back over the town
        ('s-night', 4, 1.5),    # WINTER: night, snow, the lamplight. Its fate; the end card
    ], 'cards': [('synagogue-title', 0.45, 2.7, 0.8), ('synagogue-fact', 3.25, 4.85, 0.5), ('synagogue-history', 26.3, 28.55, 0.6),
                 ('landmark-end', 28.85, None, 1.0)]},
}
BEATS = 4


def fetch(url, dest):
    if not os.path.exists(dest):
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        print(f'  downloading {url}')
        urllib.request.urlretrieve(url, dest + '.part'); os.replace(dest + '.part', dest)
    return dest


# the music, played by FluidSynth (--synth fluidsynth): the same composition as landmark-music.mjs, collected as notes by
# landmark-music.mjs --midi and played through the MuseScore General SoundFont (brew install fluid-synth) — the church's organ
# (manuals and pedal) and the tower's bells; the synagogue's violin, strings and harp
FLUID = {'organ': [(0, 19, 120, 0, 0)], 'pedal': [(1, 19, 100, 0, 0)], 'bell': [(2, 14, 64, 0, 0)],
         'violin': [(0, 40, 120, 0, 0)], 'bow': [(1, 48, 80, 0, 0)], 'harp': [(2, 46, 100, 0, 0)]}   # (channel, program, volume, pan, octave shift)
# the velocity each instrument's gain is normalized to, over the film: the gains are the synthesis's own (the organ 0.04-0.115,
# the pedal 0.075-0.12, the bells 0.13-0.16, the violin 0.032-0.055, the strings 0.004-0.009, the harp 0.045-0.05)
TARGET = {'organ': (70, 105), 'pedal': (70, 95), 'bell': (60, 85), 'violin': (70, 105), 'bow': (45, 75), 'harp': (65, 90)}


def fluid_music(work, events, total, soundfont, out):
    """the notes from landmark-music.mjs --midi into a MIDI file (120 a minute, 960 to the crotchet: a tick is 1/1920 s, so each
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


def load_tuned(path):
    """The debug page's tuned camera parameters (camera-debug-state.json): per shot, its mode, and (free mode) its start and end
    poses and fovs, or (shot mode) its fov. Anything unreadable is skipped with a note."""
    try:
        with open(path) as f:
            data = json.load(f)
    except (OSError, ValueError) as e:
        mt.die(f'{path}: {e}')
    if not isinstance(data, dict) or not isinstance(data.get('shots'), dict):
        mt.die(f'{path}: want a camera-debug state file ({{"shots": {{...}}}})')
    tuned = {}
    for name, t in data['shots'].items():
        if not isinstance(t, dict):
            continue
        mode = t.get('mode')
        if mode == 'free' and isinstance(t.get('start'), dict) and isinstance(t.get('end'), dict):
            try:
                st = {k: float(t['start'][k]) for k in ['px', 'py', 'pz', 'lx', 'ly', 'lz', 'fov']}
                en = {k: float(t['end'][k]) for k in ['px', 'py', 'pz', 'lx', 'ly', 'lz', 'fov']}
            except (KeyError, TypeError, ValueError):
                print(f'  tuned shot {name}: bad pose, skipped')
                continue
            tuned[name] = {'mode': 'free', 'start': st, 'end': en}
        elif mode == 'shot' and isinstance(t.get('fov'), (int, float)) and not isinstance(t.get('fov'), bool):
            tuned[name] = {'mode': 'shot', 'fov': float(t['fov'])}
        else:
            print(f'  tuned shot {name}: nothing to tune, skipped')
    return tuned


def tuned_js(tuned):
    """The JS that overrides the tuned shots' camera in the game: each tuned shot gets its tuned start and end poses and fovs
    (free mode: the camera eases from the start to the end pose, its lens from the start to the end fov) or, in shot mode, the
    shot's own camera with its lens tuned."""
    return '\n'.join([
        '// Tuned camera parameters from the debug page (camera-debug-state.json)',
        'var TUNED = ' + json.dumps(tuned, indent=2) + ';',
        '// the lens for the current frame: the same aspect handling world() gives (a tall frame sees far less across at the same lens)',
        'function tunedFov(f){ return T.camera.aspect < 1 ? Math.min(75, f * 1.3) : f; }',
        'for (const name in TUNED){',
        '  const sh = SHOTS.find(s => s.name === name);',
        '  if (!sh){ console.log(\'tuned shot \' + name + \' is not in the shots: skipped\'); continue; }',
        '  const t = TUNED[name];',
        '  if (t.mode === \'free\'){',
        '    const st = t.start, en = t.end;',
        '    sh.cam = u => { const e = ease(u);',
        '      T.camera.fov = tunedFov(mix(st.fov, en.fov, e)); T.camera.updateProjectionMatrix();',
        '      return look(V(mix(st.px, en.px, e), mix(st.py, en.py, e), mix(st.pz, en.pz, e)),',
        '                  V(mix(st.lx, en.lx, e), mix(st.ly, en.ly, e), mix(st.lz, en.lz, e))); };',
        '  } else {',
        '    const origCam = sh.cam;',
        '    sh.cam = u => { T.camera.fov = tunedFov(t.fov); T.camera.updateProjectionMatrix(); return origCam(u, U.f); };',
        '  }',
        '}'])


def plan_edit(fps, film, only=None):
    F = FILMS[film]; EDIT, TAIL, CARDS, BAR = F['edit'], F['tail'], F['cards'], BEATS * 60 / F['bpm']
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
    ap = argparse.ArgumentParser(description="Make the landmarks' films.", formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--film', required=True, choices=list(FILMS), help='which: St. Gertrude\'s Church, or the Great Choral Synagogue')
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
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/FILM/music.wav)')
    ap.add_argument('--synth', default='web', choices=['web', 'fluidsynth'], help="what plays the music: Chrome's Web Audio (landmark-music.mjs), or FluidSynth through the SoundFont (the same composition as MIDI); fluidsynth goes in the name")
    ap.add_argument('--ambient', type=float, default=2.0, help="how loud the game's own sound is under the music (the wind, the birds, the snow)")
    ap.add_argument('--out', help='output file (default: kashtan-FILM-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', help='folder for the intermediate files (default: work/FILM)')
    ap.add_argument('--tuned', help='tuned camera parameters from the debug page (camera-debug-state.json): each tuned shot gets its tuned start and end poses and fovs')
    ap.add_argument('--meshy', nargs='?', const='fit', choices=['fit', 'u'], help="the synagogue only: the Meshy model in place of the one built here (the game's ?meshy; models/synagogue-meshy.glb); bare: stretched to its plan (fit), u: its own proportions at 1.2")
    ap.add_argument('--meshy-hq', action='store_true', help="with --meshy (bare --meshy if not given): the full Meshy model, models/synagogue-meshy-hq.glb (every triangle, Meshy's own normals, its full-size pictures; the game's &meshyhq) in place of the game's slimmed one; meshy-hq goes in the name")
    ap.add_argument('--port', type=int, default=0, help='port to serve the game on (default: any free one)')
    a = ap.parse_args()
    if a.meshy_hq and not a.meshy:
        a.meshy = 'fit'
    if a.meshy and a.film != 'synagogue':
        mt.die('--meshy is for the synagogue only (the church has no Meshy model)')
    sys.stdout.reconfigure(line_buffering=True)
    if a.list_shots:
        plan, _, total = plan_edit(a.fps, a.film)
        F = FILMS[a.film]
        print(f'{a.film}: {len(plan)} shots, {total:.1f} s, {F["bpm"]} a minute')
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
    plan, cards, total = plan_edit(a.fps, a.film, only)
    poster = mt.choose_poster(a, total, a.fps, mt.poster_time(plan, cards, total, a.fps))
    F = FILMS[a.film]; BPM, BAR, TAIL = F['bpm'], BEATS * 60 / F['bpm'], F['tail']
    layout = 'scope' if w / h > 2.1 else 'landscape' if w > h else 'square' if w == h else 'portrait'
    tag = ('-fluidsynth' if a.synth == 'fluidsynth' else '') + (('-meshy-hq' if a.meshy_hq else '-meshy') if a.meshy else '')
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-{a.film}-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s{tag}.mp4'))
    work = os.path.abspath(a.work or os.path.join(HERE, 'work', a.film + (('-meshy-hq' if a.meshy_hq else '-meshy') if a.meshy else '')))
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}, {codec} CRF {crf}; {total:.1f} s, {len(plan)} shots, {BPM} a minute ({BAR:.3f} s a bar)')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    tuned = load_tuned(a.tuned) if a.tuned else {}
    if tuned:
        plan_names = {s['name'] for s in plan}
        for name in tuned:
            if name not in plan_names:
                print(f'  note: tuned shot {name} is not in this run, ignored')
        with open(os.path.join(work, 'tuned.js'), 'w') as f:
            f.write(tuned_js(tuned))
        print(f'  tuned: {len(tuned)} shots from {a.tuned}')
    music = os.path.join(work, 'music-fluidsynth.wav' if a.synth == 'fluidsynth' else 'music.wav')
    sf = fetch(SOUNDFONT, os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3')) if a.synth == 'fluidsynth' else None
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.97 if a.best else 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'landmark-shots.js'] + (['tuned.js'] if tuned else []), 'gameMusic': False, 'meshy': a.meshy, 'meshyHQ': a.meshy_hq,
                 'music': {'film': a.film, 'bpm': BPM, 'beats': BEATS, 'bars': sum(e[1] for e in F['edit']), 'tail': TAIL, 'out': music}}
    t0 = time.time()

    def make_music():
        if a.synth == 'fluidsynth':
            mt.node('landmark-music.mjs', work, '--midi')
            fluid_music(work, json.load(open(os.path.join(work, 'midi-events.json'))), total, sf, music)
        else:
            mt.node('landmark-music.mjs', work)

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
