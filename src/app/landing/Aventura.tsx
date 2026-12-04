"use client";

import { useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { reproducirAcierto, reproducirError } from "@/lib/sonido";
import { BTN_ORO, Explicacion, IC, RESORTE, Sacudir, Trazo } from "./compartido";

const FICHAS = ["find", "found", "will find"];

export function Aventura({ onAcierto }: { onAcierto: () => void }) {
  const reducir = useReducedMotion();
  const [puesta, setPuesta] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [mal, setMal] = useState(false);
  const contado = useRef(false);
  const abierta = puesta === "find";

  const elegir = (f: string) => {
    if (abierta) return;
    setPuesta(f);
    setIntento((n) => n + 1);
    if (f === "find") {
      setMal(false);
      reproducirAcierto();
      if (!contado.current) {
        contado.current = true;
        onAcierto();
      }
    } else {
      setMal(true);
      reproducirError();
      setTimeout(() => setPuesta((p) => (p === f ? null : p)), 750);
    }
  };
  const reiniciar = () => {
    setPuesta(null);
    setMal(false);
  };

  const ficha = (f: string) => `rounded-xl border-2 border-b-4 px-4 py-2 text-base font-extrabold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181214] ${abierta && f === "find" ? "border-[#16A34A] bg-[#E3F6E9] text-[#0B5A27]" : mal && f === puesta ? "border-[#B81D38] bg-[#FDE6EA] text-[#7A1026]" : "border-[#E3D8CC] bg-white text-[#181214] hover:border-[#B81D38]"}`;

  return (
    <section className="bg-[#FFF1D0] py-16 lg:py-24" aria-labelledby="t-aventura">
      <div className="mx-auto max-w-6xl px-4">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-start lg:gap-14">
          <div className="rounded-3xl border-2 border-[#181214] bg-white p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="inline-flex items-center gap-2 rounded-full bg-[#5C0A1B] px-3 py-1.5 text-sm font-extrabold text-[#FFF1D0]">
                <Trazo className="h-4 w-4 text-[#F5B82E]">{IC.book}</Trazo> Aventura
              </p>
              <div className="flex items-center gap-2" role="progressbar" aria-valuemin={0} aria-valuemax={5} aria-valuenow={2} aria-label="Capítulo 2 de 5">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i} className={`h-2.5 w-7 rounded-full ${i < 2 ? "bg-[#B81D38]" : "bg-[#EFE6DC]"}`} />
                ))}
              </div>
            </div>
            <h2 id="t-aventura" className="titulo-editorial mt-5 text-3xl font-bold leading-tight text-[#5C0A1B] sm:text-4xl">Capítulo 2: la puerta cerrada</h2>
            <p className="mt-3 max-w-xl text-base font-semibold leading-relaxed text-[#3A2E2C]">
              Mara llega al final del pasillo. La puerta de la biblioteca vieja está cerrada y la llave debe estar cerca. Completa la frase para abrirla.
            </p>

            <LayoutGroup id="aventura">
              <Sacudir intento={intento} activo={mal} className="mt-6 rounded-2xl bg-[#FAF7F2] p-4 sm:p-5">
                <p className="titulo-editorial flex flex-wrap items-center gap-x-2 gap-y-3 text-xl font-semibold leading-snug sm:text-2xl">
                  If you
                  <span className="inline-flex min-h-11 min-w-28 items-center justify-center rounded-xl border-2 border-dashed border-[#C9BBAE] px-1">
                    {puesta && (
                      <motion.button layoutId={`f-${puesta}`} transition={RESORTE} type="button" onClick={() => !abierta && setPuesta(null)} className={ficha(puesta)}>
                        {puesta}
                      </motion.button>
                    )}
                  </span>
                  the key, the door will open.
                </p>
              </Sacudir>
              <div className="mt-4 flex flex-wrap gap-2.5" aria-label="Opciones">
                {FICHAS.filter((f) => f !== puesta).map((f) => (
                  <motion.button layoutId={`f-${f}`} transition={RESORTE} key={f} type="button" disabled={abierta} onClick={() => elegir(f)} className={ficha(f)}>
                    {f}
                  </motion.button>
                ))}
              </div>
            </LayoutGroup>

            <Explicacion visible={!!puesta && (abierta || mal)} ok={abierta}>
              {abierta
                ? "¡Se abrió! En el condicional tipo 1, después de if usamos presente simple: If you find the key…"
                : "Todavía no. Después de if usamos presente simple, no pasado ni will."}
            </Explicacion>
            {abierta && (
              <button type="button" onClick={reiniciar} className="mt-3 text-sm font-extrabold text-[#B81D38] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181214]">
                Volver a cerrar la puerta
              </button>
            )}
          </div>

          <div className="relative mx-auto w-full max-w-xs lg:mt-10" aria-hidden>
            <div className="relative mx-auto h-64 w-44 overflow-hidden rounded-t-[5rem] border-4 border-[#181214] bg-[#2A1A1E]">
              <motion.div
                className="absolute inset-0 origin-left rounded-t-[4.5rem] bg-[#7A1026]"
                initial={false}
                animate={{ rotateY: abierta ? (reducir ? 0 : -78) : 0, opacity: abierta && reducir ? 0.15 : 1 }}
                transition={{ type: "spring", stiffness: 90, damping: 16 }}
                style={{ transformPerspective: 600 }}
              >
                <div className="absolute inset-x-6 top-10 h-16 rounded-t-3xl border-2 border-[#5C0A1B]" />
                <div className="absolute right-4 top-1/2 h-3 w-3 rounded-full bg-[#F5B82E]" />
              </motion.div>
              <AnimatePresence>
                {abierta && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 -z-0 bg-[#F5B82E]/30" />
                )}
              </AnimatePresence>
            </div>
            <div className={`mx-auto -mt-1 grid h-14 w-14 place-items-center rounded-full border-b-4 ${abierta ? "border-[#0B5A27] bg-[#16A34A] text-white" : "border-[#C98E12] bg-[#F5B82E] text-[#181214]"}`}>
              <Trazo className="h-7 w-7">{abierta ? IC.unlock : IC.lock}</Trazo>
            </div>
            <p className="mt-3 text-center text-sm font-extrabold text-[#5C0A1B]">{abierta ? "Puerta abierta" : "Puerta cerrada"}</p>
          </div>
        </div>
        <div className="mt-8">
          <a href="#ruta" className={BTN_ORO}>Ver la ruta completa</a>
        </div>
      </div>
    </section>
  );
}
