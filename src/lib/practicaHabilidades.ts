"use client";

import { useCallback, useEffect, useState } from "react";
import {
  bancosPractica,
  esRespuestaCorrecta,
  esErrataLeccion,
  normalizarRespuesta,
  type EjercicioExtendido,
  type VocabularioPractica,
} from "./contenidoExtendido";
import { DICTADOS } from "./dictados";
import { crearPrng, mezclar } from "./leccion";
import { supabase } from "./supabase";

// ─────────────────────────────────────────────────────────────
// Habilidades y niveles
// ─────────────────────────────────────────────────────────────

export type Habilidad = "listening" | "reading" | "writing" | "speaking" | "gramatica";

export const HABILIDADES: readonly Habilidad[] = ["listening", "reading", "writing", "speaking", "gramatica"];

export const INFO_HABILIDAD: Record<Habilidad, { nombre: string; descripcion: string }> = {
  listening: {
    nombre: "Listening",
    descripcion: "Escucha palabras y frases, elige lo que oíste y escribe dictados.",
  },
  reading: {
    nombre: "Reading",
    descripcion: "Entiende frases en contexto y responde preguntas sobre textos cortos.",
  },
  writing: {
    nombre: "Writing",
    descripcion: "Traduce, completa frases y ordena palabras hasta que salgan solas.",
  },
  speaking: {
    nombre: "Speaking",
    descripcion: "Di en voz alta expresiones y frases; el micrófono te escucha.",
  },
  gramatica: {
    nombre: "Gramática y vocabulario",
    descripcion: "Estructuras del inglés y palabras clave de cada etapa del camino.",
  },
};

export function esHabilidad(valor: string): valor is Habilidad {
  return (HABILIDADES as readonly string[]).includes(valor);
}

export interface NivelPractica {
  numero: number;
  etiqueta: "A1" | "A2" | "B1" | "B2" | "C1";
  nombre: string;
  etapas: readonly number[];
}

export const NIVELES: readonly NivelPractica[] = [
  { numero: 1, etiqueta: "A1", nombre: "Primeros pasos", etapas: [1, 2] },
  { numero: 2, etiqueta: "A2", nombre: "Ya me defiendo", etapas: [3, 4] },
  { numero: 3, etiqueta: "B1", nombre: "Conversaciones reales", etapas: [5, 6] },
  { numero: 4, etiqueta: "B2", nombre: "Con soltura", etapas: [7] },
  { numero: 5, etiqueta: "C1", nombre: "Dominio", etapas: [8] },
];

export function nivelDeEtapa(etapa: number): number {
  return NIVELES.find((n) => n.etapas.includes(etapa))?.numero ?? 1;
}

// ─────────────────────────────────────────────────────────────
// Ejercicios
// ─────────────────────────────────────────────────────────────

export type ModoItem = "elegir" | "escribir" | "ordenar" | "hablar";

export interface ItemPractica {
  /** Estable: es la llave en practica_items. */
  id: string;
  habilidad: Habilidad;
  nivel: number;
  modo: ModoItem;
  /** Qué hay que hacer, en una línea. */
  consigna: string;
  /** Lo que se muestra en grande (puede faltar en los de solo audio). */
  enunciado?: string;
  /** Ayuda corta debajo del enunciado. */
  pista?: string;
  lectura?: { titulo: string; texto: string };
  /** Texto que se lee en voz alta. */
  audio?: string;
  opciones?: string[];
  fichas?: string[];
  respuesta: string;
  explicacion: string;
  /** Orden dentro de la ronda: de lo más sencillo a lo más exigente. */
  dificultad: number;
}

/** FNV-1a: semilla estable a partir del id del ejercicio. */
function semillaDe(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i += 1) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function conOpciones(id: string, correcta: string, candidatas: readonly string[], cantidad = 3): string[] {
  const prng = crearPrng(semillaDe(id));
  const vistas = new Set([normalizarRespuesta(correcta)]);
  const elegidas: string[] = [];
  for (const c of mezclar(candidatas, prng)) {
    const clave = normalizarRespuesta(c);
    if (vistas.has(clave)) continue;
    vistas.add(clave);
    elegidas.push(c);
    if (elegidas.length === cantidad) break;
  }
  return mezclar([correcta, ...elegidas], prng);
}

