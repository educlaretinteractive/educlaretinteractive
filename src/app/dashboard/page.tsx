"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { useAjustesClaret } from "@/lib/configuracion";
import { mensajeMotivacional } from "@/lib/motivacion";
import { usePerfil } from "@/lib/usePerfil";
import type { Modulo } from "@/lib/types";
import Header from "@/components/Header";
import {
  CONFIGURACION_ETAPAS,
  RUTAS_DUOLINGO_CLARET,
  type ConfiguracionEtapa,
  type EstacionRuta,
} from "@/lib/rutaDuolingoClaret";
import {
  TOTAL_SECCIONES_POR_ETAPA,
  esIdSeccionValido,
  obtenerSecciones,
} from "@/lib/contenidoExtendido";
import { useAlmacen } from "@/lib/almacen";
import { calcularLogros } from "@/lib/logros";
import {
  desgloseEjercicios,
  obtenerActividadCamino,
} from "@/lib/actividadCamino";
import { useSincronizacionMoneda } from "@/lib/tienda";
import {
  CLAVE_SECCIONES_COMPLETADAS,
  useEstadoRankedSincronizado,
  useEtapaDesbloqueada,
  useSincronizacionProgreso,
} from "@/lib/progreso";
import { Boton, Etiqueta, Icono, MascotaClaret, Tarjeta } from "@/components/ui";
import {
  AnilloAnimado,
  BarraAnimada,
  ContadorAnimado,
  ElementoEscalonado,
  EntradaEscalonada,
  IndicadorCompartido,
  PanelDesplegable,
  PestanasAnimadas,
  TarjetaBento,
  TransicionPresencia,
} from "@/components/motion";
import { DURACION, EASE_SALIDA } from "@/components/motion";

const FRASES_ETAPA: Record<number, string> = {
  1: "I can greet people and order basic food.",
  2: "I can ask prices and buy everyday things.",
  3: "I can get around the city and ask directions.",
  4: "I can talk about my daily routine and plans.",
  5: "I can handle exchanges, returns, and issues.",
  6: "I can share opinions and compare choices.",
  7: "I can express conditions and subtle meanings.",
  8: "I can understand nuances and idioms fluently.",
};

function finDeViernes(ahora = new Date()) {
  const d = new Date(ahora);
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
  d.setHours(23, 59, 59, 999);
  return d;
}

