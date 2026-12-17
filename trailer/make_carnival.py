#!/usr/bin/env python3
"""Carnival in Kashtan: New Year's Eve 1984 in the yard, as the script in carnival-script.md has it: at midnight the snowmen dance a polka, five
cats leap over the garage roofs and across the snowmen's heads, the chestnut is dressed and lit to a waltz, everyone gallops round it, and
everything freezes as the little one gets his carrot back. To an original score, a bar a second, 1:54.

    python3 make_carnival.py                          # 1920x1080, in English -> kashtan-carnival-en-1920x1080-landscape-114s.mp4
    python3 make_carnival.py --lang ru                # the words in Russian (lv: Latvian)
    python3 make_carnival.py --stills                 # look at the shots first (first, middle and last frame of each)
    python3 make_carnival.py --progress   # now and then, how far the drawing has got and when it will finish
    python3 make_carnival.py --shots cv-dress,cv-freeze   # only these shots, cut together
    python3 make_carnival.py --music-only             # just the music -> work/carnival/music.wav
    python3 make_carnival.py --size 5160x2160 --fps 60 --best   # the 2.39:1 master, 10-bit HEVC
    python3 make_carnival.py --size 1080x1920 --fps 60   # for YouTube Shorts: portrait, the shots reframed for it (TALLCAM in carnival-shots.js)

It uses the trailer's machinery (make_trailer.py, render.mjs, audio.mjs, cards.mjs), the holiday promo's helpers (holiday-shots.js) and the
game's new cat (models/cat.glb, five of it: ours, and four in the cat pack's own coats, from models/catsimple/ where it is to hand; more of the
pack's clips than the game takes, exported by cat_clips.py in Blender into work/cat-clips.glb, never committed), with its own shots
(carnival-shots.js) and its own music
(carnival_music.py: the score in the script, arranged for a band of General MIDI instruments and played by FluidSynth through the MuseScore
General SoundFont; brew install fluid-synth). The edit is counted in bars, and a bar is a second, so every cut falls on a bar line.
"""
import argparse, json, math, os, shutil, subprocess, sys, time

import make_trailer as mt
import carnival_music
from make_cat import fetch, SOUNDFONT

HERE = mt.HERE
PACK = os.path.join(mt.GAME, 'models', 'catsimple', 'catsimple_blend', 'Cat_Simple_Anim_IP.blend')   # the cat pack (in no repository)
BLENDER = '/Applications/Blender.app/Contents/MacOS/Blender'
CLIPS = os.path.join(HERE, 'work', 'cat-clips.glb')
BAR = 1.0                            # a bar a second: the polka and the galop 2/4 at 120, the waltz 3/4 at 180
# The edit: (shot in carnival-shots.js, bars, how it comes in: 0 is a cut on its first bar line, more is a dissolve that long, centred on it).
# The bars are the script's (carnival-script.md, "The film"), less one: its bar 1 is the film's bar 0 here.
EDIT = [
    ('cv-house',      5, 0),     # 0. MIDNIGHT: the house, the chimes through the windows, the cheers; my window opens
    ('cv-confetti',   3, 0),     #   the popper: confetti and streamers over the yard. The title
    ('cv-three',      4, 0),     # I. THE SNOWMEN'S POLKA: the three before the door wake and hop
    ('cv-yard',       8, 0),     #   the whole yard hops; the lane's eight come up the lane
    ('cv-line',       8, 0),     #   the chorus line: the lane's eight in a row, kicking
    ('cv-spin',       8, 0),     #   the yard's eight in pairs, spinning
    ('cv-little',     4, 0),     #   the little one is late on every hop; his nose flies off
    ('cv-catch',      4, 0),     # II. THE CATS: caught in the air by ours, from the garage roof
    ('cv-roofs',      8, 0),     #   five cats along the garage roofs
    ('cv-xylo',       4, 0),     #   across the lane's eight's heads: a xylophone
    ('cv-thirds',     4, 0),     #   two at a time, in thirds
    ('cv-trunk',      4, 0),     #   the chain, and up the chestnut
    ('cv-garlands',   4, 0.6),   # III. THE CHESTNUT'S WALTZ: the garlands, carried from the tree to the house and the workshops
    ('cv-lane',       8, 0),     #   the lanterns along the garages and the jam jars, lit one by one
    ('cv-dress',      4, 0),     #   dressing the chestnut; the carrot hung from a twig; the star carried up
    ('cv-lights',     4, 0),     #   THE LIGHTS
    ('cv-ring',       8, 0),     #   the ring of sixteen waltzing round the tree; the crane up to the star
    ('cv-window',     4, 0),     #   from my window: our cat on the twig nearest it, looking in
    ('cv-sparklers',  2, 0),     # IV. THE GALOP: sparklers at every window
    ('cv-streamers',  2, 0),     #   streamers from the windows
    ('cv-galop',      2, 0),     #   low among the snowmen galloping round
    ('cv-heads',      2, 0),     #   our cat on their heads again
    ('cv-freeze',     4, 0),     # CODA: the freeze; the carrot falls back onto the little one's face
    ('cv-end',        4, 0.8),   #   wide over the yard, the lit chestnut, the snow. The end card
]
TAIL = carnival_music.TOTAL - sum(e[1] for e in EDIT) * BAR   # the last chord ringing under the end card (2 s)
# the words: [card in cards.mjs, comes in at this bar (fraction allowed), goes at this one, fade]; None: stays to the end
CARDS = [('cv-title', 5.25, 8.0, 0.45), ('cv-end', 108.5, None, 0.8), ('cv-play', 110.4, None, 0.6)]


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


