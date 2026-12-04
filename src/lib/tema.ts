import type { CSSProperties } from "react";

/**
 * Cada etapa del camino se imprime con su propia tinta, como un cuaderno
 * risográfico: base para superficies, hondo para la sombra táctil,
 * claro para fondos amplios y texto para el color legible encima de la base.
 */
export interface TintaEtapa {
  nombre: string;
  base: string;
  hondo: string;
  claro: string;
  texto: string;
}

export const TINTAS_ETAPA: Record<number, TintaEtapa> = {
  1: { nombre: "Girasol", base: "#ffc21a", hondo: "#c98f00", claro: "#fff3cc", texto: "#171a45" },
  2: { nombre: "Menta", base: "#1fcb8c", hondo: "#0f9265", claro: "#d6f7ea", texto: "#171a45" },
  3: { nombre: "Cobalto", base: "#2e4bff", hondo: "#1a2db8", claro: "#e1e6ff", texto: "#ffffff" },
  4: { nombre: "Fucsia", base: "#ff4fa3", hondo: "#c42a78", claro: "#ffe0ef", texto: "#171a45" },
  5: { nombre: "Turquesa", base: "#12b5c6", hondo: "#0a8391", claro: "#d5f3f6", texto: "#171a45" },
  6: { nombre: "Uva", base: "#7a4cf5", hondo: "#5130c2", claro: "#ebe3ff", texto: "#ffffff" },
  7: { nombre: "Lima", base: "#b5e445", hondo: "#7fa91a", claro: "#effad6", texto: "#171a45" },
  8: { nombre: "Noche", base: "#2a2f7a", hondo: "#14174a", claro: "#e0e0f4", texto: "#ffffff" },
};

export function tintaEtapa(numero: number): TintaEtapa {
  return TINTAS_ETAPA[numero] ?? TINTAS_ETAPA[1];
}

/** Variables CSS de la etapa para usar con clases como bg-(--e) o text-(--e-texto). */
export function estiloEtapa(numero: number): CSSProperties {
  const t = tintaEtapa(numero);
  return {
    "--e": t.base,
    "--e-hondo": t.hondo,
    "--e-claro": t.claro,
    "--e-texto": t.texto,
  } as CSSProperties;
}

/** Días de la semana en el orden que devuelve resumen_estudiante (de hace 6 días a hoy). */
export function inicialDia(iso: string): string {
  const [anio, mes, dia] = iso.split("-").map(Number);
  if (!anio || !mes || !dia) return "";
  const fecha = new Date(Date.UTC(anio, mes - 1, dia, 12));
  return ["D", "L", "M", "X", "J", "V", "S"][fecha.getUTCDay()];
}

export function unir(...clases: (string | false | null | undefined)[]): string {
  return clases.filter(Boolean).join(" ");
}
