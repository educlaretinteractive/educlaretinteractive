"use client";

import { motion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Aparece, Barra, BotonL, Encabezado } from "./kit";
import { RANKING_LAB } from "./datos";
import { useReducirSeguro } from "./reducir";

export function VistaRanked() {
  const reducir = useReducirSeguro();
  const podio = [RANKING_LAB[1], RANKING_LAB[0], RANKING_LAB[2]];
  const altos = [96, 132, 76];
  const resto = RANKING_LAB.slice(3);

  return (
    <div>
      <Encabezado
        rotulo="Temporada 4 · quedan 9 días"
        titulo="Liga Zafiro."
        texto="Sube de liga ganando RP en duelos. Los duelos con bot cuentan menos."
        acciones={<BotonL tono="sol" tamano="lg">Buscar duelo</BotonL>}
      />

      <Aparece className="mt-10">
        <div className="l-panel p-6">
          <div className="flex items-end justify-center gap-3 sm:gap-6">
            {podio.map((p, i) => (
              <div key={p.nombre} className="flex w-24 flex-col items-center sm:w-32">
                <Aguila tamano={i === 1 ? 64 : 52} decorativa animo={i === 1 ? "celebra" : "feliz"} />
                <p className="mt-1 max-w-full truncate text-[0.85rem] font-semibold">{p.nombre}</p>
                <p className="l-numeros text-[0.78rem] text-(--l-tenue)">{p.rp} RP</p>
                <motion.div
                  className="mt-2 w-full rounded-t-xl"
                  style={{ background: i === 1 ? "var(--l-sol)" : "rgba(14,16,53,.09)", transformOrigin: "bottom" }}
                  initial={reducir ? false : { height: 0 }}
                  whileInView={{ height: altos[i] }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: 0.1 * i, ease: [0.16, 1, 0.3, 1] }}
                >
                  <p className="l-display pt-2 text-center text-[2rem]">{i === 1 ? 1 : i === 0 ? 2 : 3}</p>
                </motion.div>
              </div>
            ))}
          </div>
        </div>
      </Aparece>

      <Aparece className="mt-6">
        <div className="l-panel overflow-hidden">
          <ol>
            {resto.map((r, i) => (
              <li
                key={r.nombre}
                className="l-fila flex items-center gap-4 px-5 py-3.5"
                style={"yo" in r ? { background: "rgba(255,194,26,.14)" } : undefined}
              >
                <span className="l-numeros w-6 text-[0.9rem] font-semibold text-(--l-tenue)">{i + 4}</span>
                <Aguila tamano={28} decorativa />
                <span className="flex-1 font-semibold">{r.nombre}</span>
                <span className="l-numeros text-[0.9rem] font-semibold text-(--l-suave)">{r.rp} RP</span>
              </li>
            ))}
          </ol>
        </div>
      </Aparece>

      <Aparece className="mt-6">
        <div className="l-panel p-5">
          <div className="flex items-baseline justify-between">
            <p className="font-semibold">Camino a Liga Diamante</p>
            <p className="l-numeros text-[0.85rem] text-(--l-tenue)">1.480 / 1.800 RP</p>
          </div>
          <div className="mt-3">
            <Barra valor={82} color="var(--l-cobalto)" alto={8} etiqueta="Progreso a la siguiente liga" />
          </div>
        </div>
      </Aparece>
    </div>
  );
}
