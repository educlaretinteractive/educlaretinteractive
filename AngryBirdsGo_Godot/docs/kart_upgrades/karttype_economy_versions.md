# Which karttype and economy files does the game use?

"Final build" here means the newest one available: `Angry-Birds-Go-DP-No-Toast.zip` (an APK, `versionName` 2.9.2). It is a **repackaged** APK (manifest entry dated 2026-11-29, signer not named Rovio), so it cannot be certified as Rovio's untouched release. The other build on the machine is 1.0.1 (APK dated 2013-12-10, plus its OBB).

## Answer
| File | Version used by 2.9.2 | Status |
|---|---|---|
| `economy.xml` | the **2.9 one** (`data/gameplay/misc.pak`, 14530 bytes, `XOX2`) | **Active.** `CMetagameManager::ReadEconomyDataFromXML` loads `GMISC:economy.xml`, and `GMISC` is `data/gameplay/misc.pak` |
| `karttype_ep*.xml` | **neither** | The 2.9 pak ships a set, but the library has no `karttype_` path and lacks its field names |

Version 1.0.1 uses the older files of both (`GMISC:economy.xml`, `karttype_` and `upgrades_to` strings in its library).

## Loader and manifest evidence (2.9.2 APK)
| Evidence | Detail |
|---|---|
| Loader | `CMetagameManager::ReadEconomyDataFromXML` (`0x11d3a8`) passes `GMISC:economy.xml` to `CXmlUtil::LoadXmlDocument` (`0x11d3d0`). It is called from the manager's constructor and from `ReloadXML` |
| Pack binding | `UtilOpenPakSimple` pairs `GMISC` with `data/gameplay/misc.pak` (`0x2af8b0`) |
| Asset manifest | `assets/assets.xal` holds the MD5 and size (63688) of the bundled `data/gameplay/misc.pak` (`87c1ac037ba2f6fa03e4cf27770a3ce9`). All 96 listed files that were found in the APK match by MD5 |
| Version files | `assets/data/version.txt` and `version.xml` say `2.9.1` (`changelist.txt` 476468); the Android manifest says `2.9.2` |

**Run-time replacement is possible in principle.** The library has a live-update system (`CLiveUpdateManager`, `CGameUpdater` with Amazon S3 and Skynest back ends, a file cache that is validated after download) that handles asset packs. Nothing on this machine shows a downloaded `misc.pak`, and whether the server ever sent a different one cannot be known from these files. The `Experiment` / `TestGroup` entries inside `economy.xml` are read by the loader, but only one `economy.xml` is bundled.

## The copies
There are only two distinct contents per file (one for `ep5snow`). Everything else is a duplicate.

| Set | Where | Notes |
|---|---|---|
| **1.0.1** | OBB `misc.pak`; `idk/obb_unpacked/misc*`; `Todos_Los_Assets_ABG/xml_y_datos/misc*`; `.../modelos_anim_pistas/misc` | `XOX1`, identical bytes. The `_00000001`/`_00000002` folders are identical copies |
| **2.9** | APK `assets/data/gameplay/misc.pak`; `.../paks_y_rust/campana_raw/misc`; `idk/angry-birds-go-rust-main/campana_raw/misc` | `XOX2`, identical bytes |
| 2.9, decoded | `.../paks_y_rust/PACK_JUEGO_CLAUDE/datos_campana/misc` (and the Rust folder) | plain-text copy, same decoded content |

| File | 1.0.1 bytes | 2.9 bytes |
|---|---|---|
| `economy.xml` | 2519 | 14530 |
| `karttype_ep1speedway.xml` | 2413 | 2976 |
| `karttype_ep2offroad.xml` | 2417 | 2986 |
| `karttype_ep3flying.xml` | 2405 | 2700 |
| `karttype_ep4stunt.xml` | 2448 | 2750 |
| `karttype_ep5snow.xml` | does not exist | 2746 |

File dates on disk are extraction times and say nothing about the game version.

## Economy differences
- Elements: 92 in 1.0.1, 580 in 2.9; 91 in common, of which 21 changed; 1 removed (`Earnings/2ndPlaceWinningsProportion`); 489 added.
- New sections include `KartUpgrades`, `FTUE`, `EpisodeUnlocking`, `Campaign`, `EnergyCost`, `DifficultyAdjust`, `PlayerSkill`, `AISkill`, `Telepods`, `BlueprintConversion`.

| Changed value | 1.0.1 | 2.9 |
|---|---|---|
| `Earnings/StartingCoins` | 200 | 0 |
| `Earnings/Gradient/c` | 200.0 | 350.0 |
| `Earnings/KartPriceCoinsScale` | 0.05 | 0.2 |
| `Earnings/KartPriceGemsScale` | 3.0 | 2.0 |
| `UpgradeCost` first `Gradient/t` | 1.6 | 1.5 |
| `UpgradeCost` second `Gradient` m, c, t | 0, 0, 0 | 4.0, -2000.0, 1.6 |
| `BirdAbilityCost/Gradient` m, c, t | 1.0, 1.0, 1.2 | 0.0, 3.0, 1.0 |
| `GemsRewards/FreeGemGiveaway` | 30 | 10 |
| `GemsRewards/MaxGemsFromRounds` | 3 | 1 |
| `GemsRewards/ChallengeModeUnlockGems` | 3 | 1 |
| `BossRaceGemsEarnings1/2/3` | 3, 5, 10 | 2, 4, 6 |
| `ProbOfGemInRace0..3` | 0.7, 0.289, 0.01, 0.001 | 1.0, 0, 0, 0 |

Of the 188 element and attribute names in the 2.9 economy, 178 exist as strings in the 2.9 library and 87 in the 1.0.1 library. The ten missing from 2.9 (for example `StarterBundle`, `WeeklyRetryCost`) may be unused leftovers. A string being present does not prove the value is used, and no single value was traced to its use.

## karttype differences
| Episode | Karts 1.0.1 -> 2.9 | Added |
|---|---|---|
| ep1speedway | 16 -> 19 | `KART_HALLOWEEN_5`, `KART_PIGRALLY_5`, `KART_THANKSGIVING_5` |
| ep2offroad | 15 -> 18 | `KART_GOAT_5`, `KART_HALBUGGY_5`, `KART_MONKEY_5` |
| ep3flying | 15 -> 16 | `KART_REDJET_5` |
| ep4stunt | 15 -> 16 | `KART_BLUEBURNER_5` |
| ep5snow | none -> 16 | new file |

No kart was removed. In the shared karts, 2.9 adds `energy` and `CostAmount`, and changes some `CostType`, `BaseStats` and `BaseKartValueIndex` values. Badge fields differ on one kart per episode.

Why they are leftovers in 2.9: `BaseStats`, `top_speed`, `upgrades_to`, `NumUpgradeLevels`, `BaseKartValueIndex` and `CostType` are all absent from the 2.9 library, which instead reads `kartdefinition_*.xml` and `kartupgradelevels.xml` (see [kart_links.md](kart_links.md)). `classes.dex` in the 2.9 APK does not mention `karttype`, and no 2.9 data file names `karttype_`.

## Limits
- Static reading only; the game was not run.
- The live-update path was not traced in full.
- An earlier version of this report wrote the path as `MISC:economy.xml`; the full name is `GMISC:economy.xml`.
