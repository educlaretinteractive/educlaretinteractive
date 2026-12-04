import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { Icono, type NombreIcono } from "./Icono";

export type TonoBoton =
  | "cobalto"
  | "sol"
  | "menta"
  | "coral"
  | "uva"
  | "rosa"
  | "papel"
  | "error"
  | "etapa"
  | "tinta";

type TamanoBoton = "sm" | "md" | "lg";

const TONOS: Record<TonoBoton, string> = {
  cobalto: "bg-cobalto text-white [--hondo:var(--color-cobalto-hondo)]",
  sol: "bg-sol text-tinta [--hondo:var(--color-sol-hondo)]",
  menta: "bg-menta text-tinta [--hondo:var(--color-menta-hondo)]",
  coral: "bg-coral text-tinta [--hondo:var(--color-coral-hondo)]",
  uva: "bg-uva text-white [--hondo:var(--color-uva-hondo)]",
  rosa: "bg-rosa text-tinta [--hondo:var(--color-rosa-hondo)]",
  papel: "bg-tarjeta text-tinta ring-2 ring-inset ring-papel-hondo [--hondo:var(--color-papel-hondo)]",
  error: "bg-error text-white [--hondo:var(--color-error-hondo)]",
  etapa: "bg-(--e) text-(--e-texto) [--hondo:var(--e-hondo)]",
  tinta: "bg-tinta text-white [--hondo:#070826]",
};

const TAMANOS: Record<TamanoBoton, string> = {
  sm: "min-h-10 gap-1.5 rounded-xl px-4 text-[0.95rem] [--alto:4px]",
  md: "min-h-12 gap-2 rounded-2xl px-5 text-[1.05rem]",
  lg: "min-h-14 gap-2.5 rounded-[1.15rem] px-7 text-[1.2rem] [--alto:6px]",
};

interface PropsComunes {
  tono?: TonoBoton;
  tamano?: TamanoBoton;
  icono?: NombreIcono;
  iconoFinal?: NombreIcono;
  ancho?: boolean;
  children?: ReactNode;
}

export function clasesBoton(
  tono: TonoBoton = "cobalto",
  tamano: TamanoBoton = "md",
  ancho = false,
  extra?: string
): string {
  return [
    "tactil inline-flex select-none items-center justify-center font-display font-bold leading-none tracking-[-0.01em] disabled:cursor-not-allowed disabled:opacity-55",
    TONOS[tono],
    TAMANOS[tamano],
    ancho ? "w-full" : "",
    extra ?? "",
  ].join(" ");
}

function Contenido({ icono, iconoFinal, children, tamano }: PropsComunes) {
  const medida = tamano === "lg" ? 22 : tamano === "sm" ? 17 : 19;
  return (
    <>
      {icono && <Icono nombre={icono} tamano={medida} grosor={2.4} />}
      {children}
      {iconoFinal && <Icono nombre={iconoFinal} tamano={medida} grosor={2.4} />}
    </>
  );
}

export function Boton({
  tono,
  tamano,
  icono,
  iconoFinal,
  ancho,
  className,
  children,
  type = "button",
  ...resto
}: PropsComunes & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={clasesBoton(tono, tamano, ancho, className)} {...resto}>
      <Contenido icono={icono} iconoFinal={iconoFinal} tamano={tamano}>
        {children}
      </Contenido>
    </button>
  );
}

export function EnlaceBoton({
  tono,
  tamano,
  icono,
  iconoFinal,
  ancho,
  className,
  children,
  ...resto
}: PropsComunes & ComponentProps<typeof Link>) {
  return (
    <Link className={clasesBoton(tono, tamano, ancho, className)} {...resto}>
      <Contenido icono={icono} iconoFinal={iconoFinal} tamano={tamano}>
        {children}
      </Contenido>
    </Link>
  );
}
