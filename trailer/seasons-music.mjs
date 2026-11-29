// The Four Seasons' music: an original concerto in Vivaldi's manner for solo violin, strings and harpsichord continuo (4/4, 100 a minute: a
// bar is 2.4 s), a season to each part of the film; played by synthesized instruments in Chrome's Web Audio, offline: the same every run,
// and on the cut's bars to the sample (bar 0 is the video's first frame). All its tunes are new; what it takes from the Baroque concerto is
// the manner: a tutti ritornello and the solo's episodes between, the continuo under everything, the bass driving in quavers, and the
// pictures painted in sound.
//   spring    11 bars  E major. The ritornello; the solo's birdsong, trills and chirps over the held strings; the ritornello in B; the
//                      breeze, the solo running in arpeggios; a shower, tremolo and scales rushing up, and the ritornello's close
//   summer    11 bars  G minor. The heat, long sighs on the solo over still chords; the birds in it, quick figures; the gusts, the
//                      violins running; the storm, everyone in tremolo, the scales rushing down; the evening, hushed
//   autumn    11 bars  F major. A country dance; the solo tumbling like a man who has had too much; the horns, on the violins in
//                      thirds over the drone; the chase, the shots, the hare away; the sleepers, slow chords
//   winter    12 bars  F minor. The cold: a chord built up from the bottom in shivering quavers; chattering teeth; the wind; then a
//                      largo in E flat, the solo singing over the rain in pizzicato; and the year turning, the spring's ritornello again
//   node seasons-music.mjs WORK    -> plan.music.out (WORK/music.wav)
import fs from 'fs';
import path from 'path';
import { HERE, loadPlan, loadPuppeteer, launch } from './lib.mjs';

const WORK = process.argv[2] || path.join(HERE, 'work', 'seasons'), plan = loadPlan(WORK), M = plan.music;

