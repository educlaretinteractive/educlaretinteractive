"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { Icono } from "../Icono";
import { ESCENAS, EscenaAguila, escenaPorTema, type TipoEscena } from "../camino/EscenasAguila";
import { estiloEtapa, unir } from "@/lib/tema";
import { Aparece, Anillo, EnlaceL, Rotulo } from "./kit";
import { Cielo } from "./Cielo";
import { ETAPAS_LAB, type EtapaLab, type NodoLab } from "./datos";
import { useReducirSeguro } from "./reducir";

const FILA = 104;
const CABECERA = 96;

const onda = (i: number) => Math.sin(i * 0.85 + 0.4);

interface Fila {
  nodo: NodoLab;
  indice: number;
  y: number;
  x: number;
  unidad: number;
}

function trazar(p: readonly { x: number; y: number }[]) {
  if (!p.length) return "";
  const px = (x: number) => (100 + x * 100).toFixed(2);
  let d = `M ${px(p[0].x)} ${p[0].y}`;
  for (let i = 1; i < p.length; i += 1) {
    const m = (p[i - 1].y + p[i].y) / 2;
    d += ` C ${px(p[i - 1].x)} ${m} ${px(p[i].x)} ${m} ${px(p[i].x)} ${p[i].y}`;
  }
  return d;
}

export function VistaCamino() {
  return (
    <div className="relative">
      <Cielo />
      <div className="relative z-[1]">
        <Saludo />
        <div className="mt-20 space-y-8">
          {ETAPAS_LAB.map((e) => (
            <Etapa key={e.numero} etapa={e} />
          ))}
        </div>
        <Aparece className="mx-auto mt-24 max-w-md text-center">
          <p className="l-display text-[clamp(2rem,4vw,2.8rem)]">Faltan cinco etapas más.</p>
          <p className="mt-3 text-(--l-suave)">Se abren al terminar la anterior o con el examen de salto.</p>
        </Aparece>
      </div>
    </div>
  );
}

function Saludo() {
  return (
    <section aria-labelledby="saludo-lab">
      <Aparece>
        <Rotulo>Buenas tardes, Claude</Rotulo>
        <h1 id="saludo-lab" className="l-display mt-3 max-w-[34rem] text-[clamp(2.8rem,7vw,4.8rem)]">
          Hoy toca hablar de dónde eres.
        </h1>
      </Aparece>
      <Aparece retraso={0.1} className="mt-8">
        <div className="l-panel flex flex-wrap items-center gap-x-8 gap-y-5 p-5 sm:p-6">
          <Anillo valor={70} tamano={64} grosor={7} etiqueta="Meta del día: 35 de 50 XP">
            <span className="l-numeros text-[0.95rem] font-bold leading-none">35</span>
          </Anillo>
          <dl className="flex flex-1 flex-wrap gap-x-8 gap-y-3">
            <Dato t="Meta del día" v="35 / 50 XP" />
            <Dato t="Racha" v="12 días" />
            <Dato t="XP total" v="1.480" />
            <Dato t="Nivel" v="9" />
          </dl>
          <EnlaceL href="/lab/practica" tono="sol" tamano="lg">
            Continuar con De dónde soy
          </EnlaceL>
        </div>
      </Aparece>
    </section>
  );
}

function Dato({ t, v }: { t: string; v: string }) {
  return (
    <div>
      <dt className="text-[0.8rem] text-(--l-tenue)">{t}</dt>
      <dd className="l-numeros text-[1.15rem] font-bold">{v}</dd>
    </div>
  );
}

