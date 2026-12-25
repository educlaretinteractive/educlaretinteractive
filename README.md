# Rattlebox Rally

A downhill kart racer. Cartoon critters race soapbox karts made of junk down handmade mountains, launched by a
giant bungee. Every course, in the season and in the Track Lab, is drawn by the track AI and test-driven by
bots before you see it.

## Start it

Open `project.godot` in Godot 4.8 and press F5. No add-ons and no build step.

## Controls

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Steer | A / D or arrows | Left stick |
| Stretch the bungee, then drift | Space or Shift | A or right trigger |
| Brake | S or down | B or left trigger |
| Power | E or Enter | X or left bumper |
| Look back | C | Y |
| Pause | Escape | Start |

Keys can be changed in Settings. Hold drift through a bend and let go for a push: the longer the slide, the
bigger the push. Let go of the bungee in the gold band for a perfect launch.

Tap drift in the air to flip (steer to spin) and land it for a push. Knocking a rival out pays power and buttons.

## What is in it

- **Season:** 16 events in four places. Race (six karts), Smash (score), Rush (clock) and Duel (win the driver).
- **Today's course:** one new course a day on the Season page, with its own prize and a bonus for days in a row.
- **Podium** after each event.
- Gus the walrus minds the workshop. **Eleven drivers**, each with their own power (they add no stats), and **35 karts**, seven per world, with four upgrades of five levels each.
- **Track Lab:** describe a course in English or Spanish, get a map and a report, then race, smash or rush it.
  Up to 24 courses can be saved.

## The track AI

`scripts/track/` holds it, in the order it runs:

1. `planner.gd` turns words into a plan. With "Online track AI" on, the typed description is sent to the planner
   service and its plan sets the big numbers. If it does not answer, the built-in planner does the job and the
   Lab says so.
2. `track_pieces.gd` is the box of 40 road pieces: bends, banks, open fields, squeezes, slot canyons, cliff ledges,
   rope bridges, decks with holes, jumps, drops, rollers, tunnels, a spiral and three kinds of fork. The table at
   the top says how hard, wide and long each one is, what is laid on it and which places favour it.
3. `track_gen.gd` puts them together. It never uses the same family twice in a row or the same piece twice within
   seven, prefers narrow after wide and wide after narrow, gives each course a mood, and gives karts room to land
   before an edge. `track_dress.gd` adds pickups, targets and hazards.
4. `track_check.gd` is the hard gate. A course is refused unless:
   - it has at least one shortcut and everything that was asked for;
   - its narrowest squeeze is 2.1 to 4 m, its widest field 24 m or more, and the width varies by 38% or more;
   - it has enough different pieces for its length, never two alike in a row;
   - a bot can drive the main road, and each shortcut is at least 15% shorter and 0.7 s faster when driven.
5. `track_builder.gd` builds the road, the hills and the scattered scenery. `roadside.gd` then sets the scenes along
   it: grandstands, arches, bunting, farms, cabins, camps, and warning boards before bends.

You can ask for a piece by name in English or Spanish, such as "a rope bridge, two ledges and a gorge", or rule
one out: "snow with no tunnels". To add a piece, write a `_name()` function in `track_pieces.gd`, add its row to
`CATALOG`, and add its words to `EXTRAS` in `planner.gd`.

The same words and seed always give the same course.

## What makes a race look and sound alive

| File | What it holds |
| --- | --- |
| `scripts/ambience.gd` | Drifting clouds, birds, petals, dust, fireflies, snow, sun shafts, chimney smoke, tumbleweeds, wind lines, and the sand and snow storms that blow through the world every 19 seconds |
| `scripts/world.gd` | Sun, sky, fog and the colour grade of each place (numbers in `BIOMES`, `data.gd`). `breathe()` dims the sun under clouds, thickens fog in storms and adapts the eye in tunnels |
| `scripts/lens.gd`, `shaders/lens.gdshader` | The glass in front of the race, under the HUD: speed blur, sun beams, dark frame, drops, ice, ripples, dizziness. Off at the lowest graphics setting |
| `scripts/race.gd` | The camera: fly-by, driver introductions (`_meet`), the swing behind the kart, and the springs that react to events (`_knock`) |
| `scripts/kart_view.gd` | Everything on a kart: booster flames, tail lamps, drift sparks, dust, scarf, stun stars, power bubble |
| `scripts/fx.gd` | Bursts, debris, confetti, tyre marks and light trails, all pooled and capped |
| `scripts/sfx.gd` | Sounds and loops. Each place has its own recorded background, and the crowd gets louder near the stands |

"Camera motion and rumble" scales every camera movement, blur and ripple. Turning flashes off removes edge glows and speed lines.

## Tests and tools

All run from this folder. `GODOT` is the Godot program.

