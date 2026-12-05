"use client";

import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "./supabase";

// ─────────────────────────────────────────────────────────────
// Resumen del estudiante: meta diaria, semana, estrellas y lección en curso
// ─────────────────────────────────────────────────────────────

export interface DiaXp {
  dia: string;
  xp: number;
}

export interface SeccionHecha {
  id: string;
  mejor: number;
  total: number;
  intentos: number;
}

export interface LeccionEnCurso {
  seccionId: string;
  semilla: number;
  indice: number;
  aciertos: number;
  vidas: number;
  actualizadoEn: string;
}

export interface ResumenEstudiante {
  metaDiariaXp: number;
  xpHoy: number;
  semana: DiaXp[];
  secciones: Record<string, SeccionHecha>;
  leccionEnCurso: LeccionEnCurso | null;
}

export const RESUMEN_VACIO: ResumenEstudiante = {
  metaDiariaXp: 50,
  xpHoy: 0,
  semana: [],
  secciones: {},
  leccionEnCurso: null,
};

/** Metas que el estudiante puede elegir; el servidor acepta entre 10 y 500. */
export const METAS_DIARIAS = [
  { xp: 20, nombre: "Tranquila", detalle: "Una lección corta al día" },
  { xp: 50, nombre: "Constante", detalle: "Dos o tres lecciones" },
  { xp: 100, nombre: "Seria", detalle: "Cinco lecciones" },
  { xp: 150, nombre: "Intensa", detalle: "Para subir de etapa rápido" },
] as const;

function n(valor: unknown, fallback = 0): number {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : fallback;
}

export function parsearResumen(datos: unknown): ResumenEstudiante {
  if (!datos || typeof datos !== "object") return RESUMEN_VACIO;
  const d = datos as Record<string, unknown>;
  const semana = Array.isArray(d.semana)
    ? d.semana
        .map((fila) => fila as Record<string, unknown>)
        .filter((fila) => typeof fila?.dia === "string")
        .map((fila) => ({ dia: String(fila.dia), xp: n(fila.xp) }))
    : [];
  const secciones: Record<string, SeccionHecha> = {};
  if (Array.isArray(d.secciones)) {
    for (const fila of d.secciones as Record<string, unknown>[]) {
      if (typeof fila?.id !== "string") continue;
      secciones[fila.id] = {
        id: fila.id,
        mejor: n(fila.mejor),
        total: n(fila.total, 16),
        intentos: n(fila.intentos, 1),
      };
    }
  }
  const l = d.leccion_en_curso as Record<string, unknown> | null | undefined;
  const leccionEnCurso =
    l && typeof l.seccion_id === "string"
      ? {
          seccionId: l.seccion_id,
          semilla: n(l.semilla),
          indice: n(l.indice),
          aciertos: n(l.aciertos),
          vidas: n(l.vidas, 5),
          actualizadoEn: typeof l.actualizado_en === "string" ? l.actualizado_en : "",
        }
      : null;
  return {
    metaDiariaXp: n(d.meta_diaria_xp, 50),
    xpHoy: n(d.xp_hoy),
    semana,
    secciones,
    leccionEnCurso,
  };
}

interface EstadoResumen {
  resumen: ResumenEstudiante;
  cargando: boolean;
  error: boolean;
}

const INICIAL: EstadoResumen = { resumen: RESUMEN_VACIO, cargando: true, error: false };
let estado: EstadoResumen = INICIAL;
const oyentes = new Set<() => void>();

function poner(siguiente: EstadoResumen) {
  estado = siguiente;
  oyentes.forEach((cb) => cb());
}

export async function refrescarResumen(): Promise<void> {
  const { data, error } = await supabase.rpc("resumen_estudiante");
  if (error) {
    poner({ ...estado, cargando: false, error: true });
    return;
  }
  poner({ resumen: parsearResumen(data), cargando: false, error: false });
}

let pedidoPara: string | null = null;

