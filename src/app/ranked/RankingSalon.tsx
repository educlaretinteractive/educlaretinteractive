"use client";
import { motion, useReducedMotion } from "framer-motion";
import { BarraAnimada } from "@/components/motion";

export type FilaSalon = { puesto: number; nombre: string; xp: number; es_yo: boolean };

const PODIO = [
  { puesto: 2, alto: "h-24", bloque: "border-[#8E8A93] bg-[#C9C5CE]", texto: "text-[#2B2830]" },
  { puesto: 1, alto: "h-32", bloque: "border-[#C98E12] bg-[#F5B82E]", texto: "text-[#3A0611]" },
  { puesto: 3, alto: "h-20", bloque: "border-[#8A4A22] bg-[#D08A55]", texto: "text-[#2A130A]" },
] as const;

export function RankingSalon({ filas }: { filas: FilaSalon[] | null }) {
  const reducir = useReducedMotion();
  const hayDatos = !!filas && filas.length >= 2;

  if (!hayDatos) {
    return (
      <section
        aria-labelledby="t-salon"
        className="rounded-3xl border-2 border-duo-line bg-white p-6 shadow-[0_5px_0_var(--color-duo-line)] dark:border-white/10 dark:bg-[#0E1119] dark:shadow-[0_5px_0_rgba(0,0,0,0.35)]"
      >
        <h2 id="t-salon" className="titulo-editorial text-xl text-duo-ink dark:text-white">
          Ranking de tu salón
        </h2>
        <p className="mt-2 max-w-xl text-sm font-semibold text-duo-muted dark:text-[#A28E96]">
          Aparecerá cuando al menos dos compañeros de tu salón tengan XP. Gana XP en las
          secciones y vuelve a mirar.
        </p>
      </section>
    );
  }

  const top = filas.slice(0, 3);
  const max = Math.max(1, ...filas.map((f) => f.xp));
  const yo = filas.find((f) => f.es_yo);

  return (
    <section
      aria-labelledby="t-salon"
      className="rounded-3xl border-2 border-duo-line bg-white p-5 shadow-[0_5px_0_var(--color-duo-line)] sm:p-6 dark:border-white/10 dark:bg-[#0E1119] dark:shadow-[0_5px_0_rgba(0,0,0,0.35)]"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="micro-suave text-duo-muted dark:text-[#A28E96]">Tu salón</p>
          <h2 id="t-salon" className="titulo-editorial mt-1 text-xl text-duo-ink dark:text-white sm:text-2xl">
            Ranking por XP total
          </h2>
        </div>
        {yo && (
          <span className="rounded-xl border-2 border-b-4 border-[#C98E12] bg-[#F5B82E] px-3 py-1.5 text-xs font-extrabold text-[#3A0611]">
            Vas en el puesto {yo.puesto}
          </span>
        )}
      </div>

      <div className="mt-6 grid grid-cols-3 items-end gap-2 sm:gap-4" role="list" aria-label="Podio">
        {PODIO.map((slot, i) => {
          const f = top.find((t) => t.puesto === slot.puesto);
          if (!f) return <div key={slot.puesto} />;
          return (
            <div key={slot.puesto} role="listitem" className="flex min-w-0 flex-col items-center">
              <p
                className={`max-w-full truncate text-xs font-extrabold sm:text-sm ${
                  f.es_yo ? "text-oro-texto dark:text-duo-yellow" : "text-duo-ink dark:text-white"
                }`}
              >
                {f.es_yo ? "Tú" : f.nombre}
              </p>
              <p className="text-[11px] font-bold tabular-nums text-duo-muted dark:text-[#A28E96]">
                {f.xp} XP
              </p>
              <motion.div
                initial={reducir ? false : { scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true }}
                transition={
                  reducir ? { duration: 0 } : { type: "spring", stiffness: 220, damping: 22, delay: i * 0.08 }
                }
                style={{ transformOrigin: "bottom" }}
                className={`mt-2 flex w-full items-start justify-center rounded-t-2xl border-2 border-b-0 pt-2 ${slot.alto} ${slot.bloque} ${slot.texto}`}
              >
                <span className="text-2xl font-extrabold tabular-nums">{slot.puesto}</span>
              </motion.div>
            </div>
          );
        })}
      </div>
      <div aria-hidden="true" className="h-1.5 rounded-b-lg bg-duo-line dark:bg-white/10" />

      <ol className="mt-5 space-y-2">
        {filas.map((f) => (
          <li
            key={f.puesto}
            aria-current={f.es_yo ? "true" : undefined}
            className={`flex items-center gap-3 rounded-2xl border-2 p-3 ${
              f.es_yo
                ? "border-[#C98E12] bg-[#FFF4D6] shadow-[0_3px_0_#C98E12] dark:bg-[#2A2108]"
                : "border-duo-line dark:border-white/10"
            }`}
          >
            <span className="w-6 shrink-0 text-center text-sm font-extrabold tabular-nums text-duo-muted dark:text-[#A28E96]">
              {f.puesto}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-sm font-extrabold text-duo-ink dark:text-white">
                  {f.es_yo ? "Tú" : f.nombre}
                </p>
                <span className="shrink-0 text-xs font-bold tabular-nums text-duo-muted dark:text-[#A28E96]">
                  {f.xp} XP
                </span>
              </div>
              <BarraAnimada
                valor={(f.xp / max) * 100}
                color={f.es_yo ? "bg-[#F5B82E]" : "bg-[#B81D38]"}
                className="mt-1.5"
              />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
