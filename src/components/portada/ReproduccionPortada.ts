// Both directions have the same number of frames at 24 fps. Native decoding in both
// directions preserves every animation frame and keeps the AAC track synchronized.
export type EstadoSonido = "activo" | "bloqueado" | "silenciado";
export type FormatoPortada = "desktop" | "mobile";
const CUADRO = 1 / 24;
const CUADROS = 768;
export const DURACION_REAL = (CUADROS - 1) * CUADRO;
// Source footage has a crossfade into Rally and a second crossfade back into
// the already completed lesson. These edit points were checked in both MP4s.
// Keep the original media at full quality and apply the same cuts in reverse.
export const CORTES_PORTADA = [
  { desde: 162 * CUADRO, hasta: 178 * CUADRO },
  { desde: 312 * CUADRO, hasta: 376 * CUADRO },
] as const;
export const TRAMOS = [1.3, 3.6, 159 * CUADRO, 309 * CUADRO, 16.25, 17.7, 21.9, 24.9, 28.4, DURACION_REAL] as const;

export function tiempoEditado(t: number) {
  return t - CORTES_PORTADA.reduce((total, corte) =>
    total + Math.max(0, Math.min(t, corte.hasta) - corte.desde), 0);
}
export const DURACION_EDITADA = tiempoEditado(DURACION_REAL);
const limitar = (t: number) => Math.min(DURACION_REAL, Math.max(0, t));

