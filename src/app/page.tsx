"use client";

import { LogoClaret } from "@/components/ui";
import Link from "next/link";
import Image from "next/image";
import { Children, useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { EASE_SALIDA } from "@/components/motion/movimiento";
import { EntradaEscalonada, ElementoEscalonado } from "@/components/motion/EntradaEscalonada";
import { Audio, Completar, OpcionMultiple, OrdenarFrase } from "./Demos";

const EJERCICIOS = [
  { id: "opcion", nombre: "Opción múltiple", texto: "Elige la respuesta correcta y lee por qué las otras no lo son." },
  { id: "completar", nombre: "Completar", texto: "Escribe la palabra que falta. Sin pistas visibles, como en un examen." },
  { id: "ordenar", nombre: "Ordenar frase", texto: "Arma la oración tocando las palabras en el orden correcto." },
  { id: "audio", nombre: "Audio", texto: "Escucha una frase en inglés y elige lo que entendiste." },
] as const;

const GRADOS = Array.from({ length: 11 }, (_, i) => i + 1);

const RANKING = [
  ["Valentina R.", 92],
  ["Santiago M.", 81],
  ["Camila P.", 74],
  ["Tú", 58],
] as const;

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
            <Image src="/mascota-claret-owl.png" alt="" width={120} height={120} className="absolute -top-14 right-6 h-auto w-20 sm:w-24" />
            <p className="mb-4 text-sm font-medium text-duo-muted">¡Pruébalo ahora! Completa la oración</p>
            <OpcionMultiple onResultado={() => {}} />
          </motion.div>
          </motion.div>
        </div>
      </section>

      <section className="border-b border-duo-line dark:border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-4 px-6 py-8">
          <p className="text-base font-semibold">Hay retos para cada grado</p>
          <EntradaEscalonada alHacerScroll className="flex flex-wrap gap-2">
            {GRADOS.map((g) => (
              <ElementoEscalonado key={g}>
                <span className={`flex h-11 w-11 items-center justify-center rounded-full text-base font-bold shadow-sm ${g <= 5 ? "bg-[#FBE7A8] text-[#5c3f00]" : g <= 9 ? "bg-[#F3C9CF] text-[#7a1830]" : "bg-[#7a1830] text-white"}`}>
                  {g}°
                </span>
              </ElementoEscalonado>
            ))}
          </EntradaEscalonada>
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
              <button
                key={e.id}
                role="tab"
                aria-selected={activo === e.id}
                onClick={() => setActivo(e.id)}
                className="relative rounded-2xl px-4 py-4 text-left"
              >
                {activo === e.id && (
                  <motion.span
                    layoutId="pestana-ejercicio"
                    className="absolute inset-0 rounded-2xl bg-[#7a1830]/8 ring-1 ring-[#7a1830]/25"
                    transition={{ duration: 0.25, ease: EASE_SALIDA }}
                  />
                )}
                <span className="relative block text-lg font-semibold">{e.nombre}</span>
                <span className="relative mt-1 block text-sm text-duo-muted dark:text-[#A28E96]">{e.texto}</span>
              </button>
            ))}
            <p className="mt-4 px-4 text-sm text-duo-muted" aria-live="polite">
              Aciertos en esta visita: <span className="font-semibold text-[#7a1830]">{aciertos}</span>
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
                <div className="rounded-3xl border border-duo-line bg-[#faf7f8] p-6 text-duo-ink shadow-[0_6px_0_0_#E9B94B]">
                  <p className="text-sm text-duo-muted">Capítulo 2: la puerta cerrada</p>
                  <p className="titulo-editorial mt-2 text-xl font-semibold">«If you ______ the key, the door would open.»</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {["find", "found", "will find"].map((o) => (
                      <span key={o} className="rounded-2xl border border-duo-line bg-white px-4 py-2.5 text-sm font-medium">{o}</span>
                    ))}
                  </div>
                </div>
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
                <ol className="grid gap-3 rounded-3xl border border-duo-line bg-white p-6 text-duo-ink shadow-[0_6px_0_0_#E9B94B]">
                  {RANKING.map(([nombre, pts], i) => (
                    <li key={nombre} className="grid grid-cols-[1.5rem_6.5rem_1fr_2.5rem] items-center gap-3 text-sm">
                      <span className="font-semibold text-duo-muted">{i + 1}</span>
                      <span className={nombre === "Tú" ? "font-semibold text-[#7a1830]" : "font-medium"}>{nombre}</span>
                      <span className="h-2.5 overflow-hidden rounded-full bg-[#eadde0]">
                        <motion.span
                          className={`block h-full rounded-full ${nombre === "Tú" ? "bg-[#D9A075]" : "bg-[#7a1830]"}`}
                          initial={reducir ? false : { width: 0 }}
                          whileInView={{ width: `${pts}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.8, delay: i * 0.1, ease: EASE_SALIDA }}
                        />
                      </span>
                      <span className="text-right tabular-nums text-duo-muted">{pts}</span>
                    </li>
                  ))}
                </ol>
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
          <EntradaEscalonada alHacerScroll>
            <dl className="divide-y divide-duo-line dark:divide-white/10">
              {[
                ["Ruta por etapas", "Avanza por secciones de gramática y desbloquea la siguiente etapa. Si ya dominas una, presenta el examen de salto."],
                ["Práctica libre", "Elige el tema que quieres reforzar y practica sin presión ni calificación."],
                ["Panel docente", "Crea salones, genera códigos de acceso y sigue el progreso de cada estudiante."],
              ].map(([t, d]) => (
                <ElementoEscalonado key={t}>
                  <div className="grid gap-1 py-5 sm:grid-cols-[10rem_1fr] sm:gap-6">
                    <dt className="font-semibold">{t}</dt>
                    <dd className="text-duo-muted dark:text-[#A28E96]">{d}</dd>
                  </div>
                </ElementoEscalonado>
              ))}
            </dl>
          </EntradaEscalonada>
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
