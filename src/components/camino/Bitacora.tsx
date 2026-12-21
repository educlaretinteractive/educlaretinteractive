"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Cifra } from "../Cifra";
import { Icono } from "../Icono";
import { formatearLimite, listarModulos, tareasDeLaSemana } from "@/lib/modulos";
import { obtenerRanking, type FilaRanking, type ResumenEstudiante } from "@/lib/resumen";
import { inicialDia, unir } from "@/lib/tema";
import type { Modulo, Perfil } from "@/lib/types";

interface PropsBitacora {
  perfil: Perfil;
  /** Racha vigente hoy (ver rachaVigente), no el valor guardado sin más. */
  racha: number;
  resumen: ResumenEstudiante;
  pendientes: number;
  alReintentar: () => void;
  compacto?: boolean;
}

/** Columna de bitácora: meta del día, racha, semana, ranking y tareas. */
export function Bitacora({ perfil, racha, resumen, pendientes, alReintentar, compacto = false }: PropsBitacora) {
  const [ranking, setRanking] = useState<FilaRanking[] | null>(null);
  const [tareas, setTareas] = useState<Modulo[]>([]);

  useEffect(() => {
    let vivo = true;
    void obtenerRanking("salon", "semana").then((filas) => {
      if (vivo) setRanking(filas ?? []);
    });
    void listarModulos("tarea_semanal").then((lista) => {
      if (vivo && lista) setTareas(tareasDeLaSemana(lista, new Date()));
    });
    return () => {
      vivo = false;
    };
  }, [perfil.id]);

  return (
    <div className="flex flex-col gap-4">
      {pendientes > 0 && (
        <div className="rounded-2xl bg-sol-claro p-4 ring-1 ring-inset ring-sol/60">
          <p className="font-display font-semibold">
            <span className="numeros">{pendientes}</span>{" "}
            {pendientes === 1 ? "sección espera conexión" : "secciones esperan conexión"}
          </p>
          <p className="mt-1 text-[0.9rem] text-tinta-suave">
            Las guardamos en este dispositivo. Se suben solas cuando vuelva internet.
          </p>
          <button
            type="button"
            onClick={alReintentar}
            className="mt-2 inline-flex items-center gap-1.5 text-[0.9rem] font-semibold underline underline-offset-4"
          >
            <Icono nombre="recargar" tamano={16} />
            Reintentar ahora
          </button>
        </div>
      )}

      <div className="edu-panel divide-y divide-linea rounded-3xl bg-tarjeta">
        {compacto ? <section className="p-5"><div className="flex items-center justify-between gap-3"><h2 className="text-base font-semibold">Actividad semanal</h2><Link href="/perfil#meta" className="text-xs font-semibold text-cobalto-hondo hover:underline">Cambiar meta</Link></div>{perfil.congelantes_racha > 0 && <p className="mt-2 flex items-center gap-1.5 text-xs text-tinta-suave"><Icono nombre="nieve" tamano={15} className="text-turquesa-hondo"/>{perfil.congelantes_racha} protección de racha</p>}</section> : <MetaDelDia resumen={resumen} />}

        {!compacto && <dl className="grid grid-cols-2">
          <div className="border-r border-linea p-5">
            <dt className="flex items-center gap-1.5 text-[0.85rem] font-medium text-tinta-suave">
              <Icono nombre="fuego" tamano={16} className="text-coral-hondo" />
              Racha
            </dt>
            <dd className="mt-1.5 font-display text-[1.9rem] font-semibold leading-none tracking-[-0.03em]">
              <Cifra valor={racha} />
              <span className="ml-1 text-[0.95rem] font-medium tracking-normal text-tinta-tenue">
                {racha === 1 ? "día" : "días"}
              </span>
            </dd>
            {perfil.congelantes_racha > 0 && (
              <p className="mt-2 inline-flex items-center gap-1 text-[0.8rem] font-medium text-tinta-suave">
                <Icono nombre="nieve" tamano={13} className="text-turquesa-hondo" />
                <span className="numeros">{perfil.congelantes_racha}</span> guardado
                {perfil.congelantes_racha === 1 ? "" : "s"}
              </p>
            )}
          </div>
          <div className="p-5">
            <dt className="flex items-center gap-1.5 text-[0.85rem] font-medium text-tinta-suave">
              <Icono nombre="diamante" tamano={16} className="text-turquesa-hondo" />
              Diamanticos
            </dt>
            <dd className="mt-1.5 font-display text-[1.9rem] font-semibold leading-none tracking-[-0.03em]">
              <Cifra valor={perfil.diamanticos} />
            </dd>
          </div>
          <div className="border-r border-t border-linea p-5">
            <dt className="text-[0.85rem] font-medium text-tinta-suave">XP total</dt>
            <dd className="mt-1.5 font-display text-[1.9rem] font-semibold leading-none tracking-[-0.03em]">
              <Cifra valor={perfil.xp_total} />
            </dd>
          </div>
          <div className="border-t border-linea p-5">
            <dt className="text-[0.85rem] font-medium text-tinta-suave">Nivel</dt>
            <dd className="mt-1.5 font-display text-[1.9rem] font-semibold leading-none tracking-[-0.03em]">
              <Cifra valor={perfil.nivel} />
            </dd>
            <p className="numeros mt-2 text-[0.8rem] text-tinta-tenue">
              {100 - (perfil.xp_total % 100)} XP para el {perfil.nivel + 1}
            </p>
          </div>
        </dl>}

        <Semana resumen={resumen} />

        {tareas.length > 0 && (
          <section className="p-5">
            <h2 className="flex items-center gap-2 text-[1.02rem] font-semibold">
              <Icono nombre="calendario" tamano={17} className="text-coral-hondo" />
              Tareas de esta semana
            </h2>
            <ul className="-mx-2 mt-2">
              {tareas.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/modulo/${t.id}`}
                    className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-papel"
                  >
                    <span className="min-w-0 truncate font-medium">{t.titulo}</span>
                    <span className="shrink-0 text-[0.82rem] text-tinta-tenue">
                      {t.fecha_limite ? formatearLimite(t.fecha_limite) : "Pronto"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <MiniRanking filas={ranking} />
      </div>
    </div>
  );
}

function MetaDelDia({ resumen }: { resumen: ResumenEstudiante }) {
  const reducir = useReducedMotion();
  const meta = Math.max(1, resumen.metaDiariaXp);
  const hoy = resumen.xpHoy;
  const fraccion = Math.min(1, hoy / meta);
  const cumplida = hoy >= meta;

  return (
    <section className="p-5">
      <div className="flex items-center gap-4">
        <div className="relative size-20 shrink-0">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
            <circle cx="60" cy="60" r="48" fill="none" stroke="var(--color-sol-claro)" strokeWidth="12" />
            <motion.circle
              cx="60"
              cy="60"
              r="48"
              fill="none"
              stroke="var(--color-sol)"
              strokeWidth="12"
              strokeLinecap="round"
              initial={reducir ? false : { pathLength: 0 }}
              animate={{ pathLength: fraccion }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center">
            {cumplida ? (
              <Icono nombre="check" tamano={28} grosor={2.6} className="text-sol-hondo" />
            ) : (
              <Icono nombre="diana" tamano={24} grosor={2} className="text-sol-hondo" />
            )}
          </div>
        </div>
        <div className="min-w-0">
          <h2 className="text-[0.85rem] font-medium text-tinta-suave">Meta del día</h2>
          <p className="numeros mt-1 font-display text-[1.9rem] font-semibold leading-none tracking-[-0.03em]">
            {hoy}
            <span className="text-[0.95rem] font-medium tracking-normal text-tinta-tenue"> / {meta} XP</span>
          </p>
          <p className="mt-1.5 text-[0.88rem] text-tinta-suave">
            {cumplida ? "Cumplida. Lo de hoy ya cuenta para tu racha." : `Te faltan ${meta - hoy} XP.`}
          </p>
          <Link href="/perfil#meta" className="mt-1 inline-block text-[0.85rem] font-medium text-cobalto hover:underline">
            Cambiar meta
          </Link>
        </div>
      </div>
    </section>
  );
}

function Semana({ resumen }: { resumen: ResumenEstudiante }) {
  const reducir = useReducedMotion();
  const dias = resumen.semana.length ? resumen.semana : [];
  const meta = Math.max(1, resumen.metaDiariaXp);
  const maximo = Math.max(meta * 1.15, ...dias.map((d) => d.xp));
  const total = dias.reduce((s, d) => s + d.xp, 0);
  const activos = dias.filter((d) => d.xp > 0).length;

  return (
    <section className="p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[1.02rem] font-semibold">Tu semana</h2>
        <p className="numeros text-[0.82rem] text-tinta-tenue">
          {total} XP en {activos} {activos === 1 ? "día" : "días"}
        </p>
      </div>
      {dias.length === 0 ? (
        <p className="mt-3 text-[0.9rem] text-tinta-suave">Completa una sección y aquí verás tus días activos.</p>
      ) : (
        <div className="relative mt-4">
          <div
            aria-hidden
            className="absolute inset-x-0 border-t border-dashed border-tinta/25"
            style={{ bottom: `calc(1.75rem + ${(meta / maximo) * 6}rem)` }}
          />
          <ol className="flex items-end gap-2">
            {dias.map((dia, i) => {
              const esHoy = i === dias.length - 1;
              const alto = Math.max(0.35, (dia.xp / maximo) * 6);
              return (
                <li key={dia.dia} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="flex h-24 w-full items-end">
                    <motion.div
                      className={unir(
                        "w-full rounded-md",
                        dia.xp >= meta ? "bg-menta" : dia.xp > 0 ? "bg-cobalto" : "bg-papel-hondo",
                        esHoy && "ring-2 ring-tinta/80 ring-offset-2"
                      )}
                      initial={reducir ? false : { height: 0 }}
                      animate={{ height: `${alto}rem` }}
                      transition={{ delay: reducir ? 0 : i * 0.05, type: "spring", stiffness: 200, damping: 22 }}
                      title={`${dia.xp} XP`}
                    />
                  </div>
                  <span className={unir("text-[0.78rem] font-medium", esHoy ? "text-tinta" : "text-tinta-tenue")}>
                    {inicialDia(dia.dia)}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}

function MiniRanking({ filas }: { filas: FilaRanking[] | null }) {
  const yo = filas?.find((f) => f.esYo);
  const podio = filas?.slice(0, 3) ?? [];
  return (
    <section className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[1.02rem] font-semibold">
          <Icono nombre="ranking" tamano={17} className="text-uva" />
          Tu salón esta semana
        </h2>
      </div>
      {filas === null ? (
        <p className="mt-3 text-[0.9rem] text-tinta-tenue">Cargando posiciones…</p>
      ) : filas.length === 0 ? (
        <p className="mt-3 text-[0.9rem] text-tinta-suave">Aún no hay XP esta semana en tu salón. El primero en sumar arranca arriba.</p>
      ) : (
        <ol className="-mx-2 mt-2 space-y-0.5">
          {podio.map((f) => (
            <li
              key={`${f.puesto}-${f.nombre}`}
              className={unir(
                "flex items-center gap-3 rounded-lg px-2 py-1.5",
                f.esYo && "bg-uva-claro"
              )}
            >
              <span className="numeros w-5 text-center font-display font-semibold text-tinta-tenue">{f.puesto}</span>
              <Aguila personaje={f.avatar} tamano={28} decorativa />
              <span className="min-w-0 flex-1 truncate font-medium">{f.esYo ? "Tú" : f.nombre}</span>
              <span className="numeros text-[0.9rem] font-semibold text-tinta-suave">{f.xp}</span>
            </li>
          ))}
          {yo && yo.puesto > 3 && (
            <li className="mt-1 flex items-center gap-3 rounded-lg border-t border-linea bg-uva-claro px-2 py-1.5">
              <span className="numeros w-5 text-center font-display font-semibold text-tinta-tenue">{yo.puesto}</span>
              <Aguila personaje={yo.avatar} tamano={28} decorativa />
              <span className="flex-1 font-medium">Tú</span>
              <span className="numeros text-[0.9rem] font-semibold text-tinta-suave">{yo.xp}</span>
            </li>
          )}
        </ol>
      )}
      <Link href="/ranked" className="mt-3 inline-flex text-[0.88rem] font-medium text-cobalto hover:underline">
        Ver ranking completo
      </Link>
    </section>
  );
}

