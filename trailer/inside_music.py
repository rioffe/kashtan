#!/usr/bin/env python3
"""The music of "Inside the Great Choral Synagogue" (make_inside.py): an anthem in D major, original, 80 a minute, four beats to the bar
(a bar 3 s), 39 bars and the last chord's three seconds, 2:00. Written here note by note and played by FluidSynth through the MuseScore
General SoundFont, every part a General MIDI patch: a solo violin, the strings (violins, cellos, basses), a harp, a choir (aahs), clarinet,
flute, horns, trombones, timpani, a celesta, a glockenspiel, a reversed cymbal into the climax and a suspended one on it.

    python3 inside_music.py OUT.wav [--work DIR] [--soundfont SF]

The film's bars, and what plays under them:
    0-3    down the front, and the doors open (bar 2). The cellos' D, the harp; the clarinet's call, its B flat and C sharp a step and a half apart (the synagogue's own
           mode, D E♭ F♯ in the landmarks' film, here D's lowered sixth), turned to B natural and up into the light; the strings swell
    4-11   into the hall: the tune, on the solo violin over the harp. D, B minor, G and E minor, a suspension on A; D again, F sharp's
           seventh to B minor, up to its height (G) and home
    12-19  the tune again, the choir singing it, the violin's descant over it, the clarinet in the middle, the basses in
    20     the chandelier: the celesta and the harp glittering on D, turning by F sharp's seventh to B minor
    21-26  the middle: the head of the tune in B minor, up through G, E minor and C (D's flattened seventh: a mode the old prayers knew), the
           horns answering; up onto A, the timpani rolling, the cymbal drawn in reverse
    27-34  the tune, everyone: the violins and flute an octave up, the choir, the horns, the trombones, the timpani on the strong bars
    35-38  night: the tune's head two octaves up on the violin alone, the choir's Amen (G, then G minor, over D), the harp; the chord held
"""
import argparse, os, random, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import smf

BPM = 80
BAR = 4 * 60 / BPM          # 3 s
BT = BAR / 4                # a beat, 0.75 s
BARS = 39
TOTAL = BARS * BAR + 3.0    # 120 s: the last chord rings three seconds under the end card

NAT = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def N(s):
    """'F#4', 'Bb3', 'C5' -> MIDI (C4 = 60)"""
    l, rest = s[0], s[1:]; acc = 0
    while rest and rest[0] in '#b':
        acc += 1 if rest[0] == '#' else -1; rest = rest[1:]
    return 12 * (int(rest) + 1) + NAT[l] + acc

def at(bar, beat=0.0):
    return bar * BAR + beat * BT

# ---------------------------------------------------------------- the harmony: (bar, beat, chord's pitch classes from its root, bass)
CH = {'D': 'D F# A', 'Bm': 'B D F#', 'G': 'G B D', 'Em': 'E G B', 'Em7': 'E G B D', 'Asus4': 'A D E', 'A': 'A C# E', 'A7': 'A C# E G',
      'F#7': 'F# A# C# E', 'Gm': 'G Bb D', 'C': 'C E G', 'F#m': 'F# A C#', 'D7': 'D F# A C', 'G/D': 'G B D', 'Gm6': 'G Bb D E'}
PC = {k: [NAT[x[0]] + (1 if '#' in x else -1 if x.endswith('b') and len(x) > 1 else 0) for x in v.split()] for k, v in CH.items()}
TUNE_HARM = [(0, 0, 'D', 'D2'), (1, 0, 'Bm', 'B1'), (1, 2, 'Bm', 'A1'), (2, 0, 'G', 'G1'), (2, 2, 'Em7', 'E2'), (3, 0, 'Asus4', 'A1'), (3, 2, 'A7', 'A1'),
             (4, 0, 'D', 'D2'), (5, 0, 'F#7', 'F#1'), (5, 2, 'Bm', 'B1'), (6, 0, 'G', 'G1'), (6, 2, 'A7', 'A1'), (7, 0, 'D', 'D2')]
