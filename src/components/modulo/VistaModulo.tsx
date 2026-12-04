"use client";

import { use, useEffect, useRef, useState, type CSSProperties } from "react";
import { browser } from "react-dom";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Boton, EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { useAjustesClaret } from "@/lib/configuracion";
import { moduloDelSiguienteNivel, obtenerModuloConEjercicios, registrarIntento } from "@/lib/modulos";
import { reproducirAcierto, reproducirError } from "@/lib/sonido";
import { unir } from "@/lib/tema";
import { ETIQUETA_DIFICULTAD, ORDEN_DIFICULTAD, type Ejercicio, type Modulo, type ResultadoIntento } from "@/lib/types";
import { usePerfil } from "@/lib/usePerfil";
import { perfilConXpPendiente } from "@/lib/xpPendiente";

const TINTA_TAREA = {
  "--e": "var(--color-uva)",
  "--e-hondo": "var(--color-uva-hondo)",
  "--e-claro": "var(--color-uva-claro)",
  "--e-texto": "#ffffff",
} as CSSProperties;

const TINTA_LIBRE = {
  "--e": "var(--color-menta)",
  "--e-hondo": "var(--color-menta-hondo)",
  "--e-claro": "var(--color-menta-claro)",
  "--e-texto": "var(--color-tinta)",
} as CSSProperties;

interface Datos {
  modulo: Modulo | null;
  ejercicios: Ejercicio[];
  error: string | null;
}

export function VistaModulo() {
  use(browser("Las respuestas se validan con la sesión del navegador."));
  const { id } = useParams<{ id: string }>();
  return <ModuloPorId key={id} id={id} />;
}

