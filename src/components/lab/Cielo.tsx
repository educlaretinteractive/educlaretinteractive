"use client";

import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useReducirSeguro } from "./reducir";

/**
 * El día del camino. Un fondo fijo cambia de amanecer a noche según el avance
 * del scroll, y capas de nubes y estrellas se desplazan a distinta velocidad
 * (parallax) dentro del documento. Con movimiento reducido solo cambia el color.
 */

const NUBES = [
  { top: "5%", izq: "-4%", ancho: 220, v: 0.1, op: 0.55 },
  { top: "14%", der: "-6%", ancho: 300, v: 0.2, op: 0.7 },
  { top: "28%", izq: "-10%", ancho: 340, v: 0.14, op: 0.5 },
  { top: "41%", der: "-3%", ancho: 200, v: 0.26, op: 0.75 },
  { top: "55%", izq: "-5%", ancho: 260, v: 0.18, op: 0.6 },
  { top: "68%", der: "-9%", ancho: 320, v: 0.12, op: 0.5 },
] as const;

const ESTRELLAS = [
  [8, 76], [19, 84], [31, 79], [44, 91], [58, 77], [67, 88], [79, 82], [90, 93], [14, 95], [52, 96], [86, 74], [36, 72],
] as const;

function Nube({ y, ancho, op, estilo }: { y: MotionValue<number>; ancho: number; op: number; estilo: React.CSSProperties }) {
  return (
    <motion.svg
      aria-hidden
      viewBox="0 0 200 80"
      width={ancho}
      className="absolute"
      style={{ ...estilo, y, opacity: op }}
    >
      <path
        d="M40 70a28 28 0 0 1 4-55 36 36 0 0 1 68-8 30 30 0 0 1 46 22 24 24 0 0 1-6 41z"
        fill="#fff"
      />
    </motion.svg>
  );
}

function NubeParallax({ n, reducir }: { n: (typeof NUBES)[number]; reducir: boolean | null }) {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, (v) => (reducir ? 0 : v * n.v));
  const estilo: React.CSSProperties = { top: n.top, ...("izq" in n ? { left: n.izq } : { right: n.der }) };
  return <Nube y={y} ancho={n.ancho} op={n.op} estilo={estilo} />;
}

export function Cielo() {
  const reducir = useReducirSeguro();
  const { scrollYProgress } = useScroll();
  const fondo = useTransform(
    scrollYProgress,
    [0, 0.18, 0.38, 0.6, 0.8, 1],
    ["#fff2d6", "#eef6e4", "#e1efff", "#ece9ff", "#ffe6dc", "#d6dbff"]
  );
  const luzEstrellas = useTransform(scrollYProgress, [0.68, 0.95], [0, 1]);

  return (
    <>
      <motion.div aria-hidden className="fixed inset-0 -z-10" style={{ backgroundColor: fondo }} />
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {NUBES.map((n, i) => (
          <NubeParallax key={i} n={n} reducir={reducir} />
        ))}
        <motion.div className="absolute inset-0" style={{ opacity: luzEstrellas }}>
          {ESTRELLAS.map(([x, y], i) => (
            <span
              key={i}
              className="absolute rounded-full bg-white"
              style={{ left: `${x}%`, top: `${y}%`, width: 2 + (i % 3), height: 2 + (i % 3), opacity: 0.85 }}
            />
          ))}
        </motion.div>
      </div>
    </>
  );
}
