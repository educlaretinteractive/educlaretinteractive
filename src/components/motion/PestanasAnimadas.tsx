"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { IndicadorCompartido } from "./IndicadorCompartido";
import { DURACION } from "./movimiento";

export type OpcionPestana<T extends string> = {
  id: T;
  etiqueta: string;
  icono?: ReactNode;
  ariaLabel?: string;
};

/** Grupo de pestañas/filtros con indicador compartido vía `layoutId`. */
export function PestanasAnimadas<T extends string>({
  opciones,
  activa,
  onCambio,
  id,
  etiqueta = "Opciones",
  className = "",
}: {
  opciones: readonly OpcionPestana<T>[];
  activa: T;
  onCambio: (valor: T) => void;
  id: string;
  etiqueta?: string;
  className?: string;
}) {
  const reducirMovimiento = useReducedMotion();

  return (
    <div
      role="tablist"
      aria-label={etiqueta}
      suppressHydrationWarning
      className={`sin-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-duo-line/70 bg-white/70 p-1.5 dark:border-white/10 dark:bg-[#0E1119]/60 ${className}`}
    >
      {opciones.map((opcion) => {
        const seleccionada = activa === opcion.id;
        return (
          <motion.button
            key={opcion.id}
            type="button"
            role="tab"
            aria-selected={seleccionada}
            aria-label={opcion.ariaLabel ?? opcion.etiqueta}
            data-sfx="tab"
            onClick={() => onCambio(opcion.id)}
            whileTap={reducirMovimiento ? undefined : { scale: 0.97 }}
            transition={{ duration: DURACION }}
            suppressHydrationWarning
            className={`relative flex min-w-0 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:text-xs ${
              seleccionada
                ? "border border-claret-700/25 bg-claret-50 text-claret-700 dark:border-[#D9A075]/30 dark:bg-[#B42B43]/20 dark:text-[#E38A98]"
                : "border border-transparent text-duo-muted hover:bg-[#F4E9EC] dark:text-[#A28E96] dark:hover:bg-white/5"
            }`}
          >
            {opcion.icono && <span className="relative z-10 flex shrink-0">{opcion.icono}</span>}
            <span className="relative z-10 truncate">{opcion.etiqueta}</span>
            {seleccionada && (
              <IndicadorCompartido
                id={`${id}-indicador`}
                className="absolute inset-x-2 bottom-0 h-[3px]"
              />
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
