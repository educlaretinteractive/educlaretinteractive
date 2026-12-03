"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { usePerfil } from "@/lib/usePerfil";
import { perfilConXpPendiente } from "@/lib/xpPendiente";
import { sincronizarMoneda, useInventario } from "@/lib/tienda";
import Header from "@/components/Header";
import { BarraProgreso, Boton, Etiqueta, Icono, MascotaClaret, Tarjeta } from "@/components/ui";
import {
  ETIQUETA_DIFICULTAD,
  ORDEN_DIFICULTAD,
  type Ejercicio,
  type Modulo,
  type ResultadoIntento,
} from "@/lib/types";

function ContenidoMotorEjercicios() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const modoRanked = searchParams.get("modo") === "ranked";
  const sinXp = searchParams.get("sinXp") === "1";

  return (
    <Leccion
      key={`${id ?? ""}:${modoRanked ? "r" : sinXp ? "p" : "a"}`}
      id={id ?? ""}
      modoRanked={modoRanked}
      sinXp={sinXp}
    />
  );
}

function Leccion({
  id,
  modoRanked,
  sinXp,
}: {
  id: string;
  modoRanked: boolean;
  sinXp: boolean;
}) {
  const router = useRouter();
  const { perfil, setPerfil, cargando } = usePerfil("estudiante");

  const [modulo, setModulo] = useState<Modulo | null>(null);
  const [ejercicios, setEjercicios] = useState<Ejercicio[]>([]);
  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [idx, setIdx] = useState(0);
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoIntento | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [consecutivos, setConsecutivos] = useState(0);
  const [sugerirSubida, setSugerirSubida] = useState(false);
  const [aciertosModulo, setAciertosModulo] = useState(0);
  const [inventario, setInventario] = useInventario(perfil?.id);

  const esPracticaLibre = !modoRanked && (sinXp || modulo?.tipo === "practica_libre");
  const idValido =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

  useEffect(() => {
    // Esperamos a tener sesión y validamos el id antes de tocar Supabase:
    // evita peticiones 400 con ids que no son UUID y consultas sin autenticar.
    if (!idValido || !perfil) return;
    let activo = true;

    (async () => {
      const [m, e] = await Promise.all([
        supabase.from("modulos").select("*").eq("id", id).single(),
        // Nunca descargamos la respuesta correcta: la valida registrar_intento en el servidor.
        supabase
          .from("ejercicios")
          .select("id, modulo_id, pregunta, opciones, xp_recompensa")
          .eq("modulo_id", id),
      ]);

      if (!activo) return;
      if (m.error || !m.data) setError("No se encontró el módulo.");
      else setModulo(m.data as Modulo);
      if (e.error) setError("No se pudieron cargar los ejercicios de este módulo.");
      else
        setEjercicios(
          ((e.data ?? []) as Ejercicio[]).map((x) => ({
            ...x,
            opciones: Array.isArray(x.opciones) ? x.opciones.map(String) : [],
          }))
        );
      setCargandoDatos(false);
    })();

    return () => {
      activo = false;
    };
  }, [id, idValido, perfil]);

  async function comprobar() {
    const ej = ejercicios[idx];
    if (!ej || seleccion === null) return;
    setEnviando(true);
    setError(null);

    const { data, error: err } = await supabase.rpc("registrar_intento", {
      p_ejercicio_id: ej.id,
      p_respuesta: seleccion,
      // true = modalidad con XP (aprender/ranked); false = práctica libre sin XP.
      p_es_quiz: !esPracticaLibre,
    });
    setEnviando(false);

    if (err || !data) {
      setError(
        err?.message || "No se pudo registrar tu respuesta. Revisa tu conexión e inténtalo de nuevo."
      );
      return;
    }

    const r = data as ResultadoIntento;
    setResultado(r);
    // Los valores base vienen del servidor; conservamos el XP local pendiente
    // de secciones extendidas para no borrarlo al actualizar desde otro ejercicio.
    setPerfil((p) =>
      p
        ? perfilConXpPendiente({
            ...p,
            xp_total: r.xp_total,
            nivel: r.nivel,
            racha_dias: r.racha_dias,
          })
        : p
    );
    if (typeof r.diamanticos_total === "number") {
      setInventario(sincronizarMoneda(inventario, r.diamanticos_total));
    }

    if (r.es_correcto) {
      setAciertosModulo((n) => n + 1);
      const n = consecutivos + 1;
      setConsecutivos(n);
      if (n >= 3) setSugerirSubida(true);
    } else {
      setConsecutivos(0);
      setSugerirSubida(false);
    }
  }

  function siguiente() {
    setSeleccion(null);
    setResultado(null);
    setIdx((i) => i + 1);
  }

  async function subirDificultad() {
    if (!modulo) return;
    const sig = ORDEN_DIFICULTAD[ORDEN_DIFICULTAD.indexOf(modulo.nivel_dificultad) + 1];
    if (!sig) return;
    const { data } = await supabase
      .from("modulos")
      .select("*")
      .eq("tipo", "practica_libre")
      .eq("nivel_dificultad", sig)
      .limit(20);
    const candidatos = (data ?? []) as Modulo[];
    const destino =
      candidatos.find((c) => c.tema_gramatical === modulo.tema_gramatical) ?? candidatos[0];
    if (destino) router.push(`/modulo/${destino.id}?sinXp=1`);
    else setError(`Todavía no hay módulos de nivel ${ETIQUETA_DIFICULTAD[sig].toLowerCase()}.`);
  }

  if (cargando || !perfil || (idValido && cargandoDatos)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-duo-panel dark:bg-[#08090D]">
        <MascotaClaret className="h-28 w-28" />
        <p className="text-sm font-bold text-duo-muted">Preparando la lección…</p>
      </div>
    );
  }

  if (!idValido) {
    return (
      <div className="min-h-screen bg-duo-panel dark:bg-[#08090D]">
        <Header perfil={perfil} ocultarNavInferior ocultarCorazones={esPracticaLibre} />
        <main className="mx-auto max-w-xl px-4 py-10">
          <Tarjeta className="space-y-4 text-center">
            <Icono nombre="x" className="mx-auto h-10 w-10 text-duo-red" />
            <p className="text-sm font-bold text-duo-ink dark:text-white">
              Enlace de módulo no válido.
            </p>
            <Boton onClick={() => router.push("/dashboard")}>Volver al camino</Boton>
          </Tarjeta>
        </main>
      </div>
    );
  }

  const ej = ejercicios[idx];
  const terminado = ejercicios.length > 0 && idx >= ejercicios.length;
  const volver = modoRanked ? "/ranked" : esPracticaLibre ? "/practica/libres" : "/dashboard";
  const siguienteNivel = modulo
    ? ORDEN_DIFICULTAD[ORDEN_DIFICULTAD.indexOf(modulo.nivel_dificultad) + 1]
    : undefined;
  const progresoPct =
    ejercicios.length > 0
      ? Math.min(100, Math.round(((terminado ? ejercicios.length : idx) / ejercicios.length) * 100))
      : 0;
  const porcentajePregunta =
    ejercicios.length > 0 && !terminado ? ((idx + 1) / ejercicios.length) * 100 : progresoPct;

  return (
    <div className="flex min-h-screen flex-col">
      <Header perfil={perfil} ocultarNavInferior />

      <div className="border-b border-duo-line/80 bg-white/70 px-4 py-3 backdrop-blur-sm dark:border-white/10 dark:bg-[#0c0e15]/70">
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          <Link
            href={volver}
            aria-label="Salir de la lección"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-duo-muted transition hover:bg-duo-panel dark:hover:bg-white/5"
          >
            <Icono nombre="x" />
          </Link>
          <BarraProgreso valor={porcentajePregunta} color="bg-duo-green" className="flex-1" />
          <span className="flex items-center gap-1 text-sm font-bold text-[#B25C36]" title="Racha de sesión">
            <Icono nombre="fuego" className="h-5 w-5" />
            {consecutivos}
          </span>
        </div>
      </div>

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 pb-52 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="titulo-editorial truncate text-lg text-duo-ink dark:text-white">
              {modulo?.titulo ?? "Lección"}
            </h1>
            <p className="text-xs font-bold text-duo-muted dark:text-[#A28E96]">
              {modulo?.tema_gramatical}
              {modulo && ` · ${ETIQUETA_DIFICULTAD[modulo.nivel_dificultad]}`}
            </p>
          </div>
          <Etiqueta
            color={
              modoRanked
                ? "bg-duo-yellow/25 text-[#5A2A14] dark:text-duo-yellow"
                : esPracticaLibre
                ? "bg-duo-blue/15 text-duo-blue-dark dark:text-duo-blue"
                : "bg-duo-green/15 text-duo-green-dark dark:text-duo-green"
            }
          >
            {modoRanked ? "Ranked" : esPracticaLibre ? "Sin XP" : "Aprender"}
          </Etiqueta>
        </div>

        {error && (
          <p role="alert" className="animar-shake rounded-2xl border border-duo-red bg-[#FDF2F4] px-4 py-3 text-xs font-bold text-duo-red-dark dark:bg-[#C81E3C]/12 dark:text-[#E38A98]">
            {error}
          </p>
        )}

        {ejercicios.length === 0 && !error && (
          <Tarjeta className="space-y-4 text-center">
            <MascotaClaret className="mx-auto h-28 w-28" />
            <p className="text-sm font-bold text-duo-muted dark:text-[#D9CDD2]">
              Este módulo todavía no tiene ejercicios.
            </p>
            <Boton variante="fantasma" onClick={() => router.push(volver)}>
              Volver
            </Boton>
          </Tarjeta>
        )}

        {terminado && (
          <Tarjeta className="space-y-5 text-center">
            <MascotaClaret className="mx-auto h-40 w-40" feliz />
            <Etiqueta color="bg-duo-green/15 text-duo-green-dark dark:text-duo-green">
              ¡Lección completada!
            </Etiqueta>
            <h2 className="titulo-editorial text-2xl text-duo-ink dark:text-white">
              Acertaste {aciertosModulo} de {ejercicios.length}
            </h2>
            {esPracticaLibre && (
              <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                Práctica libre: la XP se gana en el camino de aprendizaje.
              </p>
            )}
            <Boton onClick={() => router.push(volver)}>
              {modoRanked ? "Volver a Ranked" : "Continuar"}
            </Boton>
          </Tarjeta>
        )}

        {ej && !terminado && (
          <section>
            <p className="mb-2 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
              Ejercicio {idx + 1} de {ejercicios.length}
            </p>
            <h2 className="titulo-editorial text-xl leading-snug text-duo-ink dark:text-white sm:text-2xl">
              {ej.pregunta}
            </h2>

            <div className="mt-5 grid gap-2.5" role="radiogroup" aria-label="Opciones de respuesta">
              {ej.opciones.map((op, i) => {
                const activa = seleccion === op;

                let estilo =
                  "border-duo-line bg-white text-duo-ink hover:border-duo-blue hover:bg-duo-blue/5 dark:border-white/10 dark:bg-[#0E1119] dark:text-white";
                if (activa && !resultado)
                  estilo = "border-duo-blue bg-duo-blue/10 text-duo-blue-dark dark:text-duo-blue";
                if (activa && resultado?.es_correcto)
                  estilo = "border-duo-green bg-duo-green/15 text-duo-green-dark dark:text-duo-green";
                if (activa && resultado && !resultado.es_correcto)
                  estilo = "border-duo-red bg-duo-red/15 text-duo-red-dark dark:text-[#E38A98]";

                return (
                  <button
                    key={`${op}-${i}`}
                    type="button"
                    role="radio"
                    aria-checked={activa}
                    disabled={resultado !== null}
                    onClick={() => setSeleccion(op)}
                    className={`flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-bold transition disabled:cursor-default ${estilo}`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current text-xs font-semibold opacity-70">
                      {String.fromCharCode(65 + i)}
                    </span>
                    {op}
                  </button>
                );
              })}
            </div>

            {resultado && (
              <div
                role="status"
                className={`animar-pop mt-4 flex items-start gap-3 rounded-2xl border p-4 ${
                  resultado.es_correcto
                    ? "border-duo-green bg-duo-green/10 text-duo-green-dark dark:text-duo-green"
                    : "border-duo-red bg-duo-red/10 text-duo-red-dark dark:text-[#E38A98]"
                }`}
              >
                <Icono nombre={resultado.es_correcto ? "check" : "x"} className="mt-0.5 h-5 w-5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold">
                    {resultado.es_correcto ? "¡Correcto!" : "Todavía no"}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold">
                    {resultado.es_correcto
                      ? resultado.xp_ganado > 0 && !esPracticaLibre
                        ? `+${resultado.xp_ganado} XP · Nivel ${resultado.nivel}`
                        : "Respuesta correcta."
                      : resultado.explicacion_error ?? "Revisa la pista e inténtalo de nuevo."}
                  </p>
                  {resultado.es_correcto && (resultado.diamanticos_ganados ?? 0) > 0 && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-bold text-duo-blue-dark dark:text-duo-blue">
                      <Icono nombre="diamante" className="h-4 w-4" />
                      +{resultado.diamanticos_ganados} Diamanticos por tu primer acierto.
                    </p>
                  )}
                  {resultado.es_correcto && resultado.congelante_usado && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-bold text-[#7E3D1C] dark:text-[#E3B08A]">
                      <Icono nombre="nieve" className="h-4 w-4" />
                      Un congelante salvó tu racha.
                    </p>
                  )}
                  {!resultado.es_correcto && (
                    <button
                      type="button"
                      onClick={() => {
                        setResultado(null);
                        setSeleccion(null);
                      }}
                      className="mt-2 text-xs font-bold underline underline-offset-2"
                    >
                      Intentar de nuevo
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {sugerirSubida && (
          <Tarjeta className="space-y-3 border-duo-purple bg-duo-purple/5">
            <p className="text-sm font-bold text-duo-purple-dark dark:text-duo-purple">
              ¡3 aciertos seguidos! Estás en racha.
            </p>
            {siguienteNivel ? (
              <>
                <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                  ¿Quieres probar el nivel {ETIQUETA_DIFICULTAD[siguienteNivel].toLowerCase()}?
                </p>
                <div className="flex flex-wrap gap-2">
                  <Boton variante="morado" onClick={subirDificultad}>
                    Subir de nivel
                  </Boton>
                  <Boton
                    variante="fantasma"
                    onClick={() => {
                      setSugerirSubida(false);
                      setConsecutivos(0);
                    }}
                  >
                    Seguir aquí
                  </Boton>
                </div>
              </>
            ) : (
              <p className="text-xs font-semibold text-duo-muted">Ya estás en el nivel más alto.</p>
            )}
          </Tarjeta>
        )}
      </main>

      {ej && !terminado && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-duo-line/80 bg-white/95 px-4 py-3 backdrop-blur-xl dark:border-white/10 dark:bg-[#08090D]/95">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => router.push(volver)}
              className="text-xs font-bold text-duo-muted hover:text-duo-ink dark:hover:text-white"
            >
              Salir
            </button>
            {resultado?.es_correcto ? (
              <Boton onClick={siguiente}>
                {idx + 1 < ejercicios.length ? "Continuar" : "Terminar"}
              </Boton>
            ) : (
              <Boton onClick={comprobar} disabled={seleccion === null || enviando || Boolean(resultado)}>
                {enviando ? "Comprobando…" : "Comprobar"}
              </Boton>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MotorEjerciciosPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-duo-panel dark:bg-[#08090D]">
          <p className="text-sm font-bold text-duo-muted">Cargando…</p>
        </div>
      }
    >
      <ContenidoMotorEjercicios />
    </Suspense>
  );
}