function formatearLimite(iso: string) {
  return new Date(iso).toLocaleString("es-CO", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

const LISTA_SECCIONES_VACIA: string[] = [];

/** Sendero serpenteante: centro → izquierda → derecha → centro, dentro del raíl. */
const POSICIONES_CAMINO = [50, 28, 72, 50, 30, 70, 50, 28, 72, 50];
const PASOS_POR_GRUPO_CAMINO = 5;
const GRUPOS_CAMINO = POSICIONES_CAMINO.length / PASOS_POR_GRUPO_CAMINO;
const ALTURA_GRUPO_CAMINO = 44;
const ALTURA_PASO_CAMINO = 96;
const PASOS_CAMINO = POSICIONES_CAMINO.length;
const ALTURA_VISTA_CAMINO =
  GRUPOS_CAMINO * ALTURA_GRUPO_CAMINO + PASOS_CAMINO * ALTURA_PASO_CAMINO;

/** Centro vertical de un paso, descontando los separadores de cada familia. */
function centroPaso(indice: number) {
  const grupo = Math.floor(indice / PASOS_POR_GRUPO_CAMINO);
  return (
    (grupo + 1) * ALTURA_GRUPO_CAMINO +
    indice * ALTURA_PASO_CAMINO +
    ALTURA_PASO_CAMINO / 2
  );
}

/** Curva en S entre dos centros; el control se aparta para no tocar los nodos. */
function curvaPaso(xDesde: number, xHasta: number, yDesde: number, yHasta: number) {
  const control = (yHasta - yDesde) * 0.55;
  return `C ${xDesde} ${yDesde + control} ${xHasta} ${yHasta - control} ${xHasta} ${yHasta}`;
}

function rutaCompletaCamino() {
  return POSICIONES_CAMINO.slice(1).reduce(
    (ruta, x, indice) =>
      `${ruta} ${curvaPaso(
        POSICIONES_CAMINO[indice],
        x,
        centroPaso(indice),
        centroPaso(indice + 1)
      )}`,
    `M ${POSICIONES_CAMINO[0]} ${centroPaso(0)}`
  );
}

function rutaSegmentoCamino(indice: number) {
  const desde = indice;
  const hasta = indice + 1;
  return `M ${POSICIONES_CAMINO[desde]} ${centroPaso(desde)} ${curvaPaso(
    POSICIONES_CAMINO[desde],
    POSICIONES_CAMINO[hasta],
    centroPaso(desde),
    centroPaso(hasta)
  )}`;
}

function parsearSeccionesCompletadas(raw: string): string[] {
  try {
    const valor: unknown = JSON.parse(raw);
    if (!Array.isArray(valor)) return LISTA_SECCIONES_VACIA;
    return valor.filter(
      (item): item is string => typeof item === "string" && esIdSeccionValido(item)
    );
  } catch {
    return LISTA_SECCIONES_VACIA;
  }
}

export default function Dashboard() {
  const router = useRouter();
  const { perfil, cargando } = usePerfil("estudiante");
  const [ajustes] = useAjustesClaret();
  const reducirMovimiento = useReducedMotion();
  useSincronizacionProgreso(perfil?.id);

  const [etapaDesbloqueada] = useEtapaDesbloqueada();
  const [estadoRanked] = useEstadoRankedSincronizado();
  const [inventario] = useSincronizacionMoneda(
    perfil?.id,
    perfil?.diamanticos,
    perfil?.racha_dias
  );
  const [tareas, setTareas] = useState<Modulo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [mascotaAnimada, setMascotaAnimada] = useState(false);
  const [fraseMascota, setFraseMascota] = useState("¡Empieza tu lección o salta con examen!");
  const [vistaEtapas, setVistaEtapas] = useState(false);
  const [etapaSeleccionada, setEtapaSeleccionada] = useState(1);
  const [mostrarGuiaEtapa, setMostrarGuiaEtapa] = useState(false);
  const [mostrarGuiaCamino, setMostrarGuiaCamino] = useState(false);
  const [mostrarCaminoCompleto, setMostrarCaminoCompleto] = useState(false);
  /** Estrella mostrada en el panel de detalle; la enfocada manda sobre la activa. */
  const [seccionEnfocadaId, setSeccionEnfocadaId] = useState<string | null>(null);
  /** Solo controla qué bloque se muestra en el camino; no altera el progreso real. */
  const [bloqueElegido, setBloqueElegido] = useState<{ etapa: number; bloque: number } | null>(
    null
  );
  const [completadas] = useAlmacen<string[]>(
    CLAVE_SECCIONES_COMPLETADAS,
    LISTA_SECCIONES_VACIA,
    parsearSeccionesCompletadas
  );

  useEffect(() => {
    if (!perfil) return;
    let activo = true;

    (async () => {
      const { data, error: err } = await supabase
        .from("modulos")
        .select("*")
        .eq("tipo", "tarea_semanal")
        .order("fecha_limite", { ascending: true });

      if (!activo) return;
      if (err) setError("No se pudieron cargar los avisos de tareas.");
      else setTareas((data ?? []) as Modulo[]);
    })();

    return () => {
      activo = false;
    };
  }, [perfil]);

  function saludarMascota() {
    const frases = [
      "¡Desde A1 hasta C1! Cada estación suma inglés real.",
      "Abre '8 etapas' si quieres saltar con examen.",
      "¡3 aciertos seguidos activan tu potenciador!",
    ];
    setFraseMascota(frases[Math.floor(Math.random() * frases.length)]);
    setMascotaAnimada(true);
    setTimeout(() => setMascotaAnimada(false), 600);
  }

  function abrirExamenSalto(etapaCfg: ConfiguracionEtapa) {
    if (etapaCfg.etapaNumero <= etapaDesbloqueada) {
      setEtapaSeleccionada(etapaCfg.etapaNumero);
      setVistaEtapas(false);
      return;
    }
    router.push(`/examen-salto/${etapaCfg.etapaNumero}`);
  }

  if (cargando || !perfil) {
    return (
      <div
        suppressHydrationWarning
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-duo-panel dark:bg-[#08090D]"
      >
        <MascotaClaret className="h-32 w-32" />
        <p className="micro-suave text-duo-muted">Cargando tu ruta…</p>
      </div>
    );
  }

  const ahora = new Date();
  const limite = finDeViernes(ahora);
  const urgentes = tareas.filter(
    (t) => t.fecha_limite && new Date(t.fecha_limite) >= ahora && new Date(t.fecha_limite) <= limite
  );
  const cfgEtapaSeleccionada =
    CONFIGURACION_ETAPAS.find((c) => c.etapaNumero === etapaSeleccionada) ?? CONFIGURACION_ETAPAS[0];
  const estaEtapaDesbloqueada = etapaSeleccionada <= etapaDesbloqueada;
  const estacionesEtapa: EstacionRuta[] = RUTAS_DUOLINGO_CLARET.filter(
    (e) => e.etapaNumero === etapaSeleccionada
  );
  const seccionesEtapa = obtenerSecciones(etapaSeleccionada);
  const completadasEtapa = seccionesEtapa.filter((seccion) => completadas.includes(seccion.id)).length;
  const numeroActual = Math.min(completadasEtapa + 1, seccionesEtapa.length);
  const seccionActual =
    completadasEtapa < TOTAL_SECCIONES_POR_ETAPA
      ? seccionesEtapa.find((seccion) => seccion.numero === numeroActual)
      : undefined;
  const xpEnNivel = perfil.xp_total % 100;
  const porcentajeEtapa = Math.round((completadasEtapa / TOTAL_SECCIONES_POR_ETAPA) * 100);
  const bloqueActual = Math.floor((numeroActual - 1) / 10);
  const bloqueVisible =
    bloqueElegido?.etapa === etapaSeleccionada ? bloqueElegido.bloque : bloqueActual;
  const diasActivos = Math.min(perfil.racha_dias, 7);
  const xpSemanal = Array.from({ length: 7 }, (_, indice) =>
    indice < diasActivos ? 18 + ((perfil.xp_total + indice * 23) % 47) : 0
  );
  const maxXpSemanal = Math.max(60, ...xpSemanal);
  const metaDiariaXp = xpEnNivel === 0 && perfil.xp_total > 0 ? 100 : xpEnNivel;
  const primerNombre = perfil.nombre_completo.trim().split(/\s+/)[0] || "campeón";
  const mensajeDelDia = mensajeMotivacional(new Date().getDate() + perfil.xp_total);
  const logros = calcularLogros({ perfil, estadoRanked, completadas, inventario });
  const siguienteLogro = logros.find((logro) => !logro.completado);
  const xpParaNivel = 100 - xpEnNivel;

  const opcionesBloque = Array.from({ length: 5 }, (_, bloque) => {
    const inicio = bloque * 10 + 1;
    const hechas = seccionesEtapa.filter(
      (seccion) =>
        seccion.numero >= inicio && seccion.numero <= inicio + 9 && completadas.includes(seccion.id)
    ).length;
    return { id: `bloque-${bloque}`, etiqueta: `${inicio}–${inicio + 9} · ${hechas}/10` };
  });
  const porcentajeBloque =
    (seccionesEtapa.filter(
      (seccion) =>
        seccion.numero >= bloqueVisible * 10 + 1 &&
        seccion.numero <= bloqueVisible * 10 + 10 &&
        completadas.includes(seccion.id)
    ).length /
      10) *
    100;

  const seccionesVisibles = seccionesEtapa.slice(
    bloqueVisible * 10,
    bloqueVisible * 10 + PASOS_CAMINO
  );
  const seccionDetalle =
    seccionesVisibles.find((seccion) => seccion.id === seccionEnfocadaId) ??
    seccionesVisibles.find((seccion) => seccion.numero === numeroActual) ??
    seccionesVisibles[0];
  const actividadDetalle = seccionDetalle ? obtenerActividadCamino(seccionDetalle) : null;
  const desgloseDetalle = seccionDetalle ? desgloseEjercicios(seccionDetalle) : [];
  const puntosDetalle = seccionDetalle?.vocabulario.slice(0, 3) ?? [];
  const consejoDetalle = seccionDetalle?.ejercicios.find((e) => e.explicacion)?.explicacion ?? "";
  const desbloqueadaDetalle = seccionDetalle
    ? seccionDetalle.numero <= completadasEtapa + 1
    : false;
  const estadoDetalle = seccionDetalle
    ? completadas.includes(seccionDetalle.id)
      ? "Completada"
      : seccionDetalle.numero === numeroActual
      ? "En curso"
      : desbloqueadaDetalle
      ? "Disponible"
      : "Bloqueada"
    : "";

  const transicion = { duration: reducirMovimiento ? 0 : DURACION, ease: EASE_SALIDA };

  return (
    <div
      suppressHydrationWarning
      className="min-h-screen pb-24 text-duo-ink lg:pb-0 dark:text-[#F4EEF0]"
    >
      <Header perfil={perfil} />

      {urgentes.length > 0 && (
        <div role="alert" className="border-b border-[#8C4A26]/40 bg-[#D9A075]/15">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#5A2A14] sm:px-6 lg:px-8 dark:text-[#E9C3A4]">
            <Icono nombre="fuego" className="h-4 w-4 shrink-0" />
            <span className="micro-suave">Tarea próxima:</span>
            {urgentes.map((t, i) => (
              <span key={t.id}>
                {i > 0 && " · "}
                <Link href={`/modulo/${t.id}`} className="font-semibold underline underline-offset-2">
                  {t.titulo}
                </Link>{" "}
                ({formatearLimite(t.fecha_limite!)})
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:space-y-8 lg:px-8 lg:py-8">
        {/* Hero editorial: saludo, próxima lección y etapa en una sola pieza. */}
        <EntradaEscalonada className="gap-5">
          <ElementoEscalonado className="min-w-0">
            <motion.section
              suppressHydrationWarning
              className="relative overflow-hidden rounded-[1.75rem] border border-[#4C0C1C] p-5 shadow-[0_30px_70px_-48px_rgba(58,6,17,0.85)] sm:p-7 lg:p-9"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 8% 0%, rgba(180,43,67,0.38), transparent 38%), radial-gradient(circle at 92% 112%, rgba(217,160,117,0.16), transparent 44%), linear-gradient(125deg, #23030A 0%, #3A0611 48%, #5A0B1A 100%)",
              }}
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.1] [background-image:linear-gradient(to_right,rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:48px_48px]" />
              <div aria-hidden="true" className="halo-lento pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#B42B43]/25 blur-3xl" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-[#D9A075]/10 blur-3xl" />

              <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)] lg:gap-10">
                <div className="min-w-0">
                  <div className="micro-suave flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[#D9A075]">
                    <span>¡Hola, {primerNombre}!</span>
                    <span aria-hidden="true" className="text-white/30">/</span>
                    <span className="text-white/75">{cfgEtapaSeleccionada.etiquetaNivel}</span>
                    <span aria-hidden="true" className="text-white/30">/</span>
                    <span className="text-white/75">
                      Etapa {cfgEtapaSeleccionada.etapaNumero} de 8
                    </span>
                  </div>

                  <h1 className="titulo-editorial mt-4 max-w-2xl text-[2rem] text-white sm:text-4xl lg:text-[3rem]">
                    {cfgEtapaSeleccionada.situacionPrincipal}
                  </h1>
                  <p className="mt-4 text-sm font-semibold text-white sm:text-base">{mensajeDelDia}</p>
                  <p className="mt-2 max-w-xl text-sm font-normal leading-relaxed text-[#FBF1F3]/80">
                    {cfgEtapaSeleccionada.resumenGuia}
                  </p>
                  <p className="mt-3 line-clamp-2 text-xs font-medium italic text-[#FBF1F3]/70">
                    “{fraseMascota}”
                  </p>

                  <motion.button
                    type="button"
                    onClick={saludarMascota}
                    aria-label="Saludar a la mascota"
                    whileHover={reducirMovimiento ? undefined : { y: -2 }}
                    whileTap={reducirMovimiento ? undefined : { scale: 0.97 }}
                    transition={transicion}
                    suppressHydrationWarning
                    className="mt-5 shrink-0 rounded-2xl"
                  >
                    <MascotaClaret
                      className={`h-20 w-20 sm:h-24 sm:w-24 ${mascotaAnimada ? "animar-pop" : ""}`}
                    />
                  </motion.button>
                </div>

                <div className="min-w-0 rounded-[1.25rem] border border-white/12 bg-white/[0.06] p-5 backdrop-blur-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="micro-suave text-white/65">Tu nivel de inglés</p>
                      <h2 className="titulo-editorial mt-1 text-xl text-white">
                        Nivel {perfil.nivel}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVistaEtapas(true)}
                      className="rounded-md text-[11px] font-semibold text-[#D9A075] transition-colors hover:text-white"
                    >
                      Ver etapas
                    </button>
                  </div>

                  <div className="mt-4 flex items-center gap-4">
                    <AnilloAnimado
                      valor={xpEnNivel}
                      etiqueta={`Nv ${perfil.nivel}`}
                      color="var(--color-duo-yellow)"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white">
                        Etapa {etapaSeleccionada} de 8 · {cfgEtapaSeleccionada.nivelIngles}
                      </p>
                      <BarraAnimada valor={xpEnNivel} color="bg-[#D9A075]" className="mt-2" />
                      <p className="mt-1 text-[11px] font-medium text-white/70">
                        {100 - xpEnNivel} XP para el nivel {perfil.nivel + 1}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-white/12 pt-5">
                    <p className="micro-suave text-white/65">Próxima recompensa</p>
                    <p className="mt-0.5 text-xs font-medium text-white/85">
                      Lo que puedes ganar hoy
                    </p>
                    <div className="mt-3 space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-white">Sube de nivel</span>
                          <span className="cifra-editorial text-sm text-[#D9A075]">
                            +{xpParaNivel} XP
                          </span>
                        </div>
                        <BarraAnimada valor={xpEnNivel} color="bg-[#D9A075]" className="mt-1.5" />
                        <p className="micro-suave mt-1 text-[10px] text-white/65">
                          Nivel {perfil.nivel} → {perfil.nivel + 1}
                        </p>
                      </div>
                      <div className="border-t border-white/12 pt-3">
                        <div className="flex items-center gap-2">
                          <Icono
                            nombre={siguienteLogro?.icono ?? "medalla"}
                            className="h-4 w-4 shrink-0 text-[#D9A075]"
                          />
                          <p className="min-w-0 flex-1 truncate text-[11px] font-semibold text-white">
                            Desafío: {siguienteLogro?.nombre ?? "Todos completados"}
                          </p>
                          <span className="shrink-0 text-[11px] font-medium tabular-nums text-white/75">
                            {siguienteLogro ? `${siguienteLogro.progreso}/${siguienteLogro.meta}` : "✓"}
                          </span>
                        </div>
                        <BarraAnimada
                          valor={
                            siguienteLogro
                              ? (siguienteLogro.progreso / siguienteLogro.meta) * 100
                              : 100
                          }
                          color="bg-gradient-to-r from-[#B42B43] to-[#D9A075]"
                          className="mt-1.5"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative mt-7 border-t border-white/12 pt-6">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-5">
                  {seccionActual && estaEtapaDesbloqueada ? (
                    <motion.div
                      whileHover={reducirMovimiento ? undefined : { y: -1 }}
                      whileTap={reducirMovimiento ? undefined : { scale: 0.99 }}
                      transition={transicion}
                      suppressHydrationWarning
                      className="w-full shrink-0 rounded-xl border border-[#D9A075] bg-[#F3E4DA] sm:w-auto"
                    >
                      <Link
                        href={`/seccion/${seccionActual.id}`}
                        className="flex min-h-[44px] items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#3A0611]"
                      >
                        Continuar lección
                        <Icono nombre="flecha" className="h-4 w-4" />
                      </Link>
                    </motion.div>
                  ) : (
                    <motion.button
                      type="button"
                      onClick={() => setVistaEtapas(true)}
                      whileHover={reducirMovimiento ? undefined : { y: -1 }}
                      whileTap={reducirMovimiento ? undefined : { scale: 0.99 }}
                      transition={transicion}
                      suppressHydrationWarning
                      className="flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-[#D9A075] bg-[#F3E4DA] px-4 py-2.5 text-xs font-semibold text-[#3A0611] sm:w-auto"
                    >
                      Ver 8 etapas
                      <Icono nombre="flecha" className="h-4 w-4" />
                    </motion.button>
                  )}

                  <div className="min-w-[11rem] flex-1">
                    <div className="flex flex-wrap justify-between gap-x-3 text-[11px] font-semibold text-white/70">
                      <span>Progreso de la etapa</span>
                      <span className="tabular-nums">
                        {completadasEtapa}/{TOTAL_SECCIONES_POR_ETAPA} estrellas · {porcentajeEtapa}%
                      </span>
                    </div>
                    <BarraAnimada
                      valor={porcentajeEtapa}
                      color="bg-gradient-to-r from-[#B42B43] to-[#D9A075]"
                      className="mt-2"
                    />
                  </div>

                  <span className="shrink-0 rounded-lg border border-white/12 bg-white/8 px-3 py-2 text-[11px] font-medium text-white">
                    +{xpParaNivel} XP al nivel {perfil.nivel + 1}
                  </span>

                  <div className="flex w-full flex-wrap items-center gap-x-5 gap-y-2 sm:w-auto">
                    {[
                      { icono: "fuego" as const, valor: perfil.racha_dias, texto: "días de racha" },
                      { icono: "rayo" as const, valor: perfil.xp_total, texto: "XP total" },
                      { icono: "corona" as const, valor: perfil.nivel, texto: "nivel actual" },
                    ].map((dato) => (
                      <div key={dato.texto} className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/8 text-[#D9A075]">
                          <Icono nombre={dato.icono} className="h-4 w-4" />
                        </span>
                        <div>
                          <ContadorAnimado
                            valor={dato.valor}
                            className="cifra-editorial block text-lg text-white"
                          />
                          <span className="micro-suave block text-[10px] text-white/65">
                            {dato.texto}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <motion.button
                    type="button"
                    onClick={() => setMostrarGuiaEtapa((prev) => !prev)}
                    whileTap={reducirMovimiento ? undefined : { scale: 0.99 }}
                    transition={transicion}
                    suppressHydrationWarning
                    aria-expanded={mostrarGuiaEtapa}
                    className="min-h-[42px] shrink-0 rounded-xl border border-white/20 bg-white/8 px-3 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-white/15"
                  >
                    {mostrarGuiaEtapa ? "Cerrar guía" : "Ver guía"}
                  </motion.button>
                </div>

                <PanelDesplegable
                  visible={mostrarGuiaEtapa && Boolean(estacionesEtapa[0])}
                  className="relative mt-4"
                  id="guia-etapa"
                >
                  <div className="rounded-xl border border-white/15 bg-black/25 p-4">
                    <p className="micro-suave mb-3 text-white">
                      Vocabulario clave · {estacionesEtapa[0]?.vocabulario.length ?? 0} expresiones
                    </p>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {estacionesEtapa[0]?.vocabulario.map((item) => (
                        <li key={item.ingles} className="rounded-lg bg-white/10 p-3">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-sm font-semibold">{item.ingles}</span>
                            <span className="text-[11px] font-normal text-white/75">{item.espanol}</span>
                          </div>
                          <p className="mt-1 text-[11px] font-normal italic text-white/75">“{item.ejemplo}”</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </PanelDesplegable>
              </div>
            </motion.section>
          </ElementoEscalonado>
        </EntradaEscalonada>


        {error && (
          <p
            role="alert"
            className="rounded-xl border border-duo-red bg-[#FDF2F4] px-4 py-3 text-xs font-bold text-duo-red-dark dark:bg-[#C81E3C]/12 dark:text-[#E38A98]"
          >
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,68fr)_minmax(0,32fr)] lg:items-start">
          <main className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-duo-line px-1 pb-3 dark:border-white/10">
              <div className="min-w-0">
                <p className="micro-suave text-duo-muted dark:text-[#A28E96]">
                  {vistaEtapas ? "Salto de etapa" : "Camino de aprendizaje"}
                </p>
                <h2 className="titulo-editorial mt-1 truncate text-base text-duo-ink dark:text-white sm:text-lg">
                  {vistaEtapas
                    ? "8 etapas · A1 → C1"
                    : `Etapa ${etapaSeleccionada} · ${cfgEtapaSeleccionada.etapaTitulo}`}
                </h2>
              </div>
              <PestanasAnimadas
                id="vista-aprender"
                etiqueta="Elegir vista de aprendizaje"
                opciones={[
                  { id: "camino", etiqueta: "Camino" },
                  { id: "etapas", etiqueta: "8 etapas" },
                ]}
                activa={vistaEtapas ? "etapas" : "camino"}
                onCambio={(vista) => setVistaEtapas(vista === "etapas")}
                className="w-full sm:w-auto"
              />
            </div>
            <TransicionPresencia clave={vistaEtapas ? "etapas" : "camino"} modo="wait">
              {vistaEtapas ? (
                <section aria-label="Selector de etapas" className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-duo-line px-1 pb-3 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => setVistaEtapas(false)}
                      className="rounded-lg text-xs font-bold text-duo-muted hover:text-duo-ink dark:text-[#D9CDD2] dark:hover:text-white"
                    >
                      ← Volver al camino
                    </button>
                    <Etiqueta color="bg-duo-purple/15 text-duo-purple-dark dark:text-duo-purple">
                      A1 → C1
                    </Etiqueta>
                  </div>

                  <EntradaEscalonada className="superficie-editorial bento-brillo divide-y divide-duo-line overflow-hidden rounded-3xl border shadow-[0_24px_60px_-42px_rgba(63,17,33,0.7)] dark:divide-white/10">
                    {CONFIGURACION_ETAPAS.map((etapaCfg) => {
                      const desbloqueada = etapaCfg.etapaNumero <= etapaDesbloqueada;
                      const esActual = etapaSeleccionada === etapaCfg.etapaNumero;
                      const seccionesCfg = obtenerSecciones(etapaCfg.etapaNumero);
                      const completadasCfg = seccionesCfg.filter((seccion) =>
                        completadas.includes(seccion.id)
                      ).length;
                      const porcentajeCfg = Math.round(
                        (completadasCfg / TOTAL_SECCIONES_POR_ETAPA) * 100
                      );
                      const indiceSiguiente = Math.min(completadasCfg, seccionesCfg.length - 1);
                      const habilidadesClave = Array.from(
                        new Set(
                          seccionesCfg
                            .slice(indiceSiguiente, indiceSiguiente + 3)
                            .map((seccion) => seccion.tema)
                        )
                      ).slice(0, 3);

                      return (
                        <ElementoEscalonado key={etapaCfg.etapaNumero}>
                          <motion.div
                            whileHover={reducirMovimiento ? undefined : { x: 3 }}
                            transition={transicion}
                            suppressHydrationWarning
                            className={`relative p-4 sm:p-5 ${
                              esActual ? "bg-claret-50/70 dark:bg-claret-900/20" : ""
                            }`}
                          >
                            {esActual && (
                              <IndicadorCompartido
                                id="etapa-activa"
                                className="absolute inset-y-3 left-0 w-1 rounded-full"
                              />
                            )}
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border text-lg font-bold ${
                                      esActual
                                        ? "border-claret-800 bg-claret-700 text-white"
                                        : desbloqueada
                                        ? "border-[#7E3D1C] bg-duo-yellow text-[#2A130A]"
                                        : "border-duo-line bg-[#F4E9EC] text-duo-muted dark:border-white/10 dark:bg-[#141824] dark:text-[#A28E96]"
                                    }`}
                                  >
                                    {etapaCfg.etapaNumero}
                                  </span>
                                  <span className="micro-suave text-duo-muted dark:text-[#A28E96]">
                                    {etapaCfg.nivelIngles}
                                  </span>
                                  <span className="micro-suave text-[10px] text-duo-muted dark:text-[#A28E96]">
                                    Etapa {etapaCfg.etapaNumero} de 8
                                  </span>
                                  {esActual && (
                                    <Etiqueta color="bg-claret-700 text-white dark:bg-claret-600">
                                      En curso
                                    </Etiqueta>
                                  )}
                                  {!desbloqueada && (
                                    <Etiqueta color="bg-[#E9DDE1] text-duo-muted dark:bg-[#1A1F2B] dark:text-[#D9CDD2]">
                                      Bloqueada
                                    </Etiqueta>
                                  )}
                                </div>

                                <h2 className="titulo-editorial mt-3 text-lg text-duo-ink dark:text-white sm:text-xl">
                                  {etapaCfg.etapaTitulo}
                                </h2>
                                <p className="mt-0.5 text-xs font-bold text-duo-muted dark:text-[#A28E96]">
                                  {etapaCfg.etiquetaNivel}
                                </p>
                                <p className="mt-2 line-clamp-2 text-xs font-semibold text-duo-ink/85 dark:text-[#D9CDD2]">
                                  {etapaCfg.situacionPrincipal}
                                </p>

                                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                  {habilidadesClave.map((tema) => (
                                    <span
                                      key={tema}
                                      className="rounded-full border border-duo-line bg-duo-panel px-2 py-0.5 text-xs font-semibold text-duo-muted dark:border-white/10 dark:bg-[#141824] dark:text-[#D9CDD2]"
                                    >
                                      {tema}
                                    </span>
                                  ))}
                                </div>

                                <div className="mt-3 flex items-center gap-2">
                                  <BarraAnimada
                                    valor={porcentajeCfg}
                                    color={esActual ? "bg-claret-600" : "bg-duo-yellow"}
                                    className="min-w-0 flex-1"
                                  />
                                  <span className="shrink-0 text-xs font-semibold tabular-nums text-duo-muted dark:text-[#A28E96]">
                                    {completadasCfg}/{TOTAL_SECCIONES_POR_ETAPA}
                                  </span>
                                </div>
                                <p className="mt-1 text-[10px] font-semibold italic text-duo-muted dark:text-[#A28E96]">
                                  “{FRASES_ETAPA[etapaCfg.etapaNumero]}”
                                </p>
                              </div>

                              <div className="w-full shrink-0 sm:w-auto">
                                {desbloqueada ? (
                                  <Boton
                                    className="w-full sm:w-auto"
                                    onClick={() => {
                                      setBloqueElegido(null);
                                      setEtapaSeleccionada(etapaCfg.etapaNumero);
                                      setVistaEtapas(false);
                                    }}
                                  >
                                    {esActual ? "Continuar" : "Abrir etapa"}
                                    <Icono nombre="flecha" className="h-3.5 w-3.5" />
                                  </Boton>
                                ) : (
                                  <Boton
                                    variante="amarillo"
                                    className="w-full sm:w-auto"
                                    onClick={() => abrirExamenSalto(etapaCfg)}
                                  >
                                    Hacer examen de salto
                                  </Boton>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        </ElementoEscalonado>
                      );
                    })}
                  </EntradaEscalonada>
                </section>
              ) : (
                <>
                  {estaEtapaDesbloqueada && seccionesEtapa.length > 0 && (
                    <section
                      aria-label="Camino de la etapa"
                      className="superficie-editorial bento-brillo relative overflow-hidden rounded-[2rem] border p-5 shadow-[0_24px_60px_-42px_rgba(63,17,33,0.7)] sm:p-6"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-duo-yellow/15 blur-2xl"
                      />
                      <div className="relative flex flex-wrap items-end justify-between gap-3">
                        <div className="min-w-0">
                          <p className="micro-suave text-duo-green-dark dark:text-duo-yellow">
                            Camino de la etapa {etapaSeleccionada}
                          </p>
                          <h2 className="mt-1 line-clamp-1 text-sm font-bold text-duo-ink dark:text-white">
                            {cfgEtapaSeleccionada.etapaTitulo}
                          </h2>
                          <p className="mt-1 text-xs font-bold text-duo-muted dark:text-[#A28E96]">
                            {completadasEtapa} de {TOTAL_SECCIONES_POR_ETAPA} estrellas ·{" "}
                            {porcentajeEtapa}%
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-duo-panel px-2.5 py-1 text-xs font-semibold text-duo-ink dark:bg-[#141824] dark:text-white">
                            Bloque {bloqueVisible + 1} de 5
                          </span>
                          <motion.button
                            type="button"
                            onClick={() => setMostrarGuiaCamino((prev) => !prev)}
                            whileTap={reducirMovimiento ? undefined : { scale: 0.97 }}
                            transition={transicion}
                            suppressHydrationWarning
                            aria-expanded={mostrarGuiaCamino}
                            className="flex items-center gap-1.5 rounded-lg border border-duo-line bg-white/70 px-2.5 py-1 text-xs font-semibold text-duo-green-dark transition-colors hover:bg-white dark:border-white/10 dark:bg-[#141824]/70 dark:text-duo-yellow"
                          >
                            <Icono nombre="libro" className="h-3.5 w-3.5" />
                            {mostrarGuiaCamino ? "Cerrar guía" : "Ver guía"}
                          </motion.button>
                        </div>
                      </div>

                      <PanelDesplegable
                        visible={mostrarGuiaCamino && Boolean(estacionesEtapa[0])}
                        className="relative mt-4"
                        id="guia-camino"
                      >
                        <div className="rounded-2xl border border-duo-line bg-white/70 p-4 dark:border-white/10 dark:bg-[#0E1119]/50">
                          <div className="flex items-start gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-duo-yellow/25 text-[#7E3D1C] dark:text-duo-yellow">
                              <Icono nombre="libro" className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="micro-suave text-duo-green-dark dark:text-duo-yellow">
                                {estacionesEtapa[0]?.etiquetaNivel}
                              </p>
                              <p className="text-sm font-bold text-duo-ink dark:text-white">
                                {estacionesEtapa[0]?.titulo}
                              </p>
                              <p className="mt-1 text-xs font-semibold leading-snug text-duo-muted dark:text-[#A28E96]">
                                {estacionesEtapa[0]?.resumenGuia}
                              </p>
                              <p className="mt-1 text-xs font-semibold leading-snug text-claret-700 dark:text-claret-300">
                                {estacionesEtapa[0]?.situacionCotidiana}
                              </p>
                            </div>
                          </div>
                          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                            {estacionesEtapa[0]?.vocabulario.slice(0, 4).map((item) => (
                              <li
                                key={item.ingles}
                                className="rounded-xl bg-duo-panel/80 p-2.5 dark:bg-[#141824]/60"
                              >
                                <div className="flex flex-wrap items-baseline justify-between gap-2">
                                  <span className="text-xs font-bold text-duo-ink dark:text-white">
                                    {item.ingles}
                                  </span>
                                  <span className="text-[11px] font-semibold text-duo-muted dark:text-[#A28E96]">
                                    {item.espanol}
                                  </span>
                                </div>
                                <p className="mt-0.5 line-clamp-1 text-[10px] italic text-duo-muted dark:text-[#A28E96]">
                                  “{item.ejemplo}”
                                </p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </PanelDesplegable>

                      <PestanasAnimadas
                        id="bloques-camino"
                        etiqueta="Elegir bloque de estrellas"
                        opciones={opcionesBloque}
                        activa={`bloque-${bloqueVisible}`}
                        onCambio={(id) => {
                          setSeccionEnfocadaId(null);
                          setBloqueElegido({
                            etapa: etapaSeleccionada,
                            bloque: Number(id.replace("bloque-", "")),
                          });
                        }}
                        className="relative mt-4"
                      />

                      <div
                        role="progressbar"
                        aria-label={`Bloque ${bloqueVisible + 1} de ${opcionesBloque.length}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={porcentajeBloque}
                        className="sr-only"
                      />

                      <TransicionPresencia
                        clave={`${etapaSeleccionada}-${bloqueVisible}`}
                        className="relative mx-auto mt-5 w-full max-w-[560px]"
                      >
                        <div className="relative">
                          {/* El trazado vive en z-0: separadores, nodos y etiquetas van en z-10. */}
                          <svg
                            aria-hidden="true"
                            viewBox={`0 0 100 ${ALTURA_VISTA_CAMINO}`}
                            preserveAspectRatio="none"
                            className="pointer-events-none absolute inset-y-0 left-0 z-0 h-full w-20 overflow-visible"
                          >
                            <path
                              d={rutaCompletaCamino()}
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={4}
                              strokeLinecap="round"
                              vectorEffect="non-scaling-stroke"
                              strokeDasharray="3 8"
                              className="text-duo-line dark:text-[#5C4950]"
                            />
                            {Array.from({ length: PASOS_CAMINO - 1 }, (_, indice) => {
                              const seccionAnterior = seccionesEtapa[bloqueVisible * 10 + indice];
                              const seccionSiguiente =
                                seccionesEtapa[bloqueVisible * 10 + indice + 1];
                              if (!seccionAnterior || !seccionSiguiente) return null;
                              if (!completadas.includes(seccionAnterior.id)) return null;
                              const siguienteActual =
                                seccionSiguiente.numero === numeroActual &&
                                !completadas.includes(seccionSiguiente.id);
                              return (
                                <motion.path
                                  key={`tramo-${seccionAnterior.id}`}
                                  d={rutaSegmentoCamino(indice)}
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth={4}
                                  strokeLinecap="round"
                                  vectorEffect="non-scaling-stroke"
                                  className={
                                    siguienteActual
                                      ? "text-claret-600 dark:text-claret-500"
                                      : "text-duo-yellow-dark dark:text-duo-yellow"
                                  }
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  transition={{
                                    duration: reducirMovimiento ? 0 : 0.35,
                                    delay: reducirMovimiento ? 0 : indice * 0.05,
                                  }}
                                />
                              );
                            })}
                          </svg>

                          <div className="relative z-10">
                            {Array.from({ length: GRUPOS_CAMINO }, (_, grupo) => {
                              const seccionGrupo =
                                seccionesVisibles[grupo * PASOS_POR_GRUPO_CAMINO];
                              const actividadGrupo = seccionGrupo
                                ? obtenerActividadCamino(seccionGrupo)
                                : null;
                              return (
                                <div key={`grupo-${grupo}`}>
                                  <motion.div
                                    initial={{ opacity: 0, x: reducirMovimiento ? 0 : -6 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{
                                      duration: reducirMovimiento ? 0 : DURACION,
                                      delay: reducirMovimiento ? 0 : grupo * 0.08,
                                      ease: EASE_SALIDA,
                                    }}
                                    suppressHydrationWarning
                                    className="relative flex h-11 items-center gap-2"
                                  >
                                    <span aria-hidden="true" className="h-6 w-20 shrink-0" />
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-duo-yellow/25 text-[#7E3D1C] dark:text-duo-yellow">
                                      <Icono
                                        nombre={actividadGrupo?.icono ?? "libro"}
                                        className="h-3.5 w-3.5"
                                      />
                                    </span>
                                    <p className="min-w-0 flex-1 truncate text-xs font-semibold text-duo-green-dark dark:text-duo-yellow">
                                      {seccionGrupo?.tema} ·{" "}
                                      <span className="normal-case text-duo-muted dark:text-[#A28E96]">
                                        {seccionGrupo?.habilidad}
                                      </span>
                                    </p>
                                    <span className="micro-suave shrink-0 text-[10px] text-duo-muted dark:text-[#8A7680]">
                                      Parte {grupo + 1} de {GRUPOS_CAMINO}
                                    </span>
                                    <span
                                      aria-hidden="true"
                                      className="absolute bottom-0 left-20 right-0 h-px bg-duo-line dark:bg-[#1A1F2B]"
                                    />
                                  </motion.div>

                                  {Array.from(
                                    { length: PASOS_POR_GRUPO_CAMINO },
                                    (_, offset) => {
                                      const indice =
                                        grupo * PASOS_POR_GRUPO_CAMINO + offset;
                                      const seccion = seccionesVisibles[indice];
                                      if (!seccion) return null;
                                      const x = POSICIONES_CAMINO[indice];
                                      const actividad = obtenerActividadCamino(seccion);
                                      const completada = completadas.includes(seccion.id);
                                      const actual =
                                        seccion.numero === numeroActual && !completada;
                                      const desbloqueada =
                                        seccion.numero <= completadasEtapa + 1;
                                      const seleccionada =
                                        seccionDetalle?.id === seccion.id;
                                      const pulso =
                                        actual && !reducirMovimiento
                                          ? { scale: [1, 1.05, 1] }
                                          : { scale: 1 };
                                      const transicionPulso =
                                        actual && !reducirMovimiento
                                          ? {
                                              duration: 2.4,
                                              repeat: Infinity,
                                              ease: "easeInOut" as const,
                                            }
                                          : { duration: 0 };
                                      const estadoCorto = completada
                                        ? "Completada"
                                        : actual
                                        ? "En curso"
                                        : desbloqueada
                                        ? "Disponible"
                                        : "Bloqueada";

                                      const nodo = (
                                        <motion.span
                                          animate={pulso}
                                          transition={transicionPulso}
                                          className={`relative flex h-14 w-14 items-center justify-center rounded-full border text-xs font-semibold transition ${
                                            completada
                                              ? "border-[#8C4A26] bg-[#D9A075] text-[#2A130A]"
                                              : actual
                                              ? "border-claret-800 bg-claret-600 text-white ring-4 ring-claret-500/20"
                                              : "border-duo-line bg-[#F4E9EC] text-duo-muted dark:border-white/10 dark:bg-[#141824] dark:text-[#A28E96]"
                                          }`}
                                        >
                                          {completada ? (
                                            <Icono nombre="check" className="h-5 w-5" />
                                          ) : actual ? (
                                            <Icono nombre="rayo" className="h-5 w-5" />
                                          ) : (
                                            seccion.numero
                                          )}
                                          {actual && (
                                            <>
                                              <span className="animar-radar absolute inset-0 rounded-full border border-duo-yellow" />
                                              <span
                                                aria-hidden="true"
                                                className="absolute -bottom-2 left-1/2 -translate-x-1/2"
                                              >
                                                <IndicadorCompartido
                                                  id="estrella-activa"
                                                  className="h-1.5 w-1.5"
                                                />
                                              </span>
                                            </>
                                          )}
                                        </motion.span>
                                      );

                                      return (
                                        <motion.div
                                          key={seccion.id}
                                          initial={{ opacity: 0, y: reducirMovimiento ? 0 : 14 }}
                                          animate={{ opacity: 1, y: 0 }}
                                          transition={{
                                            duration: reducirMovimiento ? 0 : DURACION,
                                            delay: reducirMovimiento ? 0 : indice * 0.045,
                                            ease: EASE_SALIDA,
                                          }}
                                          whileHover={
                                            !reducirMovimiento ? { y: -2 } : undefined
                                          }
                                          whileTap={!reducirMovimiento ? { scale: 0.99 } : undefined}
                                          suppressHydrationWarning
                                          className="relative h-24"
                                        >
                                          {seleccionada &&
                                            (reducirMovimiento ? (
                                              <span className="pointer-events-none absolute inset-y-0 left-20 right-0 rounded-2xl bg-claret-50/80 ring-1 ring-claret-500/20 dark:bg-claret-900/25" />
                                            ) : (
                                              <motion.span
                                                layoutId="foco-fila-camino"
                                                transition={{
                                                  duration: DURACION,
                                                  ease: EASE_SALIDA,
                                                }}
                                                className="pointer-events-none absolute inset-y-0 left-20 right-0 rounded-2xl bg-claret-50/80 ring-1 ring-claret-500/20 dark:bg-claret-900/25"
                                              />
                                            ))}
                                          <div className="relative flex h-full w-full items-center gap-3 py-1.5 sm:gap-4">
                                            <span className="relative h-full w-20 shrink-0">
                                              <span
                                                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                                                style={{ left: `${x}%` }}
                                              >
                                                {desbloqueada ? (
                                                  <Link
                                                    href={`/seccion/${seccion.id}`}
                                                    aria-label={`Jugar estrella ${seccion.numero}: ${seccion.tema}`}
                                                    data-sfx="node"
                                                    onFocus={() =>
                                                      setSeccionEnfocadaId(seccion.id)
                                                    }
                                                    onPointerEnter={() =>
                                                      setSeccionEnfocadaId(seccion.id)
                                                    }
                                                    className="block rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-claret-600"
                                                  >
                                                    {nodo}
                                                  </Link>
                                                ) : (
                                                  <span
                                                    aria-label={`Estrella ${seccion.numero} bloqueada: ${seccion.tema}`}
                                                    aria-disabled="true"
                                                    className="block cursor-not-allowed rounded-full"
                                                  >
                                                    {nodo}
                                                  </span>
                                                )}
                                              </span>
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => setSeccionEnfocadaId(seccion.id)}
                                              onFocus={() => setSeccionEnfocadaId(seccion.id)}
                                              onPointerEnter={() =>
                                                setSeccionEnfocadaId(seccion.id)
                                              }
                                              data-sfx="node"
                                              aria-pressed={seleccionada}
                                              aria-label={`Ver detalles de la estrella ${seccion.numero}: ${seccion.tema}`}
                                              className="relative z-10 min-w-0 flex-1 rounded-2xl py-1 text-left"
                                            >
                                              <span className="flex items-center gap-1.5">
                                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/80 text-claret-600 dark:bg-[#141824] dark:text-duo-yellow">
                                                  <Icono
                                                    nombre={actividad.icono}
                                                    className="h-3.5 w-3.5"
                                                  />
                                                </span>
                                                <span
                                                  title={`${seccion.tema} · ${seccion.habilidad}`}
                                                  className="line-clamp-2 text-[12px] font-bold leading-snug text-duo-ink dark:text-white"
                                                >
                                                  {seccion.tema}
                                                </span>
                                              </span>
                                              <span className="mt-0.5 line-clamp-2 block text-xs font-semibold leading-snug text-duo-muted dark:text-[#A28E96]">
                                                {seccion.habilidad}
                                              </span>
                                              <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-duo-muted dark:text-[#A28E96]">
                                                <span className="rounded-md bg-duo-panel px-1.5 py-0.5 dark:bg-[#141824]">
                                                  {actividad.etiqueta}
                                                </span>
                                                <span className="text-[#7E3D1C] dark:text-[#E3B08A]">
                                                  +{seccion.xp} XP
                                                </span>
                                                <span className="flex items-center gap-0.5 text-[#7E3D1C] dark:text-[#E3B08A]">
                                                  <Icono nombre="diamante" className="h-3 w-3" /> 2
                                                </span>
                                                <span
                                                  className={
                                                    completada
                                                      ? "text-duo-green-dark dark:text-duo-green"
                                                      : actual
                                                      ? "text-claret-700 dark:text-claret-300"
                                                      : ""
                                                  }
                                                >
                                                  {estadoCorto}
                                                </span>
                                              </span>
                                            </button>
                                            <span
                                              aria-hidden="true"
                                              className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                                                desbloqueada
                                                  ? "border-claret-700 bg-claret-700 text-white"
                                                  : "border-duo-line bg-[#F4E9EC] text-duo-muted opacity-70 dark:border-white/10 dark:bg-[#141824]"
                                              }`}
                                            >
                                              <Icono
                                                nombre={desbloqueada ? "flecha" : "x"}
                                                className="h-4 w-4"
                                              />
                                            </span>
                                          </div>
                                        </motion.div>
                                      );
                                    }
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </TransicionPresencia>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-duo-line pt-2 text-xs font-semibold text-duo-muted dark:border-white/10 dark:text-[#A28E96]">
                        <span className="flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-full bg-duo-yellow" /> Completada
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-full bg-claret-600" /> En curso
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#DCC9D0] dark:bg-[#1A1F2B]" />{" "}
                          Bloqueada
                        </span>
                      </div>

                      <AnimatePresence mode="wait" initial={false}>
                        {seccionDetalle && actividadDetalle && (
                          <motion.div
                            key={seccionDetalle.id}
                            initial={{ opacity: 0, y: reducirMovimiento ? 0 : 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: reducirMovimiento ? 0 : -6 }}
                            transition={transicion}
                            suppressHydrationWarning
                            className="relative mt-3 overflow-hidden rounded-2xl border border-claret-500/30 bg-claret-50 p-4 dark:border-claret-500/40 dark:bg-claret-900/30"
                          >
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-duo-yellow/15 blur-2xl"
                            />
                            <div className="relative flex flex-col gap-4">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="flex min-w-0 items-start gap-3">
                                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-claret-800 bg-claret-700 text-white">
                                    <Icono nombre={actividadDetalle.icono} className="h-5 w-5" />
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="micro-suave text-[10px] text-claret-700 dark:text-duo-yellow">
                                        Estrella {seccionDetalle.numero} · {estadoDetalle}
                                      </span>
                                      <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[11px] font-semibold text-claret-700 dark:bg-[#141824] dark:text-duo-yellow">
                                        {actividadDetalle.etiqueta}
                                      </span>
                                    </div>
                                    <p className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-duo-ink dark:text-white">
                                      {seccionDetalle.titulo}
                                    </p>
                                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                                      <span>Tema (ES): {seccionDetalle.tema}</span>
                                      <span>Enfoque (EN): {seccionDetalle.habilidad}</span>
                                      <span>{seccionDetalle.nivelIngles}</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  <span className="rounded-md bg-[#F6E4D6] px-2 py-1 text-xs font-semibold text-[#5A2A14] dark:bg-[#D9A075]/20 dark:text-[#E9C3A4]">
                                    +{seccionDetalle.xp} XP
                                  </span>
                                  <span className="flex items-center gap-1 rounded-md bg-[#F6E4D6] px-2 py-1 text-xs font-semibold text-[#7E3D1C] dark:bg-[#B25C36]/20 dark:text-[#E9C3A4]">
                                    <Icono nombre="diamante" className="h-3.5 w-3.5" />
                                    +2 Diamanticos
                                  </span>
                                  <span className="rounded-md bg-white/80 px-2 py-1 text-xs font-semibold text-duo-muted dark:bg-[#141824] dark:text-[#D9CDD2]">
                                    {seccionDetalle.ejercicios.length} ejercicios
                                  </span>
                                </div>
                              </div>

                              <div className="grid gap-3 sm:grid-cols-2">
                                <div className="rounded-xl bg-white/70 p-3 dark:bg-[#0E1119]/40">
                                  <p className="micro-suave text-duo-green-dark dark:text-duo-yellow">
                                    Practicarás
                                  </p>
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {desgloseDetalle.map((ejercicio) => (
                                      <span
                                        key={ejercicio.tipo}
                                        className="flex items-center gap-1 rounded-lg bg-duo-panel px-2 py-1 text-[11px] font-semibold text-duo-ink dark:bg-[#141824] dark:text-[#EFE7EA]"
                                      >
                                        <Icono nombre={ejercicio.icono} className="h-3 w-3" />
                                        {ejercicio.cantidad} · {ejercicio.etiqueta}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                <div className="rounded-xl bg-white/70 p-3 dark:bg-[#0E1119]/40">
                                  <p className="micro-suave text-duo-green-dark dark:text-duo-yellow">
                                    Ejemplos clave
                                  </p>
                                  <ul className="mt-2 space-y-1.5">
                                    {puntosDetalle.map((punto) => (
                                      <li
                                        key={punto.ingles}
                                        className="flex flex-wrap items-baseline justify-between gap-x-2"
                                      >
                                        <span className="text-xs font-semibold text-duo-ink dark:text-white">
                                          {punto.ingles}
                                        </span>
                                        <span className="text-[11px] font-semibold text-duo-muted dark:text-[#A28E96]">
                                          {punto.espanol}
                                        </span>
                                        <span className="w-full line-clamp-1 text-[10px] italic text-duo-muted dark:text-[#A28E96]">
                                          “{punto.ejemplo}”
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>

                              {consejoDetalle && (
                                <p className="line-clamp-2 rounded-xl bg-white/60 px-3 py-2 text-xs font-semibold leading-snug text-duo-muted dark:bg-[#0E1119]/40 dark:text-[#D9CDD2]">
                                  <span className="font-bold text-claret-700 dark:text-duo-yellow">
                                    Consejo:
                                  </span>{" "}
                                  {consejoDetalle}
                                </p>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-claret-500/20 pt-3">
                                <span className="text-[11px] font-semibold text-duo-muted dark:text-[#A28E96]">
                                  {estadoDetalle} · {actividadDetalle.etiqueta}
                                </span>
                                {desbloqueadaDetalle ? (
                                  <Link
                                    href={`/seccion/${seccionDetalle.id}`}
                                    className="boton-amigable inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg border border-claret-700 bg-claret-700 px-3 py-2 text-[11px] font-semibold text-white hover:bg-claret-600 sm:w-auto"
                                  >
                                    Jugar estrella {seccionDetalle.numero}
                                    <Icono nombre="flecha" className="h-3.5 w-3.5" />
                                  </Link>
                                ) : (
                                  <span
                                    aria-disabled="true"
                                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-duo-line bg-[#F4E9EC] px-3 py-2 text-xs font-semibold text-duo-muted sm:w-auto dark:border-white/10 dark:bg-[#141824]"
                                  >
                                    <Icono nombre="x" className="h-3.5 w-3.5" />
                                    Bloqueada
                                  </span>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </section>
                  )}

                  <section aria-label="Accesos rápidos">
                    <EntradaEscalonada className="superficie-editorial grid grid-cols-2 gap-px overflow-hidden rounded-3xl border sm:grid-cols-4">
                      {[
                        {
                          href: "/practica",
                          icono: "libro" as const,
                          titulo: "Practicar",
                          detalle: "Ejercicios libres",
                          iconoClases:
                            "bg-[#F6E1E5] text-[#7C1428] dark:bg-[#B42B43]/20 dark:text-[#E38A98]",
                          badge: "400 estrellas",
                        },
                        ...(ajustes.audio
                          ? [
                              {
                                href: "/practica/audio",
                                icono: "volumen" as const,
                                titulo: "Escuchar",
                                detalle: "Entrena el oído",
                                iconoClases:
                                  "bg-[#F6E4D6] text-[#7E3D1C] dark:bg-[#B25C36]/20 dark:text-[#E9C3A4]",
                                badge: "Audio",
                              },
                            ]
                          : []),
                        {
                          href: "/ranked",
                          icono: "trofeo" as const,
                          titulo: "Ranked",
                          detalle: "Duelos en vivo",
                          iconoClases:
                            "bg-[#F6E1E5] text-[#7C1428] dark:bg-[#B42B43]/20 dark:text-[#E38A98]",
                          badge: "1v1",
                        },
                        {
                          href: "/tienda",
                          icono: "tienda" as const,
                          titulo: "Tienda",
                          detalle: "Poderes y skins",
                          iconoClases:
                            "bg-[#F6E4D6] text-[#7E3D1C] dark:bg-[#B25C36]/20 dark:text-[#E9C3A4]",
                          badge: "Nuevo",
                        },
                      ].map((accion) => (
                        <ElementoEscalonado key={accion.href} className="min-w-0">
                          <motion.div
                            whileHover={reducirMovimiento ? undefined : { y: -1 }}
                            whileTap={reducirMovimiento ? undefined : { scale: 0.995 }}
                            transition={transicion}
                            suppressHydrationWarning
                            className="h-full"
                          >
                            <Link href={accion.href} className="flex h-full min-w-0 flex-col gap-3 p-3 sm:p-4">
                              <span className="flex items-start justify-between gap-2">
                                <span
                                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${accion.iconoClases}`}
                                >
                                  <Icono nombre={accion.icono} className="h-5 w-5" />
                                </span>
                                <span className="rounded-full bg-duo-panel px-2 py-0.5 text-xs font-semibold text-duo-muted dark:bg-[#141824] dark:text-[#D9CDD2]">
                                  {accion.badge}
                                </span>
                              </span>
                              <span className="min-w-0">
                                <span className="flex items-center gap-1 text-xs font-semibold text-duo-ink dark:text-white">
                                  {accion.titulo}
                                  <Icono nombre="flecha" className="h-3.5 w-3.5" />
                                </span>
                                <span className="mt-0.5 block truncate text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                                  {accion.detalle}
                                </span>
                              </span>
                            </Link>
                          </motion.div>
                        </ElementoEscalonado>
                      ))}
                    </EntradaEscalonada>
                  </section>

                  {!estaEtapaDesbloqueada ? (
                    <Tarjeta className="space-y-4 text-center">
                      <Etiqueta color="bg-duo-yellow/20 text-[#5A2A14] dark:text-duo-yellow">
                        Etapa bloqueada
                      </Etiqueta>
                      <h2 className="titulo-editorial text-lg text-duo-ink dark:text-white">
                        Completa la etapa anterior o aprueba el examen de salto
                      </h2>
                      <Boton variante="amarillo" onClick={() => abrirExamenSalto(cfgEtapaSeleccionada)}>
                        Hacer examen de salto
                      </Boton>
                    </Tarjeta>
                  ) : (
                    <section aria-label="Camino de aprendizaje" className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-duo-line px-1 pb-3 dark:border-white/10">
                        <div className="min-w-0">
                          <p className="micro-suave text-duo-green-dark dark:text-duo-yellow">
                            Camino de aprendizaje
                          </p>
                          <p className="mt-1 truncate text-xs font-bold text-duo-muted dark:text-[#A28E96]">
                            Secciones: {completadasEtapa}/{TOTAL_SECCIONES_POR_ETAPA} completadas ·{" "}
                            {cfgEtapaSeleccionada.nivelIngles}
                          </p>
                        </div>
                        <motion.button
                          type="button"
                          onClick={() => setMostrarCaminoCompleto((prev) => !prev)}
                          whileTap={reducirMovimiento ? undefined : { scale: 0.97 }}
                          transition={transicion}
                          suppressHydrationWarning
                          aria-expanded={mostrarCaminoCompleto}
                          className="shrink-0 rounded-xl border border-duo-line bg-duo-panel px-3 py-2 text-xs font-semibold text-duo-ink dark:border-white/10 dark:bg-[#141824] dark:text-white"
                        >
                          {mostrarCaminoCompleto ? "Ocultar camino" : "Explorar camino"}
                        </motion.button>
                      </div>

                      <PanelDesplegable visible={mostrarCaminoCompleto} id="camino-completo">
                        <div className="space-y-4">
                          <div className="superficie-editorial rounded-2xl border p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="min-w-0">
                                {seccionActual && (
                                  <p className="truncate text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                                    Ahora aprenderás:{" "}
                                    <span className="text-duo-green-dark dark:text-duo-yellow">
                                      {seccionActual.habilidad}
                                    </span>{" "}
                                    · {seccionActual.titulo}
                                  </p>
                                )}
                              </div>
                              {seccionActual && (
                                <Link
                                  href={`/seccion/${seccionActual.id}`}
                                  className="shrink-0 text-xs font-semibold text-duo-green-dark hover:underline dark:text-duo-yellow"
                                >
                                  Ir a la sección {seccionActual.numero} →
                                </Link>
                              )}
                            </div>

                            <p className="micro-suave mt-4 text-duo-muted dark:text-[#A28E96]">
                              Próximas secciones
                            </p>
                            <ul className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
                              {seccionesEtapa
                                .slice(Math.max(0, numeroActual - 1), Math.max(0, numeroActual - 1) + 6)
                                .map((seccion) => {
                                  const completada = completadas.includes(seccion.id);
                                  const actual = seccion.numero === numeroActual && !completada;
                                  const desbloqueada = seccion.numero <= completadasEtapa + 1;
                                  const estado = completada
                                    ? "Completada"
                                    : actual
                                    ? "En curso"
                                    : "Bloqueada";
                                  const contenido = (
                                    <>
                                      <span className="flex items-center justify-between gap-1">
                                        <span className="text-xs font-semibold tabular-nums text-duo-muted dark:text-[#A28E96]">
                                          #{seccion.numero}
                                        </span>
                                        <span
                                          className={`h-2 w-2 rounded-full ${
                                            completada
                                              ? "bg-duo-yellow"
                                              : actual
                                              ? "bg-claret-600 ring-2 ring-claret-500/25"
                                              : "bg-[#DCC9D0] dark:bg-white/25"
                                          }`}
                                        />
                                      </span>
                                      <span
                                        title={`${seccion.habilidad} · ${seccion.titulo}`}
                                        className="mt-1 block truncate text-xs font-semibold text-duo-ink dark:text-white"
                                      >
                                        {seccion.tema}
                                      </span>
                                      <span className="block truncate text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                                        {estado}
                                      </span>
                                    </>
                                  );
                                  return (
                                    <li key={seccion.id} className="w-28 shrink-0">
                                      {desbloqueada ? (
                                        <Link
                                          href={`/seccion/${seccion.id}`}
                                          title={`${seccion.habilidad} · ${seccion.titulo}`}
                                          className={`block w-full rounded-xl border p-2 transition hover:-translate-y-0.5 ${
                                            actual
                                              ? "border-claret-500 bg-claret-50 dark:border-claret-500 dark:bg-claret-900/30"
                                              : "border-duo-line bg-duo-panel dark:border-white/10 dark:bg-[#141824]"
                                          }`}
                                        >
                                          {contenido}
                                        </Link>
                                      ) : (
                                        <div
                                          title={`${seccion.habilidad} · ${seccion.titulo} (bloqueada)`}
                                          className="w-full rounded-xl border border-duo-line bg-duo-panel/60 p-2 opacity-70 dark:border-white/10 dark:bg-[#141824]/60"
                                        >
                                          {contenido}
                                        </div>
                                      )}
                                    </li>
                                  );
                                })}
                            </ul>
                          </div>

                          <div className="superficie-editorial flex items-center gap-3 rounded-2xl border p-3">
                            <p className="min-w-0 flex-1 rounded-xl border border-duo-line bg-duo-panel px-3 py-2 text-xs font-semibold text-duo-ink dark:border-white/10 dark:bg-[#141824] dark:text-white">
                              {fraseMascota}
                            </p>
                            <MascotaClaret
                              animada={mascotaAnimada}
                              onSaludar={saludarMascota}
                              className="h-16 w-16 shrink-0 sm:h-20 sm:w-20"
                            />
                          </div>

                          <div className="relative overflow-hidden rounded-3xl border border-duo-line bg-[#faf7f8] p-4 sm:p-6 dark:border-white/10 dark:bg-[#0c0e15]">
                            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                              <span className="absolute left-5 top-6 flex h-12 w-12 items-center justify-center rounded-full bg-duo-yellow/30 text-duo-yellow-dark dark:text-duo-yellow">
                                <Icono nombre="ruta" className="h-7 w-7" />
                              </span>
                              <span className="absolute right-6 top-8 flex h-11 w-11 items-center justify-center rounded-full bg-duo-red/10 text-duo-red dark:text-duo-red">
                                <Icono nombre="corazon" className="h-5 w-5" />
                              </span>
                              <span className="absolute bottom-10 right-10 flex h-11 w-11 items-center justify-center rounded-full bg-duo-blue/15 text-duo-blue-dark dark:text-duo-blue">
                                <Icono nombre="trofeo" className="h-5 w-5" />
                              </span>
                            </div>

                            {Array.from({ length: 5 }, (_, bloque) => {
                              const inicio = bloque * 10 + 1;
                              const fin = inicio + 9;
                              const seccionesBloque = seccionesEtapa.filter(
                                (seccion) => seccion.numero >= inicio && seccion.numero <= fin
                              );
                              const completadasBloque = seccionesBloque.filter((seccion) =>
                                completadas.includes(seccion.id)
                              ).length;
                              const habilidadBloque =
                                seccionesBloque[Math.floor(completadasBloque / 2)]?.habilidad ??
                                seccionesBloque[0]?.habilidad;

                              return (
                                <div
                                  key={bloque}
                                  className="relative mb-10 overflow-hidden rounded-2xl border border-duo-line/80 bg-white/85 p-4 last:mb-0 sm:p-6 dark:border-white/10 dark:bg-[#0E1119]/85"
                                >
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0"
                                  >
                                    <span className="absolute -left-4 top-32 h-10 w-10 rounded-full bg-claret-500/10" />
                                    <span className="absolute -left-9 top-36 h-14 w-14 rounded-full bg-claret-500/8" />
                                    <span className="absolute -right-4 bottom-32 h-11 w-11 rounded-full bg-[#D9A075]/12" />
                                    <span className="absolute right-10 top-28 text-xl text-claret-300/50 dark:text-claret-500/40">
                                      ✦
                                    </span>
                                    <span className="absolute left-12 bottom-24 text-lg text-[#D9A075]/40">
                                      ✦
                                    </span>
                                  </div>

                                  <div className="relative mb-8 flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                      <h3 className="micro-suave text-duo-muted dark:text-[#A28E96]">
                                        Bloque {bloque + 1} · {inicio}–{fin}
                                      </h3>
                                      <p className="mt-0.5 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                                        Aprenderás: {habilidadBloque}
                                      </p>
                                    </div>
                                    <span className="rounded-lg bg-duo-green/15 px-2.5 py-1 text-xs font-semibold text-duo-green-dark dark:text-duo-green">
                                      {completadasBloque}/10
                                    </span>
                                  </div>

                                  <div className="relative mx-auto max-w-4xl">
                                    <svg
                                      aria-hidden="true"
                                      viewBox="0 0 100 1000"
                                      preserveAspectRatio="none"
                                      className="pointer-events-none absolute left-1/2 top-0 h-full w-24 -translate-x-1/2"
                                    >
                                      <path
                                        d="M50 0 C 8 60 92 120 50 180 S 8 300 50 360 S 92 480 50 540 S 8 660 50 720 S 92 840 50 900 S 8 980 50 1000"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="6"
                                        strokeLinecap="round"
                                        strokeDasharray="2 14"
                                        className="text-duo-line dark:text-[#5C4950]"
                                      />
                                    </svg>

                                    <div className="relative space-y-14">
                                      {seccionesBloque.map((seccion, indice) => {
                                        const completada = completadas.includes(seccion.id);
                                        const actual = seccion.numero === numeroActual && !completada;
                                        const desbloqueada = seccion.numero <= completadasEtapa + 1;
                                        const aDerecha = indice % 2 === 0;
                                        const estado = completada
                                          ? "Completada"
                                          : actual
                                          ? "En curso"
                                          : "Bloqueada";
                                        const etiqueta = `Sección ${seccion.numero}: ${seccion.habilidad}. ${seccion.titulo}${
                                          desbloqueada ? "" : " (bloqueada)"
                                        }`;
                                        const estiloNodo = completada
                                          ? "border-[#8C4A26] bg-[#D9A075] text-[#2A130A]"
                                          : actual
                                          ? "border-claret-700 bg-claret-600 text-white ring-4 ring-claret-500/20"
                                          : "border-duo-line bg-[#F4E9EC] text-duo-muted dark:border-white/10 dark:bg-[#141824] dark:text-[#A28E96]";
                                        const estiloEstado = completada
                                          ? "bg-duo-green/15 text-duo-green-dark dark:text-duo-green"
                                          : actual
                                          ? "bg-duo-red/15 text-duo-red-dark dark:text-duo-red"
                                          : "bg-[#E9DDE1] text-duo-muted dark:bg-[#1A1F2B] dark:text-[#A28E96]";

                                        const nodo = (
                                          <motion.div
                                            whileHover={reducirMovimiento ? undefined : { scale: 1.05 }}
                                            transition={transicion}
                                            suppressHydrationWarning
                                            className={`relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full border ${
                                              aDerecha ? "sm:translate-x-8" : "sm:-translate-x-8"
                                            } ${estiloNodo}`}
                                          >
                                            <Icono nombre="ruta" className="h-8 w-8" />
                                            <span className="absolute bottom-2 text-xs font-bold leading-none">
                                              {seccion.numero}
                                            </span>
                                            {completada && (
                                              <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-white bg-duo-green text-white">
                                                <Icono nombre="check" className="h-3.5 w-3.5" />
                                              </span>
                                            )}
                                          </motion.div>
                                        );

                                        const info = (
                                          <div className="w-full max-w-sm rounded-xl border border-duo-line bg-white/95 p-5 dark:border-white/10 dark:bg-[#141824]/95">
                                            <div className="flex items-center justify-between gap-2">
                                              <span className="micro-suave text-[10px] text-duo-muted dark:text-[#A28E96]">
                                                Sección {seccion.numero} · {seccion.nivelIngles}
                                              </span>
                                              <span
                                                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${estiloEstado}`}
                                              >
                                                {estado}
                                              </span>
                                            </div>
                                            <p className="mt-2 text-base font-bold uppercase leading-tight text-duo-ink dark:text-white">
                                              {seccion.habilidad}
                                            </p>
                                            <p className="mt-1 text-sm font-bold text-duo-muted dark:text-[#D9CDD2]">
                                              {seccion.titulo}
                                            </p>
                                            <p className="mt-2 text-xs font-bold text-duo-muted dark:text-[#A28E96]">
                                              16 ejercicios · 5 vidas · audio y speaking opcionales
                                            </p>
                                          </div>
                                        );

                                        const fila = (
                                          <div className="relative flex min-h-[170px] flex-col items-center justify-center gap-5 sm:flex-row">
                                            <div className={aDerecha ? "sm:order-1" : "sm:order-2"}>
                                              {nodo}
                                            </div>
                                            <div className={aDerecha ? "sm:order-2" : "sm:order-1"}>
                                              {info}
                                            </div>
                                          </div>
                                        );

                                        return desbloqueada ? (
                                          <Link
                                            key={seccion.id}
                                            href={`/seccion/${seccion.id}`}
                                            title={`${seccion.habilidad} · ${seccion.titulo}`}
                                            aria-label={etiqueta}
                                            className="group block"
                                          >
                                            {fila}
                                          </Link>
                                        ) : (
                                          <div
                                            key={seccion.id}
                                            title={`${seccion.habilidad} · ${seccion.titulo}`}
                                            aria-label={etiqueta}
                                            aria-disabled="true"
                                          >
                                            {fila}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </PanelDesplegable>
                    </section>
                  )}
                </>
              )}
            </TransicionPresencia>
          </main>

          <aside className="min-w-0 space-y-5 lg:sticky lg:top-20">
            <TarjetaBento className="space-y-5 rounded-[2rem] border border-duo-line/70 bg-white/80 p-5 backdrop-blur-sm dark:border-white/10 dark:bg-[#0E1119]/75">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="micro-suave text-duo-muted dark:text-[#A28E96]">
                    Desafíos del día
                  </p>
                  <h2 className="titulo-editorial mt-1 text-lg text-duo-ink dark:text-white">
                    Cada día cuenta
                  </h2>
                </div>
                <Link
                  href="/ranked"
                  className="shrink-0 text-xs font-semibold text-duo-blue hover:underline dark:text-duo-yellow"
                >
                  Ranked
                </Link>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-duo-yellow/20 text-duo-yellow-dark dark:text-duo-yellow">
                    <Icono nombre="rayo" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-duo-ink dark:text-[#EFE7EA]">Meta de XP</p>
                    <BarraAnimada valor={metaDiariaXp} color="bg-duo-yellow" className="mt-1.5" />
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F6E4D6] text-[#B25C36] dark:bg-[#2A130A]/60">
                    <Icono nombre="fuego" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-duo-ink dark:text-[#EFE7EA]">
                      Mantén tu racha
                    </p>
                    <BarraAnimada
                      valor={Math.min(100, perfil.racha_dias * 33.4)}
                      color="bg-[#B25C36]"
                      className="mt-1.5"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-duo-line pt-4 dark:border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <p className="micro-suave text-duo-muted dark:text-[#A28E96]">
                    Actividad · últimos 7 días
                  </p>
                  <span className="shrink-0 whitespace-nowrap rounded-md bg-white px-2 py-0.5 text-xs font-semibold tabular-nums text-duo-ink dark:bg-[#141824] dark:text-white">
                    {diasActivos}/7 días
                  </span>
                </div>
                <div className="mt-3 flex h-24 items-end justify-between gap-1.5">
                  {["L", "M", "X", "J", "V", "S", "D"].map((dia, indice) => {
                    const xp = xpSemanal[indice];
                    const altura = xp > 0 ? Math.max(18, (xp / maxXpSemanal) * 100) : 8;
                    return (
                      <div
                        key={dia}
                        className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                      >
                        <motion.span
                          title={`${dia}: ${xp} XP`}
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: 1 }}
                          transition={{
                            duration: reducirMovimiento ? 0 : DURACION,
                            delay: reducirMovimiento ? 0 : indice * 0.05,
                            ease: EASE_SALIDA,
                          }}
                          style={{ height: `${altura}%`, transformOrigin: "bottom" }}
                          className={`w-full max-w-7 rounded-t-lg ${
                            xp > 0
                              ? "bg-gradient-to-t from-duo-green to-duo-yellow shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]"
                              : "bg-duo-line dark:bg-[#1A1F2B]"
                          }`}
                        />
                        <span
                          className={`text-xs font-semibold ${
                            xp > 0
                              ? "text-duo-green-dark dark:text-duo-yellow"
                              : "text-duo-muted dark:text-[#8A7680]"
                          }`}
                        >
                          {dia}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="micro-suave mt-2 text-[10px] text-duo-muted dark:text-[#A28E96]">
                  Meta semanal · {Math.round((diasActivos / 7) * 100)}% completada
                </p>
                <BarraAnimada
                  valor={(diasActivos / 7) * 100}
                  color="bg-gradient-to-r from-duo-green to-duo-yellow"
                  className="mt-1"
                />
              </div>
            </TarjetaBento>
          </aside>
        </div>
      </div>
    </div>
  );
}
