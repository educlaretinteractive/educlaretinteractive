"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useAjustesClaret } from "@/lib/configuracion";
import { supabase } from "@/lib/supabase";
import { reproducirAcierto, reproducirError, reproducirNavegar } from "@/lib/sonido";
import { Aguila } from "../Aguila";
import { Icono } from "../Icono";
import { MotorPractica } from "../practica/MotorPractica";
import { estiloHabilidad } from "../practica/estiloHabilidad";
import type { ItemPractica } from "@/lib/practicaHabilidades";

type Recorrido = "estudiante" | "docente";
type Escena = {
  id: string;
  nombre: string;
  color: string;
  fondo: string;
  guia: [string, string, string];
  texto: [string, string, string];
};
const ESTUDIANTE: Escena[] = [
  {id:"camino",nombre:"Camino",color:"#9b6c00",fondo:"#fff1c7",
    guia:["¡Vamos con tu primera lección!","Ahora probemos una pregunta.","¡Mira, lo hicimos bien!"],
    texto:["Cada círculo del camino es una sección. Empieza por la que está disponible.","Elige la traducción de Buenos días. No perderás vidas en esta demostración.","Terminaste la actividad de ejemplo. En una lección real, completar todas las preguntas te ayuda a desbloquear el siguiente paso."]},
  {id:"practica",nombre:"Practicar",color:"#087950",fondo:"#dff7e9",
    guia:["¿Y si repasamos un poquito?","Tu turno: completa la frase.","¡Eso es! Practicar te ayuda."],
    texto:["Aquí puedes elegir la habilidad que quieres reforzar. Abre Vocabulario.","Recuerda: good significa bueno. Elige la palabra que falta.","Puedes regresar siempre que quieras para reforzar habilidades, sin tener que empezar todo el camino de nuevo."]},
  {id:"tareas",nombre:"Tareas",color:"#a13b37",fondo:"#ffe8e3",
    guia:["¡Veamos qué dejó el profe!","Resolvamos una tarea juntos.","¡Mira, la tarea quedó cumplida!"],
    texto:["Aquí ves las entregas, el calendario y los aciertos que te faltan. Pulsa Resolver en la tarea de saludos.","Lee las instrucciones y prueba los tres ejercicios. Cada respuesta correcta suma a tu meta; en las tareas reales el avance se guarda automáticamente.","Al llegar a la meta, la tarea aparece en Cumplidas. Tu docente puede consultar tu avance; esta demostración no se guarda."]},
  {id:"ranked",nombre:"Ranking",color:"#5532b2",fondo:"#eee8ff",
    guia:["Pon a prueba tu inglés.","Responde esta pregunta.","¡Bien jugado!"],
    texto:["Ranking reúne duelos de conocimiento. Prueba una ronda de ejemplo, sin afectar tu clasificación.","Las preguntas son de inglés. Elige la traducción correcta.","En un duelo real, tus respuestas cuentan para el resultado. ¡Lo importante es practicar!"]},
  {id:"tienda",nombre:"Tienda",color:"#a82b68",fondo:"#fde7f2",
    guia:["¡Dale tu propio estilo al águila!","Veamos cómo quedaría.","¡Listo, qué cambio!"],
    texto:["Al aprender consigues diamanticos virtuales. Selecciona el águila de ejemplo para explorar su apariencia.","Puedes ver cómo quedaría antes de elegirla. Prueba el nuevo color.","Esto es una demostración: no se gastaron diamanticos ni se modificó tu avatar real."]},
  {id:"perfil",nombre:"Perfil",color:"#087383",fondo:"#dff3f4",
    guia:["Mira todo lo que vas consiguiendo.","También puedes revisar tus logros.","¡Ya conoces EduClaret!"],
    texto:["Tu perfil reúne tu XP y racha. Abre tus logros para explorar.","Cada logro representa un avance. Abre uno de ejemplo.","Ya puedes continuar con tu propio camino. Puedes consultar esta guía cuando la necesites."]},
];
const DOCENTE: Escena[] = [
  {id:"doc-resumen",nombre:"Aprendizaje",color:"#9b6c00",fondo:"#fff1c7",
    guia:["Veamos cómo va tu clase.","Ahora revisa un resultado.","¡Así encuentras quién necesita apoyo!"],
    texto:["En el panel puedes consultar el aprendizaje por salón. Selecciona el grupo de ejemplo.","Abre el resultado de un estudiante ficticio para ver su detalle.","Usa los resultados de tus estudiantes para orientar el repaso en clase."]},
  {id:"doc-salones",nombre:"Salones y códigos",color:"#2346bd",fondo:"#e7edff",
    guia:["Organiza tus salones.","Crea un acceso para tu grupo.","¡Así tus estudiantes podrán entrar!"],
    texto:["En Salones y códigos puedes gestionar tus grupos. Abre el salón de ejemplo.","Prueba generar un código de demostración.","En el panel real, podrás compartir los códigos de acceso con tus estudiantes. Este código no es válido."]},
  {id:"doc-tareas",nombre:"Tareas",color:"#a13b37",fondo:"#ffe8e3",
    guia:["Vamos a preparar una tarea.","Revisa el tema y los destinatarios.","¡Tarea de prueba preparada!"],
    texto:["En Tareas puedes asignar actividades. Pulsa Crear tarea.","Selecciona la actividad de ejemplo y revisa la fecha de entrega.","En una tarea real, confirma los destinatarios antes de publicarla. No se ha enviado nada."]},
  {id:"doc-modulos",nombre:"Módulos",color:"#5532b2",fondo:"#eee8ff",
    guia:["Crea actividades para tu clase.","Añade una pregunta de ejemplo.","¡El módulo toma forma!"],
    texto:["En Módulos puedes organizar contenido propio. Abre un módulo de ejemplo.","Prueba añadir una pregunta de vocabulario.","Los módulos reales pueden incluir actividades creadas por ti. Esta demostración no altera el curso."]},
  {id:"doc-perfil",nombre:"Perfil",color:"#087383",fondo:"#dff3f4",
    guia:["Revisa tu cuenta.","Ajusta la experiencia a tu ritmo.","¡Tu panel está listo!"],
    texto:["En Perfil puedes consultar los datos de tu cuenta. Abre la configuración de ejemplo.","Prueba cambiar la preferencia de movimiento en esta demostración.","Los ajustes reales se guardan en tu cuenta. Ya puedes comenzar a gestionar tus clases."]},
];

