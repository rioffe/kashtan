#!/usr/bin/env python3
"""Filter the wind out of a film's soundtrack.

The game's own sound (the wind, the birds, the fire) is recorded into work/FILM/audio.wav and mixed under the music at
--ambient (the chestnut: 2.0). The wind is a low-level, constant bandpass noise (~380 Hz), so it is the floor of the
ambient track. This script spectrally subtracts that floor from the ambient track — the wind and the fire's steady
rumble go, the birds, the rustle, the rain and the fire's transients survive — then re-mixes the music and the filtered
ambient with the same chain the film was made with (amix, acompressor, loudnorm, afade), and re-muxes with the video
copied unchanged.

    python3 filter_wind.py kashtan-chestnut-en-1920x1080-landscape-110s-fluidsynth.mp4
    python3 filter_wind.py <mp4> --out out.mp4 --alpha 3.5 --work work/chestnut

The original MP4 is never modified; a new file is written next to it (<name>-windless.mp4).
"""
import argparse
import os
import re
import subprocess
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))


def die(msg):
    print(f'filter_wind: {msg}', file=sys.stderr)
    sys.exit(1)


def probe_duration(mp4):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_format', '-show_streams', mp4],
                         capture_output=True, text=True)
    if out.returncode != 0:
        die(f'ffprobe failed on {mp4}: {out.stderr.strip()}')
    text = out.stdout
    duration = re.search(r'duration=([0-9.]+)', text)
    if not duration:
        die(f'no duration in {mp4}')
    return float(duration.group(1))


def read_wav(path):
    with wave.open(path, 'rb') as w:
        n, ch, sr = w.getnframes(), w.getnchannels(), w.getframerate()
        raw = w.readframes(n)
    data = np.frombuffer(raw, dtype=np.int16).reshape(-1, ch).astype(np.float64) / 32768.0
    return data, sr


def write_wav(path, data, sr):
    out = np.clip(data, -1.0, 1.0)
    pcm = (out * 32767.0).astype(np.int16)
    with wave.open(path, 'wb') as w:
        w.setnchannels(data.shape[1])
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())


