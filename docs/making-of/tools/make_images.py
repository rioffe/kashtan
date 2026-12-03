#!/usr/bin/env python3
"""Make the pictures in ../MAKING-OF.md: every one a frame from the game at 1920x1080.

    python3 make_images.py                    # all three steps (about 15 minutes)
    python3 make_images.py --step compose     # only put the pictures together from what is already in work/
    python3 make_images.py --step stills --films room,cat

Three steps, each reading what the one before left in work/:
  stills   each film's --stills (first, middle and last frame of every shot, drawn 3840x2160 on a virtual clock), from the
           game as it is in ../../../index.html; the films' own camera work, nothing new
  pairs    node snap.mjs pairs.json: the then-and-now pairs, the same camera at an old commit and at 7c2fb60
  compose  pick the frames, scale them to 1920x1080, tile the two composites, write ../images/NN-name.jpg

The article's pictures were made from 7c2fb60. The stills come from the working tree, so check that commit out to make
them again as they were; the pairs pin their commits in pairs.json. Needs what the trailer needs (see trailer/README.md),
plus Pillow for the compose step.
"""
import argparse, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
TRAILER = os.path.normpath(os.path.join(HERE, '..', '..', '..', 'trailer'))
IMAGES = os.path.normpath(os.path.join(HERE, '..', 'images'))
WORK = os.path.join(HERE, 'work')

# each film's stills: the script that makes it and its arguments (the trailer at 104 s, so all 25 of its shots are in)
FILMS = {
    'trailer':   ['make_trailer.py', '--duration', '104'],
    'room':      ['make_room.py'],
    'cat':       ['make_cat.py'],
    'church':    ['make_landmarks.py', '--film', 'church'],
    'synagogue': ['make_landmarks.py', '--film', 'synagogue'],
    'bike':      ['make_bike.py'],
    'arch':      ['make_arch.py'],
    'chestnut':  ['make_yard.py', '--film', 'chestnut'],
    'gardens':   ['make_yard.py', '--film', 'gardens'],
    'rowan':     ['make_yard.py', '--film', 'rowan'],
    'seasons':   ['make_seasons.py'],
}

# the article's pictures: ('film', 'shot', frame a/b/c) for a still, or ('pair', name) for one of pairs.json's
SINGLE = {
    '01-chestnut-in-may':          ('chestnut', '04-k-candles', 'b'),
    '02-day1-yard':                ('pair', 'yard-day1'),
    '03-today-yard':               ('pair', 'yard-today'),
    '04-the-lane':                 ('trailer', '00-gate', 'c'),
    '05-roasting-chestnuts':       ('trailer', '13-fire', 'b'),
    '06-conkers':                  ('trailer', '12-conkers', 'c'),
    '07-candles-nov12':            ('pair', 'candles-nov12'),
    '08-candles-today':            ('pair', 'candles-today'),
    '09-gladioli':                 ('gardens', '11-gd-glad', 'b'),
    '10-autumn':                   ('trailer', '10-autumn', 'c'),
    '11-rain':                     ('trailer', '04-rain', 'b'),
    '12-my-room':                  ('room', '00-r-door', 'a'),
    '13-the-desk':                 ('trailer', '17-room', 'b'),
    '14-world-map-1984':           ('room', '07-r-map', 'b'),
    '15-dads-chess-set':           ('trailer', '18-chess', 'b'),
    '16-window-day1':              ('pair', 'window-day1'),
    '17-window-today':             ('pair', 'window-today'),
    '18-cat-nov11':                ('pair', 'cat-nov11'),
    '19-cat-today':                ('pair', 'cat-today'),
    '20-cat-in-the-chestnut':      ('trailer', '07-cat', 'b'),
    '21-orlyonok':                 ('bike', '00-b-door', 'b'),
    '22-orlyonok-in-town':         ('bike', '10-b-sunset', 'b'),
    '23-stabu-nov17':              ('pair', 'stabu-nov17'),
    '24-stabu-today':              ('pair', 'stabu-today'),
    '25-corner-tower':             ('arch', '10-a-towers', 'b'),
    '26-windows-lit-by-the-hour':  ('arch', '12-a-roof', 'b'),
    '27-st-gertrudes':             ('church', '00-g-dawn', 'a'),
    '28-lamps-from-above':         ('church', '10-g-rise', 'b'),
    '29-great-choral-synagogue':   ('trailer', '22-synagogue', 'b'),
    '30-ground-layers-from-above': ('church', '07-g-plan', 'b'),
    '33-snowy-night':              ('trailer', '15-snownight', 'b'),
}
# the composites: (columns, rows, [(film, shot), ...] at their middle frames)
GRIDS = {
    '31-four-seasons': (2, 2, [('seasons', '00-f-sp-tree'), ('seasons', '05-f-su-tree'), ('seasons', '09-f-au-tree'), ('seasons', '14-f-wi-tree')]),
    '32-the-films': (4, 4, [('trailer', '00-gate'), ('cat', '01-c-spring'), ('bike', '02-b-candles'), ('arch', '02-a-ecl'),
                            ('church', '02-g-snowtop'), ('synagogue', '05-s-orbit'), ('gardens', '03-gd-bulbs'), ('chestnut', '01-k-ink'),
                            ('rowan', '04-rw-scarlet'), ('room', '03-r-note'), ('seasons', '16-f-wi-crown'), ('bike', '15-b-dusk'),
                            ('church', '04-g-spire'), ('gardens', '13-gd-apples'), ('rowan', '08-rw-snow'), ('chestnut', '12-k-fire')]),
}
QUALITY = 86


