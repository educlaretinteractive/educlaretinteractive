"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { META_COMUNICATIVA, tituloCorto } from "@/lib/camino";
import { CONFIGURACION_ETAPAS } from "@/lib/rutaDuolingoClaret";
import { estiloEtapa, unir } from "@/lib/tema";

const FILAS = CONFIGURACION_ETAPAS.length;
const ALTO = FILAS * 100;

// Zigzag vertical que une el centro aproximado de cada losa (izquierda, derecha...).
const RUTA = Array.from({ length: FILAS }, (_, i) => {
  const x = i % 2 === 0 ? 32 : 68;
  const y = i * 100 + 50;
  if (i === 0) return `M ${x} ${y}`;
  const xPrev = i % 2 === 0 ? 68 : 32;
  return `C ${xPrev} ${y - 50}, ${x} ${y - 50}, ${x} ${y}`;
}).join(" ");

const GIROS = [-1.6, 1.4, -0.8, 1.8, -1.2, 0.9, -1.8, 1.2];

/** Las ocho etapas, unidas por una ruta que se dibuja al hacer scroll. */
export function CaminoPortada() {
  const ref = useRef<HTMLOListElement>(null);
  const reducir = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 65%"] });
  const trazo = useTransform(scrollYProgress, [0, 1], [reducir ? 1 : 0.02, 1]);

  return (
    <div className="relative">
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
        viewBox={`0 0 100 ${ALTO}`}
        preserveAspectRatio="none"
      >
        <path
          d={RUTA}
          fill="none"
          stroke="var(--color-tinta)"
          strokeOpacity={0.14}
          strokeWidth={4}
          strokeDasharray="2 12"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <motion.path
          d={RUTA}
          fill="none"
          stroke="var(--color-tinta)"
          strokeWidth={5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          style={{ pathLength: trazo }}
        />
      </svg>

      <ol ref={ref} className="relative grid gap-6 sm:gap-y-2">
        {CONFIGURACION_ETAPAS.map((config, i) => {
          const n = config.etapaNumero;
          const etiqueta = config.etiquetaNivel.split("·")[1]?.trim() ?? config.etiquetaNivel;
          return (
            <li
              key={n}
              style={estiloEtapa(n)}
              className={unir("flex sm:min-h-[15rem] sm:items-center", i % 2 === 0 ? "sm:justify-start" : "sm:justify-end")}
            >
              <article
                style={{ rotate: `${GIROS[i]}deg` }}
                className="grano relative w-full max-w-[30rem] overflow-hidden rounded-[2rem] bg-(--e) p-6 text-(--e-texto) shadow-alta sm:w-[74%] sm:p-7"
              >
                <span
                  aria-hidden
                  className="numeros ancho-60 absolute -right-2 -top-7 font-display text-[9.5rem] font-extrabold leading-none text-(--e-hondo) mix-blend-multiply"
                >
                  {n}
                </span>
                <p className="relative z-[2] flex flex-wrap items-center gap-2 text-[0.92rem] font-bold">
                  <span className="numeros rounded-full bg-white/85 px-2.5 py-0.5 text-tinta">{config.nivelIngles}</span>
                  <span className="opacity-85">{etiqueta}</span>
                </p>
                <h3 className="ancho-85 relative z-[2] mt-3 max-w-[16ch] text-[1.9rem] font-extrabold leading-[0.98]">
                  {tituloCorto(config)}
                </h3>
                <p className="relative z-[2] mt-2 max-w-[30ch] opacity-90">{config.situacionPrincipal}</p>
                <p lang="en" className="relative z-[2] mt-4 font-display text-[1.08rem] font-bold">
                  “{META_COMUNICATIVA[n]}”
                </p>
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
