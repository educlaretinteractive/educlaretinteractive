"use client";

import { useMemo } from "react";
import { useAlmacen } from "./almacen";
import { CLAVE_SECCIONES_COMPLETADAS } from "./progreso";
import type { SeccionHecha } from "./resumen";
import { leerColaPendiente } from "./xpPendiente";

const SIN_IDS: string[] = [];

function parsearIds(raw: string): string[] {
  const valor: unknown = JSON.parse(raw);
  return Array.isArray(valor) ? valor.filter((id): id is string => typeof id === "string") : SIN_IDS;
}

/**
 * Secciones completadas: lo confirmado en Supabase (resumen), lo sincronizado
 * desde progreso_juegos y lo que espera conexión en este dispositivo.
 */
export function useSeccionesCompletadas(
  usuarioId: string | undefined,
  delServidor: Readonly<Record<string, SeccionHecha>>
) {
  const [locales] = useAlmacen(CLAVE_SECCIONES_COMPLETADAS, SIN_IDS, parsearIds);
  const pendientes = usuarioId ? Object.keys(leerColaPendiente(usuarioId)).filter(id=>!delServidor[id]) : SIN_IDS;

  const completadas = useMemo(() => {
    const conjunto = new Set<string>(locales);
    for (const id of Object.keys(delServidor)) conjunto.add(id);

    return conjunto;
  }, [locales, delServidor]);

  return { completadas, pendientes, hayLocales: locales.length > 0 };
}
