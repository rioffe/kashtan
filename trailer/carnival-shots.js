// "Carnival in Kashtan" (make_carnival.py): New Year's Eve, 1984, in the yard. Run after shots.js and holiday-shots.js, whose helpers it
// uses (world, look, V, vmix, ease, mix, near, A; the sixteen snowmen at SPOTS, men, poseMan; the New Year trees in the windows, CUR).
// The cut is counted in bars of its music (carnival-music.mjs), and a bar is one second throughout: the polka and the galop in 2/4 at 120
// a minute, the waltz in 3/4 at 180. So the music's time in seconds is its bar count, bar 1 at 0.
// The whole carnival is one performance, a pure function of the music's time (tm): where each snowman is and how it dances (manP), where
// each cat is and what it does (catAt), what is hung up and lit (the props). The shots are only cameras on it, so it goes on across the cuts
// and a shot is the same alone as in the film.
var CV = window.CV || (window.CV = {});
var FREEZE = 104;                                                  // bar 105: the band stops dead, and so does everything
var tm = u => CUR.bar0 - (CUR.lead || 0) + u * CUR.dur;            // the music's time at u
var s01 = x => { x = clampV(x, 0, 1); return x * x * (3 - 2 * x); };
var bump = (t, c, w) => Math.exp(-((t - c) / w) * ((t - c) / w));
var rngC = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
var sgnPow = (x, p) => Math.sign(x) * Math.pow(Math.abs(x), p);
var NIGHT = { S: 0.42, tod: 0.9, weather: 'rain' };              // (deep winter: the weather 'rain' is snow; every window lit, see lit())

// ================================================================ the snowmen
// The holiday film's sixteen, where they were built: the yard's eight (three before the door, five about the yard) and the lane's eight.
// The yard's are dressed by the confetti in paper costumes and dance the polka where they stand, then pair off and spin; the smallest of
// them, the first I built (D3), loses his nose. The lane's eight, in long striped scarves, hop up the lane into a row across the yard,
// the chestnut at its end: the chorus line, and the keys the cats play. Then all sixteen waltz round the chestnut, and gallop.
var ROWK = ['L8', 'L7', 'L6', 'L5', 'L4', 'L3', 'L2', 'L1'];   // the row, left to right from the lane's end: F G A Bb C D E F, the xylophone
var ROWX = i => 0.2 + 1.4 * i, ROWZ = -137.4;
var NOTE = { 65: 0, 67: 1, 69: 2, 70: 3, 72: 4, 74: 5, 76: 6, 77: 7 };   // (a note's slot: F4 G4 A4 Bb4 C5 D5 E5 F5)
// the pairs [a, b, x, z]: a on the west, b on the east (each coming from its own side: none crosses the other), a turn each on the second
// strain's long notes, in this order
var PAIRS = [['S2', 'D4', -0.6, -142.6], ['S1', 'D1', 8.6, -143.6], ['D5', 'S3', -7.4, -142.8], ['D2', 'D3', -8.4, -123.3]];
var SPIN = { 0: 28, 1: 30, 2: 32, 3: 34 };
var SPINCAM = [[0.35, 4.4], [-0.35, 4.4], [0.4, 4.4], [0.55, 4.2]];
var FACE3 = { x: -8.75, z: -127.4 };   // (cv-little: where the little one and his partner turn to face, from bar 37; just past the camera)   // (cv-spin: each pair's view, the angle round them from the south, and how far)
var LITTLE = 'D3', NOSE_OFF = 39.5, NOSE_ON = 107;
// the ring round the chestnut, at the end of the galop exactly where it started (a third of the way round in the waltz, two thirds in the
// galop), the little one due south of the trunk, under the twig the carrot hangs from
var RINGC = { x: 11.7, z: -137.2 }, RINGR = 4.9, RING0 = 0;
// (each takes the place nearest where it comes from, all told: the least sum of the squared ways, the little one kept due south. So the
// ways to the ring cross as little as they can)
var RINGK = ['D3', 'L5', 'L4', 'L3', 'L1', 'L2', 'D1', 'S1', 'D4', 'S2', 'S3', 'D5', 'L8', 'L7', 'D2', 'L6'];
// what each is dressed in, and when (the seven on the celesta's notes, seen; the rest about then)
var DRESS = { S3: ['pirate', 5.0], S2: ['shako', 5.5], D4: ['snowflake', 5.75], S1: ['crown', 6.0], D3: ['mask', 6.5], D1: ['bunny', 6.75], D2: ['moroz', 7.0], D5: ['saucepan', 5.9],
  L1: ['scarf', 6.15], L2: ['scarf', 6.35], L3: ['scarf', 6.6], L4: ['scarf', 6.9], L5: ['scarf', 7.15], L6: ['scarf', 7.3], L7: ['scarf', 7.45], L8: ['scarf', 7.6] };
var SCARF = { L1: ['#c8202a', '#f4efe6'], L2: ['#1d4f9c', '#f2c21b'], L3: ['#2a7a3b', '#f4efe6'], L4: ['#c8202a', '#1d4f9c'],
  L5: ['#f2c21b', '#c8202a'], L6: ['#7a2a8a', '#f4efe6'], L7: ['#c8202a', '#2a7a3b'], L8: ['#1d4f9c', '#f4efe6'] };

// each snowman as built (its balls and things where the game's update puts them), cached; what each thing is; how high its top is
function smBase(sm){ if (sm.cb) return sm.cb; sm.posed = -1; poseMan(sm, 1); sm.g.position.set(0, 0, 0); sm.g.rotation.set(0, 0, 0); sm.g.updateMatrixWorld(true);
  sm.cb = { balls: sm.balls.map(b => ({ p: b.position.clone(), s: b.scale.clone() })), items: sm.items.map(I => ({ p: I.m.position.clone(), q: I.m.quaternion.clone(), s: I.m.scale.clone() })) };
  for (const I of sm.items){ const d = I.dir; I.kind = I.ball === 2 && d.y > 0.9 ? 'bucket' : I.ball === 1 && d.y > 0.9 ? 'scarf' : I.m.isGroup && Math.abs(d.x) > 0.9 ? 'arm'
    : I.m.geometry && I.m.geometry.type === 'ConeGeometry' ? 'nose' : I.ball === 2 && d.y > 0.2 ? 'eye' : I.ball === 2 ? 'mouth' : 'button'; }
  const bk = sm.items.find(I => I.kind === 'bucket'); sm.cb.top = bk ? new T.THREE.Box3().setFromObject(bk.m).max.y : sm.cb.balls[2].p.y + sm.cb.balls[2].s.y;
  sm.cb.r2 = sm.cb.balls[2].s.x; return sm.cb; }
// ---------------------------------------------------------------- costumes (paper, card, a saucepan), each round the head's middle
var cvMat = (c, o = {}) => new T.THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, emissive: new T.THREE.Color(c).multiplyScalar(0.1) }, o));
function canvasTex(w, h, draw, rep){ const THREE = T.THREE, c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; if (rep){ tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(...rep); } return tx; }
function starShape(n, ro, ri){ const s = new T.THREE.Shape(); for (let i = 0; i <= 2 * n; i++){ const a = i / (2 * n) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? ri : ro; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return s; }
function costume(kind, r, col){ const THREE = T.THREE, g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  if (kind === 'crown'){ const gold = cvMat('#e8b830', { metalness: 0.55, roughness: 0.35, side: THREE.DoubleSide }), y = r * 0.62;
    add(new THREE.CylinderGeometry(r * 0.9, r * 0.93, 0.13, 28, 1, true), gold, 0, y);
    for (let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; add(new THREE.ConeGeometry(0.035, 0.1, 4), gold, Math.sin(a) * r * 0.9, y + 0.115, Math.cos(a) * r * 0.9);
      add(new THREE.SphereGeometry(0.016, 8, 6), cvMat(i % 2 ? '#d22b2b' : '#2bb36a', { roughness: 0.2 }), Math.sin(a + 0.39) * r * 0.94, y, Math.cos(a + 0.39) * r * 0.94); }
    g.userData.top = r * 0.75; }
  else if (kind === 'shako'){ const red = cvMat('#8e1c22'), blk = cvMat('#16161a', { roughness: 0.4 }), gold = cvMat('#e8b830', { metalness: 0.6, roughness: 0.3 }), y = r * 0.72;
    add(new THREE.CylinderGeometry(r * 0.66, r * 0.72, 0.34, 22), red, 0, y + 0.17);
    add(new THREE.CylinderGeometry(r * 0.67, r * 0.67, 0.05, 22), blk, 0, y + 0.33);
    add(new THREE.CylinderGeometry(r * 0.78, r * 0.78, 0.015, 22, 1, false, -1.2, 2.4), blk, 0, y + 0.02, 0.05);
    add(new THREE.CircleGeometry(0.05, 16), gold, 0, y + 0.2, r * 0.69 + 0.003);
    add(new THREE.SphereGeometry(0.05, 12, 8), cvMat('#f4efe6'), 0, y + 0.43, r * 0.45).scale.set(1, 1.9, 1);
    g.userData.top = y + 0.36; }
  else if (kind === 'pirate'){ const paper = cvMat('#ddd6c4', { side: THREE.DoubleSide, map: newsTex() }), y = r * 0.55, W = 0.34, H = 0.3, D = 0.1;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-W, 0, D, W, 0, D, 0, H, 0.01, -W, 0, -D, 0, H, -0.01, W, 0, -D], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1, 0, 0, 0.5, 1, 1, 0], 2)); geo.computeVertexNormals();
    add(geo, paper, 0, y, 0, 0, Math.PI / 2, 0).scale.set(1, 1, 1);   // (a newspaper folded into a hat, worn sideways, as pirates wear them)
    add(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.06, 24, 1, true), paper, 0, y + 0.02);
    const blk = cvMat('#0c0c0e', { roughness: 0.5, side: THREE.DoubleSide });   // the patch over his right eye, its band round his head
    add(new THREE.CircleGeometry(0.05, 18), blk, -0.33 * r * 1.04, 0.3 * r * 1.04, 0.89 * r * 1.04, -0.3, -0.36, 0);
    add(new THREE.TorusGeometry(r * 1.01, 0.006, 4, 40), blk, 0, 0.18 * r, 0, Math.PI / 2 - 0.35, 0, 0.3);
    g.userData.top = y + H; }
  else if (kind === 'bunny'){ const wht = cvMat('#f4f1ec'), pink = cvMat('#e8a0b0', { side: THREE.DoubleSide });
    add(new THREE.TorusGeometry(r * 0.9, 0.014, 6, 30, Math.PI), cvMat('#e8a0b0'), 0, 0.05, 0, 0, Math.PI / 2, 0);
    for (const s of [-1, 1]){ const e = new THREE.Group(); e.position.set(s * r * 0.42, r * 0.86, 0); e.rotation.z = -s * 0.22; g.add(e);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), wht); ear.scale.set(0.055, 0.2, 0.028); ear.position.y = 0.17; ear.castShadow = true; e.add(ear);
      const inn = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), pink); inn.scale.set(0.032, 0.15, 0.01); inn.position.set(0, 0.17, 0.02); e.add(inn);
      if (s > 0){ e.rotation.z = -0.5; e.rotation.x = 0.5; } }   // (one ear flopped)
    g.userData.top = r * 1.0; }
  else if (kind === 'moroz'){ const red = cvMat('#b3131c'), wht = cvMat('#f6f4ef', { roughness: 0.95 });
    add(new THREE.SphereGeometry(r * 0.92, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, r * 0.42).scale.set(1, 0.95, 1);
    add(new THREE.TorusGeometry(r * 0.9, 0.05, 10, 30), wht, 0, r * 0.45, 0, Math.PI / 2, 0, 0);
    const rr = rngC(7); for (let i = 0; i < 16; i++){ const a = (rr() - 0.5) * 1.5, yy = -r * (0.35 + 0.75 * rr()), rad = 0.05 + 0.04 * rr();   // the cotton-wool beard, down over his chest
      add(new THREE.SphereGeometry(rad, 10, 8), wht, Math.sin(a) * r * (0.95 - 0.2 * (yy / -r - 0.35)), yy, Math.cos(a) * r * (0.95 - 0.15 * (yy / -r - 0.35)) + 0.02); }
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.045, 10, 8), wht, s * 0.07, -0.02, r * 1.0).scale.set(1.4, 0.7, 0.8);
    g.userData.top = r * 0.42 + r * 0.87; }
  else if (kind === 'snowflake'){ const sil = cvMat('#dfe8f2', { metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide, emissive: new THREE.Color('#5a6a80') }), y = r * 0.62;
    add(new THREE.CylinderGeometry(r * 0.9, r * 0.93, 0.07, 28, 1, true), sil, 0, y);
    const flake = new THREE.ShapeGeometry(starShape(6, 0.07, 0.03));
    for (let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2; add(flake, sil, Math.sin(a) * r * 0.92, y + 0.09, Math.cos(a) * r * 0.92, 0, a, 0); }
    g.userData.top = r; }
  else if (kind === 'saucepan'){ const al = cvMat('#b9bcc2', { metalness: 0.85, roughness: 0.32, side: THREE.DoubleSide, emissive: new THREE.Color('#202226') }), y = r * 0.7;
    add(new THREE.CylinderGeometry(r * 0.84, r * 0.84, 0.18, 26, 1, true), al, 0, y + 0.06);
    add(new THREE.CircleGeometry(r * 0.84, 26), al, 0, y + 0.15, 0, -Math.PI / 2, 0, 0);
    add(new THREE.BoxGeometry(0.24, 0.03, 0.05), cvMat('#1a1a1a', { roughness: 0.4 }), r * 0.84 + 0.11, y + 0.1, 0);
    add(new THREE.ShapeGeometry(starShape(5, 0.055, 0.022)), cvMat('#d22b2b', { side: THREE.DoubleSide }), 0, y + 0.06, r * 0.845, 0, 0, 0);   // (a cosmonaut's: a red star cut from card)
    g.userData.top = y + 0.15; }
  else if (kind === 'cone'){ const tx = canvasTex(64, 256, (x, w, h) => { x.fillStyle = col; x.fillRect(0, 0, w, h); x.fillStyle = '#fff6e0'; for (let i = 0; i < 6; i++) x.fillRect(0, i * h / 6 + h / 18, w, h / 22); });
    const m = cvMat('#ffffff', { map: tx, side: THREE.DoubleSide, emissive: new THREE.Color(col).multiplyScalar(0.12) }), c = add(new THREE.ConeGeometry(r * 0.5, 0.36, 24, 1, true), m, 0.05, r * 0.7 + 0.16, 0, 0, 0, -0.28);
    add(new THREE.SphereGeometry(0.04, 10, 8), cvMat('#fff6e0'), 0.05 + Math.sin(0.28) * 0.18, r * 0.7 + 0.16 + Math.cos(0.28) * 0.18, 0);
    g.userData.top = r; }
  else if (kind === 'mask'){ const tx = canvasTex(256, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#121014';
      x.beginPath(); x.moveTo(w * 0.04, h * 0.55); x.bezierCurveTo(w * 0.12, h * 0.05, w * 0.4, h * 0.02, w * 0.5, h * 0.32); x.bezierCurveTo(w * 0.6, h * 0.02, w * 0.88, h * 0.05, w * 0.96, h * 0.55);
      x.bezierCurveTo(w * 0.9, h * 0.98, w * 0.62, h * 0.95, w * 0.5, h * 0.7); x.bezierCurveTo(w * 0.38, h * 0.95, w * 0.1, h * 0.98, w * 0.04, h * 0.55); x.fill();
      x.globalCompositeOperation = 'destination-out'; for (const cx of [0.285, 0.715]){ x.beginPath(); x.ellipse(w * cx, h * 0.52, w * 0.075, h * 0.2, 0, 0, Math.PI * 2); x.fill(); }
      x.globalCompositeOperation = 'source-over'; x.fillStyle = '#e8c27a'; for (let i = 0; i < 40; i++){ const a = i / 40 * Math.PI * 2; x.fillRect(w * 0.5 + Math.cos(a) * w * 0.44 * (0.9 + 0.1 * Math.sin(i * 3)), h * 0.5 + Math.sin(a) * h * 0.36, 2, 2); } });
    add(new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.12, 32, 1, true, -0.85, 1.7), cvMat('#ffffff', { map: tx, transparent: false, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.3, emissive: new THREE.Color('#000000') }), 0, 0.3 * r);
    g.userData.top = r; }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
function newsTex(){ if (CV.news) return CV.news; return CV.news = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#ddd6c4'; x.fillRect(0, 0, w, h); x.fillStyle = '#3a3a3a';
  x.font = 'bold 30px Georgia, serif'; x.fillText('ПРАВДА', 40, 40); const r = rngC(3); for (let y = 58; y < h; y += 7) for (let c = 0; c < 3; c++){ const x0 = 12 + c * 82; x.fillRect(x0, y, 70 * (0.6 + 0.4 * r()), 2.5); } }); }
function stripeMat(cols){ return cvMat('#ffffff', { map: canvasTex(128, 16, (x, w, h) => { for (let i = 0; i < 8; i++){ x.fillStyle = cols[i % 2]; x.fillRect(i * w / 8, 0, w / 8 + 1, h); } }, [3, 1]), roughness: 0.95, emissive: new T.THREE.Color(cols[0]).multiplyScalar(0.08) }); }

// a snowman as dressed: his costume made and hung on him (unseen until his time), the lane's long striped scarves made ready
function dressMan(k){ const sm = men()[k]; if (sm.dressed) return sm; sm.dressed = true; const cb = smBase(sm), r = cb.balls[2].s.x, [kind] = DRESS[k];
  if (kind !== 'scarf'){ sm.hat = costume(kind, r); sm.hat.visible = false; sm.g.add(sm.hat); sm.top = sm.hat.userData.top; }
  if (SCARF[k]){ const m = stripeMat(SCARF[k]); sm.items.find(I => I.kind === 'scarf').m.traverse(o => { if (o.isMesh){ o.userData.m0 = o.material; o.userData.m1 = m; } });
    // (and his buttons lit in his scarf's colours, one and the other down his front: each colour at its fullest, so a blue one shines as
    // a white one does)
    sm.items.filter(I => I.kind === 'button').forEach((I, j) => { const col = SCARF[k][j % 2], e = new T.THREE.Color(col); e.multiplyScalar(1 / Math.max(e.r, e.g, e.b));
      I.glow = col; I.m.userData.m0 = I.m.material; I.m.userData.m1 = new T.THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.35, emissive: e, emissiveIntensity: 1, toneMapped: false }); }); }
  if (k === 'D4') sm.items.filter(I => I.kind === 'button').forEach(I => { I.m.userData.m0 = I.m.material; I.m.userData.m1 = cvMat('#ff8a1f', { roughness: 0.6 }); });   // (tangerine peel for buttons)
  if (k === LITTLE) sm.kScale = 0.8;
  return sm; }
