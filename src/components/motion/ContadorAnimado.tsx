"use client";

import { animate } from "framer-motion";
import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { EASE_SALIDA } from "./movimiento";

/**
 * Cifra que se cuenta al aparecer y cuando cambia. Usa estado local (no layout)
 * y respeta `prefers-reduced-motion`; el valor SSR es el final para que las
 * cifras nunca se lean como cero si JS tarda en hidratar.
 */
export function ContadorAnimado({
  valor,
  className = "",
  sufijo = "",
}: {
  valor: number;
  className?: string;
  sufijo?: string;
}) {
  const reducirMovimiento = useReducedMotion();
  const [animado, setAnimado] = useState(valor);
  const sinAnimacion = Boolean(reducirMovimiento) || !Number.isFinite(valor);
  const visible = sinAnimacion ? valor : animado;

  useEffect(() => {
    if (sinAnimacion) return;

    const control = animate(0, valor, {
      duration: 0.7,
      ease: EASE_SALIDA,
      onUpdate: (nuevo) => setAnimado(Math.round(nuevo)),
    });

    return () => control.stop();
  }, [valor, sinAnimacion]);

  return (
    <span className={className} suppressHydrationWarning>
      {visible.toLocaleString("es-CO")}
      {sufijo}
    </span>
  );
}
