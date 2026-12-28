"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useAjustesClaret } from "@/lib/configuracion";
import { supabase } from "@/lib/supabase";
import { reproducirAcierto, reproducirError, reproducirNavegar } from "@/lib/sonido";
import { Aguila } from "../Aguila";
import { EnlaceRally } from "../EnlaceRally";
import { DemoRanked, DemoTarea, DemoLogros } from "./TutorialDemostraciones";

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
    guia:["¡Veamos qué dejó el profe!","Hagamos una tarea de principio a fin.","¡Meta cumplida!"],
    texto:["Aquí aparecen las tareas de tus docentes y el progreso de cada una. Abre la de ejemplo.","Revisa las indicaciones, resuelve tres ejercicios; se guardan automáticamente.","Tu docente verá los aciertos de tus tareas reales. Aquí solo simulamos el guardado."]},
  {id:"ranked",nombre:"Ranked",color:"#5532b2",fondo:"#eee8ff",
    guia:["¡Entramos a la arena!","¡Tu rival también está jugando!","¡Bien jugado!"],
    texto:["En Ranked puedes retar a un bot o a otro estudiante. Vamos a probar un duelo corto de tres rondas.","Responde antes de que termine el reloj. Los aciertos rápidos dan más puntos.","En partidas reales, el resultado afecta tus RP. Esta batalla de prueba no cambia tu clasificación."]},
  {id:"tienda",nombre:"Tienda",color:"#a82b68",fondo:"#fde7f2",
    guia:["¡Dale tu propio estilo al águila!","Veamos cómo quedaría.","¡Listo, qué cambio!"],
    texto:["Al aprender consigues diamanticos virtuales. Selecciona el águila de ejemplo para explorar su apariencia.","Puedes ver cómo quedaría antes de elegirla. Prueba el nuevo color.","Esto es una demostración: no se gastaron diamanticos ni se modificó tu avatar real."]},
  {id:"perfil",nombre:"Perfil",color:"#087383",fondo:"#dff3f4",
    guia:["Mira todo lo que vas consiguiendo.","También puedes revisar tus logros.","¡Ya conoces EduClaret!"],
    texto:["Tu perfil reúne tu XP, tu racha y tus medallas. Abre la colección para explorar.","Toca cualquier medalla para ver cómo se consigue. Las medallas bloqueadas muestran tu avance.","Ya puedes continuar con tu propio camino. Puedes consultar esta guía cuando la necesites."]},
  {
    id: "rally", nombre: "Rattle Box Rally", color: "#9b6c00", fondo: "#fff1c7",
    guia: ["¡Enciende tu kart!", "¡Pum! Se abrió un Power Cube", "¡Respuesta correcta, turbo listo!"],
    texto: [
      "Busca los Power Cubes dorados en la pista. Choca con uno para descubrir el reto.",
      "En el juego, la carrera se pausa y empieza la cuenta regresiva. ¿Puedes acertar esta pregunta de prueba?",
      "¡Acierta antes de que el reloj llegue a cero y vuelve a la pista con turbo!",
    ],
  },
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
 return <div className="grid gap-3 tutorial-question">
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
  <div className="tutorial-path relative mx-auto mt-4 h-40 max-w-[21rem] sm:h-52">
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
function Demostracion({escena,fase,avanzar,equivocar,reducir}: {escena:Escena;fase:number;avanzar:()=>void;equivocar:()=>void;reducir:boolean}) {
 const id=escena.id;
 if (id === "rally") {
   if (fase === 0) {
     return <div className="grid gap-3">
       <Image src="/rally/pradera.webp" alt="Un kart en la pista de Rattle Box Rally" width={1280} height={720} className="aspect-video w-full rounded-2xl object-cover" />
       <Accion onClick={avanzar}>Romper el Power Cube</Accion>
     </div>;
   }
   if (fase === 1) {
     return <Pregunta titulo="What does “speed up” mean?" opciones={["Ir más despacio", "Ir más rápido", "Girar a la izquierda"]} correcta={1} avanzar={avanzar} equivocar={equivocar} />;
   }
   return <Resultado reducir={reducir}>
     <Image src="/rally/pregunta.webp" alt="Una pregunta de Power Cube en plena carrera" width={1280} height={720} className="aspect-video w-full rounded-2xl object-cover" />
     <EnlaceRally className={primario + " text-center"} target="_blank" rel="noopener">Jugar Rattle Box Rally</EnlaceRally>
   </Resultado>;
 }
 if(id==="camino") return fase===0?<Camino completado={false} accion={avanzar} reducir={reducir}/>:fase===1?<Pregunta titulo="¿Cómo saludas por la mañana?" opciones={["Good night","Good morning","See you tomorrow"]} correcta={1} avanzar={avanzar} equivocar={equivocar}/>:<Resultado reducir={reducir}><Camino completado accion={avanzar} reducir={reducir}/></Resultado>;
 if(id==="practica") return fase===0?<div className="grid gap-3"><p className="text-xl font-bold">Elige qué quieres practicar</p><Fila titulo="Escuchar" detalle="Comprensión auditiva"/><Accion onClick={avanzar} secundaria>Vocabulario <span className="float-right">→</span></Accion><Fila titulo="Escribir" detalle="Construye frases"/></div>:fase===1?<Pregunta titulo="___ morning!" opciones={["Good","Night","Thank"]} correcta={0} avanzar={avanzar} equivocar={equivocar}/>:<Resultado reducir={reducir}><Fila titulo="Vocabulario" detalle="¡Una palabra reforzada!"/><Barra valor={75} reducir={reducir}/></Resultado>;
 if(id==="tareas") return <DemoTarea fase={fase} avanzar={avanzar} reducir={reducir}/>;
 if(id==="ranked") return <DemoRanked fase={fase} avanzar={avanzar} reducir={reducir}/>;
 if(id==="tienda") return fase===0?<div className="grid gap-3"><div className="grid grid-cols-2 gap-3"><div className="grid justify-items-center rounded-2xl bg-sol-claro p-3"><Aguila tamano={85} decorativa/><p className="font-bold">Tu estilo</p></div><div className="grid justify-items-center rounded-2xl bg-menta-claro p-3"><Aguila tamano={85} personaje="tienda-esmeralda" decorativa/><p className="font-bold">Esmeralda</p></div></div><Accion onClick={avanzar}>Ver Esmeralda</Accion></div>:fase===1?<div className="grid justify-items-center gap-3"><Aguila tamano={134} personaje="tienda-esmeralda" animo="feliz" decorativa/><p className="text-xl font-bold">Águila Esmeralda</p><Accion onClick={avanzar}>Probar apariencia</Accion></div>:<Resultado reducir={reducir}><Aguila tamano={116} personaje="tienda-esmeralda" animo="celebra" className="mx-auto" decorativa/><p className="text-center font-semibold">Vista previa aplicada</p></Resultado>;
 if(id==="perfil") return <DemoLogros fase={fase} avanzar={avanzar} reducir={reducir}/>;
 if(id==="doc-resumen") return fase===0?<div className="grid gap-3"><Fila titulo="Salón 10A" detalle="Resultados por grupo"/><Barra valor={76} reducir={reducir}/><Accion onClick={avanzar}>Ver salón 10A</Accion></div>:fase===1?<div className="grid gap-3"><Fila titulo="Estudiante A" detalle="Avance de ejemplo" extra={<b>80%</b>}/><Fila titulo="Estudiante B" detalle="Avance de ejemplo" extra={<b>65%</b>}/><Accion onClick={avanzar}>Ver estudiante A</Accion></div>:<Resultado reducir={reducir}><Fila titulo="Estudiante A" detalle="4 de 5 actividades de ejemplo"/><Barra valor={80} reducir={reducir}/></Resultado>;
 if(id==="doc-salones") return fase===0?<div className="grid gap-3"><Fila titulo="Salón 10A" detalle="Salón de ejemplo"/><Accion onClick={avanzar}>Abrir salón</Accion></div>:fase===1?<div className="grid gap-3"><Fila titulo="Códigos de acceso" detalle="Genera un código para el grupo"/><Accion onClick={avanzar}>Generar código de prueba</Accion></div>:<Resultado reducir={reducir}><div className="rounded-2xl bg-cobalto-claro p-4 text-center"><p className="text-xs font-bold">Código no válido</p><p className="font-mono text-2xl font-bold tracking-widest">EJEMPLO</p></div></Resultado>;
 if(id==="doc-tareas") return fase===0?<div className="grid gap-3"><Fila titulo="Tareas asignadas" detalle="Administra las actividades"/><Accion onClick={avanzar}>Crear tarea</Accion></div>:fase===1?<div className="grid gap-3"><Fila titulo="Tema" detalle="Saludos y presentaciones"/><Fila titulo="Destinatarios" detalle="Salón 10A · Ejemplo"/><Fila titulo="Entrega" detalle="Viernes · Ejemplo"/><Accion onClick={avanzar}>Preparar tarea de prueba</Accion></div>:<Resultado reducir={reducir}><Fila titulo="Saludos y presentaciones" detalle="Borrador de demostración · No enviado"/></Resultado>;
 if(id==="doc-modulos") return fase===0?<div className="grid gap-3"><Fila titulo="Vocabulario básico" detalle="Módulo de ejemplo"/><Accion onClick={avanzar}>Abrir módulo</Accion></div>:fase===1?<div className="grid gap-3"><Fila titulo="Nueva pregunta" detalle="¿Cómo se dice Buenos días?"/><Fila titulo="Respuesta correcta" detalle="Good morning"/><Accion onClick={avanzar}>Añadir pregunta de prueba</Accion></div>:<Resultado reducir={reducir}><Fila titulo="Vocabulario básico" detalle="1 pregunta de ejemplo añadida"/></Resultado>;
 return fase===0?<div className="grid gap-3"><div className="flex items-center gap-3"><Aguila tamano={74} decorativa/><div><p className="text-xl font-bold">Mi perfil</p><p className="text-tinta-suave">Docente de ejemplo</p></div></div><Accion onClick={avanzar}>Ver configuración</Accion></div>:fase===1?<div className="grid gap-3"><Fila titulo="Sonidos de respuesta" detalle="Preferencias de la cuenta"/><Accion onClick={avanzar} secundaria>Probar movimiento reducido</Accion></div>:<Resultado reducir={reducir}><Fila titulo="Movimiento reducido" detalle="Activado solo en la demostración"/></Resultado>;
}


