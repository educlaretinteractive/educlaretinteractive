"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { usePerfil } from "@/lib/usePerfil";
import { useEtapaDesbloqueada } from "@/lib/progreso";
import { TransicionPresencia } from "@/components/motion";
import {
  BANCO_ADAPTATIVO_SALTO,
  CONFIGURACION_ETAPAS,
  LONGITUD_EXAMEN_POR_NIVEL,
  TIEMPO_POR_NIVEL_SEGUNDOS,
  VIDAS_POR_NIVEL,
  type NivelDificultadAdaptativa,
  type PreguntaAdaptativa,
} from "@/lib/rutaDuolingoClaret";

function subirDificultad(actual: NivelDificultadAdaptativa): NivelDificultadAdaptativa {
  if (actual === "facil") return "intermedio";
  return "dificil";
}

function bajarDificultad(actual: NivelDificultadAdaptativa): NivelDificultadAdaptativa {
  if (actual === "dificil") return "intermedio";
  return "facil";
}

function elegirSiguientePregunta(
  pool: PreguntaAdaptativa[],
  dificultadDeseada: NivelDificultadAdaptativa,
  usadasIds: Set<string>
): PreguntaAdaptativa | null {
  const disponibles = pool.filter((p) => !usadasIds.has(p.id));
  if (disponibles.length === 0) return null;

  const exacta = disponibles.find((p) => p.nivelDificultad === dificultadDeseada);
  if (exacta) return exacta;

  return disponibles[0];
}

