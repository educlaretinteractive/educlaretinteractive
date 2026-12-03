"use client";

import { LogoClaret } from "@/components/ui";
import Link from "next/link";
import Image from "next/image";
import { Children, useEffect, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { EASE_SALIDA } from "@/components/motion/movimiento";
import { EntradaEscalonada, ElementoEscalonado } from "@/components/motion/EntradaEscalonada";
import { Audio, Aventura, Completar, RankedDemo, OpcionMultiple, OrdenarFrase } from "./Demos";

const EJERCICIOS = [
  { id: "opcion", nombre: "Opción múltiple", texto: "Elige la respuesta correcta y lee por qué las otras no lo son.", c: "#58CC02", cd: "#46A302", ct: "#EDFBDD", tx: "#fff" },
  { id: "completar", nombre: "Completar", texto: "Escribe la palabra que falta. Sin pistas visibles, como en un examen.", c: "#12B3A8", cd: "#0C8A82", ct: "#DDF6F4", tx: "#fff" },
  { id: "ordenar", nombre: "Ordenar frase", texto: "Arma la oración tocando las palabras en el orden correcto.", c: "#FFC41F", cd: "#D99E00", ct: "#FFF4D0", tx: "#3b2a00" },
  { id: "audio", nombre: "Audio", texto: "Escucha una frase en inglés y elige lo que entendiste.", c: "#B3122F", cd: "#7E0C20", ct: "#FBE3E8", tx: "#fff" },
] as const;

const BANDAS = [
  { c: "#58CC02", cd: "#46A302", ct: "#EDFBDD" },
  { c: "#12B3A8", cd: "#0C8A82", ct: "#DDF6F4" },
  { c: "#FFC41F", cd: "#D99E00", ct: "#FFF4D0" },
  { c: "#B3122F", cd: "#7E0C20", ct: "#FBE3E8" },
  { c: "#7A1830", cd: "#4C0C1C", ct: "#F3E1E6" },
];
const banda = (g: number) => BANDAS[g <= 3 ? 0 : g <= 5 ? 1 : g <= 7 ? 2 : g <= 9 ? 3 : 4];
const BTN = "inline-flex items-center justify-center rounded-2xl px-8 py-3.5 text-base font-bold transition active:translate-y-1 active:shadow-none";
const BTN_ROJO = BTN + " bg-[#B3122F] text-white shadow-[0_4px_0_0_#7E0C20] hover:bg-[#c4163a]";
const BTN_BORDE = BTN + " border-2 border-[#E5E5E5] bg-white text-[#B3122F] shadow-[0_4px_0_0_#E5E5E5] hover:bg-[#f7f7f7]";

const GRADOS = Array.from({ length: 11 }, (_, i) => i + 1);

function infoGrado(g: number) {
  if (g <= 3) return { nivel: "Primeros pasos", temas: "Saludos, colores, números y familia", ej: "Opción múltiple y audio" };
  if (g <= 5) return { nivel: "Básico", temas: "Rutina diaria, presente simple y verbo to be", ej: "Completar y ordenar frases" };
  if (g <= 7) return { nivel: "Intermedio inicial", temas: "Pasado simple, comparativos y futuro con will", ej: "Los cuatro tipos de ejercicio" };
  if (g <= 9) return { nivel: "Intermedio", temas: "Presente perfecto, condicionales y voz pasiva", ej: "Los cuatro tipos y Aventura" };
  return { nivel: "Avanzado", temas: "Segundo y tercer condicional, reported speech y preparación para el examen", ej: "Ranked y examen de salto" };
}

const ICONOS: Record<string, ReactNode> = {
  opcion: <path d="M5 6h14M5 12h14M5 18h9M3 6h.01M3 12h.01M3 18h.01" />,
  completar: <path d="M4 7h16M4 17h5M13 17h7M12 11l-1 4 4-1 5-5-3-3-5 5Z" />,
  ordenar: <path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3" />,
  audio: <path d="M4 10v4h4l5 4V6l-5 4H4ZM16.5 9a4 4 0 0 1 0 6M19 7a7 7 0 0 1 0 10" />,
};

const RUTA = [
  { c: "#58CC02", cd: "#46A302", t: "Ruta por etapas", d: "Avanza por secciones de gramática y desbloquea la siguiente etapa. Si ya dominas una, presenta el examen de salto.", ic: <path d="M4 19l5-7 4 3 7-10M16 5h4v4" /> },
  { c: "#FFC41F", cd: "#D99E00", t: "Práctica libre", d: "Elige el tema que quieres reforzar y practica sin presión ni calificación.", ic: <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3Z" /> },
  { c: "#12B3A8", cd: "#0C8A82", t: "Panel docente", d: "Crea salones, genera códigos de acceso y sigue el progreso de cada estudiante.", ic: <path d="M3 20h18M6 20V10l6-6 6 6v10M10 20v-5h4v5" /> },
];

function Icono({ children, className = "h-5 w-5" }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

function Revelar({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}

type Panel = { fondo: string; contenido: ReactNode };

function PanelDeslizante({ p, i, n, progreso }: { p: Panel; i: number; n: number; progreso: MotionValue<number> }) {
  const paso = 1 / (n - 1);
  const c = i * paso;
  const primero = i === 0;
  const ultimo = i === n - 1;
  const e0 = Math.max(c - paso * 0.55, 0);
  const e1 = Math.max(c - paso * 0.1, 0.001);
  const s0 = Math.min(c + paso * 0.1, 0.998);
  const s1 = Math.min(c + paso * 0.55, 1);
  const op = useTransform(
    progreso,
    primero ? [s0, s1] : ultimo ? [e0, e1] : [e0, e1, s0, s1],
    primero ? [1, 0] : ultimo ? [0, 1] : [0, 1, 1, 0],
  );
  const rango = primero ? [0, 1] : [e0, e1];
  const xi = useTransform(progreso, rango, primero ? [0, 0] : [-70, 0]);
  const xd = useTransform(progreso, rango, primero ? [0, 0] : [90, 0]);
  const esc = useTransform(progreso, rango, primero ? [1, 1] : [0.92, 1]);
  const hijos = Children.toArray((p.contenido as ReactElement<{ children: ReactNode }>).props.children);
  return (
    <div className={`${p.fondo} flex h-full shrink-0 items-center`} style={{ width: `${100 / n}%` }}>
      <div className="mx-auto grid w-full max-w-6xl items-center gap-6 px-5 sm:gap-10 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <motion.div style={{ opacity: op, x: xi }}>{hijos[0]}</motion.div>
        <motion.div style={{ opacity: op, x: xd, scale: esc }}>{hijos[1]}</motion.div>
      </div>
    </div>
  );
}

function Deslizante({ paneles }: { paneles: Panel[] }) {
  const reducir = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const n = paneles.length;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], ["0%", `-${((n - 1) * 100) / n}%`]);

  if (reducir)
    return (
      <section>
        {paneles.map((p, i) => (
          <div key={i} className={`${p.fondo} py-16`}>
            <div className="mx-auto grid max-w-6xl gap-8 px-6 lg:grid-cols-2 lg:gap-16">{p.contenido}</div>
          </div>
        ))}
      </section>
    );

  return (
    <section ref={ref} style={{ height: `${n * 100}svh` }}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <motion.div className="flex h-full" style={{ x, width: `${n * 100}%` }}>
          {paneles.map((p, i) => (
            <PanelDeslizante key={i} p={p} i={i} n={n} progreso={scrollYProgress} />
          ))}
        </motion.div>
        <div className="absolute inset-x-0 bottom-5 mx-auto h-1 w-32 overflow-hidden rounded-full bg-black/15">
          <motion.div className="h-full origin-left rounded-full bg-black/55" style={{ scaleX: scrollYProgress }} />
        </div>
      </div>
    </section>
  );
}

function BarraScroll() {
  const { scrollYProgress } = useScroll();
  return <motion.div className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-[#E9B94B]" style={{ scaleX: scrollYProgress }} />;
}

function Demo({ id, onResultado }: { id: string; onResultado: (ok: boolean) => void }) {
  if (id === "completar") return <Completar onResultado={onResultado} />;
  if (id === "ordenar") return <OrdenarFrase onResultado={onResultado} />;
  if (id === "audio") return <Audio onResultado={onResultado} />;
  return <OpcionMultiple onResultado={onResultado} />;
}

export default function Inicio() {
  const [sesion, setSesion] = useState(false);
  const [activo, setActivo] = useState<string>("opcion");
  const [aciertos, setAciertos] = useState(0);
  const [grado, setGrado] = useState(11);
  const reducir = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroP } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(heroP, [0, 1], [0, reducir ? 0 : -70]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesion(!!data.session));
  }, []);

  const ejercicio = EJERCICIOS.find((e) => e.id === activo) ?? EJERCICIOS[0];
  const destino = sesion ? "/dashboard" : "/login";

  return (
    <div className="landing bg-white text-[#3c3c3c]">
      <BarraScroll />
      <section ref={heroRef}>
        <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <LogoClaret className="h-11 w-11" />
            <p className="titulo-editorial text-xl font-semibold leading-none text-[#B3122F]">
              EduClaret
              <span className="mt-1 block text-xs font-medium text-[#777]">Colegio Claret</span>
            </p>
          </div>
          <Link href={destino} className="rounded-2xl border-2 border-[#E5E5E5] px-5 py-2 text-sm font-bold text-[#B3122F] shadow-[0_3px_0_0_#E5E5E5] transition hover:bg-[#f7f7f7] active:translate-y-0.5 active:shadow-none">
            {sesion ? "Continuar" : "Entrar"}
          </Link>
        </header>

        <div className="mx-auto grid max-w-6xl gap-12 px-5 pb-16 pt-8 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-14 lg:pb-24 lg:pt-14">
          <EntradaEscalonada>
            <ElementoEscalonado>
              <h1 className="titulo-editorial text-[2.6rem] font-semibold leading-[1.08] text-[#3c3c3c] sm:text-6xl">
                Aprende inglés jugando, a tu ritmo
              </h1>
            </ElementoEscalonado>
            <ElementoEscalonado>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-[#6b6b6b]">
                Para todo el Colegio Claret, de primero a once. Retos cortos, respuestas explicadas al instante y un ranking con tu salón.
              </p>
            </ElementoEscalonado>
            <ElementoEscalonado>
              <div className="mt-8 flex max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row">
                <Link href={destino} className={BTN_ROJO}>
                  {sesion ? "Continuar mi ruta" : "Crear cuenta"}
                </Link>
                {!sesion && (
                  <Link href="/login" className={BTN_BORDE}>
                    Ya tengo cuenta
                  </Link>
                )}
              </div>
              {!sesion && <p className="mt-4 text-sm text-[#777]">Necesitas el código de acceso que te da tu docente.</p>}
            </ElementoEscalonado>
          </EntradaEscalonada>

          <motion.div style={{ y: heroY }}>
            <motion.div
              initial={reducir ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.25, ease: EASE_SALIDA }}
              className="relative mt-10 rounded-3xl border-2 border-[#E5E5E5] bg-white p-6 shadow-[0_5px_0_0_#E5E5E5] sm:p-8"
            >
              <motion.div
                className="absolute -top-10 right-5 flex h-24 w-24 items-center justify-center rounded-full bg-[#FFC41F] shadow-[0_5px_0_0_#D99E00] sm:right-8 sm:h-28 sm:w-28"
                animate={reducir ? undefined : { y: [0, -8, 0], rotate: [-3, 3, -3] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              >
                <Image src="/colegio-escudo.jpg" alt="Escudo del Colegio Claret" width={930} height={1040} className="h-[4.5rem] w-auto rounded-lg sm:h-20" />
              </motion.div>
              <p className="mb-4 max-w-[55%] text-base font-bold text-[#B3122F]">Completa la oración</p>
              <OpcionMultiple inicio onResultado={() => {}} />
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section className="border-y-2 border-[#E5E5E5] bg-[#f7f7f7]">
        <div className="mx-auto max-w-3xl px-5 py-14 text-center sm:px-6">
          <h2 className="titulo-editorial text-3xl font-semibold sm:text-4xl">Hay retos para cada grado</h2>
          <p className="mt-2 text-[#6b6b6b]">Toca tu grado y mira qué vas a practicar.</p>
          <div role="radiogroup" aria-label="Grado" className="mx-auto mt-8 flex max-w-xl flex-wrap justify-center gap-x-3 gap-y-5">
            {GRADOS.map((g) => {
              const sel = g === grado;
              const b = banda(g);
              return (
                <motion.button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  aria-label={`Grado ${g}`}
                  onClick={() => setGrado(g)}
                  whileHover={{ y: -3 }}
                  whileTap={{ y: 3 }}
                  animate={{ scale: sel ? 1.18 : 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 22 }}
                  style={{ backgroundColor: b.c, boxShadow: sel ? `0 5px 0 0 ${b.cd}, 0 0 0 5px ${b.ct}, 0 0 0 7px ${b.c}` : `0 5px 0 0 ${b.cd}`, color: g >= 6 && g <= 7 ? "#3b2a00" : "#fff" }}
                  className={`titulo-editorial flex h-14 w-14 items-center justify-center rounded-full text-lg font-semibold odd:translate-y-3 ${sel ? "z-10" : ""}`}
                >
                  {g}°
                </motion.button>
              );
            })}
          </div>
          <div className="mt-10 min-h-[7rem] rounded-2xl border-2 bg-white p-5 text-left" style={{ borderColor: banda(grado).c }} aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={grado}
                initial={reducir ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: EASE_SALIDA }}
              >
                <p className="titulo-editorial text-lg font-semibold" style={{ color: banda(grado).cd }}>{grado}° grado: {infoGrado(grado).nivel}</p>
                <p className="mt-1">{infoGrado(grado).temas}</p>
                <p className="mt-1 text-sm text-[#777]">Ejercicios: {infoGrado(grado).ej}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-20">
        <Revelar className="max-w-2xl">
          <h2 className="titulo-editorial text-3xl font-semibold leading-tight sm:text-4xl">Elige un tipo de ejercicio y pruébalo</h2>
          <p className="mt-3 text-[#6b6b6b]">Son los mismos que usarás dentro de la plataforma. No necesitas cuenta.</p>
        </Revelar>

        <Revelar className="mt-10 grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <div role="tablist" aria-label="Tipos de ejercicio" className="flex flex-col gap-3">
            {EJERCICIOS.map((e) => {
              const on = activo === e.id;
              return (
                <motion.button
                  key={e.id}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setActivo(e.id)}
                  whileHover={{ y: -2 }}
                  whileTap={{ y: 2 }}
                  style={{ "--c": e.c, "--ct": e.ct } as CSSProperties}
                  className={`flex items-center gap-4 rounded-2xl border-2 px-4 py-3.5 text-left transition-colors ${on ? "border-[var(--c)] bg-[var(--ct)] shadow-[0_4px_0_0_var(--c)]" : "border-[#E5E5E5] bg-white shadow-[0_4px_0_0_#E5E5E5]"}`}
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: e.c, color: e.tx, boxShadow: `0 3px 0 0 ${e.cd}` }}>
                    <Icono className="h-6 w-6">{ICONOS[e.id]}</Icono>
                  </span>
                  <span>
                    <span className="titulo-editorial block text-lg font-semibold">{e.nombre}</span>
                    <span className="mt-0.5 block text-sm text-[#6b6b6b]">{e.texto}</span>
                  </span>
                </motion.button>
              );
            })}
            <p className="mt-2 flex items-center gap-2 px-1 text-sm text-[#6b6b6b]" aria-live="polite">
              Aciertos en esta visita:
              <span className="relative inline-flex h-9 min-w-9 items-center justify-center overflow-hidden rounded-full bg-[#FFC41F] px-2 font-bold text-[#3b2a00] shadow-[0_3px_0_0_#D99E00]">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={aciertos}
                    initial={reducir ? false : { y: 16, opacity: 0, scale: 1.4 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    exit={{ y: -16, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 400, damping: 22 }}
                  >
                    {aciertos}
                  </motion.span>
                </AnimatePresence>
              </span>
            </p>
          </div>

          <div className="rounded-3xl border-2 border-[#E5E5E5] bg-white p-6 shadow-[0_5px_0_0_#E5E5E5] sm:p-8" role="tabpanel" aria-label={ejercicio.nombre}>
            <AnimatePresence mode="wait">
              <motion.div
                key={activo}
                initial={reducir ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: EASE_SALIDA }}
              >
                <Demo id={activo} onResultado={(ok) => ok && setAciertos((a) => a + 1)} />
              </motion.div>
            </AnimatePresence>
          </div>
        </Revelar>
      </section>

      <Deslizante
        paneles={[
          {
            fondo: "bg-[#0B7C74] text-white",
            contenido: (
              <>
                <div>
                  <h2 className="titulo-editorial text-3xl font-semibold leading-tight sm:text-5xl">Aventura: aprende dentro de una historia</h2>
                  <p className="mt-4 max-w-md text-lg text-white/90">
                    Cada reto te pide aplicar la gramática para que la historia siga. Si fallas, lo intentas de nuevo sin perder el hilo.
                  </p>
                </div>
                <Aventura />
              </>
            ),
          },
          {
            fondo: "bg-[#FFC41F] text-[#2b1f00]",
            contenido: (
              <>
                <div>
                  <h2 className="titulo-editorial text-3xl font-semibold leading-tight sm:text-5xl">Ranked: compite con tu salón</h2>
                  <p className="mt-4 max-w-md text-lg">
                    Gana puntos en cada partida y sube de rango. La tabla se reinicia por periodos para que todos tengan opción.
                  </p>
                </div>
                <RankedDemo />
              </>
            ),
          },
          {
            fondo: "bg-[#B3122F] text-white",
            contenido: (
              <>
                <figure>
                  <Image src="/colegio-entrada.jpg" alt="Entrada del Colegio Claret en Cali" width={1168} height={440} className="w-full rounded-3xl border-4 border-white" />
                  <figcaption className="mt-3 text-sm text-white/85">Colegio Claret, Cali. Cra 122 #15-21, vía Pance.</figcaption>
                </figure>
                <div className="flex items-center gap-6">
                  <Image src="/colegio-escudo.jpg" alt="Escudo del Colegio Claret" width={930} height={1040} className="h-36 w-auto rounded-2xl bg-white p-2 sm:h-40" />
                  <p className="titulo-editorial text-2xl font-semibold leading-snug sm:text-4xl">Ciencia y virtud, ahora también en inglés.</p>
                </div>
              </>
            ),
          },
        ]}
      />

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-20">
        <h2 className="titulo-editorial mx-auto max-w-xl text-center text-3xl font-semibold leading-tight sm:text-4xl">Una ruta clara para cada estudiante</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {RUTA.map((r) => (
            <motion.div
              key={r.t}
              whileHover={{ y: -3 }}
              className="rounded-3xl border-2 border-[#E5E5E5] bg-white p-6 shadow-[0_4px_0_0_#E5E5E5]"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full text-white" style={{ backgroundColor: r.c, boxShadow: `0 4px 0 0 ${r.cd}`, color: r.c === "#FFC41F" ? "#3b2a00" : "#fff" }}>
                <Icono className="h-7 w-7">{r.ic}</Icono>
              </span>
              <h3 className="titulo-editorial mt-5 text-xl font-semibold">{r.t}</h3>
              <p className="mt-2 text-[#6b6b6b]">{r.d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="bg-[#B3122F] px-5 py-14 text-center text-white sm:px-6">
        <h2 className="titulo-editorial text-3xl font-semibold sm:text-4xl">Tu primer reto te está esperando</h2>
        <Link href={destino} className={BTN + " mt-7 bg-[#FFC41F] text-[#3b2a00] shadow-[0_4px_0_0_#D99E00] hover:bg-[#ffd043]"}>
          {sesion ? "Continuar mi ruta" : "Crear cuenta"}
        </Link>
      </section>

      <footer className="px-5 py-8 text-center text-sm text-[#777] sm:px-6">
        <p>EduClaret Interactive, Colegio Claret</p>
        <p className="mt-2">
          ¿Eres docente? <Link href="/login" className="font-bold text-[#B3122F] underline underline-offset-2">Entra al panel</Link> para crear salones y seguir el progreso.
        </p>
        <p className="mt-2"><Link href="/terminos" className="font-bold underline underline-offset-2">Términos y condiciones</Link></p>
      </footer>
    </div>
  );
}