// the snowman posed: where he stands (x, z, his yaw: 0 faces south, down the lane), how high in a hop (y), squashed (sq), leaning to the side
// (tilt) or back (lean), his head turned (head), arms raised (arm, or armL / armR), eyes shut (blink), nose on (nose), dressed (dress 0-1)
var _q1 = null, _q2 = null, _e = null, _v = null;
function applyPose(sm, P){ const THREE = T.THREE; _q1 = _q1 || new THREE.Quaternion(); _q2 = _q2 || new THREE.Quaternion(); _e = _e || new THREE.Euler(); _v = _v || new THREE.Vector3();
  const cb = smBase(sm), g = sm.g, k = sm.kScale || 1;
  g.visible = true; g.position.set(P.x, P.y || 0, P.z); g.rotation.set(P.lean || 0, P.yaw, (P.tilt || 0) + (sm === men()[LITTLE] ? 0.07 : 0), 'YXZ'); g.scale.setScalar(k);
  const sq = P.sq || 0, b0 = cb.balls[0], drop = (b0.p.y + b0.s.y) * sq, c2 = _v.copy(cb.balls[2].p); c2.y -= drop;
  sm.balls[0].position.set(b0.p.x, b0.p.y * (1 - sq), b0.p.z); sm.balls[0].scale.set(b0.s.x * (1 + 0.5 * sq), b0.s.y * (1 - sq), b0.s.z * (1 + 0.5 * sq));
  for (let i = 1; i < 3; i++){ sm.balls[i].position.copy(cb.balls[i].p); sm.balls[i].position.y -= drop; sm.balls[i].scale.copy(cb.balls[i].s); }
  const h = P.head || 0; _q1.setFromAxisAngle(_e.set(0, 1, 0), h);
  sm.items.forEach((I, j) => { const B = cb.items[j], m = I.m; m.position.copy(B.p); m.position.y -= I.ball ? drop : 0; m.quaternion.copy(B.q); m.scale.copy(B.s);
    if (I.ball === 2 && h){ m.position.sub(c2).applyQuaternion(_q1).add(c2); m.quaternion.premultiply(_q1); }
    if (I.kind === 'arm'){ const s = Math.sign(I.dir.x), a = (s > 0 ? P.armR : P.armL) ?? P.arm ?? 0; _q2.setFromAxisAngle(_e.set(0, 0, 1), s * a); m.quaternion.premultiply(_q2);
      if (P.armF){ _q2.setFromAxisAngle(_e.set(1, 0, 0), P.armF * s); m.quaternion.premultiply(_q2); } }
    if (I.kind === 'eye') m.scale.y *= 1 - 0.88 * (P.blink || 0);
    if (I.kind === 'nose') m.visible = P.nose !== false;
    if (I.kind === 'bucket') m.visible = !(sm.hat && P.dress > 0.5);
    if (m.userData.m1){ const want = P.dress > 0.5 ? m.userData.m1 : m.userData.m0; if (m.material !== want) m.material = want; }
    if (I.kind === 'scarf') m.traverse(o => { if (o.userData.m1){ const want = P.dress > 0.5 ? o.userData.m1 : o.userData.m0; if (o.material !== want) o.material = want; } }); });
  if (sm.hat){ const d = P.dress || 0; sm.hat.visible = d > 0; sm.hat.position.copy(c2); sm.hat.rotation.set(0, h, 0); sm.hat.scale.setScalar(Math.max(0.001, d < 1 ? s01(d) * (1 + 0.25 * Math.sin(d * Math.PI)) : 1)); } }

// hops landing at the times in L (sorted), each `air` seconds in the air and h high (h: a number, or a function of the hop's index): how
// many are done (the one in the air as a fraction: p), the height now (y), and the squash (sq): a crouch before each, a squash on landing
function hops(t, L, air, h){ let n = 0, sq = 0;
  for (let i = 0; i < L.length; i++){ const l = L[i];
    if (t >= l){ n = i + 1; const d = t - l; sq = d < 0.4 ? 0.14 * Math.exp(-d / 0.07) : 0; continue; }
    const t0 = l - air; if (t > t0){ const f = (t - t0) / air, hh = typeof h === 'function' ? h(i) : h; return { n, p: n + f, y: 4 * hh * f * (1 - f), sq: 0 }; }
    if (t > t0 - 0.12) sq = Math.max(sq, 0.09 * s01((t - (t0 - 0.12)) / 0.12));
    return { n, p: n, y: 0, sq }; }
  return { n, p: n, y: 0, sq }; }
var beats = (a, b, step) => { const L = []; for (let t = a; t <= b + 1e-6; t += step) L.push(+t.toFixed(4)); return L; };
// a path on the ground: where along it at s (0-1), and which way along
function poly(pts){ const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, L, len: L[L.length - 1] }; }
function along(P, s){ s = clampV(s, 0, 1) * P.len; let i = 1; while (i < P.L.length - 1 && P.L[i] < s) i++; const a = P.pts[i - 1], b = P.pts[i], k = (s - P.L[i - 1]) / Math.max(1e-6, P.L[i] - P.L[i - 1]);
  return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
var turnTo = (a, b, k) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };

// where each stands at the act's turns: the row, the pairs, the ring
var rowSpot = k => { const i = ROWK.indexOf(k); return [ROWX(i), ROWZ]; };
function pairOf(k){ for (const [j, [a, b, x, z]] of PAIRS.entries()) if (k === a || k === b) return { j, k, other: k === a ? b : a, s: k === a ? -1 : 1, x, z }; return null; }
var PR = 0.78;   // (half the distance between the two of a pair, arms linked)
var pairPos = (Q, a) => [Q.x + Q.s * Math.cos(a) * PR, Q.z - Q.s * Math.sin(a) * PR];
function ringAng(k, t){ let a = RING0 + RINGK.indexOf(k) / RINGK.length * Math.PI * 2;
  if (t > 84) a += (Math.min(t, 96) - 84) * Math.PI * 2 / 36;          // (the waltz: a third of the way round in twelve bars)
  if (t > 96) a += (Math.min(t, FREEZE) - 96) * Math.PI * 2 / 12;      // (the galop: two thirds in eight)
  return a; }
var ringSpot = (k, t) => { const a = ringAng(k, t); return [RINGC.x + Math.sin(a) * RINGR, RINGC.z + Math.cos(a) * RINGR, a + Math.PI]; };   // (facing the tree)
// the lane's eight up the lane and into the row as a train: one way for all of them, up the lane, across the yard's west side, clear of
// the yard's eight hopping where they stand, and along the row's line, the first of them (L1) to its far end. Each is as far along it as
// it stood in the lane at first and as it stands in the row at the end, and between the two in proportion (they hop together), so none
// is ever nearer the next than the row's 1.4 m
var TRAIN = null;
var trainWay = () => TRAIN || (TRAIN = poly([[-8.5, -76.5], [-8.4, -127.2], [-6.4, -133.4], [-3.0, ROWZ], [ROWX(7), ROWZ]]));
function trainAt(k, f){ const W = trainWay(), [sx, sz] = SPOTS[k], s0 = Math.hypot(sx + 8.5, sz + 76.5), s1 = W.L[3] + ROWX(ROWK.indexOf(k)) + 3.0;
  return along(W, (s0 + f * (s1 - s0)) / W.len); }
// the notes the cats play on the row's heads: [time, slot], set with the cats' tracks: the head dips under each
var ROWHITS = [];
var dip = (i, t) => { let s = 0; for (const [ht, slot] of ROWHITS) if (slot === i && t >= ht - 0.03 && t < ht + 0.45){ const d = t - ht; s = Math.max(s, 0.11 * (d < 0 ? (d + 0.03) / 0.03 : Math.exp(-d / 0.08))); } return s; };

function manP(k, t){
  if (t > FREEZE){ const P = manP(k, FREEZE); if (k === LITTLE){ P.nose = t >= NOSE_ON; P.blink = t > NOSE_ON + 0.05 && t < NOSE_ON + 0.2 ? 1 : 0; P.head = 0; } return P; }
  const lane = k[0] === 'L', [sx, sz, syaw] = SPOTS[k], P = { x: sx, z: sz, yaw: syaw, y: 0, sq: 0, tilt: 0, lean: 0, head: 0, arm: 0, blink: 0, nose: true, dress: 0 };
  const dt = DRESS[k][1]; P.dress = clampV((t - dt) / 0.18, 0, 1);
  if (t > dt - 0.05 && t < dt + 0.12) P.blink = 1;   // (he blinks as he is dressed; and now and then)
  { const ph = (k.charCodeAt(1) * 7.3 + k.charCodeAt(0) * 1.7) % 4.3; if (t > 9 && ((t + ph) % 4.3) < 0.11) P.blink = 1; }
  if (k === LITTLE && t >= NOSE_OFF) P.nose = false;
  const hopY = (L, air, h) => { const r = hops(t, L, air, h); P.y = r.y; P.sq = Math.max(P.sq, r.sq); return r; };
  if (t < 7.55) return P;
  if (lane){
    // up the lane two hops a bar, the far ones the longer hops, and into the row by bar 21
    if (t < 20){ const L = beats(8.5, 20, 0.5), r = hopY(L, 0.38, 0.22), w = trainAt(k, r.p / L.length);
      P.x = w.x; P.z = w.z; P.yaw = t > 19.4 ? turnTo(w.yaw, 0, s01((t - 19.4) / 0.5)) : turnTo(syaw, w.yaw, s01((t - 7.6) / 0.8)); P.arm = 0.35 * Math.sin(t * Math.PI * 2); P.head = 0.2 * Math.sin(t * Math.PI); return P; }
    const i = ROWK.indexOf(k), [rx, rz] = rowSpot(k); P.x = rx; P.z = rz; P.yaw = 0;
    if (t < 28){ const c = Math.cos((t - 20) * Math.PI * 2); P.tilt = -0.22 * sgnPow(c, 0.5); P.y = 0.06 * Math.abs(Math.sin((t - 20) * Math.PI * 2)); P.arm = -0.5; P.armF = 0.15; P.head = 0.18 * sgnPow(c, 0.5); return P; }   // the kick-line: the bottom ball left on 1, right on 2
    if (t < 40){ P.tilt = 0.05 * Math.sin((t - 28) * Math.PI); P.head = t < 36 ? -0.35 * s01((t - 28) / 1.5) : -0.9 * s01((t - 36) / 0.6); return P; }   // swaying, watching the pairs; then the little one
    if (t < 52){ P.head = -1.1; P.tilt = 0.03 * Math.sin(t * Math.PI); return P; }   // the roofs: the cats
    if (t < 64){ P.sq = dip(i, t); P.blink = Math.max(P.blink, P.sq > 0.06 ? 1 : 0); P.tilt = 0.02 * Math.sin(t * Math.PI); P.head = t > 61 ? 0.6 * s01((t - 61) / 0.5) : 0; P.lean = t > 61 ? -0.15 * s01((t - 61) / 0.6) : 0; return P; }
    if (t < 68){ P.tilt = 0.09 * Math.sin((t - 64) * Math.PI * 2); P.head = 0.4; return P; }   // swaying in three, the cats gone up the tree
  } else {
    const Q = pairOf(k), a0 = Q.j === 3 ? 0 : 0.35 * (Q.j - 1);   // (the pair's line at rest: the little one's square to the garages, his nose to them)
    // the three before the door: a hop on every oom from bar 9; all eight from bar 13, highest on the high G (bar 16)
    if (t < 20){ const L = k[0] === 'S' ? beats(8, 19, 1) : beats(12, 19, 1); if (t > 7.55 && (k[0] === 'S' || t > 11.5)) hopY(L, 0.4, i => L[i] === 15 ? 0.5 : 0.22);
      P.arm = t > 8 && (k[0] === 'S' || t > 12) ? 0.45 * Math.max(0, Math.sin((t - 8) * Math.PI * 2 - 1.2)) : 0; P.head = 0.25 * Math.sin((t - 8) * Math.PI); return P; }
    // to the pairs, a hop a bar, bars 21-28
    const [px, pz] = pairPos(Q, a0);
    if (t < 28){ const W = poly(k === 'D4' ? [[sx, sz], [-1.6, -136.0], [-1.6, -139.2], [px, pz]] : [[sx, sz], [px, pz]]), L = beats(21, 28, 1), r = hopY(L, 0.42, 0.24), w = along(W, r.p / L.length);   // (D4 round the row's west end, not through it)
      P.x = w.x; P.z = w.z; const face = Math.atan2(Q.x - px, Q.z - pz); P.yaw = r.n >= L.length - 1 ? turnTo(w.yaw, face, s01((t - 27.1) / 0.6)) : w.yaw; P.arm = 0.25 * Math.sin(t * Math.PI * 2); return P; }
    // the pairs: arms linked, each pair spins once on its long note, bodies one way and heads the other; the rest of the time a slow turn back and forth
    let a = a0; if (t >= 28){ const s = SPIN[Q.j]; a += Math.PI * 2 * s01((t - s) / 1.1) * (t < 36 ? 1 : 1) + 0.25 * Math.sin((t - 28) * Math.PI / 2) * (t < 36 ? 1 : 0); }
    [P.x, P.z] = pairPos(Q, a); P.yaw = Math.atan2(Q.x - P.x, Q.z - P.z);
    if (Q.j === 3 && t >= 36) P.yaw = turnTo(P.yaw, Math.atan2(FACE3.x - P.x, FACE3.z - P.z), s01((t - 36) / 0.5));   // (the little one and his partner: round to face us, for the lost nose)
    if (t < 36){ const s = SPIN[Q.j], sp = bump(t, s + 0.55, 0.45); P.head = -0.9 * sp; P.arm = -0.25; P.armF = 0.45; P.tilt = 0.15 * sp * Q.s; P.y = 0.08 * sp; return P; }
    P.armF = 0.45; P.arm = -0.25;
    if (t < 40) return tag(k, t, P);
    // watching the cats: the roofs, then the row
    const look = (x, z) => turnTo(0, Math.atan2(x - P.x, z - P.z) - P.yaw, 1);
    if (t < 52){ P.head = clampV(look(-13, -118), -1.3, 1.3); P.tilt = 0.03 * Math.sin(t * Math.PI + 1); P.armF = 0; return P; }
    if (t < 68){ P.head = clampV(look(5, -137.4), -1.3, 1.3); P.tilt = t >= 64 ? 0.09 * Math.sin((t - 64) * Math.PI * 2) : 0.03 * Math.sin(t * Math.PI + 1); P.armF = 0; return P; }
  }
  // --- everyone to the ring, a hop a beat of the waltz, bars 69-80 (by the ways worked out for them all at once: ringWalk)
  if (t < 80){ const R = ringSpot(k, 80), L = RING_HOPS, r = hopY(L, 0.26, 0.15), w = ringWay(k, r.p);
    P.x = w.x; P.z = w.z; P.yaw = r.n >= L.length - 2 ? turnTo(w.yaw, R[2], s01((t - 78.9) / 0.4)) : w.yaw; P.arm = 0.3 * Math.sin(t * Math.PI * 3); P.armF = 0; P.head = 0; return P; }
  const R = ringSpot(k, t); P.x = R[0]; P.z = R[1]; P.yaw = R[2]; P.armF = 0;
  if (t < 84){ const k2 = s01((t - 80) / 0.4); P.arm = 0.6 * k2; P.lean = -0.2 * k2; P.head = 0.15 * Math.sin((t - 80) * 2); return P; }   // the lights: arms up, looking up at it
  if (t < 96){ // the waltz round the tree, hands joined: a sway in three, a lift on each one
    const b = (t - 84) % 1; P.arm = -0.15; P.tilt = 0.12 * Math.sin((t - 84) * Math.PI * 2); P.y = 0.06 * Math.max(0, Math.sin(b * Math.PI * 3)) * (b < 0.34 ? 1 : 0.4);
    if (t > 95) P.sq = 0.12 * s01((t - 95) / 0.9);   // (crouching for the galop)
    return P; }
  // the galop round the tree, hopping two by two
  const odd = RINGK.indexOf(k) % 2, L = beats(96.5 + (odd ? 0.25 : 0), 104.75, 0.5), r = hopY(L, 0.42, 0.3); P.arm = 0.45 * Math.sin(t * Math.PI * 4 + odd * 2); P.tilt = 0.1 * Math.sin(t * Math.PI * 2 + odd);
  return P; }
// the walk to the ring (bars 69-80): all sixteen at once, from the row (which runs in to the trunk) and the pairs to their places round
// the tree. Worked out once, a twentieth of a hop at a time: each heads for its place at the pace that gets it there on the last hop; then,
// three times over, any two nearer than their bottoms' radii and a hand's breadth are pushed apart, each giving way a little to its own
// right (so two meeting head on pass each other), and the trunk and the bench beside it push them off. A table of where each is, and
// which way it goes
var RING_HOPS = beats(68 + 1 / 3, 79.34, 1 / 3), RINGW = null;
function ringWalk(){ if (RINGW) return RINGW; const M = men(), K = Object.keys(M), SUB = 20, N = RING_HOPS.length * SUB, rad = {}, x = {}, goal = {}, tab = {}, yaw0 = {};
  for (const k of K){ rad[k] = smBase(M[k]).balls[0].s.x * (M[k].kScale || 1); const p = manP(k, 67.99); x[k] = [p.x, p.z]; yaw0[k] = p.yaw; const R = ringSpot(k, 80); goal[k] = [R[0], R[1]]; tab[k] = [x[k].slice()]; }
  const obs = [[T.TREE.x, T.TREE.z, 0.95]]; for (const B of T.BENCHES) for (const s of [-0.75, 0, 0.75]) obs.push([B.x + Math.cos(B.ry) * s, B.z - Math.sin(B.ry) * s, 0.3]);
  const give = (a, nx, nz, c) => { a[0] += (nx + 0.5 * nz) * c; a[1] += (nz - 0.5 * nx) * c; };   // (away, and a half of it to the right)
  for (let s = 1; s <= N; s++){ const left = N - s + 1;
    for (const k of K){ x[k][0] += (goal[k][0] - x[k][0]) / left; x[k][1] += (goal[k][1] - x[k][1]) / left; }
    for (let it = 0; it < 3; it++){
      for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++){ const a = x[K[i]], b = x[K[j]], dx = a[0] - b[0], dz = a[1] - b[1], d = Math.hypot(dx, dz) || 1e-6, need = rad[K[i]] + rad[K[j]] + 0.15;
        if (d < need){ const c = (need - d) / 2; give(a, dx / d, dz / d, c); give(b, -dx / d, -dz / d, c); } }
      for (const k of K) for (const [ox, oz, orr] of obs){ const a = x[k], dx = a[0] - ox, dz = a[1] - oz, d = Math.hypot(dx, dz) || 1e-6, need = rad[k] + orr + 0.1; if (d < need) give(a, dx / d, dz / d, need - d); } }
    for (const k of K) tab[k].push(x[k].slice()); }
  return RINGW = { tab, SUB, N, yaw0 }; }
// where one is on its way at p hops, and which way it faces: along its way (over a hop either side), turned from where it faced at first
function ringWay(k, p){ const W = ringWalk(), T0 = W.tab[k], f = clampV(p, 0, RING_HOPS.length) * W.SUB, i = Math.min(W.N - 1, Math.floor(f)), u = f - i;
  const x = T0[i][0] + (T0[i + 1][0] - T0[i][0]) * u, z = T0[i][1] + (T0[i + 1][1] - T0[i][1]) * u, a = T0[Math.max(0, i - W.SUB)], b = T0[Math.min(W.N, i + W.SUB)];
  const dx = b[0] - a[0], dz = b[1] - a[1], go = Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : Math.atan2(T0[W.N][0] - T0[0][0], T0[W.N][1] - T0[0][1]);
  return { x, z, yaw: turnTo(W.yaw0[k], go, s01(p / 1.5)) }; }
// bars 37-40: all hop on the chord but the little one; he hops alone, late, on the last eighth of the next bar, and looks round; the triplet,
// a crouch; then all of them together, the highest yet, and off flies his nose
function tag(k, t, P){ const lit = k === LITTLE, L = lit ? [37.75, 39.62] : [36.02, 39.62];
  const r = hops(t, L, t > 38.8 ? 0.62 : lit ? 0.34 : 0.38, i => i === 1 ? 0.62 : 0.26); P.y = r.y; P.sq = Math.max(P.sq, r.sq);
  if (t >= 38 && t < 39){ const tr = (t - 38) * 3; P.sq = Math.max(P.sq, t < 38.5 ? 0.12 * Math.abs(Math.sin(tr * Math.PI)) : 0.13 * s01((t - 38.5) / 0.2) * (1 - s01((t - 38.92) / 0.08))); }   // (the triplet: three dips, then down for the jump)
  if (lit && t > 36 && t < 39) P.head = 0.7 * s01((t - 36.1) / 0.25) - 1.4 * s01((t - 36.6) / 0.3) + 0.7 * s01((t - 37.95) / 0.3);   // (looking round: did I miss it?)
  if (t > 39) { P.arm = 0.75 * s01((t - 39) / 0.2); P.armF = 0; } return P; }
