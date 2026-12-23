"use client";

import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { Aguila } from "../Aguila";
import { EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { COLOR_HABILIDAD, estiloHabilidad } from "../practica/estiloHabilidad";
import { BarraDeslizante, CaeYFlota, ItemAnimado, Pliega } from "../ranked/Animados";
import { VistaTareasDocente } from "./VistaTareasDocente";
import { esStaff } from "@/lib/acceso";
import { HABILIDADES, INFO_HABILIDAD } from "@/lib/practicaHabilidades";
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
  const [calendario, setCalendario] = useState(false);
  const [semana, setSemana] = useState(0);
  const [dia, setDia] = useState<string | null>(null);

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

  const total = tareas?.length ?? 0;
  const delDia = dia ? (tareas ?? []).filter((t) => new Date(t.fechaLimite).toDateString() === dia) : [];

  return (
    <div className="mx-auto max-w-[64rem] px-4 pb-24 pt-6 sm:px-8 lg:pt-10">
      <header className="flex flex-wrap items-center justify-between gap-3 md:hidden">
        <h1 className="text-2xl font-semibold">Tareas</h1>
        {reloj>0 && <button type="button" aria-expanded={calendario} aria-controls="calendario-tareas"
          onClick={()=>{if(calendario)setDia(null);setCalendario(v=>!v);}}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-tarjeta px-3 text-sm font-semibold text-cobalto-hondo shadow-plana">
          <Icono nombre="calendario" tamano={18}/>{calendario?"Ocultar":"Calendario"}
        </button>}
      </header>
      <Pliega className="relative hidden overflow-hidden rounded-3xl bg-coral md:block p-6 text-tinta shadow-plana sm:p-9">
        <span aria-hidden className="pointer-events-none absolute -right-10 -top-12 size-52 rounded-full bg-white/25" />
        <span aria-hidden className="pointer-events-none absolute -bottom-16 right-24 size-40 rounded-full bg-coral-hondo/25" />
        <div className="relative z-[1] max-w-md">
          <h1 className="ancho-80 text-[clamp(2.4rem,4.8vw,3.4rem)] font-semibold leading-[1.02]">Tareas</h1>
          <p className="mt-2 text-[1.02rem] font-medium">
            {tareas === undefined
              ? "Buscando lo que tu docente dejó."
              : total === 0
                ? "Tu docente aún no ha dejado nada. Es un buen momento para adelantar."
                : pendientes.length === 0
                  ? "Estás al día. Buen trabajo."
                  : `Tienes ${pendientes.length} por entregar.`}
          </p>
          {total > 0 && (
            <ul className="mt-5 flex gap-2.5">
              {[
                ["Por entregar", pendientes.length],
                ["Cumplidas", cumplidas.length],
                ["Vencidas", vencidas.length],
              ].map(([etiqueta, n], i) => (
                <ItemAnimado key={etiqueta} indice={i} tipo="voltea" className="min-w-0 flex-1 list-none rounded-2xl bg-white/70 px-3 py-2.5">
                  <span className="block text-[0.78rem] font-medium">{etiqueta}</span>
                  <span className="numeros block font-display text-[1.7rem] font-semibold leading-none">{n}</span>
                </ItemAnimado>
              ))}
            </ul>
          )}
        </div>
        <CaeYFlota className="absolute -bottom-3 right-2 z-[1] hidden sm:block" amplitud={7}>
          <Aguila tamano={150} animo={total > 0 && pendientes.length === 0 ? "celebra" : "atenta"} decorativa />
        </CaeYFlota>
      </Pliega>

      {reloj > 0 && (
        <div id="calendario-tareas" className={calendario?"block":"hidden md:block"}>
        <SemanaRiel
          tareas={tareas ?? []}
          reloj={reloj}
          semana={semana}
          dia={dia}
          alMoverSemana={(n) => {
            setSemana(n);
            setDia(null);
          }}
          alElegirDia={setDia}
        />
        </div>
      )}

      {tareas === undefined ? (
        <p role="status" className="mt-10 text-tinta-suave">
          Cargando tus tareas…
        </p>
      ) : tareas === null ? (
        <p role="alert" className="mt-10 font-medium text-error-hondo">
          No pudimos cargar tus tareas. Revisa la conexión y recarga la página.
        </p>
      ) : dia ? (
        <div className="mt-8">
          <Grupo
            titulo={`Vencen el ${new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long" }).format(new Date(dia))}`}
            vacio="Ese día no vencía ninguna tarea."
            tareas={delDia}
            reloj={reloj}
          />
          <button type="button" onClick={() => setDia(null)} className="mt-4 font-medium text-cobalto hover:underline">
            Ver todas mis tareas
          </button>
        </div>
      ) : tareas.length === 0 ? (
        <Pliega retraso={0.1} className="mt-10">
          <h2 className="font-display text-[1.25rem] font-semibold">Mientras llegan, calienta</h2>
          <p className="mt-1 max-w-xl text-tinta-suave">
            {sinSalon
              ? "Aún no tienes salón asignado. Cuando tu docente te agregue, sus tareas aparecen aquí."
              : "Cuando tu docente asigne una, aparece aquí con su fecha de entrega."}{" "}
            Cada ronda de práctica te deja listo para entregarlas.
          </p>
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {HABILIDADES.slice(0, 3).map((h, i) => (
              <ItemAnimado key={h} indice={i} className="list-none" style={estiloHabilidad(h)}>
                <Link
                  href={`/practica/${h}`}
                  className="group flex items-center gap-3 rounded-2xl bg-(--h-claro) p-4 transition-transform hover:-translate-y-0.5"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tarjeta">
                    <Icono nombre={COLOR_HABILIDAD[h].icono} tamano={20} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display font-semibold">{INFO_HABILIDAD[h].nombre}</span>
                    <span className="block text-[0.82rem] text-tinta-suave">Una ronda de 10</span>
                  </span>
                </Link>
              </ItemAnimado>
            ))}
          </ul>
          <EnlaceBoton href="/practica" tono="menta" className="mt-5" icono="libro">
            Ir a Practicar
          </EnlaceBoton>
        </Pliega>
      ) : (
        <div className="mt-6 flex flex-col gap-8 md:mt-10 md:gap-10">
          <Grupo titulo="Por entregar" vacio="Estás al día. No tienes tareas pendientes." tareas={pendientes} reloj={reloj} />
          {vencidas.length > 0 && <Grupo titulo="Vencidas" tareas={vencidas} reloj={reloj} />}
          {cumplidas.length > 0 && <Grupo titulo="Cumplidas" tareas={cumplidas} reloj={reloj} />}
        </div>
      )}
    </div>
  );
}

