#!/usr/bin/env python3
"""Make a Kashtan trailer of any size and length, straight from the game.

    python3 make_trailer.py --size 1920x1080 --duration 60
    python3 make_trailer.py --size 3840x2160 --duration 90 --out kashtan-4k.mp4
    python3 make_trailer.py --size 1280x720 --duration 30 --stills      # just look at the shots first
    python3 make_trailer.py --progress   # now and then, how far the drawing has got and when it will finish

See README.md for what it does and how to change the shots.
"""
import argparse, json, math, os, shutil, socket, subprocess, sys, time
from typing import NoReturn

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.dirname(HERE)                       # the game: ../index.html and ../models/

# The edit: the shots in order (each is defined in shots.js), how long each runs at its natural pace, the card (cards.mjs)
# shown over it, and whether it is one of the extended cut's own shots (True: used only when every shot fits at full length).
EDIT = [
    ('gate',      5.5, 'intro',   False),  # spring: in through the gateway, down the lane
    ('lilac',     4.0, None,      True),   #   the lilacs in front of our house
    ('candles',   4.5, 'candles', False),  # the chestnut in flower
    ('window',    5.0, None,      True),   #   my window swinging open onto the tree
    ('rain',      3.5, None,      False),  # rain and puddles on the lane
    ('garden',    3.5, None,      False),  # summer: a sunflower in the old ladies' gardens
    ('apples',    4.0, None,      True),   #   apples ripening
    ('cat',       3.5, None,      False),  # the cat dozing on a limb of the chestnut
    ('climb',     4.5, 'climb',   True),   #   up in the chestnut, looking out
    ('lie',       4.0, None,      False),  # lying under the tree at a pink June dusk
    ('autumn',    4.5, 'autumn',  False),  # autumn: the leaves coming down
    ('creeper',   4.0, None,      True),   #   the Virginia creeper gone crimson
    ('conkers',   4.5, 'conkers', True),   #   conkers dropping and splitting their husks
    ('fire',      4.0, None,      False),  # roasting chestnuts at dusk
    ('winter',    4.0, None,      False),  # winter: a snowman at dusk, snowing
    ('snownight', 4.0, None,      True),   #   the lane on a snowy night
    ('car',       5.0, 'car',     True),   #   my Formula 1 on the table (long enough to read its caption)
    ('room',      3.5, None,      False),  # my desk at night
    ('chess',     4.5, 'chess',   False),  # Dad's chess set playing Fischer - Spassky
    ('bike',      6.5, None,      False),  # the town: on the Orlyonok down Stabu iela, looking up at the houses at the end
    ('church',    4.5, None,      False),  # St. Gertrude's, tilting up the tower to the cross
    ('clock',     4.0, None,      True),   #   its clock keeping the hour
    ('synagogue', 4.5, 'synagogue', False),  # the synagogue, tilting up to its gables; held, then faded slowly (its violin carried on)
    ('roof',      4.5, 'roof',    False),  # the roof of the tall house across Stabu
    ('year',     10.0, 'title',   False),  # the year turning round the tree, the title over May
]
# Which shots leave first when there is not room for all. The extended cut's own shots go while the rest cannot all run at
# their full length (so up to about 63 s the cut is the standard one); then the standard shots, while they would have to be
# squeezed below MIN_STRETCH. Gate, candles, autumn, winter and year always stay.
DROP = ['snownight', 'apples', 'clock', 'creeper', 'lilac', 'car', 'window', 'conkers', 'climb',
        'rain', 'room', 'church', 'lie', 'garden', 'fire', 'synagogue', 'bike', 'cat', 'roof', 'chess']
