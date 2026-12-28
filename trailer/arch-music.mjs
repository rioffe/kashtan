// Five Blocks Out's music: an original promenade for piano and strings (4/4, 96 a minute: a bar is 2.5 s), on the film's bars and played
// by synthesized instruments in Chrome's Web Audio, offline: the same every run, and on the cut's bars to the sample (bar 0 is the video's
// first frame). Its tune walks, as the film does; the day's four parts:
//   morning    31 bars  the piano alone in the gateway, rising up a D major chord; then the tune, the cellos and basses walking under
//                       it in quarters, the inner strings holding; its answer; the violins taking it up; the tune high and light on the
//                       piano for the doors; its answer on the violins; the cellos; and the tune in octaves for the masks
//   midday     16 bars  in G: a broader tune on the violins, the piano running in quavers under it; again on the piano, the violins over it
//   afternoon  19 bars  in B minor, the tune down in the cellos, the violins answering; the first tune come back on the cellos; then, for
//                       the tower, everyone: the tune in octaves, the piano's chords on every beat, and an open half close as the light goes
//   evening     9 bars  the piano alone again with the strings far off, the tune as it was in the morning, the violins once more; home, and
//                       the last chord ringing under the end card
//   node arch-music.mjs WORK          -> plan.music.out (WORK/music.wav)
//   node arch-music.mjs WORK --midi   -> WORK/midi-events.json (the same notes, for FluidSynth via make_arch.py --synth fluidsynth)
import fs from 'fs';
import path from 'path';
import { HERE, loadPlan, loadPuppeteer, launch } from './lib.mjs';

const WORK = process.argv[2] || path.join(HERE, 'work', 'arch'), midi = process.argv.includes('--midi'), plan = loadPlan(WORK), M = plan.music;

