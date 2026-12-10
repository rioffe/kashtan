# КАРНАВАЛЪ / THE YARD CARNIVAL
**A Kashtan holiday short — 1:45**

*Format: 1920×1080, 60 fps. Music: a waltz in 3/4, accordion and glockenspiel, ~150 bpm — one bar every 1.6 s, so every cut lands on a bar line, as in the other films.*

---

**0:00 – 0:12 · COLD OPEN — "The yard goes quiet"**
Winter dusk, snow falling through the streetlight's cone. The yard of 78 Stabu iela is empty, garages black against the snow. From the third-floor window, a light comes on. A cat's silhouette crosses the sill.
*SFX: wind, one bell.*
Title card, hand-lettered, fades in over the snow: **"The yard is having a carnival."**

**0:12 – 0:30 · THE SNOWMEN RISE**
Out in the yard, snowmen assemble themselves from the drifts — one by the house, one at the gateway, four down the gravel lane. They don't just stand: they *dance*. Round and round in a waltz, carrot noses tilting, stick arms linked. A line of them waltzes out of the gate and down the lane toward Stabu, the lane lighting up lamp by lamp ahead of them like a parade route.
*Cut on every bar. Music: accordion enters.*

**0:30 – 0:48 · THE CATS**
On the garage roofs: the neighborhood cat — black, white paws, white breast — looks down at the waltz. Then it jumps. Roof to roof to roof, a chain of cats leaping in slow motion as the music swells, white paws trailing snow. One cat lands on a snowman's head; the snowman bows; the cat springs off. The chestnut tree's lowest limb is full of cats, tails keeping time.
*The jumping is the chorus — every leap lands on a beat.*

**0:48 – 1:15 · THE TREE IS DRESSED**
The camera rises to the chestnut, bare and dark — then lights begin to climb its branches from the trunk upward, strand after strand, warm gold, until the whole crown glows against the snow sky. Ribbons appear between the boughs; a star of tinsel goes up on the highest branch. The cats scatter through the branches like sparks. Under the tree the snowmen form a ring and waltz faster.
*This is the film's one long take — the tree lighting is the climax, unhurried.*

**1:15 – 1:32 · THE RIDE**
The Orlyonok comes out of the dark by the entrance, bell ringing. The rider weaves the dancing snowmen — passed one on every bar — circles the lit chestnut once, and up the lane, the snowmen's waltz falling behind toward Stabu. From straight above: a ribbon of lights and snowmen moving through the black yard.
*Cut quick, on the bar, like the holiday promo's chorus.*

**1:32 – 1:45 · END CARD**
Dusk, the yard full of snowmen, the tree glowing, windows of the houses lit one by one. Snow falling. The camera settles under the chestnut, looking up through the lights.
Card fades in, two lines:

> **Happy Holidays.**
> **kashtan — play it: rioffe.github.io/kashtan**

Last chord rings under the snow. Black.

---

## Notes on the build

- **Timing** is counted in bars of a 3/4 waltz (1.6 s per bar), matching how `make_holiday.py`/`holiday-shots.js` cut on bar lines — so this would slot into the existing machinery (shots in JS, music in `.mjs`, edit table in Python) if it is ever rendered for real.
- **All three set pieces** get their own act: snowmen dancing (0:12), cats jumping (0:30), tree decorated (0:48), with the Orlyonok ride as the button, since it's the game's own holiday ritual.
- The title card plays early and the end card is short, leaving ~90 s of pure carnival.