"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Icono } from "@/components/ui";
import { desgloseEjercicios, obtenerActividadCamino } from "@/lib/actividadCamino";
import type { SeccionExtendida } from "@/lib/contenidoExtendido";

/** Ficha de la estrella enfocada: titular a la izquierda, datos de práctica a la derecha. */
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
        initial={{ opacity: 0, y: reducir ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reducir ? 0 : -8 }}
        transition={{ duration: reducir ? 0 : 0.22 }}
        suppressHydrationWarning
        className="grid gap-6 rounded-3xl border-2 border-b-[6px] border-[#181214] bg-white p-6 sm:p-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] dark:border-white/10 dark:bg-[#0E1119]"
      >
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-extrabold text-[#B81D38] dark:text-[#F0A3B0]">
            <Icono nombre={actividad.icono} className="h-4 w-4" />
            Estrella {seccion.numero} · {estado}
          </p>
          <h3 className="titulo-editorial mt-2 text-2xl leading-tight text-[#181214] sm:text-3xl dark:text-white">
            {seccion.titulo}
          </h3>
          <p className="mt-2 text-base font-semibold text-[#5A4A50] dark:text-[#C9B9C0]">
            {seccion.tema}. {seccion.habilidad}.
          </p>
          <p className="mt-4 text-sm font-bold text-[#5A4A50] dark:text-[#A28E96]">
            {seccion.ejercicios.length} ejercicios ·{" "}
            <span className="text-oro-texto dark:text-[#F5B82E]">+{seccion.xp} XP</span> · +2 diamanticos
          </p>
          {desglose.length > 0 && (
            <p className="mt-1 text-sm font-semibold text-[#5A4A50] dark:text-[#A28E96]">
              {desglose.map((d) => `${d.cantidad} ${d.etiqueta.toLowerCase()}`).join(" · ")}
            </p>
          )}
          <div className="mt-6">
            {desbloqueada ? (
              <Link
                href={`/seccion/${seccion.id}`}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-[#5C0A1B] bg-[#B81D38] px-7 text-base font-extrabold text-white transition hover:bg-[#C9223F] active:translate-y-0.5 active:border-b-2"
              >
                Jugar estrella {seccion.numero}
                <Icono nombre="flecha" className="h-5 w-5" />
              </Link>
            ) : (
              <p
                aria-disabled="true"
                className="inline-flex min-h-[52px] items-center rounded-2xl border-2 border-dashed border-[#CFC3B8] px-6 text-sm font-extrabold text-[#8A7A74]"
              >
                Termina la estrella anterior para abrirla
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0 border-t-2 border-[#EFE6DC] pt-5 md:border-l-2 md:border-t-0 md:pl-6 md:pt-0 dark:border-white/10">
          <p className="text-sm font-extrabold text-[#181214] dark:text-white">Ejemplos clave</p>
          <ul className="mt-3 space-y-3">
            {puntos.map((p) => (
              <li key={p.ingles}>
                <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-base font-extrabold text-[#181214] dark:text-white">{p.ingles}</span>
                  <span className="text-sm font-semibold text-[#5A4A50] dark:text-[#A28E96]">{p.espanol}</span>
                </p>
                <p className="line-clamp-1 text-sm italic text-[#6B5A55] dark:text-[#A28E96]">“{p.ejemplo}”</p>
              </li>
            ))}
          </ul>
          {consejo && (
            <p className="mt-4 border-l-4 border-[#F5B82E] pl-3 text-sm font-semibold leading-snug text-[#5A4A50] dark:text-[#C9B9C0]">
              {consejo}
            </p>
          )}
        </div>
      </motion.article>
    </AnimatePresence>
  );
}
