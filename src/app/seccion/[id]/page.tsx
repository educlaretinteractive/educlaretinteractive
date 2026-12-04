"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { usePerfil } from "@/lib/usePerfil";
import { useAlmacen } from "@/lib/almacen";
import { CLAVE_SECCIONES_COMPLETADAS } from "@/lib/progreso";
import {
  marcarXpPendiente,
  perfilConXpPendiente,
  quitarXpPendiente,
} from "@/lib/xpPendiente";
import {
  DIAMANTICOS_POR_SECCION,
  registrarDiamanticoLocal,
  sincronizarMoneda,
  useInventario,
} from "@/lib/tienda";
import Header from "@/components/Header";
import { BarraProgreso, Boton, Etiqueta, Icono, MascotaClaret, Tarjeta } from "@/components/ui";
import {
  esIdSeccionValido,
  esRespuestaCorrecta,
  normalizarRespuesta,
  obtenerSeccion,
  obtenerSecciones,
  type EjercicioExtendido,
  type SeccionExtendida,
  type TipoEjercicioExtendido,
} from "@/lib/contenidoExtendido";

const LISTA_SECCIONES_VACIA: string[] = [];

function parsearSeccionesCompletadas(raw: string): string[] {
  try {
    const valor: unknown = JSON.parse(raw);
    if (!Array.isArray(valor)) return LISTA_SECCIONES_VACIA;
    return valor.filter(
      (item): item is string => typeof item === "string" && esIdSeccionValido(item)
    );
  } catch {
    return LISTA_SECCIONES_VACIA;
  }
}

const ETIQUETA_TIPO: Record<TipoEjercicioExtendido, string> = {
  opcion_multiple: "Elige la respuesta",
  escribir: "Escribe en inglÃ©s",
  escuchar: "Escucha y responde",
  hablar: "Habla en inglÃ©s",
};

