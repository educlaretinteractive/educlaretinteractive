"use client";

type ContextoConPrefijo = Window & { webkitAudioContext?: typeof AudioContext };

let contexto: AudioContext | null = null;

function obtenerContexto(): AudioContext | null {
  if (typeof window === "undefined") return null;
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
  tipo: OscillatorType = "sine"
) {
  const oscilador = ctx.createOscillator();
  const ganancia = ctx.createGain();
  oscilador.type = tipo;
  oscilador.frequency.setValueAtTime(frecuencia, inicio);
  ganancia.gain.setValueAtTime(0.0001, inicio);
  ganancia.gain.exponentialRampToValueAtTime(volumen, inicio + 0.012);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
  oscilador.connect(ganancia);
  ganancia.connect(ctx.destination);
  oscilador.start(inicio);
  oscilador.stop(inicio + duracion + 0.02);
}

/** Clic breve y suave para botones y enlaces. */
export function reproducirClic() {
  const ctx = obtenerContexto();
  if (!ctx) return;
  const ahora = ctx.currentTime;
  tono(ctx, 620, ahora, 0.075, 0.035);
  tono(ctx, 840, ahora + 0.025, 0.06, 0.018);
}

/** Confirmación agradable para una respuesta correcta. */
export function reproducirAcierto() {
  const ctx = obtenerContexto();
  if (!ctx) return;
  const ahora = ctx.currentTime;
  tono(ctx, 660, ahora, 0.1, 0.045);
  tono(ctx, 990, ahora + 0.09, 0.16, 0.04);
}

/** Avise sin resultar molesto cuando la respuesta no es correcta. */
export function reproducirError() {
  const ctx = obtenerContexto();
  if (!ctx) return;
  tono(ctx, 240, ctx.currentTime, 0.16, 0.035, "triangle");
}
