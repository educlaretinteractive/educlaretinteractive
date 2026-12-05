import type { CSSProperties } from "react";
import { estiloRango } from "@/lib/rangos";
import { unir } from "@/lib/tema";

export type TamanoInsignia = "sm" | "md" | "lg";

const ESCALA: Record<TamanoInsignia, string> = {
  sm: "text-[0.74rem] gap-1.5 px-2.5 py-1",
  md: "text-[0.88rem] gap-2 px-3 py-1.5",
  lg: "text-[1.08rem] gap-2.5 px-4 py-2",
};

const LADO: Record<TamanoInsignia, number> = { sm: 13, md: 16, lg: 20 };

interface PropsInsignia {
  /** Id del artículo del título (titulo-*, racha-*). */
  id: string;
  texto: string;
  tamano?: TamanoInsignia;
  className?: string;
}

/**
 * Cada título tiene su propio emblema tipográfico: un sello, una cinta,
 * una onda de sonido... Nada de medallas genéricas.
 */
export function InsigniaTitulo({ id, texto, tamano = "md", className }: PropsInsignia) {
  const lado = LADO[tamano];
  const base = unir(
    "inline-flex max-w-full items-center whitespace-nowrap font-display font-semibold leading-none",
    ESCALA[tamano],
    className
  );

  const liga = /^liga:(Bronce|Plata|Oro|Platino|Diamante):/.exec(id);
  if (liga) {
    return (
      <span
        style={estiloRango(liga[1])}
        className={unir(base, "rounded-md bg-(--e) text-(--e-texto) ring-2 ring-(--e-hondo) ring-offset-2 ring-offset-white")}
      >
        <svg width={lado} height={lado} viewBox="0 0 20 20" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 3h8v5a4 4 0 0 1-8 0zM6 5H3v1a3 3 0 0 0 3 3M14 5h3v1a3 3 0 0 1-3 3M10 12v3M7 17h6" />
        </svg>
        {texto}
      </span>
    );
  }

  const racha = /^racha-(\d+)$/.exec(id);
  if (racha) {
    return (
      <span
        className={unir(base, "rounded-full pl-1 text-white shadow-plana")}
        style={{ background: "linear-gradient(100deg, var(--color-coral-hondo), var(--color-coral) 45%, var(--color-sol))" }}
      >
        <span
          className="numeros grid place-items-center rounded-full bg-tinta text-sol"
          style={{ minWidth: "1.9em", height: "1.9em", fontSize: "0.92em" }}
        >
          {racha[1]}
        </span>
        <span className="[text-shadow:0_1px_0_rgb(23_26_69/0.35)]">{texto}</span>
      </span>
    );
  }

  switch (id) {
    case "titulo-constante":
      return (
        <span className={unir(base, "-rotate-1 rounded-lg border-2 border-dashed border-menta-hondo bg-menta-claro text-menta-hondo")}>
          <svg width={lado} height={lado} viewBox="0 0 20 20" aria-hidden>
            <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M3 3v14M7 3v14M11 3v14M15 3v14" />
              <path d="M1 15 18 5" />
            </g>
          </svg>
          {texto}
        </span>
      );

    case "titulo-leyenda":
      return (
        <span
          className={unir(base, "ancho-85 text-tinta")}
          style={
            {
              paddingInline: "1.25em",
              background: "linear-gradient(180deg, #ffe9a3 0%, var(--color-sol) 52%, var(--color-sol-hondo) 100%)",
              clipPath: "polygon(0 0, 100% 0, calc(100% - 0.6em) 50%, 100% 100%, 0 100%, 0.6em 50%)",
            } as CSSProperties
          }
        >
          <span aria-hidden className="text-[0.7em] text-sol-hondo">◆</span>
          {texto}
          <span aria-hidden className="text-[0.7em] text-sol-hondo">◆</span>
        </span>
      );

    case "titulo-cazador":
      return (
        <span className={unir(base, "rounded-md border-l-4 border-coral bg-coral-claro text-coral-hondo")}>
          <svg width={lado} height={lado} viewBox="0 0 20 20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="10" cy="10" r="6.5" />
            <circle cx="10" cy="10" r="1.6" fill="currentColor" stroke="none" />
            <path d="M10 1v4M10 15v4M1 10h4M15 10h4" strokeLinecap="round" />
          </svg>
          {texto}
        </span>
      );

    case "titulo-oido":
      return (
        <span className={unir(base, "rounded-full bg-turquesa-claro text-turquesa-hondo")}>
          <svg width={lado * 1.4} height={lado} viewBox="0 0 28 20" aria-hidden>
            {[6, 12, 18, 10, 15, 7, 4].map((alto, i) => (
              <rect key={i} x={1 + i * 3.8} y={10 - alto / 2} width="2.2" height={alto} rx="1.1" fill="currentColor" />
            ))}
          </svg>
          {texto}
        </span>
      );

    case "titulo-pluma":
      return (
        <span className={unir(base, "relative rounded-lg bg-white px-3 pb-3 pt-2 font-sans italic text-uva-hondo shadow-plana")}>
          {texto}
          <svg
            aria-hidden
            viewBox="0 0 100 10"
            preserveAspectRatio="none"
            className="absolute inset-x-3 bottom-1.5 h-[0.5em] w-[calc(100%-1.5rem)] text-uva"
          >
            <path d="M2 7 C 25 1, 45 10, 70 4 S 95 3, 98 2" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </span>
      );

    case "titulo-poliglota":
      return (
        <span className={unir(base, "rotate-[-2deg] rounded-[0.7em] border-[3px] border-double border-uva bg-uva-claro text-uva-hondo")}>
          <span aria-hidden className="ancho-75 rounded-sm bg-uva px-1 py-0.5 text-[0.68em] text-white">
            ES
          </span>
          <span aria-hidden className="text-[0.75em]">✈</span>
          <span aria-hidden className="ancho-75 rounded-sm bg-uva-hondo px-1 py-0.5 text-[0.68em] text-white">
            EN
          </span>
          {texto}
        </span>
      );

    case "titulo-temporada-oro":
      return (
        <span className={unir(base, "rounded-md bg-sol-claro text-sol-hondo ring-2 ring-sol")}>
          <svg width={lado} height={lado} viewBox="0 0 20 20" aria-hidden fill="none" stroke="var(--color-sol-hondo)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3h8v5a4 4 0 0 1-8 0zM6 5H3v1a3 3 0 0 0 3 3M14 5h3v1a3 3 0 0 1-3 3M10 12v3M7 17h6" />
          </svg>
          {texto}
        </span>
      );

    case "titulo-temporada-elite":
      return (
        <span className={unir(base, "rounded-md bg-noche text-turquesa-claro ring-2 ring-turquesa ring-offset-2 ring-offset-noche-hondo")}>
          <svg width={lado} height={lado} viewBox="0 0 20 20" aria-hidden fill="none" stroke="var(--color-turquesa)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 11l6-5 6 5M4 16l6-5 6 5" />
          </svg>
          {texto}
        </span>
      );

    case "titulo-temporada-diamante":
      return (
        <span
          className={unir(base, "rounded-md text-white shadow-plana")}
          style={{ background: "linear-gradient(120deg, var(--color-cobalto-hondo), var(--color-uva) 50%, var(--color-turquesa))" }}
        >
          <svg width={lado} height={lado} viewBox="0 0 20 20" aria-hidden>
            <path d="M5 3h10l4 5-9 10L1 8z" fill="#e1e6ff" />
            <path d="M1 8h18M7 3l3 15 3-15" fill="none" stroke="var(--color-cobalto)" strokeWidth="1" />
          </svg>
          {texto}
        </span>
      );

    default:
      return <span className={unir(base, "rounded-full bg-papel-hondo text-tinta")}>{texto}</span>;
  }
}
