/**
 * Moderación de texto para EduClaret. Módulo puro (sin dependencias de React ni
 * de Supabase) para usarlo igual en el navegador y en las rutas del servidor.
 *
 * Criterio: bloquear lo claramente inapropiado sin rechazar apellidos reales.
 * Por eso las palabras ambiguas ("verga" en Vergara, "marica" en Maricarmen,
 * "puta" en computadora) solo se rechazan como palabra completa, y solo las
 * raíces inequívocas se buscan dentro de una palabra o contraseña.
 */

import { MODERATION_BLOCKLIST } from "./listaNegra";

// ── Normalización ─────────────────────────────────────────────────────────────

const LEET: Record<string, string> = {
  "0": "o",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "8": "b",
  "9": "g",
  "@": "a",
  $: "s",
  "!": "i",
  "|": "i",
  "+": "t",
  "€": "e",
};

/** Minúsculas, sin tildes ni diacríticos. */
function base(texto: string): string {
  return texto
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/ñ/g, "n");
}

/** Convierte leetspeak a letras. El «1» puede ser i o l, así que genera ambas lecturas. */
function variantesLeet(texto: string): string[] {
  const b = base(texto);
  const mapear = (uno: string) => Array.from(b, (c) => (c === "1" ? uno : (LEET[c] ?? c))).join("");
  const a = mapear("i");
  const l = mapear("l");
  return a === l ? [a] : [a, l];
}

/** Quita lo que no sea letra y reduce letras repetidas: "puuuta" → "puta". */
function compactar(texto: string): string {
  return texto.replace(/[^a-z]/g, "").replace(/([a-z])\1+/g, "$1");
}

/** Palabras sueltas; las rachas de letras sueltas ("p u t a") se unen en una palabra. */
function palabras(texto: string): string[] {
  const crudas = texto.split(/[^a-z]+/).filter(Boolean);
  const salida: string[] = [];
  let racha = "";
  for (const p of crudas) {
    if (p.length === 1) {
      racha += p;
      continue;
    }
    if (racha) salida.push(racha);
    racha = "";
    salida.push(p);
  }
  if (racha) salida.push(racha);
  // También cada bloque separado por espacios sin su puntuación: "pu.ta" → "puta".
  for (const bloque of texto.split(/\s+/)) if (/[^a-z]/.test(bloque)) salida.push(bloque.replace(/[^a-z]/g, ""));
  return salida.map((p) => p.replace(/([a-z])\1+/g, "$1")).filter(Boolean);
}

const normalizarLista = (lista: string[]) => lista.map((p) => compactar(base(p)));

/** Añade plurales y diminutivos: "pipi" → pipis, pipito, pipita, pipitos, pipitas, pipote. */
function conVariantes(lista: string[]): string[] {
  const salida = new Set<string>();
  for (const w of lista) {
    salida.add(w);
    salida.add(`${w}s`);
    salida.add(`${w}es`);
    if (w.length >= 4) {
      const raiz = /[aeiou]$/.test(w) ? w.slice(0, -1) : w;
      for (const fin of ["ito", "ita", "itos", "itas", "ote", "ota"]) salida.add(raiz + fin);
    }
  }
  return [...salida];
}

// ── Listas ────────────────────────────────────────────────────────────────────

/** Se rechazan donde aparezcan dentro de una palabra de 5+ letras. Solo raíces inequívocas. */
const GROSERIAS_RAIZ = normalizarLista([
  "hijueputa", "hijoeputa", "hijodeputa", "hijaeputa", "malparid", "gonorrea",
  "gilipollas", "gilipoyas", "pendej", "cabron", "mierda", "carajo", "chingad",
  "jodete", "culicagad", "mamaverga", "mamagueb", "maricon", "fuck", "shit", "bitch",
  "asshole", "bastard", "motherfuck", "nigger", "nigga", "faggot", "whore", "pussy",
  "cunt", "dickhead", "wanker", "penis", "vagina", "porno", "pornhub", "hitler",
  "violador", "violacion", "sexo", "culiar", "follar", "masturb", "orgasm", "eyacul",
  "lameculo", "tragaleche", "conchetumare", "conchesumadre", "mamahuevo", "mamaguevo",
]);

