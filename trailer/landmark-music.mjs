// The landmarks' music (make_landmarks.py), each original, four beats to the bar, on its film's bars and played by synthesized instruments
// in Chrome's Web Audio, offline: the same every run, and on the cut's bars to the sample (bar 0 is the video's first frame).
//   St. Gertrude's (72 a minute, a bar 3⅓ s): organ music in the manner of Bach, in D minor, on a full organ, and the tower's bells.
//     Winter: the bells; flourishes down and up between great chords over the 32' (D minor, a diminished seventh, D minor), as the camera
//     climbs to the cross; then a prelude in sixteenths over a pedal point on D. Spring: a chorale in F, its tune in the pedal's trumpets,
//     the manual running over it. Summer: a trio, the right hand on a cornet, the left answering it a bar later, the pedal detached; the
//     white night on soft flutes. Autumn: back in D minor, the bass stepping down D C B♭ A under four voices, the stops added, up to the
//     dominant and a diminished seventh flung over it. Winter at night: the full organ, the chorale's close, the last chord turned to D
//     major, held, the bells over it
//   the Great Choral Synagogue (76 a minute, a bar 3.16 s): a violin over strings and a harp, in D in the freygish mode (D E♭ F♯ G A B♭ C).
//     Winter: the cellos' drone at dawn, the harp, the violin's tune; spring: in G minor, warmer, the harp running under it; summer: in D
//     major, lilting, the white night quiet; autumn: the tune again, an octave up, pressing; winter at night: its close, low and soft, and
//     a last chord of D held under the end card
//   node landmark-music.mjs WORK          -> plan.music.out (WORK/music.wav)
//   node landmark-music.mjs WORK --midi   -> WORK/midi-events.json (the same notes, for FluidSynth via make_landmarks.py --synth fluidsynth)
import fs from 'fs';
import path from 'path';
import { HERE, loadPlan, loadPuppeteer, launch } from './lib.mjs';

const WORK = process.argv[2] || path.join(HERE, 'work', 'church'), midi = process.argv.includes('--midi'), plan = loadPlan(WORK), M = plan.music;

