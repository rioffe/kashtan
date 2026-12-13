// Inside the Great Choral Synagogue (make_inside.py): one day in May in its prayer hall, from the morning, when we come down its front and
// its middle doors swing open, to the night, its lamps lit. Run after shots.js, whose helpers it uses (world, look, V, vmix, ease, mix). The cut is
// counted in bars of its own music (inside_music.py: 80 a minute, four beats to the bar, a bar 3 s).
// The hall is the game's (SYN.build): everything here is in the synagogue's own metres, u along it (+u to its front and its doors, facing
// east; -u to the ark), v across it (+v south), y up from the ground as in the town. Its floor is 1.8 m up, the women's galleries' 7.6 m,
// the nave's ceiling 17.2 m; its walls' inner faces at u = ±17.3 and v = ±11.3; the colonnades at v = ±6.8; the bimah in the middle
// (|u| < 2.1, |v| < 1.7), the ark's platform past u = -13.4 and the ark in its niche at the back; the chandeliers at u = ±8.5, the great
// ring of lamps over the bimah 10.4 m up.
var INS = 1.62;                                   // the middle of May
var IFL = 1.8, IGF = 7.6, EYE = 1.6;              // the hall's floor, the galleries', and the eye over them
var L = (u, y, v) => V(T.SYN.cx + u, y, T.SYN.cz + v);
// the hall built and shown (SYN.debugIn: built the first time, kept drawn even from outside), its doors shut, the near shadows held over
// it, the eye as the game opens it in here, and its lamps lit as the game lights them while one is in it (0.55, up to 1 at night)
function inside({ tod, fov = 50, tallFov, doors = 0 }){
  world({ S: INS, tod, fov, tallFov }); T.SYN.debugIn('hall');
  T.SYN.door.v = T.SYN.door.target = doors; window.__shadowAt = L(0, 0, 0); T.SYN.inK = 1; T.SYN.lit = 0.55 + 0.45 * T.LAMP.k.value; }
// a camera that keeps the hall's lamps where the game would have them by now (they ease to it in the game: here at once, on a cut)
var held = f => (u, fr) => { T.SYN.lit = 0.55 + 0.45 * T.LAMP.k.value; T.SYN.inK = 1; return f(u, fr); };
// straight up, turned by yaw (look() has no yaw straight up)
var upAt = (p, yaw) => [p, yaw, Math.PI / 2 - 0.0005];
// a phone's tall frame (1080x1920) sees far less across than 16:9: every shot gets world's taller lens (its tallFov, or 1.3 times its fov),
// which shows more above and below in place of the sides; where that is not enough (a column in the middle of the gallery, the aisle's
// windows off its edge, the chandelier before the bimah and the ark at night) the shot has a tall camera of its own (tall), used in place of cam
var inTall = () => T.camera.aspect < 1;
// a smooth curve through keys [[t, value], …], t rising: a cubic from each key to the next, its slope at each such that it never
// overshoots a key (Fritsch and Carlson), still at either end
function curve(K){ const n = K.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  for (let i = 0; i < n - 1; i++){ if (d[i] === 0){ m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b; if (h > 9){ const k = 3 / Math.sqrt(h); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; } }
  return t => { if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1];
    let i = 0; while (t > K[i + 1][0]) i++;
    const [t0, v0] = K[i], [t1, v1] = K[i + 1], h = t1 - t0, s = (t - t0) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * h * m[i] + (3 * s2 - 2 * s3) * v1 + (s3 - s2) * h * m[i + 1]; }; }
// before the first shot: the hall built and its pictures (the parochet, the marble) loaded, while the game is still on the real clock
T.SYN.debugIn('hall');

