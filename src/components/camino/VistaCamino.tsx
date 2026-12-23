"use client";

import { use, useCallback, useMemo, useState } from "react";
import { browser } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { EnlaceJuegos } from "../Juegos";
import { Cuaderno } from "./Cuaderno";
import { Diagnostico } from "./Diagnostico";
import { TutorialInicio } from "./TutorialInicio";
import { Bitacora } from "./Bitacora";
import { CieloCamino } from "./CieloCamino";
import { IndicadorMovil, RielEtapas } from "./RielEtapas";
import { TramoEtapa } from "./TramoEtapa";
import { construirCamino, etapaEnFoco } from "@/lib/camino";
import { useAjustesClaret } from "@/lib/configuracion";
import { obtenerSeccion } from "@/lib/contenidoExtendido";
import { sincronizarSeccionesPendientes } from "@/lib/leccion";
import { mensajeMotivacional } from "@/lib/motivacion";
import { useAvatarId, useEtapaDesbloqueada } from "@/lib/progreso";
import { rachaVigente } from "@/lib/racha";
import { ahoraMs } from "@/lib/ranked";
import { refrescarResumen, useResumenEstudiante } from "@/lib/resumen";
import { estiloEtapa, tintaEtapa } from "@/lib/tema";
import { useSeccionesCompletadas } from "@/lib/useCompletadas";
import { refrescarPerfil, usePerfil } from "@/lib/usePerfil";

function saludoPorHora(hora: number) {
  if (hora < 12) return "Buenos días";
  if (hora < 19) return "Buenas tardes";
  return "Buenas noches";
}

