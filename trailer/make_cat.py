#!/usr/bin/env python3
"""A Life of a Cat: a year in the life of our cat, spring to winter, in the game's own cat (its model, its gait, its poses, its routes
over the garage roofs, the garden beds and the chestnut), to an original waltz, with the game's own lines about it as captions.

    python3 make_cat.py                          # 1920x1080, in English -> kashtan-cat-en-1920x1080-landscape-65s.mp4
    python3 make_cat.py --lang ru                # the words in Russian (lv: Latvian)
    python3 make_cat.py --stills                 # look at the shots first (first, middle and last frame of each)
    python3 make_cat.py --music-only             # just the music -> work/cat/music.wav

It uses the trailer's machinery (make_trailer.py, render.mjs, audio.mjs, cards.mjs) and the holiday promo's helpers (holiday-shots.js),
with its own shots (cat-shots.js) and its own music (cat-music.mjs). The edit is counted in bars of the waltz, so every cut falls on a
bar line.
"""
import argparse, json, math, os, shutil, subprocess, sys, time

import make_trailer as mt

HERE = mt.HERE
BPM = 90
BEATS = 3                            # a waltz
BAR = BEATS * 60 / BPM              # 2 s: 60 frames at 30 fps, 120 at 60
# The edit: (shot in cat-shots.js, bars, how it comes in: 0 is a cut on its first bar line, more is a dissolve that long, centred on it).
# The music (cat-music.mjs) is laid out on the same bars: a season to each part of the waltz, the joke a bar of silence and a scamper.
EDIT = [
    ('c-dawn',   4, 0),     # SPRING, dawn: the garage roofs, a black shape sitting at the far end; it comes towards us. The title
    ('c-spring', 4, 0),     #   morning, at its eye level under the chestnut in candles: it sits and looks into the lens. "Our cat..."
    ('c-garden', 3, 1.0),   # SUMMER: the old ladies' gardens, between the beds; it flops down in the sun
    ('c-hunt',   3, 0),     #   evening: up the path with a sparrow, past us. "It had caught a sparrow..."
    ('c-tree',   5, 1.0),   # AUTUMN: up the chestnut and out along a limb. "...draped over a limb like a black scarf"
    ('c-kick',   2, 0),     #   I kick the trunk: conkers and leaves, and the cat down and gone. "The cat did not appreciate that..."
    ('c-kis',    4, 1.0),   # WINTER, day: "kis-kis-kis", across the snow, it sits at my feet and looks up
    ('c-window', 3, 0),     #   night, from my window: it sits under it and looks up. "...it came and sat under the window..."
    ('c-end',    4, 0),     #   night on the roofs: it walks away, looks back once, and goes on. The end card
]
TAIL = 1.0          # seconds after the last bar: the last chord ringing under the end card as it fades
# the words: [card in cards.mjs, comes in on this bar (fraction allowed), goes on this one, fade]; None: stays to the end
CARDS = [('cat-title', 0.8, 3.7, 0.7), ('cat-1', 5.3, 9.6, 0.5), ('cat-2', 11.6, 13.9, 0.5), ('cat-3', 16.6, 18.9, 0.5), ('cat-4', 19.4, 20.95, 0.35),
         ('cat-5', 22.6, 24.9, 0.5), ('cat-6', 25.6, 27.9, 0.5), ('cat-end', 29.5, None, 0.9)]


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
    ap = argparse.ArgumentParser(description='Make A Life of a Cat.', formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--lang', default='en', choices=['en', 'ru', 'lv'], help="the words' language (and the game's): English, Russian, Latvian")
    ap.add_argument('--size', default='1920x1080', help='WIDTHxHEIGHT, or 720p, 1080p, 1440p, 4k')
    ap.add_argument('--fps', type=int, default=30, help='frames per second: 30, or 60 for smoother motion (twice the frames to draw); not 30 goes in the name, e.g. -60fps')
    ap.add_argument('--supersample', type=float, help='draw each frame this many times larger and scale it down (default 2 up to 1440p, 1 above)')
    ap.add_argument('--crf', type=int, default=16, help='x264 quality: lower is better and bigger')
    ap.add_argument('--shots', help='only these shots, comma-separated (cut together, without the end card)')
    ap.add_argument('--stills', action='store_true', help='only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--silent', action='store_true', help='no sound at all')
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/cat/music.wav)')
    ap.add_argument('--ambient', type=float, default=3.0, help="how loud the game's own sound is under the music (the meows, the thump of the kick, the birds, the wind)")
    ap.add_argument('--out', help='output file (default: kashtan-cat-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', default=os.path.join(HERE, 'work', 'cat'), help='folder for the intermediate files')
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
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-cat-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s.mp4'))
    work = os.path.abspath(a.work)
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}; {total:.1f} s, {len(plan)} shots, {BPM} a minute ({BAR:.3f} s a bar)')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music.wav')
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'holiday-shots.js', 'cat-shots.js'], 'gameMusic': False,
                 'music': {'bpm': BPM, 'beats': BEATS, 'bars': sum(e[1] for e in EDIT), 'tail': TAIL, 'out': music}}
    t0 = time.time()
    if a.music_only:
        json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
        mt.node('cat-music.mjs', work)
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
            mt.node('cat-music.mjs', work)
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
