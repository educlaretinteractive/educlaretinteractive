"use client";

import { useEffect } from "react";
import { escribirAlmacen, useAlmacen, leerAlmacenRaw, cuentaAlmacenActual } from "./almacen";
import { STORAGE_KEY_AVATAR } from "./personajes";
import {
  STORAGE_KEY_RANKED,
  useEstadoRanked,
  type EstadoRankedPerfil,
} from "./ranked";
import { supabase } from "./supabase";

export const CLAVE_ETAPA_DESBLOQUEADA = "educlaret_etapa_desbloqueada";
export const CLAVE_SECCIONES_COMPLETADAS = "educlaret_secciones_completadas";

interface ProgresoRemoto {
  etapa: number;
  rp: number;
  prestigio: number;
  victorias: number;
  derrotas: number;
  avatar: string;
  secciones_completadas?: string[];
}

function parsearEtapa(raw: string): number {
  const texto = raw.replace(/^"+|"+$/g, "");
  const numero = Number(texto);
  return Number.isInteger(numero) && numero >= 1 && numero <= 8 ? numero : 1;
}

function parsearTexto(raw: string): string {
  try {
    const valor: unknown = JSON.parse(raw);
    return typeof valor === "string" ? valor : raw;
  } catch {
    return raw;
  }
}

function leerTexto(clave: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const raw = leerAlmacenRaw(clave);
  return raw === null ? fallback : parsearTexto(raw);
}

function leerNumero(clave: string, fallback: number): number {
  if (typeof window === "undefined") return fallback;
  const raw = leerAlmacenRaw(clave);
  return raw === null ? fallback : parsearEtapa(raw);
}

function leerProgresoLocal(): ProgresoRemoto {
  let ranked: Partial<EstadoRankedPerfil> = {};
  try {
    ranked = JSON.parse(leerTexto(STORAGE_KEY_RANKED, "{}")) as Partial<EstadoRankedPerfil>;
  } catch {
    ranked = {};
  }
  return {
    etapa: leerNumero(CLAVE_ETAPA_DESBLOQUEADA, 1),
    rp: typeof ranked.rp === "number" ? Math.max(0, ranked.rp) : 0,
    prestigio: typeof ranked.prestigio === "number" ? Math.max(1, ranked.prestigio) : 1,
    victorias: typeof ranked.victorias === "number" ? Math.max(0, ranked.victorias) : 0,
    derrotas: typeof ranked.derrotas === "number" ? Math.max(0, ranked.derrotas) : 0,
    avatar: leerTexto(STORAGE_KEY_AVATAR, "basica-amarilla"),
  };
}

/** Envía el progreso al servidor (tabla public.progreso_juegos). */
export async function guardarProgresoRemoto() {
  // Hasta leer lo guardado en Supabase no escribimos: así un dispositivo nuevo
  // nunca pisa el progreso real con valores locales vacíos.
  const id=cuentaAlmacenActual();
  if (!id || sincronizadoPara!==id) return false;
  const {data:{session}}=await supabase.auth.getSession();
  if(session?.user.id!==id||cuentaAlmacenActual()!==id)return false;
  const progreso = leerProgresoLocal();
  const { error } = await supabase.rpc("guardar_progreso_juego", {
    p_etapa: progreso.etapa,
    p_rp: progreso.rp,
    p_prestigio: progreso.prestigio,
    p_victorias: progreso.victorias,
    p_derrotas: progreso.derrotas,
    p_avatar: progreso.avatar,
  });
  return !error;
}

export function useEtapaDesbloqueada() {
  const [etapa, guardar] = useAlmacen(CLAVE_ETAPA_DESBLOQUEADA, 1, parsearEtapa);
  const cambiarEtapa = (siguiente: number) => {
    guardar(Math.min(8, Math.max(1, siguiente)));
    void guardarProgresoRemoto();
  };
  return [etapa, cambiarEtapa] as const;
}

