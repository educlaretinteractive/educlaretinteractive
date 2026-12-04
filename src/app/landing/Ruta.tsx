"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { BTN_CLARET, IC, Trazo } from "./compartido";

type Nodo = { t: string; estado: "hecho" | "activo" | "bloqueado" | "examen" };
const NODOS: Nodo[] = [
  { t: "Saludos", estado: "hecho" },
  { t: "Verb to be", estado: "hecho" },
  { t: "Presente simple", estado: "activo" },
  { t: "Pasado simple", estado: "bloqueado" },
  { t: "Examen de salto", estado: "examen" },
];
const DESPLAZ = ["sm:ml-0", "sm:ml-24", "sm:ml-8", "sm:ml-28", "sm:ml-12"];

const RANKING_BASE = [
  { n: "Valentina", p: 940 },
  { n: "Tú", p: 820, yo: true },
  { n: "Samuel", p: 760 },
  { n: "Isabella", p: 610 },
];

export type FilaRanking = { puesto: number; nombre: string; xp: number; es_yo: boolean };

export function Ruta({ destino, ranking }: { destino: string; ranking: FilaRanking[] | null }) {
  const reducir = useReducedMotion();
  // Datos reales solo si hay al menos dos compañeros; si no, tabla de ejemplo.
  const real = !!ranking && ranking.length >= 2;
  const RANKING = real ? ranking.map((f) => ({ n: f.es_yo ? "Tú" : f.nombre, p: f.xp, yo: f.es_yo })) : RANKING_BASE;
  const max = Math.max(1, ...RANKING.map((r) => r.p));
  return (
    <section id="ruta" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 lg:py-24" aria-labelledby="t-ruta">
      <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
        <div>
          <h2 id="t-ruta" className="titulo-editorial text-4xl font-bold leading-tight text-[#5C0A1B] sm:text-5xl">Una ruta, un paso a la vez</h2>
          <p className="mt-3 max-w-md text-lg font-semibold text-[#3A2E2C]">Completa cada etapa para abrir la siguiente. ¿Ya sabes lo que viene? Salta con el examen.</p>
          <ol className="relative mt-8">
            <span aria-hidden className="absolute bottom-6 left-8 top-6 w-1.5 -translate-x-1/2 rounded-full bg-[#E3D8CC] sm:hidden" />
            {NODOS.map((n, i) => (
              <li key={n.t} className={`relative flex items-center gap-4 py-3 ${DESPLAZ[i]}`}>
                <div className="relative">
                  {n.estado === "activo" && <span aria-hidden className="landing-pulso absolute inset-0 rounded-full bg-[#F5B82E]" />}
                  <span
                    className={`relative grid h-16 w-16 place-items-center rounded-full border-b-4 ${
                      n.estado === "hecho" ? "border-[#0B5A27] bg-[#16A34A] text-white"
                      : n.estado === "activo" ? "border-[#C98E12] bg-[#F5B82E] text-[#181214]"
                      : n.estado === "examen" ? "border-[#4A0818] bg-[#7A1026] text-[#FFF1D0]"
                      : "border-[#CFC3B8] bg-[#E9E0D6] text-[#8A7A74]"
                    }`}
                  >
                    <Trazo className="h-7 w-7">{n.estado === "hecho" ? IC.check : n.estado === "activo" ? IC.play : n.estado === "examen" ? IC.bolt : IC.lock}</Trazo>
                  </span>
                  {n.estado === "activo" && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#181214] px-2 py-0.5 text-xs font-extrabold text-white">EMPEZAR</span>
                  )}
                </div>
                <div>
                  <p className="text-lg font-extrabold text-[#181214]">{n.t}</p>
                  <p className="text-sm font-semibold text-[#6B5A55]">
                    {n.estado === "hecho" ? "Completada" : n.estado === "activo" ? "Tu siguiente etapa" : n.estado === "examen" ? "Salta varias etapas de una vez" : "Se abre al terminar la anterior"}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="self-start rounded-3xl border-2 border-[#181214] bg-white p-5 sm:p-7">
          <h3 className="titulo-editorial text-2xl font-bold text-[#5C0A1B] sm:text-3xl">Ranked: compite con tu salón</h3>
          <p className="mt-1 text-sm font-semibold text-[#6B5A55]">{real ? "Los 10 primeros de tu salón, con puntos reales." : "Ejemplo de tabla. Inicia sesión y verás a tu salón."}</p>
          <ul className="mt-5 space-y-3">
            {RANKING.map((r, i) => (
              <li key={`${i}-${r.n}`} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${r.yo ? "border-2 border-[#F5B82E] bg-[#FFF1D0]" : ""}`}>
                <span className="w-5 text-center text-base font-extrabold text-[#5C0A1B]">{i + 1}</span>
                <span className="w-24 shrink-0 truncate text-base font-extrabold text-[#181214]">{r.n}</span>
                <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-[#EFE6DC]">
                  <motion.div
                    className={`h-full rounded-full ${r.yo ? "bg-[#F5B82E]" : "bg-[#B81D38]"}`}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${(r.p / max) * 100}%` }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={reducir ? { duration: 0 } : { type: "spring", stiffness: 70, damping: 18, delay: i * 0.08 }}
                  />
                </div>
                <span className="w-10 text-right text-sm font-extrabold tabular-nums text-[#3A2E2C]">{r.p}</span>
              </li>
            ))}
          </ul>
          <Link href={destino} className={`${BTN_CLARET} mt-6 w-full sm:w-auto`}>Jugar una ronda</Link>
        </div>
      </div>
    </section>
  );
}