const sinRaya = (texto: string) => !texto.includes("—");
const contarPalabras = (texto: string) => texto.trim().split(/\s+/).length;

interface Entrada extends VocabularioPractica {
  ref: string;
}

function huecoEn(ejemplo: string, expresion: string): { frase: string; respuesta: string } | null {
  const inicio = ejemplo.toLowerCase().indexOf(expresion.toLowerCase());
  if (inicio < 0 || normalizarRespuesta(ejemplo) === normalizarRespuesta(expresion)) return null;
  const respuesta = ejemplo.slice(inicio, inicio + expresion.length);
  return { frase: `${ejemplo.slice(0, inicio)}_____${ejemplo.slice(inicio + expresion.length)}`, respuesta };
}

function fichasDe(id: string, frase: string): string[] {
  const palabras = frase.split(/\s+/);
  let mezcla = mezclar(palabras, crearPrng(semillaDe(id)));
  if (mezcla.join(" ") === palabras.join(" ")) mezcla = [...mezcla.slice(1), mezcla[0]];
  return mezcla;
}

// Lecturas originales: dos por nivel, tres preguntas cada una.
interface Lectura {
  nivel: number;
  titulo: string;
  texto: string;
  preguntas: { pregunta: string; correcta: string; otras: string[]; explicacion: string }[];
}

