"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Boton, EnlaceBoton } from "../Boton";
import { Icono } from "../Icono";
import { VidasLeccion } from "../GraficosProducto";
import { unir } from "@/lib/tema";

const PREGUNTAS = [
  { enunciado: "Estás en la cafetería. ¿Cómo pides agua de forma educada?", opciones: ["Give me water now.", "Can I have some water, please?", "Where water is?"], correcta: 1, pista: "Usa Can I have… please? para pedir algo.", explicacion: "Can I have… please? expresa una petición educada." },
  { enunciado: "¿Cómo preguntas cuánto cuesta un café?", opciones: ["How many is a coffee?", "How much coffee is?", "How much is a coffee?"], correcta: 2, pista: "Para preguntar el precio usa How much is…?", explicacion: "How much is a coffee? significa ¿Cuánto cuesta un café?" },
  { enunciado: "Completa: She ___ tea every morning.", opciones: ["drinks", "drink", "drinking"], correcta: 0, pista: "Con she añade -s al verbo en presente simple.", explicacion: "She drinks tea significa Ella toma té." },
  { enunciado: "Escribe en inglés: «Sí, por favor.»", opciones: ["Yes, I like.", "Yes, please.", "Yes, I am."], correcta: 1, pista: "Yes, please es una respuesta educada a una oferta.", explicacion: "Yes, please significa Sí, por favor." },
] as const;

/** Demostración de cuatro preguntas de nivel A1, jugable sin cuenta, distinta del video. */
export function EjercicioVivo() {
  const reducir = useReducedMotion();
  const [elegida, setElegida] = useState<string | null>(null);
  const [resultado, setResultado] = useState<boolean | null>(null);

  const [indice,setIndice] = useState(0);
  const [aciertos,setAciertos] = useState(0);
  const [vidas,setVidas] = useState(5);
  const [final,setFinal] = useState(false);
  const pregunta=PREGUNTAS[indice];
  const correcta=pregunta.opciones[pregunta.correcta];
  function comprobar() {
    if (!elegida || resultado !== null) return;
    const bien=indice===3?elegida.trim().toLowerCase().replace(/[,.!?]/g,"").replace(/\s+/g," ")==="yes please":elegida===correcta;
    setResultado(bien);
    if(bien)setAciertos(n=>n+1);
    else setVidas(n=>Math.max(0,n-1));
  }

  function reiniciar() {
    setElegida(null);
    setResultado(null);
  }

  function siguiente(){
    if(indice===PREGUNTAS.length-1 || vidas===0){setFinal(true);return;}
    setIndice(n=>n+1);reiniciar();
  }
  function volver(){setIndice(0);setAciertos(0);setVidas(5);setFinal(false);reiniciar();}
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
          <ol className="flex min-w-0 flex-1 gap-0.5 sm:gap-1" aria-label={`Pregunta ${indice+1} de ${PREGUNTAS.length}`}>
            {Array.from({ length: PREGUNTAS.length }, (_, i) => (
              <li
                key={i}
                className={unir(
                  "h-2.5 flex-1 rounded-full transition-colors duration-300",
                  i < indice ? "bg-cobalto" : i === indice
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
          <VidasLeccion vidas={vidas} tamano={17} mostrarNumero={false} />
        </div>

        {final ? <div className="mt-6 grid gap-4">
          <h2 className="font-display text-3xl font-bold">{vidas===0?"¡Buen intento!":"¡Demostración completada!"}</h2>
          <p className="text-tinta-suave">{aciertos} de {PREGUNTAS.length} aciertos. Puedes seguir aprendiendo a tu ritmo.</p>
          <EnlaceBoton href="/login?modo=registro" tono="tinta">Crear cuenta y aprender</EnlaceBoton>
          <Boton tono="papel" onClick={volver}>Volver a practicar</Boton>
        </div> : <>
        <p className="mt-6 font-display font-bold text-tinta-suave">Pregunta {indice+1} de {PREGUNTAS.length} · {indice===3?"Escribe tu respuesta":"Elige la respuesta"}</p>
        <h2 className="ancho-90 mt-1 text-[1.75rem] font-semibold leading-[1.05]">{pregunta.enunciado}</h2>

        {indice===3 ? <div className="mt-5"><label className="block font-semibold text-sm" htmlFor="demo-respuesta">Tu respuesta en inglés</label><input id="demo-respuesta" autoComplete="off" value={elegida??""} disabled={resultado!==null} onChange={e=>setElegida(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")comprobar();}} className="mt-2 block w-full rounded-xl border-2 border-linea bg-papel p-3 text-tinta" placeholder="Escribe aquí"/></div> : <div role="radiogroup" aria-label="Opciones" className="mt-5 grid gap-2.5">
          {pregunta.opciones.map((opcion, i) => {
            const marcada = elegida === opcion;
            const estado =
              resultado === null
                ? marcada
                  ? "elegida"
                  : "normal"
                : opcion === correcta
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
        </div>}

        <div className="mt-5 min-h-[3.5rem]" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            {resultado === null ? (
              <motion.div key="comprobar" exit={{ opacity: 0 }} className="flex justify-end">
                <Boton tono="cobalto" onClick={comprobar} disabled={!elegida?.trim()}>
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
                  {resultado ? "¡Así se dice!" : pregunta.pista}
                </p>
                <p className="mt-0.5 text-[0.98rem] text-tinta-suave">
                  {pregunta.explicacion}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Boton tono={resultado?"tinta":"papel"} tamano="sm" onClick={siguiente}>
                    {indice===PREGUNTAS.length-1||vidas===0?"Ver resultado":"Siguiente pregunta"}
                  </Boton>

                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        </>}
      </motion.div>

      <Aguila tamano={128} animo={animo} decorativa className="absolute -bottom-2 -left-4 sm:-left-10" />
    </div>
  );
}