export function VistaCamino() {
  use(browser("La sesión y el progreso del estudiante viven en el navegador."));
  const { perfil, cargando } = usePerfil("estudiante");
  const { resumen, cargando: cargandoResumen } = useResumenEstudiante(perfil?.id);
  const [etapaDesbloqueada] = useEtapaDesbloqueada();
  const [avatarId] = useAvatarId();
  const [ajustes] = useAjustesClaret();
  const { completadas, pendientes, hayLocales } = useSeccionesCompletadas(perfil?.id, resumen.secciones);
  const reducir = useReducedMotion();
  const [vista, setVista] = useState({ etapa: 0, unidad: 1 });
  const [, setVersionCola] = useState(0);

  const camino = useMemo(
    () => construirCamino(completadas, etapaDesbloqueada, resumen.secciones),
    [completadas, etapaDesbloqueada, resumen.secciones]
  );

  const alVerse = useCallback((etapa: number, unidad: number) => {
    setVista((v) => (v.etapa === etapa && v.unidad === unidad ? v : { etapa, unidad }));
  }, []);

  const reintentar = useCallback(() => {
    if (!perfil) return;
    void sincronizarSeccionesPendientes(perfil.id).then(() => {
      void refrescarResumen();
      void refrescarPerfil();
      setVersionCola((v) => v + 1);
    });
  }, [perfil]);

  if (cargando || !perfil || (cargandoResumen && !hayLocales)) {
    return <PantallaCarga />;
  }

  const racha = rachaVigente(perfil, ahoraMs());
  const foco = etapaEnFoco(camino);
  const etapaActiva = vista.etapa || foco.numero;
  const enCurso = resumen.leccionEnCurso;
  const seccionEnCurso = enCurso ? obtenerSeccion(enCurso.seccionId) : undefined;
  const siguiente = seccionEnCurso ?? foco.actual;
  const etapaSiguiente = siguiente?.etapaNumero ?? foco.numero;
  const nombre = perfil.nombre_completo.trim().split(/\s+/)[0] || "estudiante";
  const ahora = new Date();
  const temaRepaso = Object.values(resumen.secciones).filter(x => x.total > 0 && x.mejor / x.total < .7).sort((a,b) => a.mejor/a.total - b.mejor/b.total)[0];
  const repaso = temaRepaso && obtenerSeccion(temaRepaso.id);
  const titular = seccionEnCurso ? "Retoma tu lección" : "Tu camino en inglés";

  return (
    <div className="relative">
      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10"
        initial={false}
        animate={{ backgroundColor: tintaEtapa(etapaActiva).claro }}
        transition={{ duration: reducir ? 0 : 0.9, ease: "easeOut" }}
      />
      <CieloCamino etapa={etapaActiva} />

      <div className="relative z-[1] mx-auto grid grid-cols-1 max-w-[92rem] gap-x-10 gap-y-4 px-3 pb-28 pt-4 sm:px-6 lg:grid-cols-[3.25rem_minmax(0,1fr)_minmax(16rem,20rem)] lg:pt-7 xl:gap-x-10">
        <div className="hidden lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:block">
          <RielEtapas camino={camino} activa={etapaActiva} unidad={vista.unidad} />
        </div>

        <header className="relative lg:col-start-2 lg:row-start-1" style={estiloEtapa(etapaSiguiente)}>
          <p className="hidden font-display text-[1.05rem] font-medium text-tinta-suave lg:block">
            {saludoPorHora(ahora.getHours())}, {nombre}.
          </p>
          <div className="flex items-center justify-between gap-2">
            <h1 className="min-w-0 font-display text-[clamp(1.25rem,4vw,2.8rem)] font-semibold leading-tight">{titular}</h1>
            <div className="flex shrink-0 items-center gap-2">
              <TutorialInicio usuarioId={perfil.id} compacto />
              {siguiente&&<a href={`#nivel-${siguiente.id}`} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-tinta px-2.5 text-xs font-semibold text-white sm:px-3 sm:text-sm" aria-label="Mi nivel"><Icono nombre="play" tamano={15}/>Mi nivel</a>}
            </div>
          </div>
          {ajustes.mensajes && (
            <p className="mt-1 hidden max-w-[34rem] text-sm text-tinta-suave lg:block">
              {mensajeMotivacional(perfil.xp_total + ahora.getDate())}
            </p>
          )}

          <div className="mt-3 grid grid-cols-3 divide-x divide-tinta/10 rounded-2xl border border-tinta/8 bg-tarjeta/95 py-2 shadow-plana lg:py-3" aria-label="Progreso de hoy">
            {[{icono:"rayo" as const,valor:`${resumen.xpHoy}/${resumen.metaDiariaXp}`,etiqueta:"XP hoy",tono:"bg-sol-claro text-sol-hondo"},{icono:"fuego" as const,valor:`${racha}`,etiqueta:"Racha · días",tono:"bg-coral-claro text-coral-hondo"},{icono:"diamante" as const,valor:`${perfil.diamanticos}`,etiqueta:"Diamanticos",tono:"bg-turquesa-claro text-turquesa-hondo"}].map(m=><div key={m.etiqueta} className="flex min-w-0 flex-col items-center gap-1 px-1.5 text-center sm:flex-row sm:justify-center sm:gap-2"><span className={`grid size-8 shrink-0 place-items-center rounded-xl ${m.tono}`}><Icono nombre={m.icono} tamano={20} grosor={2.2}/></span><div className="min-w-0"><p className="numeros font-display text-base font-semibold leading-tight sm:text-xl">{m.valor}</p><p className="text-[0.65rem] font-medium text-tinta-suave sm:text-xs">{m.etiqueta}</p></div></div>)}
          </div>

          {siguiente && (
            <div className="relative mt-3 hidden overflow-hidden rounded-[1.65rem] lg:block bg-(--e) p-3 text-(--e-texto) shadow-suave sm:p-6">
              <div aria-hidden className="pointer-events-none absolute -right-10 -top-14 size-56 rounded-full border-[28px] border-(--e-texto)/10"/>
              <div className="relative flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold opacity-80">{enCurso?enCurso.indice>=16?"Resultado pendiente":`Pregunta ${enCurso.indice+1}/16 · ${enCurso.vidas} vidas`:`Etapa ${siguiente.etapaNumero} · Sección ${siguiente.numero}`}</p>
                  <h2 className="mt-1 font-display text-xl font-semibold leading-tight sm:text-2xl">{siguiente.titulo}</h2>
                  <p className="mt-1 text-sm opacity-85">{siguiente.tema}</p>
                </div>
                <Aguila personaje={avatarId} tamano={80} animo="feliz" decorativa className="shrink-0"/>
              </div>
              <EnlaceBoton href={`/seccion/${siguiente.id}`} tono="tinta" tamano="lg" icono="play" ancho className="relative mt-3">{enCurso?"Continuar lección":"Empezar lección"}</EnlaceBoton>
            </div>
          )}
          <div className="mt-3 hidden flex-wrap gap-2 lg:flex"><EnlaceBoton href="/tareas" tono="papel" tamano="sm" icono="calendario">Mis tareas</EnlaceBoton><a href="#cuaderno" className="inline-flex min-h-9 items-center gap-2 rounded-xl bg-tarjeta px-3 text-sm font-semibold shadow-plana"><Icono nombre="libro" tamano={15}/> Mis errores</a><EnlaceJuegos className="inline-flex min-h-9 items-center gap-2 rounded-xl bg-tarjeta px-3 text-sm font-semibold shadow-plana"><Icono nombre="play" tamano={15}/> Juegos</EnlaceJuegos></div>
        </header>

        <aside aria-label="Bitácora" className="order-last lg:order-none lg:col-start-3 lg:row-span-2 lg:row-start-1">
          <div className="space-y-4 lg:max-h-none lg:pb-6"><div className="flex flex-wrap gap-2 lg:hidden"><a href="#cuaderno" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-tarjeta px-3 text-sm font-semibold shadow-plana"><Icono nombre="libro" tamano={15}/> Mis errores</a><EnlaceJuegos className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-tarjeta px-3 text-sm font-semibold shadow-plana"><Icono nombre="play" tamano={15}/> Juegos</EnlaceJuegos></div>
            <Bitacora
              perfil={perfil}
              racha={racha}
              resumen={resumen}
              pendientes={pendientes.length}
              alReintentar={reintentar}
            />
            {repaso && temaRepaso && !enCurso && <section className="rounded-2xl bg-tarjeta p-4 shadow-plana"><h2 className="font-semibold">Repaso recomendado</h2><p className="mt-1 text-sm text-tinta-suave">{repaso.tema} · {temaRepaso.mejor}/{temaRepaso.total} aciertos</p><EnlaceBoton href={`/seccion/${repaso.id}`} tono="papel" tamano="sm" className="mt-3">Repasar tema</EnlaceBoton></section>}
            <Cuaderno usuarioId={perfil.id} />
            <Diagnostico />
          </div>
        </aside>

        <div className="min-w-0 space-y-3 lg:col-start-2 lg:row-start-2">
          <div className="hidden items-center justify-between gap-2 lg:flex"><h2 className="font-display text-lg font-semibold">Explora el camino</h2><span className="text-xs font-semibold text-tinta-suave">{camino.reduce((t,e)=>t+e.completadas,0)}/400 secciones</span></div>
          <IndicadorMovil camino={camino} activa={etapaActiva} unidad={vista.unidad} />
          {camino.map((etapa) => (
            <TramoEtapa
              key={etapa.numero}
              etapa={etapa}
              mejores={resumen.secciones}
              leccionEnCurso={enCurso}
              seccionDestacadaId={siguiente?.id}
              avatarId={avatarId}
              alVerse={alVerse}
            />
          ))}
          <div className="mt-6 flex items-center gap-3 border-t border-tinta/10 pt-4">
            <Aguila personaje={avatarId} tamano={60} animo="celebra" decorativa />
            <p className="font-display text-sm font-medium text-tinta-suave">
              Aquí termina el camino: ocho etapas, 400 secciones, del primer saludo a los matices del inglés.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

