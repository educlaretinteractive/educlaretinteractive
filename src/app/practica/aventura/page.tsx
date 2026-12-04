"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePerfil } from "@/lib/usePerfil";
import { useAjustesClaret } from "@/lib/configuracion";
import { useAlmacen } from "@/lib/almacen";
import Header from "@/components/Header";
import {
  Boton,
  Etiqueta,
  Icono,
  MascotaClaret,
  Tarjeta,
  type NombreIcono,
} from "@/components/ui";
import {
  BarraAnimada,
  ElementoEscalonado,
  EntradaEscalonada,
  IndicadorCompartido,
} from "@/components/motion";
import {
  esRespuestaCorrecta,
  normalizarRespuesta,
  obtenerSecciones,
  type EjercicioExtendido,
  type SeccionExtendida,
  type TipoEjercicioExtendido,
} from "@/lib/contenidoExtendido";

const CLAVE_REGISTROS_PRACTICA = "educlaret_practica_aventura_registros";

interface RegistroPractica {
  veces: number;
  aciertos: number;
  total: number;
  ultima: string;
}

type RegistrosPractica = Record<string, RegistroPractica>;
const REGISTROS_VACIOS: RegistrosPractica = {};

function parsearRegistros(raw: string): RegistrosPractica {
  try {
    const valor: unknown = JSON.parse(raw);
    if (!valor || typeof valor !== "object" || Array.isArray(valor)) return REGISTROS_VACIOS;
    const resultado: RegistrosPractica = {};
    for (const [clave, item] of Object.entries(valor as Record<string, unknown>)) {
      if (!item || typeof item !== "object") continue;
      const r = item as Partial<RegistroPractica>;
      if (
        typeof r.veces === "number" &&
        typeof r.aciertos === "number" &&
        typeof r.total === "number" &&
        typeof r.ultima === "string"
      ) {
        resultado[clave] = {
          veces: r.veces,
          aciertos: r.aciertos,
          total: r.total,
          ultima: r.ultima,
        };
      }
    }
    return resultado;
  } catch {
    return REGISTROS_VACIOS;
  }
}

const ETIQUETA_TIPO: Record<TipoEjercicioExtendido, string> = {
  opcion_multiple: "Elige la respuesta",
  escribir: "Escribe en inglés",
  escuchar: "Escucha y responde",
  hablar: "Practica hablando",
};

/** Etiqueta corta con icono para las tarjetas del catálogo. */
const TIPO_CORTO: Record<TipoEjercicioExtendido, { texto: string; icono: NombreIcono }> = {
  opcion_multiple: { texto: "Opción múltiple", icono: "ruta" },
  escribir: { texto: "Escritura", icono: "libro" },
  escuchar: { texto: "Audio", icono: "volumen" },
  hablar: { texto: "Speaking", icono: "usuario" },
};

const CATALOGO: SeccionExtendida[] = Array.from({ length: 8 }, (_, i) => obtenerSecciones(i + 1)).flat();
const TOTAL_EJERCICIOS = CATALOGO.reduce((suma, seccion) => suma + seccion.ejercicios.length, 0);

function crearPrngLocal(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado += 0x6d2b79f5;
    let valor = estado;
    valor = Math.imul(valor ^ (valor >>> 15), valor | 1);
    valor ^= valor + Math.imul(valor ^ (valor >>> 7), valor | 61);
    return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296;
  };
}

