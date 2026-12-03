"use client";

import { useCallback } from "react";
import { useAlmacen } from "@/lib/almacen";

export type AjustesClaret = {
  sonido: boolean;
  mensajes: boolean;
  audio: boolean;
};

const CLAVE_AJUSTES = "educlaret_ajustes";
const AJUSTES_INICIALES: AjustesClaret = {
  sonido: true,
  mensajes: true,
  audio: true,
};

function booleano(valor: unknown, predeterminado: boolean) {
  return typeof valor === "boolean" ? valor : predeterminado;
}

function parsearAjustes(raw: string): AjustesClaret {
  try {
    const datos = JSON.parse(raw) as Partial<AjustesClaret>;
    return {
      sonido: booleano(datos.sonido, true),
      mensajes: booleano(datos.mensajes, true),
      audio: booleano(datos.audio, true),
    };
  } catch {
    return AJUSTES_INICIALES;
  }
}

/** Preferencias del alumno, guardadas en este dispositivo. */
export function useAjustesClaret() {
  const [ajustes, guardar] = useAlmacen<AjustesClaret>(
    CLAVE_AJUSTES,
    AJUSTES_INICIALES,
    parsearAjustes
  );

  const actualizar = useCallback(
    (clave: keyof AjustesClaret, valor: boolean) => {
      guardar({ ...ajustes, [clave]: valor });
    },
    [ajustes, guardar]
  );

  return [ajustes, actualizar] as const;
}
