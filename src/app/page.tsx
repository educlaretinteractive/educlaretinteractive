"use client";

import { LogoClaret } from "@/components/ui";
import Link from "next/link";
import Image from "next/image";
import { Children, useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { EASE_SALIDA } from "@/components/motion/movimiento";
import { EntradaEscalonada, ElementoEscalonado } from "@/components/motion/EntradaEscalonada";
import { Audio, Aventura, Completar, RankedDemo, OpcionMultiple, OrdenarFrase } from "./Demos";

const EJERCICIOS = [
  { id: "opcion", nombre: "Opción múltiple", texto: "Elige la respuesta correcta y lee por qué las otras no lo son." },
  { id: "completar", nombre: "Completar", texto: "Escribe la palabra que falta. Sin pistas visibles, como en un examen." },
  { id: "ordenar", nombre: "Ordenar frase", texto: "Arma la oración tocando las palabras en el orden correcto." },
  { id: "audio", nombre: "Audio", texto: "Escucha una frase en inglés y elige lo que entendiste." },
] as const;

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
  { t: "Ruta por etapas", d: "Avanza por secciones de gramática y desbloquea la siguiente etapa. Si ya dominas una, presenta el examen de salto.", ic: <path d="M4 19l5-7 4 3 7-10M16 5h4v4" /> },
  { t: "Práctica libre", d: "Elige el tema que quieres reforzar y practica sin presión ni calificación.", ic: <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3Z" /> },
  { t: "Panel docente", d: "Crea salones, genera códigos de acceso y sigue el progreso de cada estudiante.", ic: <path d="M3 20h18M6 20V10l6-6 6 6v10M10 20v-5h4v5" /> },
];

function Icono({ children, className = "h-5 w-5" }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

function Revelar({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reducir = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reducir ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.4, ease: EASE_SALIDA }}
    >
      {children}
    </motion.div>
  );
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
        <div className="absolute inset-x-0 bottom-5 mx-auto h-1 w-32 overflow-hidden rounded-full bg-[#7a1830]/15">
          <motion.div className="h-full origin-left rounded-full bg-[#7a1830]" style={{ scaleX: scrollYProgress }} />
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
    <div className="bg-[#faf7f8] text-duo-ink dark:bg-[#08090D] dark:text-white">
      <BarraScroll />
      <section ref={heroRef} className="bg-[#3A0611] text-white">
        <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <LogoClaret className="h-10 w-10" />
            <p className="text-sm font-semibold leading-tight">
              EduClaret Interactive
              <span className="block text-xs font-normal text-[#D9A075]">Colegio Claret</span>
            </p>
          </div>
          <Link href={destino} className="rounded-2xl border border-white/30 px-4 py-2 text-sm font-medium transition-colors hover:bg-white/10">
            {sesion ? "Continuar" : "Entrar"}
          </Link>
        </header>

        <div className="mx-auto grid max-w-6xl gap-12 px-6 pb-20 pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-28 lg:pt-20">
          <EntradaEscalonada>
            <ElementoEscalonado>
              <h1 className="titulo-editorial text-4xl font-bold leading-[1.1] sm:text-5xl lg:text-6xl">
                ¡Aprende inglés jugando, a tu ritmo!
              </h1>
            </ElementoEscalonado>
            <ElementoEscalonado>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-[#EBD3D9]">
                Para todo el Colegio Claret, de primero a once. Retos cortos, te explicamos cada respuesta al instante y compites con tu salón.
              </p>
            </ElementoEscalonado>
            <ElementoEscalonado>
              <div className="mt-6 flex flex-wrap gap-2 text-sm">
                {["Aprende jugando", "Explicación al instante", "Compite con tu salón"].map((t) => (
                  <span key={t} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[#F6E3D0]"><span className="h-1.5 w-1.5 rounded-full bg-[#E9B94B]" />{t}</span>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={destino} className="rounded-full bg-[#E9B94B] px-8 py-4 text-base font-bold text-[#2a0710] shadow-[0_4px_0_0_#b8862a] transition hover:-translate-y-0.5 hover:bg-[#f1c660] active:translate-y-0.5 active:shadow-none">
                  {sesion ? "Continuar mi ruta" : "Crear cuenta"}
                </Link>
                {!sesion && (
                  <Link href="/login" className="rounded-full border border-white/40 px-8 py-4 text-base font-medium transition-colors hover:bg-white/10">
                    Ya tengo cuenta
                  </Link>
                )}
              </div>
              {!sesion && <p className="mt-4 text-sm text-[#cfa9b4]">Necesitas el código de acceso que te da tu docente.</p>}
            </ElementoEscalonado>
          </EntradaEscalonada>

          <motion.div style={{ y: heroY }}>
          <motion.div
            initial={reducir ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.25, ease: EASE_SALIDA }}
            className="relative mt-10 rounded-3xl bg-[#faf7f8] p-6 text-duo-ink shadow-[0_6px_0_0_#E9B94B] sm:p-8"
          >
            <motion.div
              className="absolute -top-9 right-5 rounded-2xl bg-white p-1.5 shadow-[0_4px_0_0_#E9B94B] sm:-top-10 sm:right-8"
              animate={reducir ? undefined : { y: [0, -7, 0], rotate: [-2, 2, -2] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            >
              <Image src="/colegio-escudo.jpg" alt="Escudo del Colegio Claret" width={930} height={1040} className="h-16 w-auto rounded-xl sm:h-20" />
            </motion.div>
            <p className="mb-4 max-w-[60%] text-sm font-semibold text-[#7a1830]">¡Pruébalo ahora! Completa la oración</p>
            <OpcionMultiple inicio onResultado={() => {}} />
          </motion.div>
          </motion.div>
        </div>
      </section>

      <section className="border-b border-duo-line dark:border-white/10">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 py-8 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-10">
          <div>
            <p className="text-base font-semibold">Hay retos para cada grado</p>
            <p className="mt-1 text-sm text-duo-muted dark:text-[#A28E96]">Toca tu grado para ver qué vas a practicar.</p>
          </div>
          <div>
            <div role="radiogroup" aria-label="Grado" className="flex flex-wrap gap-2">
              {GRADOS.map((g) => {
                const sel = g === grado;
                return (
                  <motion.button
                    key={g}
                    type="button"
                    role="radio"
                    aria-checked={sel}
                    aria-label={`Grado ${g}`}
                    onClick={() => setGrado(g)}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.92 }}
                    className={`relative flex h-11 w-11 items-center justify-center rounded-full text-base font-bold shadow-sm transition-colors ${sel ? "text-white" : g <= 5 ? "bg-[#FBE7A8] text-[#5c3f00]" : g <= 9 ? "bg-[#F3C9CF] text-[#7a1830]" : "bg-[#e7c9d0] text-[#5a0f22]"}`}
                  >
                    {sel && (
                      <motion.span
                        layoutId="pildora-grado"
                        className="absolute inset-0 rounded-full bg-[#7a1830] shadow-[0_0_0_3px_#E9B94B,0_0_18px_rgba(233,185,75,0.6)]"
                        transition={{ type: "spring", stiffness: 420, damping: 30 }}
                      />
                    )}
                    <span className="relative">{g}°</span>
                  </motion.button>
                );
              })}
            </div>
            <div className="mt-4 min-h-[5.5rem] rounded-2xl border border-duo-line bg-white p-4 dark:border-white/10 dark:bg-white/5" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={grado}
                  initial={reducir ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: EASE_SALIDA }}
                >
                  <p className="text-sm font-semibold text-[#7a1830] dark:text-[#D9A075]">{grado}° grado · {infoGrado(grado).nivel}</p>
                  <p className="mt-1 text-sm">{infoGrado(grado).temas}</p>
                  <p className="mt-1 text-xs text-duo-muted dark:text-[#A28E96]">Ejercicios: {infoGrado(grado).ej}</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <Revelar className="max-w-2xl">
          <h2 className="titulo-editorial text-3xl font-bold leading-tight sm:text-4xl">Elige un tipo de ejercicio y pruébalo</h2>
          <p className="mt-4 text-duo-muted dark:text-[#A28E96]">
            Son los mismos que usarás dentro de la plataforma. No necesitas cuenta para probarlos.
          </p>
        </Revelar>

        <Revelar className="mt-10 grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <div role="tablist" aria-label="Tipos de ejercicio" className="flex flex-col gap-1">
            {EJERCICIOS.map((e) => (
              <motion.button
                key={e.id}
                role="tab"
                aria-selected={activo === e.id}
                onClick={() => setActivo(e.id)}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                className={`relative flex items-start gap-4 rounded-2xl border px-4 py-4 text-left transition-shadow ${activo === e.id ? "border-[#7a1830]/40 shadow-[0_4px_0_0_#7a1830]" : "border-duo-line shadow-[0_2px_0_0_#eadde0] hover:shadow-[0_5px_0_0_#eadde0] dark:border-white/10"}`}
              >
                {activo === e.id && (
                  <motion.span
                    layoutId="pestana-ejercicio"
                    className="absolute inset-0 rounded-2xl bg-[#7a1830]/8"
                    transition={{ duration: 0.25, ease: EASE_SALIDA }}
                  />
                )}
                <span className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${activo === e.id ? "bg-[#7a1830] text-white" : "bg-[#f6e9ec] text-[#7a1830]"}`}>
                  <Icono>{ICONOS[e.id]}</Icono>
                </span>
                <span className="relative">
                  <span className="block text-lg font-semibold">{e.nombre}</span>
                  <span className="mt-1 block text-sm text-duo-muted dark:text-[#A28E96]">{e.texto}</span>
                </span>
              </motion.button>
            ))}
            <p className="mt-4 flex items-center gap-2 px-1 text-sm text-duo-muted" aria-live="polite">
              Aciertos en esta visita:
              <span className="relative inline-flex h-8 min-w-8 items-center justify-center overflow-hidden rounded-full bg-[#fbf3df] px-2 font-bold text-[#7a1830] ring-1 ring-[#E9B94B]">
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

          <div className="rounded-2xl border border-duo-line bg-[#faf7f8] p-6 shadow-[0_2px_0_0_#D9A075] dark:text-duo-ink sm:p-8" role="tabpanel" aria-label={ejercicio.nombre}>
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
            fondo: "bg-white dark:bg-[#10121a]",
            contenido: (
              <>
                <div>
                  <h2 className="titulo-editorial text-2xl font-bold sm:text-4xl">Aventura: aprende dentro de una historia</h2>
                  <p className="mt-4 max-w-md text-duo-muted dark:text-[#A28E96]">
                    Cada reto te pide aplicar la gramática para que la historia siga. Si fallas, lo intentas de nuevo sin perder el hilo.
                  </p>
                </div>
                <Aventura />
              </>
            ),
          },
          {
            fondo: "bg-[#f6e9ec] dark:bg-[#1a1015]",
            contenido: (
              <>
                <div>
                  <h2 className="titulo-editorial text-2xl font-bold sm:text-4xl">Ranked: compite con tu salón</h2>
                  <p className="mt-4 max-w-md text-duo-muted dark:text-[#A28E96]">
                    Gana puntos en cada partida y sube de rango. La tabla se reinicia por periodos para que todos tengan opción.
                  </p>
                </div>
                <RankedDemo />
              </>
            ),
          },
          {
            fondo: "bg-[#faf7f8] dark:bg-[#08090D]",
            contenido: (
              <>
                <figure>
                  <Image src="/colegio-entrada.jpg" alt="Entrada del Colegio Claret en Cali" width={1168} height={440} className="w-full rounded-3xl" />
                  <figcaption className="mt-3 text-sm text-duo-muted dark:text-[#A28E96]">Colegio Claret, Cali. Cra 122 #15-21, vía Pance.</figcaption>
                </figure>
                <div className="flex items-center gap-6">
                  <Image src="/colegio-escudo.jpg" alt="Escudo del Colegio Claret" width={930} height={1040} className="h-40 w-auto rounded-2xl bg-white p-2" />
                  <p className="titulo-editorial text-2xl font-bold leading-snug sm:text-3xl">Ciencia y virtud, ahora también en inglés.</p>
                </div>
              </>
            ),
          },
        ]}
      />

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <Revelar>
            <h2 className="titulo-editorial max-w-sm text-3xl font-bold leading-tight sm:text-4xl">Una ruta clara para cada estudiante.</h2>
          </Revelar>
          <div className="grid gap-4">
            {RUTA.map((r, k) => (
              <motion.div
                key={r.t}
                initial={reducir ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.45, ease: EASE_SALIDA, delay: k * 0.1 }}
                whileHover={{ y: -3 }}
                className="flex gap-4 rounded-2xl border border-duo-line bg-white p-5 shadow-[0_3px_0_0_#eadde0] dark:border-white/10 dark:bg-white/5"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#7a1830] text-white">
                  <Icono className="h-6 w-6">{r.ic}</Icono>
                </span>
                <div>
                  <h3 className="text-lg font-semibold">{r.t}</h3>
                  <p className="mt-1 text-duo-muted dark:text-[#A28E96]">{r.d}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-duo-line dark:border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-14">
          <div>
            <h2 className="titulo-editorial text-2xl font-bold">¿Eres docente?</h2>
            <p className="mt-2 max-w-md text-duo-muted dark:text-[#A28E96]">
              Entra al panel para crear tus salones y ver cómo avanza cada estudiante.
            </p>
          </div>
          <Link href="/login" className="rounded-2xl bg-[#7a1830] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#8f1d38]">
            Entrar al panel
          </Link>
        </div>
      </section>

      <footer className="bg-[#3A0611] px-6 py-8 text-center text-sm text-[#cfa9b4]">EduClaret Interactive, Colegio Claret</footer>
    </div>
  );
}