HARM = [(0, 0, 'D', 'D2'), (1, 0, 'D', 'D2'), (1, 2, 'Gm', 'D2'), (2, 0, 'D', 'D2'), (2, 2, 'G', 'G1'), (2, 3, 'A', 'A1'), (3, 0, 'Bm', 'B1'),
        (3, 2, 'Asus4', 'A1'), (3, 3, 'A7', 'A1')]
for b0 in (4, 12, 27):
    HARM += [(b0 + b, bt, c, bs) for b, bt, c, bs in TUNE_HARM]
HARM += [(20, 0, 'D', 'D2'), (20, 2, 'F#7', 'F#1'),
         (21, 0, 'Bm', 'B1'), (22, 0, 'G', 'G1'), (22, 2, 'D', 'F#1'), (23, 0, 'Em', 'E1'), (24, 0, 'C', 'C2'), (24, 2, 'G', 'B1'),
         (25, 0, 'Em7', 'E1'), (25, 2, 'A7', 'C#2'), (26, 0, 'A7', 'A1'),
         (35, 0, 'D', 'D2'), (36, 0, 'G/D', 'D2'), (36, 2, 'D', 'D2'), (37, 0, 'Gm6', 'D2'), (37, 2, 'D', 'D2'), (38, 0, 'D', 'D2')]
HARM.sort(key=lambda h: at(h[0], h[1]))
SEGS = [(at(b, bt), at(*HARM[i + 1][:2]) if i + 1 < len(HARM) else TOTAL, c, N(bs)) for i, (b, bt, c, bs) in enumerate(HARM)]

def chord_at(t):
    for a, b, c, bs in SEGS:
        if a <= t + 1e-6 < b:
            return c, bs
    return SEGS[-1][2], SEGS[-1][3]

def voicing(c, lo, hi, n=4):
    """the chord's notes from lo up, as many as n, each pitch class once before any is doubled: a close voicing about the middle"""
    out, m = [], lo
    while m <= hi and len(out) < n:
        if m % 12 in PC[c]:
            out.append(m)
        m += 1
    return out

# ---------------------------------------------------------------- the tune (beats), and its other lines
TUNE = [[('D4', 1), ('F#4', .5), ('A4', .5), ('D5', 2)],
        [('C#5', 1), ('B4', .5), ('A4', .5), ('B4', 2)],
        [('G4', 1), ('A4', .5), ('B4', .5), ('E5', 1.5), ('D5', .5)],
        [('D5', 2), ('C#5', 2)],
        [('D4', 1), ('F#4', .5), ('A4', .5), ('D5', 2)],
        [('E5', 1), ('D5', .5), ('C#5', .5), ('D5', 1), ('F#5', 1)],
        [('G5', 1.5), ('F#5', .5), ('E5', 1), ('C#5', 1)],
        [('D5', 4)]]
DESCANT = [[('A5', 2), ('F#5', 2)], [('F#5', 2), ('D5', 1), ('E5', 1)], [('D5', 2), ('G5', 2)], [('A5', 2), ('G5', 2)],
           [('F#5', 2), ('A5', 2)], [('A#5', 2), ('B5', 2)], [('B5', 2), ('A5', 1), ('G5', 1)], [('F#5', 4)]]
INTRO_CALL = [(0, [(None, 2), ('A4', 1), ('Bb4', .5), ('C#5', .5)]), (1, [('D5', 1.5), ('C#5', .5), ('Bb4', 1), ('A4', 1)]),
              (2, [('A4', 1), ('B4', .5), ('C#5', .5), ('D5', 1), ('E5', 1)]), (3, [('F#5', 2), ('E5', 1.5), (None, .5)])]
MIDDLE = [[('F#4', 1), ('B4', .5), ('C#5', .5), ('D5', 1.5), ('C#5', .5)],
          [('B4', 2), ('A4', 2)],
          [('G4', 1), ('B4', .5), ('C#5', .5), ('E5', 1.5), ('D5', .5)],
          [('C5', 2), ('B4', 2)],
          [('E5', 1), ('F#5', 1), ('G5', 2)],
          [('A5', 1.5), ('G5', .5), ('F#5', .5), ('E5', .5), ('C#5', 1)]]
