// Happy Hanukkah!'s music: Maoz Tzur and Oy Chanukah (both traditional), for a small klezmer band (a violin, a clarinet, an accordion, a
// plucked bass and a frame drum), on the film's bars (4/4 at 144 a minute: a bar is 5/3 s) and played by synthesized instruments in Chrome's
// Web Audio, offline: the same every run, and on the cut's bars to the sample (bar 0 is the video's first frame). As the film goes:
//   bars  0-8   the yard, the first candle; the cat under the window   Maoz Tzur's first line, slow, on a lone violin; the accordion
//                                                                        comes in under it; a match struck, the candles catching
//   bars  8-16  two, three; night four along the sill                  Oy Chanukah, the band: the clarinet on the tune, oom-pah under it
//   bars 16-18  the dreidel spins and falls on shin                    the tune goes on over its whirr; then the clarinet sobs down
//   bars 18-20  two green eyes from the limb                           the band hushed, then stopped: a bar of nothing
//   bars 20-24  five, six, seven                                       the second part of the tune, driving
//   bars 24-26  night eight, the cat by the plate                      the second part again; then the music stops dead
//   bars 26-28  the cat bats the dreidel: it spins and falls on gimel  its whirr alone, the clatter, a whoop and a hit
//   bar  28     the empty plate                                        the song's last line, quick
//   bars 29-33  out over the yard; Happy Hanukkah!                     Maoz Tzur's last line, the whole band, and a last chord held
//   node hanukkah-music.mjs WORK          -> plan.music.out (WORK/music.wav)
//   node hanukkah-music.mjs WORK --midi   -> WORK/midi-events.json (the violin, clarinet, accordion and bass, for FluidSynth via
//                                            make_hanukkah.py --synth fluidsynth)
//   node hanukkah-music.mjs WORK --fx     -> WORK/fx.wav (only the frame drum, the match, the dreidels and the coin: the web synth's own,
//                                            mixed into FluidSynth's music)
import fs from 'fs';
import path from 'path';
import { HERE, loadPlan, loadPuppeteer, launch } from './lib.mjs';

const WORK = process.argv[2] || path.join(HERE, 'work', 'hanukkah'), midi = process.argv.includes('--midi'), fxOnly = process.argv.includes('--fx');
const plan = loadPlan(WORK), M = plan.music;

