#!/usr/bin/env python3
"""Inside the Great Choral Synagogue: a day in May in its prayer hall, as the game builds it, from the morning, when we come down its
front and its middle doors swing open, to the night, its lamps lit: the ceiling and the glass in its middle, the windows, the columns, the women's
gallery, a chandelier, the bimah, the pews, the ark, the parochet, the marble before it. To an original score, 2:00.

    python3 make_inside.py                          # 1920x1080, in English -> kashtan-synagogue-inside-en-1920x1080-landscape-120s.mp4
    python3 make_inside.py --lang ru                # the words in Russian (lv: Latvian)
    python3 make_inside.py --size 1080x1920 --fps 60   # portrait, for Shorts and Reels (four shots have a tall camera of their own)
    python3 make_inside.py --stills                 # look at the shots first (first, middle and last frame of each)
    python3 make_inside.py --progress   # now and then, how far the drawing has got and when it will finish
    python3 make_inside.py --shots in-ark,in-night  # only these shots, cut together
    python3 make_inside.py --music-only             # just the music -> work/inside/music.wav
    python3 make_inside.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC
    python3 make_inside.py --meshyark               # the game's ark, the Meshy model, in place of the one built here (-> ...-120s-meshyark.mp4)
    python3 make_inside.py --meshyark 6.9           # 6.9 m high, as the old one (the game's 7.9, as broad as the niche, by default; -> ...-meshyark-6.9m.mp4)
    python3 make_inside.py --meshyark-hq            # the full Meshy ark, models/ark-meshy-hq.glb (-> ...-120s-meshyark-hq.mp4)
    python3 make_inside.py --meshyark --arkmah 0.5  # its wood half way from Meshy's red to the hall's mahogany (the game's all the way; -> ...-meshyark-arkmah0.5.mp4)
    python3 make_inside.py --meshyark --no-arkmah   # its wood Meshy's own red, as the model came (-> ...-meshyark-noarkmah.mp4)

It uses the trailer's machinery (make_trailer.py, render.mjs, cards.mjs) with its own shots (inside-shots.js) and its own music
(inside_music.py: an anthem for choir, strings, harp, woodwinds, horns and timpani, written note by note and played by FluidSynth through
the MuseScore General SoundFont; brew install fluid-synth). The edit is counted in bars of it, 80 a minute, four beats to the bar, so every
cut falls on a bar line. The game's own sound is left out: in there it is only one's steps.
"""
import argparse, json, math, os, shutil, subprocess, sys, time

import make_trailer as mt
import inside_music
from make_cat import fetch, SOUNDFONT

