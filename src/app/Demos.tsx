"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { EASE_SALIDA } from "@/components/motion/movimiento";

type Props = { onResultado: (ok: boolean) => void };

function Nota({ ok, texto }: { ok: boolean | null; texto: string }) {
  return (
    <div className="mt-4 min-h-12" aria-live="polite">
      <AnimatePresence mode="wait">
        <motion.p
          key={`${ok}-${texto}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: EASE_SALIDA }}
          className={`text-sm leading-relaxed ${
            ok === null ? "text-duo-muted" : ok ? "text-emerald-800" : "text-[#7a1022]"
          }`}
        >
          {texto}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

function clase(estado: "libre" | "ok" | "mal") {
  return `rounded-2xl border px-4 py-4 text-left text-base font-medium transition-colors ${
    estado === "ok"
      ? "border-emerald-700 bg-emerald-50 text-emerald-900"
      : estado === "mal"
        ? "border-[#b42b43] bg-[#fdecef] text-[#7a1022]"
        : "border-duo-line bg-white hover:border-[#b42b43]"
  }`;
}

export function OpcionMultiple({ onResultado }: Props) {
  const ops = [
    { t: "have", ok: false, n: "«have» es presente. Con «would» en la segunda parte, la condición va en pasado." },
    { t: "had", ok: true, n: "Correcto. Segundo condicional: If + pasado simple, would + verbo." },
    { t: "would have", ok: false, n: "«would» solo va en el resultado, no después de «if»." },
  ];
  const [i, setI] = useState<number | null>(null);
  const sel = i === null ? null : ops[i];
  return (
    <div>
      <p className="titulo-editorial text-2xl font-semibold leading-snug">
        If I{" "}
        <span className="inline-block min-w-16 border-b-2 border-[#7a1830] px-1 text-center text-[#7a1830]">
          {sel ? sel.t : " "}
        </span>{" "}
        more time, I would travel more.
      </p>
      <div className="mt-5 grid gap-2">
        {ops.map((o, k) => (
          <motion.button
            key={o.t}
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              setI(k);
              onResultado(o.ok);
            }}
            className={clase(i === k ? (o.ok ? "ok" : "mal") : "libre")}
          >
            {o.t}
          </motion.button>
        ))}
      </div>
      <Nota ok={sel ? sel.ok : null} texto={sel ? sel.n : "Elige una respuesta para ver la explicación."} />
    </div>
  );
}

export function Completar({ onResultado }: Props) {
  const [v, setV] = useState("");
  const [ok, setOk] = useState<boolean | null>(null);
  const revisar = () => {
    const bien = v.trim().toLowerCase() === "has";
    setOk(bien);
    onResultado(bien);
  };
  return (
    <div>
      <p className="titulo-editorial text-2xl font-semibold leading-snug">
        She ______ been studying English since 2022.
      </p>
      <p className="mt-2 text-sm text-duo-muted">Escribe el auxiliar correcto del presente perfecto continuo.</p>
      <form
        className="mt-5 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          revisar();
        }}
      >
        <input
          value={v}
          onChange={(e) => {
            setV(e.target.value);
            setOk(null);
          }}
          placeholder="Tu respuesta"
          aria-label="Tu respuesta"
          className="min-w-0 flex-1 rounded-2xl border border-duo-line bg-white px-4 py-3 text-sm outline-none focus:border-[#7a1830] focus:ring-2 focus:ring-[#7a1830]/20"
        />
        <motion.button
          whileTap={{ scale: 0.97 }}
          className="rounded-2xl bg-[#7a1830] px-6 py-3.5 text-base font-semibold text-white hover:bg-[#8f1d38]"
        >
          Revisar
        </motion.button>
      </form>
      <Nota
        ok={ok}
        texto={
          ok === null
            ? "Escribe la respuesta y pulsa Revisar."
            : ok
              ? "Correcto. «Has been studying»: tercera persona, «has»."
              : "Casi. Con «she» el auxiliar es «has», no «have»."
        }
      />
    </div>
  );
}

const PALABRAS = ["never", "I", "have", "seen", "that", "film", "before"];
const CORRECTA = "I have never seen that film before";
const MEZCLA = ["film", "never", "I", "before", "seen", "have", "that"];

export function OrdenarFrase({ onResultado }: Props) {
  const reducir = useReducedMotion();
  const [elegidas, setElegidas] = useState<string[]>([]);
  const restantes = MEZCLA.filter((p) => !elegidas.includes(p));
  const completa = elegidas.length === PALABRAS.length;
  const ok = completa ? elegidas.join(" ") === CORRECTA : null;
  return (
    <div>
      <p className="text-sm text-duo-muted">Ordena las palabras para formar la oración.</p>
      <div className="mt-4 flex min-h-14 flex-wrap items-center gap-2 border-b-2 border-duo-line pb-3">
        {elegidas.map((p) => (
          <motion.button
            layout={!reducir}
            key={p}
            type="button"
            onClick={() => setElegidas((e) => e.filter((x) => x !== p))}
            className="rounded-2xl border border-[#7a1830] bg-white px-3 py-2 text-sm font-medium text-[#7a1830]"
          >
            {p}
          </motion.button>
        ))}
      </div>
      <div className="mt-4 flex min-h-12 flex-wrap gap-2">
        {restantes.map((p) => (
          <motion.button
            layout={!reducir}
            key={p}
            type="button"
            onClick={() => {
              const n = [...elegidas, p];
              setElegidas(n);
              if (n.length === PALABRAS.length) onResultado(n.join(" ") === CORRECTA);
            }}
            className="rounded-2xl border border-duo-line bg-white px-3 py-2 text-sm font-medium hover:border-[#b42b43]"
          >
            {p}
          </motion.button>
        ))}
      </div>
      <Nota
        ok={ok}
        texto={
          ok === null
            ? "Toca las palabras en orden. Toca una colocada para quitarla."
            : ok
              ? "Correcto. «Never» va entre el auxiliar y el participio."
              : "No es el orden. Pista: sujeto, auxiliar, adverbio, participio."
        }
      />
      {completa && !ok && (
        <button type="button" onClick={() => setElegidas([])} className="text-sm font-medium text-[#7a1830] underline">
          Intentar de nuevo
        </button>
      )}
    </div>
  );
}

export function Audio({ onResultado }: Props) {
  const [sonando, setSonando] = useState(false);
  const [i, setI] = useState<number | null>(null);
  const ops = [
    { t: "She is going to the library.", ok: false },
    { t: "She was going to the library.", ok: true },
    { t: "She has gone to the library.", ok: false },
  ];
  const oir = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance("She was going to the library.");
    u.lang = "en-US";
    u.rate = 0.9;
    u.onstart = () => setSonando(true);
    u.onend = () => setSonando(false);
    u.onerror = () => setSonando(false);
    window.speechSynthesis.speak(u);
  };
  return (
    <div>
      <p className="text-sm text-duo-muted">Escucha la frase y elige lo que oíste.</p>
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={oir}
        className="mt-4 flex items-center gap-3 rounded-2xl bg-[#7a1830] px-6 py-3.5 text-base font-semibold text-white hover:bg-[#8f1d38]"
      >
        <span className="flex h-5 items-end gap-0.5" aria-hidden>
          {[0, 1, 2, 3].map((b) => (
            <motion.span
              key={b}
              className="w-1 rounded-sm bg-[#D9A075]"
              animate={{ height: sonando ? [6, 18, 8, 16, 6] : 6 }}
              transition={{ duration: 0.9, repeat: sonando ? Infinity : 0, delay: b * 0.1 }}
            />
          ))}
        </span>
        Escuchar
      </motion.button>
      <div className="mt-4 grid gap-2">
        {ops.map((o, k) => (
          <button
            key={o.t}
            type="button"
            onClick={() => {
              setI(k);
              onResultado(o.ok);
            }}
            className={clase(i === k ? (o.ok ? "ok" : "mal") : "libre")}
          >
            {o.t}
          </button>
        ))}
      </div>
      <Nota
        ok={i === null ? null : ops[i].ok}
        texto={
          i === null
            ? "Pulsa Escuchar y elige una opción."
            : ops[i].ok
              ? "Correcto. Era pasado continuo: «was going»."
              : "Escucha otra vez: el verbo está en pasado."
        }
      />
    </div>
  );
}
