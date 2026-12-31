"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Boton } from "../Boton";
import { Icono } from "../Icono";
import { useAjustesClaret } from "@/lib/configuracion";
import { crearReconocimiento, leerEnVozAlta, type ReconocimientoVoz } from "@/lib/leccion";
import { corregir, type Correccion, type ItemPractica } from "@/lib/practicaHabilidades";
import { reproducirAcierto, reproducirError, reproducirRacha } from "@/lib/sonido";
import { unir } from "@/lib/tema";

export interface ResultadoPractica {
  item: ItemPractica;
  correcta: boolean;
  respuesta: string;
}

interface PropsMotor {
  items: ItemPractica[];
  alResponder: (item: ItemPractica, correcta: boolean, respuesta?: string) => void;
  tareaVerificada?: boolean;
  alTerminar: (resultados: ResultadoPractica[]) => void;
  alSalir: () => void;
}

const ELOGIOS = ["¡Bien!", "¡Exacto!", "¡Así se dice!", "¡Perfecto!", "¡Eso es!"];

/** Ronda de práctica libre: sin vidas ni XP, con corrección inmediata. */
export function MotorPractica({ items, alResponder, alTerminar, alSalir, tareaVerificada = false }: PropsMotor) {
  const reducir = useReducedMotion();
  const [ajustes] = useAjustesClaret();
  const [indice, setIndice] = useState(0);
  const [respuesta, setRespuesta] = useState("");
  const [fichas, setFichas] = useState<number[]>([]);
  const [correccion, setCorreccion] = useState<Correccion | null>(null);
  const [resultados, setResultados] = useState<ResultadoPractica[]>([]);
  const [marcas, setMarcas] = useState<Record<number, "bien" | "mal" | "salto">>({});
  const corregida = useRef(-1);
  const avanzada = useRef(-1);
  const vozGeneracion = useRef(0);
  const [escuchando, setEscuchando] = useState(false);
  const [sinMicro, setSinMicro] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const reconocimiento = useRef<ReconocimientoVoz | null>(null);
  const campo = useRef<HTMLInputElement>(null);

  const item = items[indice];
  const ultimo = indice === items.length - 1;

  // Los ejercicios con audio suenan solos al aparecer (menos los de hablar).
  useEffect(() => {
    if (!item?.audio || item.modo === "hablar" || !ajustes.audio) return;
    const t = window.setTimeout(() => leerEnVozAlta(item.audio ?? ""), 350);
    return () => window.clearTimeout(t);
  }, [item, ajustes.audio]);

  function cancelarVoz() {
    vozGeneracion.current++;
    const anterior = reconocimiento.current;
    reconocimiento.current = null;
    try { anterior?.stop(); } catch {}
  }
  useEffect(() => () => cancelarVoz(), []);


  function escuchar(lento: boolean) {
    if (!item?.audio) return;
    if (!leerEnVozAlta(item.audio, lento)) {
      setAviso("Este navegador no puede leer en voz alta. Puedes saltar este ejercicio.");
    }
  }

  const seguidas = useRef(0);

  function comprobar(valor: string) {
    if (!item || correccion || !valor.trim() || corregida.current === indice || avanzada.current >= indice) return;
    corregida.current = indice;
    cancelarVoz();
    setEscuchando(false);
    const c = corregir(item, valor);
    setRespuesta(valor);
    setCorreccion(c);
    setMarcas(m => ({...m, [indice]: c.correcta ? "bien" : "mal"}));
    setResultados((r) => [...r, { item, correcta: c.correcta, respuesta: valor }]);
    seguidas.current = c.correcta ? seguidas.current + 1 : 0;
    if (ajustes.sonido) {
      if (c.correcta) (seguidas.current >= 3 ? () => reproducirRacha(seguidas.current - 3) : reproducirAcierto)();
      else reproducirError();
    }
    alResponder(item, c.correcta, valor);
  }

  function autoevaluar(bien: boolean) {
    if (!item || correccion || corregida.current === indice || avanzada.current >= indice) return;
    corregida.current = indice;
    cancelarVoz();
    setEscuchando(false);
    setMarcas(m => ({...m, [indice]: bien ? "bien" : "mal"}));
    const c = { correcta: bien, casi: false };
    setCorreccion(c);
    setResultados((r) => [...r, { item, correcta: bien, respuesta: bien ? item.respuesta : "" }]);
    if (ajustes.sonido) {
      if (bien) reproducirAcierto();
      else reproducirError();
    }
    // Self-assessment is local only; it is not evidence of a submitted answer.
    alResponder(item, bien);
  }

  /** Avanza; saltar sin responder no cuenta como error ni se guarda. */
  function siguiente() {
    if (avanzada.current >= indice) return;
    avanzada.current = indice;
    cancelarVoz();
    if (!correccion) {
      setMarcas(m => ({...m, [indice]: "salto"}));
      seguidas.current = 0;
    }
    if (ultimo) {
      alTerminar(resultados);
      return;
    }
    setIndice((i) => i + 1);
    setRespuesta("");
    setFichas([]);
    setCorreccion(null);
    setAviso(null);
    setSinMicro(false);
    setEscuchando(false);
  }

  function hablar() {
    if (escuchando) {
      reconocimiento.current?.stop();
      return;
    }
    const generacion = ++vozGeneracion.current;
    const vigente = () => vozGeneracion.current === generacion && avanzada.current < indice;
    const r = crearReconocimiento(
      (texto) => { if (vigente()) comprobar(texto); },
      () => {
        if (!vigente()) return;
        setSinMicro(true);
        setAviso(tareaVerificada ? "No pudimos usar el micrófono. Escribe tu respuesta como alternativa." : "No pudimos usar el micrófono. Autoevalúate sin registrar el resultado.");
      },
      () => { if (vigente()) setEscuchando(false); }
    );
    if (!r) {
      setSinMicro(true);
      setAviso(tareaVerificada ? "Este navegador no reconoce voz. Escribe tu respuesta como alternativa." : "Este navegador no reconoce voz. Autoevalúate sin registrar el resultado.");
      return;
    }
    reconocimiento.current = r;
    setAviso(null);
    setEscuchando(true);
    try {
      r.start();
    } catch {
      setEscuchando(false);
      setSinMicro(true);
    }
  }

  // Teclado: 1-4 para elegir, Enter para comprobar o seguir.
  const teclado = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    teclado.current = (e: KeyboardEvent) => {
      if (!item || e.repeat) return;
      if (e.key === "Enter") {
        if ((e.target as HTMLElement | null)?.closest("button, a")) return;
        if (correccion) {
          e.preventDefault();
          siguiente();
        } else if (item.modo === "ordenar" && fichas.length > 0) {
          e.preventDefault();
          comprobar(fichas.map((f) => item.fichas?.[f] ?? "").join(" "));
        }
        return;
      }
      if (item.modo === "elegir" && !correccion && /^[1-4]$/.test(e.key)) {
        const opcion = item.opciones?.[Number(e.key) - 1];
        if (opcion) comprobar(opcion);
      }
    };
  });
  useEffect(() => {
    const manejar = (e: KeyboardEvent) => teclado.current(e);
    window.addEventListener("keydown", manejar);
    return () => window.removeEventListener("keydown", manejar);
  }, []);

  if (!item) return null;

  const resuelto = correccion !== null;
  const usaAudio = Boolean(item.audio) && item.modo !== "hablar";
  const soloAudio = usaAudio && !item.enunciado;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => { cancelarVoz(); alSalir(); }}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-tarjeta shadow-plana"
          aria-label="Salir de la ronda"
        >
          <Icono nombre="x" tamano={20} />
        </button>
        <ol className="flex flex-1 gap-1.5" aria-label={`Ejercicio ${indice + 1} de ${items.length}`}>
          {items.map((it, i) => {
            const marca = marcas[i];
            return (
              <li
                key={`${it.id}-${i}`}
                aria-label={`Ejercicio ${i+1}: ${marca === "bien" ? "correcto" : marca === "mal" ? "incorrecto" : marca === "salto" ? "omitido" : i === indice ? "actual" : "pendiente"}`}
                className={unir(
                  "h-2.5 flex-1 rounded-full transition-colors",
                  marca === "bien" ? "bg-menta" : marca === "mal" ? "bg-error" : marca === "salto" ? "bg-tinta/20" : i === indice ? "bg-(--h)" : "bg-papel-hondo"
                )}
              />
            );
          })}
        </ol>
        <span className="numeros font-display font-bold">
          {indice + 1}/{items.length}
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.section
          key={item.id}
          initial={reducir ? false : { opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reducir ? { opacity: 0 } : { opacity: 0, x: -28 }}
          transition={{ duration: 0.22 }}
          aria-labelledby="consigna-practica"
          className="mt-8"
        >
          <p id="consigna-practica" className="font-display text-lg font-bold text-tinta-suave">
            {item.consigna}
          </p>

          {item.lectura && (
            <article className="mt-4 rounded-[1.25rem] bg-tarjeta p-5 shadow-plana sm:p-6">
              <h3 className="font-display text-xl font-semibold">{item.lectura.titulo}</h3>
              <p lang="en" className="mt-2 text-[1.08rem] leading-relaxed">
                {item.lectura.texto}
              </p>
            </article>
          )}

          {item.enunciado && (
            <p
              className={unir(
                "ancho-85 mt-4 break-words font-display font-semibold leading-tight",
                item.lectura ? "text-[1.5rem]" : "text-[clamp(1.8rem,4.6vw,2.7rem)]"
              )}
            >
              {item.enunciado}
            </p>
          )}
          {item.pista && item.modo !== "hablar" && <p className="mt-2 text-tinta-suave">{item.pista}</p>}
          {item.pista && item.modo === "hablar" && item.enunciado !== item.pista && (
            <p className="mt-2 text-tinta-suave">{item.pista}</p>
          )}

          {usaAudio && (
            <div className={unir("flex flex-wrap items-center gap-3", soloAudio ? "mt-6" : "mt-4")}>
              <button
                type="button"
                onClick={() => escuchar(false)}
                className={unir(
                  "tactil grid place-items-center rounded-full bg-(--h) text-(--h-texto) [--hondo:var(--h-hondo)]",
                  soloAudio ? "size-24" : "size-16"
                )}
                aria-label="Escuchar"
              >
                <Icono nombre="volumen" tamano={soloAudio ? 40 : 28} />
              </button>
              <Boton tono="papel" tamano="sm" onClick={() => escuchar(true)}>
                Más despacio
              </Boton>
            </div>
          )}

          <div className="mt-7">
            {item.modo === "elegir" && (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {item.opciones?.map((opcion, i) => {
                  const esCorrecta = opcion === item.respuesta;
                  const elegida = opcion === respuesta;
                  return (
                    <li key={opcion}>
                      <button
                        type="button"
                        disabled={resuelto}
                        onClick={() => comprobar(opcion)}
                        className={unir(
                          "tactil flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left font-bold [--alto:4px]",
                          !resuelto && "bg-tarjeta",
                          resuelto && esCorrecta && "bg-menta-claro [--hondo:var(--color-menta)]",
                          resuelto && elegida && !esCorrecta && "bg-error-claro [--hondo:var(--color-error)]",
                          resuelto && !esCorrecta && !elegida && "bg-tarjeta opacity-55"
                        )}
                      >
                        <span className="numeros grid size-8 shrink-0 place-items-center rounded-lg bg-papel-hondo text-[0.9rem]">
                          {i + 1}
                        </span>
                        <span className="min-w-0 flex-1">{opcion}</span>
                        {resuelto && esCorrecta && <Icono nombre="check" tamano={20} />}
                        {resuelto && elegida && !esCorrecta && <Icono nombre="x" tamano={20} />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {item.modo === "escribir" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  comprobar(campo.current?.value ?? "");
                }}
                className="flex flex-col gap-3 sm:flex-row"
              >
                <label htmlFor="respuesta-practica" className="sr-only">
                  Tu respuesta en inglés
                </label>
                <input
                  ref={campo}
                  id="respuesta-practica"
                  lang="en"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  readOnly={resuelto}
                  autoFocus
                  placeholder="Escribe en inglés"
                  className={unir(
                    "min-w-0 flex-1 rounded-2xl border-2 bg-tarjeta px-4 py-3.5 text-[1.15rem] font-bold outline-none focus:border-(--h)",
                    resuelto ? (correccion?.correcta ? "border-menta" : "border-error") : "border-papel-hondo"
                  )}
                />
                {!resuelto && (
                  <Boton type="submit" tono="tinta" tamano="lg">
                    Comprobar
                  </Boton>
                )}
              </form>
            )}

            {item.modo === "ordenar" && (
              <div>
                <div
                  className={unir(
                    "flex min-h-16 flex-wrap gap-2 rounded-2xl border-2 border-dashed p-3",
                    resuelto ? (correccion?.correcta ? "border-menta bg-menta-claro" : "border-error bg-error-claro") : "border-papel-hondo"
                  )}
                  aria-label="Tu frase"
                >
                  {fichas.length === 0 && <span className="self-center px-2 text-tinta-tenue">Toca las palabras en orden</span>}
                  {fichas.map((f, posicion) => (
                    <button
                      key={`${f}-${posicion}`}
                      type="button"
                      disabled={resuelto}
                      onClick={() => setFichas((lista) => lista.filter((_, p) => p !== posicion))}
                      className="rounded-xl bg-tinta px-3 py-2 font-bold text-white"
                    >
                      {item.fichas?.[f]}
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {item.fichas?.map((palabra, f) =>
                    fichas.includes(f) ? (
                      <span key={f} aria-hidden className="rounded-xl bg-papel-hondo px-3 py-2 font-bold text-transparent">
                        {palabra}
                      </span>
                    ) : (
                      <button
                        key={f}
                        type="button"
                        disabled={resuelto}
                        onClick={() => setFichas((lista) => [...lista, f])}
                        className="tactil rounded-xl bg-tarjeta px-3 py-2 font-bold [--alto:3px]"
                      >
                        {palabra}
                      </button>
                    )
                  )}
                </div>
                {!resuelto && (
                  <Boton
                    tono="tinta"
                    tamano="lg"
                    className="mt-5"
                    disabled={fichas.length === 0}
                    onClick={() => comprobar(fichas.map((f) => item.fichas?.[f] ?? "").join(" "))}
                  >
                    Comprobar
                  </Boton>
                )}
              </div>
            )}

            {item.modo === "hablar" && (
              <div className="flex flex-col items-start gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  {!sinMicro && (
                    <button
                      type="button"
                      onClick={hablar}
                      disabled={resuelto}
                      className={unir(
                        "tactil flex items-center gap-3 rounded-full px-6 py-4 font-display text-lg font-bold [--hondo:var(--h-hondo)]",
                        escuchando ? "bg-tinta text-white" : "bg-(--h) text-(--h-texto)"
                      )}
                    >
                      <span className="relative grid place-items-center">
                        {escuchando && <span className="absolute size-9 animate-latido rounded-full bg-white/50" />}
                        <Icono nombre="microfono" tamano={26} />
                      </span>
                      {escuchando ? "Te escucho… toca para parar" : "Toca y habla"}
                    </button>
                  )}
                  <Boton tono="papel" tamano="sm" icono="volumen" onClick={() => leerEnVozAlta(item.audio ?? item.respuesta)}>
                    Escuchar modelo
                  </Boton>
                </div>
                {respuesta && (!sinMicro || resuelto) && (
                  <p className="rounded-2xl bg-tarjeta px-4 py-3 shadow-plana">
                    <span className="text-tinta-suave">Te entendimos: </span>
                    <span lang="en" className="font-bold">
                      {respuesta}
                    </span>
                  </p>
                )}
                {sinMicro && !resuelto && tareaVerificada && (
                  <div className="w-full space-y-3">
                    <label htmlFor="respuesta-alternativa" className="block text-sm font-semibold">Alternativa escrita</label>
                    <input id="respuesta-alternativa" className="w-full rounded-xl border border-linea bg-tarjeta px-4 py-3" value={respuesta} onChange={e=>setRespuesta(e.target.value)} maxLength={2000} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();comprobar(respuesta);}}}/>
                    <Boton tono="tinta" disabled={!respuesta.trim()} onClick={()=>comprobar(respuesta)}>Comprobar</Boton>
                  </div>
                )}
                {sinMicro && !resuelto && !tareaVerificada && (
                  <div className="flex flex-wrap gap-3">
                    <Boton tono="menta" icono="check" onClick={() => autoevaluar(true)}>
                      Me salió bien
                    </Boton>
                    <Boton tono="papel" onClick={() => autoevaluar(false)}>
                      Todavía no
                    </Boton>
                  </div>
                )}
              </div>
            )}
          </div>

          {aviso && !resuelto && (
            <p role="status" className="mt-4 rounded-2xl bg-sol-claro px-4 py-3 font-bold">
              {aviso}
            </p>
          )}

          {!resuelto && (
            <button
              type="button"
              onClick={() => siguiente()}
              className="mt-6 inline-flex items-center gap-1.5 font-bold text-tinta-suave underline-offset-4 hover:underline"
            >
              <Icono nombre="saltar" tamano={17} />
              Saltar este ejercicio
            </button>
          )}
        </motion.section>
      </AnimatePresence>

      <AnimatePresence>
        {correccion && (
          <motion.div
            role="status"
            initial={reducir ? { opacity: 0 } : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={unir(
              "mt-8 flex flex-col gap-4 rounded-[1.25rem] p-5 sm:flex-row sm:items-center sm:p-6",
              correccion.correcta ? "bg-menta-claro" : "bg-error-claro"
            )}
          >
            <span
              className={unir(
                "grid size-12 shrink-0 place-items-center rounded-full text-white",
                correccion.correcta ? "bg-menta-hondo" : "bg-error"
              )}
            >
              <Icono nombre={correccion.correcta ? "check" : "x"} tamano={26} />
            </span>
            <div className="min-w-0 flex-1">
              <p className={unir("font-display text-xl font-semibold", correccion.correcta ? "text-menta-hondo" : "text-error-hondo")}>
                {correccion.correcta
                  ? correccion.casi
                    ? "¡Bien! Revisa un detalle"
                    : ELOGIOS[indice % ELOGIOS.length]
                  : "Respuesta correcta:"}
              </p>
              {(!correccion.correcta || correccion.casi) && (
                <p lang="en" className="mt-0.5 font-bold">
                  {item.respuesta}
                </p>
              )}
              <p className="mt-1 text-[0.98rem] text-tinta-suave">{item.explicacion}</p>
            </div>
            <Boton tono={correccion.correcta ? "menta" : "tinta"} tamano="lg" iconoFinal="flecha-der" onClick={() => siguiente()} autoFocus>
              {ultimo ? "Ver resultado" : "Siguiente"}
            </Boton>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
