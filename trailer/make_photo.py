#!/usr/bin/env python3
"""Watch the Birdie! (Сейчас вылетит птичка!): one October day with my Zenit, from the shelf in the morning to the album the morning after.
The finder's frame and its dials, the pictures through it and how each print came out: the chestnut from my window, black and white and
colour, the cat that would not wait, the birds out of the crown, the chessboard wide open and stopped down; the prints that did not come
out; the night on B, held in my hands and rested on the sill; my room made a darkroom for the night, the prints rising in the tray; and
the album in the morning. To its own original music, a foxtrot.

    python3 make_photo.py                  # -> kashtan-photo-en-1920x1080-landscape-116s.mp4
    python3 make_photo.py --lang ru        # the words in Russian (lv: Latvian); the game's own words (the finder, the album) too
    python3 make_photo.py --stills         # look at the shots first (first, middle and last frame of each)
    python3 make_photo.py --progress   # now and then, how far the drawing has got and when it will finish
    python3 make_photo.py --music-only     # just the music -> work/photo/music.wav
    python3 make_photo.py --synth fluidsynth      # the same music through FluidSynth, in the film -> ...-116s-fluidsynth.mp4
    python3 make_photo.py --reprint        # take the film's pictures again (they are kept in work/photo/prints between runs)

It uses the trailer's machinery (make_trailer.py, render.mjs, audio.mjs, cards.mjs) with its own shots (photo-shots.js), music
(photo-music.mjs) and one stage of its own before the pictures, photo-prints.mjs: every picture the film shows as a print is taken in the
game, with the game's own Zenit (its exposure, its depth of field, its shake, its darkroom), at the moment the shot clacks, and kept in
work/photo/prints. The shots that show prints (over the finder, on the drying line, in the tray, in the album) use those. The edit is
counted in bars of the music, so every cut falls on a bar line.
"""
import argparse, json, math, os, shutil, subprocess, sys, time

import make_trailer as mt
from make_room import fetch, SOUNDFONT, fluid_music as room_fluid
import make_room
from make_yard import plan_edit as yard_plan

HERE = mt.HERE
# the music's tempo and beats to the bar (a foxtrot, 120 a minute: a bar 2 s); the edit (shot in photo-shots.js, bars, how it comes in:
# 0 a cut on its first bar line, more a dissolve that long centred on it); the seconds after the last bar; the words ([card in cards.mjs,
# in on this bar, out on this one (None: to the end), fade]). The music's parts begin where the film's do: the morning on bar 0, the day on
# 6, the night on 22, the darkroom on 36, the album on 45
FILM = {'bpm': 120, 'beats': 4, 'tail': 3.5, 'edit': [
    ('p-shelf', 3, 0),      # MORNING: my Zenit on the shelf among the books, on the album. The title
    ('p-window', 3, 0),     #   at the open window: the finder comes up on the chestnut, by the table, clack; the print
    ('p-tree', 3, 0),       # DAY: under the chestnut, clack; the print on Svema, and the same on ORWO beside it
    ('p-cat', 3, 0),        #   the cat on the garage roof gets up and goes, clack; the print: its tail. The film's line
    ('p-kick', 3, 0),       #   I kick the trunk, the birds burst out of the crown, the finder up, clack (the print kept for the end)
    ('p-chess', 4, 0),      #   Dad's chessboard from the sofa: wide open, the focusing ring turned to it, clack; f/11, B, held; the two prints
    ('p-bad', 3, 0),        #   three prints dealt: pale, dark, shaken. The film's line
    ('p-dusk', 3, 1.0),     # NIGHT: dusk on Stabu, the dials turned down to B, click by click. The game's line
    ('p-hand', 3, 0),       #   under the street lamps, B held in my hands; the print: the lamps in loops. The game's line
    ('p-sill', 5, 0),       #   at my window, rested on the sill: B held four seconds, the music holding its breath; the print
    ('p-fire', 3, 0),       #   lying in the grass by the fire, on ORWO: B, a second; the print
    ('p-dark1', 2, 1.0),    # THAT NIGHT: my room a darkroom, a blanket over the window, the red lamp. The film's line
    ('p-dark2', 2, 0),      #   the enlarger's light on the paper
    ('p-dark3', 3, 0),      #   in the developer the picture comes up out of the white
    ('p-dry', 2, 0),        #   the prints pegged on the line to dry
    ('p-morning', 2, 1.0),  # THE MORNING AFTER: my Zenit on the shelf, on the album. The game's line
    ('p-album', 4, 0),      #   the album opens, its leaves turn
    ('p-birds', 3, 0),      #   the birds, large
    ('p-end', 2, 1.0),      #   the chestnut, the birds back in it. The end card
], 'cards': [('photo-title', 0.3, 2.75, 0.6), ('photo-cat', 11.15, 11.98, 0.3), ('photo-bad', 20.55, 21.97, 0.35), ('photo-b', 23.5, 24.97, 0.35),
             ('photo-shake', 26.85, 27.97, 0.3), ('photo-dark', 36.35, 37.9, 0.45), ('photo-morning', 45.35, 46.9, 0.45), ('photo-end', 54.4, None, 1.0)]}

