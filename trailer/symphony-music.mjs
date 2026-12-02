// The symphony "Kashtan" in D major (make_symphony.py): six movements built from the films' own tunes, written as notes for FluidSynth.
// The chestnut's tune (yard-music.mjs) is the main theme; its first three notes, F♯–E–D (x), drive the whole piece. The other films give
// it company: the bike and the cat a leaping tune of play (bike-music.mjs, cat-music.mjs), the room and the gardens a tune of home
// (room-music.mjs, yard-music.mjs), the synagogue its freygish lament, the chestnut's x with its E lowered to E♭ (landmark-music.mjs),
// and the rowan its romance in A minor, whose close, C–B–A, is x in minor (yard-music.mjs).
//   I    The Yard. An Andante introduction in B minor (72 a minute): the chestnut's tune on the piano, as in its film's winter, a horn
//        answering; the dominant, a timpani roll, and a quickening into the Allegro (120). Exposition: the bike's groove; the chestnut's
//        tune on the violins (first subject), then the whole orchestra; x in a sequence to E's seventh; the bike's tune in A major on the
//        flute (second subject), then the violins; the bike's bridge in F♯ minor, and x closing in A down the orchestra. Development: the
//        chestnut's tune in B minor on the cellos, the bike's head on the flute over it; its first two bars through G, E minor, C and A
//        minor, the strings running; the bike's bridge in E minor, and everyone stopping on D's seventh, as the boy brakes at the edge of
//        the five blocks; the bike's bell; x with its E♭ on the clarinet (the synagogue, far off); the horns over the A pedal, back.
//        Recapitulation: the chestnut's tune, everyone; the bike's tune in D; its bridge in B minor; x down the orchestra. Coda: the tune's
//        second half twice as slow on the horns and cellos, the strings running; x three times, quietly, slowing; the last chord of D
//   II   The Old Ladies' Gardens. A pastorale, a siciliana in 6/8 in B♭ major (46 dotted crotchets a minute): the strings' low B♭, the
//        harp rising, the flute's call; the gardens' tune on the oboe, then on the violins, the flute high over it and the clarinet's
//        counter-tune under it; the first of September's little march, to G minor and E♭. The middle: the room's waltz tune in E♭ on the
//        clarinet over the harp, then the oboe with the clarinet a third under; C minor and F's seventh, back. The gardens' tune again,
//        everyone; then the oboe softly, the cellos under it with the chestnut's first four bars in six-eight; x in B♭ on the flute, the
//        clarinet, the cellos, slowing; the last chord of B♭, the harp up through it
//   III  Scherzo: The Cat; Trio: My Room. Three-four. The scherzo in G (90 a minute): the cat's tune on the clarinet over a plucked waltz,
//        then the flute with the clarinet a third under, the strings in; the bassoon strutting with its sparrow, the woodblock; the tune
//        in E minor over the harp; the kick (a thump, a beat of silence, the clarinet scampering down the scale). The trio in C (72): the
//        room's waltz tune on the celesta over the piano's waltz, then the violins; in A minor down in the cellos; the celesta again,
//        quietly. The scherzo again, shorter: the cat's tune answered phrase by phrase by the bike's (the same leap, D, B, D, G), then both
//        together; the strut with the horns echoing it; the kick again, bigger; the tune once more, and G with a sixth and a ninth, the
//        celesta climbing over it
//   IV   Lament: The Great Choral Synagogue. Adagio (60 a minute), in D in the freygish mode (D E♭ F♯ G A B♭ C). The cellos' and basses'
//        drone on D and A, the harp up the chord; the solo violin's tune (landmark-music.mjs), its answer, its close. Then the chestnut's
//        tune with its E lowered to E♭ (and its B and C♯ to B♭ and C): its first half on the clarinet, far off, as in the first movement's
//        development, its second half taken up by the violin, so that the two make one line. G minor, warmer, the harp running; a half
//        close on D. Then the tune an octave up, pressing, the violins with it, louder, the tempo pushing; and the fire (4 July 1941):
//        everyone, the harp silent, the strings trembling on E♭ and C's diminished seventh, the horns with x♭ twice as slow, the timpani;
//        cut off on D; silence. The close, low and soft, on the violin; x♭ once more, high and alone; the bare fifth, D and A, held. No
//        major chord: the rowan begins from it
//   V    Elegy: The Rowan. Three-four (66 a minute), in A minor, straight on from the lament: its D falls away, the A held; the rowan's
//        tune (yard-music.mjs) on the celesta, high, over held strings, its first note the E the lament had lowered; its second tune, in
//        C, on the violins, then the cellos, to E for a half close; the tune's middle on the celesta again, then single notes, a few at a
//        time, as the birds take the berries; the solo violin, silent till now, holding E; the tune's close on it, and A major, held:
//        the finale's dominant
//   VI   Finale: Our Chestnut. Variations through the year, in D major (72 a minute), straight on from the rowan's A: the violin's
//        F–E–D, x in minor, then its F rising to F♯; the piano finds x, and the chestnut's tune comes back whole, on the piano, as in its
//        film. Winter: B minor, the piano, then an octave up with the celesta for the snow. Spring: the cellos sing it, the violins take its
//        second half. Summer: the piano, the cellos singing under it. Night: the strings' D and G with their sevenths, the piano's high
//        notes like stars, the rowan's tune far off on the flute, in D, landing on x. Autumn: B minor on the cellos, the chestnuts
//        dropping, the basses plucked. Then everyone comes back to the tree:
//        the tune on the horns and the cellos, and over it, two bars each, the cat's tune, the bike's, the gardens', the room's, all in D;
//        then the synagogue's violin, its tune now in D major. The tune, everyone, the timpani; its height and its close twice as slow;
//        x three times, quieter; the last chord of D rolled up the piano, ringing
//   node symphony-music.mjs WORK --movement N   -> WORK/mvtN.json: { events: [{ i: part, t, d (s), m, v (velocity) }], total (s) }
import fs from 'fs';
import path from 'path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const argv = process.argv.slice(2), mi = argv.indexOf('--movement');
const WORK = argv.find((a, k) => !a.startsWith('--') && k !== mi + 1) || path.join(HERE, 'work', 'symphony');
const MOVEMENT = mi >= 0 ? Number(argv[mi + 1]) : 1;

// ---- dynamics, as velocities
const PP = 32, P = 46, MP = 60, MF = 74, F = 90, FF = 106;

