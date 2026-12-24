"use client";

import { motion, useReducedMotionConfig } from "framer-motion";
import { personajePorId, type PersonajeAvatar } from "@/lib/personajes";

export type AnimoAguila = "tranquila" | "feliz" | "celebra" | "triste" | "atenta";

interface PropsAguila {
  personaje?: PersonajeAvatar | string | null;
  tamano?: number;
  animo?: AnimoAguila;
  flotando?: boolean;
  className?: string;
  /** Texto alternativo; por defecto el nombre de la skin. */
  titulo?: string;
  decorativa?: boolean;
}

const TINTA = "#171a45";

/**
 * La mascota: un águila de busto con pañoleta escolar. Los colores y el rasgo
 * (cresta, visor, aureola) salen de la skin equipada.
 */
export function Aguila({
  personaje,
  tamano = 96,
  animo = "tranquila",
  flotando = false,
  className,
  titulo,
  decorativa = false,
}: PropsAguila) {
  const p =
    personaje && typeof personaje === "object" ? personaje : personajePorId(personaje ?? null);
  const reducir = useReducedMotionConfig();
  const alas = animo === "celebra" ? -32 : animo === "triste" ? 9 : 0;
  const ojosFelices = animo === "feliz" || animo === "celebra";
  const transicionAlas = reducir
    ? { duration: 0 }
    : animo === "celebra"
      ? { type: "spring" as const, stiffness: 260, damping: 9 }
      : { type: "spring" as const, stiffness: 180, damping: 18 };

  return (
    <motion.svg
      viewBox="0 0 120 124"
      width={tamano}
      height={(tamano * 124) / 120}
      className={className}
      role={decorativa ? undefined : "img"}
      aria-hidden={decorativa ? true : undefined}
      aria-label={decorativa ? undefined : (titulo ?? p.nombre)}
      animate={flotando && !reducir ? { y: [0, -5, 0] } : { y: 0 }}
      transition={flotando && !reducir ? { duration: 4.6, repeat: Infinity, ease: "easeInOut" } : undefined}
    >
      <ellipse cx="60" cy="119" rx="34" ry="4.5" fill={TINTA} opacity="0.14" />

      {p.rasgo === "aureola" && (
        <ellipse cx="60" cy="11" rx="19" ry="5" fill="none" stroke={p.acento} strokeWidth="3.6" />
      )}

      <motion.path
        d="M33 66C16 72 6 89 8 105c10-3 19-8 27-17z"
        fill={p.ala}
        style={{ transformOrigin: "33px 70px" }}
        animate={{ rotate: alas }}
        transition={transicionAlas}
      />
      <motion.path
        d="M87 66c17 6 27 23 25 39-10-3-19-8-27-17z"
        fill={p.ala}
        style={{ transformOrigin: "87px 70px" }}
        animate={{ rotate: -alas }}
        transition={transicionAlas}
      />

      <path d="M22 115c-2-39 14-63 38-63s40 24 38 63z" fill={p.cuerpo} />
      <path d="M43 85c10-8 24-8 34 0-3 15-9 24-17 27-8-3-14-12-17-27z" fill={p.pluma} opacity="0.95" />
      <path
        d="M50 93l5 4 5-4 5 4 5-4M53 102l3.5 3 3.5-3 3.5 3 3.5-3"
        fill="none"
        stroke={p.cuerpo}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.5"
      />

      {/* Pañoleta del colegio */}
      <path d="M36 66q24 12 48 0l-2 7q-22 11-44 0z" fill={p.acento} />
      <path d="M57 75l-5 11 8-4 8 4-5-11z" fill={p.acento} />

      {/* Cresta */}
      {(p.rasgo === "clasica" || p.rasgo === "aureola" || p.rasgo === "visor") && (
        <path d="M56 19c1-9 8-14 17-12-5 3-7 7-7 13z" fill={p.cuerpo} />
      )}
      {p.rasgo === "cresta-doble" && (
        <>
          <path d="M46 22c-3-9 1-16 9-17-1 5 0 9 3 14z" fill={p.cuerpo} />
          <path d="M65 18c2-9 10-13 18-10-5 3-7 7-8 13z" fill={p.cuerpo} />
        </>
      )}

      <circle cx="60" cy="44" r="28" fill={p.pluma} />
      <path d="M33 50c4 10 13 17 27 17s23-7 27-17c-6 5-16 8-27 8s-21-3-27-8z" fill={p.cuerpo} opacity="0.16" />

      {p.rasgo === "visor" ? (
        <>
          <rect x="34" y="34" width="52" height="15" rx="7.5" fill={TINTA} />
          <rect x="40" y="37.5" width="15" height="3.4" rx="1.7" fill={p.acento} opacity="0.95" />
          <rect x="66" y="37.5" width="8" height="3.4" rx="1.7" fill={p.acento} opacity="0.6" />
        </>
      ) : (
        <>
          {animo === "triste" ? (
            <path
              d="M39 30q9 1 17 6M81 30q-9 1-17 6"
              stroke={p.cuerpo}
              strokeWidth="4.4"
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            <path
              d="M38 33q9-6 18 1M82 33q-9-6-18 1"
              stroke={p.cuerpo}
              strokeWidth="4.4"
              strokeLinecap="round"
              fill="none"
            />
          )}
          {ojosFelices ? (
            <path
              d="M42 45q6-7 12 0M66 45q6-7 12 0"
              stroke={TINTA}
              strokeWidth="3.4"
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            <motion.g
              style={{ transformOrigin: "60px 43px" }}
              animate={reducir ? undefined : { scaleY: [1, 1, 0.12, 1] }}
              transition={
                reducir ? undefined : { duration: 5.2, times: [0, 0.93, 0.96, 1], repeat: Infinity }
              }
            >
              <circle cx="48" cy="43" r="7.5" fill="#ffffff" />
              <circle cx="72" cy="43" r="7.5" fill="#ffffff" />
              <circle
                cx={animo === "atenta" ? 48 : 49}
                cy={animo === "triste" ? 45.5 : 44}
                r={animo === "atenta" ? 4.8 : 4.2}
                fill={TINTA}
              />
              <circle
                cx={animo === "atenta" ? 72 : 71}
                cy={animo === "triste" ? 45.5 : 44}
                r={animo === "atenta" ? 4.8 : 4.2}
                fill={TINTA}
              />
              <circle cx="50.6" cy="42.2" r="1.5" fill="#ffffff" />
              <circle cx="72.6" cy="42.2" r="1.5" fill="#ffffff" />
            </motion.g>
          )}
        </>
      )}

      <path d="M50 53q10-7 20 0 1 10-10 21-2-9-10-13z" fill={p.pico} />
      <path
        d="M60 74c-2-8-5-11-10-13"
        stroke={TINTA}
        strokeOpacity="0.3"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      {animo === "celebra" && (
        <path d="M54 62q6 5 12 0" stroke={TINTA} strokeOpacity="0.5" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      )}
    </motion.svg>
  );
}

