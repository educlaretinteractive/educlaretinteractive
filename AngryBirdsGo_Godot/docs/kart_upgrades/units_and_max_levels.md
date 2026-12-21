# Units and max levels in the upgrade data

## Answers
- **Max level per tier is only implied by entry counts.** No file used by 2.9 was found to declare it. The library counts the `<Stats>` entries for each tier and stat and uses that count.
- **No unit declaration was found for `Modifier`, `Cost`, `Coins`, `tokenCost`, `*CCIncrease` or `baseCC`.**
- **One unit-like declaration exists for CC:** the localisation string "CC stands for Cake Capacity." It names the quantity; it gives no physical unit or scale.

## What was searched
- Every `.xml`/`.json`/`.txt` under `Todos_Los_Assets_ABG`, the XML paks of the DP-No-Toast APK, and the 1.0.1 `obb_unpacked` folder: 7070 files, 1924 distinct contents after decoding, 0 decode failures.
- `localisation.pak` (`locdb.xlc`) by string search.
- `libABK.so` (2.9), static disassembly only. Nothing was run.
- Not searched: non-text binary assets (models, textures, audio).

No XSD, DTD or schema reference was found, and no comments were seen in the decoded text (the XOX tokenised format may not keep comments).

## Max level
| Code (address) | What it does |
|---|---|
| `TKartStatLevels::Parse` (`0x113e08`) | counts `<Stats>` children whose `Stat` matches (`CountChildWithAttribute`); stores the count per tier and stat |
| `CKartManager::GetMaxLevelForTier` (`0x115a2c`) | returns that count |
| `CKartManager::GetMaxLevel` (`0x1158e8`) | sum of the counts over all tiers of the kart |
| `CKartData::CanUpgradeStat` (`0x118888`) | allows an upgrade while level < count - 1 (level is 0-based within the current tier) |
| `CKartManager::GetKartIsMaxLevel` (`0x115db4`) | last tier, and all five stats at count - 1 |

- The parser reads `Modifier`, `Cost`, `Rarity`, `Coins`. It does **not** read the `Index` attribute, so file order sets the level. In the data, `Index` runs 0..n-1 without gaps for every kart, tier and stat.
- Counts in `campana_raw/global/kartupgradelevels.xml` (39 karts) range from 1 to 8 per tier and stat. Totals per kart range from 5 to 57. There is no fixed maximum.
- `SSKM`: TopSpeed 4, Acceleration 3, Strength 3, Handling 3, Grip 3.

### Fields that look like a max but are not the upgrade max
| Field | File | What it is |
|---|---|---|
| `<NumUpgradeLevels>` (12 or 36) | `modelos_anim_pistas/misc/karttype_*.xml` | an explicit count, but in the old `karttype` format; the 2.9 library has no loader for it (see [kart_links.md](kart_links.md)) |
| `<MinLevel>` / `<MaxLevel>` | `charxml/char_*.xml` | ability values at the lowest and highest level, not a number of levels |
| `upgradeBlocksLevel="0"` | `economy.xml` `<KartUpgrades>` | the string is in the library; its effect was not traced. The count functions above do not use it |
| `MaxCC`, `MaxLevelLabel` | `uiblocks.xml`, `uitopbar.xml` | UI text widgets |
| `ccDiffLimit`, `cc_limit` | `economy.xml`, `debugtweakables.xml` | campaign / QMR settings, not kart level caps |

## Units and scales as observed
| Item | Declared unit | Observed in data / code |
|---|---|---|
| `Modifier` | none | 1454 entries, 0.087 to 5.0. The code uses it to interpolate between the CarSpec `_min` and `_max` values, without clamping (see [binary_verification.md](binary_verification.md)), so it acts as a dimensionless factor |
| `Cost` | none | integers 1 to 50; the field does not say what is paid |
| `Coins` | the attribute name | integer on all 1454 entries |
| `tokenCost`, `unlockCost` | none | integers |
| `baseCC`, `accCCIncrease` and the other `*CCIncrease` | none beyond the name "CC" | integers added per level |
| `CC` | "Cake Capacity" (localisation) | the library has a `%dcc` display format |
| `speedBoost`, `ccMultiplierMin/Max` | none | `economy.xml`: 2.5, 1.0, 1.5 |

CC ceiling for tier t, as computed by `CKartManager::GetMaxCCForTier` (`0x1160b0`):

    baseCC + sum over tiers 0..t and five stats of (ccIncrease * count)
           - sum over tiers 1..t of their five ccIncrease values

### Unit declarations elsewhere (not on the upgrade tables)
- CarSpec attribute names carry `LbFt` and `RPM` (`m_fTorqueLbFt_0RPM` ... `_19500RPM`, `m_fShiftUpRPM` and others). Other CarSpec fields such as `m_fMass` or `m_fMinDesiredSpeed` carry no unit.
- UI layout XML uses `Unit="Percentage"`, `"ScreenVPercentage"`, `"Degrees"` for screen positions.
- `playerscoresystem.xml` has `ScorePerKMPH` and `ScorePerMetre` (scoring).
- Localisation has unit labels (`MPH`/`KPH`, `mph`/`km/h`), and a debug format in the library reads `Speed %3d MS %3d MPH`. Neither is tied to any upgrade field; which screen uses the labels was not traced.
