"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Boton } from "../Boton";
import { Icono } from "../Icono";
import { Aviso, formatearFecha, mensajeError, type AvisoPanel } from "../docente/comun";
import { COLOR_HABILIDAD, estiloHabilidad } from "../practica/estiloHabilidad";
import { CrearTarea } from "./CrearTarea";
import { etiquetaSalon } from "@/lib/codigosAcceso";
import { INFO_HABILIDAD } from "@/lib/practicaHabilidades";
import { useRelojInicial } from "@/lib/ranked";
import {
  archivarTarea,
  conteoPorHabilidad,
  formatearLimite,
  tareasDocente,
  textoUrgencia,
  urgencia,
  type TareaDocente,
} from "@/lib/tareas";
import { unir } from "@/lib/tema";

type Pestana = "nueva" | "asignadas";

export function VistaTareasDocente({ nombre }: { nombre: string }) {
  const [pestana, setPestana] = useState<Pestana>("nueva");
  const [tareas, setTareas] = useState<TareaDocente[] | null | undefined>(undefined);
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState<AvisoPanel | null>(null);
  const botones = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    let activo = true;
    tareasDocente()
      .then((t) => {
        if (activo) setTareas(t);
      })
      .catch(() => {
        if (activo) setTareas(null);
      });
    return () => {
      activo = false;
    };
  }, [version]);

  const pestanas: { id: Pestana; nombre: string }[] = [
    { id: "nueva", nombre: "Nueva tarea" },
    { id: "asignadas", nombre: tareas && tareas.length > 0 ? `Asignadas (${tareas.length})` : "Asignadas" },
  ];

  function moverConTeclado(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const siguiente = pestana === "nueva" ? 1 : 0;
    setPestana(pestanas[siguiente].id);
    botones.current[siguiente]?.focus();
  }

  return (
    <div className="mx-auto max-w-[90rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
      <header>
        <p className="font-display text-xl font-bold text-tinta-suave">Tareas, {nombre}</p>
        <h1 className="ancho-80 mt-1 max-w-[18ch] text-[clamp(2.6rem,6vw,4.8rem)] font-extrabold leading-[0.9]">
          Arma una tarea con ejercicios de Práctica.
        </h1>
        <p className="mt-3 max-w-2xl text-[1.1rem] text-tinta-suave">
          Elige los ejercicios, a quién van y para cuándo. Tus estudiantes la ven en su sección Tareas y cada acierto queda
          registrado aquí.
        </p>
      </header>

      <div
        role="tablist"
        aria-label="Tareas"
        onKeyDown={moverConTeclado}
        className="mt-8 inline-flex rounded-full bg-papel-hondo p-1"
      >
        {pestanas.map((p, i) => (
          <button
            key={p.id}
            ref={(el) => {
              botones.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${p.id}`}
            aria-selected={pestana === p.id}
            aria-controls={`panel-${p.id}`}
            tabIndex={pestana === p.id ? 0 : -1}
            onClick={() => setPestana(p.id)}
            className={unir(
              "rounded-full px-5 py-2 font-display font-bold",
              pestana === p.id ? "bg-tarjeta shadow-plana" : "text-tinta-suave hover:text-tinta"
            )}
          >
            {p.nombre}
          </button>
        ))}
      </div>

      <Aviso aviso={aviso} className="mt-5 max-w-2xl" />

      <div id={`panel-${pestana}`} role="tabpanel" aria-labelledby={`tab-${pestana}`} className="mt-6">
        {pestana === "nueva" ? (
          <CrearTarea
            alCrear={(titulo) => {
              setAviso({ ok: true, texto: `Asignaste «${titulo}». Ya aparece en Tareas de tus estudiantes.` });
              setVersion((v) => v + 1);
              setPestana("asignadas");
              window.scrollTo({ top: 0 });
            }}
          />
        ) : (
          <TareasAsignadas
            tareas={tareas}
            alNueva={() => setPestana("nueva")}
            alArchivar={(titulo) => {
              setAviso({ ok: true, texto: `Archivaste «${titulo}». Tus estudiantes ya no la ven.` });
              setVersion((v) => v + 1);
            }}
            alError={(texto) => setAviso({ ok: false, texto })}
          />
        )}
      </div>
    </div>
  );
}

function destinoDe(t: TareaDocente): string {
  if (t.destino === "salon" && t.salon) return `Salón ${etiquetaSalon(t.salon.grado, t.salon.letra)}`;
  if (t.destino === "grado" && t.grado !== null) return `Todo ${t.grado}°`;
  return `${t.estudiantes.length} ${t.estudiantes.length === 1 ? "estudiante" : "estudiantes"}`;
}

function TareasAsignadas({
  tareas,
  alNueva,
  alArchivar,
  alError,
}: {
  tareas: TareaDocente[] | null | undefined;
  alNueva: () => void;
  alArchivar: (titulo: string) => void;
  alError: (texto: string) => void;
}) {
  const reloj = useRelojInicial();

  if (tareas === undefined)
    return (
      <p role="status" className="text-tinta-suave">
        Cargando tus tareas…
      </p>
    );
  if (tareas === null)
    return (
      <p role="alert" className="font-bold text-error-hondo">
        No pudimos cargar tus tareas. Revisa la conexión y recarga.
      </p>
    );
  if (tareas.length === 0)
    return (
      <div className="max-w-xl rounded-[2rem] bg-tarjeta p-6 shadow-suave">
        <p className="font-display text-2xl font-extrabold">Aún no asignas tareas.</p>
        <p className="mt-1 text-tinta-suave">Arma la primera con ejercicios de Práctica; tarda un par de minutos.</p>
        <Boton tono="cobalto" className="mt-4" icono="mas" onClick={alNueva}>
          Crear tarea
        </Boton>
      </div>
    );

  return (
    <ul className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {tareas.map((t) => (
        <TarjetaAsignada key={t.id} tarea={t} reloj={reloj} alArchivar={alArchivar} alError={alError} />
      ))}
    </ul>
  );
}

function TarjetaAsignada({
  tarea: t,
  reloj,
  alArchivar,
  alError,
}: {
  tarea: TareaDocente;
  reloj: number;
  alArchivar: (titulo: string) => void;
  alError: (texto: string) => void;
}) {
  const [abierta, setAbierta] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [archivando, setArchivando] = useState(false);
  const total = t.estudiantes.length;
  const cumplieron = t.estudiantes.filter((e) => e.correctas >= t.meta).length;
  const empezaron = t.estudiantes.filter((e) => e.respondidas > 0).length;
  const estado = urgencia(t.fechaLimite, reloj);

  async function archivar() {
    setArchivando(true);
    try {
      await archivarTarea(t.id);
      alArchivar(t.titulo);
    } catch (err) {
      alError(mensajeError(err));
      setArchivando(false);
      setConfirmar(false);
    }
  }

  return (
    <li className="flex flex-col rounded-[2rem] bg-tarjeta p-6 shadow-suave">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-[1.5rem] font-extrabold leading-tight">{t.titulo}</h3>
          <p className="mt-0.5 text-tinta-suave">
            {destinoDe(t)}. Entrega el {formatearLimite(t.fechaLimite)}.
          </p>
        </div>
        <span
          className={unir(
            "shrink-0 rounded-full px-3 py-1 text-[0.85rem] font-bold",
            estado === "vencida" ? "bg-papel-hondo" : estado === "hoy" ? "bg-coral" : estado === "pronto" ? "bg-sol" : "bg-menta-claro"
          )}
        >
          {textoUrgencia(t.fechaLimite, reloj)}
        </span>
      </div>

      <ul className="mt-4 flex flex-wrap gap-2">
        {conteoPorHabilidad(t.items).map(([h, n]) => (
          <li
            key={h}
            style={estiloHabilidad(h)}
            className="numeros inline-flex items-center gap-1.5 rounded-full bg-(--h-claro) px-3 py-1 text-[0.88rem] font-bold"
          >
            <Icono nombre={COLOR_HABILIDAD[h].icono} tamano={15} />
            {INFO_HABILIDAD[h].nombre} {n}
          </li>
        ))}
        <li className="numeros rounded-full bg-papel px-3 py-1 text-[0.88rem] font-bold">Meta: {t.meta} de {t.items.length}</li>
      </ul>

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-bold">
            <span className="numeros font-display text-2xl font-extrabold">{cumplieron}</span> de {total} cumplieron la meta
          </p>
          <p className="numeros text-[0.9rem] text-tinta-suave">{empezaron} empezaron</p>
        </div>
        <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-papel" aria-hidden>
          <span className="bg-menta" style={{ width: `${total ? (cumplieron / total) * 100 : 0}%` }} />
          <span className="bg-sol" style={{ width: `${total ? ((empezaron - cumplieron) / total) * 100 : 0}%` }} />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-expanded={abierta}
          aria-controls={`estudiantes-${t.id}`}
          onClick={() => setAbierta((a) => !a)}
          className="inline-flex items-center gap-1.5 font-bold text-cobalto"
        >
          <Icono nombre={abierta ? "flecha-izq" : "flecha-der"} tamano={16} className={abierta ? "rotate-90" : ""} />
          {abierta ? "Ocultar estudiantes" : "Ver avance por estudiante"}
        </button>
        <span className="flex-1" />
        {confirmar ? (
          <span className="inline-flex items-center gap-2">
            <span className="text-[0.95rem] font-bold">¿Archivar esta tarea?</span>
            <Boton tono="error" tamano="sm" onClick={() => void archivar()} disabled={archivando}>
              {archivando ? "Archivando…" : "Sí, archivar"}
            </Boton>
            <Boton tono="papel" tamano="sm" onClick={() => setConfirmar(false)} disabled={archivando}>
              No
            </Boton>
          </span>
        ) : (
          <Boton tono="papel" tamano="sm" icono="basura" onClick={() => setConfirmar(true)}>
            Archivar
          </Boton>
        )}
      </div>

      {abierta && (
        <div id={`estudiantes-${t.id}`} className="mt-4">
          {total === 0 ? (
            <p className="rounded-2xl bg-papel px-4 py-3 text-[0.95rem]">
              Todavía no hay estudiantes inscritos en ese destino. La tarea les aparecerá cuando entren.
            </p>
          ) : (
            <table className="w-full text-left text-[0.95rem]">
              <caption className="sr-only">Avance de cada estudiante en {t.titulo}</caption>
              <thead className="text-[0.85rem] text-tinta-suave">
                <tr>
                  <th scope="col" className="pb-2 font-bold">
                    Estudiante
                  </th>
                  <th scope="col" className="pb-2 font-bold">
                    Aciertos
                  </th>
                  <th scope="col" className="hidden pb-2 font-bold sm:table-cell">
                    Última vez
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-papel-hondo">
                {t.estudiantes.map((e) => {
                  const cumplio = e.correctas >= t.meta;
                  return (
                    <tr key={e.id}>
                      <th scope="row" className="max-w-0 truncate py-2 pr-3 font-semibold">
                        {e.nombre}
                      </th>
                      <td className="py-2 pr-3">
                        <span className="flex items-center gap-2">
                          <span className="h-2 w-16 overflow-hidden rounded-full bg-papel sm:w-24" aria-hidden>
                            <span
                              className={unir("block h-full rounded-full", cumplio ? "bg-menta" : "bg-sol")}
                              style={{ width: `${Math.min(100, (e.correctas / t.meta) * 100)}%` }}
                            />
                          </span>
                          <span className="numeros font-bold">
                            {e.correctas}/{t.meta}
                          </span>
                          {cumplio && <Icono nombre="check" tamano={16} className="text-menta-hondo" />}
                        </span>
                      </td>
                      <td className="numeros hidden py-2 text-tinta-suave sm:table-cell">
                        {e.ultima ? formatearFecha(e.ultima) : "Sin empezar"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </li>
  );
}
