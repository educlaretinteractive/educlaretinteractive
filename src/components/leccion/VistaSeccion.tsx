"use client";

import { notasCamino } from "@/lib/colaCaminoVerificado";
import { tituloMision } from "@/lib/misionesCamino";

import { use, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Aguila } from "../Aguila";
import { Boton, EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { GuiaTema } from "./GuiaTema";
import { MotorLeccion, type PartidaInicial } from "./MotorLeccion";
import { desgloseEjercicios, obtenerActividadCamino } from "@/lib/actividadCamino";
import { construirCamino, tituloCorto } from "@/lib/camino";
import { obtenerSeccion, obtenerSecciones, type SeccionExtendida } from "@/lib/contenidoExtendido";
import { estrellasPorAciertos, leerEnVozAlta, nuevaSemillaLeccion, VIDAS_LECCION } from "@/lib/leccion";
import { useAvatarId, useEtapaDesbloqueada } from "@/lib/progreso";
import { guardarLeccionEnCurso, useResumenEstudiante } from "@/lib/resumen";
import { estiloEtapa, unir } from "@/lib/tema";
import { useSeccionesCompletadas } from "@/lib/useCompletadas";
import { perfilActual, usePerfil } from "@/lib/usePerfil";
import { buscarBancoParaLeccion, type VersionCurso } from "@/lib/cursoPublicado";
import { semillaVersion, versionDeSemilla } from "@/lib/versionCurso";

export function VistaSeccion() {
  use(browser("La lección usa la sesión, el audio y el micrófono del navegador."));
  const { id } = useParams<{ id: string }>();
  // La clave reinicia todo el estado al pasar de una sección a la siguiente.
  return <SeccionPorId key={id} id={id} />;
}

function siguienteDe(seccion: SeccionExtendida): string | null {
  return obtenerSecciones(seccion.etapaNumero)[seccion.numero]?.id ?? null;
}

function SeccionPorId({ id }: { id: string }) {
  const { perfil, cargando } = usePerfil("estudiante");
  const { resumen, cargando: cargandoResumen } = useResumenEstudiante(perfil?.id);
  const [etapaDesbloqueada] = useEtapaDesbloqueada();
  const [avatarId] = useAvatarId();
  const { completadas, hayLocales } = useSeccionesCompletadas(perfil?.id, resumen.secciones);
  const [partida, setPartida] = useState<PartidaInicial | null>(null);
  const [intento, setIntento] = useState(0);
  const [abriendo,setAbriendo] = useState(false);
  const [errorBanco,setErrorBanco] = useState("");
  const ocupado = useRef(false);
  const montado = useRef(false);
  const precarga = useRef<{ creada: number; promesa: Promise<{ banco: VersionCurso | null; error?: true }> } | null>(null);

  useEffect(() => {
    montado.current = true;
    return () => { montado.current = false; };
  }, []);

  const seccion = obtenerSeccion(id);
  const camino = useMemo(
    () => construirCamino(completadas, etapaDesbloqueada, resumen.secciones),
    [completadas, etapaDesbloqueada, resumen.secciones]
  );

  const etapa = seccion ? camino[seccion.etapaNumero - 1] : undefined;
  const nodo = etapa?.nodos.find((n) => n.seccion.id === id);
  const introduccionLista = Boolean(!cargando && perfil && (!cargandoResumen || hayLocales) && nodo && nodo.estado !== "bloqueada");

  // Fetch while the student reads the introduction, instead of on their tap.
  useEffect(() => {
    if (!introduccionLista || partida) return;
    const promesa = buscarBancoParaLeccion(id).then(banco => ({ banco }), () => ({ banco: null, error: true as const }));
    precarga.current = { creada: Date.now(), promesa };
    return () => { precarga.current = null; };
  }, [id, perfil?.id, introduccionLista, partida]);

  useLayoutEffect(() => {
    if (partida) window.scrollTo({ top: 0, behavior: "instant" });
  }, [partida]);

  if (!seccion) return <SeccionInexistente />;
  if (cargando || !perfil || (cargandoResumen && !hayLocales)) return <PantallaCarga texto="Abriendo la sección" />;

  async function empezar(desde?: PartidaInicial) {
    if (ocupado.current) return;
    ocupado.current = true; setAbriendo(true); setErrorBanco("");
    const propietario = perfil!.id;
    try {
      const version = desde ? versionDeSemilla(desde.semilla) : null;
      let banco: VersionCurso | null = null;
      if (version) banco = await buscarBancoParaLeccion(id, version);
      else if (!desde) {
        const previa = precarga.current;
        precarga.current = null;
        if (previa && Date.now() - previa.creada < 30000) {
          const resultado = await previa.promesa;
          if (resultado.error) throw new Error("No se pudo cargar el banco de la sección.");
          banco = resultado.banco;
        } else banco = await buscarBancoParaLeccion(id);
      }
      if (!montado.current || perfilActual()?.id !== propietario) return;
      if (version && !banco?.ejercicios) throw new Error("No se pudo recuperar la versión de tu lección.");
      const semilla = banco?.ejercicios ? semillaVersion(banco.id, nuevaSemillaLeccion()) : nuevaSemillaLeccion();
      let inicial = desde ?? { semilla, indice: 0, aciertos: 0, vidas: VIDAS_LECCION };
      if(desde&&desde.indice>0){
        const notas=await Promise.race([notasCamino(propietario,id,desde.semilla).catch(()=>null),new Promise<null>(r=>setTimeout(()=>r(null),2500))]);
        if(notas){let indice=0,aciertos=0,vidas=VIDAS_LECCION;const porPos=new Map(notas.map(n=>[n.posicion,n.nota]));while(porPos.has(indice)&&vidas>0){const n=porPos.get(indice++);if(n===1)aciertos++;if(n===0)vidas--;}inicial={...desde,indice,aciertos,vidas};}
      }
      if (!montado.current || perfilActual()?.id !== propietario) return;
      const partidaNueva = { ...inicial, bancoPublicado: banco?.ejercicios ?? undefined };
      setPartida(partidaNueva);
      setIntento(n => n + 1);
      // The save RPC replaces the old attempt atomically. Don't delete it
      // separately or wait for the network before mounting the lesson.
      if (!desde) void guardarLeccionEnCurso({ semilla: inicial.semilla, indice: inicial.indice, aciertos: inicial.aciertos, vidas: inicial.vidas, seccionId: id }, propietario).catch(() => {});
    } catch {
      if (montado.current) setErrorBanco("No pudimos cargar el contenido de esta lección. Revisa la conexión e inténtalo otra vez. Tu progreso no se ha borrado.");
    } finally { ocupado.current = false; if (montado.current) setAbriendo(false); }
  }

  return (
    <div style={estiloEtapa(seccion.etapaNumero)} className="min-h-dvh bg-(--e-claro)">
      {partida ? (
        <MotorLeccion
          key={intento}
          seccion={seccion}
          perfil={perfil}
          partida={partida}
          completadasPrevias={completadas}
          siguienteId={siguienteDe(seccion)}
          alReiniciar={() => empezar()}
        />
      ) : !etapa || !nodo || nodo.estado === "bloqueada" ? (
        <SeccionCerrada seccion={seccion} etapaAbierta={Boolean(etapa?.accesible)} />
      ) : (
        <Entrada
          seccion={seccion}
          etapaTitulo={tituloCorto(etapa.config)}
          completada={nodo.estado === "completada"}
          mejor={resumen.secciones[seccion.id]}
          enCurso={resumen.leccionEnCurso?.seccionId === seccion.id ? resumen.leccionEnCurso : null}
          avatarId={avatarId}
          alEmpezar={empezar}
          abriendo={abriendo}
          errorBanco={errorBanco}
        />
      )}
    </div>
  );
}

interface PropsEntrada {
  seccion: SeccionExtendida;
  etapaTitulo: string;
  completada: boolean;
  mejor: { mejor: number; total: number; intentos: number } | undefined;
  enCurso: { semilla: number; indice: number; aciertos: number; vidas: number } | null;
  avatarId: string;
  alEmpezar: (desde?: PartidaInicial) => void;
  abriendo: boolean;
  errorBanco: string;
}

function Entrada({ seccion, etapaTitulo, completada, mejor, enCurso, avatarId, alEmpezar, abriendo, errorBanco }: PropsEntrada) {
  const actividad = obtenerActividadCamino(seccion);
  const desglose = desgloseEjercicios(seccion);
  const estrellas = mejor ? estrellasPorAciertos(mejor.mejor, mejor.total) : 0;
  const [sinVoz, setSinVoz] = useState(false);

  function pronunciar(texto: string) {
    if (!leerEnVozAlta(texto)) setSinVoz(true);
  }

  return (
    <main className="mx-auto max-w-6xl px-5 pb-36 pt-6 sm:px-10 lg:pb-20">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 rounded-full py-2 pr-3 font-display font-bold text-tinta-suave hover:text-tinta"
      >
        <Icono nombre="flecha-izq" tamano={22} />
        Volver al camino
      </Link>

      <div className="mt-4 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
        <section>
          <div className="relative">
            <span
              aria-hidden
              className="numeros ancho-60 pointer-events-none absolute -left-1 -top-6 select-none font-display text-[clamp(9rem,24vw,16rem)] font-semibold leading-[0.8] text-(--e) mix-blend-multiply"
            >
              {seccion.numero}
            </span>
            <div className="relative pt-[clamp(5.5rem,13vw,9rem)]">
              <p className="numeros font-display text-lg font-bold text-tinta-suave">
                Etapa {seccion.etapaNumero}, {etapaTitulo}
              </p>
              <h1 className="ancho-85 mt-1 text-[clamp(2.08rem,3.72vw,2.85rem)] font-semibold">{seccion.titulo}</h1>
              <p className="mt-3 max-w-xl text-lg text-tinta-suave">{seccion.tema}</p>
              {tituloMision(seccion.etapaNumero,seccion.numero) && <div className="mt-4 rounded-2xl border border-linea bg-tarjeta px-4 py-3"><p className="text-xs font-bold uppercase tracking-wide text-tinta-suave">Misión final de la unidad</p><p className="mt-1 font-display font-bold">{tituloMision(seccion.etapaNumero,seccion.numero)}</p></div>}
            </div>
          </div>

          <ul className="mt-6 flex flex-wrap gap-2 text-[0.95rem] font-bold">
            <li className="inline-flex items-center gap-1.5 rounded-full bg-(--e) px-3 py-1.5 text-(--e-texto)">
              <Icono nombre={actividad.icono} tamano={17} />
              {actividad.etiqueta}
            </li>
            <li className="rounded-full bg-tarjeta px-3 py-1.5 shadow-plana">{seccion.habilidad}</li>
            <li className="rounded-full bg-tarjeta px-3 py-1.5 shadow-plana">Nivel {seccion.nivelIngles}</li>
            <li className="numeros inline-flex items-center gap-1.5 rounded-full bg-sol px-3 py-1.5">
              <Icono nombre="rayo" tamano={17} />
              {seccion.xp} XP
            </li>
          </ul>

          {!enCurso&&<GuiaTema seccion={seccion}/>}
          <details className="mt-6 rounded-2xl bg-tarjeta p-5 shadow-plana" open={!completada && !enCurso}>
            <summary className="cursor-pointer font-display text-lg font-semibold">Vocabulario y ejemplos</summary>
            <ul className="mt-3 divide-y divide-tinta/10">
              {seccion.vocabulario.slice(0, 5).map(v => <li key={v.ingles} className="py-3">
                <p className="font-semibold" lang="en">{v.ingles} <span className="font-normal text-tinta-suave">· {v.espanol}</span></p>
                <p className="text-sm text-tinta-suave" lang="en">{v.ejemplo}</p>
                <button type="button" className="mt-2 underline text-sm" onClick={() => leerEnVozAlta(v.ejemplo)}>Escuchar ejemplo</button>
              </li>)}
            </ul>
          </details>
          <div className="mt-8">
            <h2 className="text-xl font-semibold">Qué vas a hacer</h2>
            <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
              {desglose.map((d) => (
                <li key={d.tipo} className="numeros flex items-center gap-2 text-[1.05rem]">
                  <span className="grid size-9 place-items-center rounded-xl bg-tarjeta shadow-plana">
                    <Icono nombre={d.icono} tamano={19} />
                  </span>
                  <span>
                    <strong className="font-display">{d.cantidad}</strong> para {d.etiqueta.toLowerCase()}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[0.98rem] text-tinta-suave">
              Tienes {VIDAS_LECCION} vidas. Las actividades de escuchar y hablar se pueden saltar sin penalización.
            </p>
          </div>

          {mejor && (
            <p className="numeros mt-6 inline-flex items-center gap-2 rounded-2xl bg-tarjeta px-4 py-3 font-bold shadow-plana">
              <span className="flex text-sol-hondo" aria-label={`${estrellas} de 3 estrellas`}>
                {[0, 1, 2].map((i) => (
                  <Icono key={i} nombre="estrella" tamano={20} relleno={i < estrellas} grosor={1.8} />
                ))}
              </span>
              Tu mejor resultado: {mejor.mejor} de {mejor.total}
            </p>
          )}

          <div className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-tinta/5 bg-(--e-claro) px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:mt-10 lg:border-0 lg:bg-transparent lg:p-0">
            {errorBanco && <p role="alert" className="mb-3 text-error-hondo">{errorBanco}</p>}
            {abriendo && <p role="status" aria-live="polite" className="mb-3 text-sm text-tinta-suave">Preparando tus ejercicios…</p>}
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 [&>button]:max-sm:flex-1">
              {enCurso ? (
                <>
                  <Boton
                    tono="tinta"
                    tamano="lg"
                    icono="play"
                    disabled={abriendo}
                    onClick={() =>
                      alEmpezar({
                        semilla: enCurso.semilla,
                        indice: enCurso.indice,
                        aciertos: enCurso.aciertos,
                        vidas: enCurso.vidas,
                      })
                    }
                  >
                    {enCurso.indice >= 16 ? "Ver resultado pendiente" : `Seguir en la pregunta ${enCurso.indice + 1}`}
                  </Boton>
                  <Boton tono="papel" tamano="lg" disabled={abriendo} onClick={() => alEmpezar()}>
                    Empezar de cero
                  </Boton>
                </>
              ) : (
                <Boton tono="tinta" tamano="lg" icono={completada ? "recargar" : "play"} disabled={abriendo} onClick={() => alEmpezar()}>
                  {abriendo ? "Abriendo…" : completada ? "Repasar la sección" : "Empezar la sección"}
                </Boton>
              )}
            </div>
          </div>
        </section>

        <aside aria-labelledby="titulo-vocabulario" className="relative lg:pt-10">
          <Aguila
            personaje={avatarId}
            tamano={120}
            animo="atenta"
            decorativa
            className="absolute -top-16 right-4 z-[2] hidden sm:block lg:-top-6"
          />
          <div className="relative rounded-3xl bg-tarjeta p-6 shadow-plana sm:p-8">
            <h2 id="titulo-vocabulario" className="pr-28 text-2xl font-semibold">
              Palabras que vas a usar
            </h2>
            <p className="mt-1 text-[0.98rem] text-tinta-suave">Toca el altavoz para oír cómo suenan.</p>
            {sinVoz && (
              <p role="alert" className="mt-3 rounded-xl bg-sol-claro px-3 py-2 text-[0.95rem] font-bold">
                Este navegador no puede leer en voz alta.
              </p>
            )}
            <ul className="mt-5 divide-y-2 divide-dashed divide-tinta/10">
              {seccion.vocabulario.map((v) => (
                <li key={v.ingles} className="flex items-start gap-4 py-4 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => pronunciar(v.ingles)}
                    className={unir(
                      "tactil grid size-11 shrink-0 place-items-center rounded-xl bg-(--e) text-(--e-texto)",
                      "[--alto:4px] [--hondo:var(--e-hondo)]"
                    )}
                    aria-label={`Escuchar ${v.ingles}`}
                  >
                    <Icono nombre="volumen" tamano={21} />
                  </button>
                  <div className="min-w-0">
                    <p lang="en" className="font-display text-xl font-bold leading-tight">
                      {v.ingles}
                    </p>
                    <p className="text-tinta-suave">{v.espanol}</p>
                    {v.ejemplo && (
                      <p lang="en" className="mt-1 text-[0.95rem] text-tinta-tenue">
                        {v.ejemplo}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}

function SeccionCerrada({ seccion, etapaAbierta }: { seccion: SeccionExtendida; etapaAbierta: boolean }) {
  const puedeSaltar = !etapaAbierta && seccion.etapaNumero >= 2;
  return (
    <main className="mx-auto flex min-h-dvh max-w-4xl flex-col justify-center gap-8 px-6 py-16 sm:flex-row sm:items-center">
      <Aguila tamano={170} animo="atenta" decorativa />
      <div>
        <p className="font-display text-lg font-bold text-tinta-suave">
          Sección {seccion.numero} de la etapa {seccion.etapaNumero}
        </p>
        <h1 className="ancho-85 mt-1 text-[clamp(1.84rem,3.36vw,2.23rem)] font-semibold">Esta sección aún está cerrada.</h1>
        <p className="mt-3 max-w-lg text-lg text-tinta-suave">
          {etapaAbierta
            ? "Completa las secciones anteriores de esta etapa para llegar hasta aquí."
            : `Termina la etapa ${seccion.etapaNumero - 1} o aprueba la prueba de salto para abrir la etapa ${seccion.etapaNumero}.`}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {puedeSaltar && (
            <EnlaceBoton href={`/examen-salto/${seccion.etapaNumero}`} tono="etapa" tamano="lg" icono="saltar">
              Presentar la prueba de salto
            </EnlaceBoton>
          )}
          <EnlaceBoton href="/dashboard" tono={puedeSaltar ? "papel" : "tinta"} tamano="lg" icono="ruta">
            Volver al camino
          </EnlaceBoton>
        </div>
      </div>
    </main>
  );
}

function SeccionInexistente() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <Aguila tamano={140} animo="triste" decorativa />
      <h1 className="ancho-85 text-[clamp(1.84rem,3.36vw,2.23rem)] font-semibold">No encontramos esta sección.</h1>
      <p className="max-w-lg text-lg text-tinta-suave">
        Puede que el enlace esté incompleto. Desde el camino puedes abrir cualquier sección disponible.
      </p>
      <EnlaceBoton href="/dashboard" tono="tinta" tamano="lg" icono="ruta" className="self-start">
        Volver al camino
      </EnlaceBoton>
    </main>
  );
}

