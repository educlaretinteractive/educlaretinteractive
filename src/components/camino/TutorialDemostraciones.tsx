"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Icono } from "../Icono";
import { MedallaLogro } from "../perfil/MedallaLogro";
import { useAjustesClaret } from "@/lib/configuracion";
import { reproducirAcierto, reproducirError, reproducirNavegar } from "@/lib/sonido";

const boton="min-h-12 w-full rounded-2xl bg-tinta px-4 py-3 font-bold text-white disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalto";
const preguntas=[
 {texto:"¿Qué significa Thank you?",opciones:["Buenos días","Gracias","Adiós","Por favor"],correcta:1,explicacion:"Thank you se usa para dar las gracias."},
 {texto:"Completa: Good ___!",opciones:["name","you","morning","am"],correcta:2,explicacion:"Good morning significa buenos días."},
 {texto:"¿Cómo dices «Me llamo Ana»?",opciones:["My name is Ana","I am fine","See you, Ana","Good night, Ana"],correcta:0,explicacion:"My name is... es una forma de presentarte."},
];
const preguntasTarea=[
 {texto:"¿Qué dices cuando conoces a alguien?",opciones:["Good night","Nice to meet you","Goodbye","Thank you"],correcta:1,explicacion:"Nice to meet you significa mucho gusto."},
 {texto:"Completa: How ___ you?",opciones:["is","am","are","do"],correcta:2,explicacion:"How are you? pregunta cómo estás."},
 {texto:"¿Cómo te despides?",opciones:["See you later","Good morning","My name is","Hello"],correcta:0,explicacion:"See you later significa hasta luego."},
];
type DemoProps={fase:number;avanzar:()=>void;reducir:boolean};
function Progreso({n,total=3,reducir}:{n:number;total?:number;reducir:boolean}){
 return <div className="h-2 overflow-hidden rounded-full bg-papel-hondo"><motion.div className="h-full rounded-full bg-menta" initial={false} animate={{width:100*n/total+"%"}} transition={{duration:reducir?0:.4}}/></div>;
}
function Opcion({texto,i,estado,seleccionar,disabled=false,reducir}:{texto:string;i:number;estado:string;seleccionar:()=>void;disabled?:boolean;reducir:boolean}){
 return <motion.button type="button" disabled={disabled} data-estado-guia={estado} aria-pressed={estado==="elegida"} onClick={seleccionar} whileTap={reducir?undefined:{scale:.97}} className={"flex min-h-14 items-center gap-3 rounded-2xl border-2 px-3 py-2 text-left font-bold transition-colors focus-visible:outline-2 focus-visible:outline-cobalto "+(estado==="correcta"?"border-menta bg-menta-claro text-tinta":estado==="fallida"?"border-coral bg-coral-claro text-tinta":estado==="elegida"?"border-cobalto bg-cobalto-claro text-tinta":"border-linea bg-tarjeta text-tinta hover:border-cobalto")}><span className="grid size-7 shrink-0 place-items-center rounded-lg bg-papel text-sm">{String.fromCharCode(65+i)}</span><span>{texto}</span>{estado==="correcta"&&<Icono nombre="check" className="ml-auto shrink-0"/>}</motion.button>;
}

