# EduClaret Interactive · Sistema de diseño base

Fuente: skill **UI/UX Pro Max** (`data/ui-reasoning.csv`, `colors.csv`, `typography.csv`, `ux-guidelines.csv`) + tokens existentes en `src/app/globals.css`.

## Producto y estilo

- Producto: app de aprendizaje de inglés / **language learning app**.
- Estilo recomendado: **Claymorphism + Vibrant & Block-based**, con microinteracciones.
- Efectos clave: **soft press (~200 ms)**, progreso animado, logros desbloqueables.
- Anti-patrones a evitar: diseño aburrido, jerga compleja, exceso de movimiento, animaciones >500 ms.
- La skill marca «dark mode» como anti-patrón genérico para Education; en EduClaret es requisito, así que se mantiene con contraste explícito (ver abajo).

## Color y contraste

Tokens de marca (no sustituir):

| Uso | Token claro | Token oscuro |
| --- | --- | --- |
| Superficie 1 | `#ffffff` | `#111a2e` |
| Superficie 2 | `#fdf6f4` | `#0f172a` |
| Superficie 3 | `#f6e9e8` | `#18223b` |
| Texto | `#3f1121` | `#f1f5f9` |
| Acento | `--color-duo-green` `#9f1239` | mismo acento, sobre fondo oscuro |
| Progreso/éxito | `--color-duo-blue` `#c8912a` | mismo acento |
| Borde sutil | `rgba(116,31,59,.14)` | `rgba(255,255,255,.09)` |

Reglas de la skill:

- Texto normal **≥4.5:1**; nunca gris claro sobre blanco.
- Texto secundario: `slate-600` como mínimo en claro; `slate-300/400` en oscuro.
- Bordes visibles en ambos modos; evitar `border-white/10` en claro.
- El color no puede ser el único indicador: acompañar con icono o texto.

## Jerarquía tipográfica

- Body actual: **Nunito** (ya en `--font-sans`), `line-height: 1.5`, `font-weight: 600`.
- La skill recomienda **Fredoka + Nunito** para apps educativas/infantiles: Fredoka solo para titulares, Nunito para cuerpo.
- Scala modular, sin tamaños aleatorios: `text-xs` (etiquetas), `text-sm` (cuerpo compacto), `text-base` (cuerpo), `text-xl/2xl` (títulos), `text-3xl+` (hitos).
- Máximo 65–75 caracteres por línea en párrafos largos.
- `h1 → h6` secuenciales; el tamaño visual no debe romper el orden semántico.

## Espaciado y layout

- Escala 4 px: `gap-2/3/4/6/8`, padding de tarjeta `p-4 sm:p-5`.
- Contenedores consistentes: `max-w-6xl` en dashboard, `max-w-md` en formularios.
- Áreas táctiles separadas ≥8 px; botones con `cursor-pointer` y foco visible.
- Evitar `100vh` en móvil: usar `min-h-screen`/`dvh` según el caso.
- Reservar espacio antes de contenido asíncrono para evitar saltos de layout.

## Movimiento (helpers en `src/components/motion/`)

- Duraciones: `0.2 s` micro, `0.26 s` entradas, `0.3 s` progreso. Nunca >500 ms.
- Solo `transform`/`opacity` (y `strokeDashoffset` en SVG) para mantener 60 fps.
- `ease-out` para entradas, `ease-in` para salidas; `prefers-reduced-motion` desactiva desplazamientos.
- Animar 1–2 elementos clave por vista; `AnimatePresence initial={false}` para no animar en la hidratación.

## Pre-entrega

- [ ] Contraste verificado en claro y oscuro.
- [ ] Hover/foco sin desplazar layout.
- [ ] Iconos SVG del set existente (`Icono`), sin emojis.
- [ ] Responsive en 375 / 768 / 1024 / 1440 px sin scroll horizontal.
- [ ] Movimiento reducido respetado.