def stills(films):
    for f in films:
        log = os.path.join(WORK, 'stills', f + '.log')
        os.makedirs(os.path.dirname(log), exist_ok=True)
        cmd = [sys.executable] + FILMS[f] + ['--size', '1920x1080', '--stills', '--silent', '--work', os.path.join(WORK, 'stills', f)]
        print(f'stills: {f} ...', flush=True)
        with open(log, 'w') as out:
            if subprocess.call(cmd, cwd=TRAILER, stdout=out, stderr=subprocess.STDOUT):
                sys.exit(f'{f} failed: see {log}')


def pairs():
    print('pairs ...', flush=True)
    if subprocess.call(['node', os.path.join(HERE, 'snap.mjs'), os.path.join(HERE, 'pairs.json'), '--work', os.path.join(WORK, 'snap')]):
        sys.exit('snap.mjs failed')


def compose(images):
    from PIL import Image
    still = lambda film, shot, k='b': os.path.join(WORK, 'stills', film, 'stills', f'{shot}-{k}.jpg')
    pair = lambda name: os.path.join(WORK, 'snap', 'out', name + '.png')
    os.makedirs(images, exist_ok=True)

    def save(img, name):
        img = img.convert('RGB')
        if img.size != (1920, 1080): img = img.resize((1920, 1080), Image.LANCZOS)
        img.save(os.path.join(images, name + '.jpg'), quality=QUALITY, optimize=True, progressive=True)

    for name, src in SINGLE.items():
        save(Image.open(pair(src[1]) if src[0] == 'pair' else still(*src)), name)
    for name, (cols, rows, shots) in GRIDS.items():
        w, h = 1920 // cols, 1080 // rows
        sheet = Image.new('RGB', (1920, 1080))
        for i, (film, shot) in enumerate(shots):
            sheet.paste(Image.open(still(film, shot)).resize((w, h), Image.LANCZOS), ((i % cols) * w, (i // cols) * h))
        save(sheet, name)
    print(f'{len(SINGLE) + len(GRIDS)} pictures in {images}')


def main():
    ap = argparse.ArgumentParser(description="Make the pictures for the making-of article.")
    ap.add_argument('--step', choices=['all', 'stills', 'pairs', 'compose'], default='all')
    ap.add_argument('--films', help='comma-separated, for the stills step (default: all of ' + ', '.join(FILMS) + ')')
    ap.add_argument('--images', default=IMAGES, help="where the compose step writes the pictures (default: the article's images/)")
    a = ap.parse_args()
    films = a.films.split(',') if a.films else list(FILMS)
    for f in films:
        if f not in FILMS: sys.exit(f'no film {f!r}: one of {", ".join(FILMS)}')
    if a.step in ('all', 'stills'): stills(films)
    if a.step in ('all', 'pairs'): pairs()
    if a.step in ('all', 'compose'): compose(os.path.abspath(a.images))


if __name__ == '__main__':
    main()
