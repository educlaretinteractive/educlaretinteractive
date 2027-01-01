"use client";

import Link from "next/link";
import { use, useCallback, useMemo, useState } from "react";
import { browser } from "react-dom";
import { motion, useReducedMotionConfig } from "framer-motion";
import { Aguila } from "../Aguila";
import { EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { IconoInterfaz } from "../IconoInterfaz";
import { Icono } from "../Icono";
import { EnlaceJuegos } from "../Juegos";
import { Cuaderno } from "./Cuaderno";
import { Diagnostico } from "./Diagnostico";
import { TutorialInicio } from "./TutorialInicio";
import { EnlaceRally } from "../EnlaceRally";
import { Bitacora } from "./Bitacora";
import { CieloCamino } from "./CieloCamino";
import { IndicadorMovil, RielEtapas } from "./RielEtapas";
import { TramoEtapa } from "./TramoEtapa";
import { construirCamino, etapaEnFoco, estrellasEtapa } from "@/lib/camino";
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
  const reducir = useReducedMotionConfig();
  const [progresoMovil, setProgresoMovil] = useState(false);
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
  const titular = "Tu camino";
  const etapaResumen = camino.find(e=>e.numero===etapaActiva) ?? foco;
  const estrellas = estrellasEtapa(etapaResumen);

  return (
    <div className="relative">
      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 opacity-40"
        initial={false}
        animate={{ backgroundColor: tintaEtapa(etapaActiva).claro }}
        transition={{ duration: reducir ? 0 : 0.9, ease: "easeOut" }}
      />
      <CieloCamino etapa={etapaActiva} />

      <div className="relative z-[1] mx-auto grid grid-cols-1 max-w-[92rem] gap-x-6 gap-y-4 px-4 pb-12 pt-4 sm:px-6 lg:pb-28 lg:grid-cols-[3.25rem_minmax(0,1fr)_minmax(15rem,18rem)] lg:pt-7 xl:gap-x-10">
        <div className="hidden lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:block">
          <RielEtapas camino={camino} activa={etapaActiva} unidad={vista.unidad} />
        </div>

        <header className="relative lg:col-start-2 lg:row-start-1" style={estiloEtapa(etapaSiguiente)}>
          <p className="hidden font-display text-[1.05rem] font-medium text-tinta-suave lg:block">
            {saludoPorHora(ahora.getHours())}, {nombre}.
          </p>
          <div className="flex items-center justify-between gap-2">
            <h1 className="min-w-0 font-display text-2xl font-semibold leading-tight lg:text-[clamp(1.3rem,3vw,2rem)]">
              <span className="lg:hidden">{progresoMovil?"Mi progreso":titular}</span>
              <span className="hidden lg:inline">{titular}</span>
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <button type="button" aria-controls="bitacora" aria-expanded={progresoMovil}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-cobalto-hondo lg:hidden"
                onClick={()=>setProgresoMovil(v=>!v)}>
                <span className="hidden min-[360px]:block"><IconoInterfaz nombre={progresoMovil?"flecha-izq":"progreso"} tamano={19} /></span>
                {progresoMovil?"Camino":"Progreso"}
              </button>
              <EnlaceRally etapa={etapaDesbloqueada} aria-label="Jugar Rattle Box Rally" className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-sol px-2.5 text-xs font-bold text-tinta shadow-plana sm:px-3 sm:text-sm">
                <Icono nombre="play" tamano={15} /> <span className="max-[359px]:hidden">Rally</span>
              </EnlaceRally>
              <TutorialInicio usuarioId={perfil.id} compacto />
              {siguiente&&<a href={`#nivel-${siguiente.id}`} className="hidden lg:inline-flex min-h-11 items-center gap-1 rounded-xl bg-tinta px-2.5 text-xs font-semibold text-white sm:px-3 sm:text-sm" aria-label="Mi nivel"><Icono nombre="play" tamano={15}/>Mi nivel</a>}
            </div>
          </div>
          {ajustes.mensajes && (
            <p className="mt-1 hidden max-w-[34rem] text-sm text-tinta-suave lg:block">
              {mensajeMotivacional(perfil.xp_total + ahora.getDate())}
            </p>
          )}

          {!progresoMovil && siguiente && (
            <Link href={`/seccion/${siguiente.id}`} className="mt-4 flex items-center gap-4 rounded-3xl bg-tarjeta p-4 shadow-suave lg:hidden">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-tinta-suave">
                  {enCurso ? enCurso.indice>=16 ? "Resultado pendiente" : `Pregunta ${enCurso.indice+1} de 16` : `Etapa ${siguiente.etapaNumero} · Sección ${siguiente.numero}`}
                </p>
                <h2 className="mt-1.5 text-xl font-semibold leading-tight">{siguiente.titulo}</h2>
                <span className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-tinta px-4 text-sm font-semibold text-white">
                  <Icono nombre="play" tamano={16}/>{enCurso?enCurso.indice>=16?"Ver resultado":"Continuar":"Empezar"}
                </span>
              </div>
              <Aguila personaje={avatarId} tamano={72} animo="feliz" decorativa className="shrink-0 max-[359px]:hidden"/>
            </Link>
          )}
          {!progresoMovil && pendientes.length>0 && <button type="button" className="mt-2 min-h-11 text-left text-sm font-semibold text-cobalto-hondo lg:hidden" onClick={()=>setProgresoMovil(true)}>Secciones anteriores sin confirmar · Revisar</button>}

          {siguiente && (
            <div className="relative mt-3 hidden overflow-hidden rounded-[1.65rem] lg:block bg-tarjeta p-3 text-tinta shadow-suave sm:p-6">
              <div aria-hidden className="pointer-events-none absolute -right-10 -top-14 size-56 rounded-full border-[28px] border-(--e)/15"/>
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
        </header>

        <aside id="bitacora" aria-label="Bitácora" className={`${progresoMovil?"block":"hidden"} min-w-0 lg:block lg:col-start-3 lg:row-span-2 lg:row-start-1`}>
          <div className="space-y-4 lg:max-h-none lg:pb-6"><div className="flex flex-wrap gap-2"><a href="#cuaderno" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-tarjeta px-3 text-sm font-semibold shadow-plana"><Icono nombre="libro" tamano={15}/> Mis errores</a><EnlaceJuegos className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-tarjeta px-3 text-sm font-semibold shadow-plana lg:hidden"><Icono nombre="play" tamano={15}/> Juegos</EnlaceJuegos></div>
            <section className="rounded-2xl bg-tarjeta p-5 shadow-plana lg:hidden">
              <p className="text-sm text-tinta-suave">Etapa {etapaResumen.numero} · {etapaResumen.config.etiquetaNivel}</p>
              <h2 className="mt-2 text-xl font-semibold leading-tight">{etapaResumen.titulo}</h2>
              <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm font-medium">
                <span>{etapaResumen.completadas}/{etapaResumen.total} secciones</span>
                <span>{estrellas.ganadas}/{estrellas.posibles} estrellas</span>
              </div>
              <progress className="mt-2 block h-2 w-full accent-cobalto" aria-label="Avance de la etapa" value={etapaResumen.completadas} max={etapaResumen.total}/>
            </section>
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

        <div className={`${progresoMovil?"hidden":"block"} min-w-0 lg:block lg:space-y-3 lg:col-start-2 lg:row-start-2`}>
          <div className="hidden items-center justify-between gap-2 lg:flex"><h2 className="font-display text-lg font-semibold">Explora el camino</h2><span className="text-xs font-semibold text-tinta-suave">{camino.reduce((t,e)=>t+e.completadas,0)}/400 secciones</span></div>
          <IndicadorMovil nivel={siguiente?.id} camino={camino} activa={etapaActiva} unidad={vista.unidad} />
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

