import type { CSSProperties, ReactNode } from "react";
import { Aguila } from "./Aguila";
import { unir } from "@/lib/tema";

// ─────────────────────────────────────────────────────────────
// Fondos: cielo, textura y una escena pequeña detrás del águila
// ─────────────────────────────────────────────────────────────

type Escena = "mar" | "pinos" | "luna" | "confeti";

interface EstiloFondo {
  fondo: (lado: number) => string;
  escena?: Escena;
}

const FONDOS: Record<string, EstiloFondo> = {
  "fondo-atardecer": {
    fondo: () =>
      "radial-gradient(circle at 50% 64%, #fff3cc 0 17%, rgb(255 243 204 / 0) 17.5%), linear-gradient(180deg, var(--color-sol) 0%, var(--color-coral) 55%, var(--color-rosa) 100%)",
    escena: "mar",
  },
  "fondo-bosque": {
    fondo: () => "linear-gradient(180deg, var(--color-lima-claro) 0%, var(--color-lima) 45%, var(--color-menta) 100%)",
    escena: "pinos",
  },
  "fondo-cuaderno": {
    fondo: (lado) => {
      const paso = Math.max(6, Math.round(lado / 9));
      return `linear-gradient(90deg, transparent 21%, rgb(239 59 93 / 0.55) 21% 22.5%, transparent 22.5%), repeating-linear-gradient(180deg, #ffffff 0 ${paso - 1.5}px, #c9d3ff ${paso - 1.5}px ${paso}px)`;
    },
  },
  "fondo-confeti": {
    fondo: () => "radial-gradient(circle at 50% 40%, #ffffff 0%, var(--color-sol-claro) 70%)",
    escena: "confeti",
  },
  "fondo-noche": {
    fondo: () => "radial-gradient(circle at 70% 20%, #3b42a0 0%, var(--color-noche) 40%, var(--color-noche-hondo) 100%)",
    escena: "luna",
  },
  "fondo-aurora": {
    fondo: () =>
      "radial-gradient(ellipse 70% 40% at 25% 25%, rgb(181 228 69 / 0.75), transparent 70%), radial-gradient(ellipse 60% 45% at 75% 38%, rgb(18 181 198 / 0.8), transparent 70%), radial-gradient(ellipse 80% 50% at 50% 72%, rgb(122 76 245 / 0.75), transparent 75%), linear-gradient(180deg, #14174a, #2a2f7a)",
  },
};

function EscenaFondo({ escena }: { escena: Escena }) {
  switch (escena) {
    case "mar":
      return (
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
          {[62, 67.5, 72.5].map((y, i) => (
            <rect key={y} x="28" y={y} width="44" height={1.6 + i * 0.6} fill="var(--color-coral)" />
          ))}
          <rect x="0" y="74" width="100" height="26" fill="var(--color-rosa-hondo)" opacity="0.55" />
          <path d="M8 82 q6 -3 12 0 t12 0 M58 88 q6 -3 12 0 t12 0 M30 94 q6 -3 12 0 t12 0" fill="none" stroke="#ffe0ef" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
        </svg>
      );
    case "pinos":
      return (
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
          <circle cx="76" cy="24" r="9" fill="#ffffff" opacity="0.55" />
          {[
            [8, 70, 15, "var(--color-turquesa-hondo)"],
            [24, 62, 19, "var(--color-menta-hondo)"],
            [78, 64, 18, "var(--color-menta-hondo)"],
            [92, 72, 14, "var(--color-turquesa-hondo)"],
            [62, 76, 12, "var(--color-turquesa-hondo)"],
          ].map(([x, y, a, c]) => (
            <path
              key={`${x}-${y}`}
              d={`M${x} ${y} l${Number(a) / 2} ${Number(a) * 1.5} h-${a} z M${x} ${Number(y) + Number(a) * 0.55} l${Number(a) / 1.6} ${Number(a) * 1.5} h-${Number(a) * 1.25} z`}
              fill={String(c)}
            />
          ))}
          <rect x="0" y="92" width="100" height="8" fill="var(--color-menta-hondo)" />
        </svg>
      );
    case "luna":
      return (
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
          <defs>
            <mask id="creciente">
              <rect width="100" height="100" fill="#fff" />
              <circle cx="80" cy="20" r="11" fill="#000" />
            </mask>
          </defs>
          <circle cx="74" cy="24" r="12" fill="#fff3cc" mask="url(#creciente)" />
          {[
            [14, 18, 1.4],
            [30, 10, 0.9],
            [46, 22, 1.1],
            [20, 40, 0.8],
            [88, 48, 1.2],
            [10, 62, 1],
            [56, 8, 0.8],
            [92, 78, 0.9],
          ].map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#ffffff" />
          ))}
        </svg>
      );
    case "confeti":
      return (
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
          {[
            [12, 20, 20, "var(--color-rosa)"],
            [28, 8, -30, "var(--color-cobalto)"],
            [70, 12, 45, "var(--color-menta)"],
            [86, 30, -15, "var(--color-coral)"],
            [10, 52, 60, "var(--color-uva)"],
            [90, 60, 25, "var(--color-sol-hondo)"],
            [20, 80, -40, "var(--color-turquesa)"],
            [78, 86, 70, "var(--color-rosa)"],
            [50, 6, 10, "var(--color-coral)"],
            [40, 92, -20, "var(--color-cobalto)"],
          ].map(([x, y, giro, c]) => (
            <rect
              key={`${x}-${y}`}
              x={Number(x) - 3}
              y={Number(y) - 1.2}
              width="6"
              height="2.4"
              rx="0.8"
              fill={String(c)}
              transform={`rotate(${giro} ${x} ${y})`}
            />
          ))}
        </svg>
      );
  }
}

