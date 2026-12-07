// "Watch the Birdie!" (make_photo.py): one October day with my Zenit-3M, the night after it, and the morning after that. Run after shots.js,
// holiday-shots.js and cat-shots.js, whose helpers it uses (world, look, V, vmix, ease, mix, near; CUR; catStart, catPlan, catAt, roofAt,
// follow, jolt). The cut is counted in bars of its music (photo-music.mjs: a foxtrot, 120 a minute, four to the bar, so a bar is 2 s); each
// shot's moments (the camera up, the shutter, the lever, the dials, a print) are in seconds from its own first bar line, so they fall on
// the music's beats.
// Most shots are seen through the Zenit's finder, or show prints, or the album: they are marked dom, and render.mjs takes them off the page
// as it is shown, the game's own overlays over the canvas. The finder is the game's own (#finder: its frame, the dark of the eyepiece round
// it, the frame counter and the dials under it), set here moment by moment as the game would set it, and the eye's view narrowed to the
// lens's as the game narrows it. The prints are the game's own too, taken before the pictures by photo-prints.mjs at the very moment the
// shot's shutter goes (PRINTS, below) and served from prints/; they are dealt over the finder on #pfilm, a layer of the film's own, laid
// out as the game lays out a print large and in the album. The album is the game's (ALBUM), the prints put into its store as the lab would
// have left them, its leaves turned here frame by frame. The darkroom is my room, as the game builds it, with a few things of the film's
// own put into it for the night: a blanket over the window, a red bulb in the desk lamp, an enlarger, three trays, a line to dry the prints.
var PB = 2.0;   // a bar, in seconds
var PH = window.PH || (window.PH = { fired: new Set(), meta: {}, img: {} });
var pt = u => u * CUR.dur - (CUR.lead || 0);   // seconds since the shot's own bar
var ramp = (t, a, b) => clamp01((t - a) / (b - a));
var phEl = id => document.getElementById(id);
var backOut = x => { const c = 1.4; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };   // (a print landing, a little past and back)
var once = k => PH.fired.has(k) ? false : (PH.fired.add(k), true);
var snd = (k, ...a) => { if (A() && T.sfx[k]) T.sfx[k](...a); };   // (the game's own sounds, in the sound pass)
var OCT = 3.3;   // early October: the chestnut gold, the conkers down, the birds still in it

// ---------------- the page: the film's layer and how the game's own overlays are shown in it ----------------
function phCss(){ if (PH.css) return;
  // (the trailer opens the game with noui, every element but the canvas hidden: here the finder, the album and the film's layer are let back in)
  for (const s of document.querySelectorAll('style')) if (s.textContent.includes('body > *:not(canvas)')) s.disabled = true;
  const st = document.createElement('style'); st.id = 'pfilm-css'; st.textContent = `
    body > *:not(canvas):not(#finder):not(#album):not(#lb):not(#pfilm){display:none!important}
    #finder,#finder *,#album,#album *,#lb,#lb *{transition:none!important;animation:none!important}
    #finder .info{font-size:15px}
    #finder .set{transform:translateX(-50%) scale(1.3);transform-origin:50% 0}
    #album{background:radial-gradient(ellipse at 50% 46%,#281f16,#070605 72%)!important}
    #album .hint,#album .nv,#album .x,#lb .x,#lb .bar{display:none!important}
    #lb{background:#060504!important}
    #pfilm{position:fixed;inset:0;z-index:20;pointer-events:none;overflow:hidden}
    #pfilm .bg{position:absolute;inset:0;opacity:0;background:var(--card) #1d1c1a;box-shadow:inset 0 0 18vw rgba(0,0,0,.55)}
    #pfilm .dim{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 45%,rgba(8,7,6,.62),rgba(3,3,3,.9) 75%)}
    #pfilm .pc{position:absolute;left:0;top:0;width:13em;opacity:0;will-change:transform}
    #pfilm .pw{position:relative;filter:drop-shadow(0 .06em .18em rgba(0,0,0,.8))}
    #pfilm .pr{width:13em;height:9em;padding:.5em;box-sizing:border-box;background:#f2eee4}
    #pfilm .pr.c{background:#f6f4ef;border-radius:.06em}
    #pfilm .pr img{display:block;width:12em;height:8em;background:#3a3834}
    #pfilm .cp{font-family:'Marck Script',cursive;font-size:.62em;line-height:1.3;color:rgba(242,238,228,.92);margin-top:.45em;text-align:center;white-space:nowrap;
      text-shadow:0 .03em .12em rgba(0,0,0,.8)}
    #pfilm .lab{font:500 .2em Inter,system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#e8c27a;text-align:center;margin-top:1.3em;white-space:nowrap}
    #pfilm .ex{font:500 .2em Inter,system-ui,sans-serif;letter-spacing:.18em;color:rgba(244,239,230,.66);text-align:center;margin-top:.9em;white-space:nowrap;font-variant-numeric:tabular-nums}
    #pfilm.tall .cp{font-size:.7em}
    #pfilm.tall .lab,#pfilm.tall .ex{font-size:.34em}
    body.phtall #lb .cp{font-size:46px}
    body.phtall #lb .ex{font-size:21px;margin-top:-4px}`;
  document.head.appendChild(st);
  // the deckled edge black and white prints were cut with, as the album has it
  for (const s of document.querySelectorAll('style')) if (s.textContent.startsWith('#album .pr.bw,#lb .pr.bw{clip-path')){ const c = document.createElement('style'); c.textContent = s.textContent.replace('#album .pr.bw,#lb .pr.bw', '#pfilm .pr.bw'); document.head.appendChild(c); }
  const o = document.createElement('div'); o.id = 'pfilm'; o.innerHTML = '<div class="bg"></div><div class="dim"></div>'; document.body.appendChild(o);
  o.classList.toggle('tall', tallF()); document.body.classList.toggle('phtall', tallF());   // (a frame for a phone held upright: the prints larger,
  // and their film and settings lines too; the print large's caption larger)
  o.style.setProperty('--card', getComputedStyle(phEl('album')).getPropertyValue('--card'));   // (the album's black card)
  PH.css = true; }
// the type the finder, the prints and the album are set in, loaded for the language's letters before a frame is taken
async function phFonts(){ const t = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789·/,. ' + 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя' + 'āčēģīķļņšūžĀČĒĢĪĶĻŅŠŪŽ';
  for (const f of ["20px 'Marck Script'", '500 14px Inter', '500 11px Inter', "300 22px 'Cormorant Garamond'", "italic 400 20px 'Cormorant Garamond'"]) await document.fonts.load(f, t);
  await document.fonts.ready; }
// everything of the film's own off: the finder down, the layer empty, the view's lens and detail as they were
function phOff(){ const f = phEl('finder'); if (f){ f.classList.remove('on', 'up'); f.style.opacity = ''; }
  const o = phEl('pfilm'); if (o){ for (const e of o.querySelectorAll('.pc')) e.remove(); o.querySelector('.bg').style.opacity = 0; o.querySelector('.dim').style.opacity = 0; }
  if (PH.lod){ T.lodU.d.value = PH.lod.d; T.lodU.small.value = PH.lod.s; PH.lod = null; } T.renderer.domElement.style.filter = ''; }