interface EventoVoz {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface ReconocimientoVoz {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((evento: EventoVoz) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type ConstructorReconocimiento = new () => ReconocimientoVoz;
type VentanaConVoz = Window & {
  SpeechRecognition?: ConstructorReconocimiento;
  webkitSpeechRecognition?: ConstructorReconocimiento;
};

interface DatosSeccionRemotos {
  es_nueva?: boolean | null;
  xp_ganado?: number | null;
  xp_total?: number | null;
  nivel?: number | null;
  racha_dias?: number | null;
  diamanticos_ganados?: number | null;
  diamanticos_total?: number | null;
  congelantes_racha?: number | null;
  congelante_usado?: boolean | null;
  secciones_completadas?: string[] | null;
}

function numeroValido(valor: unknown): number | null {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : null;
}

function crearPrngLocal(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado += 0x6d2b79f5;
    let valor = estado;
    valor = Math.imul(valor ^ (valor >>> 15), valor | 1);
    valor ^= valor + Math.imul(valor ^ (valor >>> 7), valor | 61);
    return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296;
  };
}

function mezclarLocal<T>(elementos: readonly T[], prng: () => number): T[] {
  const copia = [...elementos];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(prng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Mezcla ejercicios y opciones en cada intento para evitar aprenderlos de memoria. */
function prepararIntento(seccion: SeccionExtendida, semilla = Date.now()): EjercicioExtendido[] {
  const prng = crearPrngLocal(semilla);
  return mezclarLocal(seccion.ejercicios, prng).map((ejercicio) =>
    ejercicio.opciones
      ? { ...ejercicio, opciones: mezclarLocal(ejercicio.opciones, prng) }
      : ejercicio
  );
}

function ContenidoSeccion() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const idValido = typeof id === "string" && id.length > 0 && esIdSeccionValido(id);
  // Generador local: no hacemos llamadas a Supabase para ids no vÃ¡lidos.
  const seccion = idValido ? obtenerSeccion(id) : undefined;

  if (!seccion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-duo-panel px-4 dark:bg-[#08090D]">
        <Tarjeta className="w-full max-w-md space-y-4 text-center">
          <Icono nombre="x" className="mx-auto h-10 w-10 text-duo-red" />
          <p className="text-sm font-bold text-duo-ink dark:text-white">
            {idValido ? "No encontramos esa secciÃ³n." : "Enlace de secciÃ³n no vÃ¡lido."}
          </p>
          <Boton onClick={() => router.push("/dashboard")}>Volver al camino</Boton>
        </Tarjeta>
      </div>
    );
  }

  return <Leccion key={seccion.id} seccion={seccion} />;
}

function Leccion({ seccion }: { seccion: SeccionExtendida }) {
  const router = useRouter();
  const { perfil, setPerfil, cargando } = usePerfil("estudiante");
  const [completadas, guardarCompletadas] = useAlmacen<string[]>(
    CLAVE_SECCIONES_COMPLETADAS,
    LISTA_SECCIONES_VACIA,
    parsearSeccionesCompletadas
  );

  const [indice, setIndice] = useState(0);
  const [respuesta, setRespuesta] = useState("");
  const [resultado, setResultado] = useState<boolean | null>(null);
  const [aciertos, setAciertos] = useState(0);
  const [vidas, setVidas] = useState(5);
  const [sinVidas, setSinVidas] = useState(false);
  const [intento, setIntento] = useState(1);
  const [ejercicios, setEjercicios] = useState<EjercicioExtendido[]>(() =>
    prepararIntento(seccion)
  );
  const [xpGanado, setXpGanado] = useState(0);
  const [finalizado, setFinalizado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [hablando, setHablando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensajeXP, setMensajeXP] = useState<string | null>(null);
  const [diamanticosGanados, setDiamanticosGanados] = useState(0);
  const [congelanteUsado, setCongelanteUsado] = useState(false);
  const [inventario, setInventario] = useInventario(perfil?.id);
  const finalizando = useRef(false);
  const reducir = useReducedMotion();

  const ejercicio = ejercicios[indice];
  const terminado = finalizado || indice >= ejercicios.length;
  const progreso = terminado ? 100 : ((indice + 1) / Math.max(1, ejercicios.length)) * 100;
  const idsCompletados =
    finalizado && !completadas.includes(seccion.id)
      ? [...completadas, seccion.id]
      : completadas;
  const seccionesEtapa = obtenerSecciones(seccion.etapaNumero);
  const completadasEtapa = seccionesEtapa.filter((s) => idsCompletados.includes(s.id)).length;
  const siguienteSeccion = seccionesEtapa.find((s) => s.numero === seccion.numero + 1);
  const siguienteDesbloqueada = Boolean(
    siguienteSeccion && siguienteSeccion.numero <= completadasEtapa + 1
  );

  function registrarResultado(correcto: boolean) {
    setResultado(correcto);
    if (correcto) {
      setAciertos((n) => n + 1);
      return;
    }
    const vidasRestantes = vidas - 1;
    setVidas(vidasRestantes);
    if (vidasRestantes <= 0) setSinVidas(true);
  }

  function comprobar() {
    const actual = ejercicios[indice];
    if (!actual || respuesta.trim().length === 0) return;
    registrarResultado(esRespuestaCorrecta(actual, normalizarRespuesta(respuesta)));
  }

  function reiniciar() {
    const siguienteIntento = intento + 1;
    setIntento(siguienteIntento);
    setEjercicios(prepararIntento(seccion, Date.now() + siguienteIntento * 7919));
    setIndice(0);
    setRespuesta("");
    setResultado(null);
    setAciertos(0);
    setVidas(5);
    setSinVidas(false);
    setXpGanado(0);
    setFinalizado(false);
    setEnviando(false);
    setHablando(false);
    setError(null);
    setMensajeXP(null);
    finalizando.current = false;
  }

  function siguiente() {
    if (sinVidas) return;
    setRespuesta("");
    setResultado(null);
    setError(null);
    setIndice((i) => Math.min(i + 1, ejercicios.length));
    if (indice + 1 >= ejercicios.length) void finalizar();
  }

  async function finalizar() {
    if (sinVidas || finalizando.current || !perfil) return;
    finalizando.current = true;
    setFinalizado(true);
    if (!completadas.includes(seccion.id)) {
      guardarCompletadas([...completadas, seccion.id]);
    }

    setEnviando(true);
    let datos: unknown = null;
    let rpcError: unknown = null;
    try {
      const respuesta = await supabase.rpc("registrar_seccion_extendida", {
        p_seccion_id: seccion.id,
        p_aciertos: aciertos,
        p_total: ejercicios.length,
        p_xp: seccion.xp,
      });
      datos = respuesta.data;
      rpcError = respuesta.error;
    } catch (error) {
      rpcError = error;
    }
    setEnviando(false);

    const remoto =
      !rpcError && datos && typeof datos === "object"
        ? (datos as Partial<DatosSeccionRemotos>)
        : null;
    const xpRemoto = remoto ? numeroValido(remoto.xp_ganado) : null;
    const xpTotal = remoto ? numeroValido(remoto.xp_total) : null;
    const nivel = remoto ? numeroValido(remoto.nivel) : null;
    const racha = remoto ? numeroValido(remoto.racha_dias) : null;
    const yaPremiado = remoto?.es_nueva === false || xpRemoto === 0;

    // Si el servidor responde, su XP es la fuente de verdad. Quitamos primero el
    // apunte local para no contar dos veces una secciÃ³n premiada remotamente.
    if (remoto && (yaPremiado || xpTotal !== null)) {
      if (Array.isArray(remoto.secciones_completadas)) {
        guardarCompletadas(
          remoto.secciones_completadas.filter(
            (id): id is string => typeof id === "string" && esIdSeccionValido(id)
          )
        );
      }
      quitarXpPendiente(perfil.id, seccion.id);
      setXpGanado(yaPremiado ? 0 : xpRemoto ?? 0);
      setMensajeXP(null);
      setDiamanticosGanados(yaPremiado ? 0 : numeroValido(remoto.diamanticos_ganados) ?? 0);
      setCongelanteUsado(remoto.congelante_usado === true);
      const diamTotal = numeroValido(remoto.diamanticos_total);
      if (diamTotal !== null) setInventario(sincronizarMoneda(inventario, diamTotal));
      if (xpTotal !== null) {
        setPerfil((p) =>
          p
            ? perfilConXpPendiente({
                ...p,
                xp_total: xpTotal,
                nivel: nivel ?? p.nivel,
                racha_dias: racha ?? p.racha_dias,
              })
            : p
        );
      }
      return;
    }

    // La SQL puede no estar aplicada todavÃ­a (o el RPC puede fallar). En ese caso
    // otorgamos el XP una sola vez en este dispositivo para que Aprender sÃ­ premiÃ³.
    if (marcarXpPendiente(perfil.id, seccion.id, seccion.xp)) {
      setXpGanado(seccion.xp);
      const premioLocal = registrarDiamanticoLocal(
        inventario,
        perfil.id,
        `seccion:${seccion.id}`,
        DIAMANTICOS_POR_SECCION
      );
      if (premioLocal) {
        setInventario(premioLocal);
        setDiamanticosGanados(DIAMANTICOS_POR_SECCION);
      }
      setMensajeXP(
        "XP y Diamanticos guardados en este dispositivo. Se sincronizarÃ¡n cuando el servidor estÃ© disponible."
      );
      setPerfil((p) => {
        if (!p) return p;
        const xp_total = p.xp_total + seccion.xp;
        return { ...p, xp_total, nivel: 1 + Math.floor(xp_total / 100) };
      });
    } else {
      setXpGanado(0);
      setDiamanticosGanados(0);
      setMensajeXP(
        "Esta secciÃ³n ya fue premiada antes; no se aÃ±adieron XP ni Diamanticos de nuevo."
      );
    }
  }

  function reproducirAudio() {
    if (typeof window === "undefined") return;
    if (typeof SpeechSynthesisUtterance === "undefined" || !("speechSynthesis" in window)) {
      setError("Tu navegador no puede reproducir audio. Puedes saltar esta actividad.");
      return;
    }
    try {
      const actual = ejercicios[indice];
      const texto = actual?.audioTexto ?? actual?.respuestaCorrecta ?? "";
      const utterance = new SpeechSynthesisUtterance(texto);
      utterance.lang = "en-US";
      utterance.rate = 0.9;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
      setError(null);
    } catch {
      setError("No se pudo reproducir el audio. Puedes saltar esta actividad.");
    }
  }

  function hablar() {
    const actual = ejercicios[indice];
    if (!actual || typeof window === "undefined") return;
    const ventana = window as VentanaConVoz;
    const ConstructorVoz = ventana.SpeechRecognition ?? ventana.webkitSpeechRecognition;
    if (!ConstructorVoz) {
      setError("Tu navegador no admite reconocimiento de voz. Puedes saltar esta actividad.");
      return;
    }

    try {
      const reconocimiento = new ConstructorVoz();
      reconocimiento.lang = "en-US";
      reconocimiento.continuous = false;
      reconocimiento.interimResults = false;
      reconocimiento.onresult = (evento) => {
        const transcripcion = evento.results[0]?.[0]?.transcript?.trim() ?? "";
        if (!transcripcion) return;
        setRespuesta(transcripcion);
        registrarResultado(esRespuestaCorrecta(actual, normalizarRespuesta(transcripcion)));
        setHablando(false);
      };
      reconocimiento.onerror = () => {
        setHablando(false);
        setError("No pudimos escucharte. IntÃ©ntalo de nuevo o salta la actividad.");
      };
      reconocimiento.onend = () => setHablando(false);
      setError(null);
      setHablando(true);
      reconocimiento.start();
    } catch {
      setHablando(false);
      setError("No se pudo iniciar el micrÃ³fono. Puedes saltar esta actividad.");
    }
  }

  if (cargando || !perfil) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-duo-panel dark:bg-[#08090D]">
        <MascotaClaret className="h-32 w-32" />
        <p className="text-sm font-bold text-duo-muted">
          Preparando la lecciÃ³nâ€¦
        </p>
      </div>
    );
  }

  const opciones = ejercicio?.opciones ?? [];
  const mostrarOpciones =
    Boolean(ejercicio) &&
    (ejercicio.tipo === "opcion_multiple" ||
      (ejercicio.tipo === "escuchar" && opciones.length > 0));
  useEffect(() => {
    if (!mostrarOpciones || resultado !== null || terminado || sinVidas) return;
    function alTeclear(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4 && opciones[n - 1] !== undefined) setRespuesta(opciones[n - 1]);
      if (e.key === "Enter" && respuesta.trim().length > 0) comprobar();
    }
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  });
  const mostrarInput =
    Boolean(ejercicio) &&
    (ejercicio.tipo === "escribir" ||
      (ejercicio.tipo === "escuchar" && opciones.length === 0));

  return (
    <div className="flex min-h-screen flex-col">
      <Header perfil={perfil} ocultarNavInferior />

      <div className="border-b-2 border-duo-line bg-white/80 px-4 py-3 dark:border-white/10 dark:bg-[#0c0e15]/80">
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          <Link
            href="/dashboard"
            aria-label="Salir de la lecciÃ³n"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-duo-muted transition hover:bg-duo-panel dark:hover:bg-white/5"
          >
            <Icono nombre="x" />
          </Link>
          <BarraProgreso valor={progreso} color="bg-[#16A34A]" className="flex-1" />
          <div className="flex shrink-0 items-center gap-0.5" aria-label={`${vidas} vidas restantes`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Icono
                key={i}
                nombre="corazon"
                className={`h-4 w-4 ${i < vidas ? "text-duo-red" : "text-[#D9CDD2] dark:text-[#5C4950]"}`}
              />
            ))}
          </div>
          <Etiqueta color="bg-duo-blue/15 text-duo-blue-dark dark:text-duo-blue">
            Secc. {seccion.numero}
          </Etiqueta>
        </div>
      </div>

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 pb-52 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="titulo-editorial truncate text-lg text-duo-ink dark:text-white">
              {seccion.titulo}
            </h1>
            <p className="text-xs font-bold text-duo-muted dark:text-[#A28E96]">
              {seccion.habilidad} Â· {seccion.tema} Â· {seccion.nivelIngles}
            </p>
          </div>
          <Etiqueta color="bg-duo-yellow/20 text-[#5A2A14] dark:text-duo-yellow">
            +{seccion.xp} XP
          </Etiqueta>
        </div>

