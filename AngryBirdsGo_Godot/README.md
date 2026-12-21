# Angry Birds Go! — Godot Rebuild

**Stage 1: core physics + UI test build.** One kart on the existing source
track `theme002_run000` (visual + collision GLBs and spline path from the
game files), with physics constants ported verbatim from the extracted game
data in `C:\Users\Joan\Downloads\Todos_Los_Assets_ABG` (that folder is
read-only and untouched). Play it, judge the physics feel, and only then
does Stage 2 (full roster, fitted hitboxes, item wheel, campaign UI) start.

## How to run

1. Open `C:\Users\Joan\Downloads\AngryBirdsGo_Godot\project.godot` in
   **Godot 4.8** (the copy at `C:\Users\Joan\Desktop\Godot_v4.8-stable_win64.exe`
   works), then press **F5** (or F6 to run the current scene).
2. Or from a terminal:
   `Godot_v4.8-stable_win64.exe --path C:\Users\Joan\Downloads\AngryBirdsGo_Godot`
3. Click **RACE**, wait for the countdown, and drive. The source course is
   point-to-point (`race_001` spline); the lap/checkpoint counter is the
   existing harness over gates placed along it.

Optional headless self-test (drives itself for ~36 s and prints diagnostics):

```
Godot_v4.8-stable_win64.exe --headless --path C:\Users\Joan\Downloads\AngryBirdsGo_Godot -- --autotest
```

## Controls

| Input | Action |
|---|---|
| A / D or ◀ ▶ | Steer |
| Hold **Space** + steer | Drift (release after 7 m of drifted travel for boost) |
| Shift / E (hold) | Nitro (drains meter) |
| W / S or ▲ ▼ | Manual throttle / brake-reverse (see below) |
| F | Power-up button (Boost item; 5 s holdoff) |
| C | Camera: chase far → chase close → hood |
| T | Toggle ABG auto-throttle cruise / manual throttle |
| R | Tow back to the road |
| Esc | Pause |

Touch/mouse HUD buttons mirror steer, drift, nitro and the power-up.
By default the kart uses **ABG cruise mode** (Downhill_Mode: Minimum_Speed
floor while on road — steer, drift and boost are the game).
Press **T** for manual mode where W is required to move.

## What's in Stage 1

- **Kart** (`CharacterBody3D` root at scale 1,1,1 → primary box collision
  fitted to the real GLB bounds 1.47 × 2.78 m → `ModelPivot` → sensor
  `Area3D` for pickups/gates): Red Upgrade 1 chassis GLB + procedural
  animated wheels/driver. Physics runs at 120 Hz.
- **Track**: the existing `theme002_run000` source assets — visual GLB
  instanced at native scale, collision baked from the `_col` GLB into one
  `ConcavePolygonShape3D`, race path/gates from the source spline file
  (`race_001`, open point-to-point). No procedural geometry. No pickup
  items are placed on the course yet (sensor handling exists in the kart).
- **Driving model**: slope gravity (×2.0, from `Gravity_Scale`), engine
  torque curve/gearbox from CarSpec, lateral grip vs drift grip, drift
  boost on release, nitro meter, crash spin-outs on hard wall hits,
  airtime score.
- **HUD**: speedo, nitro bar, drift-charge gauge, lap/time/score, center
  announcements, countdown, pause and results panels, menu over the track.
- **Effects**: the source particle sets from the decoded effect XMLs
  (`modelos_anim_pistas/effects/xml`), transcribed verbatim into
  `scripts/source_fx_data.gd` with textures decoded to `assets/effects/`.
  Drift sparks/dust, power-drift flames, speed-boost set + burst, kart wind
  trail, off-road contact dust, crash-damage burst and respawn burst are
  wired to the matching game states in `scripts/kart.gd` (visuals only;
  physics untouched). The respawn set's `BombShockwave.xgm` mesh emitter has
  no Godot equivalent in this build and is omitted, as is the dirt-contact
  variant's rock emitter (dust variant wired). Source Size/Scale semantics
  are undocumented in the data, so large scale values are mapped as
  deci-multipliers clamped to a 12 m quad (documented in `kart.gd`).
- **Environment/camera**: `WorldEnvironment` has a clean procedural sky
  (tuned gradient/sun; the source `skydome` textures are DXT1 XGST variants
  whose decode produced garbled colours, so they were not shipped) and glow
  (bloom) enabled at low intensity for the additive source effects. The
  chase camera keeps the source speed-zoom/FOV behaviour, snaps into race
  framing instead of sweeping from the menu orbit, raycast pull-in so track
  geometry can't block/clip the view, a road-blended up vector, and subtle
  drift pull-back/FOV lift plus a short crash-impact shake. Visual only —
  kart physics and hitboxes unchanged.

## Characters & abilities (Stage 2, in progress)

Pre-race flow is now **Menu → Choose Your Driver → Countdown → Racing**.
All 12 enabled drivers from charxml (DisplayOrder 1–12) are selectable; picking
one swaps the kart chassis GLB live and applies that kart's CarSpec scalars
(mass/inertia/drag/downforce magnitude/steering scales/fragility/wheel radii —
torque curve and gear ratios are identical in every CarSpec, verified). The
Stage-1 collision box and physics integration are unchanged.

