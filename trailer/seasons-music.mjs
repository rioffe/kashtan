// The Four Seasons' music: Antonio Vivaldi's own, Le quattro stagioni (Op. 8 Nos. 1-4), from the Mutopia Project's editions of the four
// concertos (CC BY-SA 3.0), played through the recorded samples of the MuseScore General SoundFont (MIT; FluidR3 by Frank Wen, FluidR3Mono
// by Michael Cowgill, adapted by S. Christian Collins) in Chrome's Web Audio, offline: the same every run, and on the film's bars to the
// sample. make_seasons.py picks the excerpts and writes their notes into the plan (plan.music.notes: each note's time on the film's
// clock, length, key, velocity and part); this plays them:
//   the solo violin (Violin), the first and second violins and the violas (the string section), the cellos (Cello) with the double basses
//   an octave under them (Contrabass) and the harpsichord on the bass line, the continuo
//   node seasons-music.mjs WORK    -> plan.music.out (WORK/music.wav)
import fs from 'fs';
import path from 'path';
import { HERE, loadPlan, loadPuppeteer, launch } from './lib.mjs';
import { loadPresets } from './sf2.mjs';

const WORK = process.argv[2] || path.join(HERE, 'work', 'seasons'), plan = loadPlan(WORK), M = plan.music;
// the parts: their SoundFont program, how loud, where (pan), an octave's shift; the cellos' line doubled by the basses and the harpsichord
const PARTS = { solo: [[40, 1.0, 0.02, 0]], v1: [[48, 0.78, -0.42, 0]], v2: [[48, 0.72, 0.34, 0]], va: [[48, 0.62, 0.14, 0]],
  vc: [[42, 0.85, 0.26, 0], [43, 0.5, 0.36, -12], [6, 0.42, -0.12, 0]] };
const SF = loadPresets(M.soundfont, [...new Set(Object.values(PARTS).flat().map(p => p[0]))]);

