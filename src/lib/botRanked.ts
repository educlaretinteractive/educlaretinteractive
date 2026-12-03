import type { PreguntaRanked } from "./preguntasRanked";

export interface BotRanked {
  id: string;
  nombre: string;
  avatarId: string;
  rango: string;
  rp: number;
  precision: number;
  estilo: string;
  frases: string[];
}

interface NivelBot {
  nombre: string;
  avatarId: string;
  precision: number;
  estilo: string;
  frases: string[];
}

const NIVELES: Record<string, NivelBot> = {
  Bronce: {
    nombre: "Claret Bot Novato",
    avatarId: "rango-bronce-rojo",
    precision: 0.48,
    estilo: "Está aprendiendo las bases",
    frases: ["¡Voy a pensarlo bien!", "Creo que era esa…", "¡Tú vas rápido!"],
  },
  Plata: {
    nombre: "Claret Bot Ágil",
    avatarId: "rango-plata",
    precision: 0.62,
    estilo: "Responde seguro, pero duda con trampas",
    frases: ["Buena pregunta.", "Tengo una corazonada.", "No te confíes."],
  },
  Oro: {
    nombre: "Claret Bot Preciso",
    avatarId: "rango-oro",
    precision: 0.74,
    estilo: "Conoce la gramática y busca despistes",
    frases: ["Analicé la estructura.", "Esa opción es sospechosa.", "Bien jugado."],
  },
  Platino: {
    nombre: "Claret Bot Elite",
    avatarId: "rango-platino",
    precision: 0.84,
    estilo: "Casi nunca falla y responde rápido",
    frases: ["Procesando con calma…", "Tiempo de reacción alto.", "Cuidado con los matices."],
  },
  Diamante: {
    nombre: "Claret Bot Maestro",
    avatarId: "rango-diamante",
    precision: 0.91,
    estilo: "Dominio C1: apenas comete errores",
    frases: ["Predije tu respuesta.", "Nivel de precisión alto.", "Reto aceptado."],
  },
};

function crearPrng(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado += 0x6d2b79f5;
    let valor = estado;
    valor = Math.imul(valor ^ (valor >>> 15), valor | 1);
    valor ^= valor + Math.imul(valor ^ (valor >>> 7), valor | 61);
    return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296;
  };
}

export function crearBotRanked(rango: string, rp: number): BotRanked {
  const nivel = NIVELES[rango] ?? NIVELES.Bronce;
  return {
    id: `bot-${rango.toLowerCase()}`,
    nombre: nivel.nombre,
    avatarId: nivel.avatarId,
    rango,
    rp: Math.max(0, Math.round(rp)),
    precision: nivel.precision,
    estilo: nivel.estilo,
    frases: nivel.frases,
  };
}

export interface DecisionBot {
  correcta: boolean;
  tiempoMs: number;
  frase: string;
}

/** Decide la respuesta del bot de forma determinista para la misma semilla. */
export function decidirRespuestaBot(
  bot: BotRanked,
  pregunta: PreguntaRanked,
  semilla: number
): DecisionBot {
  const prng = crearPrng(semilla + pregunta.dificultad * 7919);
  const penalizacionDificultad = (pregunta.dificultad - 1) * 0.035;
  const probabilidad = Math.max(0.25, bot.precision - penalizacionDificultad);
  const correcta = prng() < probabilidad;
  const tiempoBase = 900 + (5 - pregunta.dificultad) * 260;
  const tiempoMs = Math.round(tiempoBase + prng() * 1500);
  const frase = bot.frases[Math.floor(prng() * bot.frases.length)] ?? bot.frases[0];
  return { correcta, tiempoMs, frase };
}