async function synth({ film, bpm, beats, bars, tail, midi }){
  const SR = 48000, BEAT = 60 / bpm, BAR = beats * BEAT, LEN = bars * BAR + tail + 0.5, CH_ = film === 'church';
  const ctx = midi ? null : new OfflineAudioContext(2, Math.ceil(LEN * SR), SR);
  let seed = CH_ ? 1864 : 1871; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const mtof = m => 440 * 2 ** ((m - 69) / 12), at = (bar, beat = 0) => bar * BAR + beat * BEAT, hum = () => (midi ? 0 : (rnd() - 0.5) * 0.008);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const events = []; const push = (t, m, v, d, i) => events.push({ t: Math.max(0, t), m, v, d: Math.max(0.05, d), i });
  // the room: a church's long ring (or a hall's), a gentle compressor over everything
  const master = midi ? null : ctx.createGain(), comp = midi ? null : ctx.createDynamicsCompressor();
  if (!midi){ comp.threshold.value = -16; comp.ratio.value = 2; comp.attack.value = 0.02; comp.release.value = 0.4; comp.knee.value = 12;
    master.connect(comp); comp.connect(ctx.destination); }
  const RT = CH_ ? 5.2 : 3.2, rev = midi ? null : ctx.createConvolver();
  if (!midi){ const n = Math.floor(SR * RT), b = ctx.createBuffer(2, n, SR);
    for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++){ const k = i / n; lp += ((rnd() * 2 - 1) - lp) * (0.5 - 0.4 * k); d[i] = lp * Math.exp(-i / SR / (RT / 5.5)) * Math.min(1, i / (SR * 0.02)); } }
    rev.buffer = b; }
  const revG = midi ? null : ctx.createGain(); if (!midi){ revG.gain.value = CH_ ? 0.62 : 0.5; rev.connect(revG); revG.connect(master); }
  const bus = (g, send) => { const n = ctx.createGain(); n.gain.value = g; n.connect(master); const s = ctx.createGain(); s.gain.value = send; n.connect(s); s.connect(rev); return n; };
  const noise = midi ? null : ctx.createBuffer(1, SR * 2, SR); if (!midi){ const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const osc = (type, f, t0, t1, out, detune = 0) => { const o = ctx.createOscillator(); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type); o.frequency.value = f; o.detune.value = detune; o.connect(out); o.start(t0); o.stop(t1); return o; };
  const pan = (p, out) => { const n = ctx.createStereoPanner(); n.pan.value = clamp(p, -1, 1); n.connect(out); return n; };
  const hit = (t, out, v, tau) => { const g = ctx.createGain(); g.connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, tau); return g; };
  const noiseHit = (t, out, type, f, q, v, tau, len = 0.4) => { const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(); s.buffer = noise; bf.type = type; bf.frequency.value = f; bf.Q.value = q;
    s.connect(bf); bf.connect(hit(t, out, v, tau)); s.start(t, rnd() * 1.5); s.stop(t + len); };
  const play = (mel, bar0, fn) => { let b = 0; for (const [m, d] of mel){ if (m) fn(Math.max(0, at(bar0, b) + hum()), m, d * BEAT, b); b += d; } };
  const harm = (bar0, seq, fn) => { let b = 0; for (const [c, d] of seq){ fn(at(bar0, b), c, d * BEAT, b); b += d; } };
  // a chord's voices under a tune: the chord's tones below the melody note, alto and tenor, and the bass on its root
  const voices = (pcs, m, root, lo = 52) => { const below = []; for (let x = m - 3; x >= lo && below.length < 2; x--) if (pcs.includes(((x % 12) + 12) % 12) && (below.length === 0 || below[below.length - 1] - x >= 3)) below.push(x);
    let b = root; while (b > 50) b -= 12; while (b < 38) b += 12; return [...below, b]; };
  const report = (secs) => (buf) => { const L = buf.getChannelData(0), R = buf.getChannelData(1), N = buf.length; let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
    const k = 0.89 / peak, rms = (a, b) => { let s = 0; for (let i = Math.floor(a * SR); i < Math.min(N, b * SR); i++) s += (L[i] * L[i] + R[i] * R[i]) / 2; return Math.sqrt(s / ((b - a) * SR)) * k; };
    const db = x => (20 * Math.log10(x)).toFixed(1), parts = Object.entries(secs);
    return { k, text: 'peak ' + db(peak) + ' dBFS before normalizing; loudness (RMS) ' + parts.map(([n, b], i) => `${n} ${db(rms(at(b), at(i + 1 < parts.length ? parts[i + 1][1] : bars)))}`).join(' ') + ' dB' }; };
  let SEC;

  if (CH_){
    // ---------------- St. Gertrude's: the organ, in the manner of Bach, and the bells ----------------
    const ORG = midi ? null : bus(0.42, 0.62), PED = midi ? null : bus(0.5, 0.55), BELL = midi ? null : bus(0.55, 0.5);
    // the stops, as the harmonics each adds over the 8' pitch (a registration is their sum, one wave); the 16' and the reeds apart
    const STOP = { prin: { 1: 0.9, 2: 0.42, 3: 0.22, 4: 0.16, 5: 0.08, 6: 0.07, 8: 0.035 }, oct: { 2: 0.55, 4: 0.2, 6: 0.08, 8: 0.04 }, fift: { 3: 0.28, 6: 0.08 },
      sup: { 4: 0.38, 8: 0.1 }, mix: { 3: 0.2, 4: 0.18, 6: 0.15, 8: 0.12, 12: 0.07, 16: 0.05 }, ged: { 1: 1, 3: 0.16, 5: 0.04 }, fl4: { 2: 1, 4: 0.08, 6: 0.02 },
      cor: { 1: 0.7, 2: 0.32, 3: 0.4, 4: 0.16, 5: 0.28 } };
    const waves = {}, wave = (names) => { const key = names.join('+'); if (waves[key]) return waves[key]; const h = {}; for (const n of names) for (const [k, a] of Object.entries(STOP[n])) h[k] = (h[k] || 0) + a;
      const n = Math.max(...Object.keys(h).map(Number)) + 1, re = new Float32Array(n), im = new Float32Array(n); for (const [k, a] of Object.entries(h)) im[+k] = a; return (waves[key] = ctx.createPeriodicWave(re, im, { disableNormalization: true })); };
    const reedW = midi ? null : (() => { const n = 16, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = 1 / k ** 0.85; return ctx.createPeriodicWave(re, im, { disableNormalization: true }); })();
    // the registrations: soft (a stopped flute), the principals (8', 4'), the plenum (and the fifth, the 2', the mixture, a 16' under it),
    // the full organ (and the trumpets); the trio's two manuals; the pedal's, from the 32' up
    const REG = { soft: { w: ['ged'] }, prin: { w: ['prin', 'oct'] }, plenum: { w: ['prin', 'oct', 'fift', 'sup', 'mix'], b16: 0.45 }, full: { w: ['prin', 'oct', 'fift', 'sup', 'mix'], b16: 0.55, reed: 0.42 },
      cor: { w: ['cor', 'fl4'] }, gedfl: { w: ['ged', 'fl4'] } };
    // a pipe (two ranks a hair apart; the 16' an octave under; the reed bright through its low-pass): it speaks with a little chiff, holds, stops short
    function organ(t, m, v, dur, R, p = (m - 64) / 40){ if (midi) return push(t, m, v, dur, 'organ'); t = Math.max(0, t); const f = mtof(m), g = ctx.createGain(), o = pan(p, ORG), end = t + dur, w = wave(R.w);
      g.connect(o); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.035); g.gain.setValueAtTime(v, end); g.gain.linearRampToValueAtTime(0, end + 0.16);
      osc(w, f, t, end + 0.2, g, -1.3); osc(w, f, t, end + 0.2, g, 1.4);
      if (R.b16){ const b = ctx.createGain(); b.gain.value = R.b16; b.connect(g); osc(wave(['ged']), f / 2, t, end + 0.2, b); }
      if (R.reed){ const r = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(7000, f * 9); r.gain.value = R.reed * 0.55; lp.connect(r); r.connect(g); osc(reedW, f, t, end + 0.2, lp, 0.6); }
      noiseHit(t, o, 'bandpass', Math.min(6000, f * 3), 3, v * 0.25, 0.022, 0.07); }
    // the pedal: the 32' (two octaves under), the 16', the 8'; the trombone 16' for the full organ
    function pedal(t, m, v, dur, full = false, b32 = full){ if (midi) return push(t, m, v, dur, 'pedal'); t = Math.max(0, t); const f = mtof(m), g = ctx.createGain(), end = t + dur, o = pan(0.05, PED);
      g.connect(o); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.06); g.gain.setValueAtTime(v, end); g.gain.linearRampToValueAtTime(0, end + 0.2);
      osc(wave(['ged']), f / 2, t, end + 0.25, g); const p8 = ctx.createGain(); p8.gain.value = 0.55; p8.connect(g); osc(wave(['prin', 'oct']), f, t, end + 0.25, p8);
      if (b32){ const s = ctx.createGain(); s.gain.value = 0.9; s.connect(g); osc('sine', f / 4, t, end + 0.25, s); }
      if (full){ const r = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; r.gain.value = 0.32; lp.connect(r); r.connect(g); osc(reedW, f / 2, t, end + 0.25, lp); } }
    // a tower bell: its hum, prime, minor third, fifth, nominal and the partials over them, each dying at its own rate; the clapper's strike
    function bell(t, m, v, p = 0){ if (midi) return push(t, m, v, 6.0, 'bell'); t = Math.max(0, t); const f = mtof(m), o = pan(p, BELL);
      for (const [r, a, d] of [[0.5, 0.5, 9], [1, 0.5, 6], [1.2, 0.36, 5], [1.5, 0.2, 3.5], [2, 0.55, 4.2], [2.51, 0.16, 2.2], [3, 0.14, 1.8], [4.07, 0.1, 1.2], [5.2, 0.05, 0.7]])
        osc('sine', f * r, t, t + d * 2.2, hit(t, o, v * a, d / 2.3), (rnd() - 0.5) * 6);
      noiseHit(t, o, 'bandpass', f * 4, 1.5, v * 0.3, 0.012, 0.06); }
    // the chords, as pitch classes, and their roots for the pedal (its 8' pitch)
    const PC = { Dm: [2, 5, 9], Gm: [7, 10, 2], A7: [9, 1, 4, 7], A: [9, 1, 4], Bb: [10, 2, 5], F: [5, 9, 0], C: [0, 4, 7], C7: [0, 4, 7, 10], dim: [1, 4, 7, 10], Am: [9, 0, 4],
      E7: [4, 8, 11, 2], G7: [7, 11, 2, 5], D: [2, 6, 9], Em: [4, 7, 11], G: [7, 11, 2] };
    const ROOT = { Dm: 50, Gm: 43, A7: 45, A: 45, Bb: 46, F: 41, C: 48, C7: 48, dim: 49, Am: 45, E7: 40, G7: 43, D: 50, Em: 40, G: 43 };
    const tones = (c, lo, hi) => { const r = []; for (let m = lo; m <= hi; m++) if (PC[c].includes(((m % 12) + 12) % 12)) r.push(m); return r; };
    // a chorale's phrase in four voices: the tune, alto and tenor under it from the chord, the pedal on the root (held while the chord is)
    const chorale = (mel, hs, bar0, v, R, pv, full = false, lo = 52) => { let b = 0;
      mel.forEach(([m, d]) => { organ(at(bar0, b) + hum(), m, v, d * BEAT * 0.96, R, 0.05);
        for (let k = 0; k < d; k++){ const i = b + k, c = hs[i], t = at(bar0, i), [a, tn] = voices(PC[c], m, ROOT[c], lo);
          for (const x of [a, tn]) if (x) organ(t + hum(), x, v * 0.75, BEAT * 0.94, R, (x - 60) / 30);
          if (i === 0 || hs[i - 1] !== c){ let len = 1; while (i + len < hs.length && hs[i + len] === c) len++; pedal(t, ROOT[c], pv, len * BEAT * 0.97, full); } }
        b += d; }); };
    // sixteenths up and down a chord (lo..hi), a beat at a time: the prelude's figure
    const figure = (bar0, hs, v, R, lo, hi, shape = [0, 1, 2, 3, 4, 3, 2, 1]) => hs.forEach((c, i) => { const T = tones(c, lo, hi); for (let k = 0; k < 4; k++){ const j = shape[(i % 2) * 4 + k] % T.length; organ(at(bar0, i) + k * BEAT / 4 + hum() * 0.3, T[j], v, BEAT / 4 * 0.92, R); } });
    const run = (t, notes, v, R, step = BEAT / 4) => notes.forEach((m, k) => organ(t + k * step, m, v, step * 0.9, R));
    SEC = { winter: 0, spring: 9, summer: 17, autumn: 23, night: 28 };

    // WINTER. The bells; then the full organ: a flourish down into D minor over the 32', down again, a diminished seventh over the
    // dominant, a flourish up, and D minor again, held, as the cross comes into sight
    [[0, 0, 50], [0, 2, 57], [1, 0.5, 50]].forEach(([b, k, m], i) => bell(at(b, k), m, 0.16, i % 2 ? 0.3 : -0.3));
    run(at(0, 3), [81, 79, 77, 76], 0.07, REG.full);
    for (const m of [62, 65, 69, 74, 77, 81]) organ(at(1), m, 0.06, BEAT * 1.95, REG.full); pedal(at(1), 50, 0.1, BEAT * 1.95, true);
    run(at(1, 2), [86, 85, 82, 81, 79, 77, 76, 74], 0.07, REG.full);
    for (const m of [61, 64, 67, 70, 73, 76]) organ(at(2), m, 0.06, BEAT * 1.95, REG.full); pedal(at(2), 45, 0.1, BEAT * 1.95, true);
    run(at(2, 2), [64, 67, 70, 73, 76, 79, 82, 85], 0.07, REG.full);
    for (const m of [62, 65, 69, 74, 77, 81, 86]) organ(at(3), m, 0.062, BEAT * 3.9, REG.full); pedal(at(3), 50, 0.11, BEAT * 3.9, true);
    // the prelude: sixteenths through the chords over a pedal point on D, the harmony tightening over it, then away
    const PRE = ['Dm', 'Dm', 'Dm', 'Dm', 'Gm', 'Gm', 'Gm', 'Gm', 'A7', 'A7', 'A7', 'A7', 'Dm', 'Dm', 'Dm', 'Dm', 'Bb', 'Bb', 'A7', 'A7'];
    figure(4, PRE, 0.048, REG.plenum, 62, 81); harm(4, [['Dm', 4], ['Gm', 4], ['A7', 4], ['Dm', 4], ['Bb', 2], ['A7', 2]], (t, c, d) => { for (const m of tones(c, 53, 61).slice(0, 2)) organ(t, m, 0.04, d * 0.97, REG.prin); });
    pedal(at(4), 50, 0.085, BAR * 4 * 0.99, false, true); pedal(at(8), 46, 0.085, BEAT * 1.95); pedal(at(8, 2), 45, 0.09, BEAT * 1.95, false, true);
    // SPRING. The chorale, in F: its tune in the pedal's trumpets, the manual running in sixteenths over it, the left hand in quavers
    const C1 = [[72, 1], [72, 1], [69, 1], [65, 1], [67, 1], [69, 1], [67, 2]], C1h = ['F', 'F', 'F', 'Dm', 'C', 'F', 'C', 'C'];
    const C2 = [[69, 1], [70, 1], [72, 1], [74, 1], [72, 1], [70, 1], [69, 2]], C2h = ['F', 'Gm', 'F', 'Bb', 'F', 'C7', 'F', 'F'];
    const C3 = [[72, 1], [74, 1], [76, 1], [77, 1], [74, 1], [72, 1], [70, 1], [69, 1]], C3h = ['Am', 'Bb', 'C', 'F', 'Bb', 'F', 'Gm', 'F'];
    const C4 = [[67, 1], [69, 1], [70, 1], [67, 1], [65, 4]], C4h = ['C', 'F', 'Gm', 'C7', 'F', 'F', 'F', 'F'];
    const CH = [...C1h, ...C2h, ...C3h, ...C4h];
    play([...C1, ...C2, ...C3, ...C4], SEC.spring, (t, m, d) => { pedal(t, m - 12, 0.115, d * 0.95, true, false); });
    figure(SEC.spring, CH, 0.056, REG.plenum, 65, 84, [0, 2, 4, 2, 1, 3, 5, 3]);
    CH.forEach((c, i) => { const T = tones(c, 53, 64); organ(at(SEC.spring, i), T[0], 0.05, BEAT * 0.45, REG.prin); organ(at(SEC.spring, i) + BEAT / 2, T[Math.min(T.length - 1, 2)], 0.045, BEAT * 0.45, REG.prin); });
    // SUMMER. A trio: the right hand on a bright cornet, the left on a flute answering it a bar later, the pedal detached under them
    const FIG = [0, 2, 4, 0, 7, 4, 0, 4, 5, 4, 2, 0, -1, 0, 2, -5], SC = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84];
    const fig = (bar, deg0, oct, v, R) => FIG.forEach((d, k) => { const i = d + deg0 + 7, m = (i >= 0 ? SC[i % 7] + 12 * Math.floor(i / 7) : SC[(i % 7 + 7) % 7] - 12) - 12 + oct; organ(at(bar) + k * BEAT / 4 + hum() * 0.3, m, v, BEAT / 4 * 0.85, R); });
    [0, 1, 4, 0].forEach((d, i) => fig(SEC.summer + i, d, 12, 0.08, REG.cor)); [0, 1, 4].forEach((d, i) => fig(SEC.summer + 1 + i, d, 0, 0.065, REG.gedfl));
    harm(SEC.summer, [['C', 4], ['Dm', 4], ['G7', 4], ['C', 4]], (t, c, d) => { for (let k = 0; k < d / BEAT; k++) pedal(t + k * BEAT, ROOT[c] + (k % 2 ? 7 : 0), 0.09, BEAT * 0.45); });
    harm(21, [['Am', 4], ['E7', 2], ['A7', 2]], (t, c, d) => { for (const m of tones(c, 57, 72)) organ(t, m, 0.048, d * 0.97, REG.soft); pedal(t, ROOT[c], 0.075, d * 0.97); });
    play([[76, 4], [74, 2], [73, 2]], 21, (t, m, d) => organ(t, m, 0.07, d * 0.95, REG.gedfl, -0.15));
    // AUTUMN. D minor again: the bass stepping down D C B♭ A under four voices, the stops added as it climbs; up to the dominant, held,
    // a diminished seventh flung up over it
    const AUT = [[81, 2], [79, 2], [77, 2], [76, 2], [74, 2], [70, 2], [69, 2], [73, 2]], AUTh = ['Dm', 'Dm', 'C', 'C', 'Bb', 'Bb', 'A', 'A', 'Bb', 'Bb', 'Gm', 'Gm', 'Dm', 'Dm', 'A7', 'A7'];
    chorale(AUT.slice(0, 4), AUTh.slice(0, 8), SEC.autumn, 0.055, REG.prin, 0.075, false, 57); chorale(AUT.slice(4), AUTh.slice(8), 25, 0.058, REG.plenum, 0.085, true, 57);
    run(at(27), [61, 64, 67, 70, 73, 76, 79, 82], 0.065, REG.full); for (const m of [61, 64, 67, 69, 73, 76]) organ(at(27, 2), m, 0.06, BEAT * 1.95, REG.full); pedal(at(27), 45, 0.11, BAR * 0.99, true);
    // WINTER, at night. The full organ: the chorale's close in D minor, and its last chord turned to D major, held, the bells over it
    chorale([[81, 1], [82, 1], [84, 1], [86, 1], [82, 1], [81, 1], [79, 1], [77, 1], [76, 1], [77, 1], [79, 1], [76, 1]], ['Dm', 'Gm', 'C', 'Dm', 'Gm', 'Dm', 'Gm', 'Dm', 'A7', 'Dm', 'Gm', 'A7'], SEC.night, 0.06, REG.full, 0.11, true, 60);
    const fin = at(31); for (const m of [62, 66, 69, 74, 78, 81, 86]) organ(fin, m, 0.062, tail + 0.3, REG.full); pedal(fin, 50, 0.12, tail + 0.3, true);
    [[0.2, 50], [0.9, 57], [1.8, 50]].forEach(([dt, m], i) => bell(fin + dt, m, 0.13, i % 2 ? 0.3 : -0.3));
  } else {
    // ---------------- the Great Choral Synagogue: a violin, strings, a harp ----------------
    const SOLO = midi ? null : bus(1, 0.38), STR = midi ? null : bus(1, 0.45), HARP = midi ? null : bus(1, 0.42);
    // the violin: two bowed voices through the body's resonances, scooping up into each note, its vibrato coming in as the note is held
    function violin(t, m, v, dur, p = -0.08){ if (midi) return push(t, m, v, dur, 'violin'); t = Math.max(0, t); const f = mtof(m), g = ctx.createGain(), end = t + dur, o = pan(p, SOLO);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.7, t + 0.08); g.gain.linearRampToValueAtTime(v, t + Math.min(0.6, dur * 0.5)); g.gain.setValueAtTime(v, Math.max(t + 0.1, end - 0.1)); g.gain.setTargetAtTime(0, end, 0.09);
      const hp = ctx.createBiquadFilter(), p1 = ctx.createBiquadFilter(), p2 = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 190; p1.type = 'peaking'; p1.frequency.value = 520; p1.Q.value = 1.1; p1.gain.value = 5; p2.type = 'peaking'; p2.frequency.value = 2700; p2.Q.value = 1.3; p2.gain.value = 6;
      lp.type = 'lowpass'; lp.frequency.value = 4400; lp.Q.value = 0.5; hp.connect(p1); p1.connect(p2); p2.connect(lp); lp.connect(g); g.connect(o);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.3 + rnd() * 0.5; lfo.connect(lg); lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + 0.22); lg.gain.linearRampToValueAtTime(f * 0.0068, t + Math.min(dur, 0.8));
      for (const dt of [-4, 5]){ const s = ctx.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f * 0.991, t); s.frequency.exponentialRampToValueAtTime(f, t + 0.09); s.detune.value = dt; lg.connect(s.frequency); s.connect(hp); s.start(t); s.stop(end + 0.6); }
      lfo.start(t); lfo.stop(end + 0.6); noiseHit(t, o, 'bandpass', 3200, 0.8, v * 0.25, 0.04, 0.15); }
    // strings under it: three saws a few cents apart through a soft low-pass, slow to come in
    function bow(t, m, v, dur, cut = 1400, p = (m - 55) / 30){ if (midi) return push(t, m, v, dur, 'bow'); t = Math.max(0, t); const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter(), stop = t + dur + 0.9; lp.type = 'lowpass'; lp.frequency.value = Math.min(cut, f * 6); lp.Q.value = 0.4;
      lp.connect(g); g.connect(pan(p, STR)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.7, dur * 0.4)); g.gain.setValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.8);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 4.8 + rnd() * 0.6; lfo.connect(lg); lg.gain.value = 5; lfo.start(t); lfo.stop(stop);
      for (const d of [-7, 0, 7]){ const s = osc('sawtooth', f, t, stop, lp, d + (rnd() - 0.5) * 4); lg.connect(s.detune); } }
    // the harp: a pluck that rings
    function harp(t, m, v, p = (m - 64) / 30){ if (midi) return push(t, m, v, 2.5, 'harp'); t = Math.max(0, t); const f = mtof(m), o = pan(p, HARP), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.setTargetAtTime(f * 2, t, 0.25);
      lp.connect(hit(t, o, v, 1.1 * Math.pow(0.5, (m - 60) / 30))); osc('triangle', f, t, t + 3.5, lp); osc('sine', f * 2, t, t + 1.5, hit(t, o, v * 0.15, 0.3)); }
    // the chords: freygish on D (D, E♭, Gm, Cm), G minor, B♭, D major's
    const CHD = { D: [38, [62, 66, 69]], Eb: [39, [63, 67, 70]], Gm: [43, [62, 67, 70]], Cm: [36, [60, 63, 67]], D7: [38, [60, 66, 69]], Bb: [46, [62, 65, 70]], Bm: [47, [62, 66, 71]], G: [43, [62, 67, 71]], A: [45, [61, 64, 69]] };
    // under the tune: the strings holding each chord, the cellos and basses on its root; the harp up and down it in quavers (or not)
    const under = (bar0, seq, { v = 1, arp = true, hv = 0.05 } = {}) => harm(bar0, seq, (t, c, d) => { const [r, ch] = CHD[c];
      for (const m of ch) bow(t, m - 12, 0.0042 * v, d * 0.98, 1100); bow(t, r, 0.007 * v, d * 0.98, 700, 0.25); bow(t, r - 12, 0.004 * v, d * 0.98, 400, 0.2);
      if (arp){ const tones = [r + 12, ...ch, ch[0] + 12, ch[1] + 12, ch[2] + 12, ...ch.slice().reverse()]; for (let k = 0; k < d / BEAT * 2; k++) harp(t + k * BEAT / 2 + hum(), tones[k % tones.length], hv * (k % 4 ? 0.75 : 1)); } });
    const A1 = [[69, 2], [70, 1], [69, 0.5], [67, 0.5], [66, 1.5], [67, 0.5], [63, 1], [62, 1]], A1h = [['D', 4], ['Eb', 2], ['D', 2]];
    const A2 = [[74, 1.5], [72, 0.5], [70, 1], [69, 1], [67, 1], [69, 0.5], [70, 0.5], [69, 2]], A2h = [['Gm', 4], ['D', 4]];
    const A3 = [[69, 1], [74, 1], [75, 1.5], [74, 0.5], [72, 1], [70, 1], [69, 2]], A3h = [['Cm', 4], ['D', 4]];
    const A4 = [[67, 1], [70, 0.5], [69, 0.5], [66, 1], [62, 1]], A4h = [['Gm', 2], ['Eb', 1], ['D', 1]];
    SEC = { winter: 0, spring: 8, summer: 15, autumn: 21, night: 26 };
    // WINTER. Dawn: the cellos' drone on D and its fifth, the harp up the chord; the violin's tune, its answer, its close
    bow(at(0), 38, 0.009, BAR * 1.95, 600, 0.2); bow(at(0), 45, 0.006, BAR * 1.95, 700, 0.3); [50, 54, 57, 62, 66, 69].forEach((m, k) => harp(at(0, k * 0.5) + hum(), m, 0.045));
    play([...A1, ...A2, ...A3, ...A4], 1, (t, m, d) => violin(t, m, 0.05, d * 0.97));
    under(1, [...A1h, ...A2h, ...A3h, ...A4h], { v: 0.8, arp: false }); harm(1, [...A1h, ...A2h, ...A3h, ...A4h], (t, c, d) => harp(t, CHD[c][0] + 12, 0.05));
    // SPRING. G minor, warmer: the harp running under it, B♭ and E♭ on the way, a half close on D
    const B = [[74, 2], [79, 1], [78, 1], [75, 1.5], [74, 0.5], [72, 1], [70, 1], [69, 1], [70, 1], [72, 1], [74, 1], [74, 3], [0, 1], [70, 1], [72, 1], [74, 1.5], [75, 0.5], [77, 2], [75, 1], [74, 1], [72, 2], [69, 2]];
    play(B, SEC.spring, (t, m, d) => violin(t, m, 0.055, d * 0.97));
    under(SEC.spring, [['Gm', 2], ['D7', 2], ['Cm', 2], ['Gm', 2], ['D', 2], ['D7', 2], ['Gm', 4], ['Bb', 2], ['Eb', 2], ['Bb', 2], ['Gm', 2], ['Cm', 2], ['D', 2]], { hv: 0.045 });
    // SUMMER. D major, lilting: the harp in quavers, the strings light; the white night quiet, the violin far off
    const C = [[78, 1], [76, 0.5], [78, 0.5], [81, 1], [78, 1], [76, 1], [74, 1], [71, 2], [67, 1], [69, 0.5], [71, 0.5], [74, 1], [71, 1], [69, 1], [66, 1], [64, 2]];
    play(C, SEC.summer, (t, m, d) => violin(t, m, 0.05, d * 0.95));
    under(SEC.summer, [['D', 4], ['Bm', 4], ['G', 4], ['A', 4]], { v: 0.8, hv: 0.05 });
    play([[66, 1], [69, 1], [74, 1.5], [73, 0.5], [74, 3]], 19, (t, m, d) => violin(t, m, 0.032, d * 0.97));
    under(19, [['G', 2], ['A', 2], ['D', 4]], { v: 0.55, hv: 0.03 });
    // AUTUMN. The tune again, an octave up, pressing; the strings fuller
    const AU = [[81, 2], [82, 1], [81, 0.5], [79, 0.5], [78, 1.5], [79, 0.5], [75, 1], [74, 1], [86, 1.5], [84, 0.5], [82, 1], [81, 1], [79, 1], [81, 0.5], [82, 0.5], [81, 2], [79, 1], [82, 1], [81, 1], [79, 1]];
    play(AU, SEC.autumn, (t, m, d) => { violin(t, m, 0.05, d * 0.97); });
    under(SEC.autumn, [['D', 4], ['Eb', 2], ['D', 2], ['Gm', 4], ['Cm', 2], ['D', 2], ['Gm', 2], ['Eb', 2]], { v: 1.25, hv: 0.045 });
    // WINTER, at night. The close, low and soft; the last chord of D held under the end card, the harp rolling it once more
    play([...A3, [67, 1], [70, 1], [69, 1], [67, 1], [66, 1.5], [63, 0.5], [62, 2]], SEC.night, (t, m, d) => violin(t, m, 0.042, d * 0.97));
    under(SEC.night, [['Cm', 4], ['Gm', 2], ['D', 2], ['Gm', 2], ['Cm', 2], ['Eb', 2], ['D', 2]], { v: 0.7, arp: false });
    const fin = at(29, 2); for (const m of [38, 45, 50, 54, 57, 62, 66]) bow(fin, m, m < 46 ? 0.006 : 0.004, BAR * 0.5 + tail, 900); [38, 45, 50, 54, 57, 62, 66, 69, 74].forEach((m, k) => harp(fin + k * 0.09, m, 0.04));
  }

  if (midi) return events;
  const buf = await ctx.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), N = buf.length, rep = report(SEC)(buf), k = rep.k;
  // 16-bit WAV, 48 kHz stereo
  const out = new DataView(new ArrayBuffer(44 + N * 4)), str = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); out.setUint32(4, 36 + N * 4, true); str(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true);
  out.setUint32(24, SR, true); out.setUint32(28, SR * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, N * 4, true);
  for (let i = 0; i < N; i++){ out.setInt16(44 + i * 4, Math.round(clamp(L[i] * k, -1, 1) * 32767), true); out.setInt16(46 + i * 4, Math.round(clamp(R[i] * k, -1, 1) * 32767), true); }
  const u8 = new Uint8Array(out.buffer); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return [btoa(s), rep.text];
}

const puppeteer = await loadPuppeteer();
const browser = await launch(puppeteer, WORK, 'music', { width: 400, height: 300 });
const page = await browser.newPage();
const t0 = Date.now();
if (midi){
  // the same composition, as notes: WORK/midi-events.json for make_landmarks.py's FluidSynth path (--synth fluidsynth)
  const events = await page.evaluate(synth, { film: M.film, bpm: M.bpm, beats: M.beats || 4, bars: M.bars, tail: M.tail, midi: true });
  fs.writeFileSync(path.join(WORK, 'midi-events.json'), JSON.stringify(events));
  await browser.close();
  console.log(`  ${M.film}: ${events.length} notes for FluidSynth, ${((Date.now() - t0) / 1000).toFixed(1)} s to collect`);
} else {
  const [b64, report] = await page.evaluate(synth, { film: M.film, bpm: M.bpm, beats: M.beats || 4, bars: M.bars, tail: M.tail });
  fs.writeFileSync(M.out, Buffer.from(b64, 'base64'));
  await browser.close();
  console.log(`  ${M.film}: ${M.bars} bars of ${M.beats || 4} at ${M.bpm} a minute, ${((Date.now() - t0) / 1000).toFixed(1)} s to play; ${report}`);
}
