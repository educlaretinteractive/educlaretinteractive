"use client";

import { supabase } from "./supabase";
import { esHabilidad, itemPorId, type Habilidad, type ItemPractica } from "./practicaHabilidades";

// ─────────────────────────────────────────────────────────────
// Tareas de práctica: el docente asigna ejercicios del banco de Práctica
// (public.tareas_practica) y el estudiante los resuelve.
// ─────────────────────────────────────────────────────────────

export const MAX_EJERCICIOS_TAREA = 60;
export const ZONA_COLOMBIA = "America/Bogota";

export interface RefEjercicio {
  habilidad: Habilidad;
  item: string;
}

export type DestinoTarea = "salon" | "grado" | "estudiantes";

export interface EstudianteSalon {
  id: string;
  nombre: string;
}

export interface SalonDestino {
  id: string;
  grado: number;
  letra: string;
  nombre: string;
  estudiantes: EstudianteSalon[];
}

export interface AvanceEstudiante {
  id: string;
  nombre: string;
  correctas: number;
  respondidas: number;
  ultima: string | null;
}

interface TareaBase {
  id: string;
  titulo: string;
  instrucciones: string;
  items: RefEjercicio[];
  meta: number;
  fechaLimite: string;
  creadoEn: string;
}

export interface TareaDocente extends TareaBase {
  destino: DestinoTarea;
  salon: { grado: number; letra: string } | null;
  grado: number | null;
  estudiantes: AvanceEstudiante[];
}

export interface TareaEstudiante extends TareaBase {
  docente: string;
  /** Clave `habilidad|item` → si ya la resolvió bien. */
  respuestas: Record<string, boolean>;
}

export function claveEjercicio(ref: RefEjercicio): string {
  return `${ref.habilidad}|${ref.item}`;
}

// ── Lectura defensiva de lo que devuelve Supabase ───────────

type Crudo = Record<string, unknown>;

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};
const txt = (v: unknown) => (typeof v === "string" ? v : "");
const lista = (v: unknown): Crudo[] =>
  Array.isArray(v) ? v.filter((x): x is Crudo => Boolean(x) && typeof x === "object") : [];

function parsearItems(v: unknown): RefEjercicio[] {
  return lista(v)
    .map((e) => ({ habilidad: txt(e.habilidad), item: txt(e.item) }))
    .filter((e): e is RefEjercicio => esHabilidad(e.habilidad) && e.item.length > 0);
}

function parsearBase(d: Crudo): TareaBase {
  const items = parsearItems(d.items);
  return {
    id: txt(d.id),
    titulo: txt(d.titulo) || "Tarea",
    instrucciones: txt(d.instrucciones),
    items,
    meta: Math.max(1, Math.min(items.length || 1, num(d.meta) || items.length)),
    fechaLimite: txt(d.fecha_limite),
    creadoEn: txt(d.creado_en),
  };
}

function parsearTareaEstudiante(d: Crudo): TareaEstudiante {
  const respuestas: Record<string, boolean> = {};
  for (const r of lista(d.respuestas)) {
    const habilidad = txt(r.habilidad);
    if (!esHabilidad(habilidad)) continue;
    respuestas[claveEjercicio({ habilidad, item: txt(r.item) })] = r.correcta === true;
  }
  return { ...parsearBase(d), docente: txt(d.docente) || "Tu docente", respuestas };
}

function parsearTareaDocente(d: Crudo): TareaDocente {
  const salon = d.salon && typeof d.salon === "object" ? (d.salon as Crudo) : null;
  return {
    ...parsearBase(d),
    destino: d.destino === "grado" ? "grado" : d.destino === "estudiantes" ? "estudiantes" : "salon",
    salon: salon ? { grado: num(salon.grado), letra: txt(salon.letra) } : null,
    grado: d.grado === null || d.grado === undefined ? null : num(d.grado),
    estudiantes: lista(d.estudiantes).map((e) => ({
      id: txt(e.id),
      nombre: txt(e.nombre) || "Estudiante",
      correctas: num(e.correctas),
      respondidas: num(e.respondidas),
      ultima: txt(e.ultima) || null,
    })),
  };
}

function errorDe(error: { message?: string } | null): Error {
  const m = error?.message ?? "";
  if (/autenticado/i.test(m)) return new Error("Tu sesión terminó. Vuelve a entrar.");
  // Las funciones de la base ya responden en español y en claro.
  if (m && !/function|column|relation|syntax/i.test(m)) return new Error(m);
  return new Error("No se pudo completar. Revisa tu conexión e inténtalo de nuevo.");
}

// ── Docente ─────────────────────────────────────────────────

export async function opcionesDestino(): Promise<SalonDestino[]> {
  const { data, error } = await supabase.rpc("opciones_destino_tareas");
  if (error) throw errorDe(error);
  return lista(data).map((s) => ({
    id: txt(s.id),
    grado: num(s.grado),
    letra: txt(s.letra),
    nombre: txt(s.nombre),
    estudiantes: lista(s.estudiantes).map((e) => ({ id: txt(e.id), nombre: txt(e.nombre) || "Estudiante" })),
  }));
}

export interface NuevaTarea {
  titulo: string;
  instrucciones: string;
  items: RefEjercicio[];
  meta: number;
  /** Instante ISO con zona (ya convertido desde la hora de Colombia). */
  fechaLimite: string;
  destino: DestinoTarea;
  salonId?: string;
  grado?: number;
  estudiantes?: string[];
}

