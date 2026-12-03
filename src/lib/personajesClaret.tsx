"use client";

export type RangoRankedNombre = "Bronce" | "Plata" | "Oro" | "Platino" | "Diamante";
export type EstiloRasgoAguila = "clasica" | "visor" | "aureola" | "cresta-doble";

export interface PersonajeAvatar {
  id: string;
  nombre: string;
  rol: string;
  esDeRango: boolean;
  rangoRequerido: RangoRankedNombre;
  rpRequerido: number;
  rasgo: EstiloRasgoAguila;
  cuerpo: string;
  bordeCuerpo: string;
  ala: string;
  bordeAla: string;
  plumaAla: string;
  medallon: string;
  bordeMedallon: string;
  emblema: string;
  cresta: string;
  bordeCresta: string;
  pico: string;
  bordePico: string;
  ceja: string;
  acento: string;
  texturaColor?: string;
  /** Las skins de tienda requieren además haberlas comprado. */
  esDeTienda?: boolean;
}

export const STORAGE_KEY_AVATAR = "educlaret_personaje_id";

export function skinDesbloqueada(
  skin: PersonajeAvatar,
  rpActual: number,
  skinsPoseidas: readonly string[] = []
): boolean {
  if (skin.esDeTienda) return skinsPoseidas.includes(skin.id);
  return rpActual >= skin.rpRequerido;
}

