"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Aguila } from "../Aguila";
import { IconoUnidad } from "./IconosUnidad";
import { EnlaceBoton } from "../Boton";
import { Icono } from "../Icono";
import { desgloseEjercicios, obtenerActividadCamino } from "@/lib/actividadCamino";
import { META_COMUNICATIVA, TOTAL_ETAPAS, estrellasEtapa, type EtapaCamino, type NodoCamino } from "@/lib/camino";
import type { LeccionEnCurso, SeccionHecha } from "@/lib/resumen";
import { estiloEtapa, unir } from "@/lib/tema";

interface PropsTramo {
  etapa: EtapaCamino;
  mejores: Readonly<Record<string, SeccionHecha>>;
  leccionEnCurso: LeccionEnCurso | null;
  avatarId: string;
  alVerse: (etapa: number, unidad: number) => void;
}
const TEXTO_ESTADO: Record<NodoCamino["estado"], string> = {
  completada: "Completada", actual: "Siguiente", disponible: "Disponible", bloqueada: "Cerrada",
};

export function TramoEtapa({ etapa, mejores, leccionEnCurso, avatarId, alVerse }: PropsTramo) {
  const foco = leccionEnCurso?.seccionId ? etapa.nodos.find(n=>n.seccion.id===leccionEnCurso.seccionId)?.seccion : undefined;
  const actual = foco ?? etapa.actual;
  const unidadInicial = etapa.unidades.find(u=>actual && actual.numero>=u.inicio && actual.numero<=u.fin)?.numero ?? 1;
  const [unidadElegida,setUnidadElegida]=useState<number|null>(null);
  const [seleccion,setSeleccion]=useState<string|null>(null);
  const [expandida,setExpandida]=useState<boolean|null>(null);
  const abierta = expandida ?? (etapa.accesible && Boolean(etapa.actual||foco));
  const unidad=etapa.unidades.find(u=>u.numero===(unidadElegida??unidadInicial))??etapa.unidades[0];
  const nodos=etapa.nodos.slice(unidad.inicio-1,unidad.fin);
  const elegida=nodos.find(n=>n.seccion.id===seleccion);
  const ref=useRef<HTMLElement>(null);
  const fichaRef=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=fichaRef.current;
    if(seleccion&&dialog&&!dialog.open)dialog.showModal();
    else if(!seleccion&&dialog?.open)dialog.close();
  },[seleccion]);
  const estrellas=estrellasEtapa(etapa);
  useEffect(()=>{
    const el=ref.current;
    if(!el)return;
    const obs=new IntersectionObserver(([e])=>{if(e.isIntersecting)alVerse(etapa.numero,unidad.numero);},{rootMargin:"-15% 0px -45% 0px"});
    obs.observe(el); return ()=>obs.disconnect();
  },[alVerse,etapa.numero,unidad.numero]);
  function cambiarUnidad(numero:number){
    setUnidadElegida(numero);setSeleccion(null);setExpandida(true);alVerse(etapa.numero,numero);
  }
  return <section ref={ref} id={`etapa-${etapa.numero}`} aria-labelledby={`titulo-etapa-${etapa.numero}`} style={estiloEtapa(etapa.numero)} className="scroll-mt-28 overflow-hidden rounded-[1.65rem] border border-tinta/10 bg-tarjeta shadow-plana">
    <div className={unir("relative overflow-hidden bg-(--e) p-3 text-(--e-texto) sm:p-6",!etapa.accesible&&"saturate-[0.6]")}>
      <div aria-hidden className="pointer-events-none absolute -right-7 -top-12 text-[10rem] font-display font-semibold leading-none opacity-[0.12]">{etapa.numero}</div>
      <div className="relative flex items-start gap-3">
        <div className="hidden size-12 shrink-0 place-items-center rounded-2xl bg-(--e-texto)/12 sm:grid sm:size-16"><IconoUnidad etapa={etapa.numero} seccion={unidad.inicio} tamano={30}/></div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold opacity-80">Etapa {etapa.numero} / {TOTAL_ETAPAS} · {etapa.config.etiquetaNivel}</p>
          <h2 id={`titulo-etapa-${etapa.numero}`} className="mt-0.5 font-display text-base font-semibold leading-tight sm:text-2xl">{etapa.titulo}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold sm:text-sm"><span>{etapa.completadas}/{etapa.total} secciones</span><span className="flex items-center gap-1"><Icono nombre="estrella" tamano={15} relleno/>{estrellas.ganadas}/{estrellas.posibles}</span>{!etapa.accesible&&<span className="flex items-center gap-1"><Icono nombre="candado" tamano={14}/> Cerrada</span>}</p>
        </div>
        {etapa.accesible&&<button type="button" aria-expanded={abierta} aria-controls={`unidades-${etapa.numero}`} onClick={()=>setExpandida(!abierta)} className="grid size-11 shrink-0 place-items-center rounded-xl bg-(--e-texto)/15" aria-label={abierta?"Ocultar unidades":"Mostrar unidades"}><Icono nombre={abierta?"x":"mas"} tamano={22}/></button>}
      </div>
      <div role="progressbar" aria-label="Avance de etapa" aria-valuenow={etapa.completadas} aria-valuemin={0} aria-valuemax={etapa.total} className="relative mt-2 h-1.5 overflow-hidden sm:mt-4 sm:h-2 rounded-full bg-(--e-texto)/20"><div className="h-full rounded-full bg-(--e-texto)" style={{width:`${100*etapa.completadas/Math.max(1,etapa.total)}%`}}/></div>
    </div>
    {!etapa.accesible ? <EtapaCerrada numero={etapa.numero}/> : abierta ? <div id={`unidades-${etapa.numero}`} className="p-3 sm:p-5">
      <nav aria-label={`Unidades de la etapa ${etapa.numero}`} className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {etapa.unidades.map(u=>{const total=u.fin-u.inicio+1;return <button key={u.numero} type="button" onClick={()=>cambiarUnidad(u.numero)} aria-pressed={u.numero===unidad.numero} aria-label={`Unidad ${u.numero}: ${u.tema}, ${u.hechas} de ${total} secciones`} className={unir("min-w-0 rounded-xl border px-1 py-2 text-center text-xs font-semibold transition-colors sm:px-2",u.numero===unidad.numero?"border-(--e-hondo) bg-(--e-claro) text-tinta":"border-linea bg-papel hover:bg-(--e-claro)")}>
          <span className="block font-display text-base">{u.hechas===total?<Icono nombre="check" tamano={18} className="mx-auto"/>:u.numero}</span><span className="block text-[0.68rem] text-tinta-suave">{u.hechas}/{total}</span>
        </button>})}
      </nav>
      <div className="mt-4 flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-(--e-claro) text-(--e-hondo)"><IconoUnidad etapa={etapa.numero} seccion={unidad.inicio} tamano={26}/></div>
        <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-tinta-suave">Unidad {unidad.numero}</p><h3 className="font-display text-lg font-semibold leading-tight">{unidad.tema}</h3></div>
        <span className="shrink-0 rounded-full bg-papel px-2.5 py-1 text-xs font-semibold">{unidad.hechas}/{unidad.fin-unidad.inicio+1}</span>
      </div>
      <div className="relative mx-auto mt-3 max-w-[30rem]">
        <ol className="relative isolate" aria-label="Sendero de lecciones">
          {nodos.map((n,i)=>{
            const posiciones=[28,22,28,72,78,72,28,22,28,72];
            const x=posiciones[i%posiciones.length];
            const siguienteX=posiciones[(i+1)%posiciones.length];
            const esActual=n.estado==="actual"||leccionEnCurso?.seccionId===n.seccion.id;
            const hecha=n.estado==="completada";
            const cerrada=n.estado==="bloqueada"&&!esActual;
            const jefe=obtenerActividadCamino(n.seccion).tipo==="evaluación";
            const tramoHecho=hecha&&nodos[i+1]?.estado!=="bloqueada";
            return <li key={n.seccion.id} className="relative flex min-h-[7.25rem] items-center">
              {i<nodos.length-1&&<span aria-hidden className="pointer-events-none absolute top-1/2 z-[-1] h-full rounded-lg" style={{
                left:`${Math.min(x,siguienteX)}%`,width:`${Math.abs(x-siguienteX)}%`,
                background:tramoHecho?"var(--e-hondo)":"var(--color-papel-hondo)",
                clipPath:x<siguienteX?"polygon(0 0, 4px 0, 100% calc(100% - 5px), 100% 100%, calc(100% - 4px) 100%, 0 5px)":"polygon(100% 0, calc(100% - 4px) 0, 0 calc(100% - 5px), 0 100%, 4px 100%, 100% 5px)",
              }}/>}
              <button type="button" aria-label={`Sección ${n.seccion.numero}: ${n.seccion.titulo}. ${TEXTO_ESTADO[n.estado]}`} aria-haspopup="dialog" aria-current={esActual?"step":undefined} onClick={()=>setSeleccion(n.seccion.id)} className={unir("absolute top-1/2 z-10 grid size-[4.25rem] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[1.6rem] border-[3px] transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tinta",cerrada?"border-linea bg-papel-hondo text-tinta-tenue shadow-[0_5px_0_var(--color-linea)]":"border-(--e-hondo) bg-(--e) text-(--e-texto) shadow-[0_6px_0_var(--e-hondo)]",esActual&&"ring-4 ring-(--e-claro) ring-offset-4 ring-offset-(--e-hondo)",jefe&&"rounded-[1.15rem]")} style={{left:`${x}%`}}>
                {jefe?<Icono nombre="corona" tamano={30}/>:<IconoUnidad etapa={etapa.numero} seccion={n.seccion.numero} tamano={29}/>}
                {hecha&&<span className="absolute -bottom-2 -right-2 grid size-6 place-items-center rounded-full border-2 border-tarjeta bg-menta-hondo text-white"><Icono nombre="check" tamano={13} grosor={3}/></span>}
                {cerrada&&<span className="absolute -bottom-2 -right-2 grid size-6 place-items-center rounded-full border-2 border-tarjeta bg-papel-hondo text-tinta-suave"><Icono nombre="candado" tamano={12}/></span>}
              </button>
              <button type="button" aria-label={`Detalles de ${n.seccion.titulo}`} aria-haspopup="dialog" onClick={()=>setSeleccion(n.seccion.id)} className={unir("relative min-w-0 flex-1 rounded-xl px-2 py-1.5 text-left text-sm leading-snug",x>50&&"text-right",cerrada?"text-tinta-suave":"text-tinta")} style={x<50?{marginLeft:`calc(${x}% + 43px)`,marginRight:"2px"}:{marginRight:`calc(${100-x}% + 43px)`,marginLeft:"2px"}}>
                {esActual&&<span className="mb-1 inline-flex items-center gap-1 rounded-md bg-tinta px-2 py-1 text-[0.65rem] font-bold text-white"><Icono nombre="play" tamano={11}/>{leccionEnCurso?.seccionId===n.seccion.id?"CONTINUAR":"SIGUE AQUÍ"}</span>}
                <span className="block text-[0.65rem] font-semibold text-tinta-suave">{jefe?"Reto de unidad":`Nivel ${n.seccion.numero}`}</span>
                <span className="block break-words font-semibold">{n.seccion.titulo}</span>
                {hecha&&<span className={unir("mt-1 flex gap-0.5",x>50&&"justify-end")} aria-label={`${n.estrellas} estrellas de 3`}>{[1,2,3].map(k=><Icono key={k} nombre="estrella" tamano={14} relleno={k<=n.estrellas} className={k<=n.estrellas?"text-sol-hondo":"text-tinta-tenue"}/>)}</span>}
              </button>
            </li>
          })}
        </ol>
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-linea bg-papel p-3">
          <Aguila personaje={avatarId} tamano={55} animo="feliz" decorativa className="shrink-0"/>
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{unidad.hechas===nodos.length?"¡Unidad completada!":"Fin de la unidad"}</p><p className="text-xs text-tinta-suave">{unidad.hechas}/{nodos.length} niveles completados</p></div>
          {unidad.numero<etapa.unidades.length&&<button type="button" onClick={()=>{cambiarUnidad(unidad.numero+1);ref.current?.scrollIntoView({block:"start"});}} className="grid size-11 shrink-0 place-items-center rounded-xl bg-(--e-claro) text-tinta" aria-label="Ver siguiente unidad"><Icono nombre="flecha-der" tamano={20}/></button>}
        </div>
      </div>
      <dialog ref={fichaRef} onClose={()=>setSeleccion(null)} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}} aria-label="Detalles de la lección" className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-[1.6rem] border border-linea bg-tarjeta p-3 text-tinta shadow-suave backdrop:bg-tinta/45 sm:inset-0 sm:m-auto sm:rounded-[1.6rem]">
        {elegida&&<div><div className="flex items-center justify-between gap-2 px-2 pb-2"><span className="text-sm font-semibold text-tinta-suave">{TEXTO_ESTADO[elegida.estado]}</span><button type="button" autoFocus onClick={()=>fichaRef.current?.close()} aria-label="Cerrar detalles" className="grid size-11 place-items-center rounded-xl bg-papel"><Icono nombre="x" tamano={20}/></button></div><FichaSeccion nodo={elegida} mejor={mejores[elegida.seccion.id]} enCurso={leccionEnCurso?.seccionId===elegida.seccion.id?leccionEnCurso:null}/></div>}
      </dialog>
      <p className="mt-4 border-t border-linea pt-3 text-sm text-tinta-suave"><span className="block text-xs font-semibold">Meta de la etapa</span><span lang="en" className="font-medium">{META_COMUNICATIVA[etapa.numero]}</span></p>
    </div>:<button type="button" onClick={()=>setExpandida(true)} className="flex min-h-12 w-full items-center justify-between px-4 text-left text-sm font-semibold hover:bg-papel sm:px-6">Ver {etapa.unidades.length} unidades <Icono nombre="flecha-der" tamano={18}/></button>}
  </section>;
}

