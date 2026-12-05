"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Aparece, Barra, BotonL, Encabezado, Segmentos } from "./kit";
import { HABILIDADES_LAB } from "./datos";
import { useReducirSeguro } from "./reducir";

const AREAS = [
  { clave: "todas", texto: "Todas" },
  { clave: "Vocabulario", texto: "Vocabulario" },
  { clave: "Gramática", texto: "Gramática" },
  { clave: "Escucha", texto: "Escucha" },
  { clave: "Conversación", texto: "Conversación" },
] as const;

export function VistaPractica() {
  const reducir = useReducirSeguro();
  const [area, setArea] = useState<(typeof AREAS)[number]["clave"]>("todas");
  const lista = HABILIDADES_LAB.filter((h) => area === "todas" || h.area === area);
  const pendientes = HABILIDADES_LAB.reduce((s, h) => s + h.pendientes, 0);

  return (
    <div>
      <Encabezado
        rotulo="Práctica libre"
        titulo="Entrena lo que más te cuesta."
        texto="Rondas de diez ejercicios sobre una habilidad. Aquí no hay vidas: lo que falles vuelve más adelante."
      />

      <Aparece className="mt-8">
        <div className="l-panel flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="l-display text-[1.9rem]">{pendientes} para repasar hoy</p>
            <p className="mt-1 text-[0.92rem] text-(--l-suave)">Mezcla las habilidades que tienes más flojas.</p>
          </div>
          <BotonL tono="sol" tamano="lg">
            Empezar ronda de 10
          </BotonL>
        </div>
      </Aparece>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="l-display text-[1.9rem]">Habilidades</h2>
        <Segmentos id="area" etiqueta="Filtrar por área" opciones={AREAS} valor={area} alCambiar={setArea} />
      </div>

      <div className="l-panel mt-4 overflow-hidden">
        <ul>
          <AnimatePresence initial={false} mode="popLayout">
            {lista.map((h) => (
              <motion.li
                key={h.id}
                layout={!reducir}
                initial={reducir ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducir ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="l-fila group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-4 transition-colors hover:bg-[rgba(14,16,53,.025)] sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto]"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">{h.nombre}</p>
                  <p className="text-[0.82rem] text-(--l-tenue)">
                    {h.area}
                    {h.pendientes > 0 ? ` · ${h.pendientes} por repasar` : " · al día"}
                  </p>
                </div>
                <div className="order-3 col-span-2 flex items-center gap-3 sm:order-none sm:col-span-1">
                  <Barra
                    valor={h.dominio}
                    color={h.dominio >= 70 ? "var(--l-menta)" : h.dominio >= 40 ? "var(--l-sol)" : "var(--l-coral)"}
                    etiqueta={`Dominio de ${h.nombre}`}
                  />
                  <span className="l-numeros w-10 text-right text-[0.85rem] font-semibold text-(--l-suave)">{h.dominio}%</span>
                </div>
                <BotonL tono="papel" tamano="sm">
                  Entrenar
                </BotonL>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </div>
  );
}