# Shots that stop on their last view: hold it this many seconds once the camera has done moving (not stretched with the rest),
# and fade into the next shot this slowly instead of the usual XF.
TIMING = {'synagogue': {'hold': 2.0, 'fade': 1.8}}
XF = 0.6             # crossfade between shots, seconds
MIN_STRETCH = 0.85   # shots are not cut below 85% of their length while there are shots left to drop
MAX_DRAWN = 7680 * 4320   # the most pixels Chrome grants a WebGL drawing buffer (an 8K frame)
MIN_CAPTION = 2.0    # a caption with less time than this on screen is left out
FADE_IN = 1.0        # the picture's fade from black at the start, seconds


def die(msg) -> NoReturn:
    sys.exit('make_trailer: ' + msg)


def fade_out(total):
    """How long the picture fades to black at the end."""
    return min(1.6, total * 0.05)


def poster_time(plan, cards, total, fps):
    """The poster: the frame put first, before the film, for the players and sites that show a video's first frame (the film's own is
    black). The title card ('title' or '...-title'; with none, the first card, as the holiday film's greeting at its end) fully up, 0.1 s
    before it starts to fade out, on a whole frame clear of the picture's fades from and to black and of the crossfades; None with no
    cards (a --shots cut has none)."""
    title = next((c for c in cards if c['card'] == 'title' or c['card'].endswith('-title')), cards[0] if cards else None)
    if not title:
        return None
    lo = max(title['in'] + title['fade'], FADE_IN)
    hi = min(title['out'] - title['fade'], total - fade_out(total)) - 0.1
    xfades = [(s['start'], s['start'] + s['xf']) for s in plan[1:] if s['xf'] > 0]   # (as assemble lays them: the first shot's xf is not used)
    k = math.floor(hi * fps + 1e-6)
    while k >= lo * fps - 1e-6:
        if not any(a <= k / fps <= b for a, b in xfades):
            return k / fps
        k -= 1
    return None


def poster_args(ap, prefix=''):
    """--poster and --no-poster, the same for every film."""
    ap.add_argument('--poster', type=float, metavar='SECONDS', help=f"{prefix}the frame put first, before the film, for the players and sites "
                    "that show a video's first frame (the film's own is black) (default: the title card fully up, a little before it fades)")
    ap.add_argument('--no-poster', action='store_true', help=f'{prefix}no poster frame: the film starts from black')


def choose_poster(a, total, fps, auto):
    """--poster's time (on a whole frame), or else `auto` (poster_time's); None with --no-poster."""
    if a.no_poster:
        return None
    if a.poster is None:
        return auto
    k = round(a.poster * fps)
    if not 0 <= k < round(total * fps):
        die(f'--poster {a.poster:g}: not in the film (0 to {total:.1f} s)')
    return k / fps


def rate_tag(fps):
    """The frame rate as it goes in a film's name: nothing at the usual 30, '-60fps' at 60 (so the names of films already made stay right)."""
    return '' if fps == 30 else f'-{fps}fps'


