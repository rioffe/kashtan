#!/usr/bin/env python3
"""Five Blocks Out: the town's houses, five blocks out from the yard every way and no further, in one October day, from the morning in
the gateway to dusk on the tall house's roof: the best house of each kind (the castle kind of red brick and stone, Perpendicular and
Eclectic Art Nouveau, National Romanticism, plaster banded with brick, glazed brick and stucco, yellow brick), the shops, a corner tower,
the workshops at home. Their style's name under each; the game's own lines where it has them; an original promenade for piano and strings.

    python3 make_arch.py                         # 1920x1080, in English -> kashtan-arch-en-1920x1080-landscape-90s.mp4
    python3 make_arch.py --lang ru               # the words in Russian (lv: Latvian)
    python3 make_arch.py --stills                # look at the shots first (first, middle and last frame of each)
    python3 make_arch.py --music-only            # just the music -> work/arch/music.wav

It uses the trailer's machinery (make_trailer.py, render.mjs, audio.mjs, cards.mjs) with its own shots (arch-shots.js) and its own music
(arch-music.mjs). The edit is counted in bars of the promenade, so every cut falls on a bar line. St. Gertrude's and the synagogue are kept
out of it: they have films of their own.
"""
import argparse, json, math, os, shutil, subprocess, sys, time

import make_trailer as mt

HERE = mt.HERE
BPM = 96
BEATS = 4                            # a promenade, four to the bar
BAR = BEATS * 60 / BPM              # 2.5 s: 75 frames at 30 fps, 150 at 60
# The edit: (shot in arch-shots.js, bars, how it comes in: 0 is a cut on its first bar line, more is a dissolve that long, centred on it).
# The music (arch-music.mjs) is laid out on the same bars: the day's four parts, the three changes of light dissolves.
EDIT = [
    ('a-gate',   3, 0),     # MORNING: through the gateway into Stabu iela. The title
    ('a-stabu',  2, 0),     #   down Stabu iela with a long lens
    ('a-castle', 3, 0),     #   red brick and stone. "Eclecticism"
    ('a-perp',   3, 0),     #   up the pilasters. "Perpendicular Art Nouveau"
    ('a-rom',    3, 0),     #   the stone and the stepped gable. "National Romanticism"
    ('a-ecl',    3, 1.2),   # MIDDAY: the grand balconies. "Eclectic Art Nouveau"
    ('a-bands',  3, 0),     #   the doorway's hood, the bands of brick, the year. "Art Nouveau in plaster and brick"
    ('a-frame',  2, 0),     #   "Glazed brick and stucco"
    ('a-yellow', 2, 1.2),   # AFTERNOON: the crow-stepped gables, the corner tower. "Yellow brick"
    ('a-shops',  2, 0),     #   MAIZE · ХЛЕБ: the shops, in two languages
    ('a-towers', 3, 0),     #   a corner tower against the sky. "Corner towers"
    ('a-works',  2, 1.2),   # DUSK: home, the workshops. "The workshop roofs: tin that boomed under our feet..."
    ('a-roof',   4, 0),     #   the tall house's roof: "Six flights up...". The end card
]
TAIL = 2.5          # seconds after the last bar: the last chord ringing under the end card as it fades
# the words: [card in cards.mjs, comes in on this bar (fraction allowed), goes on this one, fade]; None: stays to the end
CARDS = [('arch-title', 0.5, 2.7, 0.7), ('arch-castle', 5.4, 7.7, 0.4), ('arch-perp', 8.4, 10.7, 0.4), ('arch-rom', 11.4, 13.7, 0.4),
         ('arch-ecl', 14.6, 16.7, 0.4), ('arch-bands', 17.4, 19.7, 0.4), ('arch-frame', 20.3, 21.7, 0.35), ('arch-yellow', 22.6, 23.8, 0.35),
         ('arch-towers', 26.4, 28.6, 0.4), ('arch-works', 29.3, 30.9, 0.4), ('arch-roof', 31.4, 33.9, 0.5), ('arch-end', 34.2, None, 0.9)]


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
    ap.add_argument('--crf', type=int, default=16, help='x264 quality: lower is better and bigger')
    ap.add_argument('--shots', help='only these shots, comma-separated (cut together, without the end card)')
    ap.add_argument('--stills', action='store_true', help='only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--silent', action='store_true', help='no sound at all')
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/arch/music.wav)')
    ap.add_argument('--ambient', type=float, default=2.0, help="how loud the game's own sound is under the music (the town: the wind, the birds, a dog, the yard)")
    ap.add_argument('--out', help='output file (default: kashtan-arch-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', default=os.path.join(HERE, 'work', 'arch'), help='folder for the intermediate files')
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
    plan, cards, total = plan_edit(a.fps, only)
    layout = 'scope' if w / h > 2.1 else 'landscape' if w > h else 'square' if w == h else 'portrait'
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-arch-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s.mp4'))
    work = os.path.abspath(a.work)
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}; {total:.1f} s, {len(plan)} shots, {BPM} a minute ({BAR:.3f} s a bar)')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music.wav')
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'arch-shots.js'], 'gameMusic': False,
                 'music': {'bpm': BPM, 'beats': BEATS, 'bars': sum(e[1] for e in EDIT), 'tail': TAIL, 'out': music}}
    t0 = time.time()
    if a.music_only:
        json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
        mt.node('arch-music.mjs', work)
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
            mt.node('arch-music.mjs', work)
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
