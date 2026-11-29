// sf2.mjs: a small SoundFont 2 reader (and SF3, MuseScore's form of it with each sample Ogg Vorbis compressed): enough to play a General
// MIDI instrument from its samples. loadPresets(path, programs) -> { samples, presets }: for each program (bank 0), its zones, each a key
// and velocity range, a sample and its generators (the instrument's own, with the preset's added, as the SoundFont spec says); and the
// samples those zones use, with their data (Ogg bytes for SF3, 16-bit PCM for SF2), rate, root key, tuning and loop. Used by
// seasons-music.mjs, which plays The Four Seasons' Vivaldi through the samples in Chrome's Web Audio.
import fs from 'fs';

const G = { startOfs: 0, endOfs: 1, loopStartOfs: 2, loopEndOfs: 3, startCoarse: 4, fc: 8, q: 9, endCoarse: 12, pan: 17, delay: 33, attack: 34, hold: 35,
  decay: 36, sustain: 37, release: 38, instrument: 41, keyRange: 43, velRange: 44, loopStartCoarse: 45, atten: 48, loopEndCoarse: 50, coarse: 51, fine: 52,
  sampleID: 53, modes: 54, scale: 56, root: 58 };
const DEFAULTS = { [G.fc]: 13500, [G.delay]: -12000, [G.attack]: -12000, [G.hold]: -12000, [G.decay]: -12000, [G.release]: -12000, [G.scale]: 100, [G.root]: -1 };
const NOT_ADDED = new Set([G.startOfs, G.endOfs, G.loopStartOfs, G.loopEndOfs, G.startCoarse, G.endCoarse, G.loopStartCoarse, G.loopEndCoarse,
  G.keyRange, G.velRange, G.sampleID, G.modes, G.root, G.instrument]);   // (the preset level cannot move a sample's points, nor set what sample or root)

function chunks(b, at, end){ const out = {}; while (at + 8 <= end){ const id = b.toString('latin1', at, at + 4), n = b.readUInt32LE(at + 4);
  if (id === 'LIST') out[b.toString('latin1', at + 8, at + 12)] = chunks(b, at + 12, at + 8 + n); else out[id] = b.subarray(at + 8, at + 8 + n); at += 8 + n + (n & 1); } return out; }
const recs = (buf, size, f) => { const out = []; for (let i = 0; i + size <= buf.length; i += size) out.push(f(buf, i)); return out; };
const name = (b, i) => b.toString('latin1', i, i + 20).replace(/\0.*$/s, '');
const gen = (b, i) => ({ op: b.readUInt16LE(i), lo: b[i + 2], hi: b[i + 3], s: b.readInt16LE(i + 2), u: b.readUInt16LE(i + 2) });
// the zones of a preset or instrument: [bag0, bag1) of its bags, each bag's generators; a first zone without its terminal generator is global
function zones(bags, gens, b0, b1, terminal){ const out = []; let glob = null;
  for (let z = b0; z < b1; z++){ const g = gens.slice(bags[z].gen, bags[z + 1].gen), o = {};
    for (const x of g) o[x.op] = x.op === G.keyRange || x.op === G.velRange ? [x.lo, x.hi] : x.op === terminal || x.op === G.modes ? x.u : x.s;
    if (!(terminal in o)){ if (z === b0) glob = o; continue; } out.push(o); }
  return { glob: glob || {}, local: out }; }

export function loadPresets(path, programs){
  const b = fs.readFileSync(path), top = chunks(b, 12, b.length), sdta = top.sdta, p = top.pdta;
  const phdr = recs(p.phdr, 38, (x, i) => ({ name: name(x, i), preset: x.readUInt16LE(i + 20), bank: x.readUInt16LE(i + 22), bag: x.readUInt16LE(i + 24) }));
  const pbag = recs(p.pbag, 4, (x, i) => ({ gen: x.readUInt16LE(i) })), ibag = recs(p.ibag, 4, (x, i) => ({ gen: x.readUInt16LE(i) }));
  const pgen = recs(p.pgen, 4, gen), igen = recs(p.igen, 4, gen), inst = recs(p.inst, 22, (x, i) => ({ name: name(x, i), bag: x.readUInt16LE(i + 20) }));
  const shdr = recs(p.shdr, 46, (x, i) => ({ name: name(x, i), start: x.readUInt32LE(i + 20), end: x.readUInt32LE(i + 24), loopStart: x.readUInt32LE(i + 28),
    loopEnd: x.readUInt32LE(i + 32), rate: x.readUInt32LE(i + 36), root: x[i + 40], corr: x.readInt8(i + 41), type: x.readUInt16LE(i + 44) }));
  const used = new Map(), presets = {};
  for (const prog of programs){ const pi = phdr.findIndex(h => h.bank === 0 && h.preset === prog); if (pi < 0) throw new Error(`no preset ${prog} in ${path}`);
    const P = zones(pbag, pgen, phdr[pi].bag, phdr[pi + 1].bag, G.instrument), out = [];
    for (const pz of P.local){ const pg = { ...P.glob, ...pz }, I = inst[pg[G.instrument]], ii = inst.indexOf(I), Z = zones(ibag, igen, I.bag, inst[ii + 1].bag, G.sampleID);
      for (const iz of Z.local){ const g = { ...DEFAULTS, ...Z.glob, ...iz };
        for (const [op, v] of Object.entries(pg)) if (!NOT_ADDED.has(+op) && op != G.keyRange && op != G.velRange) g[op] = (g[op] ?? 0) + v;
        const kr = [Math.max((g[G.keyRange] || [0, 127])[0], (pg[G.keyRange] || [0, 127])[0]), Math.min((g[G.keyRange] || [0, 127])[1], (pg[G.keyRange] || [0, 127])[1])];
        const vr = [Math.max((g[G.velRange] || [0, 127])[0], (pg[G.velRange] || [0, 127])[0]), Math.min((g[G.velRange] || [0, 127])[1], (pg[G.velRange] || [0, 127])[1])];
        if (kr[0] > kr[1] || vr[0] > vr[1]) continue;
        const si = g[G.sampleID]; if (!used.has(si)) used.set(si, used.size);
        out.push({ key: kr, vel: vr, sample: used.get(si), g: Object.fromEntries(Object.entries(g).filter(([op]) => op != G.keyRange && op != G.velRange && op != G.sampleID)) }); } }
    presets[prog] = { name: phdr[pi].name, zones: out }; }
  const smpl = sdta.smpl, samples = [];
  for (const [si, k] of used){ const s = shdr[si], vorbis = !!(s.type & 0x10);
    samples[k] = { name: s.name, vorbis, rate: s.rate, root: s.root, corr: s.corr,
      data: vorbis ? smpl.subarray(s.start, s.end) : smpl.subarray(s.start * 2, s.end * 2),
      loopStart: vorbis ? s.loopStart : s.loopStart - s.start, loopEnd: vorbis ? s.loopEnd : s.loopEnd - s.start }; }   // (SF3 keeps its loop relative to the sample)
  return { samples, presets, G };
}
