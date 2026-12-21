# Upgrade and kart-select UI import

## How to regenerate
`python tools/import_ui.py <abgtool.exe> <decoded_ui_xml_dir> <locdb.xlc> <apk_zip>`
The XML directory holds `abgtool xox` decodes of `paks_y_rust/ui_raw/ui/*.xml`. Source folders are only read.

| Output | Content |
|---|---|
| `data/ui/uikartupgradescreen.json`, `uikartselectscreen.json` | Window trees with `<Include>` blocks from `uiblocks.xml` expanded |
| `data/ui/styles.json`, `strings.json`, `sprites.json`, `kart_models.json` | Text styles, es/en strings, sprite rectangles, `visualModel` to mesh |
| `assets/ui/atlas/`, `assets/ui/font/` | Atlas pages and `AngryBirdsText-Regular.ttf` |
| `assets/karts/obj/` | Chassis meshes and textures for karts that had no `.glb` |

Runtime: `scripts/abk_layout.gd` (layout builder), `scripts/garage_ui.gd` (fills the two screens).

## Taken from the game files
- Window hierarchy, `xPos/yPos/width/height/pivot`, 9-slice panels and border sizes, colours, text styles.
- Sprites, icons, font, Spanish strings, stat and kart names.
- Upgrade entries per kart, tier and stat (`kartupgradelevels.xml`): coins, rarity, `Modifier`.
- Tiers: name, stars, `tokenCost`, CC increases (`kartdefinition_*.xml`).
- CC and max CC formulas, and the 0-based level index running across tiers (`libABK.so`, see `kart_upgrades/binary_verification.md`).
- Screen actions: the five upgrade buttons, `TierUp`, `Upgrade`, `CancelUpgrade`, the two tabs, episode and item selection.

## Inferred (not declared by the files)
| Item | Choice |
|---|---|
| `pt` unit | 1% of screen height, inferred from `uirulers.xml` |
| Which texture a pip uses | Owned = rarity texture (common/rare/epic), not owned = empty |
| Pip and grid placement | Even spacing; `upgradeBarPipSpacing` and `progressColour1..5` are not applied |
| Episode button spacing | 20% steps inside the episode column |
| 9-slice pieces | Missing right-hand pieces are mirrored from the left |
| Screen visibility and popup position | Shown directly; popup at `yPos` 50% |

## Changed or added by this project
- **"Restablecer mejoras"**: the original upgrade screen has no reset action. It refunds the coins paid for that kart.
- Coin balance under the kart name; an unaffordable price turns red and its button dims.
- Kart name and CC at top right of the upgrade screen (stands in for the `KartInfo` block of `uikartgaragescreen`).
- Kart tab: the `AbilityInfo` box shows CC.
- Tier-up label narrowed and set to 4.5pt, so "Subir de nivel" fits beside the price.
- The layout stops 112 px above the bottom, to make room for the project's own navigation bar.
- Camera side offset so the 3D kart is not hidden by the panels.

## Not implemented
- **Token spending:** tier-up `tokenCost` is shown but not charged; the project has no blueprint tokens. Stat upgrades are charged in campaign coins.
- **Unlocking:** every kart and racer is available; `unlockCost`, `unlockRank` and the buy button are unused.
- The per-entry `Cost` field is not shown: its meaning is unverified.
- The popup shows the stat's level number. The value the original prints there is not in the files.
- Animations, sounds, tooltips, "new" badges, tutorial hints, swipe paging (racer pages change with the dots).
- `uikartgaragescreen` background and camera, and the other menu screens.
- Kart meshes are the chassis only; wheels and rider remain the project's own.
- Whether the original restricts which racer may drive which kart was not checked; any pairing is allowed.

## Effect on driving
A kart you never pick or upgrade behaves as before. Once picked, tiered up or upgraded, its `Modifier` values feed the existing speed calibration and its model is used in the race. The garage is saved in `user://garage.cfg`.

## Verification
- `--check-only` on `abk_layout`, `garage_ui`, `hub`, `kart`, `kart_stats`, `main`: no errors.
- Headless `--autotest`: completed with no errors, both on the default kart and with a picked one (`MMKR`).
- Windowed click test: bought an upgrade (CC 59 to 60), tiered up (90/90 to 90/100), reset, picked a kart.
- Every `KART_*` entry and tier resolved a mesh, an icon and all five stats.
- Not tested: window sizes other than 1280x720.

## Bottom bar, category picker and power icons

### From the game files
- Round button art with orange label plate: `uimapscreen.atlas`, `ABK_map_race` (tyre), `_challenges` (star), `_event` (wrench), `_campaign` (flag), `_gacha`.
- Category badges `ABK_map_Seedway/Air/SubZero/RockyRoad/Stunt` (same atlas) and the episode logos.
- Back arrow `UIShared/ButtonBack.png`.
- Power icons `UICharacters/ability_<character>.png` and texts `ABILITY_DESCRIPTION_<CHARACTER>` (locdb, Spanish). Shown on the racer tab and the in-race power button. No stats were added to powers.

### Approximate or added by this project
- **Which round button goes where.** No decoded layout references these buttons, and the original has no such bottom bar, so size, spacing, order and the icon chosen for each destination are ours. ÁRBOL has no matching art: it is the `_gacha` disc with Red's portrait clipped over its glyph.
- Selected/hover/pressed states are done with scale and tint; no separate state textures were found for these buttons.
- **Category picker:** layout, title text and size are ours. The 2.9 `episodeselection` screen defines large episode cards, but its `episode_select/ep_*.png` art is not in the files.
- Karts and Mecánico open in the Mechanic Cave; Mejoras stays on the tree stump. A dark fade behind the kart menu hides where the cave model ends.

## Racer power card on the nest tree
The dark side panel is gone (with it the four starter stats and the "touch a nest" hint). Selecting a racer opens a card.

From the game files:
- Power buttons `textures/hud/trigger_<racer>.png` (12, 2.9 `topbar_unc_alpha_16`), confirm button `common/button_confirm.png`, glow `common/selection.png`.
- Panel `ABK_panel_light_` with the 4pt borders of the 1.x `RacerAbilityPanel` block; name and power description from the localisation table.
- The 2.9 `bird_tree_top/bottom` layouts define one card per racer with these elements.

Approximate:
- Card size, position and arrangement. The frame art those layouts use (`garage/selection.png`, `garage/leaderboards_sheet.png`) and the page arrows are not in the files.
- One card for the selected racer, not one bubble per nest. The confirm button closes it.

## Upgrade screen board, prices and scenery
- The dark panel is replaced by `UISharedOverlays/ABK_Panel01` (1.x white 9-slice). Approximate: the cream tint, and mirroring its top pieces for the missing bottom ones.
- Each row shows the stat name (localisation table) and the coin price of its next level (upgrade tables). Their placement is ours.
- Hidden or removed at load, model files untouched: the plank sign (`upgrade_board.glb` is no longer added), the `Mechanic rock` pedestal, and the shadow it left in the ground's vertex colours.
