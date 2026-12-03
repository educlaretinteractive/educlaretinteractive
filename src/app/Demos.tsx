"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { EASE_SALIDA } from "@/components/motion/movimiento";

type Props = { onResultado: (ok: boolean) => void };

function Nota({ ok, texto }: { ok: boolean | null; texto: string }) {
  const tono =
    ok === null
      ? "border-transparent text-duo-muted"
      : ok
        ? "border-emerald-600/30 bg-emerald-50 text-emerald-900"
        : "border-[#b42b43]/30 bg-[#fdecef] text-[#7a1022]";
  return (
    <div className="mt-4 min-h-14" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={`${ok}-${texto}`}
          initial={{ opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE_SALIDA }}
          className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm leading-relaxed ${tono}`}
        >
          {ok !== null && (
            <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {ok ? <path d="M4 10.5l4 4 8-9" /> : <path d="M5 5l10 10M15 5L5 15" />}
            </svg>
          )}
          <span>{texto}</span>
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

function clase(estado: "libre" | "ok" | "mal") {
  return `rounded-2xl border px-4 py-4 text-left text-base font-medium transition-colors ${
    estado === "ok"
      ? "border-emerald-600 bg-emerald-50 text-emerald-900 shadow-[0_3px_0_0_#059669]"
      : estado === "mal"
        ? "border-[#b42b43] bg-[#fdecef] text-[#7a1022] shadow-[0_3px_0_0_#b42b43]"
        : "border-duo-line bg-white shadow-[0_3px_0_0_#eadde0] hover:border-[#b42b43]"
  }`;
}

function Opcion({ estado, onClick, children, className = "" }: { estado: "libre" | "ok" | "mal"; onClick: () => void; children: React.ReactNode; className?: string }) {
  const [intento, setIntento] = useState(0);
  return (
    <motion.button
      type="button"
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97, y: 1 }}
      animate={estado === "mal" ? { x: [0, -7, 7, -5, 5, 0] } : { x: 0 }}
      transition={{ duration: 0.4, ease: EASE_SALIDA }}
      key={estado === "mal" ? `mal${intento}` : "n"}
      onClick={() => {
        setIntento((n) => n + 1);
        onClick();
      }}
      className={`${clase(estado)} ${className}`}
    >
      {children}
    </motion.button>
  );
}

export function OpcionMultiple({ onResultado, inicio }: Props & { inicio?: boolean }) {
  const ops = inicio ? [
    { t: "play", ok: false, n: "Con «my brother» (tercera persona) el verbo lleva -s." },
    { t: "plays", ok: true, n: "Correcto. Presente simple, tercera persona: plays." },
    { t: "playing", ok: false, n: "«playing» necesita un auxiliar como «is»." },
  ] : [
    { t: "have", ok: false, n: "«have» es presente. Con «would» en la segunda parte, la condición va en pasado." },
    { t: "had", ok: true, n: "Correcto. Segundo condicional: If + pasado simple, would + verbo." },
    { t: "would have", ok: false, n: "«would» solo va en el resultado, no después de «if»." },
  ];
  const [i, setI] = useState<number | null>(null);
  const sel = i === null ? null : ops[i];
  return (
    <div>
      <p className="titulo-editorial text-2xl font-semibold leading-snug">
        {inicio ? "My brother" : "If I"}{" "}
        <span className="inline-block min-w-16 border-b-2 border-[#7a1830] px-1 text-center text-[#7a1830]">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={sel ? sel.t : "vacio"} className="inline-block" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 26 }}>
              {sel ? sel.t : " "}
            </motion.span>
          </AnimatePresence>
        </span>{" "}
        {inicio ? "football every Saturday." : "more time, I would travel more."}
      </p>
      <div className="mt-5 grid gap-2">
        {ops.map((o, k) => (
          <Opcion
            key={o.t}
            estado={i === k ? (o.ok ? "ok" : "mal") : "libre"}
            onClick={() => {
              setI(k);
              onResultado(o.ok);
            }}
          >
            {o.t}
          </Opcion>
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
          <Opcion
            key={o.t}
            estado={i === k ? (o.ok ? "ok" : "mal") : "libre"}
            onClick={() => {
              setI(k);
              onResultado(o.ok);
            }}
          >
            {o.t}
          </Opcion>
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

export function Aventura() {
  const [i, setI] = useState<number | null>(null);
  const ops = [
    { t: "find", ok: true, n: "Correcto. Primer condicional: If + presente, will + verbo. La puerta se abre." },
    { t: "found", ok: false, n: "«found» es pasado: aquí la puerta aún puede abrirse, así que usamos presente." },
    { t: "will find", ok: false, n: "«will» va en el resultado, no después de «if»." },
  ];
  const abierta = i !== null && ops[i].ok;
  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#e6d3a8] bg-[#fbf3df] p-6 text-duo-ink shadow-[0_6px_0_0_#E9B94B]">
      <span className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-[#7a1830]/25 to-transparent" aria-hidden />
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#7a1830]">Capítulo 2: la puerta cerrada</p>
          <div className="mt-2 flex items-center gap-1.5" role="img" aria-label="Capítulo 2 de 5">
            {[0, 1, 2, 3, 4].map((c) => (
              <span key={c} className={`h-1.5 w-7 rounded-full ${c < 1 ? "bg-[#7a1830]" : "bg-[#e6d3a8]"}`}>
                {c === 1 && (
                  <motion.span
                    className="block h-full rounded-full bg-[#7a1830]"
                    initial={false}
                    animate={{ width: abierta ? "100%" : "35%" }}
                    transition={{ duration: 0.6, ease: EASE_SALIDA }}
                  />
                )}
              </span>
            ))}
          </div>
        </div>
        <svg viewBox="0 0 48 56" className="h-14 w-12 shrink-0" aria-hidden>
          <rect x="4" y="4" width="40" height="50" rx="3" fill={abierta ? "#E9B94B" : "#eadde0"} />
          <motion.rect
            x="4" y="4" width="40" height="50" rx="3" fill="#7a1830"
            style={{ originX: 0 }}
            animate={{ scaleX: abierta ? 0.18 : 1 }}
            transition={{ duration: 0.6, ease: EASE_SALIDA }}
          />
          <motion.circle cx="37" cy="30" r="2" fill="#E9B94B" animate={{ opacity: abierta ? 0 : 1 }} />
        </svg>
      </div>
      <p className="titulo-editorial mt-4 text-xl font-semibold leading-relaxed">
        «If you{" "}
        <span className="relative inline-flex min-h-9 min-w-20 items-center justify-center rounded-lg border-2 border-dashed border-[#7a1830]/50 px-2 align-middle">
          <AnimatePresence mode="popLayout" initial={false}>
            {i !== null && (
              <motion.span
                key={ops[i].t}
                initial={{ opacity: 0, y: -22, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ type: "spring", stiffness: 420, damping: 24 }}
                className={`text-base font-bold ${ops[i].ok ? "text-emerald-700" : "text-[#b42b43]"}`}
              >
                {ops[i].t}
              </motion.span>
            )}
          </AnimatePresence>
        </span>{" "}
        the key, the door will open.»
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {ops.map((o, k) => (
          <Opcion key={o.t} estado={i === k ? (o.ok ? "ok" : "mal") : "libre"} onClick={() => setI(k)} className="px-5 py-2.5 text-sm">
            {o.t}
          </Opcion>
        ))}
      </div>
      <Nota ok={i === null ? null : ops[i].ok} texto={i === null ? "Toca la ficha que completa la frase." : ops[i].ok ? ops[i].n : `${ops[i].n} Prueba otra ficha.`} />
    </div>
  );
}

export function RankedDemo() {
  const reducir = useReducedMotion();
  const [lista, setLista] = useState<[string, number][]>([
    ["Valentina R.", 92], ["Santiago M.", 81], ["Camila P.", 74], ["Tú", 58],
  ]);
  const ordenada = [...lista].sort((a, b) => b[1] - a[1]);
  const puesto = ordenada.findIndex(([n]) => n === "Tú") + 1;
  const jugar = () => setLista((l) => l.map(([n, p]) => (n === "Tú" ? [n, Math.min(100, p + 9)] : [n, p])));
  return (
    <div className="rounded-3xl border border-duo-line bg-white p-6 text-duo-ink shadow-[0_6px_0_0_#E9B94B]">
      <ol className="grid gap-2">
        {ordenada.map(([nombre, pts], i) => (
          <motion.li
            layout={!reducir}
            transition={{ duration: 0.4, ease: EASE_SALIDA }}
            key={nombre}
            className={`grid grid-cols-[1rem_5.2rem_1fr_1.8rem] items-center gap-2 rounded-xl px-2 sm:grid-cols-[1.5rem_6.5rem_1fr_2.5rem] sm:gap-3 py-1.5 text-sm ${nombre === "Tú" ? "bg-[#fbf3df] ring-1 ring-[#E9B94B]/70 shadow-[0_0_18px_rgba(233,185,75,0.45)]" : ""}`}
          >
            <span className="font-semibold text-duo-muted">{i + 1}</span>
            <span className={nombre === "Tú" ? "flex items-center gap-1.5 font-semibold text-[#7a1830]" : "font-medium"}>
              {nombre}
              {nombre === "Tú" && <span className="rounded-full bg-[#7a1830] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">yo</span>}
            </span>
            <span className="h-2.5 overflow-hidden rounded-full bg-[#eadde0]">
              <motion.span
                className={`block h-full rounded-full ${nombre === "Tú" ? "bg-[#D9A075]" : "bg-[#7a1830]"}`}
                initial={reducir ? false : { width: 0 }}
                whileInView={{ width: `${pts}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: EASE_SALIDA, delay: reducir ? 0 : i * 0.08 }}
              />
            </span>
            <span className="text-right tabular-nums text-duo-muted">{pts}</span>
          </motion.li>
        ))}
      </ol>
      <div className="mt-5 flex items-center gap-4">
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={jugar}
          disabled={lista.find(([n]) => n === "Tú")![1] >= 100}
          className="rounded-2xl bg-[#7a1830] px-5 py-3 text-sm font-semibold text-white hover:bg-[#8f1d38] disabled:opacity-50"
        >
          Jugar una ronda
        </motion.button>
        <p className="text-sm text-duo-muted" aria-live="polite">Vas en el puesto {puesto}.</p>
      </div>
    </div>
  );
}
