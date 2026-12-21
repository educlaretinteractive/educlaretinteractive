import type { EjercicioExtendido } from "./contenidoExtendido";

// Las semillas anteriores siguen siendo válidas. El nuevo rango incorpora una
// versión inmutable del banco y un número aleatorio de 31 bits.
const BASE = 10000000000;
const ESPACIO = 2147483648;
export function semillaVersion(version: number, azar: number) {
  if (!Number.isInteger(version) || version < 1 || version > 1000000) throw new Error("Versión no válida");
  return BASE + version * ESPACIO + (azar >>> 0) % ESPACIO;
}
export function versionDeSemilla(semilla: number): number | null {
  if (!Number.isSafeInteger(semilla) || semilla < BASE + ESPACIO) return null;
  const version = Math.floor((semilla - BASE) / ESPACIO);
  return version <= 1000000 ? version : null;
}
const texto = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= 2000;
const lista = (v: unknown, min: number, max: number): v is string[] => Array.isArray(v) && v.length >= min && v.length <= max && v.every(texto);
const tipos = ["opcion_multiple", "escribir", "escuchar", "hablar"];
const formatos = ["traduccion","completar_traduccion","ordenar","ordenar_traduccion","leer_contexto","elegir_hueco","significado","pronunciar","dictado","transcripcion","significado_audio","traduccion_oral","pares","imagen"];
export function validarBanco(valor: unknown): string | null {
  if (!Array.isArray(valor) || valor.length !== 16) return "Cada sección debe tener exactamente 16 actividades.";
  const ids = new Set<string>();
  for (let i=0; i<valor.length; i++) {
    const e = valor[i] as EjercicioExtendido;
    const pref = "Actividad " + (i+1) + ": ";
    if (!e || !texto(e.id) || ids.has(e.id) || !tipos.includes(e.tipo) || (e.formato && !formatos.includes(e.formato))) return pref + "identificador o formato no válido.";
    ids.add(e.id);
    if (![e.enunciado,e.respuestaCorrecta,e.explicacion].every(texto)) return pref + "escribe pregunta, respuesta y explicación.";
    if (e.alternativas && !lista(e.alternativas, 0, 15)) return pref + "alternativas no válidas.";
    if (e.formato === "pares") {
      if (!Array.isArray(e.pares) || e.pares.length < 2 || e.pares.length > 8 || e.pares.some(p => !p || !texto(p.ingles) || !texto(p.espanol))) return pref + "pares incompletos.";
    } else if (e.tipo === "opcion_multiple" || e.opciones) {
      if (!lista(e.opciones,2,8) || !e.opciones.includes(e.respuestaCorrecta) || new Set(e.opciones).size !== e.opciones.length) return pref + "la respuesta debe estar entre opciones distintas.";
    }
    if (e.tipo === "escuchar" && !texto(e.audioTexto)) return pref + "falta el texto del audio.";
    if (e.formato === "ordenar" || e.formato === "ordenar_traduccion") {
      if (!lista(e.fichas,2,35)) return pref + "faltan las fichas.";
    }
    if (e.formato === "imagen" && (!e.imagenes || !e.opciones?.every(o => texto(e.imagenes?.[o])))) return pref + "faltan las imágenes.";
  }
  return null;
}