const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const RANGO_SEMANA = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short" });

/** Una semana de lunes a domingo; se puede ir atrás para revisar días pasados y elegir un día. */
function SemanaRiel({
  tareas,
  reloj,
  semana,
  dia,
  alMoverSemana,
  alElegirDia,
}: {
  tareas: TareaEstudiante[];
  reloj: number;
  semana: number;
  dia: string | null;
  alMoverSemana: (n: number) => void;
  alElegirDia: (d: string | null) => void;
}) {
  const hoy = new Date(reloj);
  const lunes = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - ((hoy.getDay() + 6) % 7) + semana * 7);
  const dias = DIAS_SEMANA.map((nombre, i) => {
    const d = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i);
    const vencen = tareas.filter((t) => new Date(t.fechaLimite).toDateString() === d.toDateString()).length;
    return { nombre, d, clave: d.toDateString(), numero: d.getDate(), vencen, esHoy: d.toDateString() === hoy.toDateString() };
  });
  const domingo = dias[6].d;
  return (
    <section aria-label="Tu semana" className="mt-6">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => alMoverSemana(semana - 1)}
            aria-label="Semana anterior"
            className="grid size-9 place-items-center rounded-full bg-tarjeta text-tinta shadow-plana transition-transform hover:-translate-x-0.5"
          >
            <span aria-hidden className="font-display text-lg leading-none">‹</span>
          </button>
          <button
            type="button"
            onClick={() => alMoverSemana(semana + 1)}
            aria-label="Semana siguiente"
            className="grid size-9 place-items-center rounded-full bg-tarjeta text-tinta shadow-plana transition-transform hover:translate-x-0.5"
          >
            <span aria-hidden className="font-display text-lg leading-none">›</span>
          </button>
        </div>
        <p className="numeros text-[0.92rem] font-medium text-tinta-suave" aria-live="polite">
          {semana === 0 ? "Esta semana" : semana === -1 ? "Semana pasada" : semana === 1 ? "Próxima semana" : ""}
          {semana >= -1 && semana <= 1 ? " · " : ""}
          {RANGO_SEMANA.format(lunes)} – {RANGO_SEMANA.format(domingo)}
        </p>
        {semana !== 0 && (
          <button type="button" onClick={() => alMoverSemana(0)} className="text-[0.9rem] font-medium text-cobalto hover:underline">
            Hoy
          </button>
        )}
      </div>
      <ul className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
        {dias.map((d, i) => {
          const elegido = dia === d.clave;
          const pasado = d.d.getTime() < new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime();
          return (
            <ItemAnimado key={d.clave} indice={i} tipo="voltea" className="list-none">
              <button
                type="button"
                aria-pressed={elegido}
                aria-label={`${d.nombre} ${d.numero}: ${d.vencen === 0 ? "sin tareas" : `${d.vencen} ${d.vencen === 1 ? "tarea vence" : "tareas vencen"}`}`}
                onClick={() => alElegirDia(elegido ? null : d.clave)}
                className={unir(
                  "w-full rounded-2xl px-0.5 py-2.5 text-center transition-transform hover:-translate-y-0.5 sm:py-3",
                  elegido ? "bg-cobalto text-white" : d.esHoy ? "bg-tinta text-tarjeta" : "bg-tarjeta shadow-plana",
                  pasado && !elegido && "opacity-80"
                )}
              >
                <span className="rotulo block text-[0.62rem] sm:text-[0.7rem]">{d.nombre}</span>
                <span className="numeros block font-display text-[1.2rem] font-semibold leading-tight sm:text-[1.5rem]">{d.numero}</span>
                <span
                  className={unir(
                    "mx-auto mt-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[0.72rem] font-semibold",
                    d.vencen > 0 ? "bg-coral text-tinta" : elegido || d.esHoy ? "bg-white/15" : "bg-papel text-tinta-tenue"
                  )}
                >
                  {d.vencen > 0 ? d.vencen : "·"}
                </span>
              </button>
            </ItemAnimado>
          );
        })}
      </ul>
    </section>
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
          {tareas.map((t, i) => (
            <Boleto key={t.id} tarea={t} reloj={reloj} indice={i} />
          ))}
        </ul>
      )}
    </section>
  );
}

