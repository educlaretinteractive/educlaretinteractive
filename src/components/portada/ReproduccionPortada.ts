// The approved films have exactly 600 frames each, at 24 fps.
export type EstadoSonido = "activo" | "bloqueado" | "silenciado";
export type FormatoPortada = "desktop" | "mobile";
const FPS = 24;
const CUADRO = 1 / FPS;
export const DURACION_REAL = 25 - CUADRO;

/**
 * A scroll-controlled movie, not a slide deck. Forward motion uses the browser's
 * video decoder at a variable speed; backwards motion requests the previous
 * frame. No chapter posters are used once the first media frame is ready.
 */
export function crearReproductor(
  medio: HTMLVideoElement,
  formato: FormatoPortada,
  alMostrar: (tiempo: number) => void,
  alCargar: () => void,
  alError: () => void,
  alSonido: (estado: EstadoSonido) => void,
  sonidoInicial = true,
) {
  let objetivo = 0;
  let enPantalla = false;
  let reducido = false;
  let saltar = false;
  let eliminado = false;
  let raf = 0;
  let rvfc = 0;
  let reproduciendoPendiente = false;
  let reproduccionPermitida = true;
  let listo = false;
  let ultimoMostrado = -1;
  let primerObjetivo = true;

  let sonidoDeseado = sonidoInicial;
  let bloqueado = false;
  let intento = 0;
  medio.defaultMuted = true;
  medio.muted = !sonidoDeseado;
  medio.volume = .72;
  medio.preservesPitch = true;
  alSonido(sonidoDeseado ? "bloqueado" : "silenciado");
  medio.playsInline = true;
  medio.preload = "auto";

  function mostrar(tiempo: number) {
    if (eliminado || !Number.isFinite(tiempo)) return;
    const cuadro = Math.min(599, Math.max(0, Math.round(tiempo * FPS)));
    if (cuadro === ultimoMostrado) return;
    ultimoMostrado = cuadro;
    medio.dataset.cuadro = String(cuadro);
    alMostrar(tiempo);
  }

  // requestVideoFrameCallback reports the frame actually presented on-screen,
  // so the sound cues and scene background follow the motion rather than the wheel.
  function observar() {
    if (eliminado || typeof medio.requestVideoFrameCallback !== "function") return;
    rvfc = medio.requestVideoFrameCallback((_ahora, info) => {
      if (eliminado) return;
      mostrar(info.mediaTime);
      observar();
    });
  }

  function pedir() {
    if (!eliminado && !raf) raf = window.requestAnimationFrame(actualizar);
  }

  function buscar(tiempo: number) {
    if (medio.seeking || medio.readyState < 1) return;
    try {
      medio.currentTime = Math.max(0, Math.min(DURACION_REAL, tiempo));
    } catch { /* Se reintenta al recibir loadedmetadata o seeked. */ }
  }

  function detener() {
    if (!medio.paused) medio.pause();
  }

  function play() {
    const token = ++intento;
    reproduciendoPendiente = true;
    void medio.play().then(() => {
      if (eliminado || token !== intento) return;
      alSonido(!sonidoDeseado ? "silenciado" : medio.muted ? "bloqueado" : "activo");
    }).catch(error => {
      if (eliminado || token !== intento || error?.name === "AbortError") return;
      if (sonidoDeseado && !medio.muted) {
        // Autoplay with sound is restricted on many browsers. Keep motion running.
        bloqueado = true;
        medio.muted = true;
        alSonido("bloqueado");
        if (enPantalla && !document.hidden) play();
      } else {
        reproduccionPermitida = false;
      }
    }).finally(() => {
      if (eliminado || token !== intento) return;
      reproduciendoPendiente = false;
      pedir();
    });
  }

  function actualizar() {
    raf = 0;
    if (eliminado) return;
    if (!enPantalla || document.hidden) {
      detener();
      return;
    }
    if (medio.readyState < 1 || medio.seeking) return;
    const actual = medio.currentTime;
    const diferencia = objetivo - actual;

    if (saltar || reducido) {
      detener();
      saltar = false;
      if (Math.abs(diferencia) > CUADRO * .55) buscar(objetivo);
      return;
    }

    if (diferencia < -CUADRO * 1.15) {
      // Retrocede fotograma por fotograma, sin cambiar por un póster estático.
      detener();
      const anterior = Math.max(0, (Math.floor(actual * FPS + .001) - 1) / FPS + .002);
      buscar(Math.max(objetivo, anterior));
      return;
    }

    if (diferencia > CUADRO * 1.35) {
      if (!reproduccionPermitida) {
        // El browser puede bloquear play(), pero nunca necesitamos una pulsación
        // para avanzar: se buscan los cuadros contiguos, no capítulos completos.
        detener();
        buscar(Math.min(objetivo, (Math.floor(actual * FPS + .001) + 1) / FPS + .002));
        return;
      }
      const velocidad = Math.max(.35, Math.min(2.2, diferencia * 2.25 + .28));
      if (Math.abs(medio.playbackRate - velocidad) > .08) medio.playbackRate = velocidad;
      if (medio.paused && !reproduciendoPendiente) play();
      // Native playback presents the actual consecutive motion frames.
      pedir();
      return;
    }

    detener();
    if (Math.abs(diferencia) > CUADRO * .65) {
      buscar(objetivo);
      return;
    }
    if (medio.readyState >= 2 && typeof medio.requestVideoFrameCallback !== "function") mostrar(medio.currentTime);
  }

  function datos() {
    if (eliminado) return;
    if (medio.readyState >= 2 && !listo) {
      listo = true;
      alCargar();
    }
    if (medio.readyState >= 2 && typeof medio.requestVideoFrameCallback !== "function") mostrar(medio.currentTime);
    pedir();
  }

  function error() {
    detener();
    alError();
  }

  medio.addEventListener("loadedmetadata", datos);
  medio.addEventListener("loadeddata", datos);
  medio.addEventListener("canplay", datos);
  medio.addEventListener("seeked", datos);
  medio.addEventListener("timeupdate", datos);
  medio.addEventListener("error", error);
  medio.addEventListener("ended", pedir);
  observar();
  medio.src = formato === "mobile" ? "/portada/educlaret-scroll-sonoro-vertical.mp4" : "/portada/educlaret-scroll-sonoro.mp4";
  medio.load();

  return {
    habilitarSonido() {
      if (eliminado) return;
      sonidoDeseado = true;
      bloqueado = false;
      reproduccionPermitida = true;
      medio.muted = false;
      // Call play synchronously from a trusted gesture; pause again at the scroll target.
      play();
    },
    silenciar() {
      sonidoDeseado = false;
      medio.muted = true;
      alSonido("silenciado");
    },
    necesitaSonido() {
      return sonidoDeseado && (bloqueado || medio.muted || !reproduciendoPendiente && medio.paused);
    },
    irA(tiempo: number, visible: boolean, estatico: boolean, inmediata = false) {
      objetivo = Math.max(0, Math.min(DURACION_REAL, tiempo));
      enPantalla = visible;
      reducido = estatico;
      // A restored deep scroll or an orientation switch should show the matching
      // time immediately. At the top, play the opening from its first frame.
      if (inmediata || (primerObjetivo && objetivo > 2.0)) saltar = true;
      primerObjetivo = false;
      pedir();
    },
    cerrar() {
      eliminado = true;
      window.cancelAnimationFrame(raf);
      if (rvfc && typeof medio.cancelVideoFrameCallback === "function") medio.cancelVideoFrameCallback(rvfc);
      medio.removeEventListener("loadedmetadata", datos);
      medio.removeEventListener("loadeddata", datos);
      medio.removeEventListener("canplay", datos);
      medio.removeEventListener("seeked", datos);
      medio.removeEventListener("timeupdate", datos);
      medio.removeEventListener("error", error);
      medio.removeEventListener("ended", pedir);
      detener();
    },
  };
}