HORN_ANSWER = {21: [(None, 2.5), ('F#3', .5), ('B3', 1)], 22: [('D4', 2), ('F#4', 2)], 23: [(None, 2.5), ('B3', .5), ('E4', 1)],
               24: [('G4', 2), ('G4', 2)], 25: [('G4', 2), ('E4', 2)], 26: [('E4', 2), ('G4', 2)]}
CODA = [[('D5', 1), ('F#5', .5), ('A5', .5), ('D6', 2)], [('B5', 2), ('A5', 2)], [('Bb5', 2), ('A5', 2)], [('F#5', 4)]]

E = []                       # the notes: part, start s, length s, MIDI, velocity
X = {}                       # each part's expression (CC 11): [(s, value)], straight between them

def n(p, t, d, m, v):
    E.append({'p': p, 't': t, 'd': max(0.04, d), 'm': m, 'v': max(1, min(127, round(v)))})

def phrase(p, bar, notes, v, shift=0, leg=0.97, accent=None):
    """a line of (note, beats) from the bar's first beat; None a rest. accent(i, beat) -> extra velocity"""
    t = at(bar)
    for i, (s, d) in enumerate(notes):
        if s is not None:
            b = (t - at(bar)) / BT
            n(p, t, d * BT * leg, N(s) + shift, v + (accent(i, b) if accent else (6 if b % 2 == 0 else 0)))
        t += d * BT

def swell(p, *pts):
    X.setdefault(p, []).extend(pts)

