#!/usr/bin/env python3
"""The Four Seasons: Kashtan's year, a season at a time, each opening on the chestnut from the same place over the old ladies' gardens and
going on round the yard, the gardens and the town, and the year turned back to May at the end; to an original concerto in Vivaldi's
manner for solo violin, strings and harpsichord, a movement's worth to each season.

    python3 make_seasons.py               # -> kashtan-seasons-en-1920x1080-landscape-112s.mp4
    python3 make_seasons.py --lang ru     # the words in Russian (lv: Latvian)
    python3 make_seasons.py --stills      # look at the shots first (first, middle and last frame of each)
    python3 make_seasons.py --music-only  # just the music -> work/seasons/music.wav

It uses the trailer's machinery (make_trailer.py, render.mjs, audio.mjs, cards.mjs) with its own shots (seasons-shots.js) and music
(seasons-music.mjs). The edit is counted in bars of the music, so every cut falls on a bar line.
"""
import argparse, json, math, os, shutil, subprocess, sys, time

import make_trailer as mt
from make_yard import plan_edit as yard_plan

HERE = mt.HERE
# the music's tempo and beats to the bar (4/4 at 100 a minute: a bar 2.4 s); the edit (shot in seasons-shots.js, bars, how it comes in: 0
# a cut on its first bar line, more a dissolve that long centred on it); the seconds after the last bar; the words ([card in cards.mjs, in
# on this bar, out on this one (None: to the end), fade]). The concerto's seasons begin where the film's do: bars 0, 11, 22, 33
FILM = {'bpm': 100, 'beats': 4, 'tail': 3.6, 'edit': [
    ('f-sp-tree', 3, 0),        # SPRING (E major, allegro): the chestnut in flower from over the gardens. The title; the season's name
    ('f-sp-candles', 2, 0),     #   up the crown to the candles (the birds: the solo violin's trills)
    ('f-sp-apple', 2, 0),       #   an apple tree in blossom
    ('f-sp-lilac', 2, 0),       #   the lilacs by our house (the breeze: the solo's running arpeggios)
    ('f-sp-rain', 2, 0),        #   a spring shower on the lane (the thunder: tremolo and rushing scales), and the sun again
    ('f-su-tree', 3, 1.0),      # SUMMER (G minor): the tree in full leaf at noon (the heat: long sighs)
    ('f-su-perch', 2, 0),       #   up in it at the top perch (the birds in the heat)
    ('f-su-sun', 2, 0),         #   the sunflowers (the gusts: the violins' runs)
    ('f-su-storm', 2, 0),       #   the storm in the yard (everyone, tremolo, the scales rushing down)
    ('f-su-eve', 2, 0),         #   a summer evening, the tree in the last of the sun (hushed)
    ('f-au-tree', 3, 1.0),      # AUTUMN (F major, a country dance): the tree gone gold
    ('f-au-conkers', 2, 0),     #   the conkers falling (the solo tumbling)
    ('f-au-creeper', 2, 0),     #   the creeper crimson (the horns, on the violins)
    ('f-au-church', 2, 0),      #   St. Gertrude's in the gold lindens (the chase)
    ('f-au-fire', 2, 0),        #   dusk, the fire (the sleepers: slow chords)
    ('f-wi-tree', 3, 1.0),      # WINTER (F minor): the tree bare, snowing (shivering: the chord built up note by note)
    ('f-wi-snowman', 2, 0),     #   a snowman (chattering teeth)
    ('f-wi-crown', 2, 0),       #   snow along every branch (the wind)
    ('f-wi-night', 2, 0),       #   the lane at night under the lamps (a largo in E flat, the rain on the window in pizzicato)
    ('f-year', 3, 1.0),         # THE YEAR turned back to May at the same place: the spring's tune again. The end card
], 'cards': [('fs-title', 0.3, 2.4, 0.7), ('fs-spring', 0.9, 2.8, 0.45), ('fs-summer', 11.5, 13.8, 0.45), ('fs-autumn', 22.5, 24.8, 0.45),
             ('fs-winter', 33.5, 35.8, 0.45), ('fs-end', 42.6, None, 1.0)]}


def plan_edit(fps, only=None):
    from make_yard import FILMS
    FILMS['seasons'] = FILM
    return yard_plan(fps, 'seasons', only)


def main():
    ap = argparse.ArgumentParser(description='Make The Four Seasons.', formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--lang', default='en', choices=['en', 'ru', 'lv'], help="the words' language (and the game's): English, Russian, Latvian")
    ap.add_argument('--size', default='1920x1080', help='WIDTHxHEIGHT, or 720p, 1080p, 1440p, 4k')
    ap.add_argument('--fps', type=int, default=30, help='frames per second: 30, or 60 for smoother motion (twice the frames to draw); not 30 goes in the name, e.g. -60fps')
    ap.add_argument('--supersample', type=float, help='draw each frame this many times larger and scale it down (default 2 up to 1440p, 1 above)')
    ap.add_argument('--crf', type=int, default=16, help='x264 quality: lower is better and bigger')
    ap.add_argument('--shots', help='only these shots, comma-separated (cut together, without the words)')
    ap.add_argument('--stills', action='store_true', help='only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--silent', action='store_true', help='no sound at all')
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/seasons/music.wav)')
    ap.add_argument('--ambient', type=float, default=1.6, help="how loud the game's own sound is under the music (the birds, the rain, the wind, the fire)")
    ap.add_argument('--out', help='output file (default: kashtan-seasons-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', help='folder for the intermediate files (default: work/seasons)')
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
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-seasons-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s.mp4'))
    work = os.path.abspath(a.work or os.path.join(HERE, 'work', 'seasons'))
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}; {total:.1f} s, {len(plan)} shots, {BPM} a minute ({BAR:.3f} s a bar)')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music.wav')
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'seasons-shots.js'], 'gameMusic': False,
                 'music': {'film': 'seasons', 'bpm': BPM, 'beats': BEATS, 'bars': sum(e[1] for e in FILM['edit']), 'tail': TAIL, 'out': music}}
    t0 = time.time()
    if a.music_only:
        json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
        mt.node('seasons-music.mjs', work)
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
            mt.node('seasons-music.mjs', work)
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