/** Una tarea como boleto: sello con la fecha a la izquierda, el resto a la derecha. */
function Boleto({ tarea: t, reloj, indice }: { tarea: TareaEstudiante; reloj: number; indice: number }) {
  const aciertos = aciertosTarea(t);
  const cumplida = aciertos >= t.meta;
  const estado = urgencia(t.fechaLimite, reloj);
  const { dia, mes } = selloFecha(t.fechaLimite);
  const empezada = Object.keys(t.respuestas).length > 0;
  const accion = cumplida ? "Repasar" : empezada ? "Seguir" : "Resolver";

  return (
    <ItemAnimado
      indice={indice}
      className="grid list-none grid-cols-1 overflow-hidden rounded-2xl bg-tarjeta shadow-plana sm:grid-cols-[6rem_minmax(0,1fr)]"
    >
      <div
        className={unir(
          "relative hidden sm:flex flex-col items-center justify-center border-r border-dashed border-tinta/10 px-2 py-4 text-center",
          SELLO[cumplida ? "cumplida" : estado]
        )}
      >
        <span className="numeros font-display text-[2rem] font-semibold leading-none tracking-[-0.04em] sm:text-[2.4rem]">{dia}</span>
        <span className="rotulo mt-1">{mes}</span>
        {cumplida && <Icono nombre="check" tamano={20} className="mt-1" titulo="Cumplida" />}
      </div>

      <div className="flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-display text-[1.12rem] font-semibold leading-tight">{t.titulo}</h3>
          <p className="mt-0.5 text-[0.9rem] text-tinta-suave">
            De {t.docente}. {cumplida ? "Meta cumplida." : `${textoUrgencia(t.fechaLimite, reloj)}, ${formatearLimite(t.fechaLimite)}`}
          </p>
          {cumplida&&<p className="text-sm text-tinta-suave sm:hidden">Entrega · {formatearLimite(t.fechaLimite)}</p>}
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
              <BarraDeslizante
                className={unir("block h-full rounded-full", cumplida ? "bg-menta" : "bg-cobalto")}
                ancho={`${Math.min(100, (aciertos / t.meta) * 100)}%`}
                indice={indice}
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
          className="min-h-11 w-full self-start sm:w-auto sm:self-center"
          aria-label={`${accion}: ${t.titulo}`}
        >
          {accion}
        </EnlaceBoton>
      </div>
    </ItemAnimado>
  );
}

