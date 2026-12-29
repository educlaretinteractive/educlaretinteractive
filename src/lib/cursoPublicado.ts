"use client";
import { supabase } from "./supabase";
import { validarBanco } from "./versionCurso";
import type { EjercicioExtendido } from "./contenidoExtendido";

export interface VersionCurso {
  id: number;
  seccion_id: string;
  ejercicios: EjercicioExtendido[] | null;
  publicado_en: string;
}
const clave = (seccion: string, version: number | "actual") => "educlaret_curso_v1:" + seccion + ":" + version;
function cachear(v: VersionCurso) {
  try { localStorage.setItem(clave(v.seccion_id,v.id),JSON.stringify(v)); } catch {}
}
function leerCache(seccion: string, version: number | "actual"): VersionCurso | null {
  try {
    const v = JSON.parse(localStorage.getItem(clave(seccion,version)) ?? "null") as VersionCurso | null;
    return v && v.seccion_id === seccion && (version === "actual" || v.id === version) && (v.ejercicios === null || !validarBanco(v.ejercicios)) ? v : null;
  } catch { return null; }
}
export async function buscarVersion(seccion: string, version?: number, permitirCache = true, signal?: AbortSignal): Promise<VersionCurso | null> {
  if (version && permitirCache) { const v = leerCache(seccion,version); if (v) return v; }
  let query = supabase.from("curso_versiones").select("id,seccion_id,ejercicios,publicado_en").eq("seccion_id",seccion);
  query = version ? query.eq("id",version) : query.order("id",{ascending:false}).limit(1);
  try {
    const {data,error} = await (signal ? query.abortSignal(signal) : query).maybeSingle();
    if (signal?.aborted) throw new Error("Consulta cancelada");
    if (error) throw error;
    const v = data as VersionCurso | null;
    if (v) {
      if (v.ejercicios !== null && validarBanco(v.ejercicios)) throw new Error("Banco publicado inválido");
      cachear(v);
    }
    if (!version) try { if (v) localStorage.setItem(clave(seccion,"actual"),JSON.stringify(v)); else localStorage.removeItem(clave(seccion,"actual")); } catch {}
    return v;
  } catch (error) {
    if (!permitirCache) throw error;
    if (typeof navigator !== "undefined" && !navigator.onLine) return leerCache(seccion,version ?? "actual");
    throw error;
  }
}
// The built-in curriculum is always available locally. A slow auth or network
// request must not leave a student trapped on the introduction screen. The
// deadline is independent of AbortSignal because token refresh may also stall.
export const ESPERA_BANCO_LECCION_MS = 2500;
export async function buscarBancoParaLeccion(seccion: string, version?: number): Promise<VersionCurso | null> {
  const controller = new AbortController();
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, reject) => {
    temporizador = setTimeout(() => {
      reject(new Error("Tiempo de espera del banco agotado"));
      controller.abort();
    }, ESPERA_BANCO_LECCION_MS);
  });
  try {
    return await Promise.race([buscarVersion(seccion, version, true, controller.signal), limite]);
  } catch (error) {
    const mensaje = error instanceof Error ? error.message :
      error && typeof error === "object" && "message" in error ? String(error.message) : "";
    const sinRed = controller.signal.aborted || !navigator.onLine ||
      /failed to fetch|fetch failed|networkerror|network error|load failed|timeout|timed out|connection|aborted|502|503|504/i.test(mensaje);
    if (!sinRed) throw error;
    // A saved attempt may only be resumed with its original, immutable bank.
    // Fresh attempts without cached content use the bundled curriculum.
    const cache = leerCache(seccion, version ?? "actual");
    if (version && !cache?.ejercicios) throw new Error("No se pudo recuperar la versión de tu lección.");
    return cache;
  } finally {
    if (temporizador !== undefined) clearTimeout(temporizador);
  }
}

export async function publicarBanco(seccion: string, ejercicios: EjercicioExtendido[] | null) {
  const problema = ejercicios && validarBanco(ejercicios);
  if (problema) throw new Error(problema);
  const {data,error} = await supabase.from("curso_versiones").insert({seccion_id:seccion,ejercicios}).select("id,seccion_id,ejercicios,publicado_en").single();
  if (error) throw error;
  const v = data as VersionCurso;
  cachear(v);
  return v;
}
