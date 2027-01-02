// The pictures: drives the patched game on a virtual clock, one frame at a time, so every frame is exactly 1/fps
// apart however long it takes to draw. Each shot is drawn at width x height x supersample and scaled down by ffmpeg.
//   node render.mjs render WORK    every shot of the plan -> WORK/clips/<shot>.mp4
//   node render.mjs stills WORK    first, middle and last frame of each shot -> WORK/stills/
//   (TRAILER_PROGRESS=1 in the environment: a line now and then on how far the drawing has got and when it will finish; make_cat.py --progress)
// (make_trailer.py runs it; WORK/plan.json says what to draw, how big and on which port the game is served)
// A shot marked dom (photo-shots.js) is taken off the page as it is shown, the game's own overlays over the canvas (the Zenit's finder, a
// print, the album): a screenshot of each frame, at the same size and scaled down alike.
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { HERE, loadPlan, loadPuppeteer, launch, openGame, SHIM } from './lib.mjs';

const [, , MODE = 'render', WORK = path.join(HERE, 'work')] = process.argv;
const plan = loadPlan(WORK), { width: W, height: H, fps: FPS, supersample: SS } = plan;

const puppeteer = await loadPuppeteer();
const browser = await launch(puppeteer, WORK, 'render', { width: W, height: H });
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: SS });
await page.evaluateOnNewDocument(SHIM);
const t0 = Date.now();
await openGame(page, plan);
// the drawing buffer must be the whole canvas: a browser may grant a smaller one (Chrome: at most 7680x4320 worth of pixels), and the
// game, drawing to the full canvas size, would then show only the lower left of every frame
{ const [cw, ch, bw, bh] = await page.evaluate(() => { const r = __T.renderer, g = r.getContext(); return [r.domElement.width, r.domElement.height, g.drawingBufferWidth, g.drawingBufferHeight]; });
  if (bw < cw || bh < ch){ console.error(`the browser drew to a ${bw}x${bh} buffer for a ${cw}x${ch} canvas: the frames would be cropped. Use a smaller --supersample.`); await browser.close(); process.exit(1); } }
const shotFile = f => { const inWork = path.join(WORK, f); return fs.existsSync(inWork) ? inWork : path.join(HERE, f); };   // (a cut's own shots after the trailer's, which they may use)
for (const f of plan.shotFiles ?? ['shots.js']) await page.evaluate(fs.readFileSync(shotFile(f), 'utf8'));
await page.evaluate(() => window.__vtOn());
console.log(`game up in ${((Date.now() - t0) / 1000).toFixed(1)} s; drawing at ${Math.floor(W * SS)}x${Math.floor(H * SS)}, ${FPS} fps`);

const names = await page.evaluate(() => SHOTS.map(s => s.name));
const warmOf = await page.evaluate(() => Object.fromEntries(SHOTS.map(s => [s.name, s.warm ?? 45])));   // (warm-up frames before a shot, counted at 30 fps)
const domOf = await page.evaluate(() => Object.fromEntries(SHOTS.map(s => [s.name, !!s.dom])));
const ms = 1000 / FPS;
// a frame, as JPEG; drawn again if it comes back black (once in a while the first frame after the game loads does; no shot is ever black)
const grab = (u, f) => page.evaluate((u, f, ms, q) => { const cv = document.querySelector('canvas'), probe = document.createElement('canvas'); probe.width = 32; probe.height = 18;
  const g = probe.getContext('2d', { willReadFrequently: true });
  for (let tries = 0; ; tries++){ __setU(u, f); __step(ms); g.drawImage(cv, 0, 0, 32, 18);
    const px = g.getImageData(0, 0, 32, 18).data; let sum = 0; for (let i = 0; i < px.length; i += 4) sum += px[i] + px[i + 1] + px[i + 2];
    if (sum > 32 * 18 * 6 || tries >= 3) return cv.toDataURL('image/jpeg', q).slice(23); } }, u, f, ms, plan.jpegq ?? 0.94);
const step = (u, f) => page.evaluate((u, f, ms) => { __setU(u, f); __step(ms); }, u, f, ms);
// a frame of a dom shot: drawn, then the page as it is shown (a JPEG at the same quality)
const grabDom = async (u, f) => { await step(u, f); return Buffer.from(await page.screenshot({ type: 'jpeg', quality: Math.round((plan.jpegq ?? 0.94) * 100), optimizeForSpeed: true })); };
const frameOf = async (name, u, f) => domOf[name] ? grabDom(u, f) : Buffer.from(await grab(u, f), 'base64');
const out = path.join(WORK, MODE === 'render' ? 'clips' : 'stills'); fs.mkdirSync(out, { recursive: true });

