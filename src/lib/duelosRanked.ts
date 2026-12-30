"use client";

import { useEffect, useState } from "react";
import { supabase } from "./supabase";

// ─────────────────────────────────────────────────────────────
// Duelos ranked guardados en public.duelos_ranked
// ─────────────────────────────────────────────────────────────

export type EstadoDuelo = "buscando" | "jugando" | "terminado" | "cancelado";

export interface RivalDuelo {
  nombre: string;
  avatar: string | null;
  rango: string;
  puntos: number;
  aciertos: number;
  respondidas: number;
}

export interface VistaDuelo {
  id: string;
  modalidad: "online" | "bot";
  estado: EstadoDuelo;
  rango: string;
  semilla: number;
  total: number;
  privado: boolean;
  codigo: string | null;
  soy: "a" | "b";
  puntos: number;
  aciertos: number;
  respondidas: number;
  rival: RivalDuelo | null;
  ganador: "yo" | "rival" | "empate" | null;
  rpCambio: number | null;
  aplicado: boolean;
  creadoEn: string;
  terminadoEn: string | null;
}

const ESTADOS: readonly EstadoDuelo[] = ["buscando", "jugando", "terminado", "cancelado"];

function num(valor: unknown): number {
  const n = typeof valor === "number" ? valor : Number(valor);
  return Number.isFinite(n) ? n : 0;
}

function txt(valor: unknown): string {
  return typeof valor === "string" ? valor : "";
}

export function parsearVista(datos: unknown): VistaDuelo | null {
  if (!datos || typeof datos !== "object") return null;
  const d = datos as Record<string, unknown>;
  if (!txt(d.id)) return null;
  const r = d.rival && typeof d.rival === "object" ? (d.rival as Record<string, unknown>) : null;
  const estado = ESTADOS.includes(d.estado as EstadoDuelo) ? (d.estado as EstadoDuelo) : "cancelado";
  return {
    id: txt(d.id),
    modalidad: d.modalidad === "bot" ? "bot" : "online",
    estado,
    rango: txt(d.rango) || "Bronce",
    semilla: num(d.semilla),
    total: Math.max(1, num(d.total) || 8),
    privado: d.privado === true,
    codigo: txt(d.codigo) || null,
    soy: d.soy === "b" ? "b" : "a",
    puntos: num(d.puntos),
    aciertos: num(d.aciertos),
    respondidas: num(d.respondidas),
    rival: r
      ? {
          nombre: txt(r.nombre) || "Rival",
          avatar: txt(r.avatar) || null,
          rango: txt(r.rango) || "Bronce",
          puntos: num(r.puntos),
          aciertos: num(r.aciertos),
          respondidas: num(r.respondidas),
        }
      : null,
    ganador: d.ganador === "yo" || d.ganador === "rival" || d.ganador === "empate" ? d.ganador : null,
    rpCambio: d.rp_cambio === null || d.rp_cambio === undefined ? null : num(d.rp_cambio),
    aplicado: d.aplicado === true,
    creadoEn: txt(d.creado_en),
    terminadoEn: txt(d.terminado_en) || null,
  };
}

/** Traduce los errores de las funciones de Supabase a un mensaje claro. */
export function mensajeErrorDuelo(error: unknown): string {
  const m =
    error && typeof error === "object" && "message" in error ? String((error as { message: unknown }).message) : "";
  if (/actualiza EduClaret/i.test(m)) return "Actualiza EduClaret para unirte a esta sala.";
  if (/3 retos/i.test(m)) return "Ya tienes 3 retos esperando rival. Juega uno de esos o espera a que alguien los acepte.";
  if (/solo los estudiantes/i.test(m)) return "Los duelos ranked son solo para estudiantes.";
  if (/llena/i.test(m)) return "Esa sala ya tiene dos jugadores.";
  if (/no válido|no valido/i.test(m) && /c[oó]digo/i.test(m)) return "El código tiene 6 letras o números. Revísalo.";
  if (/no existe|ya terminó/i.test(m)) return "No encontramos una sala abierta con ese código.";
  if (/crear la sala/i.test(m)) return "No se pudo crear la sala. Inténtalo otra vez.";
  if (/autenticado/i.test(m)) return "Tu sesión terminó. Vuelve a entrar.";
  return "No se pudo conectar con el duelo. Revisa tu conexión e inténtalo de nuevo.";
}