export function useAvatarId() {
  const [avatar, guardar] = useAlmacen(STORAGE_KEY_AVATAR, "basica-amarilla", parsearTexto);
  const cambiarAvatar = (siguiente: string) => {
    guardar(siguiente);
    void guardarProgresoRemoto();
  };
  return [avatar, cambiarAvatar] as const;
}

export function useEstadoRankedSincronizado() {
  const [estado, guardar] = useEstadoRanked();
  const cambiarEstado = (siguiente: EstadoRankedPerfil) => {
    guardar(siguiente);
    void guardarProgresoRemoto();
  };
  return [estado, cambiarEstado] as const;
}

let sincronizadoPara: string | null = null;

const numero = (valor: unknown, fallback: number) =>
  typeof valor === "number" && Number.isFinite(valor) ? valor : fallback;

function escribirRankedRemoto(remoto: Partial<ProgresoRemoto>) {
  escribirAlmacen(STORAGE_KEY_RANKED, {
    rp: Math.max(0, numero(remoto.rp, 0)),
    prestigio: Math.max(1, numero(remoto.prestigio, 1)),
    victorias: Math.max(0, numero(remoto.victorias, 0)),
    derrotas: Math.max(0, numero(remoto.derrotas, 0)),
  });
}

/**
 * El RP, el prestigio y el récord los calcula el servidor. Tras un duelo o un
 * cambio de prestigio se vuelven a leer para que el perfil muestre lo guardado.
 */
export async function refrescarProgresoRemoto() {
  const id=cuentaAlmacenActual();
  if(!id)return false;
  const { data, error } = await supabase.rpc("obtener_progreso_juego");
  if (error || !data || cuentaAlmacenActual()!==id) return false;
  escribirRankedRemoto(data as ProgresoRemoto);
  return true;
}

/** Aplica la respuesta de una función que devuelve el progreso guardado. */
export function aplicarProgresoRemoto(data: unknown, id:string) {
  if (cuentaAlmacenActual()===id && data && typeof data === "object") escribirRankedRemoto(data as ProgresoRemoto);
}

/** Carga una vez el progreso guardado en Supabase y lo refleja en el almacén local. */
export function useSincronizacionProgreso(perfilId?: string) {
  useEffect(() => {
    if (!perfilId) {sincronizadoPara=null;return;}
    if(sincronizadoPara===perfilId)return;
    let activo = true;

    void supabase.rpc("obtener_progreso_juego").then(({ data, error }) => {
      if (!activo || error || cuentaAlmacenActual()!==perfilId) return;
      if (!data) {
        escribirAlmacen(CLAVE_ETAPA_DESBLOQUEADA,1);
        escribirAlmacen(STORAGE_KEY_AVATAR,"basica-amarilla");
        escribirRankedRemoto({});
        escribirAlmacen(CLAVE_SECCIONES_COMPLETADAS,[]);
        sincronizadoPara=perfilId;
        return;
      }
      const remoto = data as ProgresoRemoto;
      escribirAlmacen(
        CLAVE_ETAPA_DESBLOQUEADA,
        Math.min(8, Math.max(1, Math.round(numero(remoto.etapa, 1))))
      );
      escribirAlmacen(
        STORAGE_KEY_AVATAR,
        typeof remoto.avatar === "string" && remoto.avatar.length > 0
          ? remoto.avatar
          : "basica-amarilla"
      );
      escribirRankedRemoto(remoto);
      if (Array.isArray(remoto.secciones_completadas)) {
        escribirAlmacen(
          CLAVE_SECCIONES_COMPLETADAS,
          remoto.secciones_completadas.filter(
            (id): id is string => typeof id === "string" && /^[a-z0-9_-]{1,60}$/.test(id)
          )
        );
      }
      sincronizadoPara = perfilId;
    });

    return () => {
      activo = false;
    };
  }, [perfilId]);
}