async function synth({ bpm, beats, bars, tail, midi }){
  const SR = 48000, BEAT = 60 / bpm, BAR = beats * BEAT, LEN = bars * BAR + tail + 0.5;
  const ctx = midi ? null : new OfflineAudioContext(2, Math.ceil(LEN * SR), SR);
  let seed = 1905; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const mtof = m => 440 * 2 ** ((m - 69) / 12), at = (bar, beat = 0) => bar * BAR + beat * BEAT, hum = () => (midi ? 0 : (rnd() - 0.5) * 0.01);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const events = []; const push = (t, m, v, d, i) => events.push({ t: Math.max(0, t), m, v, d: Math.max(0.05, d), i });
  // the hall: a long warm reverb under everything, a gentle compressor over it
  const master = midi ? null : ctx.createGain(), comp = midi ? null : ctx.createDynamicsCompressor();
  if (!midi){ comp.threshold.value = -16; comp.ratio.value = 2; comp.attack.value = 0.015; comp.release.value = 0.35; comp.knee.value = 12;
    master.connect(comp); comp.connect(ctx.destination); }
  const rev = midi ? null : ctx.createConvolver();
  if (!midi){ const n = Math.floor(SR * 3.6), b = ctx.createBuffer(2, n, SR);
    for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++){ const k = i / n; lp += ((rnd() * 2 - 1) - lp) * (0.55 - 0.42 * k); d[i] = lp * Math.exp(-i / SR / 0.7) * Math.min(1, i / (SR * 0.012)); } }
    rev.buffer = b; }
  const revG = midi ? null : ctx.createGain(); if (!midi){ revG.gain.value = 0.5; rev.connect(revG); revG.connect(master); }
  const bus = (g, send) => { const n = ctx.createGain(); n.gain.value = g; n.connect(master); const s = ctx.createGain(); s.gain.value = send; n.connect(s); s.connect(rev); return n; };
  const PNO = midi ? null : bus(1, 0.26), STR = midi ? null : bus(1, 0.42), LOW = midi ? null : bus(1, 0.3);
  const noise = midi ? null : ctx.createBuffer(1, SR * 2, SR); if (!midi){ const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const osc = (type, f, t0, t1, out, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(out); o.start(t0); o.stop(t1); return o; };
  const pan = (p, out) => { const n = ctx.createStereoPanner(); n.pan.value = clamp(p, -1, 1); n.connect(out); return n; };

  // ---- the instruments
  // the piano: a struck string's partials, a little sharp as they climb (the string's stiffness), the high ones dying first; a quick fall
  // from the strike and then the long ring, shorter up high; brighter the harder it is played; the damper when the key comes up; the hammer
  function piano(t, m, v, dur, p = (m - 62) / 50){ if (midi) return push(t, m, v, dur, 'piano'); const f = mtof(m), o = pan(p, PNO), B = 0.0003 * 2 ** ((m - 60) / 20), ring = 9 * 0.5 ** ((m - 40) / 17);
    const off = t + Math.max(0.08, dur), bright = 0.35 + v * 6, stop = off + 0.5;
    for (let n = 1; n <= 14; n++){ const fn = n * f * Math.sqrt(1 + B * n * n); if (fn > 10000) break;
      const a = v * n ** -1.15 * (n === 1 ? 1 : Math.min(1, bright / n)), tau = ring / 6.9 / (1 + 0.45 * (n - 1)), g = ctx.createGain(); g.connect(o);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.004);
      if (off > t + 0.3){ g.gain.setTargetAtTime(a * 0.42, t + 0.004, 0.09); g.gain.setTargetAtTime(0, t + 0.3, tau); }
      g.gain.setTargetAtTime(0, off, 0.09);
      if (n <= 2){ osc('sine', fn, t, stop, g, -0.9); osc('sine', fn, t, stop, g, 1.1); } else osc('sine', fn, t, stop, g); }   // (the two strings of a note, a hair apart)
    const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), hg = ctx.createGain(); s.buffer = noise; bf.type = 'bandpass'; bf.frequency.value = Math.min(4500, f * 5); bf.Q.value = 1.4;
    hg.gain.setValueAtTime(v * 0.25, t); hg.gain.setTargetAtTime(0, t, 0.008); s.connect(bf); bf.connect(hg); hg.connect(o); s.start(t, rnd() * 1.5); s.stop(t + 0.06); }
  // a bowed string: three saws a few cents apart through a soft low-pass, the bow's attack, a vibrato coming in as the note is held
  function bow(t, m, v, dur, { att = 0.16, rel = 0.35, cut = 2800, p = 0, out = STR, vib = 1 } = {}){ const f = mtof(m), o = pan(p, out), g = ctx.createGain(), lp = ctx.createBiquadFilter(), end = t + dur, stop = end + rel + 0.05;
    lp.type = 'lowpass'; lp.frequency.value = Math.min(cut, f * 7); lp.Q.value = 0.5; lp.connect(g); g.connect(o);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(att, dur * 0.6)); g.gain.setValueAtTime(v, Math.max(t + Math.min(att, dur * 0.6), end - 0.02)); g.gain.linearRampToValueAtTime(0, end + rel);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.1 + rnd() * 0.7; lfo.connect(lg); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + Math.min(0.25, dur * 0.4));
    lg.gain.linearRampToValueAtTime(dur > 0.6 ? 9 * vib : 2 * vib, t + Math.min(0.8, dur)); lfo.start(t); lfo.stop(stop);
    for (const d of [-7, 0, 7]){ const s = osc('sawtooth', f, t, stop, lp, d + (rnd() - 0.5) * 4); lg.connect(s.detune); }
    const r = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), rg = ctx.createGain(); r.buffer = noise; bf.type = 'bandpass'; bf.frequency.value = Math.min(5000, f * 3); bf.Q.value = 0.8;   // (the bow's hair on the string)
    rg.gain.setValueAtTime(0, t); rg.gain.linearRampToValueAtTime(v * 0.18, t + 0.03); rg.gain.setTargetAtTime(v * 0.04, t + 0.03, 0.08); rg.gain.setTargetAtTime(0, end, 0.1); r.connect(bf); bf.connect(rg); rg.connect(o); r.start(t, rnd()); r.stop(stop); }
  // the sections: violins (left), the violas and seconds holding chords, cellos (right), basses an octave under the cellos
  const violin = (t, m, v, dur) => { if (midi) return push(t, m, v, dur, 'violin'); return bow(t, m, v, dur, { p: -0.35, cut: 3400 }); };
  const cello = (t, m, v, dur) => { if (midi) return push(t, m, v, dur, 'cello'); return bow(t, m, v, dur, { p: 0.35, cut: 1800, att: 0.12 }); };
  const walkNote = (t, m, v, dur) => { if (midi) { push(t, m, v, dur, 'cello'); push(t, m - 12, v * 0.55, dur, 'bass'); return; } bow(t, m, v, dur, { p: 0.32, cut: 1300, att: 0.035, rel: 0.12, vib: 0.3, out: LOW }); bow(t, m - 12, v * 0.55, dur, { p: 0.2, cut: 700, att: 0.04, rel: 0.12, vib: 0.2, out: LOW }); };
  const hold = (t, notes, dur, v, cut = 1600) => { if (midi) { for (const m of notes) push(t, m, v, dur, 'strings'); return; } for (const m of notes) bow(t, m, v, dur, { p: (m - 64) / 20, cut, att: 0.5, rel: 0.6, vib: 0.6 }); };

  // ---- the score. Melodies as [note, beats], 0 a rest; chords: the bass's root, and the chord round middle C
  const CH = { D: [38, [62, 66, 69]], Bm: [47, [62, 66, 71]], Bm7: [47, [62, 66, 69]], G: [43, [62, 67, 71]], A7: [45, [61, 64, 67]], A: [45, [61, 64, 69]], Em: [40, [64, 67, 71]],
    Em7: [40, [62, 67, 71]], C: [48, [64, 67, 72]], Am7: [45, [60, 64, 67]], D7: [38, [60, 66, 69]], F7: [42, [61, 64, 70]], F: [42, [61, 66, 70]], Gmaj: [43, [62, 66, 71]] };
  const play = (mel, bar0, fn) => { let b = 0; for (const [m, d] of mel){ if (m) fn(Math.max(0, at(bar0, b) + hum()), m, d * BEAT); b += d; } };
  // the harmony, a chord to so many beats, from a bar: [[chord, beats], ...]
  const harm = (bar0, seq, fn) => { let b = 0; for (const [c, d] of seq){ fn(at(bar0, b), CH[c], d, bar0 + Math.floor(b / beats), b % beats); b += d; } };
  // the walking bass: a step to each beat, root, third, fifth, and a step from below into the next chord's root
  const DMAJ = [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1].map((k, i) => k ? (i + 2) % 12 : -1).filter(k => k >= 0);   // (D major's pitch classes)
  const inKey = (m, key) => key.includes(((m % 12) + 12) % 12);
  function walk(bar0, seq, v, key = DMAJ){ const steps = []; for (const [c, d] of seq) for (let k = 0; k < d; k++) steps.push(c);
    let k = 0; steps.forEach((c, i) => { k = i && steps[i - 1] === c ? k + 1 : 0; const r = CH[c][0] + 12, nxt = steps[i + 1];
      let m = [r, r + (CH[c][1].some(x => ((x - r) % 12 + 12) % 12 === 3) ? 3 : 4), r + 7, r + 5][k % 4];
      if (nxt && nxt !== c){ const R = CH[nxt][0] + 12; m = inKey(R - 1, key) ? R - 1 : inKey(R + 2, key) ? R + 2 : R - 2; }   // (into the next root by a step)
      walkNote(at(bar0, i) + hum(), m, v, BEAT * 0.78); }); }
  // the piano's left hand: the bass on one (and three), the chord on two and four
  const stride = (bar0, seq, v) => harm(bar0, seq, (t, [r, ch], d) => { for (let k = 0; k < d; k++){ const tt = t + k * BEAT + hum();
    if (k % 2 === 0) piano(tt, r + 12, v * 1.1, BEAT * 0.9); else for (const m of ch) piano(tt, m - 12 + (m < 62 ? 12 : 0), v * 0.55, BEAT * 0.6); } });
  // the piano running in quavers up and down the chord
  const run = (bar0, seq, v, lo = 55) => harm(bar0, seq, (t, [r, ch], d) => { const tones = []; for (let o = 0; o < 3; o++) for (const m of ch) { const x = m - 12 + o * 12; if (x >= lo && x <= lo + 19) tones.push(x); }
    tones.sort((a, b) => a - b); const seq8 = [...tones, ...tones.slice(1, -1).reverse()];
    piano(t + hum(), r, v * 1.3, d * BEAT * 0.95); for (let k = 0; k < d * 2; k++) piano(t + k * BEAT / 2 + hum(), seq8[k % seq8.length], v * (k % 2 ? 0.7 : 0.85), BEAT * 0.55); });

  // the tune, its answer, the bridge (in D); the midday tune (in G); the afternoon's, in B minor; the tower's
  const T1 = [[69, 1], [74, 1], [78, 1.5], [76, 0.5], [74, 1], [71, 1], [69, 2], [71, 1], [74, 1], [79, 1.5], [78, 0.5], [76, 3], [0, 1]];
  const T1h = [['D', 4], ['Bm7', 4], ['G', 4], ['A7', 4]];
  const T2 = [[69, 1], [74, 1], [78, 1.5], [76, 0.5], [74, 1], [81, 1], [81, 1.5], [79, 0.5], [78, 1], [76, 1], [74, 1], [73, 1], [74, 3], [0, 1]];
  const T2h = [['D', 4], ['D', 2], ['A7', 2], ['Bm', 2], ['G', 1], ['A7', 1], ['D', 4]];
  const BR = [[78, 1], [79, 1], [81, 2], [83, 1], [81, 1], [79, 1], [78, 1], [76, 1], [73, 1], [74, 1], [72, 1]];
  const BRh = [['D', 2], ['G', 2], ['G', 2], ['Em', 2], ['A7', 2], ['D7', 2]];
  const MID = [[74, 2], [79, 1], [78, 1], [76, 2], [74, 2], [72, 1], [71, 1], [69, 1], [71, 1], [74, 4], [74, 2], [81, 1], [79, 1], [78, 2], [76, 2], [76, 1], [72, 1], [69, 1], [66, 1], [71, 2], [70, 1], [73, 1]];
  const MIDh = [['G', 4], ['C', 4], ['Am7', 2], ['D7', 2], ['G', 4], ['Em7', 4], ['D', 4], ['Am7', 2], ['D7', 2], ['G', 2], ['F7', 2]];
  const AFT = [[54, 1], [59, 1], [62, 1.5], [61, 0.5], [59, 1], [55, 1], [54, 2], [55, 1], [59, 1], [64, 1.5], [62, 0.5], [61, 2], [64, 1], [67, 1]];
  const AFTh = [['Bm', 4], ['G', 4], ['Em', 4], ['A7', 4]];
  const TOW = [[69, 2], [74, 2], [78, 3], [76, 1], [74, 2], [81, 2]];
  const TOWh = [['D', 4], ['Bm', 2], ['G', 1], ['A', 1], ['G', 2], ['A', 2]];
  const SEC = { morning: 0, masks: 25, midday: 31, afternoon: 47, castle: 55, tower: 63, dusk: 66, home: 73 };

  // MORNING. The gateway: the piano alone, up a D major chord, its answer, and down into the tune
  piano(at(0) + 0.02, 38, 0.07, BAR * 2.9); piano(at(0) + 0.05, 50, 0.05, BAR * 2.9);
  play([[0, 1], [69, 1], [74, 1], [78, 1], [76, 2], [74, 1], [71, 1], [76, 1], [73, 1], [69, 1], [67, 1]], 0, (t, m, d) => piano(t, m, 0.11, d * 0.95));
  harm(0, [['D', 4], ['G', 4], ['A7', 4]], (t, [r, ch], d, bar) => { if (bar > 0) piano(t + 0.02, r, 0.07, BAR * 0.95); for (const m of ch) piano(t + BEAT + hum(), m - 12 + (m < 62 ? 12 : 0), 0.035, BEAT * 2.6); });
  // Stabu iela, the house by the gateway, the pilasters: the tune on the piano, the cellos and basses walking under it, the inner strings holding
  play(T1, 3, (t, m, d) => piano(t, m, 0.13, d * 0.97)); stride(3, T1h, 0.05); walk(3, T1h, 0.022);
  harm(3, T1h, (t, [r, ch], d) => hold(t, ch, d * BEAT, 0.0032, 1300));
  play(T2, 7, (t, m, d) => { piano(t, m, 0.13, d * 0.97); piano(t, m - 12, 0.05, d * 0.9); }); stride(7, T2h, 0.05); walk(7, T2h, 0.024);
  harm(7, T2h, (t, [r, ch], d) => hold(t, ch, d * BEAT, 0.0036, 1500));
  // the stone and the gable: the violins take it up, the piano under them in quavers
  play(BR, 11, (t, m, d) => violin(t, m, 0.022, d * 0.98)); run(11, BRh, 0.042, 57); walk(11, BRh, 0.022);
  harm(11, BRh, (t, [r, ch], d) => hold(t, ch.map(m => m - 12 < 52 ? m : m - 12), d * BEAT, 0.0028, 1200));
  // the doors, a bar to each: the tune an octave up on the piano, light, broken chords under it, no strings but the held ones
  play(T1, 14, (t, m, d) => piano(t, m + 12, 0.075, d * 0.9));
  harm(14, T1h, (t, [r, ch], d) => { piano(t, r + 12, 0.045, d * BEAT * 0.95); for (let k = 0; k < d * 2; k++) piano(t + k * BEAT / 2 + hum(), [ch[0], ch[1], ch[2], ch[1]][k % 4], 0.026, BEAT * 0.5); hold(t, ch, d * BEAT, 0.0026, 1300); });
  // the pilasters and the balconies: its answer on the violins, the piano running; then the stone, the bridge down in the cellos
  play(T2, 18, (t, m, d) => { violin(t, m, 0.034, d * 0.98); violin(t, m - 12, 0.014, d * 0.95); }); run(18, T2h, 0.05, 57); walk(18, T2h, 0.023);
  play(BR, 22, (t, m, d) => cello(t, m - 12, 0.036, d * 0.98)); stride(22, BRh, 0.042);
  harm(22, BRh, (t, [r, ch], d) => { hold(t, ch, d * BEAT, 0.003, 1300); walkNote(t, r + 12, 0.02, d * BEAT * 0.9); });
  // the masks: the tune in octaves on the violins over everything, and the close of its answer
  const T2e = T2.slice(-6), T2eh = [['Bm', 2], ['G', 1], ['A7', 1], ['D', 4]];
  play(T1, SEC.masks, (t, m, d) => { violin(t, m, 0.032, d * 0.98); violin(t, m + 12, 0.013, d * 0.96); cello(t, m - 12, 0.014, d * 0.96); piano(t, m, 0.07, d * 0.9); }); run(SEC.masks, T1h, 0.046, 55); walk(SEC.masks, T1h, 0.024);
  play(T2e, SEC.masks + 4, (t, m, d) => { violin(t, m, 0.032, d * 0.98); piano(t, m, 0.1, d * 0.95); }); stride(SEC.masks + 4, T2eh, 0.048);
  harm(SEC.masks + 4, T2eh, (t, [r, ch], d) => { hold(t, ch, d * BEAT, 0.0034, 1500); walkNote(t, r + 12, 0.022, d * BEAT * 0.9); });
  // MIDDAY. In G: the broader tune on the violins (the seconds a sixth under it), the piano running, the cellos long
  const GMAJ = DMAJ.map(k => k === 1 ? 0 : k);   // (G major: C natural for C sharp)
  play(MID, SEC.midday, (t, m, d) => { violin(t, m, 0.04, d * 0.98); violin(t, m - 9 + (inKey(m - 9, GMAJ) ? 0 : 1), 0.017, d * 0.95); });
  run(SEC.midday, MIDh, 0.058, 55); harm(SEC.midday, MIDh, (t, [r, ch], d) => { cello(t, r + 12, 0.02, d * BEAT * 0.98); hold(t, ch, d * BEAT, 0.0032, 1400); });
  // again, for the brick and the tiles: the tune on the piano in octaves, the violins singing the chords' tops over it, the basses walking
  play(MID, SEC.midday + 8, (t, m, d) => { piano(t, m, 0.12, d * 0.97); piano(t, m - 12, 0.05, d * 0.9); }); walk(SEC.midday + 8, MIDh, 0.022, GMAJ);
  harm(SEC.midday + 8, MIDh, (t, [r, ch], d) => { violin(t, ch[2] + 12, 0.014, d * BEAT * 0.98); violin(t, ch[1] + 12, 0.009, d * BEAT * 0.98); hold(t, ch, d * BEAT, 0.0034, 1500); for (let b = 1; b < d; b += 2) for (const m of ch) piano(t + b * BEAT + hum(), m - 12 + (m < 62 ? 12 : 0), 0.026, BEAT * 0.6); });
  // AFTERNOON. In B minor, the tune down in the cellos, the piano's quavers softer, the violins holding high
  play(AFT, SEC.afternoon, (t, m, d) => cello(t, m, 0.05, d * 0.98)); run(SEC.afternoon, AFTh, 0.048, 60);
  harm(SEC.afternoon, AFTh, (t, [r, ch], d) => { hold(t, ch.map(m => m + 12), d * BEAT, 0.0024, 1700); piano(t + 0.01, r, 0.065, d * BEAT * 0.95); });
  // the gateway and the yard: the violins answer it an octave up, the cellos going down under them
  play(AFT, SEC.afternoon + 4, (t, m, d) => { violin(t, m + 12, 0.032, d * 0.98); violin(t, m + 24, 0.009, d * 0.95); }); run(SEC.afternoon + 4, AFTh, 0.044, 55);
  harm(SEC.afternoon + 4, AFTh, (t, [r, ch], d) => { cello(t, r + 12, 0.022, d * BEAT * 0.98); hold(t, ch, d * BEAT, 0.003, 1500); piano(t + 0.01, r, 0.06, d * BEAT * 0.95); });
  // the castle, the sphinxes: the first tune come back, broad, on the cellos, the piano's chords; its answer on all the strings
  play(T1, SEC.castle, (t, m, d) => { cello(t, m - 12, 0.05, d * 0.98); piano(t, m, 0.045, d * 0.9); }); stride(SEC.castle, T1h, 0.05);
  harm(SEC.castle, T1h, (t, [r, ch], d) => { hold(t, ch, d * BEAT, 0.0036, 1500); walkNote(t, r + 12, 0.022, d * BEAT * 0.9); });
  play(T2, SEC.castle + 4, (t, m, d) => { violin(t, m, 0.034, d * 0.98); cello(t, m - 12, 0.03, d * 0.98); piano(t, m, 0.06, d * 0.9); }); run(SEC.castle + 4, T2h, 0.05, 55); walk(SEC.castle + 4, T2h, 0.024);
  harm(SEC.castle + 4, T2h, (t, [r, ch], d) => hold(t, ch, d * BEAT, 0.0036, 1600));
  // the tower: everyone. The tune in octaves on the strings, the piano's chords on every beat, the basses long; louder to the top
  play(TOW, SEC.tower, (t, m, d) => { const k = clamp((t - at(SEC.tower)) / (3 * BAR), 0, 1); violin(t, m, 0.028 + 0.01 * k, d * 0.98); violin(t, m + 12, 0.016 + 0.008 * k, d * 0.98); cello(t, m - 12, 0.02 + 0.008 * k, d * 0.98); });
  harm(SEC.tower, TOWh, (t, [r, ch], d) => { const k = clamp((t - at(SEC.tower)) / (3 * BAR), 0, 1);
    for (let b = 0; b < d; b++){ for (const m of ch) piano(t + b * BEAT + hum(), m, 0.045 + 0.02 * k, BEAT * 0.8); piano(t + b * BEAT, r, 0.06 + 0.02 * k, BEAT * 0.9); }
    walkNote(t, r + 12, 0.026, d * BEAT * 0.95); hold(t, ch, d * BEAT, 0.004 + 0.002 * k, 2000); });
  // EVENING. The piano alone again, the strings far off: the tune as it was in the morning
  play(T1, SEC.dusk, (t, m, d) => piano(t, m, 0.105, d * 0.97));
  harm(SEC.dusk, T1h, (t, [r, ch], d) => { piano(t + 0.01, r, 0.06, d * BEAT * 0.96); const arp = [r + 12, ...ch, ch[1] + 12, ...ch.slice().reverse()];
    for (let k = 0; k < d * 2; k++) piano(t + BEAT / 2 + k * BEAT / 2 + hum(), arp[k % arp.length], 0.028, BEAT * 0.6); hold(t, ch, d * BEAT, 0.0024, 1000); });
  play(BR, SEC.dusk + 4, (t, m, d) => { violin(t, m, 0.015, d * 0.98); piano(t, m, 0.075, d * 0.97); });
  harm(SEC.dusk + 4, BRh, (t, [r, ch], d) => { piano(t + 0.01, r, 0.055, d * BEAT * 0.96); for (let k = 0; k < d * 2; k++) piano(t + k * BEAT / 2 + hum(), [r + 12, ...ch][k % 4], 0.026, BEAT * 0.6); hold(t, ch, d * BEAT, 0.0026, 1000); });
  // home: the tune's close (down to the tonic), and the last chord: D, its ninth over it, rolled up the piano and held by the strings
  play([[78, 1], [76, 1], [74, 1], [73, 1]], SEC.home, (t, m, d) => { piano(t, m, 0.11, d * 0.97); violin(t, m, 0.012, d); });
  harm(SEC.home, [['G', 2], ['A7', 2]], (t, [r, ch], d) => { piano(t, r, 0.07, d * BEAT * 0.95); for (const m of ch) piano(t + BEAT * 0.5, m, 0.04, d * BEAT * 0.8); hold(t, ch, d * BEAT, 0.003, 1200); walkNote(t, r + 12, 0.02, d * BEAT * 0.9); });
  const fin = at(SEC.home + 1);
  [26, 38, 45, 50, 54, 57, 64, 66, 74].forEach((m, i) => piano(fin + i * 0.045, m, m < 50 ? 0.08 : 0.06, BAR * 2 + tail));
  hold(fin, [50, 57, 62, 66, 69, 76], BAR + tail, 0.003, 1100);
  if (midi) push(fin, 50, 0.018, BAR + tail, 'bass'); else bow(fin, 50, 0.018, BAR + tail, { p: 0.3, cut: 900, att: 0.3, rel: 1.2, out: LOW });
  [81, 86, 90, 93].forEach((m, i) => piano(fin + BAR * 0.5 + i * BEAT * 0.75, m, 0.05 - 0.008 * i, BAR * 1.5));   // (high over it, the chord once more, like the last light)

  if (midi) return events;
  const buf = await ctx.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), N = buf.length;
  let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const k = 0.89 / peak, rms = (a, b) => { let s = 0; for (let i = Math.floor(a * SR); i < Math.min(N, b * SR); i++) s += (L[i] * L[i] + R[i] * R[i]) / 2; return Math.sqrt(s / ((b - a) * SR)) * k; };
  const db = x => (20 * Math.log10(x)).toFixed(1), parts = Object.entries(SEC), report = 'peak ' + db(peak) + ' dBFS before normalizing; loudness (RMS) ' +
    parts.map(([n, b], i) => `${n} ${db(rms(at(b), at(i + 1 < parts.length ? parts[i + 1][1] : bars)))}`).join(' ') + ' dB';
  // 16-bit WAV, 48 kHz stereo
  const out = new DataView(new ArrayBuffer(44 + N * 4)), str = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); out.setUint32(4, 36 + N * 4, true); str(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true);
  out.setUint32(24, SR, true); out.setUint32(28, SR * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, N * 4, true);
  for (let i = 0; i < N; i++){ out.setInt16(44 + i * 4, Math.round(clamp(L[i] * k, -1, 1) * 32767), true); out.setInt16(46 + i * 4, Math.round(clamp(R[i] * k, -1, 1) * 32767), true); }
  const u8 = new Uint8Array(out.buffer); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return [btoa(s), report];
}

const puppeteer = await loadPuppeteer();
const browser = await launch(puppeteer, WORK, 'music', { width: 400, height: 300 });
const page = await browser.newPage();
const t0 = Date.now();
if (midi){
  // the same composition, as notes: WORK/midi-events.json for make_arch.py's FluidSynth path (--synth fluidsynth)
  const events = await page.evaluate(synth, { bpm: M.bpm, beats: M.beats || 4, bars: M.bars, tail: M.tail, midi: true });
  fs.writeFileSync(path.join(WORK, 'midi-events.json'), JSON.stringify(events));
  await browser.close();
  console.log(`  ${M.bars} bars of ${M.beats || 4} at ${M.bpm} a minute: ${events.length} notes for FluidSynth, ${((Date.now() - t0) / 1000).toFixed(1)} s to collect`);
} else {
  const [b64, report] = await page.evaluate(synth, { bpm: M.bpm, beats: M.beats || 4, bars: M.bars, tail: M.tail });
  fs.writeFileSync(M.out, Buffer.from(b64, 'base64'));
  await browser.close();
  console.log(`  ${M.bars} bars of ${M.beats || 4} at ${M.bpm} a minute, ${((Date.now() - t0) / 1000).toFixed(1)} s to play; ${report}`);
}