| Driver | Ability | Key source params |
|---|---|---|
| Red | RedSpeedBoost | 1.66 s, SpeedForce 5500, Steering×0.75, CamBehind 5–6, 1 charge |
| Black | Bomb | prime 0.5 s, explosion R25/Dmg10, self-boost 2200/2 s |
| Pink | StellaDefence | bubble 4 s, ShieldR 4.7, invuln 20 s, boost 1250/4 s, Gravity×0.75, Downforce×0.5, float 3 m/0.52 s |
| Orange | BubblesInflate | 3 s, boost 5500/1.66 s, ShieldR 5, invuln 20 s, CamBehind 6–7 |
| White | MatildaAbility | egg 20 fwd / 9.05 up, spawn-above 3.2, R15/Dmg15, boost 2200/2 s |
| Moustache_Pig | MoustacheAbility | TNT 15 fwd / 8.72 up, spawn-above 3.0, R15/Dmg5, boost 2200/2 s |
| King_Pig | KingPigAbility | 4 s, SpeedMult 1.15, SteeringForce 2000, CamBehind 4 for 3 s |
| Blue | BlueSpeedBoost | 2 s ×3 charges, SpeedForce 2000, Steering×0.75, CamBehind 5–6, reuse 0.9 s |
| Big_Red | TerenceRage | smash R12/Dmg15, boost 2200/2 s, lightning-impact FX |
| Green | HalAbility | boomerang 3 s, +20 speed & boost 2200/2 s on catch, descending 10 |
| Helmet_Pig | MinionDefence | 3 minions R2.3, 15 s, boost 1500/2 s, CamBehind 1.5 |
| Yellow | SpeedBoost | 1 s dash, IntegrateScalar ×3 engine accel, CamBehind 1 (SlowMoScalar 2.5 stored, not applied globally) |

Ability FX are the decoded `abilities_fx` XML sets (`scripts/ability_fx_data.gd`,
same transcription as `source_fx_data.gd`) with XGT textures decoded to PNG.
Damage/Radius/Spin need opponents — there is no AI yet, so those values are
stored in `scripts/character_data.gd` but have no targets; explosions still
burst their FX, shake the camera (`ability_shake_seq`) and apply the source
self-boost. CamBehindMod is applied as extra metres of chase distance for
CamBehindTime (or Duration).

Known gaps: no GLB in the source pack for Big_Red/King_Pig/Moustache_Pig/
Helmet_Pig (kart_base fallback) or Blue upgrade-1 (Blueburner upgrade-5 used);
xgm mesh emitters (BombShockwave, StellaShieldBubble, HalTornado, Lightning,
EggTop/Bottom, BubblesBolder, wind tunnels…) are skipped like Stage 1;
`m_fDownForce` is negative (−0.7) on the light karts and is applied by
magnitude (sign convention undocumented); Helmet/Yellow CarSpec downforce
literals are malformed in source (`1.3.00000`, read as 1.3).

Verify headless: `--autotest` (Red), `--autotest --char=Black`, or
`--autotest --char-cycle` (all 12 drivers + abilities, ~90 s).

## Source values used (from the extracted game data)

| System | Value | Source file |
|---|---|---|
| Mass 285 kg, drag 0.25, inertia 1.65, peakGrip 0.73, steeringSpeedScale 4, softSteering 0.35, sliding angular vel 1.6 / accel 3.5, fragility 0.5 | Kart tuning | `cars_carspec` (kart_red_upgrade1) |
| Gravity ×2.0, Downhill_Mode, Boost_Force 20, Jump_Force 13, Kick_Speed 15, Drift_Speed_Start 15, drift angle 0.20 rad, camera FOV/speed-zoom | Feel + camera | `misc/debugtweakables.xml` |
| NitroTopUp 0.2 (can = +20), crash 0.8 s / spin 5–6, JumpPoints 60, tow threshold | Pickups, crashes, score | `misc/gameplaytweakables.xml` |
| Drift scoring 20 pts/m, coin 10, boost pad 50 | Score system | `misc/playerscoresystem.xml` |
| Boost duration 15 s, effect ×1.5 (torque multiplier) | Boost power-up item | `misc/poweruptweakables.xml` |
| Full torque curve (0–9000 rpm), 6 gear ratios, final drive 5.538, shift RPMs, clutch limit 800, rev limit 7900 | Engine/gearbox model | `cars_carspec` (kart_red_upgrade1) |
| Minimum_Speed 40 (cruise floor) | Auto-throttle min speed | `misc/debugtweakables.xml` |

## Please test and report back

1. **Top speed / acceleration** — engine curve + Gravity_Scale ×2 take the
   kart past 240 km/h on the steep opening downhill. Does that match the
   real game's feel, or does the source integration need revisiting?
2. **Steering** — turn rate at low vs high speed; does it feel twitchy or boat-like?
3. **Drifting** — engages above Drift_Speed_Start with slip > 0.20 rad;
   boost on release after DriftThreshold (7 m) of drifted travel.
4. **Nitro** — drain rate (Consumption2 12/s on a 0–100 meter).
5. **Loops** (theme005: the kart is carried along the road line), crest airtime, wall rides and crash spin-outs.
6. **Camera** — distance/height/FOV kick; try all three with C.
7. **Model orientation** — does the Red kart chassis face the same way as the
   wheels/driver/beak? (One rotation value flips it; Stage 2 fits every kart.)
8. Anything that feels stuck, slippery, or unresponsive.

## Known Stage-1 limitations (by design — Stage 2)

- Chassis-only GLB: in the source pack the separate wheel/accessory meshes are
  baked at the origin, so Stage 1 uses procedural wheels/driver; Stage 2 fits
  each kart's real parts and collision box cleanly to its measured bounds.
- One source track (`theme002_run000`, point-to-point), no AI racers (ability
  Damage/Radius/Spin therefore have no targets yet), no full item wheel
  (character abilities only), no audio (the source pack ships none), UI is
  structured like ABG but drawn with engine styles instead of sprite art.
  Kart collision remains the Stage-1 Red-fitted box for every chassis.

**Stage 2 starts only after you confirm the physics feel.**
