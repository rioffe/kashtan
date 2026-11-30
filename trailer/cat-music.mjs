// A Life of a Cat's music: an original waltz (3/4, 90 a minute: a bar is 2 s), on the film's bars and played by synthesized
// instruments in Chrome's Web Audio, offline: the same every run, and on the cut's bars to the sample (bar 0 is the video's first frame).
// The cat's tune is the clarinet's; a season to each part:
//   dawn     4 bars  strings holding, a harp rising like the light, the clarinet's pickup into the tune
//   spring   4 bars  the tune on the clarinet, a pizzicato waltz under it
//   summer   6 bars  its second half on the flute, the strings in; then the cat with its sparrow: a bassoon strutting
//   autumn   5 bars  the tune turned minor, the clarinet over the harp, leaves falling
//   the kick 2 bars  a thump (timpani, the strings struck low), a beat of silence, and the clarinet scampering away down the scale
//   winter   7 bars  the tune on the celesta, the strings far off; the window at night quieter still
//   the end  4 bars  the clarinet's tune once more, and a last chord, the celesta climbing over it
//   node cat-music.mjs WORK          -> plan.music.out (WORK/music.wav)
//   node cat-music.mjs WORK --midi   -> WORK/midi-events.json (the same notes, for FluidSynth via make_cat.py --synth fluidsynth)
import fs from 'fs';
import path from 'path';
import { HERE, loadPlan, loadPuppeteer, launch } from './lib.mjs';

const WORK = process.argv[2] || path.join(HERE, 'work', 'cat'), midi = process.argv.includes('--midi'), plan = loadPlan(WORK), M = plan.music;

