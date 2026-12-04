"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Icono, MascotaClaret } from "@/components/ui";
import { AnilloAnimado, BarraAnimada, ContadorAnimado } from "@/components/motion";
import { obtenerActividadCamino } from "@/lib/actividadCamino";
import type { SeccionExtendida } from "@/lib/contenidoExtendido";
import type { Logro } from "@/lib/logros";
import type { ConfiguracionEtapa } from "@/lib/rutaDuolingoClaret";

interface Props {
  primerNombre: string;
  cfg: ConfiguracionEtapa;
  mensajeDelDia: string;
  seccionActual?: SeccionExtendida;
  etapaDesbloqueada: boolean;
  completadasEtapa: number;
  totalEstrellas: number;
  porcentajeEtapa: number;
  bloques: { hechas: number }[];
  bloqueActual: number;
  nivel: number;
  xpEnNivel: number;
  xpTotal: number;
  racha: number;
  diamanticos: number;
  siguienteLogro?: Logro;
  frase: string;
  alVerEtapas: () => void;
  mascotaAnimada: boolean;
  alSaludar: () => void;
}

/**
 * Puesta en escena: a la izquierda, la lección como titular sobre crema dorada;
 * a la derecha, un póster granate cortado en diagonal con las cifras del jugador.
 */
export function HeroDashboard(p: Props) {
  const reducir = useReducedMotion();
  const hayLeccion = Boolean(p.seccionActual) && p.etapaDesbloqueada;
  const actividad = p.seccionActual ? obtenerActividadCamino(p.seccionActual) : null;
  const clave = hayLeccion ? p.seccionActual!.id : `etapa-${p.cfg.etapaNumero}`;

  return (
    <section
      aria-label="Tu próxima lección"
      className="border-b-[6px] border-[#C98E12] bg-[#FFF3CF] dark:bg-[#2B2210] [background-image:radial-gradient(circle_at_0%_0%,#FFE08A_0,transparent_46%)]"
    >
      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Titular */}
        <div className="flex min-w-0 flex-col px-5 py-8 sm:px-8 lg:py-14 lg:pl-10 lg:pr-20">
          <div className="flex items-center gap-3">
            <motion.button
              type="button"
              onClick={p.alSaludar}
              aria-label="Saludar a la mascota"
              whileHover={reducir ? undefined : { rotate: -8, y: -2 }}
              whileTap={reducir ? undefined : { scale: 0.92 }}
              suppressHydrationWarning
              className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-b-4 border-[#C98E12] bg-[#F5B82E]"
            >
              <MascotaClaret className={`h-10 w-10 ${p.mascotaAnimada ? "animar-pop" : ""}`} />
            </motion.button>
            <div className="min-w-0">
              <p className="titulo-editorial text-xl text-[#5C0A1B] dark:text-[#F5B82E]">Hola, {p.primerNombre}</p>
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={p.frase}
                  initial={{ opacity: 0, x: reducir ? 0 : -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reducir ? 0 : 0.2 }}
                  className="text-sm font-bold text-[#5A4A50] dark:text-[#CDBFC4]"
                >
                  {p.frase}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={clave}
              initial={{ opacity: 0, y: reducir ? 0 : 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reducir ? 0 : -10 }}
              transition={{ duration: reducir ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="mt-10 min-w-0 lg:mt-14"
            >
              <p className="text-base font-extrabold text-oro-texto dark:text-[#F5B82E]">
                {hayLeccion
                  ? `Estrella ${p.seccionActual!.numero} de ${p.totalEstrellas} · ${actividad?.etiqueta}`
                  : `Etapa ${p.cfg.etapaNumero} · ${p.cfg.etiquetaNivel}`}
              </p>
              <h1 className="titulo-editorial mt-2 max-w-3xl text-5xl leading-[0.95] tracking-tight text-[#5C0A1B] dark:text-[#FFF3CF] sm:text-6xl lg:text-7xl">
                {hayLeccion ? p.seccionActual!.tema : p.cfg.situacionPrincipal}
              </h1>
              <p className="mt-4 max-w-xl text-lg font-semibold leading-snug text-[#3A2E2C] dark:text-[#CDBFC4]">
                {hayLeccion ? p.seccionActual!.habilidad : p.mensajeDelDia}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {hayLeccion ? (
              <motion.div whileTap={reducir ? undefined : { y: 3 }} suppressHydrationWarning>
                <Link
                  href={`/seccion/${p.seccionActual!.id}`}
                  className="flex min-h-[60px] items-center gap-3 rounded-2xl border-2 border-b-[6px] border-[#5C0A1B] bg-[#B81D38] px-7 text-lg font-extrabold text-white transition hover:bg-[#C9223F] active:translate-y-1 active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181214]"
                >
                  Continuar lección
                  <span className="rounded-lg bg-[#F5B82E] px-2 py-0.5 text-sm text-[#3A0611]">
                    +{p.seccionActual!.xp} XP
                  </span>
                </Link>
              </motion.div>
            ) : null}
            <motion.button
              type="button"
              onClick={p.alVerEtapas}
              whileTap={reducir ? undefined : { y: 3 }}
              suppressHydrationWarning
              className={`min-h-[60px] rounded-2xl border-2 border-b-[6px] px-7 text-lg font-extrabold transition active:translate-y-1 active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#181214] ${
                hayLeccion
                  ? "border-[#E3D8CC] dark:border-[#4A3A40] bg-white dark:bg-[#1F171A] text-[#5C0A1B] dark:text-[#F5B82E] hover:bg-[#FFFBF0] dark:hover:bg-[#2B2210]"
                  : "border-[#5C0A1B] bg-[#B81D38] text-white hover:bg-[#C9223F]"
              }`}
            >
              Ver las 8 etapas
            </motion.button>
          </div>
        </div>

        {/* Póster granate en diagonal */}
        <div
          className="relative flex min-w-0 flex-col justify-center gap-7 bg-[linear-gradient(160deg,#B81D38_0%,#7A1026_55%,#5C0A1B_100%)] px-6 py-9 text-white sm:px-9 lg:py-14 lg:pl-28 lg:pr-10 lg:[clip-path:polygon(14%_0,100%_0,100%_100%,0_100%)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-[#F5B82E]/25 blur-3xl"
          />
          <div className="relative flex items-center gap-5">
            <AnilloAnimado valor={p.xpEnNivel} etiqueta={`Nv ${p.nivel}`} color="#F5B82E" />
            <div className="min-w-0">
              <p className="titulo-editorial text-3xl leading-none">Nivel {p.nivel}</p>
              <p className="mt-1 text-sm font-bold text-white/80">
                {100 - p.xpEnNivel} XP para el nivel {p.nivel + 1}
              </p>
            </div>
          </div>

          <dl className="relative grid grid-cols-3 divide-x-2 divide-white/20 border-y-2 border-white/20">
            {[
              { icono: "fuego" as const, valor: p.racha, texto: p.racha === 1 ? "día de racha" : "días de racha" },
              { icono: "rayo" as const, valor: p.xpTotal, texto: "XP" },
              { icono: "diamante" as const, valor: p.diamanticos, texto: "diamanticos" },
            ].map((d) => (
              <div key={d.texto} className="px-3 py-4 first:pl-0">
                <Icono nombre={d.icono} className="h-5 w-5 text-[#F5B82E]" />
                <dd className="mt-1 text-3xl font-extrabold tabular-nums leading-none text-[#F5B82E]">
                  <ContadorAnimado valor={d.valor} className="cifra-editorial" />
                </dd>
                <dt className="mt-1 text-xs font-bold text-white/75">{d.texto}</dt>
              </div>
            ))}
          </dl>

          <div className="relative">
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <Icono nombre={p.siguienteLogro?.icono ?? "medalla"} className="h-4 w-4 shrink-0 text-[#F5B82E]" />
              <span className="min-w-0 flex-1 truncate">
                {p.siguienteLogro?.nombre ?? "Todos los desafíos completados"}
              </span>
              <span className="shrink-0 tabular-nums text-white/80">
                {p.siguienteLogro ? `${p.siguienteLogro.progreso}/${p.siguienteLogro.meta}` : "✓"}
              </span>
            </div>
            <BarraAnimada
              valor={p.siguienteLogro ? (p.siguienteLogro.progreso / p.siguienteLogro.meta) * 100 : 100}
              color="bg-[#F5B82E]"
              className="mt-2"
            />
          </div>
        </div>
      </div>

      {/* Pista de la etapa: 5 tramos con marcador compartido */}
      <div className="border-t-2 border-[#181214]/10 bg-white/60">
        <div className="mx-auto max-w-[1440px] px-5 py-5 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm font-extrabold text-[#181214] dark:text-[#F4EEF0]">
            <span>{p.cfg.etapaTitulo}</span>
            <span className="tabular-nums text-[#5A4A50] dark:text-[#CDBFC4]">
              {p.completadasEtapa} de {p.totalEstrellas} estrellas · {p.porcentajeEtapa}%
            </span>
          </div>
          <ol
            role="progressbar"
            aria-label="Progreso de la etapa"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={p.porcentajeEtapa}
            className="mt-3 grid grid-cols-5 gap-2"
          >
            {p.bloques.map((b, i) => (
              <li key={i}>
                <div className="h-3.5 overflow-hidden rounded-full border-2 border-[#E3D8CC] dark:border-[#4A3A40] bg-[#F6EBCB] dark:bg-[#2B2210]">
                  <motion.div
                    initial={{ width: reducir ? `${b.hechas * 10}%` : 0 }}
                    animate={{ width: `${b.hechas * 10}%` }}
                    transition={{ duration: reducir ? 0 : 0.6, delay: reducir ? 0 : i * 0.07 }}
                    className={`h-full rounded-full ${b.hechas === 10 ? "bg-[#16A34A]" : "bg-[#F5B82E]"}`}
                  />
                </div>
                <p className="mt-1.5 flex items-center gap-1 text-xs font-bold tabular-nums text-[#5A4A50] dark:text-[#CDBFC4]">
                  {i * 10 + 1}–{i * 10 + 10}
                  {i === p.bloqueActual && p.etapaDesbloqueada && (
                    <motion.span
                      layoutId="hero-aqui"
                      transition={reducir ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 30 }}
                      className="text-[#B81D38] dark:text-[#FF6B83]"
                    >
                      ← aquí
                    </motion.span>
                  )}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