// the top of a snowman's head (or of what is on it) at t, where a cat lands
function headTop(k, t){ const sm = men()[k], cb = smBase(sm), P = manP(k, t), s = sm.kScale || 1, b0 = cb.balls[0], drop = (b0.p.y + b0.s.y) * (P.sq || 0);
  const top = (P.dress > 0.5 && sm.top ? cb.balls[2].p.y + sm.top : cb.top) - drop; return V(P.x, (P.y || 0) + top * s, P.z); }
function dance(t){ const M = men(); for (const k in M){ dressMan(k); applyPose(M[k], manP(k, t)); } }

// ================================================================ the cats
// Our cat (black, white paws and shirt-front) and four from round about: a ginger, a grey tabby, a white one and a tortoiseshell. Each is
// the game's own model (models/cat.glb, its clips, and those of the pack's more that cat_clips.py writes into cat-clips.glb), cloned,
// in a coat of the pack's (packCoats), and its fur the game's, which takes its colour from the coat. What each does is a
// track of segments in the music's time: sitting, going (a gait played as fast as it goes), a leap (an arc, the leap's clip drawn
// through), clinging to the bark, hidden. A segment comes in over the last one's end pose in 0.12 s.
var CATC = ['tux', 'ginger', 'tabby', 'white', 'tortie'];
var GAITS = { Walk_F_IP: 0.471, Trot_F_IP: 1.18, Run_F_IP: 2.41, RunFast_F_IP: 3.4, Crouch_F_IP: 0.392 };   // (the crouch's measured as the game's were, on its root-motion twin)
async function catsLoad(){ if (CV.cats) return CV.cats; const THREE = T.THREE;
  const [{ GLTFLoader }, { MeshoptDecoder }, SU] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js'), import('three/addons/utils/SkeletonUtils.js')]);
  const gl = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/cat.glb'); let base = null; gl.scene.traverse(o => { if (o.isSkinnedMesh) base = o; });
  // the eyes (what the eye bones carry): lit at night, as the game lights its cat's
  const sk = base.skeleton, B0 = {}; gl.scene.traverse(o => { if (o.isBone) B0[o.name] = o; });
  const eyeJ = [sk.bones.indexOf(B0.eyeL), sk.bones.indexOf(B0.eyeR)], si = base.geometry.attributes.skinIndex, sw = base.geometry.attributes.skinWeight, ek = new Float32Array(si.count);
  for (let i = 0; i < si.count; i++){ const J = [si.getX(i), si.getY(i), si.getZ(i), si.getW(i)], W = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)]; for (let c = 0; c < 4; c++) if (eyeJ.includes(J[c])) ek[i] += W[c]; }
  base.geometry.setAttribute('eyeK', new THREE.BufferAttribute(ek, 1));
  const img = base.material.map.image, cats = [], coats = await packCoats(base.material.map);
  // and more of the pack's clips than the game takes, where they have been made (cat-clips.glb, by cat_clips.py: the same bones)
  let more = []; try { more = (await new GLTFLoader().loadAsync('cat-clips.glb')).animations; } catch (e) { console.warn('carnival: no cat-clips.glb: the game\'s clips only'); }
  const clips = [...gl.animations, ...more.filter(c => !gl.animations.some(g => g.name === c.name))];
  for (const [ci, coat] of CATC.entries()){
    const scene = SU.clone(gl.scene), root = new THREE.Group(), M = new THREE.Group(); M.position.z = -0.07; M.add(scene); root.add(M); T.scene.add(root); root.visible = false;
    let mesh = null; const B = {}; scene.traverse(o => { if (o.isSkinnedMesh) mesh = o; if (o.isBone) B[o.name] = o; });
    const m = mesh.material.clone(); m.transparent = false; m.depthWrite = true; m.alphaTest = 0.5; m.alphaToCoverage = true;
    if (coat !== 'tux'){ m.map = coats[coat] || coatTex(img, coat, base.material.map); }
    const eye = { value: 0.5 }; m.onBeforeCompile = sh => { sh.uniforms.eyeGlow = eye;
      sh.vertexShader = 'attribute float eyeK;\nvarying float vEyeK;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vEyeK = eyeK;');
      sh.fragmentShader = 'uniform float eyeGlow;\nvarying float vEyeK;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vEyeK * eyeGlow;'); };
    m.customProgramCacheKey = () => 'cvCatEyes'; mesh.material = m; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    try { const f = T.catModelFur(mesh, B, ek); f.frustumCulled = false; } catch (e) { console.warn('carnival: no fur for', coat, e); }
    const mixer = new THREE.AnimationMixer(scene), A = {}; CV.clips = clips.map(c => c.name); for (const c of clips){ const a = mixer.clipAction(c); a.setLoop(THREE.LoopRepeat, Infinity); a.timeScale = 0; A[c.name] = a; }
    // the mouth, for the carrot, the garlands' ends and the star: a frame between the lips, on the head bone (whose +y runs out to the
    // nose and +z up through the skull: the lips 6.8 cm out and 1.8 cm down, found on the model), square to the cat as it stands at rest
    scene.updateMatrixWorld(true); const mouth = new THREE.Object3D(); B.head.matrixWorld.clone().invert().decompose(new THREE.Vector3(), mouth.quaternion, mouth.scale); mouth.position.set(0, 0.068, -0.018); B.head.add(mouth);
    // (the jaw held open, jaw: the mouth's bone as it rests, turned 0.3 rad about the head's side-to-side axis, as the game's meow opens it)
    const hq = B.head.getWorldQuaternion(new THREE.Quaternion()), Lx = new THREE.Vector3(0, 1, 0).cross(new THREE.Vector3(0, 1, 0).applyQuaternion(hq)).normalize();
    const jawOpen = new THREE.Quaternion().setFromAxisAngle(Lx.applyQuaternion(B.mouth.parent.getWorldQuaternion(new THREE.Quaternion()).invert()), 0.3).multiply(B.mouth.quaternion);
    cats.push({ i: ci, coat, root, M, mesh, B, mixer, A, eye, mouth, jawOpen, on: new Set(), track: [] }); }
  return CV.cats = cats; }
// the four others' coats: the pack's own (the film is made beside it, in models/catsimple/, which no repository holds: the ginger
// tabby, the brown tabby and the white of its six), with their painted fur, the ragged edges and the whiskers cut out by the alpha, and
// their eyes; the tortoiseshell the pack's black with its ginger's coat in patches over it (drawn only where the black is, so the alpha
// stays). Where the pack is not to hand, ours repainted (coatTex)
var PACK = 'models/catsimple/catsimple_textures/texture/CatSimple_Albedo_';
async function packCoats(like){ const THREE = T.THREE, load = async n => { const im = new Image(); im.src = PACK + n + '.png'; await im.decode(); return im; };
  let A; try { A = await Promise.all([1, 2, 5, 6].map(load)); } catch (e) { console.warn('carnival: the pack\'s coats are not here: ours repainted'); return {}; }
  const [black, white, ginger, tabby] = A, S = ginger.width;
  const tex = src => { const tx = new THREE.Texture(src); tx.flipY = like.flipY; tx.colorSpace = like.colorSpace; tx.wrapS = like.wrapS; tx.wrapT = like.wrapT; tx.anisotropy = 8; tx.needsUpdate = true; return tx; };
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.drawImage(black, 0, 0);
  const m = document.createElement('canvas'); m.width = m.height = S; const y = m.getContext('2d'), r = rngC(1984); y.filter = `blur(${Math.round(S / 160)}px)`;
  for (let i = 0; i < 140; i++){ y.fillStyle = `rgba(255,255,255,${0.75 + 0.25 * r()})`; y.beginPath(); y.ellipse(r() * S, r() * S, S * (0.012 + 0.04 * r()), S * (0.008 + 0.025 * r()), r() * Math.PI, 0, Math.PI * 2); y.fill(); }
  y.filter = 'none'; y.globalCompositeOperation = 'source-in'; y.drawImage(ginger, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.drawImage(m, 0, 0);
  return { ginger: tex(ginger), tabby: tex(tabby), white: tex(white), tortie: tex(c) }; }
// a coat painted from ours: where ours is black (not the pink of the nose and pads, not the eyes), the new colour, its shading kept
function coatTex(img, coat, like){ const THREE = T.THREE, S = img.width, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, S, S), p = d.data, R = rngC(coat.length * 31 + 5);
  const nz = (() => { const G = 48, g = new Float32Array(G * G); for (let i = 0; i < g.length; i++) g[i] = R(); return (u, v) => { const X = u * (G - 1), Y = v * (G - 1), i = Math.floor(X), j = Math.floor(Y), fx = X - i, fy = Y - j, a = g[j * G + i], b = g[j * G + Math.min(G - 1, i + 1)], cc = g[Math.min(G - 1, j + 1) * G + i], dd = g[Math.min(G - 1, j + 1) * G + Math.min(G - 1, i + 1)], sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (a + (b - a) * sx) * (1 - sy) + (cc + (dd - cc) * sx) * sy; }; })();
  for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++){ const o = (yy * S + xx) * 4, r = p[o] / 255, g = p[o + 1] / 255, b = p[o + 2] / 255, L = 0.3 * r + 0.59 * g + 0.11 * b;
    if (xx < S * 0.12 && yy < S * 0.11) continue;   // (the eye)
    if (r > 0.25 && r - g > 0.1 && r - b > 0.06) continue;   // (pink: nose, pads, the mouth)
    const w = 1 - s01((L - 0.1) / 0.32); if (w <= 0) continue; const u = xx / S, v = yy / S;
    let col, sh = 0.55 + 1.9 * L;
    if (coat === 'ginger'){ const st = 0.5 + 0.5 * Math.sin(v * 140 + nz(u, v) * 9 + u * 6); col = [0.88, 0.47, 0.16].map((c0, i) => c0 * (1 - 0.32 * s01((st - 0.55) / 0.3)) * [1, 0.92, 0.85][i]); }
    else if (coat === 'tabby'){ const st = 0.5 + 0.5 * Math.sin(v * 150 + nz(u, v) * 10); col = [0.58, 0.57, 0.54].map(c0 => c0 * (1 - 0.62 * s01((st - 0.45) / 0.25))); }
    else if (coat === 'white'){ col = [0.95, 0.94, 0.9]; sh = 0.78 + 0.9 * L; }
    else { const n = nz(u * 0.7 + 0.1, v * 0.7 + 0.2) * 0.7 + nz(u * 2.1, v * 2.1) * 0.3; col = n < 0.42 ? [r / Math.max(0.05, sh), g / Math.max(0.05, sh), b / Math.max(0.05, sh)].map(c0 => Math.min(c0, 0.2)) : n < 0.62 ? [0.78, 0.4, 0.13] : [0.92, 0.74, 0.48]; }
    for (let i = 0; i < 3; i++) p[o + i] = Math.round(255 * clampV(p[o + i] / 255 * (1 - w) + col[i] * sh * w, 0, 1)); }
  x.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(c); tx.flipY = like.flipY; tx.colorSpace = like.colorSpace; tx.wrapS = like.wrapS; tx.wrapT = like.wrapT; tx.anisotropy = 4; return tx; }

// ---------------------------------------------------------------- what the cats do
// a segment: { t0, t1, k: 'hide' | 'pose' | 'go' | 'leap' | 'cling', ... }. pose: at p, facing yaw (or fwd, up), a clip held or looping.
// go: along pts (3D) at an even pace, a gait (its speed the clip's own) or a clip; ups: the surface's normal at each point (the bark, a limb).
// leap: from a to b, h higher at the top than the straight line, the leap's clip drawn through
function trk(c){ const S = []; let at = null;
  const api = { hide(t0){ S.push({ t0, k: 'hide' }); return api; },
    pose(t0, p, yaw, clip = 'Sit_loop_1', o = {}){ at = p.clone(); S.push(Object.assign({ t0, k: 'pose', p: p.clone(), yaw, clip }, o)); return api; },
    go(t0, pts, clip = 'Trot_F_IP', o = {}){ at = pts[pts.length - 1].clone(); S.push(Object.assign({ t0, k: 'go', pts: pts.map(q => q.clone()), clip }, o)); return api; },
    leap(t0, b, h = 0.4, o = {}){ const a = o.from ? o.from.clone() : at.clone(); at = b.clone(); S.push(Object.assign({ t0, k: 'leap', a, b: b.clone(), h }, o)); return api; },
    cling(t0, p, n, o = {}){ at = p.clone(); S.push(Object.assign({ t0, k: 'cling', p: p.clone(), n: n.clone() }, o)); return api; },
    at: () => at, set: p => { at = p.clone(); return api; } };
  c.track = S; return api; }
function segEnds(S){ for (let i = 0; i < S.length; i++) S[i].t1 = i + 1 < S.length ? S[i + 1].t0 : 1e9; }
var _m4 = null, _x = null, _y = null, _z = null;
function orient(q, fwd, up){ const THREE = T.THREE; _m4 = _m4 || new THREE.Matrix4(); _x = _x || new THREE.Vector3(); _y = _y || new THREE.Vector3(); _z = _z || new THREE.Vector3();
  _z.copy(fwd).normalize(); _x.crossVectors(up, _z); if (_x.lengthSq() < 1e-8) _x.set(1, 0, 0); _x.normalize(); _y.crossVectors(_z, _x); q.setFromRotationMatrix(_m4.makeBasis(_x, _y, _z)); }
// a segment at time t: where, which way, and the clip with its time
function segAt(s, t){ const THREE = T.THREE, up0 = new THREE.Vector3(0, 1, 0), tau = Math.max(0, t - s.t0), D = Math.max(1e-3, (s.t1 > 1e8 ? 9 : s.t1) - s.t0);
  if (s.k === 'hide') return { vis: false };
  if (s.k === 'pose'){ const A = s.clip, yaw = s.turn ? turnTo(s.yaw, s.turn[2], s01((t - s.turn[0]) / (s.turn[1] - s.turn[0]))) : s.yaw;
    const fwd = s.fwd ? s.fwd.clone() : new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); if (s.fwd && !s.pitch) fwd.y = 0;   // (level, unless pitched with the bark)
    return { vis: true, p: s.p, fwd, up: s.up || up0, clip: A, ct: s.hold != null ? s.hold : (s.off || 0) + tau * (s.rate || 1), loop: s.hold == null && !ONCE.has(A) && !A.startsWith('Attack') }; }
  if (s.k === 'cling') return { vis: true, p: s.p, fwd: new THREE.Vector3(0, 1, 0).addScaledVector(s.n, -s.n.y).normalize(), up: s.n, clip: 'Run_F_IP', ct: 0.12, loop: false };
  if (s.k === 'leap'){ const f = clampV(tau / D, 0, 1), p = s.a.clone().lerp(s.b, f); p.y += 4 * s.h * f * (1 - f) - 0.19;   // (the leap's pose holds the paws 0.19 m over the cat's root)
    const d = s.b.clone().sub(s.a), hz = Math.hypot(d.x, d.z), vy = (d.y + 4 * s.h * (1 - 2 * f)) / Math.max(0.3, hz), fwd = hz > 0.05 ? new THREE.Vector3(d.x, 0, d.z).normalize() : new THREE.Vector3(Math.sin(s.yaw || 0), 0, Math.cos(s.yaw || 0));
    fwd.y = clampV(vy, -1.2, 1.2) * 0.55; fwd.normalize(); return { vis: true, p, fwd, up: up0, clip: 'JumpAir_horiz', ct: 0.18 + 0.85 * f, loop: false }; }
  if (s.k === 'go'){ const P = s.pts; if (!s.L){ s.L = [0]; for (let i = 1; i < P.length; i++) s.L.push(s.L[i - 1] + P[i].distanceTo(P[i - 1])); }
    const len = s.L[s.L.length - 1], dur = s.dur || D, f = clampV(tau / dur, 0, 1), sd = (s.ease ? s01(f) : f) * len; let i = 1; while (i < s.L.length - 1 && s.L[i] < sd) i++;
    const k = (sd - s.L[i - 1]) / Math.max(1e-6, s.L[i] - s.L[i - 1]), p = P[i - 1].clone().lerp(P[i], k), dir = P[i].clone().sub(P[i - 1]);
    const up = s.ups ? s.ups[i - 1].clone().lerp(s.ups[i], k).normalize() : up0; if (!s.ups) dir.y = 0;
    const speed = len / dur, nat = GAITS[s.clip] || 1; return { vis: true, p, fwd: dir.lengthSq() > 1e-8 ? dir.normalize() : new THREE.Vector3(0, 0, 1), up, clip: s.clip, ct: sd / nat * (GAITS[s.clip] ? 1 : 0) + (s.off || 0), loop: true, speed }; } }
function clipTime(c, name, t, loop){ const d = c.A[name].getClip().duration; return loop ? ((t % d) + d) % d : clampV(t, 0, d - 1e-3); }
// where a cat is at t, by its track alone (no pose set), and that averaged over w seconds around t: for a camera that follows it
function catPos(c, t){ const S = c.track; if (!S.length) return null; let i = 0; while (i < S.length - 1 && t >= S[i + 1].t0) i++; const r = segAt(S[i], t); return r.vis === false ? null : r.p.clone(); }
function catSmooth(c, t, w, lo = -1e9){ const a = V(0, 0, 0); let n = 0; for (let k = -2; k <= 2; k++){ const p = catPos(c, clampV(t + k * w / 4, lo, FREEZE)); if (p){ a.add(p); n++; } } return n ? a.multiplyScalar(1 / n) : null; }
function catAt(c, t){ const S = c.track; if (!S.length){ c.root.visible = false; return; }
  let i = 0; while (i < S.length - 1 && t >= S[i + 1].t0) i++; const s = S[i], r = segAt(s, t);
  if (!r.vis){ c.root.visible = false; return; } c.root.visible = true; c.root.position.copy(r.p); orient(c.root.quaternion, r.fwd, r.up);
  const want = new Map(); want.set(r.clip, [clipTime(c, r.clip, r.ct, r.loop), 1]);
  const fade = t - s.t0; if (i > 0 && fade < 0.12 && S[i - 1].k !== 'hide'){ const pr = segAt(S[i - 1], S[i - 1].t1), k = s01(fade / 0.12);
    want.set(r.clip, [clipTime(c, r.clip, r.ct, r.loop), k]); if (pr.clip !== r.clip) want.set(pr.clip, [clipTime(c, pr.clip, pr.ct, pr.loop), 1 - k]); }
  for (const n of c.on) if (!want.has(n)){ c.A[n].stop(); c.A[n].enabled = false; c.on.delete(n); }
  for (const [n, [ct, w]] of want){ const a = c.A[n]; if (!c.on.has(n)){ a.enabled = true; a.play(); c.on.add(n); } a.time = ct; a.setEffectiveWeight(w); }
  c.mixer.update(0);
  if (s.k === 'pose' && !s.pitch && r.p.y > 1.5 && Math.hypot(r.p.x - T.TREE.x, r.p.z - T.TREE.z) < 9) settle(c);
  if (s.clear || s.k === 'cling' || s.k === 'leap') unstick(c);
  if ((s.k === 'go' && s.ups) || s.k === 'cling') hug(c);
  jaw(c, t); }
