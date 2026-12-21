"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { EnlaceBoton } from "../Boton";
import { ESCENAS, EscenaAguila, escenaPorTema, type TipoEscena } from "./EscenasAguila";
import { Icono } from "../Icono";
import { obtenerActividadCamino } from "@/lib/actividadCamino";
import {
  TOTAL_ETAPAS,
  type EtapaCamino,
  type NodoCamino,
  type UnidadCamino,
} from "@/lib/camino";
import type { LeccionEnCurso, SeccionHecha } from "@/lib/resumen";
import { estiloEtapa, unir } from "@/lib/tema";

const FILA = 116;
const CABECERA_UNIDAD = 112;

interface FilaNodo {
  tipo: "nodo";
  nodo: NodoCamino;
  indice: number;
  y: number;
  x: number;
}

interface FilaUnidad {
  tipo: "unidad";
  unidad: UnidadCamino;
  y: number;
}

/** Vaivén del sendero: -1 (izquierda) a 1 (derecha). */
function onda(indice: number) {
  return Math.sin(indice * 0.82 + 0.5);
}

function trazar(puntos: readonly { x: number; y: number }[]): string {
  if (puntos.length === 0) return "";
  const px = (x: number) => (100 + x * 100).toFixed(2);
  let d = `M ${px(puntos[0].x)} ${puntos[0].y}`;
  for (let i = 1; i < puntos.length; i += 1) {
    const a = puntos[i - 1];
    const b = puntos[i];
    const medio = (a.y + b.y) / 2;
    d += ` C ${px(a.x)} ${medio} ${px(b.x)} ${medio} ${px(b.x)} ${b.y}`;
  }
  return d;
}

interface PropsTramo {
  etapa: EtapaCamino;
  mejores: Readonly<Record<string, SeccionHecha>>;
  leccionEnCurso: LeccionEnCurso | null;
  avatarId: string;
  alVerse: (etapa: number, unidad: number) => void;
}

