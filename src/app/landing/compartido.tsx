"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

export const RESORTE = { type: "spring", stiffness: 380, damping: 28 } as const;

/** Icono de trazo (24x24). Distinto del `Icono` de relleno de components/ui. */
export function Trazo({ children, className = "h-5 w-5" }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

export const IC = {
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  play: <path d="M8 5v14l11-7-11-7Z" />,
  lock: <path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" />,
  unlock: <path d="M7 11V8a5 5 0 0 1 9.5-2M5 11h14v9H5z" />,
  flame: <path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9Z" />,
  star: <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3Z" />,
  bolt: <path d="M13 3L5 14h6l-1 7 8-11h-6l1-7Z" />,
  sound: <path d="M4 10v4h4l5 4V6l-5 4H4ZM16.5 9a4 4 0 0 1 0 6M19 7a7 7 0 0 1 0 10" />,
  pin: <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
  users: <path d="M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM21 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8" />,
  clock: <path d="M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" />,
  book: <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5ZM4 19a2 2 0 0 1 2-2h13" />,
};

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl border-b-4 px-6 py-3 text-base font-extrabold transition-[transform,background-color] duration-100 active:translate-y-[2px] active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181214] disabled:opacity-50";
export const BTN_ORO = `${BASE} border-[#C98E12] bg-[#F5B82E] text-[#181214] hover:bg-[#FFC63F]`;
export const BTN_CLARET = `${BASE} border-[#7A1026] bg-[#B81D38] text-white hover:bg-[#C8243F]`;
export const BTN_CREMA = `${BASE} border-2 border-b-4 border-[#E3D8CC] bg-white text-[#7A1026] hover:bg-[#FAF7F2]`;

/** Sacude su contenido cuando `intento` cambia y `activo` es verdadero. */
export function Sacudir({ intento, activo, children, className = "" }: { intento: number; activo: boolean; children: ReactNode; className?: string }) {
  const reducir = useReducedMotion();
  return (
    <motion.div key={intento} className={className} animate={activo && !reducir ? { x: [0, -9, 9, -6, 6, 0] } : undefined} transition={{ duration: 0.34 }}>
      {children}
    </motion.div>
  );
}

export type EstadoOpcion = "idle" | "ok" | "mal" | "off";

export function Opcion({ texto, estado, onClick, className = "" }: { texto: string; estado: EstadoOpcion; onClick: () => void; className?: string }) {
  const estilos: Record<EstadoOpcion, string> = {
    idle: "border-[#E3D8CC] bg-white text-[#181214] hover:border-[#B81D38] hover:bg-[#FFF8F0]",
    ok: "border-[#16A34A] bg-[#E3F6E9] text-[#0B5A27]",
    mal: "border-[#B81D38] bg-[#FDE6EA] text-[#7A1026]",
    off: "border-[#EFE6DC] bg-[#FAF7F2] text-[#8A7A74]",
  };
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={estado === "off" || estado === "ok"}
      whileTap={{ y: 2 }}
      transition={RESORTE}
      className={`flex w-full items-center justify-between gap-3 rounded-xl border-2 border-b-4 px-4 py-3 text-left text-base font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181214] ${estilos[estado]} ${className}`}
    >
      <span>{texto}</span>
      {estado === "ok" && <Trazo className="h-5 w-5 shrink-0 text-[#16A34A]">{IC.check}</Trazo>}
      {estado === "mal" && <Trazo className="h-5 w-5 shrink-0">{IC.x}</Trazo>}
    </motion.button>
  );
}

/** Explicación que se despliega con altura fluida. */
export function Explicacion({ visible, ok, children }: { visible: boolean; ok: boolean; children: ReactNode }) {
  return (
    <motion.div
      initial={false}
      animate={{ height: visible ? "auto" : 0, opacity: visible ? 1 : 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 30 }}
      className="overflow-hidden"
      aria-live="polite"
    >
      <p className={`mt-3 rounded-xl px-4 py-3 text-sm font-semibold leading-relaxed ${ok ? "bg-[#E3F6E9] text-[#0B5A27]" : "bg-[#FDE6EA] text-[#7A1026]"}`}>{children}</p>
    </motion.div>
  );
}
