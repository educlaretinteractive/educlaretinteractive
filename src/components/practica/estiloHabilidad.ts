import type { CSSProperties } from "react";
import type { NombreIcono } from "../Icono";
import type { Habilidad } from "@/lib/practicaHabilidades";

interface ColorHabilidad {
  base: string;
  hondo: string;
  claro: string;
  /** Color del texto sobre la base. */
  texto: string;
  icono: NombreIcono;
}

export const COLOR_HABILIDAD: Record<Habilidad, ColorHabilidad> = {
  listening: { base: "var(--color-cobalto)", hondo: "var(--color-cobalto-hondo)", claro: "var(--color-cobalto-claro)", texto: "#ffffff", icono: "volumen" },
  reading: { base: "var(--color-sol)", hondo: "var(--color-sol-hondo)", claro: "var(--color-sol-claro)", texto: "var(--color-tinta)", icono: "libro" },
  writing: { base: "var(--color-coral)", hondo: "var(--color-coral-hondo)", claro: "var(--color-coral-claro)", texto: "var(--color-tinta)", icono: "pluma" },
  speaking: { base: "var(--color-rosa)", hondo: "var(--color-rosa-hondo)", claro: "var(--color-rosa-claro)", texto: "var(--color-tinta)", icono: "microfono" },
  gramatica: { base: "var(--color-menta)", hondo: "var(--color-menta-hondo)", claro: "var(--color-menta-claro)", texto: "var(--color-tinta)", icono: "pizarra" },
};

/** Variables --h, --h-hondo, --h-claro y --h-texto para pintar con el color de la habilidad. */
export function estiloHabilidad(habilidad: Habilidad): CSSProperties {
  const c = COLOR_HABILIDAD[habilidad];
  return {
    "--h": c.base,
    "--h-hondo": c.hondo,
    "--h-claro": c.claro,
    "--h-texto": c.texto,
  } as CSSProperties;
}
