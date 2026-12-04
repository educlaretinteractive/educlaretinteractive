"use client";

import { motion, useReducedMotion } from "framer-motion";

export type OpcionConmutador = {
  id: string;
  etiqueta: string;
  detalle?: string;
  completa?: boolean;
};

/** Control segmentado 3D: la píldora activa viaja entre opciones con `layoutId`. */
export function Conmutador({
  id,
  etiqueta,
  opciones,
  activa,
  onCambio,
  className = "",
}: {
  id: string;
  etiqueta: string;
  opciones: readonly OpcionConmutador[];
  activa: string;
  onCambio: (id: string) => void;
  className?: string;
}) {
  const reducir = useReducedMotion();
  return (
    <div
      role="tablist"
      aria-label={etiqueta}
      suppressHydrationWarning
      className={`sin-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border-2 border-b-4 border-duo-line bg-white p-1.5 dark:border-white/10 dark:bg-[#0E1119] ${className}`}
    >
      {opciones.map((op) => {
        const seleccionada = op.id === activa;
        return (
          <button
            key={op.id}
            type="button"
            role="tab"
            aria-selected={seleccionada}
            data-sfx="tab"
            onClick={() => onCambio(op.id)}
            className={`relative flex min-h-[48px] min-w-[84px] flex-1 shrink-0 flex-col items-center justify-center rounded-xl px-3 py-1.5 text-sm font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B81D38] ${
              seleccionada
                ? "text-white"
                : "text-duo-muted hover:bg-[#FDF2F4] dark:text-[#A28E96] dark:hover:bg-white/5"
            }`}
          >
            {seleccionada && (
              <motion.span
                layoutId={`${id}-pildora`}
                transition={
                  reducir ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }
                }
                className="absolute inset-0 rounded-xl border-2 border-b-4 border-[#5C0A1B] bg-[#B81D38]"
              />
            )}
            <span className="relative z-10 whitespace-nowrap">{op.etiqueta}</span>
            {op.detalle && (
              <span
                className={`relative z-10 text-xs font-bold tabular-nums ${
                  seleccionada
                    ? "text-white/85"
                    : op.completa
                    ? "text-[#16A34A]"
                    : "text-duo-muted dark:text-[#A28E96]"
                }`}
              >
                {op.detalle}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