export function TramoEtapa({ etapa, mejores, leccionEnCurso, avatarId, alVerse }: PropsTramo) {
  const reducir = useReducedMotion();
  const seccionRef = useRef<HTMLElement>(null);
  const trayectoRef = useRef<HTMLDivElement>(null);
  const trazoRef = useRef<SVGPathElement>(null);
  const unidadVista = useRef(0);
  const [abierta, setAbierta] = useState<string | null>(null);

  // ── Geometría del sendero ────────────────────────────────────────────
  const { filas, altura, puntos, puntosHechos, escenas } = useMemo(() => {
    const lista: (FilaNodo | FilaUnidad)[] = [];
    let y = 8;
    let indice = 0;
    for (const unidad of etapa.unidades) {
      lista.push({ tipo: "unidad", unidad, y });
      y += CABECERA_UNIDAD;
      for (const nodo of etapa.nodos.slice(unidad.inicio - 1, unidad.fin)) {
        lista.push({ tipo: "nodo", nodo, indice, y: y + FILA / 2, x: onda(indice) });
        y += FILA;
        indice += 1;
      }
    }
    const nodos = lista.filter((f): f is FilaNodo => f.tipo === "nodo");
    const ultimoAbierto = nodos.reduce(
      (ultimo, f, i) => (f.nodo.estado === "completada" || f.nodo.estado === "actual" ? i : ultimo),
      -1
    );

    // Escenas del águila en el hueco que deja el vaivén: del lado contrario al
    // nodo, solo donde el sendero se mantiene en su lado, lejos de las cabeceras
    // de unidad y de la etiqueta "Sigue aquí".
    const escenas: { y: number; lado: "izq" | "der"; tipo: TipoEscena; clave: string }[] = [];
    let ultima = -9;
    let enUnidad = 0;
    let unidadPrevia = 0;
    let previa: TipoEscena | null = null;
    nodos.forEach((f, k) => {
      const ant = nodos[k - 1];
      const sig = nodos[k + 1];
      if (!ant || !sig) return;
      const numero = f.nodo.seccion.numero;
      const unidad = etapa.unidades.find((u) => numero >= u.inicio && numero <= u.fin);
      if (!unidad || numero === unidad.inicio || numero === unidad.fin) return;
      const signo = Math.sign(f.x);
      if (Math.abs(f.x) < 0.4 || ant.x * signo < 0.2 || sig.x * signo < 0.2) return;
      if ([ant, f, sig].some((n) => n.nodo.estado === "actual")) return;
      if (k - ultima < 5) return;
      ultima = k;
      if (unidad.numero !== unidadPrevia) {
        unidadPrevia = unidad.numero;
        enUnidad = 0;
      }
      const base = escenaPorTema(unidad.tema);
      const inicio = base ? ESCENAS.indexOf(base) : (etapa.numero * 2 + unidad.numero) % ESCENAS.length;
      let tipo = ESCENAS[(inicio + enUnidad) % ESCENAS.length];
      // Nunca la misma escena dos veces seguidas.
      if (tipo === previa) tipo = ESCENAS[(ESCENAS.indexOf(tipo) + 1) % ESCENAS.length];
      previa = tipo;
      escenas.push({ y: f.y, lado: signo > 0 ? "izq" : "der", tipo, clave: f.nodo.seccion.id });
      enUnidad += 1;
    });

    return {
      escenas,
      filas: lista,
      altura: y + 24,
      puntos: nodos.map((f) => ({ x: f.x, y: f.y })),
      puntosHechos: nodos.slice(0, ultimoAbierto + 1).map((f) => ({ x: f.x, y: f.y })),
    };
  }, [etapa]);

  const unidadesY = useMemo(
    () => filas.filter((f): f is FilaUnidad => f.tipo === "unidad").map((f) => f.y),
    [filas]
  );

  // ── Indicador de etapa activa: la etapa que cruza el centro de la pantalla ──
  useEffect(() => {
    const el = seccionRef.current;
    if (!el) return;
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) alVerse(etapa.numero, unidadVista.current || 1);
      },
      { rootMargin: "-50% 0px -50% 0px" }
    );
    observador.observe(el);
    return () => observador.disconnect();
  }, [alVerse, etapa.numero]);

  // El progreso de la unidad sigue el recorrido real del sendero.
  const { scrollYProgress: avanceTrayecto } = useScroll({
    target: trayectoRef,
    offset: ["start 62%", "end 62%"],
  });

  useMotionValueEvent(avanceTrayecto, "change", (v) => {
    const trazo = trazoRef.current;
    if (!trazo) return;
    const total = trazo.getTotalLength();
    if (!total) return;
    const punto = trazo.getPointAtLength(Math.min(1, Math.max(0, v)) * total);
    let unidad = 1;
    unidadesY.forEach((uy, i) => {
      if (punto.y >= uy) unidad = i + 1;
    });
    if (unidad !== unidadVista.current) {
      unidadVista.current = unidad;
      if (v > 0 && v < 1) alVerse(etapa.numero, unidad);
    }
  });

  // Cerrar la ficha con Escape o tocando fuera.
  useEffect(() => {
    if (!abierta) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierta(null);
    };
    const alTocar = (e: PointerEvent) => {
      const objetivo = e.target as HTMLElement | null;
      if (!objetivo?.closest("[data-nodo-camino]")) setAbierta(null);
    };
    window.addEventListener("keydown", alTeclear);
    window.addEventListener("pointerdown", alTocar);
    return () => {
      window.removeEventListener("keydown", alTeclear);
      window.removeEventListener("pointerdown", alTocar);
    };
  }, [abierta]);

  const recta = !etapa.accesible;

  return (
    <section
      ref={seccionRef}
      id={`etapa-${etapa.numero}`}
      aria-labelledby={`titulo-etapa-${etapa.numero}`}
      style={estiloEtapa(etapa.numero)}
      className="relative scroll-mt-28 pt-5"
    >
      <header className="rounded-2xl p-5 sm:p-6" style={{backgroundColor:"var(--e-claro)"}}>
        <p className="text-sm font-semibold text-tinta-suave">Etapa {etapa.numero} de {TOTAL_ETAPAS}{recta?" · Bloqueada":""}</p>
        <h2 id={`titulo-etapa-${etapa.numero}`} className="mt-1 text-[clamp(1.55rem,3.5vw,2.1rem)] font-semibold">{etapa.titulo}</h2>
        <p className="mt-2 text-sm text-tinta-suave sm:text-base">{etapa.accesible?"Toca una lección del camino para empezar o repasar.":`Termina la etapa ${etapa.numero-1} para acceder.`}</p>
        <div className="mt-4 flex items-center gap-3">
          <div aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full transition-[width] duration-500" style={{backgroundColor:"var(--e-hondo)",width:`${etapa.porcentaje}%`}}/></div>
          <p className="shrink-0 text-sm font-medium text-tinta">{etapa.completadas} de {etapa.total} lecciones</p>
        </div>
      </header>

      {etapa.accesible ? (
        <div
          ref={trayectoRef}
          className="relative mx-auto -mt-2 w-full max-w-[36rem] [--amplitud:4.2rem] sm:[--amplitud:6.5rem]"
          style={{ height: altura }}
        >
          <svg
            aria-hidden
            className="pointer-events-none absolute top-0 overflow-visible"
            style={{ left: "calc(50% - var(--amplitud))", width: "calc(var(--amplitud) * 2)", height: altura }}
            viewBox={`0 0 200 ${altura}`}
            preserveAspectRatio="none"
          >
            <path
              ref={trazoRef}
              d={trazar(puntos)}
              fill="none"
              stroke="var(--color-papel-hondo)"
              strokeWidth={22}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <motion.path
              d={trazar(puntosHechos)}
              fill="none"
              stroke="var(--e)"
              strokeWidth={22}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              initial={reducir ? false : { pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
            />
            {!reducir && (
              <motion.path
                d={trazar(puntos)}
                fill="none"
                stroke="var(--color-tinta)"
                strokeOpacity={0.22}
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray="2 12"
                vectorEffect="non-scaling-stroke"
                style={{ pathLength: avanceTrayecto }}
              />
            )}
          </svg>

          {escenas.map((e, i) => (
            <EscenaAguila key={`e-${e.clave}`} tipo={e.tipo} personaje={avatarId} lado={e.lado} y={e.y} indice={i} />
          ))}

          {filas.map((fila) =>
            fila.tipo === "unidad" ? (
              <CabeceraUnidad key={`u-${fila.unidad.numero}`} unidad={fila.unidad} etapa={etapa.numero} y={fila.y} />
            ) : (
              <Nodo
                key={fila.nodo.seccion.id}
                fila={fila}
                mejor={mejores[fila.nodo.seccion.id]}
                enCurso={leccionEnCurso?.seccionId === fila.nodo.seccion.id ? leccionEnCurso : null}
                abierta={abierta === fila.nodo.seccion.id}
                alAlternar={() =>
                  setAbierta((actual) => (actual === fila.nodo.seccion.id ? null : fila.nodo.seccion.id))
                }
              />
            )
          )}
        </div>
      ) : (
        <div ref={trayectoRef}><EtapaCerrada numero={etapa.numero} /></div>
      )}
    </section>
  );
}

function CabeceraUnidad({ unidad, y }: { unidad: UnidadCamino; etapa: number; y: number }) {
  return (
    <div className="absolute inset-x-0 flex items-end px-1" style={{ top: y, height: CABECERA_UNIDAD - 20 }}>
      <div className="w-full rounded-2xl border border-linea bg-white px-4 py-3">
        <p className="text-xs font-semibold text-tinta-suave">Unidad {unidad.numero}</p>
        <h3 className="mt-1 break-words text-lg font-semibold sm:text-xl">{unidad.tema}</h3>
      </div>
    </div>
  );
}

const TEXTO_ESTADO: Record<NodoCamino["estado"], string> = {
  completada: "Completada",
  actual: "Siguiente",
  disponible: "Disponible",
  bloqueada: "Cerrada",
};

interface PropsNodo {
  fila: FilaNodo;
  mejor: SeccionHecha | undefined;
  enCurso: LeccionEnCurso | null;
  abierta: boolean;
  alAlternar: () => void;
}

function Nodo({ fila, mejor, enCurso, abierta, alAlternar }: PropsNodo) {
  const { nodo } = fila;
  const { seccion, estado } = nodo;
  const reducir = useReducedMotion();
  const actividad = obtenerActividadCamino(seccion);
  const esJefe = actividad.tipo === "evaluación";
  const esActual = estado === "actual";
  const idFicha = `ficha-${seccion.id}`;

  const forma = esJefe ? "rounded-[1.7rem]" : "rounded-full";
  const medida = esActual ? "size-[5.4rem]" : esJefe ? "size-[4.9rem]" : "size-[4.3rem]";
  const tinta =
    estado === "completada" || estado === "actual"
      ? "bg-(--e) text-(--e-texto) [--hondo:var(--e-hondo)]"
      : estado === "disponible"
        ? "bg-tarjeta text-tinta ring-[3px] ring-inset ring-(--e) [--hondo:var(--e-hondo)]"
        : "bg-papel-hondo text-tinta-tenue [--hondo:#d3d3dc]";

  return (
    <div
      id={`nodo-${seccion.id}`}
      data-nodo-camino
      className={unir("absolute", abierta ? "z-30" : "z-[5]")}
      style={{ top: fila.y, left: `calc(50% + var(--amplitud) * ${fila.x.toFixed(4)})` }}
    >
      <div className="relative -translate-x-1/2 -translate-y-1/2">
        {esActual && <span aria-hidden className={unir("absolute inset-0 animate-latido bg-(--e)", forma)} />}
        <button
          type="button"
          onClick={alAlternar}
          aria-expanded={abierta}
          aria-controls={abierta ? idFicha : undefined}
          aria-label={`Sección ${seccion.numero}: ${seccion.titulo}. ${TEXTO_ESTADO[estado]}`}
          className={unir("tactil grid place-items-center [--alto:5px]", forma, medida, tinta)}
        >
          <span className="flex flex-col items-center justify-center gap-0.5">
            {esActual ? <Icono nombre="play" tamano={31} grosor={2.5}/> : estado === "completada" ? <Icono nombre="check" tamano={27} grosor={2.7}/> : estado === "bloqueada" ? <Icono nombre="candado" tamano={13}/> : null}
            <span className={esActual||estado==="completada"?"text-xs font-semibold":"text-lg font-semibold"}>{seccion.numero}</span>
          </span>
        </button>

        {esActual && !abierta && (
          <p className={unir("pointer-events-none absolute top-1/2 w-max max-w-[7rem] -translate-y-1/2 rounded-lg bg-tinta px-2.5 py-2 text-center text-xs font-semibold leading-tight text-white sm:max-w-[10rem] sm:text-sm", fila.x > 0 ? "right-[calc(100%+0.4rem)]" : "left-[calc(100%+0.4rem)]")}>
            {enCurso ? "Continúa aquí" : "Empieza aquí"}
          </p>
        )}
      </div>

      <AnimatePresence>
        {abierta && (
          <motion.div
            id={idFicha}
            role="dialog"
            aria-label={seccion.titulo}
            initial={reducir ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducir ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className="absolute top-14 w-[min(21rem,86vw)] origin-top"
            style={{ left: `calc(var(--amplitud) * ${(-fila.x).toFixed(4)})`, translateX: "-50%" }}
          >
            <FichaSeccion nodo={nodo} mejor={mejor} enCurso={enCurso} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FichaSeccion({
  nodo,
  mejor,
  enCurso,
}: {
  nodo: NodoCamino;
  mejor: SeccionHecha | undefined;
  enCurso: LeccionEnCurso | null;
}) {
  const { seccion, estado } = nodo;
  return (
    <div className="rounded-2xl bg-tarjeta p-5 text-tinta shadow-alta">
      <p className="text-sm font-medium text-tinta-suave">Lección {seccion.numero}</p>
      <h4 className="mt-1 text-xl font-semibold">{seccion.titulo}</h4>
      <p className="mt-2 text-base text-tinta-suave">{seccion.tema}</p>
      {estado === "bloqueada" ? (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-papel px-3 py-2.5 text-[0.9rem] font-medium text-tinta-suave">
          <Icono nombre="candado" tamano={18} />
          Termina la sección anterior para abrir esta.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {estado === "completada" && mejor && (
            <p className="numeros text-[0.9rem] font-medium text-tinta-suave">
              Tu mejor resultado: {mejor.mejor} de {mejor.total} · {nodo.estrellas} de 3 estrellas

            </p>
          )}
          <EnlaceBoton
            href={`/seccion/${seccion.id}`}
            tono={estado === "completada" ? "papel" : "etapa"}
            tamano="lg"
            ancho
            icono={estado === "completada" ? "recargar" : "play"}
          >
            {enCurso ? "Seguir donde ibas" : estado === "completada" ? "Repasar" : "Empezar"}
          </EnlaceBoton>
        </div>
      )}
    </div>
  );
}

function EtapaCerrada({ numero }: { numero: number }) {
  return (
    <div className="relative mx-auto mt-4 max-w-[34rem] px-2">
      <div className="relative z-[2] mx-4 rounded-2xl bg-tarjeta p-6 shadow-suave">
        <p className="flex items-center gap-2 font-display text-lg font-semibold">
          <Icono nombre="candado" tamano={22} />
          Se abre al terminar la etapa {numero - 1}
        </p>
        <p className="mt-2 text-tinta-suave">
          Si ya dominas este nivel, demuéstralo en el examen de salto y entra directamente.
        </p>
        <Link
          href={`/examen-salto/${numero}`}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-(--e-claro) px-3.5 py-2 font-display font-semibold text-tinta underline-offset-4 hover:underline"
        >
          <Icono nombre="saltar" tamano={18} />
          Presentar el examen de salto
        </Link>
      </div>
      <div
        aria-hidden
        className="pointer-events-none relative h-56 [mask-image:linear-gradient(to_bottom,black,transparent)]"
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="absolute size-16 rounded-full bg-papel-hondo shadow-[0_5px_0_#d3d3dc]"
            style={{ top: 40 + i * 64, left: `calc(50% + ${(onda(i) * 4.5).toFixed(2)}rem - 2rem)` }}
          />
        ))}
      </div>
    </div>
  );
}

