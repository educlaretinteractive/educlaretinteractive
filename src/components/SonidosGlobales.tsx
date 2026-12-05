"use client";

import { useEffect } from "react";
import { useAjustesClaret } from "@/lib/configuracion";
import {
  fijarSonido,
  reproducirAbrir,
  reproducirClic,
  reproducirInterruptor,
  reproducirNavegar,
  reproducirPestana,
} from "@/lib/sonido";

/**
 * Sincroniza el interruptor de sonido con los ajustes y pone sonido a los
 * toques de toda la interfaz: botones, pestañas, interruptores y enlaces.
 */
export function SonidosGlobales() {
  const [ajustes] = useAjustesClaret();

  useEffect(() => {
    fijarSonido(ajustes.sonido);
  }, [ajustes.sonido]);

  useEffect(() => {
    function alTocar(e: PointerEvent) {
      if (!(e.target instanceof Element)) return;
      const el = e.target.closest<HTMLElement>('button, a[href], [role="tab"], [role="switch"], input[type="checkbox"], [role="button"]');
      if (!el) return;
      if ((el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true") return;
      if (el.closest("[data-sin-sonido]")) return;

      const rol = el.getAttribute("role");
      if (rol === "switch" || (el as HTMLInputElement).type === "checkbox") {
        const ahora = el.getAttribute("aria-checked") === "true" || (el as HTMLInputElement).checked;
        reproducirInterruptor(!ahora);
      } else if (rol === "tab" || el.hasAttribute("aria-pressed")) {
        reproducirPestana();
      } else if (el instanceof HTMLAnchorElement && el.origin === window.location.origin && el.pathname !== window.location.pathname) {
        reproducirNavegar();
      } else {
        reproducirClic();
      }
    }
    document.addEventListener("pointerdown", alTocar, { capture: true, passive: true });
    return () => document.removeEventListener("pointerdown", alTocar, { capture: true });
  }, []);

  // Ventanas y paneles: suena cuando aparece uno nuevo.
  useEffect(() => {
    const observador = new MutationObserver((cambios) => {
      for (const c of cambios) {
        for (const nodo of c.addedNodes) {
          if (!(nodo instanceof Element)) continue;
          if (nodo.matches('[role="dialog"], [aria-modal="true"]') || nodo.querySelector('[role="dialog"], [aria-modal="true"]')) {
            reproducirAbrir();
            return;
          }
        }
      }
    });
    observador.observe(document.body, { childList: true, subtree: true });
    return () => observador.disconnect();
  }, []);

  return null;
}
