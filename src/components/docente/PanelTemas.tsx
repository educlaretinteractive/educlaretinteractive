"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { obtenerSeccion } from "@/lib/contenidoExtendido";
import { Boton } from "../Boton";

type Fila = {salon:string;origen:"camino"|"modulo";tema:string;respuestas:number;aciertos:number;alumnos:number};
export function PanelTemas() {
  const [filas,setFilas] = useState<Fila[]>([]);
  const [salon,setSalon] = useState("");
  const [origen,setOrigen] = useState<"camino"|"modulo">("camino");
  const [cargando,setCargando] = useState(true);
  const [error,setError] = useState(false);
  const [version,setVersion] = useState(0);
  useEffect(()=>{
    let vivo=true;
    void supabase.rpc("resumen_temas_docente").then(({data,error})=>{
      if(!vivo)return;
      setError(Boolean(error));setFilas(error?[]:((data??[]) as Fila[]));setCargando(false);
    },()=>{if(vivo){setError(true);setCargando(false);}});
    return ()=>{vivo=false;};
  },[version]);
  const salones = [...new Set(filas.map(f=>f.salon))].sort();
  const grupos = useMemo(()=>{
    const mapa=new Map<string,{tema:string;respuestas:number;aciertos:number}>();
    for(const f of filas){
      if(f.origen!==origen||(salon&&f.salon!==salon))continue;
      const tema=f.origen==="camino"?(obtenerSeccion(f.tema)?.tema??f.tema):f.tema;
      const g=mapa.get(tema)??{tema,respuestas:0,aciertos:0};
      g.respuestas+=Number(f.respuestas);g.aciertos+=Number(f.aciertos);mapa.set(tema,g);
    }
    return [...mapa.values()].filter(g=>g.respuestas>0).map(g=>({...g,pct:Math.round(100*g.aciertos/g.respuestas)})).sort((a,b)=>a.pct-b.pct||b.respuestas-a.respuestas);
  },[filas,salon,origen]);
  return <section aria-labelledby="titulo-temas" className="rounded-3xl bg-tarjeta p-5 shadow-plana sm:p-7">
    <div className="flex flex-wrap items-center gap-3 justify-between"><h2 id="titulo-temas" className="font-display text-2xl font-semibold">Aprendizaje por tema</h2><Boton tono="papel" tamano="sm" disabled={cargando} onClick={()=>{setCargando(true);setVersion(x=>x+1);}}>Actualizar</Boton></div>
    <p className="mt-2 text-tinta-suave">Identifica los temas que necesitan refuerzo con datos reales de tus salones.</p>
    {cargando?<p role="status" className="mt-4">Consultando resultados…</p>:error?<p role="alert" className="mt-4 text-error-hondo">No pudimos consultar los resultados. Intenta actualizar.</p>:<>
      <div className="mt-5 flex flex-wrap gap-3">
        <label className="grid gap-1 font-semibold">Salón<select value={salon} onChange={e=>setSalon(e.target.value)} className="rounded-xl border border-linea bg-papel px-3 py-2"><option value="">Todos mis salones</option>{salones.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
        <label className="grid gap-1 font-semibold">Actividad<select value={origen} onChange={e=>setOrigen(e.target.value as "camino"|"modulo")} className="rounded-xl border border-linea bg-papel px-3 py-2"><option value="camino">Camino de aprendizaje</option><option value="modulo">Módulos</option></select></label>
      </div>
      <p className="mt-4 text-sm text-tinta-suave">{origen==="camino"?"Aciertos del primer intento completado de cada sección, sin contar las preguntas omitidas.":"Aciertos de las respuestas registradas en módulos."} Los porcentajes ponderan todas las respuestas disponibles.</p>
      {!grupos.length?<p className="mt-5 rounded-xl bg-papel p-4">Aún no hay respuestas registradas para esta selección.</p>:<>
      <ul className="mt-5 divide-y divide-linea">{grupos.map(g=><li className="py-3" key={g.tema}><div className="flex items-center justify-between gap-3"><span className="font-semibold">{g.tema}</span><span className="font-semibold tabular-nums">{g.pct}%</span></div><div aria-hidden="true" className="mt-2 h-2 rounded-full bg-papel-hondo"><div className={"h-2 rounded-full "+(g.pct<60?"bg-coral":g.pct<80?"bg-sol":"bg-menta")} style={{width:Math.max(0,Math.min(100,g.pct))+"%"}}/></div><p className="mt-1 text-xs text-tinta-suave">{g.aciertos} de {g.respuestas} respuestas correctas{g.respuestas<10?" · Pocos datos":""}</p></li>)}</ul>
      {grupos.find(g=>g.respuestas>=10&&g.pct<70)&&<p className="mt-4 rounded-xl bg-sol-claro p-4"><strong>Refuerzo sugerido:</strong> {grupos.find(g=>g.respuestas>=10&&g.pct<70)?.tema}. Puedes preparar una práctica de este tema.</p>}
      </>}
    </>}
  </section>;
}
