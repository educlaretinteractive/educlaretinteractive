"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DURACION, EASE_SALIDA } from "./movimiento";

/**
 * Panel que se abre y cierra animando altura + opacidad. Se usa con estados
 * reales (guía, filtros, detalles) y no deja nodos invisibles capturando clics:
 * AnimatePresence desmonta el contenido al cerrar.
 */
export function PanelDesplegable({
  visible,
  children,
  className = "",
  id,
}: {
  visible: boolean;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  const reducirMovimiento = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div
          key={id ?? "panel"}
          suppressHydrationWarning
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{
            duration: reducirMovimiento ? 0 : DURACION + 0.04,
            ease: EASE_SALIDA,
          }}
          className={`overflow-hidden ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
