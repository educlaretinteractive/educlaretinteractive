"use client";

import { detenerEscuchaNativa, escucharNativo, hayEscuchaNativa, leerNativo, leerNativoPorPalabras } from "./vozNativa";
import { AUDIOS_GENERADOS, idAudio } from "./audiosGenerados";
import { supabase } from "./supabase";
import { ajustesActuales } from "./configuracion";
import {
  esIdSeccionValido,
  ejerciciosDeIntento,
  SEMILLA_LECCION_V3,
  SEMILLA_LECCION_V5,
  type EjercicioExtendido,
  type SeccionExtendida,
} from "./contenidoExtendido";
import {
  encolarSeccionPendiente,
  leerColaPendiente,
  marcarXpPendiente,
  quitarDeColaPendiente,
  quitarXpPendiente,
} from "./xpPendiente";

export const VIDAS_LECCION = 5;

// ─────────────────────────────────────────────────────────────
// Mezcla reproducible: la misma semilla produce el mismo orden,
// así una lección guardada se puede retomar en otro dispositivo.
// ─────────────────────────────────────────────────────────────

export function crearPrng(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado += 0x6d2b79f5;
    let valor = estado;
    valor = Math.imul(valor ^ (valor >>> 15), valor | 1);
    valor ^= valor + Math.imul(valor ^ (valor >>> 7), valor | 61);
    return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296;
  };
}