export function crearReproductor(
  ida: HTMLVideoElement,
  vuelta: HTMLVideoElement,
  formato: FormatoPortada,
  alMostrar: (tiempo: number) => void,
  alCargar: () => void,
  alError: () => void,
  alSonido: (estado: EstadoSonido) => void,
  alDireccion: (regreso: boolean) => void,
  alTerminar: () => void,
  sonidoInicial = true,
) {
  let activo = ida;
  let objetivo = 0;
  let posicion = 0;
  let visible = true;
  let solicitado = false;
  let instantaneo = false;
  let eliminado = false;
  let bloqueado = false;
  let sonidoDeseado = sonidoInicial;
  let pendiente = false;
  let token = 0;
  let raf = 0;
  let errorNotificado = false;
  let listo = false;
  let ultimoCuadro = -1;
  let cambio: { medio: HTMLVideoElement; tiempo: number; buscado: boolean } | null = null;
  const observadores = new Map<HTMLVideoElement, number>();
  const medios = [ida, vuelta];
  const ruta = formato === "mobile" ? "rally-vertical" : "rally";
  for (const m of medios) {
    m.defaultMuted = true;
    m.muted = true;
    m.volume = .72;
    m.preservesPitch = true;
    m.playsInline = true;
    m.preload = m === ida ? "auto" : "metadata";
  }
  ida.muted = !sonidoDeseado;
  alSonido(sonidoDeseado ? "bloqueado" : "silenciado");
  alDireccion(false);

  function tiempoLogico(medio: HTMLVideoElement, tiempo = medio.currentTime) {
    return limitar(medio === vuelta ? DURACION_REAL - tiempo : tiempo);
  }
  function tiempoNativo(medio: HTMLVideoElement, logico: number) {
    return limitar(medio === vuelta ? DURACION_REAL - logico : logico);
  }
  function mostrar(t: number) {
    if (eliminado || !Number.isFinite(t)) return;
    posicion = limitar(t);
    const cuadro = Math.min(CUADROS - 1, Math.max(0, Math.round(posicion / CUADRO)));
    if (cuadro === ultimoCuadro) return;
    ultimoCuadro = cuadro;
    ida.dataset.cuadro = String(cuadro);
    vuelta.dataset.cuadro = String(cuadro);
    alMostrar(posicion);
  }
  function observar(medio: HTMLVideoElement) {
    if (eliminado || typeof medio.requestVideoFrameCallback !== "function") return;
    observadores.set(medio, medio.requestVideoFrameCallback((_ahora, info) => {
      if (eliminado) return;
      if (medio === activo && !cambio && !medio.seeking) {
        const tiempo = tiempoLogico(medio, info.mediaTime);
        if (!saltarCorte(tiempo)) mostrar(tiempo);
      }
      observar(medio);
    }));
  }
  function pedir() {
    if (!eliminado && !raf) raf = window.requestAnimationFrame(actualizar);
  }
  function silenciarYParar(medio: HTMLVideoElement) {
    medio.pause();
    if (medio !== activo) medio.muted = true;
  }
  function detener() {
    ++token;
    pendiente = false;
    for (const medio of medios) silenciarYParar(medio);
  }
  function fallo() {
    if (errorNotificado || eliminado) return;
    errorNotificado = true;
    solicitado = false;
    detener();
    alError();
    alTerminar();
  }
  function buscar(medio: HTMLVideoElement, logico: number) {
    if (medio.readyState < 1 || medio.seeking) return false;
    try {
      medio.currentTime = tiempoNativo(medio, logico);
      return true;
    } catch { return false; }
  }
  function saltarCorte(actual: number) {
    if (!solicitado || instantaneo || cambio || activo.seeking) return false;
    const regreso = activo === vuelta;
    // Seek just before the mixed frames are decoded for display. When moving
    // backwards, the exact same edit plays in the opposite direction.
    const corte = CORTES_PORTADA.find(c => regreso
      ? objetivo <= c.desde && actual <= c.hasta + CUADRO * .65 && actual > c.desde + CUADRO * .1
      : objetivo >= c.hasta && actual >= c.desde - CUADRO * .65 && actual < c.hasta - CUADRO * .1);
    if (!corte) return false;
    detener();
    const destino = regreso ? corte.desde - CUADRO : corte.hasta + CUADRO;
    if (buscar(activo, destino)) {
      pedir();
      return true;
    }
    pedir();
    return true;
  }
  function play(medio: HTMLVideoElement) {
    if (eliminado || !visible || document.hidden) return;
    const intento = ++token;
    pendiente = true;
    void medio.play().then(() => {
      if (eliminado || intento !== token || medio !== activo) return;
      alSonido(!sonidoDeseado ? "silenciado" : medio.muted ? "bloqueado" : "activo");
    }).catch(error => {
      if (eliminado || intento !== token || medio !== activo || error?.name === "AbortError") return;
      if (sonidoDeseado && !medio.muted) {
        bloqueado = true;
        medio.muted = true;
        alSonido("bloqueado");
        play(medio);
      } else {
        // Never fall back to stuttering single-frame seeks.
        fallo();
      }
    }).finally(() => {
      if (eliminado || intento !== token) return;
      pendiente = false;
      pedir();
    });
  }
  function finalizar() {
    detener();
    solicitado = false;
    instantaneo = false;
    mostrar(objetivo);
    alTerminar();
  }
  function actualizar() {
    raf = 0;
    if (eliminado || errorNotificado) return;
    if (!visible || document.hidden) {
      detener();
      return;
    }
    if (!solicitado) {
      if (!activo.paused) detener();
      return;
    }

    if (cambio) {
      const nuevo = cambio.medio;
      if (nuevo.error) { fallo(); return; }
      if (nuevo.readyState < 1 || nuevo.seeking) return;
      if (!cambio.buscado) {
        cambio.buscado = true;
        if (Math.abs(tiempoLogico(nuevo) - cambio.tiempo) > CUADRO * .45) {
          if (!buscar(nuevo, cambio.tiempo)) { cambio.buscado = false; pedir(); return; }
          pedir();
          return;
        }
      }
      if (nuevo.readyState < 2) return;
      ++token;
      pendiente = false;
      activo.pause();
      activo.muted = true;
      activo = nuevo;
      cambio = null;
      activo.muted = !sonidoDeseado || bloqueado;
      alDireccion(activo === vuelta);
      mostrar(tiempoLogico(activo));
    }
    if (activo.error || activo.readyState < 1) {
      if (activo.error) fallo();
      return;
    }
    if (activo.seeking) return;
    const actual = tiempoLogico(activo);
    if (instantaneo) {
      if (Math.abs(objetivo - actual) > CUADRO * .55) {
        if (buscar(activo, objetivo)) pedir();
        return;
      }
      if (activo.readyState >= 2) finalizar();
      return;
    }
    // Play natively between edit points; avoid the discarded frames in both
    // directions, including when a long swipe crosses several chapter stops.
    if (saltarCorte(actual)) return;
    // Stop on the selected clean frame, not on a later frame from decoder drift.
    const restante = activo === vuelta ? actual - objetivo : objetivo - actual;
    if (restante <= CUADRO * .5 || activo.ended) {
      detener();
      instantaneo = true;
      pedir();
      return;
    }
    if (activo.readyState < 2) return;
    activo.playbackRate = 1.12;
    if (activo.paused && !pendiente) play(activo);
    if (typeof activo.requestVideoFrameCallback !== "function") mostrar(actual);
    pedir();
  }
  function datos() {
    if (eliminado) return;
    if (ida.readyState >= 2 && !listo) {
      listo = true;
      alCargar();
    }
    pedir();
  }
  function error(evento: Event) {
    if (evento.target === activo || evento.target === cambio?.medio) fallo();
  }
  for (const medio of medios) {
    for (const nombre of ["loadedmetadata", "loadeddata", "canplay", "seeked", "timeupdate", "ended"]) medio.addEventListener(nombre, datos);
    medio.addEventListener("error", error);
    observar(medio);
  }
  ida.src = `/portada/educlaret-scroll-${ruta}.mp4`;
  ida.load();
  let vueltaPreparada = false;

  function orientar(nuevo: HTMLVideoElement, logico: number) {
    if (nuevo === activo) { cambio = null; return; }
    detener();
    if (nuevo === vuelta && !vueltaPreparada) {
      vueltaPreparada = true;
      vuelta.src = `/portada/educlaret-regreso-${ruta}.mp4`;
      vuelta.preload = "auto";
      vuelta.load();
    }
    cambio = { medio: nuevo, tiempo: logico, buscado: false };
  }
  return {
    reproducirHasta(tiempo: number, estatico = false) {
      if (eliminado) return;
      objetivo = limitar(tiempo);
      solicitado = true;
      instantaneo = estatico;
      const origen = tiempoLogico(activo);
      if (estatico) { detener(); cambio = null; }
      else orientar(objetivo < origen - CUADRO * .5 ? vuelta : ida, origen);
      pedir();
    },
    situar(tiempo: number) {
      if (eliminado) return;
      detener();
      cambio = null;
      objetivo = limitar(tiempo);
      instantaneo = true;
      solicitado = true;
      pedir();
    },
    visibilidad(enPantalla: boolean) {
      visible = enPantalla;
      if (!visible) detener();
      else pedir();
    },
    habilitarSonido() {
      if (eliminado) return;
      sonidoDeseado = true;
      bloqueado = false;
      activo.muted = false;
      // Must happen synchronously within the click, tap or key event.
      // If idle, the controller pauses without advancing to another clip.
      play(activo);
    },
    silenciar() {
      sonidoDeseado = false;
      for (const medio of medios) medio.muted = true;
      alSonido("silenciado");
    },
    necesitaSonido() {
      return sonidoDeseado && (bloqueado || activo.muted || !pendiente && activo.paused);
    },
    cerrar() {
      eliminado = true;
      window.cancelAnimationFrame(raf);
      detener();
      for (const medio of medios) {
        const id = observadores.get(medio);
        if (id !== undefined && typeof medio.cancelVideoFrameCallback === "function") medio.cancelVideoFrameCallback(id);
        for (const nombre of ["loadedmetadata", "loadeddata", "canplay", "seeked", "timeupdate", "ended"]) medio.removeEventListener(nombre, datos);
        medio.removeEventListener("error", error);
      }
    },
  };
}