// ---------------- the finder ----------------
// the frame as the game lays it out (3:2, as large as fits with room for the caption above and the dials below) and the eye's field of view
// that shows in it just what the Industar-50 sees on a 36 x 24 frame
var fRect = () => { const H = innerHeight, W = innerWidth, h = H <= 500 ? Math.min(H * 0.76, H - 130, (W - 300) / 1.5) : Math.min(H * 0.74, H - 240, W * 0.9 / 1.5); return { w: h * 1.5, h }; };
var fFov = () => 2 * Math.atan(0.24 * innerHeight / fRect().h) * 180 / Math.PI;
var dec1 = v => v.toFixed(1).replace('.', T.LANG === 'en' ? '.' : ',');
// the circle a point at d makes on the film, mm, with the lens at N focused at s (in metres), as the game works it out
var coc = (d, s, N) => 2500 * Math.abs(d - s) / (N * d * (1000 * s - 50));
// the finder as it is at time t, from a shot's program: up and down (when the camera comes to the eye and leaves it), the dials as they
// start (set: the speed, the aperture, by the table or not, and by hand the focusing ring's step), how far off what is in the middle is
// (d: as the lens measured it for the shot's print), and what happens, in order: [time, what, value] (t, N or ring: a dial turned to value;
// clack; wind; bopen, bclose: B held from one to the other). Their sounds (the game's) as their moments pass. As in the game, by the table
// the distance dial shows where the lens finds the middle, dimmed; a turn of any dial goes over to by hand with the ring on that step. By
// hand the view is as soft as the ring and the aperture make the middle, and darker as the lens is stopped down, the whole frame alike
// (blur and brightness on the canvas, following a turn in 0.15 s)
function phFinder(t, F){
  const k = (F.up ? ease(ramp(t, F.up[0], F.up[1])) : 0) * (F.down ? 1 - ease(ramp(t, F.down[0], F.down[1])) : 1), Zn = T.ZENIT;
  const s = { ...F.set }; let n = F.n, mirror = false, b = null, was = null, tc = 0;
  for (const [te, what, v] of F.ev){ if (t < te) break;
    if (what === 't' || what === 'N' || what === 'ring'){ was = { ...s }; tc = te; if (s.auto) s.ring = Zn.ringOf(F.d); s[what] = v; s.auto = false; }
    else if (what === 'clack'){ mirror = true; n++; } else if (what === 'wind') mirror = false;
    else if (what === 'bopen'){ mirror = true; b = t - te; } else if (what === 'bclose'){ b = null; n++; } }
  if (F.up && t >= F.up[0] && once('up')) snd('click');
  F.ev.forEach(([te, what], i) => { if (t >= te && t < te + 0.4 && once('ev' + i)) snd(what === 'clack' || what === 'bopen' ? 'shutter' : what === 'wind' ? 'wind' : what === 'bclose' ? 'click' : 'tick'); });
  const el = phEl('finder'); el.classList.toggle('on', k > 0.002); el.style.opacity = k.toFixed(3); el.classList.toggle('up', mirror);
  let info = `${T.tr(T.FILMS[F.film].name)} · ${Math.min(36, n)}`;
  if (b != null) info += ` · B ${dec1(b)}${T.tr(' s')}`; else if (F.braced && (s.t === 'B' || s.t === 30)) info += ' · ' + T.tr('braced');
  phEl('finfo').textContent = info; phEl('fvT').textContent = s.t === 'B' ? 'B' : '1/' + s.t; phEl('fvN').textContent = T.fNum(s.N);
  phEl('fset').classList.toggle('auto', !!s.auto); phEl('fmode').textContent = T.tr(s.auto ? 'by the table' : 'by hand');
  phEl('fvS').textContent = T.fDist(Zn.ringDist(s.auto ? Zn.ringOf(F.d) : s.ring));
  const glass = q => { const g = q.auto ? 0 : coc(F.d, Zn.ringDist(q.ring), q.N) * fRect().w / 36 / 4; return [g < 0.3 ? 0 : Math.min(g, 12), (q.N / 3.5) ** -0.7]; };
  const [b1, l1] = glass(s), [b0, l0] = was ? glass(was) : [b1, l1], e = was ? ease(ramp(t, tc, tc + 0.15)) : 1;
  const bl = mix(b0, b1, e) * k, br = mix(1, mix(l0, l1, e), k), fl = bl < 0.05 && br > 0.995 ? '' : `blur(${bl.toFixed(2)}px) brightness(${br.toFixed(3)})`;
  if (T.renderer.domElement.style.filter !== fl) T.renderer.domElement.style.filter = fl;
  // the eye's view narrowing to the lens's as the camera comes up (and the near things drawn in full as far as they now look)
  if (!PH.lod) PH.lod = { d: T.lodU.d.value, s: T.lodU.small.value };
  const f = mix(F.fov0 || T.camera.fov, fFov(), k); if (!F.fov0) F.fov0 = T.camera.fov;
  T.camera.fov = f; T.camera.updateProjectionMatrix();
  const zoom = Math.tan(F.fov0 * Math.PI / 360) / Math.tan(f * Math.PI / 360); T.lodU.d.value = PH.lod.d * zoom; T.lodU.small.value = PH.lod.s * zoom;
  return k; }

// ---------------- the prints ----------------
// what the game knows of a print (prints/<id>.json, from photo-prints.mjs) and its picture, decoded before the shot's first frame
async function phPrints(ids){ if (PH.taking) return;   // (photo-prints.mjs taking them: the shot played without them)
  for (const id of ids){ if (!PH.meta[id]) PH.meta[id] = await (await fetch(`prints/${id}.json`)).json();
    if (!PH.img[id]){ const im = new Image(); im.src = `prints/${id}.jpg`; await im.decode(); PH.img[id] = im; } } }
// a print on the film's layer: its picture in its border (the black and white ones deckled), what I wrote under it, and below that, if
// asked, the film it is on or the settings it was taken at, as the game words them
function phCard(id, { film = false, ex = false, cap = true } = {}){ const m = PH.meta[id], bw = T.FILMS[m.film].bw, c = document.createElement('div'); c.className = 'pc';
  c.innerHTML = `<div class="pw"><div class="pr ${bw ? 'bw' : 'c'}"><img alt=""></div></div>` + (cap ? '<div class="cp"></div>' : '') + (film ? '<div class="lab"></div>' : '') + (ex ? '<div class="ex"></div>' : '');
  c.querySelector('img').src = PH.img[id].src;
  if (cap) c.querySelector('.cp').textContent = T.photoCaption(m.meta);
  if (film) c.querySelector('.lab').textContent = T.tr(T.FILMS[m.film].name) + ' · ' + T.tr(bw ? 'black and white' : 'colour');
  if (ex) c.querySelector('.ex').textContent = T.photoSettings(m.meta);
  phEl('pfilm').appendChild(c); return c; }
