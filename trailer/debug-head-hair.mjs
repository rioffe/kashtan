#!/usr/bin/env node
// debug-head-hair.mjs — serve the game + the head/hair debug page, and open it in the browser.
// The page builds the rider's head (face, hat, eyes, glasses) and strand hair in its own scene, and lets
// you tune their appearance live: every slider sets a parameter (FACE.params / HAIR.params) and rebuilds.
// Paste the tuned values back into holiday-shots.js / hair.js when they look right (the page's "Copy" button
// prints the block). The films use the defaults in the code, so nothing changes until you copy.
import fs from 'fs';
import path from 'path';
import net from 'net';
import { spawn } from 'child_process';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const GAME = path.dirname(HERE);   // the game: ../index.html and ../models/
const WORK = path.join(HERE, 'work', 'head-hair-debug');
const SITE = path.join(WORK, 'site');

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}

fs.rmSync(SITE, { recursive: true, force: true });
fs.mkdirSync(SITE, { recursive: true });

const src = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8');
const anchor = 'setLang(LANG); updateNutHUD(); syncButtons(); frame();';
if (src.split(anchor).length - 1 !== 1) throw new Error('index.html has changed where the trailer hooks in');
const hook = "window.__T = new Proxy({}, { get: (_, k) => typeof k === 'string' ? eval(k) : undefined, "
  + "set: (_, k, __v) => { eval(k + ' = __v'); return true; } });\n";
fs.writeFileSync(path.join(SITE, 'index.html'), src.replace(anchor, hook + anchor));
fs.symlinkSync(path.join(GAME, 'models'), path.join(SITE, 'models'));
// the shots the head and hair are built from: the game's own, plus the strand hair
fs.writeFileSync(path.join(SITE, 'debug-shots.js'),
  fs.readFileSync(path.join(HERE, 'shots.js'), 'utf8') + '\n' +
  fs.readFileSync(path.join(HERE, 'holiday-shots.js'), 'utf8') + '\n' +
  fs.readFileSync(path.join(HERE, 'hair.js'), 'utf8'));
fs.copyFileSync(path.join(HERE, 'debug-head-hair.html'), path.join(SITE, 'debug.html'));

const port = await freePort();
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', SITE], { stdio: 'ignore' });
process.on('SIGINT', () => { srv.kill(); process.exit(0); });
process.on('SIGTERM', () => { srv.kill(); process.exit(0); });

// wait for the server to accept connections
for (let i = 0; i < 100; i++) {
  try {
    await new Promise((resolve, reject) => {
      const c = net.connect(port, '127.0.0.1');
      c.once('connect', () => { c.end(); resolve(); });
      c.once('error', reject);
    });
    break;
  } catch (e) {
    await new Promise(r => setTimeout(r, 100));
    if (i === 99) { srv.kill(); throw new Error('could not serve the game'); }
  }
}

const url = `http://127.0.0.1:${port}/debug.html`;
spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
console.log(`debug: ${url}`);
console.log('close the browser tab when done, or Ctrl-C here to stop the server');

setInterval(() => {}, 1000);
