# ZigaPlay

A pocket console for the browser. It folds open: the game plays on the screen in the lid, a black hinge runs across the middle, and the base has a small second screen between the buttons. You choose a game from the shelf and play it with the console's D-pad (or control stick), A, B, SELECT and START. The console was built for iPhone first, and it also works on desktop.

| Cartridge | What it is | Controls |
|---|---|---|
| **Lynties** | A creature RPG in 3D: explore the Long Road, beat eight Wardens, keep up with your rival Remy, and bond with 166 Lynties, starting with Embrit, Shellby or Budrake. | D-pad move · A talk/confirm · B back · START menu · SELECT map |
| **Chip City** | A casino with blackjack, roulette, slots, video poker, hi-lo, Rocket (cash out before it blows up) and The Track (horse racing), plus Downtown: buildings to buy that earn chips while you're away. It uses play chips only. | D-pad choose · A press · START deal/spin · B back |
| **Gearfist** | A robot beat 'em up: four stages, four bosses, and four robots to buy. Every blow slides you in to meet the robot in front, and a launch can be chased into the air. | Stick: move, ▲ jump, ▼ guard · A light · B heavy · SELECT burst · START pause |
| **Strike at Night** | A 16-bit style RPG. Lift was a tech worker in 2026 until a car hit him; he wakes up as a farm boy in Larkfield, is framed for his new parents' murder, and lives as a bandit with a price on his head. Beat strong foes to take their power as new forms. Prologue and two chapters. | D-pad move · A talk/confirm · B back · START menu · SELECT change form |
| **Drone Strike** | A strategy game about leading a small country's drone unit against an invasion. Choose which drones fly in each three-wave strike, research new ones, and outthink five enemy generals who adapt to your tactics. | D-pad choose · ◀ ▶ amounts · A confirm · B back |
| **Pitchfork Rising** | Lead a peasant revolt in twelve real-time battles, from the village tithe barn to the king's palace. Between battles you arm your folk, buy traps and pick a scheme; in battle you place your squads and traps, then fight on the field as Wat, their leader. Played sideways. | Stick move · A strike · B roll · SELECT orders · START pause |
| **Spellsteel** | An active-time RPG: win back five stolen Embers, dress up from more than 200 pieces and forge ten kinds of weapon part by part. Played sideways. | A choose · B back (hold to run) · START menu · SELECT pose |
| **Drift Critters** | A kart racer: eight critters, six tracks, two cups and three speeds. Drift round the bends for a kick of speed and crack open crates for tricks. The second screen shows the track map and your place. | Stick or ◀ ▶ steer · A use your trick · B hop, hold to drift · ▼ brake · START pause |
| **Pipsqueak** | A side-scroller: a small chick runs, jumps, stomps foes and bumps blocks across four lands to catch the balloon home. The second screen shows the stretch of level around you and your score. | ◀ ▶ run · A jump, hold for higher · B dash, or spit embers · START pause |
| **Fourfall** | A falling-block puzzle: slide and turn the pieces and fill rows to clear them. Marathon, or a sprint to 40 lines. The second screen shows the held piece, the next three and your score. | ◀ ▶ slide · ▲ drop · ▼ faster · A and B turn · SELECT hold · START pause |
| **Bouncy Bank** | An idle money game: coins bounce around a steel bowl and every hit on a striped pad pays out. Add pads, add coins, merge two alike coins into one worth three times as much, and reach each stage's goal. Fill every pad spot and the bowl grows. A second room hatches eggs into conveyors and droppers that multiply your coins. | ◀ ▶ choose · A or tap buy, hold to keep buying faster · B bump the bowl · SELECT or swipe: egg room · START pause |
| **Multiply Ring** | A sandbox: fill a ring with eleven kinds of gadget, give each a multiplier, and drop balls in. Every ball a gadget catches becomes that many; throw grenades and cluster bombs to multiply whole crowds. | Tap a gadget, tap the ring to place it · drag to move, drag its round handle to turn and resize · pick GRENADE or CLUSTER and tap to throw · DROP BALL (hold for lots) · console: ✚ move · A place, grab or throw · SELECT tool · B drop · C turn · D delete |