def arrange():
    E.clear(); X.clear()
    # ---- expression: each part's swells, bar by bar
    swell('str', (0, 38), (at(3, 3), 92), (at(4), 78), (at(11, 2), 88), (at(12), 84), (at(19), 92), (at(20), 70), (at(21), 82),
          (at(25), 104), (at(26, 3.9), 124), (at(27), 118), (at(34, 3), 124), (at(35), 64), (TOTAL, 70))
    swell('cello', (0, 50), (at(1), 84), (at(4), 84), (at(26), 110), (at(27), 120), (at(35), 74), (TOTAL, 70))
    swell('choir', (at(12), 72), (at(13), 96), (at(19, 3), 100), (at(20), 70), (at(21), 88), (at(26, 3.9), 120), (at(27), 118),
          (at(34, 3), 124), (at(35), 58), (at(36), 80), (TOTAL, 84))
    swell('horn', (at(20), 70), (at(25), 92), (at(26, 3.9), 118), (at(27), 112), (TOTAL, 112))
    swell('vln', (0, 100), (TOTAL, 100))
    swell('vlns', (at(12), 80), (at(20), 70), (at(21), 86), (at(26, 3.9), 116), (at(27), 112), (TOTAL, 112))

    # ---- introduction (bars 0-3): the doors open
    for m in (N('D2'), N('D3')): n('cello', 0.0, at(3, 2) - 0.0, m, 70)
    n('bass', 0.0, at(3, 2), N('D1') + 12, 62)
    for i, m in enumerate([N(x) for x in ('D3', 'A3', 'D4', 'F#4', 'A4', 'D5')]): n('harp', 0.15 + i * 0.14, 2.6, m, 58 + 3 * i)
    # the strings: D's fifth, then the chords as they come, swelling to the tune
    n('str', 0.4, at(1) - 0.4, N('A3'), 70); n('str', 0.4, at(1) - 0.4, N('D4'), 66)
    for a, b, c, bs in SEGS:
        if at(1) <= a < at(4):
            for m in voicing(c, N('F#3'), N('E5'), 4): n('str', a, b - a + 0.02, m, 78)
            n('cello', a, b - a + 0.02, bs + 12 if bs < N('C2') else bs, 76)
    # the harp, the doors opening (bar 2, as the camera comes down the front to them): up across two octaves of D as they swing; under the
    # clarinet, rocking eighths
    for i, m in enumerate(voicing('D', N('D3'), N('D6'), 15)): n('harp', at(2) + i * 0.07, 1.8, m, 64 + 2 * i)
    for b in range(1, 4):
        for k in range(8):
            t = at(b, k / 2); c, bs = chord_at(t); arp = voicing(c, N('D3') if bs >= N('D2') else N('A2'), N('A5'), 9)
            n('harp', t, 0.9, arp[[0, 2, 4, 6, 7, 6, 4, 2][k] % len(arp)], 62 + (8 if k == 0 else 0) + 4 * b)
    for bar, notes in INTRO_CALL: phrase('clar', bar, notes, 80)
    # into the hall: the harp up to the tune, the timpani's breath
    for i, m in enumerate(voicing('A7', N('A3'), N('E6'), 16)): n('harp', at(3, 3) + i * 0.045, 1.2, m, 58 + 2 * i)
    for i in range(10): n('timp', at(3, 2.5) + i * 0.15, 0.12, N('A2'), 34 + 4 * i)

    # ---- the tune (bars 4-11): the solo violin over the harp and the strings
    for i, bar in enumerate(TUNE): phrase('vln', 4 + i, bar, 88 if i < 6 else 96)
    for a, b, c, bs in SEGS:
        if at(4) <= a < at(12):
            for m in voicing(c, N('A3'), N('F#5'), 3): n('str', a, b - a + 0.02, m, 64)
            n('cello', a, b - a + 0.02, bs + 12 if bs < N('C2') else bs, 74)
    def harp_eighths(b0, b1, v, top=N('A5')):
        for b in range(b0, b1):
            for k in range(8):
                t = at(b, k / 2); c, bs = chord_at(t); arp = voicing(c, bs + (12 if bs < N('G2') else 0), top, 9)
                n('harp', t, 0.8, arp[[0, 2, 4, 6, 7, 6, 4, 2][k] % len(arp)], v + (8 if k == 0 else 0))
    harp_eighths(4, 12, 62)
    for i in range(8): n('timp', at(11, 2) + i * 0.18, 0.12, N('D2') + 12, 30 + 4 * i)

    # ---- the tune again (bars 12-19): the choir, the violin's descant, the clarinet inside, the basses in
    for i, bar in enumerate(TUNE): phrase('choirS', 12 + i, bar, 92 if i < 6 else 100, leg=1.0); phrase('vlns', 12 + i, bar, 66 if i < 6 else 74, leg=0.99)
    for i, bar in enumerate(DESCANT): phrase('vln', 12 + i, bar, 82, leg=0.99)
    for a, b, c, bs in SEGS:
        if at(12) <= a < at(20):
            for m in voicing(c, N('F#3'), N('D5'), 3): n('choir', a, b - a + 0.03, m, 80)
            for m in voicing(c, N('A3'), N('A5'), 3): n('str', a, b - a + 0.02, m, 66)
            n('cello', a, b - a + 0.02, bs + 12 if bs < N('C2') else bs, 82); n('bass', a, b - a + 0.02, bs + 12, 72)
            vv = voicing(c, N('D4'), N('B4'), 2); n('clar', a, b - a - 0.05, vv[-1], 66)
    harp_eighths(12, 20, 64)
    n('timp', at(19), 1.0, N('D2') + 12, 72)

    # ---- the chandelier (bar 20): the celesta and the harp glittering, turning to B minor
    for k in range(16):
        t = at(20, k / 4); c, _ = chord_at(t); vv = voicing(c, N('A5'), N('D7'), 8)
        n('cel', t, 0.5, vv[[0, 2, 4, 6, 7, 5, 3, 1][k % 8] % len(vv)], 70 + (10 if k % 4 == 0 else 0))
    for k in (0, 1.5, 2.5, 3.5): n('glock', at(20, k), 0.8, N('F#6') if k < 2 else N('A#6'), 62)
    for a, b, c, bs in SEGS:
        if at(20) <= a < at(21):
            for m in voicing(c, N('F#3'), N('C#5'), 4): n('str', a, b - a + 0.02, m, 70)
            for m in voicing(c, N('A3'), N('E4'), 3): n('choir', a, b - a + 0.03, m, 66)
            n('cello', a, b - a + 0.02, bs + 12, 74)
    harp_eighths(20, 21, 58, top=N('D6'))

    # ---- the middle (bars 21-26): B minor, G, E minor, C, up onto A
    for i, bar in enumerate(MIDDLE): phrase('vlns', 21 + i, bar, 90 + 3 * i, leg=0.99); phrase('choirS', 21 + i, bar, 90 + 3 * i, leg=1.0)
    for i, bar in enumerate(MIDDLE): phrase('flute', 21 + i, bar, 70 + 3 * i, shift=12) if i >= 3 else None
    for bar, notes in HORN_ANSWER.items(): phrase('horn', bar, notes, 84 + 3 * (bar - 21))
    for a, b, c, bs in SEGS:
        if at(21) <= a < at(27):
            for m in voicing(c, N('F#3'), N('D5'), 3): n('choir', a, b - a + 0.03, m, 84)
            for m in voicing(c, N('A3'), N('C#5'), 3): n('str', a, b - a + 0.02, m, 72)
            n('cello', a, b - a + 0.02, bs + 12, 88); n('bass', a, b - a + 0.02, bs + 12, 80)
            vv = voicing(c, N('D4'), N('B4'), 2); n('clar', a, b - a - 0.05, vv[0], 70)
    for b in range(21, 26):   # (the harp in sixteenths now, pressing on)
        for k in range(16):
            t = at(b, k / 4); c, bs = chord_at(t); arp = voicing(c, bs + 12, N('D6'), 10)
            n('harp', t, 0.5, arp[[0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1][k] % len(arp)], 60 + (8 if k % 4 == 0 else 0) + 2 * (b - 21))
    for i in range(32): n('timp', at(26) + i * BAR / 32, 0.08, N('A2'), 40 + 2.4 * i)      # (the roll up to the climax)
    n('rcym', at(27) - 1.35, 1.4, N('C4'), 96)   # (its swell peaks 1.3 s in: on the climax's downbeat)
    for i, m in enumerate(voicing('A7', N('A2'), N('A6'), 22)): n('harp', at(26, 3) + i * 0.033, 0.9, m, 64 + 2 * i)

    # ---- the tune, everyone (bars 27-34)
    for i, bar in enumerate(TUNE):
        v = 108 if i < 6 else 116
        phrase('vlns', 27 + i, bar, v, shift=12, leg=0.99); phrase('choirS', 27 + i, bar, v, leg=1.0); phrase('flute', 27 + i, bar, v - 22, shift=12)
        if i in (0, 4): phrase('horn', 27 + i, bar, v - 6, shift=-12)
    for a, b, c, bs in SEGS:
        if at(27) <= a < at(35):
            for m in voicing(c, N('F#3'), N('D5'), 3): n('choir', a, b - a + 0.03, m, 96)
            for m in voicing(c, N('D4'), N('A5'), 4): n('str', a, b - a + 0.02, m, 86)
            for m in voicing(c, N('F#3'), N('D4') + 2, 3): n('horn', a, b - a - 0.04, m, 84)
            for m in voicing(c, bs + 12, bs + 24, 2): n('tbn', a, b - a - 0.06, m, 70)
            n('cello', a, b - a + 0.02, bs + 12, 98); n('bass', a, b - a + 0.02, bs + 12, 92); n('bass', a, b - a + 0.02, bs, 70)
    harp_eighths(27, 35, 70, top=N('D6'))
    n('cym', at(27), 3.5, 57, 84); n('cym', at(31), 2.5, 57, 66)
    for b, m in ((27, 'D2'), (29, 'A1'), (31, 'D2'), (33, 'G1'), (33.5, 'A1')):
        n('timp', at(b), 0.5, N(m) + 12, 100)
    for i in range(24): n('timp', at(34) + i * 0.1, 0.08, N('D2') + 12, 70 + i)   # (the last chord held on a roll)
    n('glock', at(27), 1.5, N('D6'), 76); n('glock', at(31), 1.5, N('F#6'), 70)

    # ---- night (bars 35-38): the tune's head high on the violin, the choir's Amen, the harp; the chord held
    for i, bar in enumerate(CODA): phrase('vln', 35 + i, bar, 74 - 2 * i, leg=1.0 if i == 3 else 0.98)
    for a, b, c, bs in SEGS:
        if at(35) <= a:
            end = TOTAL - 0.4 if b >= TOTAL else b + 0.03
            for m in voicing(c, N('A3'), N('F#4') + 1, 3): n('choir', a, end - a, m, 70)
            for m in voicing(c, N('D4'), N('A4'), 3): n('str', a, end - a, m, 58)
            n('cello', a, end - a, bs + 12, 62); n('bass', a, end - a, bs + 12, 54)
    for b in range(35, 38):
        for k in range(8):
            t = at(b, k / 2); c, bs = chord_at(t); arp = voicing(c, N('D3'), N('A5'), 9)
            n('harp', t, 0.9, arp[[0, 2, 4, 6, 7, 6, 4, 2][k] % len(arp)], 52 + (6 if k == 0 else 0))
    for i, m in enumerate(voicing('D', N('D2'), N('D6'), 15)): n('harp', at(38) + i * 0.09, 4.0, m, 50 + 2 * i)
    for k, m in enumerate(('A6', 'F#6', 'D6')): n('cel', at(38, 1 + k), 2.5, N(m), 50)
    n('glock', at(38, 3), 2.5, N('D7'), 40)

