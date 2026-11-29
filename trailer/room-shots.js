// "My Room" (make_room.py): the treasures of my room and the view from its window, the room through one day and the window through one
// year: a spring morning, a summer midday, an autumn evening, a winter night. Run after shots.js, whose helpers it uses (world, look, V,
// vmix, ease, mix, orbit, near). The cut is counted in bars of its music (room-music.mjs: a waltz-time theme and its four variations, 72
// a minute, three to the bar, so a bar is 2.5 s).
// The room, as the game builds it: 2 m wide (x 4.4 to 6.4) and 5 m deep, from the window wall (its inside face at z −150.42) back to the
// doors (z −155.4); the floor at 7.2, the ceiling at 10.1. The window (x 4.7 to 6.1, its sill at 8.1) looks south over the yard, the
// chestnut out to the left of it (12, 0, −137). Looking out, the table is on the right (its top at 7.95), the bookshelf on the left, the
// sofa-bed further back on the right with the carpet on the wall over it. The things on the table and the shelf are where the game's own
// close views look at them (T.desk.views: their middles); a close view's camera stands off from its thing along (yaw, pitch), as here
var RM = { S: { spring: 1.62, summer: 2.3, autumn: 3.3, winter: 0.45 } };   // (mid-May: the chestnut's candles and the cactus both in flower; mid-July; early October, the tree gone gold; the middle of January)
var dv = k => T.desk.views[k].t;
var off = (t, d, yaw, pitch) => { const cp = Math.cos(pitch); return V(t.x + Math.sin(yaw) * cp * d, t.y + Math.sin(pitch) * d, t.z + Math.cos(yaw) * cp * d); };
var CONKERS_AT = V(4.96, 8.14, -150.45);   // (the three conkers on the sill, by the table's end of it)
// the political map of the world over the sofa (2 m by 1.17, its middle at 4.41, 8.92, −153.35, facing into the room) and Rīga's red dot on it
var MAP_AT = V(4.41, 8.92, -153.35), RIGA_AT = V(4.41, 9.11, -153.42);   // (Rīga on the map's Miller projection, 84 N to 66 S, cut at 168.5 W)
// the room in the game's window mode (where it is lit, and the desk lamp can be on). The cactus's age goes with the season, on through the
// film's one year: the game ages it only as the season moves on inside a frame, and a shot sets the season between frames, so it would
// stay as old as it was when the page opened (in flower in May, and in January too)
var room = (S, tod, fov, lamp = false, weather = 'fair') => { world({ S, tod, fov, lamp, mode: 'window', weather }); near(0.01); T.PLANT_A = S < 1 ? S + 4 : S; };
var RSHOTS = [
  // ---------------- SPRING, MORNING ----------------
  // from the doors at the back: the whole room, the window at the end of it full of the tree in flower. The title
  { name: 'r-door', setup(){ room(RM.S.spring, 0.4, 62); },
    cam: u => { const e = ease(u); return look(vmix(V(5.65, 8.8, -155.05), V(5.5, 8.78, -154.1), e), V(5.35, 8.55, -150)); } },
  // the Easter cactus on the sill in flower, the candles out beyond it
  { name: 'r-cactus', setup(){ room(RM.S.spring, 0.41, 40); },
    cam: u => { const e = ease(u); return look(vmix(V(5.55, 8.36, -151.0), V(5.62, 8.3, -150.82), e), vmix(V(5.85, 8.24, -150.38), V(5.86, 8.22, -150.4), e)); } },
  // the window swings out over the yard, and the tree comes in with the air
  { name: 'r-open', setup(){ room(RM.S.spring, 0.42, 55); this.opened = false; },
    cam(u){ if (!this.opened && u > 0.22){ this.opened = true; T.winOpen.target = 1; }
      const e = ease(u); return look(vmix(V(5.25, 8.85, -151.9), V(5.3, 8.85, -150.85), e), V(8.5, mix(9.4, 10, e), T.TREE.z)); } },
  // ---------------- SUMMER, MIDDAY ----------------
  // the notebook: the tree in pencil, and the Post machine's exercises; the «Конструктор» pencil by it
  { name: 'r-note', setup(){ room(RM.S.summer, 0.55, 40); T.winOpen.target = T.winOpen.v = 1; },
    cam: u => { const e = ease(u), t = dv('note'); return look(off(t, mix(0.5, 0.4, e), mix(1.35, 1.75, e), 1.1), t); } },
  // Uspensky's «Машина Поста»
  { name: 'r-book', setup(){ room(RM.S.summer, 0.56, 40); T.winOpen.target = T.winOpen.v = 1; },
    cam: u => { const e = ease(u), t = dv('book'); return look(off(t, mix(0.38, 0.31, e), mix(1.6, 2.0, e), 1.15), t); } },
  // my Formula 1, the Ferrari 126 C4 of 1984 in Salvo bricks: round it, low
  { name: 'r-car', setup(){ room(RM.S.summer, 0.57, 34); T.winOpen.target = T.winOpen.v = 1; },
    cam: u => { const e = ease(u), c = dv('car'); return look(orbit(c, mix(0.27, 0.22, e), Math.PI + mix(-1.1, -0.3, e), c.y + 0.06), c); } },
  // the porcelain Young Bather in her yellow cap
  { name: 'r-fig', setup(){ room(RM.S.summer, 0.58, 34); T.winOpen.target = T.winOpen.v = 1; },
    cam: u => { const e = ease(u), t = dv('fig'); return look(off(t, mix(0.34, 0.28, e), mix(0.4, 1.0, e), mix(0.1, 0.2, e)), t); } },
  // the political map of the world over the sofa: in to Rīga's red dot
  { name: 'r-map', setup(){ room(RM.S.summer, 0.585, 50); T.winOpen.target = T.winOpen.v = 1; },
    cam: u => { const e = ease(u); return look(vmix(V(6.15, 9.0, -153.2), V(5.05, 9.17, -153.45), e), vmix(MAP_AT, RIGA_AT, e)); } },
  // out of the open window: the tree in full leaf, the yard in the sun
  { name: 'r-summer', setup(){ room(RM.S.summer, 0.6, 55); T.winOpen.target = T.winOpen.v = 1; },
    cam: u => { const e = ease(u); return look(vmix(V(5.35, 8.8, -151.2), V(5.45, 8.9, -150.35), e), V(mix(8, 9.5, e), mix(8.5, 9.5, e), T.TREE.z)); } },
  // ---------------- AUTUMN, EVENING (the lamp on) ----------------
  // along the bookshelf's spines, maths, physics and poetry, to my Zenit in its gap among them
  { name: 'r-shelf', setup(){ room(RM.S.autumn, 0.72, 42, true); },
    cam: u => { const e = ease(u), z = dv('zenit'); return look(vmix(V(5.5, 8.72, -152.75), V(5.75, 8.6, -151.75), e), vmix(V(6.3, 8.58, -152.0), V(z.x, z.y + 0.03, z.z), e)); } },
  // the three conkers on the sill in the lamp's light, the tree gold beyond them
  { name: 'r-conkers', setup(){ room(RM.S.autumn, 0.725, 38, true); },
    cam: u => { const e = ease(u); return look(vmix(V(4.88, 8.25, -151.02), V(4.95, 8.21, -150.8), e), CONKERS_AT); } },
  // the view at sunset, the leaves coming down
  { name: 'r-autumn', setup(){ room(RM.S.autumn, 0.73, 55, true); T.winOpen.target = T.winOpen.v = 1; },
    cam: u => { const e = ease(u); return look(vmix(V(5.3, 8.85, -151.4), V(5.4, 8.85, -150.6), e), V(8.5, mix(9, 10.5, e), T.TREE.z)); } },
  // ---------------- WINTER, NIGHT ----------------
  // the desk lamp's green shade and its pool of light, the B3-34's green figures
  { name: 'r-lamp', setup(){ room(RM.S.winter, 0.9, 45, true, 'rain'); T.calc.on = true; T.calc.update && T.calc.update(); },
    cam: u => { const e = ease(u); return look(vmix(V(5.35, 8.55, -151.3), V(5.08, 8.36, -151.78), e), vmix(V(4.7, 8.1, -151.6), V(4.78, 7.99, -152.0), e)); } },
  // Dad's chess set on the sofa-bed, the carpet on the wall over it
  { name: 'r-chess', setup(){ room(RM.S.winter, 0.905, 42, true, 'rain'); T.CHESS.reset(); },
    cam: u => { const c = dv('chess'); return look(orbit(c, 0.66, mix(1.85, 2.4, ease(u)), c.y + 0.26), c.clone().add(V(0, 0.03, 0))); } },
  // at the window over the radiator: the snow falling on the tree, the windows lit round the yard
  { name: 'r-winter', setup(){ room(RM.S.winter, 0.91, 55, true, 'rain'); },
    cam: u => { const e = ease(u); return look(vmix(V(5.4, 8.55, -151.5), V(5.4, 8.8, -150.75), e), V(8.5, mix(7, 9.5, e), T.TREE.z)); } },
  // back from the window into the lamp-lit room. The end card
  { name: 'r-end', setup(){ room(RM.S.winter, 0.915, 55, true, 'rain'); T.calc.on = true; T.calc.update && T.calc.update(); },
    cam: u => { const e = ease(u); return look(vmix(V(5.4, 8.8, -150.9), V(5.65, 8.85, -154.9), e), V(5.35, mix(8.8, 8.6, e), -150)); } },
];
SHOTS = SHOTS.concat(RSHOTS);
window.SHOT_BEGIN = async (i, s) => { const sh = SHOTS[i]; await sh.setup(); window.__camLock = sh.cam ? () => sh.cam(U.u, U.f) : null; };
window.SHOT_END = () => { T.keys.clear(); T.mode = 'free'; near(0.1); T.winOpen.target = T.winOpen.v = 0; };
