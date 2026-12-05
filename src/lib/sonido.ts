"use client";

/**
 * Efectos de sonido de EduClaret, generados con Web Audio (sin archivos).
 * Todos son cortos y suaves. El interruptor general vive en los ajustes
 * («Sonidos de respuesta»); `SonidosGlobales` lo sincroniza con `fijarSonido`.
 * Si el navegador bloquea el audio, falla en silencio.
 */

type ContextoConPrefijo = Window & { webkitAudioContext?: typeof AudioContext };

let contexto: AudioContext | null = null;
let activo = true;

/** Lo llama `SonidosGlobales` con la preferencia de la cuenta. */
export function fijarSonido(valor: boolean) {
  activo = valor;
}

function obtenerContexto(): AudioContext | null {
  if (!activo || typeof window === "undefined") return null;
  try {
    if (!contexto) {
      const Constructor = window.AudioContext ?? (window as ContextoConPrefijo).webkitAudioContext;
      if (!Constructor) return null;
      contexto = new Constructor();
    }
    if (contexto.state === "suspended") void contexto.resume();
    return contexto;
  } catch {
    return null;
  }
}

function tono(
  ctx: AudioContext,
  frecuencia: number,
  inicio: number,
  duracion: number,
  volumen: number,
  tipo: OscillatorType = "sine",
  hasta?: number
) {
  const oscilador = ctx.createOscillator();
  const ganancia = ctx.createGain();
  oscilador.type = tipo;
  oscilador.frequency.setValueAtTime(frecuencia, inicio);
  if (hasta) oscilador.frequency.exponentialRampToValueAtTime(hasta, inicio + duracion);
  ganancia.gain.setValueAtTime(0.0001, inicio);
  ganancia.gain.exponentialRampToValueAtTime(Math.max(0.0002, volumen), inicio + 0.012);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
  oscilador.connect(ganancia);
  ganancia.connect(ctx.destination);
  oscilador.start(inicio);
  oscilador.stop(inicio + duracion + 0.03);
}

/** Soplido filtrado: sirve para «whoosh» al equipar o cambiar de vista. */
function soplido(ctx: AudioContext, inicio: number, duracion: number, volumen: number, desde: number, hasta: number) {
  const muestras = Math.max(1, Math.floor(ctx.sampleRate * duracion));
  const buffer = ctx.createBuffer(1, muestras, ctx.sampleRate);
  const datos = buffer.getChannelData(0);
  for (let i = 0; i < muestras; i++) datos[i] = Math.random() * 2 - 1;
  const fuente = ctx.createBufferSource();
  fuente.buffer = buffer;
  const filtro = ctx.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.Q.value = 1.2;
  filtro.frequency.setValueAtTime(desde, inicio);
  filtro.frequency.exponentialRampToValueAtTime(hasta, inicio + duracion);
  const ganancia = ctx.createGain();
  ganancia.gain.setValueAtTime(0.0001, inicio);
  ganancia.gain.exponentialRampToValueAtTime(Math.max(0.0002, volumen), inicio + duracion * 0.35);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
  fuente.connect(filtro);
  filtro.connect(ganancia);
  ganancia.connect(ctx.destination);
  fuente.start(inicio);
  fuente.stop(inicio + duracion + 0.02);
}

/** Ejecuta un efecto con el contexto listo; nunca lanza. */
function sonar(efecto: (ctx: AudioContext, t: number) => void) {
  const ctx = obtenerContexto();
  if (!ctx) return;
  try {
    efecto(ctx, ctx.currentTime);
  } catch {
    /* Audio bloqueado. */
  }
}

// ── Interfaz ─────────────────────────────────────────────────

/** Clic breve y suave para botones. */
export function reproducirClic() {
  sonar((ctx, t) => {
    tono(ctx, 620, t, 0.075, 0.03);
    tono(ctx, 840, t + 0.025, 0.06, 0.015);
  });
}

/** Cambio de pestaña, filtro o selector. */
export function reproducirPestana() {
  sonar((ctx, t) => {
    tono(ctx, 330, t, 0.055, 0.025);
    tono(ctx, 440, t + 0.05, 0.085, 0.025);
  });
}

/** Activar o desactivar un interruptor. */
export function reproducirInterruptor(encendido: boolean) {
  sonar((ctx, t) => {
    if (encendido) {
      tono(ctx, 420, t, 0.07, 0.03, "triangle");
      tono(ctx, 640, t + 0.06, 0.09, 0.03, "triangle");
    } else {
      tono(ctx, 560, t, 0.07, 0.03, "triangle");
      tono(ctx, 360, t + 0.06, 0.09, 0.03, "triangle");
    }
  });
}

