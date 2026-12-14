import fs from "node:fs";
const base = "C:/Users/Joan/v2/src/lib/";
const archivos = ["contenidoExtendido.ts", "practicaHabilidades.ts", "rutaDuolingoClaret.ts", "dictados.ts", "preguntasRanked.ts", "camino.ts", "modulos.ts"];
export function cyrb53(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
export function frases() {
  const set = new Set();
  for (const a of archivos) {
    const p = base + a;
    if (!fs.existsSync(p)) continue;
    const s = fs.readFileSync(p, "utf8");
    for (const m of s.matchAll(/\b(ingles|ejemplo|frase|audio|en)\s*:\s*("(?:[^"\\]|\\.)*")/g)) {
      let t; try { t = JSON.parse(m[2]); } catch { continue; }
      t = t.trim();
      if (t.length < 2 || t.length > 140) continue;
      if (/[áéíóúñ¿¡]/i.test(t)) continue; // español
      set.add(t);
    }
  }
  return [...set].sort();
}
if ((process.argv[1] || "").endsWith("frases.mjs")) {
  const f = frases();
  console.log(f.length, f.slice(0, 8), f.slice(-4));
}
