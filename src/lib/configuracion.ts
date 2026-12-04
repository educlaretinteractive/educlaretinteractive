"use client";

import { useCallback } from "react";
import { escribirAlmacen, useAlmacen } from "@/lib/almacen";
import { supabase } from "./supabase";

export type AcentoVoz = "en-US" | "en-GB";
export type PreferenciaMovimiento = "sistema" | "reducido";

export type AjustesClaret = {
  /** Sonidos de acierto, error y clics. */
  sonido: boolean;
  /** Mensajes y ánimos del águila. */
  mensajes: boolean;
  /** Ejercicios que usan audio o micrófono. */
  audio: boolean;
  /** Velocidad de la voz en inglés: 0.5 (lenta) a 1.3 (rápida). */
  velocidadVoz: number;
  acento: AcentoVoz;
  /** Aviso en la app cuando llega la hora y aún falta la meta del día. */
  recordatorio: boolean;
  horaRecordatorio: string;
  movimiento: PreferenciaMovimiento;
  textoGrande: boolean;
  altoContraste: boolean;
};

const CLAVE_AJUSTES = "educlaret_ajustes";

export const AJUSTES_INICIALES: AjustesClaret = {
  sonido: true,
  mensajes: true,
  audio: true,
  velocidadVoz: 0.9,
  acento: "en-US",
  recordatorio: false,
  horaRecordatorio: "18:00",
  movimiento: "sistema",
  textoGrande: false,
  altoContraste: false,
};

const HORA_VALIDA = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

function booleano(valor: unknown, predeterminado: boolean) {
  return typeof valor === "boolean" ? valor : predeterminado;
}

/** Acepta datos del dispositivo o del servidor y descarta lo que no sea válido. */
export function normalizarAjustes(datos: unknown, base: AjustesClaret = AJUSTES_INICIALES): AjustesClaret {
  const d = (datos && typeof datos === "object" ? datos : {}) as Record<string, unknown>;
  const velocidad = typeof d.velocidadVoz === "number" && Number.isFinite(d.velocidadVoz) ? d.velocidadVoz : base.velocidadVoz;
  return {
    sonido: booleano(d.sonido, base.sonido),
    mensajes: booleano(d.mensajes, base.mensajes),
    audio: booleano(d.audio, base.audio),
    velocidadVoz: Math.min(1.3, Math.max(0.5, Math.round(velocidad * 100) / 100)),
    acento: d.acento === "en-GB" || d.acento === "en-US" ? d.acento : base.acento,
    recordatorio: booleano(d.recordatorio, base.recordatorio),
    horaRecordatorio:
      typeof d.horaRecordatorio === "string" && HORA_VALIDA.test(d.horaRecordatorio)
        ? d.horaRecordatorio
        : base.horaRecordatorio,
    movimiento: d.movimiento === "reducido" || d.movimiento === "sistema" ? d.movimiento : base.movimiento,
    textoGrande: booleano(d.textoGrande, base.textoGrande),
    altoContraste: booleano(d.altoContraste, base.altoContraste),
  };
}

function parsearAjustes(raw: string): AjustesClaret {
  try {
    return normalizarAjustes(JSON.parse(raw));
  } catch {
    return AJUSTES_INICIALES;
  }
}

/** Lectura directa para código fuera de React (por ejemplo, la voz). */
export function ajustesActuales(): AjustesClaret {
  if (typeof window === "undefined") return AJUSTES_INICIALES;
  const raw = window.localStorage.getItem(CLAVE_AJUSTES);
  return raw ? parsearAjustes(raw) : AJUSTES_INICIALES;
}

// ─────────────────────────────────────────────────────────────
// Sincronización con Supabase (perfiles.preferencias)
// ─────────────────────────────────────────────────────────────

export type EstadoGuardado = "listo" | "guardando" | "guardado" | "error";
const oyentesGuardado = new Set<(e: EstadoGuardado) => void>();

function ponerEstadoGuardado(e: EstadoGuardado) {
  oyentesGuardado.forEach((cb) => cb(e));
}

export function escucharGuardado(cb: (e: EstadoGuardado) => void) {
  oyentesGuardado.add(cb);
  return () => {
    oyentesGuardado.delete(cb);
  };
}

let pendiente: Partial<AjustesClaret> = {};
let temporizador: number | undefined;
let sincronizadoPara: string | null = null;

async function enviarPendiente() {
  const cambios = pendiente;
  pendiente = {};
  if (Object.keys(cambios).length === 0) return;
  ponerEstadoGuardado("guardando");
  const { error } = await supabase.rpc("guardar_preferencias", { p_preferencias: cambios });
  if (error) {
    // Se reintenta con el próximo cambio; el dispositivo ya tiene el valor.
    pendiente = { ...cambios, ...pendiente };
    ponerEstadoGuardado("error");
    return;
  }
  ponerEstadoGuardado("guardado");
}

function programarEnvio(cambios: Partial<AjustesClaret>) {
  pendiente = { ...pendiente, ...cambios };
  if (typeof window === "undefined") return;
  window.clearTimeout(temporizador);
  temporizador = window.setTimeout(() => void enviarPendiente(), 500);
}

/** Trae las preferencias guardadas en la cuenta una vez por sesión. */
export async function sincronizarPreferencias(usuarioId: string) {
  if (sincronizadoPara === usuarioId) return;
  sincronizadoPara = usuarioId;
  const { data, error } = await supabase.rpc("mis_preferencias");
  if (error) {
    sincronizadoPara = null;
    return;
  }
  const remoto = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const local = ajustesActuales();
  if (Object.keys(remoto).length === 0) {
    // Cuenta sin preferencias: sube las de este dispositivo si las cambió.
    const distintas = (Object.keys(AJUSTES_INICIALES) as (keyof AjustesClaret)[]).filter(
      (clave) => local[clave] !== AJUSTES_INICIALES[clave]
    );
    if (distintas.length > 0) {
      programarEnvio(Object.fromEntries(distintas.map((clave) => [clave, local[clave]])) as Partial<AjustesClaret>);
    }
    return;
  }
  escribirAlmacen(CLAVE_AJUSTES, normalizarAjustes(remoto, local));
}

/** Preferencias del estudiante: se aplican al instante y se guardan en su cuenta. */
export function useAjustesClaret() {
  const [ajustes, guardar] = useAlmacen<AjustesClaret>(CLAVE_AJUSTES, AJUSTES_INICIALES, parsearAjustes);

  const actualizar = useCallback(
    <K extends keyof AjustesClaret>(clave: K, valor: AjustesClaret[K]) => {
      const siguiente = normalizarAjustes({ ...ajustes, [clave]: valor });
      guardar(siguiente);
      programarEnvio({ [clave]: siguiente[clave] } as Partial<AjustesClaret>);
    },
    [ajustes, guardar]
  );

  return [ajustes, actualizar] as const;
}
