import type { Perfil } from "./types";

const DIA_COLOMBIA = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Bogota",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const UN_DIA_MS = 86_400_000;

/** Día calendario en Colombia (AAAA-MM-DD): el mismo que usa Supabase para la racha. */
export function diaColombia(ms: number): string {
  return DIA_COLOMBIA.format(ms);
}

/**
 * Racha que sigue viva hoy. Supabase solo recalcula racha_dias al practicar, así que
 * el valor guardado puede ser viejo. Sigue las mismas reglas que registrar_seccion_extendida:
 * practicar hoy o ayer la mantiene, un congelante la protege y, si no, la próxima
 * práctica la reinicia en 1, por lo que hoy vale 0.
 */
export function rachaVigente(
  perfil: Pick<Perfil, "racha_dias" | "ultima_practica" | "congelantes_racha">,
  ahora: number
): number {
  if (!perfil.ultima_practica || perfil.racha_dias <= 0) return 0;
  const ultima = perfil.ultima_practica.slice(0, 10);
  if (ultima === diaColombia(ahora) || ultima === diaColombia(ahora - UN_DIA_MS)) {
    return perfil.racha_dias;
  }
  return perfil.congelantes_racha > 0 ? perfil.racha_dias : 0;
}
