#!/usr/bin/env python3
"""Prepend a frame from a given time in a video to the beginning of it.

    python3 prepend_frame.py VIDEO SECONDS [--crf N]

Creates VIDEO with '-prepend-frame' inserted before the extension, e.g.
foo.mp4 -> foo-prepend-frame.mp4. The first frame is the frame at SECONDS;
the original audio is delayed by one frame.

The output is re-encoded to match the original's encoding mode, detected
with ffprobe: h264/hevc codec, profile, pixel format, color tags, frame
rate, and audio codec/bitrate. Quality is CRF: --crf if given, else the
make_*.py default for the mode (12/14 for best, 16 otherwise).
"""
import argparse, json, subprocess, sys, tempfile
from pathlib import Path


def probe(video):
    try:
        out = subprocess.run(
            ['ffprobe', '-v', 'error', '-show_entries',
             'format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,profile,pix_fmt,'
             'color_primaries,color_trc,color_space,bit_rate',
             '-of', 'json', str(video)],
            check=True, capture_output=True, text=True).stdout
        return json.loads(out)
    except (subprocess.CalledProcessError, json.JSONDecodeError) as e:
        sys.exit(f'error: could not probe {video}: {e}')


def detect(info):
    """The source's encoding mode. Returns (video, audio, hevc, best, crf_default)."""
    v = next((s for s in info['streams'] if s['codec_type'] == 'video'), None)
    a = next((s for s in info['streams'] if s['codec_type'] == 'audio'), None)
    if not v:
        sys.exit('error: no video stream')
    hevc = v.get('codec_name') in ('hevc', 'h265')
    audio_br = int(a['bit_rate']) if a and a.get('bit_rate') else 0
    best = hevc or v.get('profile') == 'main10' or audio_br >= 320_000
    crf_default = (14 if hevc else 12) if best else 16
    return v, a, hevc, best, audio_br, crf_default


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('video', help='input mp4')
    ap.add_argument('seconds', type=float, help='time in seconds whose frame to prepend')
    ap.add_argument('--crf', type=int, default=None,
                    help='quality: lower is better and bigger (default: 12/14 for best mode, else 16)')
    args = ap.parse_args()

    video = Path(args.video)
    if not video.is_file():
        sys.exit(f'error: no such file: {video}')

    info = probe(video)
    v, a, hevc, best, audio_br, crf_default = detect(info)

    num, den = v['r_frame_rate'].split('/')
    fps = float(num) / float(den)
    frame_ms = round(1000.0 / fps)

    crf = args.crf if args.crf is not None else crf_default
    pix = v.get('pix_fmt') or ('yuv420p10le' if hevc else 'yuv420p')

    out = video.with_name(video.stem + '-prepend-frame' + video.suffix)

    # (Color tags copied from the source; bt709 is the make_*.py default.)
    color_args = []
    for key, flag in (('color_primaries', '-color_primaries'), ('color_trc', '-color_trc'), ('color_space', '-colorspace')):
        val = v.get(key)
        if val and val != 'unknown':
            color_args += [flag, val]
    if not color_args:
        color_args = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']

    if hevc:
        primaries = v.get('color_primaries') or 'bt709'
        trc = v.get('color_trc') or 'bt709'
        space = v.get('color_space') or 'bt709'
        venc = ['-c:v', 'libx265', '-preset', 'slow', '-crf', str(crf), '-profile:v', 'main10',
                '-tag:v', 'hvc1', '-x265-params',
                f'keyint={round(2 * fps)}:min-keyint={round(fps)}:colorprim={primaries}:transfer={trc}:colormatrix={space}:log-level=error']
    else:
        venc = ['-c:v', 'libx264', '-preset', 'slower' if best else 'slow', *(['-tune', 'film'] if best else []),
                '-crf', str(crf), '-profile:v', 'high', '-g', str(round(2 * fps))]

    with tempfile.TemporaryDirectory() as td:
        frame = Path(td) / 'frame.png'   # (read at the video's rate, so it lasts one frame: at the default 25 it lasts 40 ms, 2 frames at 60)
        subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(args.seconds), '-i', str(video),
                        '-frames:v', '1', '-y', str(frame)], check=True)

        filters = (
            f"[1:v]format={pix},fps={fps:g}[p];"
            f"[0:v]format={pix},fps={fps:g}[v];"
            f"[p][v]concat=n=2:v=1:a=0[outv]"
        )
        if a:
            bitrate = f'{audio_br // 1000}k' if audio_br else ('320k' if best else '256k')
            cmd = ['ffmpeg', '-v', 'error', '-i', str(video), '-framerate', v['r_frame_rate'], '-i', str(frame),
                   '-filter_complex', filters + f";[0:a]adelay={frame_ms}|{frame_ms}[outa]",
                   '-map', '[outv]', '-map', '[outa]',
                   *venc, *color_args, '-pix_fmt', pix, '-r', str(fps),
                   '-c:a', 'aac', '-b:a', bitrate,
                   '-movflags', '+faststart', '-y', str(out)]
        else:
            cmd = ['ffmpeg', '-v', 'error', '-i', str(video), '-framerate', v['r_frame_rate'], '-i', str(frame),
                   '-filter_complex', filters,
                   '-map', '[outv]',
                   *venc, *color_args, '-pix_fmt', pix, '-r', str(fps),
                   '-movflags', '+faststart', '-y', str(out)]
        subprocess.run(cmd, check=True)

    print(f'wrote {out}')


if __name__ == '__main__':
    main()