async function rpcVista(nombre: string, args?: Record<string, unknown>): Promise<VistaDuelo> {
  const { data, error } = await supabase.rpc(nombre, args);
  if (error) throw new Error(mensajeErrorDuelo(error));
  const vista = parsearVista(data);
  if (!vista) throw new Error("No se pudo conectar con el duelo. Inténtalo de nuevo.");
  return vista;
}

/** Retoma un duelo a medias, se une al reto de alguien de tu liga o abre uno nuevo. */
export const buscarDuelo = () => rpcVista("buscar_duelo_ranked_v2");
export const crearSala = () => rpcVista("crear_sala_ranked_v2");
export const unirseSala = (codigo: string) => rpcVista("unirse_sala_ranked_v2", { p_codigo: codigo.trim().toUpperCase() });
export const estadoDuelo = (id: string) => rpcVista("estado_duelo_ranked", { p_duelo: id });
export const abandonarDuelo = (id: string) => rpcVista("abandonar_duelo_ranked", { p_duelo: id });

export async function iniciarTurnoRanked(id: string, sesion: string, indice: number) {
  const {data,error}=await supabase.rpc("iniciar_turno_ranked",{p_duelo:id,p_sesion:sesion,p_indice:indice});
  const vista=parsearVista(data?.vista);
  if(error||!vista)throw new Error(mensajeErrorDuelo(error));
  return {vista, restanteMs:Math.max(0,Math.min(14000,num(data.restante_ms)))};
}
export async function cerrarIntentosPreviosRanked() {
  const {error}=await supabase.rpc("cerrar_intentos_previos_ranked");
  if(error)throw new Error(mensajeErrorDuelo(error));
}
export const responderDuelo = (id: string, sesion: string, indice: number, correcta: boolean) =>
  rpcVista("responder_duelo_ranked_v3", {p_duelo:id,p_sesion:sesion,p_indice:indice,p_correcta:correcta});

/** Devuelve el cambio de RP la primera vez; null si ya se aplicó o aún no termina. */
export async function aplicarResultado(id: string): Promise<number | null> {
  const { data, error } = await supabase.rpc("aplicar_resultado_duelo", { p_duelo: id });
  if (error || data === null || data === undefined) return null;
  return num(data);
}

export interface DatosDueloBot {
  intento: string;
  bot: string;
  puntos: number;
  puntosBot: number;
  aciertos: number;
  aciertosBot: number;
  total: number;
  rpCambio: number;
}

export function parametrosDueloBot(d: DatosDueloBot) {
  return {p_intento:d.intento,p_bot:d.bot,p_puntos:Math.max(0,Math.min(300,Math.round(d.puntos))),
    p_puntos_bot:Math.max(0,Math.min(300,Math.round(d.puntosBot))),p_aciertos:d.aciertos,p_aciertos_bot:d.aciertosBot,
    p_total:d.total,p_rp_cambio:Math.max(-200,Math.min(60,Math.round(d.rpCambio)))};
}
/**
 * Guarda el duelo contra el bot y aplica su RP en el servidor.
 * Devuelve null si quedó guardado o el motivo por el que no se aceptó.
 */
export async function registrarDueloBot(d: DatosDueloBot): Promise<string | null> {
  const { error } = await supabase.rpc("registrar_duelo_bot_ranked_v2", parametrosDueloBot(d));
  if (!error) return null;
  return error.message.startsWith("Ya jugaste")
    ? error.message
    : "No pudimos guardar el duelo. Tu RP se mantiene como estaba.";
}

/** Con 900 RP o más, el servidor reinicia el RP y sube un prestigio. Devuelve el progreso guardado. */
export async function subirPrestigio(): Promise<unknown> {
  const { data, error } = await supabase.rpc("subir_prestigio_ranked");
  if (error) {
    throw new Error(
      error.message.startsWith("Necesitas") ? error.message : "No pudimos subir de prestigio. Inténtalo de nuevo."
    );
  }
  return data;
}

// ─────────────────────────────────────────────────────────────
// Panel: historial, ligas y temporada
// ─────────────────────────────────────────────────────────────

export interface TemporadaRanked {
  id: string;
  termina: string;
  rpMax: number;
  porReclamar: boolean;
}