/** Se rechazan solo como palabra completa (podrían ser parte de un nombre o apellido real). */
const GROSERIAS_PALABRA = new Set([
  // Sin diminutivos: "perrito", "zorrito" y "pollito" son palabras normales.
  ...normalizarLista(["perra", "zorra", "polla", "pollas"]),
  ...conVariantes(normalizarLista([
    "pipi", "pito", "pichi", "popo", "pedo", "peo", "nalga", "cojon", "cojones", "huevon",
    "weon", "wevon", "culiao", "conchetumare", "lameculo", "tragaleche", "chupame",
    "chupamela", "pajero", "semen", "pezon", "bubis", "chichi", "desnudo", "desnuda", "nudes",
    "poop", "boob", "booty", "dildo", "blowjob", "handjob", "horny", "nude", "naked", "fap",
    "puta", "puto", "putas", "putos", "putita", "putito", "culo", "culos", "culero", "verga",
    "vergas", "vergon", "cono", "joder", "jodido", "jodida", "mrd", "caca", "pene", "teta",
    "tetas", "tetona", "pija", "marica", "maricas",
    "mamon", "mamona", "boludo", "pelotudo", "pelotuda", "idiota", "imbecil", "estupido",
    "estupida", "tarado", "tarada", "cagar", "cagada", "pinche", "pichula", "chucha",
    "sexy", "sex", "xxx", "dick", "cock", "ass", "arse", "cum", "tits", "slut", "hoe",
    "rape", "bollocks", "twat", "prick", "fag", "retard", "hdp", "ctm", "nazi",
  ])),
]);

/** Palabras comunes que contienen una raíz y no son groserías (se quitan antes de buscar raíces). */
const INOCUAS = normalizarLista([
  "computadora", "computador", "computacion", "computa", "computo", "reputacion", "reputa",
  "reputo", "disputa", "disputo", "imputa", "imputo", "amputa", "amputo", "diputad", "deputa",
  "vehiculo", "articulo", "ridiculo", "obstaculo", "espectaculo", "curriculo", "tentaculo",
  "ventriculo", "binoculo", "vergara", "vergar", "assess", "assist", "assign", "class",
  "pass", "mass", "grass", "glass", "bass", "brass", "cassette", "assassin", "classic",
  "passion", "massive", "scunthorpe", "cumple", "cumbre", "cumplir", "document",
  "circumstance", "accumul", "cucumber", "cumin", "sextet", "sexto", "sextu", "sexagesim",
  "sexenio", "essex", "middlesex", "dickens", "cocktail", "peacock", "hancock", "shitake",
  "cockpit", "penalty", "pentagon", "penetr", "arsenal", "nazario",
]);

/** Contenido no apto para un nombre real: marcas, personajes, streamers, cargos. */
const REFERENCIAS_RAIZ = normalizarLista([
  "minecraft", "fortnite", "roblox", "pokemon", "pikachu", "spiderman", "batman", "superman",
  "ironman", "naruto", "dragonball", "vegeta", "mrbeast", "auronplay", "elrubius", "rubius",
  "luisitocomunica", "markiplier", "pewdiepie", "youtube", "youtuber", "tiktok", "instagram",
  "whatsapp", "facebook", "discord", "twitch", "netflix", "pepsi", "cocacola", "barbie",
  "shrek", "mickey", "minion", "freefire", "amongus", "callofduty", "playstation", "xbox",
  "nintendo", "genshin", "valorant", "brawlstars", "clashroyale", "hellokitty", "peppapig",
  "bobesponja", "spongebob", "doraemon", "shinchan", "messi", "cristianoronaldo", "neymar",
  "shakira", "badbunny", "taylorswift", "elonmusk", "claretinteractive", "educlaret",
]);

