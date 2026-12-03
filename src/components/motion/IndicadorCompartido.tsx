"use client";

import { motion, useReducedMotion } from "framer-motion";
import { DURACION, EASE_SALIDA } from "./movimiento";

/** Indicador con `layoutId`: se desliza entre posiciones que comparten id. */
export function IndicadorCompartido({
  id,
  className = "",
}: {
  id: string;
  className?: string;
}) {
  const reducirMovimiento = useReducedMotion();

  return (
    <motion.span
      layoutId={id}
      aria-hidden="true"
      suppressHydrationWarning
      transition={{
        duration: reducirMovimiento ? 0 : DURACION,
        ease: EASE_SALIDA,
      }}
      className={`block rounded-full bg-claret-700 dark:bg-[#D9A075] ${className}`}
    />
  );
}
