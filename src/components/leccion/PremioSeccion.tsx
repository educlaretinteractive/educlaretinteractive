"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect } from "react";
import { Aguila } from "../Aguila";
import { Boton, EnlaceBoton } from "../Boton";
import { Cifra } from "../Cifra";
import { Icono } from "../Icono";
import type { SeccionExtendida } from "@/lib/contenidoExtendido";
import { estrellasPorAciertos, type ResultadoSeccion } from "@/lib/leccion";
import { reproducirCompletado, reproducirNivel, reproducirRecompensa } from "@/lib/sonido";
import { unir } from "@/lib/tema";

const TINTAS_CONFETI = [
  "var(--color-sol)",
  "var(--color-rosa)",
  "var(--color-cobalto)",
  "var(--color-menta)",
  "var(--color-uva)",
  "var(--color-turquesa)",
];

// Posiciones fijas (no aleatorias en cada render) para el confeti de tinta.
const CONFETI = Array.from({ length: 28 }, (_, i) => {
  const azar = (n: number) => {
    const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return {
    id: i,
    izquierda: azar(1) * 100,
    retraso: azar(2) * 0.45,
    giro: azar(3) * 600 - 300,
    ancho: 8 + azar(4) * 14,
    alto: 6 + azar(5) * 9,
    caida: 70 + azar(6) * 35,
    color: TINTAS_CONFETI[i % TINTAS_CONFETI.length],
    redondo: i % 3 === 0,
  };
});

const TITULOS = ["¡Lo lograste!", "¡Lo lograste!", "¡Muy bien!", "¡Impecable!"] as const;

interface PropsPremio {
  seccion: SeccionExtendida;
  premio: ResultadoSeccion;
  aciertos: number;
  total: number;
  siguienteId: string | null;
  alRepetir: () => void;
}

export function PremioSeccion({ seccion, premio, aciertos, total, siguienteId, alRepetir }: PropsPremio) {
  const reducir = useReducedMotion();
  const estrellas = estrellasPorAciertos(aciertos, total);
  useEffect(() => {
    reproducirCompletado();
    let nivelAntes: number | null = null;
    try {
      const guardado = window.localStorage.getItem("educlaret_ultimo_nivel");
      nivelAntes = guardado ? Number(guardado) : null;
      if (premio.nivel !== null) window.localStorage.setItem("educlaret_ultimo_nivel", String(premio.nivel));
    } catch {
      /* Almacenamiento bloqueado. */
    }
    const subio = premio.nivel !== null && nivelAntes !== null && premio.nivel > nivelAntes;
    const espera = window.setTimeout(() => {
      if (subio) reproducirNivel();
      else if (premio.diamanticosGanados > 0) reproducirRecompensa();
    }, 700);
    return () => window.clearTimeout(espera);
    // Suena una sola vez al mostrar el premio.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const mejor = premio.mejorAciertos !== null && premio.mejorAciertos > aciertos ? premio.mejorAciertos : null;

  return (
    <main className="relative isolate flex min-h-dvh items-center overflow-hidden">
      {!reducir && (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          {CONFETI.map((c) => (
            <motion.span
              key={c.id}
              className={unir("absolute top-0 block mix-blend-multiply", c.redondo ? "rounded-full" : "rounded-[3px]")}
              style={{ left: `${c.izquierda}%`, width: c.ancho, height: c.redondo ? c.ancho : c.alto, background: c.color }}
              initial={{ y: "-10vh", rotate: 0, opacity: 1 }}
              animate={{ y: `${c.caida}vh`, rotate: c.giro, opacity: 0 }}
              transition={{ duration: 2.4, delay: c.retraso, ease: [0.2, 0.7, 0.4, 1] }}
            />
          ))}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 w-full max-w-6xl gap-10 px-5 py-14 sm:px-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-end">
        <section>
          <p className="numeros font-display text-lg font-bold text-tinta-suave">
            Terminaste la sección {seccion.numero} de la etapa {seccion.etapaNumero}
          </p>
          <h1 className="ancho-75 mt-1 text-[clamp(2.88rem,6.6vw,5.2rem)] font-semibold leading-[1.02]">
            {TITULOS[estrellas]}
          </h1>
          <p className="mt-4 max-w-xl text-xl text-tinta-suave">{seccion.titulo}</p>

          <ol className="mt-7 flex gap-3" aria-label={`${estrellas} de 3 estrellas`}>
            {[0, 1, 2].map((i) => {
              const ganada = i < estrellas;
              return (
                <motion.li
                  key={i}
                  initial={reducir ? false : { scale: 0, rotate: -40 }}
                  animate={{ scale: 1, rotate: ganada ? (i - 1) * 8 : 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 14, delay: 0.35 + i * 0.22 }}
                  className={unir(
                    "grid size-[4.5rem] place-items-center rounded-2xl",
                    ganada ? "bg-sol text-tinta shadow-alta" : "bg-tinta/8 text-tinta/25"
                  )}
                >
                  <Icono nombre="estrella" tamano={42} relleno={ganada} grosor={1.6} />
                </motion.li>
              );
            })}
          </ol>

          <div className="relative mt-10">
            <dl className="relative grid grid-cols-2 gap-x-6 gap-y-5 rounded-3xl bg-(--e) p-7 text-(--e-texto) sm:grid-cols-3 sm:-rotate-1 sm:p-9">
              <div className="relative z-[2]">
                <dt className="text-[0.95rem] font-bold opacity-80">Correctas</dt>
                <dd className="numeros font-display text-[2.6rem] font-semibold leading-none">
                  {aciertos}
                  <span className="text-[1.4rem] opacity-70">/{total}</span>
                </dd>
              </div>
              <div className="relative z-[2]">
                <dt className="text-[0.95rem] font-bold opacity-80">
                  {premio.xpGanado > 0 ? "XP ganados" : "XP"}
                </dt>
                <dd className="font-display text-[2.6rem] font-semibold leading-none">
                  {premio.xpGanado > 0 ? <Cifra valor={premio.xpGanado} desde={0} prefijo="+" /> : <span className="numeros">0</span>}
                </dd>
              </div>
              {premio.racha !== null ? (
                <div className="relative z-[2]">
                  <dt className="text-[0.95rem] font-bold opacity-80">Racha</dt>
                  <dd className="numeros flex items-center gap-1.5 font-display text-[2.6rem] font-semibold leading-none">
                    <Icono nombre="fuego" tamano={30} />
                    {premio.racha}
                  </dd>
                </div>
              ) : null}
              {premio.diamanticosGanados > 0 && (
                <div className="relative z-[2]">
                  <dt className="text-[0.95rem] font-bold opacity-80">Diamanticos</dt>
                  <dd className="flex items-center gap-1.5 font-display text-[2.6rem] font-semibold leading-none">
                    <Icono nombre="diamante" tamano={28} />
                    <Cifra valor={premio.diamanticosGanados} desde={0} prefijo="+" />
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="mt-6 max-w-xl space-y-2 text-[1.02rem] text-tinta-suave">
            {premio.origen === "local" && (
              <p className="flex gap-2">
                <Icono nombre="recargar" tamano={20} className="mt-0.5 shrink-0" />
                No hay conexión con el servidor: guardamos tu avance en este dispositivo y lo subimos en cuanto vuelva
                internet.
              </p>
            )}
            {premio.origen === "repetida" && (
              <p className="flex gap-2">
                <Icono nombre="libro" tamano={20} className="mt-0.5 shrink-0" />
                Ya tenías esta sección, así que el repaso no suma XP.
                {mejor !== null ? ` Tu mejor resultado sigue siendo ${mejor} de ${total}.` : " Guardamos tu mejor resultado."}
              </p>
            )}
            {premio.congelanteUsado && (
              <p className="flex gap-2">
                <Icono nombre="nieve" tamano={20} className="mt-0.5 shrink-0" />
                Usaste un congelante y tu racha sigue viva.
              </p>
            )}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {siguienteId ? (
              <EnlaceBoton href={`/seccion/${siguienteId}`} tono="tinta" tamano="lg" iconoFinal="flecha-der">
                Siguiente sección
              </EnlaceBoton>
            ) : null}
            <EnlaceBoton href="/dashboard" tono={siguienteId ? "papel" : "tinta"} tamano="lg" icono="ruta">
              Volver al camino
            </EnlaceBoton>
            <Boton tono="papel" tamano="md" icono="recargar" onClick={alRepetir}>
              Repetir
            </Boton>
          </div>
        </section>

        <div className="relative hidden justify-center lg:flex">
          <span aria-hidden className="absolute bottom-6 size-64 rounded-full bg-(--e) opacity-30 blur-2xl" />
          <Aguila tamano={300} animo="celebra" flotando decorativa className="relative" />
        </div>
      </div>
    </main>
  );
}
