"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { Aguila, type AnimoAguila } from "../Aguila";
import { unir } from "@/lib/tema";

/**
 * Escenas ambientales del camino: el águila del estudiante haciendo cosas de
 * clase y de casa en los huecos laterales del sendero. Cada escena es el águila
 * de siempre más una capa de utilería con el mismo sistema de coordenadas
 * (0–120 × 0–124 es el águila; el lienzo se extiende 20 a la izquierda y 10
 * arriba para dejar sitio a notas, globos y confeti).
 */

export type TipoEscena = "leyendo" | "musica" | "cocinando" | "escribiendo" | "saludando" | "celebrando" | "explorando";

export const ESCENAS: readonly TipoEscena[] = [
  "leyendo",
  "musica",
  "escribiendo",
  "cocinando",
  "saludando",
  "explorando",
  "celebrando",
];

/** Escena que mejor acompaña el tema de la unidad; si no hay pista, null. */
export function escenaPorTema(tema: string): TipoEscena | null {
  const t = tema.toLowerCase();
  if (/salud|presenta|despedid|cortes|formal/.test(t)) return "saludando";
  if (/comida|pedido|restaurante|caf[eé]|mesa|menu|men[uú]|cocin|precio|compra/.test(t)) return "cocinando";
  if (/m[uú]sica|canci|gust|pasatiempo|hobby|tiempo libre/.test(t)) return "musica";
  if (/lectur|lee|histor|noticia|texto|libro/.test(t)) return "leyendo";
  if (/escrib|correo|mensaje|carta|registro|formulario|datos/.test(t)) return "escribiendo";
  if (/origen|viaj|direcc|ciudad|lugar|ubica|transporte|mapa|hotel/.test(t)) return "explorando";
  if (/logro|meta|exito|éxito|fin|examen/.test(t)) return "celebrando";
  return null;
}

const TINTA = "#171a45";

const ANIMO: Record<TipoEscena, AnimoAguila> = {
  leyendo: "tranquila",
  musica: "feliz",
  cocinando: "feliz",
  escribiendo: "atenta",
  saludando: "feliz",
  celebrando: "celebra",
  explorando: "atenta",
};