const LECTURAS: readonly Lectura[] = [
  {
    nivel: 1,
    titulo: "My classroom",
    texto:
      "My name is Valentina. I am twelve years old and I live in Bogotá. I study at Colegio Claret. My favorite subject is English. My best friend is Tomás. He likes football and pizza.",
    preguntas: [
      { pregunta: "¿Cuántos años tiene Valentina?", correcta: "Doce", otras: ["Diez", "Once", "Trece"], explicacion: "El texto dice «I am twelve years old»: twelve es doce." },
      { pregunta: "¿Cuál es su materia favorita?", correcta: "Inglés", otras: ["Matemáticas", "Ciencias", "Música"], explicacion: "«My favorite subject is English.»" },
      { pregunta: "¿Qué le gusta a Tomás?", correcta: "El fútbol y la pizza", otras: ["El baloncesto y el helado", "Leer y dibujar"], explicacion: "«He likes football and pizza.»" },
    ],
  },
  {
    nivel: 1,
    titulo: "A busy morning",
    texto:
      "Every day I wake up at six o'clock. I take a shower and I eat breakfast with my family. I usually have eggs, bread and hot chocolate. Then I go to school by bus. Classes start at seven.",
    preguntas: [
      { pregunta: "¿A qué hora se despierta?", correcta: "A las seis", otras: ["A las cinco", "A las siete"], explicacion: "«I wake up at six o'clock.»" },
      { pregunta: "¿Qué toma en el desayuno?", correcta: "Chocolate caliente", otras: ["Café", "Jugo de naranja"], explicacion: "«I usually have eggs, bread and hot chocolate.»" },
      { pregunta: "¿Cómo va al colegio?", correcta: "En bus", otras: ["Caminando", "En bicicleta"], explicacion: "«I go to school by bus.»" },
    ],
  },
  {
    nivel: 2,
    titulo: "Last weekend",
    texto:
      "Last Saturday my family and I visited my grandmother in Villa de Leyva. We left home early because the trip takes three hours. In the afternoon we walked around the main square and bought some sweets. On Sunday it rained, so we stayed inside and played cards.",
    preguntas: [
      { pregunta: "¿A quién visitaron?", correcta: "A su abuela", otras: ["A su tío", "A unos amigos"], explicacion: "«We visited my grandmother.»" },
      { pregunta: "¿Por qué salieron temprano?", correcta: "Porque el viaje dura tres horas", otras: ["Porque estaba lloviendo", "Porque la plaza cerraba temprano"], explicacion: "«We left home early because the trip takes three hours.»" },
      { pregunta: "¿Qué hicieron el domingo?", correcta: "Jugaron cartas en casa", otras: ["Caminaron por la plaza", "Compraron dulces"], explicacion: "«On Sunday it rained, so we stayed inside and played cards.»" },
    ],
  },
  {
    nivel: 2,
    titulo: "The science fair",
    texto:
      "Next Friday our class is going to organize a science fair. Each group has to present a project. My group is going to build a small solar oven. We need cardboard, aluminum foil and black paper. If it's sunny, we will cook a sandwich in it!",
    preguntas: [
      { pregunta: "¿Qué va a organizar la clase?", correcta: "Una feria de ciencias", otras: ["Un partido de fútbol", "Una obra de teatro"], explicacion: "«Our class is going to organize a science fair.»" },
      { pregunta: "¿Qué va a construir el grupo?", correcta: "Un horno solar", otras: ["Un volcán", "Un robot"], explicacion: "«My group is going to build a small solar oven.»" },
      { pregunta: "¿Qué pasará si hace sol?", correcta: "Cocinarán un sándwich", otras: ["Cancelarán la feria", "Pintarán el cartón"], explicacion: "«If it's sunny, we will cook a sandwich in it.»" },
    ],
  },
  {
    nivel: 3,
    titulo: "A new app",
    texto:
      "Since last month, students at our school have been using a new app to practice English. At first, many of us thought it would be boring, but the daily challenges are actually fun. The app gives you points for every correct answer, and the teacher can see who has been practicing. Some students complain that the notifications are too frequent, though.",
    preguntas: [
      { pregunta: "What did many students think at first?", correcta: "That it would be boring", otras: ["That it would be too easy", "That it would be expensive"], explicacion: "«At first, many of us thought it would be boring.»" },
      { pregunta: "What can the teacher see?", correcta: "Who has been practicing", otras: ["The students' private messages", "The students' math grades"], explicacion: "«The teacher can see who has been practicing.»" },
      { pregunta: "What do some students complain about?", correcta: "The notifications are too frequent", otras: ["The app is too expensive", "There are no daily challenges"], explicacion: "«Some students complain that the notifications are too frequent.»" },
    ],
  },
  {
    nivel: 3,
    titulo: "Volunteering",
    texto:
      "Last year, my cousin decided to volunteer at an animal shelter near Medellín. She had never worked with animals before, so she was a bit nervous. However, the staff trained her and she soon learned how to feed the dogs and clean their spaces. Now she says it was one of the best decisions she has ever made, and she is planning to study veterinary medicine.",
    preguntas: [
      { pregunta: "How did she feel at the beginning?", correcta: "Nervous", otras: ["Bored", "Angry"], explicacion: "«She had never worked with animals before, so she was a bit nervous.»" },
      { pregunta: "Who trained her?", correcta: "The staff", otras: ["Her parents", "Her classmates"], explicacion: "«The staff trained her.»" },
      { pregunta: "What is she planning to do?", correcta: "Study veterinary medicine", otras: ["Open her own shelter", "Move to another country"], explicacion: "«She is planning to study veterinary medicine.»" },
    ],
  },
  {
    nivel: 4,
    titulo: "Screens and sleep",
    texto:
      "Researchers have found that using phones late at night can make it harder to fall asleep. The blue light from screens tricks the brain into thinking it is still daytime, which delays the release of melatonin. Experts recommend switching off devices at least an hour before bed. Had students followed this advice during exam week, many of them would probably have felt less tired.",
    preguntas: [
      { pregunta: "Why does blue light affect sleep?", correcta: "It makes the brain think it is still daytime", otras: ["It makes your eyes hurt", "It makes you hungry at night"], explicacion: "«The blue light tricks the brain into thinking it is still daytime.»" },
      { pregunta: "What do experts recommend?", correcta: "Switching off devices an hour before bed", otras: ["Using phones only in the morning", "Sleeping with the lights on"], explicacion: "«Experts recommend switching off devices at least an hour before bed.»" },
      { pregunta: "What does the last sentence suggest?", correcta: "Many students did not follow the advice", otras: ["Every student slept well that week", "The exams were cancelled"], explicacion: "«Had students followed this advice…» habla de algo que no ocurrió (tercer condicional)." },
    ],
  },
  {
    nivel: 4,
    titulo: "Urban gardens",
    texto:
      "In several Colombian cities, neighbors are turning empty lots into community gardens. Not only do these gardens provide fresh vegetables, but they also bring people together. Participants say that sharing the work has helped them get to know neighbors they had ignored for years. Nevertheless, keeping a garden going requires commitment, especially during the dry season.",
    preguntas: [
      { pregunta: "Besides vegetables, what do the gardens provide?", correcta: "A way to bring people together", otras: ["Jobs for teenagers", "Money for the city"], explicacion: "«Not only do these gardens provide fresh vegetables, but they also bring people together.»" },
      { pregunta: "What has sharing the work helped people do?", correcta: "Get to know their neighbors", otras: ["Sell more products", "Avoid the dry season"], explicacion: "«Sharing the work has helped them get to know neighbors.»" },
      { pregunta: "Which challenge does the text mention?", correcta: "Keeping the garden going in the dry season", otras: ["Finding good seeds", "Getting permission from the mayor"], explicacion: "«Keeping a garden going requires commitment, especially during the dry season.»" },
    ],
  },
  {
    nivel: 5,
    titulo: "Learning languages",
    texto:
      "It is often assumed that children pick up languages effortlessly, whereas adults are doomed to struggle. While there is some truth to this, the picture is more nuanced. Adults tend to grasp grammar rules faster because they can reason abstractly; what they often lack is the time and the willingness to make mistakes in public. Arguably, it is the fear of sounding foolish, rather than age itself, that holds many learners back.",
    preguntas: [
      { pregunta: "What advantage do adults have, according to the text?", correcta: "They grasp grammar rules faster", otras: ["They have better pronunciation", "They have more free time"], explicacion: "«Adults tend to grasp grammar rules faster because they can reason abstractly.»" },
      { pregunta: "What do adults often lack?", correcta: "Time and willingness to make mistakes in public", otras: ["Access to good teachers", "The ability to reason abstractly"], explicacion: "«What they often lack is the time and the willingness to make mistakes in public.»" },
      { pregunta: "What holds many learners back, in the author's view?", correcta: "The fear of sounding foolish", otras: ["Their age", "The difficulty of grammar"], explicacion: "«It is the fear of sounding foolish, rather than age itself…»" },
    ],
  },
  {
    nivel: 5,
    titulo: "Every drop counts",
    texto:
      "When water rationing was announced in the city, many residents were caught off guard. For years, people had taken a reliable supply for granted, and few had considered how dependent they were on a handful of reservoirs. The crisis prompted a noticeable shift in habits: shorter showers, reused water for cleaning, and a renewed interest in collecting rainwater. Whether these changes will outlast the emergency remains to be seen.",
    preguntas: [
      { pregunta: "Why were residents caught off guard?", correcta: "They had taken the water supply for granted", otras: ["The rationing lasted only one day", "Nobody announced the rationing"], explicacion: "«People had taken a reliable supply for granted.»" },
      { pregunta: "Which change in habits is mentioned?", correcta: "Reusing water for cleaning", otras: ["Buying only bottled water", "Moving to another city"], explicacion: "«…reused water for cleaning…»" },
      { pregunta: "What does the last sentence mean?", correcta: "It is not yet clear if the changes will last", otras: ["The changes have already disappeared", "Everyone will keep the new habits"], explicacion: "«Remains to be seen» significa que todavía no se sabe." },
    ],
  },
];

