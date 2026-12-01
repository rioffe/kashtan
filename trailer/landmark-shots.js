// The two landmarks' films (make_landmarks.py --film church|synagogue): St. Gertrude's and the Great Choral Synagogue, each through a year,
// winter to winter, at every time of day, from the streets round it and from above (round it, straight down on it, up its tower or its
// gable, back from it over the town). Run after shots.js, whose helpers it uses (world, look, V, vmix, ease, mix). Each film's cut is
// counted in bars of its own music (landmark-music.mjs): the church's chorale at 72 a minute (a bar 3⅓ s), the synagogue's at 76 (a bar
// 3.16 s), four beats to the bar.
// The seasons, by the game's S (0 the middle of December, a month a third of it), and the times of day for each, by the clock
var WIN = 0.3, SPR = 1.62, SUM = 2.36, AUT = 3.4;   // the middle of January (snow lying and falling); the middle of May (the lindens in new leaf); the middle of July (their blossom); the end of October (gold)
// where the camera is, from a middle: at bearing a (from north round by east), r out, h up
var around = (c, a, r, h) => V(c.x + Math.sin(a) * r, h, c.z - Math.cos(a) * r);
// straight down from h over c, turned by rot
var down = (c, h, rot) => [V(c.x, h, c.z), rot, -Math.PI / 2 + 0.002];
// St. Gertrude's: its middle; its tower (to the east), the clocks' middle 25.65 m up on its east, north and south faces, the cross 65 m up
var CHC = V(-172, 0, -217), TWR = V(-149.5, 0, -217);
// the synagogue: its middle; its front to the east (x 21.4), its long north side (z 156.75); the middle gable 23.5 m to its top
var SYC = V(3.4, 0, 169);
var LSHOTS = [
  // ---------------- ST. GERTRUDE'S ----------------
  // WINTER. Dawn, snow falling: down Ģertrūdes iela from the east, the tower at the end of it, the title; then up, over the roofs, to the
  // spire and its cross
  { name: 'g-dawn', setup(){ world({ S: WIN, tod: 0.445, fov: 40 }); },
    cam: u => { const e = ease(u), up = ease(Math.max(0, (u - 0.22) / 0.78)); return look(V(mix(-86, -102, e), mix(1.7, 32, up), mix(-216.2, -216.5, e)), V(-149.5, mix(19, 47, up), -217)); } },   // (at the top the tower from the belfry to over the cross)
  // midday: the clock on the tower's east face, close, snow on its hood; up to the belfry
  { name: 'g-clock', setup(){ world({ S: WIN, tod: 0.56, fov: 11 }); },
    cam: u => { const e = ease(u); return look(V(-100, 2.0, mix(-210.4, -211.0, e)), V(-145, mix(25.65, 31, e), -217)); } },   // (off the street's middle: the lamp over it out of the way, at 2.39:1 too)
  // the afternoon, the sun low in the south-west: from above, round the snow on its steep roofs (the near shadows held over the church as
  // the camera goes round, so their edge does not sweep across it)
  { name: 'g-snowtop', setup(){ world({ S: WIN, tod: 0.655, fov: 40.5 }); window.__shadowAt = CHC; },
    cam: u => { const e = ease(u); return look(around(CHC, mix(0.5, 1.56, e), 90, 84), V(-155, 34, CHC.z)); } },
  // SPRING. Morning: from the square's south side, the sun on the nave and the tower
  { name: 'g-lindens', setup(){ world({ S: SPR, tod: 0.33, fov: 54 }); },
    cam: u => { const e = ease(u); return look(V(mix(-161, -157, e), 1.6, mix(-183, -185, e)), V(-149.5, mix(22, 34, e), -217)); } },
  // midday: round the spire at its own height and up it, the lantern, the copper's ribs and its verdigris, to the orb and the cross
  { name: 'g-spire', setup(){ world({ S: SPR, tod: 0.6, fov: 38 }); },
    cam: u => { const e = ease(u); return look(around(TWR, mix(2.0, 3.6, e), mix(24, 14, e), mix(46, 60.5, e)), V(TWR.x, mix(50, 62.5, e), TWR.z)); } },   // (up to the orb and the gilt cross, close)
  // the evening, the sun low in the north-west: the choir, its three sides and its tall windows, gold
  { name: 'g-choir', setup(){ world({ S: SPR, tod: 0.885, fov: 48 }); },
    cam: u => { const e = ease(u); return look(V(-214, 1.7, mix(-200, -210, e)), V(-190, mix(10, 13, e), -217)); } },
  // SUMMER. Morning: from the north across the square, the transept's end standing forward, its stepped gable
  { name: 'g-street', setup(){ world({ S: SUM, tod: 0.32, fov: 46 }); },
    cam: u => { const e = ease(u); return look(V(mix(-184, -164, e), 1.7, -263), V(mix(-178, -170, e), 13, -233)); } },
  // midday, straight down: the plan, the nave and its aisles, the transept across them, the choir, the tower; the lindens round it
  { name: 'g-plan', setup(){ world({ S: SUM, tod: 0.6, fov: 52 }); },
    cam: u => down(V(-168, 0, -217), mix(118, 104, ease(u)), mix(0.25, -0.2, ease(u))) },
  // the white night, an hour after midnight: the tower from the south lawn, the lamps lit
  { name: 'g-white', setup(){ world({ S: SUM, tod: 0.03, fov: 44 }); },
    cam: u => { const e = ease(u); return look(V(mix(-146, -150, e), 1.7, mix(-184, -187, e)), V(-149.5, mix(30, 36, e), -217)); } },
  // AUTUMN. Afternoon, the lindens gold: from the steps of the portal up its gable to the great window
  { name: 'g-portal', setup(){ world({ S: AUT, tod: 0.585, fov: 50 }); },
    cam: u => { const e = ease(u); return look(V(mix(-133, -131, e), mix(1.5, 8, e), -217.8), V(-145, mix(4, 17, e), -217)); } },
  // dusk: back from the cross, up over the roofs, the town's windows coming on round it
  { name: 'g-rise', setup(){ world({ S: AUT, tod: 0.735, fov: 44 }); },
    cam: u => { const e = ease(u); return look(vmix(V(-136, 58, -208), V(-82, 96, -176), e), vmix(V(-149.5, 62, -217), V(-160, 26, -222), e)); } },
  // WINTER again, at night, the snow falling: down Ģertrūdes iela as at dawn, the tower in the lamplight. The end card (the tower high over it)
  { name: 'g-night', setup(){ world({ S: WIN, tod: 0.958, fov: 46 }); },
    cam: u => { const e = ease(u); return look(V(mix(-92, -97, e), 1.7, mix(-213.2, -213.8, e)), V(-149.5, mix(34, 32, e), -217)); } },   // (as at dawn, down the street: the film's two ends)

  // ---------------- THE GREAT CHORAL SYNAGOGUE ----------------
  // WINTER. Dawn, the snow falling: its front from the street to the east, the three bays, the middle one taller. The title
  { name: 's-front', setup(){ world({ S: WIN, tod: 0.45, fov: 50 }); },
    cam: u => { const e = ease(u); return look(V(mix(39, 35, e), 1.7, mix(176, 172, e)), V(21.4, mix(9, 12, e), 169)); } },
  // midday: from the corner, its front and its long side, as the old photographs show it
  { name: 's-corner', setup(){ world({ S: WIN, tod: 0.56, fov: 46 }); },
    cam: u => { const e = ease(u); return look(V(mix(40, 37, e), 1.7, mix(137, 139, e)), V(mix(10, 6, e), 10, 165)); } },
  // dusk: from above, round the snow on its yard and its roof, the lindens bare, the lamps coming on
  { name: 's-snowroof', setup(){ world({ S: WIN, tod: 0.705, fov: 44 }); window.__shadowAt = SYC; },   // (the near shadows held over it as the camera goes round)
    cam: u => { const e = ease(u); return look(around(SYC, mix(1.9, 2.9, e), 62, 52), V(SYC.x, 8, SYC.z)); } },
  // SPRING. Early morning, the sun low in the north-east on its long side: along it, through the railing and the lindens in new leaf
  { name: 's-railing', setup(){ world({ S: SPR, tod: 0.3, fov: 46 }); },
    cam: u => { const e = ease(u); return look(V(mix(-10, 10, e), 1.55, 141.5), V(mix(-4, 14, e), 8.5, 157)); } },
  // midday: up the middle of the front to its scrolled gable and the finial with the Star of David
  { name: 's-gable', setup(){ world({ S: SPR, tod: 0.6, fov: 48 }); },
    cam: u => { const e = ease(u); return look(V(mix(34, 31, e), mix(1.6, 15, e), 169.6), V(21.4, mix(6, 23.5, e), 169)); } },
  // the evening, the sun low in the north-west: from above, round it
  { name: 's-orbit', setup(){ world({ S: SPR, tod: 0.875, fov: 44 }); window.__shadowAt = SYC; },   // (the near shadows held over it as the camera goes round)
    cam: u => { const e = ease(u); return look(around(SYC, mix(4.3, 5.4, e), 52, 40), V(SYC.x, 9, SYC.z)); } },
  // SUMMER. Morning: close along the long side, the stained glass in its windows, the lindens in flower in front of them
  { name: 's-glass', setup(){ world({ S: SUM, tod: 0.31, fov: 40 }); },
    cam: u => { const e = ease(u); return look(V(mix(-12, 1, e), 2.0, 154.4), V(mix(-5, 8, e), 3.8, 156.75)); } },   // (under the lindens' crowns, between them and the wall)
  // midday, straight down: its plan, the yard round it, the railing, the two rows of lindens
  { name: 's-plan', setup(){ world({ S: SUM, tod: 0.6, fov: 50 }); },
    cam: u => down(V(5, 0, 169), mix(96, 84, ease(u)), mix(-0.25, 0.2, ease(u))) },
  // the white night: the west end and its gables, from the street beside it, the lamps lit
  { name: 's-white', setup(){ world({ S: SUM, tod: 0.03, fov: 46 }); },
    cam: u => { const e = ease(u); return look(V(-27, 1.7, mix(178, 166, e)), V(-14.6, 13, mix(171, 167, e))); } },
  // AUTUMN. Afternoon, the sun on its south side, the lindens gold
  { name: 's-leaves', setup(){ world({ S: AUT, tod: 0.585, fov: 46 }); },
    cam: u => { const e = ease(u); return look(V(mix(12, -8, e), 1.6, 199.5), V(mix(8, -4, e), 9, 181.25)); } },
  // dusk: back from the finial, up over the town, its windows coming on
  { name: 's-rise', setup(){ world({ S: AUT, tod: 0.735, fov: 44 }); },
    cam: u => { const e = ease(u); return look(vmix(V(30, 26, 172), V(78, 74, 205), e), vmix(V(21.4, 24, 169), V(4, 6, 168), e)); } },
  // WINTER, at night, the snow falling: its front in the lamplight. Its fate; the end card (it high in the frame over it)
  { name: 's-night', setup(){ world({ S: WIN, tod: 0.958, fov: 48 }); },
    cam: u => { const e = ease(u); return look(V(mix(44, 41, e), 1.7, mix(162, 163, e)), V(21.4, mix(13, 10, e), 169)); } },   // (2 m off the side of the corner house, whose wall is at z 160)
];
SHOTS = SHOTS.concat(LSHOTS);
window.SHOT_BEGIN = async (i, s) => { const sh = SHOTS[i]; await sh.setup(); window.__camLock = sh.cam ? () => sh.cam(U.u, U.f) : null; };
window.SHOT_END = () => { T.keys.clear(); T.mode = 'free'; near(0.1); };
