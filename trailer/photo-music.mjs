// Watch the Birdie!'s music: an original foxtrot in F (4/4, 120 a minute: a bar is 2 s) for a small band: the clarinet with the tune,
// the piano, the bass plucked, brushes on the snare, the xylophone; a muted trumpet for the prints that did not come out; the vibraphone
// and the strings for the night; an accordion's tango for the darkroom; the flute for the album's leaves, and a bird at the end. Played by
// synthesized instruments in Chrome's Web Audio, offline: the same every run, and on the cut's bars to the sample (bar 0 is the video's
// first frame). Its parts begin where the film's do, and it hits what the film does: each shutter in photo-shots.js falls on a beat.
//   morning    0-2   the piano alone, the tune high and soft
//   day        3-18  the band, the clarinet's tune ("watch the bir-die"); at each shutter a stab and a rest. The cat's miaow down the
//                    clarinet, the kick's thump and the birds up the xylophone and the flute, the focusing ring's three clicks
//                    and the aperture ring's up the xylophone, the band holding its breath through the half second on B
//   bad       19-21  the band stops: a muted trumpet's wah, wah, wah, waaah, a print to each
//   night     22-35  D minor: the vibraphone down the dials, the strings; the clarinet shaking while B is held in my hands; on the
//                    sill nothing but a pulse while B is held four seconds; by the fire, F again, the clarinet low
//   darkroom  36-44  a tango in D minor on the accordion, the clarinet over it, the enlarger's timer on the woodblock, the strings
//                    swelling as the picture comes up, pizzicato drips from the prints on the line; its ending, chan-chan
//   album     45-55  the morning: the piano, then the band with the strings, the flute running up as each leaf turns (and down as
//                    one turns back); the birds; the last chord, and a bird over it
//   node photo-music.mjs WORK          -> plan.music.out (WORK/music.wav)
//   node photo-music.mjs WORK --midi   -> WORK/midi-events.json (the same notes, for FluidSynth via make_photo.py --synth fluidsynth)
import fs from 'fs';
import path from 'path';
import { HERE, loadPlan, loadPuppeteer, launch } from './lib.mjs';

const WORK = process.argv[2] || path.join(HERE, 'work', 'photo'), midi = process.argv.includes('--midi'), plan = loadPlan(WORK), M = plan.music;

