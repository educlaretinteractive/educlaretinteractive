# EduClaret Interactive

Aplicación web para practicar inglés (A1 → C1) en el Colegio Claret, con ruta de aprendizaje estilo Duolingo, ejercicios con XP/racha calculados en el servidor, modo Ranked online (salas con código, matchmaking y bot adaptativo), perfil con pestañas, logros y tienda de Diamanticos (congelantes de racha, skins, marcos, fondos y títulos), y un modo de aventura con 6.400 ejercicios para repasar sin XP ni vidas.

## Puesta en marcha

1. Instala dependencias: `npm install`.
2. Copia `.env.local.example` a `.env.local` y pon la URL y la clave pública (`anon`) de tu proyecto Supabase.
3. Ejecuta `supabase/setup.sql` en **Supabase → SQL Editor**. Es idempotente: se puede volver a ejecutar sin borrar datos.
   - Crea/actualiza `registrar_intento`, `registrar_seccion_extendida`, `comprar_congelante_racha`, `resumen_participacion`, `obtener_progreso_juego` y `guardar_progreso_juego`.
   - Añade las columnas de progreso del juego, `diamanticos` y `congelantes_racha`, y ajusta RLS/permisos.
   - Tras aplicarlo, Aprender concede Diamanticos en el servidor y los congelantes consumen cuando se faltó un día (zona horaria `America/Bogota`).
   - Aplica también `supabase/salones_codigos.sql` (idempotente). Crea los salones `1A`–`11E`, los códigos de acceso, el historial de cambios de salón y todas las funciones `security definer` con sus permisos. Sin esta migración el registro con código y el panel docente muestran un aviso claro en lugar de fallar.
4. Crea la cuenta docente en **Supabase → Authentication → Users → Add user** con *user metadata* `{"rol":"docente"}` (o `{"rol":"admin"}`). El trigger le crea el perfil sin consumir un código de estudiante. Si la cuenta ya existía antes de aplicar la migración, ajusta su rol en SQL Editor:

   ```sql
   update public.perfiles
      set rol = 'docente', codigo_anonimo = 'DOC-01'
    where id = (select id from auth.users where email = 'docente@colegio.edu.co');
   ```

   Usa `rol = 'admin'` para la cuenta que deba asignar docentes a otros salones. Después entra con esa cuenta, abre `/docente`, elige el salón y pulsa **Asignarme a este salón** (un docente puede tener varios salones). Los administradores también pueden asignar a otro docente escribiendo su correo.

5. Configura el correo de verificación en **Supabase → Authentication → URL Configuration**: la *Site URL* debe apuntar a la app y en *Redirect URLs* añade `http://localhost:3000/auth/confirmar` y el equivalente de producción (`https://TU-DOMINIO/auth/confirmar`). Mantén activada la opción **Confirm email**; el enlace termina en `/auth/confirmar`, donde se valida automáticamente. Tras crear la cuenta aparece un botón **Reenviar correo** si no llega el mensaje.
6. Arranca el servidor: `npm run dev` y abre `http://localhost:3000`.

## Salones, códigos de acceso y panel docente

- **Salones**: grados `1`–`11` × secciones `A`–`E` (55 salones, por ejemplo `1A`, `6B`, `11D`). Cada salón tiene año/cohorte y uno o varios docentes asignados (`salones`, `salon_profesores`).
- **Códigos** (`codigos_acceso`): formato `CLR-6B-7X4K9`, sin caracteres ambiguos (`I`, `O`, `0`, `1`). Estados: **Disponible**, **Activado** (`usado`), **Revocado** y **Vencido**. Se generan de uno en uno o en lotes de 1–40 para un mismo salón, con nombre/correo de referencia y nota opcionales.
- **Alta del estudiante**: `/login` → pestaña **Registro** pide el código (mayúsculas automáticas, **Pegar**, **Limpiar** y validación en vivo). Al ser válido muestra `Grado 11 · Sección D`; el trigger `on_auth_user_created` lo vincula al salón, marca el código como usado y activa el acceso. Sin código, con código inexistente, usado o revocado se muestra un mensaje claro en español; el trigger bloquea el alta, no solo la interfaz.
- **Cuentas existentes**: siguen entrando con correo y contraseña. Si aún no tienen salón, pueden vincular uno desde `/perfil` → **Configuración** → **Mi salón y clase** (también disponible en `/configuracion`). Escribir un código nuevo cambia el salón, revoca el código anterior y guarda el cambio en `historial_cambios_salon`.
- **Estudiante**: la cabecera del perfil muestra `Grado · Salón`, y la tarjeta **Mi salón y clase** muestra el salón, el código enmascarado (con **Ver código** y **Copiar**), el docente asignado, el estado de acceso y los últimos cambios.
- **Docente/admin**: `/docente` añade el selector de salón, resumen de códigos/inscritos/docentes, generador individual o masivo, buscador por código o estudiante, copia/CSV de la lista, y acciones de revocar y regenerar con vista de XP, nivel, racha y última actividad. La navegación inferior muestra **Panel / Salones / Perfil / Ajustes** para el personal docente; los estudiantes conservan **Aprender / Practicar / Ranked / Perfil / Tienda**.
- **Autorización real**: las políticas RLS y las RPC `security definer` deciden quién puede leer o modificar cada dato. `src/proxy.ts` y la cookie `educlaret_acceso` solo evitan redirecciones evidentes; no conceden acceso por sí solos.

