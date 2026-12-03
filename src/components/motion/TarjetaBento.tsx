"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { DURACION_ENTRADA, EASE_SALIDA } from "./movimiento";

/** Tarjeta bento con fondo ambiental vinotinto/dorado.
 * Anima al montar (visible en el primer viewport); `alHacerScroll` la deja
 * para contenido inferior y respeta `prefers-reduced-motion`.
 */
export function TarjetaBento({
  children,
  className = "",
  retardo = 0,
  interactiva = false,
  alHacerScroll = false,
}: {
  children: ReactNode;
  className?: string;
  retardo?: number;
  interactiva?: boolean;
  alHacerScroll?: boolean;
}) {
  const reducirMovimiento = useReducedMotion();
  const entrada = { opacity: 1, y: 0 };

  return (
    <motion.section
      suppressHydrationWarning
      initial={reducirMovimiento ? false : { opacity: 0, y: 14 }}
      {...(alHacerScroll
        ? {
            whileInView: entrada,
            viewport: { once: true, amount: "some" as const },
          }
        : { animate: entrada })}
      whileHover={!reducirMovimiento ? { y: -2 } : undefined}
      whileTap={interactiva && !reducirMovimiento ? { y: 0 } : undefined}
      transition={{
        duration: reducirMovimiento ? 0 : DURACION_ENTRADA,
        delay: reducirMovimiento ? 0 : retardo,
        ease: EASE_SALIDA,
      }}
      className={`tarjeta-premium bento-card relative overflow-hidden rounded-2xl border ${className}`}
    >
      <div aria-hidden="true" className="bento-brillo pointer-events-none absolute inset-0" />
      <div className="relative z-10">{children}</div>
    </motion.section>
  );
}
