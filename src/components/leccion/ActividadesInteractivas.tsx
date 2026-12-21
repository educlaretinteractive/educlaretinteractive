"use client";

import { useMemo, useState } from "react";
import type { EjercicioExtendido } from "@/lib/contenidoExtendido";

const ficha = "min-h-11 rounded-xl border border-tinta/10 bg-tarjeta px-3 py-2 font-semibold shadow-plana hover:bg-cobalto-claro focus-visible:outline-2 focus-visible:outline-cobalto disabled:cursor-default";

export function OrdenarPalabras({ ejercicio, bloqueado, alCambiar }: {
  ejercicio: EjercicioExtendido; bloqueado: boolean; alCambiar: (texto: string) => void;
}) {
  const fichas = ejercicio.fichas ?? [];
  const [puestas, setPuestas] = useState<number[]>([]);
  function cambiar(nuevas: number[]) {
    setPuestas(nuevas);
    alCambiar(nuevas.map(i => fichas[i]).join(" "));
  }
  return <div className="space-y-4">
    <div aria-label="Tu oración" className="min-h-28 rounded-2xl border-2 border-dashed border-tinta/20 bg-tarjeta/50 p-3">
      {puestas.length ? <div className="flex flex-wrap gap-2">
        {puestas.map(i => <button type="button" key={i} disabled={bloqueado}
          aria-label={`Quitar ${fichas[i]}`} className={ficha} onClick={() => cambiar(puestas.filter(p => p !== i))}>{fichas[i]}</button>)}
      </div> : <p className="p-2 text-tinta-suave">Toca las palabras en el orden correcto.</p>}
    </div>
    <div aria-label="Palabras disponibles" className="flex flex-wrap justify-center gap-2">
      {fichas.map((palabra,i) => <button type="button" key={i} className={ficha + (puestas.includes(i) ? " opacity-20" : "")}
       disabled={bloqueado || puestas.includes(i)} onClick={() => cambiar([...puestas,i])}>{palabra}</button>)}
    </div>
  </div>;
}

export function RelacionarPares({ ejercicio, bloqueado, alCambiar }: {
  ejercicio: EjercicioExtendido; bloqueado: boolean; alCambiar: (texto: string) => void;
}) {
  const pares = useMemo(() => ejercicio.pares ?? [], [ejercicio.pares]);
  const derecha = useMemo(() => {
    // Deterministic shuffle, separate from the English column.
    const ids = pares.map((_,i)=>i);
    let h = 0;
    for (const c of ejercicio.id) h = (Math.imul(h,31)+c.charCodeAt(0))>>>0;
    for(let i=ids.length-1;i>0;i--){h=(Math.imul(h,1664525)+1013904223)>>>0;const j=h%(i+1);[ids[i],ids[j]]=[ids[j],ids[i]];}
    if(ids.length>1 && ids.every((v,i)=>v===i)) ids.push(ids.shift()!);
    return ids;
  }, [pares, ejercicio.id]);
  const [seleccion,setSeleccion]=useState<{lado:"en"|"es";i:number}|null>(null);
  const [hechos,setHechos]=useState<number[]>([]);
  const [aviso,setAviso]=useState("");
  function elegir(lado:"en"|"es",i:number) {
    if (bloqueado || hechos.includes(i)) return;
    if (!seleccion || seleccion.lado===lado) {setSeleccion({lado,i});setAviso("");return;}
    if (seleccion.i===i) {
      const nuevos=[...hechos,i]; setHechos(nuevos);
      setAviso("¡Pareja correcta!");
      if(nuevos.length===pares.length) alCambiar(ejercicio.respuestaCorrecta);
    } else setAviso("No coinciden. Intenta otra pareja.");
    setSeleccion(null);
  }
  const boton=(lado:"en"|"es",i:number)=>{
    const hecho=hechos.includes(i), elegido=seleccion?.lado===lado&&seleccion.i===i;
    return <button type="button" key={i} disabled={bloqueado||hecho} aria-pressed={elegido} onClick={()=>elegir(lado,i)}
      className={ficha+" w-full text-left "+(hecho?" bg-menta-claro opacity-60":elegido?" ring-2 ring-cobalto bg-cobalto-claro":"")}>
      {lado==="en"?pares[i].ingles:pares[i].espanol}
      {hecho&&<span aria-hidden="true"> ✓</span>}
    </button>;
  };
  return <div className="space-y-3">
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-2"><p className="font-bold text-tinta-suave">Inglés</p>{pares.map((_,i)=>boton("en",i))}</div>
      <div className="space-y-2"><p className="font-bold text-tinta-suave">Español</p>{derecha.map(i=>boton("es",i))}</div>
    </div>
    <p role="status" className="min-h-6 text-sm font-semibold text-tinta-suave">{hechos.length} de {pares.length} parejas. {aviso}</p>
  </div>;
}
