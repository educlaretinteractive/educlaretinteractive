"use client";

import { use, useCallback, useMemo, useState } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { PantallaCarga } from "../Cargando";
import { Bitacora } from "./Bitacora";
import { TramoEtapa } from "./TramoEtapa";
import { construirCamino, etapaEnFoco } from "@/lib/camino";
import { useAjustesClaret } from "@/lib/configuracion";
import { obtenerSeccion } from "@/lib/contenidoExtendido";
import { sincronizarSeccionesPendientes } from "@/lib/leccion";
import { useAvatarId, useEtapaDesbloqueada } from "@/lib/progreso";
import { rachaVigente } from "@/lib/racha";
import { ahoraMs } from "@/lib/ranked";
import { refrescarResumen, useResumenEstudiante } from "@/lib/resumen";
import { useSeccionesCompletadas } from "@/lib/useCompletadas";
import { refrescarPerfil, usePerfil } from "@/lib/usePerfil";

export function VistaCamino() {
  use(browser("La sesión y el progreso del estudiante viven en el navegador."));
  const { perfil, cargando } = usePerfil("estudiante");
  const { resumen, cargando: cargandoResumen } = useResumenEstudiante(perfil?.id);
  const [etapaDesbloqueada] = useEtapaDesbloqueada();
  const [avatarId] = useAvatarId();
  const [ajustes] = useAjustesClaret();
  const { completadas, pendientes, hayLocales } = useSeccionesCompletadas(perfil?.id, resumen.secciones);
  const reducir = useReducedMotion() || ajustes.movimiento === "reducido";
  const [seleccion, setSeleccion] = useState<number | null>(null);
  const [verActividad, setVerActividad] = useState(false);
  const [, setVersionCola] = useState(0);
  const camino = useMemo(() => construirCamino(completadas, etapaDesbloqueada, resumen.secciones), [completadas, etapaDesbloqueada, resumen.secciones]);
  const reintentar = useCallback(() => {
    if (!perfil) return;
    void sincronizarSeccionesPendientes(perfil.id).then(() => {
      void refrescarResumen();
      void refrescarPerfil();
      setVersionCola(v => v + 1);
    });
  }, [perfil]);
  const sinEvento = useCallback(() => {}, []);
  if (cargando || !perfil || (cargandoResumen && !hayLocales)) return <PantallaCarga />;

  const foco = etapaEnFoco(camino);
  const enCurso = resumen.leccionEnCurso;
  const siguiente = (enCurso ? obtenerSeccion(enCurso.seccionId) : undefined) ?? foco.actual;
  const etapa = camino.find(e => e.numero === (seleccion ?? siguiente?.etapaNumero)) ?? foco;
  const nombre = perfil.nombre_completo.trim().split(/\s+/)[0] || "estudiante";
  const racha = rachaVigente(perfil, ahoraMs());
  const etapaSiguiente = siguiente?.etapaNumero ?? foco.numero;
  const meta = Math.max(1, resumen.metaDiariaXp);
  const metaHoy = Math.min(100, resumen.xpHoy / meta * 100);

  function elegirEtapa(numero: number) {
    setSeleccion(numero);
    // El selector sigue visible; no se manda al estudiante al pie de otro camino.
    window.requestAnimationFrame(()=>document.getElementById("inicio-camino")?.scrollIntoView({ block:"start", behavior: reducir?"auto":"smooth" }));
  }

  return (
    <main className="mx-auto max-w-[54rem] px-4 pb-16 pt-6 sm:px-8 lg:pt-9">
      <motion.header initial={reducir?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:reducir?0:.35}}
        className="relative overflow-hidden rounded-[1.75rem] bg-white p-4 sm:p-6 edu-panel">
        <div className="flex items-center gap-4 sm:gap-7">
          <div className="min-w-0 flex-1">
            <h1 className="text-[clamp(1.8rem,4vw,2.65rem)] font-semibold !tracking-[-.04em]">¡Hola, {nombre}!</h1>
            <p className="mt-1 text-base text-tinta-suave">{siguiente?"¿Seguimos aprendiendo?":"¡Completaste tu camino!"}</p>
          </div>
          <Aguila personaje={avatarId} tamano={112} animo="feliz" flotando={!reducir} decorativa className="h-auto w-16 shrink-0 sm:w-24" />
        </div>
        {siguiente ? <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="min-w-0"><p className="text-sm font-semibold text-cobalto-hondo">{enCurso?"Tu lección en curso":"Tu próxima lección"}</p><p className="mt-1 font-display text-lg font-semibold text-tinta sm:text-xl">{siguiente.titulo}</p></div>
            <Link href={`/seccion/${siguiente.id}`} className="edu-primary mt-1 flex min-h-13 w-full shrink-0 items-center justify-center rounded-xl bg-cobalto-hondo px-5 py-3 text-center text-base font-bold text-white sm:mt-0 sm:w-auto">{enCurso?"Continuar lección":"Empezar lección"}</Link>
          </div> : <Link href="/practica" className="edu-primary mt-5 inline-flex min-h-12 items-center rounded-xl bg-cobalto-hondo px-5 font-semibold text-white">Practicar inglés</Link>}
      </motion.header>

      <div className="mb-3 mt-2 flex items-center justify-between gap-3 px-1">
        <div className="min-w-0 flex-1"><p className="text-sm font-medium text-tinta-suave">{resumen.xpHoy>=meta?"¡Meta del día cumplida!":"Tu meta de hoy"}</p><div aria-hidden className="mt-2 h-2 max-w-80 overflow-hidden rounded-full bg-[#e5e7ee]"><span className="block h-full rounded-full bg-menta transition-[width] duration-500" style={{width:`${metaHoy}%`}}/></div></div>
        <button type="button" onClick={()=>setVerActividad(v=>!v)} aria-expanded={verActividad} aria-controls="actividad-camino" className="min-h-12 shrink-0 rounded-xl px-3 text-sm font-semibold text-cobalto-hondo underline-offset-4 hover:underline">{verActividad?"Ocultar progreso":"Ver mi progreso"}</button>
      </div>
      {verActividad&&<div id="actividad-camino" className="mb-5"><Bitacora perfil={perfil} racha={racha} resumen={resumen} pendientes={pendientes.length} alReintentar={reintentar}/></div>}
      {!verActividad&&pendientes.length>0&&<div role="status" className="mb-4 rounded-xl bg-sol-claro p-3 text-sm">Hay progreso guardado sin conexión. <button onClick={reintentar} className="ml-1 min-h-10 font-bold underline">Reintentar sincronización</button></div>}

      <section id="inicio-camino" aria-label="Camino de aprendizaje" className="relative scroll-mt-20">
        <div id="cambio-etapa" className="sticky top-[3.7rem] z-20 scroll-mt-[4.25rem] rounded-2xl bg-white/95 p-3 shadow-plana backdrop-blur-md sm:p-4">
          <label htmlFor="etapa-camino" className="block text-sm font-semibold text-tinta-suave">Elige tu etapa</label>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <select id="etapa-camino" value={etapa.numero} onChange={e=>elegirEtapa(Number(e.target.value))} className="min-h-12 min-w-0 flex-1 cursor-pointer rounded-xl border border-[#c7cbdc] bg-white px-3 py-2 text-base font-semibold text-tinta">
              {camino.map(e=><option key={e.numero} value={e.numero}>Etapa {e.numero} — {e.titulo}{e.numero===etapaSiguiente?" (actual)":!e.accesible?" (cerrada)":""}</option>)}
            </select>
            {etapa.numero!==etapaSiguiente&&<button type="button" onClick={()=>elegirEtapa(etapaSiguiente)} className="min-h-12 rounded-xl bg-cobalto-claro px-3 py-2 text-sm font-semibold text-cobalto-hondo">Volver a mi etapa</button>}
          </div>
          {siguiente&&etapa.numero===etapaSiguiente&&<button type="button" onClick={()=>{
            const nodo=document.getElementById(`nodo-${siguiente.id}`);
            nodo?.scrollIntoView({block:"center",behavior:reducir?"auto":"smooth"});
            nodo?.querySelector<HTMLButtonElement>("button")?.focus({preventScroll:true});
          }} className="mt-1 min-h-10 rounded-lg px-1 text-sm font-semibold text-cobalto-hondo underline-offset-4 hover:underline">Ir a mi lección en el camino ↓</button>}
        </div>
        <TramoEtapa key={etapa.numero} etapa={etapa} mejores={resumen.secciones} leccionEnCurso={enCurso} avatarId={avatarId} alVerse={sinEvento}/>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-plana">
          <button type="button" disabled={etapa.numero===1} onClick={()=>elegirEtapa(etapa.numero-1)} className="min-h-12 rounded-xl border border-linea px-4 font-semibold text-cobalto-hondo disabled:opacity-40">Etapa anterior</button>
          {etapa.numero<camino.length&&<button type="button" onClick={()=>elegirEtapa(etapa.numero+1)} className="min-h-12 rounded-xl bg-cobalto-hondo px-4 font-semibold text-white">Siguiente etapa</button>}
        </div>
      </section>
    </main>
  );
}
