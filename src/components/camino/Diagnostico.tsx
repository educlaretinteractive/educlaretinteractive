"use client";
import {useState} from "react";
import {Boton,EnlaceBoton} from "../Boton";
const preguntas=[
 ["She ___ my sister.","is","are","am"],
 ["I ___ breakfast every day.","eat","eats","eating"],
 ["There ___ two books on the table.","are","is","am"],
 ["Yesterday we ___ to the park.","went","go","gone"],
 ["I've lived here ___ 2020.","since","for","during"],
 ["If I had more time, I ___ travel.","would","will","can"],
 ["The report ___ by the team yesterday.","was written","is writing","has wrote"],
 ["I wish I ___ more time.","had","have","will have"],
 ["Despite ___ tired, she finished the work.","being","was","be"],
 ["Hardly ___ the meeting begun when the power went out.","had","did","has"]
];
export function Diagnostico(){
 const [abierto,setAbierto]=useState(false);const [i,setI]=useState(0);const [respuestas,setRespuestas]=useState<boolean[]>([]);const [eleccion,setEleccion]=useState("");
 const opciones=i<preguntas.length?[...preguntas[i].slice(1).slice(i%3),...preguntas[i].slice(1,1+i%3)]:[];
 const puntos=respuestas.filter(Boolean).length;
 return <details open={abierto} onToggle={e=>setAbierto(e.currentTarget.open)} className="mt-4 rounded-2xl bg-tarjeta p-4 shadow-plana">
 <summary className="cursor-pointer font-semibold">¿Ya sabes algo de inglés? Comprueba tu nivel</summary>
 <p className="mt-2 text-sm text-tinta-suave">10 preguntas de gramática. Es una orientación, no una certificación de nivel ni una nota.</p>
 {i<preguntas.length?<div className="mt-4 space-y-3"><p className="text-sm font-semibold">{i+1} de {preguntas.length}</p><p lang="en" className="font-semibold">{preguntas[i][0]}</p><div className="grid gap-2">{opciones.map(o=><button type="button" key={o} aria-pressed={eleccion===o} className={"rounded-xl border px-3 py-3 text-left "+(eleccion===o?"border-cobalto bg-papel":"border-linea")} onClick={()=>setEleccion(o)}>{o}</button>)}</div><Boton tono="tinta" disabled={!eleccion} onClick={()=>{setRespuestas(r=>[...r,eleccion===preguntas[i][1]]);setI(n=>n+1);setEleccion("");}}>Siguiente</Boton></div>:<div className="mt-4 space-y-3"><h3 className="font-semibold">{puntos} de 10</h3><p>{puntos<4?"Empieza con los fundamentos.":puntos<7?"Prueba ejercicios de nivel intermedio en Practicar.":"Prueba actividades avanzadas en Practicar."} Esto no desbloquea el camino ni acredita un nivel de inglés completo.</p><EnlaceBoton href="/practica" tono="tinta">Ir a practicar</EnlaceBoton><button type="button" className="block underline" onClick={()=>{setI(0);setRespuestas([]);setEleccion("");}}>Repetir</button></div>}
 </details>;
}
