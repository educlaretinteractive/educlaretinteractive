"use client";

const PREFIJO = "educlaret_xp_pendiente:";

export type XpPendientePorSeccion = Record<string, number>;

function clave(usuarioId: string): string {
  return `${PREFIJO}${usuarioId}`;
}

function esXp(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isFinite(valor) && valor >= 0;
}

export function leerXpPendiente(usuarioId: string): XpPendientePorSeccion {
  if (typeof window === "undefined" || !usuarioId) return {};
  try {
    const raw = window.localStorage.getItem(clave(usuarioId));
    if (!raw) return {};
    const valor: unknown = JSON.parse(raw);
    if (!valor || typeof valor !== "object" || Array.isArray(valor)) return {};
    return Object.fromEntries(
      Object.entries(valor as Record<string, unknown>).filter(([, xp]) => esXp(xp))
    ) as XpPendientePorSeccion;
  } catch {
    return {};
  }
}

export function totalXpPendiente(usuarioId: string): number {
  return Object.values(leerXpPendiente(usuarioId)).reduce((suma, xp) => suma + xp, 0);
}

/** Registra el XP de una sección una sola vez. Devuelve false si ya estaba registrado. */
export function marcarXpPendiente(
  usuarioId: string,
  seccionId: string,
  xp: number
): boolean {
  if (typeof window === "undefined" || !usuarioId || !esXp(xp)) return false;
  const actual = leerXpPendiente(usuarioId);
  if (Object.prototype.hasOwnProperty.call(actual, seccionId)) return false;
  window.localStorage.setItem(clave(usuarioId), JSON.stringify({ ...actual, [seccionId]: xp }));
  return true;
}

/** Se llama cuando el servidor ya concedió el XP de esa sección. */
export function quitarXpPendiente(usuarioId: string, seccionId: string): boolean {
  if (typeof window === "undefined" || !usuarioId) return false;
  const actual = leerXpPendiente(usuarioId);
  if (!Object.prototype.hasOwnProperty.call(actual, seccionId)) return false;
  delete actual[seccionId];
  window.localStorage.setItem(clave(usuarioId), JSON.stringify(actual));
  return true;
}

/** Perfil recién leído del servidor + XP local todavía no sincronizado. */
export function perfilConXpPendiente<
  T extends { id: string; xp_total: number; nivel: number }
>(perfil: T): T {
  const extra = totalXpPendiente(perfil.id);
  if (!extra) return perfil;
  const xp_total = perfil.xp_total + extra;
  return { ...perfil, xp_total, nivel: 1 + Math.floor(xp_total / 100) };
}