HERE = mt.HERE
BAR = inside_music.BAR               # 3 s: 80 a minute, four beats to the bar
# The edit: (shot in inside-shots.js, bars, how it comes in: 0 is a cut on its first bar line, more is a dissolve that long, centred on it),
# with what the music does under it (inside_music.py)
EDIT = [
    ('in-doors',   7, 0),      # MORNING. Down the front from the finial, the doors open (the introduction: the clarinet's call; the harp as they
                               #   swing, bar 2); in through them on the tune (the solo violin, bar 4), into the hall
    ('in-ceiling', 2, 1.5),    #   straight up: the ceiling, the ring of lamps, the glass
    ('in-windows', 3, 0),      #   the north aisle: the windows, the sconces
    ('in-column',  3, 1.5),    #   up a column (the tune again: the choir comes in)
    ('in-gallery', 4, 0),      #   the women's gallery
    ('in-chand',   2, 0),      #   round a chandelier (the celesta)
    ('in-bimah',   4, 1.5),    #   round the bimah (the middle: B minor, G, E minor, C, the horns)
    ('in-pews',    2, 0),      #   the pews' carved ends; up onto the dominant
    ('in-ark',     4, 0),      # EVENING. Down the nave to the ark and up it (the tune, everyone: the climax)
    ('in-paroch',  2, 0),      #   the parochet, the eternal light
    ('in-marble',  2, 0),      #   the marble steps, the menorah
    ('in-night',   4, 1.5),    # NIGHT. The lamps lit, the whole hall from the front gallery (the coda: the tune high on the violin, the Amen). The end card
]
TAIL = inside_music.TOTAL - sum(e[1] for e in EDIT) * BAR   # the last chord ringing under the end card (3 s)
# the words: [card in cards.mjs, comes in at this bar (fraction allowed), goes at this one, fade]; None: stays to the end
CARDS = [('in-title', 0.35, 2.75, 0.8), ('in-note', 3.45, 6.35, 0.6), ('in-gallery', 15.35, 18.7, 0.5), ('in-bimah', 21.55, 24.7, 0.5),
         ('in-ark', 27.35, 30.7, 0.5), ('landmark-end', 35.6, None, 1.0)]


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
    ap = argparse.ArgumentParser(description='Make Inside the Great Choral Synagogue.', formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--lang', default='en', choices=['en', 'ru', 'lv'], help="the words' language (and the game's): English, Russian, Latvian")
    ap.add_argument('--size', default='1920x1080', help='WIDTHxHEIGHT, or 720p, 1080p, 1440p, 4k')
    ap.add_argument('--fps', type=int, default=30, help='frames per second: 30, or 60 for smoother motion (twice the frames to draw); not 30 goes in the name, e.g. -60fps')
    ap.add_argument('--supersample', type=float, help='draw each frame this many times larger and scale it down (default 2 up to 1440p, 1 above)')
    ap.add_argument('--crf', type=int, default=16, help='quality: lower is better and bigger')
    ap.add_argument('--best', action='store_true', help='highest quality: supersample 2 at any size, CRF 12 with x264 (CRF 14 with x265) preset slower and film tuning, 320 kbit/s audio (for a master; slow, and a big file)')
    ap.add_argument('--codec', choices=['h264', 'hevc'], help='h264 (plays everywhere) or hevc (10-bit, for frames larger than 4096x2304; default: h264, or hevc for frames too large for H.264 to play on most machines)')
    ap.add_argument('--shots', help='only these shots, comma-separated (cut together, without the cards)')
    ap.add_argument('--list-shots', action='store_true', help="list this film’s shots and exit")
    ap.add_argument('--synth', choices=['fluidsynth'], default='fluidsynth', help='what plays the music: FluidSynth, always (accepted for the Makefile, which gives it to every film)')
    ap.add_argument('--stills', action='store_true', help='only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--progress', action='store_true', help='now and then, how far the drawing has got and when it will finish')
    ap.add_argument('--silent', action='store_true', help='no sound at all')
    mt.poster_args(ap)
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/inside/music.wav)')
    ap.add_argument('--out', help='output file (default: kashtan-synagogue-inside-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', help='folder for the intermediate files (default: work/inside, or with the Meshy ark work/inside-meshyark..., named as the film is)')
    ap.add_argument('--meshyark', nargs='?', type=float, const=0.0, metavar='H', help="the game's ark, the Meshy model of one (models/ark-meshy.glb: see the note over ARKM in index.html), in place of the one built here, which the films have otherwise (?oldark): bare, as the game has it, 7.9 m high, as broad as the niche; H: H metres high, to its own proportions (6.9: as high as the old one); meshyark goes in the name, and the height if not 7.9")
    ap.add_argument('--meshyark-hq', action='store_true', help="the full Meshy ark instead, models/ark-meshy-hq.glb (every one of its 3.28M triangles, Meshy's own normals, its full-size pictures; the game's ?meshyark-hq; not in the repository), with or without --meshyark; meshyark-hq goes in the name")
    ap.add_argument('--arkmah', nargs='?', type=float, const=1.0, metavar='K', help="how far the Meshy ark's wood goes from its own red (0) to the hall's mahogany (1), French-polished as the hall's is, its gilding and parochet as they are (the game's &arkmah=K; bare --meshyark if neither is given): the game's, and so bare --meshyark's, is all the way; arkmahK goes in the name if K is not 1")
    ap.add_argument('--no-arkmah', action='store_true', help="the Meshy ark's wood its own red, its materials as Meshy made them (the game's &noarkmah; bare --meshyark if neither is given); noarkmah goes in the name")
    ap.add_argument('--port', type=int, default=0, help='port to serve the game on (default: any free one)')
    a = ap.parse_args()
    if a.no_arkmah and a.arkmah is not None:
        mt.die('--arkmah and --no-arkmah: one or the other')
    if (a.meshyark_hq or a.arkmah is not None or a.no_arkmah) and a.meshyark is None:
        a.meshyark = 0.0
    if a.meshyark is not None and a.meshyark < 0:
        mt.die(f'--meshyark {a.meshyark:g}: want its height in metres (e.g. 6.9), or nothing for the game\'s (7.9)')
    if a.meshyark == 7.9:
        a.meshyark = 0.0   # (the game's own: so named as the bare one is)
    if a.arkmah is not None and not 0 <= a.arkmah <= 1:
        mt.die(f'--arkmah {a.arkmah:g}: want 0 to 1 (how far from its own red to the mahogany), or nothing for all the way')
    if a.arkmah == 1:
        a.arkmah = None   # (the game's own: so named as the bare one is)
    # (the Meshy ark in the film's name and its work folder: -meshyark, -hq for the full model, its height if not 7.9, -arkmahK if its wood
    # is not all the way to the mahogany, -noarkmah if Meshy's own)
    tag = '' if a.meshyark is None else ('-meshyark' + ('-hq' if a.meshyark_hq else '') + (f'-{a.meshyark:g}m' if a.meshyark else '')
                                         + ('-noarkmah' if a.no_arkmah else '' if a.arkmah is None else f'-arkmah{a.arkmah:g}'))
    sys.stdout.reconfigure(line_buffering=True)
    if a.list_shots:
        plan, _, total = plan_edit(a.fps)
        print(f'inside: {len(plan)} shots, {total:.1f} s, 80 a minute ({BAR:.0f} s a bar)')
        for s in plan:
            print(f'  {s["name"]:<11} {s["bars"]} bars  {s["dur"]:.2f} s  starts at {s["start"]:.2f} s  ({"dissolve" if s["xf"] else "cut"})')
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
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-synagogue-inside-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s{tag}.mp4'))
    work = os.path.abspath(a.work or os.path.join(HERE, 'work', 'inside' + tag))
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}, {codec} CRF {crf}; {total:.1f} s, {len(plan)} shots, {BAR:.0f} s a bar')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))
    if a.meshyark is not None:
        print(f"  the ark: Meshy's{' (full)' if a.meshyark_hq else ''}, {a.meshyark or 7.9:g} m high"
              + (", its wood Meshy's own" if a.no_arkmah else f", its wood {'in' if a.arkmah is None else f'{a.arkmah:g} of the way to'} the hall's mahogany"))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music.wav')
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.97 if a.best else 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'inside-shots.js'], 'gameMusic': False,
                 'meshyArk': None if a.meshyark is None else (a.meshyark or True), 'meshyArkHQ': a.meshyark_hq, 'arkMah': False if a.no_arkmah else a.arkmah,
                 'music': {'bpm': inside_music.BPM, 'beats': 4, 'bars': sum(e[1] for e in EDIT), 'tail': TAIL, 'out': music}}
    t0 = time.time()

    def make_music():
        sf = fetch(SOUNDFONT, os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3'))
        inside_music.make(music, work, sf)
        if only:   # (a few shots alone: their own stretches of the music, cut together like the pictures)
            parts = ''.join(f"[0:a]atrim={s['bar0'] * BAR - s['lead']:.3f}:{s['bar0'] * BAR - s['lead'] + s['dur']:.3f},asetpts=PTS-STARTPTS[a{i}];" for i, s in enumerate(plan))
            cut = os.path.join(work, 'music-cut.wav')
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', music, '-filter_complex', parts + ''.join(f'[a{i}]' for i in range(len(plan))) + f'concat=n={len(plan)}:v=0:a=1[o]',
                            '-map', '[o]', cut], check=True)
            os.replace(cut, music)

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
            # (no game sound under it: silence in its place, for the mix)
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', f'{total + 1:.3f}',
                            '-c:a', 'pcm_s16le', os.path.join(work, 'audio.wav')], check=True)
        if cards:
            print('\nwords')
            mt.node('cards.mjs', work)
        print('\ntogether')
        mt.assemble(work, plan, cards, total, w, h, a.fps, crf, out, a.silent, best=a.best, codec=codec, music=None if a.silent else music, ambient=0.0, poster=poster)
    finally:
        srv.terminate()
    print(f'\n{out}\n{w}x{h}, {total:.1f} s, {os.path.getsize(out) / 1e6:.0f} MB, made in {time.time() - t0:.0f} s')


if __name__ == '__main__':
    main()
