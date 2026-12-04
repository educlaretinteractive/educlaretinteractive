/**
 * Skins del águila: datos y reglas de desbloqueo.
 * El dibujo vive en components/Aguila.tsx; aquí solo hay identidad y color.
 */
export type RangoRankedNombre = "Bronce" | "Plata" | "Oro" | "Platino" | "Diamante";
export type RasgoAguila = "clasica" | "visor" | "aureola" | "cresta-doble";

export interface PersonajeAvatar {
  id: string;
  nombre: string;
  rangoRequerido: RangoRankedNombre;
  rpRequerido: number;
  rasgo: RasgoAguila;
  /** Plumaje principal. */
  cuerpo: string;
  /** Alas. */
  ala: string;
  /** Plumas claras del ala y pecho. */
  pluma: string;
  /** Pico y garras. */
  pico: string;
  /** Color de acento (aureola, visor, brillo). */
  acento: string;
  /** Las skins de tienda requieren además haberlas comprado. */
  esDeTienda?: boolean;
}

export const STORAGE_KEY_AVATAR = "educlaret_personaje_id";
export const AVATAR_INICIAL = "basica-amarilla";

export const PERSONAJES_CLARET: PersonajeAvatar[] = [
  { id: "basica-amarilla", nombre: "Águila Amarilla", rangoRequerido: "Bronce", rpRequerido: 0, rasgo: "clasica", cuerpo: "#ca8a04", ala: "#a16207", pluma: "#fef08a", pico: "#facc15", acento: "#eab308" },
  { id: "basica-morada", nombre: "Águila Morada", rangoRequerido: "Bronce", rpRequerido: 0, rasgo: "cresta-doble", cuerpo: "#7e22ce", ala: "#6b21a8", pluma: "#d8b4fe", pico: "#facc15", acento: "#a855f7" },
  { id: "basica-azul", nombre: "Águila Azul", rangoRequerido: "Bronce", rpRequerido: 0, rasgo: "visor", cuerpo: "#1d4ed8", ala: "#1e40af", pluma: "#93c5fd", pico: "#facc15", acento: "#3b82f6" },
  { id: "basica-verde", nombre: "Águila Verde", rangoRequerido: "Bronce", rpRequerido: 0, rasgo: "clasica", cuerpo: "#15803d", ala: "#166534", pluma: "#86efac", pico: "#facc15", acento: "#22c55e" },
  { id: "rango-bronce-rojo", nombre: "Águila Bronce Carmesí", rangoRequerido: "Bronce", rpRequerido: 0, rasgo: "cresta-doble", cuerpo: "#9f1239", ala: "#881337", pluma: "#fda4af", pico: "#facc15", acento: "#e11d48" },
  { id: "rango-plata", nombre: "Águila Plata", rangoRequerido: "Plata", rpRequerido: 150, rasgo: "visor", cuerpo: "#475569", ala: "#334155", pluma: "#e2e8f0", pico: "#facc15", acento: "#94a3b8" },
  { id: "rango-oro", nombre: "Águila Oro", rangoRequerido: "Oro", rpRequerido: 350, rasgo: "aureola", cuerpo: "#b45309", ala: "#92400e", pluma: "#fde047", pico: "#facc15", acento: "#eab308" },
  { id: "rango-platino", nombre: "Águila Platino", rangoRequerido: "Platino", rpRequerido: 600, rasgo: "visor", cuerpo: "#0e7490", ala: "#155e75", pluma: "#a5f3fc", pico: "#fde047", acento: "#06b6d4" },
  { id: "rango-diamante", nombre: "Águila Diamante", rangoRequerido: "Diamante", rpRequerido: 900, rasgo: "aureola", cuerpo: "#3730a3", ala: "#312e81", pluma: "#c7d2fe", pico: "#facc15", acento: "#6366f1" },
  { id: "tienda-carmesi", nombre: "Águila Carmesí", esDeTienda: true, rangoRequerido: "Bronce", rpRequerido: 0, rasgo: "cresta-doble", cuerpo: "#b91c1c", ala: "#991b1b", pluma: "#fca5a5", pico: "#fbbf24", acento: "#ef4444" },
  { id: "tienda-esmeralda", nombre: "Águila Esmeralda", esDeTienda: true, rangoRequerido: "Bronce", rpRequerido: 0, rasgo: "cresta-doble", cuerpo: "#047857", ala: "#065f46", pluma: "#6ee7b7", pico: "#fbbf24", acento: "#34d399" },
  { id: "tienda-zafiro", nombre: "Águila Zafiro", esDeTienda: true, rangoRequerido: "Bronce", rpRequerido: 0, rasgo: "visor", cuerpo: "#1d4ed8", ala: "#1e40af", pluma: "#93c5fd", pico: "#e2e8f0", acento: "#38bdf8" },
  { id: "tienda-obsidiana", nombre: "Águila Obsidiana", esDeTienda: true, rangoRequerido: "Bronce", rpRequerido: 0, rasgo: "aureola", cuerpo: "#1f2937", ala: "#111827", pluma: "#9ca3af", pico: "#f59e0b", acento: "#f59e0b" },
];

export function personajePorId(id: string | null | undefined): PersonajeAvatar {
  return PERSONAJES_CLARET.find((p) => p.id === id) ?? PERSONAJES_CLARET[0];
}

/** Las skins de rango se ganan con RP; las de tienda se compran. */
export function skinDesbloqueada(
  skin: PersonajeAvatar,
  rpActual: number,
  skinsPoseidas: readonly string[] = []
): boolean {
  if (skin.esDeTienda) return skinsPoseidas.includes(skin.id);
  return rpActual >= skin.rpRequerido;
}
