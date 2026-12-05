"use client";

import Link from "next/link";
import { useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { motion, useInView } from "framer-motion";
import { Icono, type NombreIcono } from "../Icono";
import { unir } from "@/lib/tema";
import { useReducirSeguro } from "./reducir";

type Tono = "tinta" | "sol" | "papel";
type Tamano = "sm" | "md" | "lg";

export function claseBoton(tono: Tono = "tinta", tamano: Tamano = "md", extra?: string) {
  return unir("l-btn", `l-btn-${tono}`, tamano === "lg" && "l-btn-lg", tamano === "sm" && "l-btn-sm", extra);
}

interface PropsBoton extends ButtonHTMLAttributes<HTMLButtonElement> {
  tono?: Tono;
  tamano?: Tamano;
  icono?: NombreIcono;
}

export function BotonL({ tono, tamano, icono, className, children, type = "button", ...resto }: PropsBoton) {
  return (
    <button type={type} className={claseBoton(tono, tamano, className)} {...resto}>
      {icono && <Icono nombre={icono} tamano={tamano === "sm" ? 16 : 18} grosor={2.2} />}
      {children}
    </button>
  );
}

export function EnlaceL({
  href,
  tono,
  tamano,
  icono,
  className,
  children,
}: {
  href: string;
  tono?: Tono;
  tamano?: Tamano;
  icono?: NombreIcono;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={claseBoton(tono, tamano, className)}>
      {icono && <Icono nombre={icono} tamano={tamano === "sm" ? 16 : 18} grosor={2.2} />}
      {children}
    </Link>
  );
}

export function Rotulo({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={unir("l-rotulo", className)}>{children}</p>;
}

/** Revela su contenido al entrar en pantalla: sube un poco y aparece, una sola vez. */
export function Aparece({
  children,
  retraso = 0,
  className,
}: {
  children: ReactNode;
  retraso?: number;
  className?: string;
}) {
  const reducir = useReducirSeguro();
  if (reducir) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.6, delay: retraso, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Barra de progreso que se llena al verse. */
export function Barra({
  valor,
  color = "var(--l-sol)",
  alto = 6,
  etiqueta,
}: {
  valor: number;
  color?: string;
  alto?: number;
  etiqueta: string;
}) {
  const reducir = useReducirSeguro();
  const ref = useRef<HTMLDivElement>(null);
  const visto = useInView(ref, { once: true });
  const pct = Math.max(0, Math.min(100, valor));
  return (
    <div
      ref={ref}
      role="progressbar"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className="w-full overflow-hidden rounded-full"
      style={{ height: alto, background: "var(--l-linea)" }}
    >
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={reducir ? false : { width: 0 }}
        animate={{ width: visto || reducir ? `${pct}%` : 0 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      />
    </div>
  );
}

/** Anillo de progreso; el trazo se dibuja al verse. */
export function Anillo({
  valor,
  tamano = 56,
  grosor = 6,
  color = "var(--l-sol)",
  children,
  etiqueta,
}: {
  valor: number;
  tamano?: number;
  grosor?: number;
  color?: string;
  children?: ReactNode;
  etiqueta: string;
}) {
  const reducir = useReducirSeguro();
  const ref = useRef<HTMLDivElement>(null);
  const visto = useInView(ref, { once: true });
  const r = (tamano - grosor) / 2;
  return (
    <div
      ref={ref}
      role="img"
      aria-label={etiqueta}
      className="relative grid shrink-0 place-items-center"
      style={{ width: tamano, height: tamano }}
    >
      <svg width={tamano} height={tamano} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={tamano / 2} cy={tamano / 2} r={r} fill="none" stroke="var(--l-linea)" strokeWidth={grosor} />
        <motion.circle
          cx={tamano / 2}
          cy={tamano / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={grosor}
          strokeLinecap="round"
          initial={reducir ? false : { pathLength: 0 }}
          animate={{ pathLength: visto || reducir ? Math.max(0.001, Math.min(1, valor / 100)) : 0 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  );
}

/** Pestañas segmentadas con una píldora que se desliza entre opciones. */
export function Segmentos<T extends string>({
  opciones,
  valor,
  alCambiar,
  id,
  etiqueta,
}: {
  opciones: readonly { clave: T; texto: string }[];
  valor: T;
  alCambiar: (v: T) => void;
  id: string;
  etiqueta: string;
}) {
  const reducir = useReducirSeguro();
  return (
    <div
      role="tablist"
      aria-label={etiqueta}
      className="inline-flex max-w-full gap-0.5 overflow-x-auto rounded-xl p-0.5"
      style={{ background: "var(--l-linea)" }}
    >
      {opciones.map((o) => {
        const activa = o.clave === valor;
        return (
          <button
            key={o.clave}
            role="tab"
            type="button"
            aria-selected={activa}
            onClick={() => alCambiar(o.clave)}
            className="l-foco relative shrink-0 rounded-[0.65rem] px-3.5 py-1.5 text-[0.88rem] font-semibold"
            style={{ color: activa ? "var(--l-tinta)" : "var(--l-suave)" }}
          >
            {activa && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-[0.65rem] bg-white"
                style={{ boxShadow: "0 1px 2px rgba(14,16,53,.12)" }}
                transition={reducir ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40 }}
              />
            )}
            <span className="relative">{o.texto}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Encabezado({
  rotulo,
  titulo,
  texto,
  acciones,
}: {
  rotulo: string;
  titulo: string;
  texto?: string;
  acciones?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <Rotulo>{rotulo}</Rotulo>
        <h1 className="l-display mt-2 text-[clamp(2.4rem,5.2vw,3.6rem)]">{titulo}</h1>
        {texto && <p className="mt-3 max-w-[34rem] text-[1.02rem] text-(--l-suave)">{texto}</p>}
      </div>
      {acciones}
    </header>
  );
}
