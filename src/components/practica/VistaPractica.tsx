"use client";

import { use, useState } from "react";
import { GraficoAprendizaje, type TipoGrafico } from "../GraficoAprendizaje";
import { motion, useReducedMotion } from "framer-motion";
import { browser } from "react-dom";
import Link from "next/link";
import { EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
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
import { estiloEtapa } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

const ORDEN_TARJETAS: readonly Habilidad[] = ["listening","speaking","reading","writing","gramatica"];
const GUIA: Record<Habilidad,{titulo:string;texto:string;grafico:TipoGrafico}> = {
  listening:{titulo:"Escuchar",texto:"Escucha palabras y conversaciones.",grafico:"escucha"},
  speaking:{titulo:"Hablar",texto:"Practica cómo decir las palabras.",grafico:"saludo"},
  reading:{titulo:"Leer",texto:"Comprende textos cortos en inglés.",grafico:"lectura"},
  writing:{titulo:"Escribir",texto:"Forma frases y mensajes.",grafico:"escritura"},
  gramatica:{titulo:"Gramática",texto:"Aprende a ordenar las palabras.",grafico:"gramatica"},
};

export function VistaPractica() {
  use(browser("La práctica usa la sesión, el audio y el progreso del navegador."));
  const { perfil, cargando } = usePerfil("estudiante");
  const { resumen } = useResumenEstudiante(perfil?.id);
  const { resumen: practica, cargando: cargandoPractica, error } = useResumenPractica(perfil?.id);

  const [verDetalles,setVerDetalles]=useState(false);
  if (cargando || !perfil) return <PantallaCarga texto="Preparando la práctica" />;

  return (
    <main className="mx-auto max-w-[72rem] px-4 pb-10 pt-6 sm:px-8 lg:pt-9">
      <header>
        <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-.045em]">¿Qué quieres practicar?</h1>
        <p className="mt-2 text-base text-tinta-suave">Elige una actividad. Harás diez ejercicios a tu ritmo.</p>
      </header>

      {error && <p role="alert" className="mt-5 rounded-xl bg-error-claro px-4 py-3 font-medium text-error-hondo">No pudimos cargar tu historial. Puedes practicar igual.</p>}

      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ORDEN_TARJETAS.map((h,i)=><TarjetaHabilidad key={h} habilidad={h} indice={i}/>)}
        {practica.pendientes.length>0&&<li className="edu-panel flex flex-col justify-center rounded-3xl bg-[#eef0ff] p-5">
          <h2 className="text-xl font-semibold">Repasar errores</h2>
          <p className="mt-2 text-base text-tinta-suave">Vuelve a intentar los ejercicios que te costaron.</p>
          <EnlaceBoton href="/practica/repaso" tono="cobalto" tamano="lg" className="mt-4">Empezar repaso</EnlaceBoton>
        </li>}
      </ul>
      <button type="button" onClick={()=>setVerDetalles(v=>!v)} aria-expanded={verDetalles} aria-controls="detalle-practica" className="mt-6 flex min-h-12 w-full items-center justify-between rounded-2xl border border-linea bg-white px-5 py-3 text-left text-base font-semibold text-cobalto-hondo transition-colors hover:bg-cobalto-claro">{verDetalles?"Ocultar mi avance":"Ver mi avance y ejercicios pendientes"}<span aria-hidden>{verDetalles?"−":"+"}</span></button>
      {verDetalles&&<div id="detalle-practica" className="mt-4">
        <div className="edu-panel space-y-5 rounded-3xl bg-white p-5 sm:p-7">
          <h2 className="text-xl font-semibold">Mi avance</h2>
          {ORDEN_TARJETAS.map(h=>{
            const stats=practica.habilidades[h];const total=totalDelBanco(h);const dominados=stats?.dominados??0;
            return <div key={h} style={estiloHabilidad(h)}><div className="flex flex-wrap items-center justify-between gap-2 text-sm"><h3 className="font-semibold">{GUIA[h].titulo}</h3><p className="text-tinta-suave">{cargandoPractica?"Cargando…":`${dominados} de ${total} dominados`}</p></div><div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-(--h-claro)"><div className="h-full rounded-full bg-(--h)" style={{width:`${Math.min(100,dominados/Math.max(1,total)*100)}%`}}/></div>{stats&&stats.respondidas>0&&<p className="mt-1 text-xs text-tinta-suave">{stats.respondidas} respondidas · {Math.round(stats.correctas/stats.respondidas*100)}% correctas</p>}</div>;
          })}
        </div>
        <Repaso secciones={resumen.secciones} practica={practica} cargando={cargandoPractica}/>
      </div>}
    </main>
  );
}

function TarjetaHabilidad({habilidad,indice}:{habilidad:Habilidad;indice:number}) {
  const reducir=useReducedMotion();
  const guia=GUIA[habilidad];
  return <motion.li initial={reducir?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:reducir?0:.3,delay:reducir?0:indice*.045}} style={estiloHabilidad(habilidad)}>
    <Link href={`/practica/${habilidad}`} className="edu-panel group flex h-full min-h-[12rem] flex-col rounded-3xl bg-white p-4 transition-all duration-300 hover:border-(--h) hover:shadow-suave sm:p-5">
      <div className="flex min-h-24 items-center gap-3 sm:flex-col sm:items-stretch">
        <div className="w-[38%] max-w-[9rem] shrink-0 sm:mx-auto sm:w-full sm:max-w-[12rem]"><GraficoAprendizaje tipo={guia.grafico}/></div>
        <div className="min-w-0 flex-1 sm:mt-2"><h2 className="text-xl font-semibold sm:text-2xl">{guia.titulo}</h2><p className="mt-1 text-base text-tinta-suave">{guia.texto}</p></div>
      </div>
      <span className="mt-auto pt-4"><span className="flex min-h-12 items-center justify-center rounded-xl bg-(--h-claro) px-4 py-2 text-base font-bold text-tinta transition-colors group-hover:bg-(--h) group-hover:text-(--h-texto)">Practicar {guia.titulo.toLowerCase()}</span></span>
    </Link>
  </motion.li>;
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
    <section aria-labelledby="titulo-repaso" className="edu-panel mt-7 rounded-[1.75rem] bg-white p-5 sm:p-7">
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


