"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Icono } from "../Icono";
import { Aparece, BotonL, Encabezado, Segmentos } from "./kit";
import { TIENDA_LAB } from "./datos";
import { useReducirSeguro } from "./reducir";

const TIPOS = [
  { clave: "marcos", texto: "Marcos" },
  { clave: "fondos", texto: "Fondos" },
  { clave: "titulos", texto: "Títulos" },
  { clave: "aguilas", texto: "Águilas" },
] as const;

export function VistaTienda() {
  const reducir = useReducirSeguro();
  const [tipo, setTipo] = useState<(typeof TIPOS)[number]["clave"]>("marcos");
  const [saldo, setSaldo] = useState(340);
  const [comprados, setComprados] = useState<string[]>(["f1"]);
  const [prueba, setPrueba] = useState<string>("m1");

  const lista = TIENDA_LAB.filter((i) => i.tipo === tipo);
  const actual = TIENDA_LAB.find((i) => i.id === prueba) ?? TIENDA_LAB[0];

  const comprar = (id: string, precio: number) => {
    if (comprados.includes(id) || saldo < precio) return;
    setSaldo((s) => s - precio);
    setComprados((c) => [...c, id]);
  };

  return (
    <div>
      <Encabezado
        rotulo="Tienda"
        titulo="Viste a tu águila."
        texto="Pruébate cualquier cosa antes de comprarla. Los diamanticos se ganan practicando."
        acciones={
          <p className="l-panel flex items-center gap-2 px-4 py-2.5 font-semibold" aria-label={`Tienes ${saldo} diamanticos`}>
            <Icono nombre="diamante" tamano={18} grosor={2.2} className="text-(--l-cobalto)" />
            <span className="l-numeros">{saldo}</span>
          </p>
        }
      />

      <Aparece className="mt-10">
        <div className="l-panel grid items-center gap-6 p-6 sm:grid-cols-[13rem_1fr]">
          <div className="relative mx-auto grid size-44 place-items-center">
            <motion.span
              key={actual.id}
              aria-hidden
              className="absolute inset-0 rounded-full"
              style={{ background: actual.color, opacity: 0.35 }}
              initial={reducir ? false : { scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 0.35 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            />
            <motion.span
              key={`${actual.id}-aro`}
              aria-hidden
              className="absolute inset-3 rounded-full"
              style={{ boxShadow: `0 0 0 5px ${actual.color}` }}
              initial={reducir ? false : { scale: 0.9 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            />
            <Aguila tamano={104} animo="feliz" decorativa className="relative" />
          </div>
          <div>
            <p className="l-rotulo">Probador</p>
            <p className="l-display mt-1 text-[2rem]">{actual.nombre}</p>
            <p className="mt-1 text-[0.92rem] text-(--l-suave)">
              {comprados.includes(actual.id) ? "Ya es tuyo. Equípalo desde tu perfil." : `${actual.precio} diamanticos`}
            </p>
            <div className="mt-4">
              <BotonL
                tono={comprados.includes(actual.id) ? "papel" : "sol"}
                disabled={comprados.includes(actual.id) || saldo < actual.precio}
                onClick={() => comprar(actual.id, actual.precio)}
              >
                {comprados.includes(actual.id) ? "En tu colección" : saldo < actual.precio ? "Te faltan diamanticos" : "Comprar"}
              </BotonL>
            </div>
          </div>
        </div>
      </Aparece>

      <div className="mt-10">
        <Segmentos id="tienda" etiqueta="Tipo de artículo" opciones={TIPOS} valor={tipo} alCambiar={setTipo} />
      </div>

      <div className="l-panel mt-4 overflow-hidden">
        <ul>
          {lista.map((i) => (
            <li key={i.id} className="l-fila">
              <button
                type="button"
                onClick={() => setPrueba(i.id)}
                aria-pressed={prueba === i.id}
                className="l-foco flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[rgba(14,16,53,.025)]"
                style={prueba === i.id ? { background: "rgba(14,16,53,.04)" } : undefined}
              >
                <span aria-hidden className="size-9 rounded-full" style={{ background: i.color, boxShadow: "inset 0 0 0 2px rgba(255,255,255,.55)" }} />
                <span className="flex-1 font-semibold">{i.nombre}</span>
                <span className="l-numeros flex items-center gap-1.5 text-[0.9rem] font-semibold text-(--l-suave)">
                  {comprados.includes(i.id) ? (
                    <>
                      <Icono nombre="check" tamano={15} grosor={2.6} className="text-(--l-menta)" /> Tuyo
                    </>
                  ) : (
                    <>
                      <Icono nombre="diamante" tamano={15} grosor={2.2} className="text-(--l-cobalto)" /> {i.precio}
                    </>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
