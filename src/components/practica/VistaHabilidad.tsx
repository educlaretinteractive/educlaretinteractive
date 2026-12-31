"use client";

import { use, useEffect, useMemo, useState } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Aguila } from "../Aguila";
import { Boton, EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { MotorPractica, type ResultadoPractica } from "./MotorPractica";
import { COLOR_HABILIDAD, estiloHabilidad } from "./estiloHabilidad";
import { useAjustesClaret } from "@/lib/configuracion";
import { nuevaSemilla } from "@/lib/leccion";
import {
  INFO_HABILIDAD,
  NIVELES,
  PREGUNTAS_POR_RONDA,
  armarRepaso,
  armarRonda,
  esHabilidad,
  itemsDelNivel,
  nivelDeEtapa,
  totalDelBanco,
  useResumenPractica,
  type Habilidad,
  type ItemPractica,
} from "@/lib/practicaHabilidades";
import { useResumenEstudiante } from "@/lib/resumen";
import { unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";
import { encolarRespuestaPractica, sincronizarPractica, useColaPractica } from "@/lib/colaPractica";

type Fase = "inicio" | "jugando" | "final";

export function VistaHabilidad() {
  use(browser("La práctica usa la sesión, el audio y el progreso del navegador."));
  const { habilidad: parametro } = useParams<{ habilidad: string }>();
  const itemPedido = useSearchParams().get("item");
  const { perfil, cargando } = usePerfil("estudiante");
  const { resumen: progreso } = useResumenEstudiante(perfil?.id);
  const { resumen, cargando: cargandoResumen, recargar } = useResumenPractica(perfil?.id);
  const [ajustes] = useAjustesClaret();

  const repaso = parametro === "repaso";
  const habilidad: Habilidad | null = esHabilidad(parametro) ? parametro : null;

  const [fase, setFase] = useState<Fase>(() => (repaso && itemPedido ? "jugando" : "inicio"));
  const [nivelElegido, setNivelElegido] = useState<number | null>(null);
  const [ronda, setRonda] = useState<ItemPractica[]>([]);
  const [resultados, setResultados] = useState<ResultadoPractica[]>([]);
  const cola = useColaPractica(perfil?.id);
  useEffect(()=>{ if (fase !== "jugando" && cola.pendientes===0) recargar(); },[fase,cola.pendientes,recargar]);

  const itemsRepaso = useMemo(() => armarRepaso(resumen.pendientes, itemPedido), [resumen.pendientes, itemPedido]);

  if (cargando || !perfil || (repaso && cargandoResumen)) {
    return <PantallaCarga texto={repaso ? "Buscando lo que fallaste" : "Preparando la práctica"} />;
  }

  if (!repaso && !habilidad) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20">
        <h1 className="ancho-85 text-[2.4rem] font-semibold">Esa práctica no existe.</h1>
        <EnlaceBoton href="/practica" tono="tinta" className="mt-6" icono="flecha-izq">
          Volver a Práctica
        </EnlaceBoton>
      </div>
    );
  }

  const etapaMayor = Object.keys(progreso.secciones).reduce((max, id) => {
    const etapa = Number(/^e([1-8])-/.exec(id)?.[1] ?? 1);
    return Math.max(max, etapa);
  }, 1);
  const nivelSugerido = nivelDeEtapa(etapaMayor);
  const nivel = nivelElegido ?? nivelSugerido;
  const pendientesIds = resumen.pendientes.filter((p) => p.habilidad === habilidad).map((p) => p.item);
  const necesitaAudio = habilidad === "listening" || habilidad === "speaking";
  const items = repaso ? itemsRepaso : ronda;

  function registrar(item: ItemPractica, correcta: boolean, respuesta?:string) {
    if (perfil) encolarRespuestaPractica(perfil.id,item,correcta,respuesta);
  }

  function empezar(nivelRonda = nivel) {
    setResultados([]);
    if (habilidad) {
      setNivelElegido(nivelRonda);
      setRonda(armarRonda(habilidad, nivelRonda, nuevaSemilla(), pendientesIds));
    }
    setFase("jugando");
  }

  function terminar(r: ResultadoPractica[]) {
    setResultados(r);
    setFase("final");
    recargar();
  }

  const estilo = habilidad ? estiloHabilidad(habilidad) : estiloHabilidad("writing");

  if (fase === "jugando" && items.length > 0) {
    return (
      <div className="px-4 pb-24 pt-8 sm:px-8 lg:pt-12" style={estilo}>
        <MotorPractica
          key={items.map((i) => i.id).join("|")}
          items={items}
          alResponder={registrar}
          alTerminar={terminar}
          alSalir={() => {
            setFase("inicio");
            recargar();
          }}
        />
      </div>
    );
  }

  if (fase === "final") {
    const aciertos = resultados.filter((r) => r.correcta).length;
    const total = resultados.length;
    const fallos = resultados.filter((r) => !r.correcta);
    const alto = total > 0 && aciertos / total >= 0.8;
    return (
      <div className="mx-auto max-w-4xl px-4 pb-24 pt-10 sm:px-8 lg:pt-14" style={estilo}>
        <div className="grid grid-cols-1 items-center gap-8 sm:grid-cols-[auto_minmax(0,1fr)]">
          <Aguila tamano={150} animo={alto ? "celebra" : aciertos > 0 ? "feliz" : "atenta"} decorativa />
          <div>
            <p className="font-display text-lg font-bold text-tinta-suave">
              {repaso ? "Repaso terminado" : `${INFO_HABILIDAD[habilidad as Habilidad].nombre}, nivel ${nivel}`}
            </p>
            <h1 className="ancho-80 numeros text-[clamp(2.24rem,4.2vw,2.85rem)] font-semibold leading-[1.02]">
              {aciertos} de {total}
            </h1>
            <p className="mt-2 max-w-md text-[1.1rem] text-tinta-suave">
              {total === 0
                ? "Saltaste todos los ejercicios. Cuando quieras, vuelve a intentarlo."
                : alto
                  ? "Muy bien. Este nivel ya te queda cómodo."
                  : aciertos >= total / 2
                    ? "Vas bien. Los que fallaste vuelven en tu próxima ronda."
                    : "Este nivel te está retando. Repite la ronda: los fallos vuelven para que los domines."}
            </p>
          </div>
        </div>

        {cola.antiguas>0 && <p role="status" className="mt-4 text-sm text-tinta-suave">Las respuestas antiguas pendientes no incluían el texto para verificar. Puedes volver a practicarlas.</p>}
        {cola.pendientes > 0 && (
          <div role="status" className="mt-6 rounded-2xl bg-sol-claro px-5 py-3 font-medium">
            {cola.pendientes} {cola.pendientes===1?"respuesta pendiente":"respuestas pendientes"} de sincronizar.
            {cola.sinPersistir>0 ? " No se pudo guardar en este dispositivo. Mantén la página abierta." : " Se guardaron en este dispositivo y se enviarán al recuperar la conexión."}
            <button className="ml-2 underline" onClick={()=>{if(perfil)void sincronizarPractica(perfil.id);}}>Reintentar</button>
          </div>
        )}

        {fallos.length > 0 && (
          <section aria-labelledby="titulo-fallos" className="mt-10">
            <h2 id="titulo-fallos" className="text-2xl font-semibold">
              Para repasar
            </h2>
            <ul className="mt-4 space-y-3">
              {fallos.map(({ item, respuesta }) => (
                <li key={item.id} className="rounded-2xl bg-tarjeta p-4 shadow-plana">
                  <p className="text-[0.92rem] font-bold text-tinta-suave">{item.consigna}</p>
                  {item.enunciado && <p className="mt-0.5 font-display text-lg font-bold">{item.enunciado}</p>}
                  <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                    {respuesta && (
                      <span className="text-error-hondo line-through decoration-2">{respuesta}</span>
                    )}
                    <span className="font-bold text-menta-hondo">{item.respuesta}</span>
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-10 flex flex-wrap gap-3">
          {repaso ? (
            <Boton tono="tinta" tamano="lg" icono="recargar" onClick={() => setFase("inicio")}>
              Ver lo que queda por repasar
            </Boton>
          ) : (
            <>
              <Boton tono="tinta" tamano="lg" icono="recargar" onClick={() => empezar(nivel)}>
                Otra ronda
              </Boton>
              {alto && nivel < NIVELES.length && (
                <Boton tono="menta" tamano="lg" iconoFinal="flecha-der" onClick={() => empezar(nivel + 1)}>
                  Subir al nivel {nivel + 1}
                </Boton>
              )}
            </>
          )}
          <EnlaceBoton href="/practica" tono="papel" tamano="lg">
            Volver a Práctica
          </EnlaceBoton>
        </div>
      </div>
    );
  }

  // ── Inicio ─────────────────────────────────────────────────
  if (repaso) {
    return (
      <div className="mx-auto max-w-4xl px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
        <Link href="/practica" className="inline-flex items-center gap-1.5 font-bold text-tinta-suave hover:text-tinta">
          <Icono nombre="flecha-izq" tamano={18} />
          Práctica
        </Link>
        <h1 className="ancho-80 mt-4 text-[clamp(2.08rem,3.6vw,2.73rem)] font-semibold leading-[1.02]">Repasa lo que fallaste.</h1>
        {itemsRepaso.length === 0 ? (
          <div className="mt-8 flex flex-col items-start gap-5 rounded-3xl bg-menta-claro p-7 sm:flex-row sm:items-center">
            <Aguila tamano={110} animo="celebra" decorativa />
            <div>
              <p className="font-display text-2xl font-semibold">No tienes ejercicios pendientes.</p>
              <p className="mt-1 text-tinta-suave">Cuando falles uno en la práctica, aparece aquí para que lo vuelvas a intentar.</p>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-3 max-w-xl text-[1.1rem] text-tinta-suave">
              {itemsRepaso.length === 1
                ? "Tienes un ejercicio por corregir."
                : `Vamos con ${itemsRepaso.length} ejercicios que fallaste la última vez.`}{" "}
              Cuando aciertes uno, sale de esta lista.
            </p>
            <Boton tono="tinta" tamano="lg" icono="play" className="mt-7" onClick={() => empezar()}>
              Empezar repaso
            </Boton>
          </>
        )}
      </div>
    );
  }

  const h = habilidad as Habilidad;
  const info = INFO_HABILIDAD[h];
  const color = COLOR_HABILIDAD[h];
  const stats = resumen.habilidades[h];
  const totalBanco = totalDelBanco(h);
  const bloqueadoPorAudio = necesitaAudio && !ajustes.audio;

  return (
    <div className="mx-auto max-w-[80rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12" style={estilo}>
      <Link href="/practica" className="inline-flex items-center gap-1.5 font-bold text-tinta-suave hover:text-tinta">
        <Icono nombre="flecha-izq" tamano={18} />
        Práctica
      </Link>

      <header className="relative mt-4 overflow-hidden rounded-3xl bg-(--h) p-7 text-(--h-texto) sm:p-10">
        <Icono
          nombre={color.icono}
          tamano={260}
          grosor={1.1}
          className="pointer-events-none absolute -right-8 -top-10 opacity-25"
        />
        <div className="relative z-[2] grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <h1 className="ancho-80 text-[clamp(2.24rem,4.2vw,3.1rem)] font-semibold leading-[1.02]">{info.nombre}</h1>
            <p className="mt-3 max-w-lg text-[1.12rem] opacity-90">{info.descripcion}</p>
          </div>
          <dl className="numeros grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-white/20 px-4 py-3">
              <dt className="text-[0.85rem] font-bold opacity-85">Respondidas</dt>
              <dd className="font-display text-2xl font-semibold">{stats?.respondidas ?? 0}</dd>
            </div>
            <div className="rounded-2xl bg-white/20 px-4 py-3">
              <dt className="text-[0.85rem] font-bold opacity-85">Aciertos</dt>
              <dd className="font-display text-2xl font-semibold">
                {stats && stats.respondidas > 0 ? `${Math.round((stats.correctas / stats.respondidas) * 100)}%` : "—"}
              </dd>
            </div>
            <div className="rounded-2xl bg-white/20 px-4 py-3">
              <dt className="text-[0.85rem] font-bold opacity-85">Dominados</dt>
              <dd className="font-display text-2xl font-semibold">
                {stats?.dominados ?? 0}
                <span className="text-[0.95rem] opacity-80">/{totalBanco}</span>
              </dd>
            </div>
          </dl>
        </div>
      </header>

      <section aria-labelledby="titulo-niveles" className="mt-10">
        <h2 id="titulo-niveles" className="text-[1.7rem] font-semibold">
          Elige tu nivel
        </h2>
        <p className="mt-1 text-tinta-suave">
          Cada ronda trae {PREGUNTAS_POR_RONDA} ejercicios, de lo más sencillo a lo más exigente.
        </p>
        <div role="radiogroup" aria-label="Nivel" className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {NIVELES.map((n) => {
            const activo = n.numero === nivel;
            const cantidad = itemsDelNivel(h, n.numero).length;
            return (
              <button
                key={n.numero}
                type="button"
                role="radio"
                aria-checked={activo}
                onClick={() => setNivelElegido(n.numero)}
                className={unir(
                  "tactil flex flex-col items-start rounded-2xl p-4 text-left [--alto:4px]",
                  activo ? "bg-tinta text-white [--hondo:var(--color-noche-hondo)]" : "bg-tarjeta"
                )}
              >
                <span className="flex w-full items-center justify-between">
                  <span className="ancho-75 font-display text-[2rem] font-semibold leading-none">{n.etiqueta}</span>
                  {n.numero === nivelSugerido && (
                    <span className={unir("rounded-full px-2 py-0.5 text-[0.75rem] font-bold", activo ? "bg-sol text-tinta" : "bg-(--h-claro)")}>
                      Tu nivel
                    </span>
                  )}
                </span>
                <span className="mt-2 font-display font-bold">Nivel {n.numero}</span>
                <span className={unir("text-[0.9rem]", activo ? "text-white/75" : "text-tinta-suave")}>
                  {n.nombre}, {cantidad} ejercicios
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {bloqueadoPorAudio ? (
        <div className="mt-8 rounded-3xl bg-sol-claro p-6 sm:p-8">
          <p className="font-display text-xl font-semibold">Los ejercicios con audio están apagados.</p>
          <p className="mt-1 max-w-lg text-tinta-suave">Enciéndelos en Configuración para practicar {info.nombre}.</p>
          <EnlaceBoton href="/configuracion#sonido" tono="tinta" className="mt-4" icono="ajustes">
            Ir a Configuración
          </EnlaceBoton>
        </div>
      ) : (
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Boton tono="tinta" tamano="lg" icono="play" onClick={() => empezar()}>
            Empezar ronda de nivel {nivel}
          </Boton>
          {pendientesIds.length > 0 && (
            <p className="font-bold text-tinta-suave">
              Incluye hasta 3 de los {pendientesIds.length} que fallaste antes.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
