#!/usr/bin/env python3
"""A Year on the Orlyonok: my bike through a year, every season, every time of day and every weather, round the yard and out into the
town, five blocks and no further, to its own original music.

    python3 make_bike.py                  # -> kashtan-bike-en-1920x1080-landscape-100s.mp4
    python3 make_bike.py --lang ru        # the words in Russian (lv: Latvian)
    python3 make_bike.py --stills         # look at the shots first (first, middle and last frame of each)
    python3 make_bike.py --music-only     # just the music -> work/bike/music.wav

It uses the trailer's machinery (make_trailer.py, render.mjs, audio.mjs, cards.mjs) with its own shots (bike-shots.js, after the holiday
promo's holiday-shots.js, whose bike, rider and face it uses) and music (bike-music.mjs). The edit is counted in bars of the music, so
every cut falls on a bar line and the bell rings on a beat.
"""
import argparse, json, math, os, shutil, subprocess, sys, time

import make_trailer as mt
from make_yard import plan_edit as yard_plan

HERE = mt.HERE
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
    ap.add_argument('--crf', type=int, default=16, help='x264 quality: lower is better and bigger')
    ap.add_argument('--shots', help='only these shots, comma-separated (cut together, without the words)')
    ap.add_argument('--stills', action='store_true', help='only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--silent', action='store_true', help='no sound at all')
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/bike/music.wav)')
    ap.add_argument('--ambient', type=float, default=2.6, help="how loud the game's own sound is under the music (the bell, the freewheel, the rain, the birds)")
    ap.add_argument('--out', help='output file (default: kashtan-bike-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', help='folder for the intermediate files (default: work/bike)')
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
    BPM, BEATS, TAIL = FILM['bpm'], FILM['beats'], FILM['tail']; BAR = BEATS * 60 / BPM
    layout = 'scope' if w / h > 2.1 else 'landscape' if w > h else 'square' if w == h else 'portrait'
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-bike-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s.mp4'))
    work = os.path.abspath(a.work or os.path.join(HERE, 'work', 'bike'))
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}; {total:.1f} s, {len(plan)} shots, {BPM} a minute ({BAR:.3f} s a bar)')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music.wav')
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'holiday-shots.js', 'bike-shots.js'], 'gameMusic': False,
                 'music': {'film': 'bike', 'bpm': BPM, 'beats': BEATS, 'bars': sum(e[1] for e in FILM['edit']), 'tail': TAIL, 'out': music}}
    t0 = time.time()
    if a.music_only:
        json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
        mt.node('bike-music.mjs', work)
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
            mt.node('bike-music.mjs', work)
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
