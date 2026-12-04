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
  cumplida: "bg-menta text-tinta",
  hoy: "bg-coral text-tinta",
  pronto: "bg-sol text-tinta",
  "con-tiempo": "bg-cobalto text-white",
  vencida: "bg-papel-hondo text-tinta-suave",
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
        <h1 className="ancho-80 text-[clamp(3rem,8vw,5.6rem)] font-extrabold leading-[0.88]">Tareas</h1>
        <p className="mt-3 max-w-xl text-[1.1rem] text-tinta-suave">
          Las asigna tu docente con ejercicios de Práctica. Cada acierto cuenta para la meta y también para tu práctica.
        </p>
      </header>

      {tareas === undefined ? (
        <p role="status" className="mt-10 text-tinta-suave">
          Cargando tus tareas…
        </p>
      ) : tareas === null ? (
        <p role="alert" className="mt-10 font-bold text-error-hondo">
          No pudimos cargar tus tareas. Revisa la conexión y recarga la página.
        </p>
      ) : tareas.length === 0 ? (
        <div className="mt-10 max-w-xl rounded-[2rem] bg-tarjeta p-6 shadow-suave">
          <p className="font-display text-2xl font-extrabold">No tienes tareas por ahora.</p>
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
      <h2 id={`grupo-${titulo}`} className="font-display text-[1.7rem] font-extrabold">
        {titulo} <span className="numeros text-tinta-tenue">{tareas.length}</span>
      </h2>
      {tareas.length === 0 ? (
        <p className="mt-2 text-tinta-suave">{vacio}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-4">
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
    <li className="grid grid-cols-[5.5rem_minmax(0,1fr)] overflow-hidden rounded-[1.8rem] bg-tarjeta shadow-suave sm:grid-cols-[7rem_minmax(0,1fr)]">
      <div
        className={unir(
          "relative flex flex-col items-center justify-center border-r-2 border-dashed border-tarjeta/70 px-2 py-4 text-center",
          SELLO[cumplida ? "cumplida" : estado]
        )}
      >
        <span className="numeros font-display text-[2.6rem] font-extrabold leading-none sm:text-[3.2rem]">{dia}</span>
        <span className="font-display text-[1rem] font-bold capitalize">{mes}</span>
        {cumplida && <Icono nombre="check" tamano={20} className="mt-1" titulo="Cumplida" />}
      </div>

      <div className="flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[1.3rem] font-extrabold leading-tight">{t.titulo}</h3>
          <p className="mt-0.5 text-[0.95rem] text-tinta-suave">
            De {t.docente}. {cumplida ? "Meta cumplida." : `${textoUrgencia(t.fechaLimite, reloj)}, ${formatearLimite(t.fechaLimite)}.`}
          </p>
          <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Ejercicios por habilidad">
            {conteoPorHabilidad(t.items).map(([h, n]) => (
              <li
                key={h}
                style={estiloHabilidad(h)}
                className="numeros inline-flex items-center gap-1 rounded-full bg-(--h-claro) px-2.5 py-0.5 text-[0.82rem] font-bold"
              >
                <Icono nombre={COLOR_HABILIDAD[h].icono} tamano={13} />
                {INFO_HABILIDAD[h].nombre} {n}
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center gap-3">
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-papel" aria-hidden>
              <span
                className={unir("block h-full rounded-full", cumplida ? "bg-menta" : "bg-cobalto")}
                style={{ width: `${Math.min(100, (aciertos / t.meta) * 100)}%` }}
              />
            </span>
            <span className="numeros shrink-0 text-[0.9rem] font-bold">
              {Math.min(aciertos, t.meta)} de {t.meta} aciertos
            </span>
          </div>
        </div>
        <EnlaceBoton
          href={`/tareas/${t.id}`}
          tono={cumplida ? "papel" : "tinta"}
          iconoFinal="flecha-der"
          className="self-start sm:self-center"
          aria-label={`${accion}: ${t.titulo}`}
        >
          {accion}
        </EnlaceBoton>
      </div>
    </li>
  );
}