const primario = "min-h-12 rounded-2xl bg-tinta px-5 py-3 text-base font-bold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalto";
const simple = "min-h-12 rounded-2xl border border-linea bg-tarjeta px-4 py-3 text-left font-semibold text-tinta focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalto";
function Accion({children,onClick,secundaria=false}: {children:ReactNode;onClick:()=>void;secundaria?:boolean}) {
  return <motion.button type="button" whileTap={{scale:0.97}} onClick={onClick} className={secundaria?simple:primario}>{children}</motion.button>;
}
function Barra({valor,reducir=false}: {valor:number;reducir?:boolean}) {
  return <div className="h-2 overflow-hidden rounded-full bg-papel-hondo" aria-hidden="true"><motion.div initial={false} animate={{width:valor+"%"}} transition={{duration:reducir?0:0.65}} className="h-full rounded-full bg-menta"/></div>;
}
function Fila({titulo,detalle,extra}: {titulo:string;detalle:string;extra?:ReactNode}) {
 return <div className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-linea bg-tarjeta p-3 sm:p-4"><div><p className="font-bold">{titulo}</p><p className="text-sm text-tinta-suave">{detalle}</p></div>{extra}</div>;
}
function Pregunta({titulo,opciones,correcta,avanzar,equivocar}: {titulo:string;opciones:string[];correcta:number;avanzar:()=>void;equivocar:()=>void}) {
 const [elegida,setElegida]=useState<number|null>(null);
 return <div className="grid gap-3">
  <div className="flex items-center justify-between gap-4"><span className="text-sm font-semibold text-tinta-suave">Pregunta de ejemplo</span><span className="min-w-24 flex-1 max-w-40"><Barra valor={elegida===null?20:55}/></span></div>
  <p className="font-display text-xl font-bold sm:text-3xl">{titulo}</p>
  {opciones.map((op,i)=><motion.button key={op} type="button" whileTap={{scale:0.98}} aria-pressed={elegida===i} onClick={()=>setElegida(i)} className={simple+" "+(elegida===i?"!border-cobalto !bg-cobalto-claro ring-1 ring-cobalto":"")}>{op}</motion.button>)}
  <button type="button" className={primario+" disabled:opacity-40"} disabled={elegida===null} onClick={()=>elegida===correcta?avanzar():equivocar()}>Comprobar</button>
 </div>;
}
function Camino({completado,accion,reducir}: {completado:boolean;accion:()=>void;reducir:boolean}) {
 const posiciones=[{x:50,y:12},{x:25,y:38},{x:73,y:64},{x:50,y:90}];
 return <div>
  <div className="flex items-center justify-between gap-3 rounded-2xl bg-sol-claro p-4"><div><p className="text-sm font-semibold text-tinta-suave">Etapa 1 · Saludos</p><p className="font-display text-xl font-bold">{completado?"¡Siguiente sección disponible!":"Tu próxima sección"}</p></div><Aguila tamano={54} animo={completado?"celebra":"feliz"} decorativa/></div>
  <div className="relative mx-auto mt-4 h-40 max-w-[21rem] sm:h-52">
   <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true"><path d="M50 12 Q 20 23 25 38 T73 64 T50 90" fill="none" stroke="#d9dbe5" strokeWidth="3" strokeLinecap="round"/><motion.path d="M50 12 Q 20 23 25 38" fill="none" stroke="#18a674" strokeWidth="3" initial={false} animate={{pathLength:completado?1:0}} transition={{duration:reducir?0:0.7}} strokeLinecap="round"/></svg>
   {posiciones.map((p,i)=><motion.div key={i} style={{left:p.x+"%",top:p.y+"%",x:"-50%",y:"-50%"}} initial={false} animate={{scale:completado&&i===1&&!reducir?[1,1.18,1]:1}} transition={{duration:reducir?0:.65}} className={"absolute grid size-11 place-items-center rounded-full text-sm font-bold shadow-sm sm:size-14 "+(i===0||completado&&i===1?"bg-menta text-tinta":i===1||completado&&i===2?"bg-sol text-tinta ring-4 ring-white":"bg-papel-hondo text-tinta-suave")}>{i===0||completado&&i===1?"✓":i+1}</motion.div>)}
  </div>
  {!completado&&<div className="mt-3 grid"><Accion onClick={accion}>Empezar ahora</Accion></div>}
 </div>;
}
function Resultado({children,reducir}: {children:ReactNode;reducir:boolean}) {
 return <motion.div initial={reducir?false:{opacity:0,y:16,scale:.95}} animate={{opacity:1,y:0,scale:1}} transition={{type:"spring",stiffness:260,damping:22}} className="grid gap-3">
  <div className="flex items-center gap-3 rounded-2xl bg-menta-claro p-4"><motion.span initial={reducir?false:{scale:0}} animate={{scale:1}} transition={{type:"spring",stiffness:260,damping:15}} className="grid size-11 shrink-0 place-items-center rounded-full bg-menta text-2xl font-black text-tinta">✓</motion.span><div><p className="font-bold">¡Bien hecho!</p><p className="text-sm text-tinta-suave">Demostración completada</p></div></div>
  {children}
 </motion.div>;
}
const EJERCICIOS_TUTORIAL: ItemPractica[] = [
 {id:"tutorial-tarea-1",habilidad:"gramatica",nivel:1,modo:"elegir",consigna:"Elige la traducción correcta",enunciado:"Buenas noches",opciones:["Good morning","Good night","Good afternoon","Hello"],respuesta:"Good night",explicacion:"Good night se usa para despedirse al final del día.",dificultad:1},
 {id:"tutorial-tarea-2",habilidad:"writing",nivel:1,modo:"ordenar",consigna:"Ordena las palabras en inglés",enunciado:"Me llamo Emma.",fichas:["Emma","is","name","My"],respuesta:"My name is Emma",explicacion:"My name is… sirve para presentarte.",dificultad:1},
 {id:"tutorial-tarea-3",habilidad:"writing",nivel:1,modo:"escribir",consigna:"Completa la frase en inglés",enunciado:"Nice to _____ you.",pista:"Mucho gusto en conocerte.",respuesta:"meet",explicacion:"Nice to meet you significa Mucho gusto.",dificultad:1},
];