export const PERSONAJES_CLARET: PersonajeAvatar[] = [
  {
    id: "basica-amarilla",
    nombre: "Águila Amarilla",
    rol: "Básica · Desbloqueada",
    esDeRango: false,
    rangoRequerido: "Bronce",
    rpRequerido: 0,
    rasgo: "clasica",
    cuerpo: "#ca8a04",
    bordeCuerpo: "#713f12",
    ala: "#a16207",
    bordeAla: "#422006",
    plumaAla: "#fef08a",
    medallon: "#fef9c3",
    bordeMedallon: "#eab308",
    emblema: "#ca8a04",
    cresta: "#fefce8",
    bordeCresta: "#713f12",
    pico: "#facc15",
    bordePico: "#713f12",
    ceja: "#422006",
    acento: "#eab308",
  },
  {
    id: "basica-morada",
    nombre: "Águila Morada",
    rol: "Básica · Desbloqueada",
    esDeRango: false,
    rangoRequerido: "Bronce",
    rpRequerido: 0,
    rasgo: "cresta-doble",
    cuerpo: "#7e22ce",
    bordeCuerpo: "#3b0764",
    ala: "#6b21a8",
    bordeAla: "#3b0764",
    plumaAla: "#d8b4fe",
    medallon: "#f3e8ff",
    bordeMedallon: "#a855f7",
    emblema: "#7e22ce",
    cresta: "#faf5ff",
    bordeCresta: "#3b0764",
    pico: "#facc15",
    bordePico: "#713f12",
    ceja: "#3b0764",
    acento: "#a855f7",
  },
  {
    id: "basica-azul",
    nombre: "Águila Azul",
    rol: "Básica · Desbloqueada",
    esDeRango: false,
    rangoRequerido: "Bronce",
    rpRequerido: 0,
    rasgo: "visor",
    cuerpo: "#1d4ed8",
    bordeCuerpo: "#172554",
    ala: "#1e40af",
    bordeAla: "#172554",
    plumaAla: "#93c5fd",
    medallon: "#dbeafe",
    bordeMedallon: "#3b82f6",
    emblema: "#1d4ed8",
    cresta: "#eff6ff",
    bordeCresta: "#172554",
    pico: "#facc15",
    bordePico: "#713f12",
    ceja: "#172554",
    acento: "#3b82f6",
  },
  {
    id: "basica-verde",
    nombre: "Águila Verde",
    rol: "Básica · Desbloqueada",
    esDeRango: false,
    rangoRequerido: "Bronce",
    rpRequerido: 0,
    rasgo: "clasica",
    cuerpo: "#15803d",
    bordeCuerpo: "#052e16",
    ala: "#166534",
    bordeAla: "#052e16",
    plumaAla: "#86efac",
    medallon: "#dcfce7",
    bordeMedallon: "#22c55e",
    emblema: "#15803d",
    cresta: "#f0fdf4",
    bordeCresta: "#052e16",
    pico: "#facc15",
    bordePico: "#713f12",
    ceja: "#052e16",
    acento: "#22c55e",
  },
  {
    id: "rango-bronce-rojo",
    nombre: "Águila Bronce Carmesí",
    rol: "Rango Bronce · Textura",
    esDeRango: true,
    rangoRequerido: "Bronce",
    rpRequerido: 0,
    rasgo: "cresta-doble",
    cuerpo: "#9f1239",
    bordeCuerpo: "#4c0519",
    ala: "#881337",
    bordeAla: "#4c0519",
    plumaAla: "#fda4af",
    medallon: "#fecdd3",
    bordeMedallon: "#e11d48",
    emblema: "#9f1239",
    cresta: "#ffe4e6",
    bordeCresta: "#4c0519",
    pico: "#facc15",
    bordePico: "#713f12",
    ceja: "#4c0519",
    acento: "#e11d48",
    texturaColor: "#fde047",
  },
  {
    id: "rango-plata",
    nombre: "Águila Plata",
    rol: "Rango Plata · Textura",
    esDeRango: true,
    rangoRequerido: "Plata",
    rpRequerido: 150,
    rasgo: "visor",
    cuerpo: "#475569",
    bordeCuerpo: "#0f172a",
    ala: "#334155",
    bordeAla: "#0f172a",
    plumaAla: "#e2e8f0",
    medallon: "#f8fafc",
    bordeMedallon: "#94a3b8",
    emblema: "#475569",
    cresta: "#ffffff",
    bordeCresta: "#0f172a",
    pico: "#facc15",
    bordePico: "#713f12",
    ceja: "#0f172a",
    acento: "#94a3b8",
    texturaColor: "#e2e8f0",
  },
  {
    id: "rango-oro",
    nombre: "Águila Oro",
    rol: "Rango Oro · Textura",
    esDeRango: true,
    rangoRequerido: "Oro",
    rpRequerido: 350,
    rasgo: "aureola",
    cuerpo: "#b45309",
    bordeCuerpo: "#451a03",
    ala: "#92400e",
    bordeAla: "#451a03",
    plumaAla: "#fde047",
    medallon: "#fef9c3",
    bordeMedallon: "#eab308",
    emblema: "#b45309",
    cresta: "#fef08a",
    bordeCresta: "#451a03",
    pico: "#facc15",
    bordePico: "#713f12",
    ceja: "#451a03",
    acento: "#eab308",
    texturaColor: "#fef08a",
  },
  {
    id: "rango-platino",
    nombre: "Águila Platino",
    rol: "Rango Platino · Textura",
    esDeRango: true,
    rangoRequerido: "Platino",
    rpRequerido: 600,
    rasgo: "visor",
    cuerpo: "#0e7490",
    bordeCuerpo: "#083344",
    ala: "#155e75",
    bordeAla: "#083344",
    plumaAla: "#a5f3fc",
    medallon: "#ecfeff",
    bordeMedallon: "#22d3ee",
    emblema: "#0e7490",
    cresta: "#cffafe",
    bordeCresta: "#083344",
    pico: "#fde047",
    bordePico: "#713f12",
    ceja: "#083344",
    acento: "#06b6d4",
    texturaColor: "#a5f3fc",
  },
  {
    id: "rango-diamante",
    nombre: "Águila Diamante",
    rol: "Rango Diamante · Textura",
    esDeRango: true,
    rangoRequerido: "Diamante",
    rpRequerido: 900,
    rasgo: "aureola",
    cuerpo: "#3730a3",
    bordeCuerpo: "#1e1b4b",
    ala: "#312e81",
    bordeAla: "#1e1b4b",
    plumaAla: "#c7d2fe",
    medallon: "#eef2ff",
    bordeMedallon: "#818cf8",
    emblema: "#3730a3",
    cresta: "#e0e7ff",
    bordeCresta: "#1e1b4b",
    pico: "#facc15",
    bordePico: "#713f12",
    ceja: "#1e1b4b",
    acento: "#6366f1",
    texturaColor: "#c7d2fe",
  },
  {
    id: "tienda-carmesi",
    nombre: "Águila Carmesí",
    rol: "Tienda · Exclusiva",
    esDeRango: false,
    esDeTienda: true,
    rangoRequerido: "Bronce",
    rpRequerido: 0,
    rasgo: "cresta-doble",
    cuerpo: "#b91c1c",
    bordeCuerpo: "#450a0a",
    ala: "#991b1b",
    bordeAla: "#450a0a",
    plumaAla: "#fca5a5",
    medallon: "#fef3c7",
    bordeMedallon: "#f59e0b",
    emblema: "#b91c1c",
    cresta: "#fecaca",
    bordeCresta: "#450a0a",
    pico: "#fbbf24",
    bordePico: "#78350f",
    ceja: "#450a0a",
    acento: "#ef4444",
  },
  {
    id: "tienda-esmeralda",
    nombre: "Águila Esmeralda",
    rol: "Tienda · Exclusiva",
    esDeRango: false,
    esDeTienda: true,
    rangoRequerido: "Bronce",
    rpRequerido: 0,
    rasgo: "cresta-doble",
    cuerpo: "#047857",
    bordeCuerpo: "#022c22",
    ala: "#065f46",
    bordeAla: "#022c22",
    plumaAla: "#6ee7b7",
    medallon: "#d1fae5",
    bordeMedallon: "#10b981",
    emblema: "#047857",
    cresta: "#a7f3d0",
    bordeCresta: "#022c22",
    pico: "#fbbf24",
    bordePico: "#78350f",
    ceja: "#022c22",
    acento: "#34d399",
  },
  {
    id: "tienda-zafiro",
    nombre: "Águila Zafiro",
    rol: "Tienda · Exclusiva",
    esDeRango: false,
    esDeTienda: true,
    rangoRequerido: "Bronce",
    rpRequerido: 0,
    rasgo: "visor",
    cuerpo: "#1d4ed8",
    bordeCuerpo: "#172554",
    ala: "#1e40af",
    bordeAla: "#172554",
    plumaAla: "#93c5fd",
    medallon: "#dbeafe",
    bordeMedallon: "#60a5fa",
    emblema: "#1d4ed8",
    cresta: "#bfdbfe",
    bordeCresta: "#172554",
    pico: "#e2e8f0",
    bordePico: "#475569",
    ceja: "#172554",
    acento: "#38bdf8",
  },
  {
    id: "tienda-obsidiana",
    nombre: "Águila Obsidiana",
    rol: "Tienda · Exclusiva",
    esDeRango: false,
    esDeTienda: true,
    rangoRequerido: "Bronce",
    rpRequerido: 0,
    rasgo: "aureola",
    cuerpo: "#1f2937",
    bordeCuerpo: "#030712",
    ala: "#111827",
    bordeAla: "#030712",
    plumaAla: "#9ca3af",
    medallon: "#fef3c7",
    bordeMedallon: "#d97706",
    emblema: "#1f2937",
    cresta: "#d1d5db",
    bordeCresta: "#030712",
    pico: "#f59e0b",
    bordePico: "#78350f",
    ceja: "#030712",
    acento: "#f59e0b",
    texturaColor: "#f59e0b",
  },
];

