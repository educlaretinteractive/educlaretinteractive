"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Boton, EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { useAjustesClaret } from "@/lib/configuracion";
import { crearPrng, mezclar, nuevaSemilla } from "@/lib/leccion";
import { useAvatarId, useEtapaDesbloqueada } from "@/lib/progreso";
import { ahoraMs } from "@/lib/ranked";
import {
  BANCO_ADAPTATIVO_SALTO,
  CONFIGURACION_ETAPAS,
  LONGITUD_EXAMEN_POR_NIVEL,
  TIEMPO_POR_NIVEL_SEGUNDOS,
  VIDAS_POR_NIVEL,
  type ConfiguracionEtapa,
  type NivelDificultadAdaptativa,
  type PreguntaAdaptativa,
} from "@/lib/rutaDuolingoClaret";
import { reproducirAcierto, reproducirError } from "@/lib/sonido";
import { estiloEtapa, unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

const NOMBRE_DIFICULTAD: Record<NivelDificultadAdaptativa, string> = {
  facil: "fácil",
  intermedio: "intermedia",
  dificil: "difícil",
};
const PELDANOS: NivelDificultadAdaptativa[] = ["facil", "intermedio", "dificil"];

function subir(d: NivelDificultadAdaptativa): NivelDificultadAdaptativa {
  return d === "facil" ? "intermedio" : "dificil";
}

function bajar(d: NivelDificultadAdaptativa): NivelDificultadAdaptativa {
  return d === "dificil" ? "intermedio" : "facil";
}

/** La siguiente pregunta sin repetir, de la dificultad pedida si queda alguna. */
function elegirPregunta(
  banco: readonly PreguntaAdaptativa[],
  deseada: NivelDificultadAdaptativa,
  usadas: ReadonlySet<string>
): PreguntaAdaptativa | null {
  const libres = banco.filter((p) => !usadas.has(p.id));
  return libres.find((p) => p.nivelDificultad === deseada) ?? libres[0] ?? null;
}

export function ExamenSalto() {
  use(browser("La prueba usa la sesión y el progreso guardado en el navegador."));
  const params = useParams<{ etapa: string }>();
  const numero = Number(params.etapa);
  const { perfil, cargando } = usePerfil("estudiante");

  if (cargando || !perfil) return <PantallaCarga texto="Preparando la prueba" />;

  const config = CONFIGURACION_ETAPAS.find((c) => c.etapaNumero === numero);
  if (!config || numero < 2 || !BANCO_ADAPTATIVO_SALTO[numero]?.length) {
    return <PruebaInexistente numero={numero} />;
  }
  return <Prueba key={numero} config={config} />;
}

// ─────────────────────────────────────────────────────────────

type Fase = "portada" | "jugando" | "final";

interface Retro {
  bien: boolean;
  porTiempo: boolean;
  siguiente: NivelDificultadAdaptativa;
}

function Prueba({ config }: { config: ConfiguracionEtapa }) {
  const reducir = useReducedMotion();
  const [ajustes] = useAjustesClaret();
  const [avatarId] = useAvatarId();
  const [etapaAbierta, cambiarEtapa] = useEtapaDesbloqueada();

  const numero = config.etapaNumero;
  const nivel = config.nivelIngles;
  const banco = BANCO_ADAPTATIVO_SALTO[numero];
  const total = Math.min(LONGITUD_EXAMEN_POR_NIVEL[nivel], banco.length);
  const segundos = TIEMPO_POR_NIVEL_SEGUNDOS[nivel];
  const vidasIniciales = VIDAS_POR_NIVEL[nivel];
  const paraAprobar = Math.ceil(total * 0.7);

  const [fase, setFase] = useState<Fase>("portada");
  const [yaAbierta, setYaAbierta] = useState(etapaAbierta >= numero);
  const [semilla, setSemilla] = useState(0);
  const [pregunta, setPregunta] = useState<PreguntaAdaptativa | null>(null);
  const [usadas, setUsadas] = useState<string[]>([]);
  const [dificultad, setDificultad] = useState<NivelDificultadAdaptativa>("intermedio");
  const [vidas, setVidas] = useState(vidasIniciales);
  const [historial, setHistorial] = useState<boolean[]>([]);
  const [elegida, setElegida] = useState<string | null>(null);
  const [retro, setRetro] = useState<Retro | null>(null);
  const [restante, setRestante] = useState(segundos);
  const [confirmarSalida, setConfirmarSalida] = useState(false);

  const restanteRef = useRef(segundos);
  const agotar = useRef<() => void>(() => {});
  const teclado = useRef<(e: KeyboardEvent) => void>(() => {});

  const aciertos = historial.filter(Boolean).length;
  const numeroPregunta = usadas.length;
  const aprobado = aciertos >= paraAprobar;

  const opciones = useMemo(
    () => (pregunta ? mezclar(pregunta.opciones, crearPrng(semilla + numeroPregunta * 7919)) : []),
    [pregunta, semilla, numeroPregunta]
  );

  function empezar() {
    const inicial: NivelDificultadAdaptativa = nivel === "A1" ? "facil" : "intermedio";
    const primera = elegirPregunta(banco, inicial, new Set());
    setYaAbierta(etapaAbierta >= numero);
    setSemilla(nuevaSemilla());
    setDificultad(inicial);
    setPregunta(primera);
    setUsadas(primera ? [primera.id] : []);
    setVidas(vidasIniciales);
    setHistorial([]);
    setElegida(null);
    setRetro(null);
    restanteRef.current = segundos;
    setRestante(segundos);
    setFase("jugando");
  }

  function resolver(opcion: string | null) {
    if (!pregunta || retro || fase !== "jugando") return;
    const bien = opcion !== null && opcion === pregunta.respuestaCorrecta;
    if (ajustes.sonido) (bien ? reproducirAcierto : reproducirError)();
    const siguiente = bien ? subir(dificultad) : bajar(dificultad);
    setDificultad(siguiente);
    setHistorial((h) => [...h, bien]);
    if (!bien) setVidas((v) => v - 1);
    setRetro({ bien, porTiempo: opcion === null, siguiente });
  }

  function terminar() {
    setFase("final");
    if (aprobado) cambiarEtapa(Math.max(etapaAbierta, numero));
  }

  function continuar() {
    if (!retro) return;
    if (vidas <= 0 || numeroPregunta >= total) {
      terminar();
      return;
    }
    const siguiente = elegirPregunta(banco, dificultad, new Set(usadas));
    if (!siguiente) {
      terminar();
      return;
    }
    setPregunta(siguiente);
    setUsadas((u) => [...u, siguiente.id]);
    setElegida(null);
    setRetro(null);
    restanteRef.current = segundos;
    setRestante(segundos);
  }

  // Reloj por pregunta: se detiene al corregir o al abrir el aviso de salida.
  useEffect(() => {
    agotar.current = () => resolver(null);
  });

  useEffect(() => {
    if (fase !== "jugando" || retro || confirmarSalida) return;
    const fin = ahoraMs() + restanteRef.current * 1000;
    const id = window.setInterval(() => {
      const quedan = Math.max(0, Math.ceil((fin - ahoraMs()) / 1000));
      restanteRef.current = quedan;
      setRestante(quedan);
      if (quedan === 0) {
        window.clearInterval(id);
        agotar.current();
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [fase, retro, confirmarSalida]);

  // Teclado: 1–4 eligen, Enter comprueba o sigue.
  useEffect(() => {
    teclado.current = (e) => {
      if (fase !== "jugando" || confirmarSalida || e.altKey || e.ctrlKey || e.metaKey) return;
      const sobreControl = e.target instanceof HTMLElement && e.target.closest("button, a, input, textarea");
      const indice = Number(e.key) - 1;
      if (!retro && indice >= 0 && indice < opciones.length) {
        setElegida(opciones[indice]);
        return;
      }
      if (e.key === "Enter" && !sobreControl) {
        if (retro) continuar();
        else if (elegida) resolver(elegida);
      }
    };
  });

  useEffect(() => {
    const oyente = (e: KeyboardEvent) => teclado.current(e);
    window.addEventListener("keydown", oyente);
    return () => window.removeEventListener("keydown", oyente);
  }, []);

  if (fase === "portada") {
    return (
      <Portada
        config={config}
        total={total}
        segundos={segundos}
        vidas={vidasIniciales}
        paraAprobar={paraAprobar}
        yaAbierta={etapaAbierta >= numero}
        avatarId={avatarId}
        alEmpezar={empezar}
      />
    );
  }

  if (fase === "final") {
    return (
      <Final
        numero={numero}
        aprobado={aprobado}
        yaAbierta={yaAbierta}
        historial={historial}
        total={total}
        paraAprobar={paraAprobar}
        avatarId={avatarId}
        alReintentar={empezar}
      />
    );
  }

  if (!pregunta) return <PantallaCarga texto="Preparando la prueba" />;

  const correcta = pregunta.respuestaCorrecta;
  const animo = retro ? (retro.bien ? "celebra" : "triste") : restante <= 5 ? "atenta" : "tranquila";
  const radio = 21;
  const vuelta = 2 * Math.PI * radio;

  return (
    <div style={estiloEtapa(numero)} className="flex min-h-dvh flex-col bg-(--e-claro)">
      <header className="sticky top-0 z-30 bg-(--e-claro)/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-5 sm:px-8">
          <button
            type="button"
            onClick={() => setConfirmarSalida(true)}
            className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-tinta/10"
            aria-label="Salir de la prueba"
          >
            <Icono nombre="x" tamano={24} grosor={2.6} />
          </button>

          <p className="numeros font-display text-[1.35rem] font-extrabold leading-none">
            {numeroPregunta}
            <span className="text-tinta-tenue"> / {total}</span>
          </p>

          <p className="flex items-end gap-1" aria-label={`Dificultad ${NOMBRE_DIFICULTAD[dificultad]}`}>
            {PELDANOS.map((p, i) => (
              <span
                key={p}
                aria-hidden
                className={unir(
                  "w-2 rounded-sm transition-colors duration-300",
                  i <= PELDANOS.indexOf(dificultad) ? "bg-(--e-hondo)" : "bg-tinta/15"
                )}
                style={{ height: 10 + i * 7 }}
              />
            ))}
            <span className="ml-1 hidden text-[0.92rem] font-bold sm:inline">{NOMBRE_DIFICULTAD[dificultad]}</span>
          </p>

          <span className="flex-1" />

          <p className="flex items-center gap-0.5 text-error" aria-label={`${Math.max(0, vidas)} de ${vidasIniciales} vidas`}>
            {Array.from({ length: vidasIniciales }, (_, i) => (
              <motion.span
                key={i}
                aria-hidden
                animate={i < vidas ? { scale: 1, opacity: 1 } : { scale: reducir ? 1 : 0.7, opacity: 0.25 }}
                transition={{ type: "spring", stiffness: 400, damping: 18 }}
              >
                <Icono nombre="corazon" tamano={24} relleno={i < vidas} grosor={1.8} />
              </motion.span>
            ))}
          </p>

          <div
            className={unir(
              "relative grid size-12 shrink-0 place-items-center",
              restante <= 5 && !retro ? "text-error" : "text-tinta"
            )}
            role="timer"
            aria-label={`${restante} segundos`}
          >
            <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden>
              <circle cx="24" cy="24" r={radio} fill="none" stroke="var(--color-tinta)" strokeOpacity="0.1" strokeWidth="5" />
              <circle
                cx="24"
                cy="24"
                r={radio}
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={vuelta}
                strokeDashoffset={vuelta * (1 - restante / segundos)}
                className="transition-[stroke-dashoffset] duration-200 ease-linear"
              />
            </svg>
            <span className="numeros font-display text-[1.05rem] font-extrabold">{restante}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 px-4 pb-52 pt-6 sm:px-8 lg:pt-12">
        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={pregunta.id}
            initial={reducir ? { opacity: 0 } : { opacity: 0, y: 30, rotate: 0.6 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={reducir ? { opacity: 0 } : { opacity: 0, y: -24 }}
            transition={{ type: "spring", stiffness: 280, damping: 30 }}
            className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14"
          >
            <div className="lg:pt-4">
              <p className="font-display text-lg font-bold text-tinta-suave">{pregunta.temaPrevio}</p>
              <h1 lang="en" className="ancho-90 mt-3 text-[clamp(1.9rem,4.3vw,3.1rem)] font-extrabold leading-[1.04]">
                {pregunta.enunciado}
              </h1>
              <div className="mt-8 hidden lg:block">
                <Aguila personaje={avatarId} tamano={128} animo={animo} decorativa />
              </div>
            </div>

            <div role="radiogroup" aria-label="Opciones" className="flex flex-col justify-center gap-3">
              {opciones.map((opcion, i) => {
                const marcada = elegida === opcion;
                const estado = !retro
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
                      disabled={retro !== null}
                      onClick={() => setElegida(opcion)}
                      className={unir(
                        "tactil flex min-h-[4.1rem] w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-[1.1rem] font-bold disabled:cursor-default",
                        estado === "normal" && "bg-tarjeta text-tinta",
                        estado === "elegida" &&
                          "bg-(--e) text-(--e-texto) ring-[3px] ring-inset ring-tinta/70 [--hondo:var(--e-hondo)]",
                        estado === "correcta" && "bg-menta text-tinta [--hondo:var(--color-menta-hondo)]",
                        estado === "fallida" && "bg-error text-white [--hondo:var(--color-error-hondo)]",
                        estado === "apagada" && "bg-tarjeta text-tinta-tenue opacity-70"
                      )}
                    >
                      <span
                        className={unir(
                          "numeros grid size-8 shrink-0 place-items-center rounded-lg text-[0.95rem]",
                          estado === "normal" || estado === "apagada" ? "bg-papel" : "bg-white/40"
                        )}
                      >
                        {i + 1}
                      </span>
                      <span lang="en" className="flex-1">
                        {opcion}
                      </span>
                      {estado === "correcta" && <Icono nombre="check" tamano={24} grosor={3} />}
                      {estado === "fallida" && <Icono nombre="x" tamano={22} grosor={3} />}
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </motion.section>
        </AnimatePresence>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40">
        <AnimatePresence initial={false} mode="wait">
          {!retro ? (
            <motion.div
              key="comprobar"
              initial={reducir ? { opacity: 0 } : { y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reducir ? { opacity: 0 } : { y: 40, opacity: 0 }}
              className="border-t-2 border-tinta/5 bg-(--e-claro)"
            >
              <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8">
                <p className="numeros text-[0.95rem] font-bold text-tinta-suave">
                  Para aprobar: {paraAprobar} de {total}
                </p>
                <Boton tono="etapa" tamano="lg" onClick={() => resolver(elegida)} disabled={!elegida}>
                  Comprobar
                </Boton>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="correccion"
              role="status"
              initial={reducir ? { opacity: 0 } : { y: "100%" }}
              animate={{ y: 0, opacity: 1 }}
              exit={reducir ? { opacity: 0 } : { y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              className={unir("rounded-t-[2rem] shadow-alta", retro.bien ? "bg-menta-claro" : "bg-error-claro")}
            >
              <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-end sm:justify-between sm:px-8">
                <div className="flex items-start gap-4">
                  <span
                    className={unir(
                      "grid size-14 shrink-0 place-items-center rounded-full",
                      retro.bien ? "bg-menta text-tinta" : "bg-error text-white"
                    )}
                  >
                    <Icono nombre={retro.bien ? "check" : retro.porTiempo ? "reloj" : "x"} tamano={30} grosor={3} />
                  </span>
                  <div className="max-w-2xl">
                    <p className="font-display text-2xl font-extrabold">
                      {retro.bien ? "Correcto." : retro.porTiempo ? "Se acabó el tiempo." : "No era esa."}
                    </p>
                    {!retro.bien && (
                      <>
                        <p lang="en" className="mt-1 font-display text-xl font-bold text-error-hondo">
                          {correcta}
                        </p>
                        <p className="mt-1 text-[1.02rem] text-tinta-suave">{pregunta.pistaTrampa}</p>
                      </>
                    )}
                    <p className="mt-1 text-[0.98rem] font-bold">
                      {vidas <= 0
                        ? "Te quedaste sin vidas."
                        : `La siguiente pregunta será ${NOMBRE_DIFICULTAD[retro.siguiente]}.`}
                    </p>
                  </div>
                </div>
                <Boton
                  tono={retro.bien ? "menta" : "error"}
                  tamano="lg"
                  onClick={continuar}
                  autoFocus
                  className="shrink-0"
                >
                  {vidas <= 0 || numeroPregunta >= total ? "Ver resultado" : "Siguiente pregunta"}
                </Boton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {confirmarSalida && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-end bg-tinta/40 p-4 sm:place-items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="titulo-salida-salto"
              initial={reducir ? undefined : { y: 30, scale: 0.98 }}
              animate={{ y: 0, scale: 1 }}
              className="w-full max-w-md rounded-[1.8rem] bg-tarjeta p-6 shadow-alta"
            >
              <h2 id="titulo-salida-salto" className="text-2xl font-extrabold">
                ¿Salir de la prueba?
              </h2>
              <p className="mt-2 text-tinta-suave">
                La prueba no se guarda a medias. Si sales, la próxima vez empieza desde la primera pregunta.
              </p>
              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <EnlaceBoton href="/dashboard" tono="papel">
                  Salir
                </EnlaceBoton>
                <Boton tono="etapa" autoFocus onClick={() => setConfirmarSalida(false)}>
                  Seguir en la prueba
                </Boton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

function Portada({
  config,
  total,
  segundos,
  vidas,
  paraAprobar,
  yaAbierta,
  avatarId,
  alEmpezar,
}: {
  config: ConfiguracionEtapa;
  total: number;
  segundos: number;
  vidas: number;
  paraAprobar: number;
  yaAbierta: boolean;
  avatarId: string;
  alEmpezar: () => void;
}) {
  const reducir = useReducedMotion();
  const numero = config.etapaNumero;
  const reglas = [
    ["Preguntas", total],
    ["Vidas", vidas],
    ["Segundos por pregunta", segundos],
    ["Correctas para aprobar", paraAprobar],
  ] as const;

  return (
    <div style={estiloEtapa(numero)} className="min-h-dvh bg-(--e-claro)">
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-5 sm:px-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-full px-3 py-2 font-display font-bold hover:bg-tinta/10"
        >
          <Icono nombre="flecha-izq" tamano={20} grosor={2.4} />
          Volver al camino
        </Link>

        <div className="mt-8 grid grid-cols-1 gap-12 lg:mt-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center">
          <div>
            <p className="font-display text-xl font-bold text-tinta-suave">Prueba de salto, nivel {config.nivelIngles}</p>
            <h1 className="ancho-80 mt-2 text-[clamp(3rem,7.6vw,5.8rem)] font-extrabold leading-[0.9]">
              Salta a la etapa {numero}.
            </h1>
            <p className="mt-5 max-w-xl text-[1.12rem]">
              Si apruebas, se abre <strong>{config.etapaTitulo}</strong> sin terminar antes las secciones que faltan.
              Las preguntas repasan las etapas anteriores y se ajustan a ti: suben de dificultad cuando aciertas y
              bajan cuando fallas.
            </p>
            {yaAbierta && (
              <p className="mt-4 max-w-xl rounded-2xl bg-tarjeta px-5 py-3 font-bold shadow-plana">
                Esta etapa ya está abierta para ti. Puedes hacer la prueba igual para medirte.
              </p>
            )}
            <Boton tono="etapa" tamano="lg" icono="saltar" className="mt-8" onClick={alEmpezar} autoFocus>
              Empezar la prueba
            </Boton>
          </div>

          <motion.div
            initial={reducir ? false : { rotate: 6, y: 30, opacity: 0 }}
            animate={{ rotate: 2.5, y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 140, damping: 18 }}
            className="grano relative overflow-hidden rounded-[2.6rem] bg-(--e) p-7 text-(--e-texto) shadow-alta sm:p-10"
          >
            <span
              aria-hidden
              className="ancho-75 numeros pointer-events-none absolute -right-6 -top-16 font-display text-[19rem] font-extrabold leading-none opacity-20"
            >
              {numero}
            </span>
            <dl className="relative z-[2] grid grid-cols-2 gap-x-6 gap-y-7">
              {reglas.map(([etiqueta, valor]) => (
                <div key={etiqueta}>
                  <dt className="text-[0.95rem] font-bold opacity-80">{etiqueta}</dt>
                  <dd className="numeros font-display text-[3.2rem] font-extrabold leading-none">{valor}</dd>
                </div>
              ))}
            </dl>
            <div className="relative z-[2] -mb-4 mt-6 flex justify-end">
              <Aguila personaje={avatarId} tamano={112} animo="atenta" decorativa />
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

function Final({
  numero,
  aprobado,
  yaAbierta,
  historial,
  total,
  paraAprobar,
  avatarId,
  alReintentar,
}: {
  numero: number;
  aprobado: boolean;
  yaAbierta: boolean;
  historial: boolean[];
  total: number;
  paraAprobar: number;
  avatarId: string;
  alReintentar: () => void;
}) {
  const reducir = useReducedMotion();
  const aciertos = historial.filter(Boolean).length;

  return (
    <div
      style={estiloEtapa(numero)}
      className={unir("grid min-h-dvh place-items-center px-4 py-12 sm:px-8", aprobado ? "bg-(--e)" : "bg-papel")}
    >
      <div className="grid grid-cols-1 w-full max-w-5xl items-center gap-10 md:grid-cols-[auto_minmax(0,1fr)]">
        <motion.div
          initial={reducir ? false : { scale: 0.6, rotate: -12 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 14 }}
          className="justify-self-center"
        >
          <Aguila personaje={avatarId} tamano={200} animo={aprobado ? "celebra" : "triste"} decorativa />
        </motion.div>

        <div className={aprobado ? "text-(--e-texto)" : undefined}>
          <h1 className="ancho-80 text-[clamp(2.6rem,6.8vw,5rem)] font-extrabold leading-[0.92]">
            {aprobado
              ? yaAbierta
                ? `Pasaste la prueba de la etapa ${numero}.`
                : `La etapa ${numero} ya es tuya.`
              : "Esta vez no alcanzó."}
          </h1>
          <p className="numeros mt-4 text-[1.2rem] font-bold">
            Acertaste {aciertos} de {total}
            {aprobado ? "." : `; necesitabas ${paraAprobar}.`}
          </p>

          <ol className="mt-5 flex flex-wrap gap-2" aria-label="Resultado de cada pregunta">
            {Array.from({ length: total }, (_, i) => {
              const r = historial[i];
              return (
                <motion.li
                  key={i}
                  initial={reducir ? false : { scale: 0, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: reducir ? 0 : 0.25 + i * 0.07, type: "spring", stiffness: 380, damping: 16 }}
                  className={unir(
                    "grid size-11 place-items-center rounded-full shadow-plana",
                    r === true ? "bg-menta text-tinta" : r === false ? "bg-error text-white" : "bg-tinta/10 text-tinta-tenue"
                  )}
                  aria-label={`Pregunta ${i + 1}: ${r === true ? "correcta" : r === false ? "incorrecta" : "sin responder"}`}
                >
                  <Icono nombre={r === true ? "check" : r === false ? "x" : "mas"} tamano={20} grosor={3} />
                </motion.li>
              );
            })}
          </ol>

          <p className="mt-5 max-w-xl text-[1.08rem]">
            {aprobado
              ? yaAbierta
                ? "Ya tenías esta etapa abierta; ahora sabes que puedes con ella."
                : "Ya puedes entrar a sus secciones desde tu camino."
              : `Repasa las secciones de la etapa ${numero - 1} y vuelve cuando quieras: no hay límite de intentos.`}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            {aprobado ? (
              <EnlaceBoton href="/dashboard" tono="tinta" tamano="lg" iconoFinal="flecha-der">
                Ir a mi camino
              </EnlaceBoton>
            ) : (
              <>
                <Boton tono="etapa" tamano="lg" icono="recargar" onClick={alReintentar}>
                  Intentar otra vez
                </Boton>
                <EnlaceBoton href="/dashboard" tono="papel" tamano="lg">
                  Volver al camino
                </EnlaceBoton>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PruebaInexistente({ numero }: { numero: number }) {
  return (
    <div className="mx-auto grid min-h-dvh max-w-3xl content-center gap-6 px-4 sm:px-8">
      <Aguila tamano={140} animo="atenta" decorativa />
      <h1 className="ancho-80 text-[clamp(2.4rem,6vw,4rem)] font-extrabold leading-[0.95]">
        {numero === 1 ? "La etapa 1 no tiene prueba de salto." : "Esa prueba de salto no existe."}
      </h1>
      <p className="max-w-lg text-[1.1rem] text-tinta-suave">
        {numero === 1
          ? "Es la primera etapa, así que ya está abierta desde el principio."
          : "Las pruebas de salto van de la etapa 2 a la 8. Elige una desde tu camino."}
      </p>
      <EnlaceBoton href="/dashboard" tono="cobalto" tamano="lg" className="w-fit" icono="flecha-izq">
        Volver al camino
      </EnlaceBoton>
    </div>
  );
}