// ---- chords by name: a root (C to B, ♯ or ♭), a quality, an optional bass after a slash
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim: [0, 3, 6], dim7: [0, 3, 6, 9], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10] };
const pcOf = (s) => { const r = /^([A-G])([#b]?)$/.exec(s); if (!r) throw new Error('no such note: ' + s); return (PC[r[1]] + (r[2] === '#' ? 1 : r[2] === 'b' ? 11 : 0)) % 12; };
function chord(name){ const [main, slash] = name.split('/'), r = /^([A-G][#b]?)(.*)$/.exec(main), q = QUAL[r[2]];
  if (!q) throw new Error('no such chord: ' + name); const root = pcOf(r[1]);
  return { root, bass: slash ? pcOf(slash) : root, pcs: q.map(x => (root + x) % 12) }; }
const inRange = (pcs, lo, hi) => { const out = []; for (let m = lo; m <= hi; m++) if (pcs.includes(m % 12)) out.push(m); return out; };
const lowest = (pc, lo) => lo + (((pc - lo) % 12) + 12) % 12;
const tr = (mel, k) => mel.map(([m, d]) => [m ? m + k : 0, d]);
const aug = (mel, x) => mel.map(([m, d]) => [m, d * x]);
// moved along a major scale's own notes (a sixth under is five steps down)
const diatonic = (tonic) => { const s = []; for (let m = 0; m < 128; m++) if ([0, 2, 4, 5, 7, 9, 11].includes(((m - tonic) % 12 + 12) % 12)) s.push(m); return (mel, steps) => mel.map(([m, d]) => [m ? s[s.indexOf(m) + steps] ?? m : 0, d]); };

// ---- a movement's score: its bars, its tempo (piecewise, [bar, a minute, a minute at the next change: a steady change between]), its notes
function score({ beats, tempo }){
  const segs = tempo.map(([bar, a, b]) => ({ p0: bar * beats, a, b: b ?? a }));
  const span = (s, x) => s.k ? 60 / s.k * Math.log((s.a + s.k * x) / s.a) : 60 * x / s.a;
  segs.forEach((s, j) => { const n = segs[j + 1]; s.k = n && s.b !== s.a ? (s.b - s.a) / (n.p0 - s.p0) : 0; s.t0 = j ? segs[j - 1].t0 + span(segs[j - 1], s.p0 - segs[j - 1].p0) : 0; });
  const time = (p) => { let s = segs[0]; for (const x of segs) if (x.p0 <= p) s = x; return s.t0 + span(s, p - s.p0); };
  const events = [], vel = v => Math.max(1, Math.min(127, Math.round(v)));
  const pos = (bar, beat = 0) => bar * beats + beat;
  const note = (i, p, m, v, d, leg = 0.96) => { const t = time(p); events.push({ i, t, d: Math.max(0.05, time(p + d * leg) - t), m, v: vel(v) }); };
  // a melody as [note, beats], 0 a rest; its velocity a number or a function of the beat it is on (from the melody's start) and the note
  const play = (i, mel, bar, { k = 0, v = MF, leg = 0.95, beat = 0 } = {}) => { let b = 0;
    for (const [m, d] of mel){ if (m) note(i, pos(bar, beat) + b, m + k, typeof v === 'function' ? v(b, m) : v, d, leg); b += d; } };
  // a harmony as [chord, beats]
  const harm = (seq, bar, fn, beat = 0) => { let b = 0; for (const [c, d] of seq){ fn(pos(bar, beat) + b, chord(c), d, b); b += d; } };
  // the movement's notes in time order, its length (to its last chord's end and the tail after it), and when each bar begins, for the film's
  // cuts (make_symphony.py --video)
  const finish = (end, tail) => { const total = time(end) + tail, bars = []; for (let b = 0; time(pos(b)) <= total; b++) bars.push(time(pos(b)));
    return { events: events.sort((a, b) => a.t - b.t), total, bars }; };
  return { beats, time, pos, note, play, harm, events, finish, at: (bar, beat) => time(pos(bar, beat)) };
}

// ---- the orchestra's ways of accompanying, over a score
function kit(S){
  const { note, harm } = S;
  const ramp = (v, b, len) => typeof v === 'function' ? v(b, len) : v;   // (a velocity, or a hairpin over the passage)
  return {
    // the strings holding each chord (the second violins and violas), the cellos and basses on its bass
    pad(seq, bar, v = P, { lo = 55, hi = 74, vc = true, cb = true } = {}){ const len = seq.reduce((a, [, d]) => a + d, 0);
      harm(seq, bar, (p, c, d, b) => { const vv = ramp(v, b, len); for (const m of inRange(c.pcs, lo, hi)) note('pad', p, m, vv, d, 0.99);
        if (vc) note('vc', p, lowest(c.bass, 43), vv + 6, d, 0.98); if (cb) note('cb', p, lowest(c.bass, 31), vv + 8, d, 0.98); }); },
    // the bike's groove: the bass plucked on 1 and 3 (the root, then its fifth), the piano's chord short off the beat on 2 and 4
    groove(seq, bar, v = MP, { piano = true } = {}){ const len = seq.reduce((a, [, d]) => a + d, 0);
      harm(seq, bar, (p, c, d, b) => { for (let q = 0; q < d; q++){ const pq = p + q, beat = Math.round(pq) % S.beats, vv = ramp(v, b + q, len);
        if (beat % 2 === 0) note('pizz', pq, beat === 0 ? lowest(c.bass, 38) : lowest(c.root, 38) + 7, vv + 6, 0.8);
        else if (piano) for (const m of inRange(c.pcs, 57, 69)) note('piano', pq, m, vv - 12, 0.3, 1); } }); },
    // the harp up and down each chord in quavers
    arp(seq, bar, v = MP, lo = 50){ const len = seq.reduce((a, [, d]) => a + d, 0);
      harm(seq, bar, (p, c, d, b) => { const t = inRange(c.pcs, lo, lo + 26), up = [...t, ...t.slice(1, -1).reverse()];
        for (let q = 0; q < d * 2; q++) note('harp', p + q / 2, up[q % up.length], ramp(v, b + q / 2, len) * (q % 2 ? 0.8 : 1), 1.5, 1); }); },
    // the chestnut's left hand on the piano: the bass, then the chord's notes up and back in quavers, held under the pedal
    lh(seq, bar, v = P){ harm(seq, bar, (p, c, d) => { const b = lowest(c.bass, 38), t = inRange(c.pcs, b + 7, b + 26).slice(0, 4), up = [t[0], t[1], t[2], t[3], t[2], t[1]];
      note('piano', p, b, v + 6, d, 1); for (let q = 1; q < d * 2; q++) note('piano', p + q / 2, up[(q - 1) % 6], v * (q % 2 ? 0.8 : 0.95), d - q / 2, 1); }); },
    // the horns holding each chord's two top notes in their middle
    horns(seq, bar, v = MP, { lo = 55, hi = 67, beat = 0 } = {}){ const len = seq.reduce((a, [, d]) => a + d, 0);
      harm(seq, bar, (p, c, d, b) => { for (const m of inRange(c.pcs, lo, hi).slice(-2)) note('horn', p, m, ramp(v, b, len), d, 0.95); }, beat); },
    // the strings running in quavers up each chord (part, range from lo up two octaves)
    run(part, seq, bar, v = MF, lo = 62){ const len = seq.reduce((a, [, d]) => a + d, 0);
      harm(seq, bar, (p, c, d, b) => { const t = inRange(c.pcs, lo, lo + 24), up = [...t, ...t.slice(1, -1).reverse()];
        for (let q = 0; q < d * 2; q++) note(part, p + q / 2, up[q % up.length], ramp(v, b + q / 2, len) * (q % 2 ? 0.85 : 1), 0.5, 0.9); }); },
    timp(p, m, v){ note('timp', p, m, v, 1, 1); },
    // a timpani roll: semiquavers, swelling (or dying) from one velocity to another
    roll(p, beats, m, v0, v1){ const n = Math.round(beats * 4); for (let q = 0; q < n; q++) note('timp', p + q / 4, m, v0 + (v1 - v0) * q / Math.max(1, n - 1), 0.3, 1); },
  };
}
// a hairpin: from one velocity to another over the passage
const hair = (a, b) => (x, len) => a + (b - a) * x / len;

// ---- the themes
// the chestnut (yard-music.mjs): eight bars in D major, falling 3, 2, 1 (x), answered, rising to its height in the sixth bar and home
const X = [[78, 2], [76, 1], [74, 1]];
const CT = [...X, [76, 1.5], [78, 0.5], [79, 1], [78, 0.5], [76, 0.5], [78, 1.5], [76, 0.5], [74, 1], [71, 1], [69, 1], [73, 1], [76, 2],
  ...X, [83, 1.5], [81, 0.5], [79, 1], [81, 1], [76, 1], [74, 1], [73, 1], [76, 1], [74, 4]];
const CT2 = CT.slice(15);   // (its second half, from the fifth bar)
const CH = [['D', 4], ['Em7', 2], ['A7', 2], ['Bm', 2], ['G', 2], ['A', 4], ['D', 4], ['G', 3], ['D/F#', 1], ['Em7', 2], ['A7', 2], ['D', 4]];
// and in B minor, its first six bars as the film has them, and a close of its own
const MT = [[74, 2], [73, 1], [71, 1], [73, 1.5], [74, 0.5], [76, 1], [74, 0.5], [73, 0.5], [74, 1.5], [73, 0.5], [71, 1], [67, 1], [66, 1], [70, 1], [73, 2],
  [74, 2], [73, 1], [71, 1], [79, 1.5], [78, 0.5], [76, 1], [73, 1], [74, 1], [71, 1], [70, 1], [73, 1], [71, 4]];
const MH = [['Bm', 4], ['F#7', 4], ['Bm', 2], ['G', 2], ['F#', 4], ['Bm', 4], ['Em', 2], ['F#7', 2], ['Bm', 2], ['F#7', 2], ['Bm', 4]];
// the cellos' two parts under it in the film: under its first half (summer), under its second (spring)
const CELLO1 = [[57, 2], [59, 1], [57, 1], [62, 2], [61, 2], [59, 4], [57, 2], [61, 2]], CELLO2 = [[0, 1], [57, 2], [59, 1], [62, 2], [59, 2], [59, 2], [57, 2], [54, 4]];
// the bike (bike-music.mjs): eight bars in G, its harmony, the cellos under it, its bridge in E minor
const BT = [[74, 1], [71, 0.5], [74, 0.5], [79, 1.5], [78, 0.5], [76, 0.5], [74, 0.5], [72, 0.5], [71, 0.5], [69, 2], [72, 1], [69, 0.5], [72, 0.5], [78, 1.5], [76, 0.5],
  [74, 0.5], [72, 0.5], [71, 0.5], [69, 0.5], [67, 2], [74, 1], [71, 0.5], [74, 0.5], [79, 1.5], [78, 0.5], [76, 0.5], [74, 0.5], [72, 0.5], [76, 0.5], [81, 1.5], [79, 0.5],
  [78, 1], [74, 0.5], [76, 0.5], [78, 0.5], [79, 0.5], [81, 0.5], [78, 0.5], [79, 1], [74, 0.5], [71, 0.5], [67, 2]];
const BT2 = BT.slice(20);   // (from its fifth bar)
const BH = (k) => [['G', 4], ['C', 2], ['D7', 2], ['D7', 4], ['D7', 2], ['G', 2], ['G', 4], ['C', 2], ['Am', 2], ['D7', 4], ['G', 4]].map(([c, d]) => [trChord(c, k), d]);
const BCELLO = [[55, 4], [52, 2], [54, 2], [54, 4], [57, 2], [55, 2], [59, 4], [57, 2], [60, 2], [57, 4], [55, 4]];
const BB = [[71, 1], [76, 1], [79, 1], [78, 0.5], [76, 0.5], [72, 1], [69, 1], [72, 1], [76, 1], [74, 1], [71, 1], [67, 1], [69, 0.5], [71, 0.5], [72, 1.5], [71, 0.5], [69, 2]];
const BBH = (k) => [['Em', 4], ['Am', 4], ['G', 4], ['C', 2], ['D', 2]].map(([c, d]) => [trChord(c, k), d]);
// a chord's name moved by k semitones (spelt with sharps, but for B♭ and E♭)
function trChord(name, k){ const N = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
  return name.split('/').map(s => { const r = /^([A-G][#b]?)(.*)$/.exec(s); return N[(pcOf(r[1]) + k + 120) % 12] + r[2]; }).join('/'); }
const inG = diatonic(7);

// ======================================== I. THE YARD ========================================
function movement1(){
  const S = score({ beats: 4, tempo: [[0, 72], [7, 72, 120], [8, 120], [128, 120, 80], [131, 80]] }), K = kit(S), { play, note, pos } = S;

  // INTRODUCTION (0–7), Andante. B minor: the piano's left hand alone for a bar, the strings far off; the tune on the piano, simply
  K.lh([['Bm', 4]], 0, P - 6); K.pad([['Bm', 4], ...MH.slice(0, 5)], 0, PP, { cb: false });
  play('piano', MT.slice(0, 15), 1, { v: MP - 4, leg: 1 }); K.lh(MH.slice(0, 5), 1, P - 8);
  // a horn answers with its second half, the piano under it, to A's seventh
  play('horn', MT.slice(15, 22), 5, { k: -12, v: P + 4 }); K.lh([['Bm', 4], ['Em', 2], ['A7', 2]], 5, P - 8); K.pad([['Bm', 4], ['Em', 2], ['A7', 2]], 5, PP + 4);
  // the dominant held, a timpani roll on A swelling, the violins up the scale as the tempo quickens into the Allegro
  K.pad([['A7', 4]], 7, hair(P, MF)); K.roll(pos(7), 4, 45, PP, F);
  play('vln1', [[69, 0.5], [71, 0.5], [73, 0.5], [74, 0.5], [76, 0.5], [78, 0.5], [79, 0.5], [81, 0.5]], 7, { v: (b) => P + b * 8 });
  K.horns([['A7', 4]], 7, hair(P, MF));

  // EXPOSITION. The bike's groove alone (8–11), the horns holding D and A over it, the flute's call
  K.groove([['D', 4], ['D', 4], ['A7', 4], ['A7', 4]], 8, MP); note('horn', pos(8), 62, P, 8); note('horn', pos(8), 69, P, 8);
  play('flute', [[0, 2], [81, 1], [78, 0.5], [81, 0.5], [86, 2]], 10, { v: MP });
  // the first subject (12–19): the chestnut's tune on the violins, the cellos under it, the flute over its second half
  play('vln1', CT, 12, { v: MF }); play('vc', CELLO1, 12, { v: MP }); play('vc', CELLO2, 16, { v: MP });
  play('flute', CT2, 16, { k: 12, v: MP }); K.groove(CH, 12, MP); K.pad(CH, 12, P, { vc: false });
  // the whole orchestra (20–27): the tune on the violins, the flute and the oboe, the clarinet a third under; the horns, the timpani
  play('vln1', CT, 20, { v: F }); play('flute', CT, 20, { k: 12, v: MF }); play('oboe', CT, 20, { v: MF });
  play('clar', diatonic(2)(CT, -2), 20, { v: MP + 4 }); play('vln2', [...tr(CELLO1, 12), ...tr(CELLO2, 12)], 20, { v: MF });
  K.groove(CH, 20, MF, { piano: false }); K.pad(CH, 20, MP); K.horns(CH, 20, MF);
  for (const [b, m] of [[20, 50], [21, 45], [22, 50], [23, 45], [24, 50], [26, 45], [27, 50]]) K.timp(pos(b), m, MF);
  // the transition (28–35): x down the chords (D, B minor, G, E's seventh), then E's seventh held, the strings running, the horns
  // calling x in A
  const TRH = [['D', 4], ['Bm', 4], ['G', 4], ['E7', 4]];
  play('vln1', [...X, [74, 2], [73, 1], [71, 1], [83, 2], [81, 1], [79, 1], [80, 2], [78, 1], [76, 1]], 28, { v: F }); play('oboe', [...X, [74, 2], [73, 1], [71, 1], [83, 2], [81, 1], [79, 1], [80, 2], [78, 1], [76, 1]], 28, { k: -12, v: MF });
  K.pad(TRH, 28, MF); K.groove(TRH, 28, MF, { piano: false }); K.horns(TRH, 28, MP);
  K.run('vln1', [['E7', 16]], 32, hair(F, MP), 64); K.run('vln2', [['E7', 16]], 32, hair(MF, P), 56); K.pad([['E7', 16]], 32, hair(MF, P));
  play('horn', [[0, 4], [73, 2], [71, 1], [69, 1], [0, 4], [73, 2], [71, 1], [69, 1]], 32, { k: -12, v: (b) => MF - b });
  K.roll(pos(32), 2, 40, MF, MP); K.timp(pos(34), 40, MP); K.timp(pos(35, 2), 45, P);
  // the second subject (36–43): the bike's tune in A on the flute, the clarinet answering its second half a sixth under; the groove light,
  // the harp
  const SH = BH(2);
  play('flute', BT, 36, { k: 2, v: MF }); play('clar', tr(inG(BT2, -5), 2), 40, { v: MP }); K.groove(SH, 36, P + 6); K.pad(SH, 36, PP + 6, { vc: false }); K.arp(SH, 36, P);
  // the violins have it (44–51), the flute an octave over them, the glockenspiel catching its first notes, the cellos under it
  play('vln1', BT, 44, { k: 2, v: F - 4 }); play('flute', BT, 44, { k: 14, v: MP + 4 }); play('vc', BCELLO, 44, { k: -10, v: MF });
  play('glock', [...BT.slice(0, 10), [0, 8], ...BT.slice(20, 30)], 44, { k: 14, v: MP, leg: 0.5 });
  K.groove(SH, 44, MF); K.pad(SH, 44, P, { vc: false }); K.horns(SH, 44, MP);
  // the closing (52–59): the bike's bridge in F♯ minor on the clarinet over the harp; then x in A, down the orchestra, to A
  play('clar', BB, 52, { k: -10, v: MF }); K.arp(BBH(2), 52, MP - 4); K.pad(BBH(2), 52, P); note('pizz', pos(52), 42, MP, 1); note('pizz', pos(53), 47, MP, 1); note('pizz', pos(54), 45, MP, 1); note('pizz', pos(55), 38, MP, 1); note('pizz', pos(55, 2), 40, MP, 1);
  const XA = [[73, 2], [71, 1], [69, 1]], CLH = [['A', 4], ['F#m', 4], ['D', 2], ['E7', 2], ['A', 4]];
  play('vln1', XA, 56, { k: 12, v: F }); play('oboe', XA, 57, { v: MF }); play('horn', XA, 58, { k: -12, v: MF }); play('vc', XA, 59, { k: -24, v: MF });
  K.pad(CLH, 56, hair(MF, MP)); K.groove(CLH, 56, MF);
  // the codetta (60–63): the cadence twice, the timpani; then A held, the bass plucked alone
  const CDH = [['E7', 2], ['A', 2], ['E7', 2], ['A', 2]];
  play('vln1', [[80, 2], [81, 2], [80, 2], [81, 2]], 60, { v: F }); play('flute', [[83, 2], [85, 2], [83, 2], [88, 2]], 60, { v: MF }); K.pad(CDH, 60, MF); K.horns(CDH, 60, MF);
  for (const [b, bt, m] of [[60, 0, 40], [60, 2, 45], [61, 0, 40], [61, 2, 45]]) K.timp(pos(b, bt), m, F);
  K.pad([['A', 8]], 62, hair(P, PP)); for (const b of [0, 2, 4, 6]) note('pizz', pos(62, b), b % 4 ? 52 : 45, P, 0.8);

  // DEVELOPMENT. The chestnut's tune in B minor on the cellos (64–71), the groove's bass plucked under it, the bike's head on the flute
  play('vc', MT, 64, { k: -12, v: MF }); K.groove(MH, 64, P, { piano: false }); K.pad(MH, 64, PP + 6, { vc: false, lo: 62, hi: 78 });
  const BHEAD = [[78, 1], [74, 0.5], [78, 0.5], [83, 1.5], [81, 0.5]];
  for (const b of [65, 67]) play('flute', BHEAD, b, { v: MP }); play('oboe', [[78, 1], [74, 0.5], [78, 0.5], [83, 1.5], [82, 0.5]], 69, { v: MP });
  // its first two bars through G, E minor, C and A minor (72–79), each key on new instruments, the strings running, louder
  const HEAD = CT.slice(0, 8), HEADm = MT.slice(0, 8);
  play('vc', HEAD, 72, { k: -19, v: MF }); play('bsn', HEAD, 72, { k: -19, v: MF }); K.run('vln2', [['G', 4], ['Am7', 2], ['D7', 2]], 72, MP, 55);
  play('vla', HEADm, 74, { k: -19, v: MF + 4 }); play('clar', HEADm, 74, { k: -7, v: MF }); K.run('vln2', [['Em', 4], ['B7', 4]], 74, MP + 4, 59);
  play('vln2', HEAD, 76, { k: -2, v: F - 4 }); play('oboe', HEAD, 76, { k: -2, v: MF + 4 }); K.run('vla', [['C', 4], ['Dm7', 2], ['G7', 2]], 76, MF, 52);
  play('vln1', HEADm, 78, { k: -2, v: F }); play('flute', HEADm, 78, { k: 10, v: F - 6 }); K.run('vln2', [['Am', 4], ['E7', 4]], 78, MF + 4, 57);
  const FGH = [['G', 4], ['Am7', 2], ['D7', 2], ['Em', 4], ['B7', 4], ['C', 4], ['Dm7', 2], ['G7', 2], ['Am', 4], ['E7', 4]];
  K.pad(FGH, 72, hair(P, MF), { vc: false }); K.horns(FGH, 72, hair(P, MF));
  for (const [b, m] of [[72, 43], [74, 40], [75, 47], [76, 48], [78, 45], [79, 40]]) K.timp(pos(b), m, MF);
  // the bike's bridge in E minor (80–83): the oboe, the clarinet a third under, the groove back; to D's seventh
  play('oboe', BB, 80, { v: F - 4 }); play('clar', inG(BB, -2), 80, { k: -12, v: MF }); K.groove(BBH(0), 80, MF); K.pad(BBH(0), 80, MP, { vc: false }); K.horns(BBH(0), 80, MP);
  // the edge of the five blocks (84–85): everyone on D's seventh, short, as he brakes; the strings holding it, dying away; the bell
  for (const m of [50, 57, 60, 66, 72, 78]) note('piano', pos(84), m, F, 1.5, 1);
  note('pizz', pos(84), 38, F, 1); K.timp(pos(84), 50, F); K.horns([['D7', 1]], 84, F);
  for (const m of [60, 66, 72]) note('pad', pos(84), m, MF, 6); note('cb', pos(84), 38, MF, 6); note('flute', pos(84), 78, MP, 3);
  [[85, 1, 90], [85, 1.5, 86], [85, 2, 90]].forEach(([b, bt, m]) => note('glock', pos(b, bt), m, MP, 1, 1));
  // far off, the synagogue (86–87): x with its E lowered, on the clarinet over D (G minor's dominant), then G minor
  play('clar', [[78, 2], [75, 1], [74, 1]], 86, { k: -12, v: P }); K.pad([['D', 4], ['Gm', 4]], 86, PP); play('horn', [[67, 2], [70, 1], [69, 1]], 87, { k: -12, v: PP + 4 });
  // the way back (88–95): A in the basses and the timpani, the horns over it, the strings climbing, louder, to the dominant
  const RTH = [['Dm/A', 8], ['A7', 8], ['Em7/A', 8], ['A7', 8]];
  play('horn', [[77, 4], [76, 2], [74, 2], [76, 4], [73, 2], [69, 2], [79, 4], [78, 2], [76, 2], [76, 4], [79, 4]], 88, { k: -12, v: (b) => P + b * 1.6 });
  K.pad(RTH, 88, hair(P, F)); K.roll(pos(88), 8, 45, PP + 4, MP); K.roll(pos(92), 8, 45, MP, FF);
  K.run('vln2', RTH, 88, hair(P, F), 57); play('vln1', [[0, 28], [69, 0.5], [71, 0.5], [73, 0.5], [74, 0.5], [76, 0.5], [78, 0.5], [79, 0.5], [81, 0.5]], 88, { v: (b) => F + (b - 28) * 2 });

  // RECAPITULATION. The chestnut's tune, everyone (96–103): violins, flute, oboe, the second violins on the cellos' part; the timpani
  play('vln1', CT, 96, { v: FF - 6 }); play('flute', CT, 96, { k: 12, v: F - 6 }); play('oboe', CT, 96, { v: F - 6 }); play('clar', diatonic(2)(CT, -2), 96, { v: MF });
  play('vln2', [...tr(CELLO1, 12), ...tr(CELLO2, 12)], 96, { v: F - 6 }); play('bsn', [...CELLO1, ...CELLO2], 96, { k: -12, v: MF });
  K.groove(CH, 96, F - 6, { piano: false }); K.pad(CH, 96, MF); K.horns(CH, 96, F - 6);
  for (const [b, m] of [[96, 50], [97, 45], [98, 50], [99, 45], [100, 50], [101, 43], [102, 45], [103, 50]]) K.timp(pos(b), m, F - 6);
  // the bike's tune in D (104–111): the violins and the flute, the clarinet answering, the glockenspiel; the groove
  const SHD = BH(7);
  play('vln1', BT, 104, { k: -5, v: F - 6 }); play('flute', BT, 104, { k: 7, v: MF }); play('clar', tr(inG(BT2, -5), -5), 108, { v: MP + 4 });
  play('glock', [...BT.slice(0, 10), [0, 8], ...BT.slice(20, 30)], 104, { k: 7, v: MP, leg: 0.5 }); play('vc', BCELLO, 104, { k: -5, v: MF });
  K.groove(SHD, 104, MF); K.pad(SHD, 104, P + 6, { vc: false }); K.arp(SHD, 104, P + 4);
  // its bridge in B minor (112–115) on the oboe and the clarinet over the harp; x down the orchestra in D (116–119)
  play('oboe', BB, 112, { k: -5, v: MF }); play('clar', inG(BB, -2), 112, { k: -17, v: MP + 4 }); K.arp(BBH(7), 112, MP); K.pad(BBH(7), 112, P);
  const XCH = [['D', 4], ['Bm', 4], ['G', 2], ['A7', 2], ['D', 4]];
  play('vln1', X, 116, { k: 12, v: F }); play('oboe', X, 117, { v: MF + 4 }); play('horn', X, 118, { k: -12, v: MF + 4 }); play('vc', X, 119, { k: -24, v: F - 4 });
  K.pad(XCH, 116, MF); K.groove(XCH, 116, MF);

  // CODA (120–127). The tune's second half twice as slow on the horns and the cellos, the violins running, louder; the timpani
  const CDA = [['D', 8], ['G', 6], ['D/F#', 2], ['Em7', 4], ['A7', 4], ['D', 8]];
  play('horn', aug(CT2, 2), 120, { k: -12, v: (b) => MF + b / 2 }); play('vc', aug(CT2, 2), 120, { k: -24, v: (b) => MF + b / 2 }); play('bsn', aug(CT2, 2), 120, { k: -24, v: MF });
  K.run('vln1', CDA, 120, hair(MF, FF), 66); K.run('vln2', CDA, 120, hair(MP, F), 57); K.pad(CDA, 120, hair(MP, F), { vc: false });
  play('flute', [[86, 8], [83, 6], [86, 2], [88, 4], [85, 4], [86, 8]], 120, { v: MF }); play('oboe', [[78, 8], [79, 8], [79, 4], [76, 4], [78, 8]], 120, { v: MF });
  for (const [b, m] of [[120, 50], [122, 43], [124, 45], [125, 45]]) K.timp(pos(b), m, F); K.roll(pos(126), 8, 50, MF, FF);
  // x three times, quietly, slowing: the piano high, the clarinet, the cellos; the last chord of D, everyone, the harp up through it
  K.pad([['D', 12]], 128, PP + 4, { vc: false }); note('cb', pos(128), 38, P, 12);
  play('piano', X, 128, { k: 12, v: MP, leg: 1 }); play('clar', X, 129, { k: -12, v: P + 4 }); play('vc', X, 130, { k: -24, v: P + 4 });
  const fin = pos(131), long = 6;
  for (const [i, ms, v] of [['vln1', [74, 78, 86], F], ['vln2', [66, 69, 74], F], ['vla', [57, 62], F], ['vc', [50, 38], F], ['cb', [26, 38], F], ['flute', [86], F], ['oboe', [78], F], ['clar', [69], F], ['bsn', [50], F], ['horn', [62, 66, 69], F]])
    for (const m of ms) note(i, fin, m, v, long, 1);
  [38, 45, 50, 54, 57, 62, 66, 69, 74, 78].forEach((m, q) => note('harp', fin + q / 8, m, MF, long, 1)); note('piano', fin, 38, F, long, 1); note('piano', fin, 50, F, long, 1);
  K.roll(fin, 3, 50, FF, MP); K.timp(fin + 3, 50, MF);
  return S.finish(fin + long, 2.5);
}

// ======================================== II. THE OLD LADIES' GARDENS ========================================
function movement2(){
  // counted in quavers, six to the bar
  const S = score({ beats: 6, tempo: [[0, 138], [56, 138, 104], [59, 104]] }), K = kit(S), { play, note, pos, harm } = S;
  // under the tune: the strings holding each chord, the bass on its root; the harp up and down it in the siciliana's quavers; the basses
  // plucked on each dotted crotchet (or not)
  const under = (seq, bar, v = P, { harp = 1, pz = 0, vc = true } = {}) => { K.pad(seq, bar, v, { lo: 53, hi: 70, vc }); const len = seq.reduce((a, [, d]) => a + d, 0);
    harm(seq, bar, (p, c, d, b) => { const r = lowest(c.bass, 46), t = inRange(c.pcs, r + 3, r + 22), up = [r, t[0], t[1], t[2], t[3], t[4]], vv = typeof v === 'function' ? v(b, len) : v;
      if (harp) for (let q = 0; q < d; q++) note('harp', p + q, up[q % 6], (vv + 10) * harp * (q % 3 ? 0.75 : 1), 3, 1);
      if (pz) for (let q = 0; q < d; q += 3) note('pizz', p + q, lowest(c.bass, 34) + (q ? 12 : 0), (vv + 14) * pz, 1.5); }); };
  // the gardens' tune (yard-music.mjs), eight bars in quavers, moved up from F to B♭; its chords
  const GT = tr([[69, 1.5], [70, 0.5], [72, 1], [77, 2], [76, 1], [74, 1.5], [72, 0.5], [70, 1], [69, 2], [67, 1], [69, 1.5], [70, 0.5], [72, 1], [74, 1], [72, 1], [70, 1],
    [69, 1.5], [67, 0.5], [65, 1], [67, 3], [69, 1.5], [70, 0.5], [72, 1], [77, 2], [81, 1], [79, 1.5], [77, 0.5], [76, 1], [74, 2], [72, 1],
    [70, 1.5], [74, 0.5], [72, 1], [69, 1], [67, 1], [64, 1], [65, 6]], 5);
  const GT1 = GT.slice(0, 20);   // (its first four bars)
  const GH = [['Bb', 6], ['Eb', 3], ['F7', 3], ['Bb', 3], ['Cm', 3], ['Bb', 3], ['F7', 3], ['Bb', 6], ['Cm7', 3], ['F7', 3], ['Eb', 3], ['F7', 3], ['Bb', 6]];
  const GH1 = GH.slice(0, 7), inBb = diatonic(10), inEb = diatonic(3);

  // MARCH (0–3). The low strings' B♭, the harp rising up a B♭ chord and an E♭ one, the flute's call over it; F's seventh
  note('cb', pos(0), 34, P, 18); note('vc', pos(0), 46, P - 4, 18); note('pad', pos(0), 53, PP + 6, 18);
  [46, 50, 53, 58, 62, 65].forEach((m, q) => note('harp', pos(0) + q * 1.5, m, MP, 4, 1)); [51, 55, 58, 63, 67, 70].forEach((m, q) => note('harp', pos(1) + q * 1.5, m, MP - 4, 4, 1));
  play('flute', tr([[0, 3], [72, 1.5], [74, 0.5], [77, 1], [76, 3], [72, 3]], 5), 1, { v: MP });
  under([['Bb', 6], ['F7', 6]], 2, PP + 6, { harp: 0.8 }); play('flute', tr([[77, 3], [76, 1.5], [74, 1.5], [72, 6]], 5), 2, { v: P + 4 });
  // the tune on the oboe (4–11), the harp and the strings under it
  play('oboe', GT, 4, { v: MF }); under(GH, 4, P, { pz: 0.6 });
  // the violins have it (12–19), the flute high over its second half, the clarinet's counter-tune, the basses plucked
  play('vln1', GT, 12, { v: MF + 4 }); play('vln2', inBb(GT, -2), 12, { v: MP });
  play('flute', tr([[81, 6], [79, 3], [76, 3], [74, 3], [76, 3], [77, 6]], 5), 16, { v: MP });
  play('clar', [[70, 3], [74, 3], [75, 3], [72, 3], [70, 3], [72, 3], [70, 6], [0, 6], [74, 3], [77, 3], [75, 3], [72, 3], [70, 6]], 12, { k: -12, v: MP });
  under(GH, 12, MP - 4, { pz: 1, vc: false }); K.horns(GH, 12, P);
  // a little march for the first of September (20–21): the oboe and the flute in staccato quavers, plucked under them, to D's seventh;
  // then G minor, and B♭'s seventh for E♭ (22–23), the horn calling
  const MARCH = tr([[72, 1], [76, 1], [79, 1], [77, 1], [76, 1], [74, 1], [72, 1], [77, 1], [81, 1], [79, 1], [76, 1], [73, 1]], 5);
  play('oboe', MARCH, 20, { v: MF, leg: 0.5 }); play('flute', MARCH, 20, { k: 12, v: MP, leg: 0.45 });
  harm([['F', 3], ['C7', 3], ['Bb', 3], ['D7', 3]], 20, (p, c, d) => { for (let q = 0; q < d; q += 1.5) note('pizz', p + q, q % 3 ? inRange(c.pcs, 55, 66)[0] : lowest(c.bass, 38), MF, 1);
    for (const m of inRange(c.pcs, 55, 67)) note('pad', p, m, P, d); });
  under([['Gm', 6], ['Bb7', 6]], 22, P, { harp: 0.7 }); play('horn', [[62, 3], [67, 1.5], [70, 1.5], [70, 3], [68, 3]], 22, { v: MP }); play('clar', [[74, 6], [72, 3], [70, 3]], 22, { v: P + 4 });

  // THE ROOM (24–39). Its waltz tune in E♭ on the clarinet, a waltz's crotchets now the siciliana's (two quavers a beat), the harp under it
  const RA = tr([[69, 2], [72, 1], [77, 2], [76, 1], [74, 1], [72, 1], [69, 1], [72, 3], [70, 2], [74, 1], [79, 2], [77, 1], [76, 1.5], [74, 0.5], [72, 1], [72, 2], [0, 1]], -2);
  const RB = tr([[69, 2], [72, 1], [77, 2], [76, 1], [74, 1], [72, 1], [70, 1], [69, 3], [67, 2], [70, 1], [76, 2], [74, 1], [72, 1], [70, 1], [67, 1], [65, 3]], -2);
  const RAH = ['Eb', 'Cm', 'Abmaj7', 'Eb', 'Fm', 'Bb7', 'Gm', 'Bb'].map(c => [c, 6]), RBH = ['Eb', 'Cm', 'Fm7', 'Eb', 'Bb7', 'Bb7', 'Bb7', 'Eb'].map(c => [c, 6]);
  play('clar', aug(RA, 2), 24, { v: MF }); under(RAH, 24, P - 4, { pz: 0.5 });
  play('vc', [[0, 6], [60, 6], [63, 6], [63, 6], [65, 6], [62, 6], [62, 6], [58, 6]], 24, { v: P });
  // then the oboe, the clarinet a third under it, the horn holding
  play('oboe', aug(RB, 2), 32, { v: MF }); play('clar', aug(inEb(RB, -2), 2), 32, { v: MP }); under(RBH, 32, P, { pz: 0.7 }); K.horns(RBH, 32, P - 4);
  // the way back (40–43): C minor, F's seventh, E♭, F's seventh held; the clarinet falling, the flute's call above it
  const BKH = [['Cm', 6], ['F7', 6], ['Eb', 6], ['F7sus4', 3], ['F7', 3]];
  play('clar', [[75, 3], [74, 2], [72, 1], [72, 3], [69, 2], [70, 1], [70, 3], [67, 2], [70, 1], [72, 3], [69, 3]], 40, { k: -12, v: MP });
  play('flute', tr([[0, 3], [72, 1.5], [74, 0.5], [77, 1], [76, 3], [72, 3], [0, 12]], 5), 41, { v: P + 6 }); under(BKH, 40, hair(P - 4, MP), { harp: 0.6 });

  // THE GARDENS AGAIN (44–51). Everyone: the violins, the oboe, the flute an octave over them, the second violins a third under, the
  // clarinet's counter-tune, the horns
  play('vln1', GT, 44, { v: F - 6 }); play('oboe', GT, 44, { v: MF + 4 }); play('flute', GT, 44, { k: 12, v: MF }); play('vln2', inBb(GT, -2), 44, { v: MF });
  play('clar', [[70, 3], [74, 3], [75, 3], [72, 3], [70, 3], [72, 3], [70, 6], [0, 6], [74, 3], [77, 3], [75, 3], [72, 3], [70, 6]], 44, { k: -12, v: MF });
  play('bsn', [[46, 6], [51, 3], [53, 3], [46, 3], [48, 3], [46, 3], [41, 3], [46, 6], [48, 3], [41, 3], [51, 3], [53, 3], [46, 6]], 44, { v: MP });
  under(GH, 44, MP, { pz: 1, vc: false }); K.horns(GH, 44, MF - 4);

  // CODA (52–55). The oboe softly with the tune's first four bars; under it the cellos with the chestnut's, in six-eight and in B♭
  play('oboe', GT1, 52, { v: MP - 4 }); play('vc', aug(CT.slice(0, 15), 1.5), 52, { k: -16, v: MP + 4 }); under(GH1, 52, PP + 8, { harp: 0.7, vc: false });
  // x in B♭, three times, slowing (56–58): the flute, the clarinet, the cellos; the last chord of B♭, the harp up through it (59)
  const XB = [[74, 3], [72, 1.5], [70, 1.5]];
  play('flute', XB, 56, { k: 12, v: MP }); play('clar', XB, 57, { v: P + 6 }); play('vc', XB, 58, { k: -12, v: P + 6 }); under([['Bb', 6], ['Gm', 6], ['Eb', 3], ['F7', 3]], 56, PP + 6, { harp: 0.5 });
  const fin = pos(59), long = 9;
  for (const [i, ms, v] of [['vln1', [74, 77], P], ['vln2', [65, 70], P], ['vc', [46], P], ['cb', [34], P], ['flute', [82], P], ['oboe', [74], PP + 8], ['clar', [65], PP + 8], ['horn', [58, 62], PP + 6], ['pad', [53, 58, 62], P]])
    for (const m of ms) note(i, fin, m, v, long, 1);
  [34, 41, 46, 50, 53, 58, 62, 65, 70, 74, 77, 82].forEach((m, q) => note('harp', fin + q * 0.35, m, MP, long, 1));
  return S.finish(fin + long, 3);
}

// ======================================== III. SCHERZO: THE CAT; TRIO: MY ROOM ========================================
function movement3(){
  const S = score({ beats: 3, tempo: [[0, 90], [30, 90, 72], [32, 72], [62, 72, 90], [64, 90], [93, 90, 66], [95, 66]] }), K = kit(S), { play, note, pos, harm } = S;
  const bars = (cs) => cs.map(c => [c, 3]);
  // the cat's waltz: the bass plucked on one, the chord on two and three
  const catWaltz = (cs, bar, v = MP) => harm(bars(cs), bar, (p, c) => { note('pizz', p, lowest(c.bass, 38), v + 8, 1);
    for (const b of [1, 2]) for (const m of inRange(c.pcs, 55, 66)) note('pizz', p + b, m, v - 14, 0.6); });
  // the room's waltz on the piano: the bass on one, the chord on two and three
  const pianoWaltz = (cs, bar, v = P) => harm(bars(cs), bar, (p, c) => { note('piano', p, lowest(c.bass, 36), v + 6, 0.95);
    for (const b of [1, 2]) for (const m of inRange(c.pcs, 55, 67)) note('piano', p + b, m, v - (b === 1 ? 10 : 14), 0.55); });
  const harpUp = (cs, bar, v = MP) => harm(bars(cs), bar, (p, c) => { const t = inRange(c.pcs, lowest(c.bass, 50), lowest(c.bass, 50) + 26); t.slice(0, 6).forEach((m, k) => note('harp', p + k / 2, m, v, 2, 1)); });
  const block = (p, v, hi = true) => note('drums', p, hi ? 76 : 77, v, 0.2, 1);
  // the cat's tune (cat-music.mjs), eight bars in G; its second half (from the fifth bar); in E minor; the bassoon's strut; the scamper
  const A14 = [[74, 1], [71, 0.5], [72, 0.5], [74, 1], [79, 2], [78, 1], [76, 1], [72, 1], [69, 1], [74, 3]];
  const A57 = [[74, 1], [71, 0.5], [72, 0.5], [74, 1], [81, 1.5], [79, 0.5], [78, 1], [76, 0.5], [78, 0.5], [79, 1], [71, 1]], A8 = [[79, 2], [0, 1]];
  const CAT = [...A14, ...A57, ...A8], CATH = ['G', 'Em', 'Am', 'D7', 'G', 'D', 'C', 'G'];
  const CATm = [[71, 1], [76, 1], [79, 1], [78, 2], [76, 1], [74, 1], [72, 1], [69, 1], [71, 2.5], [69, 0.5], [67, 1], [66, 1], [64, 1]];
  const STRUT = [[55, 0.5], [59, 0.5], [62, 1], [67, 1], [66, 0.5], [64, 0.5], [62, 1], [59, 1]];
  const SCAMPER = [79, 77, 76, 74, 72, 71, 69, 67, 65, 64, 62, 60, 59, 57, 55];
  const kick = (bar, big) => { const t = pos(bar, 0.45); K.timp(t, 43, big ? FF : F); for (const m of [43, 50]) note('pizz', t, m, F, 1); note('cb', t, 31, F, 0.6); block(t, MF, false);
    if (big) for (const m of [55, 62, 67]) note('vln2', t, m, F, 0.5);
    SCAMPER.forEach((m, i) => { note('clar', pos(bar, 1.6) + i * 0.1, m, MF + 4, 0.12, 1); if (big) note('flute', pos(bar, 1.6) + i * 0.1, m + 12, MF - 4, 0.12, 1); });
    [[67, 0], [62, 0.5], [67, 1], [62, 1.5], [67, 2]].forEach(([m, b]) => note('pizz', pos(bar + 1, b), m, MF - 6, 0.5)); note('pizz', pos(bar + 1, 2.5), 79, MP, 0.4); block(pos(bar + 1, 2.5), MP); };

  // SCHERZO. The waltz plucked alone (0–1), the clarinet's pickup; the cat's tune on the clarinet (2–9)
  catWaltz(['G', 'D7'], 0, P + 4); note('clar', pos(1, 2), 71, MP, 0.45); note('clar', pos(1, 2.5), 72, MP, 0.45);
  play('clar', CAT, 2, { v: MF }); catWaltz(CATH, 2, MP - 4);
  // the flute has it (10–17), the clarinet a third under, the strings in, the horns on the bar
  play('flute', CAT, 10, { k: 12, v: MF - 4 }); play('clar', diatonic(7)(CAT, -2), 10, { v: MP }); catWaltz(CATH, 10, MP);
  K.pad(bars(CATH), 10, P, { lo: 62, hi: 79, vc: false, cb: false }); harm(bars(CATH), 10, (p, c) => { for (const m of inRange(c.pcs, 55, 67).slice(-2)) note('horn', p, m, P + 4, 1); });
  // the hunter (18–21): the bassoon strutting with its sparrow, twice, the woodblock ticking
  play('bsn', [...STRUT, ...STRUT], 18, { v: MF + 4, leg: 0.55 }); catWaltz(['G', 'D7', 'G', 'D7'], 18, P + 4);
  for (let b = 18; b < 22; b++) for (let k = 0; k < 3; k++) block(pos(b, k), k ? P : MP);
  // autumn (22–26): the tune in E minor on the clarinet over the harp, the strings holding
  const AUH = ['Em', 'B7', 'Am', 'B7', 'Em']; play('clar', CATm, 22, { v: MF }); harpUp(AUH, 22, MP); K.pad(bars(AUH), 22, P); harm(bars(AUH), 22, (p, c) => note('pizz', p, lowest(c.bass, 38), MP, 1));
  // the kick (27–28); then the horn's G, the strings' G's seventh, slowing into the trio (29–31)
  kick(27, false);
  K.pad(bars(['G', 'G7', 'G7']), 29, hair(PP + 4, P)); note('horn', pos(29), 55, P, 9); play('clar', [[0, 3], [74, 3], [71, 1.5], [65, 1.5]], 29, { v: P });

  // TRIO (32–63). The room's waltz tune (room-music.mjs), moved from F to C: on the celesta over the piano's waltz, the strings far off
  const RA = tr([[69, 2], [72, 1], [77, 2], [76, 1], [74, 1], [72, 1], [69, 1], [72, 3], [70, 2], [74, 1], [79, 2], [77, 1], [76, 1.5], [74, 0.5], [72, 1], [72, 2], [0, 1]], 7);
  const RB = tr([[69, 2], [72, 1], [77, 2], [76, 1], [74, 1], [72, 1], [70, 1], [69, 3], [67, 2], [70, 1], [76, 2], [74, 1], [72, 1], [70, 1], [67, 1], [65, 3]], 7);
  const RAH = ['C', 'Am', 'Fmaj7', 'C', 'Dm', 'G7', 'Em', 'G'], RBH = ['C', 'Am', 'Dm7', 'C', 'G7', 'G7', 'G7', 'C'];
  play('celesta', RA, 32, { v: MF, leg: 1 }); pianoWaltz(RAH, 32, P); K.pad(bars(RAH), 32, PP + 4, { lo: 64, hi: 79, vc: false, cb: false });
  // the violins take its answer (40–47), the seconds a third under, the cellos on the bass, the piano's waltz
  play('vln1', RB, 40, { v: MF }); play('vln2', diatonic(0)(RB, -2), 40, { v: MP - 4 }); pianoWaltz(RBH, 40, P);
  harm(bars(RBH), 40, (p, c) => note('vc', p, lowest(c.bass, 43), MP - 4, 2.9)); K.pad(bars(RBH), 40, PP + 4, { lo: 60, hi: 72, vc: false });
  // in A minor, down in the cellos (48–55), the piano soft, the violins holding high
  const AU = tr([[53, 2], [57, 1], [62, 2], [61, 1], [58, 1], [57, 1], [53, 1], [57, 3], [55, 2], [58, 1], [64, 2], [62, 1], [61, 1], [64, 1], [61, 1], [62, 3]], 7);
  const AUHm = ['Am', 'E7', 'F', 'C', 'Dm', 'E7', 'E7', 'Am'];
  play('vc', AU, 48, { v: MF }); pianoWaltz(AUHm, 48, P - 6); K.pad(bars(AUHm), 48, P - 4, { lo: 69, hi: 84, vc: false });
  // the celesta again (56–63), quietly, the answer's close; G's seventh, quickening back into the scherzo
  play('celesta', RB, 56, { v: MP, leg: 1 }); pianoWaltz(RBH, 56, P - 8); K.pad(bars(RBH.slice(0, 6)), 56, PP);
  K.pad(bars(['G7', 'G7']), 62, hair(PP, P)); note('clar', pos(62), 71, P, 3); note('clar', pos(63), 72, P, 2); note('clar', pos(63, 2), 71, MP, 0.45); note('clar', pos(63, 2.5), 72, MP, 0.45);

  // THE SCHERZO AGAIN (64–95). The cat's tune, and the bike's answering it phrase by phrase: the same leap, D, B, D, up to G
  const BIKE1 = [[74, 1], [71, 0.5], [74, 0.5], [79, 1], [78, 1], [76, 0.5], [74, 0.5], [72, 0.5], [71, 0.5]], BIKE2 = [[72, 1], [69, 0.5], [72, 0.5], [78, 1], [76, 1], [74, 0.5], [72, 0.5], [71, 0.5], [69, 0.5]];
  play('clar', A14.slice(0, 6), 64, { v: MF }); play('flute', BIKE1, 66, { v: MF });
  play('clar', A14.slice(6), 68, { v: MF }); play('flute', BIKE2, 70, { v: MF });
  catWaltz(['G', 'Em', 'G', 'D7', 'Am', 'D7', 'Am', 'D7'], 64, MP);
  // both together (72–75), the violins with them; the strut, the horns echoing it (76–79)
  play('clar', [...A57, ...A8.slice(0, 1), [0, 1]], 72, { v: F - 4 }); play('vln1', A57, 72, { v: F - 4 }); play('flute', A57, 72, { k: 12, v: MF }); play('oboe', diatonic(7)(A57, -2), 72, { v: MF - 4 });
  catWaltz(['G', 'D', 'C', 'G'], 72, MF); K.pad(bars(['G', 'D', 'C', 'G']), 72, MP, { vc: false }); K.horns(bars(['G', 'D', 'C', 'G']), 72, MF - 4);
  play('bsn', STRUT, 76, { v: F - 4, leg: 0.55 }); play('horn', STRUT, 78, { k: 12, v: MF, leg: 0.55 }); catWaltz(['G', 'D7', 'G', 'D7'], 76, MP);
  for (let b = 76; b < 80; b++) for (let k = 0; k < 3; k++) block(pos(b, k), k ? P + 4 : MP + 4);
  // autumn's turn, shorter (80–83): the oboe in E minor over the harp; then the kick again, bigger (84–85)
  play('oboe', CATm.slice(0, 8), 80, { v: MF }); harpUp(['Em', 'B7', 'Am', 'B7'], 80, MP); K.pad(bars(['Em', 'B7', 'Am', 'B7']), 80, P);
  kick(84, true);
  // the end (86–95): the cat's tune once more on the clarinet and the flute, the waltz under it; then G with a sixth and a ninth, held,
  // the harp, the celesta climbing over it
  play('clar', [...A14.slice(0, 6), ...A57.slice(7)], 86, { v: MF }); play('flute', [...A14.slice(0, 6), ...A57.slice(7)], 86, { k: 12, v: MP });
  catWaltz(['G', 'Em', 'C', 'G'], 86, MP - 4); K.pad(bars(['G', 'Em', 'C', 'G']), 86, P, { vc: false });
  play('clar', [[0, 3], [74, 1], [71, 0.5], [72, 0.5], [74, 1], [79, 6]], 89, { v: MP }); catWaltz(['C', 'D7'], 90, P);
  const fin = pos(92), long = 9;
  note('clar', fin, 79, MP, long, 1); note('pizz', fin, 43, MF, 1); note('cb', fin, 31, P, long); note('vc', fin, 43, P, long);
  for (const m of [55, 59, 62, 64, 69]) note('pad', fin, m, P, long, 1); for (const m of [43, 50, 59, 64, 69, 74]) note('harp', fin + (m - 43) * 0.04, m, MP, long, 1);
  [79, 83, 86, 88, 91].forEach((m, i) => note('celesta', fin + 1 + i * 0.75, m, MP - 2 * i, 3, 1)); note('horn', fin, 55, PP + 6, long); note('horn', fin, 62, PP + 6, long);
  return S.finish(fin + long, 2.5);
}

// ======================================== IV. LAMENT: THE GREAT CHORAL SYNAGOGUE ========================================
function movement4(){
  const S = score({ beats: 4, tempo: [[0, 60], [25, 60, 68], [30, 68], [33, 68, 56], [35, 56], [40, 56, 46], [43, 46]] }), K = kit(S), { play, note, pos, harm } = S;
  // under the tune: the strings holding each chord, the cellos and basses on its root; the harp up and down it in quavers (or not)
  const under = (seq, bar, v = P, harp = true) => { K.pad(seq, bar, v, { lo: 50, hi: 70 }); if (harp) K.arp(seq, bar, typeof v === 'function' ? (x, len) => v(x, len) + 4 : v + 4, 50); };
  // the strings trembling: each chord's notes in semiquavers on the violins, the violas' notes under them
  const trem = (seq, bar, v) => harm(seq, bar, (p, c, d, b) => { const vv = typeof v === 'function' ? v(b, seq.reduce((a, [, x]) => a + x, 0)) : v;
    for (const [part, lo, hi] of [['vln1', 70, 82], ['vln2', 62, 72], ['vla', 55, 63]]) for (const m of inRange(c.pcs, lo, hi)) for (let q = 0; q < d * 4; q++) note(part, p + q / 4, m, vv * (q % 4 ? 0.85 : 1), 0.25, 0.9); });
  // the chestnut's tune in freygish: E, B and C♯ lowered to E♭, B♭ and C
  const frey = (mel) => mel.map(([m, d]) => [m && [4, 11, 1].includes(m % 12) ? m - 1 : m, d]);
  const CTf = frey(CT), CTf1 = CTf.slice(0, 15), CTf2 = CTf.slice(15);
  // the synagogue's tune: its four phrases and their chords; G minor's; the tune an octave up; its close
  const A1 = [[69, 2], [70, 1], [69, 0.5], [67, 0.5], [66, 1.5], [67, 0.5], [63, 1], [62, 1]], A2 = [[74, 1.5], [72, 0.5], [70, 1], [69, 1], [67, 1], [69, 0.5], [70, 0.5], [69, 2]];
  const A3 = [[69, 1], [74, 1], [75, 1.5], [74, 0.5], [72, 1], [70, 1], [69, 2]], A4 = [[67, 1], [70, 0.5], [69, 0.5], [66, 1], [62, 1]];
  const AH = [['D', 4], ['Eb', 2], ['D', 2], ['Gm', 4], ['D', 4], ['Cm', 4], ['D', 4], ['Gm', 2], ['Eb', 1], ['D', 1]];
  const B = [[74, 2], [79, 1], [78, 1], [75, 1.5], [74, 0.5], [72, 1], [70, 1], [69, 1], [70, 1], [72, 1], [74, 1], [74, 3], [0, 1], [70, 1], [72, 1], [74, 1.5], [75, 0.5], [77, 2], [75, 1], [74, 1], [72, 2], [69, 2]];
  const BH = [['Gm', 2], ['D7', 2], ['Cm', 2], ['Gm', 2], ['D', 2], ['D7', 2], ['Gm', 4], ['Bb', 2], ['Eb', 2], ['Bb', 2], ['Gm', 2], ['Cm', 2], ['D', 2]];
  const AU = [[81, 2], [82, 1], [81, 0.5], [79, 0.5], [78, 1.5], [79, 0.5], [75, 1], [74, 1], [86, 1.5], [84, 0.5], [82, 1], [81, 1], [79, 1], [81, 0.5], [82, 0.5], [81, 2], [79, 1], [82, 1], [81, 1], [79, 1]];
  const AUH = [['D', 4], ['Eb', 2], ['D', 2], ['Gm', 4], ['Cm', 2], ['D', 2], ['Gm', 2], ['Eb', 2]];

  // DAWN (0–1). The cellos' and basses' drone on D and its fifth, the harp up the chord
  note('cb', pos(0), 38, P, 8); note('vc', pos(0), 45, P - 4, 8); [50, 54, 57, 62, 66, 69].forEach((m, k) => note('harp', pos(1, k * 0.5), m, MP - 4, 3, 1));
  // THE TUNE (2–8). The solo violin: its tune, its answer, its close; the strings under it, the harp on each chord's root
  play('solo', [...A1, ...A2, ...A3, ...A4], 2, { v: MF, leg: 0.97 }); under(AH, 2, P - 4, false); harm(AH, 2, (p, c) => note('harp', p, lowest(c.root, 50), MP - 4, 3, 1));
  // THE CHESTNUT IN FREYGISH (9–16). Its first half on the clarinet, far off; its second taken up by the violin: one line
  const FH1 = [['D', 4], ['Cm', 2], ['D', 2], ['D', 2], ['Gm', 2], ['D7', 4]], FH2 = [['D', 4], ['Gm', 2], ['D', 2], ['Cm', 4], ['D', 4]];
  play('clar', CTf1, 9, { k: -12, v: MP }); under(FH1, 9, PP + 6, false); note('cb', pos(9), 38, PP + 6, 16);
  play('solo', CTf2, 13, { v: MF + 4, leg: 0.97 }); under(FH2, 13, P); play('vc', [[0, 4], [58, 2], [57, 2], [55, 4], [54, 4]], 13, { v: MP - 4 });
  // G MINOR (17–23), warmer: the violin over the harp running, the horn holding; a half close on D (24)
  play('solo', B, 17, { v: MF, leg: 0.97 }); under(BH, 17, MP - 6); K.horns(BH, 17, P);
  play('solo', [[66, 1], [69, 1], [74, 2]], 24, { v: MP }); under([['D', 4]], 24, hair(MP - 6, P), false); K.roll(pos(24), 4, 50, PP, P + 6);
  // PRESSING (25–29). The tune an octave up, the first violins with it, the strings fuller, louder; the timpani
  play('solo', AU, 25, { v: (b) => MF + b * 0.9 }); play('vln1', AU, 25, { k: -12, v: (b) => MP + b }); under(AUH, 25, hair(MP, F)); K.horns(AUH, 25, hair(MP, F));
  play('bsn', [[50, 4], [51, 2], [50, 2], [43, 4], [48, 2], [50, 2], [43, 2], [39, 2]], 25, { v: MF });
  for (const [b, m] of [[25, 50], [26, 50], [27, 43], [28, 50], [29, 43]]) K.timp(pos(b), m, (b - 23) * 12 + 40);
  // THE FIRE (30–33). Everyone, the harp silent: the strings trembling on E♭ and C's diminished seventh, the horns with x♭ twice as
  // slow, the woodwinds wailing over it, the timpani rolling; cut off on D
  const FIRE = [['Cdim7', 4], ['Eb', 2], ['Gm', 2], ['Cdim7', 4], ['Eb', 2], ['D', 2]];
  trem(FIRE, 30, hair(F, FF + 8)); K.pad(FIRE, 30, F, { lo: 48, hi: 62 });
  play('horn', [[78, 4], [75, 2], [74, 2], [78, 4], [75, 2], [74, 2]], 30, { k: -12, v: FF }); play('horn', [[69, 4], [67, 2], [70, 2], [69, 4], [67, 2], [66, 2]], 30, { k: -12, v: F });
  play('oboe', [[75, 2], [78, 2], [79, 2], [82, 2], [81, 2], [84, 2], [82, 2], [81, 2]], 30, { v: FF }); play('clar', [[75, 4], [70, 2], [74, 2], [72, 2], [66, 2], [67, 2], [66, 2]], 30, { v: F });
  play('solo', [[87, 2], [84, 2], [82, 2], [86, 2], [87, 2], [84, 2], [82, 2], [81, 2]], 30, { v: FF }); play('bsn', [[39, 4], [39, 2], [43, 2], [36, 4], [39, 2], [38, 2]], 30, { v: F });
  K.roll(pos(30), 12, 50, F, FF + 10); for (const m of [26, 38]) note('cb', pos(33), m, FF, 1.5); K.timp(pos(33), 38, FF + 10); K.timp(pos(33, 1), 50, FF);
  // silence (34), the timpani alone, far off, on D
  K.timp(pos(34, 2), 38, PP);
  // THE CLOSE (35–38), low and soft on the violin; the strings under it, no harp
  play('solo', [...A3, [67, 1], [70, 1], [69, 1], [67, 1], [66, 1.5], [63, 0.5], [62, 2]], 35, { v: MP - 4, leg: 0.97 });
  under([['Cm', 4], ['Gm', 2], ['D', 2], ['Gm', 2], ['Cm', 2], ['Eb', 2], ['D', 2]], 35, PP + 6, false);
  // x♭ once more (39), high and alone; the bare fifth, D and A, held (40–43): the rowan begins from it
  play('solo', [[78, 2], [75, 1], [74, 1]], 39, { k: 12, v: P }); note('cb', pos(39), 38, PP, 4);
  const fin = pos(40), long = 14;
  for (const [i, m, v] of [['cb', 38, P], ['cb', 26, PP + 6], ['vc', 45, P - 4], ['vc', 50, P - 6], ['pad', 57, PP + 4], ['pad', 62, PP]]) note(i, fin, m, v, long, 1);
  note('solo', fin + 4, 81, PP + 4, 8); K.roll(fin + 6, 6, 38, PP + 4, PP - 10);
  return S.finish(fin + long, 2);
}

// ======================================== V. ELEGY: THE ROWAN ========================================
function movement5(){
  const S = score({ beats: 3, tempo: [[0, 66], [26, 66, 52], [27, 52]] }), K = kit(S), { play, note, pos } = S;
  // the rowan's tune (yard-music.mjs), eight bars in A minor, falling 5, 4, 3, 2, 1 and climbing back (E D | C B A | B C | D |
  // F E | D C B | C B G♯ | A), its close C–B–A x in minor; its chords
  const R1 = [[76, 2], [74, 1], [72, 1], [71, 1], [69, 1]], R2 = [[71, 2], [72, 1], [74, 3], [77, 2], [76, 1]], R3 = [[74, 1], [72, 1], [71, 1], [72, 1.5], [71, 0.5], [68, 1], [69, 3]];
  const RH = [['Am', 6], ['E7', 3], ['Dm', 6], ['E7', 3], ['Am', 2], ['E7', 1], ['Am', 3]];
  // its second tune, in C major, rising where the first fell, to E for a half close; its chords
  const B1 = [[72, 1], [76, 1], [79, 1], [81, 2], [79, 1], [77, 1], [76, 1], [74, 1], [76, 3]], B2 = [[74, 1], [77, 1], [81, 1], [83, 2], [81, 1], [79, 1], [77, 1], [74, 1], [76, 3]];
  const BH1 = [['C', 3], ['F', 3], ['Dm', 3], ['C', 3]], BH2 = [['Dm', 3], ['G7', 6], ['E', 3]];

  // OUT OF THE LAMENT (0–1). Its D falls away, its A held, low; the harp up A minor's chord, its E the first E since the lament's
  note('cb', pos(0), 33, P, 6); note('vc', pos(0), 45, P - 4, 6); note('pad', pos(0), 57, PP + 4, 6);
  [45, 52, 57, 60, 64, 69].forEach((m, k) => note('harp', pos(1, k * 0.5), m, P + 4, 3, 1));
  // WINTER (2–9). The tune on the celesta, high, over the strings held, far off
  play('celesta', [...R1, ...R2, ...R3], 2, { k: 12, v: MP, leg: 1 }); K.pad(RH, 2, PP + 4, { lo: 57, hi: 72 });
  // THE CLIMB (10–17). The second tune on the violins, the celesta catching its head, the harp under it; then the cellos have it, the
  // violins holding over them; to E, a half close
  play('vln1', B1, 10, { v: MP }); play('celesta', B1.slice(0, 3), 10, { k: 12, v: P + 4, leg: 1 }); K.pad(BH1, 10, P - 4, { lo: 55, hi: 67 }); K.arp(BH1, 10, P - 6, 48);
  play('vc', B2, 14, { k: -12, v: MF - 4 }); play('vln1', [[81, 3], [79, 3], [77, 3], [80, 3]], 14, { v: P + 4 }); K.pad(BH2, 14, P - 6, { lo: 59, hi: 71, vc: false }); K.arp(BH2, 14, P - 8, 48);
  // THE BERRIES IN THE SNOW (18–23). The tune's middle on the celesta again, over E's seventh and D minor; then single notes, a few at a
  // time, as the birds take the berries; under the last of them, the solo violin's E, from nothing
  play('celesta', R2, 18, { k: 12, v: MP - 4, leg: 1 }); K.pad([['E7', 3], ['Dm', 6]], 18, PP + 2, { lo: 57, hi: 72 });
  [[21, 0.5, 92], [21, 2, 88], [22, 0.25, 84], [22, 1.5, 81], [23, 0.5, 86]].forEach(([b, bt, m]) => note('celesta', pos(b, bt), m, P, 2, 1));
  K.pad([['E7', 3], ['Am', 2], ['E7', 4]], 21, PP, { lo: 56, hi: 71 }); note('solo', pos(22, 1), 76, PP, 5);
  // THE CLOSE (24–26). The tune's close on the violin, the cellos under it, the harp coming in; the celesta's F an octave over it
  note('celesta', pos(24), 89, P - 4, 2, 1); play('solo', [[77, 2], [76, 1], ...R3.slice(0, 6)], 24, { v: (b) => MP - 4 + b * 1.2, leg: 0.97 });
  play('vc', [[62, 3], [59, 3], [57, 2], [56, 1]], 24, { v: MP - 4 }); K.pad([['Dm', 3], ['E7', 3], ['Am', 2], ['E7', 1]], 24, hair(P - 4, MP - 4), { lo: 57, hi: 69 });
  K.arp([['E7', 3], ['Am', 2], ['E7', 1]], 25, P - 4, 45);
  // A MAJOR (27), held: the violin's A, the harp up through it, the celesta's high A; the finale's dominant
  const fin = pos(27), long = 6;
  note('solo', fin, 69, MP - 4, long, 1); note('vc', fin, 45, P, long, 1); note('cb', fin, 33, P, long, 1);
  for (const m of [57, 61, 64]) note('pad', fin, m, P - 4, long, 1);
  [45, 52, 57, 61, 64, 69, 73, 76, 81].forEach((m, q) => note('harp', fin + q * 0.4, m, MP - 2 * q, long, 1)); note('celesta', fin + 1.8, 93, P, 3, 1);
  return S.finish(fin + long, 1);
}

// ======================================== VI. FINALE: OUR CHESTNUT ========================================
function movement6(){
  const S = score({ beats: 4, tempo: [[0, 56, 72], [4, 72], [63, 72, 66], [64, 76], [72, 76, 62], [76, 62, 50], [78, 50]] }), K = kit(S), { play, note, pos } = S;
  const under = (seq, bar, v = P, o = {}) => { K.lh(seq, bar, v - 6); K.pad(seq, bar, v, { lo: 57, hi: 74, ...o }); };
  // the synagogue's tune back in major: E♭, B♭ and C raised to E, B and C♯
  const major = (mel) => mel.map(([m, d]) => [m && [3, 10, 0].includes(m % 12) ? m + 1 : m, d]);
  const SYN = major([[69, 2], [70, 1], [69, 0.5], [67, 0.5], [66, 1.5], [67, 0.5], [63, 1], [62, 1], [74, 1.5], [72, 0.5], [70, 1], [69, 1], [67, 1], [69, 0.5], [70, 0.5], [69, 2],
    [69, 1], [74, 1], [75, 1.5], [74, 0.5], [72, 1], [70, 1], [69, 2], [67, 1], [70, 0.5], [69, 0.5], [66, 1], [62, 1]]);
  const SYNH = [['D', 2], ['G', 2], ['D', 2], ['A7', 1], ['D', 1], ['Bm', 2], ['G', 2], ['D', 2], ['A', 2], ['D', 1], ['A', 3], ['A', 2], ['D', 2], ['G', 2], ['D', 2]];

  // OUT OF THE ROWAN (0–3). Its A still held in the basses; the violin's F–E–D, x in minor, then its F rising to F♯; the piano finds x
  // over D, the horns D major under it; the half close, A, C♯, E
  note('cb', pos(0), 33, P, 8); note('vc', pos(0), 45, P - 4, 8); K.pad([['Dm/A', 4], ['D/A', 4]], 0, PP + 4, { lo: 57, hi: 69, vc: false, cb: false });
  play('solo', [[77, 2], [76, 1], [74, 1], [78, 2], [76, 1], [74, 1]], 0, { v: P + 4, leg: 0.98 }); note('cb', pos(2), 38, P, 8);
  play('piano', X, 2, { v: MP, leg: 1 }); K.lh([['D', 4], ['A', 4]], 2, P - 8); K.horns([['D', 4]], 2, PP + 6); K.pad([['D', 4], ['A', 4]], 2, PP + 6, { lo: 62, hi: 74, cb: false });
  play('piano', [[69, 1], [73, 1], [76, 2]], 3, { v: MP - 4, leg: 1 });
  // THE TUNE (4–11), whole, on the piano, the strings far off
  play('piano', CT, 4, { v: MF - 4, leg: 1 }); under(CH, 4, P - 4, { cb: false });
  // WINTER (12–19). B minor, the piano; its second half an octave up, the celesta with it, for the snow
  play('piano', MT.slice(0, 15), 12, { v: MP, leg: 1 }); play('piano', MT.slice(15), 16, { k: 12, v: MP - 4, leg: 1 }); play('celesta', MT.slice(15), 16, { v: MP - 6, leg: 1 });
  under(MH, 12, PP + 6, { lo: 62, hi: 78, vc: false });
  // SPRING (20–27). D major: the cellos sing it, the piano flowing under it; the violins take its second half, the cellos' counter-tune
  play('vc', CT.slice(0, 15), 20, { k: -12, v: MF }); play('vln1', CT2, 24, { v: MF }); play('vc', CELLO2, 24, { k: -12, v: MP - 4 });
  under(CH, 20, P, { vc: false }); play('flute', [[0, 1], [93, 0.25], [90, 0.25], [86, 0.5], [0, 2], [95, 0.25], [93, 0.25], [90, 0.5]], 23, { v: P });   // (a bird or two)
  // SUMMER (28–35). The piano has it, the cellos singing a part under it; the violins with it for its close
  play('piano', CT, 28, { v: MF, leg: 1 }); play('vc', CELLO1, 28, { v: MP }); play('vln1', CT.slice(22), 34, { v: MF - 4 }); under(CH, 28, P + 4, { vc: false });
  // NIGHT (36–39). The strings' D and G with their sevenths, the piano's high notes here and there like stars, the flute far off
  under([['Dmaj7', 4], ['Gmaj7', 4], ['Dmaj7', 4], ['Gmaj7', 4]], 36, PP + 6);
  [[0.5, 81], [1.5, 90], [2.5, 85], [3.25, 88], [4.5, 83], [5.5, 90], [6.5, 86], [7.25, 81], [8.5, 85], [9.5, 93], [11, 88], [12.5, 90], [14, 86]].forEach(([b, m]) => note('piano', pos(36) + b, m, P, 1.5, 1));
  play('flute', [[0, 4], [81, 2], [79, 1], [78, 1], [76, 2], [74, 2], [0, 4]], 36, { v: P });   // (the rowan's tune, far off, in D: its close is x)
  // AUTUMN (40–47). B minor: the cellos have it, the piano under it; the chestnuts dropping a note at a time, the basses plucked
  play('vc', MT, 40, { k: -12, v: MF }); under(MH, 40, P - 4, { vc: false, lo: 62, hi: 78 });
  [[46, 2.5, 78], [46, 3.25, 73], [47, 0, 71], [47, 0.75, 67], [47, 1.5, 64], [47, 2, 73], [47, 2.75, 67], [47, 3.25, 64], [47, 3.75, 61]].forEach(([b, bt, m]) => note('piano', pos(b, bt), m, MP, 0.7, 1));
  for (const [b, bt, m] of [[46, 0, 40], [46, 2, 47], [47, 0, 42], [47, 2, 45]]) note('pizz', pos(b, bt), m, MP, 1);

  // EVERYONE BACK TO THE TREE (48–55). The tune on the horns and the cellos; over it, two bars each, all in D: the cat's tune (the clarinet
  // and the flute), the bike's (the flute), the gardens' (the oboe), the room's (the celesta)
  play('horn', CT, 48, { k: -12, v: MF }); play('vc', CT, 48, { k: -24, v: MF - 4 }); under(CH, 48, P + 4, { vc: false, lo: 62, hi: 74 }); K.arp(CH, 48, P, 62);
  const CAT = [[81, 1], [78, 0.5], [79, 0.5], [81, 1], [86, 1], [83, 2], [85, 1], [0, 1]], BIKE = [[81, 1], [78, 0.5], [81, 0.5], [86, 1.5], [85, 0.5], [83, 0.5], [81, 0.5], [79, 0.5], [78, 0.5], [76, 2]];
  const GARDEN = [[78, 1.5], [79, 0.5], [81, 1], [86, 1], [86, 2], [83, 1], [81, 1]], ROOM = [[78, 1], [81, 0.5], [86, 1.5], [85, 1], [83, 1], [81, 3]];
  play('clar', CAT, 48, { k: -12, v: MF }); play('flute', CAT, 48, { v: MP }); play('flute', BIKE, 50, { v: MF }); play('oboe', GARDEN, 52, { k: -12, v: MF }); play('celesta', ROOM, 54, { v: MF });
  // the synagogue's violin (56–62), its tune now in D major, the harp running under it, the horns holding; A's seventh, louder (63)
  play('solo', SYN, 56, { k: 12, v: MF + 4, leg: 0.97 }); under(SYNH, 56, MP - 4); K.arp(SYNH, 56, MP - 4, 50); K.horns(SYNH, 56, P);
  K.pad([['A7', 4]], 63, hair(MP, F)); K.horns([['A7', 4]], 63, hair(MP, F)); K.roll(pos(63), 4, 45, P, F);
  play('vln1', [[69, 0.5], [71, 0.5], [73, 0.5], [74, 0.5], [76, 0.5], [78, 0.5], [79, 0.5], [81, 0.5]], 63, { v: (b) => MP + b * 8 });

  // THE TUNE, EVERYONE (64–71): the violins with the solo violin over them, the flute, the oboe, the clarinet a third under, the horns
  // on the cellos' two parts, the piano, the harp, the basses plucked, the timpani
  play('vln1', CT, 64, { v: FF - 4 }); play('solo', CT, 64, { k: 12, v: F }); play('flute', CT, 64, { k: 12, v: F - 4 }); play('oboe', CT, 64, { v: F - 4 });
  play('clar', diatonic(2)(CT, -2), 64, { v: MF + 4 }); play('vln2', [...tr(CELLO1, 12), ...tr(CELLO2, 12)], 64, { v: F - 6 }); play('horn', [...CELLO1, ...CELLO2], 64, { v: F - 4 });
  play('piano', CT, 64, { k: -12, v: F - 6, leg: 1 }); K.pad(CH, 64, MF + 4); K.arp(CH, 64, MF, 50); K.groove(CH, 64, MF, { piano: false });
  for (const [b, m] of [[64, 50], [65, 45], [66, 50], [67, 45], [68, 50], [69, 43], [70, 45], [71, 50]]) K.timp(pos(b), m, F);
  // ITS HEIGHT AND ITS CLOSE (72–75), twice as slow: the violins and the piano together, the horns, the cellos' bass, louder
  const HT = aug(CT.slice(18, 26), 2), HTH = [['G', 6], ['D/F#', 2], ['Em7', 4], ['A7', 4]];
  play('vln1', HT, 72, { v: FF }); play('solo', HT, 72, { k: 12, v: F }); play('flute', HT, 72, { v: F }); play('piano', HT, 72, { v: F, leg: 1 }); play('piano', HT, 72, { k: -12, v: MF + 4, leg: 1 });
  play('horn', [[67, 6], [66, 2], [67, 4], [69, 4]], 72, { v: F }); play('vc', [[43, 6], [42, 2], [40, 4], [45, 4]], 72, { v: F }); play('oboe', HT, 72, { k: -12, v: MF + 4 });
  K.pad(HTH, 72, F); K.arp(HTH, 72, MF, 55); K.run('vln2', HTH, 72, MF + 4, 55); K.roll(pos(74), 8, 45, MF, FF);
  // x three times, quieter (76–77): the piano high, the celesta, the clarinet, over D; then the last chord of D (78), everyone, held
  // and dying away, rolled up the piano, ringing
  K.pad([['D', 8]], 76, hair(MP, PP + 6), { vc: false }); note('cb', pos(76), 38, MP, 8);
  play('piano', X, 76, { k: 12, v: MP, leg: 1 }); play('celesta', X, 76, { k: 12, beat: 2, v: P + 4, leg: 1 }); play('clar', X, 77, { k: -12, v: P + 4 });
  const fin = pos(78), long = 10;
  for (const [i, ms, v] of [['vln1', [74, 78], MP], ['vln2', [66, 69], MP], ['vc', [50], MP], ['cb', [38, 26], MP], ['flute', [86], P], ['oboe', [78], P], ['clar', [69], P], ['horn', [62, 66], P], ['pad', [57, 62, 66], P], ['solo', [86], P]])
    for (const m of ms) note(i, fin, m, v, long, 1);
  [26, 38, 45, 50, 54, 57, 62, 66, 69, 74].forEach((m, q) => note('piano', fin + q * 0.18, m, MF - q * 1.5, long, 1));
  [38, 45, 50, 54, 57, 62, 66, 69, 74, 78].forEach((m, q) => note('harp', fin + 0.4 + q * 0.12, m, MP, long, 1)); K.roll(fin, 4, 38, MP, PP);
  return S.finish(fin + long, 3);
}

const MOVEMENTS = { 1: movement1, 2: movement2, 3: movement3, 4: movement4, 5: movement5, 6: movement6 };
if (!MOVEMENTS[MOVEMENT]) { console.error(`no movement ${MOVEMENT} yet (written: ${Object.keys(MOVEMENTS).join(', ')})`); process.exit(2); }
const { events, total, bars } = MOVEMENTS[MOVEMENT]();
fs.mkdirSync(WORK, { recursive: true });
fs.writeFileSync(path.join(WORK, `mvt${MOVEMENT}.json`), JSON.stringify({ events, total, bars }));
console.log(`  movement ${MOVEMENT}: ${events.length} notes, ${total.toFixed(1)} s`);
