"use client";

import { use, useRef, useState, type KeyboardEvent } from "react";
import { browser } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";

import { TutorialInicio } from "../camino/TutorialInicio";
import { PantallaCarga } from "../Cargando";
import { Icono, type NombreIcono } from "../Icono";
import { PanelAprendizaje } from "./PanelAprendizaje";
import { PanelCurso } from "./PanelCurso";
import { PanelTemas } from "./PanelTemas";
import { PanelModulos } from "./PanelModulos";
import { PanelParticipacion } from "./PanelParticipacion";
import { PanelSalones } from "./PanelSalones";

import { unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

type Pestana = "resumen" | "salones" | "modulos" | "participacion" | "curso";

const PESTANAS: { id: Pestana; nombre: string; icono: NombreIcono; tinta: string }[] = [
  { id: "resumen", nombre: "Aprendizaje", icono: "pizarra", tinta: "bg-sol text-tinta" },
  { id: "salones", nombre: "Salones", icono: "grupo", tinta: "bg-cobalto text-white" },
  { id: "modulos", nombre: "Módulos", icono: "libro", tinta: "bg-uva text-white" },
  { id: "curso", nombre: "Editar curso", icono: "libro", tinta: "bg-uva text-white" },
  { id: "participacion", nombre: "Participación", icono: "ranking", tinta: "bg-sol text-tinta" },
];

export function VistaDocente() {
  use(browser("El panel docente usa la sesión del navegador y consultas con permisos de docente."));
  const reducir = useReducedMotion();
  const { perfil, cargando } = usePerfil(["docente", "admin"]);

  const [pestana, setPestana] = useState<Pestana>("resumen");
  const botones = useRef<(HTMLButtonElement | null)[]>([]);

  if (cargando || !perfil) return <PantallaCarga texto="Abriendo el panel" />;

  const nombre = perfil.nombre_completo.trim().split(/\s+/)[0] || "profe";
  const esAdmin = perfil.rol === "admin";
  const pestanas = PESTANAS.filter(p => p.id !== "curso" || esAdmin);

  function moverConTeclado(e: KeyboardEvent<HTMLDivElement>) {
    const i = pestanas.findIndex((p) => p.id === pestana);
    let siguiente = i;
    if (e.key === "ArrowRight") siguiente = (i + 1) % pestanas.length;
    else if (e.key === "ArrowLeft") siguiente = (i - 1 + pestanas.length) % pestanas.length;
    else if (e.key === "Home") siguiente = 0;
    else if (e.key === "End") siguiente = pestanas.length - 1;
    else return;
    e.preventDefault();
    setPestana(pestanas[siguiente].id);
    botones.current[siguiente]?.focus();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-8 lg:pt-10">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm text-tinta-suave">Hola, {nombre}</p>
          <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">{esAdmin?"Administración":"Panel docente"}</h1>
        </div>
        <TutorialInicio usuarioId={perfil.id} recorrido="docente" compacto />
      </header>

      <label className="mt-5 block sm:hidden">
        <span className="sr-only">Sección del panel</span>
        <select value={pestana} onChange={e=>setPestana(e.target.value as Pestana)}
          className="min-h-12 w-full rounded-xl border border-linea bg-tarjeta px-4 font-semibold">
          {pestanas.map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
      </label>
      <div
        role="tablist"
        aria-label="Secciones del panel"
        onKeyDown={moverConTeclado}
        className="mt-5 hidden gap-1 rounded-xl bg-tinta/[0.045] p-1 sm:flex sm:flex-wrap sm:w-fit"
      >
        {pestanas.map((p, i) => {
          const activa = p.id === pestana;
          return (
            <button
              key={p.id}
              ref={(el) => {
                botones.current[i] = el;
              }}
              id={`pestana-${p.id}`}
              type="button"
              role="tab"
              aria-selected={activa}
              aria-controls={`panel-${p.id}`}
              tabIndex={activa ? 0 : -1}
              onClick={() => setPestana(p.id)}
              className={unir(
                "relative flex min-h-11 items-center justify-center rounded-lg px-2 py-2 font-display text-sm sm:px-3.5 font-medium transition-colors",
                activa ? "text-tinta" : "text-tinta-suave hover:text-tinta"
              )}
            >
              {activa && (
                <motion.span
                  layoutId="pestana-docente"
                  transition={reducir ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-md bg-tarjeta shadow-plana"
                />
              )}
              <span className="relative flex items-center gap-2">
                <Icono nombre={p.icono} tamano={17} />
                {p.nombre}
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`panel-${pestana}`}
        aria-labelledby={`pestana-${pestana}`}
        tabIndex={0}
        className="mt-6"
      >
        {pestana === "resumen" && <PanelAprendizaje />}
        {pestana === "salones" && <PanelSalones esAdmin={esAdmin} />}
        {pestana === "modulos" && <PanelModulos />}
        {pestana === "curso" && esAdmin && <PanelCurso />}
        {pestana === "participacion" && <div className="grid gap-8"><PanelTemas /><PanelParticipacion /></div>}
      </div>
    </div>
  );
}

