import type { ReactElement } from "react";

/**
 * Un símbolo propio por unidad del camino, según lo que enseña. Las unidades
 * son tramos de 10 secciones; cada etapa tiene 5. Mismo trazo redondeado de
 * 24 px que el resto de iconos de la app.
 */

/** Tema de cada unidad (el de su primera sección), por etapa. */
export const TEMAS_UNIDAD: readonly (readonly string[])[] = [
  ["Saludos", "Edad y origen", "Cortesía básica", "Verbo to be", "Datos personales"],
  ["En la cafetería", "Comidas y bebidas", "Compras simples", "How much", "Sustantivos y artículos"],
  ["Lugares de la ciudad", "Transporte urbano", "Pedir ayuda", "En la estación", "Preguntas con where y how"],
  ["Rutinas diarias", "Horario escolar", "Tercera persona singular", "Días y horas", "Hábitos saludables"],
  ["Cambios y devoluciones", "Quejas educadas", "Resolver problemas", "Tallas y medidas", "Lenguaje de reclamación"],
  ["Opiniones personales", "Contrastes", "Comparaciones", "Argumentos", "Comparativas cotidianas"],
  ["Condiciones", "Persuasión", "Falsos amigos", "Concesiones", "Negociación"],
  ["Expresiones idiomáticas", "Ironía y doble sentido", "Matices pragmáticos", "Registro formal", "Cambio y resiliencia"],
];