// a cat posed up the chestnut, down onto the bark under its paws (onto the snow lying on it, 1 cm into it), as the game's cat is (catOnBark): the bark found straight under its fore
// and its hind paws, it leans with the slope (0.2 rad at most) and comes down onto whichever pair would go in deeper, the others a little
// clear; a sitting cat can lean no further without its haunches going into the bark behind it, so the seats are where the limbs level out
var _rc = null, _bark = null;
function barkMeshes(){ if (_bark) return _bark; const THREE = T.THREE, M = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  return _bark = [...T.tree.perch.values(), ...T.tree.perchRoots].map(g => { const m = new THREE.Mesh(g, M); m.position.copy(T.TREE); m.updateMatrixWorld(); return m; }); }
function settle(c){ const THREE = T.THREE, R = c.root, B = c.B; _rc = _rc || new THREE.Raycaster();
  const mid = (a, b) => a.getWorldPosition(new THREE.Vector3()).add(b.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);
  const under = p => { _rc.set(new THREE.Vector3(p.x, p.y + 0.3, p.z), new THREE.Vector3(0, -1, 0)); _rc.far = 0.9;   // (the first bark under the paw: not a branch over it)
    for (const h of _rc.intersectObjects(barkMeshes(), false)) if (h.point.y <= p.y + 0.12){ const b = h.point.y, sn = snowUnder(p.x, p.y + 0.25, p.z, 0.6);
      return sn !== null && sn > b - 0.02 && sn - b < 0.25 ? Math.max(b, sn - ROOF_IN) : b; }   // (and the snow lying on it, the paw 1 cm in)
    return null; };
  let lean = 0; for (let it = 0; it < 3; it++){ R.updateMatrixWorld(true);
    const pF = mid(B.claw_fL, B.claw_fR), pH = mid(B.claw_bL, B.claw_bR), bF = under(pF), bH = under(pH); if (bF === null || bH === null) return;
    const eF = pF.y - bF - 0.016, eH = pH.y - bH - 0.016, d = Math.max(0.12, Math.hypot(pF.x - pH.x, pF.z - pH.z));   // (a paw's middle 16 mm over what it stands on)
    if (it < 2){ const a = clampV(lean + Math.atan2(eF - eH, d), -0.2, 0.2) - lean; lean += a; R.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a)); }
    else R.position.y -= Math.min(eF, eH); }
  R.updateMatrixWorld(true); }
// a cat climbing out of the chestnut's wood: its head and body (not its paws, which hold on) out of any limb or branch they are in,
// the whole cat moved, by the deepest, a few times over
var TREEB = ['head', 'ear_2L', 'ear_2R', 'mustacheL', 'mustacheR', 'neck', 'spine_02', 'spine_03', 'spine_04', 'spine_05', 'Spine_base', 'hip_bL', 'hip_bR', 'shoulder_bladeL', 'shoulder_bladeR'], _segW = null;
function barkSegs(){ return _segW || (_segW = T.tree.segs.filter(g => Math.max(g.r0, g.r1) > 0.03).map(g => ({ a: g.a.clone().add(T.TREE), b: g.b.clone().add(T.TREE), r0: g.r0, r1: g.r1 }))); }
// a cat climbing the chestnut, or clinging to it: its body in to the bark as drawn (along its up, the bark's normal), its back HUG_BODY off
// it, as a cat climbing holds itself close, its paws gripping at most HUG_IN into it. The ways up are laid on the limbs' round skeleton,
// which on some sides stands 10-15 cm proud of the drawn bark (the trunk is not round), and the run holds its body high on straight legs:
// up the trunk, seen side on, that left it standing off the bark on stilts
function hug(c){ const THREE = T.THREE, R = c.root, P = new THREE.Vector3(), up = new THREE.Vector3(), dn = new THREE.Vector3(); _rc = _rc || new THREE.Raycaster();
  R.updateMatrixWorld(true); up.set(0, 1, 0).applyQuaternion(R.quaternion); dn.copy(up).negate();
  const over = names => names.map(n => { c.B[n].getWorldPosition(P); _rc.set(P.addScaledVector(up, 0.4), dn); _rc.far = 1.2; const h = _rc.intersectObjects(barkMeshes(), false)[0]; return h ? h.distance - 0.4 : null; }).filter(v => v !== null);
  const paws = over(['claw_fL', 'claw_fR', 'claw_bL', 'claw_bR']), back = over(['neck', 'spine_03', 'spine_05', 'Spine_base']); if (paws.length < 2 || back.length < 2) return;
  const d = Math.min(Math.min(...back) - HUG_BODY, Math.min(...paws) + HUG_IN); if (d > 0.005 && d < 0.6) R.position.addScaledVector(dn, d);
  R.updateMatrixWorld(true); }
var HUG_BODY = 0.12, HUG_IN = 0.08;
function unstick(c){ const THREE = T.THREE, R = c.root, P = new THREE.Vector3();
  const S = barkSegs();
  for (let it = 0; it < 4; it++){ R.updateMatrixWorld(true); let worst = null;
    for (const n of TREEB){ c.B[n].getWorldPosition(P); const m = n === 'head' ? 0.06 : /^(ear|mus)/.test(n) ? 0.01 : 0.07;   // (the body's half thickness round its bones)
      for (const g of S){ const ab = g.b.clone().sub(g.a), f = clampV(P.clone().sub(g.a).dot(ab) / ab.lengthSq(), 0, 1), q = g.a.clone().addScaledVector(ab, f), d = P.distanceTo(q) - (g.r0 + (g.r1 - g.r0) * f) - m;
        if (d < 0 && (!worst || d < worst.d)) worst = { d, n: P.clone().sub(q).normalize() }; } }
    if (!worst) break; R.position.addScaledVector(worst.n, -worst.d + 0.005); }
  R.updateMatrixWorld(true); }
// the jaw: open round the carrot, a garland's end, the star (as the game opens its cat's for a meow, a turn of the mouth's bone on the
// head's side to side axis); c.jaw: [opening, open, closing, shut]
var tnow_ = 0;
function jawK(c, t){ let k = 0; for (const [a, b, e, f] of c.jaw || []) k = Math.max(k, s01((t - a) / (b - a)) * (1 - s01((t - e) / (f - e)))); return k; }
// (held: the clip's own mouth, which opens and shuts as it runs and leaps, given over to the one open pose, so it holds still on what it carries)
function jaw(c, t){ tnow_ = t; const k = jawK(c, t); if (k < 1e-3) return;
  c.B.mouth.quaternion.slerp(c.jawOpen, k); c.B.mouth.updateMatrixWorld(true); }

// ---------------------------------------------------------------- the cats' parts
// (a roof's top as the night has it: the snow as drawn on it, the paws 1 cm into it, no more. The tracks are laid before the snow comes,
// and the game's catSurf follows the snow as it lies at the time, as a flat depth, and sinks its cat 3 cm into it)
var ROOF_IN = 0.01;
function snowTop(x, z){ const u = T.snowU, s = u.value; u.value = 1; const y = T.catSurf(x, z); u.value = s; const sn = snowUnder(x, y + 0.5, z, 1.0);
  return (sn !== null ? sn : y + 0.03) - ROOF_IN; }
// the snow as drawn, filed by 0.5 m square on the ground (its triangles, each in every square under it), for a look straight down
var _sg = null, SG = 0.5;
function snowGrid(){ if (_sg) return _sg; const g = T.snowLayer.geometry, P = g.attributes.position, I = g.index, M = T.snowLayer.matrixWorld, n = I ? I.count / 3 : P.count / 3;
  const xyz = new Float32Array(P.count * 3), v = new T.THREE.Vector3(); T.snowLayer.updateMatrixWorld(true);
  for (let i = 0; i < P.count; i++){ v.fromBufferAttribute(P, i).applyMatrix4(M); xyz[3 * i] = v.x; xyz[3 * i + 1] = v.y; xyz[3 * i + 2] = v.z; }
  const cells = new Map();
  for (let t = 0; t < n; t++){ const a = I ? I.getX(3 * t) : 3 * t, b = I ? I.getX(3 * t + 1) : 3 * t + 1, c = I ? I.getX(3 * t + 2) : 3 * t + 2;
    const xs = [xyz[3 * a], xyz[3 * b], xyz[3 * c]], zs = [xyz[3 * a + 2], xyz[3 * b + 2], xyz[3 * c + 2]];
    const i0 = Math.floor(Math.min(...xs) / SG), i1 = Math.floor(Math.max(...xs) / SG), j0 = Math.floor(Math.min(...zs) / SG), j1 = Math.floor(Math.max(...zs) / SG);
    if ((i1 - i0 + 1) * (j1 - j0 + 1) > 400) continue;   // (the ground's own, metres across: the ground is not looked at here)
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++){ const k = i * 100003 + j; let L = cells.get(k); if (!L) cells.set(k, L = []); L.push(a, b, c); } }
  return _sg = { xyz, cells }; }
// the snow's top straight under (x, y0, z) (null: none within `far`)
function snowUnder(x, y0, z, far = 1){ const G = snowGrid(), L = G.cells.get(Math.floor(x / SG) * 100003 + Math.floor(z / SG)); if (!L) return null; const X = G.xyz; let best = null;
  for (let q = 0; q < L.length; q += 3){ const a = 3 * L[q], b = 3 * L[q + 1], c = 3 * L[q + 2];
    const x1 = X[a], z1 = X[a + 2], x2 = X[b], z2 = X[b + 2], x3 = X[c], z3 = X[c + 2], d = (z2 - z3) * (x1 - x3) + (x3 - x2) * (z1 - z3); if (Math.abs(d) < 1e-12) continue;
    const l1 = ((z2 - z3) * (x - x3) + (x3 - x2) * (z - z3)) / d, l2 = ((z3 - z1) * (x - x3) + (x1 - x3) * (z - z3)) / d, l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue; const y = l1 * X[a + 1] + l2 * X[b + 1] + l3 * X[c + 1];
    if (y <= y0 && y >= y0 - far && (best === null || y > best)) best = y; }
  return best; }

var roof = (x, z) => V(x, snowTop(x, z), z);
var GB = [-126.3, -122.9, -119.5, -116.1, -112.7, -109.3, -105.9];   // (between one garage's roof and the next: a step up or down, leapt)
// the chestnut's ways up (the game's own, for its cat): five, one out along each limb. [the climb up the bark, then along the limb], each
// point with the bark's or the limb's normal
function treeWays(){ if (CV.ways) return CV.ways; const out = [];
  for (const L of T.tree.limbs){ const fork = L[L.length - 1];
    for (const g of T.tree.segs) if (g.depth === 2 && g.a.distanceTo(fork) < 1e-6){ const g2 = T.tree.segs.find(h => h.depth === 2 && h.a.distanceTo(g.b) < 1e-6);
      const W = T.catTreeRoute(L, g, g2); out.push({ bark: W.filter(w => w.kind === 'c' || w.kind === 'j'), limb: W.filter(w => w.kind === 't'), ground: W[0].p.clone() }); break; } }
  return CV.ways = out; }
// a seat on a limb: where along its way (0-1), and the cat's up there (half the limb's normal, half the sky)
function seat(w, f){ const L = treeWays()[w].limb, i = Math.min(L.length - 1, Math.round(f * (L.length - 1))); return { p: L[i].p.clone(), up: L[i].n.clone().lerp(V(0, 1, 0), 0.55).normalize(), i, w,
  fwd: L[Math.min(L.length - 1, i + 1)].p.clone().sub(L[Math.max(0, i - 1)].p).setY(0).normalize() }; }
// a seat where its limb levels out enough to sit on (they climb at 45-50° from the trunk, and level out near their forks): the least
// sloping of its way's points past the middle; sitting across the limb, facing the side of it nearer `face` (the house, unless told:
// along it, on a slope, the fore paws or the hind are always in the air)
function flatSeat(w, face = V(0, 0, -1)){ const L = treeWays()[w].limb; let bi = L.length - 1, bs = -9;
  // (and of those under 30°, the one with the most room round a cat sitting there: no branch up through it)
  const S0 = T.tree.segs.map(g => ({ a: g.a.clone().add(T.TREE), b: g.b.clone().add(T.TREE), r0: g.r0, r1: g.r1 })), room = p => { let m = 9; for (const g of S0){ const ab = g.b.clone().sub(g.a), f = clampV(p.clone().sub(g.a).dot(ab) / ab.lengthSq(), 0, 1), d = p.distanceTo(g.a.clone().addScaledVector(ab, f)) - (g.r0 + (g.r1 - g.r0) * f); if (d < m) m = d; } return m; };
  for (let i = Math.floor(L.length / 2); i < L.length - 1; i++){ const sl = Math.acos(Math.min(1, L[i].n.y)), p = L[i].p, up = L[i].n.clone().lerp(V(0, 1, 0), 0.6).normalize();
    const sc = Math.min(room(p.clone().addScaledVector(up, 0.14)), room(p.clone().addScaledVector(up, 0.3))) - (sl > 0.52 ? 1 : 0.15 * sl); if (sc > bs){ bs = sc; bi = i; } }
  const S = seat(w, bi / (L.length - 1)), across = V(-S.fwd.z, 0, S.fwd.x); if (across.dot(face) < 0) across.negate(); S.along = S.fwd; S.fwd = across; return S; }
// the middle of the fork a limb's flat seat is at (the white one's sits on the fork's lip, its tail over the side): between the limbs
// leaving it, a little in, square to `face`; settle lets it down onto the bark
var FORK_IN = 0.09;
function forkSeat(w, face){ const S = flatSeat(w), G = T.tree.segs; let F = null;
  for (const g of G){ const e = g.b.clone().add(T.TREE); if (e.distanceTo(S.p) > 0.5 || (F && e.distanceTo(S.p) >= F.e.distanceTo(S.p))) continue;
    const kids = G.filter(h => h.a.distanceTo(g.b) < 1e-6); if (kids.length >= 2) F = { e, kids }; }
  if (!F) return S; const bis = F.kids.reduce((a, h) => a.add(h.b.clone().sub(h.a).normalize()), V(0, 0, 0)).setY(0).normalize();
  return Object.assign(S, { p: F.e.clone().addScaledVector(bis, FORK_IN).add(V(0, 0.38, 0)), up: V(0, 1, 0), fwd: face.clone().setY(0).normalize() }); }
// up the bark from the point nearest h high, then out along a limb to its i'th point
// (where the way steps from the trunk onto the limb, round the crotch, the limbs leave the trunk crowded together and a cat's body goes
// into the ones beside it: catAt lifts it out of them, clear)
// (and with `last`, on from there to that: a seat off the way, as the white one's in the middle of its fork)
function climb(tr, t0, t1, wBark, h, wLimb, i, last){ const W = treeWays(), B = W[wBark].bark.filter(b => b.p.y >= h - 0.2), L = W[wLimb].limb.slice(0, i + 1);
  const [pts, ups] = onBark([...B.map(b => b.p), ...L.map(l => l.p), ...(last ? [last] : [])], [...B.map(b => b.n), ...L.map(l => l.n), ...(last ? [V(0, 1, 0)] : [])]);
  tr.go(t0, pts, 'Run_F_IP', { ups, dur: t1 - t0, clear: true }); return pts[pts.length - 1]; }
// a way over the bark kept on it: in steps of 12 cm at most, each pushed out of whatever limb it would be inside (where the way steps
// from the trunk onto a limb, 0.9 m across the crotch at once, a straight line goes through the limbs beside it), on it, the bark's
// normal there the cat's up
function onBark(P, N){ const S = T.tree.segs.map(g => ({ a: g.a.clone().add(T.TREE), b: g.b.clone().add(T.TREE), r0: g.r0, r1: g.r1 })), pts = [], ups = [];
  const nearest = p => { let best = null; for (const g of S){ const ab = g.b.clone().sub(g.a), f = clampV(p.clone().sub(g.a).dot(ab) / ab.lengthSq(), 0, 1), q = g.a.clone().addScaledVector(ab, f), d = p.distanceTo(q) - (g.r0 + (g.r1 - g.r0) * f);
    if (!best || d < best.d) best = { d, n: p.clone().sub(q).normalize() }; } return best; };
  for (let i = 0; i < P.length; i++){ const n = i ? Math.max(1, Math.ceil(P[i].distanceTo(P[i - 1]) / 0.12)) : 1;
    for (let k = i ? 1 : 0; k <= n; k++){ const f = i ? k / n : 0, p = i ? P[i - 1].clone().lerp(P[i], f) : P[0].clone(), u = i ? N[i - 1].clone().lerp(N[i], f).normalize() : N[0].clone();
      for (let it = 0; it < 4; it++){ const b = nearest(p); if (b.d >= 0.01) break; p.addScaledVector(b.n, 0.01 - b.d); }
      const b = nearest(p); pts.push(p); ups.push(b.d < 0.06 ? b.n.lerp(u, 0.3).normalize() : u); } }
  return [pts, ups]; }
// the top of a segment of the chestnut at f (0-1) along it, and the bark's normal there (square to the segment, as near the sky as it goes)
function segTop(i, f){ const g = T.tree.segs[i], d = g.b.clone().sub(g.a), u = d.clone().normalize(), n = V(0, 1, 0).addScaledVector(u, -u.y).normalize(), r = g.r0 + (g.r1 - g.r0) * f;
  return { p: g.a.clone().add(T.TREE).addScaledVector(d, f).addScaledVector(n, r), n }; }
// ours from its seat to the twig the carrot hangs from: up its limb to the fork where the twig's branch leaves it (the limb's way), then
// out along that branch on its top (its segments, from the fork, a third of each at a step) to a perch a little short of the twig
function twigClimb(s){ const S = T.tree.segs, [ti, tf] = CV.twigAt, chain = [ti]; let g = S[ti];
  for (;;){ const j = S.findIndex(h => h.b.distanceTo(g.a) < 1e-5); if (j < 0 || S[j].depth < 2) break; chain.unshift(j); g = S[j]; }
  const fork = S[chain[0]].a.clone().add(T.TREE), L = treeWays()[s.w].limb; let fi = s.i, bd = 1e9; for (let j = s.i; j < L.length; j++){ const d = L[j].p.distanceTo(fork); if (d < bd){ bd = d; fi = j; } }
  if (bd > 0.6) console.warn('carnival: the twig\'s branch is not off our cat\'s limb', bd.toFixed(2));
  const limb = { pts: L.slice(s.i, fi + 1).map(l => l.p), ups: L.slice(s.i, fi + 1).map(l => l.n) }, branch = { pts: [L[fi].p], ups: [L[fi].n] }, pf = Math.max(0.05, tf - 0.2);
  for (const [k, i] of chain.entries()){ const last = k === chain.length - 1; for (const f of last ? [pf / 2, pf] : [1 / 3, 2 / 3, 1]){ const q = segTop(i, f); branch.pts.push(q.p); branch.ups.push(q.n); } }
  const P = segTop(ti, pf), fwd = segTop(ti, Math.min(1, pf + 0.1)).p.sub(P.p).normalize();
  return { limb, branch, perch: { p: P.p, n: P.n, fwd } }; }
var barkAt = (w, h) => { const B = treeWays()[w].bark; let best = B[0]; for (const b of B) if (Math.abs(b.p.y - h) < Math.abs(best.p.y - h)) best = b; return best; };

// a walk north along the garage roofs at x, from z0 to z1 between t0 and t1, a leap at each step between roofs (or at the times given)
function roofWalk(tr, t0, t1, x, z0, z1, at){ const bs = GB.filter(b => b < z0 - 0.5 && b > z1 + 0.5).sort((a, b) => b - a), LJ = 0.42, n = bs.length;   // (the nearest first: north is z falling)
  const v = (Math.abs(z1 - z0) - 0.9 * n) / Math.max(0.1, t1 - t0 - LJ * n);
  let t = t0, z = z0;
  bs.forEach((b, j) => { const za = b + 0.45, ta = at && at[j] != null ? at[j] : t + (z - za) / v;
    tr.go(t, [roof(x, z), roof(x, za)], 'Trot_F_IP'); tr.leap(ta, roof(x, b - 0.45), 0.28); t = ta + LJ; z = b - 0.45; });
  tr.go(t, [roof(x, z), roof(x, z1)], 'Trot_F_IP'); }

// the row's notes for each cat: [time, slot] (the score's bars 53-61)
var XYLO = {
  tux: [[52, 4], [52.5, 2], [52.75, 3], [53, 4], [53.5, 2], [53.75, 3], [54, 4], [54.25, 5], [54.5, 6], [54.75, 7]],
  ginger: [[56, 4], [56.5, 2], [56.75, 3], [57, 4], [57.5, 2], [57.75, 3]],
  tabby: [[56, 2], [56.5, 0], [56.75, 1], [57, 2], [57.5, 0], [57.75, 1]],
  white: [[58, 5], [58.5, 3], [58.75, 5], [59, 6], [59.5, 5], [59.75, 6]],
  tortie: [[58, 3], [58.5, 1], [58.75, 3], [59, 1], [59.5, 3], [59.75, 4]] };
