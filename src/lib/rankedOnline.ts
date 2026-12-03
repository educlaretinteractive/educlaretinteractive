"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import type { PreguntaRanked } from "./preguntasRanked";

type Canal = ReturnType<typeof supabase.channel>;

const CANAL_RED = "educlaret-ranked-red-v1";
const CANAL_SALA = "educlaret-ranked-sala";
const ALFABETO_CODIGO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const LONGITUD_CODIGO = 6;

export interface JugadorRankedOnline {
  id: string;
  nombre: string;
  avatarId: string;
  rango: string;
  rp: number;
  prestigio: number;
}

export interface PresenciaRanked extends JugadorRankedOnline {
  codigoSala?: string | null;
  anfitrion?: boolean;
}

export interface InvitacionRanked {
  para: string;
  de: string;
  codigo: string;
  rango: string;
  jugador: JugadorRankedOnline;
}

export type MensajeSalaRanked =
  | { tipo: "listo"; de: string; jugador: JugadorRankedOnline }
  | {
      tipo: "inicio";
      de: string;
      semilla: number;
      rango: string;
      preguntas: string[];
      conPuntos: boolean;
    }
  | {
      tipo: "respuesta";
      de: string;
      indice: number;
      correcta: boolean;
      tiempoMs: number;
    }
  | { tipo: "abandonar"; de: string }
  | { tipo: "revancha"; de: string; semilla: number };

export type EstadoRedRanked = "desconectado" | "conectando" | "online" | "error";

const RANGOS = ["Bronce", "Plata", "Oro", "Platino", "Diamante"];

function texto(valor: unknown): string {
  return typeof valor === "string" ? valor : "";
}

function numero(valor: unknown): number {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : 0;
}

function esJugador(valor: unknown): valor is JugadorRankedOnline {
  if (!valor || typeof valor !== "object") return false;
  const j = valor as Record<string, unknown>;
  return (
    texto(j.id).length > 0 &&
    texto(j.nombre).length > 0 &&
    texto(j.avatarId).length > 0 &&
    texto(j.rango).length > 0
  );
}

function normalizarJugador(valor: JugadorRankedOnline): JugadorRankedOnline {
  return {
    id: texto(valor.id),
    nombre: texto(valor.nombre).slice(0, 60),
    avatarId: texto(valor.avatarId).slice(0, 48),
    rango: texto(valor.rango).slice(0, 20),
    rp: Math.max(0, Math.round(numero(valor.rp))),
    prestigio: Math.max(1, Math.round(numero(valor.prestigio))),
  };
}

function leerPresencia(canal: Canal, idPropio?: string): PresenciaRanked[] {
  const estado = canal.presenceState() as Record<string, Array<Record<string, unknown>>>;
  const jugadores: PresenciaRanked[] = [];
  for (const [clave, entradas] of Object.entries(estado)) {
    const primera = entradas?.[0];
    if (!primera || (idPropio && clave === idPropio)) continue;
    const jugador = {
      ...primera,
      id: texto(primera.id) || clave,
      nombre: texto(primera.nombre),
      avatarId: texto(primera.avatarId),
      rango: texto(primera.rango),
      rp: numero(primera.rp),
      prestigio: numero(primera.prestigio),
      codigoSala: primera.codigoSala === null ? null : texto(primera.codigoSala) || null,
      anfitrion: primera.anfitrion === true,
    };
    if (jugador.nombre && jugador.rango) jugadores.push(jugador);
  }
  return jugadores;
}

function validarCodigo(codigo: string): string | null {
  const limpio = codigo.trim().toUpperCase();
  return new RegExp(`^[A-Z2-9]{${LONGITUD_CODIGO}}$`).test(limpio) ? limpio : null;
}

/** Genera un código de 6 caracteres sin letras ambiguas. Se llama desde eventos, nunca al renderizar. */
export function crearCodigoSala(codigosOcupados: string[] = []): string {
  const ocupados = new Set(codigosOcupados.filter(Boolean).map((c) => c.toUpperCase()));
  let codigo = "";
  do {
    codigo = Array.from(
      { length: LONGITUD_CODIGO },
      () => ALFABETO_CODIGO[Math.floor(Math.random() * ALFABETO_CODIGO.length)]
    ).join("");
  } while (ocupados.has(codigo));
  return codigo;
}

function indiceRango(rango: string): number {
  const indice = RANGOS.indexOf(rango);
  return indice >= 0 ? indice : 0;
}

/** Elige al rival disponible más cercano en RP dentro de un rango razonable. */
export function elegirRival(
  jugadores: readonly JugadorRankedOnline[],
  jugador: JugadorRankedOnline
): JugadorRankedOnline | null {
  const candidatos = jugadores
    .filter((otro) => otro.id !== jugador.id)
    .map((otro) => ({
      otro,
      distancia:
        Math.abs(otro.rp - jugador.rp) +
        Math.abs(indiceRango(otro.rango) - indiceRango(jugador.rango)) * 80,
    }))
    .filter(({ otro, distancia }) => distancia <= 320 || otro.rango === jugador.rango)
    .sort((a, b) => a.distancia - b.distancia);
  return candidatos[0]?.otro ?? null;
}

