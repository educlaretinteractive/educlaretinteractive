"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Icono, MascotaClaret } from "@/components/ui";
import {
  AnilloAnimado,
  BarraAnimada,
  ContadorAnimado,
  PanelDesplegable,
} from "@/components/motion";
import { obtenerActividadCamino } from "@/lib/actividadCamino";
import type { SeccionExtendida } from "@/lib/contenidoExtendido";
import type { Logro } from "@/lib/logros";
import type { ConfiguracionEtapa, EstacionRuta } from "@/lib/rutaDuolingoClaret";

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
  nivel: number;
  xpEnNivel: number;
  xpTotal: number;
  racha: number;
  diamanticos: number;
  siguienteLogro?: Logro;
  estacion?: EstacionRuta;
  mostrarGuia: boolean;
  alternarGuia: () => void;
  alVerEtapas: () => void;
  mascotaAnimada: boolean;
  alSaludar: () => void;
}

const BOTON_ORO =
  "flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-[#C98E12] bg-[#F5B82E] px-6 text-sm font-extrabold text-[#3A0611] transition hover:bg-[#F7C24A] active:translate-y-0.5 active:border-b-2";

export function HeroDashboard(p: Props) {
  const reducir = useReducedMotion();
  const actividad = p.seccionActual ? obtenerActividadCamino(p.seccionActual) : null;
  const tap = reducir ? undefined : { y: 2 };

  return (
    <motion.section
      suppressHydrationWarning
      className="relative overflow-hidden rounded-[2rem] border-2 border-b-[6px] border-[#2E0510] p-5 sm:p-7 lg:p-8"
      style={{
        backgroundImage:
          "radial-gradient(circle at 95% 0%, rgba(245,184,46,0.20), transparent 38%), linear-gradient(125deg, #5C0A1B 0%, #7A1026 100%)",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(rgba(255,255,255,.9)_1.5px,transparent_1.5px)] [background-size:22px_22px]"
      />

      {/* Fila 1: identidad + marcadores rápidos */}
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <motion.button
            type="button"
            onClick={p.alSaludar}
            aria-label="Saludar a la mascota"
            whileHover={reducir ? undefined : { y: -2, rotate: -3 }}
            whileTap={reducir ? undefined : { scale: 0.94 }}
            suppressHydrationWarning
            className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border-2 border-b-4 border-white/20 bg-white/10"
          >
            <MascotaClaret className={`h-12 w-12 ${p.mascotaAnimada ? "animar-pop" : ""}`} />
          </motion.button>
          <div className="min-w-0">
            <p className="text-lg font-extrabold text-white">¡Hola, {p.primerNombre}!</p>
            <p className="text-sm font-semibold text-white/75">
              Etapa {p.cfg.etapaNumero} de 8 · {p.cfg.etiquetaNivel}
            </p>
          </div>
        </div>
        <ul className="flex flex-wrap gap-2" aria-label="Tus marcadores">
          {[
            { icono: "fuego" as const, valor: p.racha, texto: "racha" },
            { icono: "rayo" as const, valor: p.xpTotal, texto: "XP" },
            { icono: "diamante" as const, valor: p.diamanticos, texto: "diamanticos" },
          ].map((d) => (
            <li
              key={d.texto}
              className="flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-b-4 border-white/15 bg-black/20 px-3.5"
            >
              <Icono nombre={d.icono} className="h-5 w-5 text-[#F5B82E]" />
              <ContadorAnimado
                valor={d.valor}
                className="cifra-editorial text-lg font-extrabold tabular-nums text-white"
              />
              <span className="text-xs font-bold text-white/70">{d.texto}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Fila 2: lección actual (protagonista) + nivel y meta */}
      <div className="relative mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col rounded-3xl border-2 border-b-[6px] border-[#E3D8CC] bg-[#FAF7F2] p-5 text-[#181214] sm:p-6">
          <p className="text-sm font-extrabold text-[#7A1026]">
            {p.seccionActual && p.etapaDesbloqueada
              ? `Tu próxima estrella · ${p.seccionActual.numero} de ${p.totalEstrellas}`
              : "Elige por dónde seguir"}
          </p>
          <h1 className="titulo-editorial mt-2 text-[1.7rem] leading-tight sm:text-4xl">
            {p.seccionActual && p.etapaDesbloqueada
              ? p.seccionActual.tema
              : p.cfg.situacionPrincipal}
          </h1>
          <p className="mt-2 max-w-xl text-sm font-semibold leading-relaxed text-[#5A4A50]">
            {p.seccionActual && p.etapaDesbloqueada
              ? p.seccionActual.habilidad
              : p.mensajeDelDia}
          </p>
          {p.seccionActual && p.etapaDesbloqueada && (
            <ul className="mt-3 flex flex-wrap gap-2 text-xs font-extrabold">
              {actividad && (
                <li className="rounded-lg border-2 border-[#E3D8CC] bg-white px-2.5 py-1 text-[#7A1026]">
                  {actividad.etiqueta}
                </li>
              )}
              <li className="rounded-lg border-2 border-[#E3D8CC] bg-white px-2.5 py-1 text-oro-texto">
                +{p.seccionActual.xp} XP
              </li>
            </ul>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {p.seccionActual && p.etapaDesbloqueada ? (
              <motion.div whileTap={tap} className="w-full sm:w-auto" suppressHydrationWarning>
                <Link href={`/seccion/${p.seccionActual.id}`} className={`${BOTON_ORO} w-full`}>
                  Continuar lección
                  <Icono nombre="flecha" className="h-4 w-4" />
                </Link>
              </motion.div>
            ) : (
              <motion.button
                type="button"
                onClick={p.alVerEtapas}
                whileTap={tap}
                suppressHydrationWarning
                className={`${BOTON_ORO} w-full sm:w-auto`}
              >
                Ver las 8 etapas
                <Icono nombre="flecha" className="h-4 w-4" />
              </motion.button>
            )}
            <motion.button
              type="button"
              onClick={p.alternarGuia}
              whileTap={tap}
              aria-expanded={p.mostrarGuia}
              suppressHydrationWarning
              className="min-h-[52px] rounded-2xl border-2 border-b-4 border-[#E3D8CC] bg-white px-5 text-sm font-extrabold text-[#7A1026] transition hover:bg-[#FDF2F4] active:translate-y-0.5 active:border-b-2"
            >
              {p.mostrarGuia ? "Cerrar guía" : "Ver guía"}
            </motion.button>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4 rounded-3xl border-2 border-b-4 border-white/15 bg-black/20 p-5">
          <div className="flex items-center gap-4">
            <AnilloAnimado valor={p.xpEnNivel} etiqueta={`Nv ${p.nivel}`} color="#F5B82E" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white/70">Tu nivel</p>
              <p className="text-xl font-extrabold text-white">Nivel {p.nivel}</p>
              <p className="text-sm font-semibold text-white/80">
                {100 - p.xpEnNivel} XP para el nivel {p.nivel + 1}
              </p>
            </div>
          </div>
          <div className="rounded-2xl border-2 border-white/12 bg-white/[0.06] p-3.5">
            <p className="text-xs font-bold text-[#F5B82E]">Meta inmediata</p>
            <div className="mt-1.5 flex items-center gap-2">
              <Icono
                nombre={p.siguienteLogro?.icono ?? "medalla"}
                className="h-4 w-4 shrink-0 text-[#F5B82E]"
              />
              <p className="min-w-0 flex-1 truncate text-sm font-bold text-white">
                {p.siguienteLogro?.nombre ?? "Todos los desafíos completados"}
              </p>
              <span className="shrink-0 text-xs font-bold tabular-nums text-white/80">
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

      {/* Fila 3: progreso de etapa dividido en sus 5 bloques */}
      <div className="relative mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm font-extrabold text-white">
          <span>Etapa {p.cfg.etapaNumero} · {p.cfg.etapaTitulo}</span>
          <span className="tabular-nums text-white/80">
            {p.completadasEtapa}/{p.totalEstrellas} estrellas · {p.porcentajeEtapa}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Progreso de la etapa"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={p.porcentajeEtapa}
          className="mt-2 grid grid-cols-5 gap-1.5"
        >
          {p.bloques.map((b, i) => (
            <div key={i} className="h-3.5 overflow-hidden rounded-full border-2 border-white/15 bg-black/25">
              <motion.div
                initial={{ width: reducir ? `${(b.hechas / 10) * 100}%` : 0 }}
                animate={{ width: `${(b.hechas / 10) * 100}%` }}
                transition={{ duration: reducir ? 0 : 0.6, delay: reducir ? 0 : i * 0.08 }}
                className="h-full rounded-full bg-[#F5B82E]"
              />
            </div>
          ))}
        </div>
      </div>

      <PanelDesplegable visible={p.mostrarGuia && Boolean(p.estacion)} className="relative mt-5" id="guia-etapa">
        <div className="rounded-2xl border-2 border-white/15 bg-black/25 p-4">
          <p className="mb-3 text-xs font-bold text-white">
            Vocabulario clave · {p.estacion?.vocabulario.length ?? 0} expresiones
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {p.estacion?.vocabulario.map((item) => (
              <li key={item.ingles} className="rounded-xl bg-white/10 p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{item.ingles}</span>
                  <span className="text-xs text-white/75">{item.espanol}</span>
                </div>
                <p className="mt-1 text-xs italic text-white/75">“{item.ejemplo}”</p>
              </li>
            ))}
          </ul>
        </div>
      </PanelDesplegable>
    </motion.section>
  );
}