async function synth({ bpm, beats, bars, tail }){
  const SR = 48000, BEAT = 60 / bpm, BAR = beats * BEAT, LEN = bars * BAR + tail + 0.5;
  const ctx = new OfflineAudioContext(2, Math.ceil(LEN * SR), SR);
  let seed = 1725; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const mtof = m => 440 * 2 ** ((m - 69) / 12), at = (bar, beat = 0) => bar * BAR + beat * BEAT, hum = () => (rnd() - 0.5) * 0.01;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  // the hall: a long warm reverb under everything, a gentle compressor over it
  const master = ctx.createGain(), comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 2; comp.attack.value = 0.015; comp.release.value = 0.35; comp.knee.value = 12;
  master.connect(comp); comp.connect(ctx.destination);
  const rev = ctx.createConvolver(); { const n = Math.floor(SR * 3.6), b = ctx.createBuffer(2, n, SR);
    for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++){ const k = i / n; lp += ((rnd() * 2 - 1) - lp) * (0.55 - 0.42 * k); d[i] = lp * Math.exp(-i / SR / 0.7) * Math.min(1, i / (SR * 0.012)); } }
    rev.buffer = b; }
  const revG = ctx.createGain(); revG.gain.value = 0.5; rev.connect(revG); revG.connect(master);
  const bus = (g, send) => { const n = ctx.createGain(); n.gain.value = g; n.connect(master); const s = ctx.createGain(); s.gain.value = send; n.connect(s); s.connect(rev); return n; };
  const PNO = bus(1, 0.26), STR = bus(1, 0.4), LOW = bus(1, 0.3), SOLO = bus(1.15, 0.3), HPS = bus(0.9, 0.24);
  const noise = ctx.createBuffer(1, SR * 2, SR); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const osc = (type, f, t0, t1, out, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(out); o.start(t0); o.stop(t1); return o; };
  const pan = (p, out) => { const n = ctx.createStereoPanner(); n.pan.value = clamp(p, -1, 1); n.connect(out); return n; };

  // ---- the instruments
  // the piano: a struck string's partials, a little sharp as they climb (the string's stiffness), the high ones dying first; a quick fall
  // from the strike and then the long ring, shorter up high; brighter the harder it is played; the damper when the key comes up; the hammer
  function piano(t, m, v, dur, p = (m - 62) / 50){ const f = mtof(m), o = pan(p, PNO), B = 0.0003 * 2 ** ((m - 60) / 20), ring = 9 * 0.5 ** ((m - 40) / 17);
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
  const violin = (t, m, v, dur) => bow(t, m, v, dur, { p: -0.35, cut: 3400 });
  const cello = (t, m, v, dur) => bow(t, m, v, dur, { p: 0.35, cut: 1800, att: 0.12 });
  const walkNote = (t, m, v, dur) => { bow(t, m, v, dur, { p: 0.32, cut: 1300, att: 0.035, rel: 0.12, vib: 0.3, out: LOW }); bow(t, m - 12, v * 0.55, dur, { p: 0.2, cut: 700, att: 0.04, rel: 0.12, vib: 0.2, out: LOW }); };
  const hold = (t, notes, dur, v, cut = 1600) => { for (const m of notes) bow(t, m, v, dur, { p: (m - 64) / 20, cut, att: 0.5, rel: 0.6, vib: 0.6 }); };

  // the harpsichord: a string plucked by a quill near its end, so bright, many partials strong, a quick fall and then a short ring, the
  // damper as the key comes up; the quill's snap
  function hpsi(t, m, v, dur = 1.0, p = 0.18){ const f = mtof(m), o = pan(p, HPS), tau = 1.4 * 0.5 ** ((m - 48) / 22), off = t + Math.max(0.12, dur), stop = off + 0.2;
    for (let n = 1; n <= 12; n++){ const fn = n * f; if (fn > 9000) break; const a = v * 2.2 * Math.abs(Math.sin(n * Math.PI * 0.13)) / n ** 0.85, g = ctx.createGain(); g.connect(o);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, tau / (1 + 0.3 * (n - 1))); g.gain.setTargetAtTime(0, off, 0.035);
      osc('sine', fn, t, stop, g, (rnd() - 0.5) * 4); }
    const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), hg = ctx.createGain(); s.buffer = noise; bf.type = 'bandpass'; bf.frequency.value = Math.min(6000, f * 6); bf.Q.value = 1.2;
    hg.gain.setValueAtTime(v * 0.5, t); hg.gain.setTargetAtTime(0, t, 0.006); s.connect(bf); bf.connect(hg); hg.connect(o); s.start(t, rnd() * 1.5); s.stop(t + 0.04); }
  // a plucked string (pizzicato): the finger's thump and a short ring
  function pizz(t, m, v, p = 0){ const f = mtof(m), o = pan(p, STR), tau = 0.32 * 0.5 ** ((m - 60) / 24);
    for (const [n, a] of [[1, 1], [2, 0.45], [3, 0.2], [4, 0.08]]){ const g = ctx.createGain(); g.connect(o); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.004);
      g.gain.setTargetAtTime(0, t + 0.004, tau / n ** 0.5); osc('triangle', f * n, t, t + tau * 6, g); } }
  // the players: the solo violin in the middle, the violins to the left, the violas, the cellos and the basses to the right; quick notes
  // bowed short and dry, long ones swelling, with their vibrato
  const style = (dur, o) => dur < 0.32 ? { att: 0.012, rel: 0.05, vib: 0.15, ...o } : { att: 0.07, rel: 0.25, vib: 1, ...o };
  const solo = (t, m, v, dur) => bow(t, m, v, dur, style(dur, { p: 0.02, cut: 5200, out: SOLO, vib: dur < 0.32 ? 0.2 : 1.4 }));
  const vl1 = (t, m, v, dur) => bow(t, m, v, dur, style(dur, { p: -0.45, cut: 3800 }));
  const vl2 = (t, m, v, dur) => bow(t, m, v, dur, style(dur, { p: -0.18, cut: 3400 }));
  const vla = (t, m, v, dur) => bow(t, m, v, dur, style(dur, { p: 0.16, cut: 2600 }));
  const bass = (t, m, v, dur) => { bow(t, m, v, dur, style(dur, { p: 0.36, cut: 1500, out: LOW })); bow(t, m - 12, v * 0.6, dur, style(dur, { p: 0.22, cut: 800, out: LOW, vib: 0.2 })); };
  const T32 = BEAT / 8, T16 = BEAT / 4, T8 = BEAT / 2;
  const trill = (t, m, up, dur, v, fn) => { for (let k = 0; k * T32 < dur - 0.01; k++) fn(t + k * T32, k % 2 ? m + up : m, v * (k % 2 ? 0.8 : 1), T32 * 0.95); };
  const trem = (t, m, dur, v, fn) => { for (let k = 0; k * T32 < dur - 0.01; k++) fn(t + k * T32, m, v * (k % 4 === 0 ? 1.15 : 0.85), T32 * 0.95); };
  const notes = (t, ms, step, v, fn) => ms.forEach((m, k) => { if (m) fn(t + k * step, m, v, step * 0.95); });

  // ---- the score. Melodies as [note, beats], 0 a rest; chords: the bass's root and the chord round middle C
  const CH = { E: [40, [64, 68, 71]], A: [45, [61, 64, 69]], B7: [47, [63, 66, 69]], B: [47, [63, 66, 71]], Csm: [37, [61, 64, 68]], Fsm: [42, [61, 66, 69]],
    Fs7: [42, [61, 64, 70]], Em: [40, [64, 67, 71]], C: [36, [64, 67, 72]], Gm: [43, [62, 67, 70]], Cm: [36, [63, 67, 72]], D7: [38, [66, 69, 72]], D: [38, [62, 66, 69]],
    Eb: [39, [63, 67, 70]], Bb: [46, [62, 65, 70]], F: [41, [60, 65, 69]], C7: [36, [60, 64, 70]], Dm: [38, [62, 65, 69]], Fm: [41, [60, 65, 68]], Db: [37, [61, 65, 68]],
    Bbm: [46, [61, 65, 70]], Ab: [44, [63, 68, 72]], Cmaj: [36, [60, 64, 67]], DbF: [41, [61, 65, 68]] };
  const play = (mel, bar0, fn) => { let b = 0; for (const [m, d] of mel){ if (m) fn(Math.max(0, at(bar0, b) + hum()), m, d * BEAT); b += d; } };
  const harm = (bar0, seq, fn) => { let b = 0; for (const [c, d] of seq){ fn(Math.max(0, at(bar0, b) + 0.003), CH[c], d); b += d; } };
  // the continuo: the harpsichord's chord on every beat (or once, held), rolled a little, the bass's root under it
  const cont = (bar0, seq, v, every = 1) => harm(bar0, seq, (t, [r, ch], d) => { for (let k = 0; k < d; k += every){ const tt = t + k * BEAT;
    hpsi(tt, r + 12, v * 1.1, BEAT * every * 0.9); ch.forEach((m, i) => hpsi(tt + 0.012 * (i + 1), m, v * 0.7, BEAT * every * 0.85)); } });
  // the bass driving in quavers on the root, stepping into the next chord on its last quaver
  const motor = (bar0, seq, v) => { const steps = []; for (const [c, d] of seq) for (let k = 0; k < d * 2; k++) steps.push(c);
    steps.forEach((c, i) => { const r = CH[c][0] + 12, nxt = steps[i + 1]; let m = i % 4 === 2 ? r : r; if (nxt && nxt !== c){ const R = CH[nxt][0] + 12; m = R + (R > r ? -1 : 1) * (Math.abs(R - r) > 2 ? 2 : 1); }
      bass(Math.max(0, at(bar0) + i * T8 + hum()), m, v * (i % 2 ? 0.8 : 1), T8 * 0.7); }); };
  // the held strings: the violas and seconds on the chord, softly
  const sustain = (bar0, seq, v, up = 0) => harm(bar0, seq, (t, [r, ch], d) => { for (const m of ch) bow(t, m + up, v, d * BEAT, { p: (m - 64) / 22, cut: 1800, att: 0.4, rel: 0.5, vib: 0.5 });
    bass(t, r + 12, v * 4, d * BEAT * 0.98); });
  const hb = cs => cs.map(c => Array.isArray(c) ? c : [c, 4]);
  const SEC = { spring: 0, summer: 11, storm: 18, autumn: 22, winter: 33, largo: 40, year: 42 };

  // ================= SPRING, E major =================
  const RIT = [[64, 0.5], [68, 0.5], [71, 0.5], [76, 0.5], [75, 0.25], [76, 0.25], [78, 0.5], [80, 1],
               [81, 0.5], [80, 0.5], [78, 0.5], [76, 0.5], [78, 0.5], [75, 0.5], [71, 1],
               [81, 0.5], [80, 0.5], [78, 0.5], [76, 0.5], [75, 1], [76, 1]];
  const RITh = hb(['E', ['A', 1], ['E', 1], ['B7', 2], ['A', 1], ['E', 1], ['B7', 1], ['E', 1]]);
  const ritornello = (bar0, mel, h, v = 1) => { play(mel, bar0, (t, m, d) => { vl1(t, m, 0.03 * v, d * 0.92); vl2(t, m - 12, 0.017 * v, d * 0.9); solo(t, m, 0.016 * v, d * 0.92); });
    harm(bar0, h, (t, [r, ch], d) => { for (const m of ch) vla(t, m - 12 + (m < 64 ? 12 : 0), 0.008 * v, d * BEAT * 0.9); }); cont(bar0, h, 0.045 * v); motor(bar0, h, 0.016 * v); };
  ritornello(SEC.spring, RIT, RITh);
  // the birds: the solo's trills and chirps high over the held E, the strings hushed
  { const b = SEC.spring + 3, t0 = at(b);
    trill(t0, 83, 2, BEAT, 0.034, solo); notes(t0 + BEAT, [88, 87, 85, 83], T16, 0.032, solo); trill(t0 + 2 * BEAT, 85, 2, BEAT, 0.032, solo); notes(t0 + 3 * BEAT, [80, 83], T8, 0.032, solo);
    const t1 = at(b + 1); notes(t1, [88, 0, 88, 0, 87, 0, 85, 0], T16, 0.03, solo); trill(t1 + 2 * BEAT, 83, 2, 1.5 * BEAT, 0.032, solo); solo(t1 + 3.5 * BEAT, 80, 0.03, T8);
    notes(t0 + 1.5 * BEAT, [83, 85], T32, 0.012, vl1); notes(t1 + 1.5 * BEAT, [80, 83], T32, 0.012, vl2);   // (the violins chirping back)
    const h = hb(['E', ['B7', 2], ['E', 2]]); sustain(b, h, 0.0028, 12); cont(b, h, 0.03, 2); }
  // the ritornello again, in B
  ritornello(SEC.spring + 5, [[71, 0.5], [75, 0.5], [78, 0.5], [83, 0.5], [82, 0.25], [83, 0.25], [85, 0.5], [87, 1], [88, 0.5], [87, 0.5], [85, 0.5], [83, 0.5], [82, 1], [83, 1]],
    hb(['B', ['E', 1], ['B', 1], ['Fs7', 1], ['B', 1]]), 0.9);
  // the breeze: the solo running in semiquavers up and down the chords
  { const b = SEC.spring + 7, h = hb([['Csm', 2], ['Fsm', 2], 'B7']);
    const run = [61, 64, 68, 73, 76, 73, 68, 64, 66, 69, 73, 78, 81, 78, 73, 69, 63, 66, 69, 71, 75, 78, 81, 83, 81, 78, 75, 71, 69, 66, 63, 59];
    notes(at(b), run, T16, 0.03, solo); sustain(b, h, 0.0026, 12); cont(b, h, 0.035); motor(b, h, 0.012); }
  // the shower: thunder in the low strings' tremolo, lightning in the violins' scales rushing up and down; then the sun, and the close
  { const b = SEC.spring + 9, t = at(b);
    trem(t, 40, 2 * BEAT, 0.02, bass); trem(t, 64, 2 * BEAT, 0.012, vla); trem(t, 67, 2 * BEAT, 0.012, vl2);
    notes(t, [64, 66, 67, 69, 71, 72, 74, 76, 78, 79, 81, 83, 84, 86, 88, 91], T32, 0.026, vl1); notes(t + BEAT, [88, 86, 84, 83, 81, 79, 78, 76, 74, 72, 71, 69, 67, 66, 64, 63], T32, 0.026, vl1);
    trem(t + 2 * BEAT, 36, BEAT, 0.02, bass); trem(t + 2 * BEAT, 64, BEAT, 0.012, vla); trem(t + 3 * BEAT, 47, BEAT, 0.02, bass); trem(t + 3 * BEAT, 63, BEAT, 0.012, vla);
    notes(t + 2 * BEAT, [72, 76, 79, 84, 79, 76, 72, 67, 71, 75, 78, 81, 78, 75, 71, 66], T32, 0.024, vl1); cont(b, hb([['Em', 2], ['C', 1], ['B7', 1]]), 0.05);
    ritornello(b + 1, [[81, 0.5], [80, 0.5], [78, 0.5], [76, 0.5], [75, 1], [76, 1]], hb([['A', 1], ['E', 1], ['B7', 1], ['E', 1]])); }

  // ================= SUMMER, G minor =================
  // the heat: long sighs on the solo over still chords, the continuo once a bar
  { const b = SEC.summer, h = hb(['Gm', ['Cm', 2], ['D7', 2], ['Gm', 1], ['D7', 1], ['Gm', 2]]);
    play([[74, 1.5], [72, 0.5], [70, 1], [0, 1], [75, 1.5], [74, 0.5], [72, 1], [0, 1], [70, 1], [69, 1], [67, 2]], b, (t, m, d) => solo(t, m, 0.032, d * 0.96));
    sustain(b, h, 0.0022); cont(b, h, 0.032, 2); }
  // the birds in the heat: quick figures on the solo, the strings plucking
  { const b = SEC.summer + 3, h = hb(['Eb', 'D7']);
    notes(at(b), [79, 77, 79, 75, 79, 77, 79, 75, 79, 77, 79, 75, 77, 75, 74, 72], T16, 0.03, solo);
    notes(at(b + 1), [78, 74, 78, 72, 78, 74, 78, 72, 78, 74, 78, 72, 74, 72, 70, 69], T16, 0.03, solo);
    harm(b, h, (t, [r, ch], d) => { for (let k = 0; k < d * 2; k++) for (const m of ch) pizz(t + k * T8, m, 0.03, (m - 64) / 20); }); motor(b, h, 0.012); cont(b, h, 0.03, 2); }
  // the gusts: the violins in unison running up and down
  { const b = SEC.summer + 5, h = hb([['Gm', 2], ['Cm', 2], ['D7', 2], ['Gm', 1], ['D', 1]]);
    const runs = [67, 69, 70, 72, 74, 75, 78, 79, 79, 77, 75, 74, 72, 70, 69, 67, 66, 69, 72, 74, 78, 81, 78, 74, 79, 74, 70, 67, 74, 72, 70, 69];
    notes(at(b), runs, T16, 0.03, (t, m, v, d) => { vl1(t, m, v, d); vl2(t, m - 12, v * 0.7, d); solo(t, m, v * 0.5, d); }); motor(b, h, 0.02); cont(b, h, 0.05); }
  // the storm: everyone in tremolo, the scales rushing down, the bass leaping; broken chords flung up and down; the last stroke
  { const b = SEC.storm, t = at(b);
    trem(t, 43, 2 * BEAT, 0.026, bass); trem(t, 62, 2 * BEAT, 0.015, vla); trem(t, 67, 2 * BEAT, 0.015, vl2);
    notes(t, [79, 77, 75, 74, 72, 70, 69, 67, 65, 63, 62, 60, 58, 57, 55, 55], T32, 0.032, vl1); notes(t + BEAT, [79, 77, 75, 74, 72, 70, 69, 67, 65, 63, 62, 60, 58, 57, 55, 55], T32, 0.032, solo);
    trem(t + 2 * BEAT, 38, 2 * BEAT, 0.026, bass); trem(t + 2 * BEAT, 66, 2 * BEAT, 0.015, vla); trem(t + 2 * BEAT, 74, 2 * BEAT, 0.02, vl1); trem(t + 2 * BEAT, 72, 2 * BEAT, 0.015, vl2);
    const t1 = at(b + 1), fling = [[60, 63, 67, 72, 75, 79, 84, 79], [79, 74, 70, 67, 62, 58, 55, 58], [66, 69, 72, 74, 78, 81, 78, 74]];
    fling.forEach((ms, k) => { notes(t1 + k * BEAT, ms, T32, 0.03, vl1); notes(t1 + k * BEAT, ms.map(m => m - 12), T32, 0.02, vl2); trem(t1 + k * BEAT, [36, 43, 38][k], BEAT, 0.026, bass); });
    for (const m of [55, 62, 70, 79]) [vl1, vla].forEach(f => f(t1 + 3 * BEAT, m, 0.03, BEAT * 0.5)); bass(t1 + 3 * BEAT, 43, 0.04, BEAT * 0.6); hpsi(t1 + 3 * BEAT, 43, 0.07, BEAT);
    cont(b, hb([['Gm', 2], ['D7', 2], ['Cm', 1], ['Gm', 1], ['D7', 1], ['Gm', 1]]), 0.05); }
  // the evening after: hushed, the solo high and long over held chords, turning towards F
  { const b = SEC.storm + 2, h = hb([['Eb', 2], ['Bb', 2], 'C7']);
    play([[79, 2], [77, 2], [76, 2], [72, 1], [70, 1]], b, (t, m, d) => solo(t, m, 0.026, d * 0.97)); sustain(b, h, 0.002); cont(b, h, 0.026, 2); }

  // ================= AUTUMN, F major =================
  // the country dance, everyone, over a drone of open fifths
  { const b = SEC.autumn, h = hb(['F', ['C7', 2], ['F', 2], ['F', 1], ['C7', 1], ['F', 2]]);
    play([[65, 0.5], [69, 0.5], [72, 0.75], [74, 0.25], [72, 0.5], [69, 0.5], [77, 1], [76, 0.5], [74, 0.5], [72, 0.5], [70, 0.5], [69, 0.5], [67, 0.5], [65, 1],
          [69, 0.75], [70, 0.25], [72, 0.5], [67, 0.5], [65, 2]], b, (t, m, d) => { vl1(t, m + 12, 0.028, d * 0.85); vl2(t, m, 0.022, d * 0.85); solo(t, m + 12, 0.014, d * 0.85); });
    for (let k = 0; k < 24; k++){ const t = at(b) + k * T8; bass(t, k % 2 ? 48 : 41, 0.02 * (k % 2 ? 0.75 : 1), T8 * 0.6); vla(t, k % 2 ? 60 : 53, 0.01, T8 * 0.6); }
    cont(b, h, 0.05); }
  // the man who has had too much: the solo tumbling down and up, stumbling to a stop
  { const b = SEC.autumn + 3, t = at(b);
    notes(t, [65, 69, 72, 77, 81, 84, 81, 77, 82, 77, 74, 70, 74, 70, 65, 62], T16, 0.032, solo);
    const t1 = at(b + 1); notes(t1, [84, 82, 81, 79, 77, 76, 74, 72], T32, 0.03, solo); trill(t1 + BEAT, 67, 2, BEAT, 0.028, solo); solo(t1 + 2.5 * BEAT, 65, 0.03, T8);
    for (const [k, c] of [[0, 'F'], [2, 'Bb'], [4, 'C7'], [6, 'F']]){ const tt = at(b) + k * BEAT, [r, ch] = CH[c]; bass(tt, r + 12, 0.024, BEAT * 0.5); for (const m of ch) vl2(tt, m, 0.008, BEAT * 0.4); hpsi(tt, r + 12, 0.05, BEAT); ch.forEach(m => hpsi(tt + 0.01, m, 0.035, BEAT)); } }
  // the hunt: horns, on the violins in thirds over the drone; the chase in semiquavers; the shots; the hare away down the scale
  { const b = SEC.autumn + 5;
    play([[72, 0.75], [77, 0.25], [77, 0.5], [81, 0.5], [81, 0.75], [77, 0.25], [72, 1], [79, 0.75], [76, 0.25], [72, 0.5], [76, 0.5], [77, 1], [72, 1]], b, (t, m, d) => vl1(t, m, 0.03, d * 0.9));
    play([[69, 0.75], [72, 0.25], [72, 0.5], [77, 0.5], [77, 0.75], [72, 0.25], [69, 1], [76, 0.75], [72, 0.25], [67, 0.5], [72, 0.5], [69, 1], [65, 1]], b, (t, m, d) => vl2(t, m, 0.024, d * 0.9));
    for (let k = 0; k < 16; k++){ const t = at(b) + k * T8; bass(t, k % 2 ? 48 : 41, 0.018, T8 * 0.6); } cont(b, hb(['F', ['C', 2], ['F', 2]]), 0.04, 2);
    const c = b + 2; notes(at(c), [62, 65, 69, 74, 77, 74, 69, 65, 70, 74, 77, 82, 77, 74, 70, 65], T16, 0.03, (t, m, v, d) => { vl1(t, m + 12, v, d); vl2(t, m, v * 0.8, d); solo(t, m + 12, v * 0.5, d); });
    motor(c, hb([['Dm', 2], ['Bb', 2]]), 0.018); cont(c, hb([['Dm', 2], ['Bb', 2]]), 0.045);
    const s = at(c + 1); for (const k of [0.5, 1.5]) for (const [f, m] of [[vl1, 79], [vl2, 76], [vla, 70], [bass, 48]]) f(s + k * BEAT, m, 0.04, T16); hpsi(s + 0.5 * BEAT, 48, 0.08, T8); hpsi(s + 1.5 * BEAT, 48, 0.08, T8);
    notes(s + 2 * BEAT, [84, 82, 81, 79, 77, 76, 74, 72, 70, 69, 67, 65, 64, 62, 60, 58], T32, 0.03, vl1); bass(s + 2 * BEAT, 36, 0.02, 2 * BEAT * 0.9); }
  // the sleepers: slow chords, the harpsichord breaking them softly, turning to C for the winter's F minor
  { const b = SEC.autumn + 9, h = hb([['Dm', 2], ['Bb', 2], 'Cmaj']); sustain(b, h, 0.0024);
    harm(b, h, (t, [r, ch], d) => { const arp = [r + 12, ...ch, ch[1] + 12]; for (let k = 0; k < d * 2; k++) hpsi(t + k * T8, arp[k % arp.length], 0.032, BEAT * 1.5); }); }

  // ================= WINTER, F minor =================
  // the cold: quavers, the basses first, then the violas, the seconds, the firsts, each on its own note, till the chord grinds; then C
  { const b = SEC.winter, q = (from, to, m, v, f) => { for (let k = from; k < to; k++) f(at(b) + k * T8 + hum() * 0.3, m, v * (0.75 + 0.25 * k / to), T8 * 0.45); };
    q(0, 24, 41, 0.022, bass); q(4, 24, 60, 0.012, vla); q(8, 16, 68, 0.012, vl2); q(10, 16, 73, 0.012, vl1); q(16, 20, 70, 0.013, vl2); q(16, 20, 73, 0.014, vl1);
    trill(at(b + 2, 0), 73, -1, BEAT * 1.5, 0.02, vl1); for (const m of [60, 64, 67, 72]) vl2(at(b + 2, 2), m, 0.02, BEAT * 1.6); bass(at(b + 2, 2), 36, 0.03, BEAT * 1.6);
    notes(at(b + 2, 3), [60, 64, 67, 70, 72, 76, 79, 82], T32, 0.03, solo);
    cont(b, hb(['Fm', 'DbF', ['Bbm', 2], ['Cmaj', 2]]), 0.03, 2); }
  // chattering teeth: the solo's semi-demisemiquavers across two strings, the strings stabbing on the off-beats
  { const b = SEC.winter + 3, pairs = [[79, 72], [79, 70], [79, 67], [76, 72], [80, 72], [77, 68], [79, 70], [76, 67]];
    pairs.forEach(([a, c], k) => { for (let i = 0; i < 8; i++) solo(at(b) + k * BEAT + i * T32, i % 2 ? c : a, 0.028, T32 * 0.9); });
    const h = hb(['C7', ['Fm', 2], ['C7', 2]]); harm(b, h, (t, [r, ch], d) => { for (let k = 0; k < d; k++){ for (const m of ch) vl2(t + k * BEAT + T8, m, 0.01, T16); bass(t + k * BEAT, r + 12, 0.02, T8 * 0.7); } }); cont(b, h, 0.03, 2); }
  // the wind: everyone in unison, the bass hammering
  { const b = SEC.winter + 5, h = hb([['Fm', 2], ['Bbm', 2], ['C7', 2], ['Fm', 2]]);
    const wind = [65, 67, 68, 70, 72, 73, 72, 70, 70, 72, 73, 75, 77, 75, 73, 72, 76, 77, 79, 77, 76, 74, 72, 70, 68, 72, 77, 80, 77, 72, 68, 65];
    notes(at(b), wind, T16, 0.03, (t, m, v, d) => { vl1(t, m + 12, v, d); vl2(t, m, v * 0.8, d); vla(t, m - 12, v * 0.5, d); }); motor(b, h, 0.024); cont(b, h, 0.05); }
  // the largo in E flat by the window: the solo singing, the violins plucking the rain, the violas held; turning to B for the spring
  { const b = SEC.largo, h = hb([['Eb', 2], ['Ab', 2], ['Eb', 2], ['B7', 2]]);
    play([[79, 1.5], [77, 0.5], [75, 1], [72, 1], [70, 1], [67, 1], [75, 1], [78, 1]], b, (t, m, d) => solo(t, m, 0.034, d * 0.97));
    harm(b, h, (t, [r, ch], d) => { for (let k = 0; k < d * 2; k++) pizz(t + k * T8, ch[k % ch.length] + 12, 0.032, -0.35); pizz(t, r + 12, 0.05, 0.3); pizz(t + BEAT, r + 12, 0.04, 0.3);
      for (const m of ch) vla(t, m - 12 + (m < 64 ? 12 : 0), 0.006, d * BEAT * 0.98); }); cont(b, h, 0.026, 2); }
  // the year turning: the spring's ritornello again, and its last chord
  ritornello(SEC.year, RIT, RITh, 1.05);
  { const fin = at(SEC.year + 3); for (const [f, m, v] of [[vl1, 76, 0.03], [vl2, 68, 0.022], [vla, 59, 0.016], [solo, 88, 0.02]]) f(fin, m, v, BAR * 1.2);
    bass(fin, 40, 0.03, BAR * 1.2); [40, 52, 59, 64, 68, 71, 76].forEach((m, i) => hpsi(fin + i * 0.03, m, 0.05, BAR * 1.4)); }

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
const [b64, report] = await page.evaluate(synth, { bpm: M.bpm, beats: M.beats || 4, bars: M.bars, tail: M.tail });
fs.writeFileSync(M.out, Buffer.from(b64, 'base64'));
await browser.close();
console.log(`  ${M.bars} bars of ${M.beats || 4} at ${M.bpm} a minute, ${((Date.now() - t0) / 1000).toFixed(1)} s to play; ${report}`);