/** Se pide una vez por sesión de navegador; las acciones llaman a refrescarResumen. */
export function useResumenEstudiante(usuarioId?: string) {
  const actual = useSyncExternalStore(
    (cb) => {
      oyentes.add(cb);
      return () => oyentes.delete(cb);
    },
    () => estado,
    () => INICIAL
  );

  useEffect(() => {
    if (!usuarioId || pedidoPara === usuarioId) return;
    pedidoPara = usuarioId;
    void refrescarResumen();
  }, [usuarioId]);

  return { ...actual, refrescar: refrescarResumen };
}

export async function fijarMetaDiaria(meta: number): Promise<boolean> {
  const { error } = await supabase.rpc("fijar_meta_diaria", { p_meta: meta });
  if (error) return false;
  poner({ ...estado, resumen: { ...estado.resumen, metaDiariaXp: meta } });
  return true;
}

/** Guarda por dónde va la lección. Si falla, la lección sigue; solo no se podrá retomar. */
export async function guardarLeccionEnCurso(datos: Omit<LeccionEnCurso, "actualizadoEn">) {
  const { error } = await supabase.rpc("guardar_leccion_en_curso", {
    p_seccion_id: datos.seccionId,
    p_semilla: datos.semilla,
    p_indice: datos.indice,
    p_aciertos: datos.aciertos,
    p_vidas: datos.vidas,
  });
  if (!error) {
    poner({
      ...estado,
      resumen: {
        ...estado.resumen,
        leccionEnCurso: { ...datos, actualizadoEn: new Date().toISOString() },
      },
    });
  }
  return !error;
}

export async function descartarLeccionEnCurso() {
  const { error } = await supabase.rpc("descartar_leccion_en_curso");
  if (!error) poner({ ...estado, resumen: { ...estado.resumen, leccionEnCurso: null } });
  return !error;
}

/** Racha visual de la semana: qué días hubo XP. */
export function diasActivosSemana(resumen: ResumenEstudiante): boolean[] {
  return resumen.semana.map((dia) => dia.xp > 0);
}

// ─────────────────────────────────────────────────────────────
// Rankings por salón o grado
// ─────────────────────────────────────────────────────────────

export type AlcanceRanking = "salon" | "grado";
export type PeriodoRanking = "total" | "semana";

export interface FilaRanking {
  puesto: number;
  nombre: string;
  xp: number;
  racha: number;
  avatar: string | null;
  esYo: boolean;
}

export async function obtenerRanking(
  alcance: AlcanceRanking,
  periodo: PeriodoRanking
): Promise<FilaRanking[] | null> {
  const { data, error } = await supabase.rpc("ranking_estudiantes", {
    p_alcance: alcance,
    p_periodo: periodo,
  });
  if (error) return null;
  return ((data ?? []) as Record<string, unknown>[]).map((fila) => ({
    puesto: n(fila.puesto),
    nombre: typeof fila.nombre === "string" ? fila.nombre : "Estudiante",
    xp: n(fila.xp),
    racha: n(fila.racha),
    avatar: typeof fila.avatar === "string" ? fila.avatar : null,
    esYo: fila.es_yo === true,
  }));
}

export interface FilaRankingRP {
  puesto: number;
  nombre: string;
  rp: number;
  avatar: string | null;
  liga: string;
  esYo: boolean;
}

/** Los diez con más RP del salón o del grado, más tú si quedas fuera. */
export async function obtenerRankingRP(alcance: AlcanceRanking): Promise<FilaRankingRP[] | null> {
  const { data, error } = await supabase.rpc("ranking_rp", { p_alcance: alcance });
  if (error) return null;
  return ((data ?? []) as Record<string, unknown>[]).map((fila) => ({
    puesto: n(fila.puesto),
    nombre: typeof fila.nombre === "string" ? fila.nombre : "Estudiante",
    rp: n(fila.rp),
    avatar: typeof fila.avatar === "string" ? fila.avatar : null,
    liga: typeof fila.liga === "string" ? fila.liga : "Bronce",
    esYo: fila.es_yo === true,
  }));
}