function mezclarLocal<T>(elementos: readonly T[], prng: () => number): T[] {
  const copia = [...elementos];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(prng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function prepararEjercicios(
  seccion: SeccionExtendida,
  semilla: number,
  soloIds?: string[]
): EjercicioExtendido[] {
  const prng = crearPrngLocal(semilla);
  const base = soloIds?.length
    ? seccion.ejercicios.filter((ejercicio) => soloIds.includes(ejercicio.id))
    : seccion.ejercicios;
  return mezclarLocal(base, prng).map((ejercicio) =>
    ejercicio.opciones
      ? { ...ejercicio, opciones: mezclarLocal(ejercicio.opciones, prng) }
      : ejercicio
  );
}

interface RespuestaGuardada {
  valor: string;
  correcto: boolean | null;
}

export default function PracticaAventuraPage() {
  const { perfil, cargando } = usePerfil("estudiante");
  const [ajustes] = useAjustesClaret();
  const [registros, guardarRegistros] = useAlmacen<RegistrosPractica>(
    CLAVE_REGISTROS_PRACTICA,
    REGISTROS_VACIOS,
    parsearRegistros
  );

  const [etapa, setEtapa] = useState(1);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<"todas" | "pendientes" | "completadas">(
    "todas"
  );
  const [seccion, setSeccion] = useState<SeccionExtendida | null>(null);
  const [ejercicios, setEjercicios] = useState<EjercicioExtendido[]>([]);
  const [indice, setIndice] = useState(0);
  const [respuesta, setRespuesta] = useState("");
  const [resultado, setResultado] = useState<boolean | null>(null);
  const [revelado, setRevelado] = useState(false);
  const [respuestas, setRespuestas] = useState<Record<string, RespuestaGuardada>>({});
  const [aciertos, setAciertos] = useState(0);
  const [errores, setErrores] = useState(0);
  const [revisados, setRevisados] = useState(0);
  const [terminado, setTerminado] = useState(false);
  const [semilla, setSemilla] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const seccionesEtapa = useMemo(() => obtenerSecciones(etapa), [etapa]);
  const filtradas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return seccionesEtapa.filter((s) => {
      const coincideTexto =
        !texto ||
        [s.numero, s.habilidad, s.titulo, s.tema, s.nivelIngles]
          .join(" ")
          .toLowerCase()
          .includes(texto);
      const completada = Boolean(registros[s.id]);
      const coincideEstado =
        filtroEstado === "todas" ||
        (filtroEstado === "completadas" ? completada : !completada);
      return coincideTexto && coincideEstado;
    });
  }, [seccionesEtapa, busqueda, filtroEstado, registros]);

  const completadasEtapa = seccionesEtapa.filter((s) => Boolean(registros[s.id])).length;
  const siguienteRecomendada = seccionesEtapa.find((s) => !registros[s.id])?.numero ?? 1;
  const practicadas = Object.keys(registros).length;
  const ejercicio = ejercicios[indice];
  const progreso = terminado
    ? 100
    : ejercicios.length > 0
    ? ((indice + 1) / ejercicios.length) * 100
    : 0;

  function iniciar(seccionElegida: SeccionExtendida, soloIds?: string[]) {
    const nuevaSemilla = semilla + 1;
    setSeccion(seccionElegida);
    setEjercicios(prepararEjercicios(seccionElegida, nuevaSemilla, soloIds));
    setSemilla(nuevaSemilla);
    setIndice(0);
    setRespuesta("");
    setResultado(null);
    setRevelado(false);
    setRespuestas({});
    setAciertos(0);
    setErrores(0);
    setRevisados(0);
    setTerminado(false);
    setError(null);
  }

  function volverCatalogo() {
    setSeccion(null);
    setEjercicios([]);
    setIndice(0);
    setRespuesta("");
    setResultado(null);
    setRevelado(false);
    setError(null);
  }

  function comprobar() {
    const actual = ejercicios[indice];
    if (!actual || respuesta.trim().length === 0) return;
    const correcto = esRespuestaCorrecta(actual, normalizarRespuesta(respuesta));
    setResultado(correcto);
    setRevelado(false);
    setRespuestas((prev) => ({ ...prev, [actual.id]: { valor: respuesta, correcto } }));
    if (correcto) setAciertos((n) => n + 1);
    else setErrores((n) => n + 1);
  }

  function reintentar() {
    setRespuesta("");
    setResultado(null);
    setRevelado(false);
  }

  function revelarRespuesta() {
    const actual = ejercicios[indice];
    if (!actual) return;
    setRevelado(true);
    setResultado(null);
    setRespuestas((prev) => ({ ...prev, [actual.id]: { valor: "", correcto: null } }));
    setRevisados((n) => n + 1);
  }

  function finalizar() {
    setTerminado(true);
    if (!seccion) return;
    guardarRegistros({
      ...registros,
      [seccion.id]: {
        veces: (registros[seccion.id]?.veces ?? 0) + 1,
        aciertos,
        total: ejercicios.length,
        ultima: new Date().toISOString(),
      },
    });
  }

  function siguiente() {
    if (indice + 1 >= ejercicios.length) {
      finalizar();
      return;
    }
    const siguienteIndice = indice + 1;
    setIndice(siguienteIndice);
    const guardada = respuestas[ejercicios[siguienteIndice]?.id ?? ""];
    setRespuesta(guardada?.valor ?? "");
    setResultado(guardada?.correcto ?? null);
    setRevelado(guardada?.correcto === null && Boolean(guardada));
  }

  function anterior() {
    if (indice === 0) return;
    const anteriorIndice = indice - 1;
    setIndice(anteriorIndice);
    const guardada = respuestas[ejercicios[anteriorIndice]?.id ?? ""];
    setRespuesta(guardada?.valor ?? "");
    setResultado(guardada?.correcto ?? null);
    setRevelado(guardada?.correcto === null && Boolean(guardada));
  }

  function repetir() {
    if (!seccion) return;
    const nuevaSemilla = semilla + 104729;
    setEjercicios(prepararEjercicios(seccion, nuevaSemilla));
    setSemilla(nuevaSemilla);
    setIndice(0);
    setRespuesta("");
    setResultado(null);
    setRevelado(false);
    setRespuestas({});
    setAciertos(0);
    setErrores(0);
    setRevisados(0);
    setTerminado(false);
  }

  function repasarFallos() {
    if (!seccion) return;
    const ids = Object.entries(respuestas)
      .filter(([, valor]) => valor.correcto === false)
      .map(([id]) => id);
    if (ids.length === 0) {
      setError("No hay fallos en este intento. ¡Buen trabajo!");
      return;
    }
    iniciar(seccion, ids);
  }

  function reproducirAudio() {
    const actual = ejercicios[indice];
    if (!actual || typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("Tu navegador no puede reproducir audio. Puedes ver la respuesta.");
      return;
    }
    try {
      const utterance = new SpeechSynthesisUtterance(actual.audioTexto ?? actual.respuestaCorrecta);
      utterance.lang = "en-US";
      utterance.rate = 0.9;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
      setError(null);
    } catch {
      setError("No se pudo reproducir el audio. Puedes ver la respuesta.");
    }
  }

  const reducir = useReducedMotion();

  useEffect(() => {
    const ops = ejercicio?.opciones ?? [];
    if (!ejercicio || terminado) return;
    function alTeclear(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      const enCampo = t?.tagName === "INPUT" || t?.tagName === "TEXTAREA";
      const abierta = resultado === null && !revelado;
      if (!enCampo && abierta && ops.length > 0) {
        const n = Number(e.key);
        if (n >= 1 && n <= 4 && ops[n - 1] !== undefined) setRespuesta(ops[n - 1]);
      }
      if (e.key === "Enter" && !enCampo) {
        if (abierta && respuesta.trim().length > 0) comprobar();
        else if (!abierta) siguiente();
      }
    }
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  });

  if (cargando || !perfil) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-duo-panel dark:bg-[#08090D]">
        <MascotaClaret className="h-24 w-24" />
        <p className="text-sm font-bold text-duo-muted">
          Preparando la práctica…
        </p>
      </div>
    );
  }

  const opciones = ejercicio?.opciones ?? [];
  const mostrarOpciones = Boolean(ejercicio) && opciones.length > 0;
  const mostrarInput = Boolean(ejercicio) && !mostrarOpciones;

  return (
    <div className="min-h-screen bg-duo-panel pb-24 text-duo-ink lg:pb-0 dark:bg-[#08090D] dark:text-[#F4EEF0]">
      <Header perfil={perfil} ocultarCorazones />

      {!seccion ? (
        <main className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:space-y-6 lg:py-8">
          <section
            className="relative overflow-hidden rounded-[1.75rem] border border-[#4C0C1C] p-5 text-white sm:p-7 lg:p-8"
            style={{
              backgroundImage:
                "radial-gradient(circle at 8% 0%, rgba(180,43,67,0.34), transparent 40%), radial-gradient(circle at 92% 112%, rgba(217,160,117,0.14), transparent 44%), linear-gradient(125deg, #23030A 0%, #3A0611 48%, #5A0B1A 100%)",
            }}
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.09] [background-image:linear-gradient(to_right,rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:48px_48px]" />
            <div aria-hidden="true" className="halo-lento pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#B42B43]/25 blur-3xl" />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold transition hover:bg-white/20"
                  >
                    <Icono nombre="flecha" className="h-4 w-4 rotate-180" />
                    Volver al inicio
                  </Link>
                  <Link
                    href="/practica/libres"
                    className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold transition hover:bg-white/20"
                  >
                    Temas libres
                  </Link>
                  {ajustes.audio && (
                    <Link
                      href="/practica/audio"
                      className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold transition hover:bg-white/20"
                    >
                      <Icono nombre="volumen" className="h-4 w-4" />
                      Ejercicios de audio
                    </Link>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Etiqueta color="bg-[#D9A075] text-[#2A130A]">Práctica aventura</Etiqueta>
                  <Etiqueta color="bg-white/12 text-white">Sin XP</Etiqueta>
                  <Etiqueta color="bg-white/12 text-white">Sin vidas</Etiqueta>
                </div>
                <h1 className="titulo-editorial text-[1.9rem] leading-tight sm:text-4xl">
                  Repasa todo el camino, a tu ritmo
                </h1>
                <p className="max-w-2xl text-sm font-normal leading-relaxed text-[#E9C3A4]/90">
                  Las mismas estrellas y los mismos ejercicios de Aprender, pero sin presión:
                  equivócate cuantas veces quieras, vuelve a intentarlo y revisa la explicación.
                </p>
              </div>
              <MascotaClaret feliz className="h-28 w-28 shrink-0 self-center sm:h-32 sm:w-32" />
            </div>

            <div className="relative mt-5 grid gap-2 border-t border-white/12 pt-5 sm:grid-cols-3">
              {[
                { valor: CATALOGO.length, texto: "estrellas disponibles" },
                { valor: TOTAL_EJERCICIOS.toLocaleString("es-ES"), texto: "ejercicios para practicar" },
                { valor: practicadas, texto: "estrellas ya practicadas" },
              ].map((dato) => (
                <div
                  key={dato.texto}
                  className="rounded-lg border border-white/12 bg-black/20 px-3 py-2"
                >
                  <p className="text-lg font-bold leading-none tabular-nums">{dato.valor}</p>
                  <p className="mt-1 text-[10px] font-semibold text-[#E9C3A4]/80">
                    {dato.texto}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <Tarjeta className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <h2 className="titulo-editorial text-lg text-duo-ink dark:text-white">
                  Elige una etapa
                </h2>
                <p className="mt-0.5 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                  50 estrellas por etapa · 16 ejercicios por estrella
                </p>
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[21rem]">
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar habilidad o tema…"
                  aria-label="Buscar habilidad o tema"
                  className="entrada-amigable w-full min-w-0 rounded-xl border-2 border-b-4 border-duo-line bg-white px-3 py-2 text-sm font-bold text-duo-ink outline-none focus:border-duo-blue dark:border-white/10 dark:bg-[#0E1119] dark:text-white"
                />
                <div
                  role="group"
                  aria-label="Filtrar estrellas por estado"
                  className="grid grid-cols-3 gap-1 rounded-xl border-2 border-duo-line bg-duo-panel p-1 dark:border-white/10 dark:bg-[#141824]"
                >
                  {(
                    [
                      ["todas", "Todas"],
                      ["pendientes", "Pendientes"],
                      ["completadas", "Completadas"],
                    ] as const
                  ).map(([valor, texto]) => (
                    <button
                      key={valor}
                      type="button"
                      onClick={() => setFiltroEstado(valor)}
                      aria-pressed={filtroEstado === valor}
                      className={`relative truncate rounded-lg px-2 py-1.5 text-xs font-semibold uppercase tracking-normal transition sm:text-[10px] sm:tracking-wide ${
                        filtroEstado === valor
                          ? "bg-[#B81D38] text-white"
                          : "text-duo-muted hover:bg-white hover:text-duo-ink dark:text-[#A28E96] dark:hover:bg-[#1A1F2B] dark:hover:text-white"
                      }`}
                    >
                      <span className="relative z-10">{texto}</span>
                      {filtroEstado === valor && (
                        <IndicadorCompartido
                          id="ind-aventura-filtro"
                          className="absolute inset-x-1 -bottom-[2px] h-[3px] bg-duo-yellow"
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-2 pr-4 [scrollbar-width:thin]">
              {Array.from({ length: 8 }, (_, i) => i + 1).map((numero) => {
                const hechasEtapa = Object.keys(registros).filter((id) =>
                  id.startsWith(`e${numero}-s`)
                ).length;
                return (
                  <button
                    key={numero}
                    type="button"
                    onClick={() => setEtapa(numero)}
                    className={`flex min-w-[176px] shrink-0 snap-start flex-col gap-1.5 rounded-xl border-2 border-b-4 px-3 py-2 text-left transition ${
                      etapa === numero
                        ? "border-[#5C0A1B] bg-[#B81D38] text-white"
                        : "border-duo-line bg-white text-duo-muted hover:border-claret-500 hover:text-duo-ink dark:border-white/10 dark:bg-[#141824] dark:text-[#D9CDD2]"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2 whitespace-nowrap text-xs font-bold">
                      <span>
                        Etapa {numero} · {obtenerSecciones(numero)[0]?.nivelIngles}
                      </span>
                      <span className="shrink-0 text-[10px] tabular-nums opacity-80">
                        {hechasEtapa}/50
                      </span>
                    </span>
                    <span
                      className={`block h-1 overflow-hidden rounded-full ${
                        etapa === numero ? "bg-white/25" : "bg-duo-line dark:bg-[#1A1F2B]"
                      }`}
                    >
                      <span
                        className="block h-full rounded-full bg-duo-yellow transition-all duration-500"
                        style={{ width: `${(hechasEtapa / 50) * 100}%` }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
              Etapa {etapa} · {completadasEtapa}/50 estrellas practicadas · recomendada: estrella{" "}
              {siguienteRecomendada}
            </p>

            <EntradaEscalonada className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {filtradas.map((item) => {
                const registro = registros[item.id];
                const completada = Boolean(registro);
                const recomendada = !completada && item.numero === siguienteRecomendada;
                const tipos = Array.from(new Set(item.ejercicios.map((ej) => ej.tipo)));
                const tipo = TIPO_CORTO[tipos[0] ?? "opcion_multiple"];
                return (
                  <ElementoEscalonado key={item.id} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => iniciar(item)}
                    className={`bento-card group relative flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border-2 border-b-4 p-3 text-left transition active:translate-y-0.5 active:border-b-2 ${
                      completada
                        ? "border-[#C98E12] bg-[#FFF4D6] dark:border-[#C98E12]/60 dark:bg-[#2A2108]"
                        : recomendada
                        ? "border-[#B81D38] bg-[#FDF2F4] dark:border-[#B81D38] dark:bg-[#B81D38]/15"
                        : "border-duo-line bg-duo-panel/60 dark:border-white/10 dark:bg-[#141824]/40"
                    }`}
                  >
                    <span aria-hidden="true" className="bento-brillo pointer-events-none absolute inset-0" />
                    <span
                      className={`relative z-10 flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-b-4 ${
                        completada
                          ? "border-[#C98E12] bg-[#F5B82E] text-[#3A0611]"
                          : recomendada
                          ? "border-[#5C0A1B] bg-[#B81D38] text-white"
                          : "border-duo-line bg-white text-duo-muted dark:border-white/10 dark:bg-[#141824] dark:text-[#D9CDD2]"
                      }`}
                    >
                      <span className="text-xs font-semibold uppercase leading-none opacity-90">
                        Estrella
                      </span>
                      <span className="text-xl font-bold leading-tight">{item.numero}</span>
                      {completada && (
                        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#16A34A] text-white">
                          <Icono nombre="check" className="h-3 w-3" />
                        </span>
                      )}
                    </span>
                    <span className="relative z-10 min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-xs font-semibold text-duo-ink dark:text-white">
                          Estrella {item.numero}
                        </span>
                        {completada ? (
                          <span className="rounded-md bg-[#F5B82E] px-1.5 py-0.5 text-xs font-extrabold uppercase text-[#3A0611]">
                            Completada
                          </span>
                        ) : recomendada ? (
                          <span className="rounded-md bg-[#B81D38] px-1.5 py-0.5 text-xs font-semibold uppercase text-white">
                            En curso
                          </span>
                        ) : (
                          <span className="rounded-md bg-duo-line px-1.5 py-0.5 text-xs font-semibold uppercase text-duo-muted dark:bg-[#1A1F2B] dark:text-[#D9CDD2]">
                            Pendiente
                          </span>
                        )}
                      </span>
                      <span className="mt-1.5 block line-clamp-2 text-sm font-bold leading-snug text-duo-ink dark:text-white">
                        {item.habilidad}
                      </span>
                      <span className="mt-0.5 block line-clamp-2 text-xs font-semibold leading-snug text-duo-muted dark:text-[#A28E96]">
                        {item.titulo}
                      </span>
                      <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                        <span className="inline-flex items-center gap-1 rounded-md bg-white/70 px-1.5 py-0.5 dark:bg-[#1A1F2B]/70">
                          <Icono nombre={tipo.icono} className="h-3 w-3" />
                          {tipo.texto}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="whitespace-nowrap">
                          {item.nivelIngles} · {tipos.length} tipo{tipos.length === 1 ? "" : "s"}
                        </span>
                      </span>
                      {registro && (
                        <span className="mt-1.5 block text-xs font-semibold text-duo-green-dark dark:text-duo-yellow">
                          Practicada · {registro.aciertos}/{registro.total} aciertos
                        </span>
                      )}
                    </span>
                    <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-duo-ink shadow-sm transition-transform duration-200 group-hover:translate-x-1 group-hover:bg-duo-yellow dark:bg-[#1A1F2B] dark:text-white">
                      <Icono nombre="flecha" className="h-4 w-4" />
                    </span>
                  </button>
                  </ElementoEscalonado>
                );
              })}
            </EntradaEscalonada>

            {filtradas.length === 0 && (
              <p className="py-8 text-center text-sm font-bold text-duo-muted dark:text-[#A28E96]">
                {filtroEstado === "todas"
                  ? `No encontramos estrellas con “${busqueda}”. Prueba con otra palabra.`
                  : `No hay estrellas ${filtroEstado} en esta etapa con ese filtro.`}
              </p>
            )}
          </Tarjeta>
        </main>
      ) : (
        <>
          <div className="border-b border-duo-line px-4 py-3 dark:border-white/10">
            <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={volverCatalogo}
                aria-label="Salir de la práctica"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-duo-muted transition hover:bg-duo-panel dark:hover:bg-white/5"
              >
                <Icono nombre="x" />
              </button>
              <BarraAnimada
                valor={progreso}
                color="bg-duo-blue"
                className="min-w-0 flex-1 basis-24"
              />
              <Etiqueta color="bg-duo-blue/15 text-duo-blue-dark dark:text-duo-blue">
                Sin XP · Sin vidas
              </Etiqueta>
            </div>
          </div>

          <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 pb-52 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="titulo-editorial truncate text-lg text-duo-ink dark:text-white">
                  {seccion.titulo}
                </h1>
                <p className="text-xs font-bold text-duo-muted dark:text-[#A28E96]">
                  {seccion.habilidad} · {seccion.tema} · {seccion.nivelIngles}
                </p>
              </div>
              <Etiqueta color="bg-duo-green/15 text-duo-green-dark dark:text-duo-green">
                Práctica libre
              </Etiqueta>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-2xl border border-duo-yellow bg-duo-yellow/15 px-4 py-3 text-xs font-bold text-[#5A2A14] dark:text-duo-yellow"
              >
                {error}
              </p>
            )}

            {terminado ? (
              <Tarjeta className="space-y-5 text-center">
                <MascotaClaret feliz className="mx-auto h-40 w-40" />
                <Etiqueta color="bg-duo-blue/15 text-duo-blue-dark dark:text-duo-blue">
                  Práctica terminada
                </Etiqueta>
                <h2 className="titulo-editorial text-2xl text-duo-ink dark:text-white">
                  {aciertos} aciertos · {errores} errores · {revisados} revisados
                </h2>
                <p className="text-sm font-semibold text-duo-muted dark:text-[#D9CDD2]">
                  No ganaste ni perdiste XP. Repite la estrella con otro orden o repasa solo los fallos.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Boton onClick={repetir}>Repetir con nuevo orden</Boton>
                  <Boton variante="morado" onClick={repasarFallos}>
                    Repasar fallos
                  </Boton>
                  <Boton variante="fantasma" onClick={volverCatalogo}>
                    Elegir otra estrella
                  </Boton>
                </div>
              </Tarjeta>
            ) : (
              ejercicio && (
                <section>
                  <p className="mb-3 text-xs font-extrabold text-duo-muted dark:text-[#A28E96]">
                    Ejercicio {indice + 1} de {ejercicios.length} · {ETIQUETA_TIPO[ejercicio.tipo]}
                  </p>
                  <h2 className="titulo-editorial rounded-3xl border-2 border-duo-line bg-white p-6 text-xl leading-snug text-duo-ink shadow-[0_5px_0_var(--color-duo-line)] sm:p-8 sm:text-2xl dark:border-white/10 dark:bg-[#0E1119] dark:text-white dark:shadow-[0_5px_0_rgba(0,0,0,0.35)]">
                    {ejercicio.enunciado}
                  </h2>
                  {ejercicio.contexto && (
                    <p className="mt-3 rounded-2xl border border-duo-line bg-duo-panel px-4 py-3 text-sm font-semibold text-duo-ink dark:border-white/10 dark:bg-[#0E1119] dark:text-[#EFE7EA]">
                      {ejercicio.contexto}
                    </p>
                  )}

                  {ejercicio.tipo === "escuchar" && (
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <Boton variante="azul" onClick={reproducirAudio}>
                        <Icono nombre="libro" className="h-4 w-4" />
                        Reproducir audio
                      </Boton>
                      <button
                        type="button"
                        onClick={revelarRespuesta}
                        className="text-xs font-bold text-duo-muted underline underline-offset-2 hover:text-duo-ink dark:hover:text-white"
                      >
                        Ver respuesta
                      </button>
                    </div>
                  )}

                  {mostrarOpciones && (
                    <div className="mt-6 grid gap-3" role="radiogroup" aria-label="Opciones de respuesta">
                      {opciones.map((op, i) => {
                        const activa = respuesta === op;
                        let estilo =
                          "border-duo-line bg-white text-duo-ink hover:border-[#B81D38]/50 hover:bg-[#FDF2F4] active:translate-y-0.5 active:border-b-2 dark:border-white/10 dark:bg-[#0E1119] dark:text-white dark:hover:bg-white/5";
                        if (activa && resultado === null && !revelado) {
                          estilo = "border-[#B81D38] bg-[#FDF2F4] text-[#7A1026] dark:bg-[#B81D38]/15 dark:text-[#F0A3B0]";
                        }
                        if (revelado && op === ejercicio.respuestaCorrecta) {
                          estilo = "border-[#16A34A] bg-[#ECFDF3] text-[#0B5A27] dark:bg-[#16A34A]/15 dark:text-[#86EFAC]";
                        }
                        if (activa && resultado === true) {
                          estilo = "border-[#16A34A] bg-[#ECFDF3] text-[#0B5A27] dark:bg-[#16A34A]/15 dark:text-[#86EFAC]";
                        }
                        if (activa && resultado === false) {
                          estilo = "border-[#B81D38] bg-[#FDF2F4] text-[#7A1026] dark:bg-[#B81D38]/15 dark:text-[#E38A98]";
                        }
                        return (
                          <button
                            key={`${op}-${i}`}
                            type="button"
                            role="radio"
                            aria-checked={activa}
                            disabled={resultado !== null || revelado}
                            onClick={() => setRespuesta(op)}
                            className={`flex items-center gap-3 rounded-2xl border-2 border-b-4 px-4 py-4 text-left text-sm font-extrabold transition disabled:cursor-default ${estilo}`}
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-current text-xs font-extrabold opacity-70">
                              {i + 1}
                            </span>
                            {op}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {mostrarInput && (
                    <input
                      type="text"
                      value={respuesta}
                      onChange={(e) => setRespuesta(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && resultado === null && !revelado) comprobar();
                      }}
                      disabled={resultado !== null || revelado}
                      placeholder="Escribe tu respuesta en inglés"
                      aria-label="Tu respuesta"
                      className="mt-5 w-full rounded-2xl border-2 border-b-4 border-duo-line bg-white px-4 py-3.5 text-sm font-bold text-duo-ink outline-none transition focus:border-duo-blue disabled:cursor-default dark:border-white/10 dark:bg-[#0E1119] dark:text-white"
                    />
                  )}

                  {ejercicio.tipo === "hablar" && (
                    <button
                      type="button"
                      onClick={revelarRespuesta}
                      className="mt-5 text-xs font-bold text-duo-muted underline underline-offset-2 hover:text-duo-ink dark:hover:text-white"
                    >
                      Ver respuesta y practicar
                    </button>
                  )}

                </section>
              )
            )}
          </main>

          {!terminado && ejercicio && (
            <div className="fixed inset-x-0 bottom-0 z-40">
              <AnimatePresence mode="wait" initial={false}>
                {resultado === null && !revelado ? (
                  <motion.div
                    key="comprobar"
                    exit={reducir ? undefined : { opacity: 0 }}
                    className="border-t-2 border-duo-line bg-[#FAF7F2]/95 px-4 py-3 dark:border-white/10 dark:bg-[#08090D]/95"
                  >
                    <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={anterior}
                        disabled={indice === 0}
                        className="text-xs font-bold text-duo-muted transition hover:text-duo-ink disabled:opacity-40 dark:hover:text-white"
                      >
                        ← Anterior
                      </button>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={revelarRespuesta}
                          className="text-xs font-bold text-duo-muted underline underline-offset-2 hover:text-duo-ink dark:hover:text-white"
                        >
                          Ver respuesta
                        </button>
                        <button
                          type="button"
                          onClick={comprobar}
                          disabled={respuesta.trim().length === 0}
                          className="min-h-[48px] rounded-2xl border-2 border-b-4 border-[#C98E12] bg-[#F5B82E] px-8 text-sm font-extrabold text-[#3A0611] transition active:translate-y-0.5 active:border-b-2 disabled:cursor-not-allowed disabled:border-duo-line disabled:bg-duo-panel disabled:text-duo-muted dark:disabled:border-white/10 dark:disabled:bg-white/5"
                        >
                          Comprobar
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={revelado ? "revelada" : resultado ? "ok" : "mal"}
                    role="status"
                    initial={reducir ? false : { y: 96, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={reducir ? undefined : { y: 96, opacity: 0 }}
                    transition={reducir ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 28 }}
                    className={`border-t-4 px-4 py-4 ${
                      resultado && !revelado
                        ? "border-[#0F7A35] bg-[#ECFDF3] text-[#0B5A27] dark:bg-[#0B2A17] dark:text-[#86EFAC]"
                        : "border-[#B81D38] bg-[#FDF2F4] text-[#7A1026] dark:bg-[#2A0B12] dark:text-[#F0A3B0]"
                    }`}
                  >
                    <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <motion.span
                          initial={reducir ? false : { scale: 0.4 }}
                          animate={{ scale: 1 }}
                          transition={reducir ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 14 }}
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-b-4 text-white ${
                            resultado && !revelado ? "border-[#0F7A35] bg-[#16A34A]" : "border-[#5C0A1B] bg-[#B81D38]"
                          }`}
                        >
                          <Icono nombre={resultado && !revelado ? "check" : "x"} className="h-6 w-6" />
                        </motion.span>
                        <div className="min-w-0">
                          <p className="text-base font-extrabold">
                            {revelado
                              ? "Respuesta revisada"
                              : resultado
                              ? "¡Correcto!"
                              : "Casi · sin penalización"}
                          </p>
                          {resultado && !revelado ? (
                            <p className="mt-0.5 text-sm font-semibold">Buen trabajo, sigue así.</p>
                          ) : (
                            <>
                              <p className="mt-0.5 text-sm font-semibold">
                                Respuesta correcta:{" "}
                                <span className="font-extrabold">{ejercicio.respuestaCorrecta}</span>
                              </p>
                              {ejercicio.explicacion && (
                                <p className="mt-1 text-xs font-semibold">{ejercicio.explicacion}</p>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {resultado === false && !revelado && (
                          <button
                            type="button"
                            onClick={reintentar}
                            className="min-h-[48px] rounded-2xl border-2 border-b-4 border-duo-line bg-white px-5 text-sm font-extrabold text-duo-ink transition active:translate-y-0.5 active:border-b-2 dark:border-white/10 dark:bg-[#141824] dark:text-white"
                          >
                            Intentar de nuevo
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={siguiente}
                          autoFocus
                          className={`min-h-[48px] rounded-2xl border-2 border-b-4 px-8 text-sm font-extrabold text-white transition active:translate-y-0.5 active:border-b-2 ${
                            resultado && !revelado
                              ? "border-[#0F7A35] bg-[#16A34A]"
                              : "border-[#5C0A1B] bg-[#B81D38]"
                          }`}
                        >
                          {indice + 1 < ejercicios.length ? "Continuar" : "Terminar"}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </>
      )}
    </div>
  );
}
