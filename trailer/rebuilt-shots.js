// The Great Choral Synagogue, built anew (make_rebuilt.py): the game's own synagogue, after the drawings of its front, side and back and
// the plan of its two floors, outside and then inside, a day in May, and a winter's dusk. Run after shots.js and inside-shots.js, whose
// helpers it uses (world, look, mix, ease; L, curve, held, inside). The cut is counted in bars of inside_music.py (80 a minute, a bar 3 s).
// In the synagogue's own metres (L(u, y, v)): u to its front, which faces east (its middle bay at 19.5, the steps out to 22.9), v to the
// south (the long walls at ±12.5), y up from the ground. Inside: the hall's floor 1.8 m up, u -11.5 to 11.1, v ±11.5, its columns at
// v ±6.2; the apse behind it to -17.9; the vestibule from 11.65, a stair hall either side of it round a well (u 13.25-15.33, v 7.15-9.9);
// the study and the archive either side of the apse
// outside: the hall put away, the doors shut, the near shadows held over the building
function outside({ tod, fov = 46, tallFov, S = INS, at = L(6, 0, 0) }){
  world({ S, tod, fov, tallFov }); T.SYN.force = false; T.SYN.door.v = T.SYN.door.target = 0; T.SYN.inK = 0; window.__shadowAt = at; }
