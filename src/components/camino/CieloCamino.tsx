"use client";

import { motion, useReducedMotionConfig, useScroll, useTransform } from "framer-motion";
import { tintaEtapa } from "@/lib/tema";

/**
 * Fondo vivo del camino: un resplandor del color de la etapa que cambia con
 * suavidad al cruzar de zona, nubes que suben más despacio que la página
 * (parallax), destellos que flotan y, hacia las últimas etapas, más estrellas.
 * Es solo ambiente: no recibe clics y con movimiento reducido queda quieto.
 */

const NUBES = 16;

function Nube({ i, reducir }: { i: number; reducir: boolean | null }) {
  const { scrollY } = useScroll();
  const velocidad = 0.08 + (i % 5) * 0.045;
  const y = useTransform(scrollY, (v) => (reducir ? 0 : v * velocidad));
  const izquierda = i % 2 === 0;
  const ancho = 150 + ((i * 53) % 150);
  return (
    <motion.svg
      aria-hidden
      viewBox="0 0 200 80"
      width={ancho}
      className="absolute"
      style={{
        top: `${((i + 0.5) / NUBES) * 100}%`,
        [izquierda ? "left" : "right"]: `${-4 - ((i * 7) % 9)}%`,
        y,
        opacity: 0.4 + ((i * 17) % 35) / 100,
      }}
    >
      <path d="M40 70a28 28 0 0 1 4-55 36 36 0 0 1 68-8 30 30 0 0 1 46 22 24 24 0 0 1-6 41z" fill="#fff" />
    </motion.svg>
  );
}

function Destello({ i, reducir }: { i: number; reducir: boolean | null }) {
  const x = (i * 37 + 11) % 92;
  const tam = 8 + (i % 3) * 4;
  return (
    <motion.svg
      aria-hidden
      viewBox="0 0 24 24"
      width={tam}
      height={tam}
      className="absolute"
      style={{ left: `${x}%`, top: `${((i + 0.3) / 18) * 100}%`, opacity: 0.8 }}
      animate={reducir ? undefined : { y: [0, -9, 0], opacity: [0.35, 0.95, 0.35], rotate: [0, 20, 0] }}
      transition={{ duration: 4 + (i % 4), repeat: Infinity, ease: "easeInOut", delay: (i % 6) * 0.5 }}
    >
      <path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" fill={i % 2 ? "var(--color-sol)" : "#fff"} />
    </motion.svg>
  );
}

export function CieloCamino({ etapa }: { etapa: number }) {
  const reducir = useReducedMotionConfig();
  const tinta = tintaEtapa(etapa);
  const { scrollYProgress } = useScroll();
  const lunas = useTransform(scrollYProgress, [0.55, 0.9], [0, 1]);

  return (
    <>
      {/* Resplandor de la zona: cambia de color al cruzar de etapa. */}
      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10"
        initial={false}
        animate={{ backgroundColor: tinta.base }}
        transition={{ duration: reducir ? 0 : 1.4, ease: "easeOut" }}
        style={{
          opacity: 0.09,
          maskImage: "radial-gradient(60rem 36rem at 88% -6%, #000 0%, transparent 70%)",
          WebkitMaskImage: "radial-gradient(60rem 36rem at 88% -6%, #000 0%, transparent 70%)",
        }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10"
        initial={false}
        animate={{ backgroundColor: tinta.hondo }}
        transition={{ duration: reducir ? 0 : 1.4, ease: "easeOut" }}
        style={{
          opacity: 0.04,
          maskImage: "radial-gradient(48rem 30rem at 0% 108%, #000 0%, transparent 70%)",
          WebkitMaskImage: "radial-gradient(48rem 30rem at 0% 108%, #000 0%, transparent 70%)",
        }}
      />

      <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {Array.from({ length: NUBES }, (_, i) => (
          <Nube key={i} i={i} reducir={reducir} />
        ))}
        {Array.from({ length: 18 }, (_, i) => (
          <Destello key={i} i={i} reducir={reducir} />
        ))}
        <motion.div className="absolute inset-x-0 bottom-0 h-[35%]" style={{ opacity: lunas }}>
          {Array.from({ length: 36 }, (_, i) => (
            <span
              key={i}
              className="absolute rounded-full"
              style={{
                left: `${(i * 29 + 7) % 97}%`,
                top: `${(i * 43 + 5) % 96}%`,
                width: 4 + (i % 3) * 2,
                height: 4 + (i % 3) * 2,
                background: i % 3 === 0 ? "var(--color-sol)" : i % 3 === 1 ? "#fff" : "#5b5fd6",
                boxShadow:
                  i % 3 === 2 ? "0 0 10px 2px rgba(91,95,214,.35)" : "0 0 10px 3px rgba(255,255,255,.95)",
                opacity: 0.9,
              }}
            />
          ))}
        </motion.div>
      </div>
    </>
  );
}