const ESTILO_MOVIL_GUIA = `
@media (min-width:1024px) {
  .tutorial-footer { position:sticky; bottom:0; z-index:30; background:var(--color-tarjeta); padding-bottom:max(.7rem,env(safe-area-inset-bottom)); }
}
@media (max-width: 1023px) {
  .tutorial-viewport { width:100%; height:100dvh; max-height:100dvh; overflow:hidden; }
  .tutorial-shell { height:100dvh; min-height:0; padding: max(.4rem, env(safe-area-inset-top)) max(.75rem, env(safe-area-inset-right)) max(.5rem, env(safe-area-inset-bottom)) max(.75rem, env(safe-area-inset-left)); }
  .tutorial-header { flex:none; gap:.5rem; padding-bottom:.4rem; }
  .tutorial-header > div:first-child svg { width:1.5rem; height:1.5rem; }
  .tutorial-header > button { min-height:44px; padding:0 .4rem; font-size:.82rem; }
  .tutorial-main { display:grid; grid-template-columns:minmax(0,1fr); grid-template-rows:auto minmax(0,1fr); align-items:stretch; min-height:0; gap:.5rem; }
  .tutorial-guide { gap:.3rem; }
  .tutorial-guide > div:first-child { gap:.45rem; }
  .tutorial-guide > div:first-child > p { font-size:.78rem; }
  .tutorial-mascot { width:1.85rem; height:1.85rem; border-radius:.5rem; }
  .tutorial-mascot svg { width:1.7rem; height:1.7rem; }
  .tutorial-copy { width:100%; }
  .tutorial-copy #tutorial-titulo { font-size:clamp(1.24rem, 5.5vw, 1.85rem); line-height:1.12; }
  .tutorial-copy > p { font-size:.85rem; line-height:1.35; max-width:none; margin-top:.25rem; }
  .tutorial-stage { min-height:0; padding:.4rem; border-radius:1.15rem; align-items:flex-start; overflow:auto; overscroll-behavior:contain; }
  .tutorial-stage > [data-decoracion] { display:none; }
  .tutorial-stage > [data-demo-guia] { margin:auto; max-width:36rem; min-width:0; flex:none; width:100%; }
  .tutorial-card { padding:.55rem; border-radius:1rem; box-shadow:0 1px 3px #15162c12; }
  .tutorial-card-heading { display:none; }
  .tutorial-footer { flex:none; margin-top:.45rem; padding-top:.4rem; gap:.4rem; }
  .tutorial-footer > button { min-height:44px; padding:.3rem .65rem; }
  .tutorial-footer > button:last-child { min-width:0; flex:1; font-size:.9rem; }
  .tutorial-footer > span { font-size:.75rem; line-height:1.25; max-width:65%; }
  .tutorial-welcome { padding:.8rem .4rem; gap:.7rem; }
  .tutorial-welcome svg { width:clamp(6rem, 23dvh, 13rem); height:auto; }
  .tutorial-welcome p:first-of-type { font-size:1.4rem; }
  .tutorial-card :is(.gap-3,.gap-4,.gap-5) { gap:.4rem; }
  .tutorial-card :is(.p-3,.p-4,.p-5,.p-6) { padding:.5rem; }
  .tutorial-card :is(.mt-2,.mt-3,.mt-4) { margin-top:.35rem; }
  .tutorial-card :is(.text-2xl,.text-3xl) { font-size:1.25rem; line-height:1.15; }
  .tutorial-card .text-4xl { font-size:1.65rem; line-height:1.12; }
  .tutorial-card .text-xl { font-size:1.05rem; line-height:1.16; }
  .tutorial-card .text-lg { font-size:1rem; line-height:1.2; }
  .tutorial-card { font-size:.9rem; line-height:1.3; }
  .tutorial-card .text-sm { font-size:.82rem; line-height:1.3; }
  .tutorial-card button { min-height:44px; padding:.35rem .5rem; }
  .tutorial-card .min-h-14 { min-height:44px; }
  .tutorial-card .tutorial-path { height:7.5rem; }
  .tutorial-card .tutorial-path .size-11 { width:2rem; height:2rem; }
  .tutorial-card svg[viewBox="0 0 120 124"] { max-width:4.8rem; max-height:5rem; }
  .tutorial-card [data-opciones-guia] { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.35rem; }
  .tutorial-card [data-opciones-guia] button { gap:.3rem; line-height:1.15; font-size:.85rem; overflow-wrap:anywhere; }
  .tutorial-card [data-opciones-guia] button > span:first-child { width:1.25rem; height:1.25rem; font-size:.7rem; }
  .tutorial-card [data-opciones-guia] button > svg { width:.8rem; flex:none; }
  .tutorial-card [data-marcador-guia] > div:not(:nth-child(2)) { display:grid; grid-template-columns:auto 1fr; align-items:center; text-align:left; column-gap:.25rem; }
  .tutorial-card [data-marcador-guia] > div:not(:nth-child(2)) svg { grid-row:span 2; width:2.3rem; height:auto; }
  .tutorial-card [data-marcador-guia] > div:nth-child(2) { width:2.8rem; height:2.8rem; }
  .tutorial-card [data-medalla-guia] { max-width:3.5rem; max-height:3.5rem; }
  .tutorial-card [data-medalla-guia="grande"] { max-width:6.5rem; max-height:6.5rem; }
  .tutorial-card [data-coleccion-guia] { grid-template-columns:repeat(4,minmax(0,1fr)); gap:.2rem; }
  .tutorial-card [data-coleccion-guia] button { padding:.3rem .15rem; min-width:0; }
  .tutorial-card [data-coleccion-guia] button > b { font-size:.68rem; line-height:1.12; overflow-wrap:anywhere; }
  .tutorial-card [data-coleccion-guia] button > span:last-child { font-size:.62rem; line-height:1.2; }
  .tutorial-card [data-coleccion-guia] [data-medalla-guia] { max-width:2.9rem; max-height:2.9rem; }
  .tutorial-card [data-coleccion-guia] [data-medalla-guia] svg { width:1.1rem; height:1.1rem; }
}

@media (max-width: 360px) and (max-height: 620px) {
  .tutorial-guide > div:first-child .tutorial-mascot { display:none; }
  .tutorial-copy #tutorial-titulo { font-size:1.16rem; }
  .tutorial-copy > p { font-size:.8rem; line-height:1.25; }
  .tutorial-stage,.tutorial-card { padding:.25rem; }
  .tutorial-card [data-resumen-tareas] > div:first-child svg { display:none; }
  .tutorial-card [data-estados-tareas] > div { display:flex; align-items:center; justify-content:center; gap:.15rem; padding:.3rem; font-size:.64rem; }
  .tutorial-card [data-estados-tareas] b { font-size:.9rem; }
  .tutorial-card [data-ticket-guia] { grid-template-columns:minmax(0,1fr); }
  .tutorial-card [data-ticket-guia] > div:first-child { display:flex; flex-direction:row; align-items:center; justify-content:center; gap:.35rem; padding:.25rem; border-right:0; border-bottom:1px dashed var(--color-linea); }
  .tutorial-card [data-ticket-guia] > div:first-child svg { width:1rem; height:1rem; }
  .tutorial-card [data-opciones-guia][data-resuelta="true"] button[data-estado-guia="normal"] { display:none; }
  .tutorial-card [data-opciones-guia][data-resuelta="true"] button[data-estado-guia="correcta"] { grid-column:1/-1; }
  .tutorial-card [data-opciones-guia][data-resuelta="true"] button[data-estado-guia="fallida"] { grid-column:1/-1; }
}
@media (max-width: 1023px) and (max-height: 500px) and (min-width: 600px) {
  .tutorial-main { grid-template-columns:minmax(0,.75fr) minmax(0,1.25fr); grid-template-rows:minmax(0,1fr); }
  .tutorial-guide { overflow:auto; justify-content:center; }
}
`;