function ModuloPorId({ id }: { id: string }) {
  const router = useRouter();
  const parametros = useSearchParams();
  const reducir = useReducedMotion();
  const [ajustes] = useAjustesClaret();
  const { perfil, setPerfil, cargando } = usePerfil("estudiante");
  const [datos, setDatos] = useState<Datos | null>(null);
  const [indice, setIndice] = useState(0);
  const [eleccion, setEleccion] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoIntento | null>(null);
  const [marcas, setMarcas] = useState<boolean[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seguidos, setSeguidos] = useState(0);
  const [buscandoNivel, setBuscandoNivel] = useState(false);
  const teclado = useRef<(e: KeyboardEvent) => void>(() => undefined);
  // Barreras síncronas: el estado de React no cambia entre dos eventos del mismo instante.
  const enviandoRef = useRef(false);
  const avanceListo = useRef(false);

  const perfilId = perfil?.id;
  useEffect(() => {
    if (!perfilId) return;
    let activo = true;
    void obtenerModuloConEjercicios(id).then((r) => {
      if (activo) setDatos(r);
    });
    return () => {
      activo = false;
    };
  }, [id, perfilId]);

  const modulo = datos?.modulo ?? null;
  const ejercicios = datos?.ejercicios ?? [];
  const sinXp = parametros.get("sinXp") === "1";
  const libre = sinXp || modulo?.tipo === "practica_libre";
  const ejercicio = ejercicios[indice];
  const terminado = ejercicios.length > 0 && indice >= ejercicios.length;
  const aciertos = marcas.filter(Boolean).length;

  async function comprobar() {
    if (!ejercicio || eleccion === null || enviando || resultado || enviandoRef.current) return;
    enviandoRef.current = true;
    setEnviando(true);
    setError(null);
    try {
      const r = await registrarIntento(ejercicio.id, eleccion, !libre);
      avanceListo.current = true;
      setResultado(r);
      setMarcas((m) => [...m, r.es_correcto]);
      setSeguidos((n) => (r.es_correcto ? n + 1 : 0));
      if (ajustes.sonido) (r.es_correcto ? reproducirAcierto : reproducirError)();
      setPerfil((p) =>
        p
          ? perfilConXpPendiente({
              ...p,
              xp_total: r.xp_total,
              nivel: r.nivel,
              racha_dias: r.racha_dias,
              diamanticos: r.diamanticos_total ?? p.diamanticos,
              congelantes_racha: r.congelantes_racha ?? p.congelantes_racha,
            })
          : p
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo registrar tu respuesta.");
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  }

  function siguiente() {
    // Una sola vez por respuesta comprobada: setIndice es acumulativo y un doble evento saltaba un ejercicio.
    if (!avanceListo.current) return;
    avanceListo.current = false;
    setEleccion(null);
    setResultado(null);
    setIndice((i) => i + 1);
  }

  async function subirNivel() {
    if (!modulo) return;
    setBuscandoNivel(true);
    const destino = await moduloDelSiguienteNivel(modulo);
    setBuscandoNivel(false);
    if (destino) router.push(`/modulo/${destino.id}?sinXp=1`);
    else setError("Todavía no hay módulos del siguiente nivel. Pídele uno a tu docente.");
  }

  useEffect(() => {
    teclado.current = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !ejercicio) return;
      if (e.key === "Enter") {
        // Enter sobre un botón o enlace lo activa el navegador; en una opción, Enter comprueba.
        const control = (e.target as HTMLElement | null)?.closest("button, a");
        if (control && control.getAttribute("role") !== "radio") return;
        if (control) e.preventDefault();
        if (resultado) siguiente();
        else void comprobar();
        return;
      }
      const n = Number(e.key);
      if (!resultado && n >= 1 && n <= ejercicio.opciones.length) setEleccion(ejercicio.opciones[n - 1]);
    };
  });
  useEffect(() => {
    const manejar = (e: KeyboardEvent) => teclado.current(e);
    window.addEventListener("keydown", manejar);
    return () => window.removeEventListener("keydown", manejar);
  }, []);

  if (cargando || !perfil || !datos) return <PantallaCarga texto="Abriendo el módulo" />;

  if (!modulo || datos.error) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-6 px-6 py-16">
        <Aguila tamano={140} animo="triste" decorativa />
        <h1 className="ancho-85 text-[clamp(1.76rem,3.24vw,2.11rem)] font-semibold">
          {datos.error ?? "No encontramos ese módulo."}
        </h1>
        <EnlaceBoton href="/practica" tono="tinta" tamano="lg" icono="flecha-izq" className="self-start">
          Volver a practicar
        </EnlaceBoton>
      </main>
    );
  }

  const estilo = libre ? TINTA_LIBRE : TINTA_TAREA;
  const siguienteNivel = ORDEN_DIFICULTAD[ORDEN_DIFICULTAD.indexOf(modulo.nivel_dificultad) + 1];

  if (ejercicios.length === 0 || terminado) {
    return (
      <main style={estilo} className="min-h-dvh bg-(--e-claro)">
        <div className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center gap-8 px-6 py-16 sm:flex-row sm:items-center">
          <Aguila tamano={190} animo={terminado ? "celebra" : "atenta"} decorativa />
          <div>
            <p className="font-display text-lg font-bold text-tinta-suave">{modulo.titulo}</p>
            <h1 className="ancho-80 mt-1 text-[clamp(2.08rem,3.6vw,2.73rem)] font-semibold">
              {terminado ? "Módulo terminado." : "Este módulo aún no tiene ejercicios."}
            </h1>
            {terminado && (
              <p className="numeros mt-3 text-xl">
                Acertaste <strong className="font-display">{aciertos}</strong> de {ejercicios.length}.
              </p>
            )}
            {error && (
              <p role="alert" className="mt-4 max-w-md font-bold text-error-hondo">
                {error}
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <EnlaceBoton href="/practica" tono="tinta" tamano="lg" icono="flecha-izq">
                Volver a practicar
              </EnlaceBoton>
              {terminado && siguienteNivel && aciertos >= Math.ceil(ejercicios.length * 0.7) && (
                <Boton tono="etapa" tamano="lg" icono="rayo" onClick={() => void subirNivel()} disabled={buscandoNivel}>
                  Probar nivel {ETIQUETA_DIFICULTAD[siguienteNivel].toLowerCase()}
                </Boton>
              )}
            </div>
          </div>
        </div>
      </main>
    );
  }

  const animo = resultado ? (resultado.es_correcto ? "celebra" : "triste") : "atenta";

  return (
    <div style={estilo} className="flex min-h-dvh flex-col bg-(--e-claro)">
      <header className="sticky top-0 z-30 bg-(--e-claro)/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-4 sm:px-8">
          <button
            type="button"
            onClick={() => router.push("/practica")}
            className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-tinta/10"
            aria-label="Salir del módulo"
          >
            <Icono nombre="x" tamano={24} grosor={2.6} />
          </button>
          <ol className="flex flex-1 gap-1" aria-label={`Pregunta ${indice + 1} de ${ejercicios.length}`}>
            {ejercicios.map((ej, i) => (
              <li
                key={ej.id}
                className={unir(
                  "h-3 flex-1 rounded-full transition-colors duration-300",
                  marcas[i] === true
                    ? "bg-(--e)"
                    : marcas[i] === false
                      ? "bg-error"
                      : i === indice
                        ? "bg-tinta/25"
                        : "bg-tinta/10"
                )}
              />
            ))}
          </ol>
          <span className="shrink-0 rounded-full bg-tarjeta px-3 py-1 text-[0.9rem] font-bold shadow-plana">
            {libre ? "Sin XP" : "Con XP"}
          </span>
        </div>
      </header>

      <main className="mx-auto grid grid-cols-1 w-full max-w-6xl flex-1 gap-8 px-4 pb-48 pt-6 sm:px-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14 lg:pt-12">
        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={ejercicio.id}
            initial={reducir ? { opacity: 0 } : { opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reducir ? { opacity: 0 } : { opacity: 0, x: -40 }}
            transition={{ type: "spring", stiffness: 300, damping: 32 }}
            className="grid grid-cols-1 gap-8 lg:col-span-2 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14"
          >
            <div className="lg:pt-6">
              <p className="numeros font-display text-lg font-bold text-tinta-suave">
                {modulo.titulo}{" "}
                <span className="text-tinta-tenue">
                  ({indice + 1} de {ejercicios.length})
                </span>
              </p>
              <h1 lang="en" className="ancho-90 mt-3 text-[clamp(1.52rem,2.58vw,1.98rem)] font-semibold leading-[1.04]">
                {ejercicio.pregunta}
              </h1>
              <p className="mt-4 text-tinta-suave">
                {modulo.tema_gramatical}, nivel {ETIQUETA_DIFICULTAD[modulo.nivel_dificultad].toLowerCase()}
              </p>
              <div className="mt-8 hidden lg:block">
                <Aguila tamano={128} animo={animo} decorativa />
              </div>
            </div>

            <div role="radiogroup" aria-label="Opciones" className="grid content-center gap-3">
              {ejercicio.opciones.map((opcion, i) => {
                const marcada = eleccion === opcion;
                const estado = !resultado
                  ? marcada
                    ? "elegida"
                    : "normal"
                  : marcada
                    ? resultado.es_correcto
                      ? "correcta"
                      : "fallida"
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
                            ? { scale: [1, 1.06, 1] }
                            : estado === "elegida"
                              ? { scale: [1, 0.97, 1.02, 1] }
                              : { x: 0, scale: 1 }
                    }
                    transition={{ duration: 0.38 }}
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={marcada}
                      disabled={Boolean(resultado) || enviando}
                      onClick={() => setEleccion(opcion)}
                      className={unir(
                        "tactil flex min-h-[4.25rem] w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-[1.12rem] font-bold disabled:cursor-default",
                        estado === "normal" && "bg-tarjeta",
                        estado === "elegida" &&
                          "bg-cobalto-claro ring-[3px] ring-inset ring-cobalto [--hondo:var(--color-cobalto)]",
                        estado === "correcta" && "bg-menta [--hondo:var(--color-menta-hondo)]",
                        estado === "fallida" && "bg-error text-white [--hondo:var(--color-error-hondo)]",
                        estado === "apagada" && "bg-tarjeta text-tinta-tenue opacity-70"
                      )}
                    >
                      <span className="numeros grid size-8 shrink-0 place-items-center rounded-lg bg-papel text-[0.95rem]">
                        {i + 1}
                      </span>
                      <span lang="en" className="flex-1">
                        {opcion}
                      </span>
                    </button>
                  </motion.div>
                );
              })}
              {error && (
                <p role="alert" className="rounded-2xl bg-error-claro px-4 py-3 font-bold text-error-hondo">
                  {error}
                </p>
              )}
            </div>
          </motion.section>
        </AnimatePresence>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40">
        <AnimatePresence initial={false} mode="wait">
          {!resultado ? (
            <motion.div
              key="comprobar"
              initial={reducir ? { opacity: 0 } : { y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reducir ? { opacity: 0 } : { y: 40, opacity: 0 }}
              className="border-t-2 border-tinta/5 bg-(--e-claro)"
            >
              <div className="mx-auto flex max-w-6xl justify-end px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8">
                <Boton tono="etapa" tamano="lg" onClick={() => void comprobar()} disabled={eleccion === null || enviando}>
                  {enviando ? "Comprobando…" : "Comprobar"}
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
              className={unir("rounded-t-3xl shadow-alta", resultado.es_correcto ? "bg-menta-claro" : "bg-error-claro")}
            >
              <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-end sm:justify-between sm:px-8">
                <div className="flex items-start gap-4">
                  <span
                    className={unir(
                      "grid size-14 shrink-0 place-items-center rounded-full",
                      resultado.es_correcto ? "bg-menta" : "bg-error text-white"
                    )}
                  >
                    <Icono nombre={resultado.es_correcto ? "check" : "x"} tamano={30} grosor={3} />
                  </span>
                  <div className="max-w-2xl">
                    <p className="font-display text-2xl font-semibold">
                      {resultado.es_correcto ? "¡Correcto!" : "Esta no era."}
                    </p>
                    <p className="numeros mt-1 text-[1.02rem] text-tinta-suave">
                      {resultado.es_correcto
                        ? !libre && resultado.xp_ganado > 0
                          ? `+${resultado.xp_ganado} XP. Vas en el nivel ${resultado.nivel}.`
                          : seguidos >= 3
                            ? `${seguidos} seguidas. Vas muy bien.`
                            : "Sigue así."
                        : (resultado.explicacion_error ?? "Revisa la pregunta con calma y sigue.")}
                    </p>
                  </div>
                </div>
                <Boton
                  tono={resultado.es_correcto ? "menta" : "error"}
                  tamano="lg"
                  onClick={siguiente}
                  autoFocus
                  className="shrink-0"
                >
                  {indice + 1 >= ejercicios.length ? "Terminar" : "Continuar"}
                </Boton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
