"use client";

import { useEffect } from "react";
import { useAlmacen } from "./almacen";

export const STORAGE_KEY_TEMA_OSCURO = "educlaret_modo_oscuro";

export function aplicarClaseModoOscuro(activo: boolean) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", activo);
}

function parsearModoOscuro(raw: string): boolean {
  if (raw === "true") return true;
  if (raw === "false") return false;
  try {
    return JSON.parse(raw) === true;
  } catch {
    return false;
  }
}

export function useTemaOscuro() {
  const [modoOscuro, guardar] = useAlmacen(
    STORAGE_KEY_TEMA_OSCURO,
    false,
    parsearModoOscuro
  );

  useEffect(() => {
    aplicarClaseModoOscuro(modoOscuro);
  }, [modoOscuro]);

  return {
    modoOscuro,
    alternarModoOscuro: () => guardar(!modoOscuro),
  };
}
