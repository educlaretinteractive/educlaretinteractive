"use client";

import { tituloMision } from "@/lib/misionesCamino";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Boton } from "../Boton";
import { Icono } from "../Icono";
import { VidasLeccion } from "../GraficosProducto";
import { anotarRespuestaVerificable } from "@/lib/colaCaminoVerificado";
import { PremioSeccion } from "./PremioSeccion";
import { OrdenarPalabras, RelacionarPares } from "./ActividadesInteractivas";
import { escribirAlmacen } from "@/lib/almacen";
import { etapaQueSeAbre } from "@/lib/camino";
import { useAjustesClaret } from "@/lib/configuracion";
import {
  esRespuestaCorrecta,
  esErrataLeccion,
  normalizarRespuesta,
  type EjercicioExtendido,
  type SeccionExtendida,
} from "@/lib/contenidoExtendido";
import {
  crearReconocimiento,
  leerEnVozAlta,
  prepararIntento,
  registrarSeccion,
  type ReconocimientoVoz,
  type ResultadoSeccion,
} from "@/lib/leccion";
import { CLAVE_SECCIONES_COMPLETADAS, useEtapaDesbloqueada } from "@/lib/progreso";
import { registrarRespuestaCamino, sincronizarRespuestas } from "@/lib/cuaderno";
import { omitidosGuardados } from "@/lib/calidadLeccion";
import { descartarLeccionEnCurso, guardarLeccionEnCurso, limpiarLeccionTerminada, prepararFinLeccion, refrescarResumen, useEstadoGuardado } from "@/lib/resumen";
import { reproducirAcierto, reproducirError, reproducirRacha } from "@/lib/sonido";
import { unir } from "@/lib/tema";
import { perfilActual, usePerfil } from "@/lib/usePerfil";
import type { Perfil } from "@/lib/types";

export interface PartidaInicial {
  semilla: number;
  indice: number;
  aciertos: number;
  vidas: number;
  bancoPublicado?: EjercicioExtendido[];
}

type Marca = "bien" | "mal" | "salto" | "previa";
type Fase = "jugando" | "sinVidas" | "registrando" | "errorGuardado" | "terminada";

const CONSIGNA: Record<EjercicioExtendido["tipo"], string> = {
  opcion_multiple: "Elige la respuesta",
  escribir: "Escríbelo en inglés",
  escuchar: "Escucha y responde",
  hablar: "Dilo en voz alta",
};

const CONSIGNA_FORMATO: Record<NonNullable<EjercicioExtendido["formato"]>, string> = {
  traduccion: "Traduce al inglés", completar_traduccion: "Completa la traducción",
  ordenar: "Ordena las palabras", ordenar_traduccion: "Construye la traducción",
  leer_contexto: "Lee y elige el significado", elegir_hueco: "Selecciona la palabra que falta",
  significado: "Marca el significado correcto", pronunciar: "Pronuncia la oración",
  dictado: "Escribe lo que oyes", transcripcion: "¿Qué escuchas?",
  significado_audio: "Escucha y traduce", traduccion_oral: "Traduce en voz alta",
  pares: "Une las parejas", imagen: "Elige la imagen y la palabra",
};

function enunciadoDestacado(ejercicio: EjercicioExtendido) {
  const texto = ejercicio.enunciado;
  const palabra = ejercicio.destacado;
  const i = palabra ? texto.toLowerCase().indexOf(palabra.toLowerCase()) : -1;
  if (!palabra || i < 0) return texto;
  return <>{texto.slice(0,i)}<mark className="rounded bg-sol-claro px-1 text-tinta">{texto.slice(i,i+palabra.length)}</mark>{texto.slice(i+palabra.length)}</>;
}

const ELOGIOS = ["¡Bien hecho!", "¡Exacto!", "¡Así se dice!", "¡Perfecto!", "¡Eso es!", "¡Buena elección!", "¡Lo entendiste!", "¡Vas muy bien!", "¡Buen trabajo!", "¡Qué precisión!", "¡Frase correcta!", "¡Otro acierto!", "¡Buen avance!", "¡Muy claro!", "¡Excelente respuesta!"];