export async function crearTarea(t: NuevaTarea): Promise<string> {
  const { data, error } = await supabase.rpc("crear_tarea_practica", {
    p_titulo: t.titulo.trim(),
    p_instrucciones: t.instrucciones.trim(),
    p_items: t.items.map((i) => ({ habilidad: i.habilidad, item: i.item })),
    p_meta: t.meta,
    p_fecha_limite: t.fechaLimite,
    p_destino: t.destino,
    p_salon: t.destino === "salon" ? t.salonId ?? null : null,
    p_grado: t.destino === "grado" ? t.grado ?? null : null,
    p_estudiantes: t.destino === "estudiantes" ? t.estudiantes ?? [] : [],
  });
  if (error) throw errorDe(error);
  return txt(data);
}

export async function tareasDocente(): Promise<TareaDocente[]> {
  const { data, error } = await supabase.rpc("tareas_docente");
  if (error) throw errorDe(error);
  return lista(data).map(parsearTareaDocente);
}

export async function archivarTarea(id: string): Promise<void> {
  const { error } = await supabase.rpc("archivar_tarea_practica", { p_tarea: id });
  if (error) throw errorDe(error);
}

// ── Estudiante ──────────────────────────────────────────────

export async function misTareas(): Promise<TareaEstudiante[]> {
  const { data, error } = await supabase.rpc("mis_tareas_practica");
  if (error) throw errorDe(error);
  return lista(data).map(parsearTareaEstudiante);
}

export async function miTarea(id: string): Promise<TareaEstudiante> {
  const { data, error } = await supabase.rpc("mi_tarea_practica", { p_tarea: id });
  if (error) throw errorDe(error);
  if (!data || typeof data !== "object") throw new Error("Esa tarea no existe o no es para ti");
  return parsearTareaEstudiante(data as Crudo);
}

export async function responderTarea(tareaId: string, item: ItemPractica, respuesta: string, envio: string): Promise<{correcta:boolean}|null> {
  const {data:{session}}=await supabase.auth.getSession();
  if (!session) return null;
  const { data, error } = await supabase.functions.invoke("calificar-practica", {body:{
    usuario:session.user.id,envio,tarea:tareaId,habilidad:item.habilidad,item:item.id,respuesta,
  }});
  if(data?.error === "Tarea vencida") throw new Error("Tarea vencida");
  if(error || data?.ok!==true || typeof data.correcta!=="boolean") return null;
  return {correcta:data.correcta};
}

// ── Utilidades ──────────────────────────────────────────────

/** Ejercicios de la tarea que existen en el banco actual, en su orden. */
export function ejerciciosDeTarea(items: readonly RefEjercicio[]): ItemPractica[] {
  return items.map((r) => itemPorId(r.habilidad, r.item)).filter((i): i is ItemPractica => Boolean(i));
}

export function aciertosTarea(t: TareaEstudiante): number {
  return t.items.reduce((n, r) => n + (t.respuestas[claveEjercicio(r)] ? 1 : 0), 0);
}

export function conteoPorHabilidad(items: readonly RefEjercicio[]): [Habilidad, number][] {
  const conteo = new Map<Habilidad, number>();
  for (const i of items) conteo.set(i.habilidad, (conteo.get(i.habilidad) ?? 0) + 1);
  return [...conteo.entries()];
}

const PARTES_FECHA = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA_COLOMBIA,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 'YYYY-MM-DD' del día en Colombia para un instante. */
export function diaColombiaIso(ms: number): string {
  return PARTES_FECHA.format(new Date(ms));
}

/** Colombia no cambia de hora: siempre UTC−5. */
export function instanteColombia(fecha: string, hora: string): string {
  return `${fecha}T${hora}:00-05:00`;
}

const LIMITE = new Intl.DateTimeFormat("es-CO", {
  timeZone: ZONA_COLOMBIA,
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "numeric",
  minute: "2-digit",
});

export function formatearLimite(iso: string): string {
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? "Sin fecha" : LIMITE.format(fecha);
}

const DIA = new Intl.DateTimeFormat("es-CO", { timeZone: ZONA_COLOMBIA, day: "numeric" });
const MES = new Intl.DateTimeFormat("es-CO", { timeZone: ZONA_COLOMBIA, month: "short" });

/** Día y mes cortos en Colombia, para el sello de la fecha límite. */
export function selloFecha(iso: string): { dia: string; mes: string } {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return { dia: "–", mes: "" };
  return { dia: DIA.format(fecha), mes: MES.format(fecha).replace(".", "") };
}

export type Urgencia = "vencida" | "hoy" | "pronto" | "con-tiempo";

export function urgencia(iso: string, ahora: number): Urgencia {
  const limite = new Date(iso).getTime();
  if (!Number.isFinite(limite) || !ahora) return "con-tiempo";
  const horas = (limite - ahora) / 3_600_000;
  if (horas <= 0) return "vencida";
  if (horas <= 24) return "hoy";
  if (horas <= 72) return "pronto";
  return "con-tiempo";
}

export function textoUrgencia(iso: string, ahora: number): string {
  const limite = new Date(iso).getTime();
  if (!Number.isFinite(limite) || !ahora) return "";
  const horas = (limite - ahora) / 3_600_000;
  if (horas <= 0) return "Venció";
  if (horas < 1) return "Vence en menos de una hora";
  if (horas <= 24) return `Vence en ${Math.round(horas)} h`;
  const dias = Math.ceil(horas / 24);
  return `Quedan ${dias} días`;
}