const REFERENCIAS_PALABRA = new Set(
  normalizarLista([
    "goku", "sonic", "zelda", "thanos", "hulk", "joker", "nike", "adidas", "google", "tesla",
    "amazon", "gamer", "gamers", "pro", "noob", "xd", "yt", "vip", "oficial", "official", "lol",
    "gta", "admin", "administrador", "docente", "profesor", "profe", "moderador", "soporte",
    "staff", "usuario", "user", "test", "prueba", "nombre", "apellido", "apellidos", "anonimo",
    "anonymous", "fulano", "fulana", "mengano", "zutano", "cualquiera", "nadie", "asdf",
    "qwerty", "lorem", "ipsum", "null", "undefined",
  ])
);

/** Nombres de broma de doble sentido y personajes. Se comparan completos. */
const NOMBRES_BROMA = new Set(
  normalizarLista([
    "rosa melano", "elver galarga", "elba lazo", "aquiles baeza", "aquiles brinco",
    "armando paredes", "armando esteban quito", "alan brito", "alan brito delgado",
    "susana oria", "dolores fuertes de barriga", "elsa pato", "elsa polindo", "zoila vaca",
    "ana conda", "ben dito", "yola mento", "lola mento", "aitor tilla", "aitor menta",
    "estela gartija", "paco gerio", "pepe lotas", "mario neta", "marcos corona",
    "ricardo borrico", "armando bronca segura", "amado mio", "ines trozaso", "ester colero",
    "salvador dalimenta", "sandra bola", "tomas turbado", "tito ponte", "ruben cerrado",
    "ramon dupe", "justo cartera", "lucho pico", "mickey mouse", "donald duck", "bob esponja",
    "harry potter", "hermione granger", "darth vader", "luke skywalker", "iron man",
    "homero simpson", "bart simpson", "lionel messi", "cristiano ronaldo", "elon musk",
    "donald trump", "adolf hitler", "osama bin laden", "nombre apellido", "sin nombre",
  ])
);

// ── Lista negra completa (listaNegra.ts) ──────────────────────────────────────

/** Letras separadas por un solo espacio, sin repetidas: "Rosa  Meelano" → "rosa melano". */
function espaciado(texto: string): string {
  return texto
    .split(/[^a-z]+/)
    .filter(Boolean)
    .map((w) => w.replace(/([a-z])\1+/g, "$1"))
    .join(" ");
}

/** Entradas de la lista que se omiten siempre (ninguna: se bloquea todo lo de listaNegra.ts). */
const EXENTAS_LISTA = new Set<string>();

/** Palabras comunes en un reporte técnico («hp» es una marca de PC, «coger» un verbo). Solo en reportes. */
const EXENTAS_REPORTE = new Set(["hp", "coger"]);

interface ListaCompilada {
  palabras: Set<string>;
  frases: string[];
}

function compilarLista(entradas: readonly string[], exentas: Set<string> = new Set()): ListaCompilada {
  const palabras = new Set<string>();
  const frases: string[] = [];
  for (const e of entradas) {
    if (/\d/.test(e)) continue;
    const esp = espaciado(base(e));
    const junto = esp.replace(/ /g, "");
    if (!junto || EXENTAS_LISTA.has(junto) || exentas.has(junto)) continue;
    palabras.add(junto);
    if (esp.includes(" ")) frases.push(esp);
  }
  return { palabras, frases };
}

const L = MODERATION_BLOCKLIST;
/** Contenido explícito u ofensivo: groserías, y criminales o extremistas. */
const LISTA_EXPLICITA = compilarLista([...L.profanityEs, ...L.profanityEn, ...L.criminalsAndExtremists]);
const LISTA_EXPLICITA_REPORTE = compilarLista(
  [...L.profanityEs, ...L.profanityEn, ...L.criminalsAndExtremists],
  EXENTAS_REPORTE
);
/** Nombres de broma, personajes, famosos, marcas y cargos. Solo para nombres de cuenta. */
const LISTA_SUPLANTACION = compilarLista([...L.prankNames, ...L.nonOfficialReferences]);

function coincideLista(texto: string, lista: ListaCompilada): boolean {
  return variantesLeet(texto).some((v) => {
    if (palabras(v).some((p) => lista.palabras.has(p))) return true;
    const esp = ` ${espaciado(v)} `;
    return lista.frases.some((f) => esp.includes(` ${f} `));
  });
}

