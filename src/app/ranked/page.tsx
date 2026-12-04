"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Header from "@/components/Header";
import { Etiqueta, Icono, MascotaClaret, Tarjeta } from "@/components/ui";
import {
  BarraAnimada,
  TarjetaBento,
  TransicionPresencia,
} from "@/components/motion";
import { usePerfil } from "@/lib/usePerfil";
import { supabase } from "@/lib/supabase";
import { RankingSalon, type FilaSalon } from "./RankingSalon";
import {
  AvatarPersonaje,
  PERSONAJES_CLARET,
  type PersonajeAvatar,
} from "@/lib/personajesClaret";
import {
  MAX_PARTIDAS_BOT_POR_VENTANA,
  MAX_SEGUIDOS_RIVAL_CON_PUNTOS,
  ahoraMs,
  calcularRangoRanked,
  normalizarVentanaBot,
  useReglasRanked,
  useRelojInicial,
} from "@/lib/ranked";
import {
  useAvatarId,
  useEstadoRankedSincronizado,
  useSincronizacionProgreso,
} from "@/lib/progreso";
import {
  TOTAL_PREGUNTAS_RANKED,
  obtenerPreguntasRanked,
  type PreguntaRanked,
} from "@/lib/preguntasRanked";
import { crearBotRanked, decidirRespuestaBot, type BotRanked } from "@/lib/botRanked";
import {
  elegirRival,
  prepararPreguntasDeSala,
  useRankedOnline,
  type InvitacionRanked,
  type JugadorRankedOnline,
  type MensajeSalaRanked,
  type PresenciaRanked,
} from "@/lib/rankedOnline";

type Vista = "menu" | "sala" | "duelo";
type ModoDuelo = "bot" | "online";
type Desenlace = "victoria" | "derrota" | "empate";

interface RivalDuelo {
  id: string;
  nombre: string;
  avatarId: string;
  rango: string;
  rp: number;
  esBot: boolean;
  precision?: number;
  estilo?: string;
}

interface RespuestaDuelo {
  correcta: boolean;
  tiempoMs: number;
}

interface FeedbackDuelo {
  esCorrecta: boolean;
  opcionElegida: number;
  respuestaCorrecta: string;
  explicacion: string;
}

interface ResultadoDuelo {
  desenlace: Desenlace;
  puntosJugador: number;
  puntosRival: number;
  gananciaRp: number;
  mensaje: string;
}

const PREGUNTAS_POR_DUELO = 8;
const MAX_SEGUNDOS_PREGUNTA = 14;

const ESCALERA_RANGOS = [
  { nombre: "Bronce", minimo: 0 },
  { nombre: "Plata", minimo: 150 },
  { nombre: "Oro", minimo: 350 },
  { nombre: "Platino", minimo: 600 },
  { nombre: "Diamante", minimo: 900 },
] as const;

function avatarPorId(id: string): PersonajeAvatar {
  return PERSONAJES_CLARET.find((personaje) => personaje.id === id) ?? PERSONAJES_CLARET[0];
}

function gananciaPorDerrota(rp: number): number {
  return Math.min(rp, Math.max(10, Math.round(rp * 0.08)));
}

function tiempoTotal(respuestas: Array<RespuestaDuelo | null>): number {
  return respuestas.reduce((suma, respuesta) => suma + (respuesta?.tiempoMs ?? MAX_SEGUNDOS_PREGUNTA * 1000), 0);
}