### Cómo probar el flujo completo

1. Entra como docente, ve a `/docente`, selecciona por ejemplo **Grado 6 · Sección B** y pulsa **Asignarme a este salón**.
2. Genera 1 código individual (con nombre de referencia) o un lote de 15–30; cópialos o descarga el CSV desde **Códigos y estudiantes**.
3. Cierra sesión y regístrate en `/login` con uno de esos códigos: la confirmación debe indicar **Grado 6 · Sección B** y, al entrar, el perfil debe mostrar ese salón.
4. Abre `/perfil` → **Configuración**: verifica el salón, el código enmascarado y el docente asignado. Prueba **Ver código** y **Copiar**.
5. Genera un código para otro salón y úsalo desde **Mi salón y clase**: debe cambiar el salón, revocar el código anterior y aparecer en **Cambios recientes**.
6. Vuelve a `/docente`, selecciona `6B`: el código debe aparecer como **Activado** con el progreso del estudiante. Prueba **Buscar**, **Revocar** y **Regenerar**.
7. Repite con `1A` y `11E` para comprobar los extremos del rango y con códigos usados/revocados para comprobar los mensajes de error.

## Comandos

- `npm run dev` — servidor de desarrollo.
- `npm run lint` — ESLint.
- `npx tsc --noEmit` — comprobación de tipos.
- `npm run build` — compilación de producción.

## Notas de seguridad

- El anon key es público; la autorización real está en las políticas RLS y en las funciones `security definer`.
- El correo de verificación lo envía Supabase Auth desde el registro; el botón **Reenviar correo** usa `auth.resend` con la misma clave pública. Si el proveedor de correo del proyecto está limitado o los mensajes no llegan, configura un SMTP propio en Supabase → Authentication → Email; la app no guarda secretos de correo.
- La respuesta correcta de los ejercicios **no se envía al navegador**: `registrar_intento` la valida en Supabase y devuelve XP, nivel y racha calculados en el servidor.
- La práctica libre registra intentos pero no otorga XP (`p_es_quiz => false`).
- `codigos_acceso`, `salones` y `historial_cambios_salon` no permiten escritura directa desde el navegador: todo pasa por RPC `security definer`. El panel docente solo consulta los salones donde está asignado; las acciones sensibles (revocar, regenerar, asignar docentes) validan el rol en Supabase, no en la interfaz.
- La racha siempre la calcula Supabase. Si una sección extendida se completa mientras el RPC no está disponible, el XP se apunta una sola vez en `localStorage` por usuario y se muestra como pendiente; cuando el RPC vuelve a responder, el valor del servidor manda y el apunte local se descarta.
- El progreso de etapas/RP/skins se sincroniza con Supabase cuando las funciones SQL están desplegadas; sin ellas la app sigue funcionando con `localStorage` como respaldo.
- Los Diamanticos los concede el servidor solo en el primer acierto de cada ejercicio (2) y en cada sección nueva (5). El cliente guarda el saldo gastable en `localStorage` y solo suma la diferencia frente al total del servidor, así que comprar no se deshace al sincronizar y repetir un ejercicio no duplica premios. Si el RPC no responde, el premio se apunta una sola vez por sección y se muestra como pendiente.
- `guardar_progreso_juego` no acepta moneda ni congelantes: el navegador nunca puede escribir su propio saldo. Los precios y la posesión de artículos son cosméticos; ningún objeto de la tienda cambia XP, RP, vidas ni resultados.
- Los duelos de Ranked usan Supabase Realtime (Broadcast + Presence) en canales públicos: no hay secretos en el cliente ni tablas nuevas. El resultado se calcula en el navegador y se guarda con `guardar_progreso_juego`; para hacerlo autoritativo haría falta mover salas, respuestas y cálculo de RP a SQL/Edge Functions.