// ── Detección ─────────────────────────────────────────────────────────────────

/** ¿Una palabra suelta (ya compactada) es una grosería? */
function palabraGrosera(p: string): boolean {
  if (GROSERIAS_PALABRA.has(p)) return true;
  return GROSERIAS_RAIZ.some((r) => p === r || (p.length >= 5 && r.length >= 4 && p.includes(r)));
}

/** Texto libre (reportes): palabra por palabra, sin juntar palabras distintas. */
export function contieneGroseria(texto: string): boolean {
  return variantesLeet(texto).some((v) => palabras(v).some(palabraGrosera));
}

/** Contraseña: sin límites de palabra, tras quitar palabras comunes que contienen raíces. */
function contraseniaGrosera(clave: string): boolean {
  return variantesLeet(clave).some((v) => {
    let c = compactar(v);
    for (const ok of INOCUAS) c = c.split(ok).join("");
    if (GROSERIAS_RAIZ.some((r) => r.length >= 4 && c.includes(r))) return true;
    return ["puta", "puto", "culo", "verga", "perra", "zorra"].some((r) => c.includes(r));
  });
}

function referenciaExterna(partes: string[]): boolean {
  return partes.some(
    (p) => REFERENCIAS_PALABRA.has(p) || (p.length >= 5 && REFERENCIAS_RAIZ.some((r) => p.includes(r)))
  );
}

// ── Validación de nombre ──────────────────────────────────────────────────────

export const NOMBRE_MIN = 5;
export const NOMBRE_MAX = 60;

/** Solo alfabeto latino (A-Z, ñ, tildes, ü, ç…), con espacios, guiones o apóstrofes entre palabras. */
const LETRA_NOMBRE = "A-Za-zÀ-ÖØ-öø-ÿĀ-ſ";
const FORMATO_NOMBRE = new RegExp(`^[${LETRA_NOMBRE}]+(?:[ '’-][${LETRA_NOMBRE}]+)*$`);

/** Quita de golpe lo que no puede ir en un nombre (para el campo del formulario). */
export function filtrarCaracteresNombre(texto: string): string {
  return texto.replace(new RegExp(`[^${LETRA_NOMBRE} '’-]`, "g"), "");
}

export interface ResultadoValidacion {
  valido: boolean;
  mensaje: string;
}

const OK: ResultadoValidacion = { valido: true, mensaje: "" };
const fallo = (mensaje: string): ResultadoValidacion => ({ valido: false, mensaje });

/** Espacios repetidos fuera, extremos recortados. Se usa también para guardar el nombre. */
export function limpiarNombre(nombre: string): string {
  return nombre.normalize("NFC").replace(/\s+/g, " ").trim();
}