function entradasDelNivel(nivel: number): Entrada[] {
  const etapas = NIVELES[nivel - 1]?.etapas ?? [];
  return bancosPractica()
    .filter((b) => etapas.includes(b.etapa))
    .flatMap((b) => b.vocabulario.map((v, i) => ({ ...v, ref: `e${b.etapa}v${i}` })));
}

function construirNivel(habilidad: Habilidad, nivel: number): ItemPractica[] {
  const entradas = entradasDelNivel(nivel);
  const espanoles = entradas.map((e) => e.espanol);
  const ingleses = entradas.map((e) => e.ingles);
  const items: ItemPractica[] = [];
  const base = { habilidad, nivel };

  switch (habilidad) {
    case "listening": {
      for (const e of entradas) {
        const id = `l:sig:${e.ref}`;
        items.push({
          ...base, id, modo: "elegir", dificultad: 1,
          consigna: "Escucha y elige lo que significa",
          audio: e.ingles,
          opciones: conOpciones(id, e.espanol, espanoles),
          respuesta: e.espanol,
          explicacion: `«${e.ingles}» significa «${e.espanol}».`,
        });
        if (sinRaya(e.ejemplo)) {
          const idFrase = `l:fra:${e.ref}`;
          items.push({
            ...base, id: idFrase, modo: "elegir", dificultad: 2,
            consigna: "Escucha la frase. ¿Qué expresión oíste?",
            audio: e.ejemplo,
            opciones: conOpciones(idFrase, e.ingles, ingleses),
            respuesta: e.ingles,
            explicacion: `La frase era «${e.ejemplo}».`,
          });
          if (contarPalabras(e.ejemplo) <= 12) {
            items.push({
              ...base, id: `l:dic:${e.ref}`, modo: "escribir", dificultad: 3,
              consigna: "Dictado: escucha y escribe la frase en inglés",
              audio: e.ejemplo,
              pista: `Usa «${e.ingles}».`,
              respuesta: e.ejemplo,
              explicacion: `Se escribe: «${e.ejemplo}».`,
            });
          }
        }
      }
      DICTADOS.forEach((d, i) => {
        const nivelDictado = i < Math.ceil(DICTADOS.length / 2) ? 1 : 2;
        if (nivelDictado !== nivel) return;
        const id = `l:dct:${i}`;
        const correcta = d.opciones[d.correcta];
        items.push({
          ...base, id, modo: "elegir", dificultad: 2,
          consigna: "Escucha y elige la traducción",
          audio: d.frase,
          opciones: mezclar(d.opciones, crearPrng(semillaDe(id))),
          respuesta: correcta,
          explicacion: `«${d.frase}» quiere decir «${correcta}».`,
        });
      });
      break;
    }

    case "reading": {
      for (const e of entradas) {
        if (!sinRaya(e.ejemplo) || normalizarRespuesta(e.ejemplo) === normalizarRespuesta(e.ingles)) continue;
        const id = `r:ctx:${e.ref}`;
        items.push({
          ...base, id, modo: "elegir", dificultad: 1,
          consigna: `Lee la frase. ¿Qué significa «${e.ingles}» aquí?`,
          enunciado: e.ejemplo,
          opciones: conOpciones(id, e.espanol, espanoles),
          respuesta: e.espanol,
          explicacion: `En esta frase, «${e.ingles}» significa «${e.espanol}».`,
        });
      }
      LECTURAS.forEach((l, p) => {
        if (l.nivel !== nivel) return;
        l.preguntas.forEach((q, n) => {
          const id = `r:pas:${p}-${n}`;
          items.push({
            ...base, id, modo: "elegir", dificultad: 3,
            consigna: "Lee el texto y responde",
            lectura: { titulo: l.titulo, texto: l.texto },
            enunciado: q.pregunta,
            opciones: mezclar([q.correcta, ...q.otras], crearPrng(semillaDe(id))),
            respuesta: q.correcta,
            explicacion: q.explicacion,
          });
        });
      });
      break;
    }

    case "writing": {
      for (const e of entradas) {
        items.push({
          ...base, id: `w:tra:${e.ref}`, modo: "escribir", dificultad: 2,
          consigna: "Escribe en inglés",
          enunciado: e.espanol,
          respuesta: e.ingles,
          explicacion: `Se dice «${e.ingles}». Por ejemplo: ${e.ejemplo}`,
        });
        const hueco = sinRaya(e.ejemplo) ? huecoEn(e.ejemplo, e.ingles) : null;
        if (hueco) {
          items.push({
            ...base, id: `w:hue:${e.ref}`, modo: "escribir", dificultad: 1,
            consigna: "Completa la frase en inglés",
            enunciado: hueco.frase,
            pista: `Significa «${e.espanol}».`,
            respuesta: hueco.respuesta,
            explicacion: `La frase completa es «${e.ejemplo}».`,
          });
        }
        const palabras = contarPalabras(e.ejemplo);
        if (sinRaya(e.ejemplo) && palabras >= 3 && palabras <= 10) {
          const id = `w:ord:${e.ref}`;
          items.push({
            ...base, id, modo: "ordenar", dificultad: 3,
            consigna: "Ordena las palabras para armar la frase",
            pista: `Usa «${e.ingles}» (${e.espanol}).`,
            fichas: fichasDe(id, e.ejemplo),
            respuesta: e.ejemplo,
            explicacion: `El orden es «${e.ejemplo}».`,
          });
        }
      }
      break;
    }

    case "speaking": {
      for (const e of entradas) {
        items.push({
          ...base, id: `s:exp:${e.ref}`, modo: "hablar", dificultad: 1,
          consigna: "Di en voz alta",
          enunciado: e.ingles,
          pista: e.espanol,
          audio: e.ingles,
          respuesta: e.ingles,
          explicacion: `Se pronuncia así: «${e.ingles}». Escúchala y repítela despacio.`,
        });
        if (sinRaya(e.ejemplo) && contarPalabras(e.ejemplo) <= 12) {
          items.push({
            ...base, id: `s:fra:${e.ref}`, modo: "hablar", dificultad: 2,
            consigna: "Lee la frase en voz alta",
            enunciado: e.ejemplo,
            audio: e.ejemplo,
            respuesta: e.ejemplo,
            explicacion: `La frase es «${e.ejemplo}». Escúchala y vuelve a intentarlo.`,
          });
        }
        items.push({
          ...base, id: `s:tra:${e.ref}`, modo: "hablar", dificultad: 3,
          consigna: "¿Cómo se dice en inglés? Dilo en voz alta",
          enunciado: e.espanol,
          audio: e.ingles,
          respuesta: e.ingles,
          explicacion: `Se dice «${e.ingles}».`,
        });
      }
      break;
    }

    case "gramatica": {
      const etapas = NIVELES[nivel - 1]?.etapas ?? [];
      for (const b of bancosPractica().filter((x) => etapas.includes(x.etapa))) {
        b.patrones.forEach((p, i) => {
          const id = `g:pat:e${b.etapa}p${i}`;
          items.push({
            ...base, id, modo: "elegir", dificultad: 2,
            consigna: "Elige la opción correcta",
            enunciado: p.enunciado,
            opciones: mezclar([...p.opciones], crearPrng(semillaDe(id))),
            respuesta: p.respuestaCorrecta,
            explicacion: p.explicacion,
          });
        });
      }
      for (const e of entradas) {
        const idVoc = `g:voc:${e.ref}`;
        items.push({
          ...base, id: idVoc, modo: "elegir", dificultad: 1,
          consigna: "¿Qué significa?",
          enunciado: e.ingles,
          opciones: conOpciones(idVoc, e.espanol, espanoles),
          respuesta: e.espanol,
          explicacion: `«${e.ingles}» significa «${e.espanol}». Ejemplo: ${e.ejemplo}`,
        });
        const idInv = `g:inv:${e.ref}`;
        items.push({
          ...base, id: idInv, modo: "elegir", dificultad: 2,
          consigna: "¿Cómo se dice en inglés?",
          enunciado: e.espanol,
          opciones: conOpciones(idInv, e.ingles, ingleses),
          respuesta: e.ingles,
          explicacion: `Se dice «${e.ingles}». Ejemplo: ${e.ejemplo}`,
        });
      }
      break;
    }
  }
  return items;
}