for (let k = 0; k < 8; k++){ XYLO.ginger.push([60 + k / 8, k]); XYLO.tabby.push([60.125 + k / 8, k]); }   // (bar 61: the scale, in a chain)
// a run of leaps from head to head, landing on each note
function onHeads(tr, notes, h = 0.3){ for (let j = 0; j < notes.length; j++){ const [ht, slot] = notes[j]; ROWHITS.push([ht, slot]);
  if (j + 1 < notes.length){ const [nt, ns] = notes[j + 1]; tr.leap(ht, headTop(ROWK[ns], nt), ns === slot ? 0.18 : h * (0.6 + 0.2 * Math.abs(ns - slot)), { dur: nt - ht }); } } }
// the garlands: who carries one, from which limb's end, to where, leaping on which downbeat
var GARL = [{ cat: 1, way: 2, t: 64, to: () => GUTTER(7.4) },                // ginger: to the house's gutter, by my window
  { cat: 3, way: 1, t: 65, to: () => GUTTER(15.2) },                         // the white one: to the gutter further along
  { cat: 2, way: 3, t: 66, to: () => V(-3.75, 1.15, -126.55) },              // the tabby: to the corner of the gardens' fence, at the lane's end
  { cat: 4, way: 0, t: 67, to: () => roof(19.4, -139.2) }];   // the tortoiseshell: to the workshops' roof

function buildTracks(){ if (CV.tracked) return; CV.tracked = true; const C = CV.cats, THREE = T.THREE; ROWHITS.length = 0;
  C.forEach(c => c.jaw = []); C[0].jaw.push([39.9, 40.25, 77.3, 77.6], [77.85, 78.1, 79.7, 79.95]);   // (ours: the carrot, caught to hung; the star, taken up to tossed)
  const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  const [tux, ginger, tabby, white, tortie] = C.map(trk), cam8 = CATCH_CAM;
  // ---- our cat. Waiting on a garage roof; the leap for the carrot (bar 41); a look into the lens; at the head of the file north along the roofs
  const r0 = roof(-12.9, -118.4), land = roof(-12.05, -120.75);
  tux.hide(0).pose(35.5, r0, yawTo(r0, V(-8, 0, -123)), 'Sit_loop_1', { off: 0.7 }).pose(39.58, r0, yawTo(r0, land) - 0.6, 'JumpStart_F_IP', { rate: 1 })
    .leap(40.0, land, 0.95, { dur: 0.6 }).pose(40.6, land, yawTo(r0, land), 'JumpLand_F_IP').pose(41.4, land, yawTo(land, cam8), 'Sit_loop_1', { off: 0.2 });
  const z1 = -122.45; tux.go(44, [land, roof(-12.9, z1)], 'Trot_F_IP').leap(47.0, roof(-12.9, -123.35), 0.3, { dur: 0.45 }).go(47.45, [roof(-12.9, -123.35), roof(-12.9, -125.85)], 'Trot_F_IP')
    .leap(51.0, roof(-12.6, -126.75), 0.3, { dur: 0.42 }).leap(51.42, V(-10.4, 0, -128.6), 0.5, { dur: 0.5 }).hide(51.97);
  // ...the row: the call on the heads; the high G, a leap to the chestnut's bark; up, and out along the south limb to sit
  const n0 = XYLO.tux[0]; tux.leap(51.98, headTop(ROWK[n0[1]], 52), 0.01, { from: headTop(ROWK[n0[1]], 52).add(V(-0.5, 0.35, 0.1)), dur: 0.02 }); onHeads(tux, XYLO.tux);
  const b7 = barkAt(1, 2.7); tux.leap(54.75, b7.p, 0.35, { dur: 0.25 }).cling(55.0, b7.p, b7.n);
  const tuxSeat = flatSeat(4, V(-0.6, 0, 0.8)); climb(tux, 55.25, 56.6, 1, 2.7, 4, tuxSeat.i);
  tux.pose(56.6, tuxSeat.p, 0, 'Sit_loop_1', { fwd: tuxSeat.fwd, up: tuxSeat.up });
  // ---- the others. On the roofs to the south of it, their eyes lighting one after another (bar 43); north along the roofs in file
  const rs = [[ginger, -117.6, -124.2, -13.3], [tabby, -114.2, -121.0, -13.1], [white, -110.9, -117.7, -13.35], [tortie, -107.5, -114.5, -13.2]];
  for (const [c, za, zb, x] of rs){ const p = roof(x, za); c.hide(0).pose(39.0, p, yawTo(p, land), 'Sit_loop_1', { off: za * 0.37 % 3 }); roofWalk(c, 44.2 + (za + 117.6) * -0.04, 51.9, x, za, zb); c.hide(51.97); }
  // ...in from the left before the row, to sit and watch ours; then their thirds, two at a time; the chain; up the bark after ours
  const front = s => V(ROWX(s) + 0.1, 0, ROWZ + 1.35), offL = V(-5.5, 0, -135.2);
  const comeIn = (c, t0, t1, s) => { c.go(t0, [offL, V(-2, 0, -135.4), front(s)], 'Run_F_IP', { dur: t1 - t0 }); c.pose(t1, front(s), Math.PI, 'Sit_loop_1', { off: s * 0.4 }); };
  comeIn(ginger, 53.1, 54.5, 4); comeIn(tabby, 53.4, 54.8, 2); comeIn(white, 53.7, 55.3, 5); comeIn(tortie, 54.0, 55.6, 3);
  const up = (c, notes, t0) => { c.pose(t0 - 0.84, front(notes[0][1]), Math.PI, 'JumpStart_F_IP').leap(t0 - 0.42, headTop(ROWK[notes[0][1]], notes[0][0]), 0.35, { dur: 0.42 }); };
  // ginger and the tabby: their bars; down to the left; the chain at bar 61; up the bark
  for (const [c, wb, wl] of [[ginger, 2, 2], [tabby, 3, 3]]){ const N = XYLO[c === ginger ? 'ginger' : 'tabby'], th = N.slice(0, 6), ch = N.slice(6);
    up(c, th, th[0][0]); onHeads(c, th); const last = th[5], waitP = V(c === ginger ? -1.0 : -1.9, 0, ROWZ + (c === ginger ? 0.9 : 0.2));
    c.leap(last[0], waitP, 0.4, { dur: 0.55 }).pose(last[0] + 0.55, waitP, Math.PI / 2, 'Sit_loop_1');
    c.pose(ch[0][0] - 0.4, waitP, Math.PI / 2, 'JumpStart_F_IP').leap(ch[0][0] - 0.25, headTop(ROWK[0], ch[0][0]), 0.3, { dur: 0.25 }); onHeads(c, ch, 0.22);
    const b = barkAt(wb, 3.0), tEnd = ch[7][0]; c.leap(tEnd, b.p, 0.3, { dur: 0.3 }).cling(tEnd + 0.3, b.p, b.n);
    const s = flatSeat(wl); climb(c, tEnd + 0.45, tEnd + 1.6, wb, 3.0, wl, s.i); c.pose(tEnd + 1.6, s.p, 0, 'Sit_loop_1', { fwd: s.fwd, up: s.up, off: wb }); }
  // the white and the tortoiseshell: their bars; down in front; round the trunk to its east side and up
  for (const [c, wb, wl, tUp, around] of [[white, 1, 1, 61.3, V(10.2, 0, -136.2)], [tortie, 0, 0, 61.4, V(12.4, 0, -135.5)]]){ const N = XYLO[c === white ? 'white' : 'tortie'];
    up(c, N, N[0][0]); onHeads(c, N); const last = N[N.length - 1], dn = front(last[1]).add(V(0.3, 0, 0.55));
    c.leap(last[0], dn, 0.35, { dur: 0.45 }); const g = treeWays()[wb].ground;
    c.go(last[0] + 0.45, [dn, around, g], 'Run_F_IP', { dur: tUp - last[0] - 0.45 - 0.05 });
    const b = barkAt(wb, 1.9); c.leap(tUp - 0.05, b.p, 0.3, { dur: 0.3 }).cling(tUp + 0.25, b.p, b.n);
    const s = c === white ? forkSeat(wl, V(0.15, 0, -1)) : flatSeat(wl); climb(c, tUp + 0.4, tUp + 1.7, wb, 1.9, wl, s.i, c === white ? s.p : null); c.pose(tUp + 1.7, s.p, 0, 'Sit_loop_1', { fwd: s.fwd, up: s.up, off: wb }); }
  // ---- the garlands (bars 65-68): from the limbs' ends out to the gutter, the fences and the workshops' roof, one a bar, each its end in its teeth
  for (const G of GARL){ const c = [tux, ginger, tabby, white, tortie][G.cat], L = treeWays()[G.way].limb, end = L[L.length - 1];
    const toP = G.to(); G.from = end.p.clone().add(V(0, 0.05, 0));
    c.go(G.t - 1.0, [c.at(), ...L.slice(flatSeat(G.way).i + 1).map(l => l.p), G.from], 'Run_F_IP', { dur: 0.6, ups: null, clear: true }).pose(G.t - 0.4, G.from, yawTo(G.from, toP), 'JumpStart_F_IP', { clear: true });
    c.leap(G.t, toP, 1.6 + 0.15 * G.from.distanceTo(toP), { dur: 0.95 }).pose(G.t + 0.95, toP, yawTo(G.from, toP), 'JumpLand_F_IP'); if (G.t + 1.75 < 68) c.pose(G.t + 1.75, toP, yawTo(toP, G.from), 'Sit_loop_1');
    G.c = C[G.cat]; C[G.cat].jaw.push([G.t - 0.15, G.t, G.t + 0.95, G.t + 1.2]); }   // (its end in its teeth, from the leap to the landing)
  // ---- back up the tree, seated, for the lane (bar 69) and the dressing of it
  const seats = { 1: flatSeat(2), 2: flatSeat(3), 3: flatSeat(1), 4: flatSeat(0) };
  for (const [i, s] of Object.entries(seats)){ const c = [tux, ginger, tabby, white, tortie][i]; c.pose(68, s.p, 0, 'Sit_loop_1', { fwd: s.fwd, up: s.up, off: i * 0.8 }); C[i].seat = s; }
  // the decorations (bars 77-80): a swipe of a paw on a beat, a bauble on the branch beside it
  CV.hang = [];
  for (let b = 0; b < 12; b++){ if (b === 3) continue; const i = [1, 2, 3, 4][b % 4], s = C[i].seat, tb = 76 + b / 3, c = [tux, ginger, tabby, white, tortie][i];
    c.pose(tb - 0.3, s.p, 0, b % 2 ? ATK_R : ATK_L, { fwd: s.fwd, up: s.up, off: 0.1 }).pose(tb + 0.55, s.p, 0, 'Sit_loop_1', { fwd: s.fwd, up: s.up, off: b * 0.3 });
    const side = V(0, 1, 0).cross(s.fwd).normalize().multiplyScalar(b % 2 ? 0.32 : -0.32); CV.hang.push({ t: tb, p: s.p.clone().add(side).add(V(0, -0.22, 0)), i: b }); }
  // ...ours: out along the south limb to the twig over the little one's place at the end, the carrot hung there (tock, bar 77, beat 3)
  // (up its limb on the bark, walking, then out along the twig's branch creeping low, pitched as each rises; at the twig a paw down, and
  // the carrot let go of onto its thread)
  const CW = twigClimb(tuxSeat), perch = CW.perch, HANG = CV.clips.includes('Attack_down') ? 'Attack_down' : ATK_R, sitUp = perch.n.clone().lerp(V(0, 1, 0), 0.5).normalize();
  tux.pose(68, tuxSeat.p, 0, 'Sit_loop_1', { fwd: tuxSeat.fwd, up: tuxSeat.up }).pose(70.0, tuxSeat.p, 0, 'Sit_end', { fwd: tuxSeat.fwd, up: tuxSeat.up });
  // (where its seat is the fork itself, there is no walk up the limb: only the creep, at the crouch's own pace, to be at the twig on time)
  const CREEP = CV.clips.includes('Crouch_F_IP') ? 'Crouch_F_IP' : 'Walk_F_IP', bl = CW.branch.pts.reduce((a, q, j) => a + (j ? q.distanceTo(CW.branch.pts[j - 1]) : 0), 0);
  if (CW.limb.pts.length > 1) tux.go(71.2, CW.limb.pts, 'Walk_F_IP', { ups: CW.limb.ups, dur: 2.4 }).go(73.6, CW.branch.pts, CREEP, { ups: CW.branch.ups, dur: 3.1 });
  else { const dur = clampV(bl / (GAITS[CREEP] || 0.4), 2.5, 5.5); tux.go(76.7 - dur, CW.branch.pts, CREEP, { ups: CW.branch.ups, dur }); }
  tux.pose(76.7, perch.p, 0, HANG, { fwd: perch.fwd, up: perch.n, pitch: true, off: 0.25 }).pose(77.7, perch.p, 0, 'Sit_loop_1', { fwd: perch.fwd, up: sitUp });
  // ...the red star, carried up the crown ti, do, re (bar 80), set on the topmost twig on beat 3
  const top = CV.top, steps = CV.starSteps; tux.pose(78.3, perch.p, 0, 'JumpStart_F_IP', { fwd: steps[0].clone().sub(perch.p).setY(0), up: sitUp });
  let from = perch.p; steps.forEach((p, j) => { tux.leap(78.67 + j / 3, p, 0.35, { dur: 1 / 3, from }); from = p; });
  const starSeat = CV.starSeat; tux.pose(79.67, starSeat, 0, ATK_R, { fwd: top.clone().sub(starSeat).setY(0).normalize() }).pose(80.15, starSeat, 0, 'Sit_loop_1', { fwd: V(0.2, 0, 1) });   // (it reaches up and tosses the star onto the top)
  // ---- the ring (bars 85-92): ours by the star; the rest in the branches. Then (bar 93) in the fork of the limb towards my window, three
  // branches meeting under it, looking in at me (still: the view closes in on it)
  const winP = CV.winFork, me = V(5.4, 8.95, -150);
  tux.pose(92, winP, yawTo(winP, me), 'Sit_loop_1');
  // ---- the galop: up at the streamers (bar 99); ours running the ring's heads (bars 103-104), in mid-leap when the band stops
  for (const [i, s] of Object.entries(seats)){ const c = [tux, ginger, tabby, white, tortie][i], tl = 98.55 + i * 0.09, hi = s.p.clone().add(V(0, 0.9, 0));
    c.pose(96, s.p, 0, 'Sit_loop_1', { fwd: s.fwd, up: s.up, off: i }).leap(tl, hi, 0.25, { dur: 0.33 }).leap(tl + 0.33, s.p, 0.1, { dur: 0.33 }).pose(tl + 0.66, s.p, 0, 'Sit_loop_1', { fwd: s.fwd, up: s.up, off: i }); }
  tux.pose(96, winP, yawTo(winP, me), 'Sit_loop_1').leap(98.6, winP.clone().add(V(0, 1.0, 0.4)), 0.2, { dur: 0.35 }).leap(98.95, winP, 0.1, { dur: 0.35 }).pose(99.3, winP, yawTo(winP, me), 'Sit_loop_1');
  { const i0 = RINGK.indexOf('D3'), seq = [0, -1, -2, -3, -4, -3, -2, -1, 0, 1].map(d => RINGK[(i0 + d + 16) % 16]), at = j => j ? 102.125 + (j - 1) * 0.25 : 102;
    tux.leap(101.98, headTop(seq[0], 102), 0.01, { from: headTop(seq[0], 102).add(V(0, 0.3, 0)), dur: 0.02 });
    for (let j = 0; j + 1 < seq.length; j++) tux.leap(at(j), headTop(seq[j + 1], at(j + 1)), j ? 0.4 : 0.15, { dur: at(j + 1) - at(j) }); }
  // two of the others from limb to limb, caught in the air by the freeze
  ginger.leap(103.7, seat(1, 0.3).p, 1.0, { dur: 0.7 }); white.leap(103.8, seat(3, 0.7).p, 0.9, { dur: 0.6 });
  for (const c of C){ c.track.sort((a, b) => a.t0 - b.t0); segEnds(c.track); for (const s of c.track) if (s.dur && s.k === 'leap') s.t1 = Math.min(s.t1, s.t0 + s.dur); }
  ROWHITS.sort((a, b) => a[0] - b[0]); }

