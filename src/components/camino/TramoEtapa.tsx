"use client";

import { EmblemaLeccion } from "./EmblemaLeccion";
import { IconoUnidad } from "./IconosUnidad";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { Aguila } from "../Aguila";
import { EnlaceBoton } from "../Boton";
import { alternativas, dialogos, type Dialogo } from "./DialogosCamino";
import { ESCENAS, EscenaAguila, CompaneroUnidad, escenaPorTema, type TipoEscena } from "./EscenasAguila";
import { Icono } from "../Icono";
import { desgloseEjercicios, obtenerActividadCamino } from "@/lib/actividadCamino";
import {
  META_COMUNICATIVA,
  TOTAL_ETAPAS,
  estrellasEtapa,
  type EtapaCamino,
  type NodoCamino,
  type UnidadCamino,
} from "@/lib/camino";
import type { LeccionEnCurso, SeccionHecha } from "@/lib/resumen";
import { estiloEtapa, unir } from "@/lib/tema";

const FILA = 116;
const CABECERA_UNIDAD = 96;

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
  seccionDestacadaId?: string;
  alVerse: (etapa: number, unidad: number) => void;
}

export function TramoEtapa({ etapa, mejores, leccionEnCurso, avatarId, seccionDestacadaId, alVerse }: PropsTramo) {
  const reducir = useReducedMotion();
  const seccionRef = useRef<HTMLElement>(null);
  const cabeceraRef = useRef<HTMLDivElement>(null);
  const trayectoRef = useRef<HTMLDivElement>(null);
  const trazoRef = useRef<SVGPathElement>(null);
  const unidadVista = useRef(0);
  const [abierta, setAbierta] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const seleccion = etapa.nodos.find(n=>n.seccion.id===abierta);
  useEffect(()=>{
    const dialog=dialogRef.current;
    if(abierta&&dialog&&!dialog.open)dialog.showModal();
    else if(!abierta&&dialog?.open)dialog.close();
  },[abierta]);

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
    // nodo, en los extremos de cada curva, lejos de las cabeceras
    // de unidad y sin invadir los controles.
    const escenas: { y: number; lado: "izq" | "der"; tipo: TipoEscena; dialogo?: Dialogo; clave: string }[] = [];
    let ultima = -9;
    let enUnidad = 0;
    let unidadPrevia = 0;
    let temaPrevio = "";
    let previa: TipoEscena | null = null;
    nodos.forEach((f, k) => {
      const ant = nodos[k - 1];
      const sig = nodos[k + 1];
      if (!ant || !sig) return;
      const numero = f.nodo.seccion.numero;
      const unidad = etapa.unidades.find((u) => numero >= u.inicio && numero <= u.fin);
      if (!unidad || numero === unidad.inicio || numero === unidad.fin) return;
      const signo = Math.sign(f.x);
      if (Math.abs(f.x) < 0.56) return;
      if (f.nodo.estado === "actual" || leccionEnCurso?.seccionId===f.nodo.seccion.id) return;
      if (k - ultima < 2) return;
      ultima = k;
      if (unidad.numero !== unidadPrevia) {
        unidadPrevia = unidad.numero;
        enUnidad = 0;
      }
      const base = escenaPorTema(unidad.tema);
      const inicio = base ? ESCENAS.indexOf(base) : (etapa.numero * 2 + unidad.numero) % ESCENAS.length;
      let tipo = enUnidad===0&&unidad.numero%2===1?"conversando":ESCENAS[(inicio + enUnidad*2) % ESCENAS.length];
      // Nunca la misma escena dos veces seguidas.
      if (tipo === previa) tipo = ESCENAS[(ESCENAS.indexOf(tipo) + 1) % ESCENAS.length];
      previa = tipo;
      const { tema } = f.nodo.seccion;
      const dialogo = tema === temaPrevio ? alternativas[tema] ?? dialogos[tema] : dialogos[tema];
      temaPrevio = tema;
      escenas.push({ dialogo, y: f.y, lado: signo > 0 ? "izq" : "der", tipo, clave: f.nodo.seccion.id });
      enUnidad += 1;
    });

    return {
      escenas,
      filas: lista,
      altura: y + 24,
      puntos: nodos.map((f) => ({ x: f.x, y: f.y })),
      puntosHechos: nodos.slice(0, ultimoAbierto + 1).map((f) => ({ x: f.x, y: f.y })),
    };
  }, [etapa, leccionEnCurso?.seccionId]);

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
      { rootMargin: "-40% 0px -45% 0px" }
    );
    observador.observe(el);
    return () => observador.disconnect();
  }, [alVerse, etapa.numero]);

  // ── Cifra gigante: gira, sube y se ensancha con el scroll ──
  const { scrollYProgress: avanceCabecera } = useScroll({
    target: cabeceraRef,
    offset: ["start end", "end start"],
  });
  const giro = useTransform(avanceCabecera, [0, 1], [-16, 10]);
  const subida = useTransform(avanceCabecera, [0, 1], [80, -60]);
  const variacion = useTransform(
    avanceCabecera,
    [0, 0.5, 1],
    ['"wdth" 75, "opsz" 96', '"wdth" 100, "opsz" 96', '"wdth" 82, "opsz" 96']
  );

  // ── Brújula que recorre el sendero según el scroll ──
  const { scrollYProgress: avanceTrayecto } = useScroll({
    target: trayectoRef,
    offset: ["start 62%", "end 62%"],
  });
  const marcaX = useMotionValue(puntos[0]?.x ?? 0);
  const marcaY = useMotionValue(puntos[0]?.y ?? 0);
  const marcaIzquierda = useTransform(marcaX, (k) => `calc(50% + var(--amplitud) * ${k.toFixed(4)})`);
  const marcaGiro = useTransform(avanceTrayecto, [0, 1], [0, 720]);

  useMotionValueEvent(avanceTrayecto, "change", (v) => {
    const trazo = trazoRef.current;
    if (!trazo) return;
    const total = trazo.getTotalLength();
    const punto = trazo.getPointAtLength(Math.min(1, Math.max(0, v)) * total);
    marcaX.set((punto.x - 100) / 100);
    marcaY.set(punto.y);
    let unidad = 1;
    unidadesY.forEach((uy, i) => {
      if (v * altura >= uy) unidad = i + 1;
    });
    if (unidad !== unidadVista.current) {
      unidadVista.current = unidad;
      if (v > 0 && v < 1) alVerse(etapa.numero, unidad);
    }
  });

  const estrellas = estrellasEtapa(etapa);
  const recta = !etapa.accesible;

  return (
    <section
      ref={seccionRef}
      id={`etapa-${etapa.numero}`}
      aria-labelledby={`titulo-etapa-${etapa.numero}`}
      style={estiloEtapa(etapa.numero)}
      className="relative scroll-mt-0 lg:pt-6"
    >
      {!recta && <h2 className="sr-only lg:hidden" id={`movil-etapa-${etapa.numero}`}>{etapa.titulo}</h2>}
      {/* Losa de la etapa */}
      <div
        ref={cabeceraRef}
        className={unir(
          "relative overflow-hidden rounded-2xl border border-linea border-l-4 border-l-(--e) bg-tarjeta px-4 py-4 text-tinta sm:px-6 sm:py-6",
          recta ? "mt-4 saturate-[0.55] lg:mt-0" : "hidden lg:block"
        )}
      >
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -right-4 -top-16 hidden select-none sm:block font-display text-[clamp(10rem,26vw,16rem)] font-semibold leading-none tracking-[-0.06em] text-(--e-hondo) opacity-10 mix-blend-multiply"
          style={
            reducir
              ? { fontVariationSettings: '"wdth" 90, "opsz" 96' }
              : { rotate: giro, y: subida, fontVariationSettings: variacion }
          }
        >
          {etapa.numero}
        </motion.span>

        <div className="relative z-[2] max-w-[36rem]">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium sm:gap-2 sm:text-[0.82rem]">
            <span className="hidden text-tinta-suave lg:inline">
              Etapa {etapa.numero} de {TOTAL_ETAPAS} ·
            </span>
            <span className="font-semibold text-tinta-suave">{etapa.config.etiquetaNivel}</span>
            {recta && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-tinta px-3 py-1 text-white">
                <Icono nombre="candado" tamano={15} grosor={2.4} />
                Cerrada
              </span>
            )}
          </div>
          <h2
            id={`titulo-etapa-${etapa.numero}`}
            className="ancho-85 mt-2 text-[clamp(1.15rem,2.4vw,1.65rem)] font-semibold leading-tight"
          >
            {etapa.titulo}
          </h2>
          <p className="mt-3 hidden max-w-[30rem] opacity-85 sm:block">{etapa.config.situacionPrincipal}.</p>
          <p className="mt-4 hidden max-w-[30rem] border-l-2 sm:block border-(--e) pl-4 font-display text-[1.08rem] font-medium">
            <span className="rotulo block opacity-70">Al terminar podrás decir</span>
            <span lang="en">{META_COMUNICATIVA[etapa.numero]}</span>
          </p>

          <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-2 sm:mt-6">
            <div className="flex items-center gap-1.5 sm:block">
              <dt className="text-xs font-medium opacity-75 sm:text-[0.82rem]">Secciones</dt>
              <dd className="numeros font-display text-base font-semibold tracking-[-0.03em] sm:text-3xl">
                {etapa.completadas}
                <span className="text-sm font-medium opacity-60 sm:text-lg">/{etapa.total}</span>
              </dd>
            </div>
            <div className="flex items-center gap-1.5 sm:block">
              <dt className="text-xs font-medium opacity-75 sm:text-[0.82rem]">Estrellas</dt>
              <dd className="numeros flex items-center gap-1.5 font-display text-base font-semibold tracking-[-0.03em] sm:text-3xl">
                {estrellas.ganadas}
                <span className="text-sm font-medium opacity-60 sm:text-lg">/{estrellas.posibles}</span>
              </dd>
            </div>
          </dl>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-papel-hondo" role="progressbar" aria-label="Progreso de la etapa" aria-valuemin={0} aria-valuemax={etapa.total} aria-valuenow={etapa.completadas}><div className="h-full rounded-full bg-(--e)" style={{width:`${100*etapa.completadas/Math.max(1,etapa.total)}%`}}/></div>
          {etapa.accesible&&<nav aria-label={`Unidades de la etapa ${etapa.numero}`} className="mt-3 hidden grid-cols-5 gap-1.5 sm:gap-2 lg:grid">
            {etapa.unidades.map(u=><a key={u.numero} href={`#etapa-${etapa.numero}-unidad-${u.numero}`} aria-label={`Unidad ${u.numero}: ${u.tema}`} className="grid min-h-11 place-items-center rounded-xl bg-papel px-1 text-center text-xs font-semibold hover:bg-(--e-claro)"><span>U{u.numero}</span><span className="text-[0.65rem] opacity-80">{u.hechas}/{u.fin-u.inicio+1}</span></a>)}
          </nav>}
        </div>
      </div>

      {etapa.accesible ? (
        <div
          ref={trayectoRef}
          className="relative mx-auto w-full max-w-[36rem] lg:mt-3 [--amplitud:4.35rem] sm:[--amplitud:6.5rem]"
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
              strokeWidth={12}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <motion.path
              d={trazar(puntosHechos)}
              fill="none"
              stroke="var(--e)"
              strokeWidth={12}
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

          {!reducir && (
            <motion.span
              aria-hidden
              className="pointer-events-none absolute z-[2] -ml-4 -mt-4 grid size-8 place-items-center rounded-full bg-tinta text-sol shadow-suave"
              style={{ left: marcaIzquierda, top: marcaY, rotate: marcaGiro }}
            >
              <Icono nombre="estrella" tamano={17} relleno grosor={1.5} />
            </motion.span>
          )}

          {filas.filter((f):f is FilaNodo=>f.tipo==="nodo").filter(f=>Math.abs(f.x)>.78&&!escenas.some(e=>Math.abs(e.y-f.y)<FILA)).map(f=><div key={`paisaje-${f.nodo.seccion.id}`} aria-hidden className={unir("pointer-events-none absolute z-[1] flex h-10 w-16 items-end gap-1 opacity-60",f.x>0?"left-2":"right-2")} style={{top:f.y+8}}><span className="h-4 w-7 rounded-[50%] bg-(--e)/25"/><span className="h-8 w-3 -rotate-24 rounded-full bg-(--e-hondo)/25"/><span className="h-5 w-3 rotate-24 rounded-full bg-(--e)/50"/></div>)}
          {escenas.map((e, i) => (
            <EscenaAguila key={`e-${e.clave}`} tipo={e.tipo} dialogo={e.dialogo} personaje={avatarId} etapa={etapa.numero} lado={e.lado} y={e.y} indice={i} />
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
                destacada={seccionDestacadaId===fila.nodo.seccion.id}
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
      <dialog ref={dialogRef} onClose={()=>setAbierta(null)} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}} aria-label="Detalles de la lección" className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-[1.6rem] border border-linea bg-tarjeta p-3 text-tinta shadow-suave backdrop:bg-tinta/45 sm:inset-0 sm:m-auto sm:rounded-[1.6rem]">
        {seleccion&&<><div className="flex items-center justify-between gap-2 px-2 pb-2"><span className="text-sm font-semibold text-tinta-suave">{TEXTO_ESTADO[seleccion.estado]}</span><button type="button" autoFocus onClick={()=>dialogRef.current?.close()} aria-label="Cerrar detalles" className="grid size-11 place-items-center rounded-xl bg-papel"><Icono nombre="x" tamano={20}/></button></div><FichaSeccion nodo={seleccion} mejor={mejores[seleccion.seccion.id]} enCurso={leccionEnCurso?.seccionId===seleccion.seccion.id?leccionEnCurso:null}/></>}
      </dialog>
    </section>
  );
}

function CabeceraUnidad({ unidad, etapa, y }: { unidad: UnidadCamino; etapa: number; y: number }) {
  const total = unidad.fin - unidad.inicio + 1;
  return (
    <div
      id={`etapa-${etapa}-unidad-${unidad.numero}`} className="absolute inset-x-0 scroll-mt-0 flex items-center justify-between gap-3 rounded-2xl px-1 lg:border lg:border-(--e-hondo)/15 lg:bg-tarjeta/85 lg:px-3"
      style={{ top: y, height: CABECERA_UNIDAD - 20 }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="relative hidden size-14 shrink-0 place-items-center rounded-2xl bg-(--e-claro) lg:grid text-(--e-hondo)"><CompaneroUnidad etapa={etapa} unidad={unidad.numero}/><span className="absolute -bottom-1 -right-1 grid size-7 place-items-center rounded-xl border border-(--e-hondo)/15 bg-tarjeta shadow-plana"><IconoUnidad etapa={etapa} seccion={unidad.inicio} tamano={18} grosor={2.1}/></span></span>
        <div className="min-w-0">
          <p className="rotulo hidden text-tinta-tenue lg:block">Unidad {unidad.numero}</p>
          <h3 className="ancho-90 mt-0.5 line-clamp-2 text-lg sm:text-[1.3rem] font-semibold">{unidad.tema}</h3>
        </div>
      </div>
      <span aria-hidden className="h-px flex-1 bg-tinta/15 lg:hidden"/>
      <p className="numeros shrink-0 rounded-full py-1 text-sm font-medium text-tinta-suave lg:bg-tarjeta lg:px-2 lg:font-semibold lg:shadow-plana">
        {unidad.hechas} de {total}
      </p>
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
  destacada: boolean;
}

function Nodo({ fila, mejor, enCurso, abierta, alAlternar, destacada }: PropsNodo) {
  const { nodo } = fila;
  const { seccion, estado } = nodo;
  const actividad = obtenerActividadCamino(seccion);
  const esJefe = actividad.tipo === "evaluación";
  const esActual = destacada && estado!=="bloqueada";
  

  const forma = esJefe ? "rounded-[1.7rem]" : "rounded-full";
  const medida = esActual ? "size-[4.8rem] sm:size-[5.4rem]" : esJefe ? "size-[4.5rem] sm:size-[4.9rem]" : "size-[4.15rem] sm:size-[4.3rem]";
  const tinta =
    estado === "completada" || estado === "actual"
      ? "bg-(--e) text-(--e-texto) [--hondo:var(--e-hondo)]"
      : estado === "disponible"
        ? "bg-tarjeta text-tinta ring-[3px] ring-inset ring-(--e) [--hondo:var(--e-hondo)]"
        : "bg-papel-hondo text-tinta-tenue [--hondo:#d3d3dc]";

  return (
    <div
      data-nodo-camino
      id={`nivel-${seccion.id}`}
      className={unir("absolute scroll-mt-4", abierta ? "z-30" : "z-[5]")}
      style={{ top: fila.y, left: `calc(50% + var(--amplitud) * ${fila.x.toFixed(4)})` }}
    >
      <div className="relative -translate-x-1/2 -translate-y-1/2">
        {esActual && <span aria-hidden className={unir("absolute -inset-1 border-2 border-(--e-hondo) bg-(--e-claro) ", forma)} />}
        <button
          type="button"
          onClick={alAlternar}
          aria-expanded={abierta}
          aria-haspopup="dialog"
          aria-current={esActual?"step":undefined}
          aria-label={`Sección ${seccion.numero}: ${seccion.titulo}. ${TEXTO_ESTADO[estado]}`}
          className={unir("tactil grid place-items-center [--alto:5px]", forma, medida, tinta)}
        >
          <EmblemaLeccion seccion={seccion} jefe={esJefe} bloqueada={estado==="bloqueada"}/>
        </button>

        {estado === "completada" && (
          <span className="absolute -bottom-6 left-1/2 flex -translate-x-1/2 gap-0.5" aria-hidden>
            {[1, 2, 3].map((n) => (
              <Icono
                key={n}
                nombre="estrella"
                tamano={15}
                grosor={2}
                relleno={n <= nodo.estrellas}
                className={n <= nodo.estrellas ? "text-sol-hondo" : "text-tinta-tenue/60"}
              />
            ))}
          </span>
        )}

        {esActual && <div className={unir("pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap rounded-xl bg-tinta px-2.5 py-1.5 text-xs font-semibold text-white shadow-suave",fila.x>0?"right-[calc(100%+0.6rem)]":"left-[calc(100%+0.6rem)]")}>{enCurso?"Continuar":"Sigue aquí"}</div>}
      </div>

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
  const desglose = desgloseEjercicios(seccion);
  return (
    <div className="rounded-2xl border border-linea bg-tarjeta p-4 text-tinta">
      <div className="flex items-center justify-between gap-3 text-[0.82rem] font-medium text-tinta-suave">
        <span className="numeros">Sección {seccion.numero} de 50</span>
        <span className="numeros rounded-full bg-(--e-claro) px-2.5 py-0.5 text-tinta">+{seccion.xp} XP</span>
      </div>
      <h4 className="ancho-90 mt-2 text-[1.3rem] font-semibold">{seccion.titulo}</h4>
      <p className="mt-1 text-[0.98rem] text-tinta-suave">
        {seccion.tema}. <span lang="en">{seccion.habilidad}</span>
      </p>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Ejercicios">
        {desglose.map((d) => (
          <li
            key={d.tipo}
            className="numeros inline-flex items-center gap-1.5 rounded-full bg-papel px-2.5 py-1 text-[0.82rem] font-medium"
          >
            <Icono nombre={d.icono} tamano={15} />
            {d.cantidad} {d.etiqueta.toLowerCase()}
          </li>
        ))}
      </ul>

      {estado === "bloqueada" ? (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-papel px-3 py-2.5 text-[0.9rem] font-medium text-tinta-suave">
          <Icono nombre="candado" tamano={18} />
          Termina la sección anterior para abrir esta.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {estado === "completada" && mejor && (
            <p className="numeros text-[0.9rem] font-medium text-tinta-suave">
              Tu mejor resultado: {mejor.mejor} de {mejor.total}
              {mejor.intentos > 1 ? `, en ${mejor.intentos} intentos` : ""}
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
    <div className="relative mx-auto -mt-6 max-w-[34rem] px-2">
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
