"use client";
import { useEffect, useRef, useState } from "react";
import { Boton } from "../Boton";
import { Aguila } from "../Aguila";
import { VidasLeccion } from "../GraficosProducto";

export function TutorialInicio({usuarioId}:{usuarioId:string}) {
  const dialogo=useRef<HTMLDialogElement>(null);
  const boton=useRef<HTMLButtonElement>(null);
  const titulo=useRef<HTMLHeadingElement>(null);
  const [paso,setPaso]=useState(0);
  const [respuesta,setRespuesta]=useState<number|null>(null);
  const [resultado,setResultado]=useState<boolean|null>(null);
  const clave="educlaret_tutorial_v1:"+usuarioId;
  function abrir() {
    setPaso(0);setRespuesta(null);setResultado(null);
    dialogo.current?.showModal();
  }
  function cerrar() {
    try {localStorage.setItem(clave,"1");} catch {}
    dialogo.current?.close();boton.current?.focus();
  }
  useEffect(()=>{
    try {if(!localStorage.getItem(clave))dialogo.current?.showModal();}catch{}
  },[clave]);
  useEffect(()=>{if(dialogo.current?.open)titulo.current?.focus();},[paso]);
  const titulos=["Tu camino de inglés","Prueba una actividad","Aprende de tus errores","Practica a tu ritmo"];
  return <>
    <button ref={boton} type="button" onClick={abrir} className="mt-4 block min-h-11 rounded-xl border border-linea bg-tarjeta px-4 py-2 text-sm font-semibold shadow-plana">Cómo usar EduClaret</button>
    <dialog ref={dialogo} aria-labelledby="tutorial-titulo" onCancel={e=>{e.preventDefault();cerrar();}} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl bg-tarjeta p-6 text-tinta shadow-alta backdrop:bg-black/55 sm:p-8">
      <div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold text-tinta-suave">Paso {paso+1} de 4</p><button className="min-h-11 underline text-sm" type="button" onClick={cerrar}>Saltar tutorial</button></div>
      <div className="mt-1 h-2 rounded-full bg-papel-hondo" aria-hidden="true"><div className="h-full rounded-full bg-cobalto" style={{width:(paso+1)*25+"%"}}/></div>
      <h2 id="tutorial-titulo" ref={titulo} tabIndex={-1} className="mt-5 font-display text-2xl font-semibold">{titulos[paso]}</h2>
      {paso===0&&<><div className="my-4 flex justify-center"><Aguila tamano={110} animo="feliz" decorativa/></div><p>En el camino, pulsa <strong>Empezar ahora</strong> para abrir la siguiente sección. Cada sección desbloquea la siguiente.</p><p className="mt-2 text-tinta-suave">No necesitas saber inglés para comenzar.</p></>}
      {paso===1&&<div className="mt-4 space-y-3"><p>Elige una respuesta y pulsa Comprobar. Esta prueba no afecta tu progreso.</p><p className="font-semibold">¿Cómo saludas por la mañana?</p><div role="group" aria-label="Respuestas de ejemplo" className="grid gap-2">{["Good night","Good morning","See you tomorrow"].map((t,i)=><button type="button" lang="en" key={t} disabled={resultado!==null} aria-pressed={respuesta===i} onClick={()=>setRespuesta(i)} className={"min-h-12 rounded-xl border px-4 py-2 text-left "+(respuesta===i?"border-cobalto bg-cobalto-claro":"border-linea bg-papel")}>{t}</button>)}</div>
        {resultado===null?<Boton tono="tinta" disabled={respuesta===null} onClick={()=>setResultado(respuesta===1)}>Comprobar</Boton>:<p role="status" className="rounded-xl bg-papel p-3">{resultado?"¡Correcto!":"La respuesta es Good morning."} Se usa para saludar por la mañana.</p>}</div>}
      {paso===2&&<><div className="my-5"><VidasLeccion vidas={4}/></div><p>Las lecciones tienen cinco vidas. Si te equivocas, recibirás una explicación. Puedes repetir la sección para reforzar lo aprendido.</p><p className="mt-3">Si necesitas salir, revisa el mensaje de guardado antes de cerrar.</p></>}
      {paso===3&&<><p className="mt-4">Usa <strong>Practicar</strong> para reforzar lo que más te cuesta. En <strong>Tareas</strong> encontrarás actividades de tus docentes.</p><p className="mt-3">Puedes cambiar el sonido, el contraste o el tamaño del texto en Ajustes. Este tutorial siempre estará disponible desde el camino.</p></>}
      <div className="mt-6 flex flex-wrap justify-between gap-3">
        {paso>0?<Boton tono="papel" onClick={()=>setPaso(p=>p-1)}>Atrás</Boton>:<span/>}
        <Boton tono="tinta" disabled={paso===1&&resultado===null} onClick={()=>paso===3?cerrar():setPaso(p=>p+1)}>{paso===3?"Empezar a aprender":"Siguiente"}</Boton>
      </div>
    </dialog>
  </>;
}