def plan_edit(duration, fps, only=None):
    """Which shots, how long each, where each starts; and when each card is shown."""
    if only:
        names = [e[0] for e in EDIT]
        bad = [n for n in only if n not in names]
        if bad:
            die(f"no shot called {', '.join(bad)} (the shots: {', '.join(names)})")
        shots = [e for e in EDIT if e[0] in only]
    else:
        shots = list(EDIT)
    fade = lambda e: TIMING.get(e[0], {}).get('fade', XF)                                    # (into the next shot)
    own = lambda e: TIMING.get(e[0], {}).get('hold', 0) + TIMING.get(e[0], {}).get('fade', 0)   # (its hold and slow fade out)
    # a shot after a slow fade is longer by what that fade takes beyond the usual one, so it keeps its own time on screen
    # (and its caption): seconds not stretched with the rest, over which its camera keeps moving
    after = lambda sh: [0.0] + [max(0.0, fade(p) - XF) for p in sh[:-1]]
    fixed = lambda sh: [own(e) + x for e, x in zip(sh, after(sh))]
    total = lambda sh, k: sum(e[1] * k for e in sh) + sum(fixed(sh)) - sum(fade(e) for e in sh[:-1])
    extended = {e[0] for e in EDIT if e[3]}
    dropped = []
    if not only:
        for name in DROP:
            if total(shots, 1.0 if name in extended else MIN_STRETCH) <= duration:
                if name in extended:
                    continue   # (the extended shots that fit at full length stay; the standard ones are judged next)
                break
            shots = [e for e in shots if e[0] != name]
            dropped.append(name)
    k = (duration - sum(fixed(shots)) + sum(fade(e) for e in shots[:-1])) / sum(e[1] for e in shots)
    plan, t, xf_in, carry = [], 0.0, 0.0, 0.0
    for e, fx, extra in zip(shots, fixed(shots), after(shots)):
        name, d, card = e[0], e[1], e[2]
        want = (d * k + fx) * fps + carry   # (frames, with what the shots before lost or gained to rounding)
        frames = max(2, round(want)); carry = want - frames
        dur = frames / fps
        # xf: the crossfade in from the shot before; move: the part of the shot over which its camera moves (then it holds)
        plan.append({'name': name, 'dur': dur, 'frames': frames, 'start': t, 'card': card, 'xf': xf_in, 'move': min(1.0, (d * k + extra) / dur)})
        xf_in = fade(e)
        t += dur - xf_in
    end = plan[-1]['start'] + plan[-1]['dur']
    if min(s['dur'] for s in plan) < 2 * XF + 0.3:
        print(f'note: at {duration:g} s the shortest shot is {min(s["dur"] for s in plan):.1f} s; the crossfades will eat most of it')
    cards, skipped = [], []
    for i, s in enumerate(plan):
        if not s['card']:
            continue
        if s['card'] == 'title':
            a, b, f = s['start'] + 0.43 * s['dur'], end, 1.2
        else:
            xf_out = plan[i + 1]['xf'] if i + 1 < len(plan) else XF
            a, b = s['start'] + (0.9 if i == 0 else s['xf'] + 0.1), s['start'] + s['dur'] - max(0.5, xf_out - 0.1)   # (gone as the next shot fades in)
            f = 0.6
            if b - a < MIN_CAPTION:
                skipped.append(s['card'])
                continue
        cards.append({'card': s['card'], 'in': a, 'out': b, 'fade': min(f, (b - a) / 3)})
    return plan, cards, end, k, dropped, skipped


def build_site(work):
    """A copy of the game with one line added that lets the scripts reach its insides (window.__T)."""
    site = os.path.join(work, 'site')
    os.makedirs(site, exist_ok=True)
    src = open(os.path.join(GAME, 'index.html'), encoding='utf-8').read()
    anchor = 'setLang(LANG); updateNutHUD(); syncButtons(); frame();'
    if src.count(anchor) != 1:
        die("index.html has changed where the trailer hooks in (the line 'setLang(LANG); updateNutHUD(); syncButtons(); frame();')")
    hook = ("window.__T = new Proxy({}, { get: (_, k) => typeof k === 'string' ? eval(k) : undefined, "
            "set: (_, k, __v) => { eval(k + ' = __v'); return true; } });\n")
    open(os.path.join(site, 'index.html'), 'w', encoding='utf-8').write(src.replace(anchor, hook + anchor))
    for d in ('models', 'textures'):   # (the game's files it loads: the cat's model; the synagogue's parochet and marble, with its hall)
        link = os.path.join(site, d)
        if os.path.islink(link) or os.path.exists(link):
            os.remove(link)
        os.symlink(os.path.join(GAME, d), link)
    return site


def serve(site, port):
    if not port:
        with socket.socket() as s:
            s.bind(('127.0.0.1', 0))
            port = s.getsockname()[1]
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1', '--directory', site],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try:
            socket.create_connection(('127.0.0.1', port), timeout=0.2).close()
            return srv, port
        except OSError:
            time.sleep(0.1)
    srv.kill()
    die(f'could not serve the game on port {port}')


