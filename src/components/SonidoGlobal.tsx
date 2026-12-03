"use client";

import { useEffect } from "react";
import { playClick, playSelectNode, playTabSwitch, sfxEstaActivo } from "@/lib/sfx";

/**
 * Escucha los clics de la interfaz y reproduce el sonido adecuado.
 * `data-sfx="node"` reserva el sonido de selección de estrellas y
 * `data-sfx="tab"` el de pestañas/filtros. El resto usa el toque breve.
 */
export function SonidoGlobal() {
  useEffect(() => {
    const alHacerClic = (evento: MouseEvent) => {
      if (!sfxEstaActivo()) return;
      const objetivo = evento.target;
      if (!(objetivo instanceof Element)) return;

      if (objetivo.closest('[data-sfx="off"]')) return;
      if (objetivo.closest('[data-sfx="node"]')) {
        playSelectNode();
        return;
      }
      if (objetivo.closest('[data-sfx="tab"]')) {
        playTabSwitch();
        return;
      }
      if (objetivo.closest("button, a, [role='button'], [role='tab'], select")) {
        playClick();
      }
    };

    document.addEventListener("click", alHacerClic, true);
    return () => document.removeEventListener("click", alHacerClic, true);
  }, []);

  return null;
}