// ─────────────────────────────────────────────────────────────
// Marcos: aro con material propio y adornos alrededor
// ─────────────────────────────────────────────────────────────

type Adorno = "laurel" | "estrellas" | "corona" | "muescas" | "facetas";

interface EstiloMarco {
  /** Material del aro (cualquier fondo CSS). */
  aro: string;
  /** Grosor del aro respecto al lado del avatar. */
  grosor: number;
  brillo?: boolean;
  resplandor?: string;
  adornos?: Adorno[];
}

const ORO = "conic-gradient(from 200deg, #fff3cc, #ffc21a 16%, #c98f00 33%, #ffe27a 50%, #c98f00 68%, #ffc21a 84%, #fff3cc)";

const MARCOS: Record<string, EstiloMarco> = {
  "marco-dorado": { aro: ORO, grosor: 0.07, brillo: true },
  "marco-claret": {
    aro: "linear-gradient(140deg, var(--color-rosa), var(--color-uva) 70%, var(--color-uva-hondo))",
    grosor: 0.065,
    adornos: ["muescas"],
  },
  "marco-laurel": { aro: "linear-gradient(var(--color-menta-hondo), var(--color-menta-hondo))", grosor: 0.028, adornos: ["laurel"] },
  "marco-neon": {
    aro: "linear-gradient(var(--color-cobalto), var(--color-cobalto))",
    grosor: 0.04,
    resplandor:
      "0 0 0 2px rgb(255 255 255 / 0.55), 0 0 14px 3px rgb(46 75 255 / 0.75), 0 0 32px 8px rgb(255 79 163 / 0.45)",
  },
  "marco-cristal": {
    aro: "conic-gradient(#d5f3f6, #12b5c6 12%, #ebe3ff 25%, #7a4cf5 37%, #ffe0ef 50%, #ff4fa3 62%, #fff3cc 75%, #12b5c6 87%, #d5f3f6)",
    grosor: 0.08,
    brillo: true,
    adornos: ["facetas"],
  },
  "marco-estelar": { aro: "linear-gradient(var(--color-sol), var(--color-sol))", grosor: 0.025, adornos: ["estrellas"] },
  "marco-campeon": { aro: ORO, grosor: 0.085, brillo: true, adornos: ["laurel", "corona"] },
};

/** Puntos sobre una circunferencia de radio r alrededor de (50, 50). */
function punto(grados: number, r: number) {
  const rad = (grados * Math.PI) / 180;
  return { x: 50 + r * Math.cos(rad), y: 50 + r * Math.sin(rad) };
}

const HOJAS_LAUREL = Array.from({ length: 9 }, (_, i) => 100 + i * 16);

