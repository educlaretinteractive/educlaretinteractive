# Estadísticas de mejora de karts (Angry Birds Go!)

Rutas relativas a C:/Users/Joan/Downloads/Todos_Los_Assets_ABG/. Valores copiados literalmente; NO_ENCONTRADO_EN_ARCHIVOS = el dato no aparece. JSON completo: kart_upgrades.json.

## 1. Archivos encontrados

| Tabla | Archivo | Contenido |
| --- | --- | --- |
| Niveles de mejora | paks_y_rust/campana_raw/global/kartupgradelevels.xml | Kart > Tier > Stats(Index, Stat, Cost, Coins, Rarity, Modifier) |
| Definición de karts | paks_y_rust/campana_raw/global/kartdefinition_{seedway,rockyroad,air,stunt,subzero}.xml | baseID, baseName, rarity, theme, unlockRank, unlockCost, baseCC, base*Lvl, Tier |
| Stats de carta (versión A) | paks_y_rust/campana_raw/misc/karttype_ep*.xml | BaseStats, NumUpgradeLevels, CostType, CostAmount |
| Stats de carta (versión B) | modelos_anim_pistas/misc/karttype_ep*.xml | misma estructura, contenido distinto |
| Economía | paks_y_rust/campana_raw/misc/economy.xml | UpgradeCost, KartPrice*Scale, conversión de materiales (existe otra versión distinta en modelos_anim_pistas/misc/) |
| Progresión por CC | paks_y_rust/campana_raw/global/eventdefinitiondata.xml | campaignCC, energyCost por CampaignEvent |
| Física por modelo | paks_y_rust/karts_extraidos/cars_carspec/*.xml | CarSpec por nivel visual |
| Extremos de física | paks_y_rust/karts_extraidos/cars_carxml/*_min.xml / *_max.xml | CarSpec mínimo y máximo |

## 2. Fórmulas

En los archivos de datos: ninguna fórmula que convierta niveles en CC, velocidad o costo (NO_ENCONTRADO_EN_ARCHIVOS). Coeficientes presentes en economy.xml (sin fórmula asociada):

```json
{
 "source": "paks_y_rust/campana_raw/misc/economy.xml",
 "UpgradeCost": {
  "Gradient": [
   {
    "m": "4.0",
    "c": "100.0",
    "t": "1.5"
   },
   {
    "m": "4.0",
    "c": "-2000.0",
    "t": "1.6"
   }
  ],
  "TyreCostWeight": "0.13",
  "StrengthCostWeight": "0.2",
  "AccelerationCostWeight": "0.3",
  "DragCostWeight": "0.24",
  "SteeringCostWeight": "0.13"
 },
 "KartUpgrades": {
  "upgradeBlocksLevel": "0"
 },
 "KartPriceCoinsScale": "0.2",
 "KartPriceGemsScale": "2.0",
 "MissingMaterialsConverter": [
  {
   "type": "Common",
   "gems": "1",
   "roundUp": "true"
  },
  {
   "type": "Rare",
   "gems": "5",
   "roundUp": "false"
  },
  {
   "type": "Epic",
   "gems": "50",
   "roundUp": "false"
  }
 ]
}
```

### Referencia secundaria (NO es archivo de datos original)

El port en Rust incluido en el paquete (reconstrucción a partir del binario) documenta:

- paks_y_rust/game/src/meta/rules.rs:461 (GetKartCC): baseCC + suma por stat y tier de ccIncrease[stat] x niveles comprados en ese tier.
- rules.rs, coin_cost_for_kart_upgrade: Coins de la entrada; si es 0, (índice+1) x ccIncrease x 5 + 100.
- rules.rs, mod_spec: Grip->fPeakGrip, Strength->m_fFragility, Acceleration->m_fBelowMinSpeedThrust, TopSpeed->m_fDrag, Handling->m_fSlidingTargetAngularVel.
- paks_y_rust/game/src/carsim.rs:613 (copy_with_mods): valor = min + (max - min) x ratio.

Verificación posterior contra libABK.so: ver [binary_verification.md](binary_verification.md).

## 3. Resumen por kart

| baseID | baseName | theme | rarity | unlockRank | unlockCost | baseCC | tiers def. | niveles por tier TopSpeed | Accel | Handling | Strength | Grip |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SSKM | KART_RED1 | Seedway | Common | 1 | 5 | 54 | 1 | 4 | 3 | 3 | 3 | 3 |
| MMKR | KART_PNK1 | Seedway | Rare | 3 | 50 | 73 | 2 | 5+5 | 4+3 | 2+2 | 3+3 | 3+2 |
| DRLR | KART_BLK2 | Seedway | Rare | 3 | 100 | 101 | 3 | 6+5+4 | 3+3+5 | 3+2+2 | 4+2+2 | 3+3+2 |
| STYG | KART_PGR5 | Seedway | Rare | 7 | 200 | 136 | 2 | 8+3 | 6+5 | 3+3 | 3+2 | 3+3 |
| PTNK | KART_PNK4 | Seedway | Epic | 7 | 500 | 167 | 3 | 7+5+5 | 6+5+3 | 3+1+2 | 4+2+3 | 4+1+2 |
| BGBM | KART_BLK4 | Seedway | Epic | 13 | 800 | 209 | 2 | 8+5 | 5+3 | 6+2 | 6+2 | 6+3 |
| IBLT | KART_RED4 | Seedway | Legendary | 13 | 1000 | 252 | 2 | 8+6 | 6+6 | 6+3 | 7+2 | 6+3 |
| CRUN | KART_TER2 | RockyRoad | Common | 1 | 5 | 54 | 1 | 5 | 3 | 3 | 2 | 3 |
| BBUG | KART_KNG1 | RockyRoad | Rare | 11 | 50 | 71 | 2 | 5+5 | 4+4 | 3+2 | 3+3 | 3+2 |
| CSTR | KART_BLU1 | RockyRoad | Rare | 11 | 100 | 98 | 3 | 6+5+4 | 4+3+5 | 3+3+2 | 4+2+2 | 3+3+3 |
| BBRN | KART_TER4 | RockyRoad | Rare | 11 | 200 | 134 | 2 | 7+3 | 7+5 | 4+3 | 4+2 | 3+3 |
| PBOX | KART_BLU4 | RockyRoad | Epic | 11 | 500 | 171 | 2 | 6+5 | 6+4 | 5+2 | 5+2 | 6+3 |
| RSNT | KART_KNG4 | RockyRoad | Epic | 13 | 800 | 203 | 3 | 7+4+5 | 7+4+3 | 4+3+3 | 3+3+3 | 4+2+2 |
| PNXS | KART_HBG5 | RockyRoad | Legendary | 15 | 1000 | 250 | 2 | 8+6 | 6+6 | 6+4 | 7+2 | 7+3 |
| TGRR | POWERUP_TARGETCAR | RockyRoad | Legendary | 5 | 5 | 0 | 1 | 1 | 1 | 1 | 1 | 1 |
| HGDR | KART_MST2 | Air | Common | 1 | 5 | 55 | 1 | 4 | 3 | 4 | 2 | 2 |
| SCSR | KART_WHT2 | Air | Rare | 4 | 50 | 74 | 2 | 6+5 | 3+3 | 3+2 | 2+3 | 2+2 |
| WWND | KART_ORN1 | Air | Rare | 4 | 100 | 102 | 3 | 6+5+4 | 4+3+5 | 3+2+2 | 3+3+2 | 2+2+2 |
| BRLR | KART_MST3 | Air | Rare | 8 | 200 | 137 | 2 | 6+5 | 6+3 | 6+2 | 3+3 | 2+2 |
| TTMP | KART_WHT4 | Air | Epic | 8 | 500 | 167 | 3 | 7+4+5 | 6+4+3 | 5+3+2 | 2+2+3 | 3+2+2 |
| KKYK | KART_ORN3 | Air | Epic | 13 | 800 | 211 | 2 | 7+5 | 6+3 | 8+2 | 5+3 | 3+2 |
| AGTR | KART_RDJ5 | Air | Legendary | 13 | 1000 | 255 | 2 | 8+7 | 6+5 | 7+3 | 7+2 | 3+2 |
| TGAR | POWERUP_TARGETCAR | Air | Legendary | 5 | 5 | 0 | 1 | 1 | 1 | 1 | 1 | 1 |
| BBQK | KART_GRN2 | Stunt | Common | 1 | 5 | 55 | 1 | 5 | 3 | 2 | 3 | 2 |
| CWGN | KART_HLM2 | Stunt | Rare | 24 | 50 | 74 | 2 | 5+5 | 4+3 | 2+2 | 3+3 | 2+2 |
| MMBL | KART_YEL2 | Stunt | Rare | 24 | 100 | 102 | 3 | 4+5+4 | 4+3+4 | 4+2+2 | 3+2+2 | 4+3+2 |
| PBKR | KART_GRN4 | Stunt | Rare | 24 | 200 | 138 | 2 | 7+2 | 6+4 | 3+3 | 3+3 | 3+3 |
| HGRD | KART_HLM4 | Stunt | Epic | 24 | 500 | 169 | 3 | 7+4+5 | 6+4+3 | 3+2+2 | 3+2+3 | 3+2+2 |
| RRCR | KART_YEL3 | Stunt | Epic | 24 | 800 | 210 | 2 | 6+5 | 6+3 | 6+2 | 6+2 | 6+3 |
| TTSH | KART_BRN5 | Stunt | Legendary | 24 | 1000 | 255 | 2 | 7+5 | 6+6 | 6+2 | 7+2 | 6+3 |
| TGST | POWERUP_TARGETCAR | Stunt | Legendary | 5 | 5 | 0 | 1 | 1 | 1 | 1 | 1 | 1 |
| SSCP | KART_SKP2 | SubZero | Common | 1 | 5 | 55 | 1 | 3 | 5 | 2 | 2 | 3 |
| TBAR | KART_SBM1 | SubZero | Rare | 5 | 50 | 71 | 2 | 5+3 | 5+4 | 3+3 | 3+3 | 2+3 |
| SOUT | KART_SKP4 | SubZero | Rare | 5 | 100 | 97 | 2 | 6+5 | 6+4 | 4+2 | 3+2 | 3+3 |
| TTKR | KART_SBM4 | SubZero | Epic | 9 | 200 | 125 | 3 | 5+3+5 | 6+5+3 | 6+2+3 | 4+2+3 | 2+3+3 |
| SHSL | KART_SKP5 | SubZero | Rare | 9 | 500 | 169 | 2 | 8+5 | 7+5 | 7+1 | 6+2 | 3+2 |
| BCNT | KART_SCL5 | SubZero | Legendary | 13 | 800 | 207 | 2 | 7+5 | 8+4 | 7+2 | 7+2 | 3+3 |
| ARLR | KART_STL5 | SubZero | Epic | 15 | 1000 | 250 | 2 | 8+6 | 8+7 | 7+3 | 7+2 | 4+3 |
| TGSZ | POWERUP_TARGETCAR | SubZero | Legendary | 5 | 5 | 0 | 1 | 1 | 1 | 1 | 1 | 1 |

Personaje asociado: NO_ENCONTRADO_EN_ARCHIVOS en las tablas de mejora (ver sección 9 para charxml → CarSpec).

## 4. Detalle por kart (Modifier / Coins / Cost / Rarity por Index)

### SSKM · KART_RED1

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_RED1 | 1 | KART_RED1 | 2 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.990000 | 300 | 2 | Rare |
| 0 | TopSpeed | 2 | 0.980000 | 400 | 10 | Common |
| 0 | TopSpeed | 3 | 0.970000 | 600 | 2 | Rare |
| 0 | Acceleration | 0 | 0.100000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.108000 | 300 | 5 | Common |
| 0 | Acceleration | 2 | 0.116000 | 400 | 10 | Common |
| 0 | Strength | 0 | 0.800000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.830000 | 300 | 5 | Common |
| 0 | Strength | 2 | 0.860000 | 400 | 1 | Rare |
| 0 | Handling | 0 | 0.140000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.140000 | 300 | 5 | Common |
| 0 | Handling | 2 | 0.140000 | 400 | 1 | Rare |
| 0 | Grip | 0 | 0.600000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.630000 | 300 | 5 | Common |
| 0 | Grip | 2 | 0.660000 | 400 | 1 | Rare |

### MMKR · KART_PNK1

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_PNK1 | 1 | KART_PINK1 | 50 | 1 | 1 | 1 | 1 | 1 |
| KART_PNK2 | 2 | KART_PINK2 | 50 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.990000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.960000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 0.950000 | 400 | 2 | Rare |
| 0 | TopSpeed | 3 | 0.940000 | 600 | 3 | Rare |
| 0 | TopSpeed | 4 | 0.930000 | 800 | 1 | Epic |
| 0 | Acceleration | 0 | 0.124000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.132000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.140000 | 400 | 10 | Common |
| 0 | Acceleration | 3 | 0.148000 | 600 | 10 | Common |
| 0 | Strength | 0 | 0.800000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.820000 | 300 | 5 | Common |
| 0 | Strength | 2 | 0.840000 | 400 | 10 | Common |
| 0 | Handling | 0 | 0.200000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.200000 | 300 | 5 | Common |
| 0 | Grip | 0 | 0.600000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.630000 | 300 | 5 | Common |
| 0 | Grip | 2 | 0.660000 | 400 | 10 | Common |
| 1 | TopSpeed | 0 | 0.920000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.910000 | 400 | 10 | Common |
| 1 | TopSpeed | 2 | 0.900000 | 600 | 2 | Rare |
| 1 | TopSpeed | 3 | 0.890000 | 800 | 3 | Rare |
| 1 | TopSpeed | 4 | 0.880000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 0.156000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.164000 | 400 | 10 | Common |
| 1 | Acceleration | 2 | 0.172000 | 600 | 2 | Rare |
| 1 | Strength | 0 | 0.860000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.880000 | 400 | 10 | Common |
| 1 | Strength | 2 | 0.900000 | 600 | 15 | Common |
| 1 | Handling | 0 | 0.200000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.200000 | 400 | 10 | Common |
| 1 | Grip | 0 | 0.660000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.690000 | 400 | 10 | Common |

### DRLR · KART_BLK2

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_BLK1 | 2 | KART_BLACK1 | 100 | 1 | 1 | 1 | 1 | 1 |
| KART_BLK2 | 3 | KART_BLACK2 | 100 | 1 | 1 | 1 | 1 | 1 |
| KART_BLK3 | 4 | KART_BLACK3 | 100 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.900000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.870000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 0.860000 | 400 | 15 | Common |
| 0 | TopSpeed | 3 | 0.850000 | 600 | 3 | Rare |
| 0 | TopSpeed | 4 | 0.840000 | 800 | 3 | Rare |
| 0 | TopSpeed | 5 | 0.830000 | 1000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.180000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.188000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.196000 | 400 | 2 | Rare |
| 0 | Strength | 0 | 0.810000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.830000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.850000 | 400 | 10 | Common |
| 0 | Strength | 3 | 0.870000 | 600 | 15 | Common |
| 0 | Handling | 0 | 0.200000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.200000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.200000 | 400 | 2 | Rare |
| 0 | Grip | 0 | 0.600000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.630000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.660000 | 400 | 10 | Common |
| 1 | TopSpeed | 0 | 0.820000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.810000 | 400 | 20 | Common |
| 1 | TopSpeed | 2 | 0.800000 | 600 | 4 | Rare |
| 1 | TopSpeed | 3 | 0.790000 | 800 | 4 | Rare |
| 1 | TopSpeed | 4 | 0.780000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 0.204000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.212000 | 400 | 20 | Common |
| 1 | Acceleration | 2 | 0.220000 | 600 | 4 | Rare |
| 1 | Strength | 0 | 0.890000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.910000 | 400 | 10 | Common |
| 1 | Handling | 0 | 0.200000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.200000 | 400 | 10 | Common |
| 1 | Grip | 0 | 0.660000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.690000 | 400 | 10 | Common |
| 1 | Grip | 2 | 0.720000 | 600 | 20 | Common |
| 2 | TopSpeed | 0 | 0.770000 | 400 | 1 | Common |
| 2 | TopSpeed | 1 | 0.760000 | 600 | 20 | Common |
| 2 | TopSpeed | 2 | 0.750000 | 800 | 4 | Rare |
| 2 | TopSpeed | 3 | 0.740000 | 1000 | 1 | Epic |
| 2 | Acceleration | 0 | 0.228000 | 400 | 1 | Common |
| 2 | Acceleration | 1 | 0.236000 | 600 | 15 | Common |
| 2 | Acceleration | 2 | 0.244000 | 800 | 20 | Common |
| 2 | Acceleration | 3 | 0.252000 | 1000 | 25 | Common |
| 2 | Acceleration | 4 | 0.260000 | 1500 | 4 | Rare |
| 2 | Strength | 0 | 0.930000 | 400 | 1 | Common |
| 2 | Strength | 1 | 0.950000 | 600 | 10 | Common |
| 2 | Handling | 0 | 0.200000 | 400 | 1 | Common |
| 2 | Handling | 1 | 0.200000 | 600 | 10 | Common |
| 2 | Grip | 0 | 0.720000 | 400 | 1 | Common |
| 2 | Grip | 1 | 0.750000 | 600 | 10 | Common |

### STYG · KART_PGR5

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_PGR5 | 3 | KART_PIGRALLY5 | 200 | 1 | 1 | 1 | 1 | 1 |
| KART_PGR5 | 4 | KART_PIGRALLY5 | 200 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.760000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.730000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 0.720000 | 400 | 2 | Rare |
| 0 | TopSpeed | 3 | 0.710000 | 600 | 15 | Common |
| 0 | TopSpeed | 4 | 0.700000 | 800 | 3 | Rare |
| 0 | TopSpeed | 5 | 0.690000 | 1000 | 15 | Common |
| 0 | TopSpeed | 6 | 0.680000 | 1500 | 20 | Common |
| 0 | TopSpeed | 7 | 0.670000 | 2000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.268000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.276000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.284000 | 400 | 2 | Rare |
| 0 | Acceleration | 3 | 0.292000 | 600 | 15 | Common |
| 0 | Acceleration | 4 | 0.300000 | 800 | 3 | Rare |
| 0 | Acceleration | 5 | 0.308000 | 1000 | 15 | Common |
| 0 | Strength | 0 | 0.820000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.840000 | 300 | 1 | Rare |
| 0 | Strength | 2 | 0.860000 | 400 | 10 | Common |
| 0 | Handling | 0 | 0.200000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.200000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.200000 | 400 | 10 | Common |
| 0 | Grip | 0 | 0.600000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.630000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.660000 | 400 | 1 | Rare |
| 1 | TopSpeed | 0 | 0.660000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.650000 | 400 | 20 | Common |
| 1 | TopSpeed | 2 | 0.640000 | 600 | 1 | Epic |
| 1 | Acceleration | 0 | 0.316000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.324000 | 400 | 4 | Rare |
| 1 | Acceleration | 2 | 0.332000 | 600 | 25 | Common |
| 1 | Acceleration | 3 | 0.340000 | 800 | 5 | Rare |
| 1 | Acceleration | 4 | 0.348000 | 1000 | 5 | Rare |
| 1 | Strength | 0 | 0.880000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.900000 | 400 | 15 | Common |
| 1 | Handling | 0 | 0.200000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.200000 | 400 | 15 | Common |
| 1 | Handling | 2 | 0.200000 | 600 | 4 | Rare |
| 1 | Grip | 0 | 0.660000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.690000 | 400 | 15 | Common |
| 1 | Grip | 2 | 0.720000 | 600 | 20 | Common |

### PTNK · KART_PNK4

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_PNK3 | 3 | KART_PINK3 | 500 | 1 | 1 | 1 | 1 | 1 |
| KART_PNK4 | 4 | KART_PINK4 | 500 | 1 | 1 | 1 | 1 | 1 |
| KART_PNK5 | 5 | KART_PINK5 | 500 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.660000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.630000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 0.620000 | 400 | 3 | Rare |
| 0 | TopSpeed | 3 | 0.610000 | 600 | 15 | Common |
| 0 | TopSpeed | 4 | 0.600000 | 800 | 3 | Rare |
| 0 | TopSpeed | 5 | 0.590000 | 1000 | 20 | Common |
| 0 | TopSpeed | 6 | 0.580000 | 1500 | 1 | Epic |
| 0 | Acceleration | 0 | 0.356000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.364000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.372000 | 400 | 2 | Rare |
| 0 | Acceleration | 3 | 0.380000 | 600 | 15 | Common |
| 0 | Acceleration | 4 | 0.388000 | 800 | 2 | Rare |
| 0 | Acceleration | 5 | 0.396000 | 1000 | 1 | Epic |
| 0 | Strength | 0 | 0.830000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.850000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.870000 | 400 | 10 | Common |
| 0 | Strength | 3 | 0.890000 | 600 | 10 | Common |
| 0 | Handling | 0 | 0.200000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.200000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.200000 | 400 | 2 | Rare |
| 0 | Grip | 0 | 0.660000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.630000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.660000 | 400 | 2 | Rare |
| 0 | Grip | 3 | 0.690000 | 600 | 10 | Common |
| 1 | TopSpeed | 0 | 0.570000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.560000 | 400 | 9 | Rare |
| 1 | TopSpeed | 2 | 0.550000 | 600 | 20 | Common |
| 1 | TopSpeed | 3 | 0.540000 | 800 | 25 | Common |
| 1 | TopSpeed | 4 | 0.530000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 0.404000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.412000 | 400 | 9 | Rare |
| 1 | Acceleration | 2 | 0.420000 | 600 | 20 | Common |
| 1 | Acceleration | 3 | 0.428000 | 800 | 25 | Common |
| 1 | Acceleration | 4 | 0.436000 | 1000 | 1 | Epic |
| 1 | Strength | 0 | 0.910000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.930000 | 400 | 20 | Common |
| 1 | Handling | 0 | 0.200000 | 300 | 1 | Common |
| 1 | Grip | 0 | 0.690000 | 300 | 1 | Common |
| 2 | TopSpeed | 0 | 0.520000 | 400 | 1 | Common |
| 2 | TopSpeed | 1 | 0.510000 | 600 | 8 | Rare |
| 2 | TopSpeed | 2 | 0.500000 | 800 | 20 | Common |
| 2 | TopSpeed | 3 | 0.490000 | 1000 | 20 | Common |
| 2 | TopSpeed | 4 | 0.480000 | 1500 | 1 | Epic |
| 2 | Acceleration | 0 | 0.444000 | 400 | 1 | Common |
| 2 | Acceleration | 1 | 0.452000 | 600 | 6 | Rare |
| 2 | Acceleration | 2 | 0.460000 | 800 | 1 | Epic |
| 2 | Strength | 0 | 0.950000 | 400 | 1 | Common |
| 2 | Strength | 1 | 0.970000 | 600 | 20 | Common |
| 2 | Strength | 2 | 0.990000 | 800 | 20 | Common |
| 2 | Handling | 0 | 0.200000 | 400 | 1 | Common |
| 2 | Handling | 1 | 0.200000 | 600 | 20 | Common |
| 2 | Grip | 0 | 0.690000 | 400 | 1 | Common |
| 2 | Grip | 1 | 0.720000 | 600 | 20 | Common |

### BGBM · KART_BLK4

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_BLK4 | 4 | KART_BLACK4 | 800 | 1 | 1 | 1 | 1 | 1 |
| KART_BLK5 | 5 | KART_BLACK5 | 800 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.500000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.470000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 0.460000 | 400 | 4 | Rare |
| 0 | TopSpeed | 3 | 0.450000 | 600 | 10 | Common |
| 0 | TopSpeed | 4 | 0.440000 | 800 | 4 | Rare |
| 0 | TopSpeed | 5 | 0.430000 | 1000 | 20 | Common |
| 0 | TopSpeed | 6 | 0.420000 | 1500 | 4 | Rare |
| 0 | TopSpeed | 7 | 0.410000 | 2000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.468000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.476000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.484000 | 400 | 4 | Rare |
| 0 | Acceleration | 3 | 0.492000 | 600 | 10 | Common |
| 0 | Acceleration | 4 | 0.500000 | 800 | 4 | Rare |
| 0 | Strength | 0 | 0.840000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.860000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.880000 | 400 | 10 | Common |
| 0 | Strength | 3 | 0.900000 | 600 | 10 | Common |
| 0 | Strength | 4 | 0.920000 | 800 | 10 | Common |
| 0 | Strength | 5 | 0.940000 | 1000 | 1 | Epic |
| 0 | Handling | 0 | 0.200000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.200000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.200000 | 400 | 10 | Common |
| 0 | Handling | 3 | 0.200000 | 600 | 10 | Common |
| 0 | Handling | 4 | 0.200000 | 800 | 10 | Common |
| 0 | Handling | 5 | 0.200000 | 1000 | 10 | Common |
| 0 | Grip | 0 | 0.600000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.630000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.660000 | 400 | 10 | Common |
| 0 | Grip | 3 | 0.690000 | 600 | 10 | Common |
| 0 | Grip | 4 | 0.720000 | 800 | 10 | Common |
| 0 | Grip | 5 | 0.750000 | 1000 | 10 | Common |
| 1 | TopSpeed | 0 | 0.400000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.390000 | 400 | 30 | Common |
| 1 | TopSpeed | 2 | 0.380000 | 600 | 12 | Rare |
| 1 | TopSpeed | 3 | 0.370000 | 800 | 50 | Common |
| 1 | TopSpeed | 4 | 0.360000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 0.508000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.516000 | 400 | 12 | Rare |
| 1 | Acceleration | 2 | 0.524000 | 600 | 30 | Common |
| 1 | Strength | 0 | 0.960000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.980000 | 400 | 30 | Common |
| 1 | Handling | 0 | 0.200000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.200000 | 400 | 30 | Common |
| 1 | Grip | 0 | 0.750000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.780000 | 400 | 30 | Common |
| 1 | Grip | 2 | 0.810000 | 600 | 30 | Common |

### IBLT · KART_RED4

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_RED4 | 5 | KART_RED4 | 1000 | 1 | 1 | 1 | 1 | 1 |
| KART_RED5 | 6 | KART_RED5 | 1000 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.380000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.350000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 0.340000 | 400 | 4 | Rare |
| 0 | TopSpeed | 3 | 0.330000 | 600 | 15 | Common |
| 0 | TopSpeed | 4 | 0.320000 | 800 | 5 | Rare |
| 0 | TopSpeed | 5 | 0.310000 | 1000 | 20 | Common |
| 0 | TopSpeed | 6 | 0.300000 | 1500 | 1 | Epic |
| 0 | TopSpeed | 7 | 0.290000 | 2000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.532000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.540000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.548000 | 400 | 4 | Rare |
| 0 | Acceleration | 3 | 0.556000 | 600 | 15 | Common |
| 0 | Acceleration | 4 | 0.564000 | 800 | 5 | Rare |
| 0 | Acceleration | 5 | 0.572000 | 1000 | 1 | Epic |
| 0 | Strength | 0 | 0.850000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.870000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.890000 | 400 | 4 | Rare |
| 0 | Strength | 3 | 0.910000 | 600 | 15 | Common |
| 0 | Strength | 4 | 0.930000 | 800 | 15 | Common |
| 0 | Strength | 5 | 0.950000 | 1000 | 20 | Common |
| 0 | Strength | 6 | 0.970000 | 1500 | 1 | Epic |
| 0 | Handling | 0 | 0.200000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.200000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.200000 | 400 | 4 | Rare |
| 0 | Handling | 3 | 0.200000 | 600 | 15 | Common |
| 0 | Handling | 4 | 0.200000 | 800 | 15 | Common |
| 0 | Handling | 5 | 0.200000 | 1000 | 20 | Common |
| 0 | Grip | 0 | 0.600000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.630000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.660000 | 400 | 4 | Rare |
| 0 | Grip | 3 | 0.690000 | 600 | 15 | Common |
| 0 | Grip | 4 | 0.720000 | 800 | 15 | Common |
| 0 | Grip | 5 | 0.750000 | 1000 | 20 | Common |
| 1 | TopSpeed | 0 | 0.280000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.270000 | 400 | 30 | Common |
| 1 | TopSpeed | 2 | 0.260000 | 600 | 16 | Rare |
| 1 | TopSpeed | 3 | 0.250000 | 800 | 30 | Common |
| 1 | TopSpeed | 4 | 0.240000 | 1000 | 1 | Epic |
| 1 | TopSpeed | 5 | 0.230000 | 1500 | 1 | Epic |
| 1 | Acceleration | 0 | 0.580000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.588000 | 400 | 30 | Common |
| 1 | Acceleration | 2 | 0.596000 | 600 | 12 | Rare |
| 1 | Acceleration | 3 | 0.604000 | 800 | 30 | Common |
| 1 | Acceleration | 4 | 0.612000 | 1000 | 1 | Epic |
| 1 | Acceleration | 5 | 0.620000 | 1500 | 1 | Epic |
| 1 | Strength | 0 | 0.980000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.990000 | 400 | 30 | Common |
| 1 | Handling | 0 | 0.200000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.200000 | 400 | 30 | Common |
| 1 | Handling | 2 | 0.200000 | 600 | 5 | Rare |
| 1 | Grip | 0 | 0.750000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.780000 | 400 | 30 | Common |
| 1 | Grip | 2 | 0.810000 | 600 | 5 | Rare |

### CRUN · KART_TER2

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_TER1 | 1 | KART_TERRENCE1 | 2 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 2 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.990000 | 300 | 1 | Rare |
| 0 | TopSpeed | 2 | 1.980000 | 400 | 10 | Common |
| 0 | TopSpeed | 3 | 1.970000 | 600 | 2 | Rare |
| 0 | TopSpeed | 4 | 1.960000 | 800 | 2 | Rare |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.560000 | 300 | 5 | Common |
| 0 | Acceleration | 2 | 0.620000 | 400 | 10 | Common |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 5 | Common |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.150000 | 300 | 5 | Common |
| 0 | Handling | 2 | 0.150000 | 400 | 1 | Rare |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.550000 | 300 | 5 | Common |
| 0 | Grip | 2 | 0.600000 | 400 | 1 | Rare |

### BBUG · KART_KNG1

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_KNG1 | 1 | KART_KINGPIG1 | 50 | 1 | 1 | 1 | 1 | 1 |
| KART_KNG2 | 2 | KART_KINGPIG2 | 50 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.950000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.940000 | 300 | 1 | Rare |
| 0 | TopSpeed | 2 | 1.930000 | 400 | 2 | Rare |
| 0 | TopSpeed | 3 | 1.920000 | 600 | 15 | Common |
| 0 | TopSpeed | 4 | 1.910000 | 800 | 1 | Epic |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.560000 | 300 | 5 | Common |
| 0 | Acceleration | 2 | 0.620000 | 400 | 10 | Common |
| 0 | Acceleration | 3 | 0.680000 | 600 | 2 | Rare |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 5 | Common |
| 0 | Strength | 2 | 0.920000 | 400 | 10 | Common |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.150000 | 300 | 5 | Common |
| 0 | Handling | 2 | 0.150000 | 400 | 10 | Common |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.550000 | 300 | 5 | Common |
| 0 | Grip | 2 | 0.600000 | 400 | 2 | Rare |
| 1 | TopSpeed | 0 | 1.900000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.895000 | 400 | 10 | Common |
| 1 | TopSpeed | 2 | 1.890000 | 600 | 2 | Rare |
| 1 | TopSpeed | 3 | 1.885000 | 800 | 2 | Rare |
| 1 | TopSpeed | 4 | 1.880000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 0.740000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.800000 | 400 | 10 | Common |
| 1 | Acceleration | 2 | 0.860000 | 600 | 1 | Rare |
| 1 | Acceleration | 3 | 0.920000 | 800 | 2 | Rare |
| 1 | Strength | 0 | 0.930000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.940000 | 400 | 10 | Common |
| 1 | Strength | 2 | 0.950000 | 600 | 15 | Common |
| 1 | Handling | 0 | 0.150000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.150000 | 400 | 10 | Common |
| 1 | Grip | 0 | 0.650000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.700000 | 400 | 10 | Common |

### CSTR · KART_BLU1

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_BLU1 | 2 | KART_BLUEBIRD1 | 100 | 1 | 1 | 1 | 1 | 1 |
| KART_BLU2 | 3 | KART_BLUEBIRD2 | 100 | 1 | 1 | 1 | 1 | 1 |
| KART_BLU3 | 4 | KART_BLUEBIRD3 | 100 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.900000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.890000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 1.880000 | 400 | 10 | Common |
| 0 | TopSpeed | 3 | 1.870000 | 600 | 3 | Rare |
| 0 | TopSpeed | 4 | 1.860000 | 800 | 3 | Rare |
| 0 | TopSpeed | 5 | 1.850000 | 1000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.560000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.620000 | 400 | 2 | Rare |
| 0 | Acceleration | 3 | 0.680000 | 600 | 10 | Common |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.920000 | 400 | 10 | Common |
| 0 | Strength | 3 | 0.930000 | 600 | 10 | Common |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.150000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.150000 | 400 | 2 | Rare |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.550000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.600000 | 400 | 10 | Common |
| 1 | TopSpeed | 0 | 1.845000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.840000 | 400 | 20 | Common |
| 1 | TopSpeed | 2 | 1.835000 | 600 | 3 | Rare |
| 1 | TopSpeed | 3 | 1.830000 | 800 | 4 | Rare |
| 1 | TopSpeed | 4 | 1.825000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 0.740000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.800000 | 400 | 20 | Common |
| 1 | Acceleration | 2 | 0.860000 | 600 | 3 | Rare |
| 1 | Strength | 0 | 0.940000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.950000 | 400 | 10 | Common |
| 1 | Handling | 0 | 0.150000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.150000 | 400 | 10 | Common |
| 1 | Handling | 2 | 0.150000 | 600 | 15 | Common |
| 1 | Grip | 0 | 0.650000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.700000 | 400 | 10 | Common |
| 1 | Grip | 2 | 0.750000 | 600 | 15 | Common |
| 2 | TopSpeed | 0 | 1.820000 | 400 | 1 | Common |
| 2 | TopSpeed | 1 | 1.815000 | 600 | 20 | Common |
| 2 | TopSpeed | 2 | 1.810000 | 800 | 4 | Rare |
| 2 | TopSpeed | 3 | 1.805000 | 1000 | 1 | Epic |
| 2 | Acceleration | 0 | 0.920000 | 400 | 1 | Common |
| 2 | Acceleration | 1 | 0.980000 | 600 | 15 | Common |
| 2 | Acceleration | 2 | 1.040000 | 800 | 15 | Common |
| 2 | Acceleration | 3 | 1.100000 | 1000 | 20 | Common |
| 2 | Acceleration | 4 | 1.160000 | 1500 | 4 | Rare |
| 2 | Strength | 0 | 0.960000 | 400 | 1 | Common |
| 2 | Strength | 1 | 0.970000 | 600 | 10 | Common |
| 2 | Handling | 0 | 0.150000 | 400 | 1 | Common |
| 2 | Handling | 1 | 0.150000 | 600 | 10 | Common |
| 2 | Grip | 0 | 0.800000 | 400 | 1 | Common |
| 2 | Grip | 1 | 0.850000 | 600 | 10 | Common |
| 2 | Grip | 2 | 0.900000 | 800 | 10 | Common |

### BBRN · KART_TER4

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_TER4 | 3 | KART_TERRENCE4 | 200 | 1 | 1 | 1 | 1 | 1 |
| KART_TER5 | 4 | KART_TERRENCE5 | 200 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.850000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.840000 | 300 | 2 | Rare |
| 0 | TopSpeed | 2 | 1.830000 | 400 | 2 | Rare |
| 0 | TopSpeed | 3 | 1.820000 | 600 | 10 | Common |
| 0 | TopSpeed | 4 | 1.810000 | 800 | 2 | Rare |
| 0 | TopSpeed | 5 | 1.800000 | 1000 | 15 | Common |
| 0 | TopSpeed | 6 | 1.795000 | 1500 | 1 | Epic |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.560000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.620000 | 400 | 2 | Rare |
| 0 | Acceleration | 3 | 0.680000 | 600 | 10 | Common |
| 0 | Acceleration | 4 | 0.740000 | 800 | 2 | Rare |
| 0 | Acceleration | 5 | 0.800000 | 1000 | 15 | Common |
| 0 | Acceleration | 6 | 0.860000 | 1500 | 3 | Rare |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.920000 | 400 | 10 | Common |
| 0 | Strength | 3 | 0.930000 | 600 | 10 | Common |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Rare |
| 0 | Handling | 1 | 0.150000 | 300 | 1 | Common |
| 0 | Handling | 2 | 0.150000 | 400 | 10 | Common |
| 0 | Handling | 3 | 0.150000 | 600 | 10 | Common |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.550000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.600000 | 400 | 10 | Common |
| 1 | TopSpeed | 0 | 1.790000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.785000 | 400 | 25 | Common |
| 1 | TopSpeed | 2 | 1.780000 | 600 | 1 | Epic |
| 1 | Acceleration | 0 | 0.920000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.980000 | 400 | 4 | Rare |
| 1 | Acceleration | 2 | 1.040000 | 600 | 20 | Common |
| 1 | Acceleration | 3 | 1.100000 | 800 | 25 | Common |
| 1 | Acceleration | 4 | 1.160000 | 1000 | 25 | Common |
| 1 | Strength | 0 | 0.940000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.950000 | 400 | 15 | Common |
| 1 | Handling | 0 | 0.150000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.150000 | 400 | 15 | Common |
| 1 | Handling | 2 | 0.150000 | 600 | 20 | Common |
| 1 | Grip | 0 | 0.650000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.700000 | 400 | 15 | Common |
| 1 | Grip | 2 | 0.750000 | 600 | 20 | Common |

### PBOX · KART_BLU4

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_BLU4 | 4 | KART_BLUEBIRD4 | 500 | 1 | 1 | 1 | 1 | 1 |
| KART_BLU5 | 5 | KART_BLUEBIRD5 | 500 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.750000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.740000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 1.730000 | 400 | 4 | Rare |
| 0 | TopSpeed | 3 | 1.720000 | 600 | 20 | Common |
| 0 | TopSpeed | 4 | 1.710000 | 800 | 4 | Rare |
| 0 | TopSpeed | 5 | 1.700000 | 1000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.560000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.620000 | 400 | 4 | Rare |
| 0 | Acceleration | 3 | 0.680000 | 600 | 20 | Common |
| 0 | Acceleration | 4 | 0.740000 | 800 | 4 | Rare |
| 0 | Acceleration | 5 | 0.800000 | 1000 | 1 | Epic |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.920000 | 400 | 10 | Common |
| 0 | Strength | 3 | 0.930000 | 600 | 15 | Common |
| 0 | Strength | 4 | 0.940000 | 800 | 15 | Common |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.150000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.150000 | 400 | 10 | Common |
| 0 | Handling | 3 | 0.150000 | 600 | 15 | Common |
| 0 | Handling | 4 | 0.150000 | 800 | 15 | Common |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.550000 | 300 | 2 | Rare |
| 0 | Grip | 2 | 0.600000 | 400 | 10 | Common |
| 0 | Grip | 3 | 0.650000 | 600 | 15 | Common |
| 0 | Grip | 4 | 0.700000 | 800 | 15 | Common |
| 0 | Grip | 5 | 0.750000 | 1000 | 2 | Rare |
| 1 | TopSpeed | 0 | 1.695000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.690000 | 400 | 30 | Common |
| 1 | TopSpeed | 2 | 1.685000 | 600 | 12 | Rare |
| 1 | TopSpeed | 3 | 1.680000 | 800 | 50 | Common |
| 1 | TopSpeed | 4 | 1.675000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 0.860000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.920000 | 400 | 12 | Rare |
| 1 | Acceleration | 2 | 0.980000 | 600 | 30 | Common |
| 1 | Acceleration | 3 | 1.040000 | 800 | 30 | Common |
| 1 | Strength | 0 | 0.950000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.960000 | 400 | 20 | Common |
| 1 | Handling | 0 | 0.150000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.150000 | 400 | 20 | Common |
| 1 | Grip | 0 | 0.800000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.850000 | 400 | 20 | Common |
| 1 | Grip | 2 | 0.900000 | 600 | 30 | Common |

### RSNT · KART_KNG4

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_KNG3 | 3 | KART_KINGPIG3 | 800 | 1 | 1 | 1 | 1 | 1 |
| KART_KNG4 | 4 | KART_KINGPIG4 | 800 | 1 | 1 | 1 | 1 | 1 |
| KART_KNG5 | 5 | KART_KINGPIG5 | 800 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.800000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.790000 | 300 | 15 | Common |
| 0 | TopSpeed | 2 | 1.780000 | 400 | 2 | Rare |
| 0 | TopSpeed | 3 | 1.770000 | 600 | 20 | Common |
| 0 | TopSpeed | 4 | 1.760000 | 800 | 2 | Rare |
| 0 | TopSpeed | 5 | 1.750000 | 1000 | 30 | Common |
| 0 | TopSpeed | 6 | 1.745000 | 1500 | 1 | Epic |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.560000 | 300 | 15 | Common |
| 0 | Acceleration | 2 | 0.620000 | 400 | 2 | Rare |
| 0 | Acceleration | 3 | 0.680000 | 600 | 20 | Common |
| 0 | Acceleration | 4 | 0.740000 | 800 | 2 | Rare |
| 0 | Acceleration | 5 | 0.800000 | 1000 | 2 | Rare |
| 0 | Acceleration | 6 | 0.860000 | 1500 | 1 | Epic |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.920000 | 400 | 10 | Common |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.150000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.150000 | 400 | 1 | Rare |
| 0 | Handling | 3 | 0.150000 | 600 | 1 | Rare |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.550000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.600000 | 400 | 1 | Rare |
| 0 | Grip | 3 | 0.650000 | 600 | 1 | Rare |
| 1 | TopSpeed | 0 | 1.740000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.735000 | 400 | 8 | Rare |
| 1 | TopSpeed | 2 | 1.730000 | 600 | 25 | Common |
| 1 | TopSpeed | 3 | 1.725000 | 800 | 1 | Epic |
| 1 | Acceleration | 0 | 0.920000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.980000 | 400 | 8 | Rare |
| 1 | Acceleration | 2 | 1.040000 | 600 | 20 | Common |
| 1 | Acceleration | 3 | 1.100000 | 800 | 1 | Epic |
| 1 | Strength | 0 | 0.930000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.940000 | 400 | 15 | Common |
| 1 | Strength | 2 | 0.950000 | 600 | 20 | Common |
| 1 | Handling | 0 | 0.150000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.150000 | 400 | 15 | Common |
| 1 | Handling | 2 | 0.150000 | 600 | 20 | Common |
| 1 | Grip | 0 | 0.700000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.750000 | 400 | 15 | Common |
| 2 | TopSpeed | 0 | 1.720000 | 400 | 1 | Common |
| 2 | TopSpeed | 1 | 1.715000 | 600 | 8 | Rare |
| 2 | TopSpeed | 2 | 1.710000 | 800 | 20 | Common |
| 2 | TopSpeed | 3 | 1.705000 | 1000 | 25 | Common |
| 2 | TopSpeed | 4 | 1.700000 | 1500 | 1 | Epic |
| 2 | Acceleration | 0 | 1.160000 | 400 | 1 | Common |
| 2 | Acceleration | 1 | 1.220000 | 600 | 6 | Rare |
| 2 | Acceleration | 2 | 1.280000 | 800 | 1 | Epic |
| 2 | Strength | 0 | 0.960000 | 400 | 1 | Common |
| 2 | Strength | 1 | 0.970000 | 600 | 15 | Common |
| 2 | Strength | 2 | 0.980000 | 800 | 20 | Common |
| 2 | Handling | 0 | 0.150000 | 400 | 1 | Common |
| 2 | Handling | 1 | 0.150000 | 600 | 15 | Common |
| 2 | Handling | 2 | 0.150000 | 800 | 20 | Common |
| 2 | Grip | 0 | 0.800000 | 400 | 1 | Common |
| 2 | Grip | 1 | 0.850000 | 600 | 15 | Common |

### PNXS · KART_HBG5

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_HGB5 | 5 | KART_HALBUGGY5 | 1000 | 1 | 1 | 1 | 1 | 1 |
| KART_HGB5 | 6 | KART_HALBUGGY5 | 1000 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.700000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.690000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 1.680000 | 400 | 4 | Rare |
| 0 | TopSpeed | 3 | 1.670000 | 600 | 20 | Common |
| 0 | TopSpeed | 4 | 1.660000 | 800 | 4 | Rare |
| 0 | TopSpeed | 5 | 1.650000 | 1000 | 30 | Common |
| 0 | TopSpeed | 6 | 1.645000 | 1500 | 1 | Epic |
| 0 | TopSpeed | 7 | 1.640000 | 2000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.560000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.620000 | 400 | 4 | Rare |
| 0 | Acceleration | 3 | 0.680000 | 600 | 20 | Common |
| 0 | Acceleration | 4 | 0.740000 | 800 | 4 | Rare |
| 0 | Acceleration | 5 | 0.800000 | 1000 | 1 | Epic |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.920000 | 400 | 4 | Rare |
| 0 | Strength | 3 | 0.930000 | 600 | 10 | Common |
| 0 | Strength | 4 | 0.940000 | 800 | 15 | Common |
| 0 | Strength | 5 | 0.950000 | 1000 | 15 | Common |
| 0 | Strength | 6 | 0.960000 | 1500 | 1 | Epic |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.150000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.150000 | 400 | 4 | Rare |
| 0 | Handling | 3 | 0.150000 | 600 | 10 | Common |
| 0 | Handling | 4 | 0.150000 | 800 | 15 | Common |
| 0 | Handling | 5 | 0.150000 | 1000 | 15 | Common |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.550000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.600000 | 400 | 4 | Rare |
| 0 | Grip | 3 | 0.650000 | 600 | 10 | Common |
| 0 | Grip | 4 | 0.700000 | 800 | 15 | Common |
| 0 | Grip | 5 | 0.750000 | 1000 | 15 | Common |
| 0 | Grip | 6 | 0.800000 | 1500 | 20 | Common |
| 1 | TopSpeed | 0 | 1.635000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.630000 | 400 | 30 | Common |
| 1 | TopSpeed | 2 | 1.625000 | 600 | 10 | Rare |
| 1 | TopSpeed | 3 | 1.620000 | 800 | 30 | Common |
| 1 | TopSpeed | 4 | 1.615000 | 1000 | 1 | Epic |
| 1 | TopSpeed | 5 | 1.610000 | 1500 | 1 | Epic |
| 1 | Acceleration | 0 | 0.860000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.920000 | 400 | 30 | Common |
| 1 | Acceleration | 2 | 0.980000 | 600 | 10 | Rare |
| 1 | Acceleration | 3 | 1.040000 | 800 | 30 | Common |
| 1 | Acceleration | 4 | 1.100000 | 1000 | 1 | Epic |
| 1 | Acceleration | 5 | 1.160000 | 1500 | 1 | Epic |
| 1 | Strength | 0 | 0.970000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.980000 | 400 | 30 | Common |
| 1 | Handling | 0 | 0.150000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.150000 | 400 | 30 | Common |
| 1 | Handling | 2 | 0.150000 | 600 | 6 | Rare |
| 1 | Handling | 3 | 0.150000 | 800 | 30 | Common |
| 1 | Grip | 0 | 0.850000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.900000 | 400 | 30 | Common |
| 1 | Grip | 2 | 0.950000 | 600 | 30 | Common |

### TGRR · POWERUP_TARGETCAR

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TUTORIAL_1 | 1 | KART_TARGET_ROCKYROAD5 | 0 | 0 | 0 | 0 | 0 | NO_ENCONTRADO_EN_ARCHIVOS |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=NO_ENCONTRADO_EN_ARCHIVOS

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1 | 100 | 1 | Common |
| 0 | Acceleration | 0 | 1 | 100 | 1 | Common |
| 0 | Strength | 0 | 1 | 100 | 1 | Common |
| 0 | Handling | 0 | 1 | 100 | 1 | Common |
| 0 | Grip | 0 | 1 | 100 | 1 | Common |

### HGDR · KART_MST2

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_MST1 | 1 | KART_MOUSTACHE1 | 2 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.740000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.723000 | 300 | 2 | Rare |
| 0 | TopSpeed | 2 | 1.706000 | 400 | 10 | Common |
| 0 | TopSpeed | 3 | 1.689000 | 600 | 2 | Rare |
| 0 | Acceleration | 0 | 0.800000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.850000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.900000 | 400 | 10 | Common |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 5 | Common |
| 0 | Handling | 0 | 0.350000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.350000 | 300 | 5 | Common |
| 0 | Handling | 2 | 0.350000 | 400 | 1 | Rare |
| 0 | Handling | 3 | 0.350000 | 600 | 1 | Rare |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 5 | Common |

### SCSR · KART_WHT2

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_WHT1 | 1 | KART_WHITE1 | 50 | 1 | 1 | 1 | 1 | 1 |
| KART_WHT2 | 2 | KART_WHITE2 | 50 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.723000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.672000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 1.655000 | 400 | 2 | Rare |
| 0 | TopSpeed | 3 | 1.638000 | 600 | 2 | Rare |
| 0 | TopSpeed | 4 | 1.621000 | 800 | 2 | Rare |
| 0 | TopSpeed | 5 | 1.604000 | 1000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.800000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.850000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.900000 | 400 | 10 | Common |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 10 | Common |
| 0 | Handling | 0 | 0.350000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.350000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.350000 | 400 | 10 | Common |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 10 | Common |
| 1 | TopSpeed | 0 | 1.587000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.570000 | 400 | 10 | Common |
| 1 | TopSpeed | 2 | 1.553000 | 600 | 2 | Rare |
| 1 | TopSpeed | 3 | 1.536000 | 800 | 3 | Rare |
| 1 | TopSpeed | 4 | 1.519000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 0.950000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 1 | 400 | 10 | Common |
| 1 | Acceleration | 2 | 1.050000 | 600 | 2 | Rare |
| 1 | Strength | 0 | 0.920000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.930000 | 400 | 10 | Common |
| 1 | Strength | 2 | 0.940000 | 600 | 15 | Common |
| 1 | Handling | 0 | 0.350000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.350000 | 400 | 10 | Common |
| 1 | Grip | 0 | 0.500000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.500000 | 400 | 10 | Common |

### WWND · KART_ORN1

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_ORN1 | 2 | KART_ORANGE1 | 100 | 1 | 1 | 1 | 1 | 1 |
| KART_ORN2 | 3 | KART_ORANGE2 | 100 | 1 | 1 | 1 | 1 | 1 |
| KART_ORN3 | 4 | KART_ORANGE3 | 100 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.553000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.502000 | 300 | 15 | Common |
| 0 | TopSpeed | 2 | 1.485000 | 400 | 15 | Common |
| 0 | TopSpeed | 3 | 1.468000 | 600 | 3 | Rare |
| 0 | TopSpeed | 4 | 1.451000 | 800 | 3 | Rare |
| 0 | TopSpeed | 5 | 1.434000 | 1000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.800000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.850000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.900000 | 400 | 2 | Rare |
| 0 | Acceleration | 3 | 0.950000 | 600 | 15 | Common |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.920000 | 400 | 15 | Common |
| 0 | Handling | 0 | 0.350000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.350000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.350000 | 400 | 2 | Rare |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 10 | Common |
| 1 | TopSpeed | 0 | 1.417000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.400000 | 400 | 20 | Common |
| 1 | TopSpeed | 2 | 1.383000 | 600 | 4 | Rare |
| 1 | TopSpeed | 3 | 1.366000 | 800 | 4 | Rare |
| 1 | TopSpeed | 4 | 1.349000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 1 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 1.050000 | 400 | 20 | Common |
| 1 | Acceleration | 2 | 1.100000 | 600 | 4 | Rare |
| 1 | Strength | 0 | 0.930000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.940000 | 400 | 10 | Common |
| 1 | Strength | 2 | 0.950000 | 600 | 20 | Common |
| 1 | Handling | 0 | 0.350000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.350000 | 400 | 10 | Common |
| 1 | Grip | 0 | 0.500000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.500000 | 400 | 10 | Common |
| 2 | TopSpeed | 0 | 1.332000 | 400 | 1 | Common |
| 2 | TopSpeed | 1 | 1.315000 | 600 | 20 | Common |
| 2 | TopSpeed | 2 | 1.298000 | 800 | 4 | Rare |
| 2 | TopSpeed | 3 | 1.281000 | 1000 | 1 | Epic |
| 2 | Acceleration | 0 | 1.150000 | 400 | 1 | Common |
| 2 | Acceleration | 1 | 1.200000 | 600 | 15 | Common |
| 2 | Acceleration | 2 | 1.250000 | 800 | 20 | Common |
| 2 | Acceleration | 3 | 1.300000 | 1000 | 25 | Common |
| 2 | Acceleration | 4 | 1.350000 | 1500 | 4 | Rare |
| 2 | Strength | 0 | 0.960000 | 400 | 1 | Common |
| 2 | Strength | 1 | 0.970000 | 600 | 10 | Common |
| 2 | Handling | 0 | 0.350000 | 400 | 1 | Common |
| 2 | Handling | 1 | 0.350000 | 600 | 10 | Common |
| 2 | Grip | 0 | 0.500000 | 400 | 1 | Common |
| 2 | Grip | 1 | 0.500000 | 600 | 10 | Common |

### BRLR · KART_MST3

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_MST4 | 3 | KART_MOUSTACHE4 | 200 | 1 | 1 | 1 | 1 | 1 |
| KART_MST5 | 4 | KART_MOUSTACHE5 | 200 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.315000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.264000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 1.247000 | 400 | 2 | Rare |
| 0 | TopSpeed | 3 | 1.230000 | 600 | 15 | Common |
| 0 | TopSpeed | 4 | 1.213000 | 800 | 3 | Rare |
| 0 | TopSpeed | 5 | 1.196000 | 1000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.800000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.850000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.900000 | 400 | 2 | Rare |
| 0 | Acceleration | 3 | 0.950000 | 600 | 15 | Common |
| 0 | Acceleration | 4 | 1 | 800 | 3 | Rare |
| 0 | Acceleration | 5 | 1.050000 | 1000 | 20 | Common |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 2 | Rare |
| 0 | Strength | 2 | 0.920000 | 400 | 10 | Common |
| 0 | Handling | 0 | 0.350000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.350000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.350000 | 400 | 10 | Common |
| 0 | Handling | 3 | 0.350000 | 600 | 10 | Common |
| 0 | Handling | 4 | 0.350000 | 800 | 10 | Common |
| 0 | Handling | 5 | 0.350000 | 1000 | 10 | Common |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 10 | Common |
| 1 | TopSpeed | 0 | 1.179000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.162000 | 400 | 20 | Common |
| 1 | TopSpeed | 2 | 1.145000 | 600 | 20 | Common |
| 1 | TopSpeed | 3 | 1.128000 | 800 | 20 | Common |
| 1 | TopSpeed | 4 | 1.111000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 1.100000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 1.150000 | 400 | 4 | Rare |
| 1 | Acceleration | 2 | 1.200000 | 600 | 25 | Common |
| 1 | Strength | 0 | 0.930000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.940000 | 400 | 15 | Common |
| 1 | Strength | 2 | 0.950000 | 600 | 15 | Common |
| 1 | Handling | 0 | 0.350000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.350000 | 400 | 15 | Common |
| 1 | Grip | 0 | 0.500000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.500000 | 400 | 15 | Common |

### TTMP · KART_WHT4

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_WHT3 | 3 | KART_WHITE3 | 500 | 1 | 1 | 1 | 1 | 1 |
| KART_WHT4 | 4 | KART_WHITE4 | 500 | 1 | 1 | 1 | 1 | 1 |
| KART_WHT5 | 5 | KART_WHITE5 | 500 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.145000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.094000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 1.077000 | 400 | 3 | Rare |
| 0 | TopSpeed | 3 | 1.060000 | 600 | 15 | Common |
| 0 | TopSpeed | 4 | 1.043000 | 800 | 3 | Rare |
| 0 | TopSpeed | 5 | 1.026000 | 1000 | 20 | Common |
| 0 | TopSpeed | 6 | 1.009000 | 1500 | 1 | Epic |
| 0 | Acceleration | 0 | 0.800000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.850000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.900000 | 400 | 3 | Rare |
| 0 | Acceleration | 3 | 0.950000 | 600 | 15 | Common |
| 0 | Acceleration | 4 | 1 | 800 | 3 | Rare |
| 0 | Acceleration | 5 | 1.050000 | 1000 | 1 | Epic |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 10 | Common |
| 0 | Handling | 0 | 0.350000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.350000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.350000 | 400 | 2 | Rare |
| 0 | Handling | 3 | 0.350000 | 600 | 2 | Rare |
| 0 | Handling | 4 | 0.350000 | 800 | 2 | Rare |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.500000 | 400 | 2 | Rare |
| 1 | TopSpeed | 0 | 0.992000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.975000 | 400 | 8 | Rare |
| 1 | TopSpeed | 2 | 0.958000 | 600 | 20 | Common |
| 1 | TopSpeed | 3 | 0.941000 | 800 | 1 | Epic |
| 1 | Acceleration | 0 | 1.100000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 1.150000 | 400 | 8 | Rare |
| 1 | Acceleration | 2 | 1.200000 | 600 | 20 | Common |
| 1 | Acceleration | 3 | 1.250000 | 800 | 1 | Epic |
| 1 | Strength | 0 | 0.920000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.930000 | 400 | 20 | Common |
| 1 | Handling | 0 | 0.350000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.350000 | 400 | 20 | Common |
| 1 | Handling | 2 | 0.350000 | 600 | 20 | Common |
| 1 | Grip | 0 | 0.500000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.500000 | 400 | 20 | Common |
| 2 | TopSpeed | 0 | 0.924000 | 400 | 1 | Common |
| 2 | TopSpeed | 1 | 0.907000 | 600 | 8 | Rare |
| 2 | TopSpeed | 2 | 0.890000 | 800 | 20 | Common |
| 2 | TopSpeed | 3 | 0.873000 | 1000 | 30 | Common |
| 2 | TopSpeed | 4 | 0.856000 | 1500 | 1 | Epic |
| 2 | Acceleration | 0 | 1.300000 | 400 | 1 | Common |
| 2 | Acceleration | 1 | 1.350000 | 600 | 6 | Rare |
| 2 | Acceleration | 2 | 1.400000 | 800 | 1 | Epic |
| 2 | Strength | 0 | 0.940000 | 400 | 1 | Common |
| 2 | Strength | 1 | 0.950000 | 600 | 20 | Common |
| 2 | Strength | 2 | 0.960000 | 800 | 20 | Common |
| 2 | Handling | 0 | 0.350000 | 400 | 1 | Common |
| 2 | Handling | 1 | 0.350000 | 600 | 20 | Common |
| 2 | Grip | 0 | 0.500000 | 400 | 1 | Common |
| 2 | Grip | 1 | 0.500000 | 600 | 20 | Common |

### KKYK · KART_ORN3

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_ORN4 | 4 | KART_ORANGE4 | 800 | 1 | 1 | 1 | 1 | 1 |
| KART_ORN5 | 5 | KART_ORANGE5 | 800 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.890000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.839000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 0.822000 | 400 | 4 | Rare |
| 0 | TopSpeed | 3 | 0.805000 | 600 | 20 | Common |
| 0 | TopSpeed | 4 | 0.788000 | 800 | 4 | Rare |
| 0 | TopSpeed | 5 | 0.771000 | 1000 | 20 | Common |
| 0 | TopSpeed | 6 | 0.754000 | 1500 | 1 | Epic |
| 0 | Acceleration | 0 | 0.800000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.850000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.900000 | 400 | 4 | Rare |
| 0 | Acceleration | 3 | 0.950000 | 600 | 20 | Common |
| 0 | Acceleration | 4 | 1 | 800 | 4 | Rare |
| 0 | Acceleration | 5 | 1.050000 | 1000 | 4 | Rare |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.920000 | 400 | 10 | Common |
| 0 | Strength | 3 | 0.930000 | 600 | 10 | Common |
| 0 | Strength | 4 | 0.940000 | 800 | 10 | Common |
| 0 | Handling | 0 | 0.350000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.350000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.350000 | 400 | 10 | Common |
| 0 | Handling | 3 | 0.350000 | 600 | 10 | Common |
| 0 | Handling | 4 | 0.350000 | 800 | 10 | Common |
| 0 | Handling | 5 | 0.350000 | 1000 | 10 | Common |
| 0 | Handling | 6 | 0.350000 | 1500 | 10 | Common |
| 0 | Handling | 7 | 0.350000 | 2000 | 1 | Epic |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.500000 | 400 | 10 | Common |
| 1 | TopSpeed | 0 | 0.737000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.720000 | 400 | 30 | Common |
| 1 | TopSpeed | 2 | 0.703000 | 600 | 12 | Rare |
| 1 | TopSpeed | 3 | 0.686000 | 800 | 50 | Common |
| 1 | TopSpeed | 4 | 0.669000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 1.100000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 1.150000 | 400 | 12 | Rare |
| 1 | Acceleration | 2 | 1.200000 | 600 | 30 | Common |
| 1 | Strength | 0 | 0.950000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.960000 | 400 | 30 | Common |
| 1 | Strength | 2 | 0.970000 | 600 | 30 | Common |
| 1 | Handling | 0 | 0.350000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.350000 | 400 | 30 | Common |
| 1 | Grip | 0 | 0.500000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.500000 | 400 | 30 | Common |

### AGTR · KART_RDJ5

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_RDJ5 | 5 | KART_REDJET5 | 1000 | 1 | 1 | 1 | 1 | 1 |
| KART_RDJ5 | 6 | KART_REDJET5 | 1000 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.703000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.652000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 0.635000 | 400 | 4 | Rare |
| 0 | TopSpeed | 3 | 0.618000 | 600 | 20 | Common |
| 0 | TopSpeed | 4 | 0.601000 | 800 | 6 | Rare |
| 0 | TopSpeed | 5 | 0.584000 | 1000 | 30 | Common |
| 0 | TopSpeed | 6 | 0.567000 | 1500 | 1 | Epic |
| 0 | TopSpeed | 7 | 0.550000 | 2000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.800000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.850000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.900000 | 400 | 4 | Rare |
| 0 | Acceleration | 3 | 0.950000 | 600 | 20 | Common |
| 0 | Acceleration | 4 | 1 | 800 | 6 | Rare |
| 0 | Acceleration | 5 | 1.050000 | 1000 | 1 | Epic |
| 0 | Strength | 0 | 0.900000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.910000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.920000 | 400 | 4 | Rare |
| 0 | Strength | 3 | 0.930000 | 600 | 15 | Common |
| 0 | Strength | 4 | 0.940000 | 800 | 15 | Common |
| 0 | Strength | 5 | 0.950000 | 1000 | 20 | Common |
| 0 | Strength | 6 | 0.960000 | 1500 | 1 | Epic |
| 0 | Handling | 0 | 0.350000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.350000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.350000 | 400 | 4 | Rare |
| 0 | Handling | 3 | 0.350000 | 600 | 15 | Common |
| 0 | Handling | 4 | 0.350000 | 800 | 15 | Common |
| 0 | Handling | 5 | 0.350000 | 1000 | 20 | Common |
| 0 | Handling | 6 | 0.350000 | 1500 | 20 | Common |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.500000 | 400 | 4 | Rare |
| 1 | TopSpeed | 0 | 0.533000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.516000 | 400 | 30 | Common |
| 1 | TopSpeed | 2 | 0.499000 | 600 | 16 | Rare |
| 1 | TopSpeed | 3 | 0.482000 | 800 | 30 | Common |
| 1 | TopSpeed | 4 | 0.465000 | 1000 | 1 | Epic |
| 1 | TopSpeed | 5 | 0.448000 | 1500 | 1 | Epic |
| 1 | TopSpeed | 6 | 0.431000 | 2000 | 1 | Epic |
| 1 | Acceleration | 0 | 1.100000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 1.150000 | 400 | 30 | Common |
| 1 | Acceleration | 2 | 1.200000 | 600 | 12 | Rare |
| 1 | Acceleration | 3 | 1.250000 | 800 | 30 | Common |
| 1 | Acceleration | 4 | 1.300000 | 1000 | 1 | Epic |
| 1 | Strength | 0 | 0.970000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.980000 | 400 | 30 | Common |
| 1 | Handling | 0 | 0.350000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.350000 | 400 | 30 | Common |
| 1 | Handling | 2 | 0.350000 | 600 | 10 | Rare |
| 1 | Grip | 0 | 0.500000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.500000 | 400 | 30 | Common |

### TGAR · POWERUP_TARGETCAR

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TUTORIAL_1 | 1 | KART_TARGET_AIR5 | 0 | 0 | 0 | 0 | 0 | NO_ENCONTRADO_EN_ARCHIVOS |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=NO_ENCONTRADO_EN_ARCHIVOS

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1 | 100 | 1 | Common |
| 0 | Acceleration | 0 | 1 | 100 | 1 | Common |
| 0 | Strength | 0 | 1 | 100 | 1 | Common |
| 0 | Handling | 0 | 1 | 100 | 1 | Common |
| 0 | Grip | 0 | 1 | 100 | 1 | Common |

### BBQK · KART_GRN2

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_GRN1 | 1 | KART_GREEN1 | 2 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.100000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.100000 | 300 | 1 | Rare |
| 0 | TopSpeed | 2 | 0.990000 | 400 | 10 | Common |
| 0 | TopSpeed | 3 | 0.980000 | 600 | 2 | Rare |
| 0 | TopSpeed | 4 | 0.970000 | 800 | 2 | Rare |
| 0 | Acceleration | 0 | 5 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 5 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 5 | 400 | 10 | Common |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.990000 | 300 | 5 | Common |
| 0 | Strength | 2 | 0.990000 | 400 | 1 | Rare |
| 0 | Handling | 0 | 0.120000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.120000 | 300 | 5 | Common |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 5 | Common |

### CWGN · KART_HLM2

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_HLM1 | 1 | KART_HELMETPIG1 | 50 | 1 | 1 | 1 | 1 | 1 |
| KART_HLM2 | 2 | KART_HELMETPIG2 | 50 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.100000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.099000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 0.098000 | 400 | 2 | Rare |
| 0 | TopSpeed | 3 | 0.097000 | 600 | 2 | Rare |
| 0 | TopSpeed | 4 | 0.096000 | 800 | 1 | Epic |
| 0 | Acceleration | 0 | 5 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 5 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 5 | 400 | 10 | Common |
| 0 | Acceleration | 3 | 5 | 600 | 10 | Common |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.990000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.990000 | 400 | 10 | Common |
| 0 | Handling | 0 | 0.120000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.120000 | 300 | 10 | Common |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 10 | Common |
| 1 | TopSpeed | 0 | 0.096000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.095000 | 400 | 10 | Common |
| 1 | TopSpeed | 2 | 0.094000 | 600 | 2 | Rare |
| 1 | TopSpeed | 3 | 0.093000 | 800 | 3 | Rare |
| 1 | TopSpeed | 4 | 0.092000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 5 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 5 | 400 | 10 | Common |
| 1 | Acceleration | 2 | 5 | 600 | 2 | Rare |
| 1 | Strength | 0 | 0.990000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.990000 | 400 | 10 | Common |
| 1 | Strength | 2 | 0.990000 | 600 | 15 | Common |
| 1 | Handling | 0 | 0.120000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.120000 | 400 | 10 | Common |
| 1 | Grip | 0 | 0.500000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.500000 | 400 | 10 | Common |

### MMBL · KART_YEL2

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_YEL1 | 2 | KART_YELLOWROCKET1 | 100 | 1 | 1 | 1 | 1 | 1 |
| KART_YEL2 | 3 | KART_YELLOWROCKET2 | 100 | 1 | 1 | 1 | 1 | 1 |
| KART_YEL3 | 4 | KART_YELLOWROCKET3 | 100 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.100000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.099000 | 300 | 15 | Common |
| 0 | TopSpeed | 2 | 0.098000 | 400 | 2 | Rare |
| 0 | TopSpeed | 3 | 0.097000 | 600 | 1 | Epic |
| 0 | Acceleration | 0 | 5 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 5 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 5 | 400 | 2 | Rare |
| 0 | Acceleration | 3 | 5 | 600 | 2 | Rare |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.990000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.990000 | 400 | 15 | Common |
| 0 | Handling | 0 | 0.120000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.120000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.120000 | 400 | 2 | Rare |
| 0 | Handling | 3 | 0.120000 | 600 | 15 | Common |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.500000 | 400 | 2 | Rare |
| 0 | Grip | 3 | 0.500000 | 600 | 15 | Common |
| 1 | TopSpeed | 0 | 0.097000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.096000 | 400 | 20 | Common |
| 1 | TopSpeed | 2 | 0.095000 | 600 | 4 | Rare |
| 1 | TopSpeed | 3 | 0.094000 | 800 | 4 | Rare |
| 1 | TopSpeed | 4 | 0.093000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 5 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 5 | 400 | 20 | Common |
| 1 | Acceleration | 2 | 5 | 600 | 4 | Rare |
| 1 | Strength | 0 | 0.990000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.990000 | 400 | 10 | Common |
| 1 | Handling | 0 | 0.120000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.120000 | 400 | 10 | Common |
| 1 | Grip | 0 | 0.500000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.500000 | 400 | 10 | Common |
| 1 | Grip | 2 | 0.500000 | 600 | 20 | Common |
| 2 | TopSpeed | 0 | 0.093000 | 400 | 1 | Common |
| 2 | TopSpeed | 1 | 0.092000 | 600 | 25 | Common |
| 2 | TopSpeed | 2 | 0.091000 | 800 | 4 | Rare |
| 2 | TopSpeed | 3 | 0.090000 | 1000 | 1 | Epic |
| 2 | Acceleration | 0 | 5 | 400 | 1 | Common |
| 2 | Acceleration | 1 | 5 | 600 | 20 | Common |
| 2 | Acceleration | 2 | 5 | 800 | 20 | Common |
| 2 | Acceleration | 3 | 5 | 1000 | 4 | Rare |
| 2 | Strength | 0 | 0.990000 | 400 | 1 | Common |
| 2 | Strength | 1 | 0.990000 | 600 | 15 | Common |
| 2 | Handling | 0 | 0.120000 | 400 | 1 | Common |
| 2 | Handling | 1 | 0.120000 | 600 | 15 | Common |
| 2 | Grip | 0 | 0.500000 | 400 | 1 | Common |
| 2 | Grip | 1 | 0.500000 | 600 | 15 | Common |

### PBKR · KART_GRN4

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_GRN4 | 3 | KART_GREEN4 | 200 | 1 | 1 | 1 | 1 | 1 |
| KART_GRN5 | 4 | KART_GREEN5 | 200 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.100000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.099000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 0.098000 | 400 | 2 | Rare |
| 0 | TopSpeed | 3 | 0.097000 | 600 | 15 | Common |
| 0 | TopSpeed | 4 | 0.096000 | 800 | 3 | Rare |
| 0 | TopSpeed | 5 | 0.095000 | 1000 | 20 | Common |
| 0 | TopSpeed | 6 | 0.094000 | 1500 | 1 | Epic |
| 0 | Acceleration | 0 | 5 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 5 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 5 | 400 | 2 | Rare |
| 0 | Acceleration | 3 | 5 | 600 | 15 | Common |
| 0 | Acceleration | 4 | 5 | 800 | 3 | Rare |
| 0 | Acceleration | 5 | 5 | 1000 | 20 | Common |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.990000 | 300 | 2 | Rare |
| 0 | Strength | 2 | 0.990000 | 400 | 10 | Common |
| 0 | Handling | 0 | 0.120000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.120000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.120000 | 400 | 10 | Common |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.500000 | 400 | 10 | Common |
| 1 | TopSpeed | 0 | 0.094000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.093000 | 400 | 4 | Rare |
| 1 | Acceleration | 0 | 5 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 5 | 400 | 4 | Rare |
| 1 | Acceleration | 2 | 5 | 600 | 25 | Common |
| 1 | Acceleration | 3 | 5 | 800 | 1 | Epic |
| 1 | Strength | 0 | 0.990000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.990000 | 400 | 4 | Rare |
| 1 | Strength | 2 | 0.990000 | 600 | 25 | Common |
| 1 | Handling | 0 | 0.120000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.120000 | 400 | 20 | Common |
| 1 | Handling | 2 | 0.120000 | 600 | 25 | Common |
| 1 | Grip | 0 | 0.500000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.500000 | 400 | 20 | Common |
| 1 | Grip | 2 | 0.500000 | 600 | 25 | Common |

### HGRD · KART_HLM4

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_HLM3 | 3 | KART_HELMETPIG3 | 500 | 1 | 1 | 1 | 1 | 1 |
| KART_HLM4 | 4 | KART_HELMETPIG4 | 500 | 1 | 1 | 1 | 1 | 1 |
| KART_HLM5 | 5 | KART_HELMETPIG5 | 500 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.100000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.099000 | 300 | 15 | Common |
| 0 | TopSpeed | 2 | 0.098000 | 400 | 2 | Rare |
| 0 | TopSpeed | 3 | 0.097000 | 600 | 25 | Common |
| 0 | TopSpeed | 4 | 0.096000 | 800 | 3 | Rare |
| 0 | TopSpeed | 5 | 0.095000 | 1000 | 25 | Common |
| 0 | TopSpeed | 6 | 0.094000 | 1500 | 1 | Epic |
| 0 | Acceleration | 0 | 5 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 5 | 300 | 15 | Common |
| 0 | Acceleration | 2 | 5 | 400 | 2 | Rare |
| 0 | Acceleration | 3 | 5 | 600 | 25 | Common |
| 0 | Acceleration | 4 | 5 | 800 | 3 | Rare |
| 0 | Acceleration | 5 | 5 | 1000 | 1 | Epic |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.990000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.990000 | 400 | 1 | Rare |
| 0 | Handling | 0 | 0.120000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.120000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.120000 | 400 | 1 | Rare |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.500000 | 400 | 1 | Rare |
| 1 | TopSpeed | 0 | 0.094000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.093000 | 400 | 7 | Rare |
| 1 | TopSpeed | 2 | 0.092000 | 600 | 30 | Common |
| 1 | TopSpeed | 3 | 0.091000 | 800 | 1 | Epic |
| 1 | Acceleration | 0 | 5 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 5 | 400 | 7 | Rare |
| 1 | Acceleration | 2 | 5 | 600 | 30 | Common |
| 1 | Acceleration | 3 | 5 | 800 | 1 | Epic |
| 1 | Strength | 0 | 0.990000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.990000 | 400 | 25 | Common |
| 1 | Handling | 0 | 0.120000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.120000 | 400 | 20 | Common |
| 1 | Grip | 0 | 0.500000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.500000 | 400 | 25 | Common |
| 2 | TopSpeed | 0 | 0.091000 | 400 | 1 | Common |
| 2 | TopSpeed | 1 | 0.090000 | 600 | 8 | Rare |
| 2 | TopSpeed | 2 | 0.089000 | 800 | 20 | Common |
| 2 | TopSpeed | 3 | 0.088000 | 1000 | 30 | Common |
| 2 | TopSpeed | 4 | 0.087000 | 1500 | 1 | Epic |
| 2 | Acceleration | 0 | 5 | 400 | 1 | Common |
| 2 | Acceleration | 1 | 5 | 600 | 6 | Rare |
| 2 | Acceleration | 2 | 5 | 800 | 1 | Epic |
| 2 | Strength | 0 | 0.990000 | 400 | 1 | Common |
| 2 | Strength | 1 | 0.990000 | 600 | 20 | Common |
| 2 | Strength | 2 | 0.990000 | 800 | 20 | Common |
| 2 | Handling | 0 | 0.120000 | 400 | 1 | Common |
| 2 | Handling | 1 | 0.120000 | 600 | 20 | Common |
| 2 | Grip | 0 | 0.500000 | 400 | 1 | Common |
| 2 | Grip | 1 | 0.500000 | 600 | 20 | Common |

### RRCR · KART_YEL3

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_YEL4 | 4 | KART_YELLOWROCKET4 | 800 | 1 | 1 | 1 | 1 | 1 |
| KART_YEL5 | 5 | KART_YELLOWROCKET5 | 800 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.100000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.099000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 0.098000 | 400 | 4 | Rare |
| 0 | TopSpeed | 3 | 0.097000 | 600 | 20 | Common |
| 0 | TopSpeed | 4 | 0.096000 | 800 | 5 | Rare |
| 0 | TopSpeed | 5 | 0.095000 | 1000 | 1 | Epic |
| 0 | Acceleration | 0 | 5 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 5 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 5 | 400 | 4 | Rare |
| 0 | Acceleration | 3 | 5 | 600 | 20 | Common |
| 0 | Acceleration | 4 | 5 | 800 | 5 | Rare |
| 0 | Acceleration | 5 | 5 | 1000 | 1 | Epic |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.990000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.990000 | 400 | 10 | Common |
| 0 | Strength | 3 | 0.990000 | 600 | 10 | Common |
| 0 | Strength | 4 | 0.990000 | 800 | 10 | Common |
| 0 | Strength | 5 | 0.990000 | 1000 | 10 | Common |
| 0 | Handling | 0 | 0.120000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.120000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.120000 | 400 | 10 | Common |
| 0 | Handling | 3 | 0.120000 | 600 | 10 | Common |
| 0 | Handling | 4 | 0.120000 | 800 | 10 | Common |
| 0 | Handling | 5 | 0.120000 | 1000 | 10 | Common |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.500000 | 400 | 10 | Common |
| 0 | Grip | 3 | 0.500000 | 600 | 10 | Common |
| 0 | Grip | 4 | 0.500000 | 800 | 10 | Common |
| 0 | Grip | 5 | 0.500000 | 1000 | 10 | Common |
| 1 | TopSpeed | 0 | 0.095000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.094000 | 400 | 30 | Common |
| 1 | TopSpeed | 2 | 0.093000 | 600 | 12 | Rare |
| 1 | TopSpeed | 3 | 0.092000 | 800 | 50 | Common |
| 1 | TopSpeed | 4 | 0.091000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 5 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 5 | 400 | 12 | Rare |
| 1 | Acceleration | 2 | 5 | 600 | 30 | Common |
| 1 | Strength | 0 | 0.990000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.990000 | 400 | 30 | Common |
| 1 | Handling | 0 | 0.120000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.120000 | 400 | 30 | Common |
| 1 | Grip | 0 | 0.500000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.500000 | 400 | 30 | Common |
| 1 | Grip | 2 | 0.500000 | 600 | 30 | Common |

### TTSH · KART_BRN5

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_BRN5 | 5 | KART_BLUEBURNER5 | 1000 | 1 | 1 | 1 | 1 | 1 |
| KART_BRN5 | 6 | KART_BLUEBURNER5 | 1000 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 0.100000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 0.099000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 0.098000 | 400 | 4 | Rare |
| 0 | TopSpeed | 3 | 0.097000 | 600 | 20 | Common |
| 0 | TopSpeed | 4 | 0.096000 | 800 | 6 | Rare |
| 0 | TopSpeed | 5 | 0.095000 | 1000 | 1 | Epic |
| 0 | TopSpeed | 6 | 0.094000 | 1500 | 1 | Epic |
| 0 | Acceleration | 0 | 5 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 5 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 5 | 400 | 4 | Rare |
| 0 | Acceleration | 3 | 5 | 600 | 20 | Common |
| 0 | Acceleration | 4 | 5 | 800 | 6 | Rare |
| 0 | Acceleration | 5 | 5 | 1000 | 1 | Epic |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.990000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.990000 | 400 | 4 | Rare |
| 0 | Strength | 3 | 0.990000 | 600 | 15 | Common |
| 0 | Strength | 4 | 0.990000 | 800 | 15 | Common |
| 0 | Strength | 5 | 0.990000 | 1000 | 20 | Common |
| 0 | Strength | 6 | 0.990000 | 1500 | 1 | Epic |
| 0 | Handling | 0 | 0.120000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.120000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.120000 | 400 | 4 | Rare |
| 0 | Handling | 3 | 0.120000 | 600 | 15 | Common |
| 0 | Handling | 4 | 0.120000 | 800 | 15 | Common |
| 0 | Handling | 5 | 0.120000 | 1000 | 20 | Common |
| 0 | Grip | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.500000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.500000 | 400 | 4 | Rare |
| 0 | Grip | 3 | 0.500000 | 600 | 15 | Common |
| 0 | Grip | 4 | 0.500000 | 800 | 15 | Common |
| 0 | Grip | 5 | 0.500000 | 1000 | 20 | Common |
| 1 | TopSpeed | 0 | 0.094000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 0.093000 | 400 | 30 | Common |
| 1 | TopSpeed | 2 | 0.092000 | 600 | 16 | Rare |
| 1 | TopSpeed | 3 | 0.091000 | 800 | 1 | Epic |
| 1 | TopSpeed | 4 | 0.090000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 5 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 5 | 400 | 30 | Common |
| 1 | Acceleration | 2 | 5 | 600 | 16 | Rare |
| 1 | Acceleration | 3 | 5 | 800 | 50 | Common |
| 1 | Acceleration | 4 | 5 | 1000 | 1 | Epic |
| 1 | Acceleration | 5 | 5 | 1500 | 1 | Epic |
| 1 | Strength | 0 | 0.990000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.990000 | 400 | 30 | Common |
| 1 | Handling | 0 | 0.120000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.120000 | 400 | 30 | Common |
| 1 | Grip | 0 | 0.500000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.500000 | 400 | 30 | Common |
| 1 | Grip | 2 | 0.500000 | 600 | 40 | Common |

### TGST · POWERUP_TARGETCAR

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TUTORIAL_1 | 1 | KART_TARGET_STUNT5 | 0 | 0 | 0 | 0 | 0 | NO_ENCONTRADO_EN_ARCHIVOS |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=NO_ENCONTRADO_EN_ARCHIVOS

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1 | 100 | 1 | Common |
| 0 | Acceleration | 0 | 1 | 100 | 1 | Common |
| 0 | Strength | 0 | 1 | 100 | 1 | Common |
| 0 | Handling | 0 | 1 | 100 | 1 | Common |
| 0 | Grip | 0 | 1 | 100 | 1 | Common |

### SSCP · KART_SKP2

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_SKP1 | 1 | KART_KINGSNOW1 | 2 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 2 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.980000 | 300 | 2 | Rare |
| 0 | TopSpeed | 2 | 1.960000 | 400 | 10 | Common |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.530000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.560000 | 400 | 10 | Common |
| 0 | Acceleration | 3 | 0.590000 | 600 | 1 | Rare |
| 0 | Acceleration | 4 | 0.620000 | 800 | 2 | Rare |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.991000 | 300 | 5 | Common |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.150000 | 300 | 5 | Common |
| 0 | Grip | 0 | 0.450000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.460000 | 300 | 5 | Common |
| 0 | Grip | 2 | 0.470000 | 400 | 1 | Rare |

### TBAR · KART_SBM1

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_SBM1 | 1 | KART_BOMBSNOW1 | 50 | 1 | 1 | 1 | 1 | 1 |
| KART_SBM2 | 2 | KART_BOMBSNOW2 | 50 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.900000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.880000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 1.860000 | 400 | 2 | Rare |
| 0 | TopSpeed | 3 | 1.840000 | 600 | 2 | Rare |
| 0 | TopSpeed | 4 | 1.820000 | 800 | 1 | Epic |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.530000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.560000 | 400 | 10 | Common |
| 0 | Acceleration | 3 | 0.590000 | 600 | 1 | Rare |
| 0 | Acceleration | 4 | 0.620000 | 800 | 2 | Rare |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.991000 | 300 | 5 | Common |
| 0 | Strength | 2 | 0.992000 | 400 | 10 | Common |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.150000 | 300 | 5 | Common |
| 0 | Handling | 2 | 0.150000 | 400 | 10 | Common |
| 0 | Grip | 0 | 0.450000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.460000 | 300 | 5 | Common |
| 1 | TopSpeed | 0 | 1.800000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.780000 | 400 | 10 | Common |
| 1 | TopSpeed | 2 | 1.760000 | 600 | 1 | Epic |
| 1 | Acceleration | 0 | 0.650000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.680000 | 400 | 10 | Common |
| 1 | Acceleration | 2 | 0.710000 | 600 | 2 | Rare |
| 1 | Acceleration | 3 | 0.740000 | 800 | 2 | Rare |
| 1 | Strength | 0 | 0.993000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.994000 | 400 | 10 | Common |
| 1 | Strength | 2 | 0.995000 | 600 | 10 | Common |
| 1 | Handling | 0 | 0.150000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.150000 | 400 | 10 | Common |
| 1 | Handling | 2 | 0.150000 | 600 | 10 | Common |
| 1 | Grip | 0 | 0.470000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.480000 | 400 | 10 | Common |
| 1 | Grip | 2 | 0.490000 | 600 | 2 | Rare |

### SOUT · KART_SKP4

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_SKP2 | 2 | KART_KINGSNOW2 | 100 | 1 | 1 | 1 | 1 | 1 |
| KART_SKP3 | 3 | KART_KINGSNOW3 | 100 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.800000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.780000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 1.760000 | 400 | 10 | Common |
| 0 | TopSpeed | 3 | 1.740000 | 600 | 2 | Rare |
| 0 | TopSpeed | 4 | 1.720000 | 800 | 3 | Rare |
| 0 | TopSpeed | 5 | 1.700000 | 1000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.530000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.560000 | 400 | 2 | Rare |
| 0 | Acceleration | 3 | 0.590000 | 600 | 10 | Common |
| 0 | Acceleration | 4 | 0.620000 | 800 | 10 | Common |
| 0 | Acceleration | 5 | 0.650000 | 1000 | 10 | Common |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.991000 | 300 | 5 | Common |
| 0 | Strength | 2 | 0.992000 | 400 | 10 | Common |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.150000 | 300 | 5 | Common |
| 0 | Handling | 2 | 0.150000 | 400 | 2 | Rare |
| 0 | Handling | 3 | 0.150000 | 600 | 10 | Common |
| 0 | Grip | 0 | 0.450000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.460000 | 300 | 5 | Common |
| 0 | Grip | 2 | 0.470000 | 400 | 10 | Common |
| 1 | TopSpeed | 0 | 1.680000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.660000 | 400 | 20 | Common |
| 1 | TopSpeed | 2 | 1.640000 | 600 | 3 | Rare |
| 1 | TopSpeed | 3 | 1.620000 | 800 | 3 | Rare |
| 1 | TopSpeed | 4 | 1.600000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 0.680000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.710000 | 400 | 20 | Common |
| 1 | Acceleration | 2 | 0.740000 | 600 | 2 | Rare |
| 1 | Acceleration | 3 | 0.770000 | 800 | 2 | Rare |
| 1 | Strength | 0 | 0.993000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.994000 | 400 | 15 | Common |
| 1 | Handling | 0 | 0.150000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.150000 | 400 | 15 | Common |
| 1 | Grip | 0 | 0.480000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.490000 | 400 | 15 | Common |
| 1 | Grip | 2 | 0.500000 | 600 | 15 | Common |

### TTKR · KART_SBM4

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_SBM3 | 2 | KART_BOMBSNOW3 | 200 | 1 | 1 | 1 | 1 | 1 |
| KART_SBM4 | 3 | KART_BOMBSNOW4 | 200 | 1 | 1 | 1 | 1 | 1 |
| KART_SBM5 | 4 | KART_BOMBSNOW5 | 200 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.700000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.680000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 1.660000 | 400 | 3 | Rare |
| 0 | TopSpeed | 3 | 1.640000 | 600 | 15 | Common |
| 0 | TopSpeed | 4 | 1.620000 | 800 | 1 | Epic |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.530000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.560000 | 400 | 3 | Rare |
| 0 | Acceleration | 3 | 0.590000 | 600 | 10 | Common |
| 0 | Acceleration | 4 | 0.620000 | 800 | 4 | Rare |
| 0 | Acceleration | 5 | 0.650000 | 1000 | 10 | Common |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.991000 | 300 | 3 | Rare |
| 0 | Strength | 2 | 0.992000 | 400 | 10 | Common |
| 0 | Strength | 3 | 0.993000 | 600 | 10 | Common |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.150000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.150000 | 400 | 10 | Common |
| 0 | Handling | 3 | 0.150000 | 600 | 10 | Common |
| 0 | Handling | 4 | 0.150000 | 800 | 10 | Common |
| 0 | Handling | 5 | 0.150000 | 1000 | 10 | Common |
| 0 | Grip | 0 | 0.450000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.460000 | 300 | 10 | Common |
| 1 | TopSpeed | 0 | 1.600000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.580000 | 400 | 20 | Common |
| 1 | TopSpeed | 2 | 1.560000 | 600 | 4 | Rare |
| 1 | Acceleration | 0 | 0.680000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.710000 | 400 | 15 | Common |
| 1 | Acceleration | 2 | 0.740000 | 600 | 20 | Common |
| 1 | Acceleration | 3 | 0.770000 | 800 | 4 | Rare |
| 1 | Acceleration | 4 | 0.800000 | 1000 | 1 | Epic |
| 1 | Strength | 0 | 0.994000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.995000 | 400 | 15 | Common |
| 1 | Handling | 0 | 0.150000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.150000 | 400 | 15 | Common |
| 1 | Grip | 0 | 0.470000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.480000 | 400 | 15 | Common |
| 1 | Grip | 2 | 0.490000 | 600 | 2 | Rare |
| 2 | TopSpeed | 0 | 1.540000 | 400 | 1 | Common |
| 2 | TopSpeed | 1 | 1.520000 | 600 | 15 | Common |
| 2 | TopSpeed | 2 | 1.500000 | 800 | 4 | Rare |
| 2 | TopSpeed | 3 | 1.480000 | 1000 | 20 | Common |
| 2 | TopSpeed | 4 | 1.460000 | 1500 | 1 | Epic |
| 2 | Acceleration | 0 | 0.830000 | 400 | 1 | Common |
| 2 | Acceleration | 1 | 0.860000 | 600 | 15 | Common |
| 2 | Acceleration | 2 | 0.890000 | 800 | 3 | Rare |
| 2 | Strength | 0 | 0.996000 | 400 | 1 | Common |
| 2 | Strength | 1 | 0.997000 | 600 | 10 | Common |
| 2 | Strength | 2 | 0.998000 | 800 | 10 | Common |
| 2 | Handling | 0 | 0.150000 | 400 | 1 | Common |
| 2 | Handling | 1 | 0.150000 | 600 | 10 | Common |
| 2 | Handling | 2 | 0.150000 | 800 | 3 | Rare |
| 2 | Grip | 0 | 0.500000 | 400 | 1 | Common |
| 2 | Grip | 1 | 0.510000 | 600 | 10 | Common |
| 2 | Grip | 2 | 0.520000 | 800 | 10 | Common |

### SHSL · KART_SKP5

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_SKP4 | 3 | KART_KINGSNOW4 | 500 | 1 | 1 | 1 | 1 | 1 |
| KART_SKP5 | 4 | KART_KINGSNOW5 | 500 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.600000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.580000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 1.560000 | 400 | 2 | Rare |
| 0 | TopSpeed | 3 | 1.540000 | 600 | 10 | Common |
| 0 | TopSpeed | 4 | 1.520000 | 800 | 3 | Rare |
| 0 | TopSpeed | 5 | 1.500000 | 1000 | 10 | Common |
| 0 | TopSpeed | 6 | 1.480000 | 1500 | 10 | Common |
| 0 | TopSpeed | 7 | 1.460000 | 2000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.530000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.560000 | 400 | 2 | Rare |
| 0 | Acceleration | 3 | 0.590000 | 600 | 10 | Common |
| 0 | Acceleration | 4 | 0.620000 | 800 | 2 | Rare |
| 0 | Acceleration | 5 | 0.650000 | 1000 | 10 | Common |
| 0 | Acceleration | 6 | 0.680000 | 1500 | 1 | Epic |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.991000 | 300 | 5 | Common |
| 0 | Strength | 2 | 0.992000 | 400 | 5 | Common |
| 0 | Strength | 3 | 0.993000 | 600 | 10 | Common |
| 0 | Strength | 4 | 0.994000 | 800 | 1 | Rare |
| 0 | Strength | 5 | 0.995000 | 1000 | 10 | Common |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.150000 | 300 | 5 | Common |
| 0 | Handling | 2 | 0.150000 | 400 | 5 | Common |
| 0 | Handling | 3 | 0.150000 | 600 | 1 | Rare |
| 0 | Handling | 4 | 0.150000 | 800 | 1 | Rare |
| 0 | Handling | 5 | 0.150000 | 1000 | 10 | Common |
| 0 | Handling | 6 | 0.150000 | 1500 | 10 | Common |
| 0 | Grip | 0 | 0.450000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.460000 | 300 | 5 | Common |
| 0 | Grip | 2 | 0.470000 | 400 | 1 | Rare |
| 1 | TopSpeed | 0 | 1.440000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.420000 | 400 | 8 | Rare |
| 1 | TopSpeed | 2 | 1.400000 | 600 | 25 | Common |
| 1 | TopSpeed | 3 | 1.380000 | 800 | 1 | Epic |
| 1 | TopSpeed | 4 | 1.360000 | 1000 | 1 | Common |
| 1 | Acceleration | 0 | 0.710000 | 300 | 6 | Rare |
| 1 | Acceleration | 1 | 0.740000 | 400 | 25 | Common |
| 1 | Acceleration | 2 | 0.770000 | 600 | 1 | Epic |
| 1 | Acceleration | 3 | 0.800000 | 800 | 1 | Common |
| 1 | Acceleration | 4 | 0.830000 | 1000 | 20 | Common |
| 1 | Strength | 0 | 0.996000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.997000 | 400 | 20 | Common |
| 1 | Handling | 0 | 0.150000 | 300 | 20 | Common |
| 1 | Grip | 0 | 0.480000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.490000 | 400 | 20 | Common |

### BCNT · KART_SCL5

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_SCK5 | 4 | KART_CHUCKSNOW5 | 800 | 1 | 1 | 1 | 1 | 1 |
| KART_SCL5 | 5 | KART_CHUCKSNOW_LTD5 | 800 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.500000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.480000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 1.460000 | 400 | 4 | Rare |
| 0 | TopSpeed | 3 | 1.440000 | 600 | 10 | Common |
| 0 | TopSpeed | 4 | 1.420000 | 800 | 4 | Rare |
| 0 | TopSpeed | 5 | 1.400000 | 1000 | 10 | Common |
| 0 | TopSpeed | 6 | 1.380000 | 1500 | 1 | Epic |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.530000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.560000 | 400 | 4 | Rare |
| 0 | Acceleration | 3 | 0.590000 | 600 | 10 | Common |
| 0 | Acceleration | 4 | 0.620000 | 800 | 4 | Rare |
| 0 | Acceleration | 5 | 0.650000 | 1000 | 4 | Rare |
| 0 | Acceleration | 6 | 0.680000 | 1500 | 10 | Common |
| 0 | Acceleration | 7 | 0.710000 | 2000 | 1 | Epic |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.991000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.992000 | 400 | 10 | Common |
| 0 | Strength | 3 | 0.993000 | 600 | 10 | Common |
| 0 | Strength | 4 | 0.994000 | 800 | 10 | Common |
| 0 | Strength | 5 | 0.995000 | 1000 | 10 | Common |
| 0 | Strength | 6 | 0.996000 | 1500 | 10 | Common |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.150000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.150000 | 400 | 10 | Common |
| 0 | Handling | 3 | 0.150000 | 600 | 10 | Common |
| 0 | Handling | 4 | 0.150000 | 800 | 10 | Common |
| 0 | Handling | 5 | 0.150000 | 1000 | 10 | Common |
| 0 | Handling | 6 | 0.150000 | 1500 | 10 | Common |
| 0 | Grip | 0 | 0.450000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.460000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.470000 | 400 | 10 | Common |
| 1 | TopSpeed | 0 | 1.360000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.340000 | 400 | 30 | Common |
| 1 | TopSpeed | 2 | 1.320000 | 600 | 10 | Rare |
| 1 | TopSpeed | 3 | 1.300000 | 800 | 40 | Common |
| 1 | TopSpeed | 4 | 1.280000 | 1000 | 1 | Epic |
| 1 | Acceleration | 0 | 0.740000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.770000 | 400 | 10 | Rare |
| 1 | Acceleration | 2 | 0.800000 | 600 | 30 | Common |
| 1 | Acceleration | 3 | 0.830000 | 800 | 30 | Common |
| 1 | Strength | 0 | 0.997000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.998000 | 400 | 30 | Common |
| 1 | Handling | 0 | 0.150000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.150000 | 400 | 30 | Common |
| 1 | Grip | 0 | 0.480000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.490000 | 400 | 30 | Common |
| 1 | Grip | 2 | 0.500000 | 600 | 30 | Common |

### ARLR · KART_STL5

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KART_STL5 | 5 | KART_TERENCESNOW5 | 1000 | 1 | 1 | 1 | 1 | 1 |
| KART_STR5 | 6 | KART_TERENCESNOW_LTD5 | 1000 | 1 | 1 | 1 | 1 | 1 |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=0

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1.400000 | 200 | 1 | Common |
| 0 | TopSpeed | 1 | 1.380000 | 300 | 10 | Common |
| 0 | TopSpeed | 2 | 1.360000 | 400 | 4 | Rare |
| 0 | TopSpeed | 3 | 1.340000 | 600 | 15 | Common |
| 0 | TopSpeed | 4 | 1.320000 | 800 | 4 | Rare |
| 0 | TopSpeed | 5 | 1.300000 | 1000 | 20 | Common |
| 0 | TopSpeed | 6 | 1.280000 | 1500 | 25 | Common |
| 0 | TopSpeed | 7 | 1.260000 | 2000 | 1 | Epic |
| 0 | Acceleration | 0 | 0.500000 | 200 | 1 | Common |
| 0 | Acceleration | 1 | 0.530000 | 300 | 10 | Common |
| 0 | Acceleration | 2 | 0.560000 | 400 | 4 | Rare |
| 0 | Acceleration | 3 | 0.590000 | 600 | 15 | Common |
| 0 | Acceleration | 4 | 0.620000 | 800 | 4 | Rare |
| 0 | Acceleration | 5 | 0.650000 | 1000 | 15 | Common |
| 0 | Acceleration | 6 | 0.680000 | 1500 | 15 | Common |
| 0 | Acceleration | 7 | 0.710000 | 2000 | 1 | Epic |
| 0 | Strength | 0 | 0.990000 | 200 | 1 | Common |
| 0 | Strength | 1 | 0.991000 | 300 | 10 | Common |
| 0 | Strength | 2 | 0.992000 | 400 | 4 | Rare |
| 0 | Strength | 3 | 0.993000 | 600 | 15 | Common |
| 0 | Strength | 4 | 0.994000 | 800 | 15 | Common |
| 0 | Strength | 5 | 0.995000 | 1000 | 15 | Common |
| 0 | Strength | 6 | 0.996000 | 1500 | 1 | Epic |
| 0 | Handling | 0 | 0.150000 | 200 | 1 | Common |
| 0 | Handling | 1 | 0.150000 | 300 | 10 | Common |
| 0 | Handling | 2 | 0.150000 | 400 | 4 | Rare |
| 0 | Handling | 3 | 0.150000 | 600 | 15 | Common |
| 0 | Handling | 4 | 0.150000 | 800 | 15 | Common |
| 0 | Handling | 5 | 0.150000 | 1000 | 15 | Common |
| 0 | Handling | 6 | 0.150000 | 1500 | 1 | Epic |
| 0 | Grip | 0 | 0.450000 | 200 | 1 | Common |
| 0 | Grip | 1 | 0.460000 | 300 | 10 | Common |
| 0 | Grip | 2 | 0.470000 | 400 | 4 | Rare |
| 0 | Grip | 3 | 0.480000 | 600 | 15 | Common |
| 1 | TopSpeed | 0 | 1.240000 | 300 | 1 | Common |
| 1 | TopSpeed | 1 | 1.220000 | 400 | 30 | Common |
| 1 | TopSpeed | 2 | 1.200000 | 600 | 10 | Rare |
| 1 | TopSpeed | 3 | 1.180000 | 800 | 30 | Common |
| 1 | TopSpeed | 4 | 1.160000 | 1000 | 1 | Epic |
| 1 | TopSpeed | 5 | 1.140000 | 1500 | 1 | Epic |
| 1 | Acceleration | 0 | 0.740000 | 300 | 1 | Common |
| 1 | Acceleration | 1 | 0.770000 | 400 | 30 | Common |
| 1 | Acceleration | 2 | 0.800000 | 600 | 8 | Rare |
| 1 | Acceleration | 3 | 0.830000 | 800 | 30 | Common |
| 1 | Acceleration | 4 | 0.860000 | 1000 | 30 | Common |
| 1 | Acceleration | 5 | 0.890000 | 1500 | 1 | Epic |
| 1 | Acceleration | 6 | 0.920000 | 2000 | 1 | Epic |
| 1 | Strength | 0 | 0.997000 | 300 | 1 | Common |
| 1 | Strength | 1 | 0.998000 | 400 | 30 | Common |
| 1 | Handling | 0 | 0.150000 | 300 | 1 | Common |
| 1 | Handling | 1 | 0.150000 | 400 | 30 | Common |
| 1 | Handling | 2 | 0.150000 | 600 | 8 | Rare |
| 1 | Grip | 0 | 0.490000 | 300 | 1 | Common |
| 1 | Grip | 1 | 0.500000 | 400 | 30 | Common |
| 1 | Grip | 2 | 0.510000 | 600 | 30 | Common |

### TGSZ · POWERUP_TARGETCAR

| Tier name | stars | visualModel | tokenCost | accCCIncrease | hndCCIncrease | spdCCIncrease | strCCIncrease | grpCCIncrease |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TUTORIAL_1 | 1 | KART_TARGET_SUBZERO5 | 0 | 0 | 0 | 0 | 0 | NO_ENCONTRADO_EN_ARCHIVOS |

baseSpdLvl=0 baseAccLvl=0 baseHndLvl=0 baseStrLvl=0 baseGrpLvl=NO_ENCONTRADO_EN_ARCHIVOS

| Tier | Stat | Index | Modifier | Coins | Cost | Rarity |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | TopSpeed | 0 | 1 | 100 | 1 | Common |
| 0 | Acceleration | 0 | 1 | 100 | 1 | Common |
| 0 | Strength | 0 | 1 | 100 | 1 | Common |
| 0 | Handling | 0 | 1 | 100 | 1 | Common |
| 0 | Grip | 0 | 1 | 100 | 1 | Common |

## 5. Stats de carta (karttype)

### Versión campana_raw

| archivo | ID | name | tier | top_speed | acceleration | handling | strength | NumUpgradeLevels | CostType | CostAmount | energy | upgrades_to |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| karttype_ep1speedway.xml | RED1 | KART_RED_1 | 0 | 3 | 1 | 1 | 1 | 12 | COINS | 200 | 5 | RED2 |
| karttype_ep1speedway.xml | RED2 | KART_RED_2 | 1 | 6 | 4 | 4 | 4 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | RED3 |
| karttype_ep1speedway.xml | RED3 | KART_RED_3 | 2 | 9 | 7 | 7 | 7 | 12 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | 5 | RED4 |
| karttype_ep1speedway.xml | RED4 | KART_RED_4 | 3 | 12 | 10 | 10 | 10 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | PNK1 | KART_PINK_1 | 0 | 1 | 1 | 1 | 3 | 12 | COINS | 200 | 5 | PNK2 |
| karttype_ep1speedway.xml | PNK2 | KART_PINK_2 | 1 | 4 | 4 | 4 | 6 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | PNK3 |
| karttype_ep1speedway.xml | PNK3 | KART_PINK_3 | 2 | 7 | 7 | 7 | 9 | 12 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | 5 | PNK4 |
| karttype_ep1speedway.xml | PNK4 | KART_PINK_4 | 3 | 10 | 10 | 10 | 12 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | BLK1 | KART_BLACK_1 | 0 | 1 | 1 | 3 | 1 | 12 | COINS | 200 | 5 | BLK2 |
| karttype_ep1speedway.xml | BLK2 | KART_BLACK_2 | 1 | 4 | 4 | 6 | 4 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | BLK3 |
| karttype_ep1speedway.xml | BLK3 | KART_BLACK_3 | 2 | 7 | 7 | 9 | 7 | 12 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | 5 | BLK4 |
| karttype_ep1speedway.xml | BLK4 | KART_BLACK_4 | 3 | 10 | 10 | 12 | 10 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | RED5 | KART_RED_5 | 5 | 2 | 1 | 4 | 2 | 36 | GEMS | 400 | 6 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | PNK5 | KART_PINK_5 | 5 | 3 | 3 | 1 | 3 | 36 | GEMS | 1200 | 7 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | BLK5 | KART_BLACK_5 | 5 | 4 | 2 | 3 | 5 | 36 | GEMS | 2500 | 8 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | BLF5 | KART_BLACKFRIDAY_5 | 5 | 5 | 3 | 4 | 6 | 36 | GEMS | 2500 | 9 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | PGR5 | KART_PIGRALLY_5 | 5 | 6 | 4 | 5 | 7 | 36 | GEMS | 2500 | 10 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | HALL | KART_HALLOWEEN_5 | 5 | 3 | 2 | 1 | 4 | 36 | PROMO | NO_ENCONTRADO_EN_ARCHIVOS | 7 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | TGIV | KART_THANKSGIVING_5 | 5 | 1 | 3 | 3 | 3 | 36 | PROMO | NO_ENCONTRADO_EN_ARCHIVOS | 7 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | MNKY | KART_MONKEY_5 | 5 | 4 | 3 | 3 | 4 | 36 | PROMO | NO_ENCONTRADO_EN_ARCHIVOS | 5 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | GOAT | KART_GOAT_5 | 5 | 4 | 3 | 3 | 4 | 36 | COINS | 8 | 5 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | KNG1 | KART_KINGPIG_1 | 0 | 1 | 0 | 1 | 4 | 12 | COINS | 3000 | 5 | KNG2 |
| karttype_ep2offroad.xml | KNG2 | KART_KINGPIG_2 | 1 | 4 | 3 | 4 | 7 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | KNG3 |
| karttype_ep2offroad.xml | KNG3 | KART_KINGPIG_3 | 2 | 7 | 6 | 7 | 10 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | KNG4 |
| karttype_ep2offroad.xml | KNG4 | KART_KINGPIG_4 | 3 | 10 | 9 | 10 | 13 | 12 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | 5 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | BLU1 | KART_BLUEBIRD_1 | 0 | 3 | 1 | 2 | 0 | 12 | GEMS | 400 | 6 | BLU2 |
| karttype_ep2offroad.xml | BLU2 | KART_BLUEBIRD_2 | 1 | 6 | 4 | 5 | 3 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | BLU3 |
| karttype_ep2offroad.xml | BLU3 | KART_BLUEBIRD_3 | 2 | 9 | 7 | 8 | 6 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | BLU4 |
| karttype_ep2offroad.xml | BLU4 | KART_BLUEBIRD_4 | 3 | 12 | 10 | 11 | 9 | 12 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | 6 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | TER1 | KART_TERRENCE_1 | 0 | 4 | 1 | 0 | 3 | 12 | GEMS | 1200 | 6 | TER2 |
| karttype_ep2offroad.xml | TER2 | KART_TERRENCE_2 | 1 | 7 | 4 | 3 | 6 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | TER3 |
| karttype_ep2offroad.xml | TER3 | KART_TERRENCE_3 | 2 | 10 | 7 | 6 | 9 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | TER4 |
| karttype_ep2offroad.xml | TER4 | KART_TERRENCE_4 | 3 | 13 | 10 | 9 | 12 | 12 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | 6 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | KNG5 | KART_KINGPIG_5 | 5 | 3 | 4 | 2 | 1 | 36 | GEMS | 2500 | 7 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | BLU5 | KART_BLUEBIRD_5 | 5 | 4 | 2 | 1 | 5 | 36 | GEMS | 2500 | 8 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | TER5 | KART_TERRENCE_5 | 5 | 6 | 4 | 2 | 3 | 36 | GEMS | 2500 | 9 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | HBG5 | KART_HALBUGGY_5 | 5 | 7 | 5 | 3 | 4 | 36 | GEMS | 2500 | 10 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep3flying.xml | MST1 | KART_MOUSTACHE_1 | 0 | 1 | 0 | 1 | 4 | 12 | COINS | 11000 | 5 | MST2 |
| karttype_ep3flying.xml | MST2 | KART_MOUSTACHE_2 | 1 | 4 | 3 | 4 | 7 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | MST3 |
| karttype_ep3flying.xml | MST3 | KART_MOUSTACHE_3 | 2 | 7 | 6 | 7 | 10 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | MST4 |
| karttype_ep3flying.xml | MST4 | KART_MOUSTACHE_4 | 3 | 10 | 9 | 10 | 13 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep3flying.xml | WHT1 | KART_WHITE_1 | 0 | 3 | 1 | 2 | 0 | 12 | GEMS | 400 | 6 | WHT2 |
| karttype_ep3flying.xml | WHT2 | KART_WHITE_2 | 1 | 6 | 4 | 5 | 3 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | WHT3 |
| karttype_ep3flying.xml | WHT3 | KART_WHITE_3 | 2 | 9 | 7 | 8 | 6 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | WHT4 |
| karttype_ep3flying.xml | WHT4 | KART_WHITE_4 | 3 | 12 | 10 | 11 | 9 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep3flying.xml | ORN1 | KART_ORANGE_1 | 0 | 3 | 2 | 2 | 3 | 12 | GEMS | 1200 | 6 | ORN2 |
| karttype_ep3flying.xml | ORN2 | KART_ORANGE_2 | 1 | 6 | 5 | 5 | 6 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | ORN3 |
| karttype_ep3flying.xml | ORN3 | KART_ORANGE_3 | 2 | 9 | 8 | 8 | 9 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | ORN4 |
| karttype_ep3flying.xml | ORN4 | KART_ORANGE_4 | 3 | 12 | 11 | 11 | 12 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep3flying.xml | MST5 | KART_MOUSTACHE_5 | 5 | 3 | 1 | 3 | 5 | 36 | GEMS | 2500 | 7 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep3flying.xml | WHT5 | KART_WHITE_5 | 5 | 4 | 2 | 5 | 3 | 36 | GEMS | 2500 | 8 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep3flying.xml | ORN5 | KART_ORANGE_5 | 5 | 6 | 3 | 4 | 5 | 36 | GEMS | 2500 | 9 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep3flying.xml | RDJ5 | KART_REDJET_5 | 5 | 7 | 4 | 5 | 6 | 36 | GEMS | 2500 | 10 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep4stunt.xml | YEL1 | KART_YELLOWROCKET_1 | 0 | 1 | 0 | 1 | 4 | 12 | COINS | 24000 | 5 | YEL2 |
| karttype_ep4stunt.xml | YEL2 | KART_YELLOWROCKET_2 | 1 | 4 | 3 | 4 | 7 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | YEL3 |
| karttype_ep4stunt.xml | YEL3 | KART_YELLOWROCKET_3 | 2 | 7 | 6 | 7 | 10 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | YEL4 |
| karttype_ep4stunt.xml | YEL4 | KART_YELLOWROCKET_4 | 3 | 10 | 9 | 10 | 13 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep4stunt.xml | GRN1 | KART_GREEN_1 | 0 | 3 | 1 | 2 | 0 | 12 | GEMS | 400 | 6 | GRN2 |
| karttype_ep4stunt.xml | GRN2 | KART_GREEN_2 | 1 | 6 | 4 | 5 | 3 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | GRN3 |
| karttype_ep4stunt.xml | GRN3 | KART_GREEN_3 | 2 | 9 | 7 | 8 | 6 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | GRN4 |
| karttype_ep4stunt.xml | GRN4 | KART_GREEN_4 | 3 | 12 | 10 | 11 | 9 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep4stunt.xml | HLM1 | KART_HELMETPIG_1 | 0 | 3 | 2 | 2 | 3 | 12 | GEMS | 1200 | 6 | HLM2 |
| karttype_ep4stunt.xml | HLM2 | KART_HELMETPIG_2 | 1 | 6 | 5 | 5 | 6 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | HLM3 |
| karttype_ep4stunt.xml | HLM3 | KART_HELMETPIG_3 | 2 | 9 | 8 | 8 | 9 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | HLM4 |
| karttype_ep4stunt.xml | HLM4 | KART_HELMETPIG_4 | 3 | 12 | 11 | 11 | 12 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep4stunt.xml | YEL5 | KART_YELLOWROCKET_5 | 5 | 3 | 1 | 5 | 3 | 36 | GEMS | 2500 | 7 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep4stunt.xml | GRN5 | KART_GREEN_5 | 5 | 4 | 5 | 1 | 4 | 36 | GEMS | 2500 | 8 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep4stunt.xml | HLM5 | KART_HELMETPIG_5 | 5 | 7 | 3 | 4 | 3 | 36 | GEMS | 2500 | 9 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep4stunt.xml | BRN5 | KART_BLUEBURNER_5 | 5 | 8 | 4 | 5 | 4 | 36 | GEMS | 2500 | 10 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep5snow.xml | SBM1 | KART_BOMBSNOW_1 | 0 | 1 | 0 | 1 | 4 | 12 | COINS | 5000 | 5 | SBM2 |
| karttype_ep5snow.xml | SBM2 | KART_BOMBSNOW_2 | 1 | 4 | 3 | 4 | 7 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | SBM3 |
| karttype_ep5snow.xml | SBM3 | KART_BOMBSNOW_3 | 2 | 7 | 6 | 7 | 10 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | SBM4 |
| karttype_ep5snow.xml | SBM4 | KART_BOMBSNOW_4 | 3 | 10 | 9 | 10 | 13 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | 5 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep5snow.xml | SKP1 | KART_KINGSNOW_1 | 0 | 3 | 1 | 2 | 0 | 12 | GEMS | 400 | 6 | SKP2 |
| karttype_ep5snow.xml | SKP2 | KART_KINGSNOW_2 | 1 | 6 | 4 | 5 | 3 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | SKP3 |
| karttype_ep5snow.xml | SKP3 | KART_KINGSNOW_3 | 2 | 9 | 7 | 8 | 6 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | SKP4 |
| karttype_ep5snow.xml | SKP4 | KART_KINGSNOW_4 | 3 | 12 | 10 | 11 | 9 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | 6 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep5snow.xml | SBM5 | KART_BOMBSNOW_5 | 5 | 3 | 2 | 2 | 3 | 36 | GEMS | 1200 | 6 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep5snow.xml | SKP5 | KART_KINGSNOW_5 | 5 | 3 | 1 | 3 | 5 | 36 | GEMS | 2500 | 7 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep5snow.xml | SCK5 | KART_CHUCKSNOW_5 | 5 | 4 | 2 | 5 | 3 | 36 | GEMS | 2500 | 7 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep5snow.xml | STR5 | KART_TERENCESNOW_5 | 5 | 6 | 3 | 4 | 5 | 36 | GEMS | 2500 | 8 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep5snow.xml | SCL5 | KART_CHUCKSNOW_LTD_5 | 5 | 5 | 3 | 6 | 4 | 36 | GEMS | 2500 | 9 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep5snow.xml | STL5 | KART_TERENCESNOW_LTD_5 | 5 | 8 | 5 | 6 | 8 | 36 | GEMS | 2500 | 10 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep5snow.xml | SNTA | KART_CHRISTMASPROMO_5 | 5 | 2 | 1 | 2 | 1 | 36 | PROMO | NO_ENCONTRADO_EN_ARCHIVOS | 5 | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep5snow.xml | XMS2 | KART_XMASMK2PROMO_5 | 5 | 1 | 2 | 1 | 2 | 36 | PROMO | NO_ENCONTRADO_EN_ARCHIVOS | 5 | NO_ENCONTRADO_EN_ARCHIVOS |

### Versión modelos_anim_pistas

| archivo | ID | name | tier | top_speed | acceleration | handling | strength | NumUpgradeLevels | CostType | CostAmount | energy | upgrades_to |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| karttype_ep1speedway.xml | RED1 | KART_RED_1 | 0 | 3 | 1 | 1 | 1 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | RED2 |
| karttype_ep1speedway.xml | PNK1 | KART_PINK_1 | 0 | 1 | 1 | 1 | 3 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | PNK2 |
| karttype_ep1speedway.xml | BLK1 | KART_BLACK_1 | 0 | 1 | 1 | 3 | 1 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | BLK2 |
| karttype_ep1speedway.xml | RED2 | KART_RED_2 | 1 | 6 | 4 | 4 | 4 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | RED3 |
| karttype_ep1speedway.xml | PNK2 | KART_PINK_2 | 1 | 4 | 4 | 4 | 6 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | PNK3 |
| karttype_ep1speedway.xml | BLK2 | KART_BLACK_2 | 1 | 4 | 4 | 6 | 4 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | BLK3 |
| karttype_ep1speedway.xml | RED3 | KART_RED_3 | 2 | 9 | 7 | 7 | 7 | 12 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | RED4 |
| karttype_ep1speedway.xml | PNK3 | KART_PINK_3 | 2 | 7 | 7 | 7 | 9 | 12 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | PNK4 |
| karttype_ep1speedway.xml | BLK3 | KART_BLACK_3 | 2 | 7 | 7 | 9 | 7 | 12 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | BLK4 |
| karttype_ep1speedway.xml | RED4 | KART_RED_4 | 3 | 12 | 10 | 10 | 10 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | PNK4 | KART_PINK_4 | 3 | 10 | 10 | 10 | 12 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | BLK4 | KART_BLACK_4 | 3 | 10 | 10 | 12 | 10 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | RED5 | KART_RED_5 | 5 | 2 | 1 | 2 | 4 | 36 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | PNK5 | KART_PINK_5 | 5 | 3 | 2 | 3 | 1 | 36 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | BLK5 | KART_BLACK_5 | 5 | 5 | 3 | 3 | 4 | 36 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep1speedway.xml | BLF5 | KART_BLACKFRIDAY_5 | 5 | 6 | 4 | 4 | 5 | 36 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | KNG1 | KART_KINGPIG_1 | 0 | 1 | 0 | 1 | 4 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | KNG2 |
| karttype_ep2offroad.xml | BLU1 | KART_BLUEBIRD_1 | 0 | 3 | 1 | 2 | 0 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | BLU2 |
| karttype_ep2offroad.xml | TER1 | KART_TERRENCE_1 | 0 | 3 | 2 | 2 | 3 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | TER2 |
| karttype_ep2offroad.xml | KNG2 | KART_KINGPIG_2 | 1 | 4 | 3 | 4 | 7 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | KNG3 |
| karttype_ep2offroad.xml | BLU2 | KART_BLUEBIRD_2 | 1 | 6 | 4 | 5 | 3 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | BLU3 |
| karttype_ep2offroad.xml | TER2 | KART_TERRENCE_2 | 1 | 6 | 5 | 5 | 6 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | TER3 |
| karttype_ep2offroad.xml | KNG3 | KART_KINGPIG_3 | 2 | 7 | 6 | 7 | 10 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | KNG4 |
| karttype_ep2offroad.xml | BLU3 | KART_BLUEBIRD_3 | 2 | 9 | 7 | 8 | 6 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | BLU4 |
| karttype_ep2offroad.xml | TER3 | KART_TERRENCE_3 | 2 | 9 | 8 | 8 | 9 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | TER4 |
| karttype_ep2offroad.xml | KNG4 | KART_KINGPIG_4 | 3 | 10 | 9 | 10 | 13 | 12 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | BLU4 | KART_BLUEBIRD_4 | 3 | 12 | 10 | 11 | 9 | 12 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | TER4 | KART_TERRENCE_4 | 3 | 12 | 11 | 11 | 12 | 12 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | KNG5 | KART_KINGPIG_5 | 5 | 2 | 1 | 2 | 4 | 36 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | BLU5 | KART_BLUEBIRD_5 | 5 | 3 | 2 | 3 | 1 | 36 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep2offroad.xml | TER5 | KART_TERRENCE_5 | 5 | 5 | 3 | 3 | 4 | 36 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep3flying.xml | MST1 | KART_MOUSTACHE_1 | 0 | 1 | 0 | 1 | 4 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | MST2 |
| karttype_ep3flying.xml | WHT1 | KART_WHITE_1 | 0 | 3 | 1 | 2 | 0 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | WHT2 |
| karttype_ep3flying.xml | ORN1 | KART_ORANGE_1 | 0 | 3 | 2 | 2 | 3 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | ORN2 |
| karttype_ep3flying.xml | MST2 | KART_MOUSTACHE_2 | 1 | 4 | 3 | 4 | 7 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | MST3 |
| karttype_ep3flying.xml | WHT2 | KART_WHITE_2 | 1 | 6 | 4 | 5 | 3 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | WHT3 |
| karttype_ep3flying.xml | ORN2 | KART_ORANGE_2 | 1 | 6 | 5 | 5 | 6 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | ORN3 |
| karttype_ep3flying.xml | MST3 | KART_MOUSTACHE_3 | 2 | 7 | 6 | 7 | 10 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | MST4 |
| karttype_ep3flying.xml | WHT3 | KART_WHITE_3 | 2 | 9 | 7 | 8 | 6 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | WHT4 |
| karttype_ep3flying.xml | ORN3 | KART_ORANGE_3 | 2 | 9 | 8 | 8 | 9 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | ORN4 |
| karttype_ep3flying.xml | MST4 | KART_MOUSTACHE_4 | 3 | 10 | 9 | 10 | 13 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep3flying.xml | WHT4 | KART_WHITE_4 | 3 | 12 | 10 | 11 | 9 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep3flying.xml | ORN4 | KART_ORANGE_4 | 3 | 12 | 11 | 11 | 12 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep3flying.xml | MST5 | KART_MOUSTACHE_5 | 5 | 2 | 1 | 2 | 4 | 36 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep3flying.xml | WHT5 | KART_WHITE_5 | 5 | 3 | 2 | 3 | 1 | 36 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep3flying.xml | ORN5 | KART_ORANGE_5 | 5 | 5 | 3 | 3 | 4 | 36 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep4stunt.xml | YEL1 | KART_YELLOWROCKET_1 | 0 | 1 | 0 | 1 | 4 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | YEL2 |
| karttype_ep4stunt.xml | GRN1 | KART_GREEN_1 | 0 | 3 | 1 | 2 | 0 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | GRN2 |
| karttype_ep4stunt.xml | HLM1 | KART_HELMETPIG_1 | 0 | 3 | 2 | 2 | 3 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | HLM2 |
| karttype_ep4stunt.xml | YEL2 | KART_YELLOWROCKET_2 | 1 | 4 | 3 | 4 | 7 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | YEL3 |
| karttype_ep4stunt.xml | GRN2 | KART_GREEN_2 | 1 | 6 | 4 | 5 | 3 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | GRN3 |
| karttype_ep4stunt.xml | HLM2 | KART_HELMETPIG_2 | 1 | 6 | 5 | 5 | 6 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | HLM3 |
| karttype_ep4stunt.xml | YEL3 | KART_YELLOWROCKET_3 | 2 | 7 | 6 | 7 | 10 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | YEL4 |
| karttype_ep4stunt.xml | GRN3 | KART_GREEN_3 | 2 | 9 | 7 | 8 | 6 | 12 | COINS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | GRN4 |
| karttype_ep4stunt.xml | HLM3 | KART_HELMETPIG_3 | 2 | 9 | 8 | 8 | 9 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | HLM4 |
| karttype_ep4stunt.xml | YEL4 | KART_YELLOWROCKET_4 | 3 | 10 | 9 | 10 | 13 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep4stunt.xml | GRN4 | KART_GREEN_4 | 3 | 12 | 10 | 11 | 9 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep4stunt.xml | HLM4 | KART_HELMETPIG_4 | 3 | 12 | 11 | 11 | 12 | 12 | GEMS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep4stunt.xml | YEL5 | KART_YELLOWROCKET_5 | 5 | 2 | 1 | 2 | 4 | 36 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep4stunt.xml | GRN5 | KART_GREEN_5 | 5 | 3 | 2 | 3 | 1 | 36 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| karttype_ep4stunt.xml | HLM5 | KART_HELMETPIG_5 | 5 | 5 | 3 | 3 | 4 | 36 | FREE | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |

## 6. CarSpec por modelo (cars_carspec)

| archivo | m_sNameStringID | m_iUpgradeLevel | m_fMass | m_fDrag | m_fDownForce | m_fTorqueScalar | m_fBelowMinSpeedThrust | m_fMinDesiredSpeed | m_fSlidingTargetAngularVel | m_fFragility | fPeakGrip (ruedas) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| kart_base.xml | KART_BASE | 1 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_black_blackfriday.xml | KART_BLACKFRIDAY | 5 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_black_upgrade1.xml | KART_BLACK | 1 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_black_upgrade2.xml | KART_BLACK | 2 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_black_upgrade3.xml | KART_BLACK | 3 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_black_upgrade4.xml | KART_BLACK | 4 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_black_upgrade5.xml | KART_BLACK | 5 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_bluebird_upgrade1.xml | KART_BLUEBIRD | 1 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_bluebird_upgrade2.xml | KART_BLUEBIRD | 2 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_bluebird_upgrade3.xml | KART_BLUEBIRD | 3 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_bluebird_upgrade4.xml | KART_BLUEBIRD | 4 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_bluebird_upgrade5.xml | KART_BLUEBIRD | 5 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_blueburner_upgrade5.xml | KART_BLUEBURNER | 5 | 285.000000 | 0.2500 | 1.3000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_bombsnow_upgrade1.xml | KART_BOMBSNOW | 1 | 285.000000 | 0.2500 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_bombsnow_upgrade2.xml | KART_BOMBSNOW | 2 | 285.000000 | 0.2500 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_bombsnow_upgrade3.xml | KART_BOMBSNOW | 3 | 285.000000 | 0.2500 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_bombsnow_upgrade4.xml | KART_BOMBSNOW | 4 | 285.000000 | 0.2500 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_bombsnow_upgrade5.xml | KART_BOMBSNOW | 5 | 285.000000 | 2.2000 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.500000 | 0.30 | 1.500000 |
| kart_christmaspromo.xml | KART_CHRISTMASPROMO | 5 | 285.000000 | 0.2500 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_chucksnow_ltd.xml | KART_CHUCKSNOW_LTD | 5 | 285.000000 | 2.0000 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.0000 / 1.00000 |
| kart_chucksnow_upgrade5.xml | KART_CHUCKSNOW | 5 | 285.000000 | 2.100 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.0000 / 1.20000 |
| kart_goat.xml | KART_GOAT | 5 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_green_upgrade1.xml | KART_GREEN | 1 | 285.000000 | 0.2500 | 1.3000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_green_upgrade2.xml | KART_GREEN | 2 | 285.000000 | 0.2500 | 1.3000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_green_upgrade3.xml | KART_GREEN | 3 | 285.000000 | 0.2500 | 1.3000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_green_upgrade4.xml | KART_GREEN | 4 | 285.000000 | 0.2500 | 1.3000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_green_upgrade5.xml | KART_GREEN | 5 | 285.000000 | 0.2500 | 1.300000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_halbuggy_upgrade5.xml | KART_HALBUGGY | 5 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_halloween.xml | KART_HALLOWEEN | 5 | 350.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_helmetpig_upgrade1.xml | KART_HELMETPIG | 1 | 285.000000 | 0.2500 | 1.3.00000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_helmetpig_upgrade2.xml | KART_HELMETPIG | 2 | 285.000000 | 0.2500 | 1.3.00000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_helmetpig_upgrade3.xml | KART_HELMETPIG | 3 | 285.000000 | 0.2500 | 1.3.00000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_helmetpig_upgrade4.xml | KART_HELMETPIG | 4 | 285.000000 | 0.2500 | 1.3.00000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_helmetpig_upgrade5.xml | KART_HELMETPIG | 5 | 285.000000 | 0.2500 | 1.300000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_kingpig_upgrade1.xml | KART_KINGPIG | 1 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_kingpig_upgrade2.xml | KART_KINGPIG | 2 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_kingpig_upgrade3.xml | KART_KINGPIG | 3 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_kingpig_upgrade4.xml | KART_KINGPIG | 4 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_kingpig_upgrade5.xml | KART_KINGPIG | 5 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_kingsnow_upgrade1.xml | KART_KINGSNOW | 1 | 285.000000 | 0.2500 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_kingsnow_upgrade2.xml | KART_KINGSNOW | 2 | 285.000000 | 0.2500 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_kingsnow_upgrade3.xml | KART_KINGSNOW | 3 | 285.000000 | 0.2500 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_kingsnow_upgrade4.xml | KART_KINGSNOW | 4 | 285.000000 | 0.2500 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_kingsnow_upgrade5.xml | KART_KINGSNOW | 5 | 285.000000 | 2.100 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.000000 / 2.100000 |
| kart_monkey.xml | KART_MONKEY | 5 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_moustache_upgrade1.xml | KART_MOUSTACHE | 1 | 200.000000 | 0.2500 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.5 | 0.730000 |
| kart_moustache_upgrade2.xml | KART_MOUSTACHE | 2 | 200.000000 | 0.2500 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.5 | 0.730000 |
| kart_moustache_upgrade3.xml | KART_MOUSTACHE | 3 | 200.000000 | 0.2500 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.5 | 0.730000 |
| kart_moustache_upgrade4.xml | KART_MOUSTACHE | 4 | 200.000000 | 0.2500 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.5 | 0.730000 |
| kart_moustache_upgrade5.xml | KART_MOUSTACHE | 5 | 200.000000 | 0.2500 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.5 | 0.730000 |
| kart_orange_upgrade1.xml | KART_ORANGE | 1 | 200.000000 | 0.70 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.25 | 0.730000 |
| kart_orange_upgrade2.xml | KART_ORANGE | 2 | 200.000000 | 0.70 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.25 | 0.730000 |
| kart_orange_upgrade3.xml | KART_ORANGE | 3 | 200.000000 | 0.70 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.25 | 0.730000 |
| kart_orange_upgrade4.xml | KART_ORANGE | 4 | 200.000000 | 0.70 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.25 | 0.730000 |
| kart_orange_upgrade5.xml | KART_ORANGE | 5 | 200.000000 | 0.70 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.25 | 0.730000 |
| kart_pigrally_upgrade5.xml | KART_PIGRALLY | 5 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_pink_upgrade1.xml | KART_PINK | 1 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_pink_upgrade2.xml | KART_PINK | 2 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_pink_upgrade3.xml | KART_PINK | 3 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_pink_upgrade4.xml | KART_PINK | 4 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_pink_upgrade5.xml | KART_PINK | 5 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_redjet_upgrade5.xml | KART_REDJET | 5 | 200.000000 | 0.2500 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.5 | 0.730000 |
| kart_red_upgrade1.xml | KART_RED | 1 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_red_upgrade2.xml | KART_RED | 2 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_red_upgrade3.xml | KART_RED | 3 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_red_upgrade4.xml | KART_RED | 4 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_red_upgrade5.xml | KART_RED | 5 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_target_air.xml | KART_TARGET_AIR | 5 | 200.000000 | 0.2500 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.5 | 0.730000 |
| kart_target_rockyroad.xml | KART_TARGET_ROCKYROAD | 5 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_target_seedway.xml | KART_TARGET_SEEDWAY | 5 | 230.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_target_snow.xml | KART_TARGET_SUBZERO | 5 | 250.000000 | 0.2500 | 9.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_target_stunt.xml | KART_TARGET_STUNT | 5 | 285.000000 | 0.2500 | 1.300000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_terencesnow_ltd.xml | KART_TERENCESNOW_LTD | 5 | 285.000000 | 0.2500 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_terencesnow_upgrade5.xml | KART_TERENCESNOW | 5 | 285.000000 | 0.2500 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_terrence_upgrade1.xml | KART_TERRENCE | 1 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_terrence_upgrade2.xml | KART_TERRENCE | 2 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_terrence_upgrade3.xml | KART_TERRENCE | 3 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_terrence_upgrade4.xml | KART_TERRENCE | 4 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_terrence_upgrade5.xml | KART_TERRENCE | 5 | 450.000000 | 0.70 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.000000 | 0.25 | 0.730000 |
| kart_thanksgiving5.xml | KART_THANKSGIVING | 5 | 350.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_theme007_upgrade5.xml | KART_BLACK | 4 | 285.000000 | 0.2500 | 1.000000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_white_upgrade1.xml | KART_WHITE | 1 | 200.000000 | 0.2500 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.5 | 0.730000 |
| kart_white_upgrade2.xml | KART_WHITE | 2 | 200.000000 | 0.2500 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.5 | 0.730000 |
| kart_white_upgrade3.xml | KART_WHITE | 3 | 200.000000 | 0.2500 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.5 | 0.730000 |
| kart_white_upgrade4.xml | KART_WHITE | 4 | 200.000000 | 0.2500 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.5 | 0.730000 |
| kart_white_upgrade5.xml | KART_WHITE | 5 | 200.000000 | 0.2500 | -0.700000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.400000 | 0.5 | 0.730000 |
| kart_xmasmk2promo5.xml | KART_XMASMK2PROMO | 5 | 285.000000 | 0.2500 | 0.975000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_yellowrocket_upgrade1.xml | KART_YELLOWROCKET | 1 | 285.000000 | 0.2500 | 1.3.00000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_yellowrocket_upgrade2.xml | KART_YELLOWROCKET | 2 | 285.000000 | 0.2500 | 1.3.00000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_yellowrocket_upgrade3.xml | KART_YELLOWROCKET | 3 | 285.000000 | 0.2500 | 1.3.00000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_yellowrocket_upgrade4.xml | KART_YELLOWROCKET | 4 | 285.000000 | 0.2500 | 1.3.00000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |
| kart_yellowrocket_upgrade5.xml | KART_YELLOWROCKET | 5 | 285.000000 | 0.2500 | 1.300000 | 0.320000 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1.600000 | 0.5 | 0.730000 |

## 7. Extremos min/max (cars_carxml)

| archivo | m_sNameStringID | m_iUpgradeLevel | m_fMass | m_fDrag | m_fDownForce | m_fTorqueScalar | m_fBelowMinSpeedThrust | m_fMinDesiredSpeed | m_fSlidingTargetAngularVel | m_fFragility | fPeakGrip (ruedas) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| kart_base_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_base_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_blackfriday_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_blackfriday_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_black_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_black_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_bluebird_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_bluebird_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_blueburner_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_blueburner_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_bombsnow_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1.5 / 1 |
| kart_bombsnow_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_christmaspromo_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1.5 / 1 |
| kart_christmaspromo_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_chucksnow_ltd_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1.5 / 1 |
| kart_chucksnow_ltd_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_chucksnow_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1.5 / 1 |
| kart_chucksnow_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_goat_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1.5 / 1 |
| kart_goat_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_green_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_green_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_halbuggy_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_halbuggy_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_halloween_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_halloween_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_helmetpig_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_helmetpig_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_kingpig_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_kingpig_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_kingsnow_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1.5 / 1 |
| kart_kingsnow_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_monkey_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1.5 / 1 |
| kart_monkey_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_moustache_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_moustache_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_orange_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_orange_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_pigrally_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_pigrally_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_pink_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_pink_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 1 | 0 |
| kart_redjet_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_redjet_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_red_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_red_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_snowoffroad_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_snowoffroad_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 0 |
| kart_snowtest_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_snowtest_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_target_air_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_target_air_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_target_rockyroad_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_target_rockyroad_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_target_seedway_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_target_seedway_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_target_snow_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_target_snow_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_target_stunt_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_target_stunt_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_terencesnow_ltd_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1.5 / 1 |
| kart_terencesnow_ltd_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_terencesnow_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1.5 / 1 |
| kart_terencesnow_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_terrence_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_terrence_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_thanksgiving_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 / 1.00000 |
| kart_thanksgiving_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_theme007_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_theme007_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_white_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_white_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_xmasmk2promo_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1.5 / 1 |
| kart_xmasmk2promo_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |
| kart_yellowrocket_max.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 10000 | 40.0 | 10 | 0 | 1 |
| kart_yellowrocket_min.xml | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS | 0 | 40.0 | 0 | 10 | 0 |

## 8. Progresión por CC (CampaignEvent)

| tag | eventIndex | campaignCC | energyCost | aiSkillMin | aiSkillMax |
| --- | --- | --- | --- | --- | --- |
| C01 | 49 | 55 | 1 | 0.0 | 0.2 |
| C02 | 14 | 57 | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C03 | 74 | 58 | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C04 | 23 | 59 | 1 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C05 | 35 | 60 | 1 | 0.0 | 0.13 |
| C06 | 50 | 65 | 3 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C07 | 256 | 55 | 3 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C08 | 194 | 60 | 3 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C09 | 268 | 62 | 3 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C010 | 71 | 75 | 3 | 0.0 | 0.5 |
| C011 | 61 | 80 | 6 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C012 | 460 | 55 | 6 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C013 | 411 | 60 | 6 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C014 | 436 | 65 | 6 | 0.0 | 0.23 |
| C015 | 216 | 85 | 6 | 0.0 | 0.35 |
| C016 | 59 | 90 | 7 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C017 | 483 | 85 | 7 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C018 | 294 | 95 | 7 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C019 | 424 | 95 | 7 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C020 | 253 | 105 | 7 | 0.0 | 0.43 |
| C021 | 75 | 113 | 8 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C022 | 447 | 114 | 8 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C023 | 205 | 109 | 8 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C024 | 38 | 137 | 8 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C025 | 289 | 127 | 8 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C026 | 484 | 140 | 10 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C027 | 85 | 60 | 10 | 0.0 | 0.45 |
| C028 | 110 | 90 | 10 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C029 | 96 | 120 | 10 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C030 | 107 | 140 | 10 | 0.0 | 0.48 |
| C031 | 230 | 146 | 10 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C032 | 132 | 147 | 10 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C033 | 412 | 179 | 11 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C034 | 24 | 181 | 11 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C035 | 143 | 165 | 15 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C036 | 39 | 224 | 12 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C037 | 448 | 225 | 12 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C038 | 76 | 278 | 12 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C039 | 243 | 165 | 12 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C040 | 180 | 188 | 16 | 0.15 | 0.28 |
| C041 | 267 | 175 | 13 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C042 | 314 | 60 | 12 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C043 | 332 | 90 | 12 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C044 | 350 | 120 | 13 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C045 | 325 | 180 | 17 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C046 | 121 | 233 | 13 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C047 | 169 | 271 | 13 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C048 | 485 | 272 | 14 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C049 | 303 | 197 | 14 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C050 | 361 | 217 | 18 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C051 | 292 | 249 | 14 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C052 | 242 | 287 | 15 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C053 | 328 | 237 | 15 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C054 | 375 | 254 | 15 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |
| C055 | 397 | 299 | 20 | NO_ENCONTRADO_EN_ARCHIVOS | NO_ENCONTRADO_EN_ARCHIVOS |

## 9. Asociación personaje ↔ modelo CarSpec (charxml)

Ruta: paks_y_rust/PACK_JUEGO_CLAUDE/datos_campana/charxml/. Enlaza personajes con modelos de física (cars_carspec), no con los baseID de la sección 3.

| archivo | Name | Pilot | Kart m_sNameStringID | m_iUpgradeLevel |
|---|---|---|---|---|
| boss_001.xml | Boss | Black | KART_BLACK | 3 |
| boss_002.xml | Boss | Black | KART_BLACK | 3 |
| boss_003.xml | Boss | Black | KART_BLACK | 3 |
| boss_004.xml | Boss | Pink | KART_PINK | 3 |
| boss_005.xml | Boss | Pink | KART_PINK | 3 |
| boss_006.xml | Boss | Pink | KART_PINK | 3 |
| boss_007.xml | Boss | Big_Red | KART_TERRENCE | 4 |
| boss_008.xml | Boss | Big_Red | KART_TERRENCE | 3 |
| boss_009.xml | Boss | Big_Red | KART_TERRENCE | 3 |
| boss_010.xml | Boss | Blue | KART_BLUEBIRD | 3 |
| boss_011.xml | Boss | Blue | KART_BLUEBIRD | 3 |
| boss_012.xml | Boss | Blue | KART_BLUEBIRD | 3 |
| boss_013.xml | Boss | King_Pig | KART_KINGPIG | 3 |
| boss_014.xml | Boss | King_Pig | KART_KINGPIG | 3 |
| boss_015.xml | Boss | King_Pig | KART_KINGPIG | 3 |
| boss_016.xml | Boss | White | KART_WHITE | 3 |
| boss_017.xml | Boss | White | KART_WHITE | 3 |
| boss_018.xml | Boss | White | KART_WHITE | 3 |
| boss_019.xml | Boss | Moustache_Pig | KART_MOUSTACHE | 4 |
| boss_020.xml | Boss | Moustache_Pig | KART_MOUSTACHE | 3 |
| boss_021.xml | Boss | Moustache_Pig | KART_MOUSTACHE | 3 |
| boss_022.xml | Boss | Orange | KART_ORANGE | 3 |
| boss_023.xml | Boss | Orange | KART_ORANGE | 3 |
| boss_024.xml | Boss | Orange | KART_ORANGE | 3 |
| boss_025.xml | Boss | Helmet_Pig | KART_HELMETPIG | 3 |
| boss_026.xml | Boss | Helmet_Pig | KART_HELMETPIG | 3 |
| boss_027.xml | Boss | Helmet_Pig | KART_HELMETPIG | 3 |
| boss_028.xml | Boss | Green | KART_GREEN | 4 |
| boss_029.xml | Boss | Green | KART_GREEN | 3 |
| boss_030.xml | Boss | Green | KART_GREEN | 3 |
| boss_031.xml | Boss | Yellow | KART_YELLOWROCKET | 3 |
| boss_032.xml | Boss | Yellow | KART_YELLOWROCKET | 3 |
| boss_033.xml | Boss | Yellow | KART_YELLOWROCKET | 3 |
