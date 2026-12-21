"use client";

import { use, useRef, useState, type KeyboardEvent } from "react";
import { browser } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { TutorialInicio } from "../camino/TutorialInicio";
import { PantallaCarga } from "../Cargando";
import { Icono, type NombreIcono } from "../Icono";
import { PanelAprendizaje } from "./PanelAprendizaje";
import { PanelCurso } from "./PanelCurso";
import { PanelTemas } from "./PanelTemas";
import { PanelModulos } from "./PanelModulos";
import { PanelParticipacion } from "./PanelParticipacion";
import { PanelSalones } from "./PanelSalones";
import { useAvatarId } from "@/lib/progreso";
import { unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

type Pestana = "resumen" | "salones" | "modulos" | "participacion" | "curso";

const PESTANAS: { id: Pestana; nombre: string; icono: NombreIcono; tinta: string }[] = [
  { id: "resumen", nombre: "Aprendizaje", icono: "pizarra", tinta: "bg-sol text-tinta" },
  { id: "salones", nombre: "Salones y códigos", icono: "grupo", tinta: "bg-cobalto text-white" },
  { id: "modulos", nombre: "Módulos", icono: "libro", tinta: "bg-uva text-white" },
  { id: "curso", nombre: "Editar curso", icono: "libro", tinta: "bg-uva text-white" },
  { id: "participacion", nombre: "Participación", icono: "ranking", tinta: "bg-sol text-tinta" },
];

export function VistaDocente() {
  use(browser("El panel docente usa la sesión del navegador y consultas con permisos de docente."));
  const reducir = useReducedMotion();
  const { perfil, cargando } = usePerfil(["docente", "admin"]);
  const [avatarId] = useAvatarId();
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
    <div className="mx-auto max-w-[90rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
      <header className="relative grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div>
          <p className="font-display text-xl font-bold text-tinta-suave">
            {esAdmin ? "Administración del Colegio Claret" : "Panel docente"}
          </p>
          <h1 className="ancho-80 mt-1 max-w-[16ch] text-[clamp(2.16rem,3.96vw,3.29rem)] font-semibold leading-[1.02]">
            Hola, {nombre}. Así van tus salones.
          </h1>
        </div>
        <motion.div
          initial={reducir ? false : { rotate: 10, y: 20, opacity: 0 }}
          animate={{ rotate: 4, y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 150, damping: 16 }}
          className="hidden w-fit rounded-3xl bg-sol-claro p-5 ring-1 ring-inset ring-sol/40 md:block"
        >
          <Aguila personaje={avatarId} tamano={120} animo="feliz" decorativa />
        </motion.div>
      </header>
      <TutorialInicio usuarioId={perfil.id} recorrido="docente" />

      <div
        role="tablist"
        aria-label="Secciones del panel"
        onKeyDown={moverConTeclado}
        className="mt-10 flex flex-wrap gap-0.5 rounded-lg bg-tinta/[0.05] p-0.5 sm:w-fit"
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
                "relative flex items-center gap-2 rounded-md px-3.5 py-2 font-display text-[0.92rem] font-medium transition-colors",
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
        className="mt-10 outline-none"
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