function BoletoDemo({cumplida=false,abrir,reducir}:{cumplida?:boolean;abrir?:()=>void;reducir:boolean}) {
 return <article className="grid grid-cols-[4rem_minmax(0,1fr)] overflow-hidden rounded-2xl border border-linea bg-tarjeta shadow-plana sm:grid-cols-[5rem_minmax(0,1fr)]">
   <div className={"flex flex-col items-center justify-center border-r border-dashed border-tinta/10 px-2 py-4 "+(cumplida?"bg-menta-claro text-menta-hondo":"bg-sol-claro text-tinta")}>
    <span className="font-display text-3xl font-semibold">18</span><span className="text-xs font-bold">DIC</span>{cumplida&&<span className="mt-1"><Icono nombre="check" tamano={18}/></span>}
   </div>
   <div className="flex min-w-0 flex-col gap-3 p-3 sm:p-4">
    <div><h3 className="font-display text-lg font-bold leading-tight">Saludos y presentaciones</h3><p className="mt-1 text-xs text-tinta-suave sm:text-sm">De tu docente · {cumplida?"Meta cumplida":"Viernes, 23:59"}</p></div>
    <div className="flex flex-wrap gap-1.5"><span className="rounded-md bg-menta-claro px-2 py-1 text-xs font-semibold">Gramática 1</span><span className="rounded-md bg-coral-claro px-2 py-1 text-xs font-semibold">Writing 2</span></div>
    <div className="flex items-center gap-2"><div className="min-w-0 flex-1"><Barra valor={cumplida?100:0} reducir={reducir}/></div><p className="shrink-0 text-xs font-semibold text-tinta-suave">{cumplida?3:0} de 3 aciertos</p></div>
    {abrir&&<button type="button" onClick={abrir} className={primario+" !min-h-10 self-start !px-4 !py-2 !text-sm"}>Resolver <span aria-hidden>→</span></button>}
   </div>
 </article>;
}
function ListaTareaDemo({cumplida=false,abrir,reducir}:{cumplida?:boolean;abrir?:()=>void;reducir:boolean}) {
 return <div className="grid gap-4">
  <div className="relative overflow-hidden rounded-2xl bg-coral p-4 sm:p-5">
   <div className="relative z-[1]"><p className="font-display text-2xl font-bold">Tareas</p><p className="mt-1 text-sm font-medium">{cumplida?"Estás al día. Buen trabajo.":"Tienes una tarea por entregar."}</p></div>
   <Aguila tamano={82} animo={cumplida?"celebra":"atenta"} decorativa className="absolute -right-1 -top-1 opacity-90"/>
   <div className="relative z-[1] mt-4 grid grid-cols-3 gap-1.5">{[["Por entregar",cumplida?0:1],["Cumplidas",cumplida?1:0],["Vencidas",0]].map(([t,n])=><div key={t} className="rounded-xl bg-white/80 p-2 sm:p-3"><p className="text-[0.68rem] font-medium sm:text-xs">{t}</p><p className="font-display text-xl font-bold sm:text-2xl">{n}</p></div>)}</div>
  </div>
  <div className="grid gap-2"><div className="flex items-center justify-between gap-2"><p className="text-sm font-bold">Esta semana</p><p className="text-xs text-tinta-suave">Semana de ejemplo</p></div>
   <div className="grid grid-cols-7 gap-1.5">{["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"].map((d,i)=><div key={d} className={"rounded-xl py-2 text-center "+(i===4?cumplida?"bg-menta-claro":"bg-sol-claro":"bg-papel")}><p className="text-[0.65rem] font-semibold sm:text-xs">{d}</p><p className="font-display font-bold">{14+i}</p>{i===4&&<span className={"mx-auto mt-1 block size-1.5 rounded-full "+(cumplida?"bg-menta-hondo":"bg-coral-hondo")} aria-hidden/>}</div>)}</div>
  </div>
  <div className="grid gap-2"><h3 className="font-display text-base font-bold">{cumplida?"Cumplidas":"Por entregar"} <span className="text-sm text-tinta-suave">1</span></h3><BoletoDemo cumplida={cumplida} abrir={abrir} reducir={reducir}/></div>
 </div>;
}

