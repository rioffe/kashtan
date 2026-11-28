#!/usr/bin/env python3
"""The two landmarks' films: St. Gertrude's Church and the Great Choral Synagogue, each through a year, winter to winter, at every time
of day, from the streets round it and from above. Each with its name, what the game knows of it, and its own original music.

    python3 make_landmarks.py --film church          # -> kashtan-church-en-1920x1080-landscape-107s.mp4
    python3 make_landmarks.py --film synagogue       # -> kashtan-synagogue-en-1920x1080-landscape-98s.mp4
    python3 make_landmarks.py --film church --lang ru          # the words in Russian (lv: Latvian)
    python3 make_landmarks.py --film church --stills           # look at the shots first (first, middle and last frame of each)
    python3 make_landmarks.py --film church --music-only       # just the music -> work/church/music.wav

It uses the trailer's machinery (make_trailer.py, render.mjs, audio.mjs, cards.mjs) with its own shots (landmark-shots.js) and music
(landmark-music.mjs: an organ chorale and the tower's bells for the church; a violin over strings and a harp for the synagogue). The
edits are counted in bars of the music, so every cut falls on a bar line; the changes of season are dissolves.
"""
import argparse, json, math, os, shutil, subprocess, sys, time

import make_trailer as mt

HERE = mt.HERE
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
    ap.add_argument('--crf', type=int, default=16, help='x264 quality: lower is better and bigger')
    ap.add_argument('--shots', help='only these shots, comma-separated (cut together, without the end card)')
    ap.add_argument('--stills', action='store_true', help='only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--silent', action='store_true', help='no sound at all')
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/FILM/music.wav)')
    ap.add_argument('--ambient', type=float, default=2.0, help="how loud the game's own sound is under the music (the wind, the birds, the snow)")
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
    F = FILMS[a.film]; BPM, BAR, TAIL = F['bpm'], BEATS * 60 / F['bpm'], F['tail']
    layout = 'scope' if w / h > 2.1 else 'landscape' if w > h else 'square' if w == h else 'portrait'
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-{a.film}-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s.mp4'))
    work = os.path.abspath(a.work or os.path.join(HERE, 'work', a.film))
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}; {total:.1f} s, {len(plan)} shots, {BPM} a minute ({BAR:.3f} s a bar)')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music.wav')
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'landmark-shots.js'], 'gameMusic': False,
                 'music': {'film': a.film, 'bpm': BPM, 'beats': BEATS, 'bars': sum(e[1] for e in F['edit']), 'tail': TAIL, 'out': music}}
    t0 = time.time()
    if a.music_only:
        json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
        mt.node('landmark-music.mjs', work)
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
            mt.node('landmark-music.mjs', work)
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
