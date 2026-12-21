# Sonido

## Origen
- `juego_291/assets/data/audio/`: `sounds_core.pak`, `music_core.pak`, `music_additional.pak`, `sound.xml` (solo lectura).
- 1074 `.xopus` convertidos a `assets/audio/**.ogg` con `tools/import_audio.js` (FFmpeg).
- `data/audio/sound.json`: los *atoms* de `sound.xml` (variantes, volumen, rango de tono, mezcla), más `Blenders` y `Switches` en bruto.
- `sound.xml` referencia 891 archivos; faltan 3 (menú "skynest", que el proyecto no tiene). 185 archivos están importados pero ningún atom los nombra.

## Asignación (`scripts/sfx.gd`)
Los archivos, volúmenes y tonos vienen de `sound.xml`. **Qué momento del juego dispara cada atom es decisión nuestra, por el nombre.**

| Momento | Atom |
|---|---|
| Menú principal / resultados | `aby_music_main_menu`, `aby_music_results` |
| Carrera: Seedway, Rocky Road, Air | `aby_music_cobalt`, `_rocky_road`, `_aerie_peaks` |
| Carrera: Stunt, Sub Zero | `aby_music_stunt` (archivo sin atom), `_aerie_peaks` (aproximado) |
| Ambiente | `aby_ambience_ep_0N_loop` (N = número de tema - 1, aproximado) |
| Ganar / perder | `aby_music_win_race` / `_lose_race`, `aby_ui_result_finish`, voz `win` / `lose` |
| Resortera | `aby_general_slingshot_pull`, `_fire_human`, `aby_ui_countdown_go`, voz `raceintro1` |
| Ruedas | `aby_kart_rolling_wood_upgrade1` / `_grass_loop` / `_snow_loop` / `_air_loop`; tono -2..+2 entre 0 y 40 m/s (Blender del XML) |
| Derrape | `aby_kart_drift_{wood,snow}_{start,loop,stop}` |
| Turbo | `aby_powerup_boost_{start,loop,stop}`, `aby_powerup_powerdrift_start` |
| Choque fuerte / golpe / roce | `aby_kart_crash_wood_upgrade1` + escombros / `_hit_wood_hard` / `_hit_wood_light` (nieve: `_snow_`) |
| Daño y destrucción | `aby_kart_debris_bolts_01`, `_crash_wood_upgrade2`, `_debris_metal_01` |
| Aterrizaje, planeador | `aby_kart_landing_wood`, `aby_kart_stunt_air_loop` |
| Reaparición / mareo | `aby_general_respawn_human`, voz `dizzy_loop_2d` |
| Objetos | monedas, fruta, gema (nitro), boost, TNT, checkpoint (`aby_general_gate_hit`) |
| Poderes | `aby_abilities_<pájaro>_*_human`; rivales `_ai`, más bajo según distancia |
| Voces | `aby_voice_<pájaro>_{select,raceintro1,ability,ability_ready,accelerate,jump_short,landing,collision,crash,fly,chatter,upgrade,win,lose,horn,taunt}` |
| Menús | `aby_ui_forward` / `back`, `garage_in` / `out`, `intree` / `outree`, `character_select_whoosh`, `purchase`, `upgrade_kart`, `pause` |

## Sin usar o sin equivalente
- Karts navideños, cabra y Acción de Gracias, jenga, batalla contra jefes, ruleta, gacha, skynest: el proyecto no tiene esas funciones.
- Ruedas metálicas y mejora 2: siempre suena madera, mejora 1.
- `Switches` (golpe según intensidad) no se interpretan: se usa el tipo de choque del kart.
- Big Red no tiene voz `fly`; White y Big Red no tienen `ability_ready`.
