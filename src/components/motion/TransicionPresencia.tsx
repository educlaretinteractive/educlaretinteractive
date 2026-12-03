"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DURACION, EASE_SALIDA } from "./movimiento";

type Modo = "sync" | "wait" | "popLayout";

/** Envuelve un bloque con entrada/salida al cambiar `clave`. */
export function TransicionPresencia({
  children,
  clave,
  className = "",
  modo = "wait",
  visible = true,
}: {
  children: ReactNode;
  clave: string | number;
  className?: string;
  modo?: Modo;
  /** Si es false no se monta el contenedor (útil para overlays). */
  visible?: boolean;
}) {
  const reducirMovimiento = useReducedMotion();
  const desplazamiento = reducirMovimiento ? 0 : 8;

  return (
    <AnimatePresence mode={modo} initial={false}>
      {visible && (
        <motion.div
          key={clave}
        suppressHydrationWarning
        initial={{ opacity: 0, y: desplazamiento }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -desplazamiento }}
        transition={{
          duration: reducirMovimiento ? 0 : DURACION,
          ease: EASE_SALIDA,
        }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
