import fs from "node:fs";
import { cyrb53 } from "./frases.mjs";
const raiz = "C:/Users/Joan/v2/public/audio";
const frases = JSON.parse(fs.readFileSync("frases.json", "utf8"));
const ids = frases.map((f) => f.h).filter((h) =>
  ["en-US", "en-GB"].every((a) => fs.existsSync(`${raiz}/${a}/${h}.mp3`) && fs.existsSync(`${raiz}/${a}/${h}-lento.mp3`)));
const ts = `/**
 * Audios grabados (voz neuronal) de cada frase en inglés, en versión normal y lenta
 * palabra por palabra, para los acentos en-US y en-GB. Lo genera un script; no editar a mano.
 * Si una frase no está aquí, la app usa la voz del sistema.
 */
export function idAudio(texto: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < texto.length; i++) {
    const ch = texto.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export const AUDIOS_GENERADOS: ReadonlySet<string> = new Set(
  "${ids.join(" ")}".split(" ")
);
`;
fs.writeFileSync("C:/Users/Joan/v2/src/lib/audiosGenerados.ts", ts);
console.log(ids.length, "de", frases.length);