export function AvatarPersonaje({
  personaje,
  sizeClass = "h-12 w-12",
}: {
  personaje: PersonajeAvatar;
  sizeClass?: string;
}) {
  const patternId = `textura-rango-${personaje.id}`;

  return (
    <svg
      viewBox="0 0 168 156"
      className={sizeClass}
      aria-label={personaje.nombre}
      role="img"
    >
      <defs>
        {personaje.esDeRango && (
          <pattern
            id={patternId}
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(35)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="8"
              stroke={personaje.texturaColor ?? "#ffffff"}
              strokeWidth="2.2"
              opacity="0.35"
            />
            <circle
              cx="4"
              cy="4"
              r="1.1"
              fill={personaje.texturaColor ?? "#ffffff"}
              opacity="0.45"
            />
          </pattern>
        )}
      </defs>

      <ellipse cx="84" cy="144" rx="42" ry="7" fill="#cbd5e1" opacity="0.65" />

      {personaje.rasgo === "aureola" && (
        <ellipse
          cx="84"
          cy="14"
          rx="28"
          ry="5.5"
          fill="none"
          stroke={personaje.plumaAla}
          strokeWidth="3.2"
        />
      )}

      <g>
        <path
          d="M46 76 C33 65, 19 60, 12 67 L20 73 L10 78 L21 83 L12 89 L23 94 L16 100 C27 103, 38 100, 47 93 Z"
          fill={personaje.ala}
          stroke={personaje.bordeAla}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {personaje.esDeRango && (
          <path
            d="M46 76 C33 65, 19 60, 12 67 L20 73 L10 78 L21 83 L12 89 L23 94 L16 100 C27 103, 38 100, 47 93 Z"
            fill={`url(#${patternId})`}
          />
        )}
        <path
          d="M45 81 C35 75, 26 73, 21 76 M44 86 C35 83, 27 83, 22 87 M44 91 C36 91, 30 92, 26 96"
          stroke={personaje.plumaAla}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>

      <g>
        <path
          d="M122 76 C135 65, 149 60, 156 67 L148 73 L158 78 L147 83 L156 89 L145 94 L152 100 C141 103, 130 100, 121 93 Z"
          fill={personaje.ala}
          stroke={personaje.bordeAla}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {personaje.esDeRango && (
          <path
            d="M122 76 C135 65, 149 60, 156 67 L148 73 L158 78 L147 83 L156 89 L145 94 L152 100 C141 103, 130 100, 121 93 Z"
            fill={`url(#${patternId})`}
          />
        )}
        <path
          d="M123 81 C133 75, 142 73, 147 76 M124 86 C133 83, 141 83, 146 87 M124 91 C132 91, 138 92, 142 96"
          stroke={personaje.plumaAla}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>

      <path
        d="M48 88 C48 70, 63 64, 84 64 C105 64, 120 70, 120 88 L122 124 C122 131, 109 135, 84 135 C59 135, 46 131, 46 124 Z"
        fill={personaje.cuerpo}
        stroke={personaje.bordeCuerpo}
        strokeWidth="2.6"
      />
      {personaje.esDeRango && (
        <path
          d="M48 88 C48 70, 63 64, 84 64 C105 64, 120 70, 120 88 L122 124 C122 131, 109 135, 84 135 C59 135, 46 131, 46 124 Z"
          fill={`url(#${patternId})`}
        />
      )}

      <circle
        cx="84"
        cy="99"
        r="18"
        fill={personaje.medallon}
        stroke={personaje.bordeMedallon}
        strokeWidth="2.2"
      />
      <circle
        cx="84"
        cy="99"
        r="10"
        fill={personaje.emblema}
        stroke={personaje.bordeCuerpo}
        strokeWidth="1.5"
      />

      <path
        d={
          personaje.rasgo === "cresta-doble"
            ? "M64 25 L56 10 L71 19 L78 7 L84 19 L90 7 L97 19 L112 10 L104 25 Z"
            : "M68 25 L60 12 L74 21 L80 9 L86 21 L94 10 L96 22 L106 15 L100 28 Z"
        }
        fill={personaje.cresta}
        stroke={personaje.bordeCresta}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      <path
        d="M50 46 C50 28, 64 21, 84 21 C104 21, 118 28, 118 46 C118 61, 105 70, 84 70 C63 70, 50 61, 50 46 Z"
        fill="#ffffff"
        stroke="#1e293b"
        strokeWidth="2.8"
      />
      <path
        d="M50 46 L44 49 L51 53 L45 57 L52 60 M118 46 L124 49 L117 53 L123 57 L116 60"
        fill="none"
        stroke="#475569"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path d="M56 37 L77 41" stroke={personaje.ceja} strokeWidth="4.6" strokeLinecap="round" />
      <path d="M112 37 L91 41" stroke={personaje.ceja} strokeWidth="4.6" strokeLinecap="round" />
      <circle cx="69" cy="45" r="7.2" fill="#ffffff" stroke="#1e293b" strokeWidth="2.2" />
      <circle cx="99" cy="45" r="7.2" fill="#ffffff" stroke="#1e293b" strokeWidth="2.2" />
      <circle cx="70" cy="45" r="3.6" fill="#0f172a" />
      <circle cx="100" cy="45" r="3.6" fill="#0f172a" />
      <circle cx="71.2" cy="43.3" r="1.4" fill="#ffffff" />
      <circle cx="101.2" cy="43.3" r="1.4" fill="#ffffff" />

      {personaje.rasgo === "visor" && (
        <rect
          x="59"
          y="40.5"
          width="50"
          height="8.5"
          rx="4"
          fill={personaje.acento}
          opacity="0.32"
          stroke={personaje.bordeCresta}
          strokeWidth="1.5"
        />
      )}

      <path
        d="M71 49 L97 49 C95 54.5, 89 58.5, 84 62 C79 58.5, 73 54.5, 71 49 Z"
        fill={personaje.pico}
        stroke={personaje.bordePico}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M72 53.5 Q84 55.2 96 53.5"
        fill="none"
        stroke={personaje.bordePico}
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      <path
        d="M68 135 L64 143 M68 135 L69 143 M100 135 L99 143 M100 135 L104 143"
        stroke={personaje.pico}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}