// ================================================================ the things: carried, hung, lit, thrown
var GUTTER = x => { const sn = snowUnder(x, 11.6, -149.72, 2); return V(x, sn !== null ? sn - ROOF_IN : 10.62, -149.72); };   // (on the snow at the eaves, 1 cm in)
var ONCE = new Set(['JumpStart_F_IP', 'JumpLand_F_IP', 'Sit_start', 'Sit_end', 'JumpUp1_end_IP', 'JumpUp3_end_IP', 'JumpStart_place_IP', 'JumpLand_Place', 'CrouchIdle_start', 'CrouchIdle_end', 'Co_attack_F', 'Co_attack_L', 'Co_attack_R']);   // (clips played once and held, not looped; the paw's swipes too: see catsLoad)
var ATK_R = 'Attack_R', ATK_L = 'Attack_L';
var glowTex = () => CV.glowTex || (CV.glowTex = canvasTex(64, 64, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.75)'); g.addColorStop(0.45, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }));
// a cloud of glowing points, each its own colour (black: not there): additive, never in the depth buffer
// the lane's eight's lit buttons: a little light round each, in its colour, while he is dressed; every colour as bright as the others
// (a white or a yellow light is many times a blue or a purple one: each brought to the same brightness, BTN_LIGHT)
var BTN_HALO = 0.4, BTN_LIGHT = 0.3;
function buttonsAt(){ const THREE = T.THREE; if (!CV.btn){ const L = []; for (const k in SCARF) for (const I of men()[k].items) if (I.glow){ const c = new THREE.Color(I.glow);
      c.multiplyScalar(1 / (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b)); L.push({ g: men()[k].g, I, c }); }
    CV.btn = { L, G: glows(L.length, BTN_HALO), P: new THREE.Vector3() }; }
  const B = CV.btn; B.L.forEach((b, i) => { const on = b.g.visible && b.I.m.visible !== false && b.I.m.material === b.I.m.userData.m1 ? BTN_LIGHT : 0; b.I.m.getWorldPosition(B.P);
    B.G.set(i, B.P, b.c.r * on, b.c.g * on, b.c.b * on); }); B.G.done(); }
function glows(n, size){ const THREE = T.THREE, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.PointsMaterial({ size, map: glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false });
  const P = new THREE.Points(g, m); P.frustumCulled = false; P.renderOrder = 5; T.scene.add(P); P.n = n;
  P.set = (i, p, r, gg, b) => { g.attributes.position.setXYZ(i, p.x, p.y, p.z); g.attributes.color.setXYZ(i, r, gg, b); };
  P.done = () => { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; }; return P; }
var _M = null, _Q = null, _S = null, _P = null;
function inst(I, i, p, q, s){ const THREE = T.THREE; _M = _M || new THREE.Matrix4(); _S = _S || new THREE.Vector3(); _M.compose(p, q, typeof s === 'number' ? _S.setScalar(s) : s); I.setMatrixAt(i, _M); }

// ---------------------------------------------------------------- the carrot and the star
// the carrot: off the little one's face (bar 40), caught in our cat's teeth (bar 41), carried crosswise; hung on a twig of the chestnut
// over the place the little one will stand in when the band stops (bar 77); slipping off it (bar 107) and falling, nose first, back onto his face
function carrotPlan(){ if (CV.carrot) return; const THREE = T.THREE, sm = men()[LITTLE], nose = sm.items.find(I => I.kind === 'nose').m, cats = CV.cats;
  const c = new THREE.Mesh(nose.geometry, nose.material); c.castShadow = true; c.visible = false; T.scene.add(c); CV.carrot = c;
  const pose = t => { applyPose(sm, manP(LITTLE, t)); sm.g.updateMatrixWorld(true); const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); nose.matrixWorld.decompose(p, q, s); return { p, q, s }; };
  CV.noseOff = pose(NOSE_OFF); CV.noseOn = pose(FREEZE);
  // the twig: the branch over the nose's place at the end; the carrot hangs from it on a thread
  const N = CV.noseOn.p, P = new THREE.Vector3(); let best = null, bd = 1e9;
  for (const [si, s] of T.tree.segs.entries()){ if (s.depth < 2) continue; for (let k = 0; k <= 6; k++){ P.copy(s.a).lerp(s.b, k / 6).add(T.TREE); if (P.y > 10.5 || P.y < 6) continue; const d = Math.hypot(P.x - N.x, P.z - N.z) + 0.05 * (P.y - 6); if (d < bd){ bd = d; best = P.clone(); CV.twigAt = [si, k / 6]; } } }
  CV.twig = best; CV.hangP = V(N.x, best.y - 0.32, N.z);
  { const H = T.HOME; let b = null, d0 = 1e9; for (const s of T.tree.segs){ if (s.r1 < 0.05) continue; for (let k = 0; k <= 4; k++){ P.copy(s.a).lerp(s.b, k / 4).add(T.TREE); const d = P.distanceTo(H); if (d < d0){ d0 = d; b = P.clone(); } } } CV.winTwig = b.add(V(0, 0.07, 0));
    // (and the fork nearest that, where three or more of the tree's stretches meet: a seat with wood under every paw, a little out of
    // it towards my window, on top of the thickest of them; settle lets the cat down onto it)
    const ends = new Map(), key = v => v.toArray().map(x => x.toFixed(3)).join(); for (const s of T.tree.segs) for (const v of [s.a, s.b]){ const k = key(v); const e = ends.get(k) || { p: v.clone().add(T.TREE), n: 0, r: 0 }; e.n++; e.r = Math.max(e.r, v === s.a ? s.r0 : s.r1); ends.set(k, e); }
    let f = null; for (const e of ends.values()) if (e.n >= 3 && (!f || e.p.distanceTo(CV.winTwig) < f.p.distanceTo(CV.winTwig))) f = e;
    CV.winFork = f.p.clone().add(V(5.4, 0, -150).sub(f.p).setY(0).normalize().multiplyScalar(WINF_OUT)).add(V(0, f.r + 0.01, 0)); }
  const th = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 4), new THREE.MeshBasicMaterial({ color: '#d8d0c0' })); th.visible = false; T.scene.add(th); CV.thread = th;
  // the star (makeStar); and the way up the crown to the top (three leaps, on ti, do, re)
  let top = null; for (const tp of T.tree.tips){ const p = tp.p.clone().add(T.TREE); if (!top || p.y > top.y) top = p; } CV.top = top;
  const near = (q, minR) => { let b = null, d0 = 1e9; for (const s of T.tree.segs) for (let k = 0; k <= 4; k++){ const r = s.r0 + (s.r1 - s.r0) * k / 4; if (r < minR) continue; P.copy(s.a).lerp(s.b, k / 4).add(T.TREE); const d = P.distanceTo(q); if (d < d0){ d0 = d; b = P.clone(); } } return b; };
  const tw = best.clone().add(V(0.05, 0.1, -0.25)); CV.starSeat = near(top.clone().add(V(0, -0.75, 0)), 0.03).add(V(0, 0.05, 0));
  CV.starSteps = [near(tw.clone().lerp(CV.starSeat, 0.36), 0.06).add(V(0, 0.06, 0)), near(tw.clone().lerp(CV.starSeat, 0.7), 0.045).add(V(0, 0.05, 0)), CV.starSeat];
  const st = makeStar(); st.visible = false; T.scene.add(st); CV.star = st; }
// the star: five slender points, each faceted like a low roof, ridged from the middle out to its tip and creased in to the notches either
// side of it; red glass in a gold wire frame along every edge, ridge and crease, front and back; and below, from the bottom notch, a gold
// wire coil widening downwards, that it sits on the topmost twig by. In its own frame: in the xy plane, a point up (+y), its middle the
// origin, the coil down along -y. Carried with the notch at the upper right (O[9]) in the teeth, the two points beside it up either side of
// the muzzle (hold), the star hanging below the chin, tipped out forwards
var WINF_OUT = 0.08;   // (how far out of the fork by my window, towards it, ours sits)
var STAR = { ro: 0.2, ri: 0.078, h: 0.034, wire: 0.0042 };
function makeStar(){ const THREE = T.THREE, { ro, ri, h, wire } = STAR, O = [], v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  for (let i = 0; i < 10; i++){ const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro; O.push(v3(r * Math.cos(a), r * Math.sin(a), 0)); }
  const F = v3(0, 0, h), Bk = v3(0, 0, -h), pos = [];
  for (let i = 0; i < 10; i++){ const a = O[i], b = O[(i + 1) % 10]; pos.push(...F.toArray(), ...a.toArray(), ...b.toArray(), ...Bk.toArray(), ...b.toArray(), ...a.toArray()); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.computeVertexNormals();
  const parts = [], cyl = (a, b, r) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 6, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().normalize())); g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray()); parts.push(g); };
  const knob = (p, r) => { const g = new THREE.SphereGeometry(r, 8, 6); g.translate(p.x, p.y, p.z); parts.push(g); };
  for (let i = 0; i < 10; i++){ cyl(O[i], O[(i + 1) % 10], wire); cyl(F, O[i], wire * 0.8); cyl(Bk, O[i], wire * 0.8); knob(O[i], wire * 1.3); }
  knob(F, wire * 1.7); knob(Bk, wire * 1.7);
  // the coil: a short stem down from the bottom notch, then seven and a half turns, 11 cm long, from 1.1 cm round to 3.5
  const y0 = -ri - 0.016, H = 0.11, NT = 7.5, cp = [O[5].clone(), v3(0, y0 + 0.006, 0.004)];
  for (let k = 0; k <= 150; k++){ const f = k / 150, a = f * NT * Math.PI * 2, r = 0.011 + 0.024 * f; cp.push(v3(r * Math.sin(a), y0 - H * f, r * Math.cos(a))); }
  parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp), 600, wire * 0.75, 5, false));
  const P = [], N = []; for (const g0 of parts){ const g = g0.index ? g0.toNonIndexed() : g0; for (const v of g.attributes.position.array) P.push(v); for (const v of g.attributes.normal.array) N.push(v); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const glass = new THREE.MeshPhysicalMaterial({ color: '#d0101c', roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.45,
    side: THREE.DoubleSide, depthWrite: false, flatShading: true, emissive: new THREE.Color('#ff1a24'), emissiveIntensity: 0.08 });
  const gold = new THREE.MeshStandardMaterial({ color: '#d8aa3c', metalness: 0.65, roughness: 0.3, emissive: new THREE.Color('#7a5212'), emissiveIntensity: 0.35 });
  const G = new THREE.Group(), gm = new THREE.Mesh(gg, glass), wm = new THREE.Mesh(wg, gold); gm.renderOrder = 2; wm.castShadow = true; G.add(wm, gm);
  STAR.glass = glass; STAR.gold = gold; STAR.notch = O[9].clone(); STAR.coil = v3(0, y0 - 0.55 * H, 0);
  STAR.hold = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55, 0, Math.PI / 5, 'XYZ'));   // (notch up, then tipped out: its lower points forward)
  return G; }
var _cq = null;
// the carrot in the cat's teeth, crosswise, its middle between the lips (the cone's base is its origin: back half its length)
function inTeeth(c, tux){ tux.mouth.updateWorldMatrix(true, false); tux.mouth.getWorldPosition(c.position); tux.mouth.getWorldQuaternion(c.quaternion);
  const k = jawK(tux, tnow_), mq = c.quaternion.clone(); c.position.add(V(0, -0.017 * k, -0.011 * k).applyQuaternion(mq));   // (with the jaw open: down between the teeth, and back)
  c.quaternion.multiply(_cq.setFromAxisAngle(V(0, 0, 1), Math.PI / 2)); c.position.addScaledVector(V(0, 1, 0).applyQuaternion(c.quaternion), -0.12 * c.scale.y); }
function carrotAt(t){ const THREE = T.THREE, c = CV.carrot, th = CV.thread, tux = CV.cats[0]; _cq = _cq || new THREE.Quaternion(); th.visible = false; c.visible = true; c.scale.copy(CV.noseOff.s);
  if (t < NOSE_OFF || t >= NOSE_ON){ c.visible = false; return; }
  if (t < 40.3){ // up off his face, spinning, and into the cat's teeth
    if (!CV.catch){ catAt(tux, 40.3); tux.root.updateMatrixWorld(true); inTeeth(c, tux); CV.catch = c.position.clone(); }
    const a = CV.noseOff.p, b = CV.catch, D = 0.8, f = (t - NOSE_OFF) / D, g = 9.8;
    const vy = (b.y - a.y + 0.5 * g * D * D) / D; c.position.set(a.x + (b.x - a.x) * f, a.y + vy * (t - NOSE_OFF) - 0.5 * g * (t - NOSE_OFF) ** 2, a.z + (b.z - a.z) * f);
    c.quaternion.copy(CV.noseOff.q).multiply(_cq.setFromEuler(new THREE.Euler(f * 9, f * 4, f * 2))); return; }
  if (t < 77.12){ inTeeth(c, tux); return; }
  const H = CV.hangP, top = CV.twig;
  if (t < 105.75){ // on its thread from the twig, tip down, swinging a little (and still once the band stops); let down onto it from the teeth
    const sw = 0.12 * Math.exp(-(Math.max(0, Math.min(t, FREEZE) - 77.1)) / 2.5) * Math.sin(Math.max(0, Math.min(t, FREEZE) - 77.1) * 4.2), hq = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, sw));
    c.position.copy(H).add(V(sw * 0.3, 0, 0)); c.quaternion.copy(hq);
    if (t < 77.4){ if (!CV.release){ catAt(tux, 77.12); inTeeth(c, tux); CV.release = { p: c.position.clone(), q: c.quaternion.clone() }; catAt(tux, Math.min(t, FREEZE)); }
      const k = s01((t - 77.12) / 0.28); c.position.copy(CV.release.p).lerp(H.clone().add(V(sw * 0.3, 0, 0)), k); c.quaternion.copy(CV.release.q).slerp(hq, k); }
    th.visible = true; const a = c.position.clone().add(V(0, 0.01, 0)), d = top.clone().sub(a), L = d.length(); th.scale.set(1, L, 1); th.position.copy(a).addScaledVector(d, 0.5);
    th.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return; }
  // falling (bar 107, the slide whistle down), turning nose-first, onto his face (bar 108, beat 1: tock)
  const f = (t - 105.75) / (NOSE_ON - 105.75), N = CV.noseOn; c.position.set(mix(H.x, N.p.x, f), H.y + (N.p.y - H.y) * f * f, mix(H.z, N.p.z, f));
  c.quaternion.setFromEuler(new THREE.Euler(Math.PI, 0, 0)).slerp(N.q, s01((f - 0.45) / 0.5)); }
// in its teeth: the notch's wire between them (where the carrot is: down into the open mouth), the rest held as STAR.hold says
function starInTeeth(s, tux){ tux.mouth.updateWorldMatrix(true, false); tux.mouth.getWorldPosition(s.position); tux.mouth.getWorldQuaternion(s.quaternion);
  const k = jawK(tux, tnow_); s.position.add(V(0, -0.017 * k, -0.011 * k).applyQuaternion(s.quaternion)); s.quaternion.multiply(STAR.hold);
  s.position.sub(STAR.notch.clone().multiplyScalar(s.scale.x).applyQuaternion(s.quaternion)); }
var STAR_YAW = 0.35;   // (on the top, its face turned between the crane up from the ring, the view of it set there and the lane's end)
function starAt(t){ const THREE = T.THREE, s = CV.star, tux = CV.cats[0]; s.visible = t >= 78.1; if (!s.visible) return;
  STAR.glass.emissiveIntensity = 0.08; STAR.glass.opacity = 0.45; STAR.gold.emissiveIntensity = 0.35;
  if (t < 79.67){ s.scale.setScalar(0.55); starInTeeth(s, tux); return; }
  // on the top: upright, the topmost twig's tip up inside its coil
  const up = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), STAR_YAW), top = CV.top.clone().sub(STAR.coil);
  if (t < 79.95){ // tossed up from its teeth onto the topmost twig, turning round once on the way
    if (!CV.toss){ catAt(tux, 79.67); s.scale.setScalar(0.55); starInTeeth(s, tux); CV.toss = { p: s.position.clone(), q: s.quaternion.clone() }; catAt(tux, Math.min(t, FREEZE)); }
    const f = (t - 79.67) / 0.28, e = s01(f); s.position.copy(CV.toss.p).lerp(top, e).add(V(0, 0.3 * 4 * f * (1 - f), 0)); s.scale.setScalar(0.55 + 0.45 * e);
    s.quaternion.copy(CV.toss.q).slerp(up, e).premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), (1 - e) * Math.PI * 2)); return; }
  s.scale.setScalar(1); s.position.copy(top); s.quaternion.copy(up);
  if (t >= 80){ const L = s01((t - 80) / 0.25) * (1 + 0.25 * bump(t, 80.15, 0.12)); STAR.glass.emissiveIntensity = 0.08 + 0.75 * L; STAR.glass.opacity = 0.45 + 0.4 * Math.min(1, L); STAR.gold.emissiveIntensity = 0.35 + 0.2 * L; } }   // (lit, glowing through: red, not so bright it blooms white)

// ---------------------------------------------------------------- the chestnut, dressed and lit
// glass baubles (silver, red, blue, gold), glass icicles, tinsel hung straight down; a candle-shaped bulb on every twig's tip and along the
// limbs. Hung on the beats of bars 77-80 (those by the cats as they swipe at the branch beside them), lit from the trunk outwards on bar 81
function treeDress(){ if (CV.dress) return CV.dress; const THREE = T.THREE, r = rngC(1985), segs = T.tree.segs.filter(s => s.depth >= 2), P = new THREE.Vector3();
  const D = CV.dress = { baub: [], icic: [], tins: [], bulbs: [] }, beat = () => 76 + Math.floor(r() * 11.99) / 3;
  const pick = (ymin, ymax) => { for (let k = 0; k < 50; k++){ const s = segs[Math.floor(r() * segs.length)], f = r(); P.copy(s.a).lerp(s.b, f).add(T.TREE); if (P.y > ymin && P.y < ymax && Math.hypot(P.x - T.TREE.x, P.z - T.TREE.z) > 1.2) return P.clone(); } return P.clone(); };
  const BC = ['#d8dce6', '#c81e28', '#2a54c8', '#e0b030', '#d8dce6', '#c81e28', '#2a54c8', '#28a050'];
  for (let i = 0; i < 110; i++){ const p = pick(5.5, 14.5); D.baub.push({ p: p.add(V(0, -0.12, 0)), s: 0.05 + 0.035 * r(), c: new THREE.Color(BC[i % BC.length]), t: beat() }); }
  for (const h of CV.hang || []) D.baub.push({ p: h.p.clone(), s: 0.075, c: new THREE.Color(BC[h.i % 4 + 1]), t: h.t, near: true });
  for (let i = 0; i < 60; i++){ const p = pick(5.5, 13.5); D.icic.push({ p: p.add(V(0, -0.1, 0)), s: 0.8 + 0.5 * r(), t: beat() }); }
  for (let i = 0; i < 90; i++){ const p = pick(5.5, 13); D.tins.push({ p, l: 0.35 + 0.4 * r(), a: r() * Math.PI, t: beat() }); }
  // the bulbs: the twigs' tips, and along the limbs every 0.7 m; each lit at its distance out from the trunk's top
  const hub = V(T.TREE.x, 4.6, T.TREE.z); let far = 0;
  for (const tp of T.tree.tips){ const p = tp.p.clone().add(T.TREE).add(V(0, 0.03, 0)); D.bulbs.push({ p }); }
  for (const s of T.tree.segs){ if (s.depth > 3 || s.depth < 1 || s.r1 < 0.035) continue; const L = s.a.distanceTo(s.b); for (let d = r() * 0.7; d < L; d += 0.7){ P.copy(s.a).lerp(s.b, d / L).add(T.TREE); D.bulbs.push({ p: P.clone().add(V(0, s.r0 * 0.9 + 0.02, 0)) }); } }
  for (const b of D.bulbs){ b.d = b.p.distanceTo(hub); far = Math.max(far, b.d); }
  // (a coloured garland, as they were: red, green, blue, yellow, orange, pink; a few warm white among them)
  const LC = [[1, 0.16, 0.1], [0.15, 1, 0.3], [0.22, 0.42, 1], [1, 0.82, 0.12], [1, 0.45, 0.06], [1, 0.25, 0.7]];
  for (const b of D.bulbs){ b.on = 80 + 0.82 * b.d / far + 0.03 * r(); b.c = r() < 0.1 ? [1, 0.8, 0.5] : LC[Math.floor(r() * LC.length)]; }
  // meshes
  const glass = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.92, roughness: 0.14, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0 });
  D.bM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), glass, D.baub.length); D.bM.castShadow = false; D.bM.frustumCulled = false;
  D.baub.forEach((b, i) => D.bM.setColorAt(i, b.c)); T.scene.add(D.bM);
  D.iM = new THREE.InstancedMesh(new THREE.ConeGeometry(0.014, 0.16, 6).translate(0, -0.08, 0).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#e8f2ff', metalness: 0.6, roughness: 0.08, transparent: true, opacity: 0.8 }), D.icic.length); D.iM.frustumCulled = false; T.scene.add(D.iM);
  D.tM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.03, 1).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: '#e6e9f0', metalness: 1, roughness: 0.22, side: THREE.DoubleSide }), D.tins.length); D.tM.frustumCulled = false; T.scene.add(D.tM);
  D.uM = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.016, 0.035, 3, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), D.bulbs.length); D.uM.frustumCulled = false; T.scene.add(D.uM);
  D.glow = glows(D.bulbs.length + 4, 0.75);
  // the light it gives: warm, from the crown; the star's red
  D.lights = [[V(12, 6.4, -137.2), '#ffb070'], [V(9.2, 8.6, -135.4), '#ff5a70'], [V(14.8, 8.6, -139.2), '#6a9aff'], [V(12.2, 11.5, -134), '#7aff8a']].map(([p, c]) => { const L = new THREE.PointLight(c, 0, 26, 1.5); L.position.copy(p); T.scene.add(L); return L; });   // (their light coloured too, red, blue and green over a warm one)
  D.starL = new THREE.PointLight('#ff3020', 0, 9, 1.6); T.scene.add(D.starL);
  return D; }
