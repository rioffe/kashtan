#!/usr/bin/env python3
"""The symphony "Kashtan" in D major, audio only: the films' tunes made into five movements (symphony-music.mjs), played by FluidSynth
through the MuseScore General SoundFont (brew install fluid-synth).

    python3 make_symphony.py --movement 1     # -> kashtan-symphony-1-the-yard-fluidsynth.wav (and work/symphony/mvt1.wav)
    python3 make_symphony.py --movement all   # -> kashtan-symphony-fluidsynth.wav: all five, at their own levels, the lament straight into the finale

symphony-music.mjs writes each movement's notes (work/symphony/mvtN.json: part, time and length in seconds, note, velocity); this puts
them in a MIDI file, an instrument to each part, plays it and normalizes it.
"""
import argparse, json, os, random, shutil, subprocess, sys

import smf
from make_yard import fetch, SOUNDFONT

HERE = os.path.dirname(os.path.abspath(__file__))
MOVEMENTS = {1: 'the-yard', 2: 'the-gardens', 3: 'the-cat', 4: 'the-synagogue', 5: 'our-chestnut'}
# each part: General MIDI program, volume, pan (0 left, 64 centre, 127 right), reverb send; the orchestra seated as on a stage
PARTS = {
    'vln1': (48, 108, 30, 70), 'vln2': (48, 96, 44, 70), 'vc': (42, 104, 92, 70), 'cb': (43, 100, 100, 70),
    'pad': (49, 72, 60, 80), 'pizz': (45, 96, 84, 55), 'harp': (46, 84, 26, 75), 'piano': (0, 92, 56, 55),
    'flute': (73, 92, 54, 70), 'oboe': (68, 90, 70, 70), 'clar': (71, 92, 50, 70), 'bsn': (70, 92, 78, 70), 'horn': (60, 96, 88, 85),
    'timp': (47, 100, 64, 75), 'glock': (9, 76, 40, 75), 'celesta': (8, 92, 40, 80), 'solo': (40, 112, 60, 75),
    'drums': (0, 64, 52, 40),   # (the shaker and the woodblock, on the drum channel)
}
# parts sharing another's channel (a MIDI file has fifteen besides the drums'): the violas play on the second violins' string patch
SHARE = {'vla': 'vln2'}