        {error && (
          <p
            role="alert"
            className="animar-shake rounded-2xl border border-duo-red bg-[#FDF2F4] px-4 py-3 text-xs font-bold text-duo-red-dark dark:bg-[#C81E3C]/12 dark:text-[#E38A98]"
          >
            {error}
          </p>
        )}

        {ejercicios.length === 0 && (
          <Tarjeta className="space-y-4 text-center">
            <MascotaClaret className="mx-auto h-28 w-28" />
            <p className="text-sm font-bold text-duo-muted dark:text-[#D9CDD2]">
              Esta secciÃ³n todavÃ­a no tiene ejercicios.
            </p>
            <Boton variante="fantasma" onClick={() => router.push("/dashboard")}>
              Volver al camino
            </Boton>
          </Tarjeta>
        )}

        {sinVidas && !terminado && (
          <Tarjeta className="space-y-5 text-center">
            <MascotaClaret className="mx-auto h-36 w-36" />
            <Etiqueta color="bg-duo-red/15 text-duo-red-dark dark:text-duo-red">
              Sin vidas
            </Etiqueta>
            <h2 className="titulo-editorial text-2xl text-duo-ink dark:text-white">
              Perdiste tus 5 vidas
            </h2>
            <p className="text-sm font-bold text-duo-muted dark:text-[#D9CDD2]">
              Repite la estrella desde el principio. Los ejercicios y las opciones se mezclarÃ¡n de nuevo.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Boton onClick={reiniciar}>Reiniciar estrella</Boton>
              <Boton variante="fantasma" onClick={() => router.push("/dashboard")}>
                Volver al camino
              </Boton>
            </div>
          </Tarjeta>
        )}