def spectral_subtract(data, sr, alpha=3.5, beta=0.08, win=1024, hop=256):
    """Subtract the noise floor (the wind) from each channel. The floor is estimated as the median magnitude across
    frames, so sparse transients (birds, fire pops) do not lift it. The signal is padded half a window at both ends
    so every real sample is covered by a nonzero window sum."""
    ch = data.shape[1]
    out = np.zeros_like(data)
    window = np.hanning(win)
    pad = win // 2
    n = len(data)
    for c in range(ch):
        s = data[:, c]
        s_pad = np.pad(s, (pad, pad))
        n_pad = len(s_pad)
        n_frames = (n_pad - win) // hop + 1
        mags = np.zeros((n_frames, win // 2 + 1), dtype=np.float64)
        phases = np.zeros((n_frames, win // 2 + 1), dtype=np.float64)
        for i in range(n_frames):
            spec = np.fft.rfft(s_pad[i * hop:i * hop + win] * window)
            mags[i] = np.abs(spec)
            phases[i] = np.angle(spec)
        floor = np.median(mags, axis=0)                    # the wind: constant, low-level
        floor = np.maximum(floor, np.median(mags) * 1e-3)  # a floor of its own
        out_mags = np.maximum(mags - alpha * floor, beta * mags)
        recon = np.zeros(n_pad, dtype=np.float64)
        norm = np.zeros(n_pad, dtype=np.float64)
        for i in range(n_frames):
            spec = out_mags[i] * np.exp(1j * phases[i])
            seg = np.fft.irfft(spec, win)
            start = i * hop
            stop = min(start + win, n_pad)
            recon[start:stop] += seg[:stop - start] * window[:stop - start]
            norm[start:stop] += window[:stop - start] ** 2
        norm = np.maximum(norm, 1e-8)
        out[:, c] = (recon / norm)[pad:pad + n]
    return out


def main():
    ap = argparse.ArgumentParser(description='Filter the wind out of a film’s soundtrack (spectral subtraction on the ambient track).')
    ap.add_argument('mp4', help='the film to clean (e.g. kashtan-chestnut-en-1920x1080-landscape-110s-fluidsynth.mp4)')
    ap.add_argument('--work', help='the film’s work folder (default: work/<film>, from the filename)')
    ap.add_argument('--ambient', help='the ambient (game’s own sound) WAV (default: <work>/audio.wav)')
    ap.add_argument('--music', help='the music WAV (default: <work>/music-fluidsynth.wav)')
    ap.add_argument('--out', help='output MP4 (default: <name>-windless.mp4 next to the input)')
    ap.add_argument('--ambient-level', type=float, default=2.0, help='how loud the game’s sound is under the music (default: 2.0)')
    ap.add_argument('--alpha', type=float, default=3.5, help='how hard the noise floor is subtracted (default: 3.5)')
    ap.add_argument('--beta', type=float, default=0.08, help='the fraction of each frame kept at the least (default: 0.08)')
    args = ap.parse_args()

    mp4 = os.path.abspath(args.mp4)
    if not os.path.exists(mp4):
        die(f'no such film: {mp4}')
    m = re.match(r'kashtan-([a-z]+)-', os.path.basename(mp4))
    film = m.group(1) if m else None
    work = args.work or (os.path.join(HERE, 'work', film) if film else None)
    if not work:
        die('cannot work out the film from the filename; pass --work')
    if not os.path.isdir(work):
        die(f'no work folder: {work}')
    ambient = args.ambient or os.path.join(work, 'audio.wav')
    music = args.music or os.path.join(work, 'music-fluidsynth.wav')
    for f in (ambient, music):
        if not os.path.exists(f):
            die(f'no source track: {f}')

    total = probe_duration(mp4)
    out = os.path.abspath(args.out or re.sub(r'\.mp4$', '-windless.mp4', mp4))
    print(f'{os.path.basename(mp4)}: {total:.2f} s')
    print(f'  ambient: {ambient}')
    print(f'  music:   {music}')

    # 1. filter the wind out of the ambient track
    print('  subtracting the wind floor…')
    amb, sr = read_wav(ambient)
    amb_clean = spectral_subtract(amb, sr, alpha=args.alpha, beta=args.beta)
    clean_wav = os.path.join(work, 'audio-windless.wav')
    write_wav(clean_wav, amb_clean, sr)
    print(f'  wrote {clean_wav}')

    # 2. re-mix the music and the filtered ambient, with the same chain the film was made with
    af = min(2.5, total * 0.08)
    print('  re-mixing…')
    mix = os.path.join(work, 'mix-windless.wav')
    chain = (f'[0:a]atrim=0:{total:.3f},asetpts=PTS-STARTPTS,aresample=48000,volume={args.ambient_level}[amb];'
             f'[1:a]atrim=0:{total:.3f},asetpts=PTS-STARTPTS,aresample=48000[mus];'
             f'[mus][amb]amix=inputs=2:duration=first:normalize=0,'
             f'acompressor=threshold=0.05:ratio=2.5:attack=20:release=400,'
             f'loudnorm=I=-16:TP=-1.5:LRA=11,'
             f'afade=t=in:st=0:d=0.8,afade=t=out:st={total - af:.3f}:d={af:.2f},'
             f'aresample=48000[aout]')
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
                    '-i', clean_wav, '-i', music, '-filter_complex', chain,
                    '-map', '[aout]', '-c:a', 'pcm_s16le', mix], check=True)

    # 3. re-mux with the video copied unchanged
    print(f'  writing {os.path.basename(out)}…')
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
                    '-i', mp4, '-i', mix,
                    '-map', '0:v', '-map', '1:a',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k',
                    '-movflags', '+faststart', '-t', f'{total:.3f}', out], check=True)
    os.remove(mix)
    print(f'  done: {out}')


if __name__ == '__main__':
    main()
