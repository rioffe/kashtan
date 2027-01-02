#!/usr/bin/env python3
"""The Great Choral Synagogue, built anew: the game's own synagogue, after the drawings of its front, side and back and the plan of its two
floors. A May morning outside it (its front, the doors, the gable, the long wall, from above), in through the doors as they swing open, the
hall, the windows, the gallery, the ceiling, the stairs, the study, the bimah and the ark, and a winter's dusk outside, its
glass alight. 2:00.

    python3 make_rebuilt.py                          # 1920x1080, in English -> kashtan-synagogue-rebuilt-en-1920x1080-landscape-120s.mp4
    python3 make_rebuilt.py --lang ru                # the words in Russian (lv: Latvian)
    python3 make_rebuilt.py --size 1080x1920 --fps 60   # portrait, for Shorts and Reels
    python3 make_rebuilt.py --stills                 # look at the shots first (first, middle and last frame of each)
    python3 make_rebuilt.py --shots r-ark,r-night    # only these shots, cut together
    python3 make_rebuilt.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC

The other films have the synagogue and the ark the game had before (?oldsyn, ?oldark); this one the game's own (newSyn and meshyArk in the
plan). Its shots are rebuilt-shots.js (run after inside-shots.js, whose helpers it uses); its music is that of Inside the Great Choral
Synagogue (inside_music.py), the edit counted in its bars, 80 a minute, so that every cut falls on a bar line.
"""
import argparse, json, math, os, shutil, subprocess, sys, time

import make_trailer as mt
import inside_music
from make_cat import fetch, SOUNDFONT

HERE = mt.HERE
BAR = inside_music.BAR               # 3 s: 80 a minute, four beats to the bar
# The edit: (shot in rebuilt-shots.js, bars, how it comes in: 0 is a cut on its first bar line, more is a dissolve that long, centred on it),
# with what the music does under it (inside_music.py)
EDIT = [
    ('r-front',   4, 0),      # OUTSIDE, MORNING. Its front (the clarinet's call, the strings swelling)
    ('r-portal',  2, 0),      #   the porch and the doors (the tune, on the solo violin)
    ('r-gable',   2, 0),      #   up the middle gable: the star, the finial
    ('r-side',    2, 0),      #   the long wall's windows
    ('r-above',   2, 1.0),    #   round it from above
    ('r-doors',   4, 1.0),    # IN. The doors swing open, through the vestibule into the hall (the choir comes in)
    ('r-windows', 2, 0),      #   the aisle: the stained glass, the wainscot
    ('r-gallery', 2, 0),      #   the women's gallery
    ('r-ceiling', 2, 1.0),    #   straight up (the celesta)
    ('r-stairs',  2, 0),      #   up the stairs' well (the middle: B minor to G)
    ('r-study',   1, 0),      #   the rabbi's study
    ('r-bimah',   2, 0),      #   round the bimah; up onto the dominant, the timpani's roll
    ('r-ark',     3, 0),      # EVENING. To the ark and up it (the tune, everyone: the climax)
    ('r-tablets', 1, 0),      #   the Tablets
    ('r-hall',    2, 0),      #   the whole hall, its lamps lit
    ('r-glow',    2, 1.0),    # WINTER, DUSK. Outside, the glass alight: the menorah's window
    ('r-night',   4, 1.5),    #   the front in the snow (the coda, the Amen). Its fate; the end card
]
TAIL = inside_music.TOTAL - sum(e[1] for e in EDIT) * BAR   # the last chord ringing under the end card (3 s)
# the words: [card in cards.mjs, comes in at this bar (fraction allowed), goes at this one, fade]; None: stays to the end
CARDS = [('rb-title', 0.35, 2.2, 0.8), ('rb-note', 2.45, 3.95, 0.4), ('rb-inside', 14.0, 15.95, 0.5), ('rb-gallery', 18.15, 19.85, 0.4),
         ('rb-bimah', 25.15, 26.85, 0.4), ('rb-ark', 27.3, 29.85, 0.5), ('rb-history', 35.3, 36.75, 0.5), ('rb-end', 37.0, None, 0.9)]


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
    ap = argparse.ArgumentParser(description='Make The Great Choral Synagogue, built anew.', formatter_class=argparse.ArgumentDefaultsHelpFormatter)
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
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/rebuilt/music.wav)')
    ap.add_argument('--out', help='output file (default: kashtan-synagogue-rebuilt-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', help='folder for the intermediate files (default: work/rebuilt)')
    ap.add_argument('--port', type=int, default=0, help='port to serve the game on (default: any free one)')
    a = ap.parse_args()
    sys.stdout.reconfigure(line_buffering=True)
    if a.list_shots:
        plan, _, total = plan_edit(a.fps)
        print(f'rebuilt: {len(plan)} shots, {total:.1f} s, 80 a minute ({BAR:.0f} s a bar)')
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
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-synagogue-rebuilt-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s.mp4'))
    work = os.path.abspath(a.work or os.path.join(HERE, 'work', 'rebuilt'))
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}, {codec} CRF {crf}; {total:.1f} s, {len(plan)} shots, {BAR:.0f} s a bar')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))
    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music.wav')
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.97 if a.best else 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'inside-shots.js', 'rebuilt-shots.js'], 'gameMusic': False,
                 'newSyn': True, 'meshyArk': True,   # (the game's own synagogue, and the ark it has now)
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
