"use client";

import { useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { ContadorAnimado } from "@/components/motion/ContadorAnimado";
import { reproducirAcierto, reproducirClic, reproducirError } from "@/lib/sonido";
import { BTN_ORO, Explicacion, IC, Opcion, RESORTE, Sacudir, Trazo, type EstadoOpcion } from "./compartido";

type Reto = { onAcierto: () => void };

/** Cuenta un acierto una sola vez por reto y reproduce el sonido adecuado. */
function useRespuesta(onAcierto: () => void) {
  const [estado, setEstado] = useState<"nada" | "ok" | "mal">("nada");
  const [intento, setIntento] = useState(0);
  const contado = useRef(false);
  const resolver = (acierto: boolean) => {
    setIntento((n) => n + 1);
    setEstado(acierto ? "ok" : "mal");
    if (acierto) {
      reproducirAcierto();
      if (!contado.current) {
        contado.current = true;
        onAcierto();
      }
    } else reproducirError();
  };
  return { estado, intento, resolver };
}

function Multiple({ onAcierto }: Reto) {
  const { estado, intento, resolver } = useRespuesta(onAcierto);
  const [sel, setSel] = useState<string | null>(null);
  const op = (o: string): EstadoOpcion => (sel === o ? (estado === "ok" ? "ok" : "mal") : estado === "ok" ? "off" : "idle");
  return (
    <div>
      <p className="titulo-editorial text-2xl font-semibold">There ___ two books on the table.</p>
      <Sacudir intento={intento} activo={estado === "mal"} className="mt-4 grid gap-2.5 sm:grid-cols-3">
        {["is", "are", "be"].map((o) => (
          <Opcion key={o} texto={o} estado={op(o)} onClick={() => { setSel(o); resolver(o === "are"); }} />
        ))}
      </Sacudir>
      <Explicacion visible={estado !== "nada"} ok={estado === "ok"}>
        {estado === "ok" ? "¡Exacto! Books es plural, así que usamos there are." : "Piensa en el sustantivo: two books es plural."}
      </Explicacion>
    </div>
  );
}

function Completar({ onAcierto }: Reto) {
  const { estado, intento, resolver } = useRespuesta(onAcierto);
  const [valor, setValor] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valor.trim()) resolver(valor.trim().toLowerCase() === "has");
      }}
    >
      <label htmlFor="completar" className="titulo-editorial block text-2xl font-semibold">Maria ___ two brothers.</label>
      <p className="mt-1 text-sm font-semibold text-[#6B5A55]">Escribe have o has.</p>
      <Sacudir intento={intento} activo={estado === "mal"} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <input
          id="completar"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          autoComplete="off"
          disabled={estado === "ok"}
          className={`w-full rounded-xl border-2 border-b-4 px-4 py-3 text-base font-bold outline-none focus-visible:border-[#181214] sm:max-w-48 ${estado === "ok" ? "border-[#16A34A] bg-[#E3F6E9]" : estado === "mal" ? "border-[#B81D38] bg-[#FDE6EA]" : "border-[#E3D8CC] bg-white"}`}
        />
        <button type="submit" disabled={estado === "ok"} className={BTN_ORO}>Comprobar</button>
      </Sacudir>
      <Explicacion visible={estado !== "nada"} ok={estado === "ok"}>
        {estado === "ok" ? "¡Bien! Con she/he/it usamos has: Maria has two brothers." : "Maria equivale a she. Con she el verbo have cambia."}
      </Explicacion>
    </form>
  );
}

const ORDEN = ["I", "have", "never", "seen", "that", "film", "before"];
const REVUELTAS = ["film", "I", "seen", "before", "never", "that", "have"];

function Ordenar({ onAcierto }: Reto) {
  const { estado, intento, resolver } = useRespuesta(onAcierto);
  const [puestas, setPuestas] = useState<string[]>([]);
  const libres = REVUELTAS.filter((w) => !puestas.includes(w));
  const mover = (w: string, dentro: boolean) => {
    reproducirClic();
    setPuestas((p) => (dentro ? [...p, w] : p.filter((x) => x !== w)));
  };
  const chip = "rounded-xl border-2 border-b-4 border-[#E3D8CC] bg-white px-3.5 py-2 text-base font-bold hover:border-[#B81D38] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181214]";
  return (
    <div>
      <p className="text-sm font-bold text-[#6B5A55]">Ordena las palabras para formar la frase.</p>
      <LayoutGroup id="ordenar">
        <Sacudir intento={intento} activo={estado === "mal"} className={`mt-3 flex min-h-16 flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed p-3 ${estado === "ok" ? "border-[#16A34A] bg-[#E3F6E9]" : "border-[#C9BBAE] bg-[#FAF7F2]"}`}>
          {puestas.map((w) => (
            <motion.button layout layoutId={`w-${w}`} transition={RESORTE} key={w} type="button" onClick={() => estado !== "ok" && mover(w, false)} className={chip}>{w}</motion.button>
          ))}
          {!puestas.length && <span className="px-1 text-sm font-semibold text-[#8A7A74]">Toca las palabras de abajo</span>}
        </Sacudir>
        <div className="mt-3 flex min-h-14 flex-wrap gap-2">
          {libres.map((w) => (
            <motion.button layout layoutId={`w-${w}`} transition={RESORTE} key={w} type="button" onClick={() => mover(w, true)} className={chip}>{w}</motion.button>
          ))}
        </div>
      </LayoutGroup>
      <div className="mt-3 flex gap-2.5">
        <button type="button" disabled={puestas.length !== ORDEN.length || estado === "ok"} onClick={() => resolver(puestas.join(" ") === ORDEN.join(" "))} className={BTN_ORO}>Comprobar</button>
        {puestas.length > 0 && estado !== "ok" && <button type="button" onClick={() => setPuestas([])} className="px-3 text-sm font-extrabold text-[#B81D38] underline underline-offset-4">Borrar</button>}
      </div>
      <Explicacion visible={estado !== "nada"} ok={estado === "ok"}>
        {estado === "ok" ? "¡Perfecta! Con have + participio (seen) hablamos de experiencias." : "No es el orden. Empieza por el sujeto y recuerda: have + never + participio."}
      </Explicacion>
    </div>
  );
}

