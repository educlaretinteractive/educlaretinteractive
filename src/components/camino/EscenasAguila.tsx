"use client";

import { motion, useReducedMotion } from "framer-motion";
import { GraficoAprendizaje, type TipoGrafico } from "../GraficoAprendizaje";

export type TipoEscena = "leyendo" | "musica" | "cocinando" | "escribiendo" | "saludando" | "celebrando" | "explorando";
export const ESCENAS: readonly TipoEscena[] = ["leyendo","musica","escribiendo","cocinando","saludando","explorando","celebrando"];

export function escenaPorTema(tema: string): TipoEscena | null {
  const t = tema.toLowerCase();
  if (/salud|presenta|despedid|cortes|formal/.test(t)) return "saludando";
  if (/comida|pedido|restaurante|caf[eé]|mesa|menu|men[uú]|cocin|precio|compra/.test(t)) return "cocinando";
  if (/m[uú]sica|canci|gust|pasatiempo|hobby|tiempo libre/.test(t)) return "musica";
  if (/lectur|lee|histor|noticia|texto|libro/.test(t)) return "leyendo";
  if (/escrib|correo|mensaje|carta|registro|formulario|datos/.test(t)) return "escribiendo";
  if (/origen|viaj|direcc|ciudad|lugar|ubica|transporte|mapa|hotel/.test(t)) return "explorando";
  if (/logro|meta|exito|éxito|fin|examen/.test(t)) return "celebrando";
  return null;
}

const GRAFICOS: Record<TipoEscena,TipoGrafico> = {
  leyendo:"lectura", musica:"escucha", cocinando:"cafe", escribiendo:"escritura",
  saludando:"saludo", celebrando:"logro", explorando:"viaje",
};

interface PropsEscena { tipo: TipoEscena; personaje: string; lado: "izq"|"der"; y: number; indice: number; }
export function EscenaAguila({tipo,lado,y}:PropsEscena) {
  const reducir=useReducedMotion();
  return <motion.div aria-hidden="true" initial={reducir?false:{opacity:0,y:8}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.2}} transition={{duration:reducir?0:.45}}
    className={`pointer-events-none absolute z-[1] w-[min(7rem,34%)] -translate-y-1/2 sm:w-[min(9rem,37%)] ${lado==="izq"?"left-0":"right-0"}`} style={{top:y}}>
    <GraficoAprendizaje tipo={GRAFICOS[tipo]} />
  </motion.div>;
}
