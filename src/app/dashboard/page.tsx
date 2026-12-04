"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
import { useSincronizacionMoneda } from "@/lib/tienda";
import {
  CLAVE_SECCIONES_COMPLETADAS,
  useEstadoRankedSincronizado,
  useEtapaDesbloqueada,
  useSincronizacionProgreso,
} from "@/lib/progreso";
import { Boton, Icono, MascotaClaret } from "@/components/ui";
import {
  ElementoEscalonado,
  EntradaEscalonada,
  TransicionPresencia,
} from "@/components/motion";
import { HeroDashboard } from "./HeroDashboard";
import { TarjetaEtapa } from "./TarjetaEtapa";
import { Conmutador } from "./Conmutador";
import { BandaEtapa } from "./BandaEtapa";
import { CaminoNodos } from "./CaminoNodos";
import { DetalleEstrella } from "./DetalleEstrella";
import { PanelLateral } from "./PanelLateral";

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
  const [mostrarGuiaCamino, setMostrarGuiaCamino] = useState(false);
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
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-duo-panel "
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

  const opcionesBloque = Array.from({ length: 5 }, (_, bloque) => {
    const inicio = bloque * 10 + 1;
    const hechas = seccionesEtapa.filter(
      (seccion) =>
        seccion.numero >= inicio && seccion.numero <= inicio + 9 && completadas.includes(seccion.id)
    ).length;
    return {
      id: `bloque-${bloque}`,
      etiqueta: `${inicio}–${inicio + 9}`,
      detalle: `${hechas}/10`,
      completa: hechas === 10,
      hechas,
    };
  });

  const seccionesVisibles = seccionesEtapa.slice(
    bloqueVisible * 10,
    bloqueVisible * 10 + 10
  );
  const seccionDetalle =
    seccionesVisibles.find((seccion) => seccion.id === seccionEnfocadaId) ??
    seccionesVisibles.find((seccion) => seccion.numero === numeroActual) ??
    seccionesVisibles[0];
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


  return (
    <div
      suppressHydrationWarning
      className="min-h-screen pb-24 text-[#181214] dark:text-[#F4EEF0] lg:pb-0"
    >
      <Header perfil={perfil} />

      {urgentes.length > 0 && (
        <div role="alert" className="border-b border-[#8C4A26]/40 bg-[#D9A075]/15">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#5A2A14] dark:text-[#F3C9A8] sm:px-6 lg:px-8 ">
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

      <div className="dash-fuentes">
        <HeroDashboard
          primerNombre={primerNombre}
          cfg={cfgEtapaSeleccionada}
          mensajeDelDia={mensajeDelDia}
          seccionActual={seccionActual}
          etapaDesbloqueada={estaEtapaDesbloqueada}
          completadasEtapa={completadasEtapa}
          totalEstrellas={TOTAL_SECCIONES_POR_ETAPA}
          porcentajeEtapa={porcentajeEtapa}
          bloques={opcionesBloque}
          bloqueActual={bloqueActual}
          nivel={perfil.nivel}
          xpEnNivel={xpEnNivel}
          xpTotal={perfil.xp_total}
          racha={perfil.racha_dias}
          diamanticos={inventario.diamanticos}
          siguienteLogro={siguienteLogro}
          frase={fraseMascota}
          alVerEtapas={() => setVistaEtapas(true)}
          mascotaAnimada={mascotaAnimada}
          alSaludar={saludarMascota}
        />

        <div className="bg-[#FAF7F2] dark:bg-[#140E11]">
          <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
            {error && (
              <p
                role="alert"
                className="mb-6 rounded-xl border-2 border-[#B81D38] bg-[#FDF2F4] dark:bg-[#2E1319] px-4 py-3 text-sm font-bold text-[#7A1026] dark:text-[#FFB3C0]"
              >
                {error}
              </p>
            )}

            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-12">
              <main className="min-w-0 space-y-6">
                <BandaEtapa
                  vistaEtapas={vistaEtapas}
                  cfg={cfgEtapaSeleccionada}
                  hechas={completadasEtapa}
                  total={TOTAL_SECCIONES_POR_ETAPA}
                  estacion={estacionesEtapa[0]}
                  mostrarGuia={mostrarGuiaCamino}
                  alternarGuia={() => setMostrarGuiaCamino((prev) => !prev)}
                  alCambiarVista={setVistaEtapas}
                />

                <TransicionPresencia
                  clave={vistaEtapas ? "etapas" : `camino-${etapaSeleccionada}`}
                  modo="wait"
                >
                  {vistaEtapas ? (
                    <EntradaEscalonada className="grid gap-5 md:grid-cols-2">
                      {CONFIGURACION_ETAPAS.map((etapaCfg) => {
                        const desbloqueada = etapaCfg.etapaNumero <= etapaDesbloqueada;
                        const seccionesCfg = obtenerSecciones(etapaCfg.etapaNumero);
                        const hechasCfg = seccionesCfg.filter((seccion) =>
                          completadas.includes(seccion.id)
                        ).length;
                        const terminada = hechasCfg >= TOTAL_SECCIONES_POR_ETAPA;
                        const indiceSiguiente = Math.min(hechasCfg, seccionesCfg.length - 1);
                        const temas = Array.from(
                          new Set(
                            seccionesCfg
                              .slice(indiceSiguiente, indiceSiguiente + 3)
                              .map((seccion) => seccion.tema)
                          )
                        ).slice(0, 3);
                        const estado = !desbloqueada
                          ? "bloqueada"
                          : terminada
                          ? "completada"
                          : etapaSeleccionada === etapaCfg.etapaNumero
                          ? "actual"
                          : "disponible";
                        return (
                          <ElementoEscalonado
                            key={etapaCfg.etapaNumero}
                            className={`h-full ${estado === "actual" ? "md:col-span-2" : ""}`}
                          >
                            <TarjetaEtapa
                              cfg={etapaCfg}
                              estado={estado}
                              hechas={hechasCfg}
                              total={TOTAL_SECCIONES_POR_ETAPA}
                              frase={FRASES_ETAPA[etapaCfg.etapaNumero]}
                              temas={temas}
                              onAbrir={() => {
                                setBloqueElegido(null);
                                setEtapaSeleccionada(etapaCfg.etapaNumero);
                                setVistaEtapas(false);
                              }}
                              onExamen={() => abrirExamenSalto(etapaCfg)}
                            />
                          </ElementoEscalonado>
                        );
                      })}
                    </EntradaEscalonada>
                  ) : !estaEtapaDesbloqueada ? (
                    <section className="rounded-3xl border-2 border-dashed border-[#CFC3B8] dark:border-[#4A3A40] p-7 sm:p-9 ">
                      <h3 className="titulo-editorial max-w-lg text-2xl text-[#181214] dark:text-[#F4EEF0] sm:text-3xl ">
                        Esta etapa se abre al terminar la anterior
                      </h3>
                      <p className="mt-2 max-w-md text-base font-semibold text-[#5A4A50] dark:text-[#CDBFC4] ">
                        También puedes saltar hasta aquí aprobando el examen.
                      </p>
                      <Boton
                        variante="amarillo"
                        className="mt-5"
                        onClick={() => abrirExamenSalto(cfgEtapaSeleccionada)}
                      >
                        Hacer examen de salto
                      </Boton>
                    </section>
                  ) : (
                    <section aria-label="Camino de la etapa" className="space-y-6">
                      <Conmutador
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
                      />
                      <TransicionPresencia
                        clave={`${etapaSeleccionada}-${bloqueVisible}`}
                        className="w-full max-w-[760px]"
                      >
                        <CaminoNodos
                          secciones={seccionesVisibles}
                          completadas={completadas}
                          numeroActual={numeroActual}
                          completadasEtapa={completadasEtapa}
                          seleccionadaId={seccionDetalle?.id}
                          onEnfocar={setSeccionEnfocadaId}
                        />
                      </TransicionPresencia>
                      <DetalleEstrella
                        seccion={seccionDetalle}
                        estado={estadoDetalle}
                        desbloqueada={desbloqueadaDetalle}
                      />
                    </section>
                  )}
                </TransicionPresencia>
              </main>

              <aside className="min-w-0">
                <PanelLateral
                  racha={perfil.racha_dias}
                  metaDiariaXp={metaDiariaXp}
                  diasActivos={diasActivos}
                  xpSemanal={xpSemanal}
                  maxXpSemanal={maxXpSemanal}
                  conAudio={ajustes.audio}
                />
              </aside>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