async function synth({ notes, parts, presets, samples, total, sections }){
  const SR = 48000, LEN = total + 1.5, ctx = new OfflineAudioContext(2, Math.ceil(LEN * SR), SR);
  let seed = 1725; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), tc = v => 2 ** (v / 1200);
  // the hall: a warm reverb under everything, a gentle compressor over it
  const master = ctx.createGain(), comp = ctx.createDynamicsCompressor(); master.gain.value = 0.5;
  comp.threshold.value = -18; comp.ratio.value = 2.2; comp.attack.value = 0.02; comp.release.value = 0.3; comp.knee.value = 12; master.connect(comp); comp.connect(ctx.destination);
  const rev = ctx.createConvolver(); { const n = Math.floor(SR * 2.8), b = ctx.createBuffer(2, n, SR);
    for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++){ const k = i / n; lp += ((rnd() * 2 - 1) - lp) * (0.5 - 0.38 * k); d[i] = lp * Math.exp(-i / SR / 0.55) * Math.min(1, i / (SR * 0.015)); } }
    rev.buffer = b; }
  const revG = ctx.createGain(); revG.gain.value = 0.32; rev.connect(revG); revG.connect(master);
  const dry = ctx.createGain(); dry.connect(master); const send = ctx.createGain(); send.gain.value = 1; send.connect(rev);
  // the samples, decoded (each SF3 sample is its own Ogg stream)
  const sbuf = await Promise.all(samples.map(async s => { const bytes = Uint8Array.from(atob(s.b64), c => c.charCodeAt(0));
    if (s.vorbis) return ctx.decodeAudioData(bytes.buffer);
    const pcm = new Int16Array(bytes.buffer), ab = ctx.createBuffer(1, pcm.length, s.rate), d = ab.getChannelData(0); for (let i = 0; i < pcm.length; i++) d[i] = pcm[i] / 32768; return ab; }));
  // a note on one program: every zone that covers its key and velocity (the string section's come in stereo pairs)
  function voice(prog, t, dur, key, vel, level, pan){
    for (const z of presets[prog].zones){ if (key < z.key[0] || key > z.key[1] || vel < z.vel[0] || vel > z.vel[1]) continue;
      const g = z.g, S = samples[z.sample], B = sbuf[z.sample], gv = op => g[op] ?? 0;
      const root = gv(58) >= 0 ? gv(58) : S.root, cents = (key - root) * (g[56] ?? 100) + gv(51) * 100 + gv(52) + S.corr;
      const src = ctx.createBufferSource(); src.buffer = B; src.playbackRate.value = tc(cents);
      if ((gv(54) & 1) && S.loopEnd > S.loopStart){ src.loop = true; src.loopStart = (S.loopStart + gv(2) + 32768 * gv(45)) / S.rate; src.loopEnd = Math.min(B.duration, (S.loopEnd + gv(3) + 32768 * gv(50)) / S.rate); }
      const amp = level * 10 ** (-0.4 * gv(48) / 200) * (vel / 127) ** 2, sus = 10 ** (-clamp(gv(37), 0, 1440) / 200);
      const dl = tc(gv(33)), at = tc(gv(34)), hd = tc(gv(35)), dc = tc(gv(36)), rl = Math.max(0.03, tc(gv(38))), off = t + Math.max(0.05, dur);
      const env = ctx.createGain(), e = env.gain; e.setValueAtTime(0, t);
      const a1 = Math.min(off, t + dl + at); e.setValueAtTime(0, Math.min(off, t + dl)); e.linearRampToValueAtTime(amp * Math.min(1, (a1 - t - dl) / Math.max(1e-3, at) + (at < 2e-3 ? 1 : 0)), a1);
      if (t + dl + at + hd < off) e.setTargetAtTime(amp * sus, t + dl + at + hd, dc / 5);
      e.setTargetAtTime(0, off, rl / 4.5);
      let out = env; const fc = (g[8] ?? 13500) - 2400 * (1 - vel / 127);
      if (fc < 13400){ const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(20000, 8.176 * tc(fc)); f.Q.value = Math.max(0.0001, 10 ** (gv(9) / 200) * 0.707); src.connect(f); f.connect(env); } else src.connect(env);
      const p = ctx.createStereoPanner(); p.pan.value = clamp(pan + gv(17) / 500 * 0.35, -1, 1); out.connect(p); p.connect(dry); const sg = ctx.createGain(); sg.gain.value = 0.55; p.connect(sg); sg.connect(send);
      src.start(t, (gv(0) + 32768 * gv(4)) / S.rate); src.stop(off + rl * 1.2 + 0.05); } }
  for (const n of notes) for (const [prog, level, pan, oct] of parts[n.part]){
    const t = Math.max(0, n.t + (rnd() - 0.5) * 0.008), vel = clamp(Math.round(n.v * (0.94 + 0.12 * rnd())), 1, 127);
    voice(prog, t, n.d, n.m + oct, vel, level, pan); }
  const SEC = sections;
  const buf = await ctx.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), N = buf.length;
  let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const k = 0.89 / peak, rms = (a, b) => { let s = 0; for (let i = Math.floor(a * SR); i < Math.min(N, b * SR); i++) s += (L[i] * L[i] + R[i] * R[i]) / 2; return Math.sqrt(s / ((b - a) * SR)) * k; };
  const db = x => (20 * Math.log10(x)).toFixed(1), secs = Object.entries(SEC), report = 'peak ' + db(peak) + ' dBFS before normalizing; loudness (RMS) ' +
    secs.map(([n, b], i) => `${n} ${db(rms(b, i + 1 < secs.length ? secs[i + 1][1] : total))}`).join(' ') + ' dB';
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
const samples = SF.samples.map(s => ({ ...s, b64: Buffer.from(s.data).toString('base64'), data: undefined }));
const [b64, report] = await page.evaluate(synth, { notes: M.notes, parts: PARTS, presets: SF.presets, samples, total: M.total, sections: M.sections });
fs.writeFileSync(M.out, Buffer.from(b64, 'base64'));
await browser.close();
console.log(`  ${M.notes.length} notes, ${M.total.toFixed(1)} s, ${((Date.now() - t0) / 1000).toFixed(1)} s to play; ${report}`);
