// The yard's three films' music (make_yard.py), each original, on its film's bars and played by synthesized instruments in Chrome's Web
// Audio, offline: the same every run, and on the cut's bars to the sample (bar 0 is the video's first frame).
//   The Old Ladies' Gardens (6/8, two dotted crotchets to the bar at 46 a minute: a bar 2.61 s): a pastoral for oboe, flute, clarinet,
//     harp and strings, in F major, its tune a siciliana's lilt (long, short, long). March: the strings' low F, the harp rising, the flute
//     calling over it; the flute's tune for the snowdrops, the clarinet answering it for the crocuses. May: the oboe takes the tune, whole,
//     the strings and the harp coming in under it, the flute high over it as the lilac flowers. June to August: the violins have it, in
//     B♭, broad, the harp running, pizzicato basses, the clarinet's counter-tune. September: a little march for the first of September,
//     the oboe and the flute in staccato quavers. October: the tune in D minor on the oboe, then the clarinet's falling close. November: the
//     flute alone again over the strings, the tune's first bar, and the last chord of F, the harp up through it
//   Our Chestnut (4/4 at 72 a minute: a bar 3⅓ s): a piano and strings, a tune through the year: eight bars in D major, falling 3, 2, 1
//     and answered, rising to its height in the sixth bar and home, and the same shape in B minor. Winter: B minor, the piano alone with the
//     strings far off, the tune simply, then an octave up for the snow. Spring: D major, the cellos sing the tune over the piano's flowing
//     left hand, the violins take its second half as the candles come. Summer: the piano has the tune, the cellos singing a part under it;
//     at night only the strings' soft chords and the piano's high notes, like stars. Autumn: B minor, the tune on the cellos, then the
//     chestnuts dropping a note at a time, the basses plucked. The fire: the tune's beginning, the cellos a sixth under it. The year: its
//     height and its close, the violins and the piano together, and the last chord of D ringing under the end card
//   The Rowan (3/4 at 66 a minute: a bar 2.73 s): a solo violin, celesta, harp and strings, a slow waltz in A minor, its tune falling
//     5, 4, 3, 2, 1 and climbing back, sung as a Russian romance is. May: the low strings' A, the harp rising, the violin's call; the
//     flowers to the orange berries: the violin's tune, the harp under it, the celesta's first notes as the berries colour. September and
//     the climb: a second tune in C major, the celesta doubling its head; October: the cellos take it, the violin holding over them, to
//     E for a half close. November: the violin alone, the tune's start. Winter: the celesta has it, high, over held strings; then single
//     notes, a few at a time, as the birds take the berries. The year: the tune's close, everyone, and the last chord of A major
//   node yard-music.mjs WORK          -> plan.music.out (WORK/music.wav)
//   node yard-music.mjs WORK --midi   -> WORK/midi-events.json (the same notes, for FluidSynth via make_yard.py --synth fluidsynth)
import fs from 'fs';
import path from 'path';
import { HERE, loadPlan, loadPuppeteer, launch } from './lib.mjs';

const WORK = process.argv[2] || path.join(HERE, 'work', 'gardens'), midi = process.argv.includes('--midi'), plan = loadPlan(WORK), M = plan.music;