// (--progress of the make_*.py scripts sets TRAILER_PROGRESS: '1', a line now and then on how far this plan's drawing has got and when it
// will finish; a file's path — the symphony's film, in its passes — the run's own count: the file holds the run's total frames and the
// frames and time drawn so far, and each pass picks the count up where the last left it, the time between the passes counted in the
// elapsed, so its lines and its estimate are the run's whole. The warm-up frames' time is in the elapsed and not in the drawn, so the
// estimate is the honest one.)
const TRAILER = process.env.TRAILER_PROGRESS || '';
const SHARED = TRAILER && TRAILER !== '1' ? TRAILER : null;
const ownFrames = plan.shots.reduce((n, s) => n + s.frames, 0);
let totalFrames = ownFrames, drawnBefore = 0, msBefore = 0, shared = false;
if (SHARED){
  try {
    const st = JSON.parse(fs.readFileSync(SHARED, 'utf8'));
    totalFrames = st.total; drawnBefore = st.drawn; msBefore = st.ms + (st.at ? Date.now() - st.at : 0); shared = true;
  } catch (e){ console.error(`  note: cannot read the progress file ${SHARED} (${e.message}): this pass reports only its own frames`); }
}
let drawn = 0; const tDraw = Date.now(); let lastWord = tDraw;
const mins = s => s < 90 ? `${Math.round(s)} s` : `${(s / 60).toFixed(1)} min`;
const save = () => { if (shared) fs.writeFileSync(SHARED, JSON.stringify({ total: totalFrames, drawn: drawnBefore + drawn, ms: msBefore + Date.now() - tDraw, at: Date.now() })); };
const word = () => {
  const el = (msBefore + Date.now() - tDraw) / 1000, dn = drawnBefore + drawn, left = (totalFrames - dn) * el / dn;
  console.log(`  progress ${Math.floor(100 * dn / totalFrames)}% (${dn}/${totalFrames} frames) · ${mins(el)} elapsed · ~${mins(left)} left · done ~${new Date(Date.now() + left * 1000).toTimeString().slice(0, 5)}`);
};
for (const [k, s] of plan.shots.entries()){
  const i = names.indexOf(s.name); if (i < 0) throw new Error(`shot ${s.name} is not in ${(plan.shotFiles ?? ['shots.js']).join(' or ')}`);
  const ts = Date.now(), frames = s.frames;
  await page.evaluate((i, s) => SHOT_BEGIN(i, s), i, s);   // (the plan's entry for it too: a cut timed to music needs where it falls)
  for (let w = 0, n = Math.round(warmOf[s.name] * FPS / 30); w < n; w++) await step(0, -1);
  let ff = null, put = null;
  if (MODE === 'render'){
    ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-vf', `scale=${W}:${H}:flags=lanczos,setsar=1`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '6', '-pix_fmt', 'yuv444p', path.join(out, s.name + '.mp4')],
      { stdio: ['pipe', 'inherit', 'inherit'] });
    put = buf => new Promise(r => ff.stdin.write(buf) ? r() : ff.stdin.once('drain', r));
  }
  const picks = { 0: 'a', [Math.floor((frames - 1) / 2)]: 'b', [frames - 1]: 'c' };
  for (let f = 0; f < frames; f++){ const u = Math.min(1, (frames > 1 ? f / (frames - 1) : 0) / (s.move || 1));   // (the camera done moving at s.move: it holds)
    if (MODE === 'render') await put(await frameOf(s.name, u, f));
    else if (picks[f]) fs.writeFileSync(path.join(out, `${String(k).padStart(2, '0')}-${s.name}-${picks[f]}.jpg`), await frameOf(s.name, u, f));
    else await step(u, f);
    drawn++;
    if (TRAILER && Date.now() - lastWord >= 10000){ lastWord = Date.now(); save(); word(); }
  }
  if (ff){ ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
  await page.evaluate(() => SHOT_END());
  console.log(`  ${s.name.padEnd(10)} ${String(frames).padStart(4)} frames  ${((Date.now() - ts) / 1000).toFixed(1)} s`);
}
if (TRAILER){ save(); const el = (Date.now() - tDraw) / 1000; console.log(`  drew ${drawn}/${ownFrames} frames in ${mins(el)} (${(drawn / el).toFixed(1)} frames/s)`); }
// (everything is written by now: Chrome once went without puppeteer hearing of it, and a finished render waited for ever)
await Promise.race([browser.close(), new Promise(r => setTimeout(r, 15000))]);
process.exit(0);