function validarInvitacion(payload: unknown): InvitacionRanked | null {
  if (!payload || typeof payload !== "object") return null;
  const datos = payload as Record<string, unknown>;
  const codigo = validarCodigo(texto(datos.codigo));
  if (!codigo || !esJugador(datos.jugador)) return null;
  return {
    para: texto(datos.para),
    de: texto(datos.de),
    codigo,
    rango: texto(datos.rango).slice(0, 20),
    jugador: normalizarJugador(datos.jugador),
  };
}

function validarMensaje(payload: unknown): MensajeSalaRanked | null {
  if (!payload || typeof payload !== "object") return null;
  const datos = payload as Record<string, unknown>;
  const tipo = texto(datos.tipo);
  const de = texto(datos.de);
  if (!de) return null;

  if (tipo === "listo" && esJugador(datos.jugador)) {
    return { tipo, de, jugador: normalizarJugador(datos.jugador) };
  }
  if (tipo === "inicio") {
    const preguntas = Array.isArray(datos.preguntas)
      ? datos.preguntas.filter((id): id is string => typeof id === "string").slice(0, 20)
      : [];
    if (!Number.isFinite(datos.semilla) || preguntas.length === 0) return null;
    return {
      tipo,
      de,
      semilla: Number(datos.semilla),
      rango: texto(datos.rango).slice(0, 20) || "Plata",
      preguntas,
      conPuntos: datos.conPuntos !== false,
    };
  }
  if (tipo === "respuesta") {
    if (typeof datos.correcta !== "boolean") return null;
    return {
      tipo,
      de,
      indice: Math.max(0, Math.round(numero(datos.indice))),
      correcta: datos.correcta,
      tiempoMs: Math.max(0, Math.round(numero(datos.tiempoMs))),
    };
  }
  if (tipo === "abandonar" || tipo === "revancha") {
    return tipo === "abandonar"
      ? { tipo, de }
      : { tipo, de, semilla: Math.max(1, Math.round(numero(datos.semilla))) };
  }
  return null;
}

interface OpcionesRankedOnline {
  jugador: JugadorRankedOnline | null;
  alRecibirInvitacion: (invitacion: InvitacionRanked) => void;
  alRecibirMensaje: (mensaje: MensajeSalaRanked) => void;
}

