# Wingwreck SFX — made in Blender

Synthesized inside Blender (Python `bpy`, 48 kHz mono 16-bit WAV, peak-normalized to 0.89).
Nothing in Godot was touched or tested — these files sit outside the Godot project, ready to copy in.

Scene: `wingwreck_sfx.blend` — soundboard cards (waveform ribbons read from the actual WAVs),
per-cue Speaker objects with the sound datablocks, and Video Sequencer strips for all 16 cues.
Screenshots: `screenshots/overview.png`, `detail_drift_crashes.png`, `detail_bird_powers.png`.

## Drift & crashes

| File | Cue | Dur | Recipe |
|---|---|---|---|
| `skid_drift_dirt_loop.wav` | Drift in dirt (loop) | 2.0 s | Dark gravel noise + pebble grains, loop-crossfaded ends |
| `crash_light.wav` | Light bump | 0.7 s | Thud + noise burst + metal ticks |
| `crash_heavy.wav` | Heavy wall crash | 1.5 s | Sub thud, big noise burst, debris rattle |
| `crash_smash.wav` | Breakable obstacle | 1.0 s | Bright crack + crunch layers + splinter ticks |

## Bird powers (one per playable bird, roster order)

| Bird | Power | File | Dur |
|---|---|---|---|
| Red | Dash (Turbo rápido) | `power_red_dash.wav` | 0.9 s |
| Bomb | Blast (Onda expansiva) | `power_bomb_blast.wav` | 1.6 s |
| Stella | Bubble (Burbuja protectora) | `power_stella_bubble.wav` | 1.0 s |
| Terence | Colossus (Modo coloso) | `power_terence_colossus.wav` | 1.3 s |
| The Blues | Triple (Turbo triple) | `power_blues_triple.wav` | 1.1 s |
| King Pig | Balloons (Globos planeadores) | `power_kingpig_balloons.wav` | 1.4 s |
| Matilda | Egg drop | `power_matilda_egg.wav` | 1.2 s |
| Foreman Pig | Twister (Tornado en pista) | `power_foreman_twister.wav` | 1.8 s |
| Bubbles | Sphere (Esfera gigante) | `power_bubbles_sphere.wav` | 1.2 s |
| Corporal Pig | Helmet (Escudo de casco) | `power_corporal_helmet.wav` | 1.0 s |
| Hal | Whirl (Torbellino búmeran) | `power_hal_whirl.wav` | 1.2 s |
| Chuck | Lightning (Impulso relámpago) | `power_chuck_lightning.wav` | 1.15 s |

Senna / SennaHelmet use SpeedBoost in their char XMLs — reuse `power_chuck_lightning.wav` (or Red's dash).

## Visual effects (added in Blender, same scene)

One animated VFX burst per sound, parented to its card in `wingwreck_sfx.blend`
(each pulses once on its cue's timeline slot as you scrub frames 1–899):
dust puffs + gravel + dust arc (drift); starbursts, shockwave rings, chips/debris,
splinters + plank (crashes); speed lines + wind cones + arc (Red dash); fireball,
flames, shockwave ring, smoke (Bomb blast); soap bubbles + sparkles (Stella);
crack rings, rocks, dust (Terence); ghost cones/trails (Blues); lift rings + strings (King Pig);
egg splat disc, yolk, shell shards, fall trail (Matilda); spinning funnel rings + spiral debris (Foreman);
translucent sphere shell + ring (Bubbles); shield dome + clang star + sparks (Corporal);
spinning boomerang arcs (Hal); bolt branches, glow core, thunder ring (Chuck).
Twister spins, whirl rotates, balloons bob, lightning pulses hardest (1.35×).
Renders: `screenshots/overview_fx.png`, `detail_drift_crashes_fx.png`, `detail_bird_powers_fx.png`.

## Developed figures + in-game check (Blender → Godot preview)

Rebuilt as developed figures (not primitive circles/cubes): lathe/extruded forms,
layered wing/tail/chest-feather leaves, feet, two-part beaks, pig ears/snouts with
nostrils, crown with points+jewels, mustache, riveted helmet dome. New scene section
in `wingwreck_sfx.blend` (Figures_Gallery): 12 characters on pedestals + hero kart
(extruded chassis profile, bevelled panels, treaded spoked wheels, seat/steering/
gauges/spoiler/exhausts) + FX sculptures (lathe tornado with spiral ribbon, displaced-
icosphere explosion with flame cones/shock ring, wavy egg-splat with lathe yolk/shell,
beveled lightning bolt with branches, treaded leaning tire, riveted helmet on stand).

Exported GLBs: `export/figures_gallery.glb`, `export/hero_kart.glb`, `export/fx_sculptures.glb`.
Checked in Godot 4.8 via an isolated temporary preview (`tests/figure_preview.gd`,
loads the GLBs + the game's own `kart_sskm_upgrade1.glb` on dirt, captures screenshots):
`screenshots/godot_preview_wide.png`, `screenshots/godot_preview_close.png`
(also in `wingwreck-godot/capturas/figures_preview_*.png`). No existing game
scenes/scripts were modified — only new preview files were added:
`assets/blender_figures/` (GLBs + .import) and `tests/figure_preview.gd`.
Blender renders: `screenshots/gallery_check2.png`, `kart_check.png`, `showcase_check.png`.

## To use in the game later (not done here)

Copy the WAVs into `wingwreck-godot/assets/PACK_JUEGO_CLAUDE/sonidos/`, then:
`skid_drift_dirt_loop.wav`, `crash_*.wav` follow the existing indexer keywords (`skid`, `crash`).
The `power_*` files are new per-bird cues: wire them in `AbilityPowers.gd` / the sound bank
when integrating — no game code was changed for this delivery.