function AdornoMarco({ adorno, radioAro }: { adorno: Adorno; radioAro: number }): ReactNode {
  switch (adorno) {
    case "laurel":
      return (
        <g>
          {HOJAS_LAUREL.flatMap((g) => [g, 180 - g]).map((g, i) => {
            const p = punto(g, radioAro + 3.5);
            const tangente = g + (g > 90 && g < 270 ? 90 : -90) + (i % 2 === 0 ? 28 : -28);
            return (
              <ellipse
                key={`${g}-${i}`}
                cx={p.x}
                cy={p.y}
                rx="5.4"
                ry="2.3"
                fill={i % 3 === 0 ? "var(--color-lima-hondo)" : "var(--color-menta-hondo)"}
                transform={`rotate(${tangente} ${p.x} ${p.y})`}
              />
            );
          })}
        </g>
      );
    case "estrellas":
      return (
        <g className="origin-center animate-[spin_24s_linear_infinite] motion-reduce:animate-none" style={{ transformBox: "view-box" }}>
          {[20, 140, 260].map((g) => {
            const p = punto(g, radioAro);
            return (
              <path
                key={g}
                d={`M${p.x} ${p.y - 6} Q${p.x} ${p.y} ${p.x + 6} ${p.y} Q${p.x} ${p.y} ${p.x} ${p.y + 6} Q${p.x} ${p.y} ${p.x - 6} ${p.y} Q${p.x} ${p.y} ${p.x} ${p.y - 6}z`}
                fill="#ffe27a"
                stroke="var(--color-sol-hondo)"
                strokeWidth="0.6"
              />
            );
          })}
          {[80, 200, 320].map((g) => {
            const p = punto(g, radioAro);
            return <circle key={g} cx={p.x} cy={p.y} r="1.5" fill="#ffffff" />;
          })}
        </g>
      );
    case "corona":
      return (
        <path
          d="M38 -4 L41 -14 L46 -8 L50 -17 L54 -8 L59 -14 L62 -4 Z"
          fill="#ffc21a"
          stroke="var(--color-sol-hondo)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      );
    case "muescas":
      return (
        <circle
          cx="50"
          cy="50"
          r={radioAro + 2.6}
          fill="none"
          stroke="var(--color-uva-hondo)"
          strokeWidth="1.6"
          strokeDasharray="2 4.2"
          strokeLinecap="round"
        />
      );
    case "facetas":
      return (
        <g stroke="#ffffff" strokeWidth="0.9" strokeLinecap="round" opacity="0.85">
          {Array.from({ length: 12 }, (_, i) => i * 30 + 8).map((g) => {
            const a = punto(g, radioAro - 3);
            const b = punto(g + 6, radioAro + 3);
            return <line key={g} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
          })}
        </g>
      );
  }
}

const MASCARA_ARO: CSSProperties = {
  WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
  WebkitMaskComposite: "xor",
  mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
};

interface PropsAvatar {
  personaje?: string | null;
  marco?: string | null;
  fondo?: string | null;
  tamano?: number;
  animo?: "tranquila" | "feliz" | "celebra" | "triste" | "atenta";
  className?: string;
}

/** El águila del estudiante con el marco y el fondo que tenga puestos. */
export function AvatarVestido({ personaje, marco, fondo, tamano = 120, animo = "feliz", className }: PropsAvatar) {
  const lado = Math.round(tamano * 1.22);
  const m = marco ? MARCOS[marco] : undefined;
  const f = fondo ? FONDOS[fondo] : undefined;
  const grosor = m ? Math.max(3, Math.round(lado * m.grosor)) : 0;
  // En unidades del SVG de adornos (el círculo del avatar mide 100).
  const radioAro = 50 + ((grosor / lado) * 100) / 2;

  return (
    <span className={unir("relative inline-grid shrink-0 place-items-center", className)} style={{ width: lado, height: lado }}>
      <span
        aria-hidden
        className="absolute inset-0 overflow-hidden rounded-full bg-papel-hondo"
        style={f ? { background: f.fondo(lado) } : undefined}
      >
        {f?.escena && <EscenaFondo escena={f.escena} />}
      </span>
      {f && (
        <span
          aria-hidden
          className="absolute inset-0 rounded-full"
          style={{ boxShadow: "inset 0 0 0 1px rgb(23 26 69 / 0.16), 0 0 0 2px rgb(255 255 255 / 0.4)" }}
        />
      )}

      {m?.resplandor && (
        <span aria-hidden className="absolute rounded-full" style={{ inset: -grosor, boxShadow: m.resplandor }} />
      )}
      {m && (
        <span
          aria-hidden
          className="absolute rounded-full"
          style={{ inset: -grosor, padding: grosor, background: m.aro, ...MASCARA_ARO }}
        />
      )}

      <Aguila personaje={personaje} tamano={tamano} animo={animo} decorativa className="relative" />

      {m && (m.brillo || m.adornos) && (
        <svg
          aria-hidden
          viewBox="-20 -20 140 140"
          className="pointer-events-none absolute overflow-visible"
          style={{ inset: "-20%", width: "140%", height: "140%" }}
        >
          {m.adornos?.map((a) => (
            <AdornoMarco key={a} adorno={a} radioAro={radioAro} />
          ))}
          {m.brillo && (
            <path
              d={`M${punto(200, radioAro).x} ${punto(200, radioAro).y} A ${radioAro} ${radioAro} 0 0 1 ${punto(250, radioAro).x} ${punto(250, radioAro).y}`}
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.85"
            />
          )}
        </svg>
      )}
    </span>
  );
}
