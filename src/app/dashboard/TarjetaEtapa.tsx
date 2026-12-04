"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Icono } from "@/components/ui";
import { BarraAnimada } from "@/components/motion";
import type { ConfiguracionEtapa } from "@/lib/rutaDuolingoClaret";

type Estado = "actual" | "completada" | "disponible" | "bloqueada";

/** Dos etapas por familia de color: verde, oro, granate y vino profundo. */
const ACENTOS = [
  { losa: "#16A34A", texto: "#FFFFFF", sombra: "#0B5A27" },
  { losa: "#F5B82E", texto: "#3A0611", sombra: "#C98E12" },
  { losa: "#B81D38", texto: "#FFFFFF", sombra: "#5C0A1B" },
  { losa: "#5C0A1B", texto: "#FFFFFF", sombra: "#2E0510" },
];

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
  const bloqueada = estado === "bloqueada";
  const ancha = estado === "actual";
  const acento = ACENTOS[Math.min(3, Math.floor((cfg.etapaNumero - 1) / 2))];
  const porcentaje = Math.round((hechas / total) * 100);
  const etiquetaEstado =
    estado === "actual" ? "En curso" : estado === "completada" ? "Completada" : estado === "bloqueada" ? "Bloqueada" : "Disponible";

  return (
    <motion.article
      whileHover={reducir || bloqueada ? undefined : { y: -4 }}
      transition={{ duration: reducir ? 0 : 0.18 }}
      suppressHydrationWarning
      aria-label={`Etapa ${cfg.etapaNumero}: ${cfg.etapaTitulo}`}
      style={bloqueada ? undefined : { boxShadow: `6px 6px 0 ${acento.sombra}` }}
      className={`flex h-full flex-col overflow-hidden rounded-3xl border-2 bg-white dark:bg-[#1F171A] ${
        bloqueada ? "border-dashed border-[#CFC3B8] dark:border-[#4A3A40] bg-[#F6F0E8] dark:bg-[#1A1416]" : "border-[#181214] dark:border-[#5A474E]"
      } ${ancha ? "md:flex-row" : ""}`}
    >
      {/* Losa de color con el numeral */}
      <div
        style={bloqueada ? undefined : { backgroundColor: acento.losa, color: acento.texto }}
        className={`relative flex shrink-0 items-end justify-between gap-3 p-5 ${
          ancha ? "md:w-60 md:flex-col md:items-start md:justify-between" : "h-32"
        } ${bloqueada ? "bg-[#E9E0D6] dark:bg-[#2C2326] text-[#A8998F]" : ""}`}
      >
        <span
          aria-hidden="true"
          className="titulo-editorial select-none text-8xl leading-[0.8] sm:text-9xl"
        >
          {estado === "completada" ? "✓" : cfg.etapaNumero}
        </span>
        <span className="text-right text-sm font-extrabold md:text-left">
          {cfg.nivelIngles}
          <span className="block text-xs font-bold opacity-85">{etiquetaEstado}</span>
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
        <h3 className="titulo-editorial text-2xl leading-tight text-[#181214] dark:text-[#F4EEF0]">{cfg.etapaTitulo}</h3>
        <p className="mt-1 text-sm font-semibold italic text-[#5A4A50] dark:text-[#CDBFC4]">“{frase}”</p>
        {temas.length > 0 && !bloqueada && (
          <p className="mt-3 text-sm font-bold text-[#3A2E2C] dark:text-[#CDBFC4]">{temas.join(" · ")}</p>
        )}

        <div className="mt-auto pt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold">
            <span className="inline-flex items-center gap-1 text-oro-texto dark:text-[#F5B82E]">
              <Icono nombre="diamante" className="h-4 w-4" />
              {hechas}/{total} estrellas
            </span>
            <span className="tabular-nums text-[#5A4A50] dark:text-[#CDBFC4]">{porcentaje}%</span>
          </div>
          <BarraAnimada valor={porcentaje} color={estado === "completada" ? "bg-[#16A34A]" : "bg-[#F5B82E]"} />
          {bloqueada ? (
            <button
              type="button"
              onClick={onExamen}
              className="mt-4 flex min-h-[48px] w-full items-center justify-center rounded-2xl border-2 border-b-4 border-[#E3D8CC] dark:border-[#4A3A40] bg-white dark:bg-[#1F171A] px-6 text-sm font-extrabold text-[#181214] dark:text-[#F4EEF0] transition hover:border-[#B81D38]/50 active:translate-y-0.5 active:border-b-2 sm:w-auto"
            >
              Hacer examen de salto
            </button>
          ) : (
            <button
              type="button"
              onClick={onAbrir}
              className={`mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 px-6 text-sm font-extrabold transition active:translate-y-0.5 active:border-b-2 sm:w-auto ${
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
      </div>
    </motion.article>
  );
}
