"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Icono, type NombreIcono } from "@/components/ui";
import { BarraAnimada } from "@/components/motion";

const DIAS = ["L", "M", "X", "J", "V", "S", "D"];

type Acceso = {
  href: string;
  icono: NombreIcono;
  titulo: string;
  detalle: string;
  clases: string;
  ancho?: boolean;
};

/** Columna derecha: metas de hoy, mosaico de accesos de pesos distintos y semana. */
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
  const accesos: Acceso[] = [
    {
      href: "/practica",
      icono: "libro",
      titulo: "Practicar",
      detalle: "Ejercicios libres",
      clases: "border-[#C98E12] bg-[#F5B82E] text-[#3A0611]",
      ancho: true,
    },
    ...(conAudio
      ? [
          {
            href: "/practica/audio",
            icono: "volumen" as const,
            titulo: "Escuchar",
            detalle: "Entrena el oído",
            clases: "border-[#E3D8CC] dark:border-[#4A3A40] bg-white dark:bg-[#1F171A] text-[#181214] dark:text-[#F4EEF0]",
          },
        ]
      : []),
    {
      href: "/ranked",
      icono: "trofeo",
      titulo: "Ranked",
      detalle: "Duelos con tu salón",
      clases: "border-[#5C0A1B] bg-[#B81D38] text-white",
    },
    {
      href: "/tienda",
      icono: "tienda",
      titulo: "Tienda",
      detalle: "Poderes y skins",
      clases: "border-[#0B5A27] bg-[#16A34A] text-white",
    },
  ];

  return (
    <div className="space-y-7">
      <section
        aria-label="Metas de hoy"
        className="rounded-3xl border-2 border-[#181214] dark:border-[#5A474E] bg-[#FFF3CF] dark:bg-[#2B2210] p-6 shadow-[6px_6px_0_#C98E12]"
      >
        <h2 className="titulo-editorial text-3xl text-[#5C0A1B] dark:text-[#F5B82E]">Hoy</h2>
        <dl className="mt-4 space-y-5">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-sm font-extrabold text-[#181214] dark:text-[#F4EEF0]">Meta de XP</dt>
              <dd className="text-3xl font-extrabold tabular-nums leading-none text-oro-texto dark:text-[#F5B82E]">
                {Math.round(metaDiariaXp)}%
              </dd>
            </div>
            <BarraAnimada valor={metaDiariaXp} color="bg-[#F5B82E]" className="mt-2" />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-sm font-extrabold text-[#181214] dark:text-[#F4EEF0]">Racha</dt>
              <dd className="text-3xl font-extrabold tabular-nums leading-none text-[#B81D38] dark:text-[#FF6B83]">
                {racha} {racha === 1 ? "día" : "días"}
              </dd>
            </div>
            <BarraAnimada valor={Math.min(100, racha * 33.4)} color="bg-[#B81D38]" className="mt-2" />
          </div>
        </dl>
      </section>

      <nav aria-label="Accesos" className="grid grid-cols-2 gap-3">
        {accesos.map((a) => (
          <motion.div
            key={a.href}
            whileTap={reducir ? undefined : { y: 3 }}
            suppressHydrationWarning
            className={a.ancho ? "col-span-2" : ""}
          >
            <Link
              href={a.href}
              className={`flex h-full min-h-[84px] flex-col justify-between gap-2 rounded-2xl border-2 border-b-[6px] p-4 transition active:translate-y-1 active:border-b-2 ${a.clases}`}
            >
              <span className="flex items-center justify-between">
                <Icono nombre={a.icono} className="h-6 w-6" />
                <Icono nombre="flecha" className="h-4 w-4" />
              </span>
              <span>
                <span className="titulo-editorial block text-xl leading-tight">{a.titulo}</span>
                <span className="block text-xs font-bold opacity-80">{a.detalle}</span>
              </span>
            </Link>
          </motion.div>
        ))}
      </nav>

      <section
        aria-label="Actividad de la semana"
        className="rounded-3xl border-2 border-[#0B5A27] bg-[#E6F7EC] dark:bg-[#10261B] p-6"
      >
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="titulo-editorial text-3xl text-[#0B5A27] dark:text-[#6EE7A0]">Tu semana</h2>
          <p className="text-sm font-extrabold tabular-nums text-[#0B5A27] dark:text-[#6EE7A0]">{diasActivos}/7 días</p>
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
                    xp > 0 ? "border-b-4 border-[#0B5A27] bg-[#16A34A]" : "bg-[#C9E8D4] dark:bg-[#1D4030]"
                  }`}
                />
                <span className="text-xs font-extrabold text-[#0B5A27] dark:text-[#6EE7A0]">{dia}</span>
              </div>
            );
          })}
        </div>
        <BarraAnimada valor={(diasActivos / 7) * 100} color="bg-[#16A34A]" className="mt-4" />
      </section>
    </div>
  );
}