var _q0 = null, _sc = null, _c = null;
function treeAt(t){ const THREE = T.THREE, D = treeDress(); _q0 = _q0 || new THREE.Quaternion(); _sc = _sc || new THREE.Vector3(); _c = _c || new THREE.Color();
  const pop = ta => { const d = t - ta; return d < 0 ? 0 : d < 0.22 ? s01(d / 0.12) * (1 + 0.35 * Math.sin(Math.min(1, d / 0.22) * Math.PI)) : 1; };
  const lit = t < 80 ? 0 : s01((t - 80) / 0.8);
  D.baub.forEach((b, i) => { const k = pop(b.t); inst(D.bM, i, b.p, _q0.identity(), b.s * Math.max(1e-4, k)); }); D.bM.instanceMatrix.needsUpdate = true;
  D.bM.material.emissiveIntensity = 0.12 * lit;
  D.icic.forEach((b, i) => { inst(D.iM, i, b.p, _q0.identity(), Math.max(1e-4, pop(b.t)) * b.s); }); D.iM.instanceMatrix.needsUpdate = true;
  D.tins.forEach((b, i) => { const k = pop(b.t); _q0.setFromAxisAngle(V(0, 1, 0), b.a); inst(D.tM, i, b.p, _q0, _sc.set(1, Math.max(1e-4, k * b.l), 1)); }); D.tM.instanceMatrix.needsUpdate = true;
  let n = 0; const tw = Math.min(t, FREEZE);
  D.bulbs.forEach((b, i) => { const on = t < b.on ? 0 : s01((t - b.on) / 0.08) * (1 + 0.8 * bump(t, b.on + 0.1, 0.08)), fl = 0.9 + 0.1 * Math.sin(tw * 7 + i * 1.7);
    inst(D.uM, i, b.p, _q0.identity(), 1); const k = 0.1 + 0.95 * on * fl; D.uM.setColorAt(i, _c.setRGB(b.c[0] * k * 1.3, b.c[1] * k * 1.3, b.c[2] * k * 1.3));
    D.glow.set(i, b.p, b.c[0] * on * 0.8 * fl, b.c[1] * on * 0.8 * fl, b.c[2] * on * 0.8 * fl); n = i; });
  D.uM.instanceMatrix.needsUpdate = true; D.uM.instanceColor.needsUpdate = true;
  const st = CV.top.clone().add(V(0, 0.2, 0)), sk = t < 80 ? 0 : s01((t - 80) / 0.25);
  D.glow.set(n + 1, st, 1.6 * sk, 0.25 * sk, 0.2 * sk); D.glow.done();
  D.lights.forEach((L, i) => { L.intensity = 34 * lit * (i === 3 ? 0.7 : 1) * (1 + 0.25 * bump(t, 80.3, 0.15)); });
  D.starL.position.copy(st); D.starL.intensity = 5 * sk; }

// ---------------------------------------------------------------- the garlands (bars 65-68): paper flags in four colours on a string
function garlandsMake(){ if (CV.garl) return CV.garl; const THREE = T.THREE; CV.garl = [];
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.13, 0, 0, 0.13, 0, 0, 0, -0.3, 0], 3)); tri.computeVertexNormals();
  const fm = new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 0.85, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.3 });
  fm.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor;'); };   // (the paper's own colour, a little lit)
  const FC = ['#d42a2a', '#f2c21b', '#2a5ad4', '#2aa04a'].map(c => new THREE.Color(c));
  for (const G of GARL){ const n = 90, I = new THREE.InstancedMesh(tri, fm, n); I.frustumCulled = false; for (let i = 0; i < n; i++) I.setColorAt(i, FC[i % 4]); T.scene.add(I);
    const str = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#2a2420' })); str.frustumCulled = false; T.scene.add(str);
    CV.garl.push({ G, I, str, n }); }
  return CV.garl; }
function garlandsAt(t){ const THREE = T.THREE; for (const g of garlandsMake()){ const G = g.G, c = CV.cats[G.cat];
    if (t < G.t){ g.I.visible = g.str.visible = false; continue; } g.I.visible = g.str.visible = true;
    let E; if (t < G.t + 0.95){ c.mouth.updateWorldMatrix(true, false); E = c.mouth.getWorldPosition(new THREE.Vector3()); }
    else { if (!G.E){ catAt(c, G.t + 0.95); c.mouth.updateWorldMatrix(true, false); G.E = c.mouth.getWorldPosition(new THREE.Vector3()); catAt(c, t); } E = G.E; }
    const A = G.from.clone().add(V(0, 0.08, 0)), L = A.distanceTo(E), sag = (t < G.t + 0.95 ? 0.02 : 0.07) * L, pts = [];
    for (let i = 0; i <= 40; i++){ const u = i / 40, p = A.clone().lerp(E, u); p.y -= sag * 4 * u * (1 - u); pts.push(p); }
    const curve = new THREE.CatmullRomCurve3(pts); g.str.geometry.dispose(); g.str.geometry = new THREE.TubeGeometry(curve, 48, 0.012, 3, false);
    const N = Math.min(g.n, Math.floor(L / 0.42)); _q0 = _q0 || new THREE.Quaternion();
    for (let i = 0; i < g.n; i++){ if (i >= N){ inst(g.I, i, A, _q0.identity(), 1e-4); continue; } const u = (i + 0.5) / N, p = curve.getPointAt(u), tg = curve.getTangentAt(u).setY(0);
      _q0.setFromAxisAngle(V(0, 1, 0), Math.atan2(tg.z, -tg.x) + (i % 2 ? 0.08 : -0.08)); inst(g.I, i, p, _q0, 1); }
    g.I.instanceMatrix.needsUpdate = true; } }

// ---------------------------------------------------------------- the lane (bars 69-76): paper lanterns on the garage doors, jam jars with candles
var LANE_CAM = t => -96 - 3.4 * (t - 68);   // (the camera's way up the lane, z: a garage a bar; out of its mouth at the end, onto the yard)
var LANE_LIT = -105.5;
var LANE_TURN = [74.3, 75.95];   // (the turn onto the yard: once the last lantern, a red one, is lit, on bar 75)   // (the z of the lantern lit on the shot's first bar, 9.5 m ahead of the camera; the ones nearer it are lit already)
function laneMake(){ if (CV.lane) return CV.lane; const THREE = T.THREE, L = CV.lane = { lant: [], jars: [] }, r = rngC(69);
  const LC = ['#e8402a', '#f2c040', '#f4efe2', '#e8402a', '#f08a2a'];
  for (const g of T.GARAGES){ if (g.z > -75 || g.z < -126) continue; const col = LC[L.lant.length % LC.length];
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.8, emissive: new THREE.Color(col), emissiveIntensity: 0, side: THREE.DoubleSide });
    const grp = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), m); body.scale.set(0.17, 0.21, 0.17); grp.add(body);
    for (const y of [0.2, -0.2]){ const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12), cvMat('#1a1a1a')); cap.position.y = y; grp.add(cap); }
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.3, 4), cvMat('#1a1a1a')); str.position.y = 0.36; grp.add(str);
    grp.position.set(-11.5, Math.min(2.05, g.h - 0.55), g.z + 0.9); T.scene.add(grp);
    const tau = (LANE_LIT - g.z) / 3.4; L.lant.push({ grp, m, on: tau < 0.5 ? 66 : tau > 7.6 ? 75.4 + (tau - 7.6) * 0.06 : 68 + clampV(Math.round(tau), 0, 7), c: new THREE.Color(col) }); }
  const jg = new THREE.CylinderGeometry(0.05, 0.045, 0.11, 12, 1, true), jm = new THREE.MeshStandardMaterial({ color: '#cfe0dc', transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide });
  for (let z = -76; z > -125.5; z -= 2.6){ const j = new THREE.Mesh(jg, jm); j.position.set(-4.25 + 0.1 * r(), 0.07, z + 0.4 * r()); T.scene.add(j);
    const tau = (LANE_LIT - z) / 3.4 + 0.3 + 0.3 * r(); L.jars.push({ j, on: tau < 0.5 ? 66 : 68 + clampV(tau, 0, 7.9) }); }
  L.glow = glows(L.lant.length + L.jars.length, 1.7); L.glowJ = glows(L.jars.length, 0.55); return L; }
function laneAt(t){ const L = laneMake(), seen = t >= 64; let i = 0;
  for (const a of L.lant){ a.grp.visible = seen; const on = t >= a.on ? s01((t - a.on) / 0.15) * (1 + 0.6 * bump(t, a.on + 0.12, 0.08)) : 0, fl = 0.92 + 0.08 * Math.sin(t * 9 + i);
    a.m.emissiveIntensity = 4 * on * fl; L.glow.set(i++, a.grp.position, a.c.r * 0.9 * on * fl, a.c.g * 0.75 * on * fl, a.c.b * 0.5 * on * fl); }
  L.jars.forEach((a, j) => { a.j.visible = seen; const on = t >= a.on ? s01((t - a.on) / 0.3) : 0, fl = 0.85 + 0.15 * Math.sin(t * 13 + j * 2.1);
    const p = a.j.position.clone().add(V(0, 0.02, 0)); L.glow.set(i++, p, 0.5 * on * fl, 0.3 * on * fl, 0.08 * on * fl); L.glowJ.set(j, p, 1.4 * on * fl, 0.9 * on * fl, 0.3 * on * fl); });
  L.glow.done(); L.glowJ.done(); }

// ---------------------------------------------------------------- confetti (bar 5): out of my window over the yard, down among the snowflakes
var CONF0 = 4.0;
function confettiMake(){ if (CV.conf) return CV.conf; const THREE = T.THREE, n = 3600, r = rngC(1231), O = T.HOME.clone().add(V(0.0, -0.35, 0.45)), C = CV.conf = { n, P: [] };
  const CC = ['#e8302a', '#f2c21b', '#2a6ad8', '#2aa84a', '#e84a9a', '#f08a1a', '#8a4ad8', '#ffffff'];
  for (let i = 0; i < n; i++){ const yaw = (r() - 0.5) * 1.5, pit = -0.15 + 0.85 * r(), sp = 7 + 17 * Math.pow(r(), 0.8), td = 0.5 + 0.2 * r(), vt = 0.42 + 0.45 * r();
    const v = V(Math.sin(yaw) * Math.cos(pit) * sp, Math.sin(pit) * sp, Math.cos(yaw) * Math.cos(pit) * sp), d = V((r() - 0.5) * 0.4, 0, 0.25 + 0.55 * r());
    const p = { O, v, td, vt, d, t0: CONF0 + 0.04 * r(), w: 2 + 4 * r(), ph: r() * 6.28, a: V(r() * 6, r() * 6, r() * 6), s: V(1 + 3 * r(), 1 + 3 * r(), 1 + 3 * r()), c: new THREE.Color(CC[i % CC.length]) };
    const y = tau => O.y + (v.y + vt) * td * (1 - Math.exp(-tau / td)) - vt * tau; let lo = 0.5, hi = 40; for (let k = 0; k < 40; k++){ const m = (lo + hi) / 2; if (y(m) > 0.02) lo = m; else hi = m; } p.land = hi;
    C.P.push(p); }
  // (drawn after the solid world and not into the depth buffer, so where two pieces lie one on another on the snow the later one is on
  // top, always, instead of the two fighting for it frame by frame; and nudged towards the eye, so it is never under the snow or a
  // streamer lying there)
  C.I = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.085, 0.055), new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 0.45, metalness: 0.3, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.35,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), n);
  C.I.material.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor;'); };   // (glints: the paper's own colour)
  C.I.frustumCulled = false; C.I.renderOrder = 2; C.pop = glows(1, 3.5); C.P.forEach((p, i) => C.I.setColorAt(i, p.c)); T.scene.add(C.I); return C; }
var _e2 = null, _pp = null;
function confettiAt(t){ const THREE = T.THREE, C = confettiMake(); _e2 = _e2 || new THREE.Euler(); _pp = _pp || new THREE.Vector3(); _q0 = _q0 || new THREE.Quaternion();
  C.I.visible = t >= CONF0; const pk = t < CONF0 ? 0 : Math.exp(-(t - CONF0) / 0.09); C.pop.set(0, T.HOME.clone().add(V(0, -0.3, 0.6)), 1.6 * pk, 1.4 * pk, 1.0 * pk); C.pop.done();
  if (!C.I.visible) return;
  C.P.forEach((p, i) => { const tau = Math.max(0, Math.min(t - p.t0, p.land)), e = 1 - Math.exp(-tau / p.td), landed = t - p.t0 >= p.land;
    _pp.set(p.O.x + p.v.x * p.td * e + p.d.x * tau + 0.1 * Math.sin(p.w * tau + p.ph) * (1 - Math.exp(-tau)), Math.max(0.012, p.O.y + (p.v.y + p.vt) * p.td * e - p.vt * tau),
      p.O.z + p.v.z * p.td * e + p.d.z * tau + 0.1 * Math.cos(p.w * 0.8 * tau + p.ph) * (1 - Math.exp(-tau)));
    if (t < p.t0){ inst(C.I, i, p.O, _q0.identity(), 1e-4); return; }
    if (landed) _q0.setFromEuler(_e2.set(-Math.PI / 2, 0, p.a.x)); else _q0.setFromEuler(_e2.set(p.a.x + p.s.x * tau, p.a.y + p.s.y * tau, p.a.z + p.s.z * tau));
    inst(C.I, i, _pp, _q0, 1); });
  C.I.instanceMatrix.needsUpdate = true; }

// ---------------------------------------------------------------- streamers: paper serpentines thrown from the windows (bar 5, and bar 99)
// each flies out along an arc, unrolling behind it from the window, then sags and drapes; frozen, if the band stops, where they are
function streamersMake(){ if (CV.strm) return CV.strm; const THREE = T.THREE, r = rngC(777), S = CV.strm = [];
  const wins = T.facadeData.filter(w => !w.door && !w.stair), SC = ['#e8302a', '#f2c21b', '#2a6ad8', '#2aa84a', '#e84a9a', '#ffffff'];
  const add = (from, v, t0, dur, col) => { const n = 48, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
    const idx = []; for (let i = 0; i < n - 1; i++){ const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.7, emissive: new THREE.Color(col).multiplyScalar(0.15) })); m.frustumCulled = false; m.visible = false; T.scene.add(m);
    S.push({ m, from, v, t0, dur, n, tw: 2 + 5 * r(), ph: r() * 6 }); };
  for (let i = 0; i < 7; i++){ const yaw = (r() - 0.5) * 1.2, sp = 7 + 4 * r(); add(T.HOME.clone().add(V(0, -0.3, 0.4)), V(Math.sin(yaw) * sp, 2 + 3 * r(), Math.cos(yaw) * sp), CONF0, 1.3, SC[i % SC.length]); }
  for (let i = 0; i < 18; i++){ const w = wins[Math.floor(r() * wins.length)], from = V(w.cx - T.BW / 2, w.yb + 0.5, T.BZ + 0.2), aim = V(12 + (r() - 0.5) * 12, 4 + 6 * r(), -137 + (r() - 0.5) * 10);
    const D = 1.1, v = aim.clone().sub(from).divideScalar(D); v.y += 0.5 * 4 * D; add(from, v, 98 + 0.9 * r(), D, SC[i % SC.length]); }
  return S; }
function streamersAt(t){ for (const s of streamersMake()){ if (t < s.t0){ s.m.visible = false; continue; } s.m.visible = true;
    const pa = s.m.geometry.attributes.position, fly = Math.min(t - s.t0, s.dur), g = 4, after = Math.max(0, t - s.t0 - s.dur);
    const head = tau => s.from.clone().addScaledVector(s.v, tau).add(V(0, -0.5 * g * tau * tau, 0));
    const fall = s01(after / (s.t0 < 50 ? 2.2 : 3.5)) * (s.t0 < 50 ? 1 : 0.35);   // (the popper's fall to the snow; the galop's sag a little, over the yard)
    for (let i = 0; i < s.n; i++){ const u = i / (s.n - 1), p = head(fly * u), k = Math.min(1, u * 5) * fall;
      p.y = mix(p.y, 0.012, k * (s.t0 < 50 ? 1 : 0.6 * Math.sin(Math.PI * u))); p.y = Math.max(0.012, p.y); const tw = Math.sin(s.tw * u * 6 + s.ph), w = 0.035;
      pa.setXYZ(i * 2, p.x + w * tw, p.y + w * Math.cos(s.tw * u * 6 + s.ph), p.z); pa.setXYZ(i * 2 + 1, p.x - w * tw, p.y - w * Math.cos(s.tw * u * 6 + s.ph), p.z); }
    pa.needsUpdate = true; s.m.geometry.computeVertexNormals(); s.m.geometry.computeBoundingSphere(); } }

// ---------------------------------------------------------------- sparklers at every window (bar 97 on): held out beside it, against the dark wall
function sparkMake(){ if (CV.spark) return CV.spark; const r = rngC(97), wins = T.facadeData.filter(w => !w.door && !w.stair), K = 34, S = CV.spark = { w: [], K };
  for (const w of wins) S.w.push({ p: V(w.cx - T.BW / 2 + (r() < 0.5 ? -1 : 1) * (w.w / 2 + 0.25), w.yb + 0.2 + 0.5 * r(), T.BZ + 0.7), ph: r() * 10, sp: Array.from({ length: K }, () => ({ d: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), f: 2 + 3 * r(), o: r() })) });
  S.glow = glows(S.w.length * (K + 1), 0.32); S.core = glows(S.w.length, 1.9); return S; }
function sparkAt(t){ const S = sparkMake(); let i = 0; const on = t >= 96 ? 1 : 0, tw = Math.min(t, FREEZE);
  S.w.forEach((w, j) => { S.core.set(j, w.p, 1.0 * on, 0.75 * on, 0.4 * on);
    for (const s of w.sp){ const ph = (tw * s.f + s.o + w.ph) % 1, L = 0.06 + 0.6 * ph, a = on * (1 - ph) * 2.2; S.glow.set(i++, w.p.clone().addScaledVector(s.d, L).add(V(0, -0.15 * ph * ph, 0)), a, a * 0.85, a * 0.55); }
    S.glow.set(i++, w.p, 2 * on, 1.8 * on, 1.4 * on); });
  S.glow.done(); S.core.done(); }

// ================================================================ the whole carnival at the music's time t
function eyeAt(i, t){ if (i === 0) return 1.0; const on = 42.35 + 0.25 * (i - 1); return t < on ? 0.04 : 0.95 + 1.1 * Math.exp(-(t - on - 0.25) / 1.6) * s01((t - on) / 0.25); }
// the cats' tails in the waltz: a swing in three, bars 85-96
function tails(t){ if (t < 84 || t > 96) return; for (const c of CV.cats){ if (c.i === 0) continue; const k = s01((t - 84) / 0.5) * (1 - s01((t - 95.5) / 0.5)), a = 0.45 * k * Math.sin((t - 84) * Math.PI * 2 + c.i);
    for (const [n, w] of [['tail_01', 0.35], ['tail_02', 0.3], ['tail_03', 0.25]]){ const b = c.B[n]; if (b) b.rotateZ(a * w); } } }
function perform(t){ const tt = Math.min(t, FREEZE);
  dance(t); buttonsAt();
  for (const c of CV.cats){ catAt(c, tt); c.eye.value = eyeAt(c.i, t); } tails(tt);
  carrotAt(t); starAt(t); treeAt(t); garlandsAt(tt); laneAt(t); confettiAt(tt); streamersAt(tt); sparkAt(t);
  T.WINLIT.value = 0.8;
  const w = t < CONF0 ? 0 : s01((t - CONF0) / 0.12); T.winOpen.v = T.winOpen.target = w; }   // (the snow's crunch under each landing is in the music, carnival_music.py's LANDINGS, on the sample)
async function carnivalReady(){ if (CV.ready) return; xmasTrees(); const M = men(); for (const k in M){ poseMan(M[k], 1); if (!M[k].g.parent) T.scene.add(M[k].g); dressMan(k); smBase(M[k]); }   // (built whole first, in the night's winter, set before this: men() makes them unbuilt, and the game takes a melted one away)
  await catsLoad(); carrotPlan(); buildTracks(); treeDress(); garlandsMake(); laneMake(); confettiMake(); streamersMake(); sparkMake(); CV.ready = true; }

// ================================================================ the shots: cameras on it
// [name, its first bar (counted from 0, the music's seconds), fov, cam(t, u)]
var hd = (k, t, dy = -0.3) => headTop(k, t).add(V(0, dy, 0));
// the middle of the cats' file over the roofs at t (from their tracks, smoothed: a camera that follows them without their steps)
var fileZ = t => { let s = 0, n = 0; for (let k = -4; k <= 4; k++){ const tk = Math.min(51.4, t + k * 0.15); for (const c of CV.cats){ const S = c.track; let i = 0; while (i < S.length - 1 && tk >= S[i + 1].t0) i++;
  const r = segAt(S[i], tk); if (r.vis && r.p.y > 1.5){ s += r.p.z; n++; } } } return n ? s / n : -118; };