def cat_clips():
    """The pack's clips the game does not take, for the cats here (cat_clips.py, in Blender): made when missing or older than the pack or
    the script. None where the pack or Blender is not to hand: the film then has the game's clips only."""
    script = os.path.join(HERE, 'cat_clips.py')
    if os.path.exists(CLIPS) and os.path.getmtime(CLIPS) >= max(os.path.getmtime(script), os.path.getmtime(PACK) if os.path.exists(PACK) else 0):
        return CLIPS
    if not (os.path.exists(PACK) and os.path.exists(BLENDER)):
        print('note: no cat pack or no Blender here: the cats have the game\'s clips only')
        return None
    print('cat clips: exporting from the pack (Blender)')
    os.makedirs(os.path.dirname(CLIPS), exist_ok=True)
    subprocess.run([BLENDER, '-b', '--disable-autoexec', '--factory-startup', PACK, '--python', script, '--', CLIPS], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return CLIPS


def main():
    ap = argparse.ArgumentParser(description='Make Carnival in Kashtan.', formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--lang', default='en', choices=['en', 'ru', 'lv'], help="the words' language (and the game's): English, Russian, Latvian")
    ap.add_argument('--size', default='1920x1080', help='WIDTHxHEIGHT, or 720p, 1080p, 1440p, 4k')
    ap.add_argument('--fps', type=int, default=30, help='frames per second: 30, or 60 for smoother motion (twice the frames to draw); not 30 goes in the name, e.g. -60fps')
    ap.add_argument('--supersample', type=float, help='draw each frame this many times larger and scale it down (default 2 up to 1440p, 1 above)')
    ap.add_argument('--crf', type=int, default=16, help='quality: lower is better and bigger')
    ap.add_argument('--best', action='store_true', help='highest quality: supersample 2 at any size, CRF 12 with x264 (CRF 14 with x265) preset slower and film tuning, 320 kbit/s audio (for a master; slow, and a big file)')
    ap.add_argument('--codec', choices=['h264', 'hevc'], help='h264 (plays everywhere) or hevc (10-bit, for frames larger than 4096x2304; default: h264, or hevc for frames too large for H.264 to play on most machines)')
    ap.add_argument('--shots', help='only these shots, comma-separated (cut together, without the cards)')
    ap.add_argument('--list-shots', action='store_true', help="list this film’s shots and exit")
    ap.add_argument('--stills', action='store_true', help='only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--progress', action='store_true', help='now and then, how far the drawing has got and when it will finish')
    ap.add_argument('--silent', action='store_true', help='no sound at all')
    mt.poster_args(ap)
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/carnival/music.wav)')
    ap.add_argument('--ambient', type=float, default=0.0, help="how loud the game's own sound is under the music (default 0: none, as on a "
                    "winter night it is only the wind, a steady hiss the mix lifts in the quiet parts; the music has its own snow and windows)")
    ap.add_argument('--out', help='output file (default: kashtan-carnival-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', default=os.path.join(HERE, 'work', 'carnival'), help='folder for the intermediate files')
    ap.add_argument('--port', type=int, default=0, help='port to serve the game on (default: any free one)')
    a = ap.parse_args()
    sys.stdout.reconfigure(line_buffering=True)
    if a.list_shots:
        plan, _, total = plan_edit(a.fps)
        print(f'carnival: {len(plan)} shots, {total:.1f} s, a bar a second')
        for s in plan:
            print(f'  {s["name"]:<13} {s["bars"]} bars  {s["dur"]:.2f} s  starts at {s["start"]:.2f} s  ({"dissolve" if s["xf"] else "cut"})')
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
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-carnival-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s.mp4'))
    work = os.path.abspath(a.work)
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}, {codec} CRF {crf}; {total:.1f} s, {len(plan)} shots, a bar a second')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music.wav')
    plan_json = {'newCat': True, 'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.97 if a.best else 0.94,
                 'shots': plan, 'cards': cards, 'shotFiles': ['shots.js', 'holiday-shots.js', 'carnival-shots.js'], 'gameMusic': False,
                 'music': {'bpm': 120, 'beats': 2, 'bars': sum(e[1] for e in EDIT), 'tail': TAIL, 'out': music}}
    t0 = time.time()

    def make_music():
        sf = fetch(SOUNDFONT, os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3'))
        carnival_music.make(music, work, sf)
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
    clips = cat_clips()
    if clips:
        shutil.copyfile(clips, os.path.join(site, 'cat-clips.glb'))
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
            if a.ambient > 0:   # (the game's own sound, recorded in real time)
                mt.node('audio.mjs', work)
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', os.path.join(work, 'audio.webm'), '-c:a', 'pcm_s16le',
                                os.path.join(work, 'audio.wav')], check=True)
            else:   # (none: silence in its place, for the mix)
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', f'{total + 1:.3f}',
                                '-c:a', 'pcm_s16le', os.path.join(work, 'audio.wav')], check=True)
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
