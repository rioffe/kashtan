// Screenshots of the game as it was at any commit, at 1920x1080 drawn 2x (3840x2160 PNGs; make_images.py scales them down).
//
//   node snap.mjs pairs.json [--work DIR]
//
// The jobs file:
//   { "jobs": [ { "out": "name", "commit": "71c58fc", "query": "s=1.65&tod=0.42",
//                 "cam": { "p": [x, y, z], "t": [x, y, z], "fov": 55 },   // optional: pin the camera at p looking at t
//                 "pre": 3, "wait": 8,                                     // optional: seconds before / after the camera is set
//                 "js": "...",                                             // optional: code run in the page (window.__T is the game)
//                 "probe": "..." } ] }                                     // optional: evaluate this, print it as JSON, no picture
//
// For each commit, `git show <commit>:index.html` goes to WORK/sites/<commit>/index.html with one hook appended before its last
// </script>: window.__T, a proxy onto the game's module scope (as the trailer's hook), and a wrapper round renderer.render that
// calls window.__lock() just before the main camera draws. With `cam` set, the game's mode becomes 'free' (a mode no movement code
// handles, at every commit) and __lock puts the camera where the job says, every frame. The game itself is never changed.
// The overlay (title, HUD, buttons) is hidden by hiding every element of the body that isn't, or doesn't hold, the canvas: early
// commits have no ?noui.
//
// It runs in real time (wind, falling leaves), so two runs are alike but not identical, unlike the trailer's virtual-clock stills.
// Needs what the trailer needs: Chrome, Node 18+ with puppeteer, Python 3 (for the local server), internet (Three.js from unpkg).
import fs from 'fs';
import net from 'net';
import path from 'path';
import { execSync, spawn } from 'child_process';
import { loadPuppeteer, launch } from '../../../trailer/lib.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const REPO = execSync('git rev-parse --show-toplevel', { cwd: HERE }).toString().trim();
const args = process.argv.slice(2);
const jobsFile = args.find(a => !a.startsWith('--'));
if (!jobsFile){ console.error('usage: node snap.mjs JOBS.json [--work DIR]'); process.exit(2); }
const wi = args.indexOf('--work'), WORK = path.resolve(wi >= 0 ? args[wi + 1] : path.join(HERE, 'work', 'snap'));
const SITES = path.join(WORK, 'sites'), OUT = path.join(WORK, 'out');
const cfg = JSON.parse(fs.readFileSync(jobsFile, 'utf8'));
fs.mkdirSync(SITES, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });

const HOOK = `window.__T = new Proxy({}, { get: (_, k) => { if (typeof k !== 'string') return undefined; try { return eval(k); } catch (e) { return undefined; } }, set: (_, k, v) => { eval(k + ' = v'); return true; } });
{ const __r0 = renderer.render.bind(renderer); renderer.render = (s, c) => { if (window.__lock && c === camera) window.__lock(); __r0(s, c); }; }
`;
function site(commit){
  const dir = path.join(SITES, commit);
  if (fs.existsSync(path.join(dir, 'index.html'))) return;
  fs.mkdirSync(dir, { recursive: true });
  const src = execSync(`git show ${commit}:index.html`, { cwd: REPO, maxBuffer: 1 << 28 }).toString();
  const i = src.lastIndexOf('</script>');
  fs.writeFileSync(path.join(dir, 'index.html'), src.slice(0, i) + HOOK + src.slice(i));
  // (the figurine's .glb, for commits from 16 November on: the current one, which is near enough for a still)
  try { fs.symlinkSync(path.join(REPO, 'models'), path.join(dir, 'models')); } catch (e) {}
}
for (const j of cfg.jobs) site(j.commit);

const port = await new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', SITES], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1200));
const puppeteer = await loadPuppeteer();
const browser = await launch(puppeteer, WORK, 'snap', { width: 1920, height: 1080 });
try {
  for (const j of cfg.jobs){
    const t0 = Date.now();
    const page = await browser.newPage();
    page.on('pageerror', e => console.log(`  [${j.out}] page error:`, e.message.slice(0, 200)));
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 2 });
    await page.goto(`http://127.0.0.1:${port}/${j.commit}/index.html?${j.query}`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__T, { timeout: 180000, polling: 300 });   // (a boolean: puppeteer would probe the proxy for .then)
    await new Promise(r => setTimeout(r, (j.pre ?? 3) * 1000));
    if (j.probe){ console.log(`probe ${j.out}: ${JSON.stringify(await page.evaluate(j.probe))}`); await page.close(); continue; }
    await page.evaluate(j => {
      const T = window.__T;
      for (const el of document.body.children) if (el.tagName !== 'CANVAS' && !el.querySelector('canvas')) el.style.setProperty('display', 'none', 'important');
      if (j.cam){
        T.mode = 'free';
        const [px, py, pz] = j.cam.p, [tx, ty, tz] = j.cam.t;
        window.__lock = () => { const c = T.camera; c.position.set(px, py, pz); c.lookAt(tx, ty, tz); if (j.cam.fov && c.fov !== j.cam.fov){ c.fov = j.cam.fov; c.updateProjectionMatrix(); } };
      }
      if (j.js) (0, eval)(j.js);
    }, j);
    await new Promise(r => setTimeout(r, (j.wait ?? 8) * 1000));
    const pose = await page.evaluate(() => { const c = window.__T.camera, d = new (c.position.constructor)(); c.getWorldDirection(d); const r = v => +v.toFixed(3);
      return { p: [r(c.position.x), r(c.position.y), r(c.position.z)], t: [r(c.position.x + d.x * 10), r(c.position.y + d.y * 10), r(c.position.z + d.z * 10)], fov: c.fov }; });
    await page.screenshot({ path: path.join(OUT, j.out + '.png'), type: 'png' });
    await page.close();
    console.log(`  ${j.out.padEnd(18)} ${((Date.now() - t0) / 1000).toFixed(1)} s   camera ${JSON.stringify(pose)}`);
  }
} finally { await browser.close(); srv.kill(); }