function ResolverTareaDemo({completar,reducir}:{completar:()=>void;reducir:boolean}) {
 const [vista,setVista]=useState<"detalle"|"ejercicios"|"reintento">("detalle");
 const [aciertos,setAciertos]=useState(0);
 function iniciar(){setAciertos(0);setVista("ejercicios");}
 return <AnimatePresence mode="wait" initial={false}>
  <motion.div key={vista} initial={reducir?false:{opacity:0,x:16}} animate={{opacity:1,x:0}} exit={reducir?undefined:{opacity:0,x:-12}} transition={{duration:reducir?0:0.2}} className="grid gap-4">
   {vista==="detalle"?<>
    <div className="relative overflow-hidden rounded-2xl bg-coral-claro p-4 sm:p-5"><p className="text-xs font-bold text-coral-hondo">Tarea de ejemplo · Por entregar</p><h3 className="mt-1 max-w-[15ch] font-display text-2xl font-bold leading-tight sm:text-3xl">Saludos y presentaciones</h3><p className="mt-2 text-sm text-tinta-suave">Tu docente · Viernes, 23:59</p><Aguila tamano={76} animo="atenta" decorativa className="absolute -right-2 bottom-2 hidden sm:block"/></div>
    <div className="grid grid-cols-2 gap-2"><Fila titulo="3 ejercicios" detalle="Gramática y Writing"/><Fila titulo="3 aciertos" detalle="Meta para cumplir"/></div>
    <div className="rounded-2xl border border-linea p-3 sm:p-4"><p className="font-bold">Instrucciones del docente</p><p className="mt-1 text-sm leading-relaxed text-tinta-suave">Practica cómo saludar, presentarte y conocer a alguien. Resuelve las preguntas hasta completar los tres aciertos.</p></div>
    <div className="grid gap-2" aria-label="Ejercicios de la tarea">{[["1","Elegir una traducción"],["2","Ordenar palabras"],["3","Completar una frase"]].map(([n,t])=><div key={n} className="flex items-center gap-3 rounded-xl bg-papel p-2.5 text-sm font-semibold"><span className="grid size-7 shrink-0 place-items-center rounded-lg bg-tarjeta text-tinta-suave">{n}</span>{t}</div>)}</div>
    <Accion onClick={iniciar}>Empezar tarea →</Accion>
   </>:vista==="ejercicios"?<>
    <div className="rounded-2xl bg-coral-claro p-3 sm:p-4"><div className="flex items-center justify-between gap-2"><p className="font-bold">Saludos y presentaciones</p><span className="shrink-0 text-xs font-bold">{aciertos} / 3 aciertos</span></div><div className="mt-2"><Barra valor={aciertos/3*100} reducir={reducir}/></div></div>
    <div style={estiloHabilidad("writing")}>
     <MotorPractica items={EJERCICIOS_TUTORIAL} alResponder={(_,correcta)=>{if(correcta)setAciertos(n=>Math.min(3,n+1));}} alSalir={()=>setVista("detalle")} alTerminar={resultados=>{const n=resultados.filter(r=>r.correcta).length;setAciertos(n);if(n===3)completar();else setVista("reintento");}}/>
    </div>
   </>:<>
    <div className="rounded-2xl bg-sol-claro p-5 text-center"><Aguila tamano={78} animo="atenta" decorativa className="mx-auto"/><p className="mt-2 font-display text-2xl font-bold">{aciertos} de 3 aciertos</p><p className="mt-1 text-sm text-tinta-suave">¡Vas bien! En esta prueba necesitamos los tres aciertos para cumplir la meta. Inténtalo otra vez.</p></div>
    <Accion onClick={iniciar}>Volver a intentar</Accion>
   </>}
  </motion.div>
 </AnimatePresence>;
}

