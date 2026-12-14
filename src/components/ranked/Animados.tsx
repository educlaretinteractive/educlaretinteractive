"use client";

import type { CSSProperties, ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * Entradas del ranking: pliegue de tarjetas, filas que se deslizan, insignias
 * que giran y piezas que flotan. Todo ocurre una vez al entrar en pantalla y
 * con movimiento reducido las piezas aparecen sin recorrido.
 */

const SUAVE = [0.16, 1, 0.3, 1] as const;
const VISTA = { once: true, amount: 0.15 } as const;

/** Tarjeta que se despliega hacia ti, como una hoja que se abre. */
export function Pliega({
  children,
  className,
  style,
  retraso = 0,
  ...aria
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  retraso?: number;
  "aria-labelledby"?: string;
}) {
  const reducir = useReducedMotion();
  return (
    <motion.section
      {...aria}
      className={className}
      style={{ ...style, transformPerspective: 1000, transformOrigin: "50% 0%" }}
      initial={reducir ? false : { opacity: 0, rotateX: -32, y: 26 }}
      whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
      viewport={VISTA}
      transition={{ duration: 0.75, delay: retraso, ease: SUAVE }}
    >
      {children}
    </motion.section>
  );
}

/** Fila de lista: "desliza" entra de lado, "voltea" gira sobre su borde superior. */
export function ItemAnimado({
  children,
  className,
  style,
  indice = 0,
  tipo = "desliza",
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  indice?: number;
  tipo?: "desliza" | "voltea";
}) {
  const reducir = useReducedMotion();
  const inicio =
    tipo === "voltea" ? { opacity: 0, rotateX: -80, y: -6 } : { opacity: 0, x: 44 };
  return (
    <motion.li
      className={className}
      style={tipo === "voltea" ? { ...style, transformPerspective: 700, transformOrigin: "50% 0%" } : style}
      initial={reducir ? false : inicio}
      whileInView={{ opacity: 1, rotateX: 0, x: 0, y: 0 }}
      viewport={VISTA}
      transition={{ duration: 0.55, delay: Math.min(indice, 10) * 0.06, ease: SUAVE }}
    >
      {children}
    </motion.li>
  );
}

/** Insignia que gira sobre su eje vertical al aparecer. */
export function Gira({
  children,
  className,
  etiqueta,
  indice = 0,
}: {
  children: ReactNode;
  className?: string;
  etiqueta?: string;
  indice?: number;
}) {
  const reducir = useReducedMotion();
  return (
    <motion.span
      aria-label={etiqueta}
      className={className}
      style={{ transformPerspective: 500 }}
      initial={reducir ? false : { rotateY: 100, opacity: 0 }}
      whileInView={{ rotateY: 0, opacity: 1 }}
      viewport={VISTA}
      transition={{ duration: 0.6, delay: 0.15 + Math.min(indice, 8) * 0.06, ease: SUAVE }}
    >
      {children}
    </motion.span>
  );
}

/** Barra que se desliza desde la izquierda hasta su ancho. */
export function BarraDeslizante({
  ancho,
  className,
  indice = 0,
}: {
  ancho: string;
  className?: string;
  indice?: number;
}) {
  const reducir = useReducedMotion();
  return (
    <motion.span
      className={className}
      initial={reducir ? false : { width: 0 }}
      whileInView={{ width: ancho }}
      viewport={{ once: true }}
      transition={{ duration: 0.95, delay: 0.1 + indice * 0.07, ease: SUAVE }}
    />
  );
}

/** Pieza que cae con un pequeño giro y luego flota sin parar. */
export function CaeYFlota({
  children,
  className,
  retraso = 0,
  amplitud = 6,
}: {
  children: ReactNode;
  className?: string;
  retraso?: number;
  amplitud?: number;
}) {
  const reducir = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reducir ? false : { opacity: 0, y: -34, rotate: -8 }}
      whileInView={{ opacity: 1, y: 0, rotate: 0 }}
      viewport={VISTA}
      transition={{ duration: 0.7, delay: retraso, ease: SUAVE }}
    >
      <motion.div
        animate={reducir ? undefined : { y: [0, -amplitud, 0] }}
        transition={{ duration: 3.6 + retraso * 2, repeat: Infinity, ease: "easeInOut", delay: retraso }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/** Escalón del podio: se descubre de abajo hacia arriba, sin deformar su número. */
export function Escalon({
  children,
  className,
  retraso = 0,
}: {
  children: ReactNode;
  className?: string;
  retraso?: number;
}) {
  const reducir = useReducedMotion();
  return (
    <motion.span
      className={className}
      initial={reducir ? false : { clipPath: "inset(100% 0 0 0)" }}
      whileInView={{ clipPath: "inset(0% 0 0 0)" }}
      viewport={VISTA}
      transition={{ duration: 0.85, delay: retraso, ease: SUAVE }}
    >
      {children}
    </motion.span>
  );
}
