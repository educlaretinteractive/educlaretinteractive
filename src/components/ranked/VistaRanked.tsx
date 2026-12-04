"use client";

import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Boton } from "../Boton";
import { Cifra } from "../Cifra";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { DueloBot, SEGUNDOS_POR_PREGUNTA, type Desenlace } from "./DueloBot";
import { crearBotRanked, type BotRanked } from "@/lib/botRanked";
import { nuevaSemilla } from "@/lib/leccion";
import { obtenerPreguntasRanked, type PreguntaRanked } from "@/lib/preguntasRanked";
import { useAvatarId, useEstadoRankedSincronizado } from "@/lib/progreso";
import { RP_VICTORIA, estiloRango, progresoRango, rpDerrota } from "@/lib/rangos";
import {
  MAX_PARTIDAS_BOT_POR_VENTANA,
  VENTANA_BOT_MS,
  ahoraMs,
  normalizarVentanaBot,
  useReglasRanked,
  useRelojInicial,
} from "@/lib/ranked";
import {
  obtenerRanking,
  type AlcanceRanking,
  type FilaRanking,
  type PeriodoRanking,
} from "@/lib/resumen";
import { unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

const PREGUNTAS_POR_DUELO = 8;

interface Duelo {
  preguntas: PreguntaRanked[];
  bot: BotRanked;
  semilla: number;
  rpInicial: number;
}

export function VistaRanked() {
  use(browser("El ranking y los duelos usan la sesión del navegador."));
  const { perfil, cargando } = usePerfil("estudiante");
  const [estado, cambiarEstado] = useEstadoRankedSincronizado();
  const [reglas, guardarReglas] = useReglasRanked();
  const [avatarId] = useAvatarId();
  const reloj = useRelojInicial();
  const reducir = useReducedMotion();
  const [duelo, setDuelo] = useState<Duelo | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  if (cargando || !perfil) return <PantallaCarga texto="Abriendo el ranking" />;

  const { rango, siguiente, faltan, avance } = progresoRango(estado.rp);
  const restantes = Math.max(
    0,
    MAX_PARTIDAS_BOT_POR_VENTANA - normalizarVentanaBot(reglas, reloj).botPartidasEnVentana
  );
  const botVista = crearBotRanked(rango, estado.rp);

  function empezar() {
    const ahora = ahoraMs();
    const r = normalizarVentanaBot(reglas, ahora);
    if (r.botPartidasEnVentana >= MAX_PARTIDAS_BOT_POR_VENTANA) {
      const minutos = Math.max(1, Math.ceil((r.botVentanaInicioMs + VENTANA_BOT_MS - ahora) / 60000));
      setAviso(`Ya jugaste ${MAX_PARTIDAS_BOT_POR_VENTANA} duelos seguidos. Descansa y vuelve en ${minutos} min.`);
      return;
    }
    setAviso(null);
    guardarReglas({ ...r, botPartidasEnVentana: r.botPartidasEnVentana + 1 });
    const semilla = nuevaSemilla();
    setDuelo({
      preguntas: obtenerPreguntasRanked(rango, PREGUNTAS_POR_DUELO, semilla),
      bot: crearBotRanked(rango, estado.rp),
      semilla,
      rpInicial: estado.rp,
    });
    window.scrollTo({ top: 0 });
  }

  function aplicar(desenlace: Desenlace) {
    if (desenlace === "victoria") {
      cambiarEstado({ ...estado, rp: estado.rp + RP_VICTORIA, victorias: estado.victorias + 1 });
    } else if (desenlace === "derrota") {
      cambiarEstado({ ...estado, rp: estado.rp - rpDerrota(estado.rp), derrotas: estado.derrotas + 1 });
    }
  }

  if (duelo) {
    return (
      <div style={estiloRango(rango)} className="min-h-dvh bg-(--e-claro) px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
        <DueloBot
          preguntas={duelo.preguntas}
          bot={duelo.bot}
          semilla={duelo.semilla}
          avatarId={avatarId}
          rp={duelo.rpInicial}
          alTerminar={aplicar}
          alSalir={() => setDuelo(null)}
          alRendirse={() => {
            aplicar("derrota");
            setDuelo(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[88rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14">
        <div style={estiloRango(rango)}>
          <section
            aria-labelledby="titulo-rango"
            className="grano relative overflow-hidden rounded-[2.4rem] bg-(--e) p-7 text-(--e-texto) shadow-alta sm:p-10"
          >
            <p className="relative z-[2] font-display text-lg font-bold opacity-85">
              Tu rango{estado.prestigio > 1 ? `, prestigio ${estado.prestigio}` : ""}
            </p>
            <h1
              id="titulo-rango"
              className="ancho-70 relative z-[2] mt-1 text-[clamp(3.8rem,10vw,7.4rem)] font-extrabold leading-[0.84]"
            >
              {rango}
            </h1>
            <div className="relative z-[2] mt-8 flex flex-wrap items-end gap-x-10 gap-y-6">
              <div className="relative grid size-36 place-items-center">
                <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden>
                  <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth="12" />
                  <motion.circle
                    cx="60"
                    cy="60"
                    r="50"
                    fill="none"
                    stroke="var(--e-hondo)"
                    strokeWidth="12"
                    strokeLinecap="round"
                    pathLength={1}
                    initial={reducir ? false : { pathLength: 0 }}
                    animate={{ pathLength: avance }}
                    transition={{ duration: 1.1, ease: [0.2, 0.8, 0.3, 1] }}
                  />
                </svg>
                <span className="text-center">
                  <Cifra valor={estado.rp} desde={0} className="block font-display text-[2.4rem] font-extrabold leading-none" />
                  <span className="text-[0.9rem] font-bold opacity-80">RP</span>
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-x-8 gap-y-2">
                <div>
                  <dt className="text-[0.92rem] font-bold opacity-80">Victorias</dt>
                  <dd className="numeros font-display text-2xl font-extrabold">{estado.victorias}</dd>
                </div>
                <div>
                  <dt className="text-[0.92rem] font-bold opacity-80">Derrotas</dt>
                  <dd className="numeros font-display text-2xl font-extrabold">{estado.derrotas}</dd>
                </div>
                <div className="col-span-2">
                  <dd className="numeros font-bold">
                    {siguiente ? `Faltan ${faltan} RP para ${siguiente}` : "Llegaste al rango más alto."}
                  </dd>
                </div>
              </dl>
            </div>
            <Aguila
              personaje={avatarId}
              tamano={150}
              animo="feliz"
              decorativa
              className="absolute -bottom-4 -right-4 z-[1] hidden opacity-95 sm:block"
            />
          </section>

          <section
            aria-labelledby="titulo-duelo"
            className="relative z-[2] -mt-6 ml-3 rounded-[2rem] bg-tarjeta p-6 shadow-alta sm:ml-10 sm:rotate-[1deg] sm:p-8"
          >
            <div className="flex items-start gap-4">
              <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-(--e-claro)">
                <Aguila personaje={botVista.avatarId} tamano={56} animo="atenta" decorativa />
              </span>
              <div>
                <h2 id="titulo-duelo" className="text-[1.7rem] font-extrabold leading-tight">
                  Duelo contra {botVista.nombre}
                </h2>
                <p className="mt-1 text-tinta-suave">{botVista.estilo}.</p>
              </div>
            </div>
            <p className="numeros mt-4 text-[1.02rem]">
              {PREGUNTAS_POR_DUELO} preguntas de {SEGUNDOS_POR_PREGUNTA} segundos. Responder rápido da más puntos. Si
              ganas, +{RP_VICTORIA} RP; si pierdes, −{rpDerrota(estado.rp)} RP.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Boton tono="etapa" tamano="lg" icono="play" onClick={empezar}>
                Empezar duelo
              </Boton>
              <p className="numeros text-[0.95rem] font-bold text-tinta-suave">
                {restantes} de {MAX_PARTIDAS_BOT_POR_VENTANA} duelos disponibles ahora
              </p>
            </div>
            {aviso && (
              <p role="alert" className="mt-4 rounded-xl bg-sol-claro px-4 py-3 font-bold">
                {aviso}
              </p>
            )}
          </section>
        </div>

        <TablaRanking />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Tabla del salón o del grado
// ─────────────────────────────────────────────────────────────

const ALCANCES: { valor: AlcanceRanking; etiqueta: string }[] = [
  { valor: "salon", etiqueta: "Mi salón" },
  { valor: "grado", etiqueta: "Mi grado" },
];

const PERIODOS: { valor: PeriodoRanking; etiqueta: string }[] = [
  { valor: "semana", etiqueta: "Esta semana" },
  { valor: "total", etiqueta: "Siempre" },
];

const PODIO = ["bg-sol", "bg-papel-hondo", "bg-coral-claro"];

function TablaRanking() {
  const [alcance, setAlcance] = useState<AlcanceRanking>("salon");
  const [periodo, setPeriodo] = useState<PeriodoRanking>("semana");
  const [filas, setFilas] = useState<FilaRanking[] | null | undefined>(undefined);

  useEffect(() => {
    let activo = true;
    void obtenerRanking(alcance, periodo).then((f) => {
      if (activo) setFilas(f);
    });
    return () => {
      activo = false;
    };
  }, [alcance, periodo]);

  function elegirAlcance(a: AlcanceRanking) {
    if (a === alcance) return;
    setFilas(undefined);
    setAlcance(a);
  }

  function elegirPeriodo(p: PeriodoRanking) {
    if (p === periodo) return;
    setFilas(undefined);
    setPeriodo(p);
  }

  return (
    <section aria-labelledby="titulo-tabla">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="titulo-tabla" className="ancho-85 text-[clamp(2.2rem,4.4vw,3.4rem)] font-extrabold">
          Tabla de XP
        </h2>
        <div className="flex flex-wrap gap-2">
          <Selector opciones={ALCANCES} valor={alcance} alCambiar={elegirAlcance} nombre="alcance" />
          <Selector opciones={PERIODOS} valor={periodo} alCambiar={elegirPeriodo} nombre="periodo" />
        </div>
      </div>

      {filas === undefined ? (
        <p className="mt-6 text-tinta-suave" role="status">
          Cargando la tabla…
        </p>
      ) : filas === null ? (
        <p className="mt-6 font-bold text-error-hondo" role="alert">
          No pudimos cargar la tabla. Revisa la conexión y vuelve a intentarlo.
        </p>
      ) : filas.length === 0 ? (
        <p className="mt-6 max-w-md rounded-2xl bg-tarjeta px-5 py-4 shadow-plana">
          Todavía nadie suma XP {periodo === "semana" ? "esta semana" : ""} en tu {alcance === "salon" ? "salón" : "grado"}.
          Completa una sección y estrena la tabla.
        </p>
      ) : (
        <ol className="mt-6 space-y-2.5">
          {filas.map((f) => (
            <li
              key={`${f.puesto}-${f.nombre}`}
              className={unir(
                "flex items-center gap-3 rounded-2xl px-3 py-2.5 sm:gap-4 sm:px-4",
                f.esYo ? "bg-cobalto text-white shadow-alta" : f.puesto <= 3 ? "bg-tarjeta shadow-suave" : "bg-tarjeta/70"
              )}
            >
              <span
                className={unir(
                  "numeros grid size-10 shrink-0 place-items-center rounded-xl font-display text-lg font-extrabold",
                  f.esYo ? "bg-white/15" : (PODIO[f.puesto - 1] ?? "bg-papel")
                )}
              >
                {f.puesto}
              </span>
              <Aguila personaje={f.avatar} tamano={f.puesto <= 3 ? 48 : 40} decorativa />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-[1.1rem] font-bold">
                  {f.nombre}
                  {f.esYo ? " (tú)" : ""}
                </span>
                <span
                  className={unir(
                    "numeros inline-flex items-center gap-1 text-[0.9rem]",
                    f.esYo ? "text-white/80" : "text-tinta-suave"
                  )}
                >
                  <Icono nombre="fuego" tamano={14} />
                  {f.racha} {f.racha === 1 ? "día" : "días"}
                </span>
              </span>
              <span className="numeros text-right font-display text-xl font-extrabold">
                {f.xp.toLocaleString("es-CO")}
                <span className="ml-1 text-[0.85rem] font-bold opacity-70">XP</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Selector<T extends string>({
  opciones,
  valor,
  alCambiar,
  nombre,
}: {
  opciones: { valor: T; etiqueta: string }[];
  valor: T;
  alCambiar: (v: T) => void;
  nombre: string;
}) {
  return (
    <div className="relative flex rounded-full bg-papel-hondo p-1" role="group" aria-label={nombre}>
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          onClick={() => alCambiar(o.valor)}
          aria-pressed={valor === o.valor}
          className="relative z-[1] rounded-full px-3.5 py-1.5 font-display text-[0.95rem] font-bold"
        >
          {valor === o.valor && (
            <motion.span
              layoutId={`selector-${nombre}`}
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              className="absolute inset-0 -z-[1] rounded-full bg-tarjeta shadow-plana"
            />
          )}
          {o.etiqueta}
        </button>
      ))}
    </div>
  );
}
