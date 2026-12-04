"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Icono } from "@/components/ui";
import { BarraAnimada } from "@/components/motion";
import type { ConfiguracionEtapa } from "@/lib/rutaDuolingoClaret";

type Estado = "actual" | "completada" | "disponible" | "bloqueada";

const ESTILO: Record<
  Estado,
  { tarjeta: string; insignia: string; chip: string; texto: string }
> = {
  actual: {
    tarjeta:
      "border-[#B81D38] bg-[#FDF2F4] shadow-[0_6px_0_#B81D38] dark:bg-[#2A0B12]",
    insignia: "border-[#5C0A1B] bg-[#B81D38] text-white",
    chip: "bg-[#B81D38] text-white",
    texto: "En curso",
  },
  completada: {
    tarjeta:
      "border-[#16A34A] bg-white shadow-[0_6px_0_#16A34A] dark:bg-[#0E1119]",
    insignia: "border-[#0F7A35] bg-[#16A34A] text-white",
    chip: "bg-[#16A34A] text-white",
    texto: "Completada",
  },
  disponible: {
    tarjeta:
      "border-duo-line bg-white shadow-[0_6px_0_var(--color-duo-line)] dark:border-white/10 dark:bg-[#0E1119] dark:shadow-[0_6px_0_rgba(0,0,0,0.35)]",
    insignia: "border-[#C98E12] bg-[#F5B82E] text-[#3A0611]",
    chip: "bg-[#F5B82E] text-[#3A0611]",
    texto: "Disponible",
  },
  bloqueada: {
    tarjeta:
      "border-dashed border-duo-line bg-[#F4EFEA] dark:border-white/15 dark:bg-[#0B0D14]",
    insignia:
      "border-duo-line bg-[#E9DDE1] text-duo-muted dark:border-white/10 dark:bg-[#141824]",
    chip: "bg-[#E9DDE1] text-[#5A4A50] dark:bg-[#1A1F2B] dark:text-[#D9CDD2]",
    texto: "Bloqueada",
  },
};

export function TarjetaEtapa({
  cfg,
  estado,
  hechas,
  total,
  frase,
  temas,
  onAbrir,
  onExamen,
}: {
  cfg: ConfiguracionEtapa;
  estado: Estado;
  hechas: number;
  total: number;
  frase: string;
  temas: string[];
  onAbrir: () => void;
  onExamen: () => void;
}) {
  const reducir = useReducedMotion();
  const e = ESTILO[estado];
  const bloqueada = estado === "bloqueada";
  const porcentaje = Math.round((hechas / total) * 100);

  return (
    <motion.article
      whileHover={reducir || bloqueada ? undefined : { y: -4 }}
      transition={{ duration: reducir ? 0 : 0.18 }}
      suppressHydrationWarning
      aria-label={`Etapa ${cfg.etapaNumero}: ${cfg.etapaTitulo}`}
      className={`relative flex h-full flex-col overflow-hidden rounded-3xl border-2 p-5 sm:p-6 ${e.tarjeta}`}
    >
      {/* Numeral gigante de fondo: refuerza la jerarquía sin sumar texto. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 -top-6 select-none text-[8rem] font-extrabold leading-none text-[#5C0A1B]/[0.06] dark:text-white/[0.05]"
      >
        {cfg.etapaNumero}
      </span>

      <div className="relative flex items-center gap-4">
        <span
          className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-b-[6px] text-3xl font-extrabold ${e.insignia}`}
        >
          {bloqueada ? <Icono nombre="x" className="h-7 w-7" /> : estado === "completada" ? <Icono nombre="check" className="h-8 w-8" /> : cfg.etapaNumero}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-lg border-2 border-duo-line bg-white px-2 py-0.5 text-xs font-extrabold text-[#7A1026] dark:border-white/10 dark:bg-white/5 dark:text-[#F0A3B0]">
              {cfg.nivelIngles}
            </span>
            <span className={`rounded-lg px-2 py-0.5 text-xs font-extrabold ${e.chip}`}>
              {e.texto}
            </span>
          </div>
          <h3 className="titulo-editorial mt-1.5 text-xl leading-tight text-duo-ink dark:text-white">
            {cfg.etapaTitulo}
          </h3>
        </div>
      </div>

      <p className="relative mt-4 text-sm font-semibold italic leading-snug text-duo-muted dark:text-[#C9B9C0]">
        “{frase}”
      </p>

      {temas.length > 0 && !bloqueada && (
        <ul className="relative mt-3 flex flex-wrap gap-1.5">
          {temas.map((t) => (
            <li
              key={t}
              className="rounded-full border-2 border-duo-line bg-duo-panel px-2.5 py-0.5 text-xs font-bold text-duo-ink dark:border-white/10 dark:bg-[#141824] dark:text-[#D9CDD2]"
            >
              {t}
            </li>
          ))}
        </ul>
      )}

      <div className="relative mt-auto pt-5">
        <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold">
          <span className="inline-flex items-center gap-1 text-oro-texto dark:text-duo-yellow">
            <Icono nombre="diamante" className="h-4 w-4" />
            {hechas}/{total} estrellas
          </span>
          <span className="tabular-nums text-duo-muted dark:text-[#A28E96]">{porcentaje}%</span>
        </div>
        <BarraAnimada
          valor={porcentaje}
          color={estado === "completada" ? "bg-[#16A34A]" : estado === "actual" ? "bg-[#B81D38]" : "bg-[#F5B82E]"}
        />
        {bloqueada ? (
          <button
            type="button"
            onClick={onExamen}
            className="mt-4 flex min-h-[48px] w-full items-center justify-center rounded-2xl border-2 border-b-4 border-duo-line bg-white px-6 text-sm font-extrabold text-duo-ink transition hover:border-[#B81D38]/50 active:translate-y-0.5 active:border-b-2 dark:border-white/10 dark:bg-[#141824] dark:text-white"
          >
            Hacer examen de salto
          </button>
        ) : (
          <button
            type="button"
            onClick={onAbrir}
            className={`mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 px-6 text-sm font-extrabold transition active:translate-y-0.5 active:border-b-2 ${
              estado === "actual"
                ? "border-[#5C0A1B] bg-[#B81D38] text-white hover:bg-[#C9223F]"
                : "border-[#C98E12] bg-[#F5B82E] text-[#3A0611] hover:bg-[#F7C24A]"
            }`}
          >
            {estado === "actual" ? "Continuar" : estado === "completada" ? "Repasar" : "Abrir etapa"}
            <Icono nombre="flecha" className="h-4 w-4" />
          </button>
        )}
      </div>
    </motion.article>
  );
}
