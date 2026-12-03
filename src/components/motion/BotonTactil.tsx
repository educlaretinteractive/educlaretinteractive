"use client";

import type { ComponentPropsWithoutRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { DURACION, EASE_SALIDA } from "./movimiento";

type VarianteBoton = "verde" | "azul" | "amarillo" | "morado" | "fantasma";

const ESTILOS: Record<VarianteBoton, string> = {
  verde: "border-duo-green-dark bg-duo-green text-white",
  azul: "border-duo-blue-dark bg-duo-blue text-white",
  amarillo: "border-duo-yellow-dark bg-duo-yellow text-[#2A130A]",
  morado: "border-duo-purple-dark bg-duo-purple text-white",
  fantasma:
    "border-duo-line bg-white text-duo-ink dark:border-white/10 dark:bg-[#0E1119] dark:text-[#EFE7EA]",
};

type Props = ComponentPropsWithoutRef<typeof motion.button> & {
  variante?: VarianteBoton;
};

/** Botón con respuesta táctil corta; solo transforma escala/posición (60 fps). */
export function BotonTactil({
  variante = "verde",
  className = "",
  disabled,
  type = "button",
  whileHover,
  whileTap,
  transition,
  children,
  ...props
}: Props) {
  const reducirMovimiento = useReducedMotion();
  const sinMovimiento = Boolean(disabled || reducirMovimiento);

  return (
    <motion.button
      {...props}
      type={type}
      disabled={disabled}
      whileHover={sinMovimiento ? undefined : (whileHover ?? { y: -1 })}
      whileTap={sinMovimiento ? undefined : (whileTap ?? { scale: 0.97 })}
      transition={transition ?? { duration: DURACION, ease: EASE_SALIDA }}
      suppressHydrationWarning
      className={`boton-amigable boton-tactil inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border px-5 py-2.5 text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-duo-yellow-dark disabled:cursor-not-allowed disabled:opacity-50 ${ESTILOS[variante]} ${className}`}
    >
      {children}
    </motion.button>
  );
}
