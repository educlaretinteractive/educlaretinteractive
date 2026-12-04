"use client";

import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { COLOR_HABILIDAD, estiloHabilidad } from "../practica/estiloHabilidad";
import { VistaTareasDocente } from "./VistaTareasDocente";
import { esStaff } from "@/lib/acceso";
import { INFO_HABILIDAD } from "@/lib/practicaHabilidades";
import { useRelojInicial } from "@/lib/ranked";
import {
  aciertosTarea,
  conteoPorHabilidad,
  formatearLimite,
  misTareas,
  selloFecha,
  textoUrgencia,
  urgencia,
  type TareaEstudiante,
  type Urgencia,
} from "@/lib/tareas";
import { unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

export function VistaTareas() {
  use(browser("Las tareas usan la sesión del navegador."));
  const { perfil, cargando } = usePerfil(["estudiante", "docente", "admin"]);

  if (cargando || !perfil) return <PantallaCarga texto="Abriendo tus tareas" />;
  const nombre = perfil.nombre_completo.trim().split(/\s+/)[0] || "profe";
  if (esStaff(perfil)) return <VistaTareasDocente nombre={nombre} />;
  return <TareasEstudiante sinSalon={!perfil.salon_id && perfil.grado == null} />;
}

/** Colores del sello de fecha: el tiempo que queda se lee de un vistazo. */
const SELLO: Record<Urgencia | "cumplida", string> = {
  cumplida: "bg-menta-claro text-menta-hondo",
  hoy: "bg-coral-claro text-coral-hondo",
  pronto: "bg-sol-claro text-tinta",
  "con-tiempo": "bg-cobalto-claro text-cobalto-hondo",
  vencida: "bg-papel text-tinta-tenue",
};

function TareasEstudiante({ sinSalon }: { sinSalon: boolean }) {
  const reloj = useRelojInicial();
  const [tareas, setTareas] = useState<TareaEstudiante[] | null | undefined>(undefined);

  useEffect(() => {
    let activo = true;
    misTareas()
      .then((t) => {
        if (activo) setTareas(t);
      })
      .catch(() => {
        if (activo) setTareas(null);
      });
    return () => {
      activo = false;
    };
  }, []);

  const cumplida = (t: TareaEstudiante) => aciertosTarea(t) >= t.meta;
  const pendientes = (tareas ?? []).filter((t) => !cumplida(t) && urgencia(t.fechaLimite, reloj) !== "vencida");
  const vencidas = (tareas ?? []).filter((t) => !cumplida(t) && urgencia(t.fechaLimite, reloj) === "vencida");
  const cumplidas = (tareas ?? []).filter(cumplida);

  return (
    <div className="mx-auto max-w-[64rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
      <header>
        <h1 className="ancho-80 text-[clamp(2.4rem,4.8vw,3.4rem)] font-semibold leading-[1.02]">Tareas</h1>
        <p className="mt-3 max-w-xl text-[1.02rem] text-tinta-suave">
          Las asigna tu docente con ejercicios de Práctica. Cada acierto cuenta para la meta y también para tu práctica.
        </p>
      </header>

      {tareas === undefined ? (
        <p role="status" className="mt-10 text-tinta-suave">
          Cargando tus tareas…
        </p>
      ) : tareas === null ? (
        <p role="alert" className="mt-10 font-medium text-error-hondo">
          No pudimos cargar tus tareas. Revisa la conexión y recarga la página.
        </p>
      ) : tareas.length === 0 ? (
        <div className="mt-10 max-w-xl rounded-2xl bg-tarjeta p-6 shadow-plana">
          <p className="font-display text-xl font-semibold">No tienes tareas por ahora.</p>
          <p className="mt-1 text-tinta-suave">
            {sinSalon
              ? "Aún no tienes salón asignado. Cuando tu docente te agregue, sus tareas aparecen aquí."
              : "Cuando tu docente asigne una, aparece aquí con su fecha de entrega."}
          </p>
          <EnlaceBoton href="/practica" tono="menta" className="mt-4" icono="libro">
            Ir a Practicar
          </EnlaceBoton>
        </div>
      ) : (
        <div className="mt-10 flex flex-col gap-10">
          <Grupo titulo="Por entregar" vacio="Estás al día. No tienes tareas pendientes." tareas={pendientes} reloj={reloj} />
          {vencidas.length > 0 && <Grupo titulo="Vencidas" tareas={vencidas} reloj={reloj} />}
          {cumplidas.length > 0 && <Grupo titulo="Cumplidas" tareas={cumplidas} reloj={reloj} />}
        </div>
      )}
    </div>
  );
}

function Grupo({ titulo, vacio, tareas, reloj }: { titulo: string; vacio?: string; tareas: TareaEstudiante[]; reloj: number }) {
  return (
    <section aria-labelledby={`grupo-${titulo}`}>
      <h2 id={`grupo-${titulo}`} className="flex items-baseline gap-2 font-display text-[1.25rem] font-semibold">
        {titulo} <span className="numeros text-[0.95rem] font-medium text-tinta-tenue">{tareas.length}</span>
      </h2>
      {tareas.length === 0 ? (
        <p className="mt-2 text-tinta-suave">{vacio}</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {tareas.map((t) => (
            <Boleto key={t.id} tarea={t} reloj={reloj} />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Una tarea como boleto: sello con la fecha a la izquierda, el resto a la derecha. */
function Boleto({ tarea: t, reloj }: { tarea: TareaEstudiante; reloj: number }) {
  const aciertos = aciertosTarea(t);
  const cumplida = aciertos >= t.meta;
  const estado = urgencia(t.fechaLimite, reloj);
  const { dia, mes } = selloFecha(t.fechaLimite);
  const empezada = Object.keys(t.respuestas).length > 0;
  const accion = cumplida ? "Repasar" : empezada ? "Seguir" : "Resolver";

  return (
    <li className="grid grid-cols-[4.75rem_minmax(0,1fr)] overflow-hidden rounded-2xl bg-tarjeta shadow-plana sm:grid-cols-[6rem_minmax(0,1fr)]">
      <div
        className={unir(
          "relative flex flex-col items-center justify-center border-r border-dashed border-tinta/10 px-2 py-4 text-center",
          SELLO[cumplida ? "cumplida" : estado]
        )}
      >
        <span className="numeros font-display text-[2rem] font-semibold leading-none tracking-[-0.04em] sm:text-[2.4rem]">{dia}</span>
        <span className="rotulo mt-1">{mes}</span>
        {cumplida && <Icono nombre="check" tamano={20} className="mt-1" titulo="Cumplida" />}
      </div>

      <div className="flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[1.12rem] font-semibold leading-tight">{t.titulo}</h3>
          <p className="mt-0.5 text-[0.9rem] text-tinta-suave">
            De {t.docente}. {cumplida ? "Meta cumplida." : `${textoUrgencia(t.fechaLimite, reloj)}, ${formatearLimite(t.fechaLimite)}.`}
          </p>
          <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Ejercicios por habilidad">
            {conteoPorHabilidad(t.items).map(([h, n]) => (
              <li
                key={h}
                style={estiloHabilidad(h)}
                className="numeros inline-flex items-center gap-1 rounded-md bg-(--h-claro) px-2 py-0.5 text-[0.78rem] font-medium"
              >
                <Icono nombre={COLOR_HABILIDAD[h].icono} tamano={13} />
                {INFO_HABILIDAD[h].nombre} {n}
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center gap-3">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-papel-hondo/70" aria-hidden>
              <span
                className={unir("block h-full rounded-full", cumplida ? "bg-menta" : "bg-cobalto")}
                style={{ width: `${Math.min(100, (aciertos / t.meta) * 100)}%` }}
              />
            </span>
            <span className="numeros shrink-0 text-[0.85rem] font-medium text-tinta-suave">
              {Math.min(aciertos, t.meta)} de {t.meta} aciertos
            </span>
          </div>
        </div>
        <EnlaceBoton
          href={`/tareas/${t.id}`}
          tono={cumplida ? "papel" : "tinta"}
          tamano="sm"
          className="self-start sm:self-center"
          aria-label={`${accion}: ${t.titulo}`}
        >
          {accion}
        </EnlaceBoton>
      </div>
    </li>
  );
}
