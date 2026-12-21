"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Boton } from "../Boton";
import { Icono } from "../Icono";
import { formatearFecha } from "./comun";
import { resumenParticipacion } from "@/lib/modulos";
import { unir } from "@/lib/tema";
import type { FilaResumen } from "@/lib/types";

type Columna = "codigo" | "xp" | "nivel_actual" | "racha" | "intentos_total" | "pct_acierto" | "ultima";
type Filtro = "todos" | "apoyo" | "destacados";

const COLUMNAS: { clave: Columna; nombre: string; numerica: boolean }[] = [
  { clave: "codigo", nombre: "Estudiante", numerica: false },
  { clave: "xp", nombre: "XP", numerica: true },
  { clave: "nivel_actual", nombre: "Nivel", numerica: true },
  { clave: "racha", nombre: "Racha", numerica: true },
  { clave: "intentos_total", nombre: "Intentos", numerica: true },
  { clave: "pct_acierto", nombre: "Acierto", numerica: true },
  { clave: "ultima", nombre: "Última vez", numerica: false },
];

function valorOrden(f: FilaResumen, c: Columna): number | string {
  if (c === "codigo") return f.codigo ?? "";
  if (c === "ultima") return f.ultima ?? "";
  return Number(f[c]) || 0;
}

export function PanelParticipacion() {
  const reducir = useReducedMotion();
  const [version, setVersion] = useState(0);
  const [datos, setDatos] = useState<{ version: number; filas: FilaResumen[] | null } | null>(null);
  const [orden, setOrden] = useState<{ col: Columna; desc: boolean }>({ col: "xp", desc: true });
  const [filtro, setFiltro] = useState<Filtro>("todos");

  useEffect(() => {
    let activo = true;
    void resumenParticipacion().then((filas) => {
      if (activo) setDatos({ version, filas });
    });
    return () => {
      activo = false;
    };
  }, [version]);

  const filas = useMemo(() => datos?.filas ?? [], [datos]);
  const actualizando = datos !== null && datos.version !== version;

  const totales = useMemo(() => {
    const intentos = filas.reduce((s, f) => s + Number(f.intentos_total || 0), 0);
    const aciertos = filas.reduce((s, f) => s + Number(f.aciertos || 0), 0);
    return {
      estudiantes: filas.length,
      intentos,
      acierto: intentos > 0 ? Math.round((aciertos / intentos) * 100) : 0,
      apoyo: filas.filter((f) => Number(f.intentos_total) > 0 && Number(f.pct_acierto) < 60).length,
      destacados: filas.filter((f) => Number(f.pct_acierto) >= 85).length,
    };
  }, [filas]);

  const visibles = useMemo(() => {
    const filtradas = filas.filter((f) => {
      const pct = Number(f.pct_acierto);
      if (filtro === "apoyo") return Number(f.intentos_total) > 0 && pct < 60;
      if (filtro === "destacados") return pct >= 85;
      return true;
    });
    return [...filtradas].sort((a, b) => {
      const va = valorOrden(a, orden.col);
      const vb = valorOrden(b, orden.col);
      const cmp = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb), "es");
      return orden.desc ? -cmp : cmp;
    });
  }, [filas, filtro, orden]);

  function exportar() {
    const celda = (v: unknown) => {
      const t = String(v ?? "");
      return '"' + (/^[=+@\-\t\r]/.test(t) ? "'" + t : t).replaceAll('"', '""') + '"';
    };
    const csv = [COLUMNAS.map(c => celda(c.nombre)).join(";"), ...visibles.map(f => COLUMNAS.map(c => celda(f[c.clave])).join(";"))].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "educlaret-participacion.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function ordenarPor(col: Columna) {
    setOrden((o) => (o.col === col ? { col, desc: !o.desc } : { col, desc: col !== "codigo" }));
  }

  if (datos === null) {
    return (
      <p className="text-tinta-suave" role="status">
        Cargando la participación…
      </p>
    );
  }

  if (datos.filas === null) {
    return (
      <div className="grid max-w-xl gap-4">
        <p role="alert" className="rounded-2xl bg-error-claro px-5 py-4 font-bold text-error-hondo">
          No se pudo cargar la participación de tus estudiantes.
        </p>
        <Boton tono="papel" icono="recargar" className="w-fit" onClick={() => setVersion((v) => v + 1)}>
          Intentar otra vez
        </Boton>
      </div>
    );
  }

  const filtros: { valor: Filtro; nombre: string; cantidad: number }[] = [
    { valor: "todos", nombre: "Todos", cantidad: totales.estudiantes },
    { valor: "apoyo", nombre: "Necesitan apoyo", cantidad: totales.apoyo },
    { valor: "destacados", nombre: "Destacados", cantidad: totales.destacados },
  ];

  return (
    <div className="grid gap-8">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:items-stretch">
        <div className="relative rounded-3xl bg-sol p-6 sm:p-8">
          <p className="relative z-[2] font-display text-lg font-bold">Acierto promedio de tus estudiantes</p>
          <p className="numeros relative z-[2] font-display text-[clamp(4rem,9vw,6.5rem)] font-semibold leading-[0.9]">
            {totales.acierto}
            <span className="text-[0.5em]">%</span>
          </p>
          <p className="numeros relative z-[2] mt-2 font-bold">
            Sobre {totales.intentos.toLocaleString("es-CO")} respuestas en módulos.
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-4">
          <div className="rounded-2xl bg-tarjeta p-5 shadow-plana">
            <dt className="font-bold text-tinta-suave">Estudiantes</dt>
            <dd className="numeros font-display text-[2.8rem] font-semibold leading-none">{totales.estudiantes}</dd>
          </div>
          <div className="rounded-2xl bg-error-claro p-5">
            <dt className="font-bold text-error-hondo">Bajo 60 %</dt>
            <dd className="numeros font-display text-[2.8rem] font-semibold leading-none">{totales.apoyo}</dd>
          </div>
        </dl>
      </div>

      <section aria-labelledby="titulo-participacion" className="rounded-3xl bg-tarjeta p-5 shadow-plana sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="titulo-participacion" className="ancho-85 text-[clamp(1.44rem,2.04vw,2rem)] font-semibold">
            Participación por estudiante
          </h2>
          <Boton tono="papel" tamano="sm" disabled={!visibles.length} onClick={exportar}>Exportar CSV</Boton>
          <Boton
            tono="papel"
            tamano="sm"
            icono="recargar"
            disabled={actualizando}
            onClick={() => setVersion((v) => v + 1)}
          >
            {actualizando ? "Actualizando" : "Actualizar"}
          </Boton>
        </div>
        <p className="mt-1 max-w-2xl text-tinta-suave">
          Cada estudiante aparece con su código anónimo. Toca el nombre de una columna para ordenar.
        </p>

        <div role="group" aria-label="Filtrar estudiantes" className="mt-5 flex flex-wrap gap-2">
          {filtros.map((f) => (
            <button
              key={f.valor}
              type="button"
              aria-pressed={filtro === f.valor}
              onClick={() => setFiltro(f.valor)}
              className={unir(
                "relative rounded-full px-4 py-2 font-display font-bold transition-colors",
                filtro === f.valor ? "text-white" : "bg-papel hover:bg-papel-hondo"
              )}
            >
              {filtro === f.valor && (
                <motion.span
                  layoutId="filtro-participacion"
                  transition={reducir ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 -z-0 rounded-full bg-tinta"
                />
              )}
              <span className="relative">
                {f.nombre} <span className="numeros opacity-70">{f.cantidad}</span>
              </span>
            </button>
          ))}
        </div>

        {visibles.length === 0 ? (
          <p className="mt-6 rounded-2xl bg-papel px-5 py-6 text-tinta-suave">
            {filas.length === 0
              ? "Aún nadie ha respondido módulos. Cuando lo hagan, aparecerán aquí."
              : "Ningún estudiante en este grupo."}
          </p>
        ) : (
          <div className="-mx-5 mt-6 overflow-x-auto px-5 sm:-mx-8 sm:px-8">
            <table className="w-full min-w-[44rem] border-separate border-spacing-y-1.5 text-left">
              <thead>
                <tr className="text-[0.85rem] text-tinta-suave">
                  {COLUMNAS.map((c) => {
                    const activa = orden.col === c.clave;
                    return (
                      <th
                        key={c.clave}
                        scope="col"
                        aria-sort={activa ? (orden.desc ? "descending" : "ascending") : "none"}
                        className={unir("px-3", c.numerica && "text-right")}
                      >
                        <button
                          type="button"
                          onClick={() => ordenarPor(c.clave)}
                          className={unir(
                            "inline-flex items-center gap-1 rounded-lg px-1 py-1 font-bold hover:text-tinta",
                            activa && "text-tinta"
                          )}
                        >
                          {c.nombre}
                          {activa && (
                            <Icono
                              nombre="saltar"
                              tamano={14}
                              grosor={2.6}
                              className={orden.desc ? "rotate-180" : undefined}
                            />
                          )}
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {visibles.map((f) => {
                  const pct = Math.round(Number(f.pct_acierto) || 0);
                  return (
                    <tr key={f.codigo} className="bg-papel">
                      <td className="rounded-l-2xl px-3 py-3">
                        <span className="numeros font-display font-semibold">{f.codigo}</span>
                      </td>
                      <td className="numeros px-3 py-3 text-right font-bold">{Number(f.xp).toLocaleString("es-CO")}</td>
                      <td className="numeros px-3 py-3 text-right font-bold">{f.nivel_actual}</td>
                      <td className="numeros px-3 py-3 text-right font-bold">
                        <span className="inline-flex items-center gap-1">
                          {Number(f.racha) > 0 && <Icono nombre="fuego" tamano={15} className="text-coral-hondo" />}
                          {f.racha}
                        </span>
                      </td>
                      <td className="numeros px-3 py-3 text-right">{Number(f.intentos_total).toLocaleString("es-CO")}</td>
                      <td className="px-3 py-3 text-right">
                        <span
                          className={unir(
                            "numeros inline-block min-w-[3.6rem] rounded-full px-2.5 py-1 text-center font-bold",
                            Number(f.intentos_total) === 0
                              ? "bg-papel-hondo text-tinta-suave"
                              : pct >= 85
                                ? "bg-menta"
                                : pct < 60
                                  ? "bg-error-claro text-error-hondo"
                                  : "bg-sol-claro"
                          )}
                        >
                          {pct} %
                        </span>
                      </td>
                      <td className="rounded-r-2xl px-3 py-3 text-[0.92rem]">{formatearFecha(f.ultima)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
