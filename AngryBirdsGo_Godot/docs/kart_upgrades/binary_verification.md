# Upgrade levels → CC and physics: what the native library shows

## Source analysed
- `idk/Angry-Birds-Go-DP-No-Toast/Angry-Birds-Go-DP-No-Toast.zip` → `lib/armeabi-v7a/libABK.so`, 18,581,696 bytes, SHA-256 starts `fc452435f4d0f1d2`, ARM (A32), has `.symtab`.
- The APK manifest contains both `2.9.1` and `2.9.2`; I did not establish which is the version name. It is **not** the same build as the Rust port's `libABK291.so` (not found under the user folders searched): the port puts `CopyWithMods` at Ghidra `0x1b5700`, this build at `0x1b3968`.
- A "repacked" third-party APK: nothing here proves it is byte-identical to Rovio's release.
- Addresses below are ELF virtual addresses (add `0x10000` for Ghidra's default base).
- Method: static disassembly with a small script written for this task (no Ghidra or objdump available). Nothing was executed, so there is no runtime confirmation.

## Confirmed in the binary

### 1. Stat order and XML fields
| id | name (`CEnumStringsEKartStat` table, `0xd97d40`) | CC attribute (table `0xd65928`) |
|---|---|---|
| 0 | TopSpeed | spdCCIncrease |
| 1 | Acceleration | accCCIncrease |
| 2 | Strength | strCCIncrease |
| 3 | Handling | hndCCIncrease |
| 4 | Grip | grpCCIncrease |

`CKartManager::Init` loads `XMLGLOBALPAK:KartUpgradeLevels.xml`. `TKartStatLevels::Parse` (`0x113e08`) fills 20-byte level records: `+0 Modifier` (float), `+4 Cost`, `+8 Coins`, `+0xc Rarity`.

### 2. Which levels the player's car uses
`CGame::AddPlayerCar` (calls at `0x109f18`–`0x109f78`): for each stat, `GetKartStat(stat, kart, storedLevel)`, levels read from kart state `+0x18 + stat*4`. `GetKartStat` treats the level as a 0-based index running across tiers and returns that entry's `Modifier`, with no further arithmetic.

`CPlayerInfo::SetupKartStates` (`0x13faac`) zeroes the levels, so a new kart starts at entry 0 (a loaded save can change this).

### 3. Modifier → CModSpec → car spec
| CModSpec offset | Stat | CCarSpec field (offset) |
|---|---|---|
| `+0x10` | Grip | `fPeakGrip` of each wheel (`0x13c`, stride `0x54`) |
| `+0x14` | Strength | `m_fFragility` (`0x480`) |
| `+0x18` | Acceleration | `m_fBelowMinSpeedThrust` (`0x434`) |
| `+0x1c` | TopSpeed | `m_fDrag` (`0x42c`) |
| `+0x20` | Handling | `m_fSlidingTargetAngularVel` (`0x460`) |
| `+0x24` | not written | `m_fMinDesiredSpeed` (`0x438`); the `CModSpec` ctor leaves 0 |

Field names come from the string each value is read under in `CCarSpec::Read` (`0x1a3b3c`).

`CCarSpec(const CCarSpec*, const CModSpec*)` (`0x1a3280`), the constructor `CCar` calls, does `field = min + (max - min) * ratio`, **without clamping**. `CopyWithMods` (`0x1a3968`) contains the same code but I found no direct `bl` to it.

`CGame::LoadCarSpecs` stores the `_min.xml` spec at `CCarSpec+0x7c8` (`0x102bd8`) and the `_max.xml` spec at `+0x7cc` (`0x102e04`).

### 4. CC
`CKartManager::GetKartCC` (`0x1150b8`):
```
CC = baseCC + sum over stats, sum over tiers 0..currentTier of
     ccIncrease[tier][stat] * clamp(1 - entriesInEarlierTiers + level[stat], 0, entries[tier][stat])
```
Because of the `1 +`, entry 0 already counts. A new kart with all levels 0 has `baseCC` plus tier 0's five increments (for `SSKM`: 54 + 5 = **59**, computed from the files, not observed in game).

### 5. Coins and tokens
- `GetCoinCostForKartUpgrade` (`0x11d044`): the entry's `Coins`; if 0, `(index+1) * ccIncrease * 5 + 100`.
- `GetUpgradeTokenCost` (`0x116264`): returns the entry's `Cost`.

### 6. CC also scales a boost value
`ReadEconomyDataFromXML` reads `speedBoost`, `ccMultiplierMin`, `ccMultiplierMax`, `boostApplySpeed` into manager `+0x46a4..+0x46b0`. `CCar::CCar` (`0x197254`–`0x1972bc`) computes:
```
r = GetKartCC / GetMaxCCForTier(lastTier)
car[+0xc70] = speedBoost * (ccMultiplierMin + (ccMultiplierMax - ccMultiplierMin) * r)
```
`paks_y_rust/campana_raw/misc/economy.xml`: `speedBoost="2.5" ccMultiplierMin="1.0" ccMultiplierMax="1.5" boostApplySpeed="1.0"`. The other `economy.xml` (`modelos_anim_pistas/misc/`) has none of these.

### 7. Special cases
- When the value at `CGame+0x32b0` equals 8 (a mode I did not name), the player's car uses the **last** entry of the last tier instead of stored levels.
- `CModSpec+0xc = (characterLevel - 1) / 11`, with a debug override.
- `CGame::AddCar` called without a `CModSpec` uses an all-zero one (every field = `_min`).

## Comparison with the Rust reference
| Rust claim | Result |
|---|---|
| `baseCC + sum of ccIncrease x levels` (`rules.rs` `kart_cc`) | **Confirmed**. Edge case differs: Rust returns `baseCC` with no kart state; the binary returns 0 (states are created for all karts) |
| Coin cost with `(index+1)*inc*5+100` fallback | **Confirmed** |
| Stat → CModSpec offsets | **Confirmed** |
| "`CGame::AddCar` stores the six ratios" (`rules.rs:454`) | **Wrong function in this build**: `AddPlayerCar` does it |
| `copy_with_mods` lerp and six fields | **Confirmed** |
| `(characterLevel-1)/11` | **Confirmed** |
| Level → ratio marked "UNRESOLVED" (`carsim.rs:348`) | **Resolved**: ratio = the entry's `Modifier` |
| `car+0xc70` source marked "UNRESOLVED" (`carsim.rs:1860`) | **Source resolved** (section 6); consumer not traced |

## Still unverified
- Anything at runtime, and whether the 2.9.1 library behaves identically.
- That the extracted XML/CarSpec files are the ones this APK build loads.
- `GetMaxCCForTier` (`0x1160b0`) reads as `baseCC + sum of inc x entries - the inc of every tier after the first`, lower than `GetKartCC` at full upgrade for multi-tier karts, so `r` could exceed 1. Read from disassembly only.
- How `m_fDrag`, thrust, etc. turn into speed (the integrator was not analysed).
- Which `_min`/`_max` pair each `baseID` uses (the name matching was not traced to kart IDs).
- AI cars' stat selection (`InitialiseCars`), the `UpgradeCost/Gradient` coefficients in `economy.xml`, `UpgradeKart`, and tier-up rules.
