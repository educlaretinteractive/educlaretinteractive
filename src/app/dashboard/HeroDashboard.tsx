"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
  bloqueActual: number;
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
  "flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-[#C98E12] bg-[#F5B82E] px-7 text-base font-extrabold text-[#3A0611] transition hover:bg-[#F7C24A] active:translate-y-0.5 active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/**
 * Hero editorial: la lección actual es el titular; a la derecha, un "libro de cuentas"
 * sin cajas (cifras separadas por filetes); abajo, la etapa como pista de 5 tramos.
 */
export function HeroDashboard(p: Props) {
  const reducir = useReducedMotion();
  const hayLeccion = Boolean(p.seccionActual) && p.etapaDesbloqueada;
  const actividad = p.seccionActual ? obtenerActividadCamino(p.seccionActual) : null;
  const claveLeccion = hayLeccion ? p.seccionActual!.id : `etapa-${p.cfg.etapaNumero}`;
  const entrada = { opacity: 0, y: reducir ? 0 : 14 };
  const duracion = reducir ? 0 : 0.28;

  return (
    <section
      aria-label="Tu próxima lección"
      className="relative overflow-hidden rounded-[2rem] border-2 border-b-[6px] border-[#2E0510] bg-[#5C0A1B] text-white"
    >
      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Columna editorial */}
        <div className="flex min-w-0 flex-col p-6 sm:p-9 lg:p-11">
          <div className="flex items-center gap-4">
            <motion.button
              type="button"
              onClick={p.alSaludar}
              aria-label="Saludar a la mascota"
              whileHover={reducir ? undefined : { rotate: -6, y: -2 }}
              whileTap={reducir ? undefined : { scale: 0.92 }}
              suppressHydrationWarning
              className="shrink-0"
            >
              <MascotaClaret className={`h-14 w-14 ${p.mascotaAnimada ? "animar-pop" : ""}`} />
            </motion.button>
            <p className="text-base font-bold text-white/85">
              Hola, <span className="text-[#F5B82E]">{p.primerNombre}</span>. Etapa {p.cfg.etapaNumero},{" "}
              {p.cfg.etiquetaNivel}.
            </p>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={claveLeccion}
              initial={entrada}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reducir ? 0 : -8 }}
              transition={{ duration: duracion, ease: [0.22, 1, 0.36, 1] }}
              className="mt-10 min-w-0"
            >
              <p className="text-sm font-bold text-[#F5B82E]">
                {hayLeccion
                  ? `Estrella ${p.seccionActual!.numero} de ${p.totalEstrellas}`
                  : "Elige por dónde seguir"}
              </p>
              <h1 className="titulo-editorial mt-3 max-w-3xl text-4xl leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                {hayLeccion ? p.seccionActual!.tema : p.cfg.situacionPrincipal}
              </h1>
              <p className="mt-4 max-w-xl text-base font-semibold leading-relaxed text-white/80">
                {hayLeccion ? p.seccionActual!.habilidad : p.mensajeDelDia}
              </p>
              {hayLeccion && (
                <p className="mt-2 text-sm font-bold text-white/65">
                  {actividad?.etiqueta} · <span className="text-[#F5B82E]">+{p.seccionActual!.xp} XP</span>
                </p>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {hayLeccion ? (
              <motion.div whileTap={reducir ? undefined : { y: 2 }} suppressHydrationWarning>
                <Link href={`/seccion/${p.seccionActual!.id}`} className={BOTON_ORO}>
                  Continuar lección
                  <Icono nombre="flecha" className="h-5 w-5" />
                </Link>
              </motion.div>
            ) : (
              <motion.button
                type="button"
                onClick={p.alVerEtapas}
                whileTap={reducir ? undefined : { y: 2 }}
                suppressHydrationWarning
                className={BOTON_ORO}
              >
                Ver las 8 etapas
                <Icono nombre="flecha" className="h-5 w-5" />
              </motion.button>
            )}
            <motion.button
              type="button"
              onClick={p.alternarGuia}
              whileTap={reducir ? undefined : { y: 2 }}
              aria-expanded={p.mostrarGuia}
              aria-controls="guia-etapa"
              suppressHydrationWarning
              className="min-h-[56px] rounded-2xl border-2 border-b-4 border-white/25 px-6 text-base font-extrabold text-white transition hover:bg-white/10 active:translate-y-0.5 active:border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {p.mostrarGuia ? "Cerrar guía" : "Ver guía"}
            </motion.button>
          </div>
        </div>

        {/* Libro de cuentas: cifras sin cajas, separadas por filetes */}
        <div className="flex min-w-0 flex-col gap-6 border-t-2 border-white/15 bg-black/15 p-6 sm:p-9 lg:border-l-2 lg:border-t-0 lg:p-9">
          <div className="flex items-center gap-4">
            <AnilloAnimado valor={p.xpEnNivel} etiqueta={`Nv ${p.nivel}`} color="#F5B82E" />
            <div className="min-w-0">
              <p className="text-2xl font-extrabold">Nivel {p.nivel}</p>
              <p className="text-sm font-semibold text-white/75">
                Faltan {100 - p.xpEnNivel} XP para el {p.nivel + 1}
              </p>
            </div>
          </div>

          <dl className="divide-y-2 divide-white/12 border-y-2 border-white/12">
            {[
              { icono: "fuego" as const, valor: p.racha, texto: p.racha === 1 ? "día de racha" : "días de racha" },
              { icono: "rayo" as const, valor: p.xpTotal, texto: "XP acumulados" },
              { icono: "diamante" as const, valor: p.diamanticos, texto: "diamanticos" },
            ].map((d) => (
              <div key={d.texto} className="flex items-center gap-3 py-3">
                <Icono nombre={d.icono} className="h-5 w-5 shrink-0 text-[#F5B82E]" />
                <dd className="order-first min-w-[3.5rem] text-2xl font-extrabold tabular-nums">
                  <ContadorAnimado valor={d.valor} className="cifra-editorial" />
                </dd>
                <dt className="text-sm font-semibold text-white/70">{d.texto}</dt>
              </div>
            ))}
          </dl>

          <div>
            <div className="flex items-center gap-2 text-sm font-bold">
              <Icono
                nombre={p.siguienteLogro?.icono ?? "medalla"}
                className="h-4 w-4 shrink-0 text-[#F5B82E]"
              />
              <span className="min-w-0 flex-1 truncate">
                {p.siguienteLogro?.nombre ?? "Todos los desafíos completados"}
              </span>
              <span className="shrink-0 tabular-nums text-white/70">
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

      {/* Pista de la etapa: 5 tramos de 10 estrellas con marcador "aquí" compartido */}
      <div className="border-t-2 border-white/15 px-6 py-5 sm:px-9 lg:px-11">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm font-bold">
          <span className="text-white/85">{p.cfg.etapaTitulo}</span>
          <span className="tabular-nums text-white/70">
            {p.completadasEtapa} de {p.totalEstrellas} estrellas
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
            <li key={i} className="relative">
              <div className="h-3 overflow-hidden rounded-full bg-black/30">
                <motion.div
                  initial={{ width: reducir ? `${b.hechas * 10}%` : 0 }}
                  animate={{ width: `${b.hechas * 10}%` }}
                  transition={{ duration: reducir ? 0 : 0.6, delay: reducir ? 0 : i * 0.07 }}
                  className={`h-full rounded-full ${b.hechas === 10 ? "bg-[#16A34A]" : "bg-[#F5B82E]"}`}
                />
              </div>
              <p className="mt-1.5 flex items-center gap-1 text-xs font-bold tabular-nums text-white/65">
                {i * 10 + 1}–{i * 10 + 10}
                {i === p.bloqueActual && p.etapaDesbloqueada && (
                  <motion.span
                    layoutId="hero-aqui"
                    transition={reducir ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 30 }}
                    className="text-[#F5B82E]"
                  >
                    ← aquí
                  </motion.span>
                )}
              </p>
            </li>
          ))}
        </ol>

        <PanelDesplegable visible={p.mostrarGuia && Boolean(p.estacion)} className="mt-5" id="guia-etapa">
          <ul className="grid gap-x-8 gap-y-3 border-t-2 border-white/15 pt-4 sm:grid-cols-2">
            {p.estacion?.vocabulario.map((item) => (
              <li key={item.ingles}>
                <p className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-base font-extrabold">{item.ingles}</span>
                  <span className="text-sm font-semibold text-white/70">{item.espanol}</span>
                </p>
                <p className="text-sm italic text-white/65">“{item.ejemplo}”</p>
              </li>
            ))}
          </ul>
        </PanelDesplegable>
      </div>
    </section>
  );
}
