"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Boton, EnlaceBoton } from "../Boton";
import { Icono } from "../Icono";
import { unir } from "@/lib/tema";

const ENUNCIADO = "Estás en la cafetería. ¿Cómo pides agua de forma educada?";
const OPCIONES = ["Give me water now.", "Can I have some water, please?", "Where water is?"] as const;
const CORRECTA = OPCIONES[1];

/** Demostración de una pregunta de nivel A1, jugable sin cuenta, distinta del video. */
export function EjercicioVivo() {
  const reducir = useReducedMotion();
  const [elegida, setElegida] = useState<string | null>(null);
  const [resultado, setResultado] = useState<boolean | null>(null);

  function comprobar() {
    if (!elegida || resultado !== null) return;
    setResultado(elegida === CORRECTA);
  }

  function reiniciar() {
    setElegida(null);
    setResultado(null);
  }

  const animo = resultado === true ? "celebra" : resultado === false ? "triste" : "atenta";

  return (
    <div className="relative mx-auto w-full max-w-[33rem] pb-16 pl-6 pt-10 lg:mr-0">
      <div
        aria-hidden
        className="grano absolute right-0 bottom-24 left-0 top-0 -rotate-[5deg] rounded-3xl bg-sol shadow-alta"
      >
        <span className="numeros ancho-60 absolute -top-4 right-7 font-display text-[10rem] font-semibold leading-none text-sol-hondo mix-blend-multiply">
          1
        </span>
      </div>

      <motion.div
        initial={reducir ? false : { y: 24, rotate: 4, opacity: 0 }}
        animate={{ y: 0, rotate: 1.5, opacity: 1 }}
        transition={{ type: "spring", stiffness: 160, damping: 20, delay: 0.25 }}
        className="relative rounded-3xl bg-tarjeta p-6 shadow-alta sm:p-8"
      >
        <div className="flex items-center gap-3">
          <ol className="flex flex-1 gap-1" aria-label="Pregunta 1 de 16">
            {Array.from({ length: 16 }, (_, i) => (
              <li
                key={i}
                className={unir(
                  "h-2.5 flex-1 rounded-full transition-colors duration-300",
                  i === 0
                    ? resultado === true
                      ? "bg-menta"
                      : resultado === false
                        ? "bg-error"
                        : "bg-tinta/25"
                    : "bg-tinta/10"
                )}
              />
            ))}
          </ol>
          <span className="numeros flex items-center gap-1 font-display font-semibold text-error" aria-label="5 vidas">
            <Icono nombre="corazon" tamano={20} relleno grosor={1.8} />5
          </span>
        </div>

        <p className="mt-6 font-display font-bold text-tinta-suave">Elige la respuesta</p>
        <h2 className="ancho-90 mt-1 text-[1.75rem] font-semibold leading-[1.05]">{ENUNCIADO}</h2>

        <div role="radiogroup" aria-label="Opciones" className="mt-5 grid gap-2.5">
          {OPCIONES.map((opcion, i) => {
            const marcada = elegida === opcion;
            const estado =
              resultado === null
                ? marcada
                  ? "elegida"
                  : "normal"
                : opcion === CORRECTA
                  ? "correcta"
                  : marcada
                    ? "fallida"
                    : "apagada";
            return (
              <motion.div
                key={opcion}
                animate={
                  reducir
                    ? undefined
                    : estado === "fallida"
                      ? { x: [0, -9, 8, -5, 3, 0] }
                      : estado === "correcta"
                        ? { scale: [1, 1.05, 1] }
                        : estado === "elegida"
                          ? { scale: [1, 0.97, 1.02, 1] }
                          : { x: 0, scale: 1 }
                }
                transition={{ duration: 0.36 }}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={marcada}
                  disabled={resultado !== null}
                  onClick={() => setElegida(opcion)}
                  className={unir(
                    "tactil flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-[1.08rem] font-bold disabled:cursor-default [--alto:4px]",
                    estado === "normal" && "bg-papel text-tinta",
                    estado === "elegida" &&
                      "bg-cobalto-claro text-tinta ring-[3px] ring-inset ring-cobalto [--hondo:var(--color-cobalto)]",
                    estado === "correcta" && "bg-menta text-tinta [--hondo:var(--color-menta-hondo)]",
                    estado === "fallida" && "bg-error text-white [--hondo:var(--color-error-hondo)]",
                    estado === "apagada" && "bg-papel text-tinta-tenue opacity-60"
                  )}
                >
                  <span className="numeros grid size-7 shrink-0 place-items-center rounded-lg bg-white/60 text-[0.9rem]">
                    {i + 1}
                  </span>
                  <span lang="en" className="flex-1">
                    {opcion}
                  </span>
                  {estado === "correcta" && <Icono nombre="check" tamano={22} grosor={3} />}
                </button>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-5 min-h-[3.5rem]" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            {resultado === null ? (
              <motion.div key="comprobar" exit={{ opacity: 0 }} className="flex justify-end">
                <Boton tono="cobalto" onClick={comprobar} disabled={!elegida}>
                  Comprobar
                </Boton>
              </motion.div>
            ) : (
              <motion.div
                key="resultado"
                initial={reducir ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className={unir("rounded-2xl px-4 py-3", resultado ? "bg-menta-claro" : "bg-error-claro")}
              >
                <p className="font-display text-lg font-semibold">
                  {resultado ? "¡Así se dice!" : "Casi. Usa can I have… please? para hacer una petición."}
                </p>
                <p className="mt-0.5 text-[0.98rem] text-tinta-suave">
                  Can I have… please? significa «¿Me puedes dar…, por favor?» y suena educado.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {resultado ? (
                    <EnlaceBoton href="/login?modo=registro" tono="tinta" tamano="sm">
                      Sigue con la sección
                    </EnlaceBoton>
                  ) : (
                    <Boton tono="error" tamano="sm" icono="recargar" onClick={reiniciar}>
                      Probar otra vez
                    </Boton>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <Aguila tamano={128} animo={animo} decorativa className="absolute -bottom-2 -left-4 sm:-left-10" />
    </div>
  );
}
