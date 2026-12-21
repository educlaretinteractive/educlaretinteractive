"use client";
import { useEffect, useState } from "react";
import { obtenerSecciones, type EjercicioExtendido } from "@/lib/contenidoExtendido";
import { buscarVersion, publicarBanco, type VersionCurso } from "@/lib/cursoPublicado";
import { validarBanco } from "@/lib/versionCurso";
import { Boton } from "../Boton";

const campo = "w-full rounded-xl border border-linea bg-papel px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-cobalto";
const nombres: Record<EjercicioExtendido["tipo"],string> = { opcion_multiple:"Selección", escribir:"Escribir", escuchar:"Escuchar", hablar:"Hablar" };
function reemplazarTipo(e: EjercicioExtendido, tipo: EjercicioExtendido["tipo"]): EjercicioExtendido {
  return { id:e.id, tipo, enunciado:e.enunciado, respuestaCorrecta:e.respuestaCorrecta, explicacion:e.explicacion,
    saltable:tipo==="hablar"||tipo==="escuchar",
    ...(tipo==="opcion_multiple"?{opciones:[e.respuestaCorrecta,""]}:{}),
    ...(tipo==="escuchar"?{audioTexto:e.respuestaCorrecta}:{}),
  };
}
export function PanelCurso() {
  const [etapa,setEtapa] = useState(1);
  const [numero,setNumero] = useState(1);
  const seccion = obtenerSecciones(etapa)[numero-1];
  return <section className="space-y-5">
    <div><h2 className="font-display text-2xl font-semibold">Contenido del camino</h2>
      <p className="mt-1 text-tinta-suave">Modifica las 16 actividades de una sección. Solo las lecciones nuevas usan la última versión; los intentos guardados conservan la suya.</p>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="font-semibold">Etapa<select className={campo} value={etapa} onChange={e=>{setEtapa(Number(e.target.value));setNumero(1);}}>{Array.from({length:8},(_,i)=><option key={i+1} value={i+1}>Etapa {i+1}</option>)}</select></label>
      <label className="font-semibold">Sección<select className={campo} value={numero} onChange={e=>setNumero(Number(e.target.value))}>{obtenerSecciones(etapa).map(s=><option key={s.id} value={s.numero}>{s.numero}. {s.titulo}</option>)}</select></label>
    </div>
    <Editor key={seccion.id} seccion={seccion}/>
  </section>;
}
function Editor({seccion}:{seccion:ReturnType<typeof obtenerSecciones>[number]}) {
  const [version,setVersion]=useState<VersionCurso|null>(null);
  const [banco,setBanco]=useState<EjercicioExtendido[]>(seccion.ejercicios);
  const [indice,setIndice]=useState(0);
  const [cargando,setCargando]=useState(true);
  const [ocupado,setOcupado]=useState(false);
  const [error,setError]=useState("");
  const [aviso,setAviso]=useState("");
  const [confirmar,setConfirmar]=useState<"publicar"|"original"|null>(null);
  const [reintento,setReintento]=useState(0);
  const [listo,setListo]=useState(false);
  const [modificado,setModificado]=useState(false);
  useEffect(()=>{
    let vivo=true;
    void buscarVersion(seccion.id,undefined,false).then(v=>{
      if (!vivo) return; setVersion(v); setBanco(v?.ejercicios ?? seccion.ejercicios); setListo(true);
    }).catch(()=>{if(vivo)setError("No se pudo consultar el contenido publicado.");}).finally(()=>{if(vivo)setCargando(false);});
    return ()=>{vivo=false;};
  },[seccion,reintento]);
  const e=banco[indice];
  function actualizar(cambio:Partial<EjercicioExtendido>) {
    setBanco(b=>b.map((x,i)=>i===indice?{...x,...cambio}:x));setModificado(true);setAviso("");setError("");
  }
  function tipo(t:EjercicioExtendido["tipo"]) {setBanco(b=>b.map((x,i)=>i===indice?reemplazarTipo(x,t):x));setModificado(true);}
  async function guardar() {
    if (!confirmar || ocupado) return;
    const original=confirmar==="original";setConfirmar(null);setError("");setAviso("");
    const limpio=banco.map(e=>({...e, alternativas:e.alternativas?.map(x=>x.trim()).filter(Boolean)}));
    const problema=!original && validarBanco(limpio);
    if(problema){setError(problema);return;}
    setOcupado(true);
    try { const v=await publicarBanco(seccion.id,original?null:limpio);setVersion(v);setBanco(v.ejercicios??seccion.ejercicios);setModificado(false);setAviso("Versión publicada. Se aplicará al iniciar una nueva lección."); }
    catch {setError("No se pudo publicar. Comprueba la conexión y tus permisos de administrador.");}
    finally {setOcupado(false);}
  }
  if(cargando) return <p role="status">Cargando actividades…</p>;
  if(!listo) return <div><p role="alert">{error}</p><Boton tono="papel" onClick={()=>{setCargando(true);setError("");setReintento(x=>x+1);}}>Reintentar</Boton></div>;
  return <div className="rounded-3xl bg-tarjeta p-4 shadow-plana sm:p-7">
    <p className="text-sm text-tinta-suave">{seccion.tema} · {version?.ejercicios?`Versión publicada #${version.id}`:"Banco original"}{modificado?" · Cambios sin publicar":""}</p>
    <div className="mt-4 flex flex-wrap gap-2" aria-label="Seleccionar actividad">{banco.map((x,i)=><button type="button" key={x.id} onClick={()=>setIndice(i)} aria-pressed={i===indice} className={"min-h-11 min-w-11 rounded-xl border font-semibold "+(i===indice?"bg-tinta text-white":"bg-papel")}>{i+1}</button>)}</div>
    <div className="mt-6 grid gap-4">
      <h3 className="font-display text-xl font-semibold">Actividad {indice+1} · {e.formato??nombres[e.tipo]}</h3>
      <label>Tipo<select className={campo} value={e.tipo} onChange={ev=>tipo(ev.target.value as EjercicioExtendido["tipo"])}>{Object.entries(nombres).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      {(e.pares||e.fichas||e.imagenes)&&<div className="rounded-xl bg-papel p-3 text-sm"><p>Este ejercicio tiene material interactivo. Puedes mantenerlo o convertirlo a un formato básico para editar libremente.</p><button className="mt-2 underline font-semibold" type="button" onClick={()=>tipo(e.tipo)}>Convertir a formato básico</button></div>}
      <label>Pregunta<textarea className={campo} rows={3} value={e.enunciado} onChange={ev=>actualizar({enunciado:ev.target.value})}/></label>
      <label>Respuesta correcta<input className={campo} value={e.respuestaCorrecta} readOnly={!!e.pares||!!e.fichas||!!e.imagenes} onChange={ev=>actualizar({respuestaCorrecta:ev.target.value})}/></label>
      {e.tipo==="escuchar"&&<label>Texto que se escucha<textarea className={campo} value={e.audioTexto??""} onChange={ev=>actualizar({audioTexto:ev.target.value})}/></label>}
      {(e.opciones||e.tipo==="opcion_multiple")&&!e.pares&&<label>Opciones (una por línea)<textarea className={campo} rows={4} value={(e.opciones??[]).join("\n")} readOnly={!!e.imagenes} onChange={ev=>actualizar({opciones:ev.target.value.split("\n")})}/></label>}
      <label>Otras respuestas válidas (una por línea)<textarea className={campo} rows={2} value={(e.alternativas??[]).join("\n")} onChange={ev=>actualizar({alternativas:ev.target.value.split("\n")})}/></label>
      <label>Explicación<textarea className={campo} rows={3} value={e.explicacion} onChange={ev=>actualizar({explicacion:ev.target.value})}/></label>
    </div>
    {error&&<p role="alert" className="mt-4 rounded-xl bg-error-claro p-3 text-error-hondo">{error}</p>}
    {aviso&&<p role="status" className="mt-4 rounded-xl bg-menta-claro p-3">{aviso}</p>}
    {confirmar?<div className="mt-5 rounded-xl bg-papel p-4"><p>¿{confirmar==="original"?"Restaurar el banco original":"Publicar estos cambios"} para las próximas lecciones?</p><div className="mt-3 flex flex-wrap gap-2"><Boton tono="tinta" onClick={()=>void guardar()}>Confirmar</Boton><Boton tono="papel" onClick={()=>setConfirmar(null)}>Cancelar</Boton></div></div>:<div className="mt-5 flex flex-wrap gap-3"><Boton tono="tinta" disabled={ocupado||!modificado} onClick={()=>setConfirmar("publicar")}>{ocupado?"Guardando…":"Publicar cambios"}</Boton><Boton tono="papel" disabled={ocupado||!version?.ejercicios} onClick={()=>setConfirmar("original")}>Restaurar original</Boton></div>}
  </div>;
}
