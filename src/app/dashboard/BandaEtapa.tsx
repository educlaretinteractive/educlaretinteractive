"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PanelDesplegable } from "@/components/motion";
import type { ConfiguracionEtapa, EstacionRuta } from "@/lib/rutaDuolingoClaret";
import { Conmutador } from "./Conmutador";

/** Losa dorada: numeral gigante a la izquierda, controles de vista y guía a la derecha. */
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
    <header className="overflow-hidden rounded-3xl border-2 border-b-[6px] border-[#C98E12] bg-[#F5B82E] text-[#3A0611] [background-image:linear-gradient(115deg,#FFD25E_0%,#F5B82E_55%,#EFA81A_100%)]">
      <div className="grid items-end gap-6 p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_16rem]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={clave}
            initial={{ opacity: 0, y: reducir ? 0 : 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reducir ? 0 : -8 }}
            transition={{ duration: reducir ? 0 : 0.24 }}
            className="min-w-0"
          >
            {vistaEtapas ? (
              <>
                <p className="text-sm font-extrabold text-[#5C0A1B]">De A1 a C1</p>
                <h2 className="titulo-editorial mt-1 text-4xl leading-none sm:text-5xl">Las 8 etapas</h2>
                <p className="mt-3 max-w-md text-base font-bold text-[#5C3B00]">
                  Abre una etapa o salta a la siguiente con el examen.
                </p>
              </>
            ) : (
              <div className="flex items-end gap-5">
                <span
                  aria-hidden="true"
                  className="titulo-editorial select-none text-8xl leading-[0.8] text-[#5C0A1B] sm:text-9xl"
                >
                  {cfg.etapaNumero}
                </span>
                <div className="min-w-0 pb-1">
                  <p className="text-sm font-extrabold text-[#5C0A1B]">
                    Etapa {cfg.etapaNumero} · {cfg.etiquetaNivel}
                  </p>
                  <h2 className="titulo-editorial mt-1 text-3xl leading-tight sm:text-4xl">
                    {cfg.etapaTitulo}
                  </h2>
                  <p className="mt-1 text-sm font-extrabold tabular-nums text-[#5C3B00]">
                    {hechas} de {total} estrellas
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="flex flex-col gap-3">
          <Conmutador
            id="vista-aprender"
            etiqueta="Elegir vista de aprendizaje"
            opciones={[
              { id: "camino", etiqueta: "Camino" },
              { id: "etapas", etiqueta: "8 etapas" },
            ]}
            activa={vistaEtapas ? "etapas" : "camino"}
            onCambio={(v) => alCambiarVista(v === "etapas")}
          />
          {!vistaEtapas && estacion && (
            <motion.button
              type="button"
              onClick={alternarGuia}
              whileTap={reducir ? undefined : { y: 3 }}
              aria-expanded={mostrarGuia}
              aria-controls="guia-etapa"
              suppressHydrationWarning
              className="min-h-[48px] rounded-2xl border-2 border-b-4 border-black bg-[#181214] px-5 text-sm font-extrabold text-white transition hover:bg-[#2A2024] active:translate-y-0.5 active:border-b-2"
            >
              {mostrarGuia ? "Cerrar guía" : "Ver guía de la etapa"}
            </motion.button>
          )}
        </div>
      </div>

      <PanelDesplegable visible={mostrarGuia && !vistaEtapas && Boolean(estacion)} id="guia-etapa">
        <ul className="grid gap-x-10 gap-y-4 border-t-2 border-[#C98E12] bg-[#FFF3CF] dark:bg-[#2B2210] p-6 text-[#181214] dark:text-[#F4EEF0] sm:grid-cols-2 sm:p-8">
          {estacion?.vocabulario.map((item) => (
            <li key={item.ingles}>
              <p className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-base font-extrabold">{item.ingles}</span>
                <span className="text-sm font-semibold text-[#5A4A50] dark:text-[#CDBFC4]">{item.espanol}</span>
              </p>
              <p className="text-sm italic text-[#6B5A55] dark:text-[#B8A8AE]">“{item.ejemplo}”</p>
            </li>
          ))}
        </ul>
      </PanelDesplegable>
    </header>
  );
}
