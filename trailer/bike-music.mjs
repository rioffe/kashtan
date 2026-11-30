// A Year on the Orlyonok's music (make_bike.py): original, on the film's bars, played by synthesized instruments in Chrome's Web Audio,
// offline: the same every run, and on the cut's bars to the sample (bar 0 is the video's first frame). 4/4 at 120 a minute, a bar 2 s.
// One tune, a ride's tune, eight bars in G major (up to the high G and the A over it, and home), with a four-bar bridge in E minor:
//   the bike against the wall (0–1): the ride's groove alone, the bass plucked on the beat, the piano's chords off it, the shaker; a bell
//     on the celesta. Spring (2–9): the flute has the tune, the clarinet answering its second half. Summer (10–17): the violins with the
//     flute an octave over them and the glockenspiel catching their first notes, the cellos under, the drums; a summer shower in its last
//     two bars, the pizzicato raindrops. The evening and the night (18–23): the bridge on the clarinet over the harp, the groove gone, then
//     the night's chords and the celesta's stars. Autumn (24–29): the tune in E minor on the clarinet, the piano dropping rain in the rain,
//     then back in G on the violins at dusk. The edge of the five blocks (30–31): everyone stops on D's seventh, as he brakes; the bell, and
//     the celesta running up into winter. Winter (32–39): the celesta and the flute, the strings round them, the shaker. The year (40–43):
//     the bridge, everyone, up through E's seventh into A major. Home (44–47): the tune's first half in A on the flute, slow, the strings
//     and the harp, the last chord ringing under the end card, the bell.
//   node bike-music.mjs WORK          -> plan.music.out (WORK/music.wav)
//   node bike-music.mjs WORK --midi   -> WORK/midi-events.json (the same notes, for FluidSynth via make_bike.py --synth fluidsynth)
import fs from 'fs';
import path from 'path';
import { HERE, loadPlan, loadPuppeteer, launch } from './lib.mjs';

const WORK = process.argv[2] || path.join(HERE, 'work', 'bike'), midi = process.argv.includes('--midi'), plan = loadPlan(WORK), M = plan.music;

