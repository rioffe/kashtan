#!/usr/bin/env python3
"""The music of "Carnival in Kashtan" (make_carnival.py): the score in carnival-script.md (its ABC, the lead line and the chords, bar for
bar with the film, a bar a second), arranged for the band the script names and played by FluidSynth through the MuseScore General
SoundFont, every part a General MIDI patch: clarinet, accordion, tuba, trumpet (muted, then open), trombone, flute, bassoon, pizzicato
strings, xylophone, glockenspiel, celesta, strings, cellos, horns, harp, the drum kit (bass drum, snare, cymbals, sleigh bells, the
woodblock, the triangle), timpani, a music box, the slide whistle (a whistle bent two octaves), the popper, and through the windows the
television's chimes (tubular bells), the cheers (a crowd and a choir) and the glasses (tinkle bells).

    python3 carnival_music.py OUT.wav [--work DIR] [--soundfont SF]

Four MIDI files, each played by FluidSynth: the band, the effects, the snow crunching under the snowmen's landings (the brush kit), and
what is heard through the double windows (played the same way, then muffled: a low-pass, quieter). Mixed, compressed a little, the peak at -1 dBFS.
"""
import argparse, os, random, re, shutil, subprocess, sys
from fractions import Fraction as Fr

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import smf

TOTAL = 114.0     # 112 bars and the last chord's two seconds
# every moment a snowman comes down onto the snow, and how many land together (time:count): from the dance in carnival-shots.js (manP, a
# snowman's height back to nought), all on the beat; made again by sampling manP for each of the sixteen if the dance changes
LANDINGS = [(float(t), int(n)) for t, n in (w.split(':') for w in '''
    8:3 8.5:8 9:11 9.5:8 10:11 10.5:8 11:11 11.5:8 12:16 12.5:8 13:16 13.5:8 14:16 14.5:8 15:16 15.5:8 16:16 16.5:8 17:16 17.5:8 18:16
    18.5:8 19:16 19.5:8 20:8 20.5:8 21:16 21.5:8 22:16 22.5:8 23:16 23.5:8 24:16 24.5:8 25:16 25.5:8 26:16 26.5:8 27:16 27.5:8 28:14
    29.717:2 31.717:2 33.717:2 35.717:2 36.021:7 37.75:1 39.621:8 68.333:16 68.667:16 69:16 69.333:16 69.667:16 70:16 70.333:16 70.667:16
    71:16 71.333:16 71.667:16 72:16 72.333:16 72.667:16 73:16 73.333:16 73.667:16 74:16 74.333:16 74.667:16 75:16 75.333:16 75.667:16 76:16
    76.333:16 76.667:16 77:16 77.333:16 77.667:16 78:16 78.333:16 78.667:16 79:16 79.333:16 84.333:16 85:16 85.333:16 86:16 86.333:16 87:16
    87.333:16 88:16 88.333:16 89:16 89.333:16 90:16 90.333:16 91:16 91.333:16 92:16 92.333:16 93:16 93.333:16 94:16 94.333:16 95:16
    95.333:16 96:16 96.5:8 96.75:8 97:8 97.25:8 97.5:8 97.75:8 98:8 98.25:8 98.5:8 98.75:8 99:8 99.25:8 99.5:8 99.75:8 100:8 100.25:8
    100.5:8 100.75:8 101:8 101.25:8 101.5:8 101.75:8 102:8 102.25:8 102.5:8 102.75:8 103:8 103.25:8 103.5:8 103.75:8 104:8
'''.split())]

# ---------------------------------------------------------------- the score, read from the script
def score_abc():
    src = open(os.path.join(HERE, 'carnival-script.md'), encoding='utf-8').read()
    return src.split('```abc', 1)[1].split('```', 1)[0]

NAT = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
KEYS = {'F': {'B': -1}, 'Bb': {'B': -1, 'E': -1}, 'C': {}}