# the music through FluidSynth (--synth fluidsynth): the same composition as photo-music.mjs, collected as notes by photo-music.mjs --midi
# and played through the MuseScore General SoundFont: the clarinet, the muted trumpet, the piano, the pizzicato bass, the brushes, the
# xylophone and the vibraphone, the strings, the accordion, the flute and a bird
FLUID = {'clarinet': [(0, 71, 100, 52, 0)], 'trumpet': [(1, 59, 92, 76, 0)], 'piano': [(2, 0, 88, 64, 0)], 'bass': [(3, 32, 112, 64, 0)],
         'xylo': [(4, 13, 82, 44, 0)], 'vibes': [(5, 11, 90, 70, 0)], 'strings': [(6, 49, 70, 64, 0)], 'accordion': [(7, 21, 96, 58, 0)],
         'flute': [(8, 73, 92, 50, 0)], 'drums': [(9, 40, 82, 64, 0)], 'pizz': [(10, 45, 96, 72, 0)], 'bird': [(11, 123, 80, 40, 0)]}
TARGET = {'clarinet': (60, 100), 'trumpet': (55, 95), 'piano': (45, 90), 'bass': (60, 95), 'xylo': (55, 95), 'vibes': (50, 90), 'strings': (35, 65),
          'accordion': (55, 95), 'flute': (55, 95), 'drums': (30, 75), 'pizz': (55, 95), 'bird': (70, 100)}


def fluid_music(work, events, total, soundfont, out):
    make_room.FLUID, make_room.TARGET = FLUID, TARGET   # (the room's player, with this band)
    room_fluid(work, events, total, soundfont, out)


def plan_edit(fps, only=None):
    from make_yard import FILMS
    FILMS['photo'] = FILM
    return yard_plan(fps, 'photo', only)


