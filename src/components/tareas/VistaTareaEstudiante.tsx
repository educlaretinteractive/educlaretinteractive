"use client";

import { use, useEffect, useMemo, useState } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Boton, EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { MotorPractica, type ResultadoPractica } from "../practica/MotorPractica";
import { COLOR_HABILIDAD, estiloHabilidad } from "../practica/estiloHabilidad";
import { NOMBRE_MODO, resumenEjercicio } from "./CrearTarea";
import { INFO_HABILIDAD, PREGUNTAS_POR_RONDA, type ItemPractica } from "@/lib/practicaHabilidades";
import { useRelojInicial } from "@/lib/ranked";
import {
  aciertosTarea,
  claveEjercicio,
  ejerciciosDeTarea,
  formatearLimite,
  miTarea,
  responderTarea,
  selloFecha,
  textoUrgencia,
  urgencia,
  type TareaEstudiante,
} from "@/lib/tareas";
import { unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

type Fase = "inicio" | "jugando" | "final";

export function VistaTareaEstudiante() {
  use(browser("Las tareas usan la sesión del navegador."));
  const { id } = useParams<{ id: string }>();
  const { perfil, cargando } = usePerfil("estudiante");
  const reloj = useRelojInicial();
  const [tarea, setTarea] = useState<TareaEstudiante | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [fase, setFase] = useState<Fase>("inicio");
  const [ronda, setRonda] = useState<ItemPractica[]>([]);
  const [resultados, setResultados] = useState<ResultadoPractica[]>([]);
  const [sinGuardar, setSinGuardar] = useState(0);
  const perfilId = perfil?.id;

  useEffect(() => {
    if (!perfilId || !id) return;
    let activo = true;
    miTarea(id)
      .then((t) => {
        if (activo) setTarea(t);
      })
      .catch((e: unknown) => {
        if (!activo) return;
        setError(e instanceof Error ? e.message : "No pudimos abrir la tarea.");
        setTarea(null);
      });
    return () => {
      activo = false;
    };
  }, [perfilId, id]);

  const ejercicios = useMemo(() => (tarea ? ejerciciosDeTarea(tarea.items) : []), [tarea]);

  if (cargando || !perfil || tarea === undefined) return <PantallaCarga texto="Abriendo la tarea" />;

  if (tarea === null) {
    return (
      <div className="mx-auto max-w-2xl px-4 pb-24 pt-12 sm:px-8">
        <Link href="/tareas" className="inline-flex items-center gap-1.5 font-bold text-tinta-suave hover:text-tinta">
          <Icono nombre="flecha-izq" tamano={18} /> Tareas
        </Link>
        <p role="alert" className="mt-6 rounded-2xl bg-error-claro px-5 py-4 font-bold text-error-hondo">
          {error || "Esa tarea no existe o no es para ti."}
        </p>
      </div>
    );
  }

  const t = tarea;
  const aciertos = aciertosTarea(t);
  const cumplida = aciertos >= t.meta;
  const pendientes = ejercicios.filter((i) => !t.respuestas[claveEjercicio({ habilidad: i.habilidad, item: i.id })]);
  const faltanEnBanco = t.items.length - ejercicios.length;

  function empezar() {
    const lote = (pendientes.length > 0 ? pendientes : ejercicios).slice(0, PREGUNTAS_POR_RONDA);
    if (lote.length === 0) return;
    setRonda(lote);
    setResultados([]);
    setSinGuardar(0);
    setFase("jugando");
    window.scrollTo({ top: 0 });
  }

  function registrar(item: ItemPractica, correcta: boolean) {
    const clave = claveEjercicio({ habilidad: item.habilidad, item: item.id });
    setTarea((actual) =>
      actual ? { ...actual, respuestas: { ...actual.respuestas, [clave]: actual.respuestas[clave] || correcta } } : actual
    );
    void responderTarea(t.id, item, correcta).then((ok) => {
      if (!ok) setSinGuardar((n) => n + 1);
    });
  }

  if (fase === "jugando" && ronda.length > 0) {
    return (
      <div className="px-4 pb-24 pt-8 sm:px-8 lg:pt-12" style={estiloHabilidad(ronda[0].habilidad)}>
        <MotorPractica
          key={ronda.map((i) => i.id).join("|")}
          items={ronda}
          alResponder={registrar}
          alTerminar={(r) => {
            setResultados(r);
            setFase("final");
          }}
          alSalir={() => setFase("inicio")}
        />
      </div>
    );
  }

  const { dia, mes } = selloFecha(t.fechaLimite);
  const estado = urgencia(t.fechaLimite, reloj);

  if (fase === "final") {
    const bien = resultados.filter((r) => r.correcta).length;
    return (
      <div className="mx-auto max-w-3xl px-4 pb-24 pt-10 sm:px-8 lg:pt-14">
        <section className="grano relative overflow-hidden rounded-[2.4rem] bg-noche p-7 text-white shadow-alta sm:p-10">
          <p className="relative z-[2] font-display text-lg font-bold text-white/75">{t.titulo}</p>
          <h1 className="ancho-80 relative z-[2] mt-1 text-[clamp(2.4rem,6vw,4rem)] font-extrabold leading-[0.95]">
            {cumplida ? "Meta cumplida." : `${bien} de ${resultados.length} bien en esta ronda.`}
          </h1>
          <p className="numeros relative z-[2] mt-3 text-[1.1rem] text-white/85">
            Llevas {Math.min(aciertos, t.meta)} de {t.meta} aciertos para la meta
            {pendientes.length > 0 ? ` y te quedan ${pendientes.length} ejercicios sin resolver.` : "."}
          </p>
          {sinGuardar > 0 && (
            <p role="alert" className="relative z-[2] mt-4 rounded-2xl bg-coral px-4 py-3 font-bold text-tinta">
              {sinGuardar === 1 ? "Una respuesta no se guardó" : `${sinGuardar} respuestas no se guardaron`}. Revisa tu conexión
              y repite esos ejercicios.
            </p>
          )}
          <div className="relative z-[2] mt-7 flex flex-wrap gap-3">
            {pendientes.length > 0 && (
              <Boton tono="sol" tamano="lg" icono="play" onClick={empezar}>
                Seguir con la tarea
              </Boton>
            )}
            <EnlaceBoton href="/tareas" tono={pendientes.length > 0 ? "papel" : "sol"} tamano="lg">
              Volver a Tareas
            </EnlaceBoton>
          </div>
        </section>
        {resultados.some((r) => !r.correcta) && (
          <section aria-labelledby="titulo-fallos" className="mt-8">
            <h2 id="titulo-fallos" className="font-display text-[1.5rem] font-extrabold">
              Para la próxima
            </h2>
            <ul className="mt-3 space-y-2">
              {resultados
                .filter((r) => !r.correcta)
                .map((r) => (
                  <li key={r.item.id} className="rounded-2xl bg-tarjeta px-4 py-3 shadow-plana">
                    <p className="font-bold">{resumenEjercicio(r.item)}</p>
                    <p className="text-[0.95rem] text-tinta-suave">Respuesta: {r.item.respuesta}</p>
                  </li>
                ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[64rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
      <Link href="/tareas" className="inline-flex items-center gap-1.5 font-bold text-tinta-suave hover:text-tinta">
        <Icono nombre="flecha-izq" tamano={18} /> Tareas
      </Link>

      <section className="mt-4 grid grid-cols-1 overflow-hidden rounded-[2.4rem] bg-tarjeta shadow-alta sm:grid-cols-[9rem_minmax(0,1fr)]">
        <div
          className={unir(
            "flex items-center justify-center gap-3 border-b-2 border-dashed border-tarjeta/70 px-4 py-5 text-center sm:flex-col sm:gap-0 sm:border-b-0 sm:border-r-2",
            cumplida
              ? "bg-menta"
              : estado === "vencida"
                ? "bg-papel-hondo text-tinta-suave"
                : estado === "hoy"
                  ? "bg-coral"
                  : estado === "pronto"
                    ? "bg-sol"
                    : "bg-cobalto text-white"
          )}
        >
          <span className="numeros font-display text-[3.6rem] font-extrabold leading-none">{dia}</span>
          <span className="font-display text-[1.2rem] font-bold capitalize">{mes}</span>
        </div>
        <div className="p-6 sm:p-8">
          <p className="font-bold text-tinta-suave">De {t.docente}</p>
          <h1 className="ancho-85 mt-1 text-[clamp(2.2rem,5vw,3.4rem)] font-extrabold leading-[0.95]">{t.titulo}</h1>
          <p className="mt-2 text-tinta-suave">
            Entrega: {formatearLimite(t.fechaLimite)} (hora de Colombia).{" "}
            <span className="font-bold text-tinta">{cumplida ? "Meta cumplida." : textoUrgencia(t.fechaLimite, reloj) + "."}</span>
          </p>
          {t.instrucciones && (
            <blockquote className="mt-4 rounded-2xl bg-papel px-4 py-3 text-[1.05rem] leading-relaxed">{t.instrucciones}</blockquote>
          )}

          <div className="mt-5 flex items-center gap-3">
            <span className="h-3 flex-1 overflow-hidden rounded-full bg-papel" aria-hidden>
              <span
                className={unir("block h-full rounded-full", cumplida ? "bg-menta" : "bg-cobalto")}
                style={{ width: `${Math.min(100, (aciertos / t.meta) * 100)}%` }}
              />
            </span>
            <span className="numeros shrink-0 font-bold">
              {Math.min(aciertos, t.meta)} de {t.meta} aciertos
            </span>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {ejercicios.length > 0 && (
              <Boton tono={cumplida ? "papel" : "tinta"} tamano="lg" icono="play" onClick={empezar}>
                {cumplida && pendientes.length === 0
                  ? "Repasar la tarea"
                  : aciertos > 0 || Object.keys(t.respuestas).length > 0
                    ? "Seguir"
                    : "Empezar"}
              </Boton>
            )}
            <p className="numeros text-[0.95rem] text-tinta-suave">
              {pendientes.length > 0
                ? `${pendientes.length} por resolver, de a ${PREGUNTAS_POR_RONDA} por ronda.`
                : "Resolviste todos los ejercicios."}
            </p>
          </div>
          {faltanEnBanco > 0 && (
            <p className="mt-3 text-[0.9rem] text-tinta-suave">
              {faltanEnBanco === 1 ? "Un ejercicio ya no está" : `${faltanEnBanco} ejercicios ya no están`} en el banco de práctica
              y no cuentan.
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="titulo-ejercicios" className="mt-10">
        <h2 id="titulo-ejercicios" className="font-display text-[1.6rem] font-extrabold">
          Ejercicios de la tarea
        </h2>
        <ol className="mt-4 divide-y divide-papel-hondo overflow-hidden rounded-[1.8rem] bg-tarjeta shadow-suave">
          {ejercicios.map((item, i) => {
            const clave = claveEjercicio({ habilidad: item.habilidad, item: item.id });
            const respondida = clave in t.respuestas;
            const bien = t.respuestas[clave] === true;
            return (
              <li key={clave} style={estiloHabilidad(item.habilidad)} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <span className="numeros w-6 shrink-0 text-right text-[0.9rem] text-tinta-tenue">{i + 1}</span>
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-(--h) text-(--h-texto)" title={INFO_HABILIDAD[item.habilidad].nombre}>
                  <Icono nombre={COLOR_HABILIDAD[item.habilidad].icono} tamano={18} titulo={INFO_HABILIDAD[item.habilidad].nombre} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{resumenEjercicio(item)}</span>
                  <span className="block text-[0.85rem] text-tinta-suave">{NOMBRE_MODO[item.modo]}</span>
                </span>
                <span
                  className={unir(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-[0.82rem] font-bold",
                    bien ? "bg-menta" : respondida ? "bg-coral-claro" : "bg-papel text-tinta-suave"
                  )}
                >
                  {bien ? "Bien" : respondida ? "Repetir" : "Pendiente"}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
