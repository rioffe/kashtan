"""smf.py: a small reader and writer for Standard MIDI Files (format 0 and 1): enough to find a score's tracks, notes, tempo and bars, and
to write it back with its instruments changed or its tempo scaled. Used by make_seasons.py for the Mutopia Project's editions."""
import struct


def _vlq(b, i):
    v = 0
    while True:
        c = b[i]; i += 1; v = (v << 7) | (c & 0x7f)
        if not c & 0x80:
            return v, i


def _wvlq(v):
    out = [v & 0x7f]; v >>= 7
    while v:
        out.append(0x80 | (v & 0x7f)); v >>= 7
    return bytes(reversed(out))


def read(path):
    """-> {'fmt', 'div', 'tracks': [[(abs_tick, kind, data)]]}; kind 'meta' (data: (type, bytes)), 'sysex' (bytes) or the status byte (data: bytes)"""
    b = open(path, 'rb').read()
    assert b[:4] == b'MThd', 'not a MIDI file'
    fmt, ntr, div = struct.unpack('>HHH', b[8:14]); i = 8 + struct.unpack('>I', b[4:8])[0]
    tracks = []
    for _ in range(ntr):
        while b[i:i + 4] != b'MTrk':
            i += 8 + struct.unpack('>I', b[i + 4:i + 8])[0]
        n = struct.unpack('>I', b[i + 4:i + 8])[0]; j, end = i + 8, i + 8 + n; i = end
        t, run, ev = 0, None, []
        while j < end:
            d, j = _vlq(b, j); t += d; s = b[j]
            if s == 0xff:
                ty = b[j + 1]; ln, j = _vlq(b, j + 2); ev.append((t, 'meta', (ty, b[j:j + ln]))); j += ln
            elif s in (0xf0, 0xf7):
                ln, j = _vlq(b, j + 1); ev.append((t, 'sysex', b[j:j + ln])); j += ln
            else:
                if s & 0x80:
                    run = s; j += 1
                k = 1 if (run & 0xf0) in (0xc0, 0xd0) else 2
                ev.append((t, run, bytes(b[j:j + k]))); j += k
        tracks.append(ev)
    return {'fmt': fmt, 'div': div, 'tracks': tracks}


def write(m, path):
    out = [b'MThd', struct.pack('>IHHH', 6, 1 if len(m['tracks']) > 1 else m['fmt'], len(m['tracks']), m['div'])]
    for ev in m['tracks']:
        body, last = bytearray(), 0
        for t, k, d in sorted(ev, key=lambda e: e[0]):
            body += _wvlq(t - last); last = t
            if k == 'meta':
                body += bytes([0xff, d[0]]) + _wvlq(len(d[1])) + d[1]
            elif k == 'sysex':
                body += bytes([0xf0]) + _wvlq(len(d)) + d
            else:
                body += bytes([k]) + d
        if not (ev and ev[-1][1] == 'meta' and ev[-1][2][0] == 0x2f):
            body += _wvlq(0) + b'\xff\x2f\x00'
        out += [b'MTrk', struct.pack('>I', len(body)), bytes(body)]
    open(path, 'wb').write(b''.join(out))


def tempo_map(m):
    """[(tick, microseconds per quarter)], sorted; 500000 (120 a minute) until the first"""
    tm = sorted((t, int.from_bytes(d[1], 'big')) for ev in m['tracks'] for t, k, d in ev if k == 'meta' and d[0] == 0x51)
    return tm if tm and tm[0][0] == 0 else [(0, 500000)] + tm


def seconds(m, tick):
    """the time of a tick, in seconds, through the tempo map"""
    s, last_t, last_us = 0.0, 0, 500000
    for t, us in tempo_map(m):
        if t >= tick:
            break
        s += (t - last_t) * last_us / m['div'] / 1e6; last_t, last_us = t, us
    return s + (tick - last_t) * last_us / m['div'] / 1e6


def bars(m):
    """the ticks each bar starts on, by the time signatures (4/4 until the first)"""
    ts = sorted((t, d[1][0], 2 ** d[1][1]) for ev in m['tracks'] for t, k, d in ev if k == 'meta' and d[0] == 0x58) or [(0, 4, 4)]
    if ts[0][0] != 0:
        ts = [(0, 4, 4)] + ts
    end = max(t for ev in m['tracks'] for t, k, d in ev); out, t, i = [], 0, 0
    while t <= end:
        while i + 1 < len(ts) and ts[i + 1][0] <= t:
            i += 1
        out.append(t); t += m['div'] * 4 * ts[i][1] // ts[i][2]
    return out