/** Ir a otra pantalla. */
export function reproducirNavegar() {
  sonar((ctx, t) => {
    soplido(ctx, t, 0.16, 0.03, 500, 1800);
    tono(ctx, 500, t, 0.08, 0.018, "sine");
  });
}

/** Abrir una ventana o panel. */
export function reproducirAbrir() {
  sonar((ctx, t) => {
    tono(ctx, 380, t, 0.12, 0.03, "sine", 620);
  });
}

// ── Respuestas ───────────────────────────────────────────────

/** Confirmación agradable para una respuesta correcta. */
export function reproducirAcierto() {
  sonar((ctx, t) => {
    tono(ctx, 660, t, 0.1, 0.045);
    tono(ctx, 990, t + 0.09, 0.16, 0.04);
  });
}

/** Aviso sin resultar molesto cuando la respuesta no es correcta. */
export function reproducirError() {
  sonar((ctx, t) => {
    tono(ctx, 240, t, 0.16, 0.035, "triangle");
  });
}

/** Racha de aciertos seguidos: sube un poco con cada acierto. */
export function reproducirRacha(nivel: number) {
  sonar((ctx, t) => {
    const base = 660 * Math.pow(1.0595, Math.min(7, Math.max(0, nivel)) * 2);
    tono(ctx, base, t, 0.09, 0.04);
    tono(ctx, base * 1.5, t + 0.07, 0.14, 0.035);
    tono(ctx, base * 2, t + 0.14, 0.18, 0.025);
  });
}

// ── Logros ───────────────────────────────────────────────────

/** Sección o tarea terminada. */
export function reproducirCompletado() {
  sonar((ctx, t) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tono(ctx, f, t + i * 0.08, 0.24, 0.032 - i * 0.003));
    tono(ctx, 1318.5, t + 0.34, 0.5, 0.02, "triangle");
  });
}

/** Subida de nivel o meta del día lograda. */
export function reproducirNivel() {
  sonar((ctx, t) => {
    [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tono(ctx, f, t + i * 0.065, 0.2, 0.03));
    tono(ctx, 1568, t + 0.42, 0.6, 0.02, "triangle");
  });
}

/** Recompensa recibida (diamantes, premio de temporada). */
export function reproducirRecompensa() {
  sonar((ctx, t) => {
    tono(ctx, 1318.5, t, 0.5, 0.03, "sine");
    tono(ctx, 1975.5, t + 0.07, 0.55, 0.018, "sine");
    tono(ctx, 2637, t + 0.15, 0.6, 0.01, "sine");
  });
}

// ── Tienda ───────────────────────────────────────────────────

/** Compra hecha: monedas. */
export function reproducirCompra() {
  sonar((ctx, t) => {
    tono(ctx, 1568, t, 0.09, 0.03, "square");
    tono(ctx, 2093, t + 0.08, 0.25, 0.026, "square");
    tono(ctx, 1046.5, t + 0.2, 0.3, 0.02, "triangle");
  });
}

/** Ponerse o quitarse un cosmético. */
export function reproducirEquipar() {
  sonar((ctx, t) => {
    soplido(ctx, t, 0.22, 0.04, 700, 2600);
    tono(ctx, 880, t + 0.14, 0.12, 0.02, "sine");
  });
}

// ── Arena ────────────────────────────────────────────────────

/** Se encontró rival. */
export function reproducirRival() {
  sonar((ctx, t) => {
    tono(ctx, 494, t, 0.1, 0.04, "triangle");
    tono(ctx, 740, t + 0.11, 0.2, 0.04, "triangle");
  });
}

/** Tic de la cuenta atrás. */
export function reproducirTic() {
  sonar((ctx, t) => {
    tono(ctx, 900, t, 0.05, 0.03, "square");
  });
}

/** Victoria en un duelo. */
export function reproducirVictoria() {
  sonar((ctx, t) => {
    [392, 392, 392, 523.25, 659.25].forEach((f, i) => tono(ctx, f, t + [0, 0.11, 0.22, 0.36, 0.52][i], i === 4 ? 0.55 : 0.12, 0.04, "triangle"));
    tono(ctx, 1046.5, t + 0.52, 0.6, 0.015);
  });
}

/** Derrota en un duelo: baja suave, sin burla. */
export function reproducirDerrota() {
  sonar((ctx, t) => {
    tono(ctx, 392, t, 0.18, 0.035, "triangle");
    tono(ctx, 330, t + 0.17, 0.2, 0.035, "triangle");
    tono(ctx, 262, t + 0.36, 0.32, 0.035, "triangle");
  });
}

/** Empate. */
export function reproducirEmpate() {
  sonar((ctx, t) => {
    tono(ctx, 440, t, 0.14, 0.035, "triangle");
    tono(ctx, 440, t + 0.18, 0.2, 0.035, "triangle");
  });
}
