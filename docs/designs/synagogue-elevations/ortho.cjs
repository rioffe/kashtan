// orthographic renders of the ?drawn synagogue at each drawing's own scale, for laying over the drawings
const puppeteer = require('/opt/homebrew/lib/node_modules/@mermaid-js/mermaid-cli/node_modules/puppeteer');
const OUT = __dirname + '/overlays/';
const CX = 3.4, CZ = 169, Y0 = 0.143, UF = 19.02;
const V = {   // W, H, metres per pixel, ground row, [camera offset (u, v) from the middle, look direction], the pixel column of the camera's axis
  front: { W: 2212, H: 1659, s: 14.4 / (1478 - 669), gy: 1478, pos: [60, 0], ax: 1106, near: 38.5 },
  rear:  { W: 2212, H: 1659, s: 14.4 / (1478 - 669), gy: 1478, pos: [-60, 0], ax: 1106, near: 40.7 },
  side:  { W: 2576, H: 1449, s: 14.4 / (1250 - 503), gy: 1250, pos: [null, -60], ax: 1288, near: 46.0 },
};
const views = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(V);
(async () => {
  const b = await puppeteer.launch({ headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  for (const k of views){ const v = V[k];
    const p = await b.newPage(); await p.setViewport({ width: v.W, height: v.H, deviceScaleFactor: 1 });
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
    let u = v.pos[0], w = v.pos[1];
    if (u === null) u = UF - (v.ax - 346) * v.s;   // (the side: its front's middle bay at column 346)
    const cam = `${(CX + u * 0.6).toFixed(2)},1.7,${(CZ + w * 0.6).toFixed(2)},0,0`;
    await p.goto(`http://localhost:8765/index.html?s=1.5&tod=0.45&noui&drawn&ortho&cam=${cam}`, { waitUntil: 'load', timeout: 120000 });
    await new Promise(r => setTimeout(r, 9000));
    await p.evaluate(async (v, CX, CZ, Y0, u, w) => {
      const T = await import('https://unpkg.com/three@0.160.0/build/three.module.js');
      const s = v.s, c = new T.OrthographicCamera(-v.ax * s, (v.W - v.ax) * s, v.gy * s, -(v.H - v.gy) * s, v.near, v.near + 60);
      c.position.set(CX + u, Y0, CZ + w); c.lookAt(CX + (v.pos[0] === null ? u : 0), Y0, CZ); c.updateMatrixWorld(); window.__ortho = c; }, v, CX, CZ, Y0, u, w);
    await new Promise(r => setTimeout(r, 2500));
    await p.screenshot({ path: OUT + k + '.png' });
    console.log(k, errs.length ? 'ERRORS ' + errs.join(' | ') : 'ok');
    await p.close(); }
  await b.close(); })();