/** Pieza que sube y baja despacio; con movimiento reducido se queda quieta. */
function Flota({
  children,
  amplitud = 5,
  duracion = 4.4,
  retraso = 0,
  reducir,
}: {
  children: React.ReactNode;
  amplitud?: number;
  duracion?: number;
  retraso?: number;
  reducir: boolean | null;
}) {
  if (reducir) return <g>{children}</g>;
  return (
    <motion.g
      animate={{ y: [0, -amplitud, 0] }}
      transition={{ duration: duracion, delay: retraso, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.g>
  );
}

function Nota({ x, y, giro = 0 }: { x: number; y: number; giro?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro})`}>
      <ellipse cx="0" cy="0" rx="5.2" ry="3.7" transform="rotate(-22)" fill={TINTA} />
      <path d="M4.2 -1.6V-19q6 1 8 7" fill="none" stroke={TINTA} strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

function Utileria({ tipo, reducir }: { tipo: TipoEscena; reducir: boolean | null }) {
  switch (tipo) {
    case "leyendo":
      return (
        <g>
          <path d="M28 101q16-9 32 0 16-9 32 0v14q-16-8-32 0-16-8-32 0z" fill="var(--e-hondo)" />
          <path d="M31 90q15-6 29 2v22q-14-7-29-1z" fill="#fff" />
          <path d="M89 90q-15-6-29 2v22q14-7 29-1z" fill="#fff" />
          <path
            d="M36 98q8-3 15 0M36 105q8-3 15 0M69 98q8-3 15 0M69 105q8-3 15 0"
            fill="none"
            stroke="var(--e)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path d="M60 92v22" stroke="var(--e-hondo)" strokeWidth="2" opacity="0.5" />
          <Flota reducir={reducir} amplitud={4} duracion={3.6} retraso={0.4}>
            <path
              d="M108 14l2.4 5.8 5.8 2.4-5.8 2.4-2.4 5.8-2.4-5.8-5.8-2.4 5.8-2.4z"
              fill="var(--color-sol)"
            />
          </Flota>
          <Flota reducir={reducir} amplitud={3} duracion={4.8}>
            <path d="M-4 30l1.6 3.8 3.8 1.6-3.8 1.6-1.6 3.8-1.6-3.8-3.8-1.6 3.8-1.6z" fill="var(--e)" />
          </Flota>
        </g>
      );

    case "musica":
      return (
        <g>
          <path d="M31 47a29 29 0 0 1 58 0" fill="none" stroke={TINTA} strokeWidth="5" strokeLinecap="round" />
          <rect x="22" y="38" width="13" height="23" rx="6.5" fill="var(--e)" />
          <rect x="25.5" y="42" width="6" height="15" rx="3" fill="var(--e-hondo)" opacity="0.55" />
          <rect x="85" y="38" width="13" height="23" rx="6.5" fill="var(--e)" />
          <rect x="88.5" y="42" width="6" height="15" rx="3" fill="var(--e-hondo)" opacity="0.55" />
          <Flota reducir={reducir} amplitud={7} duracion={3.4}>
            <Nota x={118} y={44} giro={8} />
          </Flota>
          <Flota reducir={reducir} amplitud={6} duracion={4.1} retraso={0.9}>
            <Nota x={-6} y={30} giro={-8} />
          </Flota>
          <Flota reducir={reducir} amplitud={5} duracion={3.8} retraso={1.7}>
            <Nota x={126} y={96} giro={4} />
          </Flota>
        </g>
      );

    case "cocinando":
      return (
        <g>
          <circle cx="46" cy="9" r="9" fill="#fff" />
          <circle cx="60" cy="4" r="10.5" fill="#fff" />
          <circle cx="74" cy="9" r="9" fill="#fff" />
          <rect x="44" y="9" width="32" height="13" rx="3.5" fill="#fff" />
          <rect x="44" y="18" width="32" height="4" rx="2" fill="var(--e-claro)" />
          <path
            d="M48 96q-4-6 0-12t0-12M60 96q-4-6 0-12t0-12M72 96q-4-6 0-12t0-12"
            fill="none"
            stroke="var(--e-hondo)"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.4"
          />
          <path d="M32 100h56v9q0 11-11 11H43q-11 0-11-11z" fill={TINTA} />
          <rect x="25" y="103" width="9" height="5" rx="2.5" fill={TINTA} />
          <rect x="86" y="103" width="9" height="5" rx="2.5" fill={TINTA} />
          <path d="M38 107h44" stroke="#fff" strokeOpacity="0.18" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    case "escribiendo":
      return (
        <g>
          <g transform="rotate(-6 50 108)">
            <rect x="26" y="96" width="48" height="24" rx="3.5" fill="#fff" />
            <rect x="26" y="96" width="7" height="24" rx="3" fill="var(--e)" />
            <path
              d="M40 104h28M40 111h20"
              stroke="var(--e)"
              strokeOpacity="0.7"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          </g>
          <motion.g
            style={{ transformOrigin: "94px 90px" }}
            animate={reducir ? undefined : { rotate: [0, -5, 2, -4, 0] }}
            transition={reducir ? undefined : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          >
            <g transform="translate(94 90) rotate(128)">
              <rect x="-5" y="-3.2" width="6" height="6.4" rx="2.4" fill="var(--color-rosa)" />
              <rect x="1" y="-3.2" width="26" height="6.4" fill="var(--color-sol)" />
              <path d="M27 -3.2l9 3.2-9 3.2z" fill="#f2d3a8" />
              <path d="M33 -1l3 1-3 1z" fill={TINTA} />
            </g>
          </motion.g>
        </g>
      );

    case "saludando":
      return (
        <g>
          <path
            d="M96 -4h30a8 8 0 0 1 8 8v10a8 8 0 0 1-8 8h-22l-9 8v-9a8 8 0 0 1-7-7V4a8 8 0 0 1 8-8z"
            fill="#fff"
          />
          <text x="115" y="18" textAnchor="middle" fontSize="14" fontWeight="700" fill={TINTA} fontFamily="inherit">
            Hi!
          </text>
          <motion.g
            animate={reducir ? undefined : { opacity: [0.25, 1, 0.25] }}
            transition={reducir ? undefined : { duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <path
              d="M118 74q6-6 4-15M125 80q9-9 6-22"
              fill="none"
              stroke="var(--e)"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
          </motion.g>
        </g>
      );

    case "celebrando":
      return (
        <g>
          {[
            { x: 6, y: 18, c: "var(--color-sol)", r: 20, f: "r" },
            { x: 108, y: 8, c: "var(--e)", r: -24, f: "r" },
            { x: 122, y: 44, c: "var(--color-rosa)", r: 12, f: "c" },
            { x: -10, y: 56, c: "var(--color-menta)", r: 36, f: "r" },
            { x: 14, y: -2, c: "var(--color-cobalto)", r: 0, f: "c" },
            { x: 96, y: 30, c: "var(--color-sol)", r: 52, f: "r" },
            { x: 128, y: 78, c: "var(--color-coral)", r: -18, f: "r" },
          ].map((p, i) => (
            <Flota key={i} reducir={reducir} amplitud={4 + (i % 3) * 2} duracion={2.6 + (i % 4) * 0.5} retraso={i * 0.3}>
              {p.f === "c" ? (
                <circle cx={p.x} cy={p.y} r="3.4" fill={p.c} />
              ) : (
                <rect x={p.x} y={p.y} width="8" height="4.6" rx="1.2" fill={p.c} transform={`rotate(${p.r} ${p.x + 4} ${p.y + 2})`} />
              )}
            </Flota>
          ))}
        </g>
      );

    case "explorando":
      return (
        <g>
          <circle cx="73" cy="44" r="15" fill="#fff" fillOpacity="0.28" stroke="var(--e-hondo)" strokeWidth="4.2" />
          <path d="M84 55l12 15" stroke={TINTA} strokeWidth="5.6" strokeLinecap="round" />
          <path d="M65 38q4-4 9-3" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
          <Flota reducir={reducir} amplitud={5} duracion={3.9}>
            <g transform="translate(8 38)">
              <path d="M0 18C-7 9-9 4-9 0a9 9 0 1 1 18 0c0 4-2 9-9 18z" fill="var(--color-coral)" />
              <circle cx="0" cy="0" r="3.4" fill="#fff" />
            </g>
          </Flota>
        </g>
      );
  }
}

interface PropsEscena {
  tipo: TipoEscena;
  personaje: string;
  lado: "izq" | "der";
  /** Centro vertical dentro del sendero, en px. */
  y: number;
  /** Para desfasar el vaivén entre escenas. */
  indice: number;
}

export function EscenaAguila({ tipo, personaje, lado, y, indice }: PropsEscena) {
  const reducir = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  // La escena solo se monta cuando se acerca a la pantalla: así no hay decenas de
  // águilas parpadeando fuera de vista.
  const cerca = useInView(ref, { once: true, margin: "0px 0px -8% 0px" });

  return (
    <div
      ref={ref}
      aria-hidden
      className={unir(
        "pointer-events-none absolute z-[1] aspect-[160/144] w-[min(8.75rem,calc(50%-0.5rem))] -translate-y-1/2",
        lado === "izq" ? "left-0" : "right-0"
      )}
      style={{ top: y }}
    >
      {cerca && (
        <motion.div
          className="absolute inset-0"
          initial={reducir ? false : { opacity: 0, y: 14, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.div
            className="absolute inset-0"
            animate={reducir ? undefined : { y: [0, -4, 0] }}
            transition={
              reducir ? undefined : { duration: 5.2 + (indice % 3) * 0.7, repeat: Infinity, ease: "easeInOut" }
            }
          >
            <div className="absolute" style={{ left: "12.5%", top: "6.94%", width: "75%" }}>
              <Aguila personaje={personaje} animo={ANIMO[tipo]} decorativa className="block h-auto w-full" />
            </div>
            <svg viewBox="-20 -10 160 144" className="absolute inset-0 size-full overflow-visible">
              <Utileria tipo={tipo} reducir={reducir} />
            </svg>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