const FRASE = "She was going to the library.";

function Audio({ onAcierto }: Reto) {
  const reducir = useReducedMotion();
  const { estado, intento, resolver } = useRespuesta(onAcierto);
  const [sonando, setSonando] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const oir = () => {
    setSonando(true);
    const fin = () => setSonando(false);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(FRASE);
      u.lang = "en-US";
      u.onend = fin;
      u.onerror = fin;
      window.speechSynthesis.speak(u);
    } else setTimeout(fin, 1800);
  };
  const op = (o: string): EstadoOpcion => (sel === o ? (estado === "ok" ? "ok" : "mal") : estado === "ok" ? "off" : "idle");
  return (
    <div>
      <div className="flex items-center gap-4">
        <button type="button" onClick={oir} aria-label="Escuchar la frase" className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-b-4 border-[#7A1026] bg-[#B81D38] text-white active:translate-y-[2px] active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181214]">
          <Trazo className="h-6 w-6">{IC.sound}</Trazo>
        </button>
        <div className="flex h-12 items-center gap-1" aria-hidden>
          {Array.from({ length: 18 }, (_, i) => (
            <motion.span
              key={i}
              className="w-1.5 rounded-full bg-[#B81D38]"
              initial={false}
              animate={{ height: sonando && !reducir ? [8, 14 + ((i * 7) % 28), 10] : 8 + ((i * 5) % 14) }}
              transition={sonando && !reducir ? { duration: 0.5 + (i % 4) * 0.1, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
            />
          ))}
        </div>
      </div>
      <p className="mt-4 text-sm font-bold text-[#6B5A55]">Escucha y elige lo que oíste.</p>
      <Sacudir intento={intento} activo={estado === "mal"} className="mt-2 grid gap-2.5">
        {[FRASE, "She is going to the library.", "She goes to the library."].map((o) => (
          <Opcion key={o} texto={o} estado={op(o)} onClick={() => { setSel(o); resolver(o === FRASE); }} />
        ))}
      </Sacudir>
      <Explicacion visible={estado !== "nada"} ok={estado === "ok"}>
        {estado === "ok" ? "¡Muy bien oído! Was going es pasado continuo." : "Escucha otra vez: ¿oyes was o is?"}
      </Explicacion>
    </div>
  );
}

const TIPOS = [
  { id: "multiple", nombre: "Opción múltiple", C: Multiple },
  { id: "completar", nombre: "Completar", C: Completar },
  { id: "ordenar", nombre: "Ordenar frase", C: Ordenar },
  { id: "audio", nombre: "Audio", C: Audio },
] as const;

export function Lab({ aciertos, onAcierto }: { aciertos: number; onAcierto: () => void }) {
  const [activo, setActivo] = useState<(typeof TIPOS)[number]["id"]>("multiple");
  const { C } = TIPOS.find((t) => t.id === activo)!;
  return (
    <section id="laboratorio" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 lg:py-24" aria-labelledby="t-lab">
      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
        <div>
          <h2 id="t-lab" className="titulo-editorial text-4xl font-bold leading-tight text-[#5C0A1B] sm:text-5xl">Elige un tipo de ejercicio y pruébalo</h2>
          <div className="mt-6 inline-flex items-center gap-4 rounded-2xl border-b-4 border-[#C98E12] bg-[#F5B82E] px-5 py-4 text-[#181214]">
            <Trazo className="h-8 w-8">{IC.star}</Trazo>
            <div>
              <p className="titulo-editorial text-4xl font-bold leading-none"><ContadorAnimado valor={aciertos} /></p>
              <p className="mt-1 text-sm font-extrabold">Aciertos en esta visita</p>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <div role="tablist" aria-label="Tipo de ejercicio" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {TIPOS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={activo === t.id}
                onClick={() => { reproducirClic(); setActivo(t.id); }}
                className={`shrink-0 rounded-xl border-2 border-b-4 px-4 py-2 text-base font-extrabold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181214] ${activo === t.id ? "border-[#7A1026] bg-[#B81D38] text-white" : "border-[#E3D8CC] bg-white text-[#3A2E2C] hover:border-[#B81D38]"}`}
              >
                {t.nombre}
              </button>
            ))}
          </div>
          <div className="mt-2 rounded-3xl border-2 border-[#E3D8CC] bg-white p-5 sm:p-6" role="tabpanel">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={activo} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
                <C onAcierto={onAcierto} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