def _expr_events(p, ch, tk):
    pts = sorted(X.get(p, []))
    if not pts: return []
    ev, last, t = [], None, 0.0
    while t <= TOTAL + 1:
        if t <= pts[0][0]: v = pts[0][1]
        elif t >= pts[-1][0]: v = pts[-1][1]
        else:
            for (a, va), (b, vb) in zip(pts, pts[1:]):
                if a <= t <= b: v = va + (vb - va) * (t - a) / max(1e-6, b - a); break
        v = int(round(max(0, min(127, v))))
        if v != last: ev.append((tk(t), 0xb0 | ch, bytes([11, v]))); last = v
        t += 0.05
    return ev

# part: (channel, program, volume, pan, reverb send, expression from: another part's swells). Sixteen channels for fifteen parts and the
# drums (only the suspended cymbal on them); the reversed cymbal, heard once, borrows the celesta's channel (PROG_AT)
PARTS = {'vln': (0, 40, 104, 46, 84, None), 'str': (1, 48, 92, 58, 96, None), 'vlns': (2, 48, 100, 40, 92, None), 'cello': (3, 42, 96, 84, 90, None),
         'bass': (4, 43, 92, 92, 86, 'cello'), 'harp': (5, 46, 96, 30, 80, None), 'choir': (6, 52, 88, 64, 100, None), 'choirS': (7, 52, 96, 60, 100, 'choir'),
         'clar': (8, 71, 86, 52, 84, None), 'cym': (9, 0, 90, 70, 96, None), 'flute': (10, 73, 80, 72, 84, None), 'horn': (11, 60, 92, 76, 92, None),
         'tbn': (12, 57, 78, 82, 92, 'horn'), 'timp': (13, 47, 104, 64, 80, None), 'cel': (14, 8, 92, 78, 90, None), 'glock': (15, 9, 76, 82, 90, None)}
