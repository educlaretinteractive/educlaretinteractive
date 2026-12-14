"use client";

import { supabase } from "./supabase";
import {
  ORDEN_DIFICULTAD,
  type Dificultad,
  type Ejercicio,
  type FilaResumen,
  type Modulo,
  type ResultadoIntento,
  type TipoModulo,
} from "./types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function esIdModuloValido(id: string): boolean {
  return UUID.test(id);
}

export async function listarModulos(tipo?: TipoModulo): Promise<Modulo[] | null> {
  let consulta = supabase.from("modulos").select("*");
  if (tipo) consulta = consulta.eq("tipo", tipo);
  const { data, error } = await consulta.order(tipo === "tarea_semanal" ? "fecha_limite" : "titulo", {
    ascending: true,
  });
  if (error) return null;
  return (data ?? []) as Modulo[];
}

/** Fin del viernes de esta semana (hora local), como hacía el aviso de tareas. */
export function finDeViernes(ahora: Date): Date {
  const d = new Date(ahora);
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
  d.setHours(23, 59, 59, 999);
  return d;
}

/** Tareas que vencen entre hoy y el viernes. */
export function tareasDeLaSemana(tareas: readonly Modulo[], ahora: Date): Modulo[] {
  const limite = finDeViernes(ahora);
  return tareas.filter((t) => {
    if (!t.fecha_limite) return false;
    const fecha = new Date(t.fecha_limite);
    return fecha >= ahora && fecha <= limite;
  });
}

export function formatearLimite(iso: string): string {
  return new Date(iso).toLocaleString("es-CO", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Nunca descargamos la respuesta correcta: la valida registrar_intento en el servidor. */
export async function obtenerModuloConEjercicios(
  id: string
): Promise<{ modulo: Modulo | null; ejercicios: Ejercicio[]; error: string | null }> {
  if (!esIdModuloValido(id)) return { modulo: null, ejercicios: [], error: "Enlace de módulo no válido." };
  const [m, e] = await Promise.all([
    supabase.from("modulos").select("*").eq("id", id).single(),
    supabase
      .from("ejercicios")
      .select("id, modulo_id, pregunta, opciones, xp_recompensa")
      .eq("modulo_id", id),
  ]);
  if (m.error || !m.data) return { modulo: null, ejercicios: [], error: "No encontramos ese módulo." };
  if (e.error) {
    return { modulo: m.data as Modulo, ejercicios: [], error: "No se pudieron cargar los ejercicios." };
  }
  const ejercicios = ((e.data ?? []) as Ejercicio[]).map((x) => ({
    ...x,
    opciones: Array.isArray(x.opciones) ? x.opciones.map(String) : [],
  }));
  return { modulo: m.data as Modulo, ejercicios, error: null };
}

/**
 * Envía una respuesta. esQuiz = true da XP (y resta 10 XP al fallar);
 * false es práctica libre sin penalización.
 */
export async function registrarIntento(
  ejercicioId: string,
  respuesta: string,
  esQuiz: boolean
): Promise<ResultadoIntento> {
  const { data, error } = await supabase.rpc("registrar_intento", {
    p_ejercicio_id: ejercicioId,
    p_respuesta: respuesta,
    p_es_quiz: esQuiz,
  });
  if (error || !data) {
    throw new Error("No se pudo registrar tu respuesta. Revisa tu conexión e inténtalo de nuevo.");
  }
  return data as ResultadoIntento;
}

/** Busca un módulo de práctica del siguiente nivel, preferiblemente del mismo tema. */
export async function moduloDelSiguienteNivel(modulo: Modulo): Promise<Modulo | null> {
  const siguiente: Dificultad | undefined =
    ORDEN_DIFICULTAD[ORDEN_DIFICULTAD.indexOf(modulo.nivel_dificultad) + 1];
  if (!siguiente) return null;
  const { data } = await supabase
    .from("modulos")
    .select("*")
    .eq("tipo", "practica_libre")
    .eq("nivel_dificultad", siguiente)
    .limit(20);
  const candidatos = (data ?? []) as Modulo[];
  return candidatos.find((c) => c.tema_gramatical === modulo.tema_gramatical) ?? candidatos[0] ?? null;
}

// ─────────────────────────────────────────────────────────────
// Herramientas del docente (RLS: solo docentes escriben)
// ─────────────────────────────────────────────────────────────

export interface NuevoModulo {
  titulo: string;
  tema: string;
  tipo: TipoModulo;
  dificultad: Dificultad;
  /** Valor de <input type="datetime-local">, obligatorio en tareas semanales. */
  limite: string;
}

export function validarModulo(datos: NuevoModulo): Partial<Record<keyof NuevoModulo, string>> {
  const errores: Partial<Record<keyof NuevoModulo, string>> = {};
  if (!datos.titulo.trim()) errores.titulo = "Escribe un título para el módulo.";
  if (!datos.tema.trim()) errores.tema = "Indica el tema gramatical.";
  if (datos.tipo === "tarea_semanal" && !datos.limite) {
    errores.limite = "Las tareas semanales necesitan fecha límite.";
  }
  return errores;
}

export async function crearModulo(datos: NuevoModulo): Promise<void> {
  const { error } = await supabase.from("modulos").insert({
    titulo: datos.titulo.trim(),
    tema_gramatical: datos.tema.trim(),
    tipo: datos.tipo,
    nivel_dificultad: datos.dificultad,
    fecha_limite: datos.tipo === "tarea_semanal" ? new Date(datos.limite).toISOString() : null,
  });
  if (error) throw new Error(`No se pudo crear el módulo: ${error.message}`);
}

export interface NuevoEjercicio {
  moduloId: string;
  pregunta: string;
  opciones: string[];
  correcta: string;
  explicacion: string;
  xp: number;
}

export function validarEjercicio(
  datos: NuevoEjercicio
): Partial<Record<keyof NuevoEjercicio, string>> {
  const errores: Partial<Record<keyof NuevoEjercicio, string>> = {};
  if (!datos.moduloId) errores.moduloId = "Elige un módulo.";
  if (!datos.pregunta.trim()) errores.pregunta = "Escribe la pregunta.";
  if (datos.opciones.length < 2) errores.opciones = "Escribe al menos 2 opciones, una por línea.";
  if (!datos.correcta || !datos.opciones.includes(datos.correcta)) {
    errores.correcta = "Elige cuál opción es la correcta.";
  }
  if (!datos.explicacion.trim()) {
    errores.explicacion = "Agrega una explicación para cuando el estudiante falle.";
  }
  if (!Number.isInteger(datos.xp) || datos.xp < 1 || datos.xp > 100) {
    errores.xp = "El XP debe ser un número entre 1 y 100.";
  }
  return errores;
}

export async function crearEjercicio(datos: NuevoEjercicio): Promise<void> {
  const { error } = await supabase.from("ejercicios").insert({
    modulo_id: datos.moduloId,
    pregunta: datos.pregunta.trim(),
    opciones: datos.opciones,
    respuesta_correcta: datos.correcta,
    explicacion_error: datos.explicacion.trim(),
    xp_recompensa: datos.xp,
  });
  if (error) throw new Error(`No se pudo crear el ejercicio: ${error.message}`);
}

export async function eliminarModulo(id: string): Promise<void> {
  const { error } = await supabase.from("modulos").delete().eq("id", id);
  if (error) throw new Error(`No se pudo eliminar el módulo: ${error.message}`);
}

export async function resumenParticipacion(): Promise<FilaResumen[] | null> {
  const { data, error } = await supabase.rpc("resumen_participacion");
  if (error) return null;
  return (data ?? []) as FilaResumen[];
}