export default function ExamenSaltoClient({ etapaParam }: { etapaParam: string }) {
  const router = useRouter();
  const { perfil, cargando } = usePerfil("estudiante");
  const [etapaDesbloqueada, fijarEtapaDesbloqueada] = useEtapaDesbloqueada();

  const etapaNum = Number(etapaParam);
  const etapaCfg = useMemo(() => {
    return (
      CONFIGURACION_ETAPAS.find((c) => c.etapaNumero === etapaNum && c.etapaNumero >= 2) ??
      CONFIGURACION_ETAPAS[1]
    );
  }, [etapaNum]);

  const poolPreguntas = useMemo(
    () => BANCO_ADAPTATIVO_SALTO[etapaCfg.etapaNumero] ?? BANCO_ADAPTATIVO_SALTO[2],
    [etapaCfg]
  );

  const totalPreguntas = LONGITUD_EXAMEN_POR_NIVEL[etapaCfg.nivelIngles];
  const segundosPorPregunta = TIEMPO_POR_NIVEL_SEGUNDOS[etapaCfg.nivelIngles];
  const vidasIniciales = VIDAS_POR_NIVEL[etapaCfg.nivelIngles];
  const minAciertosParaAprobar = Math.ceil(totalPreguntas * 0.7);

  const [fase, setFase] = useState<"instrucciones" | "jugando" | "finalizado">("instrucciones");
  const [dificultadActual, setDificultadActual] =
    useState<NivelDificultadAdaptativa>("intermedio");
  const [usadasIds, setUsadasIds] = useState<string[]>([]);
  const [preguntaActual, setPreguntaActual] = useState<PreguntaAdaptativa | null>(null);
  const [numeroPregunta, setNumeroPregunta] = useState(1);
  const [vidas, setVidas] = useState(vidasIniciales);
  const [tiempoRestante, setTiempoRestante] = useState(segundosPorPregunta);
  const [opcionElegida, setOpcionElegida] = useState<string | null>(null);
  const [aciertos, setAciertos] = useState(0);
  const [motivoFin, setMotivoFin] = useState<"aprobado" | "reprobado" | null>(null);
  const [feedbackPregunta, setFeedbackPregunta] = useState<{
    correcta: boolean;
    mensaje: string;
  } | null>(null);

  function iniciarExamen() {
    const difInicial: NivelDificultadAdaptativa =
      etapaCfg.nivelIngles === "A1" ? "facil" : "intermedio";
    const primera = elegirSiguientePregunta(poolPreguntas, difInicial, new Set());

    setDificultadActual(difInicial);
    setUsadasIds(primera ? [primera.id] : []);
    setPreguntaActual(primera);
    setNumeroPregunta(1);
    setVidas(vidasIniciales);
    setTiempoRestante(segundosPorPregunta);
    setOpcionElegida(null);
    setAciertos(0);
    setMotivoFin(null);
    setFeedbackPregunta(null);
    setFase("jugando");
  }

  function resolverFalloPregunta(razon: string) {
    const nuevasVidas = vidas - 1;
    const siguienteDif = bajarDificultad(dificultadActual);
    setVidas(nuevasVidas);
    setDificultadActual(siguienteDif);
    setFeedbackPregunta({
      correcta: false,
      mensaje: `${razon} Pierdes 1 vida y el motor baja a dificultad ${siguienteDif}. Pista: ${
        preguntaActual?.pistaTrampa ?? ""
      }`,
    });

    if (nuevasVidas <= 0) {
      setMotivoFin("reprobado");
      setFase("finalizado");
    }
  }

  useEffect(() => {
    if (fase !== "jugando" || feedbackPregunta || !preguntaActual) return;

    if (tiempoRestante <= 0) {
      // Diferimos el cambio de estado a un callback asíncrono para no actualizar durante el render.
      const timeout = setTimeout(() => {
        resolverFalloPregunta("¡Se agotó el tiempo de esta pregunta!");
      }, 0);
      return () => clearTimeout(timeout);
    }

    const timer = setInterval(() => {
      setTiempoRestante((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, tiempoRestante, feedbackPregunta, preguntaActual]);

  function comprobarRespuesta() {
    if (!opcionElegida || feedbackPregunta || !preguntaActual) return;

    const esCorrecta = opcionElegida === preguntaActual.respuestaCorrecta;
    if (esCorrecta) {
      const siguienteDif = subirDificultad(dificultadActual);
      setAciertos((prev) => prev + 1);
      setDificultadActual(siguienteDif);
      setFeedbackPregunta({
        correcta: true,
        mensaje: `¡Correcto! El examen adaptativo sube el nivel a ${siguienteDif}.`,
      });
    } else {
      resolverFalloPregunta("Respuesta incorrecta.");
    }
  }

  function avanzarPregunta() {
    if (fase === "finalizado") return;

    if (numeroPregunta < totalPreguntas) {
      const setUsadas = new Set(usadasIds);
      const siguiente = elegirSiguientePregunta(poolPreguntas, dificultadActual, setUsadas);

      if (!siguiente) {
        const paso = aciertos >= minAciertosParaAprobar ? "aprobado" : "reprobado";
        setMotivoFin(paso);
        setFase("finalizado");
        return;
      }

      setPreguntaActual(siguiente);
      setUsadasIds((prev) => [...prev, siguiente.id]);
      setNumeroPregunta((prev) => prev + 1);
      setTiempoRestante(segundosPorPregunta);
      setOpcionElegida(null);
      setFeedbackPregunta(null);
    } else {
      const paso = aciertos >= minAciertosParaAprobar ? "aprobado" : "reprobado";
      setMotivoFin(paso);
      setFase("finalizado");

      if (paso === "aprobado") {
        fijarEtapaDesbloqueada(Math.max(etapaDesbloqueada, etapaCfg.etapaNumero));
      }
    }
  }

  if (cargando || !perfil) {
    return <p className="p-8 text-[#EFE7EA]">Cargando examen adaptativo…</p>;
  }

  return (
    <div className="min-h-screen bg-[#08090D] text-[#F4EEF0] flex flex-col">
      <header className="border-b border-white/10 bg-[#0E1119]/90 px-4 py-3">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="rounded-xl border-2 border-b-4 border-white/15 bg-[#141824] px-3 py-1.5 text-xs font-extrabold text-[#EFE7EA] transition hover:bg-[#1A1F2B]"
          >
            ← Salir al dashboard
          </Link>

          <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
            <span className="max-w-full truncate rounded-full bg-[#D9A075] px-3 py-1 text-xs font-bold text-[#2A130A]">
              Salto a Etapa {etapaCfg.etapaNumero} · {etapaCfg.nivelIngles}
            </span>

            <div
              aria-label={`Vidas restantes: ${vidas} de ${vidasIniciales}`}
              className="flex items-center gap-1 rounded-full border border-[#C81E3C]/40 bg-[#5A0B1A]/60 px-3 py-1 text-xs font-bold text-[#E38A98]"
            >
              <span>Vidas:</span>
              <span>
                {Array.from({ length: vidasIniciales }).map((_, i) => (
                  <span key={i} className={i < vidas ? "text-[#E38A98]" : "text-duo-muted"}>
                    ♥
                  </span>
                ))}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-8">
        <TransicionPresencia clave={fase} className="w-full">
        {fase === "instrucciones" && (
          <section className="rounded-3xl border-2 border-white/10 bg-[#0E1119] shadow-[0_5px_0_rgba(0,0,0,0.35)] p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <span className="inline-block rounded-full bg-claret-900/80 px-3 py-1 text-xs font-bold text-[#E3B08A] ring-1 ring-[#D9A075]/30">
                Examen adaptativo · Modo concentración
              </span>
              <h1 className="titulo-editorial text-2xl text-white sm:text-3xl">
                Saltar a Etapa {etapaCfg.etapaNumero} ({etapaCfg.etiquetaNivel})
              </h1>
              <p className="text-sm text-[#D9CDD2]">
                Este examen se adapta a tu desempeño en tiempo real y tiene la extensión correspondiente al nivel <strong>{etapaCfg.nivelIngles}</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-[#08090D]/80 p-4">
                <p className="text-xs font-semibold text-duo-muted">
                  Longitud ({etapaCfg.nivelIngles})
                </p>
                <p className="mt-1 text-2xl font-bold text-white">
                  {totalPreguntas} preguntas
                </p>
                <p className="mt-1 text-xs text-duo-muted">
                  Mínimo {minAciertosParaAprobar} aciertos para pasar.
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#08090D]/80 p-4">
                <p className="text-xs font-semibold text-duo-muted">
                  Tiempo por pregunta
                </p>
                <p className="mt-1 text-2xl font-bold text-[#E3B08A]">
                  {segundosPorPregunta} seg
                </p>
                <p className="mt-1 text-xs text-duo-muted">
                  Ajustado a dificultad {etapaCfg.nivelIngles}.
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#08090D]/80 p-4">
                <p className="text-xs font-semibold text-duo-muted">
                  Vidas del salto
                </p>
                <p className="mt-1 text-2xl font-bold text-[#E38A98]">
                  {vidasIniciales} vidas
                </p>
                <p className="mt-1 text-xs text-duo-muted">
                  Escalonadas según el nivel.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#B25C36]/30 bg-[#B25C36]/12 p-4 text-xs text-[#F6E4D6] space-y-1.5">
              <p className="font-bold text-[#E3B08A]">
                Reglas del examen adaptativo
              </p>
              <p>
                • Cada respuesta correcta <strong>sube la dificultad</strong> de la siguiente pregunta; cada fallo o tiempo agotado te cuesta <strong>1 vida</strong> y reduce la dificultad.
              </p>
              <p>
                • Tienes <strong>{segundosPorPregunta} segundos</strong> por pregunta y <strong>{vidasIniciales} vidas</strong> en total. Si pierdes todas las vidas, repruebas el salto.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <Link
                href="/dashboard"
                className="rounded-xl border-2 border-b-4 border-white/15 px-4 py-2.5 text-xs font-extrabold text-[#D9CDD2] hover:bg-[#141824]"
              >
                Volver
              </Link>
              <button
                type="button"
                onClick={iniciarExamen}
                className="boton-amigable rounded-xl border-2 border-b-4 border-[#5C0A1B] bg-[#B81D38] active:translate-y-0.5 active:border-b-2 px-6 py-2.5 text-xs font-bold text-white transition hover:bg-[#C9223F]"
              >
                Comenzar examen adaptativo
              </button>
            </div>
          </section>
        )}

        {fase === "jugando" && preguntaActual && (
          <section className="rounded-3xl border-2 border-white/10 bg-[#0E1119] shadow-[0_5px_0_rgba(0,0,0,0.35)] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-duo-muted">
                <span>
                  Pregunta {numeroPregunta} de {totalPreguntas}
                </span>
                <span className="rounded-md bg-[#141824] px-2 py-0.5 text-[10px] text-[#E3B08A]">
                  Adaptativo: {preguntaActual.nivelDificultad}
                </span>
              </div>

              <div
                className={`rounded-full px-3.5 py-1 text-xs font-bold tabular-nums ${
                  tiempoRestante <= 7
                    ? "bg-[#C81E3C]/20 text-[#E38A98] ring-1 ring-[#C81E3C]/50"
                    : "bg-[#D9A075]/15 text-[#E3B08A] ring-1 ring-[#D9A075]/40"
                }`}
              >
                Tiempo: {tiempoRestante}s / {segundosPorPregunta}s
              </div>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-[#141824]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-claret-700 to-[#D9A075] transition-all duration-300"
                style={{
                  width: `${Math.max(0, (tiempoRestante / segundosPorPregunta) * 100)}%`,
                }}
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-[#E3B08A]/90">
                Contenido previo: {preguntaActual.temaPrevio}
              </p>
              <h2 className="mt-1.5 text-lg font-extrabold text-white sm:text-xl">
                {preguntaActual.enunciado}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {preguntaActual.opciones.map((op) => {
                const seleccionada = opcionElegida === op;
                return (
                  <button
                    key={op}
                    type="button"
                    disabled={Boolean(feedbackPregunta)}
                    onClick={() => setOpcionElegida(op)}
                    className={`rounded-xl border-2 border-b-4 p-3.5 text-left text-xs sm:text-sm font-bold transition ${
                      seleccionada
                        ? "border-[#D9A075] bg-[#D9A075]/15 text-white"
                        : "border-white/10 bg-[#08090D]/70 text-[#EFE7EA] hover:border-white/25"
                    }`}
                  >
                    {op}
                  </button>
                );
              })}
            </div>

            {feedbackPregunta && (
              <div
                role="status"
                className={`rounded-xl border p-4 text-xs sm:text-sm ${
                  feedbackPregunta.correcta
                    ? "border-[#B42B43]/40 bg-[#7C1428]/40 text-[#E38A98]"
                    : "border-[#C81E3C]/40 bg-[#7C1428]/45 text-[#E38A98]"
                }`}
              >
                <p className="font-bold uppercase">
                  {feedbackPregunta.correcta ? "¡Bien hecho!" : "Atención"}
                </p>
                <p className="mt-1">{feedbackPregunta.mensaje}</p>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              {!feedbackPregunta ? (
                <button
                  type="button"
                  disabled={!opcionElegida}
                  onClick={comprobarRespuesta}
                  className="boton-amigable rounded-xl border-2 border-b-4 border-[#5C0A1B] bg-[#B81D38] active:translate-y-0.5 active:border-b-2 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#C9223F] disabled:opacity-40"
                >
                  Comprobar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={avanzarPregunta}
                  className="rounded-xl bg-claret-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-claret-500"
                >
                  {numeroPregunta < totalPreguntas ? "Siguiente pregunta" : "Ver resultado"}
                </button>
              )}
            </div>
          </section>
        )}

        {fase === "finalizado" && (
          <section className="space-y-5 rounded-3xl border-2 border-white/10 bg-[#0E1119] shadow-[0_5px_0_rgba(0,0,0,0.35)] p-6 text-center sm:p-8">
            {motivoFin === "aprobado" ? (
              <>
                <span className="inline-block rounded-full bg-[#D9A075]/20 px-3.5 py-1 text-xs font-bold uppercase text-[#E38A98] ring-1 ring-[#D9A075]/40">
                  ¡Salto aprobado!
                </span>
                <h2 className="titulo-editorial text-2xl text-white">
                  Desbloqueaste la Etapa {etapaCfg.etapaNumero} ({etapaCfg.nivelIngles})
                </h2>
                <p className="text-sm text-[#D9CDD2]">
                  Aciertos: <strong>{aciertos}/{totalPreguntas}</strong> (mínimo {minAciertosParaAprobar}) · Vidas restantes:{" "}
                  <strong>{vidas}/{vidasIniciales}</strong>
                </p>
                <div className="pt-2 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => router.push("/dashboard")}
                    className="boton-amigable rounded-xl border-2 border-b-4 border-[#5C0A1B] bg-[#B81D38] active:translate-y-0.5 active:border-b-2 px-6 py-2.5 text-xs font-bold text-white hover:bg-[#C9223F]"
                  >
                    Ir al camino de aprendizaje
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className="inline-block rounded-full bg-[#C81E3C]/20 px-3.5 py-1 text-xs font-bold uppercase text-[#E38A98] ring-1 ring-[#C81E3C]/40">
                  Examen de salto no superado
                </span>
                <h2 className="titulo-editorial text-2xl text-white">
                  No se alcanzó el umbral para la Etapa {etapaCfg.etapaNumero}
                </h2>
                <p className="text-sm text-[#D9CDD2]">
                  Aciertos: <strong>{aciertos}/{totalPreguntas}</strong> (se requieren {minAciertosParaAprobar}) · Vidas restantes:{" "}
                  <strong>{vidas}/{vidasIniciales}</strong>.
                </p>
                <div className="pt-2 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={iniciarExamen}
                    className="boton-amigable rounded-xl border-2 border-b-4 border-[#5C0A1B] bg-[#B81D38] active:translate-y-0.5 active:border-b-2 px-5 py-2.5 text-xs font-bold text-white hover:bg-[#C9223F]"
                  >
                    Intentar de nuevo
                  </button>
                  <Link
                    href="/dashboard"
                    className="rounded-xl border-2 border-b-4 border-white/15 px-5 py-2.5 text-xs font-extrabold text-[#EFE7EA] hover:bg-[#141824]"
                  >
                    Volver al dashboard
                  </Link>
                </div>
              </>
            )}
          </section>
        )}
        </TransicionPresencia>
      </main>
    </div>
  );
}