function FichaSeccion({
  nodo,
  mejor,
  enCurso,
}: {
  nodo: NodoCamino;
  mejor: SeccionHecha | undefined;
  enCurso: LeccionEnCurso | null;
}) {
  const { seccion, estado } = nodo;
  const desglose = desgloseEjercicios(seccion);
  return (
    <div className="rounded-2xl border border-linea bg-tarjeta p-4 text-tinta sm:p-5">
      <div className="flex items-center justify-between gap-3 text-[0.82rem] font-medium text-tinta-suave">
        <span className="numeros">Sección {seccion.numero} de 50</span>
        <span className="numeros rounded-full bg-(--e-claro) px-2.5 py-0.5 text-tinta">+{seccion.xp} XP</span>
      </div>
      <h4 className="ancho-90 mt-2 text-[1.3rem] font-semibold">{seccion.titulo}</h4>
      <p className="mt-1 text-[0.98rem] text-tinta-suave">
        {seccion.tema}. <span lang="en">{seccion.habilidad}</span>
      </p>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Ejercicios">
        {desglose.map((d) => (
          <li
            key={d.tipo}
            className="numeros inline-flex items-center gap-1.5 rounded-full bg-papel px-2.5 py-1 text-[0.82rem] font-medium"
          >
            <Icono nombre={d.icono} tamano={15} />
            {d.cantidad} {d.etiqueta.toLowerCase()}
          </li>
        ))}
      </ul>

      {estado === "bloqueada" ? (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-papel px-3 py-2.5 text-[0.9rem] font-medium text-tinta-suave">
          <Icono nombre="candado" tamano={18} />
          Termina la sección anterior para abrir esta.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {estado === "completada" && mejor && (
            <p className="numeros text-[0.9rem] font-medium text-tinta-suave">
              Tu mejor resultado: {mejor.mejor} de {mejor.total}
              {mejor.intentos > 1 ? `, en ${mejor.intentos} intentos` : ""}
            </p>
          )}
          <EnlaceBoton
            href={`/seccion/${seccion.id}`}
            tono={estado === "completada" ? "papel" : "etapa"}
            tamano="lg"
            ancho
            icono={estado === "completada" ? "recargar" : "play"}
          >
            {enCurso ? "Seguir donde ibas" : estado === "completada" ? "Repasar" : "Empezar"}
          </EnlaceBoton>
        </div>
      )}
    </div>
  );
}

function EtapaCerrada({ numero }: { numero: number }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-linea bg-tarjeta px-4 py-4 sm:px-6">
    <p className="flex items-center gap-2 text-sm font-medium text-tinta-suave"><Icono nombre="candado" tamano={18}/> Completa la etapa {numero-1} para continuar.</p>
    <Link href={`/examen-salto/${numero}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-(--e-claro) px-3 text-sm font-semibold text-tinta hover:underline"><Icono nombre="saltar" tamano={18}/> Examen de salto</Link>
  </div>;
}