def render(events, total, soundfont, work, out, seed, normalize=True, fade=2.0):
    """the notes into a MIDI file (120 a minute, 960 to the crotchet: a tick is 1/1920 s), played by FluidSynth, a gentle compressor over
    it, the peak normalized to -1 dBFS"""
    exe = shutil.which('fluidsynth')
    if not exe:
        sys.exit('no fluidsynth on the PATH: brew install fluid-synth')
    rng, tk = random.Random(seed), lambda sec: max(0, round(sec * 1920))
    events = [dict(e, i=SHARE.get(e['i'], e['i'])) for e in events]
    used = sorted({e['i'] for e in events}, key=list(PARTS).index)
    unknown = [p for p in used if p not in PARTS]
    if unknown:
        sys.exit(f"no instrument for {', '.join(unknown)}")
    chans = iter(c for c in range(16) if c != 9)
    tracks = [[(0, 'meta', (0x51, (500000).to_bytes(3, 'big'))), (0, 'meta', (0x58, bytes([4, 2, 24, 8])))]]
    for part in used:
        prog, vol, pan, rev = PARTS[part]
        ch = 9 if part == 'drums' else next(chans)
        ev = [(0, 0xc0 | ch, bytes([prog])), (0, 0xb0 | ch, bytes([7, vol])), (0, 0xb0 | ch, bytes([10, pan])), (0, 0xb0 | ch, bytes([91, rev])), (0, 0xb0 | ch, bytes([93, 0]))]
        for e in events:
            if e['i'] != part:
                continue
            t = e['t'] + (rng.random() - 0.5) * 0.008
            v = max(1, min(127, round(e['v'] * (0.95 + 0.1 * rng.random()))))
            ev += [(tk(t), 0x90 | ch, bytes([e['m'], v])), (tk(t + e['d']), 0x80 | ch, bytes([e['m'], 0]))]
        tracks.append(sorted(ev, key=lambda x: (x[0], x[1] & 0xf0 == 0x90)))   # (at the same tick, a note's end before the next one's start)
    tracks[0].append((tk(total), 'meta', (0x2f, b'')))
    mid, raw, comp = (os.path.join(work, os.path.basename(out).replace('.wav', x)) for x in ('.mid', '-raw.wav', '-comp.wav'))
    smf.write({'fmt': 1, 'div': 960, 'tracks': tracks}, mid)
    subprocess.run([exe, '-ni', '-q', '-F', raw, '-r', '48000', '-g', '0.5', '-o', 'synth.polyphony=1024', '-o', 'synth.reverb.active=1',
                    '-o', 'synth.reverb.room-size=0.75', '-o', 'synth.reverb.damp=0.3', '-o', 'synth.reverb.width=1.0', '-o', 'synth.reverb.level=0.6',
                    '-o', 'synth.chorus.active=0', soundfont, mid], check=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-t', f'{total:.3f}', '-af', 'acompressor=threshold=0.05:ratio=2:attack=30:release=500', comp], check=True)
    vd = subprocess.run(['ffmpeg', '-hide_banner', '-i', comp, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    peak = float(vd.split('max_volume:')[1].split('dB')[0])
    gain = -1 - peak if normalize else 0   # (unnormalized for the whole symphony, which is normalized once, so its movements keep their levels)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', comp, '-af', f'volume={gain:.2f}dB,afade=t=out:st={total - fade:.3f}:d={fade}',
                    '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', out], check=True)
    os.remove(raw); os.remove(comp)
    print(f'  {len(events)} notes, {len(used)} parts through FluidSynth, {total:.1f} s; peak {peak:.1f} dBFS' + (' before normalizing' if normalize else ''))


# the silence after each movement in the whole symphony: the lament goes straight on into the finale
GAP = {1: 6.0, 2: 6.0, 3: 6.0, 4: 0.0}


def whole(work, sf, out):
    """all five movements, each rendered at its own level, joined with their silences, the whole normalized once to -1 dBFS"""
    parts, lst = [], os.path.join(work, 'symphony-list.txt')
    for n in MOVEMENTS:
        subprocess.run(['node', os.path.join(HERE, 'symphony-music.mjs'), work, '--movement', str(n)], check=True)
        score = json.load(open(os.path.join(work, f'mvt{n}.json')))
        wav = os.path.join(work, f'mvt{n}-level.wav')
        render(score['events'], score['total'], sf, work, wav, 1984 + n, normalize=False, fade=0.3 if GAP.get(n) == 0 else 2.0)
        parts.append(wav)
        if GAP.get(n):
            gap = os.path.join(work, f'gap{n}.wav')
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', str(GAP[n]), '-c:a', 'pcm_s16le', gap], check=True)
            parts.append(gap)
    with open(lst, 'w') as f:
        f.writelines(f"file '{p}'\n" for p in parts)
    joined = os.path.join(work, 'symphony-joined.wav')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', joined], check=True)
    vd = subprocess.run(['ffmpeg', '-hide_banner', '-i', joined, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    peak = float(vd.split('max_volume:')[1].split('dB')[0])
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', joined, '-af', f'volume={-1 - peak:.2f}dB', '-c:a', 'pcm_s16le', out], check=True)
    for p in parts + [lst, joined]:
        os.remove(p)
    print(f'  the whole symphony: peak {peak:.1f} dBFS before normalizing')


def main():
    ap = argparse.ArgumentParser(description='Make the symphony "Kashtan", through FluidSynth.', formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--movement', required=True, choices=[str(n) for n in MOVEMENTS] + ['all'], help='which movement, or all: the whole symphony, one file')
    ap.add_argument('--work', default=os.path.join(HERE, 'work', 'symphony'), help='folder for the intermediate files')
    ap.add_argument('--out', help='output file (default: kashtan-symphony-N-NAME-fluidsynth.wav here)')
    a = ap.parse_args()
    os.makedirs(a.work, exist_ok=True)
    sf = fetch(SOUNDFONT, os.path.join(HERE, 'work', 'soundfont', 'MuseScore_General.sf3'))
    if a.movement == 'all':
        out = a.out or os.path.join(HERE, 'kashtan-symphony-fluidsynth.wav')
        whole(a.work, sf, out)
        print(out)
        return
    n = int(a.movement)
    subprocess.run(['node', os.path.join(HERE, 'symphony-music.mjs'), a.work, '--movement', str(n)], check=True)
    score = json.load(open(os.path.join(a.work, f'mvt{n}.json')))
    wav = os.path.join(a.work, f'mvt{n}.wav')
    render(score['events'], score['total'], sf, a.work, wav, 1984 + n)
    out = a.out or os.path.join(HERE, f'kashtan-symphony-{n}-{MOVEMENTS[n]}-fluidsynth.wav')
    shutil.copyfile(wav, out)
    print(out)


if __name__ == '__main__':
    main()