export interface PanelRanked {
  historial: VistaDuelo[];
  ligas: Record<string, number>;
  alcanceLigas: "grado" | "colegio";
  temporada: TemporadaRanked;
}

export async function obtenerPanel(): Promise<PanelRanked | null> {
  const { data, error } = await supabase.rpc("panel_ranked");
  if (error || !data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const t = (d.temporada && typeof d.temporada === "object" ? d.temporada : {}) as Record<string, unknown>;
  const ligas: Record<string, number> = {};
  if (d.ligas && typeof d.ligas === "object") {
    for (const [liga, n] of Object.entries(d.ligas as Record<string, unknown>)) ligas[liga] = num(n);
  }
  return {
    historial: (Array.isArray(d.historial) ? d.historial : [])
      .map(parsearVista)
      .filter((v): v is VistaDuelo => v !== null),
    ligas,
    alcanceLigas: d.alcance_ligas === "grado" ? "grado" : "colegio",
    temporada: {
      id: txt(t.id),
      termina: txt(t.termina),
      rpMax: num(t.rp_max),
      porReclamar: t.por_reclamar === true,
    },
  };
}

export interface PremioTemporada {
  temporadas: { temporada: string; liga: string }[];
  diamanticos: number;
  congelantes: number;
  items: string[];
}

export async function reclamarTemporada(): Promise<PremioTemporada> {
  const { data, error } = await supabase.rpc("reclamar_recompensas_temporada");
  if (error) throw new Error(mensajeErrorDuelo(error));
  const d = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  return {
    temporadas: (Array.isArray(d.temporadas) ? d.temporadas : []).map((x) => {
      const r = (x ?? {}) as Record<string, unknown>;
      return { temporada: txt(r.temporada), liga: txt(r.liga) };
    }),
    diamanticos: num(d.diamanticos),
    congelantes: num(d.congelantes),
    items: (Array.isArray(d.items) ? d.items : []).filter((i): i is string => typeof i === "string"),
  };
}

/** Recompensas por la liga más alta alcanzada en la temporada (las mismas del servidor). */
export const PREMIOS_LIGA: Record<string, { diamanticos: number; congelantes?: number; extra?: string }> = {
  Bronce: { diamanticos: 5 },
  Plata: { diamanticos: 20 },
  Oro: { diamanticos: 50, congelantes: 1, extra: "Título «Oro de temporada»" },
  Platino: { diamanticos: 120, congelantes: 2, extra: "Títulos «Oro» y «Élite de temporada»" },
  Diamante: {
    diamanticos: 250,
    congelantes: 3,
    extra: "Marco de campeón y los títulos «Oro», «Élite» y «Diamante de temporada»",
  },
};

// ─────────────────────────────────────────────────────────────
// Duelo en vivo: Realtime sobre la fila del duelo
// ─────────────────────────────────────────────────────────────

/**
 * Sigue un duelo: cada cambio de la fila (rival que entra o responde) llega por
 * Supabase Realtime; un sondeo suave cubre las redes que bloquean websockets.
 */
export function useDueloEnVivo(inicial: VistaDuelo) {
  const [vista, guardarVista] = useState(inicial);
  const setVista=(v:VistaDuelo)=>guardarVista(actual=>{
    if(actual.id!==v.id)return v;
    if(actual.estado==="terminado"||actual.estado==="cancelado")return actual.estado===v.estado&&v.aplicado?v:actual;
    if(v.estado==="terminado"||v.estado==="cancelado")return v;
    if(v.respondidas<actual.respondidas || (v.rival?.respondidas??0)<(actual.rival?.respondidas??0))return actual;
    if(actual.estado==="jugando"&&v.estado==="buscando")return actual;
    return v;
  });
  const id = inicial.id;

  useEffect(() => {
    let activo = true;
    const refrescar = () => {
      void estadoDuelo(id)
        .then((v) => {
          if (activo) setVista(v);
        })
        .catch(() => {});
    };
    const canal = supabase
      .channel(`duelo-ranked-${id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "duelos_ranked", filter: `id=eq.${id}` }, refrescar)
      .subscribe();
    const sondeo = window.setInterval(refrescar, 5000);
    return () => {
      activo = false;
      window.clearInterval(sondeo);
      void supabase.removeChannel(canal);
    };
  }, [id]);

  return [vista, setVista] as const;
}

