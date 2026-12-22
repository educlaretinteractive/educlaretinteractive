"use client";
import {useEffect,useState} from "react";
import {Boton} from "../Boton";
import {consultarCuaderno,registrarRepaso,PAGINA_CUADERNO,type EntradaCuaderno} from "@/lib/cuaderno";
import {esRespuestaCorrecta,obtenerSeccion,type EjercicioExtendido} from "@/lib/contenidoExtendido";
import {leerEnVozAlta} from "@/lib/leccion";
function ejercicioRepaso(r:EntradaCuaderno):EjercicioExtendido {
 const e=r.ejercicio;
 if(e.pares?.length){const p=e.pares[r.revisiones%e.pares.length];return {...e,tipo:"escribir",formato:"traduccion",enunciado:"¿Cómo se dice «"+p.espanol+"» en inglés?",respuestaCorrecta:p.ingles,opciones:undefined,pares:undefined,explicacion:p.ingles+" significa "+p.espanol};}
 return e;
}
export function Cuaderno({usuarioId}:{usuarioId:string}){
 const [filas,setFilas]=useState<EntradaCuaderno[]>([]);const [cargando,setCargando]=useState(true);const [error,setError]=useState("");const [version,setVersion]=useState(0);
 const [pagina,setPagina]=useState(0);const [total,setTotal]=useState(0);
 const [activo,setActivo]=useState<EntradaCuaderno|null>(null);const [respuesta,setRespuesta]=useState("");const [resultado,setResultado]=useState<boolean|null>(null);const [ocupado,setOcupado]=useState(false);
 useEffect(()=>{let vivo=true;setCargando(true);void consultarCuaderno(usuarioId,pagina).then(r=>{if(vivo){setFilas(r.filas);setTotal(r.total);setError("");}}).catch(()=>{if(vivo)setError("No pudimos abrir tus errores. Intenta de nuevo.");}).finally(()=>{if(vivo)setCargando(false);});return()=>{vivo=false;};},[usuarioId,version,pagina]);
 useEffect(()=>{setPagina(0);setActivo(null);setFilas([]);setTotal(0);},[usuarioId]);
 useEffect(()=>{const refrescar=()=>setVersion(v=>v+1);window.addEventListener("online",refrescar);return()=>window.removeEventListener("online",refrescar);},[]);
 const pendientes=filas.filter(f=>Date.parse(f.proximo_repaso)<=Date.now());const e=activo?ejercicioRepaso(activo):null;
 function iniciar(r:EntradaCuaderno){setActivo(r);setRespuesta("");setResultado(null);setError("");}
 async function comprobar(){if(!activo||!e||!respuesta.trim()||ocupado||resultado!==null)return;setOcupado(true);const bien=esRespuestaCorrecta(e,respuesta);
  try{const nuevo=await registrarRepaso(activo,bien);setFilas(f=>f.map(r=>r.seccion_id===nuevo.seccion_id&&r.semilla===nuevo.semilla&&r.posicion===nuevo.posicion?nuevo:r));setResultado(bien);setError("");}
  catch{setError("No se guardó el repaso. Intenta de nuevo.");}finally{setOcupado(false);}
 }
 return <section id="cuaderno" className="mt-5 scroll-mt-6 rounded-3xl bg-tarjeta p-5 shadow-plana sm:p-6" aria-labelledby="titulo-cuaderno">
  <h2 id="titulo-cuaderno" className="font-display text-xl font-semibold">Mi cuaderno de errores</h2>
  <p className="mt-1 text-sm text-tinta-suave">Repasa a tu ritmo, sin perder vidas. Los aciertos programan repasos en 1, 3, 7 y 14 días.</p>
  {cargando?<p role="status" className="mt-3">Buscando tus errores…</p>:!activo?<><p className="mt-3 font-semibold">{pendientes.length?pendientes.length+" por repasar en esta página":filas.length?(pagina===0?"Estás al día con tus repasos.":"No hay repasos pendientes en esta página."):"Los errores nuevos de tus lecciones aparecerán aquí."}</p>
  {pendientes.length>0&&<div className="mt-3"><Boton tono="tinta" onClick={()=>iniciar(pendientes[0])}>Empezar repaso</Boton></div>}
  {filas.length>0&&<details className="mt-4"><summary className="cursor-pointer font-semibold">Ver historial ({total})</summary><ul className="mt-2 divide-y divide-linea">{filas.map(r=><li className="py-2 flex flex-wrap justify-between gap-2" key={r.seccion_id+":"+r.semilla+":"+r.posicion}><span>{obtenerSeccion(r.seccion_id)?.tema??r.seccion_id}<span className="block text-sm text-tinta-suave">{r.ejercicio.enunciado}</span></span><button type="button" className="underline min-h-11" onClick={()=>iniciar(r)}>Practicar</button></li>)}</ul><div className="mt-3 flex flex-wrap items-center justify-between gap-2"><Boton tono="papel" disabled={pagina===0} onClick={()=>setPagina(p=>p-1)}>Anterior</Boton><span className="text-sm">Página {pagina+1} de {Math.max(1,Math.ceil(total/PAGINA_CUADERNO))}</span><Boton tono="papel" disabled={(pagina+1)*PAGINA_CUADERNO>=total} onClick={()=>setPagina(p=>p+1)}>Siguiente</Boton></div></details>}</>:e&&<div className="mt-4 space-y-3">
   <p className="text-sm font-semibold text-tinta-suave">{obtenerSeccion(activo!.seccion_id)?.tema??activo!.seccion_id}</p><p className="font-semibold whitespace-pre-line">{e.enunciado}</p>
   {e.tipo==="escuchar"&&<Boton tono="papel" onClick={()=>{if(!leerEnVozAlta(e.audioTexto??e.respuestaCorrecta))setError("Audio no disponible. Puedes volver al cuaderno.");}}>Escuchar audio</Boton>}
   {e.tipo==="hablar"&&<p className="text-sm">En este repaso escrito, escribe la frase en inglés. No evalúa tu pronunciación.</p>}
   {e.fichas&&<p className="text-sm">{e.fichas.join(" · ")}</p>}
   {e.opciones?<div className="grid gap-2">{e.opciones.map(o=><button type="button" key={o} disabled={resultado!==null||ocupado} onClick={()=>setRespuesta(o)} aria-pressed={respuesta===o} className={"rounded-xl p-3 border text-left "+(respuesta===o?"border-cobalto bg-papel":"border-linea")}>{e.imagenes?.[o]&&<span aria-hidden>{e.imagenes[o]} </span>}{o}</button>)}</div>:<label className="block">Tu respuesta<input value={respuesta} disabled={resultado!==null||ocupado} onChange={ev=>setRespuesta(ev.target.value)} className="mt-1 w-full min-h-12 rounded-xl border border-linea bg-papel px-3" /></label>}
   {resultado===null?<Boton tono="tinta" disabled={!respuesta.trim()||ocupado} onClick={()=>void comprobar()}>Comprobar</Boton>:<div role="status" className="rounded-xl bg-papel p-3"><strong>{resultado?"¡Correcto!":"Sigue practicando."}</strong><p>{e.respuestaCorrecta}</p>{activo?.respuesta&&<p className="text-sm">Tu respuesta anterior: {activo.respuesta}</p>}<p className="text-sm">{e.explicacion}</p></div>}
   {resultado!==null&&pendientes.some(r=>r!==activo&&!(r.seccion_id===activo?.seccion_id&&r.semilla===activo.semilla&&r.posicion===activo.posicion))&&<Boton tono="tinta" onClick={()=>{const siguiente=pendientes.find(r=>!(r.seccion_id===activo?.seccion_id&&r.semilla===activo.semilla&&r.posicion===activo.posicion));if(siguiente)iniciar(siguiente);}}>Siguiente error</Boton>}
   <Boton tono="papel" onClick={()=>{setActivo(null);setError("");setVersion(v=>v+1);}}>{resultado===null?"Cancelar":"Volver al cuaderno"}</Boton>
  </div>}
  {error&&<div className="mt-3"><p role="alert" className="text-error-hondo text-sm">{error}</p>{!activo&&<button className="underline" type="button" onClick={()=>{setCargando(true);setVersion(v=>v+1);}}>Reintentar</button>}</div>}
 </section>;
}