const MEMORIA = new Map<string, ItemPractica[]>();
const POR_ID = new Map<string, ItemPractica>();

export function itemsDelNivel(habilidad: Habilidad, nivel: number): ItemPractica[] {
  const clave = `${habilidad}:${nivel}`;
  const guardados = MEMORIA.get(clave);
  if (guardados) return guardados;
  const items = construirNivel(habilidad, nivel);
  MEMORIA.set(clave, items);
  for (const item of items) POR_ID.set(item.id, item);
  return items;
}

/** Selección revisable por el docente, sin asignar tareas automáticamente. */
export function sugerirRefuerzo(tema:string):ItemPractica[] {
  const objetivo=normalizarRespuesta(tema);
  const resultado:ItemPractica[]=[];
  for(const nivel of NIVELES){
    const refs=new Set(entradasDelNivel(nivel.numero).filter(x=>normalizarRespuesta(x.tema)===objetivo).map(x=>x.ref));
    if(!refs.size)continue;
    for(const habilidad of HABILIDADES){
      const items=itemsDelNivel(habilidad,nivel.numero).filter(x=>refs.has(x.id.split(":").at(-1)??""));
      const distintos=new Map<string,ItemPractica>();
      for(const item of items){const ref=item.id.split(":").at(-1)!;if(!distintos.has(ref))distintos.set(ref,item);}
      resultado.push(...Array.from(distintos.values()).slice(0,2));
    }
  }
  return resultado.slice(0,20);
}
export function totalDelBanco(habilidad: Habilidad): number {
  return NIVELES.reduce((suma, n) => suma + itemsDelNivel(habilidad, n.numero).length, 0);
}