// (one cat's way along the roofs, smoothed over a second: what the long lens follows)
var catZ = (i, t) => { let s = 0, n = 0; for (let k = -4; k <= 4; k++){ const tk = Math.min(51.4, t + k * 0.15), S = CV.cats[i].track; let j = 0; while (j < S.length - 1 && tk >= S[j + 1].t0) j++;
  const r = segAt(S[j], tk); if (r.vis && r.p.y > 1.5){ s += r.p.z; n++; } } return n ? s / n : -118; };
var CSHOTS = [
  // 0 · Midnight. The house from the chestnut's side, pushing in towards my window; the chimes; the window, the popper (bar 5)
  ['cv-house', 0, 50, (t, u) => look(vmix(V(8.6, 1.9, -127.6), V(6.6, 4.3, -136.2), ease(u)), vmix(V(6.0, 6.2, -150), V(5.5, 8.2, -150), ease(u)))],
  // the confetti over the yard, the snowmen dressed on the celesta's notes. (The title over it)
  ['cv-confetti', 5, 55, (t, u) => look(vmix(V(-5.6, 2.3, -128.6), V(-5.2, 2.1, -129.6), u), V(2.2, 1.2, -139.6))],
  // I · The polka. Low, at the three before the door, hopping on the oom
  ['cv-three', 8, 56, (t, u) => look(vmix(V(1.5, 0.95, -135.9), V(1.5, 1.0, -136.7), u), V(1.5, 1.05, -142))],
  // the yard: up and wide as the five join in; the lane's eight hopping up the lane behind them
  ['cv-yard', 12, 54, (t, u) => look(vmix(V(4.2, 1.3, -137.5), V(13.6, 7.2, -148.2), ease(u)), vmix(V(1.5, 1.0, -142), V(-6, 0.6, -128), ease(u)))],
  // the chorus line: square on to the row, kicking
  ['cv-line', 20, 50, (t, u) => look(vmix(V(-1.6, 1.2, -129.4), V(-0.8, 1.25, -130.2), u), V(6.2, 1.1, -138.6))],
  // the spin: the pairs, low, the camera going round them from the house's side
  // (a set-up to each pair, cut on its bar as it spins: 4 m off, drifting a little round them; the first three from the yard's side with
  // the house behind them, the fourth, in the lane's mouth, from the lane's side, so the cut to the little one, from the house's, turns)
  ['cv-spin', 28, 50, (t, u) => { const j = clampV(Math.floor((t - 28) / 2), 0, 3), Q = PAIRS[j], [a0, R] = SPINCAM[j], f = (t - SPIN[j]) / 2, a = a0 + 0.3 * (f - 0.5);
    return look(V(Q[2] + Math.sin(a) * R, 1.3, Q[3] + Math.cos(a) * R), V(Q[2], 1.4, Q[3])); }],
  // the little one, close: he misses the chord; hops alone, late; the triplet; the big hop, and off goes his nose
  // (both faces first, the two of them turned to us; then in on his)
  ['cv-little', 36, 44, (t, u) => { const k = ease(clampV((t - 37.4) / 1.9, 0, 1)), p = vmix(V(-8.65, 1.2, -127.0), V(-8.1, 1.05, -125.35), k), d3 = hd('D3', t, -0.35);
    const q0 = vmix(V(-8.4, 1.45, -123.3), d3, k), q = t < 39.45 ? q0 : vmix(q0, CV.carrot.position.clone(), s01((t - 39.45) / 0.35)); return look(p, q); }],
  // II · The cats. The catch: our cat off the garage roof, the carrot in its teeth; a look into the lens; the others' eyes behind it
  // (sat down with it, ours looks into the lens as it draws back along the roofs and closes in, all five in it before their eyes light)
  ['cv-catch', 40, 40, (t, u) => { const k = ease(clampV((t - CATCH_IN[0]) / (CATCH_IN[1] - CATCH_IN[0]), 0, 1)); T.camera.fov = mix(40, CATCH_FOV, k); T.camera.updateProjectionMatrix();
    return look(vmix(vmix(V(-9.2, 2.75, -122.6), V(-9.45, 2.8, -122.3), u), CATCH_CAM, k), vmix(vmix(V(-11.9, 3.25, -120.2), V(-12.3, 2.85, -119.2), s01((t - 40.6) / 0.8)), CATCH_AIM, k)); }],
  // over the garages, in single file, from the gardens' side, a long lens: the ginger in the middle, ours ahead of it, the tabby behind
  ['cv-roofs', 44, 36, (t, u) => { const zc = catZ(1, t); return look(V(-5.5, 4.9, zc + 1.5), V(-13.3, 3.05, zc)); }],   // (high enough to look over the snowman in the lane)
  // the snowmen's xylophone: square on to the row, the trunk at its right
  ['cv-xylo', 52, 50, (t, u) => look(vmix(V(5.2, 1.55, -127.4), V(5.4, 1.6, -127.9), u), V(5.5, 1.45, -137.4))],
  // four paws, eight heads
  ['cv-thirds', 56, 46, (t, u) => look(vmix(V(2.4, 1.2, -131.0), V(2.9, 1.25, -131.4), u), V(4.2, 1.45, -137.4))],
  // the chain, then up the chestnut after ours
  ['cv-trunk', 60, 56, (t, u) => { const k = ease(clampV((t - 60.3) / 1.4, 0, 1)), k2 = ease(clampV((t - 61.2) / 2.2, 0, 1));
    const p = vmix(vmix(V(6.2, 1.5, -131.4), V(8.8, 2.6, -134.2), k), V(10.45, 10.5, -131.2), k2);   // (up over the forks they sit in, looking down on them against the snow)
    return look(p, t < 61 ? vmix(V(4.5, 2.0, -137.4), V(10.5, 2.6, -137.4), s01(t - 60)) : vmix(V(10.5, 2.6, -137.4), V(11.64, 8.0, -137.3), s01((t - 61) / 1.8))); }],
  // III · The waltz. The garlands strung, seen from my window
  ['cv-garlands', 64, 56, (t, u) => look(vmix(V(1.0, 13.2, -148.6), V(1.6, 13.6, -148.0), u), V(9.4, 3.2, -134.5))],
  // up the lane, the lanterns lighting as we pass them, a garage a bar; the jars; the chestnut at the end, dark, full of cats
  // (up the lane, the lanterns lit as it comes to them; the last red one lit, at its mouth turning onto the yard, to the snowmen on
  // their way to the ring)
  ['cv-lane', 68, 50, (t, u) => { const z = LANE_CAM(t), k = s01((t - LANE_TURN[0]) / (LANE_TURN[1] - LANE_TURN[0])); T.camera.fov = mix(50, 38, k); T.camera.updateProjectionMatrix();
    return look(V(-7.6, 1.75, z), vmix(V(-9.2, 1.8, z - 20), V(6.5, 1.3, -135.5), k)); }],
  // dressing the tree, close in the branches; the carrot hung; the star carried up
  // (level with it, so the black cat is seen against the snowy roof of the workshops as it hangs the carrot, and the carrot on its thread;
  // then craning up after it, against the clouds, to the top)
  ['cv-dress', 76, 44, (t, u) => { const c = catSmooth(CV.cats[0], t, 0.6, 76) || CV.twig.clone(), k = ease(clampV((t - 78.3) / 1.5, 0, 1));
    T.camera.fov = mix(44, 30, s01((t - 77.5) / 0.6) * (1 - s01((t - 78.9) / 0.7))); T.camera.updateProjectionMatrix();   // (in on the star in its teeth, out for the leaps)
    const q = c.lerp(CV.hangP, 0.4 * (1 - k)).lerp(CV.top, 0.8 * s01((t - 79.55) / 0.45)).add(V(0, 0.1, 0));
    return look(vmix(vmix(V(9.1, 9.45, -131.9), V(9.3, 9.5, -132.2), clampV((t - 76) / 2.3, 0, 1)), V(9.8, 11.2, -133.4), k), q); }],
  // the lights: wide from the lane's end
  ['cv-lights', 80, 52, (t, u) => look(vmix(V(-8.2, 2.0, -127.6), V(-8.6, 2.2, -126.4), u), V(9.6, 7.0, -137.6))],
  // the ring, low inside it; then up the trunk through the lights to the star, the yard opening out below
  ['cv-ring', 84, 58, (t, u) => { const a = -0.5 + 0.25 * (t - 84) / 8; if (t < 88){ const p = V(RINGC.x + Math.sin(a) * 2.55, 0.75, RINGC.z + Math.cos(a) * 2.55);
      return look(p, V(RINGC.x + Math.sin(a + 0.9) * 5.2, 1.9, RINGC.z + Math.cos(a + 0.9) * 5.2)); }
    const k = ease(clampV((t - 88) / 3.6, 0, 1)), p0 = V(RINGC.x + Math.sin(a) * 2.55, 0.75, RINGC.z + Math.cos(a) * 2.55), p1 = V(11.6, 17.4, -124.8);
    return look(vmix(p0, p1, k), vmix(V(RINGC.x + Math.sin(a + 0.9) * 5.2, 1.9 + 6 * k, RINGC.z + Math.cos(a + 0.9) * 5.2), CV.top.clone().add(V(0, -2.2, -2.5)), k)); }],
  // from my window, our cat in the fork of the limb towards it, looking in at me: the view closes in on it
  ['cv-window', 92, 24, (t, u) => { const c = CV.cats[0].root.position; T.camera.fov = mix(24, 8.8, ease(clampV(u, 0, 1))); T.camera.updateProjectionMatrix(); return look(vmix(V(5.4, 9.0, -149.5), V(5.45, 9.05, -149.2), u), c.clone().add(V(0, 0.225, 0))); }],   // (at the last, the cat half the frame high)
  // IV · The galop. The house, a sparkler in every window
  ['cv-sparklers', 96, 58, (t, u) => look(vmix(V(3.2, 1.7, -129.8), V(3.0, 1.9, -131.0), u), V(0.6, 5.6, -150))],
  // streamers from the windows across the yard; the cats up at them
  ['cv-streamers', 98, 60, (t, u) => look(vmix(V(2.6, 3.4, -146.6), V(3.2, 3.6, -146.0), u), V(11, 7.0, -137.4))],
  // low among the snowmen galloping round the lit tree
  ['cv-galop', 100, 54, (t, u) => { const a = ringAng('D3', t) - 0.5; return look(V(RINGC.x + Math.sin(a) * 7.4, 0.8, RINGC.z + Math.cos(a) * 7.4), V(RINGC.x + Math.sin(a + 0.45) * 4.9, 1.2, RINGC.z + Math.cos(a + 0.45) * 4.9)); }],
  // our cat on the heads again, the octave and back
  ['cv-heads', 102, 46, (t, u) => { const q = catSmooth(CV.cats[0], t, 0.8, 102.01) || V(10, 2.2, -135); return look(q.clone().add(V(-2.6, 0.3, 1.5)), q.clone().add(V(0, 0.1, 0))); }],
  // the freeze: everything stops but the snow; the carrot slips, falls through the lights, back onto the little one's face; he blinks
  // (three set-ups, cut: the frozen ring with our cat in the air over the little one; the carrot on its thread, which lets go; the little
  // one, as it drops back onto his face)
  ['cv-freeze', 104, 52, (t, u) => { const H = CV.hangP, N = CV.noseOn.p;
    if (t < 105.3){ const k = ease(clampV((t - 104) / 1.3, 0, 1)); return look(vmix(V(14.6, 1.9, -136.0), V(14.0, 1.85, -135.5), k), V(12.35, 2.25, -132.6)); }
    if (t < 105.95) return look(V(11.42, 8.56, -131.82), V(H.x, H.y - 0.04, H.z));
    const k = ease(clampV((t - 105.95) / 2.05, 0, 1)); return look(vmix(V(11.9, 1.62, -135.6), V(11.87, 1.55, -134.5), k), V(N.x, N.y + 0.42 - 0.12 * k, N.z)); }],
  // Coda: wide over the yard, the frozen carnival, the lit chestnut, the snow. The end card
  ['cv-end', 108, 50, (t, u) => look(vmix(V(-9.4, 6.4, -116.6), V(-10.0, 7.0, -114.6), ease(u)), V(5.5, 4.6, -139))],
];
// how much light the camera carries (a soft fill from where it looks, for the cats in the dark)
var CATCH_IN = [41.35, 42.25], CATCH_CAM = V(-9.0, 3.3, -125.5), CATCH_AIM = V(-13.6, 2.6, -114.4), CATCH_FOV = 15.5;   // (the catch's close-in: when, from where, at what)
var FILL = { 'cv-catch': 3, 'cv-roofs': 5, 'cv-xylo': 2, 'cv-thirds': 2.5, 'cv-trunk': 7, 'cv-garlands': 0, 'cv-dress': 9, 'cv-little': 1.5, 'cv-spin': 2, 'cv-ring': 2, 'cv-heads': 3, 'cv-galop': 2, 'cv-freeze': 2, 'cv-window': 12 };
// (the near plane: 4 cm for the close ones; the wide ones, with nothing near the lens, further out, for the depth's precision far off, where
// the window trees' panels lie a centimetre off the house's wall)
var NEAR = { 'cv-lane': 0.15, 'cv-lights': 0.15, 'cv-end': 0.15, 'cv-house': 0.15, 'cv-sparklers': 0.12 };
// a phone's tall frame (1080x1920, for Shorts) sees far less across than 16:9: each camera, as made for the wide frame, has its lens made
// TALL_G times taller (TALLG[name] for its own), and where the shot's people stand side by side (the three at the door, a pair, the
// row, five cats along the roofs) is drawn back along its own line of sight until it keeps TALLW[name] of the wide frame's width at
// what it looks at; TALLY[name] lifts the aim (in metres there), TALLUP[name] the camera. The cameras are the wide ones still: this is all done after them, but
// for the shots in TALLCAM, which have a tall camera of their own. (TALLW, TALLY, TALLG may be functions of the time; TALLG's of the
// wide lens and the time, giving the tall lens)
var TALL_G = 1.3, TALLW = {}, TALLG = {}, TALLY = {}, TALLUP = {}, TALLCAM = {};
var lookAt_ = null;   // (the last look's target: what the tall frame draws back from)
if (!look.tall){ const look0 = look; look = (p, q) => { lookAt_ = q; return look0(p, q); }; look.tall = true; }
function tallCam(name, c, t){ const f = T.camera.fov, G = TALLG[name], fT = typeof G === 'function' ? G(f, t) : Math.min(75, f * (G || TALL_G)), tn = a => Math.tan(a * Math.PI / 360);
  T.camera.fov = fT; T.camera.updateProjectionMatrix(); const q = lookAt_, w = typeof TALLW[name] === 'function' ? TALLW[name](t) : TALLW[name] || 0,
    dy = typeof TALLY[name] === 'function' ? TALLY[name](t) : TALLY[name] || 0, up = typeof TALLUP[name] === 'function' ? TALLUP[name](t) : TALLUP[name] || 0;
  if (!q || (!w && !dy && !up)) return c;
  const p = c[0], D = p.distanceTo(q), D2 = Math.max(D, D * w * (16 / 9) * (16 / 9) * tn(f) / tn(fT));
  return look(q.clone().add(p.clone().sub(q).multiplyScalar(D2 / D)).add(V(0, up, 0)), q.clone().add(V(0, dy, 0))); }
// (the pairs, the little one and his partner, the row from the side, the chain, the galop and the freeze drawn back; the first pair less, as a
// snowman stands behind its camera; our cat in the fork by my window as the wide frame has it, half the frame high; at the lane's mouth,
// as it turns onto the yard, up over the gardens' fence)
Object.assign(TALLW, { 'cv-spin': t => t < 30 ? 0.45 : 0.7, 'cv-little': 0.7, 'cv-thirds': 0.75, 'cv-trunk': 0.5, 'cv-galop': 0.4, 'cv-freeze': 0.4 });
TALLG['cv-window'] = 1;
var laneTurn = t => s01((t - LANE_TURN[0]) / (LANE_TURN[1] - LANE_TURN[0]));
TALLY['cv-lane'] = t => 0.6 * laneTurn(t); TALLUP['cv-lane'] = t => 1.5 * laneTurn(t);
// the three at the door, 10 m apart in a row across the yard: from the yard's far side, along their row, the pirate nearest, the hussar,
// the crown, the lit door between them
TALLCAM['cv-three'] = (t, u) => { T.camera.fov = 52; T.camera.updateProjectionMatrix(); return look(vmix(V(-8.8, 1.3, -137.6), V(-8.3, 1.3, -137.9), u), V(0.2, 1.4, -142.5)); };
// the catch: on our cat as it lands with the carrot; then up over the roofs and down along them, so the five sit one beyond another
var CATCH_CAMT = V(-9.4, 4.6, -126.0), CATCH_AIMT = V(-13.2, 2.6, -115.0), CATCH_FOVT = 38;
TALLCAM['cv-catch'] = (t, u) => { const k = ease(clampV((t - CATCH_IN[0]) / (CATCH_IN[1] - CATCH_IN[0]), 0, 1)); T.camera.fov = mix(48, CATCH_FOVT, k); T.camera.updateProjectionMatrix();
  const c = catSmooth(CV.cats[0], t, 0.5, 39.9), w = vmix(V(-11.9, 3.25, -120.2), V(-12.3, 2.85, -119.2), s01((t - 40.6) / 0.8)), q = c ? vmix(w, c.clone().add(V(0, 0.25, 0)), 0.6) : w;
  return look(vmix(vmix(V(-9.2, 2.75, -122.6), V(-9.45, 2.8, -122.3), u), CATCH_CAMT, k), vmix(q, CATCH_AIMT, k)); };
// over the garages: from ahead of them and above, the five coming along the roofs at us, down the frame, ours nearest with the carrot
TALLCAM['cv-roofs'] = (t, u) => { const zc = (catZ(0, t) + catZ(2, t)) / 2; T.camera.fov = 40; T.camera.updateProjectionMatrix(); return look(V(-11.3, 6.0, zc - 8.5), V(-13.2, 2.6, zc)); };
// the xylophone: with our cat along the heads, three snowmen across
TALLCAM['cv-xylo'] = (t, u) => { const q = catSmooth(CV.cats[0], t, 1.2, 52.01), X = clampV(q ? q.x : 1, 1.5, 8.7); T.camera.fov = 54; T.camera.updateProjectionMatrix();
  return look(V(X + 0.3, 1.35, -131.0), V(X, 1.75, -137.4)); };
var CVSHOTS = CSHOTS.map(([name, bar, fov, cam]) => ({ name, bar, fov, warm: 30, fill: FILL[name] || 0, setup(){ world({ ...NIGHT, fov, tallFov: fov }); near(NEAR[name] || 0.04); }, cam }));
SHOTS = SHOTS.concat(CVSHOTS);
var tNow = () => CUR.bar0 - (CUR.lead || 0) + (A() ? Math.max(0, U.u) * CUR.dur : Math.max(0, U.f) * CUR.dur / Math.max(1, CUR.frames || 1));   // (frame f is f/fps into the shot; the sound pass, in real time, gives only u)
window.SHOT_BEGIN = async (i, s) => { if (s) CUR = s; const sh = SHOTS[i]; await sh.setup(); await carnivalReady();
  if (!CV.fill){ CV.fill = new T.THREE.PointLight('#d8e0ff', 0, 16, 1.3); T.scene.add(CV.fill); }
  window.__camLock = () => { const t = tNow(); perform(t); if (sh.fov){ T.camera.fov = sh.fov; T.camera.updateProjectionMatrix(); } lookAt_ = null;   // (the wide lens; a camera may change it)
    const own = tall() && TALLCAM[sh.name]; if (own){ T.camera.fov = Math.min(75, sh.fov * TALL_G); T.camera.updateProjectionMatrix(); }   // (its own tall camera may change it)
    let c = own ? own(t, U.u) : sh.cam(t, U.u); if (tall() && sh.fov && !own) c = tallCam(sh.name, c, t);
    CV.fill.position.copy(c[0]).add(V(0, 0.6, 0)); CV.fill.intensity = sh.fill || 0; return c; }; };
window.SHOT_END = () => { T.keys.clear(); T.mode = 'free'; near(0.1); };