def node(script, *args, env=None):
    subprocess.run(['node', os.path.join(HERE, script), *args], check=True, cwd=HERE, env=env)


def contact_sheets(work, plan):
    """The stills tiled four shots to a sheet, first / middle / last frame across."""
    st = os.path.join(work, 'stills')
    for g in range(0, len(plan), 4):
        rows = [(i, s['name']) for i, s in enumerate(plan[g:g + 4], g)]
        ins, filt = [], []
        for r, (i, n) in enumerate(rows):
            for c in 'abc':
                ins += ['-i', os.path.join(st, f'{i:02d}-{n}-{c}.jpg')]
            filt.append(f'[{3 * r}:v]scale=640:-2[a{r}];[{3 * r + 1}:v]scale=640:-2[b{r}];[{3 * r + 2}:v]scale=640:-2[c{r}];[a{r}][b{r}][c{r}]hstack=3[r{r}]')
        filt.append(''.join(f'[r{r}]' for r in range(len(rows))) + (f'vstack={len(rows)}[o]' if len(rows) > 1 else 'null[o]'))
        out = os.path.join(st, f'sheet-{g // 4 + 1}.jpg')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *ins, '-filter_complex', ';'.join(filt), '-map', '[o]', '-q:v', '3', out], check=True)
        print('  ' + out)


