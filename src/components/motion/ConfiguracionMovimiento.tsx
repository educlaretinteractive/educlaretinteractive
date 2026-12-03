"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";

/**
 * Configuración global de movimiento. `reducedMotion="user"` hace que
 * framer-motion respete `prefers-reduced-motion` en toda la aplicación,
 * incluidas las animaciones de layout y los gestos.
 */
export function ConfiguracionMovimiento({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