var ISHOTS = [
  // MORNING. From over the finial on its front gable down the front, top to bottom, to the middle doors; they swing open, and in, flying
  // level over the steps and the landing, through the vestibule and its arched doorway, into the hall, to look down it to the bimah and the
  // ark. The title over the gable; then the game's own words on what this is. Its moves are curves through keys in seconds (curve), so the
  // camera never stops short or jolts; the doors open as the descent ends, on the harp
  { name: 'in-doors', warm: 90, async setup(s){ inside({ tod: 0.36, fov: 50 }); T.SYN.inK = 0; T.SYN.lit = 0; this.dur = s ? s.dur : 21.75;
      this.pu = curve([[0, 37], [7.5, 32.6], [11, 31.2], [21.75, 10.5]]);              // (along the axis: out in the street, in to the hall)
      this.py = curve([[0, 27.5], [7.5, EYE + IFL], [21.75, EYE + IFL]]);              // (down from over the finial (23.5 m) to the eye in the hall)
      this.qu = curve([[0, 18.6], [9, 19.2], [14, -17], [21.75, -17]]);                // (what it looks at: the front, then down the hall)
      this.qy = curve([[0, 22.8], [7.5, 5.0], [11, 4.4], [14, 4.4], [21.75, 6.0]]);     // (the finial, down the front to the doors; the ark, a little up)
      await new Promise(r => setTimeout(r, 2500)); },   // (its pictures to the GPU)
    cam(u){ const t = u * this.dur, D = T.SYN.door; D.v = D.target = ease(Math.min(1, Math.max(0, (t - 6) / 3.6)));
      return look(L(this.pu(t), this.py(t), 0), L(this.qu(t), this.qy(t), 0)); } },
  // looking straight up from the bimah: the coffered ceiling, the great ring of lamps and the glass in its middle, turning
  { name: 'in-ceiling', setup(){ inside({ tod: 0.42, fov: 72 }); },
    cam: held(u => upAt(L(0, mix(3.6, 4.6, ease(u)), 0), mix(0.35, -0.35, u))) },
  // along the north aisle under the gallery: the stained glass, the sconces on the piers between the windows, the columns
  { name: 'in-windows', setup(){ inside({ tod: 0.47, fov: 50 }); },
    cam: held(u => { const e = ease(u), pu = mix(-6.5, -1.0, e); return look(L(pu, IFL + 1.7, -9.3), L(pu + 6.5, IFL + 3.3, -11.3)); }),
    // (tall: turned to the wall, a window and its sconces going by)
    tall: held(u => { const e = ease(u), pu = mix(-6.0, -1.5, e); return look(L(pu, IFL + 1.7, -9.3), L(pu + 3.2, IFL + 3.1, -11.3)); }) },
  // up beside a column, from its gilt base to its capital and the gallery's front over it
  { name: 'in-column', setup(){ inside({ tod: 0.52, fov: 46 }); },
    cam: held(u => { const e = ease(u), y = mix(2.3, 8.2, e); return look(L(-3.9, y, 4.5), L(-1.875, y + mix(0.2, 0.9, e), 6.8)); }),
    // (tall: from a little higher, over the pew's back, and up only to the capital, the gallery's front over it: higher, its front's
    // panel filled the frame)
    tall: held(u => { const e = ease(u), y = mix(3.0, 6.6, e); return look(L(-3.9, y, 4.5), L(-1.875, y + mix(0.4, 0.9, e), 6.8)); }) },
  // the women's gallery, along it behind its front, looking across the hall to the ark. The game's words for it
  { name: 'in-gallery', setup(){ inside({ tod: 0.57, fov: 52 }); },
    cam: held(u => { const e = ease(u), pu = mix(8.5, 0.5, e); return look(L(pu, IGF + EYE + 0.4, 7.7), L(mix(-12, -15, e), IFL + 4.2, mix(-3, 0, e))); }),
    // (tall: down its length behind its front, its benches, the columns going away on its front, the ark at the end)
    tall: held(u => { const e = ease(u), pu = mix(9.0, 3.5, e); return look(L(pu, IGF + EYE + 0.5, 9.6), L(pu - 14, mix(8.0, 7.4, e), 5.6)); }) },
  // round a chandelier, at its own height, the menorah's window over the ark behind it
  { name: 'in-chand', setup(){ inside({ tod: 0.62, fov: 46 }); },   // (far enough out to see it whole, from its crown to its lowest drops)
    cam: held(u => { const a = mix(0.55, 1.2, ease(u)), r = 5.4, c = L(-8.5, 9.75, 0); return look(L(-8.5 + r * Math.cos(a), 9.9, r * Math.sin(a)), c); }) },
  // round the bimah: its railing in little arcades, the velvet, the desk, a lamp on a gilt obelisk at each corner. The game's words for it
  { name: 'in-bimah', setup(){ inside({ tod: 0.67, fov: 46 }); },
    cam: held(u => { const a = mix(0.35, 1.45, ease(u)), r = 5.2; return look(L(r * Math.cos(a), mix(6.4, 5.9, ease(u)), r * Math.sin(a)), L(0, 3.3, 0)); }) },   // (over the lamps' tops: each whole in the frame)
  // low along the carved ends of the pews, a Star of David in each, toward the bimah and the ark
  { name: 'in-pews', setup(){ inside({ tod: 0.72, fov: 44 }); },
    cam: held(u => { const pu = mix(11.2, 7.6, ease(u)); return look(L(pu, IFL + 0.9, 0.62), L(pu - 3.3, IFL + 0.72, 1.75)); }) },
  // EVENING. Down the nave to the ark, and up it to its crown, the words round the arch and the window over it. The game's words for it
  { name: 'in-ark', setup(){ inside({ tod: 0.78, fov: 50 }); },
    cam: held(u => { const e = ease(u); return look(L(mix(-3.6, -11.4, e), mix(3.4, 3.9, e), 0), L(-17, mix(4.8, 9.0, e), 0)); }) },
  // the parochet: the crown of the Torah, the Tablets; the eternal light before it
  { name: 'in-paroch', setup(){ inside({ tod: 0.83, fov: 38 }); },
    cam: held(u => { const e = ease(u); return look(L(mix(-12.6, -13.3, e), mix(4.3, 4.6, e), mix(-0.4, 0.4, e)), L(-16.5, 4.9, 0)); }) },
  // across the platform's steps, marble by turns red and white, to the menorah on the rail's post beside them
  { name: 'in-marble', setup(){ inside({ tod: 0.88, fov: 44 }); },
    cam: held(u => { const e = ease(u); return look(L(-10.7, mix(3.9, 4.3, e), mix(-2.3, 1.7, e)), L(-13.1, 2.35, mix(-1.2, 1.9, e))); }) },
  // NIGHT. The lamps lit: from the front gallery over the vestibule, the whole hall, back slowly. The end card
  { name: 'in-night', setup(){ inside({ tod: 0.975, fov: 54 }); },
    cam: held(u => { const e = ease(u); return look(L(mix(12.2, 14.0, e), mix(9.5, 10.5, e), mix(0.9, 0, e)), L(-17, mix(5.6, 5.0, e), 0)); }),
    // (tall: from a little to one side, so the chandelier before it hangs beside the bimah and the ark, not over them; clear of the
    // front gallery's column at 12.8, 2.27)
    tall: held(u => { const e = ease(u); return look(L(mix(13.5, 14.0, e), mix(10.4, 10.8, e), mix(1.8, 1.6, e)), L(-17, mix(5.0, 4.7, e), -0.4)); }) },
];
SHOTS = SHOTS.concat(ISHOTS);
window.SHOT_BEGIN = async (i, s) => { const sh = SHOTS[i]; await sh.setup(s);
  window.__camLock = sh.cam ? () => (inTall() && sh.tall || sh.cam).call(sh, U.u, U.f) : null; };
window.SHOT_END = () => { T.keys.clear(); T.mode = 'free'; near(0.1); };
