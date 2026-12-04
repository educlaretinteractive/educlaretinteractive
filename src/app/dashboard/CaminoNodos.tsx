"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Icono } from "@/components/ui";
import { DURACION, EASE_SALIDA } from "@/components/motion";
import { obtenerActividadCamino } from "@/lib/actividadCamino";
import type { SeccionExtendida } from "@/lib/contenidoExtendido";

/** Sendero serpenteante: centro → izquierda → derecha → centro, dentro del raíl. */
const POSICIONES = [50, 26, 74, 50, 28, 72, 50, 26, 74, 50];
/** Cada parte tiene su tinta: oro, granate y verde, de más suave a más viva. */
const TINTAS = [
  { fondo: "#FFE9A8", texto: "#5C3B00", marca: "#F5B82E", fondoOsc: "#3A2C0E", textoOsc: "#FFD98A" },
  { fondo: "#F9D5DB", texto: "#5C0A1B", marca: "#B81D38", fondoOsc: "#3A1520", textoOsc: "#FFB3C0" },
  { fondo: "#CFF0DB", texto: "#0B5A27", marca: "#16A34A", fondoOsc: "#12301F", textoOsc: "#8DF0B4" },
];
const POR_GRUPO = 5;
const GRUPOS = POSICIONES.length / POR_GRUPO;
const ALTO_GRUPO = 44;
const ALTO_PASO = 128;
const ALTO_VISTA = GRUPOS * ALTO_GRUPO + POSICIONES.length * ALTO_PASO;

function centro(indice: number) {
  const grupo = Math.floor(indice / POR_GRUPO);
  return (grupo + 1) * ALTO_GRUPO + indice * ALTO_PASO + ALTO_PASO / 2;
}

function curva(i: number, j: number) {
  const yi = centro(i);
  const yj = centro(j);
  const c = (yj - yi) * 0.55;
  return `C ${POSICIONES[i]} ${yi + c} ${POSICIONES[j]} ${yj - c} ${POSICIONES[j]} ${yj}`;
}

const rutaCompleta = POSICIONES.slice(1).reduce(
  (ruta, _, i) => `${ruta} ${curva(i, i + 1)}`,
  `M ${POSICIONES[0]} ${centro(0)}`
);
const rutaTramo = (i: number) => `M ${POSICIONES[i]} ${centro(i)} ${curva(i, i + 1)}`;

