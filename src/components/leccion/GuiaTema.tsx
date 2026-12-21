"use client";
import {useState} from "react";
import type {SeccionExtendida} from "@/lib/contenidoExtendido";
const guias:Record<string,[string,string,string,string,string]> = {
 "Verbo to be":["Usa am con I, is con he/she/it y are con you/we/they.","I am ready. · She is here. · They are friends.","She ___ a student.","is","are"],
 "Presente simple":["Para hábitos: I/you/we/they + verbo base; he/she/it añade -s o -es.","I study every day. · She studies every day.","He ___ English.","studies","study"],
 "Tercera persona singular":["En presente simple, añade -s o -es al verbo con he, she o it.","They play. · He plays.","She ___ to school.","goes","go"],
 "Frecuencia":["Los adverbios de frecuencia suelen aparecer antes del verbo principal, pero después de be.","I usually walk. · She is always kind.","I ___ eat breakfast at home.","usually","am"],
 "Preposiciones de lugar":["In indica dentro; on, sobre una superficie; under, debajo.","The book is on the table. · The bag is under the desk.","The pencil is ___ the box (dentro).","in","on"],
 "How much":["How much pregunta por precio o cantidades incontables; how many por elementos contables.","How much is it? · How many apples?","___ water do you need?","How much","How many"],
 "Sustantivos y artículos":["A/an se usa para un sustantivo singular no específico; an antes de sonido vocálico.","A book. · An apple. · The book on my desk.","I have ___ orange.","an","a"],
 "Condiciones":["Para una posibilidad real futura: if + presente, will + verbo base.","If it rains, we will stay home.","If I study, I ___ pass.","will","would"],
 "Comparaciones":["Usa -er o more para comparar, seguido de than.","This book is longer than that one.","This chair is ___ comfortable than that one.","more","most"],
 "Experiencias pasadas":["Usa el pasado simple para acciones terminadas en un momento del pasado.","Yesterday I went home. · We watched a film.","Last night I ___ a film.","watched","watch"],
 "Saludos":["Good morning se usa al saludar por la mañana; good night al despedirse por la noche.","Good morning, teacher! · Good night, see you tomorrow.","Te despides antes de dormir:","Good night","Good morning"]
};
export function GuiaTema({seccion}:{seccion:SeccionExtendida}){
 const g=guias[seccion.tema];const [r,setR]=useState("");if(!g)return null;
 return <section className="mt-6 rounded-2xl bg-tarjeta p-5 shadow-plana">
 <h2 className="font-display text-xl font-semibold">Aprende antes de practicar</h2><p className="mt-2">{g[0]}</p><p className="mt-2 font-semibold" lang="en">{g[1]}</p><p className="mt-4">{g[2]}</p><div className="mt-2 flex flex-wrap gap-2">{[g[3],g[4]].sort().map(o=><button type="button" key={o} aria-pressed={r===o} onClick={()=>setR(o)} className="rounded-xl border border-linea bg-papel min-h-11 px-4">{o}</button>)}</div>{r&&<p role="status" className="mt-2 text-sm">{r===g[3]?"¡Correcto!":"Inténtalo de nuevo. Mira la regla de arriba."}</p>}</section>;
}