## Práctica extendida

- Cada etapa tiene **50 secciones** y cada sección **16 ejercicios** (escribir, opción múltiple, escuchar y hablar). El contenido se genera de forma determinista en `src/lib/contenidoExtendido.ts`, con vocabulario y temas propios de cada nivel (A1 → C1).
- Los ejercicios de **escuchar y hablar se pueden saltar sin penalización**: avanzan como si fueran correctos pero no cuentan como acierto ni como error.
- Cada estrella se juega con **5 vidas**. Un error consume una vida y no permite reintentar; al agotar las 5 vidas la estrella se reinicia desde cero.
- Al reiniciar (o empezar una estrella) se **mezclan los ejercicios y las opciones** para evitar aprender las respuestas de memoria.
- El camino muestra cada sección con una etiqueta de lo que se practica (*Saying hello*, *Ordering at a café*, *Giving directions*, etc.) sobre un trazado decorado.
- Al pulsar **Practicar** se entra directamente en `/practica`, que redirige a `/practica/aventura`: las 8 etapas y las 50 estrellas por etapa (6.400 ejercicios). No da XP, no tiene vidas y permite reintentar, ver explicaciones, navegar entre ejercicios y repasar solo los fallos.
- Los módulos libres del docente siguen en `/practica/libres` y se abren con `?sinXp=1`.
- El progreso por sección se guarda en `localStorage` y, al completar una sección en Aprender, la app intenta registrar el resultado con `registrar_seccion_extendida` (incluido el XP mostrado). Si el SQL no está aplicado, la sección sigue siendo jugable y el XP queda pendiente en el dispositivo.
- El RPC `registrar_seccion_extendida(seccion_id, aciertos, total, xp)` valida que el id de sección exista, que el XP esté entre 8 y 30 y que cada sección solo premie una vez por usuario; los saltos de audio/speaking no penalizan.

## Ranked online

- `src/app/ranked/page.tsx` es la arena 1v1: dos modalidades (bot y online), marcador en vivo, explicación por pregunta, cuenta atrás por respuesta y pantalla de resultado con revancha.
- **Salas privadas**: cada sala genera un código de 6 caracteres (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, sin caracteres ambiguos). Se puede copiar, compartir y también unir escribiendo el código. El anfitrión inicia el duelo cuando entra el rival.
- **Red y matchmaking**: presencia global `educlaret-ranked-red-v1`. Muestra quién está conectado, su rango/RP y ofrece invitaciones; “Buscar rival” empareja con la persona disponible más cercana en RP y rango.
- **Duelo sincronizado**: canal `educlaret-ranked-sala:<código>` con Broadcast de `inicio`, `respuesta`, `abandono` y `revancha`. Las preguntas se derivan de la misma semilla en ambos clientes, así que ven el mismo orden.
- **Banco por rango** (`src/lib/preguntasRanked.ts`): 120 preguntas (24 por rango: Bronce, Plata, Oro, Platino y Diamante), con categoría, explicación y dificultad 1–5. Cada duelo usa 8 preguntas priorizando el rango actual, el inmediatamente inferior y el superior.
- **Bot mejorado** (`src/lib/botRanked.ts`): precisión, estilo, frase y tiempo de reacción dependen del rango; la dificultad de cada pregunta ajusta su probabilidad de acierto. Ya no castiga solo los errores: responde de verdad y compite por tiempo.
- Los cupos con RP se mantienen: 3 duelos de bot cada 15 minutos y hasta 3 seguidos contra el mismo rival online.

## Perfil, Diamanticos y tienda

