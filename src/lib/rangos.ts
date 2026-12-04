import type { CSSProperties } from "react";
import { calcularRangoRanked } from "./ranked";

/** Umbrales de RP de cada rango (los mismos de calcularRangoRanked). */
export const RANGOS = [
  { nombre: "Bronce", desde: 0 },
  { nombre: "Plata", desde: 150 },
  { nombre: "Oro", desde: 350 },
  { nombre: "Platino", desde: 600 },
  { nombre: "Diamante", desde: 900 },
] as const;

export const RP_PRESTIGIO = 900;
export const RP_VICTORIA = 25;

/** RP que se pierden en una derrota: al menos 10, como mucho los que tienes. */
export function rpDerrota(rp: number): number {
  return Math.min(rp, Math.max(10, Math.round(rp * 0.08)));
}

export interface ProgresoRango {
  rango: string;
  siguiente: string | null;
  faltan: number;
  /** 0 a 1 dentro del rango actual. */
  avance: number;
}

export function progresoRango(rp: number): ProgresoRango {
  const rango = calcularRangoRanked(rp);
  const i = RANGOS.findIndex((r) => r.nombre === rango);
  const actual = RANGOS[i] ?? RANGOS[0];
  const proximo = RANGOS[i + 1];
  if (!proximo) return { rango, siguiente: null, faltan: 0, avance: 1 };
  return {
    rango,
    siguiente: proximo.nombre,
    faltan: proximo.desde - rp,
    avance: Math.min(1, Math.max(0, (rp - actual.desde) / (proximo.desde - actual.desde))),
  };
}

const TINTA_RANGO: Record<string, [string, string, string, string]> = {
  Bronce: ["var(--color-coral)", "var(--color-coral-hondo)", "var(--color-coral-claro)", "var(--color-tinta)"],
  Plata: ["var(--color-turquesa)", "var(--color-turquesa-hondo)", "var(--color-turquesa-claro)", "var(--color-tinta)"],
  Oro: ["var(--color-sol)", "var(--color-sol-hondo)", "var(--color-sol-claro)", "var(--color-tinta)"],
  Platino: ["var(--color-menta)", "var(--color-menta-hondo)", "var(--color-menta-claro)", "var(--color-tinta)"],
  Diamante: ["var(--color-uva)", "var(--color-uva-hondo)", "var(--color-uva-claro)", "#ffffff"],
};

/** Variables --e* con la tinta del rango, para reutilizar las utilidades de etapa. */
export function estiloRango(rango: string): CSSProperties {
  const [base, hondo, claro, texto] = TINTA_RANGO[rango] ?? TINTA_RANGO.Bronce;
  return { "--e": base, "--e-hondo": hondo, "--e-claro": claro, "--e-texto": texto } as CSSProperties;
}
