"use client";
import {useEffect,useMemo,useState} from "react";
import {supabase} from "@/lib/supabase";
import {obtenerSeccion} from "@/lib/contenidoExtendido";
import {Boton,EnlaceBoton} from "../Boton";
type Resultado={total:number;aciertos:number};
type Tema=Resultado&{id:string};
type Fila={codigo:string;salon:string;xp:number;ultima:string|null;secciones:number;camino:Resultado;modulos:Resultado;practica:Resultado;tareas:Resultado;temas:Tema[];habilidades:Tema[]};
const fuentes=["camino","modulos","practica","tareas"] as const;
const etiquetas={camino:"Camino",modulos:"Módulos",practica:"Práctica",tareas:"Tareas"};
const habilidad:Record<string,string>={listening:"Escucha",reading:"Lectura",writing:"Escritura",speaking:"Expresión oral",gramatica:"Gramática"};
function porcentaje(n:Resultado){return n.total?Math.round(1000*n.aciertos/n.total)/10:null;}
function Barra({n,nombre}:{n:Resultado;nombre:string}){
 const pct=porcentaje(n);
 return <div className="py-2"><div className="flex justify-between gap-3"><span className="font-semibold">{nombre}</span><span className="font-semibold tabular-nums">{pct===null?"Sin datos":pct+"%"}</span></div>{pct!==null&&<><div className="mt-2 h-2 rounded-full bg-papel-hondo" aria-hidden><div className={"h-2 rounded-full "+(pct<60?"bg-coral-hondo":pct<80?"bg-cobalto":"bg-menta-hondo")} style={{width:Math.max(0,Math.min(100,pct))+"%"}}/></div><p className="mt-1 text-xs text-tinta-suave">{n.aciertos} de {n.total}{n.total<10?" · Muestra pequeña":""}</p></>}</div>;
}
export function PanelAprendizaje(){
 const [filas,setFilas]=useState<Fila[]>([]);const [salon,setSalon]=useState("");const [seleccion,setSeleccion]=useState<string|null>(null);const [busqueda,setBusqueda]=useState("");const [cargando,setCargando]=useState(true);const [error,setError]=useState(false);const [version,setVersion]=useState(0);const [actividad,setActividad]=useState("todos");
 useEffect(()=>{let vivo=true;void supabase.rpc("resumen_integrado_docente").then(({data,error})=>{if(vivo){setError(Boolean(error));setFilas(error?[]:((data??[]) as Fila[]));setCargando(false);}},()=>{if(vivo){setError(true);setCargando(false);}});return()=>{vivo=false;};},[version]);
 const salones=[...new Set(filas.map(f=>f.salon))].sort();
 const vistas=useMemo(()=>filas.filter(f=>(!salon||f.salon===salon)&&
 (actividad==="todos"||actividad==="sin"&&!f.ultima||actividad==="7"&&!!f.ultima&&Date.now()-Date.parse(f.ultima)<=7*86400000||actividad==="30"&&!!f.ultima&&Date.now()-Date.parse(f.ultima)<=30*86400000)),[filas,salon,actividad]);
 const totales=fuentes.map(k=>({k,total:vistas.reduce((s,f)=>s+Number(f[k].total),0),aciertos:vistas.reduce((s,f)=>s+Number(f[k].aciertos),0)}));
 const sinActividad=vistas.filter(f=>!f.ultima).length;
 const cobertura=fuentes.map(k=>({k,estudiantes:vistas.filter(f=>Number(f[k].total)>0).length}));
 const coincidencias=vistas.filter(f=>f.codigo?.toLowerCase().includes(busqueda.trim().toLowerCase()));
 const elegida=coincidencias.find(f=>f.codigo===seleccion);
 const agrupados=useMemo(()=>{const m=new Map<string,Resultado>();for(const f of vistas)for(const t of f.temas){const nombre=obtenerSeccion(t.id)?.tema??t.id;const r=m.get(nombre)??{total:0,aciertos:0};r.total+=Number(t.total);r.aciertos+=Number(t.aciertos);m.set(nombre,r);}return [...m.entries()].sort((a,b)=>(porcentaje(a[1])??100)-(porcentaje(b[1])??100));},[vistas]);
 const prioridades=agrupados.filter(([,n])=>n.total>=10 && (porcentaje(n)??100)<80);
 return <section className="space-y-5" aria-labelledby="resumen-aprendizaje">
  <div className="flex flex-wrap justify-between items-center gap-3"><h2 id="resumen-aprendizaje" className="font-display text-xl font-semibold">Avance del grupo</h2><Boton tono="papel" tamano="sm" disabled={cargando} onClick={()=>{setCargando(true);setVersion(v=>v+1);}}>Actualizar</Boton></div>
  {cargando?<p role="status">Cargando resultados…</p>:error?<p role="alert">No se pudieron obtener los resultados. Pulsa Actualizar.</p>:<>
  <div className="grid grid-cols-2 gap-2 sm:gap-4">
  <label className="block min-w-0 text-sm font-semibold">Salón<select aria-label="Salón" value={salon} onChange={e=>{setSalon(e.target.value);setSeleccion(null);}} className="block min-w-0 w-full mt-1 min-h-11 rounded-xl border border-linea px-2 bg-tarjeta"><option value="">Todos</option>{salones.map(s=><option key={s}>{s}</option>)}</select></label>
  <label className="block min-w-0 text-sm font-semibold">Última actividad<select aria-label="Última actividad" value={actividad} onChange={e=>{setActividad(e.target.value);setSeleccion(null);}} className="block min-w-0 w-full mt-1 min-h-11 rounded-xl border border-linea px-2 bg-tarjeta"><option value="todos">Todos</option><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option><option value="sin">Sin registro</option></select></label>
  </div>
  {actividad!=="todos"&&<p className="text-sm text-tinta-suave">La fecha filtra estudiantes. Los resultados incluyen todo su historial.</p>}
  <div role="status" className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-linea bg-tarjeta p-4 text-sm text-tinta-suave">
    {vistas.length===0 ? <p>No hay estudiantes para estos filtros.</p> :
      <>{[["Estudiantes",vistas.length],["Secciones completadas",vistas.reduce((s,f)=>s+Number(f.secciones),0)],["Sin registro de actividad",sinActividad]].map(([titulo,cantidad])=>
        <span key={titulo} className="flex items-baseline gap-2"><strong className="font-display text-xl text-tinta">{cantidad}</strong>{titulo}</span>)}</>}
  </div>
  {prioridades.length>0&&<section className="rounded-2xl border border-linea bg-tarjeta p-5">
    <h3 className="text-lg font-semibold">Temas para reforzar</h3>
    <p className="mt-1 text-sm text-tinta-suave">Menos del 80 % de aciertos en al menos 10 respuestas del Camino. Incluye lecciones sin terminar.</p>
    <ul className="mt-2 divide-y divide-linea">
      {prioridades.slice(0,3).map(([tema,n])=><li key={tema} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div><h4 className="font-semibold">{tema}</h4><p className="mt-1 text-sm text-tinta-suave">{porcentaje(n)} % · {n.aciertos} de {n.total} aciertos</p></div>
        <EnlaceBoton href={"/tareas?refuerzo="+encodeURIComponent(tema)} tono="tinta" tamano="sm">Preparar refuerzo</EnlaceBoton>
      </li>)}
    </ul>
  </section>}
  {vistas.length>0&&<>
  <div className="rounded-3xl bg-tarjeta p-5 shadow-plana"><h3 className="text-xl font-semibold">Rendimiento por actividad</h3><p className="text-sm text-tinta-suave">Estos porcentajes orientan la práctica. No equivalen a notas.</p><details className="my-2 text-sm text-tinta-suave"><summary className="cursor-pointer py-2 font-semibold">Cómo se calculan</summary>Camino usa el primer intento completado. Práctica incluye reintentos. Tareas cuenta ejercicios respondidos.</details>{totales.map(t=><div key={t.k}><Barra n={t} nombre={etiquetas[t.k]}/><p className="mb-3 text-xs text-tinta-suave">{cobertura.find(c=>c.k===t.k)?.estudiantes??0} de {vistas.length} estudiantes con respuestas registradas.</p></div>)}</div>
  {agrupados.length>0&&<details className="rounded-2xl border border-linea bg-tarjeta p-4">
    <summary className="cursor-pointer py-2 font-semibold">Todos los temas del Camino ({agrupados.length})</summary>
    <p className="mt-2 text-sm text-tinta-suave">Se incluyen respuestas de lecciones sin terminar.</p>
    {agrupados.map(([k,n])=><div key={k} className="border-b border-linea py-2"><Barra nombre={k} n={n}/>{n.total>=10&&(porcentaje(n)??100)<80&&<EnlaceBoton href={"/tareas?refuerzo="+encodeURIComponent(k)} tono="papel" tamano="sm">Preparar refuerzo</EnlaceBoton>}</div>)}
  </details>}
  <div className="rounded-3xl bg-tarjeta p-5 shadow-plana"><h3 className="text-xl font-semibold">Ficha de estudiante</h3><p className="text-sm text-tinta-suave">Busca el código para consultar resultados individuales.</p><label className="block mt-3">Buscar por código<input className="block w-full rounded-xl border border-linea bg-papel p-3 mt-1" value={busqueda} onChange={e=>{setBusqueda(e.target.value);setSeleccion(null);}} placeholder="Código de estudiante"/></label>
   {!coincidencias.length?<p role="status" className="mt-3">No hay códigos que coincidan con tu búsqueda.</p>:<ul className="max-h-64 overflow-y-auto divide-y divide-linea mt-3">{coincidencias.map(f=><li key={f.codigo}><button type="button" aria-pressed={seleccion===f.codigo} className="text-left w-full min-h-12 px-2 py-2 hover:bg-papel" onClick={()=>setSeleccion(f.codigo)}><strong>{f.codigo}</strong> · {f.salon}<span className="block text-sm text-tinta-suave">{f.secciones} secciones completadas</span></button></li>)}</ul>}
   {elegida&&<div className="mt-4 rounded-2xl bg-papel p-4"><h4 className="font-semibold text-lg">{elegida.codigo}</h4><p className="text-sm">Última actividad de perfil: {elegida.ultima??"Sin registro"} · {elegida.secciones} secciones · {elegida.xp} XP</p>{fuentes.map(k=><Barra key={k} nombre={etiquetas[k]} n={elegida[k]}/>)}{elegida.habilidades.length>0&&<><h4 className="font-semibold mt-4">Habilidades practicadas</h4>{elegida.habilidades.map(h=><Barra key={h.id} nombre={habilidad[h.id]??h.id} n={h}/>)}</>}{elegida.temas.length>0&&<><h4 className="font-semibold mt-4">Preguntas del camino</h4>{elegida.temas.map(t=><Barra key={t.id} nombre={obtenerSeccion(t.id)?.titulo??t.id} n={t}/>)}</>}</div>}
  </div>
  </>}
  </>}
 </section>;
}