async function synth({ bpm, beats, bars, tail, midi }){
  const SR = 48000, BEAT = 60 / bpm, BAR = beats * BEAT, LEN = bars * BAR + tail + 0.5, E = BEAT / 2;
  const ctx = midi ? null : new OfflineAudioContext(2, Math.ceil(LEN * SR), SR);
  let seed = 1984; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const mtof = m => 440 * 2 ** ((m - 69) / 12), at = (bar, beat = 0) => bar * BAR + beat * BEAT, hum = () => (midi ? 0 : (rnd() - 0.5) * 0.006);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const events = []; const push = (t, m, v, d, i) => events.push({ t: Math.max(0, t), m, v, d: Math.max(0.05, d), i });
  // the room: a bright small hall under everything, a gentle compressor over it
  const master = midi ? null : ctx.createGain(), comp = midi ? null : ctx.createDynamicsCompressor();
  if (!midi){ comp.threshold.value = -18; comp.ratio.value = 2.2; comp.attack.value = 0.012; comp.release.value = 0.3; comp.knee.value = 12;
    master.connect(comp); comp.connect(ctx.destination); }
  const RT = 2.2, rev = midi ? null : ctx.createConvolver();
  if (!midi){ const n = Math.floor(SR * RT), b = ctx.createBuffer(2, n, SR);
    for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++){ const k = i / n; lp += ((rnd() * 2 - 1) - lp) * (0.55 - 0.42 * k); d[i] = lp * Math.exp(-i / SR / (RT / 5.2)) * Math.min(1, i / (SR * 0.01)); } }
    rev.buffer = b; }
  const revG = midi ? null : ctx.createGain(); if (!midi){ revG.gain.value = 0.45; rev.connect(revG); revG.connect(master); }
  const bus = (g, send) => { const n = ctx.createGain(); n.gain.value = g; n.connect(master); const s = ctx.createGain(); s.gain.value = send; n.connect(s); s.connect(rev); return n; };
  const soft = (f, send) => { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = f; lp.Q.value = 0.5; lp.connect(bus(1, send)); return lp; };
  const noise = midi ? null : ctx.createBuffer(1, SR * 2, SR); if (!midi){ const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const osc = (type, f, t0, t1, out, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(out); o.start(t0); o.stop(t1); return o; };
  const pan = (p, out) => { const n = ctx.createStereoPanner(); n.pan.value = clamp(p, -1, 1); n.connect(out); return n; };
  const hit = (t, out, v, tau, att = 0.003) => { const g = ctx.createGain(); g.connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setTargetAtTime(0, t + att, tau); return g; };
  const noiseHit = (t, out, type, f, q, v, tau, len = 0.4, att = 0.003) => { const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(); s.buffer = noise; bf.type = type; bf.frequency.value = f; bf.Q.value = q;
    s.connect(bf); bf.connect(hit(t, out, v, tau, att)); s.start(t, rnd() * 1.5); s.stop(t + len); };
  // melodies as [note, beats], 0 a rest; harmonies as [chord, beats]
  const play = (mel, t0, fn, k = 0) => { let b = 0; for (const [m, d] of mel){ if (m) fn(Math.max(0, t0 + b * BEAT + hum()), m + k, d * BEAT, b); b += d; } };
  const harm = (seq, t0, fn) => { let b = 0; for (const [c, d] of seq){ fn(Math.max(0, t0 + b * BEAT), c, d * BEAT, b); b += d; } };
  const SEC = { intro: 0, spring: 2, summer: 10, evening: 18, autumn: 24, limit: 30, winter: 32, year: 40, home: 44 };
  const report = (buf) => { const L = buf.getChannelData(0), R = buf.getChannelData(1), N = buf.length; let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
    const k = 0.89 / peak, rms = (a, b) => { let s = 0; for (let i = Math.floor(a * SR); i < Math.min(N, b * SR); i++) s += (L[i] * L[i] + R[i] * R[i]) / 2; return Math.sqrt(s / ((b - a) * SR)) * k; };
    const db = x => (20 * Math.log10(x)).toFixed(1), parts = Object.entries(SEC);
    return { k, text: 'peak ' + db(peak) + ' dBFS before normalizing; loudness (RMS) ' + parts.map(([n, b], i) => `${n} ${db(rms(at(b), at(i + 1 < parts.length ? parts[i + 1][1] : bars)))}`).join(' ') + ' dB' }; };

  // ---- the instruments
  const WIND = midi ? null : bus(1, 0.3), STR = midi ? null : soft(5200, 0.4), PNO = midi ? null : soft(6000, 0.24), PZ = midi ? null : bus(1, 0.18), CEL = midi ? null : soft(7000, 0.36), HARP = midi ? null : soft(5000, 0.38);
  const DRM = midi ? null : (() => { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7500; lp.connect(bus(1, 0.1)); return lp; })();
  // the piano (as the chestnut's): a struck string's partials, the upper ones soft and dying first, the damper when the key comes up
  function piano(t, m, v, dur, p = (m - 62) / 60){ if (midi) return push(t, m, v, dur, 'piano'); t = Math.max(0, t); const f = mtof(m), o = pan(p, PNO), B = 0.00025 * 2 ** ((m - 60) / 20), ring = 2.4 * 0.5 ** ((m - 60) / 18), off = t + Math.max(0.08, dur), stop = off + 0.8;
    for (let n = 1; n <= 9; n++){ const fn = n * f * Math.sqrt(1 + B * n * n); if (fn > 6500) break; const a = v * (n === 1 ? 1 : 0.85 * n ** -1.6), g = ctx.createGain(); g.connect(o);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.005); g.gain.setTargetAtTime(a * 0.55, t + 0.005, 0.1); g.gain.setTargetAtTime(0, t + 0.2, ring / (1 + 0.45 * (n - 1))); g.gain.setTargetAtTime(0, off, 0.09);
      if (n <= 2){ const h = ctx.createGain(); h.gain.value = 0.5; h.connect(g); osc('sine', fn, t, stop, h, -0.3); osc('sine', fn, t, stop, h, 0.3); } else osc('sine', fn, t, stop, g); }
    noiseHit(t, o, 'lowpass', Math.min(2500, f * 3), 0.7, v * 0.03, 0.006, 0.05); }
  // the strings: three players a note, a band-limited bowed tone, each with a vibrato of their own
  const SW = midi ? null : (() => { const N = 36, re = new Float32Array(N), im = new Float32Array(N); for (let n = 1; n < N; n++) im[n] = n ** -1.2 * (n % 2 ? 1 : 0.8); return ctx.createPeriodicWave(re, im); })();
  function strings(t, m, v, dur, { p = 0, att = 0.3, rel = 0.6, cut = 2400, vib = 6, players = 3 } = {}){ if (midi) return push(t, m, v, dur, 'strings'); t = Math.max(0, t); const f = mtof(m), o = pan(p, STR), g = ctx.createGain(), lp = ctx.createBiquadFilter(), end = t + dur, stop = end + rel + 0.1;
    lp.type = 'lowpass'; lp.frequency.value = Math.min(cut, f * 6); lp.Q.value = 0.35; lp.connect(g); g.connect(o);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(att, dur * 0.7)); g.gain.setValueAtTime(v, Math.max(t + Math.min(att, dur * 0.7), end)); g.gain.linearRampToValueAtTime(0, end + rel);
    for (let k = 0; k < players; k++){ const s = ctx.createOscillator(), sg = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      s.setPeriodicWave(SW); s.frequency.value = f; s.detune.value = (k - (players - 1) / 2) * 4 + (rnd() - 0.5) * 2; sg.gain.value = 1 / players; s.connect(sg); sg.connect(lp);
      lfo.frequency.value = 4.9 + rnd() * 0.9; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + 0.2); lg.gain.linearRampToValueAtTime(vib, t + Math.min(0.9, Math.max(0.25, dur))); lfo.connect(lg); lg.connect(s.detune);
      s.start(t); s.stop(stop); lfo.start(t); lfo.stop(stop); } }
  const vln = (t, m, v, d) => midi ? push(t, m, v * 2.6, d, 'vln') : strings(t, m, v * 2.6, d * 1.02, { p: -0.3, att: 0.08, rel: 0.25, cut: 3400, vib: 7 });
  const cel = (t, m, v, d) => midi ? push(t, m, v * 2.6, d, 'cel') : strings(t, m, v * 2.6, d * 1.02, { p: 0.3, att: 0.12, rel: 0.35, cut: 1800, vib: 6 });
  // a held wind note: a soft attack, a vibrato coming in as it is held
  const windNote = (t, dur, v, att, out, build, vib = 10) => { const g = ctx.createGain(), end = t + dur; g.connect(out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setTargetAtTime(v * 0.85, t + att, 0.25); g.gain.setTargetAtTime(0, end, 0.05);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.0 + rnd() * 0.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + Math.min(0.25, dur * 0.5)); lg.gain.linearRampToValueAtTime(dur > 0.45 ? vib : vib * 0.2, t + Math.max(0.3, dur * 0.8)); lfo.connect(lg);
    build(g, lg, end + 0.3); lfo.start(t); lfo.stop(end + 0.3); return g; };
  // the flute: a sine and a little of its octave, a breath in it
  function flute(t, m, v, dur, p = 0.15){ if (midi) return push(t, m, v, dur, 'flute'); t = Math.max(0, t); const f = mtof(m), o = pan(p, WIND);
    windNote(t, dur, v, 0.04, o, (g, lg, stop) => { const a = osc('sine', f, t, stop, g), b = ctx.createGain(); b.gain.value = 0.14; b.connect(g); const c = osc('sine', f * 2, t, stop, b); lg.connect(a.detune); lg.connect(c.detune); });
    const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; bf.type = 'bandpass'; bf.frequency.value = f * 1.5; bf.Q.value = 1.2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.05, t + 0.04); g.gain.setTargetAtTime(v * 0.015, t + 0.05, 0.08); g.gain.setTargetAtTime(0, t + dur, 0.04);
    s.connect(bf); bf.connect(g); g.connect(o); s.start(t, rnd()); s.stop(t + dur + 0.3); }
  // the clarinet: odd harmonics, softened, dark below and brighter as it climbs
  function clar(t, m, v, dur, p = -0.1){ if (midi) return push(t, m, v, dur, 'clar'); t = Math.max(0, t); const f = mtof(m), o = pan(p, WIND);
    windNote(t, dur, v, 0.03, o, (g, lg, stop) => { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(3800, f * 4.2); lp.Q.value = 0.6; lp.connect(g);
      const s = osc('square', f, t, stop, lp); lg.connect(s.detune); const s2 = osc('sine', f, t, stop, g); lg.connect(s2.detune); }); }
  // the celesta: a little hammer on a bar over a resonator, almost a pure note, its octave there for a moment, ringing and dying away
  function celesta(t, m, v, p = 0.1){ if (midi) return push(t, m, v, 2.0, 'celesta'); t = Math.max(0, t); const f = mtof(m), o = pan(p, CEL), tau = 0.9 * 0.5 ** ((m - 84) / 24);
    osc('sine', f, t, t + tau * 6, hit(t, o, v, tau)); osc('sine', f * 2, t, t + 0.6, hit(t, o, v * 0.18, 0.1)); osc('sine', f * 3.01, t, t + 0.3, hit(t, o, v * 0.04, 0.04)); }
  // the glockenspiel: brighter, its bar's own overtone there for an instant
  function glock(t, m, v, p = -0.1){ if (midi) return push(t, m, v, 1.5, 'glock'); t = Math.max(0, t); const f = mtof(m), o = pan(p, CEL), tau = 0.7 * 0.5 ** ((m - 90) / 24);
    osc('sine', f, t, t + tau * 6, hit(t, o, v, tau)); osc('sine', f * 2.76, t, t + 0.4, hit(t, o, v * 0.1, 0.05)); }
  // the harp: a pluck that rings, darkening as it rings
  function harp(t, m, v, p = (m - 64) / 30){ if (midi) return push(t, m, v, 2.5, 'harp'); t = Math.max(0, t); const f = mtof(m), o = pan(p, HARP), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.setTargetAtTime(f * 2, t, 0.25);
    lp.connect(hit(t, o, v, 1.0 * 0.5 ** ((m - 60) / 30))); osc('triangle', f, t, t + 3.2, lp); osc('sine', f * 2, t, t + 1.4, hit(t, o, v * 0.15, 0.3)); }
  // the bass, plucked: round, gone fast
  function pizz(t, m, v, p = 0.12){ if (midi) return push(t, m, v, 0.8, 'pizz'); t = Math.max(0, t); const f = mtof(m), o = pan(p, PZ), lp = ctx.createBiquadFilter(), tau = 0.32 * 0.5 ** ((m - 40) / 24);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 7, t); lp.frequency.setTargetAtTime(f * 1.6, t, 0.05); lp.connect(hit(t, o, v, tau)); osc('triangle', f, t, t + tau * 6, lp); osc('sine', f, t, t + tau * 6, hit(t, o, v * 0.7, tau * 1.3)); }
  // the drums, soft: a felt kick, the brushes' swish, the shaker
  const kick = (t, v) => { if (midi) return push(t, 31, v, 1.0, 'kick'); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.setTargetAtTime(0, t + 0.01, 0.07); o.connect(g); g.connect(DRM); o.start(t); o.stop(t + 0.45); };
  const brush = (t, v) => { if (midi) return; noiseHit(t, pan(0.1, DRM), 'bandpass', 2400, 0.55, v, 0.08, 0.35, 0.022); };
  const shaker = (t, v) => { if (midi) return push(t, 96, v, 0.15, 'shaker'); noiseHit(t, pan(-0.2, DRM), 'bandpass', 6000, 1.2, v, 0.022, 0.1, 0.008); };

  // ---- the harmony: each chord's bass (for the plucked bass), and its notes round middle C (for the piano's chords and the strings)
  const CH = { G: [43, [59, 62, 67]], C: [48, [60, 64, 67]], D7: [38, [60, 62, 66]], D: [38, [57, 62, 66]], Dsus: [38, [57, 62, 67]], Am: [45, [60, 64, 69]], Em: [40, [59, 64, 67]],
    B7: [47, [57, 63, 66]], Cmaj7: [36, [59, 64, 67]], E7: [40, [56, 62, 64]], A: [45, [61, 64, 69]], Dd: [50, [57, 62, 66]], Bm: [47, [59, 62, 66]] };
  // the ride's groove: the bass plucked on 1 and 3 (the root, then its fifth), the piano's chord short off the beat on 2 and 4, the
  // brushes with it, the kick on 1 and 3, the shaker in quavers (louder off the beat)
  const groove = (seq, t0, { v = 1, pn = 1, bs = 1, dr = 1, kk = 1 } = {}) => harm(seq, t0, (t, c, d) => { const [r, ch] = CH[c];
    for (let q = 0; q < Math.round(d / BEAT); q++){ const tq = t + q * BEAT, b = Math.round(tq / BEAT) % 4;
      if (b % 2 === 0){ pizz(tq, b === 0 ? r : r + 7, 0.075 * v * bs); if (kk) kick(tq, 0.075 * v * dr * kk); }
      else { if (pn) for (const m of ch) piano(tq + hum(), m, 0.016 * v * pn, BEAT * 0.32); if (dr) brush(tq, 0.024 * v * dr); }
      if (dr){ shaker(tq, 0.006 * v * dr); shaker(tq + E, 0.011 * v * dr); } } });
  // the strings holding the chord under it, soft
  const pad = (seq, t0, v = 1) => harm(seq, t0, (t, c, d) => { const [r, ch] = CH[c]; for (const m of ch) strings(t, m, 0.0042 * v, d, { p: (m - 62) / 25, att: 0.5, rel: 0.7, cut: 1800, vib: 4 });
    strings(t, (r < 45 ? r + 12 : r), 0.0055 * v, d, { p: 0.3, att: 0.5, rel: 0.7, cut: 900, vib: 3 }); });
  // the harp up and down the chord in quavers
  const arp = (seq, t0, v = 1) => harm(seq, t0, (t, c, d) => { const [r, ch] = CH[c], up = [r + 12, ch[0], ch[1], ch[2], ch[0] + 12, ch[2], ch[1], ch[0]];
    for (let q = 0; q < Math.round(d / E); q++) harp(t + q * E + hum(), up[q % 8], 0.034 * v * (q % 2 ? 0.75 : 1)); });

  // ---- the tune: eight bars in G (the bars A1–A8), its first four in E minor (M1–M4), and the bridge in E minor (B1–B4)
  const A1 = [[74, 1], [71, 0.5], [74, 0.5], [79, 1.5], [78, 0.5]], A2 = [[76, 0.5], [74, 0.5], [72, 0.5], [71, 0.5], [69, 2]], A3 = [[72, 1], [69, 0.5], [72, 0.5], [78, 1.5], [76, 0.5]],
    A4 = [[74, 0.5], [72, 0.5], [71, 0.5], [69, 0.5], [67, 2]], A5 = A1, A6 = [[76, 0.5], [74, 0.5], [72, 0.5], [76, 0.5], [81, 1.5], [79, 0.5]],
    A7 = [[78, 1], [74, 0.5], [76, 0.5], [78, 0.5], [79, 0.5], [81, 0.5], [78, 0.5]], A8 = [[79, 1], [74, 0.5], [71, 0.5], [67, 2]];
  const HA = [['G', 4], ['C', 2], ['D7', 2], ['D7', 4], ['D7', 2], ['G', 2], ['G', 4], ['C', 2], ['Am', 2], ['D7', 4], ['G', 4]];
  const M1 = [[71, 1], [67, 0.5], [71, 0.5], [76, 1.5], [74, 0.5]], M2 = [[72, 0.5], [71, 0.5], [69, 0.5], [67, 0.5], [66, 2]], M3 = [[69, 1], [66, 0.5], [69, 0.5], [75, 2]], M4 = [[71, 0.5], [69, 0.5], [67, 0.5], [66, 0.5], [64, 2]];
  const HM = [['Em', 4], ['Am', 2], ['B7', 2], ['B7', 4], ['B7', 2], ['Em', 2]];
  const B1 = [[71, 1], [76, 1], [79, 1], [78, 0.5], [76, 0.5]], B2 = [[72, 1], [69, 1], [72, 1], [76, 1]], B3 = [[74, 1], [71, 1], [67, 1], [69, 0.5], [71, 0.5]], B4 = [[72, 1.5], [71, 0.5], [69, 2]];
  const HB = [['Em', 4], ['Am', 4], ['G', 4], ['C', 2], ['D', 2]];
  const TUNE = [...A1, ...A2, ...A3, ...A4, ...A5, ...A6, ...A7, ...A8];
  const GMAJ = []; for (let m = 0; m < 128; m++) if ([7, 9, 11, 0, 2, 4, 6].includes(m % 12)) GMAJ.push(m);
  const dia = (mel, steps) => mel.map(([m, d]) => [m ? GMAJ[GMAJ.indexOf(m) + steps] ?? m : 0, d]);   // (moved along G major's own notes: a sixth under is five steps down)

  // THE BIKE AGAINST THE WALL (0–1). The groove alone, quiet; a bell on the celesta, as the bike's own
  groove([['G', 4], ['D7', 4]], at(0), { v: 0.7, dr: 0.6, kk: 0 }); pad([['G', 4], ['D7', 4]], at(0), 0.5);
  celesta(at(1, 2), 90, 0.05); celesta(at(1, 2.5), 86, 0.045); celesta(at(1, 3), 90, 0.04);
  // SPRING (2–9). The flute has the tune; the clarinet answers its second half a sixth under it; the groove light
  play(TUNE, at(2), (t, m, d) => flute(t, m, 0.046, d * 0.92));
  play([[0, 16], ...dia([...A5, ...A6, ...A7, ...A8], -5)], at(2), (t, m, d) => clar(t, m, 0.022, d * 0.9));
  groove(HA, at(2), { v: 0.76, dr: 0.65, kk: 0.6 }); pad(HA, at(2), 0.5);
  // SUMMER (10–17). The violins, the flute an octave over them, the glockenspiel on the tune's first notes; the cellos under; the drums.
  // The shower in its last two bars: pizzicato raindrops, the drums down to the brushes
  play(TUNE, at(10), (t, m, d) => { vln(t, m, 0.024, d * 0.95); flute(t, m + 12, 0.028, d * 0.9); });
  play([...A1, ...A2, [0, 8], ...A5, ...A6], at(10), (t, m, d, b) => { if (b % 1 === 0) glock(t, m + 12, 0.03); });
  play([[55, 4], [52, 2], [54, 2], [54, 4], [57, 2], [55, 2], [59, 4], [57, 2], [60, 2], [57, 4], [55, 4]], at(10), (t, m, d) => cel(t, m - 12, 0.014, d * 0.97));
  groove(HA.slice(0, 9), at(10), { v: 1.12, dr: 1 }); groove([['D7', 4], ['G', 4]], at(16), { v: 0.8, dr: 0.55, kk: 0 }); pad(HA, at(10), 0.8);
  [[0.5, 86], [1.5, 81], [2.25, 90], [3.5, 84], [4.5, 86], [5.25, 83], [6, 91], [7.5, 86]].forEach(([b, m]) => pizz(at(16, b), m, 0.05, -0.3));
  // THE EVENING AND THE NIGHT (18–23). The bridge on the clarinet over the harp and the strings, the groove gone; then the night: C with its
  // seventh and D, the strings held, the celesta's stars, a pluck of the bass on each bar
  play([...B1, ...B2, ...B3, ...B4], at(18), (t, m, d) => clar(t, m - 12, 0.032, d * 0.92)); arp(HB, at(18), 0.7); pad(HB, at(18), 0.6);
  HB.forEach(([c], i) => pizz(at(18 + Math.min(i, 3), i === 4 ? 2 : 0), CH[c][0], 0.08));
  pad([['Cmaj7', 4], ['Dsus', 2], ['D', 2]], at(22), 0.8); pizz(at(22), 36, 0.08); pizz(at(23), 38, 0.08);
  [[0.5, 88], [1.5, 95], [2.25, 91], [3, 96], [4.5, 93], [5.5, 86], [6.25, 93], [7, 90]].forEach(([b, m]) => celesta(at(22, b), m, 0.035));
  // AUTUMN (24–29). The tune in E minor on the clarinet, the groove quieter; in the rain (26–27) the piano dropping rain high up; at dusk
  // (28–29) back in G on the violins, the bell on its last beat
  play([...M1, ...M2, ...M3, ...M4], at(24), (t, m, d) => clar(t, m, 0.031, d * 0.92)); groove(HM, at(24), { v: 0.68, dr: 0.55, kk: 0.5 }); pad(HM, at(24), 0.6);
  [[0.5, 83], [1.25, 87], [1.75, 78], [2.5, 81], [3.25, 83], [4, 87], [4.75, 90], [5.5, 83], [6.25, 83], [7, 88], [7.5, 79]].forEach(([b, m]) => piano(at(26, b), m, 0.02, 0.15));
  play([...A5, ...A6], at(28), (t, m, d) => { vln(t, m, 0.02, d * 0.95); }); groove([['G', 4], ['C', 2], ['Am', 2]], at(28), { v: 0.9, dr: 0.8 }); pad([['G', 4], ['C', 2], ['Am', 2]], at(28), 0.7);
  // THE EDGE OF THE FIVE BLOCKS (30–31). Everyone on D's seventh, short, as he brakes; the strings holding it, dying away; the bell on the
  // celesta, and its run up into the winter
  for (const m of [50, 57, 60, 66, 72, 78]) piano(at(30), m, 0.03, BEAT * 1.5); pizz(at(30), 38, 0.12); kick(at(30), 0.1); brush(at(30), 0.03);
  for (const m of [60, 66, 72]) strings(at(30), m, 0.006, BAR * 1.5, { p: (m - 66) / 20, att: 0.05, rel: 1.2, cut: 2000, vib: 4 }); strings(at(30), 50, 0.007, BAR * 1.8, { p: 0.3, att: 0.05, rel: 1, cut: 900, vib: 3 });
  flute(at(30), 78, 0.04, BEAT * 3);
  celesta(at(31, 1), 91, 0.045); celesta(at(31, 1.5), 86, 0.04); [79, 83, 86, 91].forEach((m, i) => celesta(at(31, 3 + i * 0.25), m, 0.035 + i * 0.004));
  // WINTER (32–39). The celesta has the tune and the flute an octave under it, the strings round them, the bass plucked, the shaker;
  // softer at night (38–39)
  play(TUNE, at(32), (t, m, d, b) => { const k = b >= 24 ? 0.75 : 1; celesta(t, m + 12, 0.05 * k); flute(t, m, 0.03 * k, d * 0.9); });
  groove(HA, at(32), { v: 0.75, pn: 0, dr: 0.7, kk: 0 }); pad(HA, at(32), 0.85); arp(HA.slice(9), at(38), 0.5);
  // THE YEAR (40–43). The bridge, everyone: the violins and the flute over them, the glockenspiel, the drums; up through E's seventh into A
  const B4up = [[71, 1], [74, 1], [76, 1], [80, 1]], HBup = [['Em', 4], ['Am', 4], ['G', 2], ['C', 2], ['E7', 4]];
  play([...B1, ...B2, ...B3, ...B4up], at(40), (t, m, d) => { vln(t, m, 0.027, d * 0.95); flute(t, m + 12, 0.028, d * 0.9); });
  play([...B1, [0, 8], ...B4up], at(40), (t, m, d) => glock(t, m + 12, 0.028));
  play([[52, 4], [57, 4], [55, 2], [52, 2], [52, 4]], at(40), (t, m, d) => cel(t, m, 0.015, d * 0.97));
  groove(HBup, at(40), { v: 1.2, dr: 1.1 }); pad(HBup, at(40), 1.1); arp(HBup, at(40), 0.6);
  // HOME (44–47). In A: the tune's first half on the flute, slow under it, the strings and the harp; the last chord of A ringing under the
  // end card, the bell
  play([...A1, ...A2, ...A3, ...A4], at(44), (t, m, d) => flute(t, m, 0.048, d * 0.95), 2);
  const HAh = [['A', 4], ['Dd', 2], ['E7', 2], ['E7', 4], ['E7', 2], ['A', 2]]; pad(HAh, at(44), 0.8); arp(HAh, at(44), 0.75);
  HAh.forEach(([c], i) => { const b = [0, 4, 6, 8, 12, 14][i]; pizz(at(44, b), CH[c][0], 0.075); });
  const fin = at(47, 2), long = BAR * 0.5 + tail;
  for (const m of [57, 61, 64, 69]) strings(fin, m, 0.0045, long, { p: (m - 62) / 20, att: 0.6, rel: 1.6, cut: 1800, vib: 4 }); strings(fin, 45, 0.008, long, { p: 0.3, att: 0.5, rel: 1.6, cut: 700, vib: 3 });
  [33, 45, 52, 57, 61, 64, 69, 73, 76, 81].forEach((m, q) => harp(fin + q * 0.1, m, 0.036 - q * 0.0012));
  celesta(at(48, 0.5), 93, 0.04); celesta(at(48, 1), 88, 0.035);

  if (midi) return events;
  const buf = await ctx.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), N = buf.length, rep = report(buf), k = rep.k;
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
  // the same composition, as notes: WORK/midi-events.json for make_bike.py's FluidSynth path (--synth fluidsynth)
  const events = await page.evaluate(synth, { bpm: M.bpm, beats: M.beats || 4, bars: M.bars, tail: M.tail, midi: true });
  fs.writeFileSync(path.join(WORK, 'midi-events.json'), JSON.stringify(events));
  await browser.close();
  console.log(`  bike: ${M.bars} bars of ${M.beats || 4} at ${M.bpm} a minute: ${events.length} notes for FluidSynth, ${((Date.now() - t0) / 1000).toFixed(1)} s to collect`);
} else {
  const [b64, report] = await page.evaluate(synth, { bpm: M.bpm, beats: M.beats || 4, bars: M.bars, tail: M.tail });
  fs.writeFileSync(M.out, Buffer.from(b64, 'base64'));
  await browser.close();
  console.log(`  bike: ${M.bars} bars of ${M.beats || 4} at ${M.bpm} a minute, ${((Date.now() - t0) / 1000).toFixed(1)} s to play; ${report}`);
}
