import type { ReactElement } from "react";

/**
 * Iconos de trazo propio en una rejilla de 24 px. Trazo redondeado de 2 px
 * para que convivan con la tipografía Bricolage sin parecer de una librería.
 */
const TRAZOS = {
  check: <path d="M5 12.5l4.2 4.2L19 7" />,
  x: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  mas: <path d="M12 5v14M5 12h14" />,
  fuego: (
    <path d="M12 2.8c1 3.4 5.6 5.6 5.6 10.9a5.6 5.6 0 0 1-11.2 0c0-2.6 1.3-4.5 2.9-5.7.1 2 .9 3.2 2.2 3.8-.4-3 .1-6 .5-9z" />
  ),
  rayo: <path d="M13.2 2.5L4.8 13.4h6.4l-1 8.1 8.6-11.2h-6.6z" />,
  diamante: (
    <>
      <path d="M6.6 4h10.8L21 9l-9 11.5L3 9z" />
      <path d="M3 9h18M9.6 4L8 9l4 11.5L16 9l-1.6-5" />
    </>
  ),
  corazon: (
    <path d="M12 20s-7.6-4.6-7.6-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.6 2.5C19.6 15.4 12 20 12 20z" />
  ),
  "corazon-roto": (
    <>
      <path d="M12 20s-7.6-4.6-7.6-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.6 2.5C19.6 15.4 12 20 12 20z" />
      <path d="M12 7.3l-2.5 4.3 4 .9-2.3 4.3" />
    </>
  ),
  /** Mano que saluda: contorno cerrado con cuatro dedos, pulgar y dos ondas de movimiento. */
  saludo: (
    <>
      <g transform="rotate(-12 12 14)">
        <path d="M7.2 12.4V7.3a1.3 1.3 0 0 1 2.6 0V5.3a1.3 1.3 0 0 1 2.6 0V6.3a1.3 1.3 0 0 1 2.6 0V8.3a1.3 1.3 0 0 1 2.6 0V15c0 3.3-2.4 5.8-5.2 5.8-2.2 0-3.6-.9-4.7-2.4L4.6 14.7a1.3 1.3 0 0 1 2-1.6l.6.7z" />
        <path d="M9.8 7.3V12M12.4 5.3V12M15 6.3V12" />
      </g>
      <path d="M2.6 9.6c-.4-1.9 0-3.6 1.2-5M21.4 3.2c1.3 1.2 1.9 2.9 1.6 4.8" />
    </>
  ),
  usuario: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.6 20.5c.9-3.9 3.9-6 7.4-6s6.5 2.1 7.4 6" />
    </>
  ),
  ruta: (
    <>
      <circle cx="6" cy="18.5" r="2" />
      <circle cx="18" cy="5.5" r="2" />
      <path d="M8 18.5h7a3.25 3.25 0 0 0 0-6.5H9a3.25 3.25 0 0 1 0-6.5h7" />
    </>
  ),
  volumen: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11" />
    </>
  ),
  libro: (
    <>
      <path d="M4 5.5c2.5-1.2 5.3-1.2 8 .5 2.7-1.7 5.5-1.7 8-.5v13c-2.5-1.2-5.3-1.2-8 .5-2.7-1.7-5.5-1.7-8-.5z" />
      <path d="M12 6v13.5" />
    </>
  ),
  trofeo: (
    <>
      <path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0z" />
      <path d="M7.5 6h-3a3 3 0 0 0 3 4.5M16.5 6h3a3 3 0 0 1-3 4.5M12 13.5V17M8.5 20.5h7" />
    </>
  ),
  nieve: (
    <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.6 4.6L12 6.6l2.4-2M9.6 19.4l2.4-2 2.4 2" />
  ),
  marco: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2.5" />
      <rect x="7.5" y="7.5" width="9" height="9" rx="1" />
    </>
  ),
  medalla: (
    <>
      <circle cx="12" cy="15" r="5" />
      <path d="M8.5 3.5l2.6 6.7M15.5 3.5l-2.6 6.7M8.5 3.5h7" />
    </>
  ),
  corona: <path d="M3.5 8l4.2 3.5L12 5l4.3 6.5L20.5 8l-1.8 10.5H5.3zM5.5 21h13" />,
  pluma: <path d="M20 4C13 4 7.5 8.8 6.5 16.5L5 20M20 4c.5 7.5-4.5 12.5-13.5 12.5M10 14l4.5-4.5" />,
  campana: <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0" />,
  sol: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  hoja: <path d="M5 19C5 10.5 10.5 5 20 5c0 9.5-5.5 15-14 15M5 19l8-8" />,
  estrella: (
    <path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" />
  ),
  candado: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5V17" />
    </>
  ),
  microfono: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
    </>
  ),
  casa: <path d="M4 10.5L12 4l8 6.5V20h-5v-5.5H9V20H4z" />,
  tienda: <path d="M4.5 8h15l-1 12h-13zM9 8V6.5a3 3 0 0 1 6 0V8" />,
  ranking: <path d="M3.5 20.5h17M5 20.5v-6h4.5v6M9.5 20.5V9h5v11.5M14.5 20.5V12H19v8.5" />,
  salir: <path d="M14 4.5h4.5v15H14M10 8l-4 4 4 4M6 12h10" />,
  ajustes: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  reloj: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  copiar: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 5.5V5A1.5 1.5 0 0 0 14 3.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h.5" />
    </>
  ),
  recargar: <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4" />,
  ojo: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  "flecha-izq": <path d="M19 12H5M11 6l-6 6 6 6" />,
  "flecha-der": <path d="M5 12h14M13 6l6 6-6 6" />,
  saltar: <path d="M6 13l6-6 6 6M6 19l6-6 6 6" />,
  pizarra: (
    <>
      <rect x="3.5" y="4.5" width="17" height="11" rx="1.5" />
      <path d="M8 20.5l2-5M16 20.5l-2-5M7 8.5h6M7 11.5h9" />
    </>
  ),
  diana: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.8" />
      <circle cx="12" cy="12" r="1.2" />
    </>
  ),
  calendario: (
    <>
      <rect x="4" y="5.5" width="16" height="15" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  basura: <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />,
  grupo: (
    <>
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19.5c.7-3.2 2.9-5 5.5-5s4.8 1.8 5.5 5" />
      <path d="M15.5 5.8a3 3 0 0 1 0 5.4M17.5 14.8c1.5.6 2.6 2.2 3 4.7" />
    </>
  ),
} satisfies Record<string, ReactElement>;

export type NombreIcono = keyof typeof TRAZOS;

interface PropsIcono {
  nombre: NombreIcono;
  tamano?: number;
  grosor?: number;
  /** Rellena la forma con el color actual (estrellas ganadas, corazones). */
  relleno?: boolean;
  className?: string;
  /** Si se indica, el icono se anuncia; si no, es decorativo. */
  titulo?: string;
}

export function Icono({
  nombre,
  tamano = 20,
  grosor = 2,
  relleno = false,
  className,
  titulo,
}: PropsIcono) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamano}
      height={tamano}
      fill={relleno ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={grosor}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={titulo ? "img" : undefined}
      aria-hidden={titulo ? undefined : true}
      aria-label={titulo}
      focusable="false"
    >
      {TRAZOS[nombre]}
    </svg>
  );
}
