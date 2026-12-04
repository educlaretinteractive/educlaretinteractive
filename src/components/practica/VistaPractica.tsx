"use client";

import { use, useEffect, useMemo, useState, type ReactNode } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { COLOR_HABILIDAD, estiloHabilidad } from "./estiloHabilidad";
import { obtenerSeccion } from "@/lib/contenidoExtendido";
import { estrellasPorAciertos } from "@/lib/leccion";
import { formatearLimite, listarModulos, tareasDeLaSemana } from "@/lib/modulos";
import {
  INFO_HABILIDAD,
  itemPorId,
  totalDelBanco,
  useResumenPractica,
  type Habilidad,
  type ResumenPractica,
} from "@/lib/practicaHabilidades";
import { useResumenEstudiante } from "@/lib/resumen";
import { estiloEtapa, unir } from "@/lib/tema";
import { ETIQUETA_DIFICULTAD, type Modulo } from "@/lib/types";
import { usePerfil } from "@/lib/usePerfil";

/** Las dos primeras ocupan media fila; las otras tres, un tercio. */
const ANCHO_TARJETA: Record<Habilidad, string> = {
  listening: "md:col-span-3",
  speaking: "md:col-span-3",
  reading: "md:col-span-2",
  writing: "md:col-span-2",
  gramatica: "md:col-span-2",
};

const ORDEN_TARJETAS: readonly Habilidad[] = ["listening", "speaking", "reading", "writing", "gramatica"];

