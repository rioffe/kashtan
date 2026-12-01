// My Room's music: an original theme for piano, celesta and cello, in waltz time (3/4, 72 a minute: a bar is 2.5 s), and its four
// variations, one to each season of the film; played by synthesized instruments in Chrome's Web Audio, offline: the same every run, and
// on the cut's bars to the sample (bar 0 is the video's first frame). The theme is in F: a phrase to a half close and its answer home.
//   spring     8 bars  the celesta has the tune over the piano's waltz, the strings far off: the theme's first half and its answer's last
//   summer    14 bars  the violins take it, the piano running in quavers under them, the cellos on the bass; the whole of the first
//                      phrase, the answer's first half, and two bars turning towards D minor
//   autumn     8 bars  in D minor, the tune down in the cello, the piano's quavers soft, the violins holding high
//   winter    13 bars  the piano alone at night, the tune as it was, its left hand rocking; the celesta comes back for the answer's
//                      close, and the last chord rolled up the piano, the celesta high over it, ringing under the end card
//   node room-music.mjs WORK          -> plan.music.out (WORK/music.wav)
//   node room-music.mjs WORK --midi   -> WORK/midi-events.json (the same notes, for FluidSynth via make_room.py --synth fluidsynth)
import fs from 'fs';
import path from 'path';
import { HERE, loadPlan, loadPuppeteer, launch } from './lib.mjs';

const WORK = process.argv[2] || path.join(HERE, 'work', 'room'), midi = process.argv.includes('--midi'), plan = loadPlan(WORK), M = plan.music;

