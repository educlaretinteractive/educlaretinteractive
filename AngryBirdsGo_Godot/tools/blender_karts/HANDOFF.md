# Handoff — Blender karts (35 diseños × 5 niveles = 175 GLB)

## Estado

- Los 175 GLB están copiados en ambos proyectos.
- **AngryBirdsGo** apunta a los karts nuestros en `character_data.gd` y conserva los originales de Rovio en `_originales/`.
- No hay commit aún.

## Grupos

- **12 karts hechos a mano** se mantuvieron (los originales del juego).
- **23 karts** usan vehículos 3D reales, ordenados de básico a avanzado.
- **5 códigos** llevan turbinas en vez de llantas: **BCNT, CWGN, HGDR, SCSR, BRLR**.

## Pipeline

```
kalt_assets.py → kalt.py / kvariants.py → export_some.py → seats.py → postfix.py → importar en Godot dos veces
```

## Arreglos del juego

- En `kart_stats.gd` ya no se suman las animaciones duplicadas.
- En `kart.gd` no se añaden tacos a las turbinas.
- `postfix.py` quita los efectos de todos los GLB.

## Pendiente

- La locomotora de **CWGN nivel 4** conserva sus ruedas.
- El autobús amarillo de **BBQK nivel 3** es pequeño.
- **TTKR nivel 5** y **BBQK nivel 4** tienen una orientación dudosa.
- No se verificó que los niveles 2 a 5 del garaje carguen nuestros archivos.
- No se corrió el autotest de `wingwreck-godot`.

## Scripts de trabajo

Los scripts de trabajo estaban en la carpeta temporal del scratchpad (se puede borrar).

En `tools/blender_karts` se copiaron: `kalt.py`, `kalt_assets.py`, `kvariants.py`, `seats.py`, `postfix.py` y `lines.json`.

**Faltan:** `export_some.py`, `render_side.py` y `render_some.py` (el pipeline también los usa).

> ¿Quieres que los copie al mismo sitio (`tools/blender_karts`)?
