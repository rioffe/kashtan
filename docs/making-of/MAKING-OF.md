# The Making of Kashtan

*How a chestnut tree in a Rīga courtyard, remembered from 1984, became a browser game in twenty-four days: one HTML file,
240 commits and, by the end, a dozen films and a symphony.*

![The chestnut in flower in May, seen from the old ladies' gardens](images/01-chestnut-in-may.jpg)
*The chestnut in May. Every picture in this article was rendered by the game itself, at 1920×1080.*

**Play it:** https://rioffe.github.io/kashtan/

---

## The brief

Kashtan (Каштан, "chestnut") started as a few paragraphs in [`setting.md`](../../setting.md). The address is
78 Engelsa iela (now Stabu iela), Rīga. The year is 1984. The brief opens on the approach:

> A long (maybe 300 meters) straight dirt and gravel road with rusting one story Soviet garazhes on the left and small
> gardens of the old ladies inhabiting the apartment building at the end of the road on the right. At the end of the road,
> to the right, a glorious old Chestnut Tree, taller than the building itself.

It describes the building window by window: a squat, three-storey, water-damaged stucco block put up in the 1920s for the
workers of the small factories round it. Then it says what the tree was for. The children of the yard climbed it, played
pirate ship and observation post in it, roasted chestnuts under it, and lay beneath it on summer nights looking at the
stars. From a third-floor window, centre right, one of them spent a long time just looking at it. The brief ends:

> The game is a meditation on this tree [...] Meditative music.. Three js. Make it gorgeous and fun!

The first commit landed on the morning of 9 November 2026 and the most recent on 2 December. In between:

- **240 commits** over 24 days, 22 of them with commits. The busiest was 12 November, with 30.
- **`index.html` went from 1,199 lines to 11,695** (1.6 MB). It is still the whole game.
- **The game's URL debug switches went from 8 to 160.** There are no automated tests. Every change was checked by looking
  at it.
- **About 7,600 lines of Python and JavaScript** in `trailer/` turn the game into films.

```mermaid
timeline
    title Twenty-four days
    Nov 9 : The tree, the house, the lane : Workshops, orchard, the cat : My room, weather, a window that opens
    Nov 10–11 : The yard scaled to the real map : Russian and Latvian : iPad controls : Campfire and conkers
    Nov 12–14 : "After the photographs" — leaves, candles, flowers : The room's treasures : Dad's chess set : The Orlyonok
    Nov 15–16 : Riding out through the gateway : The bather figurine
    Nov 17–22 : The town as Rīga's Art Nouveau : The sun of 1984, windows lit by the hour : St. Gertrude's : The Great Choral Synagogue
    Nov 24–25 : A phone can hold it : Weathering in world space
    Nov 26–30 : ARCHITECTURE.md : The trailer pipeline : Eleven films
    Dec 1–2 : The symphony "Kashtan" in D major
```

---

## Day one: a tree, a house, a lane

The first commit, `71c58fc` ("Kashtan: a Three.js meditation on a chestnut tree"), already played. You could walk the
gravel road to the tree, switch between the four seasons and four times of day, climb the tree perch by perch, lie under
it, sit at the third-floor window, kick the trunk, gather chestnuts in autumn and roast them over a fire, all to
generative music. Its captions set the tone the game still has: *"A chestnut — cool, glossy, the colour of a violin."*

Eighteen more commits followed that day. Brick workshops with tin roofs replaced a row of placeholder poplars, the
gardens got apple, pear and plum trees, the horizon filled with five-storey blocks, and the neighbourhood cat showed up
(`53abe1b`). Then came my room behind the window, with a book on the Post machine; a jointed Soviet desk lamp you can
switch on; weather (fair, cloudy, rain); icicles; and a window that opens.

Most of the rest of day one was spent arguing over measurements:

- *Left brick row mirrors the right one (x -34…-18.6); garages, lane and poles move left with it; gardens widen*
- *Lane 4.2 m wide with 2 m grass verges each side; gardens 3 m narrower*
- *Restore the lilac bushes in front of the building (the lane-clearance rule had removed them all)*

That is how the yard took shape: as a set of dimensions, adjusted until the place looked right.

| 9 November, the first day | 2 December |
|---|---|
| ![The yard on the first day, from above the gardens](images/02-day1-yard.jpg) | ![The yard today, from the same camera](images/03-today-yard.jpg) |

*The same camera, the same May morning, the first day and the twenty-fourth. On the left, a placeholder poplar still
stands in for the workshops. On the right, the cat is out on a garage roof.*

> **Under the hood: one file, no assets, one seed**
>
> The whole game is `index.html`. There is no build step. Three.js 0.160 comes from unpkg through an import map. All of
> it is made in code at load time: geometry is built vertex by vertex, every texture is painted on a 2D canvas, and every
> sound is synthesised with the Web Audio API. The one binary file is `models/bather.glb`, a porcelain figurine added on
> day eight.
>
> The world is **deterministic**. One random stream, `rng()`, seeded with **1984**, is drawn in source order while the
> world is built. That means adding a single random draw anywhere moves every house, flower and cloud built after it. So
> the project follows a rule: new building code gets its own generator (`mkRng(seed)`, of which there are now over a
> hundred), and code whose number of draws has to change saves the seed and restores or fast-forwards it afterwards. When
> the chestnut's blossom was remodelled, its commit noted: *"The old candle texture is still drawn (unused) so the
> world's random sequence does not shift."* That discipline pays off later in this article.

```mermaid
%%{init: {"themeVariables": {"xyChart": {"plotColorPalette": "#8a4a22"}}}}%%
xychart-beta
    title "index.html: lines at the end of each day with commits (9 Nov – 2 Dec)"
    x-axis ["9", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "22", "24", "25", "26", "27", "28", "29", "30", "1", "2"]
    y-axis "lines" 0 --> 12000
    line [1779, 2204, 2700, 3778, 5231, 6759, 7120, 6962, 7754, 8498, 9713, 10630, 10806, 10828, 10998, 11029, 11458, 11497, 11687, 11687, 11695, 11695]
```

The steepest stretch, 12–14 November, is the botany. The one dip, on 16 November, is 172 lines of code that sculpted the
porcelain figurine, retired when a modelled glTF took its place. After 26 November the game barely grows, because the
work moved into `trailer/`.

---

## Making it a real place (10–11 November)

On day two the brief's "maybe 300 meters" was checked against a real map. Commit `53c3c8d` scaled the yard to it: about
110 m from the house to Stabu iela, with the street-front houses along Stabu and the gateway through them, the only way
in. An old two-storey dark-red wooden house went up on Stabu right behind the gardens.

The same day the game learned Russian and Latvian. Every caption and button label is written in English in the code and
looked up in a table, `I18N`, that maps each English string to its Russian and Latvian. (A day later the title screen
learned to show the game's name in the chosen language, the other two above it.) Then came the dedication, in all three
languages: *for
Ivars, Normunds, Zhanis, Laila and Ivonne*, the friends of the yard. In winter you can build a snowman, and as the year
turns to spring it leans, loses its nose and melts into the grass. The garage and workshop roofs became climbable. By
evening it played on an iPad, with a touch stick, a jump button, climb buttons and safe areas.

![The lane in May, from the gateway towards the tree](images/04-the-lane.jpg)
*The lane: garages on the left, the old ladies' gardens on the right, the chestnut at the end.*

On 11 November the campfire was rebuilt with shader flames, a coal bed, a teepee of charred logs, smoke, embers that die
down, and bursts of sparks. The conkers became real ones, with mahogany grain, a pale scar and a flat side. They now fall
in spiky husks that split open on the ground.

| | |
|---|---|
| ![Roasting chestnuts at dusk](images/05-roasting-chestnuts.jpg) | ![Conkers and split husks under the tree](images/06-conkers.jpg) |

*Roasting chestnuts at dusk, and conkers fallen from their husks among the leaves.*

---

## "After the photographs" (12–14 November)

Seventy-two commits went in over these three days. Many of them end the same way: *after the photographs*. Each plant was
modelled from reference pictures, one at a time.

The **chestnut's candles** (`8285931`) are dense conical panicles of 80 flowers in a golden-angle spiral on a green
stalk, tipped with a knot of unopened buds. Each flower has four frilled, cupped white petals. The upper two carry the
nectar blotch, yellow when the flower is fresh and pink-red later. A spray of long curving stamens with orange anthers
comes out of each. The **leaves** (`6611a4e`) are palmately compound: a stalk ending in seven (sometimes five) leaflets
fanned more than halfway round, each widest two-thirds of the way out, doubly toothed, folded a little along the midrib,
in four variants. There are also twice as many of them as before. The leaves that fall in autumn are the tree's own:
each takes the shape, size and hang of the leaf it was. In rain the leaves darken, turn glossy and bead with water. After
the rain they dry, faster than the ground does.

Because of the seed discipline, the tree's 2,270 candles stand in exactly the same places on 12 November as they do
today. So the same candles can be filmed from the same spot, a few metres away, before and after:

| 12 November | Today |
|---|---|
| ![Chestnut candles on 12 November](images/07-candles-nov12.jpg) | ![The same candles today](images/08-candles-today.jpg) |

*The same cluster of candles, from the same camera, before and after they were remodelled from photographs.*

The gardens got the same treatment. The bushes became lilac (broad heart-shaped leaves with a shallow notch at the
stalk), hazel, elder, mock orange (the gardens' "jasmine"), red currant and gooseberry. The apple, pear and plum trees got
real leaves and modelled blossom, and their petals drift down. Every flower is built petal by petal: tulips,
daffodils, peonies, dahlias, pansies in fourteen patterns, marigolds, and **gladioli in every colour, for the first of
September**, the first day of the school year, when children brought flowers to their teachers. In the heating season
smoke rises from the chimneys, since in 1984 the houses were still heated with wood from October to the end of March.

![Gladioli and cabbages in the gardens in late summer](images/09-gladioli.jpg)
*Gladioli grown for the first of September, with a cabbage in the next bed.*

| | |
|---|---|
| ![October: the tree gone gold, leaves falling](images/10-autumn.jpg) | ![Rain on the lane, puddles in the ruts](images/11-rain.jpg) |

*October under the tree, and rain on the lane. Puddles grow and fill as the ground gets wetter, and the leaves turn
glossy.*

> **Under the hood: the year is one number**
>
> `S` is a float in [0, 4): 0 is mid-December, and each whole unit is a season. Nothing in the game checks a date.
> Instead `SP(S)` turns `S` into a profile of smooth weights between 0 and 1 — `snow`, `leaf`, `blossom`, `husk`,
> `litter`, `fireflies`, `lilac` and so on — each a trapezoid. A plant with a calendar of its own (one bush's
> leafing, one flower's season) builds its own trapezoid the same way. When `S` moves, `updateSeasonal` asks every
> system to rescale and recolour its instances. Nothing is created or destroyed as the year turns: a flower that isn't
> out is simply scaled to zero.
>
> The day is `TOD`, the time on a Rīga clock in 1984. That was Moscow time, with summer time from 1 April to 30
> September. `rigaSun` gives the true direction of the sun at 56.95° N for that date and hour, so dusk falls at a
> different hour in December than in June.

```mermaid
flowchart TD
    IN["keys, buttons, the Drift button"] --> S["S — the year"] & TOD["TOD — the day"] & WX["weather"]
    S --> SP["SP(S): named seasonal weights"]
    S & TOD --> SUN["rigaSun: the sun and moon over Rīga, 1984"]
    WX --> W["cloud, rain, wet ground, wet leaves (eased)"]
    SP --> US["updateSeasonal (only when S moves)"] --> INST["instance scales and colours: leaves, blossom, bushes, flowers"]
    SP & SUN & W --> UE["updateEnv (every frame)"]
    UE --> LIGHTS["sun, sky, fog, lamps"]
    UE --> UNI["shared shader uniforms"] --> MATS["every material that listens"]
```

> **Under the hood: near and far**
>
> Candles within 8 m of the eye (at most 180 of them) are modelled petal by petal. Farther off, each flower is a single
> card painted as the whole flower, in the same place. The same idea runs through the game. A shader hook, `lodify`,
> draws an instance only on one side of a distance from the eye, so one list of instances can feed a detailed near mesh
> and a cheap far one. Some fixes were subtler. The rowan's leaves vanished at a distance because the mipmaps averaged
> their alpha below the cut-off. The fix was to make each leaf thin leaflets with gaps between them, so the average
> stays solid. Its berries glinted at night, so their gloss now dulls the smaller they are on screen.

---

## My room (12 November onwards)

Behind the third-floor window is the room, and it filled up with things the author owned or remembered:

- an **Elektronika B3-34** programmable calculator, modelled key by key, whose green vacuum-fluorescent display switches
  on when you click it;
- the **Post machine book**, V. A. Uspensky's *Машина Поста* (Nauka, 1979), which opens a working
  [Post machine](https://rioffe.github.io/post-machine/) in a new tab;
- a hexagonal *Konstruktor 2M* pencil, a cast-iron MS-140 radiator under the window, and an Easter cactus on the sill
  that lives through its year, its flowers opening as stars;
- a porcelain **Young Bather** figurine. It was first sculpted in code as a signed distance field, meshed and painted in
  the shader, and later replaced by a modelled glTF, the game's only binary file;
- a 1984 Ferrari 126 C4 **built from Salvo bricks**, studs, slopes and all. Click it twice and it races off down
  [Riga Downhill](https://rioffe.github.io/riga-downhill/);
- a **Zenit-3M** camera on the bookshelf, among books whose titles stay sharp at any distance (they're drawn from a
  signed-distance-field atlas).

![My room: bookcase, desk, the window onto the tree, the map over the sofa](images/12-my-room.jpg)
*The room from the door. Over the sofa hangs the political map of the world.*

![The desk: the notebook, the Salvo Ferrari, the bather, the B3-34](images/13-the-desk.jpg)
*At the desk: the Post machine exercises in the notebook, the Salvo Ferrari, the bather and the calculator.*

The **map** (`2eed6a4`) is drawn from [Natural Earth](https://www.naturalearthdata.com/)'s public-domain countries as they
stood in 1984, packed into the page by `tools/worldmap.py`. It uses Miller's projection and is cut through the Bering
Strait the way Soviet maps were, so the Soviet Union is one pink mass from the Baltic to Chukotka. Yugoslavia and
Czechoslovakia are whole, there are two Germanies, and the oceans and big countries are labelled in Russian.

![The political map of the world, 1984](images/14-world-map-1984.jpg)
*ПОЛИТИЧЕСКАЯ КАРТА МИРА: the world in 1984, drawn into a 4096×2400 texture.*

**Dad's chess set** sits in the middle of the sofa: Latvian pieces from the fifties on a folding Soviet board, boxwood
glowing honey-amber under its lacquer, the black pieces truly black and glassy. The lacquer mirrors the pieces, which
takes a second render of the pieces into a small target. Sit beside it and tap the board three times, and it
plays the sixth game of Fischer and Spassky, Reykjavík 1972, every one of its 81 half-moves. Each piece is lifted just
high enough to clear its neighbours and set down with a click of lacquer on lacquer. Captured pieces line up on the
cushion at the taker's end. The game ends with a caption: *"Spassky resigned, and stood up with the audience to applaud
Fischer."*

![Dad's chess set on the sofa](images/15-dads-chess-set.jpg)
*Dad's chess set in the middle of the sofa: Latvian pieces from the fifties on a folding Soviet board.*

The window is where the game began, and the view from it changed as much as anything:

| The view from my window, 9 November | 2 December |
|---|---|
| ![The view from the window on the first day](images/16-window-day1.jpg) | ![The view from the window today, casements open](images/17-window-today.jpg) |

*The same camera at the window, a May morning. On day one the tree was small enough to see past. Today its crown fills
the window, as the brief remembers it: taller than the building itself.*

---

## The cat

The cat arrived on the first day and was rebuilt more often than anything else in the game. It's black, with white paws
and a white breast, and it turns up out of nowhere: on the garage roofs, in the gardens (sometimes with a mouse or a
bird), or dozing on a limb of the chestnut.

```mermaid
flowchart LR
    A["9 Nov<br/>the first cat"] --> B["11 Nov<br/>jointed legs, white socks,<br/>slit pupils, 12-segment tail"]
    B --> C["12 Nov<br/>one smooth lofted body,<br/>skinned so it bends"]
    C --> D["13 Nov<br/>after a walking-cat film:<br/>planted feet, IK legs"]
    D --> E["13 Nov<br/>finds its own way over roofs<br/>and up the chestnut"]
    E --> F["28 Nov<br/>walks on the snow;<br/>a sparrow in its mouth"]
    F --> G["29 Nov<br/>fur as 20 shells;<br/>body traced from the film"]
```

The turning point was a short film of a real cat walking. On 13 November the cat was remade after it: a deep, compact
body, a big round head carried low, a thick upright tail, and a walk with planted feet and inverse-kinematics legs. That
meant sliding shoulder blades, pantograph hind legs, and a flick of the wrist in the swing. On 29 November the film was
traced side-on and the cat's outline laid over it, outline on outline. Its legs grew by a fifth.

| 11 November | Today |
|---|---|
| ![The cat on 11 November](images/18-cat-nov11.jpg) | ![The cat today](images/19-cat-today.jpg) |

*The same debug switch (`catpose=walk`) and the same camera, three weeks apart.*

The cat finds its way by itself. It follows the surface it walks on, up a roof to the ridge and down the far side, across
the steps between garage roofs, under the eaves. It leaps down where a roof ends and springs up onto one after a look,
but nothing over 3 m. Then it sits below, and a caption says so. To climb the chestnut it feels its way along the wood
itself, casting rays against the trunk, the roots and the limbs. The big limbs rise at 45–55°, so it climbs one to its
fork and lies *on top of* a branch, not sunk into it.

![The cat on a limb of the chestnut, the gardens below](images/20-cat-in-the-chestnut.jpg)
*Dozing on a limb of the chestnut in July. Tap the season's name three times and the cat comes to you, even up the
tree.*

> **Under the hood: fur as shells**
>
> The fur is the classic shell technique done carefully. Each skin is drawn again as one instanced mesh of twenty layers
> (eight on phones), each pushed out a little further along the surface and combed: back towards the tail on the body,
> down the legs, to the tip on the tail. A fragment survives only where a hair seeded on the skin reaches that high.
> Because the seeds sit on the unmoving skin, not in world space, the hairs stay put as the cat walks, sits and
> breathes, and its outline goes soft. The fur is shorter on the head, clear of the eyes, bare at the nose, and gone
> where a white sock overlaps a black leg. The shells cast no shadows and disappear beyond 14 m.

---

## The Orlyonok, and out through the gateway (14–15 November)

The Orlyonok ("eaglet") was a Soviet bicycle for teenagers. This one is *"the bicycle my parents finally bought me when
I was twelve,"* and it leans against the wall to the right of the entrance. Seven commits in one evening refined
it after a photograph: the chain inside the rear stays, the front reflector on its bracket, chrome nuts on the hubs, a
valve on each wheel, the tyres' dense chevron ribs, and hands on the grips with thumbs.

![The Orlyonok against the wall by the entrance](images/21-orlyonok.jpg)
*The Orlyonok against the wall by the entrance.*

Click it and you ride. The next day (`f5abcc2`) the ride went *out of the gateway and round our blocks*: Stabu iela both
ways, the four cross streets north of it, and the streets beyond. Until then the town had been a backdrop. Now you could
ride into it, and it needed building.

![Riding the Orlyonok through town at sunset](images/22-orlyonok-in-town.jpg)
*Riding the Orlyonok through town at sunset.*

> **Under the hood: collision without a physics engine**
>
> There are no collision meshes. `surf(x, z)` is a function that returns the height of the highest thing you can stand
> on at that point: a garage roof, a workshop roof, a shed, the synagogue's steps. Moves are tried one axis at a time and
> refused if the surface ahead is more than 0.45 m above your feet. Push into something under 2.95 m for 0.45 s, or
> press Space, and you clamber onto it. Gravity is 17 m/s². Regions keep you in bounds: the home block can only be
> entered through the gateway, and the streets never let you into the middle of a block. The bike and the cat walk the
> same world. The bike has its own steering, lean and braking, and the cat's version of `surf` adds the soil of the
> garden beds and the snow lying on a roof.
>
> The bike's reflectors are retroreflective. Their material wraps three.js's direct-lighting function so that every
> light, the street lamps included, sends some light straight back. A reflector blazes in its colour only when the light
> is right behind your eye.

---

## Five blocks of Art Nouveau (17–22 November)

Until 17 November the town round the yard was simple coloured boxes with arched ground floors. Then commit `e4a39ca`
rebuilt it as *"Riga's Art Nouveau, unmended since the war: a generator of street fronts."*

| Stabu iela, 17 November, before the generator | Today |
|---|---|
| ![Stabu iela before the Art Nouveau generator](images/23-stabu-nov17.jpg) | ![Stabu iela today](images/24-stabu-today.jpg) |

*Standing in Stabu iela outside the gateway, looking east. The street is now 15 m from house to house, with pavements,
kerbs and lamps hung on wires across it.*

The generator started with fifteen facade designs in four families. The **eclectic** has masks of women with flowing
hair, lions with rings, garlands, and bell-shaped gables with oval windows. The **perpendicular** has pilasters running up
through the eaves and Jugendstil windows. The **National Romantic** has rough stone ground floors, small-paned windows,
stepped gables and Auseklis stars. The **geometric** has squares, circles and tiled friezes. All of them are drawn once
into a single 4096×2048 texture sheet, and every house is assembled from it with its own width, rhythm and colour. Houses
get bay windows on consoles under hip roofs or copper domes, balconies with whiplash-iron railings, round-arched
entrances, and shops with their names in Latvian and Russian. Corner towers with domes, helmets, spires, onions and
lanterns stand on the block corners. Everything is faded: soot under the cornices, rust run down from the sills, plaster
fallen away to the brick. Red-brick and yellow-brick houses followed the next day.

The commit closes with a line that shows the seed rule at work: *"The rest of the world draws exactly as before (the town
takes the same random draws in the same order)."*

![A corner house with its tower](images/25-corner-tower.jpg)
*A corner tower that belongs to its house, five blocks of streets in every direction.*

On 19 November the light came right. The sun now rises and sets where and when it did over Rīga in 1984, on the clocks
of the day. And **the windows light by the hour**: none by day; more and more at dusk as people come home; never more than
four in five; fewer by bedtime; a few all night (a stairwell, someone up); and some again on dark winter mornings before
work. A secret came the same day: tap the six-storey house across Stabu three times and you climb its stairs and come out
by the attic hatch onto its roof, with all of Rīga round you and the chestnut over the rooftops.

![Dusk from the roof of the tall house across Stabu](images/26-windows-lit-by-the-hour.jpg)
*From the roof of the tall house at dusk: windows lighting one at a time, the chestnut in flower in its yard.*

> **Under the hood: light without lights**
>
> The town has hundreds of street lamps and thousands of windows, far too many for real lights. So none of them is one.
>
> - **Street lamps** are computed in the fragment shader. `lampLit(mat)` adds a loop: from the fragment's world
>   position it finds the nearest lamps on three regular lattices and adds every lamp within 32 m as a direct light.
>   Which lamps are dead (one in 29) and which flicker (one in 31) comes from a hash computed identically in GLSL and in
>   JavaScript, which draws the glowing lamp heads. Change one and you must change the other.
> - **Windows** each get a rank between 0 and 1, stored in the alpha channel of their emissive texture. A single uniform
>   holds the share of windows lit at this hour: an estimate of who is home and awake, times how dark it is. A window
>   lights once the share passes its rank. Far away, where mipmaps blur windows together, it fades to the average.
>
> Most of the look comes from small GLSL patches injected into three.js's standard materials through `onBeforeCompile`,
> written as decorators that take a material and return it:
>
> ```js
> wetRoof(snowify(new THREE.MeshStandardMaterial({ … })))
> ```
>
> `snowify` whitens faces that point up. `wetRoof` adds wet darkening, gloss, raindrop rings and puddles on flat roofs.
> `roofWear` lays out tin sheets, seams, rust and grime in world space, so no two roofs match. Others include `leafGlow`,
> `leafWet`, `winLit` and `lampLit`. The sun has two shadow maps: a sharp 2048² one over the 96 m round you, which moves
> only in whole texels so shadows don't shimmer as you walk, and a 4096² one over 520 m that is redrawn only when the sun
> moves. They're blended by patching three.js's own lighting shader chunk, which is why three.js is pinned to 0.160.

![St. Gertrude's and the town at night from above](images/28-lamps-from-above.jpg)
*Rising over St. Gertrude's at night. None of these lights is a light.*

**St. Gertrude's Old Church** stands at the end of the cobbled street behind ours, among lindens that bloom at the turn of
June and July. It was rebuilt "after the photographs, stage by stage" on 20 November: an octagonal tower over its clocks,
a ribbed spire narrowing to a crowned finial, and clocks with a weathered slate dial and gilt hands. **The Great Choral
Synagogue** stands three blocks south of the tall house across Stabu. Over two days it was refined after its details,
then a model, then a measured drawing of its wrought-iron railing: gables, round dormers, portals, stained glass, a
rock-faced wall with slim posts and a frieze of scrolls. As you come within about 30 m, the game's music gives way to a
violin playing *Oyfn Pripetshik*, at full strength within 6 m. The synagogue burned on 4 July 1941.

| | |
|---|---|
| ![St. Gertrude's at dawn at the end of its street](images/27-st-gertrudes.jpg) | ![The Great Choral Synagogue behind its railing](images/29-great-choral-synagogue.jpg) |

*St. Gertrude's on a winter morning, and the Great Choral Synagogue in June.*

---

## Hardening (17–28 November)

A game made by adding detail every day accumulates two kinds of problems: the hardware's and the depth buffer's.

**A phone couldn't hold it.** On an iPhone the page crashed while loading ("A problem repeatedly occurred"). It was out of
memory, since a phone allows a page far less than a tablet does. Measured, the town held every picture it had drawn twice, once as a canvas and once on the GPU, which came to
291 MB. It also kept the raw arrays for its geometry after the geometry was built, about 150 MB more. The fix (`0795c05`)
uploads each texture to the GPU just before the first frame and then shrinks its canvas to 1×1 (291 MB became 1 MB). It
empties geometry source arrays once they're used, and reloads the page if iOS takes the WebGL context away in the
background. The phone also gets half-size versions of the four biggest textures. These rules are now load-bearing:
textures are painted once, at load, and never again.

**Things flickered.** Z-fighting runs through the whole history, from "stop buildings overlapping at block corners" on
day one to "stop my window flickering against the facade from afar" on 1 December. The worst case was the ground. The
town lies in thin layers: ground at 0, roads 1.2 cm above it, the church's paving at 2 cm, puddles and zebra crossings at
2 cm, pavements at 14 cm. With the near plane at 0.1 m, the depth buffer can tell 1.5 mm apart at 50 m, 6 mm at 100 m,
and 2.4 cm at 200 m. A centimetre isn't enough far off or from above. The fix (`cc81a46`) had two rules. First, no layer
lies under another it doesn't have to, so the pavement stops where the kerb's top begins. Second, a layer over another is
pulled towards the eye by a *fixed* number of depth-buffer steps, which is the same few steps at any distance, rather
than by its slope.

![St. Gertrude's square from straight above](images/30-ground-layers-from-above.jpg)
*From straight above, the hardest view for layered ground: roads, the church's ring and paving, pavements, kerbs and
zebra crossings, none of them flickering.*

---

## The game becomes a film studio (26 November – 2 December)

On 26 November the README was rewritten for players and `ARCHITECTURE.md` was written for whoever comes next. Then came
commit `84bcbbb`: *A trailer made from the game itself, any size and length.*

The trailer pipeline never edits the game. It copies `index.html` and inserts one line before the frame loop starts.
In essence:

```js
window.__T = new Proxy({}, { get: (_, k) => eval(k), set: (_, k, v) => eval(k + ' = v') });
```

Because the game is a single ES module, a direct `eval` inside it can read and assign the module's own variables. From
outside, `__T.S = 1.65` sets the game's season and `__T.cat` is the game's cat. Each shot is a `setup()` that puts the
world in the state it wants and a `cam(u)` that gives the camera for `u` from 0 to 1. Because a shot knows only `u`, the
planner can stretch or squeeze it to fit any length. A 15-second cut gets five shots, the standard cut sixteen, and the
104-second extended cut all twenty-five.

```mermaid
flowchart LR
  subgraph driver["make_trailer.py"]
    P["plan the cut<br/>(shots, lengths, captions)"] --> J[("plan.json")]
    B["copy the game<br/>+ one hook line"] --> S[("work/site/")]
  end
  S --> H["local http server"]
  J & H --> R["render.mjs<br/>headless Chrome on a virtual clock"]
  J & H --> U["audio.mjs<br/>the game's own music, live"]
  J & H --> C["cards.mjs<br/>captions in the game's type"]
  R -->|"one JPEG per frame"| F["ffmpeg<br/>scale down"] --> CL[("clips")]
  U --> WAV[("audio.wav")]
  C --> PNG[("cards")]
  CL & WAV & PNG --> A["ffmpeg<br/>assemble"] --> O[("the film")]
```

- **A virtual clock.** `render.mjs` replaces `performance.now` and `requestAnimationFrame` inside the page, so every
  frame is exactly 1/fps after the last however long it takes to draw. Frames are drawn on the Mac's GPU through Metal,
  up to twice the output size, and scaled down by ffmpeg.
- **Chrome's hidden limit.** A WebGL buffer may be up to 16,384 px on a side, but Chrome grants at most 7680×4320 worth
  of pixels and silently hands back a smaller buffer if you ask for more. The first 5160×2160 masters, supersampled 2×,
  came out showing only the lower-left of every frame. The driver now caps supersampling (5160×2160 is drawn at 1.72×),
  and the renderer refuses to start if the buffer is smaller than the canvas. Frames over 4096×2304, the practical
  H.264 limit, are encoded as 10-bit HEVC.
- **A camera must stand where a person could.** The synagogue's first camera stood inside a house across the street. In
  16:9 the wall was a sliver at the edge of the frame; the wider 2.39:1 frame showed it plainly.

Once the pipeline existed, the films kept coming. *The holiday promo* (51 s) slaloms a bike between snowmen to Jingle
Bells. *A Life of a Cat* (65 s) is a year of the cat to an original waltz. *Five Blocks Out* (90 s) is the town's houses
through one day. There's a film each for *St. Gertrude's* (107 s) and *The Great Choral Synagogue* (98 s). *The Old
Ladies' Gardens* (95 s) goes flower by flower from the last snow to the first. Then come *Our Chestnut* (110 s), *The
Rowan*, *A Year on the Orlyonok* (100 s), *My Room* (111 s), and *The Four Seasons* (120 s), set to Vivaldi's own from
the Mutopia Project's editions. The trailer uses the game's own generative music. The other films got original scores,
written in JavaScript for the Web Audio API and, as an option, rendered through FluidSynth with the MuseScore General
SoundFont. All of them are built in three sizes, including a 2.39:1 master at 5160×2160.

![Sixteen frames from the films](images/32-the-films.jpg)
*Frames from the films: the lane, the cat in spring, the bike under the tree, an eclectic facade, St. Gertrude's in the
snow, the synagogue from above, tulips, the bare chestnut, the rowan in berry, the notebook, snow on the limbs, a dusk
street, the spire, apples, rowan berries in the snow, the fire.*

### The symphony

On 1 December the films' tunes became a **symphony in D major, "Kashtan"**: six movements, about twenty minutes, with
the chestnut's tune as the main theme. It is scored in JavaScript, one function per movement, and played by FluidSynth.
It has its own film, cut on the music's bar lines from the other films' shots.

Its story rests on one note. The chestnut's motif is F♯–E–D. The synagogue's lament has the same tune with the E lowered
to E♭. The fourth movement, *Lament: The Great Choral Synagogue*, goes up to the fire of 4 July 1941 and ends on a bare
fifth with no major chord. The fifth, *Elegy: The Rowan*, was added on the last day. It's a slow waltz in A minor for the
rowan by the last garage, its red berries in the snow, and its first note is the E given back, though still in minor.
In the finale, *Our Chestnut*, the minor third rises to F♯ and the chestnut's tune is whole again.

```mermaid
flowchart LR
    X["the chestnut<br/>F♯–E–D<br/>(D major)"] -->|"E lowered to E♭"| XF["the synagogue<br/>F♯–G–E♭–D<br/>(D freygish)"]
    XF -->|"the E given back,<br/>still in minor"| XM["the rowan<br/>E–D–C–B–A<br/>(A minor)"]
    XM -->|"F rises to F♯"| X2["the finale<br/>F♯–E–D<br/>(D major)"]
```

---

## What it took

**Pace.** 240 commits in 24 days, about ten a day, with a 30-commit peak on 12 November when the room, the yard's grass
and paths, the snow, the dandelions, the benches, the bulbs and the puddles all went in.

**Commit messages as prose.** The history reads as a description of the place, not a changelog of the code: *"The lying
snow the right way out, and closed: no more seeing under the snow from the roofs or the tree."* *"The logs in the fire
lean on each other instead of melting into each other."* *"The Easter cactus on the sill lives its year."* Each message
says what a player will see, and that made it possible to write this article from `git log`.

**Working with a model.** 207 of the 240 commits carry a `Co-Authored-By: Claude` line. The history shows the shape of
the collaboration. The references came from outside the code: photographs, a film of a walking cat, a measured drawing of
the synagogue's railing, the map of 1984, the game of 1972, the memory of a twelve-year-old's bicycle. The judgement was
by eye, change by change. And most of the code was written in that conversation.

**Looking instead of testing.** There are no automated tests. Each change was checked by looking at it: in the browser,
in headless screenshots of chosen states, and later through the trailer's own `--stills` mode. The debug switches grew
from 8 to 160 to serve that: `?s=1.62&tod=0.36` for a May morning, `catpose=walk` for the cat, `desk=chess` for the
board, `cam=x,y,z,yaw,pitch` to lock the camera.

**Writing down the rules.** `ARCHITECTURE.md` ends with a list called *Things to keep true*. Every item there was paid
for somewhere in this history:

- Keep the world's random stream.
- Apply base material hooks before chained ones, and put every value baked into a shader in its cache key.
- Keep three.js pinned to 0.160.
- Change the dead and flickering lamps in both places.
- Paint textures once, at load.
- Release what you build, and remember the phone.
- Keep the ground's layers in their order.

![The chestnut through the year, from the same place over the gardens](images/31-four-seasons.jpg)
*The Four Seasons: the chestnut from the same spot over the old ladies' gardens in spring, summer, autumn and winter.*

The brief asked for a meditation on a tree, gorgeous and fun. Twenty-four days later the tree has a yard, a town, a
cat, a bicycle, a room full of treasures, a dozen films and a symphony. You can still do what the first commit let you
do: walk down the lane, stand under the chestnut, and watch the year go round.

![The lane on a snowy night, the windows lit](images/33-snowy-night.jpg)
*The lane on a winter night, the windows lit by the hour.*

---

### How the pictures were made

Every image is a frame from the game at 1920×1080, drawn at 3840×2160 and scaled down. Pictures of the game as it is now
come from the trailer pipeline's `--stills` mode, run for each film. The before-and-after pairs come from older commits:
each commit's `index.html` was taken with `git show`, given the same kind of one-line hook the trailer uses (plus a
wrapper that pins the camera just before each render), and screenshotted in headless Chrome from the same camera as
today's version. The candle comparison works only because the world's random stream was kept: the same 2,270 candles
stand in the same places on 12 November as they do now. The scripts that make every picture here are in
[`tools/`](tools/README.md).

*Kashtan is MIT-licensed. Three.js (MIT) and the Google Fonts the page loads (SIL OFL) keep their own licences. The map
is drawn from Natural Earth's public-domain data. The Four Seasons film uses Vivaldi from the Mutopia Project's editions
(CC BY-SA 3.0).*