- `/perfil` tiene seis pestañas accesibles (`role="tablist"`, flechas, `Home`/`End`): **Resumen**, **Racha**, **Skins**, **Tienda y poderes**, **Logros** y **Amigos**.
- **Resumen**: XP, nivel, racha, V/D, etapa, skins equipadas, rango/progreso Ranked, prestige, saldo de Diamanticos y estado de los congelantes.
- **Skins**: 9 avatares de rango/base más 4 exclusivas de tienda. Las de rango se desbloquean por RP; las de tienda requieren compra. La vista previa se guarda con “Guardar skin”.
- **Tienda y poderes** (`src/lib/tienda.ts`): 12 artículos con precios en Diamanticos y una ilustración propia por artículo en `public/tienda/` (SVG). Al pasar el cursor o enfocar una tarjeta se muestra una vista previa ampliada de lo que se va a comprar. Se abre desde `/tienda`, que redirige a `/perfil?pestana=tienda`; ese enlace está justo debajo de **Perfil** en el cuadro lateral de Aprender y en la navegación inferior.
- **Racha**: pestaña propia con los días actuales, progreso hacia la siguiente meta, congelantes disponibles y los títulos ganados. Al llegar a 7, 14, 30, 60 y 100 días se conceden títulos con imagen propia; el nuevo se equipa solo, sin pisar un título comprado, pero puedes equipar cualquier título ya ganado o retirarlo.
  - **Poderes** van arriba: **congelante de racha** (25) y **recordatorio** (gratis), con imagen, existencias y compra directa. La compra del congelante valida saldo en el servidor con `comprar_congelante_racha()`; si faltó exactamente un día, `registrar_intento` y `registrar_seccion_extendida` gastan uno y mantienen la racha. Si la SQL no está aplicada, la compra queda en el dispositivo con un aviso claro.
  - **Skins** (80–140), **marcos** (35–40), **fondos** (50), **títulos** (30–90): solo estética; se equipan o retiran desde la propia tienda y se reflejan en la cabecera del perfil.
- **Logros** (`src/lib/logros.ts`): 16 insignias calculadas a partir del progreso real (secciones, racha, XP, RP, victorias, prestigio, compras y cosméticos equipados). No hay premios que reclamar.
- **Amigos**: lista persistida en `localStorage` con búsqueda, alta y baja. La pestaña se conecta a la misma red Realtime de Ranked: muestra quién está online, su sala, rango y RP; permite añadir rivales conectados y “Retar” abre `/ranked?retar=<id>`, que crea la sala y envía la invitación automáticamente. También avisa si llegan invitaciones mientras estás en el perfil.
- El inventario por usuario vive en `educlaret_inventario:<id>` y el ledger anti-duplicados en `educlaret_diamanticos_ganados:<id>`.

## Interfaz amigable

- Diseño claro y ordenado con la paleta del colegio: granate Claret, crema y dorado en encabezados, botones con sombra inferior y tarjetas sin adornos recargados.
- Sin capa decorativa flotante ni adornos de estrella o corazón. El escudo del colegio se trata siempre como escudo, nunca como mascota.
- `src/app/globals.css` centraliza las animaciones de entrada y el realce de botones, enlaces e iconos al pasar el cursor; todo se desactiva si el sistema pide `prefers-reduced-motion`.
- `src/components/TransicionRutas.tsx` reproduce una entrada suave al cambiar de página sin recargar la cabecera ni perder el estado global.

### Sonido y preferencias

- `src/lib/sonido.ts` genera los efectos con Web Audio: clic suave en botones y enlaces, tono de acierto y tono de error, sin archivos externos.
- `src/components/SonidoGlobal.tsx` escucha los clics de la interfaz y respeta la preferencia guardada en `educlaret_ajustes`.
- La ruta `/configuracion` (engranaje de la cabecera y pestaña de Perfil) permite encender o apagar los efectos de sonido, los mensajes de motivación y los ejercicios de audio.
- Los mensajes de ánimo del inicio se generan en `src/lib/motivacion.ts` y aparecen solo si están activados.

### Ejercicios de audio

- `/practica/audio` reproduce ocho frases en inglés con la voz del navegador (`speechSynthesis`, idioma `en-US`) y pide elegir el significado en español.
- Dan feedback inmediato y sonidos de acierto o error, pero no suman XP ni consumen vidas. Se abre desde Práctica y desde Configuración; si la opción está apagada, la página invita a activarla.

## Recursos visuales

- `public/logo-claret-eagle-v2.jpg` — imagen completa del águila Claret usada en la cabecera y la pantalla de acceso; el logo anterior se conserva como `logo-claret-eagle.png` y su recorte circular como `logo-claret-eagle-circulo.png`.
- `public/mascota-claret-owl.png` — mascota búho usada en el camino y las lecciones.