export function CaminoNodos({
  secciones,
  completadas,
  numeroActual,
  completadasEtapa,
  seleccionadaId,
  onEnfocar,
}: {
  secciones: SeccionExtendida[];
  completadas: readonly string[];
  numeroActual: number;
  completadasEtapa: number;
  seleccionadaId?: string;
  onEnfocar: (id: string) => void;
}) {
  const reducir = useReducedMotion();
  const trans = { duration: reducir ? 0 : DURACION, ease: EASE_SALIDA };
  const resorte = reducir ? { duration: 0 } : { type: "spring" as const, stiffness: 380, damping: 32 };
  const hecha = (s?: SeccionExtendida) => (s ? completadas.includes(s.id) : false);

  return (
    <div className="relative">
      {/* El trazado vive en z-0; franjas, nodos y textos van en z-10 y lo tapan donde corresponde. */}
      <svg
        aria-hidden="true"
        viewBox={`0 0 100 ${ALTO_VISTA}`}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-y-0 left-0 z-0 h-full w-32 overflow-visible sm:w-44"
      >
        <path
          d={rutaCompleta}
          fill="none"
          stroke="currentColor"
          strokeWidth={5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          strokeDasharray="2 10"
          className="text-[#D9CFC4] dark:text-[#4A3A40] "
        />
        {Array.from({ length: POSICIONES.length - 1 }, (_, i) => {
          const desde = secciones[i];
          const hasta = secciones[i + 1];
          if (!desde || !hasta || !hecha(desde)) return null;
          const haciaActual = hasta.numero === numeroActual && !hecha(hasta);
          return (
            <motion.path
              key={`tramo-${desde.id}`}
              d={rutaTramo(i)}
              fill="none"
              stroke="currentColor"
              strokeWidth={6}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className={haciaActual ? "text-[#F5B82E]" : "text-[#16A34A]"}
              initial={{ pathLength: reducir ? 1 : 0, opacity: reducir ? 1 : 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: reducir ? 0 : 0.5, delay: reducir ? 0 : i * 0.06 }}
            />
          );
        })}
      </svg>

      <div className="relative z-10">
        {Array.from({ length: GRUPOS }, (_, g) => {
          const grupo = secciones.slice(g * POR_GRUPO, g * POR_GRUPO + POR_GRUPO);
          const primera = grupo[0];
          if (!primera) return null;
          const actividadGrupo = obtenerActividadCamino(primera);
          return (
            <div key={`grupo-${g}`}>
              <motion.div
                initial={{ opacity: 0, x: reducir ? 0 : -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ ...trans, delay: reducir ? 0 : g * 0.08 }}
                suppressHydrationWarning
                style={{
                  ["--f" as string]: TINTAS[g % TINTAS.length].fondo,
                  ["--t" as string]: TINTAS[g % TINTAS.length].texto,
                  ["--fo" as string]: TINTAS[g % TINTAS.length].fondoOsc,
                  ["--to" as string]: TINTAS[g % TINTAS.length].textoOsc,
                  borderLeftColor: TINTAS[g % TINTAS.length].marca,
                }}
                className="bg-[var(--f)] text-[var(--t)] dark:bg-[var(--fo)] dark:text-[var(--to)] flex h-11 items-center gap-3 rounded-xl border-l-[10px] px-4"
              >
                <Icono nombre={actividadGrupo.icono} className="h-4 w-4 shrink-0" />
                <p className="min-w-0 flex-1 truncate text-sm font-extrabold">
                  Parte {g + 1} · {primera.tema}
                </p>
                <span className="shrink-0 text-xs font-extrabold tabular-nums">
                  {grupo.filter(hecha).length}/{grupo.length}
                </span>
              </motion.div>

              {grupo.map((s, offset) => {
                const indice = g * POR_GRUPO + offset;
                const act = obtenerActividadCamino(s);
                const completada = hecha(s);
                const actual = s.numero === numeroActual && !completada;
                const desbloqueada = s.numero <= completadasEtapa + 1;
                const seleccionada = seleccionadaId === s.id;

                const nodo = (
                  <motion.span
                    whileHover={reducir || !desbloqueada ? undefined : { scale: 1.07 }}
                    whileTap={reducir || !desbloqueada ? undefined : { y: 4 }}
                    animate={actual && !reducir ? { scale: [1, 1.05, 1] } : { scale: 1 }}
                    transition={actual && !reducir ? { duration: 2.4, repeat: Infinity, ease: "easeInOut" } : { duration: 0.15 }}
                    className={`relative flex h-16 w-16 items-center justify-center rounded-full border-b-[7px] text-xl font-extrabold sm:h-[76px] sm:w-[76px] ${
                      completada
                        ? "border-[#0B5A27] bg-[#16A34A] text-white"
                        : actual
                        ? "border-[#C98E12] bg-[#F5B82E] text-[#181214] shadow-[0_0_0_7px_rgba(245,184,46,0.28)]"
                        : "border-[#CFC3B8] dark:border-[#4A3A40] bg-[#E9E0D6] dark:bg-[#2C2326] text-[#8A7A74] dark:text-[#9A8A90] "
                    }`}
                  >
                    {completada ? (
                      <Icono nombre="check" className="h-8 w-8" />
                    ) : actual ? (
                      <Icono nombre="rayo" className="h-8 w-8" />
                    ) : (
                      s.numero
                    )}
                    {actual && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#181214] px-2 py-0.5 text-xs font-extrabold text-white">
                        Sigue tú
                      </span>
                    )}
                  </motion.span>
                );

                return (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, y: reducir ? 0 : 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...trans, delay: reducir ? 0 : indice * 0.04 }}
                    suppressHydrationWarning
                    className="relative h-32"
                  >
                    {seleccionada && (
                      <motion.span
                        layoutId="foco-fila-camino"
                        transition={resorte}
                        className="pointer-events-none absolute inset-y-2 left-32 right-0 rounded-2xl border-2 border-dashed border-[#C98E12] bg-[#FFF3CF] dark:bg-[#2B2210] sm:left-44 "
                      />
                    )}
                    <div className="relative flex h-full items-center">
                      <span className="relative h-full w-32 shrink-0 sm:w-44">
                        <span
                          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                          style={{ left: `${POSICIONES[indice]}%` }}
                        >
                          {desbloqueada ? (
                            <Link
                              href={`/seccion/${s.id}`}
                              aria-label={`Jugar estrella ${s.numero}: ${s.tema}`}
                              data-sfx="node"
                              onFocus={() => onEnfocar(s.id)}
                              onPointerEnter={() => onEnfocar(s.id)}
                              className="block rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B81D38]"
                            >
                              {nodo}
                            </Link>
                          ) : (
                            <span
                              aria-label={`Estrella ${s.numero} bloqueada: ${s.tema}`}
                              aria-disabled="true"
                              className="block cursor-not-allowed rounded-full"
                            >
                              {nodo}
                            </span>
                          )}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onEnfocar(s.id)}
                        onFocus={() => onEnfocar(s.id)}
                        onPointerEnter={() => onEnfocar(s.id)}
                        data-sfx="node"
                        aria-pressed={seleccionada}
                        aria-label={`Ver detalles de la estrella ${s.numero}: ${s.tema}`}
                        className="relative min-w-0 flex-1 px-3 py-2 text-left"
                      >
                        <span
                          className={`block text-xs font-extrabold ${
                            completada
                              ? "text-[#16A34A]"
                              : actual
                              ? "text-[#B81D38] dark:text-[#FF6B83]"
                              : "text-duo-muted "
                          }`}
                        >
                          Estrella {s.numero}
                          {completada ? " · lista" : actual ? " · en curso" : ""}
                        </span>
                        <span
                          title={`${s.tema} · ${s.habilidad}`}
                          className={`titulo-editorial mt-0.5 line-clamp-2 block text-lg leading-tight sm:text-xl ${
                            desbloqueada ? "text-[#181214] dark:text-[#F4EEF0] " : "text-[#8A7A74] dark:text-[#9A8A90] "
                          }`}
                        >
                          {s.tema}
                        </span>
                        <span className="mt-0.5 line-clamp-1 block text-sm font-semibold text-duo-muted ">
                          {s.habilidad}
                        </span>
                        <span className="mt-1 block text-xs font-bold text-duo-muted ">
                          {act.etiqueta} · <span className="text-oro-texto dark:text-[#F5B82E] ">+{s.xp} XP</span>
                        </span>
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