async function synth({ bpm, beats, bars, tail, midi }){
  const SR = 48000, BEAT = 60 / bpm, BAR = beats * BEAT, LEN = bars * BAR + tail + 0.5;
  const ctx = midi ? null : new OfflineAudioContext(2, Math.ceil(LEN * SR), SR);
  // two streams of random numbers: the sound's (its detunings, its noise; only in Web Audio) and the composition's (which notes the birds
  // twitter), so the notes are the same in Web Audio and for FluidSynth
  let seed = 1984; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  let cseed = 6411; const crnd = () => ((cseed = (cseed * 16807) % 2147483647) - 1) / 2147483646;
  const mtof = m => 440 * 2 ** ((m - 69) / 12), at = (bar, beat = 0) => bar * BAR + beat * BEAT, hum = () => (midi ? 0 : (rnd() - 0.5) * 0.01);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const events = []; const push = (t, m, v, d, i) => events.push({ t: Math.max(0, t), m: Math.round(m), v, d: Math.max(0.05, d), i });
  // a glide, for FluidSynth: the semitones on the way, one after another
  const gl = (part, t, m, v, dur, [m1, gd, g0 = 0]) => { const n = Math.max(1, Math.abs(m1 - m)); push(t, m, v, g0 + 0.06, part);
    for (let k = 1; k <= n; k++) push(t + g0 + gd * k / n, m + Math.sign(m1 - m) * k, v, k === n ? Math.max(0.08, dur - g0 - gd) : gd / n, part); };
  // the room: a reverb, a gentle compressor over everything
  const master = midi ? null : ctx.createGain(), comp = midi ? null : ctx.createDynamicsCompressor();
  if (!midi){ comp.threshold.value = -16; comp.ratio.value = 2.2; comp.attack.value = 0.012; comp.release.value = 0.3; comp.knee.value = 12;
    master.connect(comp); comp.connect(ctx.destination); }
  const rev = midi ? null : ctx.createConvolver();
  if (!midi){ const n = Math.floor(SR * 2.6), b = ctx.createBuffer(2, n, SR);
    for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++){ const k = i / n; lp += ((rnd() * 2 - 1) - lp) * (0.6 - 0.45 * k); d[i] = lp * Math.exp(-i / SR / 0.5) * Math.min(1, i / (SR * 0.008)); } }
    rev.buffer = b; }
  const revG = midi ? null : ctx.createGain(); if (!midi){ revG.gain.value = 0.5; rev.connect(revG); revG.connect(master); }
  const bus = (g, send) => { if (midi) return null; const n = ctx.createGain(); n.gain.value = g; n.connect(master); const s = ctx.createGain(); s.gain.value = send; n.connect(s); s.connect(rev); return n; };
  const WIND = bus(1, 0.3), PNO = bus(1, 0.22), STR = bus(1, 0.42), LOW = bus(1, 0.12), MAL = bus(1, 0.32), ACC = bus(1, 0.2), PERC = bus(1, 0.16), PZ = bus(1, 0.26), FX = bus(1, 0.4);
  const noise = midi ? null : ctx.createBuffer(1, SR * 2, SR); if (!midi){ const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const osc = (type, f, t0, t1, out, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(out); o.start(t0); o.stop(t1); return o; };
  const pan = (p, out) => { const n = ctx.createStereoPanner(); n.pan.value = clamp(p, -1, 1); n.connect(out); return n; };
  const hit = (t, out, v, tau) => { const g = ctx.createGain(); g.connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, tau); return g; };
  const noiseHit = (t, out, type, f, q, v, tau, len = 0.4) => { const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(); s.buffer = noise; bf.type = type; bf.frequency.value = f; bf.Q.value = q;
    s.connect(bf); bf.connect(hit(t, out, v, tau)); s.start(t, len > 0.5 ? 0 : rnd() * 1.5); s.stop(t + Math.min(len, 1.95)); };
  // a held note with a soft attack and a vibrato coming in as it is held (vib: [rate, depth in cents, at once])
  const held = (t, dur, v, att, out, vib, build) => { const g = ctx.createGain(), end = t + dur; g.connect(out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setTargetAtTime(v * 0.85, t + att, 0.35); g.gain.setTargetAtTime(0, end, 0.07);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = vib[0]; lg.gain.setValueAtTime(0, t);
    if (vib[2]) lg.gain.linearRampToValueAtTime(vib[1], t + 0.15); else { lg.gain.linearRampToValueAtTime(0, t + Math.min(0.25, dur * 0.4)); lg.gain.linearRampToValueAtTime(dur > 0.45 ? vib[1] : vib[1] * 0.3, t + Math.max(0.3, dur * 0.8)); }
    lfo.connect(lg); build(g, lg, end + 0.4); lfo.start(t); lfo.stop(end + 0.4); return g; };
  const glideTo = (o, f, t, glide) => { if (glide){ const [m1, gd, g0 = 0] = glide; o.frequency.setValueAtTime(f, t + g0); o.frequency.exponentialRampToValueAtTime(mtof(m1), t + g0 + gd); } };

  // ---- the band
  // the clarinet: odd harmonics (a square wave, softened), dark below and brighter as it climbs; glide for the cat's miaow
  function clar(t, m, v, dur, { p = -0.18, glide, vib = [5.2, 10] } = {}){ t = Math.max(0, t); if (midi) return glide ? gl('clarinet', t, m, v, dur, glide) : push(t, m, v, dur, 'clarinet');
    const f = mtof(m), o = pan(p, WIND);
    held(t, dur, v, 0.03, o, vib, (g, lg, stop) => { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(4500, f * 4.5); lp.Q.value = 0.7; lp.connect(g);
      const s = osc('square', f, t, stop, lp), s2 = osc('sine', f, t, stop, g); lg.connect(s.detune); lg.connect(s2.detune); glideTo(s, f, t, glide); glideTo(s2, f, t, glide); });
    noiseHit(t, o, 'bandpass', f * 3, 2, v * 0.08, 0.05, 0.15); }
  // the flute: a sine and a little of its octave, a breath over it
  function flute(t, m, v, dur, p = 0.3){ t = Math.max(0, t); if (midi) return push(t, m, v, dur, 'flute'); const f = mtof(m), o = pan(p, WIND);
    held(t, dur, v, 0.03, o, [5.4, 9], (g, lg, stop) => { const a = osc('sine', f, t, stop, g), b = ctx.createGain(); b.gain.value = 0.14; b.connect(g); const c = osc('sine', f * 2, t, stop, b); lg.connect(a.detune); lg.connect(c.detune); });
    const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; bf.type = 'bandpass'; bf.frequency.value = Math.min(9000, f * 1.5); bf.Q.value = 1.2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.06, t + 0.03); g.gain.setTargetAtTime(v * 0.02, t + 0.04, 0.08); g.gain.setTargetAtTime(0, t + dur, 0.05);
    s.connect(bf); bf.connect(g); g.connect(o); s.start(t, rnd()); s.stop(t + dur + 0.3); }
  // the trumpet with a plunger: a brassy pair of saws through a narrow band that the plunger opens and shuts, wah, once or more a note
  function trumpet(t, m, v, dur, { p = 0.32, wahs = 1, glide } = {}){ t = Math.max(0, t); if (midi) return glide ? gl('trumpet', t, m, v, dur, glide) : push(t, m, v, dur, 'trumpet');
    const f = mtof(m), o = pan(p, WIND);
    held(t, dur, v, 0.03, o, [5.6, 16], (g, lg, stop) => { const bp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.6; lp.type = 'lowpass'; lp.frequency.value = 3800; bp.connect(lp); lp.connect(g);
      const lo = f * 1.1, hi = Math.min(3200, f * 5); bp.frequency.setValueAtTime(lo, t);
      for (let k = 0; k < wahs; k++){ const a = t + dur * k / wahs, w = dur / wahs; bp.frequency.setValueAtTime(lo, a); bp.frequency.exponentialRampToValueAtTime(hi, a + w * 0.4); bp.frequency.exponentialRampToValueAtTime(lo * 1.15, a + w * 0.95); }
      for (const d of [-4, 4]){ const s = osc('sawtooth', f, t, stop, bp, d); lg.connect(s.detune); glideTo(s, f, t, glide); } }); }
  // the piano: a struck string's partials, a little sharp as they climb, the high ones dying first; the damper; the hammer
  function piano(t, m, v, dur, p = (m - 62) / 50){ t = Math.max(0, t); if (midi) return push(t, m, v, dur, 'piano'); const f = mtof(m), o = pan(p, PNO), B = 0.0003 * 2 ** ((m - 60) / 20), ring = 9 * 0.5 ** ((m - 40) / 17);
    const off = t + Math.max(0.08, dur), bright = 0.35 + v * 6, stop = off + 0.5;
    for (let n = 1; n <= 14; n++){ const fn = n * f * Math.sqrt(1 + B * n * n); if (fn > 10000) break;
      const a = v * n ** -1.15 * (n === 1 ? 1 : Math.min(1, bright / n)), tau = ring / 6.9 / (1 + 0.45 * (n - 1)), g = ctx.createGain(); g.connect(o);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.004);
      if (off > t + 0.3){ g.gain.setTargetAtTime(a * 0.42, t + 0.004, 0.09); g.gain.setTargetAtTime(0, t + 0.3, tau); }
      g.gain.setTargetAtTime(0, off, 0.09);
      if (n <= 2){ osc('sine', fn, t, stop, g, -0.9); osc('sine', fn, t, stop, g, 1.1); } else osc('sine', fn, t, stop, g); }
    const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), hg = ctx.createGain(); s.buffer = noise; bf.type = 'bandpass'; bf.frequency.value = Math.min(4500, f * 5); bf.Q.value = 1.4;
    hg.gain.setValueAtTime(v * 0.25, t); hg.gain.setTargetAtTime(0, t, 0.008); s.connect(bf); bf.connect(hg); hg.connect(o); s.start(t, rnd() * 1.5); s.stop(t + 0.06); }
  // the double bass, plucked: low, its brightness and its ring dying
  function bass(t, m, v, dur = 0.9){ t = Math.max(0, t); if (midi) return push(t, m, v, dur, 'bass'); const f = mtof(m), o = pan(0.05, LOW), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.9;
    lp.frequency.setValueAtTime(f * 7, t); lp.frequency.setTargetAtTime(f * 1.6, t, 0.08); const g = hit(t, o, v, 0.35); g.gain.setTargetAtTime(0, t + dur, 0.06); lp.connect(g);
    osc('triangle', f, t, t + dur + 0.4, lp); osc('sawtooth', f, t, t + dur + 0.4, lp); noiseHit(t, o, 'bandpass', f * 3, 2, v * 0.1, 0.01, 0.04); }
  // the xylophone: a hard mallet on a rosewood bar tuned so its next mode is a twelfth up; short, a click of the mallet
  function xylo(t, m, v, p = (m - 80) / 30){ t = Math.max(0, t); if (midi) return push(t, m, v, 0.3, 'xylo'); const f = mtof(m), o = pan(p, MAL), tau = 0.3 * 0.5 ** ((m - 72) / 24);
    for (const [n, a, k] of [[1, 1, 1], [3.0, 0.3, 0.45], [6.3, 0.07, 0.2]]) if (f * n < 16000) osc('sine', f * n, t, t + tau * 6 * k + 0.05, hit(t, o, v * a, tau * k));
    noiseHit(t, o, 'bandpass', Math.min(8000, f * 2.5), 1.5, v * 0.35, 0.006, 0.03); }
  // the vibraphone: soft mallets on aluminium bars, a long ring, the motor's fans beating it; damped when its time is up
  function vibes(t, m, v, dur = 1.5, p = (m - 72) / 36){ t = Math.max(0, t); if (midi) return push(t, m, v, dur, 'vibes'); const f = mtof(m), o = pan(p, MAL), tr = ctx.createGain(), off = t + dur, stop = off + 1.2;
    tr.connect(o); tr.gain.value = 0.8; const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.2; lg.gain.value = 0.2; lfo.connect(lg); lg.connect(tr.gain); lfo.start(t); lfo.stop(stop);
    for (const [n, a, tau] of [[1, 1, 2.2], [4, 0.1, 0.35], [10, 0.03, 0.08]]){ const g = hit(t, tr, v * a, tau * 0.5 ** ((m - 72) / 30)); g.gain.setTargetAtTime(0, off, 0.12); osc('sine', f * n, t, stop, g); }
    noiseHit(t, o, 'bandpass', Math.min(6000, f * 3), 2, v * 0.08, 0.006, 0.03); }
  // a bowed string: three saws a few cents apart through a soft low-pass, the bow's attack, a vibrato as the note is held
  function bow(t, m, v, dur, { att = 0.16, rel = 0.35, cut = 2800, p = 0, vib = 1 } = {}){ const f = mtof(m), o = pan(p, STR), g = ctx.createGain(), lp = ctx.createBiquadFilter(), end = t + dur, stop = end + rel + 0.05;
    lp.type = 'lowpass'; lp.frequency.value = Math.min(cut, f * 7); lp.Q.value = 0.5; lp.connect(g); g.connect(o);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(att, dur * 0.6)); g.gain.setValueAtTime(v, Math.max(t + Math.min(att, dur * 0.6), end - 0.02)); g.gain.linearRampToValueAtTime(0, end + rel);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.1 + rnd() * 0.7; lfo.connect(lg); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + Math.min(0.25, dur * 0.4));
    lg.gain.linearRampToValueAtTime(dur > 0.6 ? 9 * vib : 2 * vib, t + Math.min(0.8, dur)); lfo.start(t); lfo.stop(stop);
    for (const d of [-7, 0, 7]){ const s = osc('sawtooth', f, t, stop, lp, d + (rnd() - 0.5) * 4); lg.connect(s.detune); } }
  // the strings: chords held, and the violins with the tune
  const hold = (t, notes, dur, v, cut = 1600) => { t = Math.max(0, t); if (midi){ for (const m of notes) push(t, m, v, dur, 'strings'); return; } for (const m of notes) bow(t, m, v, dur, { p: (m - 64) / 20, cut, att: 0.5, rel: 0.6, vib: 0.6 }); };
  const violin = (t, m, v, dur) => { t = Math.max(0, t); if (midi) return push(t, m, v, dur, 'strings'); bow(t, m, v, dur, { p: -0.35, cut: 3400, att: 0.08 }); };
  // the accordion: three reeds a little out of tune with each other, the bellows' swell
  function acc(t, notes, v, dur, p = 0.22){ t = Math.max(0, t); if (midi){ for (const m of notes) push(t, m, v, dur, 'accordion'); return; } const o = pan(p, ACC);
    for (const m of notes){ const g = ctx.createGain(), lp = ctx.createBiquadFilter(), f = mtof(m), end = t + dur; lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.8; lp.connect(g); g.connect(o);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.setValueAtTime(v, end); g.gain.linearRampToValueAtTime(0, end + 0.06);
      for (const d of [-9, 0, 9]) osc(d ? 'sawtooth' : 'square', f, t, end + 0.08, lp, d); } }
  // pizzicato strings: a plucked string, its brightness and its ring dying fast, quicker up high (the drips in the darkroom)
  function pizz(t, m, v, p = 0.25){ t = Math.max(0, t); if (midi) return push(t, m, v, 0.6, 'pizz'); const f = mtof(m), o = pan(p, PZ), lp = ctx.createBiquadFilter(), tau = 0.22 * 0.5 ** ((m - 48) / 24);
    lp.type = 'lowpass'; lp.Q.value = 1; lp.frequency.setValueAtTime(Math.min(6000, f * 9), t); lp.frequency.setTargetAtTime(f * 1.5, t, tau * 0.6); lp.connect(hit(t, o, v, tau));
    osc('sawtooth', f, t, t + tau * 6 + 0.05, lp); osc('triangle', f, t, t + tau * 6 + 0.05, lp); noiseHit(t, o, 'bandpass', f * 2, 3, v * 0.15, 0.008, 0.03); }
  // the drums, played with brushes (for FluidSynth, the GM keys of the brush kit)
  const dr = (t, key, v, fn) => { t = Math.max(0, t); if (midi) return push(t, key, v, 0.2, 'drums'); fn(t); };
  const kick = (t, v) => dr(t, 36, v, t => { const o = ctx.createOscillator(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.1); o.connect(hit(t, PERC, v, 0.18)); o.start(t); o.stop(t + 0.9);
    noiseHit(t, PERC, 'lowpass', 350, 0.7, v * 0.4, 0.03, 0.15); });
  const tap = (t, v) => dr(t, 38, v, t => { noiseHit(t, pan(0.1, PERC), 'bandpass', 3800, 0.8, v, 0.06, 0.3); noiseHit(t, PERC, 'lowpass', 900, 0.7, v * 0.25, 0.04, 0.1); });   // (a brush slapped on the snare)
  const swirl = (t, v, d = BEAT) => dr(t, 40, v, t => { const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; bf.type = 'bandpass'; bf.frequency.value = 3000; bf.Q.value = 0.6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * 0.6); g.gain.linearRampToValueAtTime(0, t + d); s.connect(bf); bf.connect(g); g.connect(pan(-0.15, PERC)); s.start(t, rnd() * 1.4); s.stop(t + d + 0.02); });   // (a brush stirred round the head)
  const chick = (t, v) => dr(t, 44, v, t => noiseHit(t, pan(0.25, PERC), 'highpass', 7000, 0.7, v, 0.025, 0.08));   // (the hi-hat shut with the foot)
  const wood = (t, v, hi = true) => dr(t, hi ? 76 : 77, v, t => { const f = hi ? 1250 : 880; osc('sine', f, t, t + 0.15, hit(t, PERC, v, 0.022)); noiseHit(t, PERC, 'bandpass', f * 2.2, 6, v * 0.4, 0.01, 0.05); });
  const crash = (t, v) => dr(t, 49, v, t => { noiseHit(t, pan(-0.3, PERC), 'highpass', 4500, 0.5, v, 1.1, 1.9); noiseHit(t, pan(-0.3, PERC), 'bandpass', 6000, 2, v * 0.5, 0.4, 1.5); });
  // a bird: a sparrow's chirps, a whistle swept up and down very fast
  function bird(t, v, p = 0.4, n = 3){ t = Math.max(0, t); if (midi){ for (let k = 0; k < n; k++) push(t + k * 0.11, 86 + (k % 2) * 3, v, 0.09, 'bird'); return; }
    const o = pan(p, FX); for (let k = 0; k < n; k++){ const t0 = t + k * 0.11, f0 = 2900 + 700 * rnd(), w = ctx.createOscillator(), g = ctx.createGain();
      w.frequency.setValueAtTime(f0, t0); w.frequency.exponentialRampToValueAtTime(f0 * 1.45, t0 + 0.035); w.frequency.exponentialRampToValueAtTime(f0 * 0.9, t0 + 0.075);
      g.connect(o); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.01); g.gain.setTargetAtTime(0, t0 + 0.05, 0.015); w.connect(g); w.start(t0); w.stop(t0 + 0.16); } }

  // ---- the score. Melodies as [note, beats], 0 a rest; chords: the bass's root, and the chord round middle C
  const CH = { F: [41, [60, 65, 69]], F6: [41, [62, 65, 69]], F7: [41, [63, 65, 69]], D7: [38, [60, 66, 69]], Gm7: [43, [62, 65, 70]], Gm: [43, [62, 67, 70]], Gm6: [43, [62, 64, 70]],
    C7: [48, [60, 64, 70]], Bb: [46, [62, 65, 70]], Bb7: [46, [62, 65, 68]], Bbmaj7: [46, [62, 65, 69]], Dm: [38, [62, 65, 69]], A7: [45, [61, 64, 67]], E7: [40, [62, 64, 68]] };
  // where the band rests: from each shutter to the print, and the half second on B at the chessboard (the shutter's own stab is played)
  const REST = [[9.0, 10.0], [13.5, 14.0], [21.0, 22.0], [31.0, 32.0], [33.5, 34.0]];
  const free = t => !REST.some(([a, b]) => t >= a - 0.01 && t < b - 0.01);
  const play = (mel, bar0, beat0, fn) => { let b = beat0; for (const [m, d] of mel){ if (m) fn(at(bar0, b) + hum(), m, d * BEAT); b += d; } };
  const harm = (bar0, seq, fn) => { let b = 0; for (const [c, d] of seq){ fn(at(bar0, b), CH[c], d); b += d; } };
  const low = r => r >= 40 ? r - 12 : r, fifth = r => r + 7 > 47 ? r - 5 : r + 7;
  // the foxtrot's piano: the bass on one and three (the root, then the fifth), the chord on two and four, short
  const stride = (bar0, seq, v) => harm(bar0, seq, (t0, [r, ch], d) => { for (let k = 0; k < d; k++){ const t = t0 + k * BEAT; if (!free(t)) continue; const tt = t + hum();
    if (k % 2 === 0) piano(tt, k === 2 ? fifth(r) : r, v * 1.1, BEAT * 0.8); else for (const m of ch) piano(tt, m, v * 0.55, BEAT * 0.35); } });
  // the bass, in two: the root on one, the fifth on three
  const twofeel = (bar0, seq, v) => harm(bar0, seq, (t0, [r], d) => { for (let k = 0; k < d; k += 2){ const t = t0 + k * BEAT; if (!free(t)) continue; const b = low(r); bass(t + hum(), k === 2 ? fifth(b) : b, v, BEAT * 1.8); } });
  // the brushes: stirred on every beat, slapped on two and four with the hi-hat, the bass drum feathered on one and three
  const brushes = (bar0, n, v) => { for (let b = 0; b < n * beats; b++){ const t = at(bar0, b); if (!free(t)) continue; swirl(t, v * 0.5);
    if (b % 2 === 1){ tap(t + hum(), v); chick(t, v * 0.4); } else kick(t, v * 0.9); } };
  // at night only stirred, and the hi-hat
  const nightBrush = (bar0, n, v) => { for (let b = 0; b < n * beats; b++){ const t = at(bar0, b); if (b % 2 === 0) swirl(t, v, BEAT * 2); else chick(t, v * 0.6); } };
  // a shutter: the band on one chord, short, the woodblock
  const stab = (t, c, v = 1) => { const [r, ch] = CH[c]; for (const m of ch) piano(t, m + 12, 0.05 * v, BEAT * 0.3); piano(t, r, 0.07 * v, BEAT * 0.4); bass(t, low(r), 0.3 * v, BEAT * 0.4); wood(t, 0.06 * v); chick(t, 0.03 * v); };
  const CL = (v = 0.12) => (t, m, d) => clar(t, m, v, d * 0.92);
  const SEC = { morning: 0, day: 3, bad: 19, night: 22, darkroom: 36, album: 45 };

  // MORNING (my Zenit on the shelf; the title). The piano alone, the tune high and soft over its stride
  stride(0, [['F6', 4], ['D7', 4], ['Gm7', 2], ['C7', 2]], 0.034);
  play([[81, 1.5], [79, 0.5], [77, 2], [78, 1.5], [74, 0.5], [72, 2], [70, 1], [74, 1], [76, 1]], 0, 0, (t, m, d) => piano(t, m, 0.07, d * 0.95));
  for (let b = 8; b < 12; b++) swirl(at(0, b), 0.012);

  // DAY. The band; the clarinet's tune, "watch the bir-die", over the foxtrot
  const DAY = [['F', 4], ['D7', 4], ['Gm7', 4], ['C7', 4], ['F', 4], ['F7', 2], ['Bb', 2], ['C7', 4], ['F', 4], ['C7', 4], ['F', 4], ['C7', 4], ['F', 4], ['F', 4], ['Gm7', 2], ['C7', 2], ['C7', 4], ['F', 4]];
  stride(3, DAY, 0.03); twofeel(3, DAY, 0.26); brushes(3, 16, 0.05);
  play([[72, 0.5], [72, 0.5]], 2, 3, CL());
  play([[81, 1.5], [79, 0.5], [77, 1], [72, 1],          // bar 3 (F): at my window, the finder comes up
    [74, 1], [78, 1], [81, 0.45], [0, 1.55],               // bar 4 (D7): "bir-DIE" on the shutter (9.0 s), a rest
    [82, 1.5], [81, 0.5], [79, 1], [74, 1],                // bar 5 (Gm7): the print
    [76, 2], [0, 2],                                       // bar 6 (C7): under the chestnut, the shutter on four (13.5 s)
    [81, 1.5], [79, 0.5], [77, 1], [72, 1],                // bar 7 (F): the two prints, Svema and ORWO
    [75, 1], [77, 0.5], [75, 0.5], [74, 2],                // bar 8 (F7 Bb)
    [79, 1], [76, 0.5], [77, 0.5], [79, 1], [70, 1],       // bar 9 (C7): the cat on the garage roof
    [77, 2]], 3, 0, CL());                                 // bar 10 (F): it gets up; the shutter on three (21.0 s)
  stab(at(4, 2), 'D7'); stab(at(6, 3), 'C7'); stab(at(10, 2), 'F');
  xylo(at(5, 0), 84, 0.07); xylo(at(5, 0.5), 81, 0.06);                                     // (the chestnut's print)
  xylo(at(7, 1), 79, 0.07); xylo(at(7, 1.5), 76, 0.05); xylo(at(7, 3), 84, 0.08); xylo(at(7, 3.5), 88, 0.07);   // (black and white; colour)
  // the cat's tiptoe off along the roof, pizzicato; and when its print comes up, the clarinet's miaow
  play([[65, 0.5], [69, 0.5], [72, 0.5], [69, 0.5], [72, 0.5]], 9, 3.5, (t, m) => pizz(t, m, 0.16, 0.2));
  clar(at(11, 0.25), 84, 0.11, BEAT * 1.6, { glide: [76, BEAT * 0.9, BEAT * 0.3] });
  play([[72, 0.5], [72, 0.5]], 11, 3, CL());
  // the kick: the clarinet's first note, the thump, and the birds out of the crown, the xylophone and the flute twittering up
  clar(at(12, 0), 81, 0.12, BEAT * 0.9);
  { const t = at(12, 1); kick(t, 0.22); piano(t, 29, 0.09, BEAT * 1.5); piano(t, 36, 0.07, BEAT * 1.5); bass(t, 29, 0.4, BEAT * 1.5); crash(t + 0.08, 0.05); }
  const PENT = [84, 86, 88, 91, 93, 96, 98];
  for (let k = 0; k < 18; k++){ const t = at(12, 1.5 + k * 0.25); if (crnd() < 0.85 - k * 0.03) xylo(t, PENT[Math.floor(crnd() * PENT.length)], 0.045 + 0.02 * crnd(), crnd() - 0.5); }
  for (let k = 0; k < 8; k++) flute(at(12, 2 + k * 0.25), k % 2 ? 88 : 86, 0.07, BEAT * 0.22);
  stab(at(13, 0), 'C7');
  play([[76, 0.5], [77, 0.5], [79, 1], [70, 1],           // bar 13 (C7), after the shutter
    [77, 2], [0, 1], [72, 0.5], [74, 0.5],                 // bar 14 (F): the finder down
    [76, 1], [77, 1]], 13, 1, CL());                       // bar 15 (F): Dad's chessboard; the shutter on three (31.0 s)
  // the focusing ring turned to the board, three clicks on the eighth notes, the xylophone quietly rising to the shutter
  [69, 72, 74].forEach((m, i) => xylo(at(15, 0.5 + i * 0.5), m, 0.05));
  stab(at(15, 2), 'F', 0.8);
  // the aperture ring clicked to f/11 up the xylophone, the speed to B; held open half a second, the strings trembling; the prints
  [72, 74, 76, 77].forEach((m, i) => xylo(at(16, i * 0.5), m, 0.07)); xylo(at(16, 2), 84, 0.08); wood(at(16, 2), 0.04);
  hold(at(16, 3), [64, 70, 76], BEAT, 0.003, 2400);
  stab(at(17, 0), 'C7', 0.8);
  xylo(at(17, 2), 79, 0.07); xylo(at(17, 3.2), 84, 0.08);
  play([[79, 0.5], [77, 0.5], [76, 0.5], [0, 2],          // bar 17 (C7)
    [77, 1], [72, 1], [69, 1], [65, 0.6]], 17, 0.5, CL());  // bar 18 (F): the day's cadence
  tap(at(18, 3.5), 0.06); tap(at(18, 3.75), 0.07);

  // BAD. The band stops; a muted trumpet's wah to each print as it is dealt, wah, wah, wah, waaah, the piano going down with it
  [[38.45, 67, 0.7], [39.45, 66, 0.7], [40.45, 65, 0.5]].forEach(([t, m, d]) => { trumpet(t, m, 0.34, d); piano(t, m - 24, 0.05, d * 0.9); });
  trumpet(41.0, 64, 0.36, 1.6, { wahs: 4, glide: [63, 0.35, 1.2] }); piano(41.0, 40, 0.06, 1.5); bass(41.0, 33, 0.2, 1.6);
  for (let b = 0; b < 8; b++) swirl(at(19, b), 0.014);
  // the piano turns it to the night: A7 broken upwards
  play([[45, 0.5], [57, 0.5], [61, 0.5], [64, 0.5], [67, 0.5], [69, 0.5], [73, 1]], 21, 0, (t, m, d) => piano(t, m, 0.045, d * 2));

  // NIGHT. D minor: the strings holding, the bass in two, the brushes stirred; the vibraphone down the dials as they are turned to B and
  // f/3.5, then with the tune
  const NIGHT = [['Dm', 4], ['Bbmaj7', 4], ['Gm6', 4], ['A7', 4], ['Dm', 4], ['Bb7', 4], ['A7', 4]];   // bars 22-28
  harm(22, NIGHT, (t, [r, ch], d) => hold(t, ch.map(m => m + 12), d * BEAT, 0.0024, 1500)); twofeel(22, NIGHT, 0.2); nightBrush(22, 7, 0.02);
  [[45.0, 81], [45.5, 77], [46.0, 74], [46.5, 72], [46.75, 69], [47.0, 65], [47.25, 62]].forEach(([t, m]) => vibes(t, m, 0.06, 0.6));
  const VB = (t, m, d) => vibes(t, m, 0.075, d);
  play([[77, 1.5], [76, 0.5], [74, 1], [70, 1],           // bar 24 (Gm6)
    [73, 1], [76, 1]], 24, 0, VB);                         // bar 25 (A7): under the street lamps, B held in my hands...
  clar(at(25, 2), 76, 0.08, BEAT * 3, { vib: [6.8, 55, true], p: -0.05 });   // (...the clarinet shaking with them)
  vibes(at(26, 1), 74, 0.05, 1); vibes(at(26, 1), 69, 0.04, 1);
  [74, 77, 81, 86].forEach((m, i) => vibes(at(26, 3 + i * 0.25), m, 0.05, 0.8));   // (the print)
  play([[77, 1.5], [74, 0.5], [70, 2],                    // bar 27 (Bb7)
    [73, 1], [76, 1], [79, 2]], 27, 0, VB);                // bar 28 (A7): at my window, the finder up on the sill
  // the sill: B held four seconds and the music holding its breath, the strings high and very soft, a pulse in the bass each second
  hold(at(29), [81, 88], 4, 0.0011, 2600); for (let k = 0; k < 4; k++) pizz(at(29, k * 2), 38, 0.12, 0);
  // the shutter shut: the band breathes out; the print
  [62, 65, 69, 76].forEach(m => vibes(at(31), m, 0.05, 1.8)); bass(at(31), 38, 0.25, 1.5); crash(at(31), 0.025);
  [74, 77, 81, 84, 86].forEach((m, i) => vibes(at(31, 2 + i * 0.25), m, 0.045, 0.8));
  const NIGHT2 = [['Dm', 4], ['Gm7', 2], ['C7', 2], ['F', 4], ['D7', 4], ['Gm7', 2], ['A7', 2]];   // bars 31-35
  harm(31, NIGHT2, (t, [r, ch], d) => hold(t, ch.map(m => m + 12), d * BEAT, 0.0022, 1500)); twofeel(31, NIGHT2, 0.2); nightBrush(31, 5, 0.02);
  play([[79, 1.5], [77, 0.5], [76, 1], [72, 1]], 32, 0, VB);
  // by the fire, F again: the clarinet low, held through the second on B; the piano's stride soft
  stride(33, NIGHT2.slice(3), 0.022);
  play([[69, 1.5], [67, 0.5], [65, 2],                    // bar 33 (F): B held a second (67.0-68.0 s)
    [66, 1], [69, 1], [72, 2],                             // bar 34 (D7): the print
    [70, 1.5], [69, 0.5], [67, 1], [61, 1]], 33, 0, CL(0.11));   // bar 35 (Gm7 A7): towards the darkroom
  [65, 69, 72, 77].forEach((m, i) => vibes(at(34, 2 + i * 0.25), m, 0.04, 0.8));

  // DARKROOM. A tango in D minor: the accordion and the bass on the three-three-two, the clarinet over them, the strings under; the
  // enlarger's timer on the woodblock; the strings swelling as the picture comes up in the tray; drips; and its ending, chan-chan
  const TANGO = [['Dm', 4], ['Dm', 4], ['A7', 4], ['A7', 4], ['Gm', 4], ['Dm', 4], ['E7', 2], ['A7', 2], ['Dm', 4]];   // bars 36-43
  harm(36, TANGO, (t0, [r, ch], d) => { for (const b of [0, 1.5, 3]){ if (b >= d) continue; const t = t0 + b * BEAT + hum();
    acc(t, ch.map(m => m + (m < 64 ? 12 : 0)), b ? 0.0075 : 0.011, BEAT * (b === 3 ? 0.5 : 0.7)); bass(t, b === 1.5 ? fifth(low(r)) : low(r), b ? 0.2 : 0.26, BEAT * 0.9); } });
  harm(36, TANGO, (t, [r, ch], d, i) => hold(t, ch, d * BEAT, 0.0016, 1300));
  [[40, [70, 74, 79], 0.0018, 4], [41, [74, 77, 81], 0.0028, 4], [42, [74, 76, 80], 0.0036, 2], [42.5, [73, 76, 79], 0.0036, 2]].forEach(([b, ch, v, d]) => hold(at(b), ch, d * BEAT, v, 2200));
  const TC = (t, m, d) => clar(t, m, 0.1, d * 0.94, { p: -0.1 });
  play([[74, 1.5], [73, 0.5], [74, 1], [77, 1],           // bar 36 (Dm): a blanket over the window, the red lamp
    [76, 0.5], [77, 0.5], [76, 0.5], [74, 0.5], [69, 2],   // bar 37 (Dm)
    [73, 1.5], [76, 0.5], [79, 2],                         // bar 38 (A7): the enlarger
    [82, 1], [81, 1], [79, 1], [76, 1],                    // bar 39 (A7)
    [70, 2], [74, 2],                                      // bar 40 (Gm): in the developer
    [77, 2], [81, 2],                                      // bar 41 (Dm): the picture coming up out of the white
    [80, 1], [83, 1], [85, 1], [88, 1],                    // bar 42 (E7 A7): and there
    [86, 3]], 36, 0, TC);                                  // bar 43 (Dm): on the line to dry
  [77, 78, 79].forEach(t => wood(t, 0.05, false));
  [[40, 1.5, 93], [41, 2.5, 89], [42, 3.5, 91], [43, 0.5, 86], [43, 1.75, 81], [43, 2.25, 89], [43, 3.5, 84], [44, 0.5, 88]].forEach(([b, k, m]) => pizz(at(b, k), m, 0.1, 0.4));
  // the ending: the accordion's A7 shaken in quavers, then chan (A7, short), CHAN (D minor, shorter)
  for (let k = 0; k < 5; k++) acc(at(44, k * 0.5), [64, 67, 69, 73], 0.008 + 0.0016 * k, BEAT * 0.4);
  bass(at(44), 33, 0.26, BEAT * 2);
  { const t1 = at(44, 2.5), t2 = at(44, 3); acc(t1, [64, 67, 69, 73], 0.016, BEAT * 0.3); bass(t1, 33, 0.3, BEAT * 0.3); clar(t1, 73, 0.1, BEAT * 0.3); wood(t1, 0.04);
    acc(t2, [62, 65, 69, 74], 0.02, BEAT * 0.25); bass(t2, 26, 0.36, BEAT * 0.3); clar(t2, 74, 0.11, BEAT * 0.25); kick(t2, 0.1); wood(t2, 0.06); }

  // ALBUM. The morning after: the piano alone with the tune, then the band, the strings, the clarinet and the violins with it; the flute
  // running up the scale as each leaf turns, and down as one turns back; the birds; the last chord, a bird over it
  const ALB = [['F', 4], ['D7', 4], ['Gm7', 4], ['C7', 4], ['F', 4], ['F7', 2], ['Bb', 2], ['C7', 4], ['F', 4], ['D7', 4], ['Gm7', 2], ['C7', 2]];   // bars 45-54
  stride(45, ALB.slice(0, 2), 0.024); stride(47, ALB.slice(2), 0.03);
  play([[81, 1.5], [79, 0.5], [77, 1], [72, 1], [74, 1], [78, 1], [81, 1.5]], 45, 0, (t, m, d) => piano(t, m, 0.06, d * 0.95));
  bird(at(45, 3), 0.03, 0.55, 2);
  twofeel(47, ALB.slice(2), 0.25); brushes(47, 8, 0.045);
  harm(47, ALB.slice(2), (t, [r, ch], d) => hold(t, ch, d * BEAT, 0.002, 1500));
  const TUNE = [[82, 1.5], [81, 0.5], [79, 1], [74, 1],   // bar 47 (Gm7): the album opens
    [76, 2], [0, 1], [72, 0.5], [72, 0.5],                 // bar 48 (C7)
    [81, 1.5], [79, 0.5], [77, 1], [72, 1],                // bar 49 (F)
    [75, 1], [77, 0.5], [75, 0.5], [74, 2],                // bar 50 (F7 Bb)
    [79, 1], [76, 0.5], [77, 0.5], [79, 1], [70, 1],       // bar 51 (C7): the birds, large
    [77, 2], [0, 1], [72, 0.5], [72, 0.5],                 // bar 52 (F)
    [81, 1.5], [79, 0.5], [78, 1], [74, 1],                // bar 53 (D7)
    [82, 1.5], [81, 0.5], [79, 1], [76, 1]];               // bar 54 (Gm7 C7): the chestnut; the end card
  play(TUNE, 47, 0, CL()); play(TUNE, 47, 0, (t, m, d) => violin(t, m - 12, 0.022, d * 0.95));
  [[at(47, 1), 1], [at(48, 1.25), 1], [at(49, 1.25), 1], [at(50, 0.75), -1]].forEach(([t, dir]) => {
    const run = [84, 86, 88, 89, 91, 93]; (dir > 0 ? run : run.slice().reverse()).forEach((m, i) => flute(t + i * 0.11, m, 0.06, 0.12)); });
  bird(at(51, 1.2), 0.035, 0.5); bird(at(51, 2.7), 0.03, -0.4, 2); bird(at(52, 3.3), 0.035, 0.3);
  for (const [b, k] of [[51, 0.5], [51, 2.25], [52, 1.5], [53, 0.25]]) for (let i = 0; i < 2; i++) xylo(at(b, k + i * 0.25), PENT[Math.floor(crnd() * PENT.length)] + 2 * (crnd() < 0.5), 0.05);
  tap(at(54, 3), 0.06); tap(at(54, 3.25), 0.07); tap(at(54, 3.5), 0.08); crash(at(54, 3.75), 0.03);
  // the last chord: F, rolled up the piano, the strings, the vibraphone, the clarinet holding the tune's last note; a bird
  const fin = at(55);
  [29, 41, 48, 53, 57, 62, 65, 69, 72, 77].forEach((m, i) => piano(fin + i * 0.035, m, m < 50 ? 0.075 : 0.05, BAR + tail));
  hold(fin, [53, 60, 65, 69, 74], BAR + tail - 0.6, 0.0028, 1200); bass(fin, 29, 0.32, BAR + tail - 1);
  [77, 81, 84, 86].forEach(m => vibes(fin, m, 0.04, BAR + tail - 0.5)); clar(fin, 77, 0.1, BAR + tail - 1.2); kick(fin, 0.12); crash(fin, 0.05);
  bird(fin + 1.4, 0.04, 0.5); bird(fin + 2.6, 0.032, -0.35, 2); xylo(fin + 3.4, 89, 0.05);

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
  // the same composition, as notes: WORK/midi-events.json for make_photo.py's FluidSynth path (--synth fluidsynth)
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