function Demostracion({escena,fase,avanzar,equivocar,reducir}: {escena:Escena;fase:number;avanzar:()=>void;equivocar:()=>void;reducir:boolean}) {
 const id=escena.id;
 if(id==="camino") return fase===0?<Camino completado={false} accion={avanzar} reducir={reducir}/>:fase===1?<Pregunta titulo="¿Cómo saludas por la mañana?" opciones={["Good night","Good morning","See you tomorrow"]} correcta={1} avanzar={avanzar} equivocar={equivocar}/>:<Resultado reducir={reducir}><Camino completado accion={avanzar} reducir={reducir}/></Resultado>;
 if(id==="practica") return fase===0?<div className="grid gap-3"><p className="text-xl font-bold">Elige qué quieres practicar</p><Fila titulo="Escuchar" detalle="Comprensión auditiva"/><Accion onClick={avanzar} secundaria>Vocabulario <span className="float-right">→</span></Accion><Fila titulo="Escribir" detalle="Construye frases"/></div>:fase===1?<Pregunta titulo="___ morning!" opciones={["Good","Night","Thank"]} correcta={0} avanzar={avanzar} equivocar={equivocar}/>:<Resultado reducir={reducir}><Fila titulo="Vocabulario" detalle="¡Una palabra reforzada!"/><Barra valor={75} reducir={reducir}/></Resultado>;
 if(id==="tareas") return fase===0?<ListaTareaDemo abrir={avanzar} reducir={reducir}/>:fase===1?<ResolverTareaDemo completar={avanzar} reducir={reducir}/>:<ListaTareaDemo cumplida reducir={reducir}/>;
 if(id==="ranked") return fase===0?<div className="grid gap-4"><div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center"><div><Aguila tamano={80} personaje="basica-azul" className="mx-auto" decorativa/><p className="font-bold">Tú</p></div><span className="font-display text-3xl font-black" style={{color:escena.color}}>VS</span><div><Aguila tamano={80} personaje="basica-morada" className="mx-auto" decorativa/><p className="font-bold">Rival de prueba</p></div></div><Fila titulo="Duelo de inglés" detalle="Ronda de demostración"/><Accion onClick={avanzar}>Probar duelo</Accion></div>:fase===1?<Pregunta titulo="¿Qué significa Thank you?" opciones={["Buenos días","Gracias","Adiós"]} correcta={1} avanzar={avanzar} equivocar={equivocar}/>:<Resultado reducir={reducir}><Fila titulo="Respuesta correcta" detalle="Puntuación de ejemplo" extra={<span className="text-xl font-bold">1 / 1</span>}/></Resultado>;
 if(id==="tienda") return fase===0?<div className="grid gap-3"><div className="grid grid-cols-2 gap-3"><div className="grid justify-items-center rounded-2xl bg-sol-claro p-3"><Aguila tamano={85} decorativa/><p className="font-bold">Tu estilo</p></div><div className="grid justify-items-center rounded-2xl bg-menta-claro p-3"><Aguila tamano={85} personaje="tienda-esmeralda" decorativa/><p className="font-bold">Esmeralda</p></div></div><Accion onClick={avanzar}>Ver Esmeralda</Accion></div>:fase===1?<div className="grid justify-items-center gap-3"><Aguila tamano={134} personaje="tienda-esmeralda" animo="feliz" decorativa/><p className="text-xl font-bold">Águila Esmeralda</p><Accion onClick={avanzar}>Probar apariencia</Accion></div>:<Resultado reducir={reducir}><Aguila tamano={116} personaje="tienda-esmeralda" animo="celebra" className="mx-auto" decorativa/><p className="text-center font-semibold">Vista previa aplicada</p></Resultado>;
 if(id==="perfil") return fase===0?<div className="grid gap-4"><div className="flex items-center gap-4"><Aguila tamano={75} decorativa/><div><p className="text-xl font-bold">Mi perfil</p><p className="text-tinta-suave">Estudiante de ejemplo</p></div></div><div className="grid grid-cols-2 gap-2"><Fila titulo="120 XP" detalle="Experiencia"/><Fila titulo="3 días" detalle="Racha"/></div><Accion onClick={avanzar}>Ver logros</Accion></div>:fase===1?<div className="grid gap-3"><Fila titulo="Primer paso" detalle="Completa una lección"/><Fila titulo="Constancia" detalle="Aprende varios días"/><Accion onClick={avanzar}>Ver Primer paso</Accion></div>:<Resultado reducir={reducir}><div className="rounded-2xl bg-sol-claro p-5 text-center"><span className="text-4xl font-black">✓</span><p className="text-xl font-bold">Primer paso</p><p className="text-sm">Logro de ejemplo</p></div></Resultado>;
 if(id==="doc-resumen") return fase===0?<div className="grid gap-3"><Fila titulo="Salón 10A" detalle="Resultados por grupo"/><Barra valor={76} reducir={reducir}/><Accion onClick={avanzar}>Ver salón 10A</Accion></div>:fase===1?<div className="grid gap-3"><Fila titulo="Estudiante A" detalle="Avance de ejemplo" extra={<b>80%</b>}/><Fila titulo="Estudiante B" detalle="Avance de ejemplo" extra={<b>65%</b>}/><Accion onClick={avanzar}>Ver estudiante A</Accion></div>:<Resultado reducir={reducir}><Fila titulo="Estudiante A" detalle="4 de 5 actividades de ejemplo"/><Barra valor={80} reducir={reducir}/></Resultado>;
 if(id==="doc-salones") return fase===0?<div className="grid gap-3"><Fila titulo="Salón 10A" detalle="Salón de ejemplo"/><Accion onClick={avanzar}>Abrir salón</Accion></div>:fase===1?<div className="grid gap-3"><Fila titulo="Códigos de acceso" detalle="Genera un código para el grupo"/><Accion onClick={avanzar}>Generar código de prueba</Accion></div>:<Resultado reducir={reducir}><div className="rounded-2xl bg-cobalto-claro p-4 text-center"><p className="text-xs font-bold">Código no válido</p><p className="font-mono text-2xl font-bold tracking-widest">EJEMPLO</p></div></Resultado>;
 if(id==="doc-tareas") return fase===0?<div className="grid gap-3"><Fila titulo="Tareas asignadas" detalle="Administra las actividades"/><Accion onClick={avanzar}>Crear tarea</Accion></div>:fase===1?<div className="grid gap-3"><Fila titulo="Tema" detalle="Saludos y presentaciones"/><Fila titulo="Destinatarios" detalle="Salón 10A · Ejemplo"/><Fila titulo="Entrega" detalle="Viernes · Ejemplo"/><Accion onClick={avanzar}>Preparar tarea de prueba</Accion></div>:<Resultado reducir={reducir}><Fila titulo="Saludos y presentaciones" detalle="Borrador de demostración · No enviado"/></Resultado>;
 if(id==="doc-modulos") return fase===0?<div className="grid gap-3"><Fila titulo="Vocabulario básico" detalle="Módulo de ejemplo"/><Accion onClick={avanzar}>Abrir módulo</Accion></div>:fase===1?<div className="grid gap-3"><Fila titulo="Nueva pregunta" detalle="¿Cómo se dice Buenos días?"/><Fila titulo="Respuesta correcta" detalle="Good morning"/><Accion onClick={avanzar}>Añadir pregunta de prueba</Accion></div>:<Resultado reducir={reducir}><Fila titulo="Vocabulario básico" detalle="1 pregunta de ejemplo añadida"/></Resultado>;
 return fase===0?<div className="grid gap-3"><div className="flex items-center gap-3"><Aguila tamano={74} decorativa/><div><p className="text-xl font-bold">Mi perfil</p><p className="text-tinta-suave">Docente de ejemplo</p></div></div><Accion onClick={avanzar}>Ver configuración</Accion></div>:fase===1?<div className="grid gap-3"><Fila titulo="Sonidos de respuesta" detalle="Preferencias de la cuenta"/><Accion onClick={avanzar} secundaria>Probar movimiento reducido</Accion></div>:<Resultado reducir={reducir}><Fila titulo="Movimiento reducido" detalle="Activado solo en la demostración"/></Resultado>;
}

