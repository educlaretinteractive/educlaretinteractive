"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Icono, type NombreIcono } from "@/components/ui";
import { BarraAnimada } from "@/components/motion";

const DIAS = ["L", "M", "X", "J", "V", "S", "D"];

/** Columna derecha: metas de hoy, accesos con relieve y actividad de la semana. */
export function PanelLateral({
  racha,
  metaDiariaXp,
  diasActivos,
  xpSemanal,
  maxXpSemanal,
  conAudio,
}: {
  racha: number;
  metaDiariaXp: number;
  diasActivos: number;
  xpSemanal: number[];
  maxXpSemanal: number;
  conAudio: boolean;
}) {
  const reducir = useReducedMotion();
  const accesos: { href: string; icono: NombreIcono; titulo: string; detalle: string; oro?: boolean }[] = [
    { href: "/practica", icono: "libro", titulo: "Practicar", detalle: "Ejercicios libres", oro: true },
    ...(conAudio
      ? [{ href: "/practica/audio", icono: "volumen" as const, titulo: "Escuchar", detalle: "Entrena el oído" }]
      : []),
    { href: "/ranked", icono: "trofeo", titulo: "Ranked", detalle: "Duelos con tu salón" },
    { href: "/tienda", icono: "tienda", titulo: "Tienda", detalle: "Poderes y skins" },
  ];

  return (
    <div className="space-y-6">
      <section aria-label="Metas de hoy" className="rounded-3xl border-2 border-b-[6px] border-[#181214] bg-white p-6 dark:border-white/10 dark:bg-[#0E1119]">
        <h2 className="titulo-editorial text-2xl text-[#181214] dark:text-white">Hoy</h2>
        <dl className="mt-4 space-y-5">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-sm font-extrabold text-[#181214] dark:text-[#EFE7EA]">Meta de XP</dt>
              <dd className="text-2xl font-extrabold tabular-nums text-oro-texto dark:text-[#F5B82E]">
                {Math.round(metaDiariaXp)}%
              </dd>
            </div>
            <BarraAnimada valor={metaDiariaXp} color="bg-[#F5B82E]" className="mt-2" />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-sm font-extrabold text-[#181214] dark:text-[#EFE7EA]">Racha</dt>
              <dd className="text-2xl font-extrabold tabular-nums text-[#B81D38] dark:text-[#F0A3B0]">
                {racha} {racha === 1 ? "día" : "días"}
              </dd>
            </div>
            <BarraAnimada valor={Math.min(100, racha * 33.4)} color="bg-[#B81D38]" className="mt-2" />
          </div>
        </dl>
      </section>

      <nav aria-label="Accesos" className="space-y-3">
        {accesos.map((a) => (
          <motion.div key={a.href} whileTap={reducir ? undefined : { y: 3 }} suppressHydrationWarning>
            <Link
              href={a.href}
              className={`flex min-h-[64px] items-center gap-4 rounded-2xl border-2 border-b-4 px-4 py-3 transition active:border-b-2 ${
                a.oro
                  ? "border-[#C98E12] bg-[#F5B82E] text-[#3A0611] hover:bg-[#F7C24A]"
                  : "border-[#E3D8CC] bg-white text-[#181214] hover:border-[#B81D38]/50 dark:border-white/10 dark:bg-[#141824] dark:text-white"
              }`}
            >
              <Icono nombre={a.icono} className="h-6 w-6 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-base font-extrabold leading-tight">{a.titulo}</span>
                <span className="block truncate text-sm font-semibold opacity-75">{a.detalle}</span>
              </span>
              <Icono nombre="flecha" className="h-5 w-5 shrink-0" />
            </Link>
          </motion.div>
        ))}
      </nav>

      <section aria-label="Actividad de la semana" className="rounded-3xl border-2 border-b-[6px] border-[#181214] bg-white p-6 dark:border-white/10 dark:bg-[#0E1119]">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="titulo-editorial text-2xl text-[#181214] dark:text-white">Tu semana</h2>
          <p className="text-sm font-extrabold tabular-nums text-[#16A34A]">{diasActivos}/7 días</p>
        </div>
        <div className="mt-5 flex h-28 items-end justify-between gap-2">
          {DIAS.map((dia, i) => {
            const xp = xpSemanal[i];
            const altura = xp > 0 ? Math.max(18, (xp / maxXpSemanal) * 100) : 8;
            return (
              <div key={dia} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                <motion.span
                  title={`${dia}: ${xp} XP`}
                  initial={{ scaleY: reducir ? 1 : 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: reducir ? 0 : 0.4, delay: reducir ? 0 : i * 0.05 }}
                  style={{ height: `${altura}%`, transformOrigin: "bottom" }}
                  className={`w-full max-w-8 rounded-t-lg ${
                    xp > 0 ? "border-b-4 border-[#0B5A27] bg-[#16A34A]" : "bg-[#EFE6DC] dark:bg-[#1A1F2B]"
                  }`}
                />
                <span className="text-xs font-extrabold text-[#5A4A50] dark:text-[#A28E96]">{dia}</span>
              </div>
            );
          })}
        </div>
        <BarraAnimada valor={(diasActivos / 7) * 100} color="bg-[#16A34A]" className="mt-4" />
      </section>
    </div>
  );
}
