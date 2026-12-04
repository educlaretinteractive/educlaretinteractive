"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Icono } from "../Icono";
import type { EtapaCamino } from "@/lib/camino";
import { tintaEtapa, unir } from "@/lib/tema";

interface PropsRiel {
  camino: readonly EtapaCamino[];
  activa: number;
  unidad: number;
}

function irA(numero: number, suave: boolean) {
  document.getElementById(`etapa-${numero}`)?.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
}

/** Riel vertical de etapas (escritorio): la etapa activa sigue al scroll. */
export function RielEtapas({ camino, activa, unidad }: PropsRiel) {
  const reducir = useReducedMotion();
  const tActiva = tintaEtapa(activa);
  return (
    <nav aria-label="Etapas del camino" className="sticky top-10">
      {/* La unidad vive dentro del riel, con tamaño fijo: no tapa el contenido ni mueve los nodos. */}
      <p
        className="mb-5 flex flex-col items-center rounded-2xl px-1 pb-2 pt-1.5 text-center leading-none"
        style={{ backgroundColor: tActiva.base, color: tActiva.texto, boxShadow: `0 4px 0 ${tActiva.hondo}` }}
      >
        <span className="text-[0.68rem] font-bold">Unidad</span>
        <motion.span
          key={`${activa}-${unidad}`}
          initial={reducir ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 30 }}
          className="numeros mt-1 font-display text-[1.35rem] font-extrabold"
        >
          {unidad}
        </motion.span>
      </p>
      <ol className="relative flex flex-col items-center gap-3">
        <span aria-hidden className="absolute inset-y-4 left-1/2 w-1 -translate-x-1/2 rounded-full bg-papel-hondo" />
        {camino.map((etapa) => {
          const t = tintaEtapa(etapa.numero);
          const esActiva = etapa.numero === activa;
          const completa = etapa.completadas >= etapa.total;
          return (
            <li key={etapa.numero} className="relative">
              <button
                type="button"
                onClick={() => irA(etapa.numero, !reducir)}
                aria-current={esActiva ? "step" : undefined}
                aria-label={`Etapa ${etapa.numero}: ${etapa.titulo}${etapa.accesible ? "" : ", cerrada"}`}
                className={unir(
                  "relative grid size-11 place-items-center rounded-full font-display text-lg font-extrabold transition-transform duration-200",
                  esActiva ? "scale-125 shadow-suave" : "hover:scale-110",
                  !etapa.accesible && !esActiva && "opacity-60"
                )}
                style={{
                  backgroundColor: esActiva || completa ? t.base : etapa.accesible ? "#ffffff" : "var(--color-papel-hondo)",
                  color: esActiva || completa ? t.texto : "var(--color-tinta)",
                  boxShadow: esActiva ? `0 4px 0 ${t.hondo}` : undefined,
                }}
              >
                {completa && !esActiva ? <Icono nombre="check" tamano={20} grosor={3} /> : etapa.numero}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Indicador fijo de etapa en móvil, con las ocho tintas como puntos. */
export function IndicadorMovil({ camino, activa, unidad }: PropsRiel) {
  const etapa = camino.find((e) => e.numero === activa) ?? camino[0];
  const t = tintaEtapa(etapa.numero);
  return (
    <div className="sticky top-0 z-30 -mx-4 px-4 pb-2 pt-3 sm:-mx-8 sm:px-8 lg:hidden">
      <div
        className="flex items-center gap-3 rounded-2xl px-3 py-2 shadow-suave transition-colors duration-500"
        style={{ backgroundColor: t.base, color: t.texto }}
      >
        <span className="numeros grid size-9 shrink-0 place-items-center rounded-xl bg-black/10 font-display text-xl font-extrabold">
          {etapa.numero}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[1.05rem] font-bold leading-tight">{etapa.titulo}</p>
          <p className="numeros text-[0.8rem] font-bold opacity-80">
            Unidad {unidad} de {etapa.unidades.length}
          </p>
        </div>
        <ol className="flex shrink-0 gap-1" aria-hidden>
          {camino.map((e) => (
            <li
              key={e.numero}
              className={unir("size-2 rounded-full", e.numero === activa ? "scale-150 bg-current" : "bg-current/35")}
            />
          ))}
        </ol>
      </div>
    </div>
  );
}