export function DemoRanked({fase,avanzar,reducir}:DemoProps){
 if(fase===0)return <div className="grid gap-5 rounded-3xl bg-[#181b36] p-5 text-white sm:p-6">
  <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm font-bold text-[#d5c7ff]"><Icono nombre="trofeo"/> Arena Ranked</span><span className="rounded-full bg-white/10 px-3 py-1 text-xs">Duelo de prueba</span></div>
  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
   <div className="rounded-2xl bg-[#384d87] p-3"><Aguila tamano={88} personaje="basica-azul" className="mx-auto max-w-full" decorativa/><p className="font-display text-xl font-bold">Tú</p><p className="text-xs text-white/80">Estudiante</p></div>
   <motion.span initial={reducir?false:{scale:.5}} animate={{scale:1}} className="font-display text-3xl font-black italic text-[#fcd77d]">VS</motion.span>
   <div className="rounded-2xl bg-[#653e83] p-3"><Aguila tamano={88} personaje="basica-morada" className="mx-auto max-w-full" decorativa/><p className="font-display text-xl font-bold">Bot</p><p className="text-xs text-white/80">Rival de prueba</p></div>
  </div>
  <div className="grid grid-cols-3 divide-x divide-white/15 rounded-xl bg-white/10 p-3 text-center text-sm"><div><b className="block text-xl">3</b>Rondas</div><div><b className="block text-xl">14 s</b>Por ronda</div><div><b className="block text-xl">0 RP</b>Reales</div></div>
  <button type="button" onClick={avanzar} className="min-h-12 rounded-2xl bg-[#e2d7ff] px-4 font-bold text-[#332060]">Entrar a la batalla →</button>
 </div>;
 if(fase===2)return <div className="grid justify-items-center gap-3 rounded-3xl bg-[#eee8ff] p-6 text-center text-[#332060]"><Aguila tamano={120} animo="celebra" decorativa/><h3 className="font-display text-3xl font-bold">¡Duelo completado!</h3><p>Ya viste cómo funcionan el reloj, los puntos y el marcador. Tus RP reales siguen intactos.</p></div>;
 return <Batalla terminar={avanzar} reducir={reducir}/>;
}
function Batalla({terminar,reducir}:{terminar:()=>void;reducir:boolean}){
 const [ajustes]=useAjustesClaret();
 const [indice,setIndice]=useState(0);
 const [segundos,setSegundos]=useState(14);
 const [rondas,setRondas]=useState<{elegida:number;yo:number;bot:number}[]>([]);
 const [final,setFinal]=useState(false);
 const ronda=rondas[indice],q=preguntas[indice];
 const yo=rondas.reduce((s,r)=>s+r.yo,0),bot=rondas.reduce((s,r)=>s+r.bot,0);
 useEffect(()=>{
  if(ronda||final)return;
  const inicio=Date.now();
  const t=window.setInterval(()=>setSegundos(Math.max(0,14-Math.floor((Date.now()-inicio)/1000))),150);
  return()=>window.clearInterval(t);
 },[indice,ronda,final]);
 useEffect(()=>{
  if(segundos===0&&!ronda&&!final)setRondas(prev=>prev[indice]?prev:[...prev,{elegida:-1,yo:0,bot:[14,18,0][indice]}]);
 },[segundos,ronda,final,indice]);
 function elegir(i:number){if(ronda)return;if(ajustes.sonido)(i===q.correcta?reproducirAcierto:reproducirError)();setRondas(prev=>prev[indice]?prev:[...prev,{elegida:i,yo:i===q.correcta?10+segundos:0,bot:[14,18,0][indice]}]);}
 function siguiente(){if(ajustes.sonido)reproducirNavegar();if(indice===preguntas.length-1)setFinal(true);else{setSegundos(14);setIndice(i=>i+1);}}
 if(final)return <motion.div initial={reducir?false:{scale:.92,opacity:0}} animate={{scale:1,opacity:1}} className="grid gap-4 rounded-3xl bg-[#181b36] p-5 text-center text-white">
  <Aguila tamano={112} personaje={yo>=bot?"basica-azul":"basica-morada"} animo="celebra" className="mx-auto" decorativa/>
  <h3 className="font-display text-3xl font-bold">{yo>bot?"¡Victoria!":yo===bot?"¡Empate!":"Ganó el bot"}</h3>
  <div className="grid grid-cols-2 gap-3"><div className="rounded-2xl bg-[#384d87] p-4"><span>Tú</span><b className="block text-4xl">{yo}</b></div><div className="rounded-2xl bg-[#653e83] p-4"><span>Bot</span><b className="block text-4xl">{bot}</b></div></div>
  <p className="rounded-xl bg-white/10 p-3 text-sm">{rondas.filter(r=>r.yo>0).length}/3 aciertos · Sin cambio de RP real</p>
  <button type="button" className="min-h-12 rounded-2xl bg-[#e2d7ff] font-bold text-[#332060]" onClick={terminar}>Volver a la arena</button>
 </motion.div>;
 return <div className="grid gap-4">
  <div className="rounded-3xl bg-[#181b36] p-3 text-white sm:p-5">
   <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center" data-marcador-guia aria-label="Marcador del duelo">
    <div><Aguila tamano={64} personaje="basica-azul" animo={ronda&&ronda.yo>0?"celebra":"atenta"} className="mx-auto" decorativa/><p className="text-xs font-bold text-[#b9d6ff]">TÚ</p><motion.b key={yo} initial={reducir?false:{scale:1.4}} animate={{scale:1}} className="block text-3xl tabular-nums">{yo}</motion.b></div>
    <div className="grid size-16 place-items-center rounded-full p-1" style={{background:"conic-gradient("+(segundos<=4?"#ff858b":"#c4b5fd")+" "+(segundos/14*360)+"deg,#ffffff25 0deg)"}}><div className="grid size-full place-items-center rounded-full bg-[#181b36]"><span role="timer" aria-label={segundos+" segundos"} className="text-2xl font-bold tabular-nums">{ronda?"✓":segundos}</span></div></div>
    <div><Aguila tamano={64} personaje="basica-morada" animo={ronda&&ronda.bot>0?"celebra":"atenta"} className="mx-auto" decorativa/><p className="text-xs font-bold text-[#e0b9ff]">BOT</p><motion.b key={bot} initial={reducir?false:{scale:1.4}} animate={{scale:1}} className="block text-3xl tabular-nums">{bot}</motion.b></div>
   </div>
   <div className="mt-3 flex gap-2">{preguntas.map((_,i)=><span key={i} className={"h-1.5 flex-1 rounded-full "+(rondas[i]?(rondas[i].yo>0?"bg-emerald-400":"bg-rose-400"):i===indice?"bg-white":"bg-white/20")}/>)}</div>
   <p className="mt-2 text-center text-xs text-white/70">Ronda {indice+1} de 3 {ronda?"· Respuestas reveladas":segundos<=9?"· El bot ya respondió":""}</p>
  </div>
  <motion.div key={indice} initial={reducir?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} className="grid gap-3">
   <h3 className="font-display text-2xl font-bold leading-tight">{q.texto}</h3>
   <div data-opciones-guia data-resuelta={!!ronda} className="grid grid-cols-1 gap-2 sm:grid-cols-2">{q.opciones.map((op,i)=><Opcion key={op} texto={op} i={i} reducir={reducir} disabled={!!ronda} seleccionar={()=>elegir(i)} estado={ronda?(i===q.correcta?"correcta":i===ronda.elegida?"fallida":"normal"):"normal"}/>)}</div>
   {ronda&&<div role="status" className="grid gap-3 rounded-2xl bg-papel p-3"><div className="flex flex-wrap gap-2 text-sm font-bold"><span className="rounded-lg bg-menta-claro px-2 py-1">{ronda.elegida===-1?"Tiempo agotado":ronda.yo?"¡Correcto! +"+ronda.yo:"Sin puntos"}</span><span className="rounded-lg bg-uva-claro px-2 py-1">Bot +{ronda.bot}</span></div><p className="text-sm">{q.explicacion}</p><button type="button" onClick={siguiente} className={boton}>{indice===2?"Ver resultado":"Siguiente ronda"} →</button></div>}
  </motion.div>
 </div>;
}

export function DemoTarea({fase,avanzar,reducir}:DemoProps){
 if(fase===0||fase===2){const lista=fase===0;return <div className="grid gap-4">
  <div data-resumen-tareas className={"rounded-3xl p-5 "+(lista?"bg-coral-claro":"bg-menta-claro")}><div className="flex items-center justify-between gap-2"><div><p className="text-sm font-bold text-tinta-suave">Mis tareas</p><h3 className="font-display text-2xl font-bold">{lista?"Tienes una por entregar":"¡Estás al día!"}</h3></div><Aguila tamano={80} animo={lista?"atenta":"celebra"} decorativa/></div><div data-estados-tareas className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">{[[lista?1:0,"Por entregar"],[lista?0:1,"Cumplidas"],[0,"Vencidas"]].map(([n,t])=><div key={t} className="rounded-2xl bg-tarjeta p-2"><b className="block text-2xl">{n}</b>{t}</div>)}</div></div>
  <div data-ticket-guia className="grid grid-cols-[4.5rem_minmax(0,1fr)] overflow-hidden rounded-2xl border border-linea bg-tarjeta"><div className={"grid content-center justify-items-center border-r border-dashed border-linea p-2 "+(lista?"bg-sol-claro":"bg-menta-claro")}><Icono nombre={lista?"calendario":"check"} tamano={24}/><b className="mt-1 text-xs">{lista?"VIERNES":"CUMPLIDA"}</b></div><div className="grid gap-2 p-4"><h3 className="text-lg font-bold">Saludos y presentaciones</h3><p className="text-sm text-tinta-suave">Docente de ejemplo · Inglés A1</p><div className="flex flex-wrap gap-1 text-xs font-bold"><span className="rounded-lg bg-cobalto-claro p-1.5">Vocabulario · 3</span><span className="rounded-lg bg-papel p-1.5">{lista?"Por entregar":"Meta cumplida"}</span></div><Progreso n={lista?0:3} reducir={reducir}/><p className="text-xs text-tinta-suave">{lista?0:3} de 3 aciertos</p>{lista&&<button type="button" className={boton} onClick={avanzar}>Resolver tarea →</button>}</div></div>
  {!lista&&<p role="status" className="rounded-2xl bg-menta-claro p-3 text-center font-bold">Entrega de prueba registrada · 3/3 aciertos</p>}
 </div>;}
 return <ActividadTarea terminar={avanzar} reducir={reducir}/>;
}
function ActividadTarea({terminar,reducir}:{terminar:()=>void;reducir:boolean}){
 const [ajustes]=useAjustesClaret();
 const [inicio,setInicio]=useState(false),[indice,setIndice]=useState(0),[elegida,setElegida]=useState<number|null>(null),[comprobada,setComprobada]=useState(false);
 const q=preguntasTarea[indice],bien=elegida===q?.correcta&&comprobada;
 if(!inicio)return <div className="grid gap-4"><div className="rounded-3xl bg-coral-claro p-5"><p className="text-sm font-bold text-tinta-suave">Tarea asignada · Inglés A1</p><h3 className="mt-1 font-display text-3xl font-bold">Saludos y presentaciones</h3><p className="mt-2 flex items-center gap-2 text-sm"><Icono nombre="calendario"/> Entrega: viernes · fecha de ejemplo</p></div><div className="rounded-2xl border border-linea p-4"><h4 className="font-bold">Indicaciones del docente</h4><p className="mt-1 text-sm text-tinta-suave">Responde las tres preguntas de vocabulario sobre saludos y presentaciones. Puedes corregir tus respuestas.</p></div><div className="grid grid-cols-2 gap-2"><div className="rounded-2xl bg-papel p-3"><b className="block text-2xl">3</b>Ejercicios</div><div className="rounded-2xl bg-papel p-3"><b className="block text-2xl">3/3</b>Meta de aciertos</div></div><button type="button" className={boton} onClick={()=>setInicio(true)}>Empezar tarea →</button></div>;
 if(indice===3)return <div className="grid justify-items-center gap-4 text-center"><Aguila tamano={112} animo="celebra" decorativa/><h3 className="font-display text-3xl font-bold">¡Lista para entregar!</h3><div className="w-full rounded-2xl bg-menta-claro p-5"><p className="text-sm font-bold">Meta alcanzada</p><b className="text-4xl">3/3</b><Progreso n={3} reducir={reducir}/></div><p className="text-sm text-tinta-suave">En una tarea real el docente podrá consultar los aciertos. Aquí solo simulamos la entrega.</p><button type="button" className={boton} onClick={terminar}>Confirmar entrega de prueba</button></div>;
 return <div className="grid gap-4"><div className="flex items-center justify-between gap-2 text-sm font-bold"><span>Saludos y presentaciones</span><span>{indice+1}/3</span></div><Progreso n={indice+(bien?1:0)} reducir={reducir}/><p className="text-sm text-tinta-suave">Vocabulario · Elige una respuesta</p><h3 className="font-display text-2xl font-bold">{q.texto}</h3><div data-opciones-guia data-resuelta={bien} className="grid gap-2 sm:grid-cols-2">{q.opciones.map((op,i)=><Opcion key={op} texto={op} i={i} reducir={reducir} disabled={bien} seleccionar={()=>{setElegida(i);setComprobada(false);}} estado={elegida===i?(comprobada?(bien?"correcta":"fallida"):"elegida"):"normal"}/>)}</div>{comprobada&&<p role="status" className={"rounded-xl p-3 text-sm font-bold "+(bien?"bg-menta-claro":"bg-coral-claro")}>{bien?"¡Correcto! "+q.explicacion:"Casi. Elige otra respuesta para alcanzar tu meta."}</p>}<button type="button" className={boton} disabled={elegida===null||comprobada&&!bien} onClick={()=>{if(bien){setIndice(i=>i+1);setElegida(null);setComprobada(false);if(ajustes.sonido)reproducirNavegar();}else{setComprobada(true);if(ajustes.sonido)(elegida===q.correcta?reproducirAcierto:reproducirError)();}}}>{bien?indice===2?"Revisar entrega":"Siguiente ejercicio →":"Comprobar respuesta"}</button></div>;
}

export function DemoLogros({fase,avanzar,reducir}:DemoProps){
 const [seleccion,setSeleccion]=useState("primer-paso");
 const medallas=[
  {id:"primer-paso",nombre:"Primer paso",icono:"check",hecho:true,progreso:"1/1",detalle:"Completa tu primera sección de práctica."},
  {id:"racha-7",nombre:"Siete días",icono:"fuego",hecho:false,progreso:"3/7",detalle:"Mantén una racha de 7 días."},
  {id:"secciones-25",nombre:"Mente curiosa",icono:"libro",hecho:false,progreso:"1/25",detalle:"Completa 25 secciones extendidas."},
  {id:"victorias-10",nombre:"Competidor",icono:"trofeo",hecho:false,progreso:"0/10",detalle:"Gana 10 duelos de Ranked."}
 ] as const;
 const elegida=medallas.find(m=>m.id===seleccion)??medallas[0];
 if(fase===0)return <div className="grid gap-4"><div className="flex gap-4 rounded-3xl bg-cobalto-claro p-4"><Aguila tamano={90} decorativa/><div><p className="font-display text-2xl font-bold">Mi perfil</p><p className="text-sm">Estudiante de ejemplo</p><p className="mt-2 font-bold">120 XP · 3 días</p></div></div><div className="rounded-2xl border border-linea p-4"><p className="font-bold">Mis logros · 1/4</p><div className="mt-3 flex flex-wrap justify-around">{medallas.map(m=><MedallaLogro key={m.id} id={m.id} icono={m.icono} completado={m.hecho} tamano={62}/>)}</div></div><button type="button" className={boton} onClick={avanzar}>Explorar logros →</button></div>;
 if(fase===2)return <motion.div initial={reducir?false:{opacity:0,scale:.88}} animate={{opacity:1,scale:1}} className="grid justify-items-center gap-3 rounded-3xl bg-sol-claro p-5 text-center"><span className="font-bold text-tinta-suave">Logro desbloqueado de ejemplo</span><MedallaLogro id="primer-paso" icono="check" completado tamano={156}/><h3 className="font-display text-3xl font-bold">Primer paso</h3><p>Tu primera sección completada. Cada medalla tiene un diseño propio y se gana con tu progreso real.</p></motion.div>;
 return <div className="grid gap-4"><div className="flex items-center justify-between"><h3 className="font-display text-2xl font-bold">Colección de logros</h3><b>1/4</b></div><div data-coleccion-guia className="grid grid-cols-2 gap-2">{medallas.map(m=><button key={m.id} type="button" aria-pressed={seleccion===m.id} className={"grid justify-items-center gap-1 rounded-2xl border-2 p-3 text-center "+(seleccion===m.id?"border-cobalto bg-cobalto-claro":"border-linea bg-tarjeta")} onClick={()=>setSeleccion(m.id)}><MedallaLogro id={m.id} icono={m.icono} completado={m.hecho} tamano={76}/><b className="text-sm">{m.nombre}</b><span className="text-xs text-tinta-suave">{m.hecho?"Desbloqueado":m.progreso}</span></button>)}</div><div className="rounded-2xl bg-papel p-4"><p className="font-bold">{elegida.nombre}</p><p className="text-sm text-tinta-suave">{elegida.detalle}</p><p className="mt-2 text-sm font-bold">{elegida.progreso} · {elegida.hecho?"Conseguido":"En progreso"}</p></div><button type="button" className={boton} onClick={avanzar}>Ver medalla conseguida →</button></div>;
}