## The fold-open console

- **Two screens.** The lid's screen is where the game plays. With no game in, it shows the store: a banner for the game you're on and a row of covers to move through. The second screen, in the base, tells you about that game and what the buttons do.
- **The second screen in a game** shows the game's cover, its buttons and how long it has been on. A game can put its own numbers and a small picture there instead (see `ZIGAPLAY.panel` below); Drift Critters, Pipsqueak and Fourfall do.
- **CONTROLS** (next to START) swaps the second screen between the game's numbers and what the buttons do. On the shelf it opens the controls screen, where each button's keyboard keys can be changed.
- **A and B sit on the left** and the D-pad on the right. The last row of the controls screen swaps the two sides.
- **Sideways.** A wide game (Pitchfork Rising, Spellsteel) still turns the console a quarter turn on an upright phone, with the D-pad on the left, the buttons on the right and no second screen. A phone held sideways gets the same shape.

## Drift Critters, Pipsqueak, Fourfall, Bouncy Bank and Multiply Ring

These five share one small kit: the hookup to the console (buttons, the second screen, saves), a little sound engine and the menus.

- **Drift Critters.** The ground is one big picture of the track drawn row by row as seen from behind the kart, and every kart is a handful of boxes drawn once from sixteen sides. By default the kart drives itself and A uses your trick; *GAS: A BUTTON* on the title screen puts the gas on A and the trick on ▲. Grand Prix is three races for points; the Ember Cup opens once you finish the Sprout Cup in the top three.
- **Pipsqueak.** Four lands (meadow, cave, treetops, keep), each written as pieces of level in `pipsqueak.js`. A berry makes Pip big, a pepper lets him spit embers, 100 coins is an extra try, and the last land ends with a king on a bridge and a bell behind him. Finishing all four opens Spicy mode.
- **Fourfall.** A seven-piece bag, a ghost piece, hold, and a short grace before a piece locks. In the console the well takes the whole lid screen and the next pieces move to the second screen.
- **Bouncy Bank.** The bowl is seven steel walls, with glass rising from the tips of its arms so no coin can ever leave it. Coins bounce off the walls under gravity and off each other. A pad kicks a coin back hard and pays its value: copper $1, and each tier after it is worth three times the one before (silver, gold, jade, ruby, sapphire, amethyst, sunstone, prism, then nova, comet and on without end). New coins ride the belt from the machine at the top left. Nothing has a cap: buy as many coins and pads as you can pay for. When every pad spot is filled, the bowl grows and each wall gains another spot. It grows on screen until it fills it, and every time it grows the coins get a little smaller, so there's more room for them. A merge spins the two coins round each other until they meet in a flash, and the new coin pops out with a shockwave. Each goal reached pays a bonus, and every three stages new coins come out one tier higher; any coins below that tier move up to it, so they can still be merged. Money keeps coming in at half rate while the game is closed. Tapping the bowl bumps it, like B.
  - **The egg room.** Swipe right (or press SELECT, or tap the EGGS tab) to reach it. The ROLL button on the egg machine buys an egg, which rides the conveyor to a heat lamp, wobbles, cracks and hatches. The conveyor keeps rolling while you're in the bowl room, and each hatch there is announced with a banner. Every egg holds a conveyor or a dropper of one of six rarities (common, uncommon, rare, epic, legendary, mythic). Only one conveyor is in use at a time: the equipped one gives its bonus and colours the coin belt. A better conveyor equips itself when it hatches, and the library can equip any you own (tap it, or ◀ ▶). Droppers sit on the coin belt and all of them add up. Each adds to a coin multiplier, the rarer the bigger, and every stage reached multiplies coins by another 1.5. LUCK UP makes the rarer eggs more likely, and the LIBRARY shows everything hatched so far, along with the ones still to find.
  - **Rebirth and gems.** The purple REBIRTH button (or REBIRTH in the START menu) trades the money you hold for gems: the square root of your money over $10,000, so more money, more gems. It starts a fresh run: money, stage, coins and pads reset, while eggs, luck, gems and gem shop upgrades stay. Every gem you hold adds ×0.1 to your money. The gem shop sells lasting upgrades with no cap: Pad Power (+25% per level), Head Start (more starting money), Better Coins (new coins a tier higher), Egg Luck and Cheap Eggs. Gems you spend stop multiplying.
  - **Buying in bulk at the gem shop.** Pick how many levels to buy above the list: ×1, ×10, ×100, MAX (as many as your gems afford) or type any amount in the box. ◀ ▶ switch between them too. Each upgrade shows how many levels you will get and what they cost; if you cannot afford the full amount, it buys as many as you can.
  - **Hold to buy.** Hold down ADD PAD, ADD COIN, MERGE or ROLL (or A) and it keeps buying, faster the longer you hold: from about 3 a second up to 40 a second (20 for pads). Let go to stop.
  - **Saving.** Progress saves every 4 seconds, and whenever you buy something or leave the page.
  - **Only what's on screen runs.** While you are in the egg room the bowl isn't simulated; it keeps paying at the rate it was earning. The egg room's effects stop while you are at the bowl, and the eggs keep rolling. The bowl, the pads and the text are drawn once into reused layers instead of every frame.
  - **Settings.** The gear button next to REBIRTH (or START) opens the settings: sound, rebirth and the gem shop, RESET RUN (money, stage, coins and pads back to the start; eggs, luck, gems and upgrades stay), how to play and the title screen. If something ever goes wrong in a frame, the game carries on, and the settings show the last problem it met.