PROG_AT = {'cel': [(at(25), 119), (at(27, 2), 8)]}   # (the reversed cymbal in bar 26, on the celesta's channel)

TIE = {'str', 'choir', 'cello', 'bass', 'horn', 'tbn'}   # (the held parts: a note held on into the next chord is one note)

def tied(notes, tie):
    """a part's notes made safe for one MIDI channel, where a key's note-off ends every sounding note of that key: in a held part a note
    struck again as (or just after) it ends is tied to it, one note; in any other, a note is ended just before the same key is struck again"""
    out, by = [], {}
    for e in sorted(notes, key=lambda e: (e['m'], e['t'])):
        by.setdefault(e['m'], []).append(dict(e))
    for m, ns in by.items():
        cur = ns[0]
        for e in ns[1:]:
            if e['t'] - cur['t'] < 0.03:   # (struck twice at once: once, the louder and longer)
                cur['v'], cur['d'] = max(cur['v'], e['v']), max(cur['d'], e['t'] + e['d'] - cur['t'])
                continue
            if tie and e['t'] <= cur['t'] + cur['d'] + 0.05:
                cur['d'] = max(cur['d'], e['t'] + e['d'] - cur['t'])
                continue
            if e['t'] < cur['t'] + cur['d'] + 0.006:
                cur['d'] = max(0.03, e['t'] - cur['t'] - 0.012)
            out.append(cur); cur = e
        out.append(cur)
    return sorted(out, key=lambda e: e['t'])

