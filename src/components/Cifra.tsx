"use client";

import { useEffect } from "react";
import { motion, useReducedMotion, useSpring, useTransform } from "framer-motion";

const FORMATO = new Intl.NumberFormat("es-CO");

interface PropsCifra {
  valor: number;
  /** Valor desde el que cuenta al montarse (p. ej. 0 en la pantalla de premio). */
  desde?: number;
  className?: string;
  prefijo?: string;
}

/** Número con cifras tabulares que rueda hasta su valor nuevo. */
export function Cifra({ valor, desde, className, prefijo = "" }: PropsCifra) {
  const reducir = useReducedMotion();
  const resorte = useSpring(desde ?? valor, { stiffness: 90, damping: 22, mass: 0.8 });
  const texto = useTransform(resorte, (v) => `${prefijo}${FORMATO.format(Math.round(v))}`);

  useEffect(() => {
    resorte.set(valor);
  }, [valor, resorte]);

  const clases = `numeros ${className ?? ""}`;
  if (reducir) {
    return <span className={clases}>{`${prefijo}${FORMATO.format(valor)}`}</span>;
  }
  return (
    <motion.span className={clases} aria-label={`${prefijo}${FORMATO.format(valor)}`}>
      {texto}
    </motion.span>
  );
}