export function itemPorId(habilidad: Habilidad, id: string): ItemPractica | undefined {
  if (!POR_ID.has(id)) NIVELES.forEach((n) => itemsDelNivel(habilidad, n.numero));
  return POR_ID.get(id);
}

export const PREGUNTAS_POR_RONDA = 10;

/**
 * Arma una ronda: primero lo que el estudiante falló en este nivel (máximo 3),
 * luego ejercicios al azar, todo ordenado de lo más sencillo a lo más exigente.
 */
export function armarRonda(
  habilidad: Habilidad,
  nivel: number,
  semilla: number,
  pendientes: readonly string[] = []
): ItemPractica[] {
  const pool = itemsDelNivel(habilidad, nivel);
  const prng = crearPrng(semilla);
  const fallados = pool.filter((i) => pendientes.includes(i.id)).slice(0, 3);
  const elegidos = new Set(fallados.map((i) => i.id));
  const ronda = [...fallados];

  if (habilidad === "reading") {
    // Una lectura completa (tres preguntas) cierra la ronda.
    const lecturas = [...new Set(pool.filter((i) => i.lectura).map((i) => i.lectura?.titulo))];
    const titulo = mezclar(lecturas, prng)[0];
    for (const i of pool) {
      if (i.lectura?.titulo === titulo && !elegidos.has(i.id)) {
        ronda.push(i);
        elegidos.add(i.id);
      }
    }
  }

  for (const i of mezclar(pool, prng)) {
    if (ronda.length >= PREGUNTAS_POR_RONDA) break;
    if (elegidos.has(i.id) || (habilidad === "reading" && i.lectura)) continue;
    ronda.push(i);
    elegidos.add(i.id);
  }
  return ronda.slice(0, PREGUNTAS_POR_RONDA).sort((a, b) => a.dificultad - b.dificultad);
}

