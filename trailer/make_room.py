#!/usr/bin/env python3
"""My Room: the treasures of my room and the view from its window, the room through one day and the window through one year: a spring
morning, a summer midday, an autumn evening, a winter night; to its own original music, a theme for piano, celesta and cello and its four
variations, one to each season.

    python3 make_room.py                  # -> kashtan-room-en-1920x1080-landscape-111s.mp4
    python3 make_room.py --lang ru        # the words in Russian (lv: Latvian)
    python3 make_room.py --stills         # look at the shots first (first, middle and last frame of each)
    python3 make_room.py --music-only     # just the music -> work/room/music.wav

It uses the trailer's machinery (make_trailer.py, render.mjs, audio.mjs, cards.mjs) with its own shots (room-shots.js) and music
(room-music.mjs). The edit is counted in bars of the music, so every cut falls on a bar line.
"""
import argparse, json, math, os, shutil, subprocess, sys, time

import make_trailer as mt
from make_yard import plan_edit as yard_plan

HERE = mt.HERE
# the music's tempo and beats to the bar (a waltz time, 72 a minute: a bar 2.5 s); the edit (shot in room-shots.js, bars, how it comes in:
# 0 a cut on its first bar line, more a dissolve that long centred on it); the seconds after the last bar; the words ([card in cards.mjs,
# in on this bar, out on this one (None: to the end), fade]). The music's four variations begin where the seasons do: bars 0, 8, 22, 30
FILM = {'bpm': 72, 'beats': 3, 'tail': 3.5, 'edit': [
    ('r-door', 3, 0),       # SPRING, a May morning: from the doors, the whole room, the window full of the tree in flower. The title
    ('r-cactus', 2, 0),     #   the Easter cactus on the sill in flower
    ('r-open', 3, 0),       #   the window swings out over the yard. The game's line
    ('r-note', 2, 1.2),     # SUMMER, midday: the notebook, the tree in pencil. The game's line
    ('r-book', 2, 0),       #   Uspensky's Post machine
    ('r-car', 3, 0),        #   my Formula 1 in Salvo bricks. The game's line
    ('r-fig', 2, 0),        #   the Young Bather
    ('r-map', 2, 0),        #   the political map of the world over the sofa, in to Rīga's red dot
    ('r-summer', 3, 0),     #   out of the open window: the tree in full leaf. The game's line
    ('r-shelf', 3, 1.2),    # AUTUMN, evening, the lamp on: along the bookshelf to my Zenit. The game's line
    ('r-conkers', 2, 0),    #   the three conkers on the sill, the tree gold beyond
    ('r-autumn', 3, 0),     #   the view at sunset, the leaves coming down
    ('r-lamp', 3, 1.2),     # WINTER, night: the desk lamp, the B3-34's green figures
    ('r-chess', 3, 0),      #   Dad's chess set on the sofa-bed. The game's line
    ('r-winter', 3, 0),     #   at the window: the snow falling on the tree. The game's line
    ('r-end', 4, 0),        #   back into the lamp-lit room. The end card
], 'cards': [('room-title', 0.4, 2.7, 0.7), ('room-l-cactus', 3.3, 4.8, 0.4), ('room-open', 5.6, 7.8, 0.45),
             ('room-note', 8.45, 9.85, 0.4), ('room-l-book', 10.3, 11.8, 0.4), ('room-car', 12.4, 14.7, 0.45), ('room-l-fig', 15.3, 16.8, 0.4),
             ('room-l-map', 17.3, 18.8, 0.4), ('room-summer', 19.4, 21.7, 0.45), ('room-shelf', 22.6, 24.8, 0.45), ('room-l-conkers', 25.3, 26.8, 0.4),
             ('room-l-calc', 30.6, 32.8, 0.45), ('room-chess', 33.4, 35.8, 0.45), ('room-winter', 36.4, 38.8, 0.45), ('room-end', 39.6, None, 1.0)]}


def plan_edit(fps, only=None):
    from make_yard import FILMS
    FILMS['room'] = FILM
    return yard_plan(fps, 'room', only)


def main():
    ap = argparse.ArgumentParser(description='Make My Room.', formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--lang', default='en', choices=['en', 'ru', 'lv'], help="the words' language (and the game's): English, Russian, Latvian")
    ap.add_argument('--size', default='1920x1080', help='WIDTHxHEIGHT, or 720p, 1080p, 1440p, 4k')
    ap.add_argument('--fps', type=int, default=30, help='frames per second: 30, or 60 for smoother motion (twice the frames to draw); not 30 goes in the name, e.g. -60fps')
    ap.add_argument('--supersample', type=float, help='draw each frame this many times larger and scale it down (default 2 up to 1440p, 1 above)')
    ap.add_argument('--crf', type=int, default=16, help='x264 quality: lower is better and bigger')
    ap.add_argument('--shots', help='only these shots, comma-separated (cut together, without the words)')
    ap.add_argument('--stills', action='store_true', help='only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--silent', action='store_true', help='no sound at all')
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/room/music.wav)')
    ap.add_argument('--ambient', type=float, default=1.6, help="how loud the game's own sound is under the music (the yard through the window, the birds, the wind)")
    ap.add_argument('--out', help='output file (default: kashtan-room-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', help='folder for the intermediate files (default: work/room)')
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
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-room-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s.mp4'))
    work = os.path.abspath(a.work or os.path.join(HERE, 'work', 'room'))
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}; {total:.1f} s, {len(plan)} shots, {BPM} a minute ({BAR:.3f} s a bar)')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music.wav')
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'room-shots.js'], 'gameMusic': False,
                 'music': {'film': 'room', 'bpm': BPM, 'beats': BEATS, 'bars': sum(e[1] for e in FILM['edit']), 'tail': TAIL, 'out': music}}
    t0 = time.time()
    if a.music_only:
        json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
        mt.node('room-music.mjs', work)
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
            mt.node('room-music.mjs', work)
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