def main():
    ap = argparse.ArgumentParser(description='Make Watch the Birdie!', formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--lang', default='en', choices=['en', 'ru', 'lv'], help="the words' language (and the game's): English, Russian, Latvian")
    ap.add_argument('--size', default='1920x1080', help='WIDTHxHEIGHT, or 720p, 1080p, 1440p, 4k')
    ap.add_argument('--fps', type=int, default=30, help='frames per second: 30, or 60 for smoother motion (twice the frames to draw); not 30 goes in the name, e.g. -60fps')
    ap.add_argument('--supersample', type=float, help='draw each frame this many times larger and scale it down (default 2 up to 1440p, 1 above)')
    ap.add_argument('--crf', type=int, default=16, help='quality: lower is better and bigger')
    ap.add_argument('--best', action='store_true', help='highest quality: supersample 2 at any size, CRF 12 with x264 (CRF 14 with x265) preset slower and film tuning, 320 kbit/s audio (for a master; slow, and a big file)')
    ap.add_argument('--codec', choices=['h264', 'hevc'], help='h264 (plays everywhere) or hevc (10-bit, for frames larger than 4096x2304)')
    ap.add_argument('--shots', help='only these shots, comma-separated (cut together, without the words)')
    ap.add_argument('--list-shots', action='store_true', help="list this film\u2019s shots and exit")
    ap.add_argument('--stills', action='store_true', help='only the first, middle and last frame of each shot, tiled')
    ap.add_argument('--progress', action='store_true', help='now and then, how far the drawing has got and when it will finish')
    ap.add_argument('--silent', action='store_true', help='no sound at all')
    ap.add_argument('--reprint', action='store_true', help='take the film\'s pictures again, though they are kept from the last run')
    mt.poster_args(ap)
    ap.add_argument('--music-only', action='store_true', help='only make the music (work/photo/music.wav)')
    ap.add_argument('--synth', default='web', choices=['web', 'fluidsynth'], help="what plays the music: Chrome's Web Audio (photo-music.mjs), or FluidSynth through the SoundFont (the same composition as MIDI); fluidsynth goes in the name")
    ap.add_argument('--ambient', type=float, default=1.5, help="how loud the game's own sound is under the music (the shutter, the lever, the dials, the yard)")
    ap.add_argument('--out', help='output file (default: kashtan-photo-LANG-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', help='folder for the intermediate files (default: work/photo)')
    ap.add_argument('--port', type=int, default=0, help='port to serve the game on (default: any free one)')
    a = ap.parse_args()
    sys.stdout.reconfigure(line_buffering=True)

    if a.list_shots:
        plan, _, total = plan_edit(a.fps)
        print(f'photo: {len(plan)} shots, {total:.1f} s, {FILM["bpm"]} a minute')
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
    crf = (14 if codec == 'hevc' else 12) if a.best and a.crf == 16 else a.crf
    only = [s.strip() for s in a.shots.split(',')] if a.shots else None
    plan, cards, total = plan_edit(a.fps, only)
    every, _, _ = plan_edit(a.fps)   # (the whole cut: where each shot falls in the music, for the pictures taken in it)
    poster = mt.choose_poster(a, total, a.fps, mt.poster_time(plan, cards, total, a.fps))
    BPM, BEATS, TAIL = FILM['bpm'], FILM['beats'], FILM['tail']; BAR = BEATS * 60 / BPM
    layout = 'scope' if w / h > 2.1 else 'landscape' if w > h else 'square' if w == h else 'portrait'
    tag = '-fluidsynth' if a.synth == 'fluidsynth' else ''
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-photo-{a.lang}-{w}x{h}{mt.rate_tag(a.fps)}-{layout}-{round(total)}s{tag}.mp4'))
    work = os.path.abspath(a.work or os.path.join(HERE, 'work', 'photo'))
    print(f'{a.lang}: {w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}, {codec} CRF {crf}; {total:.1f} s, {len(plan)} shots, {BPM} a minute ({BAR:.3f} s a bar)')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.2f}" for s in plan))

    os.makedirs(work, exist_ok=True)
    music = os.path.join(work, 'music-fluidsynth.wav' if a.synth == 'fluidsynth' else 'music.wav')
    sf = fetch(SOUNDFONT, os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3')) if a.synth == 'fluidsynth' else None
    plan_json = {'lang': a.lang, 'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'xf': 0, 'total': total, 'layout': layout, 'jpegq': 0.97 if a.best else 0.94,
                 'shots': plan, 'every': every, 'cards': cards, 'shotFiles': ['shots.js', 'holiday-shots.js', 'cat-shots.js', 'photo-shots.js'], 'gameMusic': False,
                 'music': {'film': 'photo', 'bpm': BPM, 'beats': BEATS, 'bars': sum(e[1] for e in FILM['edit']), 'tail': TAIL, 'out': music}}
    t0 = time.time()

    def make_music():
        if a.synth == 'fluidsynth':
            mt.node('photo-music.mjs', work, '--midi')
            fluid_music(work, json.load(open(os.path.join(work, 'midi-events.json'))), total, sf, music)
        else:
            mt.node('photo-music.mjs', work)

    if a.music_only:
        json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
        make_music()
        print(f'\n{music}  ({time.time() - t0:.0f} s)')
        return
    for sub in ('clips', 'cards', 'stills'):
        shutil.rmtree(os.path.join(work, sub), ignore_errors=True)
    site = mt.build_site(work)
    # the pictures the film shows as prints: kept in WORK/prints, and served with the game (site/prints)
    prints = os.path.join(work, 'prints')
    if a.reprint:
        shutil.rmtree(prints, ignore_errors=True)
    os.makedirs(prints, exist_ok=True)
    link = os.path.join(site, 'prints')
    if os.path.islink(link) or os.path.exists(link):
        os.remove(link)
    os.symlink(prints, link)
    srv, port = mt.serve(site, a.port)
    env = {**os.environ, 'TRAILER_PROGRESS': '1'} if a.progress else None   # (--progress: render.mjs then reports how far the drawing has got)
    plan_json.update({'port': port, 'site': site})
    json.dump(plan_json, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
    try:
        print('\nthe pictures it shows as prints')
        mt.node('photo-prints.mjs', work)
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
