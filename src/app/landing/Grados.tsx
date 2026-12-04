"use client";

import { useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { reproducirAcierto, reproducirClic, reproducirError } from "@/lib/sonido";
import { Explicacion, Opcion, RESORTE, Sacudir, type EstadoOpcion } from "./compartido";

type Banda = { nivel: string; temas: string[]; q: string; opts: string[]; ok: string; por: string };

function banda(g: number): Banda {
  if (g <= 3)
    return { nivel: "Primeros pasos", temas: ["Saludos y colores", "Números y familia", "Verb to be"], q: "I ___ a student.", opts: ["am", "is", "are"], ok: "am", por: "Con I usamos am: I am a student." };
  if (g <= 5)
    return { nivel: "Básico", temas: ["Rutinas diarias", "Presente simple", "Can y there is/are"], q: "She ___ up at six.", opts: ["get", "gets", "getting"], ok: "gets", por: "Con she el presente simple lleva -s: gets." };
  if (g <= 7)
    return { nivel: "Intermedio inicial", temas: ["Pasado simple", "Presente continuo", "Comparativos"], q: "Yesterday we ___ to the park.", opts: ["go", "went", "gone"], ok: "went", por: "Go es irregular: su pasado es went." };
  if (g <= 9)
    return { nivel: "Intermedio", temas: ["Presente perfecto", "Modales", "Condicional tipo 1"], q: "I have never ___ that film.", opts: ["saw", "seen", "see"], ok: "seen", por: "Después de have usamos el participio: seen." };
  return { nivel: "Avanzado", temas: ["Condicionales 2 y 3", "Voz pasiva", "Reported speech"], q: "If I ___ more time, I would travel.", opts: ["had", "have", "will have"], ok: "had", por: "Condicional tipo 2: if + pasado simple, would + verbo." };
}

const GRADOS = Array.from({ length: 11 }, (_, i) => i + 1);

export function Grados({ onAcierto }: { onAcierto: () => void }) {
  const [grado, setGrado] = useState(11);
  const [elegida, setElegida] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [contados, setContados] = useState<Record<string, boolean>>({});
  const b = banda(grado);
  const ok = elegida === b.ok;

  const cambiar = (g: number) => {
    reproducirClic();
    setGrado(g);
    setElegida(null);
  };
  const responder = (o: string) => {
    setElegida(o);
    setIntento((n) => n + 1);
    if (o === b.ok) {
      reproducirAcierto();
      if (!contados[b.nivel]) {
        setContados((c) => ({ ...c, [b.nivel]: true }));
        onAcierto();
      }
    } else reproducirError();
  };
  const estado = (o: string): EstadoOpcion => (elegida === o ? (ok ? "ok" : "mal") : ok ? "off" : "idle");

  return (
    <section className="bg-[#5C0A1B] py-16 text-[#FAF7F2] lg:py-24" aria-labelledby="t-grados">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
        <div>
          <h2 id="t-grados" className="titulo-editorial text-4xl font-bold leading-tight sm:text-5xl">¿En qué grado vas?</h2>
          <p className="mt-4 max-w-sm text-lg font-semibold leading-relaxed text-[#F1D9DE]">
            Cada grado trabaja temas distintos. Elige el tuyo y mira qué vas a practicar.
          </p>
        </div>

        <div className="min-w-0">
          <LayoutGroup id="grados">
            <div role="tablist" aria-label="Grado" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {GRADOS.map((g) => {
                const activo = g === grado;
                return (
                  <button
                    key={g}
                    role="tab"
                    aria-selected={activo}
                    onClick={() => cambiar(g)}
                    className={`relative shrink-0 rounded-full border-2 px-4 py-2 text-base font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${activo ? "border-[#F5B82E] text-[#181214]" : "border-[#8A2A3D] text-[#FAF7F2] hover:bg-[#7A1026]"}`}
                  >
                    {activo && <motion.span layoutId="pastilla-grado" transition={RESORTE} className="absolute inset-0 rounded-full bg-[#F5B82E]" />}
                    <span className="relative">{g}°</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>

          <div className="mt-4 rounded-3xl bg-[#FAF7F2] p-5 text-[#181214] sm:p-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={b.nivel} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
                <p className="text-sm font-extrabold text-[#B81D38]">{grado}° · {b.nivel}</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {b.temas.map((t) => (
                    <li key={t} className="rounded-lg bg-[#FFF1D0] px-3 py-1 text-sm font-bold text-[#5C0A1B]">{t}</li>
                  ))}
                </ul>
                <p className="titulo-editorial mt-5 text-2xl font-semibold">{b.q}</p>
                <Sacudir intento={intento} activo={!!elegida && !ok} className="mt-3 grid gap-2 sm:grid-cols-3">
                  {b.opts.map((o) => (
                    <Opcion key={o} texto={o} estado={estado(o)} onClick={() => responder(o)} />
                  ))}
                </Sacudir>
                <Explicacion visible={!!elegida} ok={ok}>{ok ? `¡Bien! ${b.por}` : "Todavía no. Inténtalo con otra opción."}</Explicacion>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