| Command | What it does |
| --- | --- |
| `sh tools/check.sh GODOT` | Syntax check of every script |
| `godot --headless --path . --script tools/test_rules.gd` | Tricks and knockouts |
| `python tools/lint_else.py` | Finds one-line `if a: if b:` followed by `else`, which GDScript reads wrongly |
| `GODOT --headless --path . --script tools/test_tracks.gd -- 0 9` | Nine courses through the gate and one race each with six karts. Prints every shortcut, the pieces used and how varied they are |
| `sh tools/run.sh GODOT <out> pieces frost bore,catwalk` | Photographs single road pieces in one place |
| `GODOT --headless --path . --script tools/season.gd -- meadow` | Beginner, average and expert bots play a biome's events (or one event, by id) |
| `GODOT --headless --path . --script tools/test_save.gd` | Saves, damaged saves, prizes and unlocks |
| `sh tools/run.sh GODOT <out> race m1 6,20` | A bot plays an event and photographs it |
| `sh tools/run.sh GODOT <out> moments c3` | Photographs the first drift, boost, stun, power, flight and finish of a race |
| `sh tools/run.sh GODOT <out> lens c3` | Counts the frames in which a prop stands between the camera and the kart, and photographs the first of each kind |
| `sh tools/run.sh GODOT <out> flow key` | Plays from the title screen with button presses only (`flow pad` for a gamepad) |
| `sh tools/run.sh GODOT <out> lab en` | Draws a course through the online AI (`es` in Spanish, `dead` with the service down) |
| `sh tools/run.sh GODOT <out> perf c1 1` | Frame times (quality 0 to 2) |
| `python tools/check_models.py` | Every driver and kart is one connected figure, and no two parts of a skin share texture |

The models, sounds, music and interface art are generated too. Models run in Blender
(`blender -b --factory-startup --python tools/make_figures.py -- <out dir> juno`): `make_figures.py` holds the drivers,
`make_karts.py` the karts (`make_karts_env.py` and `make_figures_new.py` hold the newer karts and drivers), `make_models.py` and `make_scenery.py` the rest (`-- <out dir> all [names]`). `figure.py`
melts each recipe into one continuous figure and bakes its colour, relief and shading textures; `STYLE` in it sets how
smooth or rough every material looks, and `SCALE=0.5` halves the texture size. The rest: `make_audio.py`,
`make_ambience.sh`, `make_ui.py`, `make_textures.py`, `make_fx_textures.py` and `portraits.gd`. The typeface is drawn by `make_font.py`
(`pip install fonttools shapely`, then `python tools/make_font.py --sheet out.png`): one line of code per letter, two weights.

## Credits

- Screw pickup: "Screws" by Jarlan Perez, CC-BY, from poly.pizza (one screw kept, recoloured).
- Honey hazard: "Honeycomb" by Poly by Google, CC-BY, from poly.pizza (resized, texture shrunk).

- Ground textures: ambientCG (CC0), reworked: Grass004, Ground037, Ground054, Rock030, Rock035, Snow006, Planks012,
  PavingStones070, Gravel022, Ice002.
- Cliff texture: Poly Haven (CC0), Cliff Side by Dario Barresi, James Ray Cock and Jenelle van Heerden, reworked.
- Recorded sound from Freesound (all CC0), cut into loops by `make_ambience.sh`:

  | File | Recording | By |
  | --- | --- | --- |
  | `amb_meadow` | [Bayerwald Wiesn - Bavaria Meadow](https://freesound.org/people/myLoop/sounds/857809/) | myLoop |
  | `amb_canyon` | [Looping Gentle Wind Ambience on an Open Desert Plain](https://freesound.org/people/dhallcomposer/sounds/697217/) | dhallcomposer |
  | `amb_hollow` | [Night ambience with crickets](https://freesound.org/people/KikeVilaplana/sounds/436528/) | KikeVilaplana |
  | `amb_frost` | [Cold Howling Wind/Breeze](https://freesound.org/people/The_Isot_is_Back/sounds/638434/) | The_Isot_is_Back |
  | `crowd`, `cheer` | [Children cheering at parade](https://freesound.org/people/SoundsAreGr8/sounds/340962/) | SoundsAreGr8 |

- Typeface: Rattlebox, drawn for this game by `tools/make_font.py`.
- Everything else was made for this game.

**Sounds:** the effects and music now come from the old Angry Birds Go project (`python tools/import_sounds.py`, originals in `audio_synth/`). They are Rovio's recordings, so this build is for private use only.

## Online
"Play online" puts up to four players in a room. The relay is `server/worker.js` (a Cloudflare Worker with one Durable Object per room); it only passes messages on.
Deploy it with `npx wrangler deploy` inside `server/`, then put its `wss://` address in `SERVER` in `scripts/net.gd` (or set the `RALLY_SERVER` environment variable).
For testing on one computer: run `godot --headless --script tools/relay.gd`, then `tools/test_net.gd` twice (see the top of that file).