async function synth({ bpm, beats, bars, tail, midi }){
  const SR = 48000, BEAT = 60 / bpm, BAR = beats * BEAT, LEN = bars * BAR + tail + 0.5;
  const ctx = midi ? null : new OfflineAudioContext(2, Math.ceil(LEN * SR), SR);
  let seed = 1984; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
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
  const PNO = midi ? null : bus(1, 0.28), STR = midi ? null : bus(1, 0.42), LOW = midi ? null : bus(1, 0.3), CEL = midi ? null : bus(1, 0.4);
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
  function bow(t, m, v, dur, { att = 0.16, rel = 0.35, cut = 2800, p = 0, out = STR, vib = 1 } = {}){ if (midi) return; const f = mtof(m), o = pan(p, out), g = ctx.createGain(), lp = ctx.createBiquadFilter(), end = t + dur, stop = end + rel + 0.05;
    lp.type = 'lowpass'; lp.frequency.value = Math.min(cut, f * 7); lp.Q.value = 0.5; lp.connect(g); g.connect(o);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(att, dur * 0.6)); g.gain.setValueAtTime(v, Math.max(t + Math.min(att, dur * 0.6), end - 0.02)); g.gain.linearRampToValueAtTime(0, end + rel);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.1 + rnd() * 0.7; lfo.connect(lg); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + Math.min(0.25, dur * 0.4));
    lg.gain.linearRampToValueAtTime(dur > 0.6 ? 9 * vib : 2 * vib, t + Math.min(0.8, dur)); lfo.start(t); lfo.stop(stop);
    for (const d of [-7, 0, 7]){ const s = osc('sawtooth', f, t, stop, lp, d + (rnd() - 0.5) * 4); lg.connect(s.detune); }
    const r = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), rg = ctx.createGain(); r.buffer = noise; bf.type = 'bandpass'; bf.frequency.value = Math.min(5000, f * 3); bf.Q.value = 0.8;   // (the bow's hair on the string)
    rg.gain.setValueAtTime(0, t); rg.gain.linearRampToValueAtTime(v * 0.18, t + 0.03); rg.gain.setTargetAtTime(v * 0.04, t + 0.03, 0.08); rg.gain.setTargetAtTime(0, end, 0.1); r.connect(bf); bf.connect(rg); rg.connect(o); r.start(t, rnd()); r.stop(stop); }
  // the sections: violins (left), the violas and seconds holding chords, cellos (right), basses an octave under the cellos
  const violin = (t, m, v, dur) => midi ? push(t, m, v, dur, 'violin') : bow(t, m, v, dur, { p: -0.35, cut: 3400 });
  const cello = (t, m, v, dur) => midi ? push(t, m, v, dur, 'cello') : bow(t, m, v, dur, { p: 0.35, cut: 1800, att: 0.12 });
  const walkNote = (t, m, v, dur) => { if (midi) { push(t, m, v, dur, 'bass'); push(t, m - 12, v * 0.55, dur, 'bass'); return; } bow(t, m, v, dur, { p: 0.32, cut: 1300, att: 0.035, rel: 0.12, vib: 0.3, out: LOW }); bow(t, m - 12, v * 0.55, dur, { p: 0.2, cut: 700, att: 0.04, rel: 0.12, vib: 0.2, out: LOW }); };
  const hold = (t, notes, dur, v, cut = 1600) => { if (midi) { for (const m of notes) push(t, m, v, dur, 'strings'); return; } for (const m of notes) bow(t, m, v, dur, { p: (m - 64) / 20, cut, att: 0.5, rel: 0.6, vib: 0.6 }); };

  // the celesta: little steel bars struck by felt hammers over wooden resonators, so nearly a pure tone, its octave a breath over it and
  // gone first, a glint of the bar's own higher mode; a bell's long fall, shorter up high. (It sounds an octave over what it is given)
  function celesta(t, m, v, dur, p = -0.22){ if (midi) return push(t, m + 12, v, Math.max(dur, 0.3), 'celesta'); const f = mtof(m + 12), o = pan(p, CEL), tau = 1.5 * 0.5 ** ((m - 72) / 16), off = t + Math.max(dur, 0.3), stop = off + 0.8;
    for (const [n, a, k] of [[1, 1, 1], [2, 0.3, 0.42], [3, 0.05, 0.3], [4.16, 0.045, 0.16]]){ const g = ctx.createGain(); g.connect(o);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, tau * k); g.gain.setTargetAtTime(0, off, 0.18);
      osc('sine', f * n, t, stop, g, (rnd() - 0.5) * 3); }
    const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), hg = ctx.createGain(); s.buffer = noise; bf.type = 'bandpass'; bf.frequency.value = Math.min(7000, f * 3); bf.Q.value = 2;   // (the felt on the bar)
    hg.gain.setValueAtTime(v * 0.12, t); hg.gain.setTargetAtTime(0, t, 0.004); s.connect(bf); bf.connect(hg); hg.connect(o); s.start(t, rnd() * 1.5); s.stop(t + 0.03); }

  // ---- the score. Melodies as [note, beats], 0 a rest; chords: the bass's root, and the chord round middle C; one chord to a bar
  const CH = { F: [41, [60, 65, 69]], Dm: [38, [62, 65, 69]], Bbmaj7: [46, [62, 65, 69]], Bb: [46, [62, 65, 70]], Gm: [43, [62, 67, 70]], Gm7: [43, [62, 65, 70]],
    C: [48, [60, 64, 67]], C7: [48, [60, 64, 70]], Am: [45, [60, 64, 69]], A7: [45, [61, 64, 67]] };
  const bars_ = cs => cs.map(c => [c, 3]);
  const play = (mel, bar0, fn) => { let b = 0; for (const [m, d] of mel){ if (m) fn(Math.max(0, at(bar0, b) + hum()), m, d * BEAT); b += d; } };
  const harm = (bar0, seq, fn) => { let b = 0; for (const [c, d] of seq){ fn(at(bar0, b), CH[c], d, bar0 + Math.floor(b / beats)); b += d; } };
  // the piano's waltz: the bass on one, the chord on two and three
  const waltz = (bar0, seq, v, low = 12) => harm(bar0, seq, (t, [r, ch], d) => { for (let k = 0; k < d; k++){ const tt = Math.max(0, t + k * BEAT + hum());
    if (k % 3 === 0) piano(tt, r + low, v * 1.15, BEAT * 0.95); else for (const m of ch) piano(tt, m - 12 + (m < 62 ? 12 : 0), v * (k % 3 === 1 ? 0.5 : 0.4), BEAT * 0.55); } });
  // the piano running in quavers up and down the chord, the bass under it
  const run = (bar0, seq, v, lo = 53) => harm(bar0, seq, (t0, [r, ch], d) => { const t = t0 + 0.004; const tones = []; for (let o = 0; o < 3; o++) for (const m of ch){ const x = m - 12 + o * 12; if (x >= lo && x <= lo + 19) tones.push(x); }
    tones.sort((a, b) => a - b); const up = [...tones, ...tones.slice(1, -1).reverse()];
    piano(t + hum(), r, v * 1.3, d * BEAT * 0.95); for (let k = 0; k < d * 2; k++) piano(t + k * BEAT / 2 + hum(), up[k % up.length], v * (k % 2 ? 0.7 : 0.85), BEAT * 0.55); });
  // the left hand rocking: the bass, then the chord broken upwards in quavers
  const rock = (bar0, seq, v) => harm(bar0, seq, (t0, [r, ch], d) => { const t = t0 + 0.004; piano(t + hum(), r, v * 1.2, d * BEAT * 0.97); const arp = [r + 12, ...ch.map(m => m - 12 + (m < 60 ? 12 : 0)).sort((a, b) => a - b), r + 24];
    for (let k = 1; k < d * 2; k++) piano(t + k * BEAT / 2 + hum(), arp[k % arp.length], v * 0.55, BEAT * 0.9); });

  // the theme: its first phrase, to a half close, and its answer, home
  const A = [[69, 2], [72, 1], [77, 2], [76, 1], [74, 1], [72, 1], [69, 1], [72, 3], [70, 2], [74, 1], [79, 2], [77, 1], [76, 1.5], [74, 0.5], [72, 1], [72, 2], [0, 1]];
  const Ah = bars_(['F', 'Dm', 'Bbmaj7', 'F', 'Gm', 'C7', 'Am', 'C']);
  const B = [[69, 2], [72, 1], [77, 2], [76, 1], [74, 1], [72, 1], [70, 1], [69, 3], [67, 2], [70, 1], [76, 2], [74, 1], [72, 1], [70, 1], [67, 1], [65, 3]];
  const Bh = bars_(['F', 'Dm', 'Gm7', 'F', 'C7', 'C7', 'C7', 'F']);
  const half = (mel, from) => { let b = 0, out = []; for (const n of mel){ if (b >= from * 3 && b < from * 3 + 12) out.push(n); b += n[1]; } return out; };   // (four bars of a phrase, from bar `from`)
  // autumn's: the theme in D minor, down in the cello
  const AU = [[53, 2], [57, 1], [62, 2], [61, 1], [58, 1], [57, 1], [53, 1], [57, 3], [55, 2], [58, 1], [64, 2], [62, 1], [61, 1], [64, 1], [61, 1], [62, 3]];
  const AUh = bars_(['Dm', 'A7', 'Bb', 'F', 'Gm', 'A7', 'A7', 'Dm']);
  const SEC = { spring: 0, summer: 8, autumn: 22, winter: 30, close: 38 };

  // SPRING. The celesta's tune over the piano's waltz: the theme's first half, and its answer's last
  play([...half(A, 0), ...half(B, 4)], SEC.spring, (t, m, d) => { celesta(t, m, 0.085, d); piano(t, m, 0.03, d * 0.9, -0.1); });
  waltz(SEC.spring, [...Ah.slice(0, 4), ...Bh.slice(4)], 0.048);
  harm(SEC.spring, [...Ah.slice(0, 4), ...Bh.slice(4)], (t, [r, ch], d) => hold(t, ch.map(m => m + 12), d * BEAT, 0.0016, 1500));
  // SUMMER. The violins take it (the seconds a third under), the piano running, the cellos on the bass; the first phrase, the answer's
  // first half, and two bars turning to D minor
  const SUM = [...A, ...half(B, 0), [70, 3], [73, 3]], SUMh = [...Ah, ...Bh.slice(0, 4), ...bars_(['Gm', 'A7'])];
  const FMAJ = [5, 7, 9, 10, 0, 2, 4], inF = m => FMAJ.includes(((m % 12) + 12) % 12), third = m => inF(m - 3) ? m - 3 : m - 4;
  play(SUM, SEC.summer, (t, m, d) => { violin(t, m, 0.034, d * 0.98); violin(t, third(m), 0.014, d * 0.95); });
  run(SEC.summer, SUMh, 0.046); harm(SEC.summer, SUMh, (t, [r, ch], d) => { cello(t, r + 12, 0.018, d * BEAT * 0.97); hold(t, ch, d * BEAT, 0.0022, 1400); });
  // AUTUMN. In D minor, the tune down in the cello, the piano's quavers soft, the violins holding high
  play(AU, SEC.autumn, (t, m, d) => cello(t, m, 0.05, d * 0.98)); run(SEC.autumn, AUh, 0.034, 57);
  harm(SEC.autumn, AUh, (t, [r, ch], d) => hold(t, ch.map(m => m + 12), d * BEAT, 0.0024, 1700));
  // WINTER. The piano alone at night, the tune as it was, the left hand rocking
  play(A, SEC.winter, (t, m, d) => piano(t, m, 0.1, d * 0.97)); rock(SEC.winter, Ah, 0.045);
  // the close: the celesta back for the answer's last four bars, over the piano; then the last chord, F, rolled up the piano and held by
  // the strings far off, the celesta high over it once more, like snow in the lamp's light
  play(half(B, 4), SEC.close, (t, m, d) => { piano(t, m, 0.09, d * 0.97); celesta(t, m, 0.06, d, -0.3); }); rock(SEC.close, Bh.slice(4), 0.042);
  harm(SEC.close, Bh.slice(4), (t, [r, ch], d) => hold(t, ch, d * BEAT, 0.0016, 1100));
  const fin = at(SEC.close + 4);
  [29, 41, 48, 53, 57, 60, 65, 69, 72, 77].forEach((m, i) => piano(fin + i * 0.05, m, m < 50 ? 0.075 : 0.055, BAR * 2 + tail));
  hold(fin, [53, 60, 65, 69, 72], BAR + tail, 0.0026, 1000);
  if (midi) push(fin, 41, 0.016, BAR + tail, 'bass'); else bow(fin, 41, 0.016, BAR + tail, { p: 0.3, cut: 800, att: 0.4, rel: 1.4, out: LOW });
  [77, 81, 84, 89].forEach((m, i) => celesta(fin + BAR * 0.5 + i * BEAT * 0.75, m, 0.05 - 0.007 * i, BAR * 1.5));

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
  // the same composition, as notes: WORK/midi-events.json for make_room.py's FluidSynth path (--synth fluidsynth)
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
