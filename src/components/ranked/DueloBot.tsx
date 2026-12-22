"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Boton, EnlaceBoton } from "../Boton";
import { Icono } from "../Icono";
import { decidirRespuestaBot, type BotRanked } from "@/lib/botRanked";
import { useAjustesClaret } from "@/lib/configuracion";
import type { PreguntaRanked } from "@/lib/preguntasRanked";
import { ahoraMs } from "@/lib/ranked";
import { reproducirTic, reproducirAcierto, reproducirDerrota, reproducirEmpate, reproducirError, reproducirVictoria } from "@/lib/sonido";
import { unir } from "@/lib/tema";

export const SEGUNDOS_POR_PREGUNTA = 14;
const LIMITE_MS = SEGUNDOS_POR_PREGUNTA * 1000;

export type Desenlace = "victoria" | "derrota" | "empate";

export interface MarcadorDuelo {
  puntos: number;
  puntosBot: number;
  aciertos: number;
  aciertosBot: number;
  total: number;
}

interface Ronda {
  elegida: string | null;
  jugadorBien: boolean;
  jugadorPuntos: number;
  botBien: boolean;
  botPuntos: number;
  botMs: number;
}

interface PropsDuelo {
  preguntas: PreguntaRanked[];
  bot: BotRanked;
  semilla: number;
  avatarId: string;
  /** RP que gana o pierde el estudiante contra este bot. */
  rpGanar: number;
  rpPerder: number;
  alTerminar: (desenlace: Desenlace, marcador: MarcadorDuelo) => void;
  alSalir: () => void;
  alRendirse: () => void;
}

function puntos(bien: boolean, ms: number) {
  return bien ? 10 + Math.max(0, Math.ceil((LIMITE_MS - ms) / 1000)) : 0;
}