export function TutorialInicio({usuarioId,recorrido="estudiante",soloManual=false}:{usuarioId:string;recorrido?:Recorrido;soloManual?:boolean}) {
 const dialogo=useRef<HTMLDialogElement>(null);
 const solicitud=useRef<{clave:string;promesa:Promise<boolean>}|null>(null);
 const lanzador=useRef<HTMLButtonElement>(null);
 const [abierto,setAbierto]=useState(false);
 const [paso,setPaso]=useState(-1);
 const [fase,setFase]=useState(0);
 const [error,setError]=useState(false);
 const [ajustes]=useAjustesClaret();
 const reducir=Boolean(useReducedMotion())||ajustes.movimiento==="reducido";
 const escenas=recorrido==="docente"?DOCENTE:ESTUDIANTE;
 const escena=escenas[Math.max(0,paso)]??escenas[0];
 const clave="educlaret_tutorial_v2:"+usuarioId+":"+recorrido;
 const intro=paso<0;
 const termino=paso===escenas.length;
 useEffect(()=>{
  if(soloManual)return;
  let activo=true;
  function comprobar(){
   try{if(localStorage.getItem(clave))return;}catch{}
   if(solicitud.current?.clave!==clave){
    const promesa=Promise.resolve(supabase.rpc("reclamar_tutorial",{p_recorrido:recorrido})).then(({data,error})=>{if(error)throw error;return data===true;});
    solicitud.current={clave,promesa};
   }
   const actual=solicitud.current;
   actual.promesa.then(debeMostrar=>{if(!activo)return;try{localStorage.setItem(clave,"1");}catch{}if(debeMostrar){setPaso(-1);setFase(0);setError(false);setAbierto(true);}}).catch(()=>{if(solicitud.current===actual)solicitud.current=null;});
  }
  comprobar();window.addEventListener("online",comprobar);
  return()=>{activo=false;window.removeEventListener("online",comprobar);};
 },[clave,recorrido,soloManual]);
 useEffect(()=>{if(abierto&&dialogo.current&&!dialogo.current.open){dialogo.current.showModal();dialogo.current.querySelector<HTMLElement>("#tutorial-titulo")?.focus();}},[abierto]);
 function abrir(){setPaso(-1);setFase(0);setError(false);setAbierto(true);}
 function cerrar(){dialogo.current?.close();setAbierto(false);lanzador.current?.focus();}
 function ir(n:number){if(ajustes.sonido)reproducirNavegar();setPaso(n);setFase(0);setError(false);}
 function avanzar(){setError(false);setFase(f=>Math.min(2,f+1));if(ajustes.sonido){if(fase===1)reproducirAcierto();else reproducirNavegar();}}
 function equivocar(){setError(true);if(ajustes.sonido)reproducirError();}
 const titulo=intro?(recorrido==="docente"?"¡Bienvenido al panel docente!":"¡Hola! Vamos a aprender a usar EduClaret."):termino?(recorrido==="docente"?"¡Todo listo para tu primera clase!":"¡Ya puedes empezar tu aventura!"):escena.guia[fase];
 const texto=intro?"Haremos un recorrido juntos. Puedes tocar los botones y practicar sin cambiar nada en tu cuenta.":termino?"Ahora tienes todo lo necesario para empezar. Si alguna vez necesitas ayuda, vuelve a abrir esta guía.":error?"Casi. Inténtalo otra vez; aquí puedes practicar sin perder vidas.":escena.texto[fase];
 const color=intro||termino?"#3450f2":escena.color;
 const fondo=intro||termino?"#e8edff":escena.fondo;
 const transicion={duration:reducir?0:.28};
 return <>
  <button ref={lanzador} type="button" className={soloManual?"inline-flex min-h-12 items-center gap-2 rounded-xl bg-cobalto px-5 py-3 font-bold text-white hover:bg-cobalto-hondo focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalto":"mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-tinta-suave hover:bg-papel-hondo focus-visible:outline-2 focus-visible:outline-cobalto"} onClick={abrir}>{soloManual?"Ver tutorial":"Ver guía de EduClaret"} <span aria-hidden="true">↗</span></button>
  <dialog ref={dialogo} aria-labelledby="tutorial-titulo" onCancel={e=>{e.preventDefault();cerrar();}} className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-y-auto border-0 bg-tarjeta p-0 text-tinta backdrop:bg-tarjeta">
  {abierto&&<div className="mx-auto flex min-h-[100dvh] max-w-[104rem] flex-col px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 lg:px-14">
    <header className="flex items-center gap-3 pb-4 sm:gap-6 sm:pb-7">
     <div className="flex shrink-0 items-center gap-1.5"><Aguila tamano={32} decorativa/><span className="hidden font-display text-lg font-bold sm:block">EduClaret</span></div>
     <div className="flex min-w-0 flex-1 gap-1.5" role="progressbar" aria-label="Progreso de la guía" aria-valuemin={0} aria-valuemax={escenas.length} aria-valuenow={Math.max(0,Math.min(escenas.length,paso+(fase===2?1:0)))}>{escenas.map((s,i)=><div key={s.id} className="h-2 flex-1 overflow-hidden rounded-full bg-papel-hondo"><motion.div className="h-full rounded-full" style={{background:s.color}} initial={false} animate={{width:i<paso||termino?"100%":i===paso?(fase+1)/3*100+"%":"0%"}} transition={transicion}/></div>)}</div>
     <button type="button" onClick={cerrar} className="min-h-11 shrink-0 rounded-xl px-3 text-sm font-semibold text-tinta-suave hover:bg-papel">Omitir guía</button>
    </header>
    <main className="grid flex-1 items-center gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12 xl:gap-20">
     <section className="flex min-w-0 flex-col items-start gap-3 lg:gap-6">
      <motion.div initial={false} animate={{rotate:!reducir&&(fase===2||termino)?[0,-8,8,0]:0,y:0}} transition={{duration:reducir?0:.55}} className="flex items-center gap-3">
       <div className="grid size-[62px] place-items-center rounded-[24px] sm:size-[84px] lg:size-[124px]" style={{background:fondo}}><Aguila tamano={72} className="h-[54px] w-[54px] sm:h-[70px] sm:w-[70px] lg:h-[104px] lg:w-[104px]" animo={fase===2||termino?"celebra":"feliz"} decorativa/></div>
       <p className="font-semibold" style={{color}}>{intro?"Tu guía":termino?"Recorrido completo":escena.nombre+" · "+(paso+1)+" de "+escenas.length}</p>
      </motion.div>
      <AnimatePresence mode="wait" initial={false}>
       <motion.div key={paso+":"+fase} initial={reducir?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} exit={reducir?undefined:{opacity:0,y:-8}} transition={transicion} className="min-w-0 space-y-2 lg:space-y-5">
        <h2 id="tutorial-titulo" tabIndex={-1} className="font-display text-[clamp(1.8rem,4.5vw,4.4rem)] font-bold leading-[1.04] tracking-tight">{titulo}</h2>
        <p className="max-w-[35ch] text-base leading-relaxed text-tinta-suave sm:text-lg lg:text-2xl" role="status">{texto}</p>
       </motion.div>
      </AnimatePresence>
     </section>
     <section className="relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-[2rem] px-3 py-5 sm:p-8 lg:min-h-[min(65dvh,660px)] lg:p-10" style={{background:fondo}}>
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-60 rounded-full border-[30px] border-white/35 sm:size-80"/>
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-20 size-72 rounded-full bg-white/30"/>
      <AnimatePresence mode="wait" initial={false}>
       <motion.div key={paso+":"+fase} initial={reducir?false:{opacity:0,y:18,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={reducir?undefined:{opacity:0,y:-10,scale:.98}} transition={transicion} tabIndex={-1} onAnimationComplete={()=>{if(dialogo.current?.open&&!dialogo.current.contains(document.activeElement))dialogo.current.querySelector<HTMLElement>("[data-demo-guia]")?.focus();}} data-demo-guia className="relative z-10 w-full max-w-[34rem]">
        {intro||termino?<div className="grid justify-items-center gap-4 py-6 text-center sm:py-9">
         <motion.div initial={false} animate={reducir?{}:{y:[0,-7,0]}} transition={{duration:3,repeat:Infinity,ease:"easeInOut"}} className="relative"><Aguila tamano={190} animo={termino?"celebra":"feliz"} className="h-[156px] w-[156px] sm:h-[215px] sm:w-[215px]" decorativa/></motion.div>
         <p className="font-display text-xl font-bold sm:text-3xl">{intro?"Aprende haciendo": "¡Lo lograste!"}</p><p className="max-w-xs text-sm text-tinta-suave sm:text-base">{intro?escenas.length+" mini actividades, a tu ritmo.":"Ya conoces las herramientas principales."}</p>
        </div>:<div className="rounded-[1.7rem] bg-tarjeta p-4 shadow-alta sm:p-6">
         <div className="mb-4 flex items-center justify-between gap-3 border-b border-linea pb-3 sm:mb-6"><p className="font-display text-lg font-bold sm:text-xl">{escena.nombre}</p><span className="text-xs font-semibold text-tinta-suave">Demostración</span></div>
         <Demostracion escena={escena} fase={fase} avanzar={avanzar} equivocar={equivocar} reducir={reducir}/>
         {error&&<p role="alert" className="mt-3 rounded-xl bg-coral-claro p-3 text-sm font-semibold text-tinta">Prueba otra respuesta. ¡Puedes hacerlo!</p>}
        </div>}
       </motion.div>
      </AnimatePresence>
      {fase===2&&!reducir&&!intro&&!termino&&<div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">{Array.from({length:14},(_,i)=><motion.span key={paso+":"+i} initial={{opacity:0,x:0,y:0,rotate:0,scale:0}} animate={{opacity:[0,1,0],x:Math.cos(i*Math.PI/7)*(70+i*9),y:Math.sin(i*Math.PI/7)*(75+i*9),rotate:100+i*27,scale:[0,1,.5]}} transition={{duration:.9,delay:i*.018}} className="absolute left-1/2 top-1/2 h-2.5 w-4 rounded-sm" style={{background:[escena.color,"#ffc21a","#1fc287","#3450f2"][i%4]}}/>)}</div>}
     </section>
    </main>
    <footer className="mt-5 flex items-center justify-between gap-3 border-t border-linea pt-4 sm:mt-8 sm:pt-6">
     <button type="button" disabled={intro} onClick={()=>ir(paso-1)} className="min-h-12 rounded-xl px-4 font-semibold text-tinta-suave disabled:invisible">← Atrás</button>
     {!intro&&!termino&&fase<2?<span className="max-w-[15rem] text-right text-sm text-tinta-suave">Prueba la actividad para continuar.</span>:<button type="button" onClick={()=>termino?cerrar():ir(paso+1)} className={primario+" min-w-40 !bg-cobalto sm:min-w-52"}>{intro?"Vamos allá":termino?"Entrar a EduClaret":"Continuar"} <span aria-hidden="true">→</span></button>}
    </footer>
  </div>}
  </dialog>
 </>;
}
