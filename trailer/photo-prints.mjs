// Watch the Birdie!'s prints (make_photo.py runs it before the pictures): every picture the film shows as a print, taken in the game with
// the game's own Zenit. Each is in PRINTS (photo-shots.js): the shot it is taken in and the moment the shutter goes (or a view of its own,
// for a print the film shows but does not show being taken), the film, the frame, the speed and the aperture, by the table or by hand, B,
// rested on something or not. The shot is played on the virtual clock up to that moment, frame by frame as render.mjs plays it, and the
// release set off there: the game's capture draws the picture through the lens, its darkroom (in a worker) prints it, and it is read
// back out of the game's store. Kept in WORK/prints as <id>.jpg (1800 px), <id>-t.jpg (the album's 720 px copy) and <id>.json (what the
// game knows of it: what it is of, where, when, the settings; for the album's captions); taken again only if its entry has changed
// (or with make_photo.py --reprint). Math.random is seeded for the moment of the release, so the grain, the dust, the shake's path and a
// first frame's light-struck edge come out the same each time.
//   node photo-prints.mjs WORK
import fs from 'fs';
import path from 'path';
import { HERE, loadPlan, loadPuppeteer, launch, openGame, SHIM } from './lib.mjs';

const WORK = process.argv[2] || path.join(HERE, 'work', 'photo'), plan = loadPlan(WORK), out = path.join(WORK, 'prints');
fs.mkdirSync(out, { recursive: true });
const puppeteer = await loadPuppeteer();
const browser = await launch(puppeteer, WORK, 'prints', { width: 1920, height: 1080 });
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 2 });   // (the picture drawn at 3240 px and printed at 1800, as the game does on a large screen)
await page.evaluateOnNewDocument(SHIM);
const t0 = Date.now();
await openGame(page, plan);
const shotFile = f => { const inWork = path.join(WORK, f); return fs.existsSync(inWork) ? inWork : path.join(HERE, f); };
for (const f of plan.shotFiles) await page.evaluate(fs.readFileSync(shotFile(f), 'utf8'));
await page.evaluate(() => window.__vtOn());
// (each one's key: its entry, and the shot it is taken in as written, so a change to either takes it again)
const specs = await page.evaluate(() => PRINTS.map(p => { const sh = p.shot && SHOTS.find(x => x.name === p.shot);
  return { id: p.id, shot: p.shot || null, key: JSON.stringify(p, (k, v) => typeof v === 'function' ? String(v) : v) + (sh ? String(sh.setup) + String(sh.cam) : '') }; }));
let took = 0;
for (const p of specs){
  const meta = path.join(out, p.id + '.json');
  if (fs.existsSync(meta) && fs.existsSync(path.join(out, p.id + '.jpg')) && JSON.parse(fs.readFileSync(meta, 'utf8')).key === p.key){ console.log(`  ${p.id.padEnd(10)} kept`); continue; }
  const s = p.shot ? plan.every.find(e => e.name === p.shot) : null;
  if (p.shot && !s) throw new Error(`print ${p.id}: no shot ${p.shot} in the cut`);
  const ts = Date.now();
  const r = await page.evaluate((id, s, fps) => PHOTO_TAKE(id, s, fps), p.id, s, plan.fps);
  if (!r) throw new Error(`print ${p.id}: the darkroom gave nothing back`);
  fs.writeFileSync(path.join(out, p.id + '.jpg'), Buffer.from(r.jpeg, 'base64'));
  fs.writeFileSync(path.join(out, p.id + '-t.jpg'), Buffer.from(r.thumb, 'base64'));
  fs.writeFileSync(meta, JSON.stringify({ key: p.key, id: p.id, film: r.film, roll: r.roll, n: r.n, w: r.w, h: r.h, meta: r.meta }, null, 1));
  const m = r.meta; took++;
  console.log(`  ${p.id.padEnd(10)} ${r.w}x${r.h} ${String(m.subj || m.place).padEnd(7)} ${(m.err >= 0 ? '+' : '') + m.err.toFixed(1)} stops, ${JSON.stringify(m.set)}  ${((Date.now() - ts) / 1000).toFixed(1)} s`);
}
await browser.close();
console.log(`  ${took} taken, ${specs.length - took} kept, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
