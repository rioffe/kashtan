// shared by render.mjs, audio.mjs and cards.mjs: the plan make_trailer.py wrote, puppeteer, Chrome
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { pathToFileURL } from 'url';

export const HERE = path.dirname(new URL(import.meta.url).pathname);

// the plan: make_trailer.py writes it into the work folder; every script takes that folder as its last argument
export function loadPlan(work){
  const file = path.join(work, 'plan.json');
  if (!fs.existsSync(file)) throw new Error(`no ${file}: run make_trailer.py, which writes it`);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// puppeteer from a local node_modules if there is one, else the global install (npm i -g puppeteer)
export async function loadPuppeteer(){
  try { return (await import('puppeteer')).default; } catch (e) {}
  const root = execSync('npm root -g').toString().trim();
  return (await import(pathToFileURL(path.join(root, 'puppeteer/lib/puppeteer/puppeteer.js')).href)).default;
}

// Chrome itself (its GPU: Metal on a Mac); CHROME=/path/to/chrome to use another
export const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// (--force-gpu-mem-available-mb: the page's tiles may take 4 GB rather than Chrome's 512 MB, or 1 GB on a 4K screen. A frame taken off the
// page at 5160x2160 is drawn at 8875x3715, and each of the film's full-screen overlays (the finder's surround, a print, the album) is then
// 132 MB of tiles: past the budget some were never drawn, and the screenshot showed the game's canvas through them, in strips)
export async function launch(puppeteer, work, tag, { width, height }){
  return puppeteer.launch({ executablePath: CHROME, headless: 'new', protocolTimeout: 900000,
    args: ['--use-angle=metal', '--ignore-gpu-blocklist', `--window-size=${width},${height}`, '--force-gpu-mem-available-mb=4096',
      '--user-data-dir=' + path.join(work, 'chrome-' + tag), '--autoplay-policy=no-user-gesture-required'] });
}

// open the patched game, skip its title screen, and wait for it to settle (the bather, the shaders, the textures). The cat is the one
// modelled in the game (?oldcat), as every film was made with, unless the plan asks for the new one (newCat: models/cat.glb, waited for)
// The synagogue is the one the game had before (?oldsyn), as every film was made with, its paths laid to it, unless the plan asks for the
// game's own (newSyn) or the Meshy one (meshy: ?meshy, models/synagogue-meshy.glb, waited for;
// meshyHQ too: &meshyhq, the full model, models/synagogue-meshy-hq.glb).
// The synagogue's ark is the one built in the game (?oldark), as every film was made with, unless the plan asks for the game's own, the
// Meshy model (meshyArk: ?meshyark, models/ark-meshy.glb, waited for; a number, its height in metres, else the game's 7.9; meshyArkHQ:
// ?meshyark-hq, the full model, models/ark-meshy-hq.glb; arkMah: &arkmah=K, its wood K of the way to the hall's mahogany, where the game
// takes it all the way; false: &noarkmah, Meshy's own red wood)
export async function openGame(page, plan, { quiet = false } = {}){
  page.on('pageerror', e => console.log('page error:', e.message));
  if (!quiet) page.on('console', m => { const t = m.text(); if (/error/i.test(t) && !/GPU stall/.test(t)) console.log('page:', t.slice(0, 300)); });
  const ark = plan.meshyArk ? `&meshyark${plan.meshyArkHQ ? '-hq' : ''}${typeof plan.meshyArk === 'number' ? '=' + plan.meshyArk : ''}${plan.arkMah === false ? '&noarkmah' : plan.arkMah != null ? '&arkmah=' + plan.arkMah : ''}` : '&oldark';
  await page.goto(`http://127.0.0.1:${plan.port}/index.html?s=1.62&tod=0.36&noui${plan.lang ? '&lang=' + plan.lang : ''}${plan.newCat ? '' : '&oldcat'}${plan.meshy ? '&meshy=' + plan.meshy : plan.newSyn ? '' : '&oldsyn'}${plan.meshy && plan.meshyHQ ? '&meshyhq' : ''}${ark}`, { waitUntil: 'load', timeout: 600000 });
  await page.waitForFunction(() => window.__T && window.__T.started, { timeout: 600000, polling: 500 });
  if (plan.newCat){
    await page.waitForFunction(() => !window.__T.cat.loading, { timeout: 600000, polling: 250 });
    if (!await page.evaluate(() => !!window.__T.cat.model)) throw new Error('--new-cat: the cat\'s model (models/cat.glb) did not load; make it with tools/cat_export.py (see its docstring)');
  }
  if (plan.meshy){
    await page.waitForFunction(() => window.__T.SYN.meshy && !window.__T.SYN.meshy.loading, { timeout: 600000, polling: 250 });
    if (!await page.evaluate(() => !!window.__T.SYN.meshy.model)) throw new Error(`--meshy: the Meshy synagogue (${await page.evaluate(() => window.__T.SYN.meshy.file)}) did not load (models/synagogue-meshy-hq.glb is not in the repository: see the ?meshy note in index.html)`);
  }
  if (plan.meshyArk){
    await page.waitForFunction(() => window.__T.SYN.ark && !window.__T.SYN.ark.loading, { timeout: 600000, polling: 250 });
    if (!await page.evaluate(() => !!window.__T.SYN.ark.model)) throw new Error(`--meshyark: the Meshy ark (${await page.evaluate(() => window.__T.SYN.ark.file)}) did not load (models/ark-meshy-hq.glb is not in the repository: see the ark's note over ARKM in index.html)`);
  }
  await new Promise(r => setTimeout(r, 6000));
}

// the virtual clock (render.mjs, photo-prints.mjs): performance.now and requestAnimationFrame belong to us once __vtOn() is called
export const SHIM = `(() => {
  const rNow = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window);
  let virt = false, base = 0, vt = 0, q = [];
  const waiting = new Set();
  performance.now = () => virt ? base + vt : rNow();
  // (each real request runs at most once: those still waiting when the virtual clock takes over are handed to it, so the first step
  // draws a frame instead of waiting on the browser's own clock, and does not run twice if that fires after all)
  window.requestAnimationFrame = cb => { if (virt){ q.push(cb); return q.length; } const once = t => { if (waiting.delete(once)) cb(t); }; waiting.add(once); return rRAF(once); };
  window.__vtOn = () => { base = rNow(); vt = 0; virt = true; q.push(...waiting); };
  window.__step = ms => { vt += ms; const c = q; q = []; const t = base + vt; for (const f of c) f(t); };
})();`;