async function synth({ film, bpm, beats, bars, tail, midi }){
  const SR = 48000, BEAT = 60 / bpm, BAR = beats * BEAT, LEN = bars * BAR + tail + 0.5, GD = film === 'gardens';
  const ctx = midi ? null : new OfflineAudioContext(2, Math.ceil(LEN * SR), SR);
  let seed = { gardens: 1955, rowan: 1972 }[film] || 1984; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const mtof = m => 440 * 2 ** ((m - 69) / 12), at = (bar, beat = 0) => bar * BAR + beat * BEAT, hum = () => (midi ? 0 : (rnd() - 0.5) * 0.008);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  // (sw: a note swelling from nothing over that many seconds, for FluidSynth an expression ramp on its channel)
  const events = []; const push = (t, m, v, d, i, sw) => events.push({ t: Math.max(0, t), m, v, d: Math.max(0.05, d), i, ...(sw ? { sw } : {}) });
  // the room: a warm hall of reverb under everything, a gentle compressor over it
  const master = midi ? null : ctx.createGain(), comp = midi ? null : ctx.createDynamicsCompressor();
  if (!midi){ comp.threshold.value = -17; comp.ratio.value = 2; comp.attack.value = 0.015; comp.release.value = 0.35; comp.knee.value = 12;
    master.connect(comp); comp.connect(ctx.destination); }
  const RT = GD ? 3.0 : film === 'rowan' ? 3.2 : 3.4, rev = midi ? null : ctx.createConvolver();
  if (!midi){ const n = Math.floor(SR * RT), b = ctx.createBuffer(2, n, SR);
    for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++){ const k = i / n; lp += ((rnd() * 2 - 1) - lp) * (0.55 - 0.42 * k); d[i] = lp * Math.exp(-i / SR / (RT / 5.2)) * Math.min(1, i / (SR * 0.012)); } }
    rev.buffer = b; }
  const revG = midi ? null : ctx.createGain(); if (!midi){ revG.gain.value = 0.5; rev.connect(revG); revG.connect(master); }
  const bus = (g, send) => { const n = ctx.createGain(); n.gain.value = g; n.connect(master); const s = ctx.createGain(); s.gain.value = send; n.connect(s); s.connect(rev); return n; };
  const noise = midi ? null : ctx.createBuffer(1, SR * 2, SR); if (!midi){ const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const osc = (type, f, t0, t1, out, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(out); o.start(t0); o.stop(t1); return o; };
  const pan = (p, out) => { const n = ctx.createStereoPanner(); n.pan.value = clamp(p, -1, 1); n.connect(out); return n; };
  const hit = (t, out, v, tau) => { const g = ctx.createGain(); g.connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, tau); return g; };
  const noiseHit = (t, out, type, f, q, v, tau, len = 0.4) => { const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(); s.buffer = noise; bf.type = type; bf.frequency.value = f; bf.Q.value = q;
    s.connect(bf); bf.connect(hit(t, out, v, tau)); s.start(t, rnd() * 1.5); s.stop(t + len); };
  // melodies as [note, length], 0 a rest; harmonies as [chord, length]; lengths in the unit given (the gardens' quavers, the chestnut's beats)
  const play = (mel, t0, unit, fn) => { let b = 0; for (const [m, d] of mel){ if (m) fn(Math.max(0, t0 + b * unit + hum()), m, d * unit, b); b += d; } };
  const harm = (seq, t0, unit, fn) => { let b = 0; for (const [c, d] of seq){ fn(Math.max(0, t0 + b * unit), c, d * unit, b); b += d; } };
  const report = (secs) => (buf) => { const L = buf.getChannelData(0), R = buf.getChannelData(1), N = buf.length; let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
    const k = 0.89 / peak, rms = (a, b) => { let s = 0; for (let i = Math.floor(a * SR); i < Math.min(N, b * SR); i++) s += (L[i] * L[i] + R[i] * R[i]) / 2; return Math.sqrt(s / ((b - a) * SR)) * k; };
    const db = x => (20 * Math.log10(x)).toFixed(1), parts = Object.entries(secs);
    return { k, text: 'peak ' + db(peak) + ' dBFS before normalizing; loudness (RMS) ' + parts.map(([n, b], i) => `${n} ${db(rms(at(b), at(i + 1 < parts.length ? parts[i + 1][1] : bars)))}`).join(' ') + ' dB' }; };

  // ---- the instruments
  // a held wind note: a soft attack, a vibrato coming in as it is held, built by the instrument over the envelope
  const windNote = (t, dur, v, att, out, build, vib = 11) => { const g = ctx.createGain(), end = t + dur; g.connect(out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setTargetAtTime(v * 0.85, t + att, 0.3); g.gain.setTargetAtTime(0, end, 0.06);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.0 + rnd() * 0.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + Math.min(0.3, dur * 0.5)); lg.gain.linearRampToValueAtTime(dur > 0.5 ? vib : vib * 0.25, t + Math.max(0.35, dur * 0.8)); lfo.connect(lg);
    build(g, lg, end + 0.3); lfo.start(t); lfo.stop(end + 0.3); return g; };
  // a bowed string section: three saws a few cents apart through a soft low-pass, the bow's attack, a vibrato as the note is held
  function bow(t, m, v, dur, { att = 0.16, rel = 0.4, cut = 2600, p = 0, out, vib = 1 } = {}){ if (midi) return; t = Math.max(0, t); const f = mtof(m), o = pan(p, out), g = ctx.createGain(), lp = ctx.createBiquadFilter(), end = t + dur, stop = end + rel + 0.05;
    lp.type = 'lowpass'; lp.frequency.value = Math.min(cut, f * 7); lp.Q.value = 0.5; lp.connect(g); g.connect(o);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(att, dur * 0.6)); g.gain.setValueAtTime(v, Math.max(t + Math.min(att, dur * 0.6), end - 0.02)); g.gain.linearRampToValueAtTime(0, end + rel);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.1 + rnd() * 0.7; lfo.connect(lg); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + Math.min(0.25, dur * 0.4));
    lg.gain.linearRampToValueAtTime(dur > 0.6 ? 8 * vib : 2 * vib, t + Math.min(0.8, dur)); lfo.start(t); lfo.stop(stop);
    for (const d of [-7, 0, 7]){ const s = osc('sawtooth', f, t, stop, lp, d + (rnd() - 0.5) * 4); lg.connect(s.detune); } }
  // the harp: a pluck that rings, darkening as it rings
  function harp(t, m, v, out, p = (m - 64) / 30){ if (midi) return push(t, m, v * 0.55, 1.1 * Math.pow(0.5, (m - 60) / 30) + 0.25, 'harp'); t = Math.max(0, t); const f = mtof(m), o = pan(p, out), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.setTargetAtTime(f * 2, t, 0.25);
    lp.connect(hit(t, o, v, 1.1 * Math.pow(0.5, (m - 60) / 30))); osc('triangle', f, t, t + 3.5, lp); osc('sine', f * 2, t, t + 1.5, hit(t, o, v * 0.15, 0.3)); }
  // a plucked string (pizzicato): bright for a moment, gone fast, quicker up high
  function pizz(t, m, v, out, p = 0.25){ if (midi) return push(t, m, v, 0.8, 'pizz'); t = Math.max(0, t); const f = mtof(m), o = pan(p, out), lp = ctx.createBiquadFilter(), tau = 0.3 * Math.pow(0.5, (m - 40) / 24);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 8, t); lp.frequency.setTargetAtTime(f * 1.5, t, 0.05); lp.connect(hit(t, o, v, tau)); osc('triangle', f, t, t + tau * 6, lp); osc('sawtooth', f, t, t + tau * 6, hit(t, lp, v * 0.3, tau * 0.5)); }

  let SEC;
  if (GD){
    // ---------------- THE OLD LADIES' GARDENS: oboe, flute, clarinet, harp and strings ----------------
    const E = BEAT / 3;   // a quaver, six to the bar
    const WIND = midi ? null : bus(1, 0.34), STR = midi ? null : bus(1, 0.42), HARP = midi ? null : bus(1, 0.42), PZ = midi ? null : bus(1, 0.22);
    // the oboe: a reed through the body's two resonances, nasal and sweet
    function oboe(t, m, v, dur, p = -0.12){ if (midi) return push(t, m, v, dur, 'oboe'); const f = mtof(m), o = pan(p, WIND);
      windNote(t, dur, v, 0.04, o, (g, lg, stop) => { const hp = ctx.createBiquadFilter(), p1 = ctx.createBiquadFilter(), p2 = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
        hp.type = 'highpass'; hp.frequency.value = 320; p1.type = 'peaking'; p1.frequency.value = 1150; p1.Q.value = 1.5; p1.gain.value = 10; p2.type = 'peaking'; p2.frequency.value = 2900; p2.Q.value = 2; p2.gain.value = 5;
        lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.6; hp.connect(p1); p1.connect(p2); p2.connect(lp); lp.connect(g);
        const s = osc('sawtooth', f, t, stop, hp); lg.connect(s.detune); }, 9);
      noiseHit(t, o, 'bandpass', 2400, 1.5, v * 0.06, 0.04, 0.12); }
    // the flute: a sine and a little of its octave, airy, a breath in it
    function flute(t, m, v, dur, p = 0.18){ if (midi) return push(t, m, v, dur, 'flute'); const f = mtof(m), o = pan(p, WIND);
      windNote(t, dur, v, 0.06, o, (g, lg, stop) => { const a = osc('sine', f, t, stop, g), b = ctx.createGain(); b.gain.value = 0.14; b.connect(g); const c = osc('sine', f * 2, t, stop, b); lg.connect(a.detune); lg.connect(c.detune); });
      const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; bf.type = 'bandpass'; bf.frequency.value = f * 1.5; bf.Q.value = 1.2;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.06, t + 0.05); g.gain.setTargetAtTime(v * 0.02, t + 0.06, 0.1); g.gain.setTargetAtTime(0, t + dur, 0.05);
      s.connect(bf); bf.connect(g); g.connect(o); s.start(t, rnd()); s.stop(t + dur + 0.3); }
    // the clarinet: odd harmonics (a square wave, softened), dark below, brighter as it climbs
    function clar(t, m, v, dur, p = 0.05){ if (midi) return push(t, m, v, dur, 'clar'); const f = mtof(m), o = pan(p, WIND);
      windNote(t, dur, v, 0.035, o, (g, lg, stop) => { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(4000, f * 4.5); lp.Q.value = 0.6; lp.connect(g);
        const s = osc('square', f, t, stop, lp); lg.connect(s.detune); const s2 = osc('sine', f, t, stop, g); lg.connect(s2.detune); }); }
    // the strings: violins (left), violas, cellos (right), basses
    const vln = (t, m, v, dur, o = {}) => midi ? push(t, m, v, dur, 'violin') : bow(t, m, v, dur, { p: -0.35, cut: 3400, out: STR, ...o });
    const low = (t, m, v, dur, midiScale = 1) => { if (midi) { push(t, m, v * midiScale, dur, 'bass'); push(t, m - 12, v * 0.6 * midiScale, dur, 'bass'); return; } bow(t, m, v, dur, { p: 0.3, cut: 900, att: 0.3, out: STR, vib: 0.4 }); bow(t, m - 12, v * 0.6, dur, { p: 0.2, cut: 500, att: 0.3, out: STR, vib: 0.2 }); };
    const CH = { F: [41, [60, 65, 69]], Bb: [46, [62, 65, 70]], C7: [48, [60, 64, 70]], C: [48, [60, 64, 67]], Gm: [43, [62, 67, 70]], Dm: [38, [62, 65, 69]], A7: [45, [61, 64, 67]],
      G7: [43, [59, 62, 65]], Eb: [39, [63, 67, 70]], F7: [41, [60, 63, 69]], Cm: [36, [60, 63, 67]], Gm7: [43, [62, 65, 70]] };
    const T_ = (c, k) => [CH[c][0] + k, CH[c][1].map(m => m + k)];   // a chord moved by k semitones
    // under the tune: the strings holding each chord, the bass on its root; the harp up and down it in the siciliana's quavers
    const under = (seq, t0, { v = 1, arp = 1, k = 0, pz = 0 } = {}) => harm(seq, t0, E, (t, c, d) => { const [r, ch] = T_(c, k);
      if (midi) { for (const m of ch) push(t, m - 12, 0.0032 * v, d * 0.98, 'strings'); low(t, r, 0.0055 * v, d * 0.98);
        if (pz) for (let q = 0; q < d / E; q += 3) pizz(t + q * E, r - (q ? 12 : 0), 0.05 * pz, PZ);
        if (arp){ const tones = [r + 12, ch[0], ch[1], ch[2], ch[0] + 12, ch[1] + 12]; for (let q = 0; q < Math.round(d / E); q++) harp(t + q * E, tones[q % 6], 0.042 * arp * (q % 3 ? 0.7 : 1), HARP); } return; }
      for (const m of ch) bow(t, m - 12, 0.0032 * v, d * 0.98, { p: (m - 60) / 25, cut: 1300, att: 0.4, rel: 0.5, out: STR, vib: 0.5 }); low(t, r, 0.0055 * v, d * 0.98);
      if (pz) for (let q = 0; q < d / E; q += 3) pizz(t + q * E, r - (q ? 12 : 0), 0.05 * pz, PZ);
      if (arp){ const tones = [r + 12, ch[0], ch[1], ch[2], ch[0] + 12, ch[1] + 12]; for (let q = 0; q < Math.round(d / E); q++) harp(t + q * E + hum(), tones[q % 6], 0.042 * arp * (q % 3 ? 0.7 : 1), HARP); } });
    // the tune, eight bars in quavers (a siciliana: a dotted quaver, a semiquaver, a quaver), and its chords
    const T1 = [[69, 1.5], [70, 0.5], [72, 1], [77, 2], [76, 1]], T2 = [[74, 1.5], [72, 0.5], [70, 1], [69, 2], [67, 1]], T3 = [[69, 1.5], [70, 0.5], [72, 1], [74, 1], [72, 1], [70, 1]],
      T4 = [[69, 1.5], [67, 0.5], [65, 1], [67, 3]], T5 = [[69, 1.5], [70, 0.5], [72, 1], [77, 2], [81, 1]], T6 = [[79, 1.5], [77, 0.5], [76, 1], [74, 2], [72, 1]],
      T7 = [[70, 1.5], [74, 0.5], [72, 1], [69, 1], [67, 1], [64, 1]], T8 = [[65, 6]];
    const H1 = [['F', 6]], H2 = [['Bb', 3], ['C7', 3]], H3 = [['F', 3], ['Gm', 3]], H4 = [['F', 3], ['C7', 3]], H5 = [['F', 6]], H6 = [['Gm7', 3], ['C7', 3]], H7 = [['Bb', 3], ['C7', 3]], H8 = [['F', 6]];
    const up = (mel, k) => mel.map(([m, d]) => [m ? m + k : 0, d]);
    SEC = { march: 0, april: 5, may: 7, june: 14, august: 22, september: 24, october: 26, november: 32 };
    // MARCH (bars 0–2). The low strings' F, the harp rising up an F chord and a B♭ one, the flute's call over it
    low(at(0), 41, 0.006, BAR * 3, 0.35); if (midi) push(at(0), 48, 0.0035, BAR * 3, 'strings'); else bow(at(0), 48, 0.0035, BAR * 3, { p: 0.15, cut: 900, att: 1.2, out: STR, vib: 0.4 });
    [53, 57, 60, 65, 69, 72].forEach((m, q) => harp(at(0) + q * E * 1.5, m, 0.04, HARP)); [58, 62, 65, 70, 74, 77].forEach((m, q) => harp(at(1) + q * E * 1.5, m, 0.035, HARP));
    play([[0, 3], [72, 1.5], [74, 0.5], [77, 1], [76, 3], [72, 3]], at(1), E, (t, m, d) => flute(t, m, 0.05, d * 0.95));
    // the snowdrops and the crocuses (3–6): the flute's tune, the clarinet echoing its second half; the strings and the harp soft
    play([...T1, ...T2], at(3), E, (t, m, d) => flute(t, m, 0.045, d * 0.95)); play([...T3, ...T4], at(5), E, (t, m, d) => clar(t, m - 12, 0.04, d * 0.95));
    under([...H1, ...H2, ...H3, ...H4], at(3), { v: 0.7, arp: 0.7 });
    // MAY (7–14). The oboe takes the tune, whole; the strings and the harp under it; the flute high over it as the lilac flowers. Its last
    // note is the summer's first bar
    play([...T1, ...T2, ...T3, ...T4, ...T5, ...T6, ...T7, ...T8], at(7), E, (t, m, d) => oboe(t, m, 0.06, d * 0.95));
    under([...H1, ...H2, ...H3, ...H4, ...H5, ...H6, ...H7], at(7), { v: 1, arp: 1 });
    play([[81, 6], [79, 3], [76, 3], [74, 3], [76, 3], [77, 6]], at(11), E, (t, m, d) => flute(t, m, 0.035, d * 0.95));
    // JUNE AND JULY (14–21). The violins have it, in B♭, broad; the harp running, pizzicato basses, the clarinet's counter-tune
    play([...up(T1, 5), ...up(T2, 5), ...up(T3, 5), ...up(T4, 5), ...up(T5, 5), ...up(T6, 5), ...up(T7, 5), ...up(T8, 5)], at(14), E, (t, m, d) => { vln(t, m, 0.011, d * 0.97); vln(t, m - 12, 0.006, d * 0.97, { p: -0.15 }); });
    under([...H1, ...H2, ...H3, ...H4, ...H5, ...H6, ...H7, ...H8], at(14), { v: 1.15, arp: 0.9, k: 5, pz: 1 });
    play([[70, 3], [74, 3], [75, 3], [72, 3], [70, 3], [72, 3], [70, 6], [0, 6], [74, 3], [77, 3], [75, 3], [72, 3], [70, 6]], at(14), E, (t, m, d) => clar(t, m - 12, 0.04, d * 0.95, 0.25));
    // AUGUST (22–23). The sunflowers: the violins and the clarinet broad and high, B♭ turning to G's seventh
    play([[77, 3], [79, 1.5], [81, 0.5], [82, 1], [83, 3], [79, 3]], at(22), E, (t, m, d) => { vln(t, m, 0.011, d * 0.97); clar(t, m - 12, 0.035, d * 0.95, 0.25); });
    under([['Bb', 6], ['G7', 6]], at(22), { v: 1.05, arp: 0.9, pz: 1 });
    // SEPTEMBER (24–25). A little march for the first of September: the oboe and the flute in staccato quavers, the pizzicato under them,
    // to A's seventh for October's D minor
    const MARCH = [[72, 1], [76, 1], [79, 1], [77, 1], [76, 1], [74, 1], [72, 1], [77, 1], [81, 1], [79, 1], [76, 1], [73, 1]];
    play(MARCH, at(24), E, (t, m, d) => { oboe(t, m, 0.075, Math.min(d, E) * 0.6); flute(t, m + 12, 0.038, Math.min(d, E) * 0.55); });
    harm([['C', 3], ['G7', 3], ['F', 3], ['A7', 3]], at(24), E, (t, c, d) => { const [r, ch] = CH[c]; for (let q = 0; q < d / E; q += 1.5) pizz(t + q * E, q % 3 ? ch[0] : r, 0.075, PZ);
      if (midi) { for (const m of ch) push(t, m - 12, 0.0036, d * 0.95, 'strings'); } else { for (const m of ch) bow(t, m - 12, 0.0036, d * 0.95, { cut: 1200, att: 0.3, out: STR, vib: 0.4 }); } });
    // OCTOBER (26–31). The tune in D minor on the oboe; then the clarinet's falling close, a half close on A
    play([...T1, ...T2, ...T3, ...T4], at(26), E, (t, m, d) => oboe(t, m, 0.055, d * 0.95));
    under([['Dm', 6], ['Gm', 3], ['A7', 3], ['Dm', 3], ['Gm', 3], ['Dm', 3], ['A7', 3]], at(26), { v: 0.95, arp: 0.85 });
    play([[70, 1.5], [69, 0.5], [67, 1], [65, 1.5], [64, 0.5], [62, 1], [61, 3], [64, 3]], at(30), E, (t, m, d) => clar(t, m, 0.05, d * 0.95));
    under([['Gm', 3], ['A7', 3], ['A7', 6]], at(30), { v: 0.8, arp: 0.6 });
    // NOVEMBER (32–34). The flute alone over the strings, the tune's first bar and its close; the last chord of F, the harp up through it
    play([...T1, [74, 1.5], [72, 0.5], [70, 1], [69, 1.5], [67, 0.5], [64, 1]], at(32), E, (t, m, d) => flute(t, m, 0.05, d * 0.95));
    under([['F', 6], ['Bb', 3], ['C7', 3]], at(32), { v: 0.7, arp: 0.5 });
    const fin = at(34); flute(fin, 65, 0.045, BAR + tail * 0.6);
    if (midi) { for (const m of [53, 60, 65, 69, 72]) push(fin, m, 0.0035, BAR + tail * 0.7, 'strings'); } else { for (const m of [53, 60, 65, 69, 72]) bow(fin, m, 0.0035, BAR + tail * 0.7, { p: (m - 62) / 25, cut: 1200, att: 0.5, rel: 1.5, out: STR, vib: 0.4 }); }
    low(fin, 41, 0.006, BAR + tail * 0.7); [41, 48, 53, 57, 60, 65, 69, 72, 77, 81].forEach((m, q) => harp(fin + q * 0.11, m, 0.04, HARP));
  } else if (film === 'chestnut'){
    // ---------------- OUR CHESTNUT: a piano and strings ----------------
    // the piano through a soft low-pass (no glassy top), the strings warm, both into the hall
    const soft = (f, send) => { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = f; lp.Q.value = 0.5; lp.connect(bus(1, send)); return lp; };
    const PNO = midi ? null : soft(6000, 0.3), STR = midi ? null : soft(5000, 0.42), PZ = midi ? null : bus(1, 0.25);
    // the piano: a struck string's partials, a hair sharp as they climb, the upper ones soft and dying first; a quick fall from the strike
    // into the long ring (shorter up high); the damper easing it off when the key comes up; the two strings of a note a third of a cent apart
    function piano(t, m, v, dur, p = (m - 62) / 60){ if (midi) return push(t, m, v, dur, 'piano'); t = Math.max(0, t); const f = mtof(m), o = pan(p, PNO), B = 0.00025 * 2 ** ((m - 60) / 20), ring = 2.6 * 0.5 ** ((m - 60) / 18);
      const off = t + Math.max(0.12, dur), stop = off + 1.0;
      for (let n = 1; n <= 10; n++){ const fn = n * f * Math.sqrt(1 + B * n * n); if (fn > 6500) break;
        const a = v * (n === 1 ? 1 : 0.85 * n ** -1.6), g = ctx.createGain(); g.connect(o);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.006); g.gain.setTargetAtTime(a * 0.55, t + 0.006, 0.12); g.gain.setTargetAtTime(0, t + 0.25, ring / (1 + 0.45 * (n - 1)));
        g.gain.setTargetAtTime(0, off, 0.2);
        if (n <= 2){ const h = ctx.createGain(); h.gain.value = 0.5; h.connect(g); osc('sine', fn, t, stop, h, -0.3); osc('sine', fn, t, stop, h, 0.3); } else osc('sine', fn, t, stop, g); }
      const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(); s.buffer = noise; bf.type = 'lowpass'; bf.frequency.value = Math.min(2500, f * 3); s.connect(bf); bf.connect(hit(t, o, v * 0.035, 0.006)); s.start(t, rnd() * 1.5); s.stop(t + 0.05); }
    // the strings: each note three players a few cents apart, each with a vibrato of their own coming in as the note is held, a band-limited
    // bowed tone (its harmonics falling off as a bowed string's do) through a soft low-pass; slow to come in, slow to go
    const SW = midi ? null : (() => { const N = 36, re = new Float32Array(N), im = new Float32Array(N); for (let n = 1; n < N; n++) im[n] = n ** -1.2 * (n % 2 ? 1 : 0.8); return ctx.createPeriodicWave(re, im); })();
    function strings(t, m, v, dur, { p = 0, att = 0.35, rel = 0.7, cut = 2400, vib = 6, players = 3 } = {}){ if (midi) return; t = Math.max(0, t); const f = mtof(m), o = pan(p, STR), g = ctx.createGain(), lp = ctx.createBiquadFilter(), end = t + dur, stop = end + rel + 0.1;
      lp.type = 'lowpass'; lp.frequency.value = Math.min(cut, f * 6); lp.Q.value = 0.35; lp.connect(g); g.connect(o);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(att, dur * 0.7)); g.gain.setValueAtTime(v, Math.max(t + Math.min(att, dur * 0.7), end)); g.gain.linearRampToValueAtTime(0, end + rel);
      for (let k = 0; k < players; k++){ const s = ctx.createOscillator(), sg = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        s.setPeriodicWave(SW); s.frequency.value = f; s.detune.value = (k - (players - 1) / 2) * 4 + (rnd() - 0.5) * 2; sg.gain.value = 1 / players; s.connect(sg); sg.connect(lp);
        lfo.frequency.value = 4.9 + rnd() * 0.9; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + 0.25); lg.gain.linearRampToValueAtTime(vib, t + Math.min(1.1, Math.max(0.3, dur))); lfo.connect(lg); lg.connect(s.detune);
        s.start(t); s.stop(stop); lfo.start(t); lfo.stop(stop); } }
    // the sections: violins on the left, cellos on the right; a tune legato, an inner part held
    // (a tune's level is given as the piano's would be: a bowed tone's peak is its level, a struck one's falls away at once)
    const vlnTune = (t, m, v, d) => midi ? push(t, m, v * 2.6, d, 'violin') : strings(t, m, v * 2.6, d * 1.02, { p: -0.3, att: 0.14, rel: 0.35, cut: 3200, vib: 8 });
    const celTune = (t, m, v, d) => midi ? push(t, m, v * 2.6, d, 'cello') : strings(t, m, v * 2.6, d * 1.02, { p: 0.3, att: 0.16, rel: 0.4, cut: m > 60 ? 2600 : 1600, vib: 7 });
    const PZB = (t, m, v) => pizz(t, m, v, PZ, 0.2);
    // the chords: the bass, and the left hand's notes within an octave and a half above it
    const CH = { D: [38, [50, 57, 62, 66]], Dmaj7: [38, [50, 57, 61, 66]], 'D/F#': [42, [50, 57, 62, 66]], Em7: [40, [52, 59, 62, 67]], Em: [40, [52, 59, 64, 67]],
      A7: [33, [45, 52, 55, 61]], A: [33, [45, 52, 57, 61]], Bm: [35, [47, 54, 59, 62]], G: [31, [43, 50, 55, 59]], Gmaj7: [31, [43, 50, 54, 59]],
      'F#7': [30, [42, 49, 52, 58]], 'F#': [30, [42, 49, 54, 58]] };
    // the piano's left hand: the bass on the chord's first beat, then its notes up and back in quavers, held under the pedal to the chord's end
    const lh = (seq, t0, v = 0.03) => harm(seq, t0, BEAT, (t, c, d) => { const [b, ch] = CH[c], up = [ch[0], ch[1], ch[2], ch[3], ch[2], ch[1]], n = Math.round(d / (BEAT / 2));
      piano(t, b, v * 1.1, d); for (let q = 1; q < n; q++) piano(t + q * BEAT / 2 + hum(), up[(q - 1) % 6], v * (q % 2 ? 0.65 : 0.8), d - q * BEAT / 2); });
    // the strings holding the chord under it, soft: its notes an octave up, and the cellos on the bass
    const pad = (seq, t0, v = 1) => harm(seq, t0, BEAT, (t, c, d) => { const [b, ch] = CH[c];
      if (midi) { for (const m of ch.slice(1)) push(t, m + 12, 0.0045 * v, d, 'strings'); push(t, b + 12, 0.006 * v, d, 'bass'); return; }
      for (const m of ch.slice(1)) strings(t, m + 12, 0.0045 * v, d, { p: (m - 55) / 25, att: 0.6, rel: 0.9, cut: 1800, vib: 4 });
      strings(t, b + 12, 0.006 * v, d, { p: 0.3, att: 0.6, rel: 0.9, cut: 900, vib: 3 }); });
    // the tune: eight bars in D major, falling 3, 2, 1, answered, rising to its height in the sixth bar and home; and its shape in B minor
    const T1 = [[78, 2], [76, 1], [74, 1]], T2 = [[76, 1.5], [78, 0.5], [79, 1], [78, 0.5], [76, 0.5]], T3 = [[78, 1.5], [76, 0.5], [74, 1], [71, 1]], T4 = [[69, 1], [73, 1], [76, 2]],
      T5 = [[78, 2], [76, 1], [74, 1]], T6 = [[83, 1.5], [81, 0.5], [79, 1], [81, 1]], T7 = [[76, 1], [74, 1], [73, 1], [76, 1]], T8 = [[74, 4]];
    const H1 = [['D', 4]], H2 = [['Em7', 2], ['A7', 2]], H3 = [['Bm', 2], ['G', 2]], H4 = [['A', 4]], H5 = [['D', 4]], H6 = [['G', 3], ['D/F#', 1]], H7 = [['Em7', 2], ['A7', 2]], H8 = [['D', 4]];
    const M1 = [[74, 2], [73, 1], [71, 1]], M2 = [[73, 1.5], [74, 0.5], [76, 1], [74, 0.5], [73, 0.5]], M3 = [[74, 1.5], [73, 0.5], [71, 1], [67, 1]], M4 = [[66, 1], [70, 1], [73, 2]],
      M5 = [[74, 2], [73, 1], [71, 1]], M6 = [[79, 1.5], [78, 0.5], [76, 1], [73, 1]];
    const HM1 = [['Bm', 4]], HM2 = [['F#7', 4]], HM3 = [['Bm', 2], ['G', 2]], HM4 = [['F#', 4]], HM6 = [['Em', 2], ['A7', 2]];
    const oct = (mel, k) => mel.map(([m, d]) => [m ? m + k : 0, d]);
    SEC = { winter: 0, spring: 7, summer: 14, night: 20, autumn: 22, fire: 27, year: 29 };
    // WINTER (0–6). B minor: the left hand alone for a bar, the strings far off; the tune on the piano, simply; then up an octave, delicate,
    // for the snow on the branches, turning to A's seventh for the spring
    lh(HM1, at(0), 0.026); pad([...HM1, ...HM1, ...HM2, ...HM3, ...HM4], at(0), 0.6);
    play([...M1, ...M2, ...M3, ...M4], at(1), BEAT, (t, m, d) => piano(t, m, 0.05, d)); lh([...HM1, ...HM2, ...HM3, ...HM4], at(1), 0.026);
    play([...oct(M5, 12), ...oct(M6, 12)], at(5), BEAT, (t, m, d) => piano(t, m, 0.04, d)); lh([...HM1, ...HM6], at(5), 0.024); pad([...HM1, ...HM6], at(5), 0.8);
    // SPRING (7–14). D major: the cellos sing the tune, the piano flowing under it; the violins take its second half as the candles come
    play([...T1, ...T2, ...T3, ...T4], at(7), BEAT, (t, m, d) => celTune(t, m - 12, 0.024, d)); lh([...H1, ...H2, ...H3, ...H4], at(7), 0.024); pad([...H1, ...H2, ...H3, ...H4], at(7), 0.55);
    play([...T5, ...T6, ...T7, ...T8], at(11), BEAT, (t, m, d) => vlnTune(t, m, 0.02, d)); lh([...H5, ...H6, ...H7, ...H8], at(11), 0.032); pad([...H5, ...H6, ...H7, ...H8], at(11), 0.9);
    play([[0, 1], [69, 2], [71, 1], [74, 2], [71, 2], [71, 2], [69, 2], [66, 4]], at(11), BEAT, (t, m, d) => celTune(t, m - 12, 0.011, d));   // (the cellos' counter-tune under them)
    [[1, [93, 90, 86]], [2.5, [95, 93, 90]], [3.5, [93, 90]]].forEach(([b, ns]) => ns.forEach((m, i) => piano(at(14, b) + i * BEAT / 4, m, 0.014, BEAT * 0.6)));   // (dawn: a bird or two, high)
    // SUMMER (15–19). The piano has the tune, the cellos singing a part under it, the violins holding; then everyone for its close
    play([...T1, ...T2, ...T3, ...T4], at(15), BEAT, (t, m, d) => piano(t, m, 0.055, d)); lh([...H1, ...H2, ...H3, ...H4], at(15), 0.03); pad([...H1, ...H2, ...H3, ...H4], at(15), 0.9);
    play([[57, 2], [59, 1], [57, 1], [62, 2], [61, 2], [59, 4], [57, 2], [61, 2]], at(15), BEAT, (t, m, d) => celTune(t, m, 0.014, d));
    play(T7, at(19), BEAT, (t, m, d) => { vlnTune(t, m, 0.016, d); piano(t, m, 0.045, d); }); lh(H7, at(19), 0.03); pad(H7, at(19), 1);
    // NIGHT (20–21). Hushed: the strings' D and G chords with their sevenths, the piano's high notes here and there, like stars
    lh([['Dmaj7', 4], ['Gmaj7', 4]], at(20), 0.026); pad([['Dmaj7', 4], ['Gmaj7', 4]], at(20), 0.7);
    [[0.5, 81], [1.5, 90], [2.5, 85], [3.25, 88], [4.5, 83], [5.5, 90], [6.5, 86], [7.25, 81]].forEach(([b, m]) => piano(at(20, b), m, 0.032, BEAT * 1.5));
    // AUTUMN (22–26). B minor again: the cellos have the tune, the piano under it; then the chestnuts dropping, a note at a time from the
    // chords, the basses plucked, turning to A's seventh for the fire
    play([...M1, ...M2, ...M3, ...M4], at(22), BEAT, (t, m, d) => celTune(t, m, 0.022, d)); lh([...HM1, ...HM2, ...HM3, ...HM4], at(22), 0.024); pad([...HM1, ...HM2, ...HM3, ...HM4], at(22), 0.6);
    [[25, 2.5, 78], [25, 3.25, 73], [26, 0, 71], [26, 0.75, 67], [26, 1.5, 64], [26, 2, 73], [26, 2.75, 67], [26, 3.25, 64], [26, 3.75, 61]].forEach(([b, beat, m]) => piano(at(b, beat), m, 0.04, BEAT * 0.7));
    harm(HM6, at(26), BEAT, (t, c, d) => { const [b] = CH[c]; PZB(t, b + 12, 0.08); PZB(t + d / 2, b + 19, 0.06); }); pad(HM6, at(26), 0.8);
    // THE FIRE (27–28). Warm: the tune's beginning on the piano, the cellos a sixth under it
    play([...T1, ...T2], at(27), BEAT, (t, m, d) => piano(t, m, 0.05, d)); play([[57, 2], [55, 1], [54, 1], [55, 1.5], [57, 0.5], [59, 1], [57, 0.5], [55, 0.5]], at(27), BEAT, (t, m, d) => celTune(t, m, 0.016, d));
    lh([...H1, ...H2], at(27), 0.03); pad([...H1, ...H2], at(27), 0.9);
    // THE YEAR (29–31). The tune's height and its close, the violins and the piano together, the cellos' bass under them; the last chord of D
    play([...T6, ...T7], at(29), BEAT, (t, m, d) => { vlnTune(t, m, 0.019, d); piano(t, m, 0.05, d); piano(t, m - 12, 0.03, d); });
    play([[43, 3], [42, 1], [40, 2], [45, 2]], at(29), BEAT, (t, m, d) => celTune(t, m, 0.016, d)); lh([...H6, ...H7], at(29), 0.032); pad([...H6, ...H7], at(29), 1.1);
    const fin = at(31), long = BAR + tail * 0.85;
    vlnTune(fin, 74, 0.017, long); piano(fin, 74, 0.05, long); celTune(fin, 50, 0.014, long);
    if (midi) { push(fin, 38, 0.01, long, 'bass'); for (const m of [57, 62, 66, 69]) push(fin, m, 0.005, long, 'strings'); }
    else { strings(fin, 38, 0.01, long, { p: 0.3, att: 0.5, rel: 1.5, cut: 700, vib: 3 }); for (const m of [57, 62, 66, 69]) strings(fin, m, 0.005, long, { p: (m - 62) / 20, att: 0.8, rel: 1.5, cut: 1800, vib: 4 }); }
    [26, 38, 45, 50, 54, 57, 62, 66, 69, 74].forEach((m, q) => piano(fin + q * 0.13, m, 0.034 - q * 0.0015, long));
  } else {
    // ---------------- THE ROWAN: a solo violin, celesta, harp and strings ----------------
    const Q = BEAT / 2;   // a quaver, six to the bar
    const SOLO = midi ? null : bus(1, 0.36), STR = midi ? null : bus(1, 0.42), HARP = midi ? null : bus(1, 0.42), CEL = midi ? null : bus(1, 0.5);
    // the solo violin: one bowed string, a sawtooth (and a quieter one a few cents under it) through the body's low wood and the
    // bridge's bright hill, a little rosin as the bow starts, a wide vibrato coming in as the note is held; att long: a note swelling from
    // nothing (no rosin heard)
    function violin(t, m, v, dur, p = -0.15, att = 0.07){ if (midi) return push(t, m, v, dur, 'violin', att >= 0.2 ? att : 0); const f = mtof(m), o = pan(p, SOLO);
      windNote(t, dur, v, att, o, (g, lg, stop) => { const hp = ctx.createBiquadFilter(), b1 = ctx.createBiquadFilter(), b2 = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
        hp.type = 'highpass'; hp.frequency.value = 190; b1.type = 'peaking'; b1.frequency.value = 520; b1.Q.value = 1.4; b1.gain.value = 5;
        b2.type = 'peaking'; b2.frequency.value = 2800; b2.Q.value = 1.1; b2.gain.value = 7; lp.type = 'lowpass'; lp.frequency.value = Math.min(7000, f * 9); lp.Q.value = 0.5;
        hp.connect(b1); b1.connect(b2); b2.connect(lp); lp.connect(g);
        const s = osc('sawtooth', f, t, stop, hp), h = ctx.createGain(); h.gain.value = 0.25; h.connect(hp); const s2 = osc('sawtooth', f, t, stop, h, -4); lg.connect(s.detune); lg.connect(s2.detune); }, 16);
      if (att < 0.2) noiseHit(t, o, 'bandpass', 3200, 1.2, v * 0.05, 0.05, 0.15); }
    // the celesta: a struck steel bar over its wooden resonator: the fundamental ringing (shorter up high), its fourth partial bright for a
    // moment, a faint tenth, the felt hammer's knock
    function celesta(t, m, v, p = (m - 80) / 24){ const ring = 1.4 * 0.5 ** ((m - 72) / 24); if (midi) return push(t, m, v, ring, 'celesta'); t = Math.max(0, t); const f = mtof(m), o = pan(p, CEL);
      osc('sine', f, t, t + ring * 5, hit(t, o, v, ring)); osc('sine', f * 4.02, t, t + 0.6, hit(t, o, v * 0.22, 0.09)); osc('sine', f * 10.1, t, t + 0.2, hit(t, o, v * 0.05, 0.025));
      noiseHit(t, o, 'bandpass', f * 2, 0.8, v * 0.08, 0.008, 0.05); }
    // the cellos (right), a tune or a counter-line
    const cello = (t, m, v, dur) => midi ? push(t, m, v, dur, 'cello') : bow(t, m, v, dur, { p: 0.3, cut: m > 55 ? 2200 : 1500, att: 0.18, rel: 0.4, out: STR, vib: 1 });
    // the chords: the bass, and the strings' three notes held over it
    const CH = { Am: [45, [57, 60, 64]], A: [45, [57, 61, 64]], Dm: [38, [57, 62, 65]], E7: [40, [56, 59, 62]], E: [40, [56, 59, 64]], C: [36, [55, 60, 64]],
      F: [41, [57, 60, 65]], G7: [43, [55, 59, 65]] };
    // the strings holding each chord, the basses on its root
    const pad = (seq, t0, v = 1) => harm(seq, t0, BEAT, (t, c, d) => { const [r, ch] = CH[c];
      for (const m of ch){ if (midi) push(t, m, 0.0032 * v, d * 0.98, 'strings'); else bow(t, m, 0.0032 * v, d * 0.98, { p: (m - 60) / 25, cut: 1300, att: 0.45, rel: 0.6, out: STR, vib: 0.5 }); }
      if (midi) push(t, r, 0.0055 * v, d * 0.98, 'bass'); else bow(t, r, 0.0055 * v, d * 0.98, { p: 0.3, cut: 800, att: 0.4, rel: 0.6, out: STR, vib: 0.3 }); });
    // the harp up and down each chord in quavers, the first of the bar a little stronger
    const arp = (seq, t0, v = 0.032) => harm(seq, t0, BEAT, (t, c, d) => { const [r, ch] = CH[c], tones = [r + 12, ch[0], ch[1], ch[2], ch[1] + 12, ch[1]];
      for (let q = 0; q < Math.round(d / Q); q++) harp(t + q * Q + hum(), tones[q % 6], v * (q % 6 ? 0.7 : 1), HARP); });
    // the tune: eight bars in A minor, in crotchets (E D | C B A | B C | D | F E | D C B | C B G♯ | A), and its chords
    const A1 = [[76, 2], [74, 1]], A2 = [[72, 1], [71, 1], [69, 1]], A3 = [[71, 2], [72, 1]], A4 = [[74, 3]], A5 = [[77, 2], [76, 1]], A6 = [[74, 1], [72, 1], [71, 1]],
      A7 = [[72, 1.5], [71, 0.5], [68, 1]], A8 = [[69, 3]];
    const HA = [['Am', 3], ['Am', 3], ['E7', 3], ['Dm', 3], ['Dm', 3], ['E7', 3], ['Am', 2], ['E7', 1], ['Am', 3]];
    // the second tune, in C major, rising where the first fell (C E G | A G | F E D | E | D F A | B A | G F D | E), to E for a half close
    const B1 = [[72, 1], [76, 1], [79, 1]], B2 = [[81, 2], [79, 1]], B3 = [[77, 1], [76, 1], [74, 1]], B4 = [[76, 3]], B5 = [[74, 1], [77, 1], [81, 1]], B6 = [[83, 2], [81, 1]],
      B7 = [[79, 1], [77, 1], [74, 1]], B8 = [[76, 3]];
    const HB = [['C', 3], ['F', 3], ['Dm', 3], ['C', 3], ['Dm', 3], ['G7', 3], ['G7', 3], ['E', 3]];
    const oct = (mel, k) => mel.map(([m, d]) => [m ? m + k : 0, d]);
    SEC = { may: 0, berries: 3, september: 11, october: 15, november: 19, winter: 21, year: 26 };
    // MAY (0–2). The low strings' A, the harp rising up its chord and then E's (inside its bar: its G♯ not under the tune's A minor), the
    // violin's call, its last notes leading up into the tune's first
    pad([['Am', 6], ['E7', 3]], at(0), 0.6);
    [45, 52, 57, 60, 64, 69].forEach((m, q) => harp(at(0) + q * Q * 1.4, m, 0.036, HARP)); [40, 47, 56, 59, 62, 68].forEach((m, q) => harp(at(2) + q * Q, m, 0.032, HARP));
    play([[0, 1], [69, 1], [72, 1], [76, 2], [74, 0.5], [71, 0.5]], at(1), BEAT, (t, m, d) => violin(t, m, 0.035, d * 0.96));
    // THE FLOWERS TO THE ORANGE BERRIES (3–10). The violin's tune, the harp and the strings under it (coming in softly, growing at its
    // third bar); the celesta's first notes as the berries colour
    play([...A1, ...A2, ...A3, ...A4, ...A5, ...A6, ...A7, ...A8], at(3), BEAT, (t, m, d) => violin(t, m, 0.045, d * 0.96));
    pad(HA.slice(0, 2), at(3), 0.65); pad(HA.slice(2), at(5), 0.8); arp(HA.slice(0, 2), at(3), 0.02); arp(HA.slice(2), at(5), 0.03);
    [[8, 1.5, 88], [8, 2.5, 86], [9, 1, 84], [10, 0.5, 93], [10, 1.5, 88], [10, 2.5, 81]].forEach(([b, bt, m]) => celesta(at(b, bt), m, 0.05));
    // SEPTEMBER AND THE CLIMB (11–14). The second tune on the violin, brighter, the celesta doubling its head an octave up
    play([...B1, ...B2, ...B3, ...B4], at(11), BEAT, (t, m, d) => violin(t, m, 0.05, d * 0.96)); play(oct(B1, 12), at(11), BEAT, (t, m) => celesta(t, m, 0.045));
    pad(HB.slice(0, 4), at(11), 1); arp(HB.slice(0, 4), at(11), 0.034);
    // OCTOBER (15–18). The cellos take it, the violin holding over them; to E for a half close
    play([...B5, ...B6, ...B7, ...B8], at(15), BEAT, (t, m, d) => cello(t, m - 12, 0.009, d * 0.97));
    play([[81, 3], [79, 3], [77, 3], [80, 3]], at(15), BEAT, (t, m, d) => violin(t, m, 0.03, d * 0.96));
    pad(HB.slice(4), at(15), 0.95); arp(HB.slice(4), at(15), 0.024);
    // NOVEMBER (19–20). The violin alone, the tune's start, the strings far off
    play([...A1, ...A2], at(19), BEAT, (t, m, d) => violin(t, m, 0.04, d * 0.96)); pad([['Am', 6]], at(19), 0.45);
    // WINTER (21–25). The celesta has the tune, high, over the strings held; then single notes, a few at a time, as the birds take the
    // berries, the last a D (E's seventh's, and the D minor's that follows: nothing ringing against it); under them the violin coming back,
    // an E held and swelling from nothing through the last bar
    play([...A3, ...A4, ...A5], at(21), BEAT, (t, m) => celesta(t, m + 12, 0.05)); pad([['E7', 3], ['Dm', 6]], at(21), 0.6);
    [[24, 0.5, 92], [24, 2, 88], [25, 0.25, 84], [25, 1.5, 81], [25, 2.5, 86]].forEach(([b, bt, m]) => celesta(at(b, bt), m, 0.042)); pad([['E7', 3], ['Am', 2], ['E7', 1]], at(24), 0.5);
    violin(at(25), 76, 0.032, BAR * 0.99, -0.15, BAR * 0.9);
    // THE YEAR (26–29). The tune's close, everyone: the violin's E rising to its F (the celesta's last note an octave over it, handing
    // it on), the strings growing and the harp soft through the first bar, full from the second; the cellos under it; and the last chord
    // of A major, the harp up through it, the celesta's high A over it
    celesta(at(26), 89, 0.03); play(A5, at(26), BEAT, (t, m, d) => violin(t, m, 0.042, d * 0.96)); play([...A6, ...A7], at(27), BEAT, (t, m, d) => violin(t, m, 0.05, d * 0.96));
    play([[62, 3], [59, 3], [57, 2], [56, 1]], at(26), BEAT, (t, m, d) => cello(t, m, 0.008, d * 0.97));
    pad([['Dm', 3]], at(26), 0.75); pad([['E7', 3], ['Am', 2], ['E7', 1]], at(27), 1.1); arp([['Dm', 3]], at(26), 0.018); arp([['E7', 3], ['Am', 2], ['E7', 1]], at(27), 0.03);
    const fin = at(29), long = BAR + tail * 0.85;
    violin(fin, 69, 0.045, long); cello(fin, 57, 0.008, long); pad([['A', 3 + tail * 0.85 / BEAT]], fin, 0.9);
    [45, 52, 57, 61, 64, 69, 73, 76, 81].forEach((m, q) => harp(fin + q * 0.12, m, 0.036 - q * 0.002, HARP)); celesta(fin + 1.2, 93, 0.04);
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
  // the same composition, as notes: WORK/midi-events.json for make_yard.py's FluidSynth path (--synth fluidsynth)
  const events = await page.evaluate(synth, { film: M.film, bpm: M.bpm, beats: M.beats || 4, bars: M.bars, tail: M.tail, midi: true });
  fs.writeFileSync(path.join(WORK, 'midi-events.json'), JSON.stringify(events));
  await browser.close();
  console.log(`  ${M.film}: ${M.bars} bars of ${M.beats || 4} at ${M.bpm} a minute: ${events.length} notes for FluidSynth, ${((Date.now() - t0) / 1000).toFixed(1)} s to collect`);
} else {
  const [b64, report] = await page.evaluate(synth, { film: M.film, bpm: M.bpm, beats: M.beats || 4, bars: M.bars, tail: M.tail });
  fs.writeFileSync(M.out, Buffer.from(b64, 'base64'));
  await browser.close();
  console.log(`  ${M.film}: ${M.bars} bars of ${M.beats || 4} at ${M.bpm} a minute, ${((Date.now() - t0) / 1000).toFixed(1)} s to play; ${report}`);
}
