"use client";

import { motion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Aparece, Barra, BotonL, EnlaceL, Rotulo } from "./kit";
import { useReducirSeguro } from "./reducir";

const SEMANA = [
  { d: "L", xp: 40 },
  { d: "M", xp: 55 },
  { d: "X", xp: 20 },
  { d: "J", xp: 70 },
  { d: "V", xp: 35 },
  { d: "S", xp: 0 },
  { d: "D", xp: 0 },
];

export function VistaPerfil() {
  const reducir = useReducirSeguro();
  return (
    <div>
      <Aparece>
        <div className="flex flex-wrap items-center gap-6">
          <div className="relative grid size-32 shrink-0 place-items-center">
            <span aria-hidden className="absolute inset-0 rounded-full" style={{ background: "#ffe3b3" }} />
            <span aria-hidden className="absolute inset-2 rounded-full" style={{ boxShadow: "0 0 0 4px var(--l-sol)" }} />
            <Aguila tamano={84} animo="feliz" flotando decorativa className="relative" />
          </div>
          <div>
            <Rotulo>Nivel 9 · Madrugador</Rotulo>
            <h1 className="l-display mt-2 text-[clamp(2.6rem,6vw,3.8rem)]">Claude Prueba</h1>
            <p className="mt-2 text-(--l-suave)">Salón 7B · Liga Zafiro</p>
          </div>
        </div>
      </Aparece>

      <Aparece className="mt-10">
        <dl className="l-panel grid grid-cols-2 divide-x divide-y divide-(--l-linea) overflow-hidden sm:grid-cols-4 sm:divide-y-0">
          {[
            ["Racha", "12 días"],
            ["XP total", "1.480"],
            ["Secciones", "13 de 50"],
            ["Estrellas", "28"],
          ].map(([t, v]) => (
            <div key={t} className="px-5 py-4">
              <dt className="text-[0.8rem] text-(--l-tenue)">{t}</dt>
              <dd className="l-display mt-1 text-[1.9rem]">{v}</dd>
            </div>
          ))}
        </dl>
      </Aparece>

      <Aparece className="mt-6">
        <div className="l-panel p-5">
          <div className="flex items-baseline justify-between">
            <p className="font-semibold">Esta semana</p>
            <p className="l-numeros text-[0.85rem] text-(--l-tenue)">220 XP</p>
          </div>
          <div className="mt-4 flex h-28 items-end gap-3" role="img" aria-label="XP por día de la semana">
            {SEMANA.map((s, i) => (
              <div key={s.d} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex w-full flex-1 items-end">
                  <motion.div
                    className="w-full rounded-md"
                    style={{ background: s.xp ? "var(--l-sol)" : "var(--l-linea)", minHeight: 4 }}
                    initial={reducir ? false : { height: 4 }}
                    whileInView={{ height: `${Math.max(4, (s.xp / 70) * 100)}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
                <span className="text-[0.75rem] font-semibold text-(--l-tenue)">{s.d}</span>
              </div>
            ))}
          </div>
        </div>
      </Aparece>

      <Aparece className="mt-6">
        <div className="l-panel overflow-hidden">
          <div className="l-fila flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Nivel 10</p>
              <div className="mt-2">
                <Barra valor={62} etiqueta="Progreso al nivel 10" />
              </div>
            </div>
            <span className="l-numeros text-[0.85rem] text-(--l-tenue)">62 de 100 XP</span>
          </div>
          <div className="l-fila flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <p className="font-semibold">Lo que llevas puesto</p>
              <p className="text-[0.85rem] text-(--l-tenue)">Marco aurora · Fondo amanecer · Título Madrugador</p>
            </div>
            <EnlaceL href="/lab/tienda" tono="papel" tamano="sm">
              Cambiar
            </EnlaceL>
          </div>
          <div className="l-fila flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <p className="font-semibold">¿Algo no funciona?</p>
              <p className="text-[0.85rem] text-(--l-tenue)">Cuéntanos y lo revisamos.</p>
            </div>
            <EnlaceL href="/lab/soporte" tono="papel" tamano="sm">
              Ir a soporte
            </EnlaceL>
          </div>
        </div>
      </Aparece>
      <div className="mt-6">
        <BotonL tono="papel">Cerrar sesión (demostración)</BotonL>
      </div>
    </div>
  );
}
