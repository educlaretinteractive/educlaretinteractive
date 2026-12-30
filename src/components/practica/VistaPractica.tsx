"use client";

import { use, useEffect, useState, type ReactNode } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { EmblemaLeccion } from "../camino/EmblemaLeccion";
import { COLOR_HABILIDAD, estiloHabilidad } from "./estiloHabilidad";
import { obtenerSeccion } from "@/lib/contenidoExtendido";
import { estrellasPorAciertos } from "@/lib/leccion";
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
import { usePerfil } from "@/lib/usePerfil";
import { useColaPractica, sincronizarPractica } from "@/lib/colaPractica";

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
  const { resumen, cargando: cargandoSecciones, error: errorSecciones } = useResumenEstudiante(perfil?.id);
  const { resumen: practica, cargando: cargandoPractica, error, recargar } = useResumenPractica(perfil?.id);

  const cola = useColaPractica(perfil?.id);
  useEffect(()=>{if(cola.pendientes===0)recargar();},[cola.pendientes,recargar]);

  if (cargando || !perfil) return <PantallaCarga texto="Preparando la práctica" />;

  const recomendada = ORDEN_TARJETAS.filter(h => (practica.habilidades[h]?.respondidas ?? 0) >= 3)
    .sort((a,b) => { const x = practica.habilidades[a]!, y = practica.habilidades[b]!; return x.correctas/x.respondidas - y.correctas/y.respondidas; })[0];
  return (
    <div className="mx-auto max-w-[88rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
      <header className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-end">
        <h1 className="ancho-80 text-[clamp(2.24rem,3.96vw,3.22rem)] font-semibold leading-[1.02]">Practica a tu ritmo.</h1>
        <p className="text-[1.02rem] text-tinta-suave">
          Elige una habilidad y entrena por rondas de diez. Aquí no hay vidas ni XP: solo práctica, y lo que falles vuelve
          para que lo domines.
        </p>
      </header>

      {cola.pendientes>0 && <p role="status" className="mt-4 rounded-xl bg-sol-claro px-4 py-3 text-sm">{cola.pendientes} respuestas por sincronizar. {cola.sinPersistir>0?"Mantén abierta la página.":"Guardadas en este dispositivo."} <button className="underline" onClick={()=>void sincronizarPractica(perfil.id)}>Reintentar</button></p>}
      {error && (
        <p role="alert" className="mt-6 max-w-xl rounded-xl bg-error-claro px-4 py-3 font-medium text-error-hondo">
          No pudimos cargar tu historial de práctica. Puedes practicar igual; revisa la conexión.
        </p>
      )}

      {!error && !cargandoPractica && recomendada && <section className="mt-6 rounded-2xl bg-tarjeta p-5 shadow-plana">
        <h2 className="font-display text-xl font-semibold">Práctica recomendada: {INFO_HABILIDAD[recomendada].nombre}</h2>
        <p className="mt-1 text-tinta-suave">Es la habilidad con menor precisión de las que has practicado. El repaso incluye errores anteriores.</p>
        <EnlaceBoton href={`/practica/${recomendada}`} tono="tinta" tamano="sm" className="mt-3">Practicar ahora</EnlaceBoton>
      </section>}
      <ul className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-6">
        {ORDEN_TARJETAS.map((h) => (
          <TarjetaHabilidad key={h} habilidad={h} practica={practica} cargando={cargandoPractica} />
        ))}
      </ul>

      <Repaso secciones={resumen.secciones} practica={practica} cargando={cargandoPractica} cargandoSecciones={cargandoSecciones} errorSecciones={errorSecciones} />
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
        <span aria-hidden className="block w-32 rounded-xl bg-white p-3 text-[0.85rem] font-semibold leading-snug text-tinta shadow-plana">
          <span className="rounded bg-sol-claro px-1">Hi there</span>,<br/>welcome to class!
        </span>
      );
      break;
    case "writing":
      arte = (
        <span aria-hidden className="block w-32 rounded-xl bg-white p-3 text-tinta shadow-plana">
          <span className="block text-[0.68rem] font-semibold text-tinta-tenue">Tu respuesta</span>
          <span className="mt-1 block rounded-lg bg-papel px-2 py-1.5 text-[0.92rem] font-semibold">Good night<span className="text-cobalto">|</span></span>
        </span>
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
  cargandoSecciones,
  errorSecciones,
}: {
  secciones: Readonly<Record<string, EstadisticaSeccion>>;
  practica: ResumenPractica;
  cargando: boolean;
  cargandoSecciones: boolean;
  errorSecciones?: boolean;
}) {
  const fallados = practica.pendientes
    .map((p) => ({ pendiente: p, item: itemPorId(p.habilidad, p.item) }))
    .filter((f) => Boolean(f.item))
    .slice(0, 6);
  const totalFallados = practica.pendientes.length;

  return (
    <section aria-labelledby="titulo-repaso" className="mt-20">
      <h2 id="titulo-repaso" className="ancho-85 text-[clamp(1.52rem,2.16vw,2.24rem)] font-semibold">
        Repasa lo que más te costó
      </h2>
      <div className={unir("mt-6 grid grid-cols-1 gap-x-10 gap-y-6", totalFallados > 0 && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]")}>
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

        <RepasoEstrellas secciones={secciones} cargando={cargandoSecciones} error={errorSecciones} />
      </div>
    </section>
  );
}

/** Usa las mismas medallas del Camino y el mejor resultado real de cada sección. */
function RepasoEstrellas({
  secciones,
  cargando,
  error,
}: {
  secciones: Readonly<Record<string, EstadisticaSeccion>>;
  cargando: boolean;
  error?: boolean;
}) {
  const [limite, setLimite] = useState(6);
  const conocidas = Object.entries(secciones)
    .map(([id, s]) => ({ seccion: obtenerSeccion(id), ...s, estrellas: estrellasPorAciertos(s.mejor, s.total) }))
    .filter((s): s is typeof s & { seccion: NonNullable<typeof s.seccion> } => Boolean(s.seccion) && s.total > 0);
  const porMejorar = conocidas
    .filter(s => s.estrellas < 3)
    .sort((a, b) => a.mejor / a.total - b.mejor / b.total || a.seccion.numero - b.seccion.numero);
  const restantes = Math.max(0, porMejorar.length - limite);

  return (
    <section aria-labelledby="titulo-estrellas-repaso" className="@container min-w-0 overflow-hidden rounded-3xl border border-linea bg-tarjeta shadow-plana">
      <header className="flex items-start gap-3 border-b border-linea bg-sol-claro/45 p-4 sm:p-5">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sol-claro text-sol-hondo">
          <Icono nombre="estrella" tamano={27} relleno />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id="titulo-estrellas-repaso" className="font-display text-lg font-semibold leading-tight">Secciones con menos estrellas</h3>
          <p className="mt-1 text-sm text-tinta-suave">
            {!cargando && !error && porMejorar.length > 0
              ? `${porMejorar.length} ${porMejorar.length === 1 ? "sección por mejorar" : "secciones por mejorar"}`
              : "Mejora tu mejor resultado."}
          </p>
        </div>
      </header>

      <div className="p-3 sm:p-4">
        {cargando ? (
          <p role="status" className="p-3 text-sm text-tinta-suave">Cargando tus estrellas…</p>
        ) : error ? (
          <p role="alert" className="p-3 text-sm text-tinta-suave">No pudimos cargar tus secciones. Revisa tu conexión y vuelve a entrar.</p>
        ) : porMejorar.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-3 py-6 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-sol-claro text-sol-hondo">
              <Icono nombre={conocidas.length > 0 ? "trofeo" : "libro"} tamano={30} />
            </span>
            <div>
              <p className="font-display text-lg font-semibold">{conocidas.length > 0 ? "¡Todas con tres estrellas!" : "Tu repaso empieza en Camino"}</p>
              <p className="mt-1 text-sm text-tinta-suave">{conocidas.length > 0 ? "Puedes seguir practicando a tu ritmo." : "Cuando completes una sección, podrás volver a intentar las que quieras mejorar."}</p>
            </div>
            <EnlaceBoton href="/dashboard" tono="papel" iconoFinal="flecha-der">Ir al camino</EnlaceBoton>
          </div>
        ) : (
          <>
            <ul className={unir("grid gap-3", porMejorar.length > 1 && "@min-[42rem]:grid-cols-2")}>
              {porMejorar.slice(0, limite).map(({ seccion, mejor, total, estrellas }) => {
                const aciertos = Math.max(0, Math.min(total, mejor));
                // La meta utiliza exactamente las mismas reglas que la recompensa de la lección.
                let meta = Math.ceil(aciertos);
                while (meta < total && estrellasPorAciertos(meta, total) <= estrellas) meta++;
                return (
                  <li key={seccion.id} style={estiloEtapa(seccion.etapaNumero)} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-linea bg-tarjeta p-3 sm:p-4">
                    <div className="flex items-start gap-3">
                      <EmblemaLeccion seccion={seccion} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-tinta-tenue">Etapa {seccion.etapaNumero} · Sección {seccion.numero}</p>
                        <h4 className="mt-0.5 break-words font-display text-base font-semibold leading-snug">{seccion.titulo}</h4>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <span role="img" aria-label={`${estrellas} de 3 estrellas`} className="flex items-center gap-1">
                            {[0, 1, 2].map(n => <Icono key={n} nombre="estrella" tamano={21} relleno={n < estrellas} className={n < estrellas ? "text-sol-hondo" : "text-tinta-tenue/55"} />)}
                          </span>
                          <span className="numeros text-xs font-medium text-tinta-suave">Mejor: <strong className="text-tinta">{mejor}/{total}</strong></span>
                        </div>
                        <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-papel-hondo" role="progressbar" aria-label="Mejor resultado" aria-valuemin={0} aria-valuemax={total} aria-valuenow={aciertos}>
                          <span className="block h-full rounded-full bg-(--e)" style={{width: `${aciertos / total * 100}%`}} />
                          <span aria-hidden className="absolute inset-y-0 w-0.5 bg-tinta/50" style={{left: `calc(${meta / total * 100}% - 1px)`}} />
                        </div>
                      </div>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-linea pt-3">
                      <p className="min-w-0 flex-1 text-xs leading-snug text-tinta-suave">Próxima estrella: <strong className="whitespace-nowrap text-tinta">{meta}/{total} aciertos</strong></p>
                      <EnlaceBoton href={`/seccion/${seccion.id}`} tono="tinta" icono="recargar" aria-label={`Repetir ${seccion.titulo}`} className="shrink-0">Repetir</EnlaceBoton>
                    </div>
                  </li>
                );
              })}
            </ul>
            {restantes > 0 && (
              <button type="button" onClick={() => setLimite(n => n + 6)} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-linea text-sm font-semibold text-cobalto-hondo hover:bg-papel">
                Ver {Math.min(6, restantes)} más ({restantes} pendientes)
                <Icono nombre="flecha-der" tamano={16} />
              </button>
            )}
            {limite > 6 && restantes === 0 && porMejorar.length > 6 && (
              <button type="button" onClick={() => setLimite(6)} className="mt-3 min-h-11 w-full rounded-xl border border-linea text-sm font-semibold text-cobalto-hondo hover:bg-papel">Mostrar menos</button>
            )}
            <p className="mt-3 px-1 text-xs leading-relaxed text-tinta-tenue">Repetir no suma XP otra vez. Si mejoras tu resultado, puedes ganar más estrellas.</p>
          </>
        )}
      </div>
    </section>
  );
}