function Etapa({ etapa }: { etapa: EtapaLab }) {
  const reducir = useReducirSeguro();
  const cabRef = useRef<HTMLElement>(null);
  const [abierta, setAbierta] = useState<string | null>(null);

  const cerrada = etapa.unidades.every((u) => u.nodos.every((n) => n.estado === "cerrada"));
  const total = etapa.unidades.reduce((s, u) => s + u.nodos.length, 0);
  const hechas = etapa.unidades.reduce((s, u) => s + u.nodos.filter((n) => n.estado === "hecha").length, 0);

  const { filas, altura, puntos, hastaAbierto, cabeceras, escenas } = useMemo(() => {
    const filas: Fila[] = [];
    const cabeceras: { y: number; titulo: string; numero: number }[] = [];
    let y = 6;
    let i = 0;
    etapa.unidades.forEach((u, ui) => {
      cabeceras.push({ y, titulo: u.titulo, numero: ui + 1 });
      y += CABECERA;
      u.nodos.forEach((nodo) => {
        filas.push({ nodo, indice: i, y: y + FILA / 2, x: onda(i), unidad: ui });
        y += FILA;
        i += 1;
      });
    });
    const ultimo = filas.reduce((u, f, k) => (f.nodo.estado !== "cerrada" ? k : u), -1);

    const escenas: { y: number; lado: "izq" | "der"; tipo: TipoEscena; clave: string }[] = [];
    let ult = -9;
    let previa: TipoEscena | null = null;
    filas.forEach((f, k) => {
      const a = filas[k - 1];
      const s = filas[k + 1];
      if (!a || !s || a.unidad !== f.unidad || s.unidad !== f.unidad) return;
      const signo = Math.sign(f.x);
      if (Math.abs(f.x) < 0.4 || a.x * signo < 0.2 || s.x * signo < 0.2) return;
      if ([a, f, s].some((q) => q.nodo.estado === "actual") || k - ult < 3) return;
      ult = k;
      const base = escenaPorTema(etapa.unidades[f.unidad].titulo);
      let tipo = ESCENAS[((base ? ESCENAS.indexOf(base) : etapa.numero * 2 + f.unidad) + k) % ESCENAS.length];
      if (tipo === previa) tipo = ESCENAS[(ESCENAS.indexOf(tipo) + 1) % ESCENAS.length];
      previa = tipo;
      escenas.push({ y: f.y, lado: signo > 0 ? "izq" : "der", tipo, clave: `${etapa.numero}-${k}` });
    });

    return {
      filas,
      altura: y + 20,
      puntos: filas.map((f) => ({ x: f.x, y: f.y })),
      hastaAbierto: filas.slice(0, ultimo + 1).map((f) => ({ x: f.x, y: f.y })),
      cabeceras,
      escenas,
    };
  }, [etapa]);

  // Numeral gigante: sube con el scroll, más lento que la página.
  const { scrollYProgress } = useScroll({ target: cabRef, offset: ["start end", "end start"] });
  const numeralY = useTransform(scrollYProgress, [0, 1], reducir ? [0, 0] : [60, -90]);
  const numeralGiro = useTransform(scrollYProgress, [0, 1], reducir ? [0, 0] : [-6, 5]);

  return (
    <section
      id={`etapa-${etapa.numero}`}
      aria-labelledby={`titulo-lab-${etapa.numero}`}
      style={estiloEtapa(etapa.numero)}
      className="relative pt-10"
    >
      <header ref={cabRef} className="relative overflow-hidden rounded-[1.6rem] px-6 pb-9 pt-8 sm:px-10" style={{ background: "var(--e)", color: "var(--e-texto)" }}>
        <motion.span
          aria-hidden
          className="l-display pointer-events-none absolute -right-3 -top-12 select-none text-[clamp(11rem,30vw,17rem)] opacity-[0.22]"
          style={{ y: numeralY, rotate: numeralGiro, color: "var(--e-hondo)" }}
        >
          {etapa.numero}
        </motion.span>
        <div className="relative max-w-[30rem]">
          <p className="l-rotulo" style={{ color: "inherit", opacity: 0.75 }}>
            Etapa {etapa.numero} de 8 · {etapa.nivel} · {etapa.momento}
          </p>
          <h2 id={`titulo-lab-${etapa.numero}`} className="l-display mt-3 text-[clamp(2.6rem,6vw,3.9rem)]">
            {etapa.titulo}
          </h2>
          <p className="mt-3 text-[1.02rem] opacity-85">{etapa.frase}</p>
          <p className="l-numeros mt-6 text-[0.9rem] font-semibold opacity-90">
            {hechas} de {total} secciones
          </p>
          <div className="mt-2 h-1.5 w-48 overflow-hidden rounded-full" style={{ background: "rgba(14,16,53,.16)" }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: "var(--e-texto)" }}
              initial={reducir ? false : { width: 0 }}
              whileInView={{ width: `${(hechas / total) * 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        </div>
      </header>

      <div
        className={unir("relative mx-auto mt-2 w-full max-w-[34rem] [--amp:3.6rem] sm:[--amp:5.6rem]", cerrada && "opacity-60")}
        style={{ height: altura }}
      >
        <svg
          aria-hidden
          className="pointer-events-none absolute top-0 overflow-visible"
          style={{ left: "calc(50% - var(--amp))", width: "calc(var(--amp) * 2)", height: altura }}
          viewBox={`0 0 200 ${altura}`}
          preserveAspectRatio="none"
        >
          <path d={trazar(puntos)} fill="none" stroke="var(--l-linea-fuerte)" strokeWidth={3} strokeDasharray="2 10" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {hastaAbierto.length > 1 && (
            <motion.path
              d={trazar(hastaAbierto)}
              fill="none"
              stroke="var(--e-hondo)"
              strokeWidth={5}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              initial={reducir ? false : { pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
            />
          )}
        </svg>

        {!cerrada &&
          escenas.map((e, i) => (
            <EscenaAguila key={e.clave} tipo={e.tipo} personaje="" lado={e.lado} y={e.y} indice={i} />
          ))}

        {cabeceras.map((c) => (
          <div key={c.numero} className="absolute inset-x-0 flex items-end px-1" style={{ top: c.y, height: CABECERA - 18 }}>
            <Aparece>
              <Rotulo>Unidad {c.numero}</Rotulo>
              <h3 className="l-display mt-1 text-[1.9rem]">{c.titulo}</h3>
            </Aparece>
          </div>
        ))}

        {filas.map((f) => {
          const id = `${etapa.numero}-${f.indice}`;
          return (
            <Nodo
              key={id}
              fila={f}
              abierta={abierta === id}
              alAlternar={() => setAbierta((a) => (a === id ? null : id))}
              alCerrar={() => setAbierta(null)}
            />
          );
        })}
      </div>

      {cerrada && (
        <p className="mx-auto mt-2 flex max-w-[34rem] items-center gap-2 px-1 text-[0.92rem] font-semibold text-(--l-suave)">
          <Icono nombre="candado" tamano={17} />
          Se abre al terminar la etapa {etapa.numero - 1}.
        </p>
      )}
    </section>
  );
}

function Nodo({
  fila,
  abierta,
  alAlternar,
  alCerrar,
}: {
  fila: Fila;
  abierta: boolean;
  alAlternar: () => void;
  alCerrar: () => void;
}) {
  const reducir = useReducirSeguro();
  const { nodo } = fila;
  const actual = nodo.estado === "actual";
  const hecha = nodo.estado === "hecha";
  const medida = actual ? 80 : nodo.jefe ? 72 : 62;
  const radio = nodo.jefe ? "1.35rem" : "9999px";

  const fondo = hecha ? "var(--e)" : actual ? "var(--l-sol)" : "#fff";
  const sombra = hecha
    ? "0 4px 0 var(--e-hondo)"
    : actual
      ? "0 5px 0 var(--l-sol-hondo)"
      : "0 0 0 1.5px var(--l-linea-fuerte), 0 3px 0 rgba(14,16,53,.08)";

  return (
    <div
      className={unir("absolute", abierta ? "z-30" : "z-[5]")}
      style={{ top: fila.y, left: `calc(50% + var(--amp) * ${fila.x.toFixed(4)})` }}
    >
      <motion.div
        className="relative -translate-x-1/2 -translate-y-1/2"
        initial={reducir ? false : { opacity: 0, scale: 0.85 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: "0px 0px -6% 0px" }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        {actual && (
          <span
            aria-hidden
            className="l-latido absolute inset-0"
            style={{ background: "var(--l-sol)", borderRadius: radio }}
          />
        )}
        <button
          type="button"
          onClick={alAlternar}
          aria-expanded={abierta}
          aria-label={`${nodo.titulo}. ${hecha ? "Completada" : actual ? "Siguiente" : "Cerrada"}`}
          className="l-foco relative grid place-items-center transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-px"
          style={{
            width: medida,
            height: medida,
            borderRadius: radio,
            background: fondo,
            boxShadow: sombra,
            color: hecha ? "var(--e-texto)" : "var(--l-tinta)",
          }}
        >
          <Icono
            nombre={nodo.estado === "cerrada" ? "candado" : nodo.jefe ? "corona" : hecha ? "check" : "play"}
            tamano={actual ? 30 : 26}
            grosor={2.4}
            className={nodo.estado === "cerrada" ? "opacity-45" : undefined}
          />
        </button>

        {hecha && (
          <span className="absolute -bottom-5 left-1/2 flex -translate-x-1/2 gap-0.5" aria-hidden>
            {[1, 2, 3].map((k) => (
              <Icono
                key={k}
                nombre="estrella"
                tamano={13}
                grosor={2}
                relleno={k <= nodo.estrellas}
                className={k <= nodo.estrellas ? "text-(--l-sol-hondo)" : "text-(--l-tenue)/50"}
              />
            ))}
          </span>
        )}

        {actual && (
          <span
            className={unir(
              "pointer-events-none absolute top-1/2 w-max -translate-y-1/2 rounded-lg px-2.5 py-1.5 text-[0.8rem] font-semibold text-white",
              fila.x > 0 ? "right-[calc(100%+0.7rem)]" : "left-[calc(100%+0.7rem)]"
            )}
            style={{ background: "var(--l-tinta)" }}
          >
            Sigue aquí
          </span>
        )}
      </motion.div>

      <AnimatePresence>
        {abierta && (
          <motion.div
            role="dialog"
            aria-label={nodo.titulo}
            initial={reducir ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducir ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="l-panel absolute top-12 w-[min(17rem,82vw)] origin-top p-4"
            style={{ left: `calc(var(--amp) * ${(-fila.x).toFixed(4)})`, x: "-50%", boxShadow: "0 0 0 1px var(--l-linea), 0 18px 40px -12px rgba(14,16,53,.28)" }}
          >
            <Rotulo>{hecha ? "Completada" : actual ? "Siguiente" : "Cerrada"}</Rotulo>
            <p className="l-display mt-1 text-[1.5rem]">{nodo.titulo}</p>
            {nodo.estado === "cerrada" ? (
              <p className="mt-2 text-[0.9rem] text-(--l-suave)">Termina la sección anterior para abrir esta.</p>
            ) : (
              <div className="mt-4 flex gap-2">
                <EnlaceL href="/lab/practica" tono={actual ? "sol" : "papel"} tamano="sm">
                  {actual ? "Empezar" : "Repasar"}
                </EnlaceL>
                <button type="button" onClick={alCerrar} className="l-btn l-btn-sm l-btn-papel">
                  Cerrar
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
