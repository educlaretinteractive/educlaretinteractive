# How upgrade karts, CarSpec files and karttype entries connect

## Verdict
| Link | Status | Evidence |
|---|---|---|
| kart tier -> CarSpec | **Confirmed in loader code** | hash of `visualModel` == hash of `m_sNameStringID` + `m_iUpgradeLevel` |
| CarSpec -> `_min`/`_max` | **Confirmed in loader code** (model name = file name is inferred) | case-insensitive name prefix; the last match in `carxml.pak` order wins |
| baseID -> karttype (`KART_RED_1`) | **Not linked in 2.9** | no `karttype` loader in the 2.9 library; matches below are name resemblance only |
| karttype -> CarSpec | **Unverified** | the 1.0.1 library has `karttype_` loader strings; how it picks a CarSpec was not traced |

The `baseID` appears in neither CarSpec nor karttype. The join is per tier, on `visualModel`.

## Evidence
Library: `lib/armeabi-v7a/libABK.so` from the DP-No-Toast APK (see [binary_verification.md](binary_verification.md)). Static analysis only; nothing was run.

1. `TKartTier::Parse` (`0x114128`-`0x114168`): reads `visualModel`, calls `XGSHashWithValue(str, 0x04c11db7)`, stores it at tier `+0x20`.
2. `CCarSpec::Read` (`0x1a42d8`-`0x1a4348`): reads `m_sNameStringID` and `m_iUpgradeLevel`, formats `"%s%d"`, hashes with the same function, stores it at `CCarSpec+0x40`.
3. `CGame::AddPlayerCar` (`0x109e58`-`0x109ea8`) and `CGame::LoadCarSpecs` (`0x102d10`-`0x102d44`): search each kart for a tier with `+0x20 == CCarSpec+0x40`.
4. `CGame::LoadCarSpecs`: lists `MODELCAR:` resources, loads `CARSPEC:<name>` for each, then each `CARXML:` file ending `_min.xml`/`_max.xml`. `StringPartialMatchNoCase` (`0x2ae1ec`) is true when the model name starts with the file's base name.
5. `karttype_`, `upgrades_to`, `BaseKartValueIndex`: strings present in the 1.0.1 library, absent from the 2.9 one.
6. The 92 extracted CarSpec files and 76 carxml files are identical to the APK's `carspec.pak`/`carxml.pak`; `kartupgradelevels.xml` and the five `kartdefinition_*.xml` are identical to its `global.pak`.

Inferred step: `MODELCAR:` names equal the CarSpec file names (the `cargeom.pak` folders use those names and `CARSPEC:` is built from them).

## Mapping: every upgrade tier

78 tiers of 39 karts, all with a CarSpec. The last column is **not** a confirmed link.