export function mezclar<T>(elementos: readonly T[], prng: () => number): T[] {
  const copia = [...elementos];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(prng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Mezcla ejercicios y opciones en cada intento para evitar aprenderlos de memoria. */
export function prepararIntento(seccion: SeccionExtendida, semilla: number, bancoPublicado?: EjercicioExtendido[]): EjercicioExtendido[] {
  const prng = crearPrng(semilla);
  const lista = mezclar(bancoPublicado ?? (esIdSeccionValido(seccion.id) ? ejerciciosDeIntento(seccion, semilla) : seccion.ejercicios), prng);
  if (semilla >= SEMILLA_LECCION_V3) {
    const dificultad = (e: EjercicioExtendido) => e.tipo === "opcion_multiple" && e.formato !== "pares" ? 0 : e.tipo === "hablar" ? 2 : 1;
    lista.sort((a,b) => dificultad(a) - dificultad(b));
  }
  return lista.map((ejercicio) =>
    ejercicio.opciones ? { ...ejercicio, opciones: mezclar(ejercicio.opciones, prng) } : ejercicio
  );
}

export function nuevaSemillaLeccion(): number {
  return SEMILLA_LECCION_V5 + nuevaSemilla();
}

export function nuevaSemilla(): number {
  return Date.now() % 2147483647;
}

// ─────────────────────────────────────────────────────────────
// Estrellas: se derivan del mejor puntaje guardado en el servidor.
// ─────────────────────────────────────────────────────────────

export type Estrellas = 0 | 1 | 2 | 3;

export function estrellasPorAciertos(aciertos: number, total: number): Estrellas {
  if (!total || total <= 0) return 0;
  const precision = aciertos / total;
  if (precision >= 0.9) return 3;
  if (precision >= 0.7) return 2;
  return 1;
}

// ─────────────────────────────────────────────────────────────
// Registro de la sección terminada
// ─────────────────────────────────────────────────────────────

export interface ResultadoSeccion {
  /** servidor: confirmado; local: guardado en el dispositivo; repetida: ya premiada. */
  origen: "servidor" | "local" | "repetida";
  esNueva: boolean;
  xpGanado: number;
  diamanticosGanados: number;
  congelanteUsado: boolean;
  xpTotal: number | null;
  nivel: number | null;
  racha: number | null;
  diamanticosTotal: number | null;
  congelantes: number | null;
  completadas: string[] | null;
  mejorAciertos: number | null;
  intentos: number | null;
}

function numero(valor: unknown): number | null {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : null;
}

function idsValidos(valor: unknown): string[] | null {
  return Array.isArray(valor)
    ? valor.filter((id): id is string => typeof id === "string" && esIdSeccionValido(id))
    : null;
}

async function llamarRegistro(
  seccionId: string,
  aciertos: number,
  total: number,
  xp: number
): Promise<Record<string, unknown> | null> {
  try {
    const { data, error } = await supabase.rpc("registrar_seccion_extendida", {
      p_seccion_id: seccionId,
      p_aciertos: aciertos,
      p_total: total,
      p_xp: xp,
    });
    if (error || !data || typeof data !== "object") return null;
    return data as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Registra la sección en Supabase. Si el servidor no responde, la deja en cola
 * y concede el XP una sola vez en este dispositivo hasta que se sincronice.
 */
export async function registrarSeccion(
  usuarioId: string,
  seccion: SeccionExtendida,
  aciertos: number,
  total: number
): Promise<ResultadoSeccion> {
  const {data:{session}}=await supabase.auth.getSession();
  if(session?.user.id!==usuarioId)throw new Error("La cuenta cambió. Vuelve a iniciar sesión.");
  const remoto = await llamarRegistro(seccion.id, aciertos, total, seccion.xp);

  if (remoto) {
    quitarXpPendiente(usuarioId, seccion.id);
    quitarDeColaPendiente(usuarioId, seccion.id);
    const esNueva = remoto.es_nueva === true;
    return {
      origen: esNueva ? "servidor" : "repetida",
      esNueva,
      xpGanado: esNueva ? numero(remoto.xp_ganado) ?? 0 : 0,
      diamanticosGanados: esNueva ? numero(remoto.diamanticos_ganados) ?? 0 : 0,
      congelanteUsado: remoto.congelante_usado === true,
      xpTotal: numero(remoto.xp_total),
      nivel: numero(remoto.nivel),
      racha: numero(remoto.racha_dias),
      diamanticosTotal: numero(remoto.diamanticos_total),
      congelantes: numero(remoto.congelantes_racha),
      completadas: idsValidos(remoto.secciones_completadas),
      mejorAciertos: numero(remoto.mejor_aciertos),
      intentos: numero(remoto.intentos),
    };
  }

  encolarSeccionPendiente(usuarioId, seccion.id, { aciertos, total, xp: seccion.xp });
  const primeraVez = marcarXpPendiente(usuarioId, seccion.id, seccion.xp);
  return {
    origen: primeraVez ? "local" : "repetida",
    esNueva: primeraVez,
    xpGanado: primeraVez ? seccion.xp : 0,
    diamanticosGanados: 0,
    congelanteUsado: false,
    xpTotal: null,
    nivel: null,
    racha: null,
    diamanticosTotal: null,
    congelantes: null,
    completadas: null,
    mejorAciertos: aciertos,
    intentos: null,
  };
}

let sincronizando = false;

/** Reintenta las secciones que quedaron en cola. Devuelve cuántas se confirmaron. */
export async function sincronizarSeccionesPendientes(usuarioId: string): Promise<number> {
  if (sincronizando || !usuarioId) return 0;
  sincronizando = true;
  let confirmadas = 0;
  try {
    const cola = leerColaPendiente(usuarioId);
    for (const [seccionId, datos] of Object.entries(cola)) {
      const {data:{session}}=await supabase.auth.getSession();
      if(session?.user.id!==usuarioId)break;
      if (!esIdSeccionValido(seccionId)) {
        quitarDeColaPendiente(usuarioId, seccionId);
        continue;
      }
      const remoto = await llamarRegistro(seccionId, datos.aciertos, datos.total, datos.xp);
      if (!remoto) break;
      quitarDeColaPendiente(usuarioId, seccionId);
      quitarXpPendiente(usuarioId, seccionId);
      confirmadas += 1;
    }
  } finally {
    sincronizando = false;
  }
  return confirmadas;
}

// ─────────────────────────────────────────────────────────────
// Voz del navegador: escuchar (TTS) y hablar (reconocimiento)
// ─────────────────────────────────────────────────────────────

interface EventoVoz {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

export interface ReconocimientoVoz {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((evento: EventoVoz) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type ConstructorReconocimiento = new () => ReconocimientoVoz;
type VentanaConVoz = Window & {
  SpeechRecognition?: ConstructorReconocimiento;
  webkitSpeechRecognition?: ConstructorReconocimiento;
};

/** Cada lectura nueva invalida la anterior (corta la secuencia palabra por palabra). */
let lecturaActual = 0;
let audioActual: HTMLAudioElement | null = null;
const PAUSA_LENTO_MS = 450;

/** Intenta reproducir el audio grabado de la frase. Devuelve false si no existe. */
function reproducirArchivo(texto: string, lento: boolean, acento: string, base: number, alFallar: () => void): boolean {
  const id = idAudio(texto);
  if (!AUDIOS_GENERADOS.has(id)) return false;
  try {
    const audio = new Audio(`/audio/${acento}/${id}${lento ? "-lento" : ""}.mp3`);
    audio.playbackRate = lento ? 1 : Math.min(1.3, Math.max(0.6, base / 0.9));
    audioActual = audio;
    const fallar = () => {
      if (audioActual === audio) alFallar();
    };
    audio.onerror = fallar;
    void audio.play().catch(fallar);
    return true;
  } catch {
    return false;
  }
}

function leerConVozDelSistema(texto: string, lento: boolean, acento: string, base: number, sigue: () => boolean): boolean {
  const palabras = lento ? texto.split(/\s+/).filter(Boolean) : [texto];
  const rate = lento ? Math.max(0.5, Math.round(base * 0.75 * 100) / 100) : base;

  if (lento) {
    if (leerNativoPorPalabras(palabras, acento, rate, PAUSA_LENTO_MS, sigue)) return true;
  } else if (leerNativo(texto, acento, rate)) {
    return true;
  }
  if (typeof SpeechSynthesisUtterance === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }
  try {
    const voz = window.speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-") === acento);
    window.speechSynthesis.cancel();
    const decir = (i: number) => {
      if (!sigue() || i >= palabras.length) return;
      const frase = new SpeechSynthesisUtterance(palabras[i]);
      frase.lang = acento;
      if (voz) frase.voice = voz;
      frase.rate = rate;
      if (lento) frase.onend = () => setTimeout(() => decir(i + 1), PAUSA_LENTO_MS);
      window.speechSynthesis.speak(frase);
    };
    decir(0);
    return true;
  } catch {
    return false;
  }
}

/**
 * Lee un texto en inglés. Usa el audio grabado de la frase (normal o lento, palabra por palabra)
 * y, si no existe o falla, la voz del sistema. `velocidad` fuerza la voz del sistema para probar
 * un valor antes de guardarlo. Devuelve false si no hay forma de reproducirlo.
 */
export function leerEnVozAlta(texto: string, lento = false, velocidad?: number): boolean {
  if (typeof window === "undefined") return false;
  const { velocidadVoz, acento } = ajustesActuales();
  const base = velocidad ?? velocidadVoz;
  const mia = ++lecturaActual;
  const sigue = () => lecturaActual === mia;
  audioActual?.pause();
  audioActual = null;
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* sin síntesis de voz */
  }
  if (velocidad === undefined && reproducirArchivo(texto.trim(), lento, acento, base, () => {
    leerConVozDelSistema(texto, lento, acento, base, sigue);
  })) {
    return true;
  }
  return leerConVozDelSistema(texto, lento, acento, base, sigue);
}

/** Crea un reconocedor de voz en inglés, o null si el navegador no lo admite. */
export function crearReconocimiento(
  alEscuchar: (transcripcion: string) => void,
  alFallar: () => void,
  alTerminar: () => void
): ReconocimientoVoz | null {
  if (typeof window === "undefined") return null;
  if (hayEscuchaNativa()) return reconocimientoNativo(alEscuchar, alFallar, alTerminar);
  const ventana = window as VentanaConVoz;
  const Constructor = ventana.SpeechRecognition ?? ventana.webkitSpeechRecognition;
  if (!Constructor) return null;
  const reconocimiento = new Constructor();
  reconocimiento.lang = "en-US";
  reconocimiento.continuous = false;
  reconocimiento.interimResults = false;
  reconocimiento.onresult = (evento) => {
    const transcripcion = evento.results[0]?.[0]?.transcript?.trim() ?? "";
    if (transcripcion) alEscuchar(transcripcion);
  };
  reconocimiento.onerror = alFallar;
  reconocimiento.onend = alTerminar;
  return reconocimiento;
}

/** Mismo contrato que el reconocedor del navegador, sobre el plugin nativo. */
function reconocimientoNativo(
  alEscuchar: (transcripcion: string) => void,
  alFallar: () => void,
  alTerminar: () => void
): ReconocimientoVoz {
  return {
    lang: "en-US",
    continuous: false,
    interimResults: false,
    onresult: null,
    onerror: null,
    onend: null,
    start() {
      escucharNativo(this.lang)
        .then((texto) => {
          if (texto) alEscuchar(texto);
        })
        .catch(alFallar)
        .finally(alTerminar);
    },
    stop() {
      detenerEscuchaNativa();
    },
  };
}

