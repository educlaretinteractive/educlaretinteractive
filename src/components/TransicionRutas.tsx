"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Envuelve el contenido para reproducir una entrada suave al cambiar de ruta. */
export function TransicionRutas({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  return (
    <div
      key={ruta}
      className="animar-ruta"
      // Algunas extensiones añaden atributos (p. ej. bis_skin_checked)
      // directamente en el DOM antes de la hidratación.
      suppressHydrationWarning
    >
      {children}
    </div>
  );
}