def assemble(work, plan, cards, total, w, h, fps, crf, out, silent, best=False, codec='h264', music=None, ambient=1.0, poster=None):
    """The clips joined (crossfaded, or cut where a shot's xf is 0), the cards over them, the sound under them. With `music` (a WAV
    the length of the cut) the game's own sound, at `ambient`, is mixed under it. With `poster` (a time, from choose_poster) the frame
    at that time goes first, before the film, and the sound starts a frame later with it."""
    args = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-stats', '-y']
    for s in plan:
        args += ['-i', os.path.join(work, 'clips', s['name'] + '.mp4')]
    for c in cards:
        args += ['-loop', '1', '-framerate', str(fps), '-t', f'{total:.3f}', '-i', os.path.join(work, 'cards', c['card'] + '.png')]
    if not silent:
        args += ['-i', os.path.join(work, 'audio.wav')]
        if music:
            args += ['-i', music]
    n, A = len(plan), len(plan) + len(cards)
    g = [f'[{i}:v]settb=AVTB,fps={fps},format=yuv444p,setsar=1,setpts=PTS-STARTPTS[v{i}]' for i in range(n)]   # (square pixels: concat wants them alike)
    prev = 'v0'
    for k in range(1, n):
        if plan[k]['xf'] > 0:
            g.append(f"[{prev}][v{k}]xfade=transition=fade:duration={plan[k]['xf']}:offset={plan[k]['start']:.3f}[x{k}]")
        else:   # (a cut, on the frame)
            g.append(f"[{prev}][v{k}]concat=n=2:v=1:a=0,settb=AVTB,fps={fps}[x{k}]")   # (its rate and time base set again, as xfade needs them)
        prev = f'x{k}'
    g.append(f'[{prev}]trim=0:{total:.3f},format=yuv444p[base]')
    prev = 'base'
    for j, c in enumerate(cards):
        a, b, f = c['in'], c['out'], c['fade']
        g.append(f'[{n + j}:v]scale={w}:{h},format=rgba,fade=t=in:st={a:.3f}:d={f:.2f}:alpha=1,fade=t=out:st={b - f:.3f}:d={f:.2f}:alpha=1[c{j}]')
        g.append(f"[{prev}][c{j}]overlay=enable='between(t,{a:.3f},{b:.3f})':format=auto[o{j}]")
        prev = f'o{j}'
    vf = fade_out(total)
    pix = 'yuv420p10le' if codec == 'hevc' else 'yuv420p'
    fades = f'[{prev}]fade=t=in:st=0:d={FADE_IN},fade=t=out:st={total - vf:.3f}:d={vf:.2f}'
    end = total
    if poster is None:
        g.append(f'{fades},format={pix}[vout]')
    else:
        # the frame at `poster` just as the encoder would get it, kept raw (a pass that only decodes up to it), then put first
        g.append(f'{fades},format=yuv444p[film]')
        k, still = round(poster * fps), os.path.join(work, 'poster.yuv')
        print(f'  poster: the frame at {k / fps:.2f} s, put first')
        subprocess.run([*args, '-filter_complex', ';'.join(g + [f'[film]trim=start_frame={k}:end_frame={k + 1}[p]']), '-map', '[p]',
                        '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'yuv444p', still], check=True)
        P = A + (0 if silent else 2 if music else 1)   # (after the sound, so the sound's inputs keep their numbers)
        args += ['-f', 'rawvideo', '-pixel_format', 'yuv444p', '-video_size', f'{w}x{h}', '-framerate', str(fps), '-i', still]
        # (the film a frame later, the still laid over the frame added before it; concat would not do, as it takes a one-frame
        # segment to last no time at all)
        g.append(f'[{P}:v]setsar=1,format=yuv444p[still];[film]tpad=start=1:start_mode=add:color=black[later];'
                 f'[later][still]overlay=eof_action=pass:repeatlast=0:format=yuv444,format={pix}[vout]')
        end = total + 1 / fps
    maps = ['-map', '[vout]']
    if not silent:
        af = min(2.5, total * 0.08)
        src = f'[{A}:a]'
        if music:   # (the game's sound under the music: both from the first sample, so the cuts stay on the beat)
            g.append(f'[{A}:a]atrim=0:{total:.3f},asetpts=PTS-STARTPTS,aresample=48000,volume={ambient}[amb];'
                     f'[{A + 1}:a]atrim=0:{total:.3f},asetpts=PTS-STARTPTS,aresample=48000[mus];[mus][amb]amix=inputs=2:duration=first:normalize=0[mix]')
            src = '[mix]'
        g.append(f'{src}atrim=0:{total:.3f},asetpts=PTS-STARTPTS,acompressor=threshold=0.05:ratio=2.5:attack=20:release=400,'
                 f'loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=in:st=0:d=0.8,afade=t=out:st={total - af:.3f}:d={af:.2f},aresample=48000'
                 + ('' if poster is None else f',adelay=delays={round(48000 / fps)}S:all=1') + '[aout]')   # (a frame's worth of samples)
        maps += ['-map', '[aout]', '-c:a', 'aac', '-b:a', '320k' if best else '256k']
    if codec == 'hevc':   # (10-bit HEVC, tagged hvc1 so QuickTime and Apple's decoders take it; any size up to 8K)
        venc = ['-c:v', 'libx265', '-preset', 'slow', '-crf', str(crf), '-profile:v', 'main10', '-tag:v', 'hvc1',
                '-x265-params', f'keyint={2 * fps}:min-keyint={fps}:colorprim=bt709:transfer=bt709:colormatrix=bt709:log-level=error']
    else:
        venc = ['-c:v', 'libx264', '-preset', 'slower' if best else 'slow', *(['-tune', 'film'] if best else []), '-crf', str(crf), '-profile:v', 'high',
                '-g', str(2 * fps)]
    args += ['-filter_complex', ';'.join(g), *maps, *venc, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
             '-pix_fmt', pix, '-r', str(fps), '-movflags', '+faststart', '-t', f'{end:.3f}', out]
    subprocess.run(args, check=True)


def main():
    ap = argparse.ArgumentParser(description='Make a Kashtan trailer of any size and length.',
                                 formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    ap.add_argument('--size', default='1920x1080', help='WIDTHxHEIGHT of the video, or 720p, 1080p, 1440p, 4k')
    ap.add_argument('--duration', type=float, default=60, help='length in seconds')
    ap.add_argument('--fps', type=int, default=30, help='frames per second: 30, or 60 for smoother motion (twice the frames to draw); not 30 goes in the name, e.g. -60fps')
    ap.add_argument('--supersample', type=float, help='draw each frame this many times larger (1 to 2) and scale it down; capped so the '
                    'drawn frame fits the largest WebGL buffer Chrome grants (7680x4320 worth of pixels) '
                    '(sharper leaves; default 2 up to 1440p, 1 above)')
    ap.add_argument('--best', action='store_true', help='highest quality: supersample 2 at any size, CRF 12 with x264 preset slower and '
                    'film tuning, 320 kbit/s audio (for a master; slow, and a big file)')
    ap.add_argument('--codec', choices=['h264', 'hevc'], help='h264 (plays everywhere) or hevc (10-bit, for frames larger than 4096x2304; '
                    'default: h264, or hevc for frames too large for H.264 to play on most machines)')
    ap.add_argument('--crf', type=int, default=16, help='x264 quality: lower is better and bigger (16 is near transparent, 20 is lighter)')
    ap.add_argument('--shots', help='only these shots, comma-separated, in the usual order (default: chosen to fit the duration)')
    ap.add_argument('--list-shots', action='store_true', help="list this film\u2019s shots and exit")
    ap.add_argument('--silent', action='store_true', help='no soundtrack (skips the real-time sound pass)')
    poster_args(ap)
    ap.add_argument('--stills', action='store_true', help='only draw the first, middle and last frame of each shot, and tile them')
    ap.add_argument('--progress', action='store_true', help='now and then, how far the drawing has got and when it will finish')
    ap.add_argument('--out', help='output file (default: kashtan-trailer-WxH-LAYOUT-Ns.mp4 here)')
    ap.add_argument('--work', default=os.path.join(HERE, 'work'), help='folder for the intermediate files')
    ap.add_argument('--port', type=int, default=0, help='port to serve the game on (default: any free one)')
    a = ap.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(line_buffering=True)

    if a.list_shots:
        plan, _, total, k, dropped, skipped = plan_edit(a.duration, a.fps)
        print(f'trailer: {len(plan)} shots, {total:.1f} s, each at {k:.2f}x its usual length')
        for s in plan:
            print(f'  {s["name"]:<12} {s["dur"]:.2f} s  starts at {s["start"]:.2f} s  ({"dissolve" if s["xf"] else "cut"})')
        return

    presets = {'720p': (1280, 720), '1080p': (1920, 1080), '1440p': (2560, 1440), '4k': (3840, 2160), '2160p': (3840, 2160)}
    try:
        w, h = presets.get(a.size.lower()) or tuple(int(v) for v in a.size.lower().split('x'))
    except ValueError:
        die(f'--size {a.size}: want WIDTHxHEIGHT, e.g. 1920x1080')
    if w % 2 or h % 2:
        w, h = w + w % 2, h + h % 2
        print(f'note: H.264 wants even sizes; making it {w}x{h}')
    if a.duration < 8:
        die('--duration: at least 8 seconds')
    ss = a.supersample or (2 if a.best or w * h <= 2560 * 1440 else 1)
    if not 1 <= ss <= 2:
        die('--supersample: between 1 and 2')
    # Chrome gives a WebGL canvas no more than 7680x4320 worth of pixels; asked for more it quietly hands back a smaller buffer, and
    # three.js, still drawing to the whole canvas, crops every frame to its lower left. So the frame is drawn no larger than that.
    cap = math.floor(math.sqrt(MAX_DRAWN / (w * h)) * 100) / 100
    if ss > cap:
        if a.supersample:
            print(f'note: --supersample {ss:g} at {w}x{h} would draw more than Chrome allows; using {cap:g}')
        ss = max(1.0, cap)
    if int(w * ss) * int(h * ss) > MAX_DRAWN:
        die(f'{w}x{h} is too large to draw in Chrome (at most {MAX_DRAWN} pixels a frame)')
    codec = a.codec or ('hevc' if w > 4096 or h > 2304 or w * h > 4096 * 2304 else 'h264')
    if codec == 'hevc' and not a.codec:
        print(f'note: {w}x{h} is larger than H.264 plays on most machines (4096x2304); encoding HEVC (10-bit) instead')
    crf = (14 if codec == 'hevc' else 12) if a.best and a.crf == 16 else a.crf   # (x265 CRF 14 is about x264's 12)
    if abs(w / h - 16 / 9) > 0.02:
        print(f'note: the shots are framed for 16:9; at {w}x{h} the same views are cropped or widened')
    for tool in ('node', 'ffmpeg'):
        if not shutil.which(tool):
            die(f'{tool} is not installed')
    if not os.path.exists(os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')):
        die('Google Chrome not found (set CHROME=/path/to/chrome)')

    only = [s.strip() for s in a.shots.split(',')] if a.shots else None
    plan, cards, total, k, dropped, skipped = plan_edit(a.duration, a.fps, only)
    poster = choose_poster(a, total, a.fps, poster_time(plan, cards, total, a.fps))
    layout = 'scope' if w / h > 2.1 else 'landscape' if w > h else 'square' if w == h else 'portrait'
    out = os.path.abspath(a.out or os.path.join(HERE, f'kashtan-trailer-{w}x{h}{rate_tag(a.fps)}-{layout}-{round(a.duration)}s.mp4'))
    work = os.path.abspath(a.work)
    print(f'{w}x{h} {layout} at {a.fps} fps, drawn at {int(w * ss)}x{int(h * ss)}; {total:.1f} s, {len(plan)} shots, each at {k:.2f}x its usual length')
    if dropped:
        print('  left out to fit: ' + ', '.join(dropped))
    if skipped:
        print('  captions too short to read, left out: ' + ', '.join(skipped))
    if k > 2:
        print('  note: that is slow going; for a long trailer consider --fps 30 and a longer EDIT in make_trailer.py')
    print('  ' + '  '.join(f"{s['name']} {s['dur']:.1f}" for s in plan))

    for sub in ('clips', 'cards', 'stills'):
        shutil.rmtree(os.path.join(work, sub), ignore_errors=True)
    os.makedirs(work, exist_ok=True)
    site = build_site(work)
    srv, port = serve(site, a.port)
    env = {**os.environ, 'TRAILER_PROGRESS': '1'} if a.progress else None   # (--progress: render.mjs then reports how far the drawing has got)
    json.dump({'width': w, 'height': h, 'fps': a.fps, 'supersample': ss, 'port': port, 'site': site, 'xf': XF, 'total': total,
               'layout': layout, 'jpegq': 0.97 if a.best else 0.94, 'shots': plan, 'cards': cards}, open(os.path.join(work, 'plan.json'), 'w'), indent=1)
    t0 = time.time()
    try:
        if a.stills:
            print('\nstills')
            node('render.mjs', 'stills', work, env=env)
            contact_sheets(work, plan)
            return
        print('\npictures')
        node('render.mjs', 'render', work, env=env)
        if not a.silent:
            print('\nsound')
            node('audio.mjs', work)
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', os.path.join(work, 'audio.webm'), '-c:a', 'pcm_s16le',
                            os.path.join(work, 'audio.wav')], check=True)
        print('\nwords')
        node('cards.mjs', work)
        print('\ntogether')
        assemble(work, plan, cards, total, w, h, a.fps, crf, out, a.silent, a.best, codec, poster=poster)
    finally:
        srv.terminate()
    mb = os.path.getsize(out) / 1e6
    print(f'\n{out}\n{w}x{h}, {total:.1f} s, {mb:.0f} MB, made in {time.time() - t0:.0f} s')


if __name__ == '__main__':
    main()