export default function RankedPage() {
  const { perfil, cargando } = usePerfil("estudiante");
  const [estado, setEstado] = useEstadoRankedSincronizado();
  const [reglas, setReglas] = useReglasRanked();
  const [avatarId] = useAvatarId();
  useSincronizacionProgreso(perfil?.id);

  const [vista, setVista] = useState<Vista>("menu");
  const [modoDuelo, setModoDuelo] = useState<ModoDuelo>("bot");
  const [preguntas, setPreguntas] = useState<PreguntaRanked[]>([]);
  const [indicePregunta, setIndicePregunta] = useState(0);
  const [respuestasJugador, setRespuestasJugador] = useState<Array<RespuestaDuelo | null>>([]);
  const [respuestasRival, setRespuestasRival] = useState<Array<RespuestaDuelo | null>>([]);
  const [opcionElegida, setOpcionElegida] = useState<number | null>(null);
  const [mensajeRival, setMensajeRival] = useState<string | null>(null);
  const [rival, setRival] = useState<RivalDuelo | null>(null);
  const [bot, setBot] = useState<BotRanked | null>(null);
  const [semilla, setSemilla] = useState(1);
  const [daPuntos, setDaPuntos] = useState(true);
  const [resultado, setResultado] = useState<ResultadoDuelo | null>(null);
  const [invitacion, setInvitacion] = useState<InvitacionRanked | null>(null);
  const [codigoEntrada, setCodigoEntrada] = useState("");
  const [esAnfitrion, setEsAnfitrion] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [rankingSalon, setRankingSalon] = useState<FilaSalon[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const relojInicial = useRelojInicial();
  const [reloj, setReloj] = useState(relojInicial);

  const inicioPreguntaRef = useRef(0);
  const transicionRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inicioEnviadoRef = useRef(false);
  const resultadoAplicadoRef = useRef(false);
  const finalizarRef = useRef<() => void>(() => undefined);
  const retarIdRef = useRef<string | null>(null);
  const invitacionAutomaticaRef = useRef(false);

  const limpiarTemporizadores = useCallback(() => {
    if (transicionRef.current) clearTimeout(transicionRef.current);
    transicionRef.current = null;
  }, []);

  const rangoActual = calcularRangoRanked(estado.rp);
  const indiceRango = Math.max(
    0,
    ESCALERA_RANGOS.findIndex((rango) => rango.nombre === rangoActual)
  );
  const rangoSiguiente = ESCALERA_RANGOS[indiceRango + 1];
  const progresoRango = rangoSiguiente
    ? Math.min(
        100,
        Math.max(
          0,
          ((estado.rp - ESCALERA_RANGOS[indiceRango].minimo) /
            (rangoSiguiente.minimo - ESCALERA_RANGOS[indiceRango].minimo)) *
            100
        )
      )
    : 100;
  const reglasBot = normalizarVentanaBot(reglas, reloj);
  const cuposBot = Math.max(
    0,
    MAX_PARTIDAS_BOT_POR_VENTANA - reglasBot.botPartidasEnVentana
  );

  const jugadorOnline = useMemo<JugadorRankedOnline | null>(
    () =>
      perfil
        ? {
            id: perfil.id,
            nombre: perfil.nombre_completo || "Estudiante Claret",
            avatarId,
            rango: rangoActual,
            rp: estado.rp,
            prestigio: estado.prestigio,
          }
        : null,
    [avatarId, estado.prestigio, estado.rp, perfil, rangoActual]
  );

  const alRecibirInvitacion = useCallback((invitacionRecibida: InvitacionRanked) => {
    setInvitacion(invitacionRecibida);
  }, []);

  const alRecibirMensaje = useCallback((mensaje: MensajeSalaRanked) => {
    if (mensaje.tipo === "respuesta") {
      setRespuestasRival((previo) => {
        if (previo[mensaje.indice]) return previo;
        const copia = [...previo];
        copia[mensaje.indice] = {
          correcta: mensaje.correcta,
          tiempoMs: mensaje.tiempoMs,
        };
        return copia;
      });
      return;
    }

    if (mensaje.tipo === "abandonar") {
      setAviso("Tu rival salió de la sala. La victoria es tuya.");
      finalizarRef.current();
      return;
    }

    if (mensaje.tipo === "inicio") {
      const banco = obtenerPreguntasRanked(mensaje.rango, PREGUNTAS_POR_DUELO, mensaje.semilla);
      const elegidas = prepararPreguntasDeSala(banco, mensaje.preguntas);
      if (elegidas.length === PREGUNTAS_POR_DUELO) {
        limpiarTemporizadores();
        setPreguntas(elegidas);
        setIndicePregunta(0);
        setRespuestasJugador(Array(PREGUNTAS_POR_DUELO).fill(null));
        setRespuestasRival(Array(PREGUNTAS_POR_DUELO).fill(null));
        setOpcionElegida(null);
        setMensajeRival(null);
        setSemilla(mensaje.semilla);
        setDaPuntos(mensaje.conPuntos);
        setResultado(null);
        resultadoAplicadoRef.current = false;
        setRival((actual) =>
          actual ?? {
            id: mensaje.de,
            nombre: "Rival online",
            avatarId: "basica-azul",
            rango: mensaje.rango,
            rp: 0,
            esBot: false,
          }
        );
        setVista("duelo");
      }
      return;
    }

    if (mensaje.tipo === "revancha") {
      setResultado(null);
      resultadoAplicadoRef.current = false;
      setVista("sala");
      setAviso("Tu rival pidió una revancha.");
    }
  }, [limpiarTemporizadores]);

  const {
    estadoRed,
    jugadoresRed,
    jugadoresSala,
    codigoSala,
    crearSala,
    unirseSala,
    invitarJugador,
    enviarMensaje,
    salirSala,
  } = useRankedOnline({
    jugador: jugadorOnline,
    alRecibirInvitacion,
    alRecibirMensaje,
  });

  useEffect(() => {
    let vivo = true;
    supabase.rpc("ranking_mi_salon").then(({ data, error }) => {
      if (vivo && !error && Array.isArray(data)) setRankingSalon(data as FilaSalon[]);
    });
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    retarIdRef.current = new URLSearchParams(window.location.search).get("retar");
  }, []);

  // Los enlaces “Retar” del perfil llegan con ?retar=<id> y se convierten en invitación.
  useEffect(() => {
    const id = retarIdRef.current;
    if (!id || estadoRed !== "online" || invitacionAutomaticaRef.current) return;
    const objetivo = jugadoresRed.find((jugador) => jugador.id === id);
    if (!objetivo) return;
    invitacionAutomaticaRef.current = true;
    void (async () => {
      try {
        const codigo = codigoSala ?? (await crearSala());
        await invitarJugador(id, codigo);
        setRival({ ...objetivo, esBot: false });
        setVista("sala");
        setAviso(`Invitación enviada a ${objetivo.nombre}. Sala ${codigo}.`);
      } catch {
        setAviso("No se pudo enviar la invitación al compañero.");
      }
    })();
  }, [codigoSala, crearSala, estadoRed, invitarJugador, jugadoresRed]);

  const pregunta = preguntas[indicePregunta];
  const respuestaJugador = respuestasJugador[indicePregunta];
  const respuestaRival = respuestasRival[indicePregunta];
  const respondedJugador = Boolean(respuestaJugador);
  const respondedRival = Boolean(respuestaRival);
  const ambasRespuestas = respondedJugador && respondedRival;
  const feedback: FeedbackDuelo | null =
    pregunta && respuestaJugador && respuestaRival
      ? {
          esCorrecta: respuestaJugador.correcta,
          opcionElegida: opcionElegida ?? -1,
          respuestaCorrecta: pregunta.respuesta,
          explicacion: pregunta.explicacion,
        }
      : null;
  const puntosJugador = respuestasJugador.filter((respuesta) => respuesta?.correcta).length;
  const puntosRival = respuestasRival.filter((respuesta) => respuesta?.correcta).length;
  const rivalDeSala = jugadoresSala[0];
  const jugadoresCercanos = jugadoresRed
    .filter((otro) => !otro.codigoSala)
    .sort((a, b) => Math.abs(a.rp - estado.rp) - Math.abs(b.rp - estado.rp));

  const prepararDuelo = useCallback((
    elegidas: PreguntaRanked[],
    modo: ModoDuelo,
    rivalDuelo: RivalDuelo,
    semillaDuelo: number,
    conPuntos: boolean
  ) => {
    limpiarTemporizadores();
    setPreguntas(elegidas);
    setIndicePregunta(0);
    setRespuestasJugador(Array(elegidas.length).fill(null));
    setRespuestasRival(Array(elegidas.length).fill(null));
    setOpcionElegida(null);
    setMensajeRival(null);
    setRival(rivalDuelo);
    setModoDuelo(modo);
    setSemilla(semillaDuelo);
    setDaPuntos(conPuntos);
    setResultado(null);
    resultadoAplicadoRef.current = false;
    setBuscando(false);
    setVista("duelo");
  }, [limpiarTemporizadores]);

  function iniciarDueloBot() {
    const ahora = ahoraMs();
    const base = normalizarVentanaBot(reglas, ahora);
    const numeroPartida = base.botPartidasEnVentana + 1;
    const conPuntos = numeroPartida <= MAX_PARTIDAS_BOT_POR_VENTANA;
    setReglas({
      ...base,
      botPartidasEnVentana: numeroPartida,
      botVentanaInicioMs: base.botVentanaInicioMs || ahora,
    });

    const botNuevo = crearBotRanked(rangoActual, estado.rp);
    const semillaDuelo = ahora % 2147483647;
    const elegidas = obtenerPreguntasRanked(rangoActual, PREGUNTAS_POR_DUELO, semillaDuelo);
    setBot(botNuevo);
    prepararDuelo(
      elegidas,
      "bot",
      {
        id: botNuevo.id,
        nombre: botNuevo.nombre,
        avatarId: botNuevo.avatarId,
        rango: rangoActual,
        rp: estado.rp,
        esBot: true,
        precision: botNuevo.precision,
        estilo: botNuevo.estilo,
      },
      semillaDuelo,
      conPuntos
    );
    setAviso(
      conPuntos
        ? `Clupo ${numeroPartida}/${MAX_PARTIDAS_BOT_POR_VENTANA} con RP activo.`
        : "Cupo agotado: esta partida no otorga RP."
    );
  }

  async function abrirSala() {
    try {
      setAviso(null);
      setBuscando(true);
      const codigo = await crearSala();
      setEsAnfitrion(true);
      inicioEnviadoRef.current = false;
      setVista("sala");
      setAviso(`Sala ${codigo} creada. Comparte el código con tu rival.`);
    } catch {
      setAviso("No se pudo conectar con el servidor de salas. Inténtalo de nuevo.");
    } finally {
      setBuscando(false);
    }
  }

  async function copiarInvitacion() {
    const texto = codigoSala
      ? `Únete a mi sala de EduClaret con el código ${codigoSala}`
      : `${window.location.origin}/ranked?retar=${perfil?.id ?? ""}`;
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("Enlace copiado. Compártelo con tu compañero.");
    } catch {
      setAviso("No se pudo copiar el enlace. Crea una sala y comparte el código.");
    }
  }

  async function buscarRival() {
    const objetivo = elegirRival(jugadoresRed, jugadorOnline ?? {
      id: "",
      nombre: "",
      avatarId: "basica-amarilla",
      rango: rangoActual,
      rp: estado.rp,
      prestigio: estado.prestigio,
    });
    if (!objetivo) {
      setAviso("No hay rivales conectados ahora mismo. Crea una sala y comparte el código.");
      return;
    }
    try {
      setBuscando(true);
      const codigo = codigoSala ?? (await crearSala());
      setEsAnfitrion(true);
      if (!codigoSala) inicioEnviadoRef.current = false;
      await invitarJugador(objetivo.id, codigo);
      setVista("sala");
      setAviso(`Invitación enviada a ${objetivo.nombre}. Sala ${codigo}.`);
    } catch {
      setAviso("No se pudo crear la sala. Revisa tu conexión.");
    } finally {
      setBuscando(false);
    }
  }

  async function invitarA(otro: PresenciaRanked) {
    try {
      const codigo = codigoSala ?? (await crearSala());
      setEsAnfitrion(true);
      inicioEnviadoRef.current = false;
      await invitarJugador(otro.id, codigo);
      setVista("sala");
      setAviso(`Invitación enviada a ${otro.nombre}.`);
    } catch {
      setAviso("No se pudo enviar la invitación.");
    }
  }

  async function aceptarInvitacion() {
    if (!invitacion) return;
    try {
      await unirseSala(invitacion.codigo, false);
      setEsAnfitrion(false);
      inicioEnviadoRef.current = false;
      setRival({
        id: invitacion.de,
        nombre: invitacion.jugador.nombre,
        avatarId: invitacion.jugador.avatarId,
        rango: invitacion.jugador.rango,
        rp: invitacion.jugador.rp,
        esBot: false,
      });
      setVista("sala");
      setInvitacion(null);
      setAviso(`Conectado a la sala ${invitacion.codigo}. Esperando al anfitrión…`);
    } catch (error) {
      setInvitacion(null);
      setAviso(error instanceof Error ? error.message : "No se pudo unir a la sala.");
    }
  }

  async function unirseConCodigo() {
    try {
      const codigo = await unirseSala(codigoEntrada, false);
      setEsAnfitrion(false);
      inicioEnviadoRef.current = false;
      setCodigoEntrada("");
      setVista("sala");
      setAviso(`Conectado a la sala ${codigo}.`);
    } catch (error) {
      setAviso(error instanceof Error ? error.message : "No se pudo unir a la sala.");
    }
  }

  function finalizarDuelo() {
    if (resultadoAplicadoRef.current || !rival) return;
    resultadoAplicadoRef.current = true;
    limpiarTemporizadores();

    let desenlace: Desenlace = "empate";
    if (puntosJugador > puntosRival) desenlace = "victoria";
    else if (puntosJugador < puntosRival) desenlace = "derrota";
    else if (tiempoTotal(respuestasJugador) < tiempoTotal(respuestasRival)) desenlace = "victoria";
    else if (tiempoTotal(respuestasJugador) > tiempoTotal(respuestasRival)) desenlace = "derrota";

    const ganancia =
      desenlace === "victoria" && daPuntos
        ? 25
        : desenlace === "derrota" && daPuntos
        ? -gananciaPorDerrota(estado.rp)
        : 0;

    const siguiente: typeof estado = {
      ...estado,
      rp: Math.max(0, estado.rp + ganancia),
      victorias: estado.victorias + (desenlace === "victoria" ? 1 : 0),
      derrotas: estado.derrotas + (desenlace === "derrota" ? 1 : 0),
    };
    setEstado(siguiente);

    if (!rival.esBot) {
      const clave = `id:${rival.id}`;
      const registro = reglas.porRivalOnline[clave] ?? { seguidos: 0, victoriasContraRival: 0 };
      setReglas({
        ...reglas,
        porRivalOnline: {
          ...reglas.porRivalOnline,
          [clave]: {
            seguidos: desenlace === "victoria" ? 0 : registro.seguidos + 1,
            victoriasContraRival:
              registro.victoriasContraRival + (desenlace === "victoria" ? 1 : 0),
          },
        },
      });
    }

    setResultado({
      desenlace,
      puntosJugador,
      puntosRival,
      gananciaRp: ganancia,
      mensaje:
        desenlace === "victoria"
          ? ganancia > 0
            ? "¡Victoria! +25 RP para tu águila."
            : "Victoria, pero sin RP por el límite de duelos."
          : desenlace === "derrota"
          ? ganancia < 0
            ? `Derrota. ${Math.abs(ganancia)} RP menos.`
            : "Derrota sin pérdida de RP por el límite de duelos."
          : "Empate técnico. Tu RP se mantiene.",
    });
  }

  useEffect(() => {
    finalizarRef.current = finalizarDuelo;
  });

  useEffect(() => {
    const intervalo = setInterval(() => setReloj(ahoraMs()), 5000);
    return () => clearInterval(intervalo);
  }, []);

  function responder(indiceOpcion: number) {
    if (!pregunta || respondedJugador || resultado || vista !== "duelo") return;
    const correcta = pregunta.opciones[indiceOpcion] === pregunta.respuesta;
    const tiempoMs = Math.max(250, ahoraMs() - inicioPreguntaRef.current);
    setOpcionElegida(indiceOpcion);
    setRespuestasJugador((previo) => {
      const copia = [...previo];
      copia[indicePregunta] = { correcta, tiempoMs };
      return copia;
    });
    if (modoDuelo === "online") {
      void enviarMensaje({
        tipo: "respuesta",
        de: jugadorOnline?.id ?? "",
        indice: indicePregunta,
        correcta,
        tiempoMs,
      });
    }
  }

  async function abandonar() {
    if (modoDuelo === "online") await enviarMensaje({ tipo: "abandonar", de: jugadorOnline?.id ?? "" });
    if (resultadoAplicadoRef.current) return;
    resultadoAplicadoRef.current = true;
    limpiarTemporizadores();
    const descuento = daPuntos ? gananciaPorDerrota(estado.rp) : 0;
    setEstado({
      ...estado,
      rp: Math.max(0, estado.rp - descuento),
      derrotas: estado.derrotas + 1,
    });
    setResultado({
      desenlace: "derrota",
      puntosJugador,
      puntosRival,
      gananciaRp: -descuento,
      mensaje: "Abandonaste el duelo. La victoria es para tu rival.",
    });
  }

  async function volverMenu() {
    limpiarTemporizadores();
    if (vista === "sala" || (vista === "duelo" && modoDuelo === "online")) {
      await enviarMensaje({ tipo: "abandonar", de: jugadorOnline?.id ?? "" });
      await salirSala();
    }
    setVista("menu");
    setResultado(null);
    setPreguntas([]);
    setAviso(null);
  }

  async function revancha() {
    if (!rival) return;
    const semillaNueva = ahoraMs() % 2147483647;
    if (modoDuelo === "online") {
      await enviarMensaje({ tipo: "revancha", de: jugadorOnline?.id ?? "", semilla: semillaNueva });
    }
    const elegidas = obtenerPreguntasRanked(rangoActual, PREGUNTAS_POR_DUELO, semillaNueva);
    prepararDuelo(elegidas, modoDuelo, rival, semillaNueva, daPuntos);
  }

  useEffect(() => {
    if (!pregunta || vista !== "duelo") return;
    inicioPreguntaRef.current = ahoraMs();
  }, [indicePregunta, pregunta, vista]);

  useEffect(() => {
    if (vista !== "duelo" || modoDuelo !== "bot" || !bot || !pregunta || respondedRival || resultado) return;
    const decision = decidirRespuestaBot(bot, pregunta, semilla + indicePregunta * 104729);
    const temporizador = setTimeout(() => {
      setRespuestasRival((previo) => {
        if (previo[indicePregunta]) return previo;
        const copia = [...previo];
        copia[indicePregunta] = {
          correcta: decision.correcta,
          tiempoMs: decision.tiempoMs,
        };
        return copia;
      });
      setMensajeRival(decision.frase);
    }, decision.tiempoMs);
    return () => clearTimeout(temporizador);
  }, [bot, indicePregunta, modoDuelo, pregunta, respondedRival, resultado, semilla, vista]);

  useEffect(() => {
    if (vista !== "duelo" || modoDuelo !== "online" || !pregunta || respondedRival || resultado) return;
    const temporizador = setTimeout(() => {
      setRespuestasRival((previo) => {
        if (previo[indicePregunta]) return previo;
        const copia = [...previo];
        copia[indicePregunta] = { correcta: false, tiempoMs: MAX_SEGUNDOS_PREGUNTA * 1000 };
        return copia;
      });
    }, MAX_SEGUNDOS_PREGUNTA * 1000);
    return () => clearTimeout(temporizador);
  }, [indicePregunta, modoDuelo, pregunta, respondedRival, resultado, vista]);

  useEffect(() => {
    if (vista !== "duelo" || !ambasRespuestas || resultado) return;
    transicionRef.current = setTimeout(() => {
      setOpcionElegida(null);
      setMensajeRival(null);
      if (indicePregunta + 1 >= preguntas.length) finalizarRef.current();
      else setIndicePregunta((indice) => indice + 1);
    }, 1250);
    return () => {
      if (transicionRef.current) clearTimeout(transicionRef.current);
      transicionRef.current = null;
    };
  }, [ambasRespuestas, indicePregunta, preguntas.length, resultado, vista]);

  useEffect(() => {
    if (vista !== "sala" || !esAnfitrion || !rivalDeSala || inicioEnviadoRef.current) return;
    inicioEnviadoRef.current = true;
    const semillaDuelo = ahoraMs() % 2147483647;
    const elegidas = obtenerPreguntasRanked(rangoActual, PREGUNTAS_POR_DUELO, semillaDuelo);
    const registro = reglas.porRivalOnline[`id:${rivalDeSala.id}`];
    const conPuntos = (registro?.seguidos ?? 0) < MAX_SEGUIDOS_RIVAL_CON_PUNTOS;
    setRival({
      id: rivalDeSala.id,
      nombre: rivalDeSala.nombre,
      avatarId: rivalDeSala.avatarId,
      rango: rivalDeSala.rango,
      rp: rivalDeSala.rp,
      esBot: false,
    });
    prepararDuelo(
      elegidas,
      "online",
      {
        id: rivalDeSala.id,
        nombre: rivalDeSala.nombre,
        avatarId: rivalDeSala.avatarId,
        rango: rivalDeSala.rango,
        rp: rivalDeSala.rp,
        esBot: false,
      },
      semillaDuelo,
      conPuntos
    );
    void enviarMensaje({
      tipo: "inicio",
      de: jugadorOnline?.id ?? "",
      semilla: semillaDuelo,
      rango: rangoActual,
      preguntas: elegidas.map((item) => item.id),
      conPuntos,
    });
  }, [enviarMensaje, esAnfitrion, jugadorOnline?.id, prepararDuelo, rangoActual, reglas, rivalDeSala, vista]);

  useEffect(() => {
    return () => limpiarTemporizadores();
  }, [limpiarTemporizadores]);

  if (cargando || !perfil) {
    return (
      <div
        // Extensiones del navegador inyectan atributos (p. ej. bis_skin_checked)
        // en este nodo antes de la hidratación; el render SSR y el del cliente
        // son idénticos, así que solo se ignora ese atributo externo.
        suppressHydrationWarning
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-duo-panel dark:bg-[#08090D]"
      >
        <MascotaClaret className="h-28 w-28" />
        <p className="text-sm font-bold text-duo-muted dark:text-[#A28E96]">
          Preparando la arena…
        </p>
      </div>
    );
  }

  const avatarJugador = avatarPorId(avatarId);
  const avatarRival = rival ? avatarPorId(rival.avatarId) : PERSONAJES_CLARET[0];

  return (
    <div className="min-h-screen bg-duo-panel pb-24 text-duo-ink dark:bg-[#08090D] dark:text-[#F4EEF0]">
      <Header perfil={perfil} />

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:space-y-8 lg:py-8">
        <section
          className="relative overflow-hidden rounded-3xl border-2 border-[#3A0611] p-5 text-white shadow-[0_6px_0_#2A040D] sm:p-7 lg:p-9"
          style={{
            backgroundImage:
              "radial-gradient(circle at 8% 0%, rgba(180,43,67,0.36), transparent 40%), radial-gradient(circle at 92% 112%, rgba(217,160,117,0.16), transparent 44%), linear-gradient(125deg, #23030A 0%, #3A0611 48%, #5A0B1A 100%)",
          }}
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.1] [background-image:linear-gradient(to_right,rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:48px_48px]" />
          <div aria-hidden="true" className="halo-lento pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#B42B43]/25 blur-3xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Etiqueta color="bg-white/12 text-white">1v1 Ranked</Etiqueta>
                <Etiqueta color="bg-[#D9A075] text-[#2A130A]">{rangoActual}</Etiqueta>
                <Etiqueta color="bg-black/25 text-white">Prestigio {estado.prestigio}</Etiqueta>
              </div>
              <h1 className="titulo-editorial text-[1.9rem] leading-tight sm:text-4xl lg:text-[2.75rem]">
                Arena de <span className="text-[#F5B82E]">duelos</span>
              </h1>
              <p className="max-w-2xl text-sm font-normal leading-relaxed text-[#E9C3A4]/90">
                {TOTAL_PREGUNTAS_RANKED} preguntas de grammar hasta nivel C1, salas con código
                para invitar amigos, matchmaking por RP y un bot que realmente piensa.
              </p>
              <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                <span className="rounded-lg border border-white/12 bg-black/25 px-3 py-1.5 tabular-nums">
                  {estado.rp} RP
                </span>
                <span className="rounded-lg border border-white/12 bg-black/25 px-3 py-1.5 tabular-nums">
                  {estado.victorias}V / {estado.derrotas}D
                </span>
                <span className="rounded-lg border border-white/12 bg-black/25 px-3 py-1.5">
                  {estadoRed === "online"
                    ? `Red online · ${jugadoresRed.length} disponibles`
                    : estadoRed === "conectando"
                    ? "Conectando a la red…"
                    : estadoRed === "error"
                    ? "Red no disponible"
                    : "Red desconectada"}
                </span>
              </div>
              <div className="max-w-xl rounded-xl border border-white/12 bg-black/25 p-4 backdrop-blur-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-white/80">
                  <span>
                    {rangoSiguiente ? `Camino a ${rangoSiguiente.nombre}` : "Rango máximo alcanzado"}
                  </span>
                  <span className="tabular-nums">
                    {rangoSiguiente
                      ? `${Math.max(0, rangoSiguiente.minimo - estado.rp)} RP restantes`
                      : "¡Diamante!"}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={Math.round(progresoRango)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progreso al siguiente rango"
                  className="mt-2 h-2 overflow-hidden rounded-full bg-white/12"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#9C2338] via-[#B42B43] to-[#D9A075] transition-all duration-500"
                    style={{ width: `${progresoRango}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] font-medium tabular-nums text-[#E9C3A4]/80">
                  {Math.round(progresoRango)}% del tramo · {estado.rp} RP acumulados
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <div className="rounded-xl border border-white/15 bg-white/8 p-2">
                <AvatarPersonaje personaje={avatarJugador} sizeClass="h-16 w-16" />
              </div>
              <Link
                href="/perfil"
                className="inline-flex min-h-[42px] items-center rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold transition hover:bg-white/20"
              >
                Mi perfil
              </Link>
            </div>
          </div>
        </section>

        {aviso && (
          <div
            role="status"
            className="rounded-xl border border-[#B25C36]/30 bg-[#F6E4D6] px-4 py-3 text-sm font-medium text-[#7E3D1C] dark:border-[#D9A075]/20 dark:bg-[#D9A075]/10 dark:text-[#E9C3A4]"
          >
            {aviso}
          </div>
        )}

        {vista === "menu" && (
          <>
            <RankingSalon filas={rankingSalon} />
            <div className="grid gap-4 lg:grid-cols-2">
              <TarjetaBento className="rounded-3xl border-2 shadow-[0_5px_0_var(--color-duo-line)] dark:shadow-[0_5px_0_rgba(0,0,0,0.35)] border-duo-line p-5 sm:p-6 dark:border-white/10">
                <div
                  className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-claret-700 via-claret-500 to-[#E3B08A]"
                  aria-hidden="true"
                />
                <div className="relative flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Etiqueta color="bg-claret-100 text-claret-800 dark:bg-claret-900 dark:text-claret-300">
                        VS BOT
                      </Etiqueta>
                      <Etiqueta
                        color={
                          cuposBot > 0
                            ? "bg-[#F6E1E5] text-[#7C1428] dark:bg-[#B42B43]/20 dark:text-[#E38A98]"
                            : "bg-[#F4E9EC] text-duo-muted dark:bg-[#1A1F2B] dark:text-[#D9CDD2]"
                        }
                      >
                        {cuposBot > 0 ? `${cuposBot} cupos con RP` : "Sin RP esta ronda"}
                      </Etiqueta>
                    </div>
                    <h2 className="titulo-editorial mt-3 text-lg uppercase sm:text-xl">
                      Entrena contra Claret Bot
                    </h2>
                    <p className="mt-2 text-sm font-semibold text-duo-muted dark:text-[#A28E96]">
                      Un rival con precisión y tiempo de reacción según tu rango. Responde antes
                      que él y aprende con cada explicación.
                    </p>
                  </div>
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-claret-100 sm:h-20 sm:w-20 dark:bg-claret-900/60">
                    <MascotaClaret feliz className="h-14 w-14 sm:h-16 sm:w-16" />
                  </span>
                </div>
                <ul className="relative mt-4 grid gap-2 border-t border-duo-line pt-4 text-xs font-bold text-duo-muted sm:grid-cols-3 dark:border-white/10 dark:text-[#A28E96]">
                  <li>✓ Nivel adaptado a {rangoActual}</li>
                  <li>✓ {cuposBot}/{MAX_PARTIDAS_BOT_POR_VENTANA} cupos con RP</li>
                  <li>✓ 8 preguntas nuevas en cada duelo</li>
                </ul>
                <button
                  type="button"
                  onClick={iniciarDueloBot}
                  className="boton-amigable relative mt-5 inline-flex min-h-[46px] w-full items-center justify-center rounded-xl border-2 border-b-4 border-[#5C0A1B] bg-[#B81D38] text-white active:translate-y-0.5 active:border-b-2 px-4 py-3 text-sm font-extrabold hover:brightness-110"
                >
                  Retar a {crearBotRanked(rangoActual, estado.rp).nombre}
                </button>
              </TarjetaBento>

              <TarjetaBento className="rounded-3xl border-2 shadow-[0_5px_0_var(--color-duo-line)] dark:shadow-[0_5px_0_rgba(0,0,0,0.35)] border-duo-line p-5 sm:p-6 dark:border-white/10" retardo={0.06}>
                <div
                  className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#8C4A26] via-claret-500 to-[#D9A075]"
                  aria-hidden="true"
                />
                <div className="relative flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Etiqueta color="bg-[#F6E4D6] text-[#7E3D1C] dark:bg-[#B25C36]/20 dark:text-[#E9C3A4]">
                        ONLINE 1v1
                      </Etiqueta>
                      <Etiqueta
                        color={
                          estadoRed === "online"
                            ? "bg-[#F6E1E5] text-[#7C1428] dark:bg-[#B42B43]/20 dark:text-[#E38A98]"
                            : "bg-[#F4E9EC] text-duo-muted dark:bg-[#1A1F2B] dark:text-[#D9CDD2]"
                        }
                      >
                        {estadoRed === "online" ? `${jugadoresRed.length} en red` : "Red en espera"}
                      </Etiqueta>
                    </div>
                    <h2 className="titulo-editorial mt-3 text-lg uppercase sm:text-xl">
                      Duelos con personas reales
                    </h2>
                    <p className="mt-2 text-sm font-semibold text-duo-muted dark:text-[#A28E96]">
                      Crea una sala con código para amigos o entra a la red y te emparejamos con
                      el rival más cercano en RP.
                    </p>
                  </div>
                  <div className="hidden shrink-0 -space-x-2 sm:flex">
                    {PERSONAJES_CLARET.slice(0, 3).map((personaje) => (
                      <div
                        key={personaje.id}
                        className="rounded-full border border-white bg-white dark:border-white/10 dark:bg-[#141824]"
                      >
                        <AvatarPersonaje personaje={personaje} sizeClass="h-10 w-10" />
                      </div>
                    ))}
                  </div>
                </div>
                <ul className="relative mt-4 grid gap-2 border-t border-duo-line pt-4 text-xs font-bold text-duo-muted sm:grid-cols-3 dark:border-white/10 dark:text-[#A28E96]">
                  <li>✓ Código único de 6 caracteres por sala</li>
                  <li>✓ Matchmaking por rango y RP</li>
                  <li>✓ Marcador y respuestas en tiempo real</li>
                </ul>
                <div className="relative mt-5 grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => void abrirSala()}
                    disabled={buscando}
                    className="boton-amigable inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#7E3D1C] bg-[#B25C36] px-4 py-3 text-sm font-semibold text-white hover:bg-[#9E4E2C] disabled:opacity-60"
                  >
                    Crear sala
                  </button>
                  <button
                    type="button"
                    onClick={() => void buscarRival()}
                    disabled={buscando || estadoRed !== "online"}
                    className="boton-amigable inline-flex min-h-[46px] items-center justify-center rounded-xl border-2 border-b-4 border-[#5C0A1B] bg-[#B81D38] text-white active:translate-y-0.5 active:border-b-2 px-4 py-3 text-sm font-extrabold hover:brightness-110 disabled:opacity-60"
                  >
                    Buscar rival
                  </button>
                </div>
              </TarjetaBento>
            </div>

            <Tarjeta>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="titulo-editorial text-lg uppercase">Rivales conectados</h2>
                  <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                    Se actualiza en tiempo real · {estadoRed === "online" ? "red activa" : "esperando red"}
                  </p>
                </div>
                <div className="flex w-full flex-col gap-2 sm:w-auto">
                  <label
                    htmlFor="codigo-sala"
                    className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]"
                  >
                    Código de sala
                  </label>
                  <div className="flex w-full items-stretch gap-2">
                    <input
                      id="codigo-sala"
                      value={codigoEntrada}
                      onChange={(evento) => setCodigoEntrada(evento.target.value.toUpperCase())}
                      placeholder="CÓDIGO (6)"
                      aria-label="Código de sala para unirse"
                      aria-describedby="ayuda-codigo-sala"
                      maxLength={6}
                      autoCapitalize="characters"
                      spellCheck={false}
                      className="entrada-amigable min-w-0 flex-1 rounded-xl border border-duo-line bg-white px-3 py-2.5 text-center text-sm font-bold outline-none placeholder:font-bold placeholder:tracking-normal focus:border-duo-blue sm:w-56 dark:border-white/10 dark:bg-[#0E1119] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => void unirseConCodigo()}
                      disabled={codigoEntrada.length !== 6}
                      className="boton-tactil shrink-0 rounded-xl border border-white/15 bg-[#141824] px-4 py-2.5 text-xs font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Unirme
                    </button>
                  </div>
                  <p id="ayuda-codigo-sala" className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                    Escribe los 6 caracteres que te compartió tu compañero.
                  </p>
                </div>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {jugadoresCercanos.length === 0 && (
                  <div className="col-span-full flex flex-col items-center gap-3 rounded-2xl border border-dashed border-duo-line bg-duo-panel/60 px-4 py-7 text-center dark:border-white/10 dark:bg-[#0E1119]/60">
                    <span className="relative flex h-14 w-14 items-center justify-center">
                      <span className="animar-radar absolute inset-0 rounded-full border border-claret-300" />
                      <span className="absolute inset-2 rounded-full border border-claret-300/60" />
                      <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-claret-500 text-white">
                        <Icono nombre="ruta" className="h-3.5 w-3.5" />
                      </span>
                    </span>
                    <div>
                      <p className="text-sm font-bold text-duo-ink dark:text-white">
                        Nadie está buscando ahora mismo
                      </p>
                      <p className="mt-1 text-xs font-bold text-duo-muted dark:text-[#A28E96]">
                        Crea una sala o comparte tu enlace para invitar a un compañero.
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => void abrirSala()}
                        className="boton-tactil rounded-xl border-2 border-b-4 border-[#5C0A1B] bg-[#B81D38] text-white active:translate-y-0.5 active:border-b-2 px-4 py-2 text-xs font-extrabold"
                      >
                        Crear sala
                      </button>
                      <button
                        type="button"
                        onClick={() => void copiarInvitacion()}
                        className="boton-tactil rounded-xl border border-white/15 bg-[#141824] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Copiar enlace de sala
                      </button>
                    </div>
                  </div>
                )}
                {jugadoresCercanos.map((otro) => (
                  <div
                    key={otro.id}
                    className="flex items-center gap-2 rounded-2xl border border-duo-line bg-duo-panel/60 p-2 dark:border-white/10 dark:bg-[#141824]/50"
                  >
                    <AvatarPersonaje
                      personaje={avatarPorId(otro.avatarId)}
                      sizeClass="h-10 w-10 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold">{otro.nombre}</p>
                      <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                        {otro.rango} · {otro.rp} RP
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void invitarA(otro)}
                      className="rounded-lg bg-claret-700 px-2 py-1 text-xs font-semibold uppercase text-white"
                    >
                      Retar
                    </button>
                  </div>
                ))}
              </div>
            </Tarjeta>
          </>
        )}

        {vista === "sala" && (
          <Tarjeta className="space-y-5 border-duo-line p-6 dark:border-white/10">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <Etiqueta color="bg-[#F6E4D6] text-[#7E3D1C] dark:bg-[#B25C36]/20 dark:text-[#E9C3A4]">
                  Sala privada
                </Etiqueta>
                <h2 className="titulo-editorial mt-3 text-2xl uppercase">
                  {codigoSala ?? "Conectando…"}
                </h2>
                <p className="mt-1 text-sm font-semibold text-duo-muted dark:text-[#A28E96]">
                  Comparte este código con tu rival. El duelo empieza cuando ambos están dentro.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (codigoSala) void navigator.clipboard?.writeText(codigoSala);
                }}
                className="rounded-xl border border-white/15 bg-[#141824] px-4 py-2 text-xs font-bold text-white"
              >
                Copiar código
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[avatarJugador, avatarRival].map((personaje, indice) => {
                const conectado = indice === 0 || Boolean(rivalDeSala);
                return (
                  <div
                    key={indice}
                    className={`flex items-center gap-3 rounded-2xl border p-3 ${
                      conectado
                        ? "border-duo-green bg-duo-green/10"
                        : "border-duo-line bg-duo-panel/60 dark:border-white/10 dark:bg-[#141824]/50"
                    }`}
                  >
                    <AvatarPersonaje personaje={personaje} sizeClass="h-12 w-12" />
                    <div>
                      <p className="text-xs font-bold uppercase">
                        {indice === 0 ? perfil.nombre_completo : rivalDeSala?.nombre ?? "Esperando rival…"}
                      </p>
                      <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                        {conectado ? "Conectado" : "Invita a alguien"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2 border-t border-duo-line pt-4 dark:border-white/10">
              <button
                type="button"
                onClick={() => void buscarRival()}
                className="rounded-xl border-2 border-b-4 border-[#5C0A1B] bg-[#B81D38] text-white active:translate-y-0.5 active:border-b-2 px-4 py-2 text-xs font-extrabold"
              >
                Buscar rival de la red
              </button>
              <button
                type="button"
                onClick={() => void volverMenu()}
                className="rounded-xl border border-white/15 bg-[#141824] px-4 py-2 text-xs font-bold text-white"
              >
                Salir de la sala
              </button>
            </div>
          </Tarjeta>
        )}

        {vista === "duelo" && !resultado && (
          <Tarjeta className="space-y-5 border-claret-200 p-5 dark:border-claret-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-3 gap-y-2">
                <AvatarPersonaje personaje={avatarJugador} sizeClass="hidden h-12 w-12 sm:block" />
                <div className="min-w-0 max-w-[9rem] flex-1 sm:max-w-none">
                  <p className="truncate text-xs font-bold uppercase">{perfil.nombre_completo}</p>
                  <p className="truncate text-xs font-semibold text-duo-muted dark:text-[#A28E96]">{rangoActual}</p>
                </div>
                <span className="shrink-0 text-2xl font-bold text-claret-700 dark:text-claret-300">
                  {puntosJugador}
                </span>
                <span className="shrink-0 text-sm font-bold text-duo-muted dark:text-[#A28E96]">VS</span>
                <span className="shrink-0 text-2xl font-bold text-[#C81E3C] dark:text-[#E38A98]">
                  {puntosRival}
                </span>
                <div className="min-w-0 max-w-[9rem] flex-1 sm:max-w-none">
                  <p className="truncate text-xs font-bold uppercase">{rival?.nombre ?? "Rival"}</p>
                  <p className="line-clamp-2 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                    {rival?.esBot ? `Bot · ${rival.precision ? Math.round(rival.precision * 100) : 60}% precisión` : `${rival?.rango} · ${rival?.rp} RP`}
                  </p>
                </div>
                <AvatarPersonaje personaje={avatarRival} sizeClass="hidden h-12 w-12 sm:block" />
              </div>
              <Etiqueta color={daPuntos ? "bg-duo-yellow/20 text-[#7E3D1C] dark:text-duo-yellow" : "bg-[#E9DDE1] text-duo-muted dark:bg-[#141824] dark:text-[#D9CDD2]"}>
                {daPuntos ? "+25 RP al ganar" : "0 RP · límite"}
              </Etiqueta>
            </div>

            <BarraAnimada
              valor={((indicePregunta + 1) / preguntas.length) * 100}
              etiqueta={`Pregunta ${indicePregunta + 1} de ${preguntas.length}`}
              color="bg-claret-500"
            />

            {mensajeRival && (
              <div className="flex items-center gap-2 rounded-xl bg-[#FDF2F4] px-3 py-2 text-xs font-bold italic text-[#8C0F26] dark:bg-[#C81E3C]/10 dark:text-[#E38A98]">
                <Icono nombre="usuario" className="h-4 w-4" />
                {rival?.nombre}: “{mensajeRival}”
              </div>
            )}

            {pregunta && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Etiqueta color="bg-claret-100 text-claret-800 dark:bg-claret-900 dark:text-claret-300">
                    {pregunta.categoria}
                  </Etiqueta>
                  <Etiqueta color="bg-[#F4E9EC] text-duo-muted dark:bg-[#141824] dark:text-[#D9CDD2]">
                    Dificultad {pregunta.dificultad}/5
                  </Etiqueta>
                </div>
                <h2 className="titulo-editorial text-lg leading-snug text-duo-ink dark:text-white">
                  {pregunta.enunciado}
                </h2>
                <div className="grid gap-2 sm:grid-cols-2">
                  {pregunta.opciones.map((opcion, indice) => {
                    const esElegida = opcionElegida === indice;
                    const mostrarCorrecta = Boolean(feedback);
                    const esCorrecta = opcion === pregunta.respuesta;
                    const estilo = mostrarCorrecta
                      ? esCorrecta
                        ? "border-duo-green bg-duo-green/15 text-duo-green-dark dark:text-duo-green"
                        : esElegida
                        ? "border-duo-red bg-duo-red/15 text-duo-red"
                        : "border-duo-line opacity-70 dark:border-white/10"
                      : esElegida
                      ? "border-claret-500 bg-claret-500/15"
                      : "border-duo-line bg-white hover:border-claret-300 hover:bg-claret-50 dark:border-white/10 dark:bg-[#0E1119] dark:hover:bg-white/5";
                    return (
                      <button
                        key={opcion}
                        type="button"
                        disabled={respondedJugador || Boolean(feedback)}
                        onClick={() => responder(indice)}
                        aria-pressed={esElegida}
                        className={`flex items-center gap-3 rounded-2xl border p-3 text-left text-sm font-bold transition ${estilo}`}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-black/10 text-xs font-bold uppercase">
                          {String.fromCharCode(65 + indice)}
                        </span>
                        <span className="flex-1">{opcion}</span>
                        {mostrarCorrecta && esCorrecta && <Icono nombre="check" className="h-4 w-4" />}
                        {mostrarCorrecta && esElegida && !esCorrecta && (
                          <Icono nombre="x" className="h-4 w-4" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {feedback && (
                  <div
                    role="status"
                    className={`animar-pop rounded-2xl border p-3 text-sm font-bold ${
                      feedback.esCorrecta
                        ? "border-duo-green bg-duo-green/10 text-duo-green-dark dark:text-duo-green"
                        : "border-duo-red bg-duo-red/10 text-duo-red"
                    }`}
                  >
                    <p className="font-bold uppercase">
                      {feedback.esCorrecta ? "¡Correcto! +1 para ti" : "Respuesta incorrecta · +1 para tu rival"}
                    </p>
                    <p className="mt-1">Respuesta: {feedback.respuestaCorrecta}</p>
                    <p className="mt-1 text-xs font-semibold opacity-90">{feedback.explicacion}</p>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => void abandonar()}
              className="rounded-xl border border-[#8C0F26] bg-[#C81E3C] px-4 py-2 text-xs font-bold text-white"
            >
              Salir del duelo
            </button>
          </Tarjeta>
        )}

        {vista === "duelo" && resultado && (
          <Tarjeta className="space-y-5 p-6 text-center">
            <Etiqueta
              color={
                resultado.desenlace === "victoria"
                  ? "bg-duo-green/20 text-duo-green-dark dark:text-duo-green"
                  : resultado.desenlace === "derrota"
                  ? "bg-duo-red/20 text-duo-red"
                  : "bg-[#E9DDE1] text-duo-muted dark:bg-[#141824] dark:text-[#D9CDD2]"
              }
            >
              {resultado.desenlace}
            </Etiqueta>
            <h2 className="titulo-editorial animar-pop text-3xl uppercase">
              {resultado.desenlace === "victoria"
                ? "¡Victoria!"
                : resultado.desenlace === "derrota"
                ? "Duelo perdido"
                : "Empate técnico"}
            </h2>
            <p className="text-sm font-bold text-duo-muted dark:text-[#A28E96]">{resultado.mensaje}</p>
            <div className="mx-auto flex max-w-sm items-center justify-center gap-6 rounded-2xl bg-duo-panel p-4 dark:bg-[#141824]">
              <div>
                <p className="text-3xl font-bold text-claret-700 dark:text-claret-300">
                  {resultado.puntosJugador}
                </p>
                <p className="text-xs font-semibold uppercase text-duo-muted dark:text-[#A28E96]">Tú</p>
              </div>
              <span className="text-lg font-bold text-duo-muted dark:text-[#A28E96]">—</span>
              <div>
                <p className="text-3xl font-bold text-[#C81E3C] dark:text-[#E38A98]">
                  {resultado.puntosRival}
                </p>
                <p className="text-xs font-semibold uppercase text-duo-muted dark:text-[#A28E96]">{rival?.nombre}</p>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => void revancha()}
                className="rounded-2xl border-2 border-b-4 border-[#5C0A1B] bg-[#B81D38] text-white active:translate-y-0.5 active:border-b-2 px-5 py-2.5 text-xs font-extrabold transition hover:brightness-110"
              >
                Revancha
              </button>
              <button
                type="button"
                onClick={() => void volverMenu()}
                className="rounded-2xl border border-white/15 bg-[#141824] px-5 py-2.5 text-xs font-bold text-white transition hover:brightness-110"
              >
                Volver a la arena
              </button>
            </div>
          </Tarjeta>
        )}
      </main>

      <TransicionPresencia
        clave="invitacion"
        visible={Boolean(invitacion)}
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
      >
        {invitacion && (
          <Tarjeta className="w-full max-w-md space-y-4 p-6 text-center">
            <AvatarPersonaje
              personaje={avatarPorId(invitacion.jugador.avatarId)}
              sizeClass="mx-auto h-16 w-16"
            />
            <h2 className="titulo-editorial text-xl uppercase">¡Te retan a un duelo!</h2>
            <p className="text-sm font-bold text-duo-muted dark:text-[#A28E96]">
              {invitacion.jugador.nombre} · {invitacion.rango} · sala {invitacion.codigo}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => void aceptarInvitacion()}
                className="rounded-2xl border border-duo-green-dark bg-duo-green px-5 py-2.5 text-xs font-bold uppercase text-white"
              >
                Aceptar
              </button>
              <button
                type="button"
                onClick={() => setInvitacion(null)}
                className="rounded-2xl border border-white/15 bg-[#141824] px-5 py-2.5 text-xs font-bold uppercase text-white"
              >
                Rechazar
              </button>
            </div>
          </Tarjeta>
        )}
      </TransicionPresencia>
    </div>
  );
}