| baseID | tier stars | visualModel | CarSpec file | min/max base | karttype by name only |
| --- | --- | --- | --- | --- | --- |
| SSKM | 1 | KART_RED1 | `kart_red_upgrade1` | `kart_red` | KART_RED_1 (RED1) |
| MMKR | 1 | KART_PINK1 | `kart_pink_upgrade1` | `kart_pink` | KART_PINK_1 (PNK1) |
| MMKR | 2 | KART_PINK2 | `kart_pink_upgrade2` | `kart_pink` | KART_PINK_2 (PNK2) |
| DRLR | 2 | KART_BLACK1 | `kart_black_upgrade1` | `kart_black` | KART_BLACK_1 (BLK1) |
| DRLR | 3 | KART_BLACK2 | `kart_black_upgrade2` | `kart_black` | KART_BLACK_2 (BLK2) |
| DRLR | 4 | KART_BLACK3 | `kart_black_upgrade3` | `kart_black` | KART_BLACK_3 (BLK3) |
| STYG | 3 | KART_PIGRALLY5 | `kart_pigrally_upgrade5` | `kart_pigrally` | KART_PIGRALLY_5 (PGR5) |
| STYG | 4 | KART_PIGRALLY5 | `kart_pigrally_upgrade5` | `kart_pigrally` | KART_PIGRALLY_5 (PGR5) |
| PTNK | 3 | KART_PINK3 | `kart_pink_upgrade3` | `kart_pink` | KART_PINK_3 (PNK3) |
| PTNK | 4 | KART_PINK4 | `kart_pink_upgrade4` | `kart_pink` | KART_PINK_4 (PNK4) |
| PTNK | 5 | KART_PINK5 | `kart_pink_upgrade5` | `kart_pink` | KART_PINK_5 (PNK5) |
| BGBM | 4 | KART_BLACK4 | `kart_black_upgrade4`, `kart_theme007_upgrade5` | `kart_black`, `kart_theme007` | KART_BLACK_4 (BLK4) |
| BGBM | 5 | KART_BLACK5 | `kart_black_upgrade5` | `kart_black` | KART_BLACK_5 (BLK5) |
| IBLT | 5 | KART_RED4 | `kart_red_upgrade4` | `kart_red` | KART_RED_4 (RED4) |
| IBLT | 6 | KART_RED5 | `kart_red_upgrade5` | `kart_red` | KART_RED_5 (RED5) |
| CRUN | 1 | KART_TERRENCE1 | `kart_terrence_upgrade1` | `kart_terrence` | KART_TERRENCE_1 (TER1) |
| BBUG | 1 | KART_KINGPIG1 | `kart_kingpig_upgrade1` | `kart_kingpig` | KART_KINGPIG_1 (KNG1) |
| BBUG | 2 | KART_KINGPIG2 | `kart_kingpig_upgrade2` | `kart_kingpig` | KART_KINGPIG_2 (KNG2) |
| CSTR | 2 | KART_BLUEBIRD1 | `kart_bluebird_upgrade1` | `kart_bluebird` | KART_BLUEBIRD_1 (BLU1) |
| CSTR | 3 | KART_BLUEBIRD2 | `kart_bluebird_upgrade2` | `kart_bluebird` | KART_BLUEBIRD_2 (BLU2) |
| CSTR | 4 | KART_BLUEBIRD3 | `kart_bluebird_upgrade3` | `kart_bluebird` | KART_BLUEBIRD_3 (BLU3) |
| BBRN | 3 | KART_TERRENCE4 | `kart_terrence_upgrade4` | `kart_terrence` | KART_TERRENCE_4 (TER4) |
| BBRN | 4 | KART_TERRENCE5 | `kart_terrence_upgrade5` | `kart_terrence` | KART_TERRENCE_5 (TER5) |
| PBOX | 4 | KART_BLUEBIRD4 | `kart_bluebird_upgrade4` | `kart_bluebird` | KART_BLUEBIRD_4 (BLU4) |
| PBOX | 5 | KART_BLUEBIRD5 | `kart_bluebird_upgrade5` | `kart_bluebird` | KART_BLUEBIRD_5 (BLU5) |
| RSNT | 3 | KART_KINGPIG3 | `kart_kingpig_upgrade3` | `kart_kingpig` | KART_KINGPIG_3 (KNG3) |
| RSNT | 4 | KART_KINGPIG4 | `kart_kingpig_upgrade4` | `kart_kingpig` | KART_KINGPIG_4 (KNG4) |
| RSNT | 5 | KART_KINGPIG5 | `kart_kingpig_upgrade5` | `kart_kingpig` | KART_KINGPIG_5 (KNG5) |
| PNXS | 5 | KART_HALBUGGY5 | `kart_halbuggy_upgrade5` | `kart_halbuggy` | KART_HALBUGGY_5 (HBG5) |
| PNXS | 6 | KART_HALBUGGY5 | `kart_halbuggy_upgrade5` | `kart_halbuggy` | KART_HALBUGGY_5 (HBG5) |
| TGRR | 1 | KART_TARGET_ROCKYROAD5 | `kart_target_rockyroad` | `kart_target_rockyroad` | none |
| HGDR | 1 | KART_MOUSTACHE1 | `kart_moustache_upgrade1` | `kart_moustache` | KART_MOUSTACHE_1 (MST1) |
| SCSR | 1 | KART_WHITE1 | `kart_white_upgrade1` | `kart_white` | KART_WHITE_1 (WHT1) |
| SCSR | 2 | KART_WHITE2 | `kart_white_upgrade2` | `kart_white` | KART_WHITE_2 (WHT2) |
| WWND | 2 | KART_ORANGE1 | `kart_orange_upgrade1` | `kart_orange` | KART_ORANGE_1 (ORN1) |
| WWND | 3 | KART_ORANGE2 | `kart_orange_upgrade2` | `kart_orange` | KART_ORANGE_2 (ORN2) |
| WWND | 4 | KART_ORANGE3 | `kart_orange_upgrade3` | `kart_orange` | KART_ORANGE_3 (ORN3) |
| BRLR | 3 | KART_MOUSTACHE4 | `kart_moustache_upgrade4` | `kart_moustache` | KART_MOUSTACHE_4 (MST4) |
| BRLR | 4 | KART_MOUSTACHE5 | `kart_moustache_upgrade5` | `kart_moustache` | KART_MOUSTACHE_5 (MST5) |
| TTMP | 3 | KART_WHITE3 | `kart_white_upgrade3` | `kart_white` | KART_WHITE_3 (WHT3) |
| TTMP | 4 | KART_WHITE4 | `kart_white_upgrade4` | `kart_white` | KART_WHITE_4 (WHT4) |
| TTMP | 5 | KART_WHITE5 | `kart_white_upgrade5` | `kart_white` | KART_WHITE_5 (WHT5) |
| KKYK | 4 | KART_ORANGE4 | `kart_orange_upgrade4` | `kart_orange` | KART_ORANGE_4 (ORN4) |
| KKYK | 5 | KART_ORANGE5 | `kart_orange_upgrade5` | `kart_orange` | KART_ORANGE_5 (ORN5) |
| AGTR | 5 | KART_REDJET5 | `kart_redjet_upgrade5` | `kart_red` | KART_REDJET_5 (RDJ5) |
| AGTR | 6 | KART_REDJET5 | `kart_redjet_upgrade5` | `kart_red` | KART_REDJET_5 (RDJ5) |
| TGAR | 1 | KART_TARGET_AIR5 | `kart_target_air` | `kart_target_air` | none |
| BBQK | 1 | KART_GREEN1 | `kart_green_upgrade1` | `kart_green` | KART_GREEN_1 (GRN1) |
| CWGN | 1 | KART_HELMETPIG1 | `kart_helmetpig_upgrade1` | `kart_helmetpig` | KART_HELMETPIG_1 (HLM1) |
| CWGN | 2 | KART_HELMETPIG2 | `kart_helmetpig_upgrade2` | `kart_helmetpig` | KART_HELMETPIG_2 (HLM2) |
| MMBL | 2 | KART_YELLOWROCKET1 | `kart_yellowrocket_upgrade1` | `kart_yellowrocket` | KART_YELLOWROCKET_1 (YEL1) |
| MMBL | 3 | KART_YELLOWROCKET2 | `kart_yellowrocket_upgrade2` | `kart_yellowrocket` | KART_YELLOWROCKET_2 (YEL2) |
| MMBL | 4 | KART_YELLOWROCKET3 | `kart_yellowrocket_upgrade3` | `kart_yellowrocket` | KART_YELLOWROCKET_3 (YEL3) |
| PBKR | 3 | KART_GREEN4 | `kart_green_upgrade4` | `kart_green` | KART_GREEN_4 (GRN4) |
| PBKR | 4 | KART_GREEN5 | `kart_green_upgrade5` | `kart_green` | KART_GREEN_5 (GRN5) |
| HGRD | 3 | KART_HELMETPIG3 | `kart_helmetpig_upgrade3` | `kart_helmetpig` | KART_HELMETPIG_3 (HLM3) |
| HGRD | 4 | KART_HELMETPIG4 | `kart_helmetpig_upgrade4` | `kart_helmetpig` | KART_HELMETPIG_4 (HLM4) |
| HGRD | 5 | KART_HELMETPIG5 | `kart_helmetpig_upgrade5` | `kart_helmetpig` | KART_HELMETPIG_5 (HLM5) |
| RRCR | 4 | KART_YELLOWROCKET4 | `kart_yellowrocket_upgrade4` | `kart_yellowrocket` | KART_YELLOWROCKET_4 (YEL4) |
| RRCR | 5 | KART_YELLOWROCKET5 | `kart_yellowrocket_upgrade5` | `kart_yellowrocket` | KART_YELLOWROCKET_5 (YEL5) |
| TTSH | 5 | KART_BLUEBURNER5 | `kart_blueburner_upgrade5` | `kart_blueburner` | KART_BLUEBURNER_5 (BRN5) |
| TTSH | 6 | KART_BLUEBURNER5 | `kart_blueburner_upgrade5` | `kart_blueburner` | KART_BLUEBURNER_5 (BRN5) |
| TGST | 1 | KART_TARGET_STUNT5 | `kart_target_stunt` | `kart_target_stunt` | none |
| SSCP | 1 | KART_KINGSNOW1 | `kart_kingsnow_upgrade1` | `kart_kingsnow` | KART_KINGSNOW_1 (SKP1) |
| TBAR | 1 | KART_BOMBSNOW1 | `kart_bombsnow_upgrade1` | `kart_bombsnow` | KART_BOMBSNOW_1 (SBM1) |
| TBAR | 2 | KART_BOMBSNOW2 | `kart_bombsnow_upgrade2` | `kart_bombsnow` | KART_BOMBSNOW_2 (SBM2) |
| SOUT | 2 | KART_KINGSNOW2 | `kart_kingsnow_upgrade2` | `kart_kingsnow` | KART_KINGSNOW_2 (SKP2) |
| SOUT | 3 | KART_KINGSNOW3 | `kart_kingsnow_upgrade3` | `kart_kingsnow` | KART_KINGSNOW_3 (SKP3) |
| TTKR | 2 | KART_BOMBSNOW3 | `kart_bombsnow_upgrade3` | `kart_bombsnow` | KART_BOMBSNOW_3 (SBM3) |
| TTKR | 3 | KART_BOMBSNOW4 | `kart_bombsnow_upgrade4` | `kart_bombsnow` | KART_BOMBSNOW_4 (SBM4) |
| TTKR | 4 | KART_BOMBSNOW5 | `kart_bombsnow_upgrade5` | `kart_bombsnow` | KART_BOMBSNOW_5 (SBM5) |
| SHSL | 3 | KART_KINGSNOW4 | `kart_kingsnow_upgrade4` | `kart_kingsnow` | KART_KINGSNOW_4 (SKP4) |
| SHSL | 4 | KART_KINGSNOW5 | `kart_kingsnow_upgrade5` | `kart_kingsnow` | KART_KINGSNOW_5 (SKP5) |
| BCNT | 4 | KART_CHUCKSNOW5 | `kart_chucksnow_upgrade5` | `kart_chucksnow` | KART_CHUCKSNOW_5 (SCK5) |
| BCNT | 5 | KART_CHUCKSNOW_LTD5 | `kart_chucksnow_ltd` | `kart_chucksnow` | KART_CHUCKSNOW_LTD_5 (SCL5) |
| ARLR | 5 | KART_TERENCESNOW5 | `kart_terencesnow_upgrade5` | `kart_terencesnow` | KART_TERENCESNOW_5 (STR5) |
| ARLR | 6 | KART_TERENCESNOW_LTD5 | `kart_terencesnow_ltd` | `kart_terencesnow` | KART_TERENCESNOW_LTD_5 (STL5) |
| TGSZ | 1 | KART_TARGET_SUBZERO5 | `kart_target_snow` | `kart_target_snow` | none |