- **Multiply Ring.** A ring you fill with gadgets, each with its own multiplier (×2, ×3, ×5, ×10 or any number you type, up to ×9999). Balls fall under gravity (or float, with gravity off in the settings) and bounce off the rim forever.
  - **Look.** Flat line drawings on white paper: every gadget is a single one-pixel line in its own colour, with no fills, outlines or shading, and the rim is one pink line. Balls are flat dots in the colour of the last gadget they went through. The toolbar and menus are white and flat to match. Tap a gadget to see its multiplier in the bar.
  - **The ring bursts.** Type a number into RING BURSTS AT in the settings: when the ring holds that many balls, the rim shatters, every ball flies out, and the ring starts again empty. Leave it empty and it never bursts.
  - **Gadgets.** LASER: a ball that crosses the beam multiplies. CRUSHER: two walls slam shut every two seconds; every ball caught between them multiplies and squirts out the open ends. RING: a ball that flies into it multiplies. BUMPER: a ball that bounces off it multiplies and is knocked away fast. SPINNER: a turning bar; every ball it hits multiplies. WALL: a ball that hits it multiplies; at ×1 it is a plain wall to steer balls with. PORTAL: two holes; a ball that falls in one comes out the other, multiplied. SAW: a spinning blade; balls it touches are sliced into copies and flung off. BOOSTER: an arrow pad; balls that run over it multiply and shoot off the way the arrows point. VORTEX: pulls balls in and swallows them, then every 1.4 seconds spits them all out multiplied. ZAPPER: charges for two seconds, then every ball inside it multiplies. A ball can't trigger the same gadget again for a moment, so one pass counts once.
  - **Editing.** Pick a gadget in the toolbar and tap inside the ring to place it. Tap any gadget to select it: drag it to move it, drag its round handle to turn and resize it, pick a new multiplier, or DELETE it. The layout saves on its own.
  - **No limit on the count.** Only the balls a gadget catches multiply and move: the copies burst out from where they were caught, and every other ball carries on where it was. By default (BALL LIMIT: NONE) every copy is a real ball on screen, with no cap at all, so the ball count and the balls on screen match (balls inside a vortex are counted but hidden until it spits them out). With millions of balls the game slows right down and a phone may run out of memory. Balls are drawn straight into a pixel buffer and the physics runs fewer steps when the ring is crowded, so it holds hundreds of thousands of balls on a computer. On a slower phone, set a BALL LIMIT (300 to 10,000) in the settings.
  - **Dropping.** DROP BALL drops one; hold it to keep dropping, faster and faster. AUTO drops a ball every 0.6 seconds. CLEAR empties the ring.
  - **Throwing.** Pick GRENADE or CLUSTER in the toolbar's second row and tap the ring: it is thrown in from the bottom and goes off where you tapped. Every ball in the blast multiplies by the THROW multiplier and is blown outward. A cluster bomb bursts into six small bombs that scatter and each go off. The tool stays picked, so you can keep throwing.
  - **Rim notes.** Every ball plays a short note from a five-note scale when it hits the rim, so a busy ring patters like a music box. RIM NOTES in the settings turns them off.