/** Ronda de repaso con los ejercicios fallados (el pedido primero). */
export function armarRepaso(pendientes: readonly PendientePractica[], primero?: string | null): ItemPractica[] {
  const items = pendientes
    .map((p) => itemPorId(p.habilidad, p.item))
    .filter((i): i is ItemPractica => Boolean(i));
  const orden = primero ? [...items.filter((i) => i.id === primero), ...items.filter((i) => i.id !== primero)] : items;
  return orden.slice(0, PREGUNTAS_POR_RONDA);
}

// ─────────────────────────────────────────────────────────────
// Corrección
// ─────────────────────────────────────────────────────────────

export interface Correccion {
  correcta: boolean;
  /** Correcta con un detalle de ortografía o pronunciación. */
  casi: boolean;
}

function comoEjercicio(item: ItemPractica, tipo: EjercicioExtendido["tipo"]): EjercicioExtendido {
  return {
    id: item.id,
    tipo,
    formato: item.id.startsWith("w:tra:") ? "traduccion" : item.id.startsWith("s:tra:") ? "traduccion_oral" : item.id.startsWith("l:dic:") || item.habilidad==="listening"&&item.modo==="escribir" ? "dictado" : item.id.startsWith("w:hue:") ? "completar_traduccion" : tipo==="hablar" ? "pronunciar" : undefined,
    enunciado: item.enunciado ?? item.consigna,
    respuestaCorrecta: item.respuesta,
    explicacion: item.explicacion,
    saltable: false,
  };
}

