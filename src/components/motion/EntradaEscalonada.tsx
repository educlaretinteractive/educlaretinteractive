"use client";

import { useMemo, type ReactNode } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { DURACION_ENTRADA, EASE_SALIDA, RETARDO_ESCALONADO } from "./movimiento";

function useVariantes() {
  const reducirMovimiento = useReducedMotion();

  return useMemo(() => {
    const desplazamiento = reducirMovimiento ? 0 : 12;

    const contenedor: Variants = {
      hidden: {},
      visible: {
        transition: {
          staggerChildren: reducirMovimiento ? 0 : RETARDO_ESCALONADO,
        },
      },
    };

    const elemento: Variants = {
      hidden: { opacity: 0, y: desplazamiento },
      visible: {
        opacity: 1,
        y: 0,
        transition: {
          duration: reducirMovimiento ? 0 : DURACION_ENTRADA,
          ease: EASE_SALIDA,
        },
      },
    };

    return { contenedor, elemento };
  }, [reducirMovimiento]);
}

/** Contenedor que revela sus hijos en cascada con `ElementoEscalonado`. */
export function EntradaEscalonada({
  children,
  className = "",
  alHacerScroll = false,
}: {
  children: ReactNode;
  className?: string;
  /** Revela al entrar en viewport (`once`); por defecto anima al montar. */
  alHacerScroll?: boolean;
}) {
  const { contenedor } = useVariantes();
  const reducirMovimiento = useReducedMotion();

  return (
    <motion.div
      initial={reducirMovimiento ? false : "hidden"}
      {...(alHacerScroll
        ? {
            whileInView: "visible",
            viewport: { once: true, amount: "some" as const },
          }
        : { animate: "visible" as const })}
      variants={contenedor}
      suppressHydrationWarning
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Elemento hijo de `EntradaEscalonada`. */
export function ElementoEscalonado({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const { elemento } = useVariantes();

  return (
    <motion.div variants={elemento} suppressHydrationWarning className={className}>
      {children}
    </motion.div>
  );
}
