"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Icono } from "../Icono";
import { Aparece, Anillo, BotonL, Encabezado } from "./kit";
import { TAREAS_LAB } from "./datos";
import { useReducirSeguro } from "./reducir";

const ESTADO = {
  pendiente: { texto: "Pendiente", color: "var(--l-coral)" },
  entregada: { texto: "Entregada", color: "var(--l-cobalto)" },
  revisada: { texto: "Revisada", color: "var(--l-menta)" },
} as const;

export function VistaTareas() {
  const reducir = useReducirSeguro();
  const [abierta, setAbierta] = useState<number | null>(1);

  return (
    <div>
      <Encabezado
        rotulo="Salón 7B"
        titulo="Tareas de tu docente."
        texto="Lo que vence primero aparece arriba. Toca una tarea para ver las instrucciones."
      />
      <Aparece className="mt-10">
        <div className="l-panel overflow-hidden">
          <ul>
            {TAREAS_LAB.map((t) => {
              const e = ESTADO[t.estado];
              const abierto = abierta === t.id;
              return (
                <li key={t.id} className="l-fila">
                  <button
                    type="button"
                    aria-expanded={abierto}
                    onClick={() => setAbierta(abierto ? null : t.id)}
                    className="l-foco flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-[rgba(14,16,53,.025)]"
                  >
                    <Anillo valor={t.avance} tamano={40} grosor={5} color={e.color} etiqueta={`Avance ${t.avance}%`}>
                      {t.estado === "pendiente" ? null : <Icono nombre="check" tamano={15} grosor={2.8} />}
                    </Anillo>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{t.titulo}</span>
                      <span className="text-[0.82rem] text-(--l-tenue)">
                        {t.salon} · vence {t.vence.toLowerCase()}
                      </span>
                    </span>
                    <span className="hidden items-center gap-1.5 text-[0.82rem] font-semibold sm:flex" style={{ color: e.color }}>
                      <span className="size-1.5 rounded-full" style={{ background: e.color }} />
                      {e.texto}
                    </span>
                    <motion.span animate={{ rotate: abierto ? 90 : 0 }} transition={{ duration: reducir ? 0 : 0.2 }} className="text-(--l-tenue)">
                      <Icono nombre="mas" tamano={18} grosor={2.2} />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {abierto && (
                      <motion.div
                        initial={reducir ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        animate={reducir ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                        exit={reducir ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-5 pl-[4.5rem]">
                          <p className="max-w-[28rem] text-[0.95rem] text-(--l-suave)">{t.nota}</p>
                          {t.estado === "pendiente" && (
                            <BotonL tono="sol" tamano="sm">
                              {t.avance > 0 ? "Seguir donde ibas" : "Empezar"}
                            </BotonL>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </div>
      </Aparece>
    </div>
  );
}