        {terminado && ejercicios.length > 0 && (
          <Tarjeta className="space-y-5 text-center">
            <MascotaClaret className="mx-auto h-40 w-40" feliz />
            <Etiqueta color="bg-duo-green/15 text-duo-green-dark dark:text-duo-green">
              Â¡SecciÃ³n completada!
            </Etiqueta>
            <h2 className="titulo-editorial text-2xl text-duo-ink dark:text-white">
              Acertaste {aciertos} de {ejercicios.length}
            </h2>
            {xpGanado > 0 && (
              <p className="text-sm font-bold text-oro-texto dark:text-duo-yellow">
                +{xpGanado} XP ganados
              </p>
            )}
            {diamanticosGanados > 0 && (
              <p className="flex items-center justify-center gap-1.5 text-sm font-bold text-duo-blue-dark dark:text-duo-blue">
                <Icono nombre="diamante" className="h-4 w-4" />
                +{diamanticosGanados} Diamanticos
              </p>
            )}
            {congelanteUsado && (
              <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#7E3D1C] dark:text-[#E3B08A]">
                <Icono nombre="nieve" className="h-4 w-4" />
                Un congelante mantuvo tu racha viva.
              </p>
            )}
            {enviando && (
              <p className="text-xs font-bold text-duo-muted dark:text-[#A28E96]">
                Guardando tu progresoâ€¦
              </p>
            )}
            {mensajeXP && (
              <p role="status" className="text-xs font-bold text-duo-muted dark:text-[#A28E96]">
                {mensajeXP}
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              {siguienteSeccion && siguienteDesbloqueada && (
                <Boton onClick={() => router.push(`/seccion/${siguienteSeccion.id}`)}>
                  Siguiente secciÃ³n
                </Boton>
              )}
              <Boton variante="fantasma" onClick={() => router.push("/dashboard")}>
                Volver al camino
              </Boton>
            </div>
          </Tarjeta>
        )}

        {ejercicio && !terminado && !sinVidas && (
          <section>
            <p className="mb-3 text-xs font-extrabold text-duo-muted dark:text-[#A28E96]">
              Ejercicio {indice + 1} de {ejercicios.length} Â· {ETIQUETA_TIPO[ejercicio.tipo]}
            </p>
            <h2 className="titulo-editorial rounded-3xl border-2 border-duo-line bg-white p-6 text-xl leading-snug text-duo-ink shadow-[0_5px_0_var(--color-duo-line)] sm:p-8 sm:text-2xl dark:border-white/10 dark:bg-[#0E1119] dark:text-white dark:shadow-[0_5px_0_rgba(0,0,0,0.35)]">
              {ejercicio.enunciado}
            </h2>
            {ejercicio.contexto && (
              <p className="mt-3 rounded-2xl border border-duo-line bg-duo-panel px-4 py-3 text-sm font-semibold text-duo-ink dark:border-white/10 dark:bg-[#0E1119] dark:text-[#EFE7EA]">
                {ejercicio.contexto}
              </p>
            )}

            {ejercicio.tipo === "escuchar" && (
              <div className="mt-4 rounded-2xl border border-duo-line bg-duo-panel p-3 dark:border-white/10 dark:bg-[#0E1119]">
                <div className="flex flex-wrap items-center gap-3">
                  <Boton variante="azul" onClick={reproducirAudio} disabled={resultado !== null}>
                    <Icono nombre="libro" className="h-4 w-4" />
                    Reproducir audio
                  </Boton>
                  <button
                    type="button"
                    onClick={siguiente}
                    className="text-xs font-bold text-duo-muted underline underline-offset-2 hover:text-duo-ink dark:hover:text-white"
                  >
                    Saltar audio (sin penalizaciÃ³n)
                  </button>
                </div>
              </div>
            )}

            {mostrarOpciones && (
              <div
                className="mt-6 grid gap-3"
                role="radiogroup"
                aria-label="Opciones de respuesta"
              >
                {opciones.map((opcion, i) => {
                  const activa = respuesta === opcion;
                  let estilo =
                    "border-duo-line bg-white text-duo-ink hover:border-[#B81D38]/50 hover:bg-[#FDF2F4] active:translate-y-0.5 active:border-b-2 dark:border-white/10 dark:bg-[#0E1119] dark:text-white dark:hover:bg-white/5";
                  if (activa && resultado === null) {
                    estilo = "border-[#B81D38] bg-[#FDF2F4] text-[#7A1026] dark:bg-[#B81D38]/15 dark:text-[#F0A3B0]";
                  }
                  if (activa && resultado === true) {
                    estilo =
                      "border-[#16A34A] bg-[#ECFDF3] text-[#0B5A27] dark:bg-[#16A34A]/15 dark:text-[#86EFAC]";
                  }
                  if (activa && resultado === false) {
                    estilo = "border-[#B81D38] bg-[#FDF2F4] text-[#7A1026] dark:bg-[#B81D38]/15 dark:text-[#E38A98]";
                  }

                  return (
                    <button
                      key={`${opcion}-${i}`}
                      type="button"
                      role="radio"
                      aria-checked={activa}
                      disabled={resultado !== null}
                      onClick={() => setRespuesta(opcion)}
                      className={`flex items-center gap-3 rounded-2xl border-2 border-b-4 px-4 py-4 text-left text-sm font-extrabold transition disabled:cursor-default ${estilo}`}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-current text-xs font-extrabold opacity-70">
                        {i + 1}
                      </span>
                      {opcion}
                    </button>
                  );
                })}
              </div>
            )}

            {mostrarInput && (
              <input
                type="text"
                value={respuesta}
                onChange={(e) => setRespuesta(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && resultado === null) comprobar();
                }}
                disabled={resultado !== null}
                placeholder="Escribe tu respuesta en inglÃ©s"
                aria-label="Tu respuesta"
                className="mt-5 w-full rounded-2xl border border-duo-line bg-white px-4 py-3.5 text-sm font-bold text-duo-ink outline-none transition focus:border-duo-blue disabled:cursor-default dark:border-white/10 dark:bg-[#0E1119] dark:text-white"
              />
            )}

            {ejercicio.tipo === "hablar" && (
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Boton
                  variante="morado"
                  onClick={hablar}
                  disabled={hablando || resultado !== null}
                >
                  <Icono nombre="usuario" className="h-4 w-4" />
                  {hablando ? "Escuchandoâ€¦" : "Hablar"}
                </Boton>
                <button
                  type="button"
                  onClick={siguiente}
                  className="text-xs font-bold text-duo-muted underline underline-offset-2 hover:text-duo-ink dark:hover:text-white"
                >
                  Saltar speaking (sin penalizaciÃ³n)
                </button>
              </div>
            )}

          </section>
        )}
      </main>

      {ejercicio && !terminado && !sinVidas && (
        <div className="fixed inset-x-0 bottom-0 z-40">
          <AnimatePresence mode="wait" initial={false}>
            {resultado === null ? (
              <motion.div
                key="comprobar"
                exit={reducir ? undefined : { opacity: 0 }}
                className="border-t-2 border-duo-line bg-[#FAF7F2]/95 px-4 py-3 dark:border-white/10 dark:bg-[#08090D]/95"
              >
                <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => router.push("/dashboard")}
                    className="text-xs font-bold text-duo-muted hover:text-duo-ink dark:hover:text-white"
                  >
                    Salir
                  </button>
                  <button
                    type="button"
                    onClick={comprobar}
                    disabled={respuesta.trim().length === 0}
                    className="min-h-[48px] rounded-2xl border-2 border-b-4 border-[#C98E12] bg-[#F5B82E] px-8 text-sm font-extrabold text-[#3A0611] transition active:translate-y-0.5 active:border-b-2 disabled:cursor-not-allowed disabled:border-duo-line disabled:bg-duo-panel disabled:text-duo-muted dark:disabled:border-white/10 dark:disabled:bg-white/5"
                  >
                    Comprobar
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={resultado ? "ok" : "mal"}
                role="status"
                initial={reducir ? false : { y: 96, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={reducir ? undefined : { y: 96, opacity: 0 }}
                transition={reducir ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 28 }}
                className={`border-t-4 px-4 py-4 ${
                  resultado
                    ? "border-[#0F7A35] bg-[#ECFDF3] text-[#0B5A27] dark:bg-[#0B2A17] dark:text-[#86EFAC]"
                    : "border-[#B81D38] bg-[#FDF2F4] text-[#7A1026] dark:bg-[#2A0B12] dark:text-[#F0A3B0]"
                }`}
              >
                <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <motion.span
                      initial={reducir ? false : { scale: 0.4, rotate: resultado ? -20 : 0 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={reducir ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 14 }}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-b-4 text-white ${
                        resultado ? "border-[#0F7A35] bg-[#16A34A]" : "border-[#5C0A1B] bg-[#B81D38]"
                      }`}
                    >
                      <Icono nombre={resultado ? "check" : "x"} className="h-6 w-6" />
                    </motion.span>
                    <div className="min-w-0">
                      <p className="text-base font-extrabold">
                        {resultado ? "¡Correcto!" : "Casi. Pierdes 1 vida"}
                      </p>
                      {resultado ? (
                        <p className="mt-0.5 text-sm font-semibold">Buen trabajo, sigue así.</p>
                      ) : (
                        <>
                          <p className="mt-0.5 text-sm font-semibold">
                            Respuesta correcta: <span className="font-extrabold">{ejercicio.respuestaCorrecta}</span>
                          </p>
                          {ejercicio.explicacion && (
                            <p className="mt-1 text-xs font-semibold">{ejercicio.explicacion}</p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={siguiente}
                    autoFocus
                    className={`min-h-[48px] rounded-2xl border-2 border-b-4 px-8 text-sm font-extrabold text-white transition active:translate-y-0.5 active:border-b-2 ${
                      resultado
                        ? "border-[#0F7A35] bg-[#16A34A]"
                        : "border-[#5C0A1B] bg-[#B81D38]"
                    }`}
                  >
                    {indice + 1 < ejercicios.length ? "Continuar" : "Terminar"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

export default function SeccionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-duo-panel dark:bg-[#08090D]">
          <p className="text-sm font-bold text-duo-muted">Cargandoâ€¦</p>
        </div>
      }
    >
      <ContenidoSeccion />
    </Suspense>
  );
}