def write_midi(path):
    rng, tk = random.Random(1871), lambda s: max(0, round(s * 1920))
    tracks = [[(0, 'meta', (0x51, (500000).to_bytes(3, 'big'))), (0, 'meta', (0x58, bytes([4, 2, 24, 8])))]]
    for part, (ch, prog, vol, pan, rev, xf) in PARTS.items():
        ev = [(0, 0xc0 | ch, bytes([prog])), (0, 0xb0 | ch, bytes([7, vol])), (0, 0xb0 | ch, bytes([10, pan])), (0, 0xb0 | ch, bytes([91, rev])),
              (0, 0xb0 | ch, bytes([93, 0]))]
        if part != 'cym':
            ev += _expr_events(xf or part, ch, tk) or [(0, 0xb0 | ch, bytes([11, 110]))]
        ev += [(tk(t), 0xc0 | ch, bytes([pg])) for t, pg in PROG_AT.get(part, [])]
        k = 0
        for e in tied([e for e in E if e['p'] == part or (part == 'cel' and e['p'] == 'rcym')], part in TIE):
            t = e['t'] + (rng.random() - 0.5) * (0.004 if part in ('timp', 'cym', 'harp', 'cel', 'glock') else 0.012)
            v = max(1, min(127, round(e['v'] * (0.95 + 0.1 * rng.random()))))
            ev += [(tk(t), 0x90 | ch, bytes([e['m'], v])), (tk(t + e['d']), 0x80 | ch, bytes([e['m'], 0]))]; k += 1
        if k:
            order = lambda e: (e[0], 0 if e[1] == 'meta' else 0 if (e[1] & 0xf0) in (0xc0, 0xb0) else 1 if (e[1] & 0xf0) == 0x80 else 2)
            tracks.append(sorted(ev, key=order))   # (at the same tick: setup and expression, then ends, then starts)
    tracks[0].append((tk(TOTAL + 1.5), 'meta', (0x2f, b'')))
    smf.write({'fmt': 1, 'div': 960, 'tracks': tracks}, path)

def play(sf, mid, wav):
    exe = shutil.which('fluidsynth') or sys.exit('no fluidsynth on the PATH: brew install fluid-synth')
    subprocess.run([exe, '-ni', '-q', '-F', wav, '-r', '48000', '-g', '0.45', '-o', 'synth.polyphony=768', '-o', 'synth.reverb.active=1',
                    '-o', 'synth.reverb.room-size=0.82', '-o', 'synth.reverb.damp=0.3', '-o', 'synth.reverb.width=1.0', '-o', 'synth.reverb.level=0.62',
                    '-o', 'synth.chorus.active=0', sf, mid], check=True)

def make(out, work, sf):
    os.makedirs(work, exist_ok=True)
    arrange()
    mid, raw = os.path.join(work, 'music.mid'), os.path.join(work, 'music-raw.wav')
    write_midi(mid); play(sf, mid, raw)
    comp = os.path.join(work, 'music-comp.wav')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-t', f'{TOTAL + 0.5:.3f}', '-af',
                    'acompressor=threshold=0.06:ratio=2:attack=25:release=450', comp], check=True)
    vd = subprocess.run(['ffmpeg', '-hide_banner', '-i', comp, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    peak = float(vd.split('max_volume:')[1].split('dB')[0])
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', comp, '-af', f'volume={-1 - peak:.2f}dB', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', out], check=True)
    os.remove(comp)
    print(f'  {len(E)} notes in {BARS} bars through FluidSynth, {TOTAL:.0f} s; peak {peak:.1f} dBFS before normalizing -> {out}')

if __name__ == '__main__':
    ap = argparse.ArgumentParser(description='The music of Inside the Great Choral Synagogue, through FluidSynth.')
    ap.add_argument('out'); ap.add_argument('--work', default=os.path.join(HERE, 'work', 'inside'))
    ap.add_argument('--soundfont', default=os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3'))
    a = ap.parse_args(); make(os.path.abspath(a.out), os.path.abspath(a.work), a.soundfont)
