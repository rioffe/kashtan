#!/usr/bin/env python3
"""Prepend a frame from a given time in a video to the beginning of it.

    python3 prepend_frame.py VIDEO SECONDS

Creates VIDEO with '-prepend-frame' inserted before the extension, e.g.
foo.mp4 -> foo-prepend-frame.mp4. The first frame is the frame at SECONDS;
the original audio is delayed by one frame.
"""
import argparse, json, subprocess, sys, tempfile
from pathlib import Path


def probe(video):
    out = subprocess.run(
        ['ffprobe', '-v', 'error', '-show_entries',
         'format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames',
         '-of', 'json', str(video)],
        check=True, capture_output=True, text=True).stdout
    return json.loads(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('video', help='input mp4')
    ap.add_argument('seconds', type=float, help='time in seconds whose frame to prepend')
    args = ap.parse_args()

    video = Path(args.video)
    if not video.is_file():
        sys.exit(f'error: no such file: {video}')

    info = probe(video)
    streams = info['streams']
    v = next((s for s in streams if s['codec_type'] == 'video'), None)
    a = next((s for s in streams if s['codec_type'] == 'audio'), None)
    if not v:
        sys.exit('error: no video stream')

    num, den = v['r_frame_rate'].split('/')
    fps = float(num) / float(den)
    frame_ms = round(1000.0 / fps)

    out = video.with_name(video.stem + '-prepend-frame' + video.suffix)

    with tempfile.TemporaryDirectory() as td:
        frame = Path(td) / 'frame.png'
        subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(args.seconds), '-i', str(video),
                        '-frames:v', '1', '-y', str(frame)], check=True)

        filters = (
            f"[1:v]format=yuv420p,fps={fps:g}[p];"
            f"[0:v]format=yuv420p,fps={fps:g}[v];"
            f"[p][v]concat=n=2:v=1:a=0[outv]"
        )
        if a:
            cmd = ['ffmpeg', '-v', 'error', '-i', str(video), '-i', str(frame),
                   '-filter_complex', filters + f";[0:a]adelay={frame_ms}|{frame_ms}[outa]",
                   '-map', '[outv]', '-map', '[outa]',
                   '-c:v', 'libx264', '-crf', '18', '-preset', 'slow',
                   '-c:a', 'aac', '-b:a', '192k', '-y', str(out)]
        else:
            cmd = ['ffmpeg', '-v', 'error', '-i', str(video), '-i', str(frame),
                   '-filter_complex', filters,
                   '-map', '[outv]',
                   '-c:v', 'libx264', '-crf', '18', '-preset', 'slow',
                   '-y', str(out)]
        subprocess.run(cmd, check=True)

    print(f'wrote {out}')


if __name__ == '__main__':
    main()