interface PropsMotor {
  seccion: SeccionExtendida;
  perfil: Perfil;
  partida: PartidaInicial;
  completadasPrevias: ReadonlySet<string>;
  siguienteId: string | null;
  alReiniciar: () => void;
}

export function MotorLeccion({
  seccion,
  perfil,
  partida,
  completadasPrevias,
  siguienteId,
  alReiniciar,
}: PropsMotor) {
  const router = useRouter();
  const reducir = useReducedMotion();
  const { setPerfil } = usePerfil();
  const [ajustes] = useAjustesClaret();
  const [etapaDesbloqueada, cambiarEtapa] = useEtapaDesbloqueada();

  const mision = !partida.bancoPublicado && partida.semilla >= 10000000000 && partida.semilla < 12147483648 ? tituloMision(seccion.etapaNumero,seccion.numero) : undefined;
  const ejercicios = useMemo(() => prepararIntento(seccion, partida.semilla, partida.bancoPublicado), [seccion, partida.semilla, partida.bancoPublicado]);
  const [indice, setIndice] = useState(() => Math.min(partida.indice, ejercicios.length));
  const [aciertos, setAciertos] = useState(partida.aciertos);
  const [vidas, setVidas] = useState(partida.vidas);
  const [saltados, setSaltados] = useState(() => omitidosGuardados(partida.indice, partida.aciertos, partida.vidas));
  const guardado = useEstadoGuardado();
  const [marcas, setMarcas] = useState<Marca[]>(() => Array.from({ length: partida.indice }, () => "previa"));
  const [respuesta, setRespuesta] = useState("");
  const [resultado, setResultado] = useState<boolean | null>(null);
  const [fase, setFase] = useState<Fase>(partida.vidas <= 0 ? "sinVidas" : "jugando");
  const [premio, setPremio] = useState<ResultadoSeccion | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [escuchando, setEscuchando] = useState(false);
  const [confirmarSalida, setConfirmarSalida] = useState(false);
  const reconocimiento = useRef<ReconocimientoVoz | null>(null);
  const vozGeneracion = useRef(0);

  const ejercicio = ejercicios[indice];
  const total = ejercicios.length;

  // Lee el audio al llegar a un ejercicio de escucha, si el alumno lo permite.
  useEffect(() => {
    if (fase !== "jugando" || !ejercicio || ejercicio.tipo !== "escuchar" || !ajustes.audio) return;
    const t = window.setTimeout(() => leerEnVozAlta(ejercicio.audioTexto ?? ejercicio.respuestaCorrecta), 350);
    return () => window.clearTimeout(t);
  }, [ejercicio, fase, ajustes.audio]);

  const cancelarVoz = useCallback(() => {
    vozGeneracion.current++;
    const anterior = reconocimiento.current;
    reconocimiento.current = null;
    try { anterior?.stop(); } catch {}
  }, []);
  useEffect(() => () => cancelarVoz(), [cancelarVoz]);
  useEffect(() => { cancelarVoz(); setEscuchando(false); }, [indice, fase, cancelarVoz]);
  useEffect(()=>{const sync=()=>void sincronizarRespuestas(perfil.id);window.addEventListener("online",sync);return()=>window.removeEventListener("online",sync);},[perfil.id]);

  const finalizar = useCallback(
    async (aciertosFinal: number, saltadosFinal: number) => {
      setFase("registrando");
      setAviso(null);
      let r:ResultadoSeccion;
      try {
        if(perfilActual()?.id!==perfil.id)throw new Error("Cuenta cambiada");
        await prepararFinLeccion();
        r = await registrarSeccion(perfil.id, seccion, partida.semilla);
        if(perfilActual()?.id!==perfil.id)throw new Error("Cuenta cambiada");
      } catch (error) {
        setAviso(error instanceof Error ? error.message : "No pudimos confirmar tus puntos.");
        setFase("errorGuardado");
        return;
      }
      limpiarLeccionTerminada(perfil.id);

      if (r.xpTotal !== null) {
        const xpTotal = r.xpTotal;
        setPerfil((p) =>
          p
            ? {
                ...p,
                xp_total: xpTotal,
                nivel: r.nivel ?? p.nivel,
                racha_dias: r.racha ?? p.racha_dias,
                diamanticos: r.diamanticosTotal ?? p.diamanticos,
                congelantes_racha: r.congelantes ?? p.congelantes_racha,
              }
            : p
        );
      } else if (r.origen === "local" && r.xpGanado > 0) {
        setPerfil((p) =>
          p
            ? { ...p, xp_total: p.xp_total + r.xpGanado, nivel: 1 + Math.floor((p.xp_total + r.xpGanado) / 100) }
            : p
        );
      }

      const lista = r.completadas ?? [...completadasPrevias, seccion.id];
      if (r.completadas) escribirAlmacen(CLAVE_SECCIONES_COMPLETADAS, r.completadas);
      const abre = etapaQueSeAbre(seccion, new Set(lista));
      if (abre && abre > etapaDesbloqueada) cambiarEtapa(abre);

      void refrescarResumen();
      setPremio(r);
      setFase("terminada");
    },
    [total, perfil.id, seccion, partida.semilla, setPerfil, completadasPrevias, etapaDesbloqueada, cambiarEtapa]
  );

  // Cada ejercicio avanza una sola vez, aunque dos eventos lleguen en el mismo instante:
  // así la sección nunca se registra dos veces (el componente se remonta al repetir).
  const ultimoAvance = useRef(-1);
  const avanzar = useCallback(
    (aciertosAhora: number, saltadosAhora: number) => {
      if (ultimoAvance.current === indice) return;
      ultimoAvance.current = indice;
      cancelarVoz();
      const siguiente = indice + 1;
      setRespuesta("");
      setResultado(null);
      setAviso(null);
      if (siguiente >= total) {
        setIndice(siguiente);
        void finalizar(aciertosAhora, saltadosAhora);
        return;
      }
      setIndice(siguiente);

    },
    [indice, total, finalizar, cancelarVoz]
  );

  const seguidas = useRef(0);
  const ultimaCorreccion = useRef(-1);

  const comprobar = useCallback(() => {
    if (!ejercicio || resultado !== null || !respuesta.trim() || fase !== "jugando" || ultimaCorreccion.current === indice) return;
    ultimaCorreccion.current = indice;
    cancelarVoz(); setEscuchando(false);
    const correcto = esRespuestaCorrecta(ejercicio, respuesta);
    anotarRespuestaVerificable(perfil.id,seccion.id,partida.semilla,indice,respuesta);
    void registrarRespuestaCamino({usuario_id:perfil.id,seccion_id:seccion.id,semilla:partida.semilla,posicion:indice,ejercicio,resultado:correcto?"correcta":"incorrecta",respuesta:correcto||ejercicio.tipo==="hablar"?null:respuesta.slice(0,1000)}).catch(()=>{});
    void guardarLeccionEnCurso({ seccionId: seccion.id, semilla: partida.semilla, indice: indice + 1,
      aciertos: aciertos + Number(correcto), vidas: vidas - Number(!correcto) },perfil.id);
    setResultado(correcto);
    setMarcas((m) => [...m, correcto ? "bien" : "mal"]);
    if (correcto) {
      setAciertos((a) => a + 1);
      seguidas.current += 1;
      if (ajustes.sonido) (seguidas.current >= 3 ? () => reproducirRacha(seguidas.current - 3) : reproducirAcierto)();
    } else {
      setVidas((v) => v - 1);
      seguidas.current = 0;
      if (ajustes.sonido) reproducirError();
    }
  }, [ejercicio, resultado, respuesta, fase, ajustes.sonido, seccion.id, partida.semilla, indice, aciertos, vidas, perfil.id, cancelarVoz]);

  const continuar = useCallback(() => {
    if (resultado === null) return;
    if (vidas <= 0) {
      setFase("sinVidas");
      void descartarLeccionEnCurso(perfil.id);
      return;
    }
    avanzar(aciertos, saltados);
  }, [resultado, vidas, avanzar, aciertos, saltados, perfil.id]);

  const saltar = useCallback(() => {
    if (resultado !== null || fase !== "jugando" || ultimaCorreccion.current === indice) return;
    ultimaCorreccion.current = indice;
    cancelarVoz();
    if(ejercicio)anotarRespuestaVerificable(perfil.id,seccion.id,partida.semilla,indice,null);
    if(ejercicio)void registrarRespuestaCamino({usuario_id:perfil.id,seccion_id:seccion.id,semilla:partida.semilla,posicion:indice,ejercicio,resultado:"omitida",respuesta:null}).catch(()=>{});
    setMarcas((m) => [...m, "salto"]);
    setSaltados((s) => s + 1);
    void guardarLeccionEnCurso({ seccionId: seccion.id, semilla: partida.semilla, indice: indice + 1, aciertos, vidas },perfil.id);
    avanzar(aciertos, saltados + 1);
  }, [resultado, fase, avanzar, aciertos, saltados, vidas, indice, partida.semilla, seccion.id, ejercicio, perfil.id]);

  // Teclado: 1-4 eligen opción, Enter comprueba o continúa.
  const teclado = useRef<(e: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    teclado.current = (e: KeyboardEvent) => {
      if (fase !== "jugando" || confirmarSalida) return;
      const destino = e.target as HTMLElement | null;
      const escribiendo = destino?.tagName === "TEXTAREA" || destino?.tagName === "INPUT";
      if (e.key === "Enter" && !e.shiftKey) {
        // Enter sobre un botón o enlace ya lo activa el navegador (p. ej. «Continuar», que
        // recibe el foco): repetir la acción aquí la ejecutaba dos veces. En una opción,
        // Enter comprueba, así que se cancela el clic nativo que solo la volvería a elegir.
        const control = destino?.closest("button, a");
        if (control && control.getAttribute("role") !== "radio") return;
        if (control || (escribiendo && resultado === null)) e.preventDefault();
        if (resultado === null) comprobar();
        else continuar();
        return;
      }
      if (!escribiendo && resultado === null && ejercicio?.opciones) {
        const n = Number(e.key);
        if (n >= 1 && n <= ejercicio.opciones.length) setRespuesta(ejercicio.opciones[n - 1]);
      }
    };
  });
  useEffect(() => {
    const manejar = (e: KeyboardEvent) => teclado.current(e);
    window.addEventListener("keydown", manejar);
    return () => window.removeEventListener("keydown", manejar);
  }, []);

  function escuchar(lento: boolean) {
    if (!ejercicio) return;
    const ok = leerEnVozAlta(ejercicio.audioTexto ?? ejercicio.respuestaCorrecta, lento);
    if (!ok) setAviso("Este navegador no puede leer en voz alta. Puedes saltar la actividad sin penalización.");
  }

  function hablar() {
    if (escuchando) {
      reconocimiento.current?.stop();
      return;
    }
    const generacion = ++vozGeneracion.current;
    const vigente = () => vozGeneracion.current === generacion;
    const r = crearReconocimiento(
      (texto) => { if (vigente()) setRespuesta(texto); },
      () => { if (vigente()) setAviso("No pudimos usar el micrófono. Revisa el permiso o salta la actividad sin penalización."); },
      () => { if (vigente()) setEscuchando(false); }
    );
    if (!r) {
      setAviso("Este navegador no reconoce voz. Puedes saltar la actividad sin penalización.");
      return;
    }
    reconocimiento.current = r;
    setAviso(null);
    setEscuchando(true);
    try {
      r.start();
    } catch {
      setEscuchando(false);
      setAviso("No pudimos iniciar el micrófono. Puedes saltar la actividad sin penalización.");
    }
  }

  if (fase === "terminada" && premio) {
    return (
      <PremioSeccion
        seccion={seccion}
        premio={premio}
        aciertos={premio.aciertosVerificados}
        total={premio.totalVerificado}
        siguienteId={siguienteId}
        alRepetir={alReiniciar}
      />
    );
  }

  if (fase === "sinVidas") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-6 py-16 sm:flex-row sm:items-center">
        <Aguila tamano={170} animo="triste" decorativa />
        <div>
          <h1 className="ancho-85 text-[clamp(1.92rem,3.6vw,2.36rem)] font-semibold">Te quedaste sin vidas.</h1>
          <p className="mt-3 max-w-md text-lg text-tinta-suave">
            Acertaste {aciertos} antes de caer. Vuelve a empezar: los ejercicios y las opciones salen en otro orden.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Boton tono="etapa" tamano="lg" icono="recargar" onClick={alReiniciar}>
              Intentar de nuevo
            </Boton>
            <Boton tono="papel" tamano="lg" onClick={() => router.push("/dashboard")}>
              Volver al camino
            </Boton>
            <Boton tono="papel" tamano="lg" onClick={() => router.push("/dashboard#cuaderno")}>Repasar mis errores sin perder vidas</Boton>
          </div>
        </div>
      </main>
    );
  }

  if (!ejercicio) return <main className="mx-auto grid min-h-dvh max-w-lg content-center gap-5 p-6">
    <h1 className="font-display text-3xl font-semibold">Terminaste las preguntas</h1>
    <p role={fase==="errorGuardado"?"alert":undefined}>{fase==="errorGuardado"?(aviso??"No pudimos guardar tu progreso. Comprueba tu conexión y vuelve a intentarlo."):"Confirma el resultado para registrar tu progreso."}</p>
    <Boton tono="etapa" disabled={fase === "registrando"} onClick={() => void finalizar(aciertos, saltados)}>{fase === "registrando" ? "Guardando…" : "Ver resultado"}</Boton>
    {fase==="errorGuardado"&&<Boton tono="papel" onClick={alReiniciar}>Empezar otro intento</Boton>}
  </main>;

  const correcta = ejercicio.respuestaCorrecta;
  const animo = resultado === true ? "celebra" : resultado === false ? "triste" : "atenta";

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Barra superior: salir, progreso de 16 marcas y vidas */}
      <header className="sticky top-0 z-30 bg-(--e-claro)/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-4 sm:gap-4 sm:px-8">
          <button
            type="button"
            onClick={() => setConfirmarSalida(true)}
            className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-tinta/10"
            aria-label="Salir de la lección"
          >
            <Icono nombre="x" tamano={24} grosor={2.6} />
          </button>
          <ol className="flex min-w-0 flex-1 gap-0.5 sm:gap-1" aria-label={`Pregunta ${indice + 1} de ${total}`}>
            {ejercicios.map((ej, i) => {
              const marca = marcas[i];
              return (
                <li
                  key={ej.id}
                  className={unir(
                    "h-3 flex-1 rounded-full transition-colors duration-300",
                    marca === "bien" || marca === "previa"
                      ? "bg-(--e)"
                      : marca === "mal"
                        ? "bg-error"
                        : marca === "salto"
                          ? "bg-tinta-tenue/40"
                          : i === indice
                            ? "bg-tinta/25"
                            : "bg-tinta/10"
                  )}
                />
              );
            })}
          </ol>
          <VidasLeccion vidas={vidas} />
        </div>
        <p role="status" className="px-4 pb-2 text-center text-xs text-tinta-suave">
          {guardado === "guardando" ? "Sincronizando progreso…" : guardado === "pendiente" ? "Guardado en este dispositivo · pendiente de sincronizar" : guardado === "error" ? "No se pudo guardar. Revisa la conexión antes de salir." : "Progreso guardado"}
        </p>
      </header>

      <main className="mx-auto grid grid-cols-1 w-full max-w-6xl flex-1 gap-8 px-4 pb-48 pt-6 sm:px-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14 lg:pt-12">
        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={ejercicio.id}
            initial={reducir ? { opacity: 0 } : { opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reducir ? { opacity: 0 } : { opacity: 0, x: -40 }}
            transition={{ type: "spring", stiffness: 300, damping: 32 }}
            className="grid grid-cols-1 gap-8 lg:col-span-2 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14"
          >
            <div className="lg:pt-6">
              {mision && <p className="mb-2 text-sm font-bold text-tinta-suave">Misión final · {mision}</p>}
              <p className="numeros font-display text-lg font-bold text-tinta-suave">
                {ejercicio.formato ? CONSIGNA_FORMATO[ejercicio.formato] : CONSIGNA[ejercicio.tipo]}{" "}
                <span className="text-tinta-tenue">
                  ({indice + 1} de {total})
                </span>
              </p>
              {ejercicio.enunciado.includes("\n\n")&&<p lang="en" className="mt-3 rounded-2xl bg-tarjeta p-4 text-base leading-relaxed sm:text-lg">{ejercicio.enunciado.split("\n\n")[0]}</p>}
              <h1 className="ancho-90 mt-3 text-[clamp(1.52rem,2.58vw,1.98rem)] font-semibold leading-[1.02] whitespace-pre-line">
                {ejercicio.enunciado.includes("\n\n")?ejercicio.enunciado.split("\n\n")[1]:enunciadoDestacado(ejercicio)}
              </h1>
              {ejercicio.contexto && (
                <p className="mt-5 flex max-w-xl flex-wrap items-center gap-x-2 gap-y-1 text-[0.92rem] text-tinta-tenue">
                  <span className="rounded-md bg-tinta/[0.07] px-2 py-1 font-display text-[0.8rem] font-semibold text-tinta-suave">
                    Tema de la sección
                  </span>
                  {ejercicio.contexto}
                </p>
              )}
              <div className="mt-8 hidden lg:block">
                <Aguila tamano={132} animo={animo} decorativa />
              </div>
            </div>

            <div className="flex flex-col justify-center gap-5">
              {(ejercicio.tipo === "escuchar" || (ejercicio.tipo === "hablar" && ejercicio.formato !== "traduccion_oral")) && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => escuchar(false)}
                    className="tactil grid size-20 place-items-center rounded-[1.25rem] bg-(--e) text-(--e-texto) [--alto:6px] [--hondo:var(--e-hondo)]"
                    aria-label="Escuchar"
                  >
                    <Icono nombre="volumen" tamano={38} />
                  </button>
                  <button
                    type="button"
                    onClick={() => escuchar(true)}
                    className="tactil grid size-14 place-items-center rounded-2xl bg-tarjeta text-tinta"
                    aria-label="Escuchar más despacio"
                  >
                    <Icono nombre="reloj" tamano={24} />
                  </button>
                  <p className="text-[0.95rem] font-bold text-tinta-suave">
                    {ejercicio.tipo === "hablar"
                      ? "Escucha cómo suena y repítelo."
                      : "Puedes oírlo las veces que quieras."}
                  </p>
                </div>
              )}

              {ejercicio.fichas ? (
                <OrdenarPalabras key={ejercicio.id} ejercicio={ejercicio} bloqueado={resultado !== null} alCambiar={setRespuesta} />
              ) : ejercicio.pares ? (
                <RelacionarPares key={ejercicio.id} ejercicio={ejercicio} bloqueado={resultado !== null} alCambiar={setRespuesta} />
              ) : ejercicio.opciones && ejercicio.tipo !== "hablar" ? (
                <div role="radiogroup" aria-label="Opciones" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {ejercicio.opciones.map((opcion, i) => {
                    const elegida = respuesta === opcion;
                    const esLaCorrecta =
                      resultado !== null && normalizarRespuesta(opcion) === normalizarRespuesta(correcta);
                    const estado =
                      resultado === null
                        ? elegida
                          ? "elegida"
                          : "normal"
                        : esLaCorrecta
                          ? "correcta"
                          : elegida
                            ? "fallida"
                            : "apagada";
                    return (
                      <motion.div
                        key={opcion}
                        animate={
                          reducir
                            ? undefined
                            : estado === "fallida"
                              ? { x: [0, -9, 8, -5, 3, 0] }
                              : estado === "correcta"
                                ? { scale: [1, 1.06, 1] }
                                : estado === "elegida"
                                  ? { scale: [1, 0.97, 1.02, 1] }
                                  : { x: 0, scale: 1 }
                        }
                        transition={{ duration: 0.38 }}
                      >
                        <button
                          type="button"
                          role="radio"
                          aria-checked={elegida}
                          disabled={resultado !== null}
                          onClick={() => setRespuesta(opcion)}
                          className={unir(
                            "tactil flex min-h-[4.25rem] w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-[1.12rem] font-bold disabled:cursor-default",
                            estado === "normal" && "bg-tarjeta text-tinta",
                            estado === "elegida" &&
                              "bg-cobalto-claro text-tinta ring-[3px] ring-inset ring-cobalto [--hondo:var(--color-cobalto)]",
                            estado === "correcta" && "bg-menta text-tinta [--hondo:var(--color-menta-hondo)]",
                            estado === "fallida" && "bg-error text-white [--hondo:var(--color-error-hondo)]",
                            estado === "apagada" && "bg-tarjeta text-tinta-tenue opacity-70"
                          )}
                        >
                          <span
                            className={unir(
                              "numeros grid size-8 shrink-0 place-items-center rounded-lg text-[0.95rem]",
                              estado === "normal" || estado === "apagada" ? "bg-papel" : "bg-white/40"
                            )}
                          >
                            {i + 1}
                          </span>
                          {ejercicio.imagenes?.[opcion] && <span aria-hidden="true" className="text-4xl leading-none">{ejercicio.imagenes[opcion]}</span>}
                          <span lang={ejercicio.idiomaOpciones ?? (ejercicio.formato === "significado" || ejercicio.formato === "leer_contexto" || ejercicio.formato === "significado_audio" ? "es" : "en")} className="flex-1">
                            {opcion}
                          </span>
                          {estado === "correcta" && <Icono nombre="check" tamano={24} grosor={3} />}
                          {estado === "fallida" && <Icono nombre="x" tamano={22} grosor={3} />}
                        </button>
                      </motion.div>
                    );
                  })}
                </div>
              ) : ejercicio.tipo === "hablar" ? (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={hablar}
                    disabled={resultado !== null}
                    aria-pressed={escuchando}
                    className={unir(
                      "tactil flex w-full items-center gap-4 rounded-[1.25rem] px-5 py-5 text-left [--alto:6px]",
                      escuchando
                        ? "bg-coral text-tinta [--hondo:var(--color-coral-hondo)]"
                        : "bg-tinta text-white [--hondo:#070826]"
                    )}
                  >
                    <span className="relative grid size-14 shrink-0 place-items-center rounded-full bg-white/15">
                      {escuchando && <span className="absolute inset-0 animate-latido rounded-full bg-white/40" />}
                      <Icono nombre="microfono" tamano={30} />
                    </span>
                    <span>
                      <span className="block font-display text-xl font-bold">
                        {escuchando ? "Te escucho…" : respuesta ? "Grabar otra vez" : "Toca y habla"}
                      </span>
                      <span className="block text-[0.95rem] opacity-80">
                        {escuchando ? "Toca de nuevo para terminar." : "Di la frase completa en inglés."}
                      </span>
                    </span>
                  </button>
                  {respuesta && (
                    <p className="rounded-2xl bg-tarjeta px-5 py-4 shadow-plana">
                      <span className="block text-[0.85rem] font-bold text-tinta-suave">Te escuchamos decir</span>
                      <span lang="en" className="font-display text-xl font-bold">
                        {respuesta}
                      </span>
                    </p>
                  )}
                </div>
              ) : (
                <label className="block">
                  <span className="mb-2 block font-bold text-tinta-suave">Tu respuesta en inglés</span>
                  <textarea
                    value={respuesta}
                    onChange={(e) => setRespuesta(e.target.value)}
                    disabled={resultado !== null}
                    rows={2}
                    lang="en"
                    autoCapitalize="off"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Escribe aquí"
                    className={unir(
                      "w-full resize-none rounded-2xl bg-tarjeta px-5 py-4 font-display text-[1.45rem] font-bold shadow-suave outline-none ring-[3px] transition-shadow placeholder:font-sans placeholder:text-[1.1rem] placeholder:font-normal placeholder:text-tinta-tenue",
                      resultado === true
                        ? "ring-menta"
                        : resultado === false
                          ? "ring-error"
                          : "ring-transparent focus:ring-(--e)"
                    )}
                  />
                </label>
              )}

              {aviso && (
                <p role="alert" className="rounded-2xl bg-sol-claro px-4 py-3 text-[0.98rem] font-bold">
                  {aviso}
                </p>
              )}
            </div>
          </motion.section>
        </AnimatePresence>
      </main>

      {/* Barra de acción y hoja de corrección */}
      <div className="fixed inset-x-0 bottom-0 z-40">
        <AnimatePresence initial={false} mode="wait">
          {resultado === null ? (
            <motion.div
              key="comprobar"
              initial={reducir ? { opacity: 0 } : { y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reducir ? { opacity: 0 } : { y: 40, opacity: 0 }}
              className="border-t-2 border-tinta/5 bg-(--e-claro)"
            >
              <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8">
                {ejercicio.saltable ? (
                  <button
                    type="button"
                    onClick={saltar}
                    className="font-display font-bold text-tinta-suave underline underline-offset-4 hover:text-tinta"
                  >
                    {ejercicio.tipo === "hablar" ? "Ahora no puedo hablar" : "Ahora no puedo escuchar"}
                  </button>
                ) : (
                  <span />
                )}
                <Boton tono="etapa" tamano="lg" onClick={comprobar} disabled={!respuesta.trim() || fase !== "jugando"}>
                  Comprobar
                </Boton>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="correccion"
              role="status"
              initial={reducir ? { opacity: 0 } : { y: "100%" }}
              animate={{ y: 0, opacity: 1 }}
              exit={reducir ? { opacity: 0 } : { y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              className={unir("rounded-t-3xl shadow-alta", resultado ? "bg-menta-claro" : "bg-error-claro")}
            >
              <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-end sm:justify-between sm:px-8">
                <div className="flex items-start gap-4">
                  <span
                    className={unir(
                      "grid size-14 shrink-0 place-items-center rounded-full",
                      resultado ? "bg-menta text-tinta" : "bg-error text-white"
                    )}
                  >
                    <Icono nombre={resultado ? "check" : "x"} tamano={30} grosor={3} />
                  </span>
                  <div className="max-w-2xl">
                    <p className="font-display text-2xl font-semibold">
                      {resultado && esErrataLeccion(ejercicio, respuesta) ? "¡Casi perfecto! Una letra de más." : resultado ? ELOGIOS[(indice + seccion.numero + seccion.etapaNumero) % ELOGIOS.length] : "Casi. Así era:"}
                    </p>
                    {(!resultado || esErrataLeccion(ejercicio, respuesta)) && (
                      <p lang="en" className="mt-1 font-display text-xl font-bold text-error-hondo">
                        {correcta}
                      </p>
                    )}
                    <p className="mt-1 text-[1.02rem] text-tinta-suave">{ejercicio.explicacion}</p>
                  </div>
                </div>
                <Boton
                  tono={resultado ? "menta" : "error"}
                  tamano="lg"
                  onClick={continuar}
                  autoFocus
                  className="shrink-0"
                  disabled={fase !== "jugando"}
                >
                  {vidas <= 0 ? "Ver resultado" : indice + 1 >= total ? "Terminar" : "Continuar"}
                </Boton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {fase === "registrando" && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-(--e-claro)/80 backdrop-blur-sm" role="status">
          <div className="flex items-center gap-4">
            <Aguila tamano={96} flotando animo="feliz" decorativa />
            <p className="font-display text-2xl font-bold">Guardando tu progreso…</p>
          </div>
        </div>
      )}

      <AnimatePresence>
        {confirmarSalida && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-end bg-tinta/40 p-4 sm:place-items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="titulo-salida"
              initial={reducir ? undefined : { y: 30, scale: 0.98 }}
              animate={{ y: 0, scale: 1 }}
              className="w-full max-w-md rounded-[1.25rem] bg-tarjeta p-6 shadow-alta"
            >
              <h2 id="titulo-salida" className="text-2xl font-semibold">
                ¿Salir de la lección?
              </h2>
              <p className="mt-2 text-tinta-suave">
                {guardado === "error" ? "No se ha podido guardar el avance. Te recomendamos seguir aquí hasta que vuelva la conexión." : guardado === "guardado" ? "Podrás retomar tu avance desde cualquier dispositivo." : "Tu avance está pendiente de sincronización; retómalo desde este dispositivo."}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Boton tono="etapa" onClick={() => setConfirmarSalida(false)} autoFocus>
                  Seguir aquí
                </Boton>
                <Boton tono="papel" onClick={() => router.push("/dashboard")}>
                  Salir al camino
                </Boton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

