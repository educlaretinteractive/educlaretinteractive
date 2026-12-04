"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Icono } from "@/components/ui";
import { desgloseEjercicios, obtenerActividadCamino } from "@/lib/actividadCamino";
import type { SeccionExtendida } from "@/lib/contenidoExtendido";

/** Ficha tipo boleto: cabeza dorada, cuerpo blanco y talón perforado con los ejemplos. */
export function DetalleEstrella({
  seccion,
  estado,
  desbloqueada,
}: {
  seccion?: SeccionExtendida;
  estado: string;
  desbloqueada: boolean;
}) {
  const reducir = useReducedMotion();
  if (!seccion) return null;
  const actividad = obtenerActividadCamino(seccion);
  const desglose = desgloseEjercicios(seccion);
  const puntos = seccion.vocabulario.slice(0, 3);
  const consejo = seccion.ejercicios.find((e) => e.explicacion)?.explicacion ?? "";

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.article
        key={seccion.id}
        aria-label={`Detalle de la estrella ${seccion.numero}`}
        initial={{ opacity: 0, y: reducir ? 0 : 14, rotate: reducir ? 0 : -0.6 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        exit={{ opacity: 0, y: reducir ? 0 : -8 }}
        transition={{ duration: reducir ? 0 : 0.24 }}
        suppressHydrationWarning
        className="overflow-hidden rounded-3xl border-2 border-[#181214] dark:border-[#5A474E] bg-white dark:bg-[#1F171A] shadow-[8px_8px_0_#B81D38]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F5B82E] px-6 py-3 text-[#3A0611] sm:px-8">
          <p className="flex items-center gap-2 text-sm font-extrabold">
            <Icono nombre={actividad.icono} className="h-4 w-4" />
            Estrella {seccion.numero} · {actividad.etiqueta}
          </p>
          <p className="text-sm font-extrabold tabular-nums">{estado}</p>
        </div>

        <div className="grid md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="min-w-0 p-6 sm:p-8">
            <h3 className="titulo-editorial text-3xl leading-tight text-[#5C0A1B] dark:text-[#F5B82E] sm:text-4xl">
              {seccion.titulo}
            </h3>
            <p className="mt-2 text-base font-semibold text-[#3A2E2C] dark:text-[#CDBFC4]">
              {seccion.tema}. {seccion.habilidad}.
            </p>
            <p className="mt-4 text-sm font-extrabold text-[#5A4A50] dark:text-[#CDBFC4]">
              {seccion.ejercicios.length} ejercicios ·{" "}
              <span className="text-oro-texto dark:text-[#F5B82E]">+{seccion.xp} XP</span> · +2 diamanticos
            </p>
            {desglose.length > 0 && (
              <p className="mt-1 text-sm font-semibold text-[#5A4A50] dark:text-[#CDBFC4]">
                {desglose.map((d) => `${d.cantidad} ${d.etiqueta.toLowerCase()}`).join(" · ")}
              </p>
            )}
            <div className="mt-6">
              {desbloqueada ? (
                <motion.div whileTap={reducir ? undefined : { y: 3 }} className="inline-block" suppressHydrationWarning>
                  <Link
                    href={`/seccion/${seccion.id}`}
                    className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 border-b-[6px] border-[#5C0A1B] bg-[#B81D38] px-7 text-base font-extrabold text-white transition hover:bg-[#C9223F] active:translate-y-1 active:border-b-2"
                  >
                    Jugar estrella {seccion.numero}
                    <Icono nombre="flecha" className="h-5 w-5" />
                  </Link>
                </motion.div>
              ) : (
                <p
                  aria-disabled="true"
                  className="inline-flex min-h-[52px] items-center rounded-2xl border-2 border-dashed border-[#CFC3B8] dark:border-[#4A3A40] px-6 text-sm font-extrabold text-[#8A7A74] dark:text-[#9A8A90]"
                >
                  Termina la estrella anterior para abrirla
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0 border-t-2 border-dashed border-[#CFC3B8] dark:border-[#4A3A40] bg-[#FFFBF0] dark:bg-[#241B14] p-6 sm:p-8 md:border-l-2 md:border-t-0">
            <p className="text-sm font-extrabold text-[#181214] dark:text-[#F4EEF0]">Ejemplos clave</p>
            <ul className="mt-3 space-y-3">
              {puntos.map((p) => (
                <li key={p.ingles}>
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="text-base font-extrabold text-[#181214] dark:text-[#F4EEF0]">{p.ingles}</span>
                    <span className="text-sm font-semibold text-[#5A4A50] dark:text-[#CDBFC4]">{p.espanol}</span>
                  </p>
                  <p className="line-clamp-1 text-sm italic text-[#6B5A55] dark:text-[#B8A8AE]">“{p.ejemplo}”</p>
                </li>
              ))}
            </ul>
            {consejo && (
              <p className="mt-4 border-l-4 border-[#F5B82E] pl-3 text-sm font-semibold leading-snug text-[#3A2E2C] dark:text-[#CDBFC4]">
                {consejo}
              </p>
            )}
          </div>
        </div>
      </motion.article>
    </AnimatePresence>
  );
}