// a frame for a phone held upright (1080x1920): laid out for the width, the prints would be small, side by side in a band across the
// middle of it, their captions too small to read
var tallF = () => innerHeight > innerWidth * 1.4;
// the prints dealt at their moments: each comes up from below, turning, and lands where it goes (x, y: its middle, in % of the frame's
// width and height; w: its width, in % of the frame's width; r: its tilt; tall: [x, y, w] instead in an upright frame, a print alone
// most of the width, two or three one above another); dim: the view behind darkened from then; bg: the album's black card behind
// them from then
function phDeal(t, D){ const o = phEl('pfilm'), tall = tallF();
  o.querySelector('.dim').style.opacity = D.dim != null ? (0.92 * ease(ramp(t, D.dim, D.dim + 0.45))).toFixed(3) : 0;
  o.querySelector('.bg').style.opacity = D.bg != null ? ease(ramp(t, D.bg, D.bg + 0.3)).toFixed(3) : 0;
  for (const P of D.prints){ if (!PH.img[P.id]) continue; const c = P.el || (P.el = phCard(P.id, P)), a = ramp(t, P.at, P.at + 0.55), e = backOut(a), W = innerWidth, H = innerHeight;
    if (a > 0 && once('deal' + P.id)) snd('page');
    const [px, py, pw] = tall && P.tall ? P.tall : [P.x, P.y, P.w], x = px * W / 100, y = mix(py + 75, py, e) * H / 100, r = mix((P.r || 0) - 16, P.r || 0, e), w = pw * W / 100;
    c.style.fontSize = (w / 13) + 'px'; c.style.opacity = a > 0 ? 1 : 0;
    c.style.transform = `translate(${x - w / 2}px, ${y - w * 9 / 13 / 2}px) rotate(${r}deg) scale(${P.push ? mix(1, 1 + P.push, ramp(t, P.at, CUR.dur)) : 1})`; } }

// ---------------- the darkroom: my room for the night ----------------
var DESK_OFF = ['note', 'calc', 'book', 'fig', 'car'];   // (the table cleared for the enlarger and the trays: the notebook, the calculator, the book, the bather, the Ferrari)
function phDesk(show){ if (!PH.deskThings){ PH.deskThings = []; const V3 = T.V3, box = new T.THREE.Box3(), c = new V3(), sz = new V3();
    const at = DESK_OFF.map(k => T.desk.views[k].t), rad = { note: 0.26, calc: 0.14, book: 0.15, fig: 0.09, car: 0.11 };
    T.room.traverse(o => { if (!o.isMesh) return; box.setFromObject(o); box.getCenter(c); box.getSize(sz); if (c.y > 8.2 || c.y < 7.94 || Math.max(sz.x, sz.z) > 0.45) return;
      if (DESK_OFF.some((k, i) => Math.hypot(c.x - at[i].x, c.z - at[i].z) < rad[k])) PH.deskThings.push(o); }); }
  for (const o of PH.deskThings) o.visible = show; }
