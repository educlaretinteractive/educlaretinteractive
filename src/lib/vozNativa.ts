/**
 * Puente opcional a la voz nativa del teléfono cuando EduClaret corre dentro de
 * la app de Android (Capacitor). El WebView de Android no trae speechSynthesis
 * ni reconocimiento de voz, así que ahí se usan los plugins nativos. En el
 * navegador o en escritorio no hay `window.Capacitor` y todo sigue igual.
 */

interface PluginLectura {
  speak: (opciones: { text: string; lang: string; rate: number }) => Promise<void>;
  stop: () => Promise<void>;
}

interface PluginEscucha {
  available: () => Promise<{ available: boolean }>;
  requestPermissions: () => Promise<{ speechRecognition: string }>;
  start: (opciones: {
    language: string;
    maxResults: number;
    partialResults: boolean;
    popup: boolean;
  }) => Promise<{ matches?: string[] }>;
  stop: () => Promise<void>;
}

type VentanaCapacitor = Window & {
  Capacitor?: { isNativePlatform?: () => boolean; Plugins?: Record<string, unknown> };
};

function plugin<T>(nombre: string): T | null {
  if (typeof window === "undefined") return null;
  const cap = (window as VentanaCapacitor).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return (cap.Plugins?.[nombre] as T | undefined) ?? null;
}

/** Lee en voz alta con el motor del teléfono. Devuelve false si no hay app nativa. */
export function leerNativo(texto: string, idioma: string, velocidad: number): boolean {
  const tts = plugin<PluginLectura>("TextToSpeech");
  if (!tts) return false;
  void tts
    .stop()
    .catch(() => undefined)
    .then(() => tts.speak({ text: texto, lang: idioma, rate: velocidad }))
    .catch(() => undefined);
  return true;
}

/** Lee palabra por palabra con una pausa entre cada una. `sigue` corta la secuencia si se pidió otra lectura. */
export function leerNativoPorPalabras(
  palabras: string[],
  idioma: string,
  velocidad: number,
  pausaMs: number,
  sigue: () => boolean
): boolean {
  const tts = plugin<PluginLectura>("TextToSpeech");
  if (!tts) return false;
  void (async () => {
    await tts.stop().catch(() => undefined);
    for (const palabra of palabras) {
      if (!sigue()) return;
      await tts.speak({ text: palabra, lang: idioma, rate: velocidad }).catch(() => undefined);
      await new Promise((r) => setTimeout(r, pausaMs));
    }
  })();
  return true;
}

export function hayEscuchaNativa(): boolean {
  return plugin<PluginEscucha>("SpeechRecognition") !== null;
}

/** Escucha una frase con el reconocimiento del teléfono. */
export async function escucharNativo(idioma: string): Promise<string | null> {
  const stt = plugin<PluginEscucha>("SpeechRecognition");
  if (!stt) return null;
  const { available } = await stt.available();
  if (!available) throw new Error("sin reconocimiento");
  const permiso = await stt.requestPermissions();
  if (permiso.speechRecognition !== "granted") throw new Error("sin permiso");
  const { matches } = await stt.start({ language: idioma, maxResults: 3, partialResults: false, popup: false });
  return matches?.[0]?.trim() || null;
}

export function detenerEscuchaNativa(): void {
  void plugin<PluginEscucha>("SpeechRecognition")?.stop().catch(() => undefined);
}
