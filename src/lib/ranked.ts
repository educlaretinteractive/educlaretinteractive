"use client";

import { useEffect, useState } from "react";
import { useAlmacen } from "./almacen";

export const STORAGE_KEY_RANKED = "educlaret_ranked_estado";
export const STORAGE_KEY_REGLAS_RANKED = "educlaret_ranked_reglas_v1";

export type ModalidadRanked = "online" | "bot";

export interface EstadoRankedPerfil {
  rp: number;
  prestigio: number;
  victorias: number;
  derrotas: number;
}

export interface RegistroRivalOnline {
  seguidos: number;
  victoriasContraRival: number;
}

export interface EstadoReglasRanked {
  botPartidasEnVentana: number;
  botVentanaInicioMs: number;
  porRivalOnline: Record<string, RegistroRivalOnline>;
}

export const ESTADO_RANKED_INICIAL: EstadoRankedPerfil = {
  rp: 0,
  prestigio: 1,
  victorias: 0,
  derrotas: 0,
};

export const VENTANA_BOT_MS = 15 * 60 * 1000;
export const MAX_PARTIDAS_BOT_POR_VENTANA = 3;
export const MAX_SEGUIDOS_RIVAL_CON_PUNTOS = 3;

export const RIVALES_ONLINE_POOL = [
  { nombre: "Sofía Velasco", rango: "Plata", rp: 190 },
  { nombre: "Paula Morales", rango: "Plata", rp: 225 },
  { nombre: "Mateo Quintero", rango: "Plata", rp: 265 },
  { nombre: "Valentina Ríos", rango: "Oro", rp: 420 },
] as const;

export const REGLAS_INICIALES: EstadoReglasRanked = {
  botPartidasEnVentana: 0,
  botVentanaInicioMs: 0,
  porRivalOnline: Object.fromEntries(
    RIVALES_ONLINE_POOL.map((rival) => [
      rival.nombre,
      { seguidos: 0, victoriasContraRival: 0 },
    ])
  ),
};

export function calcularRangoRanked(rp: number): string {
  if (rp < 150) return "Bronce";
  if (rp < 350) return "Plata";
  if (rp < 600) return "Oro";
  if (rp < 900) return "Platino";
  return "Diamante";
}

function parsearEntero(raw: unknown, fallback: number, minimo = 0): number {
  return typeof raw === "number" && Number.isFinite(raw) ? Math.max(minimo, raw) : fallback;
}

export function parsearEstadoRanked(raw: string): EstadoRankedPerfil {
  const parsed = JSON.parse(raw) as Partial<EstadoRankedPerfil>;
  return {
    rp: parsearEntero(parsed.rp, ESTADO_RANKED_INICIAL.rp),
    prestigio: parsearEntero(parsed.prestigio, ESTADO_RANKED_INICIAL.prestigio, 1),
    victorias: parsearEntero(parsed.victorias, ESTADO_RANKED_INICIAL.victorias),
    derrotas: parsearEntero(parsed.derrotas, ESTADO_RANKED_INICIAL.derrotas),
  };
}

export function parsearReglasRanked(raw: string): EstadoReglasRanked {
  const parsed = JSON.parse(raw) as Partial<EstadoReglasRanked>;
  const porRival: Record<string, RegistroRivalOnline> = { ...REGLAS_INICIALES.porRivalOnline };
  if (parsed.porRivalOnline && typeof parsed.porRivalOnline === "object") {
    for (const [nombre, registro] of Object.entries(parsed.porRivalOnline)) {
      if (registro && typeof registro === "object") {
        porRival[nombre] = {
          seguidos: parsearEntero(registro.seguidos, 0),
          victoriasContraRival: parsearEntero(registro.victoriasContraRival, 0),
        };
      }
    }
  }
  return {
    botPartidasEnVentana: parsearEntero(parsed.botPartidasEnVentana, 0),
    botVentanaInicioMs: parsearEntero(parsed.botVentanaInicioMs, 0),
    porRivalOnline: porRival,
  };
}

export function normalizarVentanaBot(reglas: EstadoReglasRanked, ahoraMs: number): EstadoReglasRanked {
  if (!ahoraMs) return reglas;
  if (!reglas.botVentanaInicioMs || ahoraMs - reglas.botVentanaInicioMs >= VENTANA_BOT_MS) {
    return { ...reglas, botPartidasEnVentana: 0, botVentanaInicioMs: ahoraMs };
  }
  return reglas;
}

/** Se llama desde manejadores de eventos, nunca durante el render. */
export function ahoraMs() {
  return Date.now();
}

export function indiceAleatorio(total: number) {
  return Math.floor(Math.random() * total);
}

/** Reloj de presentación: se actualiza mientras la página está abierta y al volver a ella. */
export function useRelojInicial() {
  const [reloj, setReloj] = useState(0);
  useEffect(() => {
    const actualizar = () => setReloj(Date.now());
    actualizar();
    const intervalo = window.setInterval(actualizar, 1000);
    document.addEventListener("visibilitychange", actualizar);
    window.addEventListener("focus", actualizar);
    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", actualizar);
      window.removeEventListener("focus", actualizar);
    };
  }, []);
  return reloj;
}

export function useEstadoRanked() {
  return useAlmacen(STORAGE_KEY_RANKED, ESTADO_RANKED_INICIAL, parsearEstadoRanked);
}

export function useReglasRanked() {
  return useAlmacen(STORAGE_KEY_REGLAS_RANKED, REGLAS_INICIALES, parsearReglasRanked);
}
