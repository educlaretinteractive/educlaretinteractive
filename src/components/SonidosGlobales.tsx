"use client";

import { useEffect } from "react";
import { useAjustesClaret } from "@/lib/configuracion";
import {
  fijarSonido,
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

  return null;
}