// a canvas as a texture (sRGB)
function phTex(c){ const t = new T.THREE.CanvasTexture(c); t.colorSpace = T.THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
// a print on its paper: the picture in a white border, 13 x 9 (as the album's), drawn into a canvas for a texture
function phPaper(id){ const im = PH.img[id], c = document.createElement('canvas'); c.width = 1040; c.height = 720; const g = c.getContext('2d');
  g.fillStyle = '#f2eee4'; g.fillRect(0, 0, 1040, 720); g.drawImage(im, 40, 40, 960, 640); return c; }
async function phDark(){ if (PH.dk) return PH.dk; const TH = T.THREE, g = new TH.Group(); g.name = 'film-darkroom'; g.visible = false; T.scene.add(g);
  await phPrints(['chestnut', 'tree-bw', 'cat', 'chess-35', 'stabu', 'yard', 'fire']);
  const std = (color, r = 0.7, m = 0, o = {}) => new TH.MeshStandardMaterial({ color, roughness: r, metalness: m, ...o });
  const add = (geo, mat, x, y, z, p = g) => { const m = new TH.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, p) => add(new TH.BoxGeometry(w, h, d), mat, x, y, z, p);
  const cyl = (r0, r1, h, mat, x, y, z, p, seg = 28) => add(new TH.CylinderGeometry(r0, r1, h, seg), mat, x, y, z, p);
  // the blanket over the window: a grey-green army blanket, its two dark bands, hung from above the window down past the sill's edge in folds,
  // in front of the sill (it stands 0.2 m out into the room) so that the cactus, the conkers and whatever else is on it are behind it too
  { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#6e6a56'; x.fillRect(0, 0, 512, 512);
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26000; i++){ const v = r(); x.fillStyle = v < 0.5 ? 'rgba(20,20,14,.16)' : 'rgba(150,146,120,.12)'; x.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
    for (const y0 of [46, 430]) { x.fillStyle = 'rgba(28,27,20,.75)'; x.fillRect(0, y0, 512, 16); x.fillRect(0, y0 + 24, 512, 7); }
    const geo = new TH.PlaneGeometry(1.8, 1.97, 44, 32), P = geo.attributes.position;
    for (let i = 0; i < P.count; i++){ const X = P.getX(i), Y = P.getY(i), lo = (0.985 - Y) / 1.97;
      P.setZ(i, 0.022 * Math.sin(X * 8.5 + 1.1) * (0.35 + 0.65 * lo) + 0.008 * Math.sin(X * 23 + Y * 3)); }
    geo.computeVertexNormals();
    const m = add(geo, std(0xffffff, 1, 0, { map: phTex(c), side: TH.DoubleSide }), 5.4, 8.925, -150.68); m.rotation.y = Math.PI; m.name = 'blanket'; }
  // the enlarger, at the far end of the table: its baseboard, the easel with the paper, the column, the head (the lamp house, the
  // negative carrier, the bellows, the lens); its light, when it is on, a cone down to the paper and the negative's picture on it
  const E = { x: 4.66, z: -151.94, y: 7.95 };
  const grey = std('#5f6266', 0.55, 0.35), black = std('#18191b', 0.6, 0.2), chrome = std('#c9ccd0', 0.25, 0.9), lam = std('#cfc9bb', 0.6);
  box(0.36, 0.022, 0.42, lam, E.x, E.y + 0.011, E.z);
  box(0.2, 0.006, 0.25, black, E.x + 0.02, E.y + 0.025, E.z);   // (the easel)
  const paper = box(0.13, 0.002, 0.18, std('#f4f1ea', 0.8), E.x + 0.02, E.y + 0.029, E.z); paper.rotation.y = Math.PI / 2;
  cyl(0.016, 0.016, 0.8, chrome, E.x - 0.15, E.y + 0.42, E.z);
  box(0.06, 0.09, 0.06, grey, E.x - 0.15, E.y + 0.57, E.z); box(0.14, 0.035, 0.045, grey, E.x - 0.07, E.y + 0.57, E.z);
  cyl(0.075, 0.075, 0.12, grey, E.x + 0.02, E.y + 0.68, E.z); cyl(0.05, 0.065, 0.05, grey, E.x + 0.02, E.y + 0.765, E.z); cyl(0.02, 0.02, 0.03, black, E.x + 0.02, E.y + 0.8, E.z, g, 12);
  box(0.16, 0.03, 0.16, black, E.x + 0.02, E.y + 0.605, E.z);
  for (let i = 0; i < 7; i++) box(i % 2 ? 0.094 : 0.104, 0.012, i % 2 ? 0.094 : 0.104, black, E.x + 0.02, E.y + 0.584 - i * 0.012, E.z);
  box(0.085, 0.01, 0.085, grey, E.x + 0.02, E.y + 0.5, E.z); cyl(0.022, 0.024, 0.04, black, E.x + 0.02, E.y + 0.476, E.z); cyl(0.025, 0.025, 0.005, chrome, E.x + 0.02, E.y + 0.454, E.z);
  // its light: a cone from the lens down to the paper, and on the paper the negative's picture, dark for light (a 13 x 9 cm print): the most
  // light where the print will be darkest, the print's tone (as seen) turned over and given back as light
  const lens = new TH.Vector3(E.x + 0.02, E.y + 0.452, E.z), py = E.y + 0.031, hw = 0.06, hd = 0.045;
  const cone = new TH.BufferGeometry(), q = [[-hd, -hw], [hd, -hw], [hd, hw], [-hd, hw]], v = [];
  for (let i = 0; i < 4; i++){ const [a0, b0] = q[i], [a1, b1] = q[(i + 1) % 4]; v.push(lens.x, lens.y, lens.z, lens.x + a0, py, lens.z + b0, lens.x + a1, py, lens.z + b1); }
  cone.setAttribute('position', new TH.Float32BufferAttribute(v, 3));
  const beam = new TH.Mesh(cone, new TH.MeshBasicMaterial({ color: 0xfff0d6, transparent: true, opacity: 0.07, blending: TH.AdditiveBlending, depthWrite: false, side: TH.DoubleSide }));
  beam.visible = false; g.add(beam);
  const negTex = phTex(phPaper('chestnut'));
  const neg = new TH.Mesh(new TH.PlaneGeometry(0.12, 0.08), new TH.ShaderMaterial({ uniforms: { map: { value: negTex }, k: { value: 0 } }, transparent: true, depthWrite: false, blending: TH.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform float k; varying vec2 vUv; void main(){ vec2 uv = vec2(40.0 + vUv.x * 960.0, 40.0 + vUv.y * 640.0) / vec2(1040.0, 720.0); float L = dot(texture2D(map, uv).rgb, vec3(0.299, 0.587, 0.114)), n = pow(1.0 - pow(L, 1.0 / 2.2), 2.2); gl_FragColor = vec4(vec3(1.0, 0.93, 0.82) * (0.08 + 0.92 * n) * k, 1.0); }' }));
  neg.rotation.set(-Math.PI / 2, 0, Math.PI / 2); neg.position.set(lens.x, py + 0.001, lens.z); g.add(neg);
  // the trays: the developer (white), the stop bath (red), the fixer (grey), each 18 x 24 cm, along the front of the table; the liquid in each
  const trays = [['#ece8df', -151.62], ['#b8392b', -151.37], ['#7e8a93', -151.12]].map(([col, z]) => { const t = new TH.Group(); t.position.set(4.95, 7.95, z); g.add(t);
    const m = std(col, 0.35); box(0.18, 0.004, 0.24, m, 0, 0.002, 0, t); box(0.18, 0.036, 0.005, m, 0, 0.018, 0.1175, t); box(0.18, 0.036, 0.005, m, 0, 0.018, -0.1175, t);
    box(0.005, 0.036, 0.24, m, 0.0875, 0.018, 0, t); box(0.005, 0.036, 0.24, m, -0.0875, 0.018, 0, t);
    const liq = add(new TH.PlaneGeometry(0.17, 0.23), std('#100d0b', 0.05, 0, { transparent: true, opacity: 0.26 }), 0, 0.024, 0, t); liq.rotation.x = -Math.PI / 2; return { t, liq }; });
  // the tongs, across the stop bath
  { const bam = std('#c4a46a', 0.6); const a = box(0.011, 0.005, 0.2, bam, 4.93, 7.99, -151.38); a.rotation.y = 0.12; const b = box(0.011, 0.005, 0.2, bam, 4.955, 7.991, -151.38); b.rotation.y = 0.05; }
  // the print in the developer, coming up out of the white: the darks first, then the middle tones (k from 0 to 1); seen under the red lamp
  const dev = new TH.Mesh(new TH.PlaneGeometry(0.13, 0.09), new TH.ShaderMaterial({ uniforms: { map: { value: phTex(phPaper('chestnut')) }, k: { value: 0 }, tint: { value: new TH.Color(1.0, 0.16, 0.1) }, lit: { value: 1.5 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform float k; uniform vec3 tint; uniform float lit; varying vec2 vUv;
      void main(){ float L = dot(texture2D(map, vUv).rgb, vec3(0.299, 0.587, 0.114)), d = 1.0 - L; float a = clamp(k * 1.7 - (1.0 - d) * 0.75, 0.0, 1.0);
        float cur = d * a * a * (3.0 - 2.0 * a); gl_FragColor = vec4(tint * (1.0 - 0.96 * cur) * lit, 1.0); }` }));
  dev.rotation.set(-Math.PI / 2, 0, Math.PI / 2); dev.position.set(0, 0.012, 0); trays[0].t.add(dev);
  // the line across the room, between the bookshelf and the wall over the table, and the prints pegged on it
  const lineZ = -152.62, lineY = 9.42; { const l = cyl(0.0013, 0.0013, 1.9, std('#d9d3c2', 0.8), 5.37, lineY, lineZ, g, 6); l.rotation.z = Math.PI / 2; }
  const hung = ['tree-bw', 'cat', 'stabu', 'chess-35', 'yard', 'fire'].map((id, i) => { const x = 4.66 + i * 0.255, m = add(new TH.PlaneGeometry(0.13, 0.09), std(0xffffff, 0.55, 0, { map: phTex(phPaper(id)), side: TH.DoubleSide }), x, lineY - 0.05, lineZ + 0.003);
    m.rotation.z = (i % 3 - 1) * 0.02; const w = std('#caa877', 0.7); box(0.009, 0.05, 0.011, w, x - 0.045, lineY - 0.012, lineZ, g); box(0.009, 0.05, 0.011, w, x + 0.045, lineY - 0.012, lineZ, g); return m; });
  return PH.dk = { g, beam, neg, dev, trays, hung }; }
// my room at night with all that in it, the desk lamp's bulb a red one; or put away
function phRoomDark(on){ const L = T.deskLamp;
  if (!PH.lampCol) PH.lampCol = { room: T.roomLight.color.clone(), spot: L.spot.color.clone(), bulbE: L.bulbM.emissive.clone(), bulbC: L.bulbM.color.clone() };
  if (PH.dk) PH.dk.g.visible = on; phDesk(!on);
  if (on){ T.roomLight.color.set(0xff2a12); L.spot.color.set(0xff2410); L.bulbM.emissive.set(0xff1800); L.bulbM.color.set(0xff3020); }
  else { T.roomLight.color.copy(PH.lampCol.room); L.spot.color.copy(PH.lampCol.spot); L.bulbM.emissive.copy(PH.lampCol.bulbE); L.bulbM.color.copy(PH.lampCol.bulbC); } }
// the red lamp's light as it is in the shot (the game sets the lamp's lights each frame; this comes after), the night's own light kept out
function phRed(k = 1){ T.roomLight.intensity = 1.9 * k; T.deskLamp.spot.intensity = 2.2 * k; T.hemi.intensity = 0.035; T.lamp.intensity = 0; T.sun.intensity = 0; }   // (the lamp over our door, and the moon: their light reaches the room's walls)

// ---------------- the album ----------------
// the prints put into the game's store, two rolls as the lab leaves them in the morning (printed), and the album opened at its cover
var ROLLS = [{ id: 1, film: 'svema', ids: ['chestnut', 'tree-bw', 'cat', 'birds', 'chess-35', 'chess-11', 'pale', 'dark', 'shaken', 'stabu', 'yard'] },
             { id: 2, film: 'orwo', ids: ['tree-c', 'fire'] }];
async function phAlbum(){ const all = ROLLS.flatMap(r => r.ids); await phPrints(all);
  const st = T.ZENIT.st(); st.rolls = ROLLS.map(r => ({ id: r.id, film: r.film, n: r.ids.length, stage: 'printed', t: Date.now() - 86400e3, pt: Date.now() })); st.seq = 3;
  const blob = async u => (await fetch(u)).blob(); PH.order = [];
  for (const r of ROLLS) for (const id of r.ids){ const m = PH.meta[id];
    if (m.roll !== r.id) throw new Error(`print ${id}: taken on roll ${m.roll}, wanted on ${r.id}`);
    await T.PHOTOS.put({ id: m.roll + ':' + m.n, roll: m.roll, n: m.n, film: m.film, w: m.w, h: m.h, jpeg: await blob(`prints/${id}.jpg`), thumb: await blob(`prints/${id}-t.jpg`), meta: m.meta }); PH.order.push(id); }
  try { localStorage.setItem('kashtan-album-seen', '99'); } catch (e) {}   // (opened at its cover, not at the newest roll)
  await T.ALBUM.open();
  // (upright, the open book as wide as the frame: the game leaves room either side for its ‹ › buttons, which the film hides)
  if (tallF()) phEl('album').style.setProperty('--cm', (innerWidth * 0.98 / 34).toFixed(2) + 'px');
  // every print's picture in at once (the game fetches only those near the open pages)
  for (const pr of document.querySelectorAll('#albk .pr[data-i]')){ const im = pr.querySelector('img'); im.src = `prints/${PH.order[+pr.dataset.i]}-t.jpg`; await im.decode().catch(() => {}); }
  // the game turns to the title page 450 ms after the album opens, and 950 ms later puts the cover it turned under the other leaves: on its
  // own timers, in real time, not on the film's clock, so the second could go off between a frame's leaves being set and its screenshot (the
  // cover gone for that frame, the title leaf alone in its place). Both done before the shot begins: the cover's _t is 0 once the second has
  // gone off, about 1.4 s after the prints are in
  const lf0 = document.querySelector('#albk .lf');
  for (let w = 0; w < 100 && lf0 && lf0._t !== 0; w++) await new Promise(r => setTimeout(r, 50)); }
// the leaves at time t: the turns in order, [leaf, from, to, dir]: a leaf turned over (dir 1, the default) or back (-1) between the two
// times; the book moving to the middle as the cover opens
function phLeaves(t, turns){ const lf = [...document.querySelectorAll('#albk .lf')], bk = phEl('albk'), n = lf.length, p = new Array(n).fill(0);
  for (const [j, a, b, dir = 1] of turns){ if (t < a) continue; const x = ease(ramp(t, a, b)); p[j] = dir > 0 ? x : 1 - x; if (once('leaf' + j + '@' + a)) snd('page'); }
  lf.forEach((l, j) => { const q = p[j]; l.style.transform = `rotateY(${(-180 * q).toFixed(2)}deg)`; l.classList.remove('tn'); l.style.zIndex = q > 0 && q < 1 ? 1000 + j : q >= 1 ? j + 1 : n - j + 1; });
  bk.classList.remove('shut'); bk.style.transform = `translateX(${(-25 * (1 - p[0])).toFixed(2)}%)`; }

// ---------------- the pictures the film shows as prints ----------------
// each taken by photo-prints.mjs: in a shot of the cut at `at` (seconds from its bar: the moment its shutter goes, or B is let go), or in a
// view of its own (setup, cam). On roll 1 (Svema Foto-64, black and white) or roll 2 (ORWO NC 19, colour), frame n; the speed t (seconds),
// the aperture N, by the table (auto) or not, B, braced; by hand the focusing ring's step (the one nearest what is in the middle, as the
// game sets it on going over to by hand: so the settings line under a print has its distance)
var PRINTS = [
  { id: 'chestnut', shot: 'p-window', at: 3.0, roll: 1, n: 1, film: 'svema', t: 1 / 125, N: 11, auto: true, braced: true },
  { id: 'tree-bw', shot: 'p-tree', at: 1.5, roll: 1, n: 2, film: 'svema', t: 1 / 125, N: 11, auto: true, braced: false },
  { id: 'tree-c', shot: 'p-tree', at: 1.5, roll: 2, n: 1, film: 'orwo', t: 1 / 125, N: 11, auto: true, braced: false },
  { id: 'cat', shot: 'p-cat', at: 3.0, roll: 1, n: 3, film: 'svema', t: 1 / 125, N: 11, auto: true, braced: false },
  { id: 'birds', shot: 'p-kick', at: 2.0, roll: 1, n: 4, film: 'svema', t: 1 / 125, N: 11, auto: true, braced: false },
  { id: 'chess-35', shot: 'p-chess', at: 1.0, roll: 1, n: 5, film: 'svema', t: 1 / 30, N: 3.5, auto: false, braced: true, ring: 5 },
  { id: 'chess-11', shot: 'p-chess', at: 4.0, roll: 1, n: 6, film: 'svema', t: 0.5, N: 11, auto: false, braced: true, b: true, ring: 5 },
  // the three that did not come out: at noon wide open and slow (pale), at noon too fast and stopped right down (dark), at dusk on B in my hands (shaken)
  { id: 'pale', roll: 1, n: 7, film: 'svema', t: 1 / 30, N: 3.5, auto: false, braced: false, ring: 23,
    setup(){ world({ S: OCT, tod: 0.52, fov: 36 }); }, cam: () => look(V(-8.1, 1.62, -114), V(9, 5.5, -137)) },
  { id: 'dark', roll: 1, n: 8, film: 'svema', t: 1 / 500, N: 11, auto: false, braced: false, ring: 21,
    setup(){ world({ S: OCT, tod: 0.5, fov: 36 }); }, cam: () => look(V(-7.2, 1.62, -132.2), V(-14.7, 3.3, -131.15)) },
  { id: 'shaken', roll: 1, n: 9, film: 'svema', t: 1.0, N: 8, auto: false, braced: false, b: true, ring: 23,
    setup(){ world({ S: OCT, tod: 0.76, fov: 36 }); }, cam: () => look(V(3.5, 1.62, -127.5), V(12, 5, -137)) },
  { id: 'stabu', shot: 'p-hand', at: 2.5, roll: 1, n: 10, film: 'svema', t: 1.5, N: 3.5, auto: false, braced: false, b: true, ring: 24 },
  { id: 'yard', shot: 'p-sill', at: 6.0, roll: 1, n: 11, film: 'svema', t: 4, N: 3.5, auto: false, braced: true, b: true, ring: 21 },
  { id: 'fire', shot: 'p-fire', at: 2.0, roll: 2, n: 2, film: 'orwo', t: 1, N: 3.5, auto: false, braced: true, b: true, ring: 17 },
];
// photo-prints.mjs: play the shot up to the print's moment on the virtual clock, set the release off, wait for the darkroom
window.PHOTO_TAKE = async (id, s, fps) => { const P = PRINTS.find(p => p.id === id), ms = 1000 / fps; PH.taking = true;
  let warm = P.warm ?? 45;
  if (P.shot){ const i = SHOTS.findIndex(x => x.name === P.shot); await SHOT_BEGIN(i, s); warm = SHOTS[i].warm ?? 45; }
  else { CUR = { bar0: 0, lead: 0, dur: 1 }; PH.fired = new Set(); phOff(); await P.setup(); near(0.05); window.__camLock = () => P.cam(); }
  for (let w = 0, n = Math.round(warm * fps / 30); w < n; w++){ __setU(0, -1); __step(ms); }
  if (P.shot){ const fAt = Math.round((P.at + s.lead) / s.dur * (s.frames - 1)); for (let f = 0; f < fAt; f++){ __setU(f / (s.frames - 1), f); __step(ms); } __setU(fAt / (s.frames - 1), fAt); }
  const key = P.roll + ':' + P.n; await T.PHOTOS.del(key);
  let h = 2166136261; for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);   // (the print's own seed)
  const rnd = Math.random; let a = h >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  T.ZENIT.Z.pending = { roll: P.roll, n: P.n, film: P.film, t: P.t, N: P.N, auto: !!P.auto, braced: !!P.braced, b: !!P.b,
    ...(P.ring != null ? { s: T.ZENIT.ringDist(P.ring), ring: P.ring } : {}) };
  try { __step(ms); } finally { Math.random = rnd; }
  let fr = null; for (let k = 0; k < 600 && !fr; k++){ await new Promise(r => setTimeout(r, 100)); fr = (await T.PHOTOS.roll(P.roll)).find(x => x.id === key); }
  SHOT_END(); PH.taking = false; if (!fr) return null;
  const b64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(b); });
  return { jpeg: await b64(fr.jpeg), thumb: await b64(fr.thumb), meta: fr.meta, film: fr.film, roll: fr.roll, n: fr.n, w: fr.w, h: fr.h }; };

// ---------------- the shots ----------------
var sway = (t, a = 1) => V(Math.sin(t * 0.9) * 0.004 * a, Math.sin(t * 1.3 + 1) * 0.003 * a, 0);   // (the Zenit in my hands, never quite still)
var aimAt = (eye, at, t, a) => look(eye.clone().add(sway(t, a)), at);
var PSHOTS = [
  // ---------------- MORNING ----------------
  // my Zenit on the shelf among the books, on the album; the morning sun from the window across the spines. The title
  { name: 'p-shelf', setup(){ world({ S: OCT, tod: 0.47, fov: 40, mode: 'window', lamp: false }); near(0.01); T.winOpen.target = T.winOpen.v = 1; },
    // (straight at its lens, the way it stands turned a little towards the window, moving in from the room and round to face it)
    cam: u => { const e = ease(u), z = T.desk.views.zenit.t, f = new T.THREE.Vector3(0, 0, 1).applyQuaternion(T.desk.zen.getWorldQuaternion(new T.THREE.Quaternion()));
      f.y = 0; f.normalize(); const sd = V(-f.z, 0, f.x), d = 0.56 - 0.24 * e, a = 0.14 * (1 - e);
      return look(V(z.x + f.x * d + sd.x * a, z.y + 0.06 - 0.035 * e, z.z + f.z * d + sd.z * a), V(z.x, z.y + 0.024, z.z)); } },   // (aimed a little over it: it sits low in the frame, the title over it)
  // at the open window, the chestnut gold: the Zenit up, by the table; the shutter; the print
  { name: 'p-window', dom: true, setup: async () => { world({ S: OCT, tod: 0.45, fov: 55, mode: 'window', lamp: false }); near(0.01); T.winOpen.target = T.winOpen.v = 1;
      await phFonts(); await phPrints(['chestnut']);
      PH.F = { film: 'svema', n: 1, set: { t: 125, N: 11, auto: true }, d: 24.4, up: [0.9, 1.2], ev: [[3.0, 'clack'], [3.45, 'wind']] };
      PH.D = { dim: 3.9, prints: [{ id: 'chestnut', at: 4.0, x: 50, y: 45, w: 40, r: -2, tall: [50, 40, 86] }] }; },
    cam(u){ const t = pt(u); phFinder(t, PH.F); phDeal(t, PH.D); return aimAt(V(5.4, 8.9, -150.28), V(10.6, 10.2, -137), t); } },

  // ---------------- DAY ----------------
  // under the chestnut, looking up the trunk into the gold: the shutter; the print on Svema, then the same on ORWO beside it
  { name: 'p-tree', dom: true, warm: 60, setup: async () => { world({ S: OCT, tod: 0.5, fov: 50 }); near(0.05); await phFonts(); await phPrints(['tree-bw', 'tree-c']);
      PH.F = { film: 'svema', n: 2, set: { t: 125, N: 11, auto: true }, d: 8.96, up: [0.3, 0.6], ev: [[1.5, 'clack'], [1.9, 'wind']] };
      PH.D = { dim: 2.4, prints: [{ id: 'tree-bw', at: 2.5, x: 29, y: 44, w: 36, r: -3, film: true, tall: [46, 23, 70] }, { id: 'tree-c', at: 3.5, x: 71, y: 44, w: 36, r: 2.5, film: true, tall: [54, 58, 70] }] }; },
    cam(u){ const t = pt(u); phFinder(t, PH.F); phDeal(t, PH.D); return aimAt(V(6.4, 1.62, -129.6), V(12, 7.2, -137), t); } },
  // the cat sitting on the garage roof; it gets up and goes along the roof while I am still framing it; the shutter, late; the print: its tail
  { name: 'p-cat', dom: true, setup: async () => { world({ S: OCT, tod: 0.53, fov: 50 }); near(0.05); await phFonts(); await phPrints(['cat']); const E = -12.15;
      catPlan(() => { catStart(roofAt(-104.6, E), Math.PI / 2 + 0.25, 'sit', 'roofs'); T.catPose('sit', 1.7); T.catRoute(roofAt(-104.6, E), roofAt(-111, E), 1.0); T.catPose('sit', 30); });
      PH.F = { film: 'svema', n: 3, set: { t: 125, N: 11, auto: true }, d: 8.99, up: [0.25, 0.55], ev: [[3.0, 'clack'], [3.45, 'wind']] };
      PH.D = { dim: 3.9, prints: [{ id: 'cat', at: 4.0, x: 50, y: 47, w: 40, r: 2, tall: [50, 40, 86] }] }; },
    cam(u){ const t = pt(u); catAt(t); phFinder(t, PH.F); phDeal(t, PH.D); return aimAt(V(-9.9, 1.62, -104.05), V(-12.15, 2.62, -104.6), t); } },
  // I kick the trunk: the thump, the conkers and the leaves down, and the birds out of the crown all at once; the Zenit up as they go, the
  // shutter; down again, watching them away over the yard
  { name: 'p-kick', dom: true, warm: 30, setup: async () => { world({ S: OCT, tod: 0.5, fov: 58 }); near(0.05); await phFonts();
      // (every bird in the tree, sitting on the crown's tips on my side of it, high up)
      const tips = T.tree.tips.filter(q => q.p.y > 10.5).sort((a, b) => Math.atan2(a.p.x, a.p.z) - Math.atan2(b.p.x, b.p.z));
      T.BIRDS.forEach((b, i) => { const q = tips[Math.floor((i + 0.5) / T.BIRDS.length * tips.length)]; b.state = 'perch'; b.perch = true; b.timer = 999; b.vel.set(0, 0, 0); b.p.copy(q.p).add(T.TREE); b.g.position.copy(b.p); });
      PH.kicked = false;
      PH.F = { film: 'svema', n: 4, set: { t: 125, N: 11, auto: true }, d: 16.2, up: [1.25, 1.5], down: [3.7, 4.0], ev: [[2.0, 'clack'], [2.4, 'wind']] }; },
    cam(u){ const t = pt(u);
      if (t >= 0.5 && !PH.kicked){ PH.kicked = true; const m = T.mode; T.mode = 'climb'; T.shake(); T.mode = m;   // (shake() lets the trunk be kicked from up the tree too: no matter where I stand)
        // (and the birds all burst out of the crown at once, down towards me, each at a point a few metres in front of the lens and
        // somewhere in its frame, so they are on the picture large against the leaves and the sky, rather than off over the yard behind
        // me as the game sends them; they get there only after the shutter has gone)
        const E = V(12.9, 1.6, -128.6), A = vmix(V(12.3, 8.6, -137), V(12.6, 13.5, -133), 0.6), C = new T.THREE.PerspectiveCamera(27, 1.5, 0.1, 100);
        C.position.copy(E); C.lookAt(A); C.updateMatrixWorld(); C.updateProjectionMatrix();
        T.BIRDS.forEach((b, i) => { const x = -0.8 + 1.6 * ((i * 0.618 + 0.1) % 1), y = -0.45 + 1.25 * ((i * 0.382 + 0.3) % 1), d = 7 + 3 * ((i * 0.7) % 1);
          const dir = V(x, y, 0.5).unproject(C).sub(E).normalize();
          b.state = 'fly'; b.perch = false; b.timer = 8; b.tgt.copy(E).addScaledVector(dir, d); b.vel.set(0, 2, 0); }); }
      phFinder(t, PH.F); const eye = V(12.9, 1.6, -128.6).add(jolt(t, 0.5));
      return look(eye.add(sway(t)), vmix(V(12.3, 8.6, -137), V(12.6, 13.5, -133), ease(ramp(t, 1.0, 1.4)) * 0.6 + ease(ramp(t, 3.8, 6)) * 0.4)); } },
  // sitting on the sofa by Dad's chessboard, close: wide open at 1/30, the finder up soft, the focusing ring at 2.2 m; turned to the board
  // four steps at a click (Shift and ]), 1.4 m, 1.04 m, 0.82 m, on the eighth notes, and the board coming up sharp; the shutter; the
  // aperture stopped down click by click to f/11, the finder darkening, the speed to B, and held half a second; the two prints side by
  // side, how much of the board each has sharp
  { name: 'p-chess', dom: true, setup: async () => { world({ S: OCT, tod: 0.5, fov: 50, mode: 'window', lamp: false }); near(0.01); T.CHESS.reset && T.CHESS.reset(); await phFonts(); await phPrints(['chess-35', 'chess-11']);
      PH.F = { film: 'svema', n: 5, set: { t: 30, N: 3.5, auto: false, ring: 17 }, d: 0.8, braced: true, up: [0, 0.2],
        ev: [[0.25, 'ring', 13], [0.5, 'ring', 9], [0.75, 'ring', 5], [1.0, 'clack'], [1.4, 'wind'], [2.0, 'N', 4], [2.25, 'N', 5.6], [2.5, 'N', 8], [2.75, 'N', 11], [3.0, 't', 'B'], [3.5, 'bopen'], [4.0, 'bclose'], [4.45, 'wind']] };
      PH.D = { dim: 4.9, prints: [{ id: 'chess-35', at: 5.0, x: 29, y: 43, w: 36, r: -2.5, ex: true, tall: [46, 23, 70] }, { id: 'chess-11', at: 5.6, x: 71, y: 43, w: 36, r: 2, ex: true, tall: [54, 58, 70] }] }; },
    cam(u){ const t = pt(u); phFinder(t, PH.F); phDeal(t, PH.D); const c = T.desk.views.chess.t; return aimAt(V(c.x + 0.43, c.y + 0.16, c.z + 0.42), V(c.x - 0.03, c.y + 0.03, c.z - 0.03), t, 0.5); } },
  // three prints dealt onto the album's black card, one to a bar: pale, dark, shaken. The film's line
  { name: 'p-bad', dom: true, setup: async () => { world({ S: OCT, tod: 0.55, fov: 50, mode: 'window', lamp: false }); near(0.01); await phFonts(); await phPrints(['pale', 'dark', 'shaken']);
      PH.D = { bg: -1, prints: [{ id: 'pale', at: 0.2, x: 21, y: 40, w: 28, r: -4, ex: true, tall: [44, 16, 48] }, { id: 'dark', at: 1.2, x: 50, y: 37, w: 28, r: 1.5, ex: true, tall: [56, 40, 48] }, { id: 'shaken', at: 2.2, x: 79, y: 41, w: 28, r: 4, ex: true, tall: [44, 64, 48] }] }; },
    cam(u){ const t = pt(u); phDeal(t, PH.D); return look(V(5.4, 8.8, -153), V(5.4, 8.6, -150)); } },

  // ---------------- NIGHT, ON B ----------------
  // dusk on Stabu, the street lamps coming on: the Zenit up, the speed turned down 125, 60, 30, B, and the lens opened up to f/3.5. The game's line
  { name: 'p-dusk', dom: true, setup: async () => { world({ S: OCT, tod: 0.775, fov: 52 }); near(0.05); await phFonts();
      PH.F = { film: 'svema', n: 10, set: { t: 125, N: 11, auto: false, ring: 24 }, d: 158, up: [0.2, 0.5],
        ev: [[1.0, 't', 60], [1.5, 't', 30], [2.0, 't', 'B'], [2.5, 'N', 8], [2.75, 'N', 5.6], [3.0, 'N', 4], [3.25, 'N', 3.5]] }; },
    cam(u){ const t = pt(u); phFinder(t, PH.F); return aimAt(V(-13.5, 1.62, -36.4), V(20, 5.2, -37.6), t); } },
  // under the street lamps, B held a second and a half in my hands, the counter running; the print: the lamps drawn in loops. The game's line
  { name: 'p-hand', dom: true, setup: async () => { world({ S: OCT, tod: 0.9, fov: 52 }); near(0.05); await phFonts(); await phPrints(['stabu']);
      PH.F = { film: 'svema', n: 10, set: { t: 'B', N: 3.5, auto: false, ring: 24 }, d: 158, up: [0.2, 0.5], ev: [[1.0, 'bopen'], [2.5, 'bclose'], [3.0, 'wind']] };
      PH.D = { dim: 3.4, prints: [{ id: 'stabu', at: 3.5, x: 50, y: 46, w: 40, r: -1.5, tall: [50, 40, 86] }] }; },
    cam(u){ const t = pt(u); phFinder(t, PH.F); phDeal(t, PH.D); return aimAt(V(-14, 1.62, -36.6), V(20, 6.2, -37.6), t); } },
  // at my window at night, rested on the sill: B held four seconds (the music holds its breath), the counter running in the dark of the
  // finder; the print: the yard by night, sharp
  { name: 'p-sill', dom: true, setup: async () => { world({ S: OCT, tod: 0.9, fov: 55, mode: 'window', lamp: false }); near(0.01); T.winOpen.target = T.winOpen.v = 1; await phFonts(); await phPrints(['yard']);
      PH.F = { film: 'svema', n: 11, set: { t: 'B', N: 3.5, auto: false, ring: 21 }, d: 4.87, braced: true, up: [0.4, 0.7], ev: [[2.0, 'bopen'], [6.0, 'bclose'], [6.5, 'wind']] };
      PH.D = { dim: 6.9, prints: [{ id: 'yard', at: 7.0, x: 50, y: 45, w: 42, r: 1.5, push: 0.03, tall: [50, 40, 86] }] }; },
    cam(u){ const t = pt(u); phFinder(t, PH.F); phDeal(t, PH.D); return look(V(5.38, 8.8, -150.3), V(11.5, 5.0, -128)); } },
  // lying in the grass by the fire, on ORWO: B, a second; the print in colour
  { name: 'p-fire', dom: true, warm: 90, setup: async () => { world({ S: OCT, tod: 0.885, fov: 50 }); near(0.03); await phFonts(); await phPrints(['fire']);
      const F = T.fire; T.nutsHeld = 12; F.on = F.lit = true; F.t = 20; F.flameK = 1; F.emberK = 1; F.roastT = 999; for (let i = 0; i < 200; i++) T.updateFire(1 / 30, i / 30, 0);
      PH.F = { film: 'orwo', n: 2, set: { t: 'B', N: 3.5, auto: false, ring: 17 }, d: 2.14, braced: true, up: [0.2, 0.5], ev: [[1.0, 'bopen'], [2.0, 'bclose'], [2.5, 'wind']] };
      PH.D = { dim: 2.9, prints: [{ id: 'fire', at: 3.0, x: 50, y: 46, w: 40, r: -2, tall: [50, 40, 86] }] }; },
    cam(u){ const t = pt(u); phFinder(t, PH.F); phDeal(t, PH.D); return look(V(6.72, 0.32, -127.55), V(7.85, 0.62, -129.55)); } },

  // ---------------- THAT NIGHT ----------------
  // my room made a darkroom: the blanket over the window, the red lamp, the enlarger and the trays on the table. The film's line
  { name: 'p-dark1', setup: async () => { world({ S: OCT + 0.004, tod: 0.94, fov: 56, mode: 'window', lamp: true }); near(0.01); await phDark(); phRoomDark(true); },
    cam: u => { phRed(); const e = ease(u); return look(vmix(V(5.75, 8.82, -154.55), V(5.62, 8.74, -153.85), e), V(5.0, 8.35, -151.2)); } },
  // the enlarger: its lamp on for a few seconds, the negative's picture on the paper
  { name: 'p-dark2', setup: async () => { world({ S: OCT + 0.004, tod: 0.94, fov: 44, mode: 'window', lamp: true }); near(0.01); await phDark(); phRoomDark(true); },
    cam(u){ const t = pt(u), on = t > 0.6 && t < 3.3; if (t > 0.6 && once('on')) snd('click'); if (t > 3.3 && once('off')) snd('click');
      PH.dk.beam.visible = on; PH.dk.neg.material.uniforms.k.value = on ? 1 : 0; phRed(on ? 0.55 : 1);
      const e = ease(u); return look(vmix(V(5.3, 8.5, -152.42), V(5.2, 8.42, -152.3), e), V(4.68, 8.12, -151.94)); } },
  // the paper in the developer: the picture comes up out of the white, the darks first; the tray rocked, the liquid moving over it
  { name: 'p-dark3', setup: async () => { world({ S: OCT + 0.004, tod: 0.94, fov: 34, mode: 'window', lamp: true }); near(0.01); await phDark(); phRoomDark(true); PH.dk.dev.material.uniforms.k.value = 0; },
    cam(u){ const t = pt(u); phRed(); const D = PH.dk; D.dev.material.uniforms.k.value = ease(ramp(t, 0.4, 4.6));
      D.trays[0].liq.rotation.set(-Math.PI / 2 + Math.sin(t * 2.6) * 0.018, Math.sin(t * 2.6 + 1.2) * 0.012, 0); D.trays[0].t.rotation.z = Math.sin(t * 2.6) * 0.012;
      const e = ease(u); return look(vmix(V(5.24, 8.34, -151.46), V(5.14, 8.26, -151.52), e), V(4.95, 7.96, -151.62)); } },
  // the prints pegged on the line across the room to dry, in the red light
  { name: 'p-dry', setup: async () => { world({ S: OCT + 0.004, tod: 0.945, fov: 40, mode: 'window', lamp: true }); near(0.01); await phDark(); phRoomDark(true); },
    cam: u => { phRed(1.7); const e = ease(u); return look(vmix(V(4.85, 9.28, -151.95), V(5.6, 9.3, -152.0), e), vmix(V(4.75, 9.34, -152.62), V(5.8, 9.35, -152.62), e)); } },

  // ---------------- THE MORNING AFTER ----------------
  // the blanket down, the sun in: my Zenit back on the shelf, on the album. The game's line
  { name: 'p-morning', setup(){ world({ S: OCT + 0.01, tod: 0.42, fov: 46, mode: 'window', lamp: false }); near(0.01); T.winOpen.target = T.winOpen.v = 1; },
    cam: u => { const e = ease(u), z = T.desk.views.zenit.t; return look(vmix(V(5.2, 8.8, -151.0), V(5.55, 8.7, -151.6), e), vmix(V(6.25, 8.45, -152.2), V(z.x, z.y + 0.01, z.z), e)); } },
  // the album: the cover opens on its title page; a leaf: the first roll's first prints; another: the chessboard and two that did not come
  // out; back a leaf, to the birds
  { name: 'p-album', dom: true, setup: async () => { world({ S: OCT + 0.01, tod: 0.43, fov: 46, mode: 'window', lamp: false }); near(0.01); await phFonts(); await phAlbum(); },
    cam(u){ const t = pt(u); phLeaves(t, [[0, 0.5, 1.4], [1, 2.6, 3.5], [2, 4.6, 5.5], [2, 6.3, 7.2, -1]]); return look(V(5.4, 8.8, -153), V(5.4, 8.6, -150)); } },
  // the birds, large
  { name: 'p-birds', dom: true, setup: async () => { world({ S: OCT + 0.01, tod: 0.43, fov: 46, mode: 'window', lamp: false }); near(0.01); await phFonts(); await phAlbum();
      phLeaves(0, [[0, -2, -1], [1, -2, -1]]); T.ALBUM.show(PH.order.indexOf('birds')); await phEl('lbi').decode().catch(() => {}); },
    cam(u){ const t = pt(u), w = phEl('lb').querySelector('.pw'); w.style.transform = `scale(${mix(1, 1.045, ease(u)).toFixed(4)})`; return look(V(5.4, 8.8, -153), V(5.4, 8.6, -150)); } },
  // the chestnut in the afternoon sun, the birds back in it. The end card
  { name: 'p-end', warm: 90, setup(){ world({ S: OCT + 0.01, tod: 0.62, fov: 46 }); near(0.05);
      T.BIRDS.forEach(b => { b.state = 'fly'; b.p.set(T.TREE.x + (Math.random() - 0.5) * 24, 8 + Math.random() * 10, T.TREE.z + (Math.random() - 0.3) * 20); T.birdTarget(b); }); },
    cam: u => { const e = ease(u); return look(vmix(V(-1.5, 1.7, -119.5), V(-0.6, 1.75, -120.8), e), V(11, 9.5, -137)); } },
];
SHOTS = SHOTS.concat(PSHOTS);
window.SHOT_BEGIN = async (i, s) => { if (s) CUR = s; const sh = SHOTS[i]; PH.fired = new Set(); PH.F = PH.D = null; window.__catFreeze = true; CAT.tPrev = null; CAT.t = null;
  phCss(); phOff(); if (PH.dk) phRoomDark(false); if (T.ALBUM.on){ T.ALBUM.close(); T.ALBUM.close(); }
  await sh.setup();
  window.__camLock = sh.cam ? () => { const tt = ct(U.u); CAT.dtc = CAT.tPrev == null ? 1 / 30 : Math.max(0, tt - CAT.tPrev); CAT.tPrev = tt; return sh.cam(U.u, U.f); } : null; };
window.SHOT_END = () => { T.keys.clear(); T.mode = 'free'; near(0.1); T.winOpen.target = T.winOpen.v = 0; phOff(); if (PH.dk) phRoomDark(false);
  if (T.ALBUM.on){ T.ALBUM.close(); T.ALBUM.close(); } const w = phEl('lb').querySelector('.pw'); if (w) w.style.transform = ''; };