def parse(abc):
    """bars: [{'t': start s, 'notes': [(t, dur, [midi...])], 'chords': [(t, name)]}], the bar's time from its own meter and tempo"""
    body = abc.split('\nK:', 1)[1].split('\n', 1)[1]
    body = '\n'.join(l for l in body.splitlines() if not l.strip().startswith('%'))
    unit, q, key, bars, t0 = Fr(1, 8), 120, KEYS['F'], [], Fr(0)
    for raw in re.split(r'\|\]?', body):
        s = raw.strip()
        for f, v in re.findall(r'\[([MQK]):([^\]]*)\]', s):
            if f == 'Q': q = int(v.split('=')[1])
            if f == 'K': key = KEYS[v.strip()]
        s = re.sub(r'\[[MQK]:[^\]]*\]', '', s).strip()
        if not s:
            continue
        sec = Fr(60, q) * 2 * unit * 4 / 4   # (an eighth: half a crotchet)
        sec = Fr(60, q) / 2                   # seconds an eighth
        toks = re.findall(r'"[^"]*"|\(3|\[[^\]]*\][0-9/]*|[_^=]*[A-Ga-gz][,\']*[0-9]*/*[0-9]*|>', s)
        acc, items, trip, pending = {}, [], 0, None
        for tk in toks:
            if tk.startswith('"'): pending = tk.strip('"'); continue
            if tk == '(3': trip = 3; continue
            if tk == '>': items.append('>'); continue
            def pitch(n):
                m = re.match(r'([_^=]*)([A-Ga-g])([,\']*)', n); a, l, o = m.groups(); L = l.upper()
                base = 60 + NAT[L] + (12 if l.islower() else 0) + 12 * o.count("'") - 12 * o.count(',')
                if a: acc[(L, base // 12)] = {'^': 1, '_': -1, '=': 0}[a[0]] * len(a)
                return base + acc.get((L, base // 12), key.get(L, 0))
            if tk.startswith('['):
                inner, tail = tk[1:].split(']')
                ps = [pitch(n) for n in re.findall(r'[_^=]*[A-Ga-g][,\']*', inner)]
                ln = re.findall(r'[A-Ga-g][,\']*([0-9]*)', inner)[0] or tail or '1'
            else:
                m = re.match(r'([_^=]*[A-Ga-gz][,\']*)([0-9]*/*[0-9]*)$', tk); ps = [] if m.group(1) == 'z' else [pitch(m.group(1))]; ln = m.group(2) or '1'
            mm = re.match(r'([0-9]*)(/*)([0-9]*)', ln); num = int(mm.group(1) or 1); den = (int(mm.group(3)) if mm.group(3) else 2 ** len(mm.group(2))) if mm.group(2) else 1
            L = Fr(num, den)
            if trip: L *= Fr(2, 3); trip -= 1
            items.append([L, ps, pending]); pending = None
        out, k = [], 0
        while k < len(items):
            if k + 2 < len(items) and items[k + 1] == '>':
                a, b = items[k], items[k + 2]; out += [[a[0] * Fr(3, 2), a[1], a[2]], [b[0] / 2, b[1], b[2]]]; k += 3
            else:
                out.append(items[k]); k += 1
        bar, t = {'t': float(t0), 'notes': [], 'chords': []}, Fr(0)
        for L, ps, ch in out:
            if ch: bar['chords'].append((float(t0 + t * sec), ch))
            if ps: bar['notes'].append((float(t0 + t * sec), float(L * sec), ps))
            t += L
        t0 += t * sec; bars.append(bar)
    return bars

CH = {'C': [0, 4, 7], 'F': [5, 9, 0], 'C7': [0, 4, 7, 10], 'Bb': [10, 2, 5], 'Gm': [7, 10, 2], 'Dm': [2, 5, 9], 'A7': [9, 1, 4, 7], 'F7': [5, 9, 0, 3],
      'Eb': [3, 7, 10], 'Cm': [0, 3, 7]}
SCALE = {'F': [5, 7, 9, 10, 0, 2, 4], 'Bb': [10, 0, 2, 3, 5, 7, 9]}

def chord_at(bars, t):
    last = 'C'
    for b in bars:
        for ct, c in b['chords']:
            if ct <= t + 1e-6: last = c
    return last

def near(pc, lo, hi):
    """the pitch of class pc in [lo, hi)"""
    for m in range(lo, hi):
        if m % 12 == pc % 12: return m
    return lo

def voicing(c, lo=55, hi=69):
    return sorted(near(pc, lo, lo + 12) for pc in CH[c][:3]) if True else []

def third_below(m, key='F'):
    sc = SCALE[key]; pcs = sorted(sc)
    for d in range(1, 5):
        if (m - d) % 12 in sc:
            m1 = m - d; break
    for d in range(1, 5):
        if (m1 - d) % 12 in sc:
            return m1 - d
    return m - 3

# ---------------------------------------------------------------- the arrangement
def arrange(bars):
    E, B = [], {}   # notes; pitch bends {part: [(t, value -8192..8191)]}
    def n(part, t, d, m, v): E.append({'p': part, 't': t, 'd': d, 'm': int(m), 'v': int(max(1, min(127, v)))})
    def bend(part, t0, t1, a, b, steps=24):
        for i in range(steps + 1):
            B.setdefault(part, []).append((t0 + (t1 - t0) * i / steps, round(a + (b - a) * i / steps)))
    lead = lambda b: bars[b - 1]['notes']          # (bar numbers from 1, as in the script)
    chordof = lambda t: chord_at(bars, t)
    D = lambda t, k, v, d=0.12: n('drums', t, d, k, v)
    def hit(t, c, v=110, d=0.4, crash=True, low=True):   # the whole band on one chord
        vc = voicing(c)
        for m in vc: n('acc', t, d, m + 12, v - 10); n('vln', t, d, m + 12, v - 15)
        n('tuba', t, d, near(CH[c][0], 29, 41), v); n('vc', t, d, near(CH[c][0], 41, 53), v - 15)
        n('hn', t, d, vc[1], v - 20); n('hn', t, d, vc[2], v - 20); n('clar', t, d, vc[2] + 12, v - 15); n('tpt', t, d, vc[0] + 12, v - 20)
        n('glock', t, 0.6, vc[2] + 24, v - 30)
        if low: D(t, 36, v)
        if crash: D(t, 49, v - 5, 1.5)

    # ---- 0. Midnight: the chimes through the windows; the cheer; the clink; the window, the popper and the band's chord; the music box
    for t in (0.0, 1.0, 2.0):
        n('bells', t, 2.8, 48, 105); n('bells', t, 2.8, 60, 80)
    n('crowd', 3.0, 1.4, 60, 95)
    for m in (53, 57, 60, 65): n('choir', 3.02, 0.95, m, 85)
    for t, m, v in ((3.5, 100, 70), (3.53, 103, 60), (3.62, 98, 55), (3.66, 105, 45)): n('clink', t, 0.4, m, v)
    n('fxdrums', 3.93, 0.1, 74, 80); n('fxdrums', 3.98, 0.1, 73, 70)   # (the paper strips that seal the window, torn)
    n('fxdrums', 4.0, 0.2, 41, 115); n('fxdrums', 4.0, 0.15, 39, 100); n('pop', 4.02, 0.4, 60, 85)
    hit(4.0, 'F', 112, 0.5)
    for t, d, m in ((5.0, 0.5, 84), (5.5, 0.25, 81), (5.75, 0.25, 82), (6.0, 0.5, 84), (6.5, 0.25, 81), (6.75, 0.25, 82), (7.0, 0.9, 84)):
        n('box', t, d + 0.4, m, 95); n('cel', t, d, m, 62)
    for m in (53, 57, 60): n('vln', 5.0, 2.0, m, 38)
    for m in (52, 55, 58, 60): n('vln', 7.0, 1.0, m, 38)
    n('harp', 5.0, 1.5, 41, 50); n('harp', 5.08, 1.5, 48, 45); n('harp', 5.16, 1.5, 57, 45)

    # ---- I. The polka (bars 9-40): oom-pah under it all
    for b in range(9, 41):
        t0 = b - 1.0; c = chordof(t0 + 0.01)
        if b in (37, 38, 39, 40): continue
        root = near(CH[c][0], 29, 41); fifth = near(CH[c][2], 33, 45)
        n('tuba', t0, 0.32, root if b % 2 else fifth, 98); D(t0, 36, 82)
        n('tuba', t0 + 0.5, 0.25, fifth if b % 2 else root, 78)
        for k in (0.25, 0.75):
            for m in voicing(c): n('acc', t0 + k, 0.18, m, 74)
        if b >= 13:
            for k in (0.25, 0.75): D(t0 + k, 38, 38); D(t0 + k, 83, 52)
            for k in (0.0, 0.5): D(t0 + k, 83, 40)
    # the tune: the clarinet (the pickup in bar 12; bars 13-36); the trumpet a third under it in bars 21-28; the trombone's line
    for b in range(12, 37):
        for t, d, ps in lead(b):
            for m in ps:
                n('clar', t, d * 0.92, m, 92 if b < 21 else 100 if b < 29 else 94)
                if 21 <= b <= 28: n('tpt', t, d * 0.9, third_below(m), 78)
    for b in range(21, 29):
        c = chordof(b - 1.0 + 0.01); n('tbn', b - 1.0, 0.9, near(CH[c][0], 46, 58), 76)
    for b in range(29, 37):
        c = chordof(b - 1.0 + 0.01); r = near(CH[c][0], 41, 53)
        if b % 2:   # (a slide up an octave with each pair's spin: bars 29, 31, 33, 35)
            n('tbn', b - 1.0, 1.08, r, 92); bend('tbn', b - 1.0 + 0.05, b - 1.0 + 0.95, 0, 8191); bend('tbn', b - 1.0 + 1.1, b - 1.0 + 1.12, 8191, 0, 1)
        else:
            n('tbn', b - 1.0, 0.4, r, 72)
    # bars 37-40: the chord without the little one; his lone tuba note, late; the triplet, a crouch; everyone, and the nose flies
    hit(36.0, 'C7', 108, 0.4)
    n('tuba', 37.75, 0.3, 36, 100)
    for t, d, ps in lead(39):
        for m in ps: n('clar', t, d * 0.9, m, 96); n('xylo', t, d * 0.9, m + 12, 80)
    for t in (38.0, 38.167, 38.333): D(t, 38, 70)
    n('tuba', 38.5, 0.4, 43, 85); D(38.5, 36, 70)
    hit(39.0, 'F', 112, 0.3)
    n('whistle', 39.5, 0.85, 72, 92); bend('whistle', 39.5, 40.3, -8192, 8191)

    # ---- II. The cats (bars 41-64)
    hit(40.0, 'Dm', 115, 0.22, crash=True); n('timp', 40.0, 0.8, 38, 110)
    n('tpt', 41.5, 0.375, 76, 100); bend('tpt', 41.62, 41.87, 0, -4096); n('tpt', 41.875, 0.32, 74, 92); bend('tpt', 41.88, 42.2, -4096, -8192); bend('tpt', 42.25, 42.26, -8192, 0, 1)
    walk = {'Dm': [50, 53, 57, 53], 'A7': [45, 49, 52, 49], 'Gm': [55, 58, 50, 58], 'C7': [48, 52, 55, 52], 'F': [53, 57, 48, 57]}
    for b in range(43, 53):
        t0 = b - 1.0; c = chordof(t0 + 0.01); W = walk.get(c, walk['Dm'])
        for k in range(4): n('pizz', t0 + k * 0.25, 0.2, W[k] - 12 if k % 2 == 0 else W[k], 88 if k == 0 else 72)
        if b >= 45:
            D(t0 + 0.25, 42, 34); D(t0 + 0.75, 42, 34)
    for b in range(45, 53):
        for t, d, ps in lead(b):
            for m in ps: n('flute', t, d * 0.85, m + 12, 88); n('bsn', t, d * 0.85, m - 12, 92)
    for t0 in (47.0, 51.0):   # (a leap from roof to roof: up and over)
        n('whistle', t0, 0.5, 79, 80); bend('whistle', t0, t0 + 0.22, -6000, 5000, 10); bend('whistle', t0 + 0.22, t0 + 0.46, 5000, -3000, 10); bend('whistle', t0 + 0.52, t0 + 0.53, 0, 0, 1)
    n('timp', 48.0, 1.0, 33, 118)   # (the ginger lands heavily)
    # the xylophone on the heads (bars 53-61); the high G the chestnut's (glockenspiel)
    for b in list(range(53, 56)) + list(range(57, 62)):
        for t, d, ps in lead(b):
            for m in ps: n('xylo', t, max(0.12, d * 0.8), m + 12, 120)
    n('glock', 55.0, 1.2, 91, 112)
    for b in range(53, 61):
        t0 = b - 1.0; c = chordof(t0 + 0.01)
        n('pizz', t0, 0.2, near(CH[c][0], 41, 53), 92); n('pizz', t0 + 0.5, 0.2, near(CH[c][2], 41, 53), 82)
        for m in voicing(c): n('pizz', t0 + 0.25, 0.15, m, 55); n('pizz', t0 + 0.75, 0.15, m, 55)
        D(t0, 36, 55); D(t0 + 0.5, 38, 30)
    for k in range(8): D(60.0 + k / 8, 38, 40 + 5 * k)
    for i, m in enumerate((77, 81, 84, 87)): n('harp', 61.0 + i * 0.125, 0.8, m, 92); n('glock', 61.0 + i * 0.125, 0.6, m + 12, 80)
    n('harp', 61.5, 1.0, 89, 95); n('glock', 61.5, 1.2, 89 + 12, 90)
    for t, d, ps in lead(63):
        for m in ps: n('cel', t, 0.2, m, 78); n('glock', t, 0.2, m + 12, 40)
    n('vln', 63.0, 1.05, 87, 55); n('cel', 63.0, 1.0, 87, 60)
    for m in (53, 57, 60, 63): n('vln', 63.0, 1.0, m, 40)

    # ---- III. The waltz (bars 65-96): a beat is a third of a second
    BT = 1 / 3
    for b in range(65, 96):
        t0 = b - 1.0; c = chordof(t0 + 0.01); r = near(CH[c][0], 41, 53) if CH[c][0] >= 5 else near(CH[c][0], 46, 58)
        n('pizz', t0, 0.25, r - 12 if r > 50 else r, 92 if b < 81 else 98)
        for k in (1, 2):
            for m in voicing(c, 53): n('pizz', t0 + k * BT, 0.2, m, 62 if b < 81 else 70)
        if b >= 81: n('vc', t0, 0.95, r - 12 if r > 50 else r, 88)
    for t0 in (64.0, 65.0, 66.0, 67.0):   # (each garland's leap: a run up the harp)
        c = chordof(t0 + 0.01)
        for i in range(9): n('harp', t0 + i * 0.045, 0.6, near(CH[c][i % len(CH[c])], 55 + 12 * (i // 3), 67 + 12 * (i // 3)), 70 + 3 * i)
    for b in range(69, 93):
        for t, d, ps in lead(b):
            for m in ps:
                n('vln', t, d * 0.95, m + (12 if b >= 85 else 0), 86 if b < 81 else 104)
                n('cel', t, d * 0.6, m + 12, 60 if b < 81 else 50)
                if b >= 81: n('hn', t, d * 0.95, m - 12, 98 if b < 85 else 108)
    for b in range(69, 77): D(b - 1.0, 81, 62)   # (a lantern lit a bar: the triangle)
    for k in range(12):   # (bars 77-80: a bauble on every beat; the carrot hung on the fourth: the woodblock)
        t = 76.0 + k * BT
        if k == 3: D(t, 76, 118); D(t + 0.02, 77, 80); continue
        c = chordof(t + 0.01); n('glock', t, 0.5, near(CH[c][k % len(CH[c])], 84, 96) + (12 if k % 3 == 2 else 0), 84)
    for t, m in ((79.0, 81), (79.333, 82), (79.667, 84)): n('harp', t, 0.6, m, 90)   # (ti, do, re: up the crown with the star)
    # the lights (bar 81): everyone, the horns in, a cymbal; a cheer from the house
    D(80.0, 49, 118, 2.0); D(80.0, 57, 100, 2.0); D(80.0, 36, 110)
    for i in range(16): n('harp', 80.0 + i * 0.03, 0.8, near(CH['Bb'][i % 3], 58 + 12 * (i // 6), 70 + 12 * (i // 6)), 70 + 2 * i)
    n('glock', 80.0, 1.5, 98, 100); n('crowd', 80.4, 1.6, 60, 70)
    for i in range(10): n('timp', 79.5 + i * 0.05, 0.1, 34, 50 + 6 * i)
    for b in range(81, 93):
        t0 = b - 1.0; c = chordof(t0 + 0.01); vc = voicing(c, 58)
        for m in vc: n('vln', t0, 0.95, m, 58)
        if b >= 85:
            D(t0, 81, 60)
            for i, m in enumerate(vc + [vc[0] + 12]): n('harp', t0 + BT + i * 0.06, 0.5, m + 12, 66)
    D(88.0, 49, 96, 1.6)
    for b in range(93, 96):
        for t, d, ps in lead(b):
            for m in ps: n('vln', t, d * 0.95, m, 88 - 6 * (b - 93)); n('cel', t, d * 0.6, m + 12, 55)
    for m in (48, 52, 55, 58): n('vln', 94.0, 1.0, m + 12, 55)
    n('vc', 94.0, 1.0, 36, 70)
    for i in range(24): D(95.0 + i / 24, 38, 30 + 3 * i, 0.04)   # (the snare roll into the galop)
    for i in range(12): n('timp', 95.0 + i / 12, 0.1, 36, 40 + 5 * i)

    # ---- IV. The galop (bars 97-104)
    for b in range(97, 105):
        t0 = b - 1.0; c = chordof(t0 + 0.01); ch = CH[c]
        arp = [near(ch[0], 29, 41), near(ch[1], 33, 45), near(ch[2], 33, 45), near(ch[1], 33, 45)]
        for k in range(4): n('tuba', t0 + k * 0.25, 0.2, arp[k], 100 if k % 2 == 0 else 86)
        for k in (0.25, 0.75):
            for m in voicing(c): n('acc', t0 + k, 0.16, m, 88)
        for k in range(8): D(t0 + k * 0.125, 38, 72 if k % 4 == 0 else 50, 0.05)
        for k in range(4): D(t0 + k * 0.25, 83, 72)
        D(t0, 36, 100); D(t0 + 0.5, 36, 88)
        for m in voicing(c, 60): n('hn', t0, 0.45, m, 82); n('vln', t0, 0.95, m + 12, 70)
    D(96.0, 49, 112, 1.6); D(100.0, 49, 100, 1.4)
    for b in range(97, 105):
        for t, d, ps in lead(b):
            for m in ps: n('tpt', t, d * 0.9, m, 112); n('clar', t, d * 0.9, m + 12, 88); n('xylo', t, d * 0.7, m + 24, 70)

    # ---- Coda. The band stops dead (bar 105); a bar of silence; the carrot falls (the whistle down); tock; the call, slowly; the bauble
    hit(104.0, 'F', 118, 0.22)
    n('whistle', 105.75, 1.3, 84, 88); bend('whistle', 105.75, 107.0, 8191, -8192, 30); bend('whistle', 107.1, 107.11, 0, 0, 1)
    n('fxdrums', 107.0, 0.2, 76, 122); n('fxdrums', 107.01, 0.2, 77, 95)
    for t, d, m in ((108.0, 1.0, 84), (109.0, 0.5, 81), (109.5, 0.5, 82), (110.0, 1.0, 84)):
        n('cel', t, d, m, 85); n('glock', t, d + 0.5, m, 70); n('vln', t, d * 0.98, m - 12, 60)
    for m in (53, 57, 60): n('vln', 108.0, 3.0, m, 42)
    n('vc', 108.0, 3.0, 41, 55)
    for m in (77, 81, 84, 89): n('cel', 111.0, 3.0, m, 88); n('glock', 111.0, 2.5, m, 64)
    for m in (53, 57, 60, 65): n('vln', 111.0, 3.0, m, 66)
    n('vc', 111.0, 3.0, 29, 70); n('vc', 111.0, 3.0, 41, 62); n('hn', 111.0, 3.0, 65, 55); n('hn', 111.0, 3.0, 69, 50)
    for i, m in enumerate((41, 48, 53, 57, 60, 65, 69, 72, 77)): n('harp', 111.0 + i * 0.07, 2.5, m, 60 + 3 * i)
    n('glock', 111.5, 1.5, 96, 92)
    # the snow crunching under the snowmen's landings: the brush kit, a slap when many come down together, a tap for a few
    for t, k in LANDINGS:
        n('snow', t, 0.1, 39 if k >= 8 else 38, (36 + 3 * k) * (0.68 if 64 <= t < 96 else 1))   # (softer under the waltz)
    return E, B

# ---------------------------------------------------------------- MIDI, FluidSynth, the mix
# part: (file, channel, program, volume, pan, bend range in semitones)
PARTS = {'clar': ('band', 0, 71, 112, 50, 2), 'acc': ('band', 1, 21, 92, 38, 2), 'tuba': ('band', 2, 58, 118, 64, 2), 'tpt': ('band', 3, 59, 104, 84, 2),
         'tbn': ('band', 4, 57, 100, 92, 12), 'flute': ('band', 5, 73, 100, 46, 2), 'bsn': ('band', 6, 70, 104, 76, 2), 'pizz': ('band', 7, 45, 112, 56, 2),
         'xylo': ('band', 8, 13, 127, 72, 2), 'drums': ('band', 9, 0, 100, 64, 2), 'glock': ('band', 10, 9, 96, 86, 2), 'cel': ('band', 11, 8, 100, 42, 2),
         'vln': ('band', 12, 48, 104, 36, 2), 'vc': ('band', 13, 42, 100, 88, 2), 'hn': ('band', 14, 60, 100, 74, 2), 'harp': ('band', 15, 46, 104, 30, 2),
         'whistle': ('fx', 0, 78, 100, 64, 12), 'timp': ('fx', 1, 47, 112, 64, 2), 'box': ('fx', 2, 10, 104, 58, 2), 'pop': ('fx', 3, 127, 80, 64, 2),
         'fxdrums': ('fx', 9, 0, 110, 64, 2), 'snow': ('snow', 9, 40, 100, 64, 2),
         'bells': ('muffled', 0, 14, 110, 64, 2), 'crowd': ('muffled', 1, 126, 110, 64, 2), 'choir': ('muffled', 2, 52, 100, 64, 2), 'clink': ('muffled', 3, 112, 90, 70, 2)}
PROG_AT = {'tpt': [(95.8, 56)]}   # (the trumpet unmuted for the galop)

def write_midi(E, B, which, path):
    rng, tk = random.Random(1985), lambda s: max(0, round(s * 1920))
    tracks = [[(0, 'meta', (0x51, (500000).to_bytes(3, 'big'))), (0, 'meta', (0x58, bytes([2, 2, 24, 8])))]]
    for part, (f, ch, prog, vol, pan, br) in PARTS.items():
        if f != which: continue
        ev = [(0, 0xc0 | ch, bytes([prog])), (0, 0xb0 | ch, bytes([7, vol])), (0, 0xb0 | ch, bytes([10, pan])), (0, 0xb0 | ch, bytes([91, 70])), (0, 0xb0 | ch, bytes([93, 0])),
              (0, 0xb0 | ch, bytes([101, 0])), (0, 0xb0 | ch, bytes([100, 0])), (0, 0xb0 | ch, bytes([6, br])), (0, 0xb0 | ch, bytes([38, 0])),
              (0, 0xb0 | ch, bytes([101, 127])), (0, 0xb0 | ch, bytes([100, 127]))]
        for t, p in PROG_AT.get(part, []): ev.append((tk(t), 0xc0 | ch, bytes([p])))
        for t, v in B.get(part, []):
            u = max(0, min(16383, v + 8192)); ev.append((tk(t), 0xe0 | ch, bytes([u & 0x7f, u >> 7])))
        k = 0
        for e in E:
            if e['p'] != part: continue
            t = e['t'] + ((rng.random() - 0.5) * 0.006 if part != 'drums' else 0)
            v = max(1, min(127, round(e['v'] * (0.95 + 0.1 * rng.random()))))
            ev += [(tk(t), 0x90 | ch, bytes([e['m'], v])), (tk(t + e['d']), 0x80 | ch, bytes([e['m'], 0]))]; k += 1
        if k:
            order = lambda e: (e[0], 0 if e[1] == 'meta' else 0 if (e[1] & 0xf0) in (0xc0, 0xb0) else 1 if (e[1] & 0xf0) == 0x80 else 2 if (e[1] & 0xf0) == 0xe0 else 3)
            tracks.append(sorted(ev, key=order))   # (at the same tick: setup, then ends, bends, then starts)
    tracks[0].append((tk(TOTAL + 1.5), 'meta', (0x2f, b'')))
    smf.write({'fmt': 1, 'div': 960, 'tracks': tracks}, path)

def play(sf, mid, wav):
    exe = shutil.which('fluidsynth') or sys.exit('no fluidsynth on the PATH: brew install fluid-synth')
    subprocess.run([exe, '-ni', '-q', '-F', wav, '-r', '48000', '-g', '0.5', '-o', 'synth.polyphony=768', '-o', 'synth.reverb.active=1',
                    '-o', 'synth.reverb.room-size=0.6', '-o', 'synth.reverb.damp=0.4', '-o', 'synth.reverb.width=0.9', '-o', 'synth.reverb.level=0.5',
                    '-o', 'synth.chorus.active=0', sf, mid], check=True)

def make(out, work, sf):
    os.makedirs(work, exist_ok=True)
    bars = parse(score_abc())
    assert len(bars) == 112 and abs(bars[-1]['t'] - 111) < 1e-9, (len(bars), bars[-1]['t'])
    E, B = arrange(bars)
    wavs = {}
    for which in ('band', 'fx', 'muffled', 'snow'):
        mid, wav = os.path.join(work, f'music-{which}.mid'), os.path.join(work, f'music-{which}.wav')
        write_midi(E, B, which, mid); play(sf, mid, wav); wavs[which] = wav
    mix = os.path.join(work, 'music-mix.wav')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wavs['band'], '-i', wavs['fx'], '-i', wavs['muffled'], '-i', wavs['snow'], '-filter_complex',
                    '[2:a]highpass=f=160,lowpass=f=1300,volume=0.75,aecho=0.6:0.4:35:0.25[m];[0:a]volume=1.0[b];[1:a]volume=0.9[f];[3:a]highpass=f=250,volume=0.8[s];'
                    '[b][f][m][s]amix=inputs=4:duration=longest:normalize=0,acompressor=threshold=0.05:ratio=2.2:attack=15:release=350',
                    '-t', f'{TOTAL + 0.5:.3f}', mix], check=True)
    vd = subprocess.run(['ffmpeg', '-hide_banner', '-i', mix, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    peak = float(vd.split('max_volume:')[1].split('dB')[0])
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', mix, '-af', f'volume={-1 - peak:.2f}dB', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', out], check=True)
    print(f'  {len(E)} notes in {len(bars)} bars through FluidSynth, {TOTAL:.0f} s; peak {peak:.1f} dBFS before normalizing -> {out}')

if __name__ == '__main__':
    ap = argparse.ArgumentParser(description='The music of Carnival in Kashtan, through FluidSynth.')
    ap.add_argument('out'); ap.add_argument('--work', default=os.path.join(HERE, 'work', 'carnival'))
    ap.add_argument('--soundfont', default=os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3'))
    a = ap.parse_args(); make(os.path.abspath(a.out), os.path.abspath(a.work), a.soundfont)
