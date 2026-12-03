"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  DURACION_PROGRESO,
  EASE_SALIDA,
  limitarPorcentaje,
} from "./movimiento";

const RADIO_ANILLO = 34;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO_ANILLO;

type PropsBarra = {
  valor: number;
  color?: string;
  className?: string;
  etiqueta?: string;
};

/** Barra de progreso animada con `scaleX` (sin animar `width`). */
export function BarraAnimada({
  valor,
  color = "bg-duo-green",
  className = "",
  etiqueta,
}: PropsBarra) {
  const porcentaje = limitarPorcentaje(valor);
  const reducirMovimiento = useReducedMotion();

  return (
    <div className={className} suppressHydrationWarning>
      {etiqueta && (
        <div
          className="mb-1.5 flex justify-between text-xs font-semibold text-duo-muted dark:text-[#A28E96]"
          suppressHydrationWarning
        >
          <span>{etiqueta}</span>
          <span>{porcentaje}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={porcentaje}
        aria-valuemin={0}
        aria-valuemax={100}
        suppressHydrationWarning
        className="h-3.5 w-full overflow-hidden rounded-full bg-duo-line dark:bg-[#141824]"
      >
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: porcentaje / 100 }}
          transition={{
            duration: reducirMovimiento ? 0 : DURACION_PROGRESO,
            ease: EASE_SALIDA,
          }}
          style={{ transformOrigin: "left" }}
          className={`h-full w-full rounded-full ${color}`}
        />
      </div>
    </div>
  );
}

type PropsAnillo = {
  valor: number;
  etiqueta: string;
  color?: string;
  className?: string;
};

/** Anillo de progreso SVG animado con `strokeDashoffset`. */
export function AnilloAnimado({
  valor,
  etiqueta,
  color = "var(--color-duo-green)",
  className = "",
}: PropsAnillo) {
  const porcentaje = limitarPorcentaje(valor);
  const reducirMovimiento = useReducedMotion();
  const desplazamiento = CIRCUNFERENCIA * (1 - porcentaje / 100);

  return (
    <div
      role="img"
      aria-label={`${etiqueta}: ${porcentaje}% del nivel`}
      suppressHydrationWarning
      className={`relative flex h-20 w-20 shrink-0 items-center justify-center ${className}`}
    >
      <svg viewBox="0 0 80 80" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle
          cx="40"
          cy="40"
          r={RADIO_ANILLO}
          fill="none"
          strokeWidth="7"
          stroke="var(--color-duo-line)"
          className="dark:stroke-white/10"
        />
        <motion.circle
          cx="40"
          cy="40"
          r={RADIO_ANILLO}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          stroke={color}
          style={{ strokeDasharray: CIRCUNFERENCIA }}
          initial={{ strokeDashoffset: CIRCUNFERENCIA }}
          animate={{ strokeDashoffset: desplazamiento }}
          transition={{
            duration: reducirMovimiento ? 0 : DURACION_PROGRESO,
            ease: EASE_SALIDA,
          }}
        />
      </svg>
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white text-sm font-bold text-duo-ink dark:bg-[#0E1119] dark:text-white">
        {etiqueta}
      </span>
    </div>
  );
}
