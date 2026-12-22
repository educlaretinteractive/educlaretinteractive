"use client";

import { Aguila, type AnimoAguila } from "../Aguila";
import { Icono } from "../Icono";
import { unir } from "@/lib/tema";

type Competidor = { nombre: string; avatar?: string|null; puntos: number|string; detalle?: string; animo?: AnimoAguila; pendiente?: boolean };
interface Props {
  jugador: Competidor;
  rival: Competidor;
  modo: string;
  segundos?: number;
  fraccion?: number;
  respondida?: boolean;
}
export function MarcadorArena({jugador,rival,modo,segundos,fraccion=1,respondida}:Props){
  const urgente=segundos!==undefined&&segundos<=3&&!respondida;
  const lado=(c:Competidor,izq:boolean)=><div className={unir("flex min-w-0 flex-col items-center rounded-2xl border border-white/10 bg-white/[0.06] px-2 py-2 sm:flex-row sm:gap-3 sm:px-4 sm:py-3",!izq&&"sm:flex-row-reverse")}>
    <div className={unir("grid size-12 shrink-0 place-items-center rounded-xl sm:size-16",izq?"bg-turquesa/20":"bg-uva/20",c.pendiente&&"grayscale opacity-50")}><Aguila personaje={c.avatar} tamano={50} animo={c.animo??"atenta"} decorativa className="size-11 sm:size-14"/></div>
    <div className={unir("mt-1 min-w-0 w-full text-center sm:mt-0",izq?"sm:text-left":"sm:text-right")}>
      <p title={c.nombre} className="truncate text-xs font-semibold text-white/85 sm:text-sm">{c.nombre}</p>
      <p className={unir("numeros mt-0.5 font-display text-3xl font-semibold leading-none sm:text-4xl",izq?"text-turquesa":"text-[#c8b7ff]")}>{c.puntos}</p>
      {c.detalle&&<p className="mt-0.5 truncate text-[0.68rem] font-medium text-white/65 sm:text-xs" aria-live="polite">{c.detalle}</p>}
    </div>
  </div>;
  return <div className="relative overflow-hidden rounded-[1.6rem] bg-noche-hondo px-3 py-3 text-white shadow-suave sm:p-5">
    <div aria-hidden className="pointer-events-none absolute -left-12 -top-16 size-48 rounded-full bg-turquesa/15 blur-2xl"/>
    <div aria-hidden className="pointer-events-none absolute -bottom-16 -right-16 size-48 rounded-full bg-uva/20 blur-2xl"/>
    <div className="relative mb-2 flex justify-between gap-2 text-[0.68rem] font-semibold text-white/75 sm:text-xs"><span>{modo}</span><span className="flex items-center gap-1"><Icono nombre="rayo" tamano={13}/> Puntos del duelo</span></div>
    <div className="relative grid grid-cols-[minmax(0,1fr)_3.65rem_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_5rem_minmax(0,1fr)] sm:gap-4">
      {lado(jugador,true)}
      {segundos!==undefined?<div className="flex flex-col items-center gap-1">
        <div role="timer" aria-label={respondida?"Pregunta respondida":`${segundos} segundos`} className="grid size-[3.55rem] place-items-center rounded-full sm:size-[4.8rem]" style={{background:`conic-gradient(${urgente?"var(--color-error)":"var(--color-sol)"} ${respondida?0:Math.max(0,Math.min(1,fraccion))*360}deg, #ffffff24 0)`}}>
          <span className={unir("numeros grid size-[2.85rem] place-items-center rounded-full bg-noche-hondo font-display text-xl font-semibold sm:size-16 sm:text-2xl",urgente&&"text-coral")}>{respondida?<Icono nombre="check" tamano={23}/>:segundos}</span>
        </div><span className="text-[0.65rem] font-medium text-white/60">{respondida?"Listo":"Segundos"}</span>
      </div>:<div className="text-center font-display text-lg font-semibold text-white/60">VS</div>}
      {lado(rival,false)}
    </div>
  </div>;
}

export function ProgresoArena({indice,total,estados}:{indice:number;total:number;estados?:readonly (boolean|undefined)[]}){
  return <div className="mt-3 rounded-xl bg-tarjeta/80 px-3 py-2 shadow-plana">
    <div className="mb-1.5 flex justify-between text-xs font-semibold text-tinta-suave"><span>Pregunta {Math.min(indice+1,total)} de {total}</span><span className="numeros">{Math.round(100*Math.min(indice,total)/Math.max(1,total))}%</span></div>
    <ol className="flex gap-1" aria-label="Progreso del duelo">{Array.from({length:total},(_,i)=><li key={i} className={unir("h-1.5 flex-1 rounded-full",estados?.[i]===true?"bg-menta":estados?.[i]===false?"bg-coral":i<indice?"bg-uva":i===indice?"bg-sol":"bg-papel-hondo")}/>)}</ol>
  </div>;
}