function indoors(o){ inside(o); T.SYN.force = true; }
var WINT = 0.3;   // (the middle of January)
var glow = f => (u, fr) => { T.SYN.litOut = T.SYN.lit = 0.55; return f(u, fr); };
// the whole front, from the steps to the finial (its tip 25 m up), from as far back as the houses opposite let one stand: a wide lens, the
// building in the frame's left two thirds, its words on the street beside it (cards.mjs's .side). A phone's tall frame cannot take it all in
// from there: that keeps the nearer view (tall: its camera and what it looks at)
var wide = () => T.camera.aspect >= 1;
function front(u, a, b, tall){ const e = ease(u), m = (p, q) => L(...p.map((x, i) => mix(x, q[i], e))); return wide() ? look(m(a, b), L(19, 12.9, -7.5)) : look(m(tall[0], tall[1]), m(tall[2], tall[3])); }
var RSHOTS = [
  // MORNING. The front from across the street, all of it, the finial too, all through the shot. The title
  { name: 'r-front', warm: 90, setup(){ outside({ tod: 0.475, fov: wide() ? 73 : 56 }); },   // (the sun over the roofs across the street, on all of it)
    cam: u => front(u, [38.5, 15, -10], [38.5, 13, -6], [[38, 15, -13], [36, 5.5, -6], [19, 13.5, -1], [19, 11.5, 0]]) },
  // the front doors' porch: the steps with their round noses, the carved doors and their glass, the pediment
  { name: 'r-portal', setup(){ outside({ tod: 0.5, fov: 44 }); },
    cam: u => { const e = ease(u); return look(L(mix(31, 28.5, e), mix(2.2, 4.4, e), mix(5.0, 2.6, e)), L(19.5, mix(4.2, 6.0, e), 0)); } },
  // up the middle gable to the star in its round window and the finial, all of it under the sky well before the cut
  { name: 'r-gable', setup(){ outside({ tod: 0.48, fov: 38 }); },
    cam: u => { const e = ease(Math.min(1, u / 0.85)); return look(L(mix(34, 33.5, e), mix(12, 20.5, e), mix(-5, -2, e)), L(19.5, mix(13.5, 21.7, e), 0)); } },
  // the south wall from under the lindens: the windows' stone tracery, above and below
  { name: 'r-side', setup(){ outside({ tod: 0.55, fov: 50, at: L(0, 0, 14) }); },   // (between two of them, looking up at it)
    cam: u => { const e = ease(u); return look(L(mix(1.8, -1.6, e), mix(2.0, 3.2, e), 21.6), L(mix(1.2, -1.0, e), mix(5.6, 8.2, e), 12.5)); } },
  // from above, round it from its back to its front
  { name: 'r-above', setup(){ outside({ tod: 0.5, fov: 44, at: L(0, 0, 0) }); },
    cam: u => { const e = ease(u), a = mix(2.3, 0.85, e), r = mix(44, 46, e); return look(L(r * Math.cos(a), mix(33, 31, e), r * Math.sin(a)), L(0, 9, 0)); } },
  // IN. Up the steps, the doors swinging open, through the vestibule and its arch, into the hall
  { name: 'r-doors', warm: 90, async setup(s){ indoors({ tod: 0.49, fov: 52 }); T.SYN.inK = 0; T.SYN.lit = 0; this.dur = s ? s.dur : 12;
      this.pu = curve([[0, 30], [3, 25.5], [9, 11.5], [12, 8.8]]); this.py = curve([[0, 2.6], [4, EYE + IFL], [12, EYE + IFL + 0.3]]);
      this.qy = curve([[0, 4.4], [5, 4.2], [12, 6.0]]); await new Promise(r => setTimeout(r, 2500)); },
    cam(u){ const t = u * this.dur, D = T.SYN.door; D.v = D.target = ease(Math.min(1, Math.max(0, (t - 0.4) / 3.2)));
      return look(L(this.pu(t), this.py(t), 0), L(this.pu(t) - 24, this.qy(t), 0)); } },
  // along the aisle: the stained glass in its stone, the wainscot under it
  { name: 'r-windows', setup(){ indoors({ tod: 0.5, fov: 50 }); },
    cam: held(u => { const pu = mix(6.4, 2.2, ease(u)); return look(L(pu, IFL + 1.9, 7.6), L(pu - 2.8, IFL + 2.3, 11.5)); }) },
  // the women's gallery, the hall below
  { name: 'r-gallery', setup(){ indoors({ tod: 0.56, fov: 54 }); },   // (from out over the nave, before its front: behind it the columns go across the frame)
    cam: held(u => { const e = ease(u); return look(L(mix(7.8, 3.6, e), mix(10.1, 9.7, e), 5.0), L(-15, 7.2, -1)); }) },
  // straight up from the bimah: the coffers, the glass in the ceiling's middle, turning
  { name: 'r-ceiling', setup(){ indoors({ tod: 0.58, fov: 74 }); },
    cam: held(u => upAt(L(0, mix(4.2, 5.4, ease(u)), 0), mix(0.3, -0.3, u))) },
  // up the well of the stairs, turning
  { name: 'r-stairs', setup(){ indoors({ tod: 0.6, fov: 70 }); },   // (straight up, to its ceiling and its chandelier)
    cam: held(u => upAt(L(14.3, mix(2.7, 5.6, ease(u)), 8.5), mix(0.5, -0.5, u))) },
  // the rabbi's study: its bookcases, the books on its table
  { name: 'r-study', setup(){ indoors({ tod: 0.62, fov: 54 }); },
    cam: held(u => { const e = ease(u); return look(L(mix(-12.7, -13.0, e), IFL + 1.75, mix(6.3, 6.9, e)), L(-16.2, IFL + 1.1, 9.6)); }) },
  // round the bimah
  { name: 'r-bimah', setup(){ indoors({ tod: 0.67, fov: 48 }); },
    cam: held(u => { const a = mix(0.35, 1.0, ease(u)), r = 6.0; return look(L(r * Math.cos(a), mix(5.6, 5.0, ease(u)), r * Math.sin(a)), L(0, 3.2, 0)); }) },
  // EVENING. Down the nave to the ark in its apse, and up it
  { name: 'r-ark', setup(){ indoors({ tod: 0.78, fov: 52 }); },
    cam: held(u => { const e = ease(u); return look(L(mix(-3.6, -9.6, e), mix(4.2, 4.4, e), 0), L(-17, mix(5.2, 8.0, e), 0)); }) },
  // the ark's Tablets, close
  { name: 'r-tablets', setup(){ indoors({ tod: 0.82, fov: 34 }); },
    cam: held(u => { const e = ease(u); return look(L(-10.2, mix(4.6, 5.2, e), mix(-1.4, 1.4, e)), L(-16.5, mix(5.2, 5.6, e), 0)); }) },
  // the whole hall with its lamps lit, from over the vestibule
  { name: 'r-hall', setup(){ indoors({ tod: 0.93, fov: T.camera.aspect > 2.1 ? 43 : 56 }); },   // (beside the nearer chandelier; at 2.39:1 a longer lens, which keeps it out at the edge)
    cam: held(u => { const e = ease(u); return look(L(mix(9.9, 10.8, e), mix(10.2, 10.7, e), 3.7), L(-17, mix(5.8, 5.4, e), -1)); }) },
// WINTER, at dusk, a little snow falling. Its glass alight from inside: the south wall's lower windows, the menorah in the middle one. (glow: the
  // lamps behind the glass at half what the game has them: its colours show, where at the whole they go towards white in the picture)
  { name: 'r-glow', warm: 90, setup(){ outside({ S: WINT, tod: 0.705, fov: 46 }); },
    cam: glow(u => { const e = ease(u); return look(L(mix(2.0, 0, e), mix(2.2, 2.8, e), mix(20.4, 19.4, e)), L(mix(1.4, 0, e), mix(4.2, 4.6, e), 12.5)); }) },
  // the whole front again, the finial too, slowly along it. Its fate; the end card
  { name: 'r-night', warm: 90, setup(){ outside({ S: WINT, tod: 0.7, fov: wide() ? 73 : 56 }); },
    cam: glow(u => front(u, [38.5, 12.5, -6], [38.5, 14.5, -10], [[32, 3.5, -4], [37, 6, -9], [19, 9, 0], [19, 10, 0]])) },
];
SHOTS = SHOTS.concat(RSHOTS);