export function validarNombre(nombre: string): ResultadoValidacion {
  const limpio = limpiarNombre(nombre);
  if (limpio.length < NOMBRE_MIN) return fallo("Escribe tu nombre y apellido completos.");
  if (limpio.length > NOMBRE_MAX) return fallo(`El nombre puede tener como máximo ${NOMBRE_MAX} caracteres.`);
  if (/\d/.test(limpio)) return fallo("El nombre no puede llevar números. Escribe tu nombre real, solo con letras.");
  if (!FORMATO_NOMBRE.test(limpio)) {
    return fallo("Usa solo letras (con ñ y tildes), espacios, guiones o apóstrofes. Sin símbolos, emojis ni otros alfabetos.");
  }
  const palabrasNombre = limpio.split(" ");
  if (palabrasNombre.length < 2) return fallo("Escribe al menos un nombre y un apellido.");
  if (palabrasNombre.some((p) => p.length < 2)) return fallo("Escribe tu nombre completo, sin iniciales sueltas.");
  if (/(\p{L})\1{2,}/iu.test(limpio)) return fallo("Revisa tu nombre: hay letras repetidas de más.");

  const piezas = limpio.split(/[ '’-]+/).filter(Boolean);
  if (piezas.some((p) => p.length >= 3 && !/[aeiouyáéíóúü]/i.test(p))) {
    return fallo("Ese nombre no parece real. Escríbelo como aparece en tu documento.");
  }

  for (const v of variantesLeet(limpio)) {
    const partes = palabras(v);
    if (partes.some(palabraGrosera)) {
      return fallo("El nombre contiene lenguaje inapropiado. Usa tu nombre real.");
    }
    if (coincideLista(limpio, LISTA_EXPLICITA)) {
      return fallo("Tu nombre contiene palabras explícitas u ofensivas. Escribe tu nombre real.");
    }
    if (coincideLista(limpio, LISTA_SUPLANTACION)) {
      return fallo("Ese nombre es una broma, un personaje, una figura pública o un cargo. Escribe tu nombre real.");
    }
    if (NOMBRES_BROMA.has(compactar(v))) {
      return fallo("Ese nombre parece una broma o un personaje. Escribe tu nombre real.");
    }
    if (referenciaExterna(partes)) {
      return fallo(
        "El nombre no puede incluir marcas, personajes, videojuegos, alias ni palabras como «admin» o «profe»."
      );
    }
  }
  return OK;
}

// ── Validación de contraseña ──────────────────────────────────────────────────

export const CLAVE_MIN = 8;
export const CLAVE_MAX = 72;

const CLAVES_COMUNES = new Set(
  normalizarLista([
    "password", "contrasena", "qwertyui", "qwertyuiop", "abcdefgh", "iloveyou", "adminadmin",
    "colegio", "claret", "educlaret", "estudiante", "colombia", "bogota", "futbol",
  ])
);

export interface ContextoClave {
  correo?: string;
  nombre?: string;
}

export function validarContrasenia(clave: string, contexto: ContextoClave = {}): ResultadoValidacion {
  if (clave.length < CLAVE_MIN) return fallo(`La contraseña necesita al menos ${CLAVE_MIN} caracteres.`);
  if (clave.length > CLAVE_MAX) return fallo(`La contraseña puede tener como máximo ${CLAVE_MAX} caracteres.`);
  if (/\s/.test(clave)) return fallo("La contraseña no puede tener espacios.");
  // Debe coincidir con «Password requirements» de Supabase Auth (minúscula, mayúscula y número).
  if (!/\p{Ll}/u.test(clave) || !/\p{Lu}/u.test(clave) || !/\d/.test(clave)) {
    return fallo("Usa al menos una mayúscula, una minúscula y un número (por ejemplo: Sol2026ok).");
  }
  if (/^(.)\1+$/.test(clave)) return fallo("Esa contraseña es demasiado fácil de adivinar.");

  const plana = compactar(base(clave));
  if (CLAVES_COMUNES.has(plana) || /^(1234567|0123456|7654321|abcdefg|qwertyu|asdfghj)/.test(base(clave))) {
    return fallo("Esa contraseña es demasiado común. Elige una más difícil de adivinar.");
  }
  if (contraseniaGrosera(clave)) {
    return fallo("La contraseña contiene lenguaje inapropiado. Elige otra.");
  }
  if (variantesLeet(clave).some((v) => referenciaExterna([compactar(v)]))) {
    return fallo("La contraseña no puede ser una marca, un personaje o un videojuego. Elige otra.");
  }

  const local = contexto.correo ? compactar(base(contexto.correo.split("@")[0] ?? "")) : "";
  if (local.length >= 4 && plana.includes(local)) {
    return fallo("La contraseña no puede contener tu correo. Elige otra.");
  }
  if (contexto.nombre) {
    const partes = base(contexto.nombre)
      .split(/[^a-z]+/)
      .filter((p) => p.length >= 4);
    if (partes.some((p) => plana.includes(compactar(p)))) {
      return fallo("La contraseña no puede contener tu nombre. Elige otra.");
    }
  }
  return OK;
}

// ── Texto libre (soporte) ─────────────────────────────────────────────────────

export function validarTextoLibre(texto: string, etiqueta: string): ResultadoValidacion {
  if (contieneGroseria(texto) || coincideLista(texto, LISTA_EXPLICITA_REPORTE)) {
    return fallo(`${etiqueta} contiene contenido explícito u ofensivo. Quítalo para poder enviarlo.`);
  }
  return OK;
}