/** Conexión Realtime por Broadcast/Presence: no necesita tablas ni service_role. */
export function useRankedOnline({
  jugador,
  alRecibirInvitacion,
  alRecibirMensaje,
}: OpcionesRankedOnline) {
  const [estadoRed, setEstadoRed] = useState<EstadoRedRanked>("desconectado");
  const [jugadoresRed, setJugadoresRed] = useState<PresenciaRanked[]>([]);
  const [jugadoresSala, setJugadoresSala] = useState<PresenciaRanked[]>([]);
  const [codigoSala, setCodigoSala] = useState<string | null>(null);

  const redRef = useRef<Canal | null>(null);
  const salaRef = useRef<Canal | null>(null);
  const jugadorRef = useRef<JugadorRankedOnline | null>(jugador);
  const invitacionRef = useRef(alRecibirInvitacion);
  const mensajeRef = useRef(alRecibirMensaje);

  useEffect(() => {
    jugadorRef.current = jugador;
  }, [jugador]);

  useEffect(() => {
    invitacionRef.current = alRecibirInvitacion;
  }, [alRecibirInvitacion]);

  useEffect(() => {
    mensajeRef.current = alRecibirMensaje;
  }, [alRecibirMensaje]);

  useEffect(() => {
    const yo = jugadorRef.current;
    if (!yo?.id) return;
    let activo = true;
    setEstadoRed("conectando");

    const canal = supabase.channel(CANAL_RED, {
      config: { presence: { key: yo.id } },
    });
    redRef.current = canal;

    canal.on("presence", { event: "sync" }, () => {
      if (activo) setJugadoresRed(leerPresencia(canal, yo.id));
    });

    canal.on("broadcast", { event: "invitacion" }, ({ payload }) => {
      if (!activo) return;
      const invitacion = validarInvitacion(payload);
      if (invitacion && invitacion.para === yo.id) invitacionRef.current(invitacion);
    });

    canal.subscribe((estado) => {
      if (!activo) return;
      if (estado === "SUBSCRIBED") {
        setEstadoRed("online");
        void canal.track({ ...yo, codigoSala: null, anfitrion: false });
      } else if (estado === "CHANNEL_ERROR" || estado === "TIMED_OUT") {
        setEstadoRed("error");
      }
    });

    return () => {
      activo = false;
      void canal.untrack();
      void supabase.removeChannel(canal);
      if (redRef.current === canal) redRef.current = null;
      setJugadoresRed([]);
      setEstadoRed("desconectado");
    };
  }, [jugador?.id]);

  useEffect(() => {
    if (!jugador || estadoRed !== "online" || codigoSala || !redRef.current) return;
    void redRef.current.track({ ...jugador, codigoSala: null, anfitrion: false });
  }, [codigoSala, estadoRed, jugador]);

  const abrirSala = useCallback(async (codigo: string, anfitrion: boolean) => {
    if (salaRef.current) {
      await salaRef.current.untrack();
      await supabase.removeChannel(salaRef.current);
      salaRef.current = null;
    }

    const yo = jugadorRef.current;
    const clave = yo?.id || `invitado-${codigo}`;
    const canal = supabase.channel(`${CANAL_SALA}:${codigo}`, {
      config: { presence: { key: clave } },
    });
    salaRef.current = canal;
    setCodigoSala(codigo);

    canal.on("presence", { event: "sync" }, () => {
      setJugadoresSala(leerPresencia(canal, clave));
    });
    canal.on("broadcast", { event: "mensaje" }, ({ payload }) => {
      const mensaje = validarMensaje(payload);
      if (mensaje) mensajeRef.current(mensaje);
    });

    await new Promise<void>((resolve) => {
      let resuelto = false;
      const terminar = () => {
        if (!resuelto) {
          resuelto = true;
          resolve();
        }
      };
      canal.subscribe((estado) => {
        if (
          estado === "SUBSCRIBED" ||
          estado === "CHANNEL_ERROR" ||
          estado === "TIMED_OUT" ||
          estado === "CLOSED"
        ) {
          terminar();
        }
      });
    });

    if (yo) await canal.track({ ...yo, codigoSala: codigo, anfitrion });
    return canal;
  }, []);

  const crearSala = useCallback(async () => {
    const codigo = crearCodigoSala(
      jugadoresRed.map((jugador) => jugador.codigoSala).filter((c): c is string => Boolean(c))
    );
    await redRef.current?.track({
      ...(jugadorRef.current ?? {
        id: "",
        nombre: "",
        avatarId: "basica-amarilla",
        rango: "Plata",
        rp: 0,
        prestigio: 1,
      }),
      codigoSala: codigo,
      anfitrion: true,
    });
    await abrirSala(codigo, true);
    return codigo;
  }, [abrirSala, jugadoresRed]);

  const unirseSala = useCallback(
    async (codigoCrudo: string, anfitrion = false) => {
      const codigo = validarCodigo(codigoCrudo);
      if (!codigo) throw new Error("El código de sala no es válido.");
      await redRef.current?.track({
        ...(jugadorRef.current ?? {
          id: "",
          nombre: "",
          avatarId: "basica-amarilla",
          rango: "Plata",
          rp: 0,
          prestigio: 1,
        }),
        codigoSala: codigo,
        anfitrion,
      });
      await abrirSala(codigo, anfitrion);
      return codigo;
    },
    [abrirSala]
  );

  const invitarJugador = useCallback(
    async (idDestino: string, codigo: string) => {
      const yo = jugadorRef.current;
      if (!yo || !redRef.current) return false;
      const respuesta = await redRef.current.send({
        type: "broadcast",
        event: "invitacion",
        payload: {
          para: idDestino,
          de: yo.id,
          codigo,
          rango: yo.rango,
          jugador: yo,
        },
      });
      return respuesta === "ok";
    },
    []
  );

  const enviarMensaje = useCallback(async (mensaje: MensajeSalaRanked) => {
    if (!salaRef.current) return;
    await salaRef.current.send({
      type: "broadcast",
      event: "mensaje",
      payload: mensaje,
    });
  }, []);

  const salirSala = useCallback(async () => {
    if (salaRef.current) {
      await salaRef.current.untrack();
      await supabase.removeChannel(salaRef.current);
      salaRef.current = null;
    }
    setJugadoresSala([]);
    setCodigoSala(null);
    const yo = jugadorRef.current;
    if (yo) await redRef.current?.track({ ...yo, codigoSala: null, anfitrion: false });
  }, []);

  return {
    estadoRed,
    jugadoresRed,
    jugadoresSala,
    codigoSala,
    crearSala,
    unirseSala,
    invitarJugador,
    enviarMensaje,
    salirSala,
  };
}

export function prepararPreguntasDeSala(
  preguntas: readonly PreguntaRanked[],
  ids: readonly string[]
): PreguntaRanked[] {
  const porId = new Map(preguntas.map((pregunta) => [pregunta.id, pregunta]));
  return ids
    .map((id) => porId.get(id))
    .filter((pregunta): pregunta is PreguntaRanked => Boolean(pregunta));
}