export function TutorialInicio({usuarioId,recorrido="estudiante",soloManual=false,compacto=false}:{usuarioId:string;recorrido?:Recorrido;soloManual?:boolean;compacto?:boolean}) {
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
 const clavePausa=clave+":pausa";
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
 useEffect(()=>{
  if(!abierto)return;
  try{localStorage.setItem(clavePausa,String(paso));}catch{}
 },[abierto,paso,clavePausa]);
 function abrir(){
  let guardado=-1;
  try{const n=Number(localStorage.getItem(clavePausa)??"-1");if(Number.isInteger(n)&&n>=-1&&n<escenas.length)guardado=n;}catch{}
  setPaso(guardado);setFase(0);setError(false);setAbierto(true);
 }
 function cerrar(omitir=true){if(omitir){try{localStorage.removeItem(clavePausa);}catch{}}dialogo.current?.close();setAbierto(false);lanzador.current?.focus();}
 function ir(n:number){if(ajustes.sonido)reproducirNavegar();setPaso(n);setFase(0);setError(false);}
 function avanzar(){setError(false);setFase(f=>Math.min(2,f+1));if(ajustes.sonido){if(fase===1)reproducirAcierto();else reproducirNavegar();}}
 function equivocar(){setError(true);if(ajustes.sonido)reproducirError();}
 const titulo=intro?(recorrido==="docente"?"¡Bienvenido al panel docente!":"¡Bienvenido a EduClaret!"):termino?(recorrido==="docente"?"¡Todo listo para tu primera clase!":"¡Ya puedes empezar tu aventura!"):escena.guia[fase];
 const texto=intro?"Aprende a usar la plataforma con actividades de prueba. Nada cambiará en tu cuenta.":termino?"Ahora tienes todo lo necesario para empezar. Si alguna vez necesitas ayuda, vuelve a abrir esta guía.":error?"Casi. Inténtalo otra vez; aquí puedes practicar sin perder vidas.":escena.texto[fase];
 const color=intro||termino?"#3450f2":escena.color;
 const fondo=intro||termino?"#e8edff":escena.fondo;
 const transicion={duration:reducir?0:.28};
 return <>
  <button ref={lanzador} type="button" aria-label={compacto?"Ver guía de EduClaret":undefined} title={compacto?"Ver guía de EduClaret":undefined} className={compacto?"grid size-11 shrink-0 place-items-center rounded-xl border border-tinta/10 bg-tarjeta text-lg font-bold text-tinta shadow-plana focus-visible:outline-2 focus-visible:outline-cobalto":soloManual?"inline-flex min-h-12 items-center gap-2 rounded-xl bg-cobalto px-5 py-3 font-bold text-white hover:bg-cobalto-hondo focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalto":"mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-tinta-suave hover:bg-papel-hondo focus-visible:outline-2 focus-visible:outline-cobalto"} onClick={abrir}>{compacto?<span aria-hidden="true">?</span>:<>{soloManual?"Ver tutorial":"Ver guía de EduClaret"} <span aria-hidden="true">↗</span></>}</button>
  <style>{ESTILO_MOVIL_GUIA}</style>
  <dialog ref={dialogo} aria-labelledby="tutorial-titulo" onCancel={e=>{e.preventDefault();cerrar(false);}} className="tutorial-viewport fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-y-auto border-0 bg-tarjeta p-0 text-tinta backdrop:bg-tarjeta">
  {abierto&&<div className="tutorial-shell mx-auto flex min-h-[100dvh] max-w-[104rem] flex-col px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 lg:px-14">
    <header className="tutorial-header flex items-center gap-3 pb-4 sm:gap-6 sm:pb-7">
     <div className="flex shrink-0 items-center gap-1.5"><Aguila tamano={32} decorativa/><span className="hidden font-display text-lg font-bold sm:block">EduClaret</span></div>
     <div className="flex min-w-0 flex-1 gap-1.5" role="progressbar" aria-label="Progreso de la guía" aria-valuemin={0} aria-valuemax={escenas.length} aria-valuenow={Math.max(0,Math.min(escenas.length,paso+(fase===2?1:0)))}>{escenas.map((s,i)=><div key={s.id} className="h-2 flex-1 overflow-hidden rounded-full bg-papel-hondo"><motion.div className="h-full rounded-full" style={{background:s.color}} initial={false} animate={{width:i<paso||termino?"100%":i===paso?(fase+1)/3*100+"%":"0%"}} transition={transicion}/></div>)}</div>
     <button type="button" onClick={()=>cerrar()} className="min-h-11 shrink-0 rounded-xl px-3 text-sm font-semibold text-tinta-suave hover:bg-papel">Omitir guía</button>
    </header>
    <main className="tutorial-main grid flex-1 items-center gap-5 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-10 xl:gap-14">
     <section className="tutorial-guide flex min-w-0 flex-col items-start gap-3 lg:gap-6">
      <motion.div initial={false} animate={{rotate:!reducir&&(fase===2||termino)?[0,-8,8,0]:0,y:0}} transition={{duration:reducir?0:.55}} className="flex items-center gap-3">
       <div className="tutorial-mascot grid size-[62px] place-items-center rounded-[24px] sm:size-[84px] lg:size-[124px]" style={{background:fondo}}><Aguila tamano={72} className="h-[54px] w-[54px] sm:h-[70px] sm:w-[70px] lg:h-[104px] lg:w-[104px]" animo={fase===2||termino?"celebra":"feliz"} decorativa/></div>
       <p className="font-semibold" style={{color}}>{intro?"Tu guía":termino?"Recorrido completo":escena.nombre+" · "+(paso+1)+" de "+escenas.length}</p>
      </motion.div>
      <AnimatePresence mode="wait" initial={false}>
       <motion.div key={paso+":"+fase} initial={reducir?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} exit={reducir?undefined:{opacity:0,y:-8}} transition={transicion} className="tutorial-copy min-w-0 space-y-2 lg:space-y-5">
        <h2 id="tutorial-titulo" tabIndex={-1} className="font-display text-[clamp(1.8rem,4.5vw,4.4rem)] font-bold leading-[1.04] tracking-tight">{titulo}</h2>
        <p className="max-w-[35ch] text-base leading-relaxed text-tinta-suave sm:text-lg lg:text-2xl" role="status">{texto}</p>
       </motion.div>
      </AnimatePresence>
     </section>
     <section className="tutorial-stage relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-[2rem] px-3 py-5 sm:p-6 lg:min-h-[min(65dvh,660px)] lg:p-7" style={{background:fondo}}>
      <div data-decoracion aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-60 rounded-full border-[30px] border-white/35 sm:size-80"/>
      <div data-decoracion aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-20 size-72 rounded-full bg-white/30"/>
      <AnimatePresence mode="wait" initial={false}>
       <motion.div key={paso+":"+fase} initial={reducir?false:{opacity:0,y:18,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={reducir?undefined:{opacity:0,y:-10,scale:.98}} transition={transicion} tabIndex={-1} onAnimationComplete={()=>{if(dialogo.current?.open&&!dialogo.current.contains(document.activeElement))dialogo.current.querySelector<HTMLElement>("[data-demo-guia]")?.focus({preventScroll:true});}} data-demo-guia className={"relative z-10 w-full "+(!intro&&!termino&&["ranked","tareas","perfil"].includes(escena.id)?"max-w-[46rem]":"max-w-[34rem]")}>
        {intro||termino?<div className="tutorial-welcome grid justify-items-center gap-4 py-6 text-center sm:py-9">
         <motion.div initial={false} animate={reducir?{}:{y:[0,-7,0]}} transition={{duration:3,repeat:Infinity,ease:"easeInOut"}} className="relative"><Aguila tamano={190} animo={termino?"celebra":"feliz"} className="h-[156px] w-[156px] sm:h-[215px] sm:w-[215px]" decorativa/></motion.div>
         <p className="font-display text-xl font-bold sm:text-3xl">{intro?"Aprende haciendo": "¡Lo lograste!"}</p><p className="max-w-xs text-sm text-tinta-suave sm:text-base">{intro?escenas.length+" mini actividades, a tu ritmo.":"Ya conoces las herramientas principales."}</p>
        </div>:<div className="tutorial-card rounded-[1.7rem] bg-tarjeta p-4 shadow-alta sm:p-6">
         <div className="tutorial-card-heading mb-4 flex items-center justify-between gap-3 border-b border-linea pb-3 sm:mb-6"><p className="font-display text-lg font-bold sm:text-xl">{escena.nombre}</p><span className="text-xs font-semibold text-tinta-suave">Demostración</span></div>
         <Demostracion escena={escena} fase={fase} avanzar={avanzar} equivocar={equivocar} reducir={reducir}/>
         {error&&<p role="alert" className="mt-3 rounded-xl bg-coral-claro p-3 text-sm font-semibold text-tinta">Prueba otra respuesta. ¡Puedes hacerlo!</p>}
        </div>}
       </motion.div>
      </AnimatePresence>
      {fase===2&&!reducir&&!intro&&!termino&&<div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">{Array.from({length:14},(_,i)=><motion.span key={paso+":"+i} initial={{opacity:0,x:0,y:0,rotate:0,scale:0}} animate={{opacity:[0,1,0],x:Math.cos(i*Math.PI/7)*(70+i*9),y:Math.sin(i*Math.PI/7)*(75+i*9),rotate:100+i*27,scale:[0,1,.5]}} transition={{duration:.9,delay:i*.018}} className="absolute left-1/2 top-1/2 h-2.5 w-4 rounded-sm" style={{background:[escena.color,"#ffc21a","#1fc287","#3450f2"][i%4]}}/>)}</div>}
     </section>
    </main>
    <footer className="tutorial-footer mt-5 flex items-center justify-between gap-3 border-t border-linea pt-4 sm:mt-8 sm:pt-6">
     <button type="button" disabled={intro} onClick={()=>{if(!termino&&fase>0){setFase(f=>f-1);setError(false);}else ir(paso-1);}} className="min-h-12 rounded-xl px-4 font-semibold text-tinta-suave disabled:invisible">← Atrás</button>
     {!intro&&!termino&&fase<2?<span className="max-w-[15rem] text-right text-sm text-tinta-suave">Prueba la actividad para continuar.</span>:<button type="button" onClick={()=>termino?cerrar():ir(paso+1)} className={primario+" min-w-40 !bg-cobalto sm:min-w-52"}>{intro?"Vamos allá":termino?"Entrar a EduClaret":"Continuar"} <span aria-hidden="true">→</span></button>}
    </footer>
  </div>}
  </dialog>
 </>;
}