export function DueloBot({ preguntas, bot, semilla, avatarId, rpGanar, rpPerder, alTerminar, alSalir, alRendirse }: PropsDuelo) {
  const reducir = useReducedMotion();
  const [ajustes] = useAjustesClaret();
  const [indice, setIndice] = useState(0);
  const [rondas, setRondas] = useState<Ronda[]>([]);
  const [restanteMs, setRestanteMs] = useState(LIMITE_MS);
  const [botListo, setBotListo] = useState(false);
  const [desenlace, setDesenlace] = useState<Desenlace | null>(null);
  const inicio = useRef(0);
  const bloqueada = useRef(-1);

  const pregunta = preguntas[indice];
  const ronda = rondas[indice];
  const decision = useMemo(
    () => (pregunta ? decidirRespuestaBot(bot, pregunta, semilla + indice) : null),
    [bot, pregunta, semilla, indice]
  );

  const marcador = rondas.reduce(
    (m, r) => ({ yo: m.yo + r.jugadorPuntos, bot: m.bot + r.botPuntos }),
    { yo: 0, bot: 0 }
  );

  function resolver(elegida: string | null, ms: number) {
    if (!pregunta || !decision || rondas[indice] || bloqueada.current===indice) return;
    bloqueada.current=indice;
    const jugadorBien = elegida === pregunta.respuesta;
    const botBien = decision.correcta && decision.tiempoMs <= LIMITE_MS;
    setRondas((r) => [
      ...r,
      {
        elegida,
        jugadorBien,
        jugadorPuntos: puntos(jugadorBien, ms),
        botBien,
        botPuntos: puntos(botBien, decision.tiempoMs),
        botMs: decision.tiempoMs,
      },
    ]);
    if (ajustes.sonido) (jugadorBien ? reproducirAcierto : reproducirError)();
  }

  // Reloj de la pregunta y momento en que "responde" el bot.
  useEffect(() => {
    if (!pregunta || ronda || desenlace) return;
    inicio.current = ahoraMs();
    const reloj = window.setInterval(() => {
      const pasado = ahoraMs() - inicio.current;
      setRestanteMs(Math.max(0, LIMITE_MS - pasado));
    }, 200);
    const botTiempo = decision ? window.setTimeout(() => setBotListo(true), decision.tiempoMs) : undefined;
    return () => {
      window.clearInterval(reloj);
      if (botTiempo) window.clearTimeout(botTiempo);
    };
  }, [pregunta, ronda, decision, desenlace]);

  // Se acabó el tiempo sin respuesta.
  const segundosRestantes = Math.ceil(restanteMs / 1000);
  useEffect(() => {
    if (!ronda && ajustes.sonido && segundosRestantes >= 1 && segundosRestantes <= 3) reproducirTic();
  }, [segundosRestantes, ronda, ajustes.sonido]);

  const agotado = restanteMs <= 0 && !ronda;
  const resolverRef = useRef(resolver);
  useEffect(() => {
    resolverRef.current = resolver;
  });
  useEffect(() => {
    if (agotado) resolverRef.current(null, LIMITE_MS);
  }, [agotado]);

  function elegir(opcion: string) {
    if (ronda) return;
    resolver(opcion, ahoraMs() - inicio.current);
  }

  function siguiente() {
    if (indice + 1 >= preguntas.length) {
      const final = rondas.reduce(
        (m, r) => ({
          yo: m.yo + r.jugadorPuntos,
          bot: m.bot + r.botPuntos,
          aciertos: m.aciertos + (r.jugadorBien ? 1 : 0),
          aciertosBot: m.aciertosBot + (r.botBien ? 1 : 0),
        }),
        { yo: 0, bot: 0, aciertos: 0, aciertosBot: 0 }
      );
      const d: Desenlace = final.yo > final.bot ? "victoria" : final.yo < final.bot ? "derrota" : "empate";
      setDesenlace(d);
      alTerminar(d, {
        puntos: final.yo,
        puntosBot: final.bot,
        aciertos: final.aciertos,
        aciertosBot: final.aciertosBot,
        total: preguntas.length,
      });
      return;
    }
    setIndice((i) => i + 1);
    setRestanteMs(LIMITE_MS);
    setBotListo(false);
  }

  useEffect(() => {
    if (desenlace === "victoria") reproducirVictoria();
    else if (desenlace === "derrota") reproducirDerrota();
    else if (desenlace === "empate") reproducirEmpate();
  }, [desenlace]);

  if (desenlace) {
    const cambio = desenlace === "victoria" ? `+${rpGanar}` : desenlace === "derrota" ? `−${rpPerder}` : "±0";
    return (
      <section className="mx-auto grid grid-cols-1 max-w-5xl gap-10 py-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-center">
        <div>
          <p className="font-display text-lg font-bold text-tinta-suave">Duelo contra {bot.nombre}</p>
          <h1 className="ancho-75 mt-1 text-[clamp(2.72rem,5.4vw,4.75rem)] font-semibold leading-[1.02]">
            {desenlace === "victoria" ? "¡Ganaste!" : desenlace === "derrota" ? "Esta vez ganó el bot." : "Empate."}
          </h1>
          <dl className="mt-8 flex flex-wrap gap-4">
            <div className="rounded-[1.25rem] bg-tarjeta px-6 py-4 shadow-suave">
              <dt className="text-[0.95rem] font-bold text-tinta-suave">Marcador</dt>
              <dd className="numeros font-display text-[2.4rem] font-semibold leading-none">
                {marcador.yo} <span className="text-tinta-tenue">a</span> {marcador.bot}
              </dd>
            </div>
            <div
              className={unir(
                "rounded-[1.25rem] px-6 py-4 shadow-suave",
                desenlace === "victoria" ? "bg-menta" : desenlace === "derrota" ? "bg-coral" : "bg-papel-hondo"
              )}
            >
              <dt className="text-[0.95rem] font-bold">RP</dt>
              <dd className="numeros font-display text-[2.4rem] font-semibold leading-none">{cambio}</dd>
            </div>
          </dl>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-tarjeta p-4 shadow-plana"><p className="text-sm text-tinta-suave">Aciertos</p><strong className="text-2xl">{rondas.filter(r=>r.jugadorBien).length}/{preguntas.length}</strong></div>
            <div className="rounded-2xl bg-tarjeta p-4 shadow-plana"><p className="text-sm text-tinta-suave">Precisión</p><strong className="text-2xl">{Math.round(100*rondas.filter(r=>r.jugadorBien).length/Math.max(1,preguntas.length))}%</strong></div>
          </div>
          <p className="mt-3 text-sm text-tinta-suave">Los aciertos suman puntos y el tiempo restante añade un bono. El resultado del duelo determina los RP.</p>
          {rondas.some(r=>!r.jugadorBien) && <details className="mt-4 rounded-2xl bg-tarjeta p-4 shadow-plana"><summary className="cursor-pointer font-semibold">Revisar mis errores ({rondas.filter(r=>!r.jugadorBien).length})</summary><ul className="mt-3 divide-y divide-linea">{rondas.map((r,i)=>!r.jugadorBien&&<li key={i} className="py-3"><p className="font-semibold">{preguntas[i].enunciado}</p><p className="text-sm">Tu respuesta: {r.elegida??"Sin respuesta"}</p><p className="text-sm font-bold text-menta-hondo">Correcta: {preguntas[i].respuesta}</p><p className="text-sm text-tinta-suave">{preguntas[i].explicacion}</p></li>)}</ul></details>}
          <div className="mt-5 flex flex-wrap gap-3"><EnlaceBoton href="/practica" tono="papel">Practicar sin reloj</EnlaceBoton>
          <Boton tono="tinta" tamano="lg" icono="flecha-izq" onClick={alSalir}>
            Volver a la arena
          </Boton></div>
        </div>
        <Aguila
          personaje={desenlace === "derrota" ? bot.avatarId : avatarId}
          tamano={240}
          animo={desenlace === "empate" ? "tranquila" : "celebra"}
          flotando
          decorativa
          className="mx-auto"
        />
      </section>
    );
  }

  if (!pregunta) return null;
  const fraccion = restanteMs / LIMITE_MS;
  const urgente = restanteMs < 4000 && !ronda;

  return (
    <section className="mx-auto max-w-6xl">
      {/* Marcador: tú contra el bot, con el reloj en medio */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-6">
        <div className="flex items-center gap-3">
          <Aguila
            personaje={avatarId}
            tamano={64}
            animo={ronda ? (ronda.jugadorBien ? "celebra" : "triste") : "atenta"}
            decorativa
          />
          <div>
            <p className="font-display font-bold">Tú</p>
            <p className="numeros font-display text-3xl font-semibold leading-none">{marcador.yo}</p>
          </div>
        </div>
        <div className="relative grid size-20 place-items-center">
          <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="40" cy="40" r="34" fill="none" stroke="var(--color-papel-hondo)" strokeWidth="8" />
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke={urgente ? "var(--color-error)" : "var(--color-tinta)"}
              strokeWidth="8"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${ronda ? 0 : fraccion} 1`}
            />
          </svg>
          <span
            className={unir("numeros font-display text-2xl font-semibold", urgente && "text-error")}
            role="timer"
            aria-label={`${Math.ceil(restanteMs / 1000)} segundos`}
          >
            {ronda ? "·" : Math.ceil(restanteMs / 1000)}
          </span>
        </div>
        <div className="flex items-center justify-end gap-3 text-right">
          <div>
            <p className="font-display font-bold">{bot.nombre}</p>
            <p className="numeros font-display text-3xl font-semibold leading-none">{marcador.bot}</p>
            <p className="h-5 text-[0.85rem] font-bold text-tinta-suave" aria-live="polite">
              {!ronda && botListo ? "Ya respondió" : ""}
            </p>
          </div>
          <Aguila
            personaje={bot.avatarId}
            tamano={64}
            animo={ronda ? (ronda.botBien ? "celebra" : "triste") : botListo ? "feliz" : "atenta"}
            decorativa
          />
        </div>
      </div>

      <ol className="mt-6 flex gap-1.5" aria-label={`Pregunta ${indice + 1} de ${preguntas.length}`}>
        {preguntas.map((p, i) => (
          <li
            key={p.id}
            className={unir(
              "h-2.5 flex-1 rounded-full",
              rondas[i] ? (rondas[i].jugadorBien ? "bg-menta" : "bg-error") : i === indice ? "bg-tinta/30" : "bg-tinta/10"
            )}
          />
        ))}
      </ol>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={pregunta.id}
          initial={reducir ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducir ? { opacity: 0 } : { opacity: 0, y: -24 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12"
        >
          <div>
            <p className="font-display font-bold text-tinta-suave">{pregunta.categoria}</p>
            <h2 lang="en" className="ancho-90 mt-2 text-[clamp(1.44rem,2.4vw,2.32rem)] font-semibold leading-[1.05]">
              {pregunta.enunciado}
            </h2>
          </div>
          <div>
            <div role="radiogroup" aria-label="Opciones" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {pregunta.opciones.map((opcion, i) => {
                const estado = !ronda
                  ? "normal"
                  : opcion === pregunta.respuesta
                    ? "correcta"
                    : opcion === ronda.elegida
                      ? "fallida"
                      : "apagada";
                return (
                  <motion.button
                    key={opcion}
                    type="button"
                    role="radio"
                    aria-checked={ronda?.elegida === opcion}
                    disabled={Boolean(ronda)}
                    onClick={() => elegir(opcion)}
                    whileTap={reducir || ronda ? undefined : { scale: 0.96 }}
                    animate={
                      reducir
                        ? undefined
                        : estado === "fallida"
                          ? { x: [0, -9, 8, -5, 0] }
                          : estado === "correcta"
                            ? { scale: [1, 1.05, 1] }
                            : { x: 0, scale: 1 }
                    }
                    transition={{ duration: 0.34 }}
                    className={unir(
                      "tactil flex min-h-[4.5rem] items-center gap-3 rounded-2xl px-4 py-3 text-left text-[1.1rem] font-bold disabled:cursor-default",
                      estado === "normal" && "bg-tarjeta",
                      estado === "correcta" && "bg-menta [--hondo:var(--color-menta-hondo)]",
                      estado === "fallida" && "bg-error text-white [--hondo:var(--color-error-hondo)]",
                      estado === "apagada" && "bg-tarjeta text-tinta-tenue opacity-60"
                    )}
                  >
                    <span className="numeros grid size-8 shrink-0 place-items-center rounded-lg bg-papel text-[0.95rem]">
                      {i + 1}
                    </span>
                    <span lang="en">{opcion}</span>
                  </motion.button>
                );
              })}
            </div>

            {ronda && (
              <motion.div
                initial={reducir ? { opacity: 0 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 rounded-[1.25rem] bg-tarjeta p-5 shadow-suave"
                role="status"
              >
                <div className="flex flex-wrap gap-2 text-[0.95rem] font-bold">
                  <span className={unir("numeros rounded-full px-3 py-1", ronda.jugadorBien ? "bg-menta" : "bg-error-claro")}>
                    {ronda.elegida === null ? "Se acabó tu tiempo" : ronda.jugadorBien ? `Tú +${ronda.jugadorPuntos}` : "Tú fallaste"}
                  </span>
                  <span className={unir("numeros rounded-full px-3 py-1", ronda.botBien ? "bg-uva-claro" : "bg-papel")}>
                    {ronda.botBien
                      ? `Bot +${ronda.botPuntos} en ${(ronda.botMs / 1000).toFixed(1)} s`
                      : "El bot falló"}
                  </span>
                </div>
                <p className="mt-3 text-tinta-suave">{pregunta.explicacion}</p>
                <Boton tono="tinta" onClick={siguiente} iconoFinal="flecha-der" className="mt-4" autoFocus>
                  {indice + 1 >= preguntas.length ? "Ver resultado" : "Siguiente pregunta"}
                </Boton>
              </motion.div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {!ronda && (
        <button
          type="button"
          onClick={alRendirse}
          className="mt-10 inline-flex items-center gap-2 font-display font-bold text-tinta-suave underline underline-offset-4 hover:text-tinta"
        >
          <Icono nombre="x" tamano={18} />
          Rendirse (cuenta como derrota)
        </button>
      )}
    </section>
  );
}

