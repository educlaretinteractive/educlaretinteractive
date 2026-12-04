"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PanelDesplegable } from "@/components/motion";
import type { ConfiguracionEtapa, EstacionRuta } from "@/lib/rutaDuolingoClaret";
import { Conmutador } from "./Conmutador";

/** Franja oscura de etapa: numeral y título a la izquierda; vista y guía a la derecha. */
export function BandaEtapa({
  vistaEtapas,
  cfg,
  hechas,
  total,
  estacion,
  mostrarGuia,
  alternarGuia,
  alCambiarVista,
}: {
  vistaEtapas: boolean;
  cfg: ConfiguracionEtapa;
  hechas: number;
  total: number;
  estacion?: EstacionRuta;
  mostrarGuia: boolean;
  alternarGuia: () => void;
  alCambiarVista: (etapas: boolean) => void;
}) {
  const reducir = useReducedMotion();
  const clave = vistaEtapas ? "etapas" : `etapa-${cfg.etapaNumero}`;

  return (
    <header className="overflow-hidden rounded-3xl border-2 border-b-[6px] border-[#181214] bg-[#181214] text-white dark:border-white/10 dark:bg-[#12151F]">
      <div className="grid items-end gap-6 p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_auto]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={clave}
            initial={{ opacity: 0, y: reducir ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reducir ? 0 : -8 }}
            transition={{ duration: reducir ? 0 : 0.24 }}
            className="min-w-0"
          >
            {vistaEtapas ? (
              <>
                <p className="text-sm font-bold text-[#F5B82E]">De A1 a C1</p>
                <h2 className="titulo-editorial mt-1 text-3xl leading-tight sm:text-4xl">
                  Las 8 etapas
                </h2>
                <p className="mt-2 max-w-md text-sm font-semibold text-white/70">
                  Abre una etapa o salta a la siguiente con el examen.
                </p>
              </>
            ) : (
              <div className="flex items-end gap-5">
                <span
                  aria-hidden="true"
                  className="titulo-editorial select-none text-7xl leading-[0.85] text-[#F5B82E] sm:text-8xl"
                >
                  {cfg.etapaNumero}
                </span>
                <div className="min-w-0 pb-1">
                  <p className="text-sm font-bold text-white/70">
                    Etapa {cfg.etapaNumero} · {cfg.etiquetaNivel}
                  </p>
                  <h2 className="titulo-editorial mt-1 text-2xl leading-tight sm:text-3xl">
                    {cfg.etapaTitulo}
                  </h2>
                  <p className="mt-1 text-sm font-bold tabular-nums text-white/70">
                    {hechas} de {total} estrellas
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="flex flex-col gap-3 md:items-end">
          <Conmutador
            id="vista-aprender"
            etiqueta="Elegir vista de aprendizaje"
            opciones={[
              { id: "camino", etiqueta: "Camino" },
              { id: "etapas", etiqueta: "8 etapas" },
            ]}
            activa={vistaEtapas ? "etapas" : "camino"}
            onCambio={(v) => alCambiarVista(v === "etapas")}
            className="w-full md:w-64"
          />
          {!vistaEtapas && estacion && (
            <motion.button
              type="button"
              onClick={alternarGuia}
              whileTap={reducir ? undefined : { y: 2 }}
              aria-expanded={mostrarGuia}
              aria-controls="guia-etapa"
              suppressHydrationWarning
              className="min-h-[48px] w-full rounded-2xl border-2 border-b-4 border-[#C98E12] bg-[#F5B82E] px-6 text-sm font-extrabold text-[#3A0611] transition hover:bg-[#F7C24A] active:translate-y-0.5 active:border-b-2 md:w-64"
            >
              {mostrarGuia ? "Cerrar guía" : "Ver guía de la etapa"}
            </motion.button>
          )}
        </div>
      </div>

      <PanelDesplegable visible={mostrarGuia && !vistaEtapas && Boolean(estacion)} id="guia-etapa">
        <ul className="grid gap-x-10 gap-y-4 border-t-2 border-white/15 p-6 sm:grid-cols-2 sm:p-8">
          {estacion?.vocabulario.map((item) => (
            <li key={item.ingles}>
              <p className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-base font-extrabold">{item.ingles}</span>
                <span className="text-sm font-semibold text-white/70">{item.espanol}</span>
              </p>
              <p className="text-sm italic text-white/60">“{item.ejemplo}”</p>
            </li>
          ))}
        </ul>
      </PanelDesplegable>
    </header>
  );
}