## Things to know before using the table
- **`KART_BLACK4` has two CarSpec files:** `kart_black_upgrade4` and `kart_theme007_upgrade5` produce the same tag, so both resolve to `BGBM`. Which model is used when that kart is selected was not traced.
- **Some `_min`/`_max` files are never effective** by the loader's order: `kart_blackfriday`, `kart_chucksnow_ltd`, `kart_redjet`, `kart_snowoffroad`, `kart_snowtest`, `kart_terencesnow_ltd`. For the red jet and the two `_ltd` karts the overriding file (`kart_red`, `kart_chucksnow`, `kart_terencesnow`) is identical in content, so the result is the same. `kart_black_blackfriday` gets `kart_black` ranges (`kart_blackfriday` never matches it); those two sets are identical. `kart_snowoffroad` and `kart_snowtest` match no CarSpec file.
- Tiers shared by more than one baseID: none.
- `baseName` / tier `name` can differ from the model (`KART_PNK1` vs `visualModel="KART_PINK1"`); join on `visualModel`.

## CarSpec files with no upgrade tier (17 of 92)

| file | tag | min/max base | karttype by name | why unlinked |
| --- | --- | --- | --- | --- |
| `kart_base.xml` | KART_BASE1 | `kart_base` | none | no tier in the five kartdefinition files has `visualModel="KART_BASE1"` |
| `kart_black_blackfriday.xml` | KART_BLACKFRIDAY5 | `kart_black` | KART_BLACKFRIDAY_5 | no tier in the five kartdefinition files has `visualModel="KART_BLACKFRIDAY5"` |
| `kart_christmaspromo.xml` | KART_CHRISTMASPROMO5 | `kart_christmaspromo` | KART_CHRISTMASPROMO_5 | no tier in the five kartdefinition files has `visualModel="KART_CHRISTMASPROMO5"` |
| `kart_goat.xml` | KART_GOAT5 | `kart_goat` | KART_GOAT_5 | no tier in the five kartdefinition files has `visualModel="KART_GOAT5"` |
| `kart_green_upgrade2.xml` | KART_GREEN2 | `kart_green` | KART_GREEN_2 | no tier in the five kartdefinition files has `visualModel="KART_GREEN2"` |
| `kart_green_upgrade3.xml` | KART_GREEN3 | `kart_green` | KART_GREEN_3 | no tier in the five kartdefinition files has `visualModel="KART_GREEN3"` |
| `kart_halloween.xml` | KART_HALLOWEEN5 | `kart_halloween` | KART_HALLOWEEN_5 | no tier in the five kartdefinition files has `visualModel="KART_HALLOWEEN5"` |
| `kart_monkey.xml` | KART_MONKEY5 | `kart_monkey` | KART_MONKEY_5 | no tier in the five kartdefinition files has `visualModel="KART_MONKEY5"` |
| `kart_moustache_upgrade2.xml` | KART_MOUSTACHE2 | `kart_moustache` | KART_MOUSTACHE_2 | no tier in the five kartdefinition files has `visualModel="KART_MOUSTACHE2"` |
| `kart_moustache_upgrade3.xml` | KART_MOUSTACHE3 | `kart_moustache` | KART_MOUSTACHE_3 | no tier in the five kartdefinition files has `visualModel="KART_MOUSTACHE3"` |
| `kart_red_upgrade2.xml` | KART_RED2 | `kart_red` | KART_RED_2 | no tier in the five kartdefinition files has `visualModel="KART_RED2"` |
| `kart_red_upgrade3.xml` | KART_RED3 | `kart_red` | KART_RED_3 | no tier in the five kartdefinition files has `visualModel="KART_RED3"` |
| `kart_target_seedway.xml` | KART_TARGET_SEEDWAY5 | `kart_target_seedway` | none | no tier in the five kartdefinition files has `visualModel="KART_TARGET_SEEDWAY5"` |
| `kart_terrence_upgrade2.xml` | KART_TERRENCE2 | `kart_terrence` | KART_TERRENCE_2 | no tier in the five kartdefinition files has `visualModel="KART_TERRENCE2"` |
| `kart_terrence_upgrade3.xml` | KART_TERRENCE3 | `kart_terrence` | KART_TERRENCE_3 | no tier in the five kartdefinition files has `visualModel="KART_TERRENCE3"` |
| `kart_thanksgiving5.xml` | KART_THANKSGIVING5 | `kart_thanksgiving` | KART_THANKSGIVING_5 | no tier in the five kartdefinition files has `visualModel="KART_THANKSGIVING5"` |
| `kart_xmasmk2promo5.xml` | KART_XMASMK2PROMO5 | `kart_xmasmk2promo` | KART_XMASMK2PROMO_5 | no tier in the five kartdefinition files has `visualModel="KART_XMASMK2PROMO5"` |

## karttype names with no tier counterpart (15 of 85)

KART_RED_2, KART_RED_3, KART_BLACKFRIDAY_5, KART_HALLOWEEN_5, KART_THANKSGIVING_5, KART_MONKEY_5, KART_GOAT_5, KART_TERRENCE_2, KART_TERRENCE_3, KART_MOUSTACHE_2, KART_MOUSTACHE_3, KART_GREEN_2, KART_GREEN_3, KART_CHRISTMASPROMO_5, KART_XMASMK2PROMO_5.

Tiers with no karttype name counterpart: KART_TARGET_AIR5, KART_TARGET_ROCKYROAD5, KART_TARGET_STUNT5, KART_TARGET_SUBZERO5.