const TRAZOS: Record<string, ReactElement> = {
  // Etapa 1
  Saludos: (
    <>
      <g transform="rotate(-12 12 14)">
        <path d="M7.2 12.4V7.3a1.3 1.3 0 0 1 2.6 0V5.3a1.3 1.3 0 0 1 2.6 0V6.3a1.3 1.3 0 0 1 2.6 0V8.3a1.3 1.3 0 0 1 2.6 0V15c0 3.3-2.4 5.8-5.2 5.8-2.2 0-3.6-.9-4.7-2.4L4.6 14.7a1.3 1.3 0 0 1 2-1.6l.6.7z" />
        <path d="M9.8 7.3V12M12.4 5.3V12M15 6.3V12" />
      </g>
      <path d="M2.6 9.6c-.4-1.9 0-3.6 1.2-5M21.4 3.2c1.3 1.2 1.9 2.9 1.6 4.8" />
    </>
  ),
  "Edad y origen": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <ellipse cx="12" cy="12" rx="3.8" ry="8.5" />
    </>
  ),
  "Cortesía básica": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9 10h.01M15 10h.01M8.2 14c.9 1.7 2.2 2.6 3.8 2.6s2.9-.9 3.8-2.6" />
    </>
  ),
  "Verbo to be": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.2 10.2h7.6M8.2 13.8h7.6" />
    </>
  ),
  "Datos personales": (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <circle cx="9" cy="10.8" r="2" />
      <path d="M5.8 16.2c.6-1.6 1.7-2.3 3.2-2.3s2.6.7 3.2 2.3M14.5 10h4M14.5 13.5h3" />
    </>
  ),
  // Etapa 2
  "En la cafetería": (
    <>
      <path d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" />
      <path d="M16 11h1.4a2.4 2.4 0 0 1 0 4.8H15.6M8 3.5c-.8 1 .8 2 0 3.2M12 3.5c-.8 1 .8 2 0 3.2" />
    </>
  ),
  "Comidas y bebidas": (
    <>
      <path d="M6 3v5.5a2.5 2.5 0 0 0 5 0V3M8.5 3v18" />
      <path d="M17 21V3c-2.2 1.6-3.2 4.2-3.2 7.2H17" />
    </>
  ),
  "Compras simples": (
    <>
      <path d="M5.5 8h13l-1 12.5h-11z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </>
  ),
  "How much": (
    <>
      <path d="M3.5 12.2V4.5h7.7l9.3 9.3a1.5 1.5 0 0 1 0 2.1l-5.1 5.1a1.5 1.5 0 0 1-2.1 0z" />
      <circle cx="7.9" cy="8.4" r="1.3" />
    </>
  ),
  "Sustantivos y artículos": (
    <>
      <path d="M3.5 18.5L8 6.5l4.5 12M5.2 14.2h5.6" />
      <circle cx="17" cy="16" r="2.5" />
      <path d="M19.5 13.5v5" />
    </>
  ),
  // Etapa 3
  "Lugares de la ciudad": (
    <>
      <path d="M3 20.5h18M5 20.5V9.5l4.5-2.5v13.5M9.5 20.5V4l6 3v13.5M15.5 20.5v-8l4 1.8v6.2" />
      <path d="M12 10h.01M12 13.5h.01M7.3 12.5h.01" />
    </>
  ),
  "Transporte urbano": (
    <>
      <path d="M5.5 4.5h13a1.5 1.5 0 0 1 1.5 1.5v10.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V6a1.5 1.5 0 0 1 1.5-1.5z" />
      <path d="M4 11h16M7.5 14.6h.01M16.5 14.6h.01M7 18v2.5M17 18v2.5" />
    </>
  ),
  "Pedir ayuda": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.4" />
      <path d="M6 6l3.6 3.6M18 6l-3.6 3.6M6 18l3.6-3.6M18 18l-3.6-3.6" />
    </>
  ),
  "En la estación": (
    <>
      <path d="M8 3.5h8a2.5 2.5 0 0 1 2.5 2.5v9a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3V6A2.5 2.5 0 0 1 8 3.5z" />
      <path d="M5.5 10.5h13M8.7 14.5h.01M15.3 14.5h.01M8.5 18.5l-2 2.5M15.5 18.5l2 2.5" />
    </>
  ),
  "Preguntas con where y how": (
    <>
      <path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0c0 5.4 6.5 11 6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  // Etapa 4
  "Rutinas diarias": (
    <>
      <path d="M6.5 16a5.5 5.5 0 0 1 11 0M3 16h18M7 20h10M12 5v2.5M5 9l1.8 1.6M19 9l-1.8 1.6" />
    </>
  ),
  "Horario escolar": (
    <>
      <path d="M7 9a5 5 0 0 1 10 0v10.5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19.5z" />
      <path d="M10 4.2V3h4v1.2M9.5 14h5v4h-5zM7 12.5H5M17 12.5h2" />
    </>
  ),
  "Tercera persona singular": (
    <>
      <circle cx="9.5" cy="7.5" r="3.2" />
      <path d="M3.5 20c.6-3.6 3-5.5 6-5.5s5.4 1.9 6 5.5" />
      <path d="M20.5 11.2c-.5-.8-3.2-.9-3.2.7 0 1.9 3.6 1 3.6 3 0 1.7-3 1.6-3.7.5" />
    </>
  ),
  "Días y horas": (
    <>
      <path d="M4 6.5h16v13.5H4zM4 10.5h16M8 3.5v4M16 3.5v4" />
      <path d="M8 14.2h.01M12 14.2h.01M16 14.2h.01M8 17.4h.01M12 17.4h.01" />
    </>
  ),
  "Hábitos saludables": (
    <>
      <path d="M12 8c-1.5-1-5-1-5.8 3-.8 4 1.8 9.5 4.3 9.5.8 0 1-.4 1.5-.4s.7.4 1.5.4c2.5 0 5.1-5.5 4.3-9.5C17 7 13.5 7 12 8z" />
      <path d="M12 8c0-2 .8-3.5 2.5-4.5" />
    </>
  ),
  // Etapa 5
  "Cambios y devoluciones": (
    <>
      <path d="M4.5 11a7.5 7.5 0 0 1 13-4M18 3v4h-4M19.5 13a7.5 7.5 0 0 1-13 4M6 21v-4h4" />
    </>
  ),
  "Quejas educadas": (
    <>
      <path d="M4 5h16v11H9.5L5.5 20v-4H4z" />
      <path d="M12 8.2v3.2M12 13.4h.01" />
    </>
  ),
  "Resolver problemas": (
    <>
      <path d="M9.5 18h5M10.2 21h3.6M8.2 14.3a6 6 0 1 1 7.6 0c-.9.8-1.3 1.5-1.3 2.7h-5c0-1.2-.4-1.9-1.3-2.7z" />
    </>
  ),
  "Tallas y medidas": (
    <>
      <path d="M3.5 15.5l12-12 5 5-12 12z" />
      <path d="M7.5 13.5l2 2M10.2 10.8l1.5 1.5M12.8 8.2l2 2" />
    </>
  ),
  "Lenguaje de reclamación": (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4M9 12h6M9 16h4" />
    </>
  ),
  // Etapa 6
  "Opiniones personales": (
    <>
      <path d="M7 11v9H4v-9zM7 11l4-7c1.6 0 2.4 1.2 2.1 2.8L12.6 10H18a2 2 0 0 1 2 2.4l-1.2 6a2 2 0 0 1-2 1.6H7" />
    </>
  ),
  Contrastes: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
    </>
  ),
  Comparaciones: (
    <>
      <path d="M12 4v16M7.5 20h9M5 7.5h14M5 7.5l-2.5 6a2.5 2.5 0 0 0 5 0zM19 7.5l-2.5 6a2.5 2.5 0 0 0 5 0z" />
    </>
  ),
  Argumentos: (
    <>
      <path d="M4 10v4h3l7 4V6L7 10zM17.2 9.4a3.6 3.6 0 0 1 0 5.2" />
    </>
  ),
  "Comparativas cotidianas": (
    <>
      <path d="M3 20.5h18M5 20.5v-8h4v8M10 20.5V5.5h4v15M15 20.5v-11h4v11" />
    </>
  ),
  // Etapa 7
  Condiciones: (
    <>
      <path d="M12 18.5V13M12 13c0-3.2-6-2.4-6-5.5M12 13c0-3.2 6-2.4 6-5.5" />
      <circle cx="6" cy="5.8" r="1.7" />
      <circle cx="18" cy="5.8" r="1.7" />
      <circle cx="12" cy="20" r="1.5" />
    </>
  ),
  Persuasión: (
    <>
      <path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4zM6 7.5h4M14 7.5h4" />
    </>
  ),
  "Falsos amigos": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.4 10.2h7.2M8.4 13.8h7.2M14 6.8l-4 10.4" />
    </>
  ),
  Concesiones: (
    <>
      <path d="M3 12h5.5M21 12h-5.5M6.5 8l4 4-4 4M17.5 8l-4 4 4 4" />
    </>
  ),
  Negociación: (
    <>
      <path d="M5 7.5c0-1.4 3.1-2.5 7-2.5s7 1.1 7 2.5-3.1 2.5-7 2.5-7-1.1-7-2.5zM5 7.5v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4M5 11.5v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4" />
    </>
  ),
  // Etapa 8
  "Expresiones idiomáticas": (
    <>
      <path d="M4 5h16v11H9.5L5.5 20v-4H4z" />
      <path d="M7.5 10.5c1-1.4 2-1.4 3 0s2 1.4 3 0 2-1.4 3 0" />
    </>
  ),
  "Ironía y doble sentido": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9 10h.01M13.4 10.4h3M8.2 14.2c1.2 1.8 3.4 2.8 5.6 2.2 1-.3 1.8-.9 2.2-1.6" />
    </>
  ),
  "Matices pragmáticos": (
    <>
      <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.9 1.6-2-.4-1.2.3-2 1.6-2H17a3.5 3.5 0 0 0 3.5-3.5C20.5 6.7 16.8 3.5 12 3.5z" />
      <path d="M7.8 11.5h.01M10.2 7.7h.01M14.8 7.7h.01" />
    </>
  ),
  "Registro formal": (
    <>
      <path d="M12 4.2l-2.2 3 2.2 1.6 2.2-1.6zM10.8 9L8.8 19.8 12 21.5l3.2-1.7L13.2 9" />
    </>
  ),
  "Cambio y resiliencia": (
    <>
      <path d="M3 19.5l6-10 3.5 5.5 2.3-3.5 6.2 8z" />
      <path d="M9 9.5V4.5l3.2 1.3L9 7.2" />
    </>
  ),
};

/** Tema de la unidad a la que pertenece una sección (10 secciones por unidad). */
export function temaDeUnidad(etapa: number, seccion: number): string | undefined {
  return TEMAS_UNIDAD[etapa - 1]?.[Math.floor((seccion - 1) / 10)];
}

export function IconoUnidad({
  etapa,
  seccion,
  tamano = 24,
  grosor = 2,
  className,
}: {
  etapa: number;
  seccion: number;
  tamano?: number;
  grosor?: number;
  className?: string;
}) {
  const tema = temaDeUnidad(etapa, seccion);
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamano}
      height={tamano}
      fill="none"
      stroke="currentColor"
      strokeWidth={grosor}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
      focusable="false"
    >
      {(tema && TRAZOS[tema]) ?? <circle cx="12" cy="12" r="8" />}
    </svg>
  );
}

/** Todos los temas con símbolo, para revisarlos juntos. */
export const TEMAS_CON_SIMBOLO = Object.keys(TRAZOS);