- They are built from `tools/kit-games/src/`: `python3 tools/kit-games/build.py` writes the five `games/<id>/index.html` files, and `node tools/kit-games/make-cart.js [id ...]` redraws their labels (it needs Playwright; with ids, only those).

## Spellsteel and Gearfist

`games/spellsteel/index.html` and `games/gearfist/index.html` are kept as the finished single files; there is no separate source for them in this repo.

## Lynties in 3D

Lynties draws its world in 3D: a little diorama seen from behind and above, with smooth-lit trees, houses, cliffs, walls and swaying tall grass. You and everyone you meet are small chibi figures, and every house in every town can be entered, with people inside to talk to. A new game opens with a cutscene: Prof. Wren explains Lynties with one of his own beside him, then asks what you look like, your name and your rival's name. The Lynties themselves keep their pixel art, and so do battles, where your trainer steps in to throw each charm.

- `games/lynties/3d/` holds three.js (r183, MIT). The offline edition packs it inside the page.
- The game itself lives in `tools/lynties-3d/lynties-2d.html`: maps, battles, menus, story and saves. That file also plays on its own as the classic pixel-art version.
- `tools/lynties-3d/src/w3d.js` is the 3D world. `tools/lynties-3d/build.py` adds it to the game to make the cartridge: `python3 tools/lynties-3d/build.py tools/lynties-3d/lynties-2d.html games/lynties/index.html`.
- If WebGL or three.js can't load, the cartridge falls back to the pixel-art world.
- Every Warden Hall sits behind a labyrinth with three trainers standing right on the way through, so each one has to be beaten; a beaten trainer steps into the nook beside it.
- Lynties #147 to #166 are the newer ones: six lines (otters, frogs, hedgehogs, penguins, moths and raccoons) and two loners that never evolve (Chestle, found only in caves, and Moonhare).

## Strike at Night

The cartridge with the id `drownedmoon` now holds *Strike at Night*, built on the same engine that used to run *Tides of the Drowned Moon*.

- **The story.** October 2026: Lift walks out of the office at 11:48 PM and steps into a crosswalk. He wakes up in Larkfield as a sixteen-year-old farm boy who is also called Lift, and the hero creator is the face he sees in a basin of water. After one quiet day with his new family, a hooded man kills his parents, says "So you made it", and leaves the knife at his feet. Three months later Lift lives with the Crows, a bandit gang in the Thornwood.
  - *Prologue:* the city street, the day in Larkfield, the night of the knife and the escape.
  - *Chapter 1, Wanted:* the Crows, Jun the thief, the Baron's tax wagon, and Garrick the Hound.
  - *Chapter 2, Greyford:* Moss the woodcutter, the Baron's road, a scent only Hound Form can follow, the tollhouse and Sir Kell.