export function corregir(item: ItemPractica, respuesta: string): Correccion {
  switch (item.modo) {
    case "elegir":
      return { correcta: normalizarRespuesta(respuesta) === normalizarRespuesta(item.respuesta), casi: false };
    case "ordenar":
      return { correcta: normalizarRespuesta(respuesta) === normalizarRespuesta(item.respuesta), casi: false };
    case "escribir": {
      const ejercicio=comoEjercicio(item,"escribir");
      const correcta=esRespuestaCorrecta(ejercicio,respuesta);
      return {correcta,casi:correcta&&esErrataLeccion(ejercicio,respuesta)};
    }
    case "hablar": {
      const exacta = normalizarRespuesta(respuesta) === normalizarRespuesta(item.respuesta);
      const cerca = esRespuestaCorrecta(comoEjercicio(item, "hablar"), respuesta);
      return { correcta: exacta || cerca, casi: !exacta && cerca };
    }
  }
}

// ─────────────────────────────────────────────────────────────
// Supabase: cada respuesta y el resumen de práctica
// ─────────────────────────────────────────────────────────────

export async function registrarRespuestaPractica(item: ItemPractica, correcta: boolean): Promise<boolean> {
  const { error } = await supabase.rpc("registrar_respuesta_practica", {
    p_habilidad: item.habilidad,
    p_item_id: item.id,
    p_correcta: correcta,
  });
  return !error;
}

export interface EstadisticaHabilidad {
  respondidas: number;
  correctas: number;
  items: number;
  dominados: number;
}

export interface PendientePractica {
  habilidad: Habilidad;
  item: string;
  fallos: number;
  aciertos: number;
}

export interface ResumenPractica {
  habilidades: Partial<Record<Habilidad, EstadisticaHabilidad>>;
  pendientes: PendientePractica[];
}

const RESUMEN_VACIO: ResumenPractica = { habilidades: {}, pendientes: [] };

function numero(valor: unknown): number {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : Number(valor) || 0;
}

function parsearResumen(datos: unknown): ResumenPractica {
  if (!datos || typeof datos !== "object") return RESUMEN_VACIO;
  const d = datos as { habilidades?: Record<string, Record<string, unknown>>; pendientes?: unknown[] };
  const habilidades: ResumenPractica["habilidades"] = {};
  for (const [clave, valor] of Object.entries(d.habilidades ?? {})) {
    if (!esHabilidad(clave) || !valor) continue;
    habilidades[clave] = {
      respondidas: numero(valor.respondidas),
      correctas: numero(valor.correctas),
      items: numero(valor.items),
      dominados: numero(valor.dominados),
    };
  }
  const pendientes = (Array.isArray(d.pendientes) ? d.pendientes : [])
    .map((p) => p as Record<string, unknown>)
    .filter((p) => typeof p.habilidad === "string" && esHabilidad(p.habilidad) && typeof p.item === "string")
    .map((p) => ({
      habilidad: p.habilidad as Habilidad,
      item: p.item as string,
      fallos: numero(p.fallos),
      aciertos: numero(p.aciertos),
    }));
  return { habilidades, pendientes };
}

export function useResumenPractica(usuarioId?: string) {
  const [estado, setEstado] = useState<{ resumen: ResumenPractica; cargando: boolean; error: boolean }>({
    resumen: RESUMEN_VACIO,
    cargando: true,
    error: false,
  });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!usuarioId) return;
    let activo = true;
    void supabase.rpc("resumen_practica").then(({ data, error }) => {
      if (!activo) return;
      setEstado(
        error
          ? (e) => ({ ...e, cargando: false, error: true })
          : { resumen: parsearResumen(data), cargando: false, error: false }
      );
    });
    return () => {
      activo = false;
    };
  }, [usuarioId, version]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);
  return { ...estado, recargar };
}