async function synth({ bpm, beats, bars, tail, midi }){
  const SR = 48000, BEAT = 60 / bpm, BAR = beats * BEAT, LEN = bars * BAR + tail + 0.5;
  const ctx = midi ? null : new OfflineAudioContext(2, Math.ceil(LEN * SR), SR);
  let seed = 4711; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const mtof = m => 440 * 2 ** ((m - 69) / 12), at = (bar, beat = 0) => bar * BAR + beat * BEAT, hum = () => (midi ? 0 : (rnd() - 0.5) * 0.008);
  const events = []; const push = (t, m, v, d, i) => events.push({ t: Math.max(0, t), m, v, d: Math.max(0.05, d), i });
  // the room: a warm hall of reverb under everything, a gentle compressor over it
  const master = midi ? null : ctx.createGain(), comp = midi ? null : ctx.createDynamicsCompressor();
  if (!midi){ comp.threshold.value = -18; comp.ratio.value = 2.2; comp.attack.value = 0.01; comp.release.value = 0.3; comp.knee.value = 10;
    master.connect(comp); comp.connect(ctx.destination); }
  const rev = midi ? null : ctx.createConvolver();
  if (!midi){ const n = Math.floor(SR * 3.2), b = ctx.createBuffer(2, n, SR);
    for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++){ const k = i / n; lp += ((rnd() * 2 - 1) - lp) * (0.6 - 0.45 * k); d[i] = lp * Math.exp(-i / SR / 0.55) * Math.min(1, i / (SR * 0.006)); } }
    rev.buffer = b; }
  const revG = midi ? null : ctx.createGain(); if (!midi){ revG.gain.value = 0.55; rev.connect(revG); revG.connect(master); }
  const bus = (g, send) => { const n = ctx.createGain(); n.gain.value = g; n.connect(master); const s = ctx.createGain(); s.gain.value = send; n.connect(s); s.connect(rev); return n; };
  const WIND = midi ? null : bus(1, 0.32), PIZZ = midi ? null : bus(1, 0.22), HARP = midi ? null : bus(1, 0.4), CEL = midi ? null : bus(1, 0.5), PAD = midi ? null : bus(1, 0.45), PERC = midi ? null : bus(1, 0.25);
  const noise = midi ? null : ctx.createBuffer(1, SR * 2, SR); if (!midi){ const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const osc = (type, f, t0, t1, out, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(out); o.start(t0); o.stop(t1); return o; };
  const pan = (p, out) => { const n = ctx.createStereoPanner(); n.pan.value = p; n.connect(out); return n; };
  const hit = (t, out, v, tau) => { const g = ctx.createGain(); g.connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, tau); return g; };
  const noiseHit = (t, out, type, f, q, v, tau, len = 0.4) => { const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(); s.buffer = noise; bf.type = type; bf.frequency.value = f; bf.Q.value = q;
    s.connect(bf); bf.connect(hit(t, out, v, tau)); s.start(t, rnd() * 1.5); s.stop(t + len); };
  // a held wind note: an envelope with a soft attack, a vibrato coming in as it is held, a breath under it
  const windNote = (t, dur, v, att, out, build) => { const g = ctx.createGain(), end = t + dur; g.connect(out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setTargetAtTime(v * 0.82, t + att, 0.3); g.gain.setTargetAtTime(0, end, 0.06);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + Math.min(0.3, dur * 0.5)); lg.gain.linearRampToValueAtTime(dur > 0.5 ? 11 : 3, t + Math.max(0.35, dur * 0.8)); lfo.connect(lg);
    build(g, lg, end + 0.3); lfo.start(t); lfo.stop(end + 0.3); return g; };

  // ---- the instruments
  // clarinet: odd harmonics (a square wave, softened), a little breath; dark below, brighter as it climbs
  function clar(t, m, v, dur, p = -0.1){ if (midi) return push(t, m, v, dur, 'clar'); const f = mtof(m), o = pan(p, WIND);
    windNote(t, dur, v, 0.035, o, (g, lg, stop) => { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(4200, f * 4.5); lp.Q.value = 0.6; lp.connect(g);
      const s = osc('square', f, t, stop, lp); lg.connect(s.detune); const s2 = osc('sine', f, t, stop, g); s2.connect(g); lg.connect(s2.detune); });
    noiseHit(t, o, 'bandpass', mtof(m) * 3, 2, v * 0.08, 0.05, 0.15); }
  // flute: a sine and a little of its octave, airy
  function flute(t, m, v, dur, p = 0.15){ if (midi) return push(t, m, v, dur, 'flute'); const f = mtof(m), o = pan(p, WIND);
    windNote(t, dur, v, 0.05, o, (g, lg, stop) => { const a = osc('sine', f, t, stop, g), b = ctx.createGain(); b.gain.value = 0.12; b.connect(g); const c = osc('sine', f * 2, t, stop, b); lg.connect(a.detune); lg.connect(c.detune); });
    const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; bf.type = 'bandpass'; bf.frequency.value = f * 1.5; bf.Q.value = 1.2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.05, t + 0.05); g.gain.setTargetAtTime(0, t + dur, 0.05);
    s.connect(bf); bf.connect(g); g.connect(o); s.start(t, rnd()); s.stop(t + dur + 0.3); }
  // bassoon: a buzzy reed low down (a sawtooth through a nasal band), short and pompous
  function bassoon(t, m, v, dur, p = 0.2){ if (midi) return push(t, m, v, dur, 'bassoon'); const f = mtof(m), o = pan(p, WIND);
    windNote(t, dur, v, 0.02, o, (g, lg, stop) => { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.9; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; bp.connect(lp); lp.connect(g);
      const s = osc('sawtooth', f, t, stop, bp); lg.connect(s.detune); const sub = ctx.createGain(); sub.gain.value = 0.5; sub.connect(g); osc('triangle', f, t, stop, sub); }); }
  // pizzicato strings: a plucked string, its brightness and its ring dying fast, quicker up high
  function pizz(t, m, v, p = (rnd() - 0.5) * 0.5){ if (midi) return push(t, m, v, 0.6, 'pizz'); const f = mtof(m), o = pan(p, PIZZ), lp = ctx.createBiquadFilter(), tau = 0.22 * Math.pow(0.5, (m - 48) / 24);
    lp.type = 'lowpass'; lp.Q.value = 1; lp.frequency.setValueAtTime(Math.min(6000, f * 9), t); lp.frequency.setTargetAtTime(f * 1.5, t, tau * 0.6); lp.connect(hit(t, o, v, tau));
    osc('sawtooth', f, t, t + tau * 6 + 0.05, lp); osc('triangle', f, t, t + tau * 6 + 0.05, lp); noiseHit(t, o, 'bandpass', f * 2, 3, v * 0.15, 0.008, 0.03); }
  // harp: a pluck that rings
  function harp(t, m, v, p = (m - 64) / 30){ if (midi) return push(t, m, v, 2.5, 'harp'); const f = mtof(m), o = pan(p, HARP), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.setTargetAtTime(f * 2, t, 0.25);
    lp.connect(hit(t, o, v, 1.1 * Math.pow(0.5, (m - 60) / 30))); osc('triangle', f, t, t + 3.5, lp); osc('sine', f * 2, t, t + 1.5, hit(t, o, v * 0.15, 0.3)); }
  // celesta: little bells in a box (the fundamental, a faint octave, a struck fourth partial), its hammer
  function celesta(t, m, v, p = (rnd() - 0.5) * 0.4){ if (midi) return push(t, m, v, 2.0, 'celesta'); const f = mtof(m), o = pan(p, CEL);
    osc('sine', f, t, t + 2.4, hit(t, o, v, 0.75)); osc('sine', f * 2, t, t + 1, hit(t, o, v * 0.18, 0.25)); osc('sine', f * 4.02, t, t + 0.4, hit(t, o, v * 0.07, 0.06)); noiseHit(t, o, 'highpass', 5000, 0.7, v * 0.06, 0.01, 0.04); }
  // strings, held under the chords
  function pad(t, notes, dur, v, cut = 1500){ if (midi) { for (const m of notes) push(t, m, v, dur, 'pad'); return; } for (const m of notes){ const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut; lp.Q.value = 0.3;
    lp.connect(g); g.connect(pan((rnd() - 0.5) * 0.8, PAD)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.6, dur * 0.35)); g.gain.setValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.6);
    for (const d of [-8, 0, 8]) osc('sawtooth', mtof(m), t, t + dur + 0.7, lp, d + (rnd() - 0.5) * 4); } }
  // a timpani's thump, and the woodblock
  const timp = (t, m, v) => { if (midi) return push(t, m, v, 2.0, 'timp'); const o = ctx.createOscillator(); o.frequency.setValueAtTime(mtof(m) * 1.5, t); o.frequency.exponentialRampToValueAtTime(mtof(m), t + 0.05); o.connect(hit(t, PERC, v, 0.5)); o.start(t); o.stop(t + 2.5);
    noiseHit(t, PERC, 'lowpass', 400, 0.7, v * 0.6, 0.04, 0.2); };
  const block = (t, f, v) => { if (midi) return push(t, Math.round(69 + 12 * Math.log2(f / 440)), v, 0.15, 'block'); osc('sine', f, t, t + 0.15, hit(t, PERC, v, 0.02)); noiseHit(t, PERC, 'bandpass', f * 2.2, 6, v * 0.4, 0.01, 0.05); };

  // ---- the score (G major). Melodies as [note, beats], 0 a rest
  const A1 = [[74, 1], [71, 0.5], [72, 0.5], [74, 1]], A2 = [[79, 2], [78, 1]], A3 = [[76, 1], [72, 1], [69, 1]], A4 = [[74, 3]],
    A5 = [[74, 1], [71, 0.5], [72, 0.5], [74, 1]], A6 = [[81, 1.5], [79, 0.5], [78, 1]], A7 = [[76, 0.5], [78, 0.5], [79, 1], [71, 1]], A8 = [[79, 2], [0, 1]];
  const B = [[71, 1], [76, 1], [79, 1], [78, 2], [76, 1], [74, 1], [72, 1], [69, 1], [71, 2.5], [69, 0.5], [67, 1], [66, 1], [64, 1]];   // autumn: the tune in E minor
  const STRUT = [[55, 0.5], [59, 0.5], [62, 1], [67, 1], [66, 0.5], [64, 0.5], [62, 1], [59, 1]];                                       // the proud hunter
  // chords: bass root, the chord (round middle C)
  const CH = { G: [43, [59, 62, 67]], Em: [40, [59, 64, 67]], Am: [45, [60, 64, 69]], D7: [38, [57, 60, 66]], D: [38, [57, 62, 66]], C: [36, [60, 64, 67]], B7: [35, [59, 63, 66]] };
  const play = (mel, bar0, fn) => { let b = 0; for (const [m, d] of mel){ if (m) fn(Math.max(0, at(bar0, b) + hum()), m, d * BEAT); b += d; } };
  // the waltz under it: the bass plucked on one, the chord on two and three
  const waltz = (bar, c, v = 1, chord = true) => { const [r, ch] = CH[c]; pizz(at(bar, 0) + hum(), r, 0.42 * v, -0.15);
    if (chord) for (const b of [1, 2]) for (const m of ch) pizz(at(bar, b) + hum(), m, 0.075 * v, (m - 62) / 14); };
  const SEC = { dawn: 0, spring: 4, summer: 8, hunt: 11, autumn: 14, kick: 19, winter: 21, window: 25, end: 28 };

  // dawn: the strings holding, a harp rising up each chord, the clarinet's pickup
  ['G', 'Em', 'C', 'D7'].forEach((c, i) => { const [r, ch] = CH[c]; pad(at(i), [r + 12, ...ch], BAR, 0.0045, 900 + 250 * i);
    [r + 12, ...ch, ch[0] + 12, ch[1] + 12].forEach((m, k) => harp(at(i, k * 0.5) + hum(), m, 0.05 + 0.01 * i)); });
  pizz(at(3, 0), 38, 0.3); clar(at(3, 2), 71, 0.1, BEAT * 0.45); clar(at(3, 2.5), 72, 0.1, BEAT * 0.45);
  // spring: the tune on the clarinet, the pizzicato waltz
  play([...A1, ...A2, ...A3, ...A4], SEC.spring, (t, m, d) => clar(t, m, 0.15, d * 0.95));
  ['G', 'Em', 'Am', 'D7'].forEach((c, i) => waltz(SEC.spring + i, c));
  // summer: its second half on the flute, the clarinet a third under it; the strings in
  play([...A5, ...A6, ...A7], SEC.summer, (t, m, d) => { flute(t, m + 12, 0.11, d * 0.95); clar(t, m - 4, 0.05, d * 0.9, 0.2); });
  ['G', 'D', 'C'].forEach((c, i) => { waltz(SEC.summer + i, c); pad(at(SEC.summer + i), CH[c][1].map(m => m + 12), BAR * 0.98, 0.004, 1800); });
  // the hunter: the tune comes home, then the bassoon struts, the woodblock ticking
  play(A8, SEC.hunt, (t, m, d) => { clar(t, m, 0.13, d * 0.9); flute(t, m + 12, 0.06, d * 0.9); }); waltz(SEC.hunt, 'G');
  play(STRUT, SEC.hunt + 1, (t, m, d) => bassoon(t, m, 0.16, d * 0.55));
  ['G', 'D7'].forEach((c, i) => { waltz(SEC.hunt + 1 + i, c, 0.8); for (let k = 0; k < 3; k++) block(at(SEC.hunt + 1 + i, k), k ? 900 : 1150, k ? 0.04 : 0.06); });
  // autumn: the tune in E minor, the clarinet over the harp's arpeggios, the strings
  play(B, SEC.autumn, (t, m, d) => clar(t, m, 0.15, d * 0.95));
  ['Em', 'B7', 'Am', 'B7', 'Em'].forEach((c, i) => { const [r, ch] = CH[c], bar = SEC.autumn + i; pizz(at(bar, 0), r, 0.36);
    [r + 12, ...ch, ch[2] + 5, ...ch.slice().reverse()].forEach((m, k) => harp(at(bar, k * 0.5) + hum(), m, 0.045));
    pad(at(bar), [r + 12, ...ch], BAR * 0.98, 0.0045, 1300); });
  // the kick: a thump just after the bar (the trunk), the strings struck low; silence while it falls; then the clarinet scampering away
  const thump = at(SEC.kick) + 0.3; timp(thump, 31, 0.5); for (const m of [31, 43, 50]) pizz(thump, m, 0.4, 0); block(thump, 700, 0.08);
  [79, 77, 76, 74, 72, 71, 69, 67, 65, 64, 62, 60, 59, 57, 55].forEach((m, i) => clar(at(SEC.kick, 1.2) + i * BEAT / 8.5, m, 0.12, BEAT * 0.2));   // (down the scale, a streak)
  [[67, 0], [62, 0.5], [67, 1], [62, 1.5], [67, 2]].forEach(([m, b]) => pizz(at(SEC.kick + 1, b), m, 0.18));   // (off across the yard)
  pizz(at(SEC.kick + 1, 2.5), 79, 0.12); block(at(SEC.kick + 1, 2.5), 1400, 0.05);
  // winter: the tune on the celesta, the strings far off, the bass soft
  play([...A1, ...A2, ...A3, ...A4], SEC.winter, (t, m, d) => celesta(t, m + 12, 0.17));
  ['G', 'Em', 'Am', 'D7'].forEach((c, i) => { const [r, ch] = CH[c], bar = SEC.winter + i; pizz(at(bar, 0), r, 0.28); pad(at(bar), [r + 12, ...ch], BAR * 0.98, 0.004, 1100);
    for (const b of [1, 2]) harp(at(bar, b) + hum(), ch[b], 0.03); });
  // the window, at night: quieter still; the celesta's second half, the clarinet low and long under it
  play([...A5, ...A6, ...A7], SEC.window, (t, m, d) => celesta(t, m + 12, 0.12));
  ['G', 'D', 'C'].forEach((c, i) => { const [r, ch] = CH[c], bar = SEC.window + i; pizz(at(bar, 0), r, 0.22); pad(at(bar), [r + 12, ...ch], BAR * 0.98, 0.0035, 950);
    clar(at(bar, 0), ch[0], 0.05, BAR * 0.92, 0.25); });
  // the end: the clarinet's tune once more, the waltz under it, and home
  play([...A1, ...A2, ...A7], SEC.end, (t, m, d) => clar(t, m, 0.14, d * 0.95));
  ['G', 'Em', 'C'].forEach((c, i) => { waltz(SEC.end + i, c, 0.85); pad(at(SEC.end + i), CH[c][1].map(m => m + 12), BAR * 0.98, 0.0035, 1300); });
  const fin = at(SEC.end + 3);   // the last chord: G with a sixth and a ninth, held to the end, the celesta climbing over it
  clar(fin, 79, 0.12, BAR * 1.35); pizz(fin, 31, 0.35, 0); pizz(fin, 43, 0.3, 0); pad(fin, [55, 59, 62, 64, 69], BAR * 1.4, 0.005, 1200);
  for (const m of [43, 50, 59, 64, 69, 74]) harp(fin + (m - 43) * 0.012, m, 0.05);
  [79, 83, 86, 88, 91].forEach((m, i) => celesta(fin + 0.4 + i * BEAT / 2, m, 0.09 - 0.012 * i, (i - 2) / 4));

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
  for (let i = 0; i < N; i++){ out.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i] * k)) * 32767, true); out.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i] * k)) * 32767, true); }
  const u8 = new Uint8Array(out.buffer); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return [btoa(s), report];
}

const puppeteer = await loadPuppeteer();
const browser = await launch(puppeteer, WORK, 'music', { width: 400, height: 300 });
const page = await browser.newPage();
const t0 = Date.now();
if (midi){
  // the same composition, as notes: WORK/midi-events.json for make_cat.py's FluidSynth path (--synth fluidsynth)
  const events = await page.evaluate(synth, { bpm: M.bpm, beats: M.beats || 3, bars: M.bars, tail: M.tail, midi: true });
  fs.writeFileSync(path.join(WORK, 'midi-events.json'), JSON.stringify(events));
  await browser.close();
  console.log(`  ${M.bars} bars of ${M.beats || 3} at ${M.bpm} a minute: ${events.length} notes for FluidSynth, ${((Date.now() - t0) / 1000).toFixed(1)} s to collect`);
} else {
  const [b64, report] = await page.evaluate(synth, { bpm: M.bpm, beats: M.beats || 3, bars: M.bars, tail: M.tail });
  fs.writeFileSync(M.out, Buffer.from(b64, 'base64'));
  await browser.close();
  console.log(`  ${M.bars} bars of ${M.beats || 3} at ${M.bpm} a minute, ${((Date.now() - t0) / 1000).toFixed(1)} s to play; ${report}`);
}
