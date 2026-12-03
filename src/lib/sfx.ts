"use client";

/**
 * Efectos de sonido de la interfaz (Web Audio API).
 *
 * - No crea el AudioContext hasta el primer gesto del usuario.
 * - Respeta la preferencia `educlaret_sfx_enabled` en localStorage.
 * - Todos los tonos son breves, suaves y con envolvente exponencial para
 *   evitar clics secos o picos de volumen.
 * - Si el navegador bloquea el audio, falla en silencio: nunca rompe la UI.
 */

import { useCallback, useSyncExternalStore } from "react";

export const CLAVE_SFX = "educlaret_sfx_enabled";
export const EVENTO_SFX = "educlaret:sfx";

type VentanaConPrefijo = Window & { webkitAudioContext?: typeof AudioContext };

let contexto: AudioContext | null = null;

function obtenerContexto(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!contexto) {
      const Constructor =
        window.AudioContext ?? (window as VentanaConPrefijo).webkitAudioContext;
      if (!Constructor) return null;
      contexto = new Constructor();
    }
    if (contexto.state === "suspended") void contexto.resume();
    return contexto;
  } catch {
    return null;
  }
}

/** Despierta el audio en el primer gesto real del usuario (iOS/Safari). */
export function desbloquearAudio() {
  const ctx = obtenerContexto();
  if (ctx?.state === "suspended") void ctx.resume();
}

export function sfxEstaActivo(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const guardado = window.localStorage.getItem(CLAVE_SFX);
    if (guardado === "false") return false;
    if (guardado === "true") return true;
    return true;
  } catch {
    return respaldoEnMemoria;
  }
}

/** Valor usado cuando localStorage está bloqueado. */
let respaldoEnMemoria = true;

function emitirCambio() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(EVENTO_SFX));
}

export function establecerSfx(activo: boolean) {
  if (typeof window === "undefined") return;
  respaldoEnMemoria = activo;
  try {
    window.localStorage.setItem(CLAVE_SFX, activo ? "true" : "false");
  } catch {
    /* Almacenamiento bloqueado: seguimos con el valor en memoria. */
  }
  if (activo) desbloquearAudio();
  emitirCambio();
}

export function alternarSfx(): boolean {
  const siguiente = !sfxEstaActivo();
  establecerSfx(siguiente);
  return siguiente;
}

function suscribirSfx(alCambiar: () => void) {
  window.addEventListener(EVENTO_SFX, alCambiar);
  window.addEventListener("storage", alCambiar);
  return () => {
    window.removeEventListener(EVENTO_SFX, alCambiar);
    window.removeEventListener("storage", alCambiar);
  };
}

/** Hook compartido para el botón visible «Sonido ON/OFF». */
export function useSfxActivo() {
  // El servidor asume «activo» (igual que antes); el cliente lee localStorage.
  const activo = useSyncExternalStore(suscribirSfx, sfxEstaActivo, () => true);

  const alternar = useCallback(() => {
    alternarSfx();
  }, []);

  const establecer = useCallback((valor: boolean) => {
    establecerSfx(valor);
  }, []);

  return { activo, alternar, establecer };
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
  ganancia.gain.exponentialRampToValueAtTime(Math.max(0.0002, volumen), inicio + 0.012);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
  oscilador.connect(ganancia);
  ganancia.connect(ctx.destination);
  oscilador.start(inicio);
  oscilador.stop(inicio + duracion + 0.03);
}

function contextoActivo(): AudioContext | null {
  if (!sfxEstaActivo()) return null;
  return obtenerContexto();
}

/** Toque breve y sobrio para botones, enlaces y controles. */
export function playClick() {
  const ctx = contextoActivo();
  if (!ctx) return;
  try {
    const ahora = ctx.currentTime;
    tono(ctx, 520, ahora, 0.06, 0.022, "triangle");
    tono(ctx, 700, ahora + 0.018, 0.05, 0.012, "sine");
  } catch {
    /* Audio bloqueado. */
  }
}

/** Selección de una estrella o nodo del camino. */
export function playSelectNode() {
  const ctx = contextoActivo();
  if (!ctx) return;
  try {
    const ahora = ctx.currentTime;
    tono(ctx, 392, ahora, 0.09, 0.03, "triangle");
    tono(ctx, 523.25, ahora + 0.07, 0.13, 0.026, "sine");
  } catch {
    /* Audio bloqueado. */
  }
}

/** Cambio de pestaña, filtro o bloque. */
export function playTabSwitch() {
  const ctx = contextoActivo();
  if (!ctx) return;
  try {
    const ahora = ctx.currentTime;
    tono(ctx, 330, ahora, 0.055, 0.02, "sine");
    tono(ctx, 440, ahora + 0.05, 0.085, 0.02, "sine");
  } catch {
    /* Audio bloqueado. */
  }
}

/** Confirmación de una acción completada (compra, lección, logro). */
export function playSuccess() {
  const ctx = contextoActivo();
  if (!ctx) return;
  try {
    const ahora = ctx.currentTime;
    const notas = [523.25, 659.25, 783.99, 1046.5];
    notas.forEach((frecuencia, indice) => {
      tono(ctx, frecuencia, ahora + indice * 0.075, 0.22, 0.03 - indice * 0.004, "sine");
    });
  } catch {
    /* Audio bloqueado. */
  }
}