async function synth({ bpm, bars, tail, midi, fxOnly }){
  const SR = 48000, BEAT = 60 / bpm, BAR = 4 * BEAT, LEN = bars * BAR + tail + 0.5;
  const ctx = midi ? null : new OfflineAudioContext(2, Math.ceil(LEN * SR), SR);
  let seed = 5785; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const mtof = m => 440 * 2 ** ((m - 69) / 12), at = (bar, beat = 0) => bar * BAR + beat * BEAT, hum = () => (midi ? 0 : (rnd() - 0.5) * 0.01);
  const events = []; const push = (t, m, v, d, i) => events.push({ t: Math.max(0, t), m, v, d: Math.max(0.05, d), i });
  const band = !fxOnly, fxOn = !midi;   // (what this run plays: the band's notes, the drum and the sounds)
  // the room: a small hall's reverb, a gentle compressor over it all
  const master = midi ? null : ctx.createGain(), comp = midi ? null : ctx.createDynamicsCompressor();
  if (!midi){ comp.threshold.value = -16; comp.ratio.value = 2.5; comp.attack.value = 0.008; comp.release.value = 0.25; comp.knee.value = 10; master.connect(comp); comp.connect(ctx.destination); }
  const rev = midi ? null : ctx.createConvolver();
  if (!midi){ const n = Math.floor(SR * 2.4), b = ctx.createBuffer(2, n, SR);
    for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++){ const k = i / n; lp += ((rnd() * 2 - 1) - lp) * (0.62 - 0.45 * k); d[i] = lp * Math.exp(-i / SR / 0.42) * Math.min(1, i / (SR * 0.005)); } }
    rev.buffer = b; const rg = ctx.createGain(); rg.gain.value = 0.5; rev.connect(rg); rg.connect(master); }
  const bus = (g, send) => { if (midi) return null; const n = ctx.createGain(); n.gain.value = g; n.connect(master); const s = ctx.createGain(); s.gain.value = send; n.connect(s); s.connect(rev); return n; };
  const STR = bus(1, 0.42), WIND = bus(1, 0.3), ACC = bus(1, 0.22), BASS = bus(1, 0.15), PERC = bus(1, 0.2), FX = bus(1, 0.25);
  const noise = midi ? null : ctx.createBuffer(1, SR * 2, SR); if (!midi){ const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const osc = (type, f, t0, t1, out, detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(out); o.start(t0); o.stop(t1); return o; };
  const pan = (p, out) => { const n = ctx.createStereoPanner(); n.pan.value = p; n.connect(out); return n; };
  const hit = (t, out, v, tau) => { const g = ctx.createGain(); g.connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, tau); return g; };
  const noiseHit = (t, out, type, f, q, v, tau, len = 0.4) => { const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(); s.buffer = noise; bf.type = type; bf.frequency.value = f; bf.Q.value = q;
    s.connect(bf); bf.connect(hit(t, out, v, tau)); s.start(t, rnd() * 1.5); s.stop(t + len); };
  // a held note with a soft attack, a vibrato coming in as it is held; glide: [the pitch it slides to, over how long, from when]
  const held = (t, dur, v, att, out, vib, build) => { const g = ctx.createGain(), end = t + dur; g.connect(out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setTargetAtTime(v * 0.85, t + att, 0.35); g.gain.setTargetAtTime(0, end, 0.07);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = vib[0]; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + Math.min(0.25, dur * 0.4)); lg.gain.linearRampToValueAtTime(dur > 0.45 ? vib[1] : vib[1] * 0.3, t + Math.max(0.3, dur * 0.8)); lfo.connect(lg);
    build(g, lg, end + 0.4); lfo.start(t); lfo.stop(end + 0.4); return g; };
  const glideTo = (o, f, t, glide) => { if (glide){ const [m1, gd, g0 = 0] = glide; o.frequency.setValueAtTime(f, t + g0); o.frequency.exponentialRampToValueAtTime(mtof(m1), t + g0 + gd); } };

  // ---- the band
  // the violin: a bowed string (two sawtooths a hair apart through the body's resonances), the bow's rasp at the start
  function violin(t, m, v, dur, p = 0.15, glide){ if (!band) return; if (midi) return push(t, m, v, dur, 'violin'); const f = mtof(m), o = pan(p, STR);
    held(t, dur, v, 0.07, o, [5.6, 14], (g, lg, stop) => { const b1 = ctx.createBiquadFilter(), b2 = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
      b1.type = 'peaking'; b1.frequency.value = 2900; b1.Q.value = 1.4; b1.gain.value = 7; b2.type = 'peaking'; b2.frequency.value = 520; b2.Q.value = 1.2; b2.gain.value = 5; lp.type = 'lowpass'; lp.frequency.value = 6500;
      b2.connect(b1); b1.connect(lp); lp.connect(g); for (const d of [-5, 5]){ const s = osc('sawtooth', f, t, stop, b2, d); lg.connect(s.detune); glideTo(s, f, t, glide); } });
    noiseHit(t, o, 'bandpass', 3200, 1.5, v * 0.12, 0.05, 0.12); }
  // the clarinet: odd harmonics (a square wave, softened), dark below and brighter as it climbs; glide for the klezmer's sobs and whoops
  function clar(t, m, v, dur, p = -0.12, glide){ if (!band) return; if (midi){ if (!glide) return push(t, m, v, dur, 'clar');
      const [m1, gd, g0 = 0] = glide, n = Math.max(1, Math.abs(m1 - m)); push(t, m, v, g0 + 0.06, 'clar'); for (let k = 1; k <= n; k++) push(t + g0 + gd * k / n, m + Math.sign(m1 - m) * k, v, k === n ? dur - g0 - gd : gd / n, 'clar'); return; }
    const f = mtof(m), o = pan(p, WIND);
    held(t, dur, v, 0.03, o, [5.2, 12], (g, lg, stop) => { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(4500, f * 4.5); lp.Q.value = 0.7; lp.connect(g);
      const s = osc('square', f, t, stop, lp), s2 = osc('sine', f, t, stop, g); lg.connect(s.detune); lg.connect(s2.detune); glideTo(s, f, t, glide); glideTo(s2, f, t, glide); });
    noiseHit(t, o, 'bandpass', f * 3, 2, v * 0.08, 0.05, 0.15); }
  // the accordion: three reeds a little out of tune with each other (its musette), a bellows' swell; chords held, or short on the off-beats
  function acc(t, notes, v, dur, p = 0.22){ if (!band) return; if (midi){ for (const m of notes) push(t, m, v, dur, 'acc'); return; } const o = pan(p, ACC);
    for (const m of notes){ const g = ctx.createGain(), lp = ctx.createBiquadFilter(), f = mtof(m), end = t + dur; lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.8; lp.connect(g); g.connect(o);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.025); g.gain.setValueAtTime(v, end); g.gain.linearRampToValueAtTime(0, end + 0.06);
      for (const d of [-9, 0, 9]) osc(d ? 'sawtooth' : 'square', f, t, end + 0.08, lp, d); } }
  // the bass: a plucked string, low, its ring dying
  function bass(t, m, v){ if (!band) return; if (midi) return push(t, m, v, 0.5, 'bass'); const f = mtof(m), o = pan(0, BASS), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.9;
    lp.frequency.setValueAtTime(f * 7, t); lp.frequency.setTargetAtTime(f * 1.6, t, 0.08); lp.connect(hit(t, o, v, 0.32)); osc('triangle', f, t, t + 1.6, lp); osc('sawtooth', f, t, t + 1.6, lp); noiseHit(t, o, 'bandpass', f * 3, 2, v * 0.1, 0.01, 0.04); }
  // the frame drum: a soft deep boom in the middle of the skin, a dry tek at its edge
  function drum(t, v, low = true){ if (!fxOn) return; if (low){ const o = ctx.createOscillator(); o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.12); o.connect(hit(t, PERC, v, 0.16)); o.start(t); o.stop(t + 0.8);
      noiseHit(t, PERC, 'lowpass', 300, 0.7, v * 0.5, 0.05, 0.2); } else noiseHit(t, PERC, 'bandpass', 2300, 1.6, v * 0.9, 0.025, 0.1); }

  // ---- the sounds
  // a match struck, across the yard behind the glass: a dry scratch of its head along the box, the head catching with a soft fff, a breath of
  // its burning (quiet: it is far off)
  function match(t){ if (!fxOn) return; for (let k = 0; k < 7; k++) noiseHit(t + k * 0.011 + 0.004 * rnd(), FX, 'bandpass', 2400 + 1600 * rnd(), 3, 0.025 + 0.015 * rnd(), 0.004, 0.02);
    const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; bf.type = 'lowpass'; bf.frequency.setValueAtTime(2600, t + 0.08); bf.frequency.exponentialRampToValueAtTime(600, t + 0.6);
    g.gain.setValueAtTime(0, t + 0.08); g.gain.linearRampToValueAtTime(0.045, t + 0.16); g.gain.setTargetAtTime(0.01, t + 0.2, 0.18); g.gain.setTargetAtTime(0, t + 1.3, 0.2); s.connect(bf); bf.connect(g); g.connect(FX); s.start(t + 0.08, rnd()); s.stop(t + 2); }
  // a wick catching: a soft whoof
  function wick(t){ if (!fxOn) return; noiseHit(t, FX, 'lowpass', 700, 0.7, 0.12, 0.09, 0.4); }
  // a wooden dreidel on a hard surface: flicked, its point ticking and buzzing as it turns, slowing, the rattle of its wobble, the clatter
  // of its fall and a rock or two on its side (the same timing as dreidelAt in hanukkah-shots.js: spun at t0, down at t0 + dur)
  function dreidelSound(t0, dur, w0 = 22, v = 1){ if (!fxOn) return; noiseHit(t0, FX, 'bandpass', 2600, 3, 0.3 * v, 0.012, 0.05);
    const turns = w0 * dur / 2.2 / (Math.PI / 2); for (let k = 1; k < turns; k++){ const s = 1 - Math.pow(1 - k / turns, 1 / 2.2), t = t0 + s * dur, wob = Math.max(0, (s - 0.6) / 0.4);
      noiseHit(t, FX, 'bandpass', 1800 + 900 * rnd() - 600 * s, 4, (0.05 + 0.08 * wob) * v, 0.008, 0.03); }
    const s = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; bf.type = 'bandpass'; bf.Q.value = 2.5; bf.frequency.setValueAtTime(3200, t0); bf.frequency.linearRampToValueAtTime(1300, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.05 * v, t0 + 0.1); g.gain.linearRampToValueAtTime(0.02 * v, t0 + dur * 0.7); g.gain.linearRampToValueAtTime(0.06 * v, t0 + dur * 0.97); g.gain.linearRampToValueAtTime(0, t0 + dur + 0.02);
    s.connect(bf); bf.connect(g); g.connect(FX); s.start(t0, rnd()); s.stop(t0 + dur + 0.1);
    for (let k = 0; k < 9; k++){ const t = t0 + dur * (0.86 + 0.14 * Math.pow(k / 9, 0.6)); noiseHit(t, FX, 'bandpass', 1500 + 500 * rnd(), 5, 0.07 * v, 0.01, 0.03); }   // (the wobble, quickening)
    for (const [dt, a] of [[0, 0.36], [0.1, 0.16], [0.19, 0.08]]){ const t = t0 + dur + dt; noiseHit(t, FX, 'bandpass', 900 + 300 * rnd(), 2.5, a * v, 0.03, 0.1); osc('sine', 420 + 60 * rnd(), t, t + 0.12, hit(t, FX, a * 0.35 * v, 0.03)); } }
  // a kopeck into the pot: a small coin's ring
  function coin(t){ if (!fxOn) return; for (const [f, a, tau] of [[4180, 0.06, 0.25], [6920, 0.035, 0.18], [9230, 0.02, 0.1]]){ osc('sine', f, t, t + 1, hit(t, FX, a, tau)); osc('sine', f * 1.003, t + 0.09, t + 1, hit(t + 0.09, FX, a * 0.6, tau)); } }

  // ---- the score
  const play = (mel, t0, fn) => { let b = 0; for (const [m, d] of mel){ if (m) fn(t0 + b * BEAT + hum(), m, d * BEAT); b += d; } };
  const CH = { Dm: [38, [62, 65, 69]], A7: [33, [61, 64, 67]], Bb: [34, [62, 65, 70]], Gm: [43, [62, 67, 70]], GmE: [40, [62, 67, 70]], DmA: [33, [62, 65, 69]],
    F: [41, [60, 65, 69]], C7: [36, [60, 64, 70]], FC: [36, [60, 65, 69]] };
  const FIFTH = { 38: 45, 33: 40, 34: 41, 43: 38, 40: 47, 41: 36, 36: 43 };
  // the oom-pah under a bar: [chord, beats] in turn; the bass on the strong beats (root, then fifth), the accordion short on the off-beats,
  // the drum's boom on one and three and its tek between
  const oompah = (bar, chords, v = 1, drums = true) => { let b = 0; for (const [c, n] of chords){ const [r, ch] = CH[c]; for (let k = 0; k < n; k++, b++){ const t = at(bar, b) + hum();
        if (b % 2 === 0) bass(t, b === 0 || k === 0 ? r : FIFTH[r] ?? r, 0.36 * v); else acc(t, ch, 0.022 * v, BEAT * 0.42);
        if (drums){ drum(t, (b % 2 ? 0.1 : b ? 0.24 : 0.32) * v, b % 2 === 0); if (b % 2) drum(t + BEAT / 2, 0.05 * v, false); } } } };

  // Maoz Tzur's first line, slow (each of the tune's beats two of the film's), in F, on a lone violin; the accordion in under its second half
  const MZ1 = [[65, 1], [60, 1], [65, 1], [70, 1], [69, 1], [67, 1], [65, 1.5], [72, 0.5], [72, 1], [74, 1], [67, 1], [69, 0.5], [70, 0.5], [69, 1], [67, 1], [65, 2]];
  play(MZ1.map(([m, d]) => [m + 12, d * 2]), at(0), (t, m, d) => violin(t, m, 0.1, d * 0.97, 0.12));
  [['F', 2], ['Bb', 2], ['Gm', 2], ['F', 2], ['F', 2], ['C7', 2], ['F', 2], ['A7', 2]].forEach(([c, n], i) => { const [r, ch] = CH[c], t = at(4, i * 2); acc(t, ch, 0.011 + 0.002 * (i > 3), BEAT * n * 0.98, 0.25); bass(t, r, 0.22); });
  // the sounds of the first shot: the match at 3.25 s, the shamash at 3.75, the first candle at 4.55 (hn-yard)
  match(3.25); wick(3.75); wick(4.55);

  // Oy Chanukah, in D minor: the clarinet's pickup, the tune, the band
  const OYA = [[62, 0.5], [69, 0.5], [69, 0.5], [69, 0.5], [69, 0.5], [74, 0.5], [69, 0.5], [69, 0.5], [69, 0.5], [69, 1.0], [67, 0.5], [65, 0.5], [67, 1.0], [64, 0.5], [64, 0.5],
    [69, 0.5], [69, 0.5], [69, 0.5], [69, 0.5], [74, 0.5], [74, 0.5], [69, 0.5], [69, 0.5], [69, 1.0], [67, 0.5], [65, 0.5], [67, 1.0], [64, 1.0],
    [65, 0.5], [67, 0.5], [69, 0.5], [67, 0.5], [65, 1.0], [65, 0.5], [65, 0.5], [67, 1.0], [65, 0.5], [64, 0.5], [65, 2.0],
    [65, 0.5], [67, 0.5], [69, 0.5], [67, 0.5], [65, 1.0], [65, 1.0], [67, 1.0], [65, 0.5], [64, 0.5], [62, 2.0],
    [69, 1.0], [69, 2.0], [62, 1.0]];   // (to the end of bar 16: "a'4 a2 d,4")
  play(OYA, at(7, 3.5), (t, m, d) => clar(t, m, 0.14, d * 0.9));
  play(OYA.slice(1), at(8), (t, m, d) => violin(t, m + 12, 0.035, d * 0.85, 0.3));   // (the violin doubling it an octave up, quietly)
  oompah(8, [['Dm', 4]]); oompah(9, [['Dm', 2], ['A7', 2]]); oompah(10, [['Dm', 4]]); oompah(11, [['Dm', 2], ['A7', 2]]);
  oompah(12, [['Dm', 1], ['A7', 1], ['Dm', 1], ['Bb', 1]]); oompah(13, [['A7', 2], ['Dm', 2]]); oompah(14, [['Dm', 1], ['A7', 1], ['Dm', 1], ['Gm', 1]]); oompah(15, [['A7', 2], ['Dm', 2]]);
  oompah(16, [['Dm', 4]], 0.8);
  // the dreidel on the desk (hn-dreidel: spun 0.25 s into bar 16, down 2.05 s later, on shin) over the tune; then the clarinet's sob down
  dreidelSound(at(16) + 0.25, 2.05, 42, 1);
  clar(at(17), 69, 0.13, BEAT * 3.6, -0.12, [62, BEAT * 2.4, BEAT * 1.1]); bass(at(17), 38, 0.25); acc(at(17), [62, 65, 69], 0.012, BAR * 0.95);
  coin(at(17, 2.6));
  // two green eyes: hushed, the bass and a tremolo on the accordion; then a bar of nothing
  bass(at(18), 38, 0.2); acc(at(18), [62, 65, 68], 0.009, BAR * 0.9, 0.2); violin(at(18), 81, 0.035, BAR * 0.95, 0.3);

  // the tune's second part, twice: driving
  const OYV = [[69, 0.5], [69, 0.5], [69, 0.5], [69, 0.5], [70, 1], [69, 0.5], [67, 0.5], [69, 1], [69, 0.5], [69, 0.5], [70, 1], [69, 0.5], [67, 0.5]];
  play([...OYV, [65, 1], [65, 0.5], [65, 0.5], [67, 1], [65, 0.5], [67, 0.5], [69, 4]], at(20), (t, m, d) => clar(t, m, 0.15, d * 0.9));
  play([...OYV, [65, 1], [65, 0.5], [65, 0.5], [67, 1], [65, 0.5], [67, 0.5], [69, 4]], at(20), (t, m, d) => violin(t, m + 12, 0.05, d * 0.85, 0.3));
  oompah(20, [['Dm', 2], ['GmE', 2]]); oompah(21, [['Dm', 2], ['Gm', 2]]); oompah(22, [['DmA', 2], ['A7', 2]]); oompah(23, [['A7', 4]]);
  play(OYV, at(24), (t, m, d) => clar(t, m, 0.15, d * 0.9)); play(OYV, at(24), (t, m, d) => violin(t, m + 12, 0.05, d * 0.85, 0.3));
  oompah(24, [['Dm', 2], ['GmE', 2]]); oompah(25, [['Dm', 2], ['Gm', 2]]);
  // stopped dead; the cat bats the dreidel (hn-gimel: spun 0.45 s into bar 26, down 2.05 s later, on gimel): its whirr alone, then a
  // whoop up the clarinet and a hit of the whole band
  dreidelSound(at(26) + 0.45, 2.05, 42, 1);
  const land = at(26) + 2.5; clar(land + 0.02, 62, 0.15, 0.55, -0.12, [86, 0.32, 0.03]); drum(land + 0.02, 0.4); bass(land + 0.02, 38, 0.4); acc(land + 0.02, [62, 65, 69, 74], 0.024, 0.3);
  // the empty plate: the song's last line, quick
  play([[65, 1], [65, 0.5], [65, 0.5], [67, 0.5], [65, 0.5], [64, 0.5], [62, 0.5]], at(28), (t, m, d) => clar(t, m, 0.14, d * 0.85));
  oompah(28, [['Dm', 2], ['A7', 2]], 0.9);

  // Maoz Tzur's last line, the whole band: the clarinet on the tune, the violin over it, the accordion's chords held, the bass walking
  const MZ2 = [[69, 1.5], [70, 0.5], [72, 1.5], [74, 0.5], [67, 1.5], [69, 0.5], [70, 2], [69, 1], [65, 1], [74, 1], [72, 0.5], [70, 0.5], [69, 1], [67, 1], [65, 2]];
  play(MZ2, at(29), (t, m, d) => clar(t, m, 0.14, d * 0.95)); play(MZ2, at(29), (t, m, d) => violin(t, m + 12, 0.07, d * 0.95, 0.25));
  [[29, [['F', 2], ['Bb', 2]]], [30, [['Gm', 2], ['C7', 2]]], [31, [['F', 2], ['Bb', 1], ['C7', 1]]], [32, [['FC', 1], ['C7', 1]]]].forEach(([bar, cs]) => { let b = 0;
    for (const [c, n] of cs){ const [r, ch] = CH[c]; acc(at(bar, b), ch, 0.018, BEAT * n * 0.96); bass(at(bar, b), r, 0.34); if (n > 1) bass(at(bar, b + 1), FIFTH[r], 0.22); drum(at(bar, b), b ? 0.2 : 0.28); b += n; } });
  // the last chord: F with its sixth and ninth, held into the end card; a roll on the drum under it
  const fin = at(32, 2), hold = tail + BAR / 2 - 0.25; acc(fin, [60, 65, 69, 74, 79], 0.016, hold); bass(fin, 41, 0.4); bass(fin, 29, 0.3);
  violin(fin, 81, 0.06, hold, 0.25); for (let k = 0; k < 10; k++) drum(fin - 0.35 + k * 0.035, 0.03 + 0.012 * k, k === 9);

  if (midi) return events;
  const buf = await ctx.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), N = buf.length;
  let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const k = 0.89 / peak, rms = (a, b) => { let s = 0; for (let i = Math.floor(a * SR); i < Math.min(N, b * SR); i++) s += (L[i] * L[i] + R[i] * R[i]) / 2; return Math.sqrt(s / ((b - a) * SR)) * k; };
  const SEC = { opening: 0, 'oy chanukah': 8, dreidel: 16, eyes: 18, verse: 20, gimel: 26, end: 29 }, parts = Object.entries(SEC);
  const db = x => (20 * Math.log10(Math.max(1e-9, x))).toFixed(1), report = 'peak ' + db(peak) + ' dBFS before normalizing; loudness (RMS) ' +
    parts.map(([n, b], i) => `${n} ${db(rms(at(b), at(i + 1 < parts.length ? parts[i + 1][1] : bars)))}`).join(', ') + ' dB';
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
const t0 = Date.now(), args = { bpm: M.bpm, bars: M.bars, tail: M.tail };
if (midi){
  // the same composition, as notes: WORK/midi-events.json for make_hanukkah.py's FluidSynth path (--synth fluidsynth)
  const events = await page.evaluate(synth, { ...args, midi: true });
  fs.writeFileSync(path.join(WORK, 'midi-events.json'), JSON.stringify(events));
  await browser.close();
  console.log(`  ${M.bars} bars at ${M.bpm} a minute: ${events.length} notes for FluidSynth, ${((Date.now() - t0) / 1000).toFixed(1)} s to collect`);
} else {
  const [b64, report] = await page.evaluate(synth, { ...args, fxOnly });
  const dest = fxOnly ? path.join(WORK, 'fx.wav') : M.out;
  fs.writeFileSync(dest, Buffer.from(b64, 'base64'));
  await browser.close();
  console.log(`  ${fxOnly ? 'the drum and the sounds' : 'the music'}: ${M.bars} bars at ${M.bpm} a minute, ${((Date.now() - t0) / 1000).toFixed(1)} s to play; ${report}`);
}