- **Forms.** When Lift beats a strong enemy he takes its power as a form, which changes his clothes, his special, his Limit ult and which way his stats lean: Drifter (Whirlwind, *Hard Reset*), Hound Form (Hunt, *Pack Run*) and Iron Form (Iron Wall, *Anvil*). Change forms from the Forms menu or with SELECT on the map, never in battle. A form is also a disguise: the Greyford gate guard knows your face.
- **The bounty.** The Wanted Poster in Items shows Lift's face and his bounty, which climbs from 300 to 3,000 coins with a new line for each thing he's wanted for.
- **Battles** are turn-based for up to three: a base attack earns 1 CP for the party, each hero's special costs 2 CP, and tapping a full Limit bar unleashes that hero's ult. Losing offers *Try again* at full health.
- Saves made in the older stories still load and play those stories; they're marked *Old story* in the save list.
- The game is built from `tools/drownedmoon/src/` (art, maps, story and battle, all in code; the new story's files start with `r_`): `python3 tools/drownedmoon/build.py` writes `games/drownedmoon/index.html`. `tools/drownedmoon/make-cart.js` redraws its label from the game's own art.
- Played on its own on a phone, the game shows its own touch buttons.

## Drone Strike

The Dominion of Korgath has invaded the small Republic of Varna. You name and command Varna's drone unit through five fronts, each against a different enemy general.

- **A battle** starts with a briefing (targets, air defense, jamming, enemy drones), then a loadout limited by launch slots and your drone stock. The strike flies in up to three waves. Before each one you choose how many of each drone to send, the order the groups fly in, and what to aim at first. Each group then crosses the map from left to right: decoys draw fire, recon reveals hidden units, and strikers dive onto their targets. A report after each wave waits for you to continue.
- **The first mission is a hands-on tutorial**: short prompts show you what to press as you go.
- **Eleven drones**, from cheap FPVs to the Heavy UCAV, each strong against different targets: troops, armor, artillery, supply lines, buildings, air defense, jammers and ships. Some are one-way; others come home if they survive.
- **Funds** buy drones and research; **prestige** raises your rank, which opens research tiers and foreign aid. Enemy generals adapt when you lean too hard on one drone.
- The game is built from `tools/dronestrike/src/`: `python3 tools/dronestrike/build.py` writes `games/dronestrike/index.html`, and `tools/dronestrike/make-cart.js` redraws its label.

## Pitchfork Rising

A corrupt lord is emptying Ashby's tithe barn, and Wat Tyler picks up a cudgel. Twelve battles in four acts take the revolt from the village manor, past the Earl's sheriff and the Earl himself, to the king's palace yard, and then you choose what replaces the crown.

- **Learning by playing:** there is no manual. The first battle starts within seconds, and short tips appear one at a time as each thing becomes useful (move, strike, shout orders, roll, light the hay). New weapons, traps and plans arrive one or two at a time after each victory, each on its own card, and camp grows a new button when there is something new to use.
- **Before each battle (camp):** spend plunder to arm unarmed folk (pitchforks, slings, scythes, flails, bows, firebrands, pikes, crossbows), buy traps (stake pits, snares, caltrops, hay & pitch, beehives, deadfalls, barricades), pick one scheme (spike the ale, ring the bell, spread rumours, night attack and more) and improve Wat.
- **Deployment:** squads start in the green area; traps can go anywhere that isn't right on top of the enemy. Everything is placed for you to start with, so START is always ready.
- **Battle:** you play Wat on the field. A strikes, B rolls, SELECT shouts HOLD / CHARGE / FOLLOW ME to every squad. Folk hidden in wheat or brush strike for double damage; folk near Wat hit harder and never run; fire spreads through wheat; pikes break cavalry charges; nobles only really fear Wat's own blade.
- **Winning and losing:** each battle has its own goal (rout them, survive till dawn, defeat the boss, burn the tax rolls, escort a cart). You lose if Wat falls, if your whole band falls, or if what you protect is destroyed, and then you try that battle again from camp.
- Built from `tools/pitchfork/src/` with `python3 tools/pitchfork/build.py`, which writes `games/pitchfork/index.html`. `tools/pitchfork/make-cart.js` redraws its label.

## Playing it

There are two ways to play from this repo:

- **The console, online:** serve the repo root over http(s), for example with GitHub Pages, and open `index.html`. Games load from `games/<id>/index.html`, and saves stay in that browser.
  To run it locally, use `python3 -m http.server` in the repo folder. Opening `index.html` straight from disk won't work, because the console fetches each game from the same origin.
- **The offline app:** `app/` is the same console with every game packed into one page, plus a service worker. Host it on any https site, for example GitHub Pages at `…/app/`. Open it once in Safari, then choose Share → Add to Home Screen. After that it opens with no WiFi or cell service. `app/HOW TO INSTALL.txt` has the steps.

The original lives as a Claude artifact. There it also keeps cloud saves, which aren't available when it's hosted elsewhere.

## Layout

```
index.html                  the console (shell, shelf, buttons, input routing, the cartridge contract in a comment above CARTS)
games/<id>/index.html       each cartridge: a full, self-contained HTML document
games/<id>/cart.png         its label art (3:2)
games/lynties/3d/           three.js for Lynties' 3D world (the offline edition packs it inside the page)
offline/                    the pixel font that stands in for the web fonts offline, and the Home Screen icons
app/                        the built offline edition (made by tools/build-offline.py)
tools/build-offline.py      builds the offline edition: python3 tools/build-offline.py . OUT
tools/make-icons.py         redraws the Home Screen icons (needs Pillow)
tools/lynties-3d/           the Lynties game, its 3D world and the script that builds the cartridge
tools/drownedmoon/          Strike at Night's source (src/*.js), its build script and label maker
tools/dronestrike/          Drone Strike's source (src/*.js), its build script and label maker
tools/pitchfork/            Pitchfork Rising's source (src/*.js), its build script and label maker
tools/kit-games/            Drift Critters, Pipsqueak, Fourfall, Bouncy Bank and Multiply Ring: their shared kit, sources, build script and label maker
```

## How the console works

- **Cartridges:** each one is listed in `CARTS` near the top of the script in `index.html`. The console fetches the game's file and runs it in an iframe the size of the screen. Before the game's first script runs, the console gives it its own AudioContext, so presses on the console's buttons can start sound.
- **Input:** a game can take the buttons directly by defining `window.ZPCart = { input(btn, isDown) {…} }`. Otherwise it gets keyboard events: arrows, z, x, Enter and Shift.
- **Power switch:** `ZPCart.home()` lets a game save or ask before the power switch turns it off.
- **The second screen:** `ZIGAPLAY.panel.rows([['SCORE','1,200'],['LEVEL',3]])` shows a short list of labels and values, `panel.canvas(w, h, 'MAP')` returns a small canvas to draw on, `panel.clear()` goes back to the game's cover, and `panel.shown` is false while the console is sideways.
- **Game options in `CARTS`:**
  - `stick:true` puts a round control stick in place of the D-pad.
  - `wide:true` gives the game the console's sideways shape, which has no second screen. If the phone is upright, the console turns itself a quarter turn.
  - `face4:true` gives the game four face buttons in a diamond (A, B, C, D).
  - `skin:'<id>'` names the console skin the game wears when the player picks *Match the game*.
- **Home screen and Library:** the shelf is a row of covers for the games on the home screen, then a LIBRARY tile. Press EDIT (or START) on the home screen and choose a game to send it to the Library; in the Library, EDIT puts a game back. Games play from either place. A cart with `lib:true` starts out in the Library, and after that each player's own arrangement is kept (inside Claude it's also kept in their account, with the skin).
- **Skins:** SELECT on the shelf opens the skin picker. Some skins move (aurora, galaxy and others), and each game can bring its own.
- **Inside the console:** games detect it with `window.parent.ZIGAPLAY`, and each one still runs fine on its own. Every game prefixes its `localStorage` keys with its own id, because they all share one origin.

The full contract is the comment above `CARTS` in `index.html`.

## Updating Lynties

Edit the game in `tools/lynties-3d/lynties-2d.html`, or the 3D world in `tools/lynties-3d/src/w3d.js`. Then rebuild the cartridge with the command above and rebuild `app/`.

## Adding a game

1. Put the game in `games/<id>/index.html` as one self-contained HTML file, and add a 3:2 `cart.png` label.
2. Add its entry to `CARTS`, then rebuild the offline edition:

```
python3 tools/build-offline.py . /tmp/out
rm -rf app && cp -r /tmp/out/ZigaPlay-offline app
```

## Credits

Lynties' 3D world uses [three.js](https://threejs.org/) (MIT, see `games/lynties/3d/LICENSE`). The offline pixel font is a subset of GNU Unifont.
