# Rediseño luminoso del /dashboard de educlaret + alternador claro/oscuro conectado (desplegando b6f51ed)

**Date:** 2026-12-03
**Status:** IN PROGRESS (código subido y DESPLEGADO: `b6f51ed` READY y servido por educlaret.vercel.app; falta revisar contraste oscuro en navegador)
**Bead(s):** none
**Epic:** Rediseño visual Claret de educlaret (landing, dashboard, perfil, docente, practica/*, modulo, seccion)
**Chain:** `standalone-dcc5d559` seq `1`
**Parent:** `none — first in chain`
**Prior chain:** none — first in chain

---

## Related Handoffs

- Ninguno (esta es la primera carpeta `plans/handoffs/` del repo).

## Reference Documents

- `AGENTS.md` (raíz del repo) — AVISO: "Esto NO es el Next.js que conoces"; leer `node_modules/next/dist/docs/` antes de escribir código Next. Lo regenera `next dev`.
- `C:\Users\Joan\.claude\CLAUDE.md` — instrucciones globales del usuario (Chief of Staff; regla: nunca enviar/publicar sin aprobación; no aplican al código pero sí al estilo de trabajo).
- Memoria: `C:\Users\Joan\.claude\projects\C--Users-Joan-educlaret\memory\url-produccion-educlaret.md` (+ línea en `MEMORY.md`): la URL de producción es **https://educlaret.vercel.app**, NUNCA `educlaret-educlaret.vercel.app`.

## The Goal

educlaret es una app de inglés (Next.js + Supabase, identidad Claret: granates, oro, crema) con ruta tipo Duolingo: 8 etapas (A1→C1), cada etapa con 50 estrellas en bloques de 10 (1–10 … 41–50), XP, racha, diamanticos, niveles, ranked por salón, docente y perfil. El usuario (hispanohablante, trabaja en español) viene pidiendo rediseños visuales profundos, no reskins, con Framer Motion, asimetría editorial (prohibido centrar y apilar bloques simétricos) y una paleta rica que rompa el aspecto oscuro monótono. Toda la lógica (Supabase, XP, rachas, diamanticos, estrellas, niveles, permisos, rutas) debe quedar intacta. El estado final buscado: dashboard luminoso, editorial, con camino tipo Duolingo, y un alternador claro/oscuro que realmente cambie todo el dashboard; todo en `main` y reflejado en https://educlaret.vercel.app.

## Where We Are

- Rama `main`, árbol limpio tras el último push. HEAD = `b6f51ed2ee638df3a18f917488cba6d1bc9ba0bf` ("Dashboard: alternador claro/oscuro conectado con variantes dark…").
- Commit previo de diseño luminoso: `3361652` (desplegado READY en producción, alias educlaret.vercel.app lo servía).
- Despliegue de `b6f51ed`: `dpl_FrKMBrG311RSFxcM7dZF46ghNzdP`, url `educlaret-kpbm5lhk0-educlaret.vercel.app`, target production, estado **BUILDING** en la última consulta. El alias `educlaret.vercel.app` todavía apuntaba a `dpl_GDmDn1Zx23dmRVduqeqWuNph1knM` (el de `3361652`). NO se volvió a comprobar después.
- `npx tsc --noEmit` sin salida (limpio), `npm run lint` limpio, `npm run build` "✓ Compiled successfully" tras el cambio de modo oscuro.
- `src/app/dashboard/page.tsx`: conserva todo el estado/lógica (usePerfil, useAlmacen de completadas, useEtapaDesbloqueada, tareas de Supabase, XP/racha, `opcionesBloque`, `seccionesVisibles`, `seccionDetalle`, `estadoDetalle`, `desbloqueadaDetalle`). Render: `<Header/>`, alerta de tareas urgentes, luego `<div className="dash-fuentes">` con `HeroDashboard`, y un contenedor `bg-[#FAF7F2] dark:bg-[#140E11]` con grid `lg:grid-cols-[minmax(0,1fr)_360px]`: `<main>` (BandaEtapa + TransicionPresencia entre cuadrícula de 8 TarjetaEtapa, panel de etapa bloqueada o sección del camino con Conmutador de bloques + CaminoNodos + DetalleEstrella) y `<aside>` con PanelLateral.
- `HeroDashboard.tsx`: sección crema-dorada `bg-[#FFF3CF] dark:bg-[#2B2210]` con radial dorado, borde inferior `border-b-[6px] border-[#C98E12]`. Izquierda: botón-mascota dorado, "Hola, nombre", frase con AnimatePresence, H1 gigante Fredoka con el `tema` de la lección (`text-[#5C0A1B] dark:text-[#FFF3CF]`), habilidad, botón 3D granate "Continuar lección" con etiqueta `+XP`, secundario "Ver las 8 etapas". Derecha: cartel granate diagonal (`lg:[clip-path:polygon(14%_0,100%_0,100%_100%,0_100%)]`, gradiente 160deg #B81D38→#7A1026→#5C0A1B) con `AnilloAnimado`, 3 cifras (racha/XP/diamanticos con `ContadorAnimado`) y barra del siguiente logro. Abajo, pista de 5 segmentos de bloque con marcador `layoutId="hero-aqui"` ("← aquí").
- `BandaEtapa.tsx`: losa dorada (gradiente 115deg #FFD25E→#F5B82E→#EFA81A, `border-[#C98E12]`), numeral gigante en `#5C0A1B`, AnimatePresence entre info de etapa y "Las 8 etapas", `Conmutador` Camino/8 etapas, botón tinta "Ver guía de la etapa" y `PanelDesplegable id="guia-etapa"` con vocabulario sobre crema. La losa dorada NO cambia en modo oscuro (a propósito).
- `Conmutador.tsx`: control segmentado 3D con `layoutId={`${id}-pildora`}` (píldora granate, resorte; instantáneo con reduced motion). Se usa para la vista (Camino/8 etapas) y para los bloques (`n/10` por bloque, verde si completo).
- `TarjetaEtapa.tsx`: tarjeta blanca borde tinta, sombra dura por acento (4 familias por pares de etapas: verde #16A34A, oro #F5B82E, granate #B81D38, vino #5C0A1B), losa de color con numeral gigante (✓ si completada) y CEFR/estado; la etapa "actual" ocupa `md:col-span-2` y va en fila (`md:flex-row`); bloqueada = punteada beige con botón "Hacer examen de salto".
- `CaminoNodos.tsx`: geometría `POSICIONES=[50,26,74,50,28,72,50,26,74,50]`, `POR_GRUPO=5`, `ALTO_GRUPO=44`, `ALTO_PASO=128`; SVG con trazo punteado `#D9CFC4` y tramos animados con `pathLength` (verde completados, dorado hacia la actual); franjas por parte con `TINTAS` (oro/rosa/menta); nodos redondos 3D (verde hecho, dorado actual con halo y etiqueta "Sigue tú", beige bloqueado); pulso en el actual; `whileHover`/`whileTap`; `layoutId="foco-fila-camino"` (borde punteado dorado `bg-[#FFF3CF]`) para la fila enfocada.
- `DetalleEstrella.tsx`: ficha tipo boleto (`shadow-[8px_8px_0_#B81D38]`), cabeza dorada, cuerpo de dos columnas (título, habilidad, XP/diamanticos, desglose, botón 3D granate "Jugar estrella n" o mensaje punteado si está bloqueada) y talón perforado con "Ejemplos clave" + consejo; AnimatePresence con clave `seccion.id` y ligero giro de entrada.
- `PanelLateral.tsx` (props `racha, metaDiariaXp, diasActivos, xpSemanal, maxXpSemanal, conAudio`): panel "Hoy" crema-oro con sombra dura dorada y porcentajes grandes, mosaico 2 columnas de accesos (Practicar ancho dorado, Escuchar blanco si hay audio, Ranked granate, Tienda verde → `/tienda`), panel "Tu semana" menta con barras verdes animadas.
- `globals.css`: se añadió `.dash-fuentes` (Nunito en cuerpo, Fredoka para `.titulo-editorial` dentro). Fuentes vía variables `--font-landing-titulo` (Fredoka) y `--font-landing-cuerpo` (Nunito).
- Alternador de tema: el hook `src/lib/useTemaOscuro.ts` guarda en `useAlmacen` la clave `educlaret_modo_oscuro` y hace `document.documentElement.classList.toggle("dark", activo)`; `globals.css` línea 2: `@custom-variant dark (&:where(.dark, .dark *, .dark-theme, .dark-theme *));`. Lo usan `Header.tsx` (línea ~118) y `ConfiguracionClaret.tsx` (línea ~77). `layout.tsx` línea ~41 aplica la clase antes de hidratar.
- Páginas hermanas ya rediseñadas en turnos anteriores (no tocar sin motivo): `seccion/[id]/page.tsx`, `docente/page.tsx`, `perfil/PerfilContenido.tsx`, `modulo/[id]/page.tsx`, `practica/*`, landing, ranked, login, términos.

## What We Tried (Chronological)

1. **Primer pedido grande (mensaje largo con skills anti-ui-slop, frontend-design, Agent skills, ECC, graphify)**: rediseñar dashboard (8 etapas + camino 1-10…41-50), perfil, docente, practica (aventura/audio/libres con opciones 3D, teclas 1-4, Enter, panel verde #16A34A / granate #B81D38), modulo/[id], arreglar ESLint/TS (`fraseMascota`). Resultado: commits `bee23e1` y `1684c37`; en `seccion/[id]/page.tsx` se movió un `useEffect` condicional por encima del return temprano (error de lint "hook condicional"), se quitó `xpParaNivel` sin uso y se reparó mojibake (ida y vuelta cp1252→utf-8 por regex).
2. **Diagnóstico sin editar (mensaje 3)**: el usuario pidió listar herramientas, estado de Git y por qué producción no reflejaba la reforma. Hallazgo: producción se actualiza al empujar a `main`; hubo que verificar que el alias servía el último commit.
3. **Hero editorial (commits `f4eef57`, `32f697c`)**: hero reestructurado, conmutador con `layoutId`, tarjetas de etapa editoriales. El usuario consideró que seguían pareciendo reskins y demasiado oscuros/monótonos.
4. **Pedido con plantilla sin rellenar** ("[ELIGE UNA SOLA PARTE DEL /dashboard]"): se preguntó con AskUserQuestion; respuesta "Hero superior". Resultado: commit `972e7c7` (rediseño editorial con hero a sangre, banda de etapa, camino con franjas, ficha de estrella, panel lateral).
5. **Aclaración de despliegue**: el usuario fijó https://educlaret.vercel.app como referencia (nunca el duplicado). Se verificó con el MCP de Vercel que el alias servía el último `main`; se guardó memoria.
6. **Rediseño radical luminoso (commit `3361652`)**: paleta rica (oro, granates, verde, crema, tinta), hero diagonal, losas de color por etapa, franjas tintadas, ficha-boleto, mosaico lateral, tipografía Fredoka/Nunito con `tabular-nums`, camino tipo Duolingo con trazo animado. Para hacerlo claro de verdad se **eliminaron todas las clases `dark:`** del dashboard y se fijaron hex claros. Deploy `dpl_GDmDn1Zx23dmRVduqeqWuNph1knM` READY y alias OK.
7. **Bug "el alternador no responde" (este turno)**: causa raíz = el toggle SÍ funcionaba (añade/quita `html.dark`) pero el paso 6 había quitado todo `dark:`; no había nada que activar. Solución: script Python (`$TEMP/dk.py`) que añade variantes `dark:` a tokens de superficie/texto neutros por regex (ver tabla en Evidence), excepciones manuales y conversión de las `TINTAS` de estilos en línea a variables CSS (`--f/--t/--fo/--to`) con `bg-[var(--f)] dark:bg-[var(--fo)]` etc. Verificación limpia, commit `b6f51ed`, push OK.
8. **Intentos fallidos / fricciones técnicas** (para no repetir):
   - Scripts Python de parcheo con `\n` dentro de cadenas fallaron ("unterminated string literal"); se arreglaron usando `chr(92)` o evitando escapes. Método estable: scripts que normalizan CRLF→LF con aserción de "exactamente una ocurrencia".
   - El hook "Fact-Forcing Gate" bloquea el primer Bash, los Write de archivos nuevos y los de memoria hasta declarar en texto: quién llama al archivo, que no duplica nada, el esquema de datos y la instrucción literal del usuario; luego se reintenta.
   - context-mode trunca salidas grandes (listados de git/Vercel, Read de archivos grandes): usar Grep/Read con offset o `ctx_search`. Un `Read` de `HeroDashboard.tsx` devolvió un texto de context-mode en vez del contenido; leer con Bash `sed -n`.
   - Tras quitar geometría de page.tsx quedó `PASOS_CAMINO` sin definir (error TS); se sustituyó por 10 literal y se limpiaron imports/variables sin uso hasta lint limpio.
   - Edits que modifican archivos ya leídos obligan a re-leer antes de usar Edit (aviso del harness).

## Key Decisions

- **Dashboard luminoso primero, oscuro después**: se diseñó claro (rompe la monotonía oscura que el usuario rechazó) y luego se añadió modo oscuro por variantes, en vez de rehacer en oscuro. Alternativa rechazada: CSS global por selectores de atributo `[class*=…]` en `globals.css` (hack frágil y toca estilos compartidos).
- **Variantes `dark:` por clase en cada componente** (no tocar `globals.css` ni el hook): cumple "solo /dashboard". Alternativa rechazada: nuevas variables de tema compartidas (afectaría otras páginas).
- **Elementos de marca fijos en ambos temas**: losas doradas, cartel granate, nodos 3D, botones granates/dorados y sombras duras no cambian en oscuro; solo cambian superficies, textos y bordes neutros.
- **Titulares granates → dorado en oscuro** (`dark:text-[#F5B82E]`); el H1 del hero pasa a `#FFF3CF`; verdes de texto → `#6EE7A0`; rojo de texto → `#FF6B83`.
- **TINTAS con variables CSS** (`--f`, `--t`, `--fo`, `--to`) porque `dark:` no puede sobrescribir `style` en línea.
- **Geometría del camino dentro de `CaminoNodos`** (no en page.tsx) para dejar page como orquestador.
- **Dashboard con Fredoka/Nunito vía clase `.dash-fuentes`** (aislada) en lugar de cambiar fuentes globales.
- **No se tocó `/tienda`**: el enlace del acceso "Tienda" apunta a una ruta inexistente (404 preexistente); se avisó al usuario pero no se creó la página (fuera de alcance).
- **Commits sin líneas de atribución** (instrucción del sistema) y sin `--no-verify`; `git add -A` según pidió el usuario.

## Evidence & Data

### Commits recientes (rama main)

| Hash | Resumen |
|---|---|
| `b6f51ed` | Dashboard: alternador claro/oscuro conectado con variantes dark |
| `3361652` | Dashboard: rediseño luminoso (hero diagonal, losas, franjas, boleto, mosaico) |
| `972e7c7` | Dashboard: rediseño editorial completo (hero a sangre, banda, camino, ficha, panel) |
| `32f697c` | Dashboard: hero editorial con lección como titular, libro de cuentas, pista de etapa |
| `f4eef57` | Dashboard: hero reestructurado, conmutador con layoutId, tarjetas editoriales |
| `1684c37` | Rediseño: dashboard, perfil, docente, practica/*, modulo; corrige hook condicional y mojibake |
| `bee23e1` | Rediseño estructural: ruta de nodos, ranking con podio, sección con opciones 3D y teclas 1-4 |
| `03a4a5f` | Rediseño Claret: landing gamificada, ranking del salón y reskin de login/términos/sección |

### Mapeo de modo oscuro aplicado (script `dk.py`, en `$TEMP`)

| Token claro | Variante añadida |
|---|---|
| `bg-[#FAF7F2]` | `dark:bg-[#140E11]` |
| `bg-white` | `dark:bg-[#1F171A]` |
| `bg-[#FFF3CF]` / `bg-[#F6EBCB]` | `dark:bg-[#2B2210]` |
| `bg-[#FFFBF0]` | `dark:bg-[#241B14]` |
| `bg-[#F6F0E8]` | `dark:bg-[#1A1416]` |
| `bg-[#E9E0D6]` | `dark:bg-[#2C2326]` |
| `bg-[#FDF2F4]` | `dark:bg-[#2E1319]` |
| `bg-[#E6F7EC]` | `dark:bg-[#10261B]` |
| `bg-[#C9E8D4]` | `dark:bg-[#1D4030]` |
| `text-[#181214]` | `dark:text-[#F4EEF0]` |
| `text-[#5A4A50]`, `text-[#3A2E2C]` | `dark:text-[#CDBFC4]` |
| `text-[#6B5A55]` | `dark:text-[#B8A8AE]` |
| `text-oro-texto` | `dark:text-[#F5B82E]` |
| `text-[#8A7A74]` | `dark:text-[#9A8A90]` |
| `text-[#0B5A27]` | `dark:text-[#6EE7A0]` |
| `text-[#B81D38]` | `dark:text-[#FF6B83]` |
| `text-[#7A1026]` | `dark:text-[#FFB3C0]` |
| `text-[#5A2A14]` | `dark:text-[#F3C9A8]` |
| `text-[#D9CFC4]` (trazo punteado) | `dark:text-[#4A3A40]` |
| `border-[#CFC3B8]`, `border-[#E3D8CC]` | `dark:border-[#4A3A40]` |
| `border-[#181214]` | `dark:border-[#5A474E]` |

### Tintas del camino (modo claro / oscuro)

| Parte | fondo | texto | fondo oscuro | texto oscuro | marca |
|---|---|---|---|---|---|
| 1 oro | `#FFE9A8` | `#5C3B00` | `#3A2C0E` | `#FFD98A` | `#F5B82E` |
| 2 rosa | `#F9D5DB` | `#5C0A1B` | `#3A1520` | `#FFB3C0` | `#B81D38` |
| 3 menta | `#CFF0DB` | `#0B5A27` | `#12301F` | `#8DF0B4` | `#16A34A` |

### Excepciones manuales tras el script

- Nodo activo del camino: se quitó `dark:text-[#F4EEF0]` (fondo dorado debe mantener texto tinta `#181214`).
- H1 hero, saludo, botón "Ver las 8 etapas", h3 de DetalleEstrella y h2 "Hoy": añadido color dorado/crema en oscuro.
- Las `text-[#5C0A1B]` de BandaEtapa se dejaron (están sobre losa dorada fija).

### Despliegues Vercel (proyecto `prj_aO9sTkw5NS1ccAwaJsb82pwmgN11`, equipo `team_OVUudxx477zO6m9upFAOLCL0`)

| Commit | Deployment | Estado visto | Alias educlaret.vercel.app |
|---|---|---|---|
| `3361652` | `dpl_GDmDn1Zx23dmRVduqeqWuNph1knM` (educlaret-ps39m1j4k) | READY | sí, apuntaba a este |
| `b6f51ed` | `dpl_FrKMBrG311RSFxcM7dZF46ghNzdP` (educlaret-kpbm5lhk0) | READY (confirmado) | sí, alias actualizado |

### Verificación local (último ciclo)

- `npx tsc --noEmit`: sin salida. `npm run lint`: sin avisos. `npm run build`: "✓ Compiled successfully in 1808ms".
- No hubo verificación visual: las rutas autenticadas redirigen a `/login`; no se probó en navegador ni en móvil. Existe un script previo de capturas con Edge headless por CDP (`$TEMP/shot2.js`, puerto 9337) usado en la landing; podría adaptarse con sesión iniciada.

### Paleta Claret de referencia

`#5C0A1B` / `#7A1026` / `#B81D38` granates; `#F5B82E` oro, sombra `#C98E12`, texto sobre claro `#8A5F00` (token `--color-oro-texto`); verde `#16A34A` (sombra `#0B5A27`); crema `#FAF7F2`; tinta `#181214`; botones 3D `border-2 border-b-4/6` con `active:translate-y`.

## Code Analysis

- Tailwind v4: `@custom-variant dark (&:where(.dark, .dark *, .dark-theme, .dark-theme *))` en `src/app/globals.css:2`; el tema oscuro global usa `html.dark { --fondo-app:#08090d; --superficie-1:#0e1119; … }` (líneas ~71–110), distinto (más azulado) del tono cálido que se usó en el dashboard (`#140E11` etc.). Posible incoherencia visual entre el `body` oscuro y las superficies del dashboard.
- `useTemaOscuro()` → `useAlmacen(STORAGE_KEY_TEMA_OSCURO, false, parsearModoOscuro)`; `alternarModoOscuro` guarda `!modoOscuro`; un `useEffect` llama a `aplicarClaseModoOscuro`.
- `CaminoNodos`: `centro(i)=(grupo+1)*ALTO_GRUPO + i*ALTO_PASO + ALTO_PASO/2`; `curva(i,j)` es una cúbica con control a 55% del tramo vertical; `rutaTramo(i)` genera cada segmento animado; el SVG usa `preserveAspectRatio="none"` + `vectorEffect="non-scaling-stroke"`. Nodos desbloqueados si `s.numero <= completadasEtapa + 1`; actual = `numero === numeroActual && !completada`.
- Accesibilidad ya presente: `aria-label` en nodos/links, `aria-pressed` en filas, `aria-expanded/controls` en la guía, `useReducedMotion` en todos los componentes de movimiento.
- `TarjetaEtapa` elige acento con `ACENTOS[Math.min(3, Math.floor((etapaNumero-1)/2))]`.

## Files Changed

### Source code (este bloque de trabajo)
- `src/app/dashboard/page.tsx` — orquestación, fondos y textos con variantes dark, raíz `min-h-screen pb-24 text-[#181214] dark:text-[#F4EEF0] lg:pb-0`.
- `src/app/dashboard/HeroDashboard.tsx` — hero luminoso diagonal; variantes dark.
- `src/app/dashboard/BandaEtapa.tsx` — losa dorada + guía; panel de guía con dark.
- `src/app/dashboard/Conmutador.tsx` — segmentado con `layoutId`.
- `src/app/dashboard/TarjetaEtapa.tsx` — tarjeta de etapa con losa de color; dark en superficies/textos.
- `src/app/dashboard/CaminoNodos.tsx` — camino + geometría; TINTAS con variables CSS.
- `src/app/dashboard/DetalleEstrella.tsx` — ficha boleto con dark.
- `src/app/dashboard/PanelLateral.tsx` — Hoy / accesos / Tu semana con dark.
- `src/app/globals.css` — `.dash-fuentes` (Nunito/Fredoka).

### Tests
- No hay tests automatizados para el dashboard.

### Data & results
- Ninguno; capturas temporales en `$TEMP` (no versionadas).

### Config
- Memoria de Claude: `memory/url-produccion-educlaret.md` y `MEMORY.md`.

## User Feedback & Preferences (REQUIRED — never omit)

- Escribe y piensa en español; las respuestas finales deben ser en español, concretas ("explica en concreto qué transformaste").
- "PROHIBIDO limitarte a un reskin": no basta con cambiar colores/bordes; hay que cambiar arquitectura visual, jerarquía tipográfica y distribución.
- Regla anti-centrado OBLIGATORIA "para este y todos los futuros prompts": nada de contenido centrado ni bloques simétricos apilados; usar columnas de pesos desiguales y ritmo variado.
- Rechaza el "aspecto monótono oscuro": quiere paleta rica (oro, granates, verde, crema) y gradientes con función.
- Cero "AI slop": nada de tarjetas idénticas con adornos vacíos, píldoras/badges por todas partes, ni texto de relleno.
- Framer Motion obligatorio con propósito: `layoutId` para indicadores/pestañas activas, `AnimatePresence` para cambios de estado, reacciones táctiles, y siempre respetando `prefers-reduced-motion`.
- Botones 3D táctiles (`border-b-4`), tipografía expresiva con `tabular-nums`.
- Mantener 100% intacta la lógica (Supabase, XP, rachas, diamanticos, estrellas, niveles, permisos, rutas).
- URL de despliegue de referencia: https://educlaret.vercel.app; nunca `educlaret-educlaret.vercel.app`. Quiere que lo subido a `main` quede reflejado ahí.
- Cierre estándar de cada pedido: explicar cambios + `npx tsc --noEmit` + `npm run lint` + `npm run build` sin errores/avisos + `git add -A`, commit, `git push origin main` + confirmar despliegue.
- Alcance estricto: solo `/dashboard` (page.tsx y componentes propios); no tocar otras rutas ni estilos compartidos salvo que el alternador lo requiera sin alterar otras páginas.
- Ponytail: pidió lite, luego off (dos veces); hoy está OFF → modo normal.
- Mensajes con plantilla sin rellenar: preguntar una sola vez con AskUserQuestion (así se resolvió "Hero superior").

## Where We're Going

1. HECHO: `dpl_FrKMBrG311RSFxcM7dZF46ghNzdP` está READY y `educlaret.vercel.app` apunta a él. Pendiente menor: el commit `b5dc40a` (solo handoff) no se ha subido a origin.
2. Revisión visual en navegador con sesión iniciada: modo oscuro del dashboard (hero, banda, tarjetas, camino, ficha, panel) y móvil; ajustar contrastes que se eligieron a ojo.
3. Decidir si unificar el tono de superficies oscuras del dashboard (`#140E11` cálido) con las variables globales `html.dark` (`#08090d` azulado) o dejar la diferencia.
4. Resolver el enlace `/tienda` (404) — crear la ruta o quitar/redirigir el acceso (es trabajo fuera de /dashboard; proponer al usuario).
5. Aplicar el mismo tratamiento claro/oscuro coherente a otras vistas rediseñadas solo si el usuario lo pide.

## Risks & Blockers

- Ninguno de despliegue: `b6f51ed` READY. El commit del handoff está solo en local hasta hacer `git push origin main`.
- Contraste del modo oscuro no verificado visualmente (tonos elegidos a ojo); posible choque entre `body` oscuro global (`#08090d`) y el fondo del dashboard (`#140E11`).
- Dashboard e interfaces autenticadas no se pueden capturar sin sesión; no hay credenciales de prueba en el repo.
- `/tienda` inexistente (404).
- Avisos de Git "LF will be replaced by CRLF" son inofensivos (autocrlf en Windows).

## Open Questions

- ¿Quiere el usuario que el modo oscuro del dashboard use la misma paleta global (`html.dark`) o la cálida actual?
- ¿Crear la página `/tienda` o retirar el acceso del mosaico lateral?
- ¿Extender el modo claro luminoso a perfil/docente/practica para que coincidan con el dashboard?

## Quick Start for Next Session

```bash
# Estado del repo
cd C:/Users/Joan/educlaret && git status -s && git log --oneline -5

# Contexto previo
# Memoria: C:\Users\Joan\.claude\projects\C--Users-Joan-educlaret\memory\url-produccion-educlaret.md

# Documentos de referencia
# AGENTS.md (leer node_modules/next/dist/docs/ antes de tocar código Next)

# Archivos clave (leer primero)
# src/app/dashboard/page.tsx
# src/app/dashboard/HeroDashboard.tsx
# src/app/dashboard/CaminoNodos.tsx
# src/lib/useTemaOscuro.ts
# src/app/globals.css  (líneas 1-125: custom-variant dark y variables html.dark)

# Despliegue (MCP Vercel): list_deployments sha=b6f51ed2ee638df3a18f917488cba6d1bc9ba0bf,
#   projectId=prj_aO9sTkw5NS1ccAwaJsb82pwmgN11, teamId=team_OVUudxx477zO6m9upFAOLCL0
#   get_alias idOrAlias=educlaret.vercel.app

# Verificar estado local
npx tsc --noEmit && npm run lint && npm run build

# Next action
# Revisar el modo oscuro del dashboard en navegador con sesión iniciada (educlaret.vercel.app) y ajustar contrastes; luego push del commit del handoff si el usuario lo pide.
```

## Session Closed
**Closed at:** 2026-12-03 22:47
**Commit:** the `session: dashboard-redesign-darkmode` commit that includes this note
**Session status:** Handed off to next session
