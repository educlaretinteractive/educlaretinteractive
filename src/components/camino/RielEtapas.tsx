"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Icono } from "../Icono";
import type { EtapaCamino } from "@/lib/camino";
import { tintaEtapa, unir } from "@/lib/tema";

interface PropsRiel {
  camino: readonly EtapaCamino[];
  activa: number;
  unidad: number;
}

function irA(numero: number, suave: boolean) {
  document.getElementById(`etapa-${numero}`)?.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
}

/** Riel vertical de etapas (escritorio): la etapa activa sigue al scroll. */
export function RielEtapas({ camino, activa, unidad }: PropsRiel) {
  const reducir = useReducedMotion();
  const tActiva = tintaEtapa(activa);
  return (
    <nav aria-label="Etapas del camino" className="sticky top-10">
      {/* La unidad vive dentro del riel, con tamaño fijo: no tapa el contenido ni mueve los nodos. */}
      <p
        className="mb-5 flex flex-col items-center rounded-2xl px-1 pb-2 pt-1.5 text-center leading-none"
        style={{ backgroundColor: tActiva.base, color: tActiva.texto, boxShadow: `0 4px 0 ${tActiva.hondo}` }}
      >
        <span className="rotulo text-[0.62rem]">Unidad</span>
        <motion.span
          key={`${activa}-${unidad}`}
          initial={reducir ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 30 }}
          className="numeros mt-1 font-display text-[1.25rem] font-semibold"
        >
          {unidad}
        </motion.span>
      </p>
      <ol className="relative flex flex-col items-center gap-3">
        <span aria-hidden className="absolute inset-y-4 left-1/2 w-1 -translate-x-1/2 rounded-full bg-papel-hondo" />
        {camino.map((etapa) => {
          const t = tintaEtapa(etapa.numero);
          const esActiva = etapa.numero === activa;
          const completa = etapa.completadas >= etapa.total;
          return (
            <li key={etapa.numero} className="relative">
              <button
                type="button"
                onClick={() => irA(etapa.numero, !reducir)}
                aria-current={esActiva ? "step" : undefined}
                aria-label={`Etapa ${etapa.numero}: ${etapa.titulo}${etapa.accesible ? "" : ", cerrada"}`}
                className={unir(
                  "relative grid size-10 place-items-center rounded-full font-display text-base font-semibold shadow-plana transition-transform duration-200",
                  esActiva ? "scale-115" : "hover:scale-105",
                  !etapa.accesible && !esActiva && "opacity-60"
                )}
                style={{
                  backgroundColor: esActiva || completa ? t.base : etapa.accesible ? "#ffffff" : "var(--color-papel-hondo)",
                  color: esActiva || completa ? t.texto : "var(--color-tinta)",
                  boxShadow: esActiva ? `0 3px 0 ${t.hondo}` : undefined,
                }}
              >
                {completa && !esActiva ? <Icono nombre="check" tamano={20} grosor={3} /> : etapa.numero}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Selector compacto de etapas: permite saltar directamente a cada una. */
export function IndicadorMovil({ camino, activa, unidad }: PropsRiel) {
  const reducir=useReducedMotion();
  const etapa=camino.find(e=>e.numero===activa)??camino[0];
  const tinta=tintaEtapa(etapa.numero);
  return <nav aria-label="Etapas del camino" className="sticky top-0 z-30 flex items-center gap-2 rounded-2xl border border-linea bg-tarjeta/95 px-2.5 py-1 shadow-plana backdrop-blur lg:hidden">
    <span aria-hidden className="hidden size-9 shrink-0 min-[360px]:grid place-items-center rounded-xl" style={{backgroundColor:tinta.claro,color:tinta.hondo}}><Icono nombre="ruta" tamano={22}/></span>
    <div className="relative flex min-h-11 min-w-0 flex-1 items-center justify-between gap-1 rounded-lg px-1 focus-within:ring-2 focus-within:ring-cobalto">
      <span className="text-sm font-semibold" aria-hidden>Etapa {etapa.numero} de {camino.length}</span><span className="text-tinta-suave" aria-hidden>▾</span>
      <select aria-label="Elegir etapa" value={etapa.numero} onChange={e=>irA(Number(e.target.value),!reducir)} className="absolute inset-0 size-full cursor-pointer opacity-0">
        {camino.map(e=><option key={e.numero} value={e.numero}>Etapa {e.numero} · {e.titulo}{e.accesible?"":" (cerrada)"}</option>)}
      </select>
    </div>
    {etapa.accesible ? <div className="relative flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-1 text-sm font-semibold focus-within:ring-2 focus-within:ring-cobalto">
      <span aria-hidden>Unidad {unidad} ▾</span>
      <select aria-label="Elegir unidad" value="" onChange={e=>{
        if(e.target.value) document.getElementById(`etapa-${etapa.numero}-unidad-${e.target.value}`)?.scrollIntoView({behavior:reducir?"auto":"smooth",block:"start"});
      }} className="absolute inset-0 size-full cursor-pointer opacity-0">
        <option value="" disabled>Unidad {unidad} de {etapa.unidades.length}</option>
        {etapa.unidades.map(u=><option key={u.numero} value={u.numero}>Unidad {u.numero} · {u.tema} ({u.hechas}/{u.fin-u.inicio+1})</option>)}
      </select>
    </div> : <span className="text-xs font-semibold text-tinta-suave">Cerrada</span>}
  </nav>;
}
