/** Tokens compartidos de movimiento: animaciones cortas y compositor-friendly. */

/** Micro-interacciones (tap, hover, entradas). */
export const DURACION = 0.2;
/** Entradas escalonadas y cambios de vista. */
export const DURACION_ENTRADA = 0.26;
/** Barras y anillos de progreso. */
export const DURACION_PROGRESO = 0.3;
/** Retardo entre elementos hijos de una entrada escalonada. */
export const RETARDO_ESCALONADO = 0.06;

/** ease-out: arranca rápido y aterriza suave, sin rebotes que distraigan. */
export const EASE_SALIDA: [number, number, number, number] = [0.22, 1, 0.36, 1];
/** ease-in suave para salidas. */
export const EASE_ENTRADA: [number, number, number, number] = [0.4, 0, 1, 1];

/** Limita un valor a 0–100 para barras y anillos. */
export function limitarPorcentaje(valor: number) {
  if (!Number.isFinite(valor)) return 0;
  return Math.min(100, Math.max(0, valor));
}