export function VistaPractica() {
  use(browser("La práctica usa la sesión, el audio y el progreso del navegador."));
  const { perfil, cargando } = usePerfil("estudiante");
  const { resumen } = useResumenEstudiante(perfil?.id);
  const { resumen: practica, cargando: cargandoPractica, error } = useResumenPractica(perfil?.id);

  if (cargando || !perfil) return <PantallaCarga texto="Preparando la práctica" />;

  return (
    <div className="mx-auto max-w-[88rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
      <header className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-end">
        <h1 className="ancho-80 text-[clamp(2.24rem,3.96vw,3.22rem)] font-semibold leading-[1.02]">Practica a tu ritmo.</h1>
        <p className="text-[1.02rem] text-tinta-suave">
          Elige una habilidad y entrena por rondas de diez. Aquí no hay vidas ni XP: solo práctica, y lo que falles vuelve
          para que lo domines.
        </p>
      </header>

      {error && (
        <p role="alert" className="mt-6 max-w-xl rounded-xl bg-error-claro px-4 py-3 font-medium text-error-hondo">
          No pudimos cargar tu historial de práctica. Puedes practicar igual; revisa la conexión.
        </p>
      )}

      <ul className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-6">
        {ORDEN_TARJETAS.map((h) => (
          <TarjetaHabilidad key={h} habilidad={h} practica={practica} cargando={cargandoPractica} />
        ))}
      </ul>

      <Repaso secciones={resumen.secciones} practica={practica} cargando={cargandoPractica} />

      <div className="mt-16">
        <DelDocente />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Tarjetas de habilidad
// ─────────────────────────────────────────────────────────────

function TarjetaHabilidad({
  habilidad,
  practica,
  cargando,
}: {
  habilidad: Habilidad;
  practica: ResumenPractica;
  cargando: boolean;
}) {
  const info = INFO_HABILIDAD[habilidad];
  const stats = practica.habilidades[habilidad];
  const total = totalDelBanco(habilidad);
  const dominados = stats?.dominados ?? 0;
  const precision = stats && stats.respondidas > 0 ? Math.round((stats.correctas / stats.respondidas) * 100) : null;
  const grande = ANCHO_TARJETA[habilidad] === "md:col-span-3";

  return (
    <li className={unir("min-w-0", ANCHO_TARJETA[habilidad])} style={estiloHabilidad(habilidad)}>
      <Link
        href={`/practica/${habilidad}`}
        className={unir(
          "@container tactil group relative flex h-full flex-col overflow-hidden rounded-3xl bg-(--h) p-6 text-(--h-texto) [--alto:4px] [--hondo:var(--h-hondo)] sm:p-7",
          grande ? "min-h-[17rem]" : "min-h-[15.5rem]"
        )}
      >
        {/* Texto y dibujo en columnas propias: nunca se montan. En tarjetas estrechas el dibujo va arriba. */}
        <span className="relative z-[2] grid grid-cols-1 gap-4 @min-[30rem]:grid-cols-[minmax(0,1fr)_auto] @min-[30rem]:items-start @min-[30rem]:gap-6">
          <ArteHabilidad habilidad={habilidad} />
          <span className="min-w-0 @min-[30rem]:col-start-1 @min-[30rem]:row-start-1">
            <span className={unir("ancho-80 block font-display font-semibold leading-[1.02]", grande ? "text-[clamp(2rem,3.4vw,2.6rem)]" : "text-[clamp(1.6rem,2.4vw,2rem)]")}>
              {info.nombre}
            </span>
            <span className="mt-2 block max-w-sm text-[0.95rem] opacity-85">{info.descripcion}</span>
          </span>
        </span>
        <span className="relative z-[2] mt-auto block pt-2">
          <span className="numeros mt-4 block text-[0.88rem] font-medium opacity-90">
            {cargando
              ? "Cargando tu avance…"
              : stats
                ? `${stats.respondidas} respondidas${precision !== null ? `, ${precision}% de aciertos` : ""}`
                : `${total} ejercicios esperándote`}
          </span>
          <span className="mt-2 flex items-center gap-3">
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-black/15" aria-hidden>
              <span className="block h-full rounded-full bg-white/90" style={{ width: `${Math.min(100, (dominados / total) * 100)}%` }} />
            </span>
            <span className="numeros shrink-0 text-[0.82rem] font-medium opacity-90">
              {dominados}/{total} dominados
            </span>
          </span>
          <span className="mt-5 inline-flex items-center rounded-lg bg-tinta px-3.5 py-2 font-display text-[0.92rem] font-semibold text-white transition-colors group-hover:bg-black">
            Entrenar
          </span>
        </span>
      </Link>
    </li>
  );
}

/** Un dibujo propio por habilidad, en su propia columna (arriba a la derecha) de cada tarjeta. */
function ArteHabilidad({ habilidad }: { habilidad: Habilidad }) {
  const comun = "pointer-events-none block shrink-0 justify-self-end @min-[30rem]:col-start-2 @min-[30rem]:row-start-1";
  let arte: ReactNode;
  switch (habilidad) {
    case "listening":
      arte = (
        <svg viewBox="0 0 160 64" className="h-16 w-40" aria-hidden>
          {[14, 30, 48, 22, 58, 36, 18, 44, 26, 52, 12, 32, 20].map((alto, i) => (
            <rect key={i} x={i * 12 + 2} y={32 - alto / 2} width="7" height={alto} rx="3.5" fill="currentColor" opacity={0.35 + (i % 3) * 0.2} />
          ))}
        </svg>
      );
      break;
    case "speaking":
      arte = (
        <svg viewBox="0 0 130 84" className="h-20 w-32" aria-hidden>
          <path d="M8 8h86a8 8 0 0 1 8 8v30a8 8 0 0 1-8 8H40l-18 16V54H16a8 8 0 0 1-8-8V16a8 8 0 0 1 8-8z" fill="var(--color-tinta)" />
          <text x="55" y="40" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="22" fill="#fff">
            Hi!
          </text>
          <path d="M108 30q8 8 0 16M116 24q14 14 0 28" fill="none" stroke="var(--color-tinta)" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
      break;
    case "reading":
      arte = (
        <svg viewBox="0 0 110 72" className="h-16 w-28" aria-hidden>
          {[0, 1, 2, 3, 4].map((n) => (
            <rect key={n} x="4" y={6 + n * 13} width={n === 4 ? 56 : 100} height="6" rx="3" fill="var(--color-tinta)" opacity="0.8" />
          ))}
          <rect x="30" y="16" width="38" height="12" rx="3" fill="var(--color-tarjeta)" opacity="0.9" />
          <rect x="34" y="19" width="30" height="6" rx="3" fill="var(--color-tinta)" />
        </svg>
      );
      break;
    case "writing":
      arte = (
        <svg viewBox="0 0 120 70" className="h-16 w-28" aria-hidden>
          <path d="M6 48c14-26 24-26 26-8s12 18 22-6 20-20 24 2 14 12 24-10" fill="none" stroke="var(--color-tinta)" strokeWidth="5" strokeLinecap="round" />
          <path d="M6 62h104" stroke="var(--color-tinta)" strokeWidth="3" strokeDasharray="6 6" strokeLinecap="round" opacity="0.6" />
        </svg>
      );
      break;
    case "gramatica":
      arte = (
        <span className="flex flex-col items-end gap-1.5 font-display text-[0.9rem] font-semibold" aria-hidden>
          <span className="rounded-lg bg-tinta px-2.5 py-1 text-white">I am</span>
          <span className="rounded-lg bg-tarjeta px-2.5 py-1 text-tinta">she is</span>
          <span className="rounded-lg bg-tinta/80 px-2.5 py-1 text-white">they are</span>
        </span>
      );
      break;
  }
  return <span className={comun}>{arte}</span>;
}

// ─────────────────────────────────────────────────────────────
// Repaso: ejercicios fallados y secciones con menos estrellas
// ─────────────────────────────────────────────────────────────

type EstadisticaSeccion = { mejor: number; total: number; intentos: number };

function Repaso({
  secciones,
  practica,
  cargando,
}: {
  secciones: Readonly<Record<string, EstadisticaSeccion>>;
  practica: ResumenPractica;
  cargando: boolean;
}) {
  const fallados = practica.pendientes
    .map((p) => ({ pendiente: p, item: itemPorId(p.habilidad, p.item) }))
    .filter((f) => Boolean(f.item))
    .slice(0, 6);
  const totalFallados = practica.pendientes.length;

  const flojas = Object.entries(secciones)
    .map(([id, s]) => ({ seccion: obtenerSeccion(id), ...s, estrellas: estrellasPorAciertos(s.mejor, s.total) }))
    .filter((s): s is typeof s & { seccion: NonNullable<typeof s.seccion> } => Boolean(s.seccion) && s.estrellas < 3)
    .sort((a, b) => a.mejor / Math.max(1, a.total) - b.mejor / Math.max(1, b.total))
    .slice(0, 6);

  return (
    <section aria-labelledby="titulo-repaso" className="mt-20">
      <h2 id="titulo-repaso" className="ancho-85 text-[clamp(1.52rem,2.16vw,2.24rem)] font-semibold">
        Repasa lo que más te costó
      </h2>
      <div className="mt-6 grid grid-cols-1 gap-x-10 gap-y-12 lg:grid-cols-2">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 font-display text-[1.12rem] font-semibold">
              <span aria-hidden className="size-2 rounded-full bg-error" />
              Ejercicios que fallaste
            </h3>
            {totalFallados > 0 && (
              <EnlaceBoton href="/practica/repaso" tono="tinta" tamano="sm" icono="recargar">
                {`Repasar ${totalFallados > 10 ? "10" : totalFallados}`}
              </EnlaceBoton>
            )}
          </div>
          {cargando ? (
            <p className="mt-4 text-tinta-suave" role="status">
              Buscando…
            </p>
          ) : fallados.length === 0 ? (
            <p className="mt-4 text-tinta-suave">
              Nada pendiente. Cuando falles un ejercicio de práctica, aparece aquí con un botón para reintentarlo.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-linea rounded-2xl bg-tarjeta shadow-plana">
              {fallados.map(({ pendiente, item }) => (
                <li
                  key={pendiente.item}
                  style={estiloHabilidad(pendiente.habilidad)}
                  className="flex items-center gap-3 px-4 py-3"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--h) text-(--h-texto)">
                    <Icono nombre={COLOR_HABILIDAD[pendiente.habilidad].icono} tamano={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{item?.enunciado ?? item?.consigna}</span>
                    <span className="block text-[0.85rem] text-tinta-tenue">
                      {INFO_HABILIDAD[pendiente.habilidad].nombre}, fallado {pendiente.fallos}{" "}
                      {pendiente.fallos === 1 ? "vez" : "veces"}
                    </span>
                  </span>
                  <Link
                    href={`/practica/repaso?item=${encodeURIComponent(pendiente.item)}`}
                    className="shrink-0 rounded-lg bg-tarjeta px-3 py-1.5 text-[0.88rem] font-semibold text-tinta ring-1 ring-inset ring-tinta/12 transition-colors hover:bg-papel"
                  >
                    Reintentar
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="flex min-h-9 items-center gap-2 font-display text-[1.12rem] font-semibold">
            <span aria-hidden className="size-2 rounded-full bg-sol" />
            Secciones con menos estrellas
          </h3>
          {flojas.length === 0 ? (
            <p className="mt-4 text-tinta-suave">
              {Object.keys(secciones).length === 0
                ? "Cuando completes secciones en el camino, las que no tengan tres estrellas aparecen aquí."
                : "Todas tus secciones tienen tres estrellas. Impresionante."}{" "}
              <Link href="/dashboard" className="font-medium text-cobalto hover:underline">
                Ir al camino
              </Link>
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-linea rounded-2xl bg-tarjeta shadow-plana">
              {flojas.map(({ seccion, mejor, total, estrellas }) => (
                <li
                  key={seccion.id}
                  style={estiloEtapa(seccion.etapaNumero)}
                  className="flex items-center gap-3 px-4 py-3"
                >
                  <span className="numeros grid size-9 shrink-0 place-items-center rounded-lg bg-(--e) font-display font-semibold text-(--e-texto)">
                    {seccion.etapaNumero}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{seccion.titulo}</span>
                    <span className="flex items-center gap-2 text-[0.85rem] text-tinta-tenue">
                      <span className="flex text-(--e-hondo)" aria-label={`${estrellas} de 3 estrellas`}>
                        {[0, 1, 2].map((n) => (
                          <Icono key={n} nombre="estrella" tamano={15} relleno={n < estrellas} grosor={1.8} />
                        ))}
                      </span>
                      <span className="numeros">
                        {mejor}/{total}
                      </span>
                    </span>
                  </span>
                  <Link
                    href={`/seccion/${seccion.id}`}
                    className="shrink-0 rounded-lg bg-tarjeta px-3 py-1.5 text-[0.88rem] font-semibold text-tinta ring-1 ring-inset ring-tinta/12 transition-colors hover:bg-papel"
                  >
                    Repetir
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[0.85rem] text-tinta-tenue">Repetir una sección no suma XP otra vez, pero puede subir tus estrellas.</p>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────
// Tareas y práctica libre del docente
// ─────────────────────────────────────────────────────────────

function DelDocente() {
  const [modulos, setModulos] = useState<Modulo[] | null | undefined>(undefined);
  const [ahora] = useState(() => new Date());

  useEffect(() => {
    let activo = true;
    void listarModulos().then((lista) => {
      if (activo) setModulos(lista);
    });
    return () => {
      activo = false;
    };
  }, []);

  const tareas = useMemo(
    () => tareasDeLaSemana((modulos ?? []).filter((m) => m.tipo === "tarea_semanal"), ahora),
    [modulos, ahora]
  );
  const libres = (modulos ?? []).filter((m) => m.tipo === "practica_libre");

  return (
    <section aria-labelledby="titulo-docente" className="border-t border-tinta/10 pt-12">
      <h2 id="titulo-docente" className="ancho-85 text-[clamp(1.44rem,1.8vw,1.84rem)] font-semibold">
        De tu docente
      </h2>
      {modulos === undefined ? (
        <p className="mt-4 text-tinta-suave" role="status">
          Buscando tareas…
        </p>
      ) : modulos === null ? (
        <p className="mt-4 font-medium text-error-hondo" role="alert">
          No pudimos cargar las tareas. Revisa la conexión y vuelve a abrir la página.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
          <div>
            <h3 className="rotulo mt-6 text-tinta-tenue">Para esta semana</h3>
            {tareas.length === 0 ? (
              <p className="mt-2 text-tinta-suave">No hay tareas que venzan antes del viernes.</p>
            ) : (
              <ul className="mt-3 divide-y divide-linea overflow-hidden rounded-2xl bg-tarjeta shadow-plana">
                {tareas.map((m) => (
                  <FilaModulo key={m.id} modulo={m} tarea />
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="rotulo mt-6 text-tinta-tenue">Práctica libre</h3>
            {libres.length === 0 ? (
              <p className="mt-2 text-tinta-suave">Tu docente aún no ha publicado ejercicios libres.</p>
            ) : (
              <ul className="mt-3 divide-y divide-linea overflow-hidden rounded-2xl bg-tarjeta shadow-plana">
                {libres.map((m) => (
                  <FilaModulo key={m.id} modulo={m} />
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function FilaModulo({ modulo, tarea = false }: { modulo: Modulo; tarea?: boolean }) {
  return (
    <li>
      <Link
        href={`/modulo/${modulo.id}`}
        className="flex items-center gap-3.5 px-4 py-3 transition-colors hover:bg-papel/70"
      >
        <span
          className={unir(
            "grid size-9 shrink-0 place-items-center rounded-lg",
            tarea ? "bg-uva-claro text-uva-hondo" : "bg-menta-claro text-menta-hondo"
          )}
        >
          <Icono nombre={tarea ? "calendario" : "pluma"} tamano={17} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display font-semibold">{modulo.titulo}</span>
          <span className="block text-[0.85rem] text-tinta-tenue">
            {modulo.tema_gramatical}, {ETIQUETA_DIFICULTAD[modulo.nivel_dificultad].toLowerCase()}
            {tarea && modulo.fecha_limite ? `. Vence ${formatearLimite(modulo.fecha_limite)}` : ""}
          </span>
        </span>
      </Link>
    </li>
  );
}
