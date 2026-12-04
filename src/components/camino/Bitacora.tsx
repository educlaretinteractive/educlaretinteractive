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
}

/** Columna de bitácora: meta del día, racha, semana, ranking y tareas. */
export function Bitacora({ perfil, racha, resumen, pendientes, alReintentar }: PropsBitacora) {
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
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-1">
      <MetaDelDia resumen={resumen} />

      <div className="grid grid-cols-2 gap-4 sm:col-span-1 lg:-mt-2">
        <div className="rotate-[-1.5deg] rounded-[1.5rem] bg-coral p-4 text-tinta shadow-suave">
          <Icono nombre="fuego" tamano={26} grosor={2.3} />
          <p className="mt-2 font-display text-[2.6rem] font-extrabold leading-none">
            <Cifra valor={racha} />
          </p>
          <p className="mt-1 text-[0.9rem] font-bold">
            {racha === 1 ? "día seguido" : "días seguidos"}
          </p>
          {perfil.congelantes_racha > 0 && (
            <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/45 px-2 py-0.5 text-[0.8rem] font-bold">
              <Icono nombre="nieve" tamano={14} />
              <span className="numeros">{perfil.congelantes_racha}</span> guardado
              {perfil.congelantes_racha === 1 ? "" : "s"}
            </p>
          )}
        </div>
        <div className="mt-3 rotate-[1.2deg] rounded-[1.5rem] bg-tarjeta p-4 shadow-suave">
          <Icono nombre="diamante" tamano={26} grosor={2.1} className="text-turquesa-hondo" />
          <p className="mt-2 font-display text-[2.6rem] font-extrabold leading-none">
            <Cifra valor={perfil.diamanticos} />
          </p>
          <p className="mt-1 text-[0.9rem] font-bold text-tinta-suave">Diamanticos</p>
        </div>
      </div>

      <Semana resumen={resumen} />

      <div className="rounded-[1.5rem] bg-tarjeta p-5 shadow-suave">
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-[0.85rem] font-bold text-tinta-suave">XP total</dt>
            <dd className="font-display text-3xl font-extrabold">
              <Cifra valor={perfil.xp_total} />
            </dd>
          </div>
          <div>
            <dt className="text-[0.85rem] font-bold text-tinta-suave">Nivel</dt>
            <dd className="font-display text-3xl font-extrabold">
              <Cifra valor={perfil.nivel} />
            </dd>
          </div>
        </dl>
        <p className="numeros mt-3 text-[0.9rem] text-tinta-suave">
          Te faltan {100 - (perfil.xp_total % 100)} XP para el nivel {perfil.nivel + 1}.
        </p>
      </div>

      {pendientes > 0 && (
        <div className="rounded-[1.5rem] bg-sol-claro p-5 ring-2 ring-sol">
          <p className="font-display text-lg font-bold">
            <span className="numeros">{pendientes}</span>{" "}
            {pendientes === 1 ? "sección espera conexión" : "secciones esperan conexión"}
          </p>
          <p className="mt-1 text-[0.95rem] text-tinta-suave">
            Las guardamos en este dispositivo. Se suben solas cuando vuelva internet.
          </p>
          <button
            type="button"
            onClick={alReintentar}
            className="mt-3 inline-flex items-center gap-1.5 font-display font-bold underline underline-offset-4"
          >
            <Icono nombre="recargar" tamano={17} />
            Reintentar ahora
          </button>
        </div>
      )}

      {tareas.length > 0 && (
        <div className="rounded-[1.5rem] bg-tarjeta p-5 shadow-suave">
          <h2 className="flex items-center gap-2 text-xl font-extrabold">
            <Icono nombre="calendario" tamano={20} />
            Tareas de esta semana
          </h2>
          <ul className="mt-3 space-y-2">
            {tareas.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/modulo/${t.id}`}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-papel px-3 py-2.5 hover:bg-cobalto-claro"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{t.titulo}</span>
                    <span className="block text-[0.85rem] text-tinta-suave">
                      Vence {t.fecha_limite ? formatearLimite(t.fecha_limite) : "pronto"}
                    </span>
                  </span>
                  <Icono nombre="flecha-der" tamano={18} className="shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <MiniRanking filas={ranking} />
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
    <div className="grano relative overflow-hidden rounded-[1.8rem] bg-sol p-5 text-tinta shadow-alta">
      <div className="relative z-[2] flex items-center gap-4">
        <div className="relative size-28 shrink-0">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
            <circle cx="60" cy="60" r="48" fill="none" stroke="var(--color-sol-hondo)" strokeOpacity="0.35" strokeWidth="14" />
            <motion.circle
              cx="60"
              cy="60"
              r="48"
              fill="none"
              stroke="var(--color-tinta)"
              strokeWidth="14"
              strokeLinecap="round"
              initial={reducir ? false : { pathLength: 0 }}
              animate={{ pathLength: fraccion }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center">
            {cumplida ? (
              <Icono nombre="check" tamano={40} grosor={3} />
            ) : (
              <Icono nombre="diana" tamano={34} grosor={2.2} />
            )}
          </div>
        </div>
        <div className="min-w-0">
          <h2 className="text-[1.35rem] font-extrabold">Meta del día</h2>
          <p className="numeros mt-1 font-display text-[2.1rem] font-extrabold leading-none">
            {hoy}
            <span className="text-lg opacity-60"> / {meta} XP</span>
          </p>
          <p className="mt-2 text-[0.95rem] font-bold">
            {cumplida ? "Cumplida. Lo de hoy ya cuenta para tu racha." : `Te faltan ${meta - hoy} XP.`}
          </p>
          <Link href="/perfil#meta" className="mt-1 inline-block text-[0.9rem] font-bold underline underline-offset-4">
            Cambiar meta
          </Link>
        </div>
      </div>
    </div>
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
    <div className="rounded-[1.5rem] bg-tarjeta p-5 shadow-suave sm:col-span-2 lg:col-span-1">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-extrabold">Tu semana</h2>
        <p className="numeros text-[0.9rem] font-bold text-tinta-suave">
          {total} XP en {activos} {activos === 1 ? "día" : "días"}
        </p>
      </div>
      {dias.length === 0 ? (
        <p className="mt-3 text-tinta-suave">Completa una sección y aquí verás tus días activos.</p>
      ) : (
        <div className="relative mt-4">
          <div
            aria-hidden
            className="absolute inset-x-0 border-t-2 border-dashed border-tinta/20"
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
                        "w-full rounded-lg",
                        dia.xp >= meta ? "bg-menta" : dia.xp > 0 ? "bg-cobalto" : "bg-papel-hondo",
                        esHoy && "ring-2 ring-tinta ring-offset-2"
                      )}
                      initial={reducir ? false : { height: 0 }}
                      animate={{ height: `${alto}rem` }}
                      transition={{ delay: reducir ? 0 : i * 0.05, type: "spring", stiffness: 200, damping: 22 }}
                      title={`${dia.xp} XP`}
                    />
                  </div>
                  <span className={unir("text-[0.8rem] font-bold", esHoy ? "text-tinta" : "text-tinta-tenue")}>
                    {inicialDia(dia.dia)}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}

function MiniRanking({ filas }: { filas: FilaRanking[] | null }) {
  const yo = filas?.find((f) => f.esYo);
  const podio = filas?.slice(0, 3) ?? [];
  return (
    <div className="rounded-[1.5rem] bg-uva p-5 text-white shadow-suave">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold">Tu salón esta semana</h2>
        <Icono nombre="ranking" tamano={22} />
      </div>
      {filas === null ? (
        <p className="mt-3 text-white/80">Cargando posiciones…</p>
      ) : filas.length === 0 ? (
        <p className="mt-3 text-white/85">Aún no hay XP esta semana en tu salón. El primero en sumar arranca arriba.</p>
      ) : (
        <ol className="mt-3 space-y-1.5">
          {podio.map((f) => (
            <li
              key={`${f.puesto}-${f.nombre}`}
              className={unir(
                "flex items-center gap-3 rounded-xl px-2.5 py-1.5",
                f.esYo ? "bg-white text-tinta" : "bg-white/10"
              )}
            >
              <span className="numeros w-6 font-display text-lg font-extrabold">{f.puesto}</span>
              <Aguila personaje={f.avatar} tamano={30} decorativa />
              <span className="min-w-0 flex-1 truncate font-bold">{f.esYo ? "Tú" : f.nombre}</span>
              <span className="numeros font-bold">{f.xp}</span>
            </li>
          ))}
          {yo && yo.puesto > 3 && (
            <li className="flex items-center gap-3 rounded-xl bg-white px-2.5 py-1.5 text-tinta">
              <span className="numeros w-6 font-display text-lg font-extrabold">{yo.puesto}</span>
              <Aguila personaje={yo.avatar} tamano={30} decorativa />
              <span className="flex-1 font-bold">Tú</span>
              <span className="numeros font-bold">{yo.xp}</span>
            </li>
          )}
        </ol>
      )}
      <Link href="/ranked" className="mt-4 inline-flex items-center gap-1.5 font-display font-bold underline underline-offset-4">
        Ver ranking completo
      </Link>
    </div>
  );
}
