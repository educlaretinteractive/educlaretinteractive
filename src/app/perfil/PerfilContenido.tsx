"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePerfil } from "@/lib/usePerfil";
import ConfiguracionClaret from "@/components/ConfiguracionClaret";
import MiSalonConfiguracion from "./MiSalonConfiguracion";
import { supabase } from "@/lib/supabase";
import { playSuccess } from "@/lib/sfx";
import {
  useRankedOnline,
  type InvitacionRanked,
  type JugadorRankedOnline,
} from "@/lib/rankedOnline";
import Header from "@/components/Header";
import {
  AvatarPersonaje,
  PERSONAJES_CLARET,
  skinDesbloqueada,
  type PersonajeAvatar,
  type RangoRankedNombre,
} from "@/lib/personajesClaret";
import {
  calcularRangoRanked,
  type EstadoRankedPerfil,
} from "@/lib/ranked";
import {
  CLAVE_SECCIONES_COMPLETADAS,
  useAvatarId,
  useEstadoRankedSincronizado,
  useEtapaDesbloqueada,
  useSincronizacionProgreso,
} from "@/lib/progreso";
import { useAlmacen } from "@/lib/almacen";
import { calcularLogros, resumenLogros } from "@/lib/logros";
import {
  ETIQUETAS_CATEGORIA,
  ETIQUETAS_RAREZA,
  ITEMS_PODER,
  ITEMS_TIENDA,
  ITEM_POR_ID,
  TITULOS_RACHA,
  aplicarCompraServidor,
  comprarItem,
  desequiparCosmetico,
  equiparCosmetico,
  itemEquipado,
  poseeItem,
  puedeComprar,
  rarezaItem,
  useSincronizacionMoneda,
  type CategoriaItemTienda,
  type ItemTienda,
  type SlotCosmetico,
} from "@/lib/tienda";
import {
  BarraProgreso,
  Boton,
  Etiqueta,
  Icono,
  Tarjeta,
  type NombreIcono,
} from "@/components/ui";
import { IndicadorCompartido, TransicionPresencia } from "@/components/motion";

interface NivelRankedInfo {
  nombre: RangoRankedNombre;
  rpMinimo: number;
  sigla: string;
  skinId: string;
  badgeBg: string;
  badgeText: string;
  borderActivo: string;
}

const RANGOS_RANKED: NivelRankedInfo[] = [
  { nombre: "Bronce", rpMinimo: 0, sigla: "BR", skinId: "rango-bronce-rojo", badgeBg: "bg-[#7E3D1C]/20", badgeText: "text-[#5A2A14] dark:text-[#E3B08A]", borderActivo: "border-[#7E3D1C]" },
  { nombre: "Plata", rpMinimo: 150, sigla: "PL", skinId: "rango-plata", badgeBg: "bg-[#E9DDE1]", badgeText: "text-duo-ink dark:text-[#EFE7EA]", borderActivo: "border-[#8A7680]" },
  { nombre: "Oro", rpMinimo: 350, sigla: "OR", skinId: "rango-oro", badgeBg: "bg-yellow-300/60", badgeText: "text-yellow-950 dark:text-yellow-300", borderActivo: "border-yellow-500" },
  { nombre: "Platino", rpMinimo: 600, sigla: "PT", skinId: "rango-platino", badgeBg: "bg-[#E9C3A4]/70", badgeText: "text-[#2A130A] dark:text-[#E3B08A]", borderActivo: "border-[#B25C36]" },
  { nombre: "Diamante", rpMinimo: 900, sigla: "DI", skinId: "rango-diamante", badgeBg: "bg-indigo-200/80", badgeText: "text-indigo-950 dark:text-indigo-300", borderActivo: "border-indigo-500" },
];

interface AmigoPerfil {
  nombre: string;
  personajeId: string;
  rango: string;
  rp: number;
  /** Id real de Realtime; permite ver si está online y retarlo directamente. */
  jugadorId?: string;
}

const AMIGOS_INICIALES: AmigoPerfil[] = [
  { nombre: "Valentina Ríos", personajeId: "rango-oro", rango: "Oro", rp: 420 },
  { nombre: "Mateo Quintero", personajeId: "basica-verde", rango: "Plata", rp: 265 },
  { nombre: "Sofía Velasco", personajeId: "basica-morada", rango: "Plata", rp: 190 },
  { nombre: "Andrés Mejía", personajeId: "rango-bronce-rojo", rango: "Bronce", rp: 110 },
];

const CLAVE_AMIGOS = "educlaret_amigos";
const LISTA_VACIA: string[] = [];

function parsearAmigos(raw: string): AmigoPerfil[] {
  try {
    const valor: unknown = JSON.parse(raw);
    if (!Array.isArray(valor)) return AMIGOS_INICIALES;
    return valor
      .filter(
        (x): x is AmigoPerfil =>
          Boolean(x) &&
          typeof (x as AmigoPerfil).nombre === "string" &&
          typeof (x as AmigoPerfil).personajeId === "string"
      )
      .map((amigo) => ({
        ...amigo,
        jugadorId:
          typeof amigo.jugadorId === "string" && amigo.jugadorId
            ? amigo.jugadorId
            : undefined,
      }))
      .slice(0, 50);
  } catch {
    return AMIGOS_INICIALES;
  }
}

function parsearCompletadas(raw: string): string[] {
  try {
    const valor: unknown = JSON.parse(raw);
    return Array.isArray(valor)
      ? valor.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

function parsearEnteroSeguro(raw: string): number {
  const valor: unknown = JSON.parse(raw);
  return typeof valor === "number" && Number.isFinite(valor) && valor >= 0
    ? Math.floor(valor)
    : 0;
}

interface RegistroPracticaResumen {
  aciertos: number;
  total: number;
}

const REGISTROS_PRACTICA_VACIOS: Record<string, RegistroPracticaResumen> = {};

function parsearRegistrosPractica(raw: string): Record<string, RegistroPracticaResumen> {
  const datos: unknown = JSON.parse(raw);
  if (!datos || typeof datos !== "object" || Array.isArray(datos)) return {};
  const salida: Record<string, RegistroPracticaResumen> = {};
  for (const [clave, valor] of Object.entries(datos)) {
    if (!valor || typeof valor !== "object") continue;
    const registro = valor as { aciertos?: unknown; total?: unknown };
    if (
      typeof registro.aciertos === "number" &&
      typeof registro.total === "number" &&
      registro.total > 0
    ) {
      salida[clave] = { aciertos: registro.aciertos, total: registro.total };
    }
  }
  return salida;
}

type PestañaPerfil =
  | "resumen"
  | "racha"
  | "skins"
  | "tienda"
  | "logros"
  | "amigos"
  | "configuracion";

const PESTAÑAS: { id: PestañaPerfil; texto: string; icono: NombreIcono }[] = [
  { id: "resumen", texto: "Resumen", icono: "usuario" },
  { id: "racha", texto: "Racha", icono: "fuego" },
  { id: "skins", texto: "Skins", icono: "corona" },
  { id: "tienda", texto: "Tienda y poderes", icono: "tienda" },
  { id: "logros", texto: "Logros", icono: "medalla" },
  { id: "amigos", texto: "Amigos", icono: "corazon" },
  { id: "configuracion", texto: "Configuración", icono: "ajustes" },
];

const botonEnlace =
  "inline-flex items-center justify-center rounded-2xl border border-duo-blue-dark bg-duo-blue px-5 py-2.5 text-xs font-bold text-white transition hover:brightness-105";

function AnilloNivel({ valor, nivel }: { valor: number; nivel: number }) {
  const porcentaje = Math.min(100, Math.max(0, valor));
  return (
    <div
      className="relative h-24 w-24 shrink-0"
      role="img"
      aria-label={`Nivel ${nivel}: ${porcentaje}% completado`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          strokeWidth="10"
          className="stroke-duo-line dark:stroke-white/10"
        />
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          className="stroke-duo-purple transition-all duration-500"
          strokeDasharray={`${(porcentaje / 100) * 264} 264`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold leading-none text-duo-ink dark:text-white">
          {nivel}
        </span>
        <span className="mt-0.5 text-xs font-semibold text-duo-muted">
          Nivel
        </span>
      </div>
    </div>
  );
}

export default function PerfilContenido({
  pestanaInicial,
}: {
  pestanaInicial?: string;
}) {
  const router = useRouter();
  const { perfil, cargando, setPerfil } = usePerfil("estudiante");
  useSincronizacionProgreso(perfil?.id);

  const [estadoRanked, setEstadoRanked] = useEstadoRankedSincronizado();
  const [avatarGuardado, setAvatarGuardado] = useAvatarId();
  const [etapaDesbloqueada] = useEtapaDesbloqueada();
  const [inventario, setInventario] = useSincronizacionMoneda(
    perfil?.id,
    perfil?.diamanticos,
    perfil?.racha_dias
  );
  const [amigos, guardarAmigos] = useAlmacen<AmigoPerfil[]>(
    CLAVE_AMIGOS,
    AMIGOS_INICIALES,
    parsearAmigos
  );
  const [completadas] = useAlmacen<string[]>(
    CLAVE_SECCIONES_COMPLETADAS,
    LISTA_VACIA,
    parsearCompletadas
  );
  const [mejorRacha, guardarMejorRacha] = useAlmacen<number>(
    `educlaret_mejor_racha:${perfil?.id ?? "invitado"}`,
    0,
    parsearEnteroSeguro
  );
  const [registrosPractica] = useAlmacen<Record<string, RegistroPracticaResumen>>(
    "educlaret_practica_aventura_registros",
    REGISTROS_PRACTICA_VACIOS,
    parsearRegistrosPractica
  );
  useEffect(() => {
    const racha = perfil?.racha_dias ?? 0;
    if (racha > mejorRacha) guardarMejorRacha(racha);
  }, [perfil?.racha_dias, mejorRacha, guardarMejorRacha]);

  const [pestaña, setPestaña] = useState<PestañaPerfil>(
    PESTAÑAS.some((p) => p.id === pestanaInicial)
      ? (pestanaInicial as PestañaPerfil)
      : "resumen"
  );
  const [filtroTienda, setFiltroTienda] = useState<CategoriaItemTienda | "todo">("todo");
  const [articuloDestacado, setArticuloDestacado] = useState(
    ITEMS_TIENDA[0].id
  );
  const [personajeSeleccionado, setPersonajeSeleccionado] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [nuevoAmigo, setNuevoAmigo] = useState("");
  const [busquedaAmigo, setBusquedaAmigo] = useState("");
  const avisoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refsPestañas = useRef<(HTMLButtonElement | null)[]>([]);

  const avisar = useCallback((texto: string) => {
    if (avisoTimer.current) clearTimeout(avisoTimer.current);
    setMensaje(texto);
    avisoTimer.current = setTimeout(() => setMensaje(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (avisoTimer.current) clearTimeout(avisoTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!PERSONAJES_CLARET.some((p) => p.id === avatarGuardado)) {
      setAvatarGuardado(PERSONAJES_CLARET[0].id);
    }
  }, [avatarGuardado, setAvatarGuardado]);

  const jugadorOnline = useMemo<JugadorRankedOnline | null>(
    () =>
      pestaña === "amigos" && perfil
        ? {
            id: perfil.id,
            nombre: perfil.nombre_completo || "Estudiante Claret",
            avatarId: avatarGuardado,
            rango: calcularRangoRanked(estadoRanked.rp),
            rp: estadoRanked.rp,
            prestigio: estadoRanked.prestigio,
          }
        : null,
    [avatarGuardado, estadoRanked.prestigio, estadoRanked.rp, pestaña, perfil]
  );

  const alRecibirInvitacion = useCallback(
    (invitacion: InvitacionRanked) => {
      avisar(
        `${invitacion.jugador.nombre} te invitó a un duelo en la sala ${invitacion.codigo}. Abre Ranked para aceptarlo.`
      );
    },
    [avisar]
  );

  const alRecibirMensaje = useCallback(() => undefined, []);

  const { estadoRed, jugadoresRed } = useRankedOnline({
    jugador: jugadorOnline,
    alRecibirInvitacion,
    alRecibirMensaje,
  });

  function seleccionarSkin(pj: PersonajeAvatar) {
    if (!skinDesbloqueada(pj, estadoRanked.rp, inventario.skins)) {
      if (pj.esDeTienda) {
        avisar(`${pj.nombre} está en la tienda. Cómprala con Diamanticos.`);
        setPestaña("tienda");
      } else {
        avisar(`Se desbloquea al llegar a ${pj.rangoRequerido} (${pj.rpRequerido} RP).`);
      }
      return;
    }
    setPersonajeSeleccionado(pj.id);
    avisar(`${pj.nombre} seleccionada. Pulsa “Guardar skin” para equiparla.`);
  }

  function guardarPersonaje() {
    const id = personajeSeleccionado ?? avatarGuardado;
    const elegida = PERSONAJES_CLARET.find((p) => p.id === id) ?? PERSONAJES_CLARET[0];
    if (!skinDesbloqueada(elegida, estadoRanked.rp, inventario.skins)) {
      avisar("Esa skin aún no está desbloqueada.");
      return;
    }
    setAvatarGuardado(elegida.id);
    setPersonajeSeleccionado(null);
    avisar(`¡${elegida.nombre} equipada!`);
  }

  function subirPrestigio() {
    if (estadoRanked.rp < 900) return;
    const siguiente: EstadoRankedPerfil = {
      ...estadoRanked,
      rp: 0,
      prestigio: estadoRanked.prestigio + 1,
    };
    setEstadoRanked(siguiente);
    const equipada =
      PERSONAJES_CLARET.find((p) => p.id === avatarGuardado) ?? PERSONAJES_CLARET[0];
    let avisoExtra = "";
    if (equipada.rpRequerido > 0) {
      setAvatarGuardado(PERSONAJES_CLARET[0].id);
      setPersonajeSeleccionado(null);
      avisoExtra = " Tu skin de rango volvió a la básica.";
    }
    avisar(`¡Subiste a Prestigio ${siguiente.prestigio}! Tu RP se reinició a 0.${avisoExtra}`);
  }

  async function comprar(item: ItemTienda) {
    if (!perfil) return;

    if (item.id === "congelante-racha" && perfil.id) {
      const { data, error: err } = await supabase.rpc("comprar_congelante_racha");
      const sinRPC = Boolean(
        err && ["PGRST202", "42883", "404"].includes(err.code ?? "")
      );
      if (err && !sinRPC) {
        avisar(err.message || "No se pudo registrar la compra. Inténtalo de nuevo.");
        return;
      }
      if (!err && data && typeof data === "object") {
        const respuesta = data as {
          diamanticos_total?: unknown;
          congelantes_racha?: unknown;
        };
        if (
          typeof respuesta.diamanticos_total === "number" &&
          typeof respuesta.congelantes_racha === "number"
        ) {
          setInventario(
            aplicarCompraServidor(
              inventario,
              respuesta.diamanticos_total,
              respuesta.congelantes_racha
            )
          );
          setPerfil((p) =>
            p
              ? {
                  ...p,
                  diamanticos: respuesta.diamanticos_total as number,
                  congelantes_racha: respuesta.congelantes_racha as number,
                }
              : p
          );
          playSuccess();
          avisar("Congelante comprado y guardado en el servidor. Tu racha está protegida.");
          return;
        }
      }
      if (!sinRPC) {
        avisar("No se pudo registrar la compra. Inténtalo de nuevo.");
        return;
      }
    }

    if (!puedeComprar(inventario, item)) {
      avisar(
        poseeItem(inventario, item)
          ? "Ya tienes este artículo."
          : `Te faltan ${item.precio - inventario.diamanticos} Diamanticos.`
      );
      return;
    }

    const siguiente = comprarItem(inventario, item);
    if (!siguiente) return;
    setInventario(siguiente);
    playSuccess();
    avisar(
      item.id === "congelante-racha"
        ? "Congelante guardado en este dispositivo. Se sincronizará cuando el servidor esté disponible."
        : `¡${item.nombre} comprado por ${item.precio} Diamanticos!`
    );
  }

  function equipar(item: ItemTienda) {
    const siguiente = equiparCosmetico(inventario, item);
    if (!siguiente) {
      avisar("Primero compra este artículo en la tienda.");
      return;
    }
    setInventario(siguiente);
    avisar(`${item.nombre} equipado.`);
  }

  function desequipar(slot: SlotCosmetico) {
    setInventario(desequiparCosmetico(inventario, slot));
    avisar("Cosmético retirado.");
  }

  function agregarAmigo(e: React.FormEvent) {
    e.preventDefault();
    const limpio = nuevoAmigo.trim();
    if (!limpio) return;
    if (amigos.some((a) => a.nombre.toLowerCase() === limpio.toLowerCase())) {
      avisar("Ese compañero ya está en tu lista.");
      setNuevoAmigo("");
      return;
    }
    if (amigos.length >= 50) {
      avisar("Tu lista está llena (50 compañeros).");
      return;
    }
    const rotacion = PERSONAJES_CLARET[amigos.length % PERSONAJES_CLARET.length];
    guardarAmigos([
      ...amigos,
      { nombre: limpio, personajeId: rotacion.id, rango: "Plata", rp: 165 },
    ]);
    setNuevoAmigo("");
    avisar(`${limpio} se añadió a tu lista.`);
  }

  function quitarAmigo(nombre: string) {
    guardarAmigos(amigos.filter((a) => a.nombre !== nombre));
    avisar(`${nombre} se quitó de tu lista.`);
  }

  function agregarAmigoDesdeRed(jugador: JugadorRankedOnline) {
    if (
      amigos.some(
        (a) =>
          a.jugadorId === jugador.id ||
          a.nombre.toLowerCase() === jugador.nombre.toLowerCase()
      )
    ) {
      avisar("Ese compañero ya está en tu lista.");
      return;
    }
    if (amigos.length >= 50) {
      avisar("Tu lista está llena (50 compañeros).");
      return;
    }
    const avatarValido =
      PERSONAJES_CLARET.find((p) => p.id === jugador.avatarId)?.id ??
      PERSONAJES_CLARET[0].id;
    guardarAmigos([
      ...amigos,
      {
        nombre: jugador.nombre,
        personajeId: avatarValido,
        rango: jugador.rango,
        rp: jugador.rp,
        jugadorId: jugador.id,
      },
    ]);
    avisar(`${jugador.nombre} se añadió a tus amigos.`);
  }

  function moverPestaña(
    e: React.KeyboardEvent<HTMLButtonElement>,
    indice: number
  ) {
    let destino: number | null = null;
    if (e.key === "ArrowRight") destino = (indice + 1) % PESTAÑAS.length;
    else if (e.key === "ArrowLeft") destino = (indice - 1 + PESTAÑAS.length) % PESTAÑAS.length;
    else if (e.key === "Home") destino = 0;
    else if (e.key === "End") destino = PESTAÑAS.length - 1;
    if (destino === null) return;
    e.preventDefault();
    setPestaña(PESTAÑAS[destino].id);
    refsPestañas.current[destino]?.focus();
  }

  if (cargando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-duo-panel dark:bg-[#08090D]">
        <p className="text-sm font-bold text-duo-muted">
          Cargando perfil…
        </p>
      </div>
    );
  }

  if (!perfil) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-duo-panel px-4 dark:bg-[#08090D]">
        <Tarjeta className="w-full max-w-md space-y-4 text-center">
          <Icono nombre="usuario" className="mx-auto h-10 w-10 text-duo-blue" />
          <p className="text-sm font-bold text-duo-ink dark:text-white">
            No se pudo cargar tu perfil.
          </p>
          <Link href="/login" className={botonEnlace}>
            Volver a iniciar sesión
          </Link>
        </Tarjeta>
      </div>
    );
  }

  const idEquipada = personajeSeleccionado ?? avatarGuardado;
  const personajeActual =
    PERSONAJES_CLARET.find((p) => p.id === idEquipada) ?? PERSONAJES_CLARET[0];
  const rangoActual = calcularRangoRanked(estadoRanked.rp);
  const xpEnNivel = perfil.xp_total % 100;
  const xpMostrado = xpEnNivel === 0 && perfil.xp_total > 0 ? 100 : xpEnNivel;
  const puedePrestigio = estadoRanked.rp >= 900;
  const rangoSiguiente = RANGOS_RANKED.find((r) => r.rpMinimo > estadoRanked.rp);
  const siguienteRangoTexto = rangoSiguiente
    ? `Siguiente: ${rangoSiguiente.nombre} (${rangoSiguiente.rpMinimo} RP)`
    : "¡Listo para subir de Prestigio!";
  const marco = itemEquipado(inventario, "marco");
  const fondo = itemEquipado(inventario, "fondo");
  const conFondo = Boolean(fondo?.valor);
  const titulo = itemEquipado(inventario, "titulo");
  const logros = calcularLogros({ perfil, estadoRanked, completadas, inventario });
  const resumenLogro = resumenLogros(logros);
  const totalesPractica = Object.values(registrosPractica).reduce(
    (acumulado, registro) => ({
      aciertos: acumulado.aciertos + registro.aciertos,
      total: acumulado.total + registro.total,
    }),
    { aciertos: 0, total: 0 }
  );
  const precisionPractica =
    totalesPractica.total > 0
      ? Math.round((totalesPractica.aciertos / totalesPractica.total) * 100)
      : null;
  const siguienteTituloRacha = TITULOS_RACHA.find(
    (titulo) => perfil.racha_dias < titulo.diasRequeridos
  );
  const titulosRachaDesbloqueados = TITULOS_RACHA.filter(
    (titulo) => perfil.racha_dias >= titulo.diasRequeridos
  ).length;
  const itemsFiltrados =
    filtroTienda === "todo"
      ? ITEMS_TIENDA
      : ITEMS_TIENDA.filter((item) => item.categoria === filtroTienda);
  const articuloVisto = ITEM_POR_ID[articuloDestacado] ?? ITEMS_TIENDA[0];
  const rarezaVista = rarezaItem(articuloVisto);
  const vistaComprada = poseeItem(inventario, articuloVisto);
  const vistaEquipada = Boolean(
    articuloVisto.slot && itemEquipado(inventario, articuloVisto.slot)?.id === articuloVisto.id
  );
  const tituloVista =
    articuloVisto.slot === "titulo" && articuloVisto.valor
      ? articuloVisto.valor
      : titulo?.valor ?? "Sin título equipado";
  const personajeVista = articuloVisto.skinId
    ? PERSONAJES_CLARET.find((p) => p.id === articuloVisto.skinId) ?? personajeActual
    : personajeActual;
  const fondoVista =
    articuloVisto.slot === "fondo" && articuloVisto.valor
      ? articuloVisto.valor
      : "from-[#23030A] via-claret-900 to-claret-700";
  const jugadoresPorId = new Map(jugadoresRed.map((j) => [j.id, j]));
  const amigosEnLinea = amigos.filter(
    (amigo) => amigo.jugadorId && jugadoresPorId.has(amigo.jugadorId)
  ).length;
  const textoBusqueda = busquedaAmigo.trim().toLowerCase();
  const amigosFiltrados = amigos.filter((amigo) =>
    amigo.nombre.toLowerCase().includes(textoBusqueda)
  );
  const rivalesEnLinea = jugadoresRed.filter(
    (j) => !amigos.some((a) => a.jugadorId === j.id)
  );
  const textoRed =
    estadoRed === "online"
      ? `Red online · ${jugadoresRed.length} conectados`
      : estadoRed === "conectando"
      ? "Conectando con la red…"
      : estadoRed === "error"
      ? "Red no disponible"
      : "Red desconectada";

  return (
    <div className="min-h-screen bg-duo-panel pb-24 text-duo-ink lg:pb-0 dark:bg-[#08090D] dark:text-[#F4EEF0]">
      <Header perfil={perfil} />

      <main className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:space-y-6 lg:py-8">
        <section
          className={`relative overflow-hidden rounded-3xl border-2 border-b-[6px] border-[#2E0510] p-5 text-white sm:p-7 ${
            conFondo ? `bg-gradient-to-r ${fondo?.valor}` : "bg-[#3A0611]"
          }`}
          style={
            conFondo
              ? undefined
              : {
                  backgroundImage:
                    "radial-gradient(circle at 8% 0%, rgba(180,43,67,0.34), transparent 40%), radial-gradient(circle at 92% 112%, rgba(217,160,117,0.14), transparent 44%), linear-gradient(125deg, #23030A 0%, #3A0611 48%, #5A0B1A 100%)",
                }
          }
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.09] [background-image:linear-gradient(to_right,rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:48px_48px]" />
          <div aria-hidden="true" className="halo-lento pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#B42B43]/25 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
              <div className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl p-1">
                <div
                  className={`flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-b-4 border-[#F5B82E] bg-gradient-to-br from-[#23030A] via-claret-900 to-claret-700 p-1.5 ${
                    marco?.valor ?? ""
                  }`}
                >
                  <AvatarPersonaje personaje={personajeActual} sizeClass="h-16 w-16" />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <Etiqueta color="bg-[#D9A075] text-[#2A130A]">
                    {rangoActual} · {estadoRanked.rp} RP
                  </Etiqueta>
                  <span className="text-white/80 tabular-nums">
                    Nv {perfil.nivel} · {perfil.xp_total} XP
                  </span>
                  <span className="text-white/80 tabular-nums">
                    {inventario.diamanticos} Diamanticos · {estadoRanked.prestigio} prestigio
                  </span>
                  {personajeSeleccionado &&
                    personajeSeleccionado !== avatarGuardado && (
                      <Etiqueta color="bg-white/12 text-white">Vista previa</Etiqueta>
                    )}
                </div>
                <h1 className="titulo-editorial mt-2 truncate text-2xl sm:text-3xl lg:text-4xl">
                  {perfil.nombre_completo}
                </h1>
                {titulo && (
                  <p className="mt-1 text-xs font-semibold text-[#D9A075]">
                    “{titulo.valor}”
                  </p>
                )}
                <p className="mt-1 line-clamp-2 text-xs font-normal leading-relaxed text-[#E9C3A4]/85">
                  Código {perfil.codigo_anonimo}
                  {perfil.grado && perfil.seccion
                    ? ` · Grado ${perfil.grado} · Salón ${perfil.grado}${perfil.seccion}`
                    : ""}
                  {` · Etapa ${etapaDesbloqueada}/8 · Racha ${perfil.racha_dias} días · ${estadoRanked.victorias}V / ${estadoRanked.derrotas}D`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {personajeSeleccionado && personajeSeleccionado !== avatarGuardado && (
                <Boton variante="verde" onClick={guardarPersonaje}>
                  Guardar skin
                </Boton>
              )}
              <Boton variante="amarillo" onClick={() => setPestaña("tienda")}>
                Ir a la tienda
              </Boton>
              <Link
                href="/ranked"
                className="boton-amigable inline-flex min-h-[44px] items-center justify-center rounded-xl border-2 border-b-4 border-white/25 bg-white/10 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-white/20 active:translate-y-[2px] active:border-b-2"
              >
                Ir a Ranked
              </Link>
            </div>
          </div>

          <dl className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { t: "Nivel", v: `Nv ${perfil.nivel}`, d: `${perfil.xp_total} XP` },
              { t: "Racha", v: `${perfil.racha_dias} días`, d: "seguidos" },
              { t: "Etapa", v: `${etapaDesbloqueada}/8`, d: "desbloqueadas" },
              { t: "Diamanticos", v: `${inventario.diamanticos}`, d: `${estadoRanked.victorias}V / ${estadoRanked.derrotas}D` },
            ].map((dato) => (
              <div
                key={dato.t}
                className="rounded-2xl border-2 border-b-4 border-white/15 bg-black/20 px-3.5 py-2.5"
              >
                <dt className="text-xs font-bold text-white/70">{dato.t}</dt>
                <dd className="text-xl font-extrabold tabular-nums text-[#F5B82E]">{dato.v}</dd>
                <dd className="text-xs font-semibold text-white/70">{dato.d}</dd>
              </div>
            ))}
          </dl>

          {mensaje && (
            <p
              role="status"
              className="relative mt-4 rounded-lg border border-white/12 bg-black/25 px-4 py-2.5 text-xs font-medium text-white"
            >
              {mensaje}
            </p>
          )}
        </section>

        <div
          role="tablist"
          aria-label="Secciones del perfil"
          className="sin-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border-2 border-b-4 border-duo-line bg-white p-1.5 dark:border-white/10 dark:bg-[#0E1119]"
        >
          {PESTAÑAS.map((p, indice) => {
            const activa = pestaña === p.id;
            return (
              <button
                key={p.id}
                ref={(nodo) => {
                  refsPestañas.current[indice] = nodo;
                }}
                id={`pestana-${p.id}`}
                type="button"
                role="tab"
                data-sfx="tab"
                aria-selected={activa}
                aria-controls={`panel-${p.id}`}
                tabIndex={activa ? 0 : -1}
                onClick={() =>
                  p.id === "configuracion"
                    ? router.push("/configuracion")
                    : setPestaña(p.id)
                }
                onKeyDown={(e) => moverPestaña(e, indice)}
                className={`relative flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-extrabold transition ${
                  activa
                    ? "border-2 border-b-4 border-[#5C0A1B] bg-[#B81D38] text-white"
                    : "border-2 border-transparent text-duo-muted hover:bg-duo-panel dark:text-[#A28E96] dark:hover:bg-white/5"
                }`}
              >
                <Icono nombre={p.icono} className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{p.texto}</span>
                {activa && (
                  <IndicadorCompartido
                    id="ind-perfil"
                    className="absolute inset-x-3 -bottom-[3px] h-[3px]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {pestaña === "resumen" && (
          <div
            role="tabpanel"
            id="panel-resumen"
            aria-labelledby="pestana-resumen"
            className="grid gap-5 lg:grid-cols-2"
          >
            <Tarjeta className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="titulo-editorial text-lg text-duo-ink dark:text-white">
                    Tu progreso
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                    Tu avance de un vistazo
                  </p>
                </div>
                <Etiqueta color="bg-duo-purple/15 text-duo-purple-dark dark:text-duo-purple">
                  Nivel {perfil.nivel}
                </Etiqueta>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-duo-line bg-duo-panel/60 p-4 sm:gap-4 dark:border-white/10 dark:bg-[#141824]/40">
                <AnilloNivel valor={xpMostrado} nivel={perfil.nivel} />
                <div className="min-w-[150px] flex-1 space-y-3">
                  <BarraProgreso
                    valor={xpMostrado}
                    color="bg-duo-purple"
                    etiqueta={`${xpMostrado}/100 XP de nivel`}
                  />
                  <BarraProgreso
                    valor={Math.min(
                      100,
                      (perfil.racha_dias /
                        (siguienteTituloRacha?.diasRequeridos ?? 100)) *
                        100
                    )}
                    color="bg-[#B25C36]"
                    etiqueta={`Racha: ${perfil.racha_dias}/${
                      siguienteTituloRacha?.diasRequeridos ?? 100
                    } días`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {[
                  { icono: "rayo" as const, etiqueta: "XP total", valor: perfil.xp_total.toLocaleString("es-ES"), color: "text-oro-texto dark:text-duo-yellow", detalle: "" },
                  { icono: "trofeo" as const, etiqueta: "Nivel", valor: `Nv ${perfil.nivel}`, color: "text-duo-purple-dark dark:text-duo-purple", detalle: "" },
                  { icono: "fuego" as const, etiqueta: "Racha actual", valor: `${perfil.racha_dias} días`, color: "text-[#B25C36]", detalle: "" },
                  { icono: "medalla" as const, etiqueta: "Mejor racha", valor: `${Math.max(mejorRacha, perfil.racha_dias)} días`, color: "text-[#B25C36]", detalle: "" },
                  { icono: "ruta" as const, etiqueta: "Lecciones", valor: `${completadas.length} secciones`, color: "text-duo-green-dark dark:text-duo-green", detalle: "" },
                  { icono: "check" as const, etiqueta: "Precisión", valor: precisionPractica === null ? "—" : `${precisionPractica}%`, color: "text-[#8C4A26] dark:text-[#E3B08A]", detalle: precisionPractica === null ? "Sin práctica aún" : "Práctica libre" },
                ].map((dato) => (
                  <div
                    key={dato.etiqueta}
                    className="rounded-2xl border border-duo-line bg-white p-3 text-center dark:border-white/10 dark:bg-[#0E1119]"
                  >
                    <Icono nombre={dato.icono} className={`mx-auto h-5 w-5 ${dato.color}`} />
                    <p className="mt-1.5 text-base font-bold leading-none text-duo-ink dark:text-white">
                      {dato.valor}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                      {dato.etiqueta}
                    </p>
                    {dato.detalle && (
                      <p className="mt-0.5 text-xs font-semibold text-duo-muted dark:text-[#8A7680]">
                        {dato.detalle}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                Gana Diamanticos al aprender y gástalos en skins, marcos, fondos,
                títulos y congelantes. No hay ventajas competitivas en la tienda.
              </p>
              <div className="flex flex-wrap gap-2">
                <Boton variante="amarillo" onClick={() => setPestaña("racha")}>
                  Ver racha
                </Boton>
                <Boton variante="azul" onClick={() => setPestaña("tienda")}>
                  Ver tienda
                </Boton>
                <Link href="/dashboard" className={botonEnlace}>
                  Aprender
                </Link>
              </div>
            </Tarjeta>

            <Tarjeta className="space-y-4">
              <div>
                <h2 className="titulo-editorial text-lg text-duo-ink dark:text-white">
                  Rangos Ranked
                </h2>
                <p className="mt-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                  Gana duelos para subir de rango. Al llegar a Diamante puedes subir
                  de Prestigio.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="text-duo-ink dark:text-white">
                  {rangoActual} · {estadoRanked.rp} RP · {estadoRanked.victorias}V /{" "}
                  {estadoRanked.derrotas}D
                </span>
                <span className="text-duo-purple-dark dark:text-duo-purple">
                  {siguienteRangoTexto}
                </span>
              </div>
              <BarraProgreso
                valor={Math.min(100, (estadoRanked.rp / 900) * 100)}
                color="bg-duo-purple"
                etiqueta={`Progreso a Diamante (${estadoRanked.rp}/900 RP)`}
              />
              <Boton
                variante="amarillo"
                onClick={subirPrestigio}
                disabled={!puedePrestigio}
                className="w-full"
              >
                {puedePrestigio
                  ? `Subir a Prestigio ${estadoRanked.prestigio + 1}`
                  : "Prestigio bloqueado (900 RP)"}
              </Boton>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {RANGOS_RANKED.map((r) => {
                  const activo = rangoActual === r.nombre;
                  const skin =
                    PERSONAJES_CLARET.find((p) => p.id === r.skinId) ??
                    PERSONAJES_CLARET[0];
                  return (
                    <div
                      key={r.nombre}
                      className={`rounded-2xl border p-2.5 text-center ${
                        activo ? r.borderActivo : "border-duo-line dark:border-white/10"
                      }`}
                    >
                      <div
                        className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl p-1 ${r.badgeBg}`}
                      >
                        <AvatarPersonaje personaje={skin} sizeClass="h-10 w-10" />
                      </div>
                      <p className={`mt-1.5 text-xs font-semibold ${r.badgeText}`}>
                        {r.sigla} · {r.nombre}
                      </p>
                      <p className="text-xs font-semibold text-duo-muted">{r.rpMinimo}+ RP</p>
                    </div>
                  );
                })}
              </div>
            </Tarjeta>

            <Tarjeta className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="titulo-editorial text-lg text-duo-ink dark:text-white">
                    Diamanticos
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                    Tu saldo para personalizar el perfil
                  </p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F6E4D6] text-[#8C4A26] dark:bg-[#B25C36]/20 dark:text-[#E3B08A]">
                  <Icono nombre="diamante" className="h-6 w-6" />
                </span>
              </div>
              <p className="rounded-2xl bg-[#F6E4D6] px-4 py-3 text-3xl font-bold text-[#7E3D1C] dark:bg-[#B25C36]/10 dark:text-[#E3B08A]">
                {inventario.diamanticos}
              </p>
              <p className="flex-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                Cada primer acierto en Aprender da 2 Diamanticos y cada sección
                completada da 5. Se guardan en tu inventario para comprar en la
                tienda.
              </p>
              {inventario.recordatorioActivo && (
                <Etiqueta color="bg-duo-green/15 text-duo-green-dark dark:text-duo-green">
                  Recordatorio de racha activo
                </Etiqueta>
              )}
              <Boton variante="amarillo" onClick={() => setPestaña("tienda")}>
                Canjear en tienda
              </Boton>
            </Tarjeta>

            <Tarjeta className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="titulo-editorial text-lg text-duo-ink dark:text-white">
                    Racha protegida
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                    Escudo para un día que falte
                  </p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F6E4D6] text-[#8C4A26] dark:bg-[#B25C36]/20 dark:text-[#E3B08A]">
                  <Icono nombre="nieve" className="h-6 w-6" />
                </span>
              </div>
              <p className="rounded-2xl bg-[#F6E4D6] px-4 py-3 text-3xl font-bold text-[#7E3D1C] dark:bg-[#B25C36]/10 dark:text-[#E3B08A]">
                {inventario.congelantes}
              </p>
              <p className="flex-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                Si estudias un día, al siguiente y faltas al otro, un congelante
                cubre el día perdido y tu racha continúa. Solo se gasta cuando hace
                falta; cuesta 25 Diamanticos en la tienda.
              </p>
              <Boton
                variante="azul"
                onClick={() => setPestaña(inventario.congelantes > 0 ? "racha" : "tienda")}
              >
                {inventario.congelantes > 0 ? "Ver racha protegida" : "Comprar congelante"}
              </Boton>
            </Tarjeta>
          </div>
        )}

        {pestaña === "racha" && (
          <div
            role="tabpanel"
            id="panel-racha"
            aria-labelledby="pestana-racha"
            className="space-y-5"
          >
            <Tarjeta className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <Icono nombre="fuego" className="h-7 w-7 text-[#B25C36]" />
                  <div>
                    <h2 className="titulo-editorial text-lg text-duo-ink dark:text-white">
                      Tu racha
                    </h2>
                    <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                      Estudia cada día para mantenerla viva.
                    </p>
                  </div>
                </div>
                <Etiqueta color="bg-[#F6E4D6] text-orange-800 dark:bg-[#2A130A]/60 dark:text-[#E3B08A]">
                  {titulosRachaDesbloqueados}/{TITULOS_RACHA.length} títulos ganados
                </Etiqueta>
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <p className="text-4xl font-bold text-[#8C4A26] dark:text-[#E3B08A]">
                  {perfil.racha_dias}
                </p>
                <p className="pb-1 text-sm font-bold text-duo-muted dark:text-[#A28E96]">
                  días seguidos
                </p>
              </div>

              {siguienteTituloRacha ? (
                <BarraProgreso
                  valor={
                    (perfil.racha_dias / siguienteTituloRacha.diasRequeridos) * 100
                  }
                  color="bg-[#B25C36]"
                  etiqueta={`Te faltan ${
                    siguienteTituloRacha.diasRequeridos - perfil.racha_dias
                  } días para “${siguienteTituloRacha.nombre}”`}
                />
              ) : (
                <p className="text-sm font-bold text-[#8C4A26] dark:text-[#E3B08A]">
                  ¡Todos los títulos desbloqueados! Eres una leyenda de la constancia.
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E9C3A4] bg-[#F6E4D6]/70 p-3 dark:border-[#B25C36]/30 dark:bg-[#B25C36]/10">
                <Icono nombre="nieve" className="h-5 w-5 text-[#8C4A26] dark:text-[#E3B08A]" />
                <p className="min-w-0 flex-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                  Tienes {inventario.congelantes} congelantes. Cubren un día faltado
                  sin romper la racha; se compran en la tienda.
                </p>
                <Boton variante="azul" onClick={() => setPestaña("tienda")}>
                  Ver poderes
                </Boton>
              </div>
            </Tarjeta>

            <Tarjeta className="space-y-4">
              <div>
                <h2 className="titulo-editorial text-lg text-duo-ink dark:text-white">
                  Títulos por constancia
                </h2>
                <p className="mt-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                  Se consiguen solos al llegar a cada meta. Puedes equipar el que
                  prefieras entre los ya ganados.
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {TITULOS_RACHA.map((tituloRacha) => {
                  const desbloqueado =
                    perfil.racha_dias >= tituloRacha.diasRequeridos;
                  const equipado = titulo?.id === tituloRacha.id;
                  return (
                    <div
                      key={tituloRacha.id}
                      className={`flex flex-col gap-2 rounded-2xl border p-3 ${
                        desbloqueado
                          ? "border-orange-200 bg-orange-50/70 dark:border-orange-900 dark:bg-[#2A130A]/30"
                          : "border-duo-line bg-duo-panel opacity-70 dark:border-white/10 dark:bg-[#141824]/40"
                      }`}
                    >
                      <div className="flex gap-3">
                        <Image
                          src={tituloRacha.imagen}
                          alt={`Título por ${tituloRacha.diasRequeridos} días de racha`}
                          width={64}
                          height={64}
                          unoptimized
                          className="h-16 w-16 shrink-0 rounded-xl border border-white object-cover dark:border-white/10"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-duo-ink dark:text-white">
                            {tituloRacha.nombre}
                          </p>
                          <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                            {desbloqueado
                              ? `Desbloqueado a los ${tituloRacha.diasRequeridos} días`
                              : `Faltan ${
                                  tituloRacha.diasRequeridos - perfil.racha_dias
                                } días`}
                          </p>
                          <BarraProgreso
                            valor={Math.min(
                              100,
                              (perfil.racha_dias / tituloRacha.diasRequeridos) * 100
                            )}
                            color="bg-[#B25C36]"
                            className="mt-1.5"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {equipado ? (
                          <>
                            <Etiqueta color="bg-duo-green/15 text-duo-green-dark dark:text-duo-green">
                              Equipado
                            </Etiqueta>
                            <button
                              type="button"
                              onClick={() => desequipar("titulo")}
                              className="text-xs font-semibold text-duo-muted underline underline-offset-2 dark:text-[#A28E96]"
                            >
                              Quitar
                            </button>
                          </>
                        ) : desbloqueado ? (
                          <Boton variante="verde" onClick={() => equipar(tituloRacha)}>
                            Equipar
                          </Boton>
                        ) : (
                          <Etiqueta color="bg-[#F4E9EC] text-duo-muted dark:bg-[#141824] dark:text-[#A28E96]">
                            Bloqueado
                          </Etiqueta>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Tarjeta>
          </div>
        )}

        {pestaña === "skins" && (
          <div
            role="tabpanel"
            id="panel-skins"
            aria-labelledby="pestana-skins"
          >
            <Tarjeta className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="titulo-editorial text-lg text-duo-ink dark:text-white">
                    Todas las skins ({PERSONAJES_CLARET.length})
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                    Unas se desbloquean por rango y otras se compran con Diamanticos.
                  </p>
                </div>
                {personajeSeleccionado && (
                  <Boton variante="verde" onClick={guardarPersonaje}>
                    Guardar skin
                  </Boton>
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {PERSONAJES_CLARET.map((pj) => {
                  const desbloqueada = skinDesbloqueada(
                    pj,
                    estadoRanked.rp,
                    inventario.skins
                  );
                  const activa = pj.id === idEquipada;
                  return (
                    <button
                      key={pj.id}
                      type="button"
                      onClick={() => seleccionarSkin(pj)}
                      aria-pressed={activa}
                      aria-label={`${activa ? "Equipada" : desbloqueada ? "Seleccionar" : "Bloqueada"}: ${pj.nombre}`}
                      className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                        activa
                          ? "border-duo-yellow bg-duo-yellow/10"
                          : desbloqueada
                          ? "border-duo-line bg-duo-panel hover:border-duo-green dark:border-white/10 dark:bg-[#141824]/50"
                          : "border-duo-line bg-white opacity-70 dark:border-white/10 dark:bg-[#0E1119]"
                      }`}
                    >
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1 ${
                          desbloqueada ? "" : "grayscale"
                        }`}
                      >
                        <AvatarPersonaje personaje={pj} sizeClass="h-10 w-10" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-duo-ink dark:text-white">
                          {pj.nombre}
                        </p>
                        <p className="truncate text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                          {desbloqueada
                            ? pj.esDeTienda
                              ? "Comprada en la tienda"
                              : pj.esDeRango
                              ? `Rango ${pj.rangoRequerido}`
                              : "Desbloqueada"
                            : pj.esDeTienda
                            ? "Disponible en la tienda"
                            : `${pj.rpRequerido} RP`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Tarjeta>
          </div>
        )}

        {pestaña === "tienda" && (
          <div
            role="tabpanel"
            id="panel-tienda"
            aria-labelledby="pestana-tienda"
            className="space-y-5"
          >
            <Tarjeta className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E9C3A4] bg-[#F6E4D6] p-4 dark:border-[#B25C36]/30 dark:bg-[#B25C36]/15">
                <div>
                  <p className="text-xs font-semibold text-[#7E3D1C] dark:text-[#E3B08A]">
                    Tu saldo
                  </p>
                  <p className="flex items-center gap-2 text-2xl font-bold text-[#7E3D1C] dark:text-[#E9C3A4]">
                    <Icono nombre="diamante" className="h-6 w-6" />
                    {inventario.diamanticos} Diamanticos
                  </p>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-[#E9C3A4] bg-white px-3 py-2 text-xs font-bold text-[#7E3D1C] dark:border-[#B25C36]/30 dark:bg-[#0E1119] dark:text-[#E3B08A]">
                  <Icono nombre="nieve" className="h-4 w-4" />
                  {inventario.congelantes} congelantes de racha
                </div>
              </div>

              <section aria-labelledby="titulo-poderes" className="space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-duo-blue-dark dark:text-duo-blue">
                      Poderes
                    </p>
                    <h2
                      id="titulo-poderes"
                      className="titulo-editorial text-lg text-duo-ink dark:text-white"
                    >
                      Protecciones listas para usar
                    </h2>
                  </div>
                  <Etiqueta color="bg-[#F6E4D6] text-[#7E3D1C] dark:bg-[#B25C36]/20 dark:text-[#E3B08A]">
                    {inventario.congelantes} congelantes · recordatorio{" "}
                    {inventario.recordatorioActivo ? "activo" : "inactivo"}
                  </Etiqueta>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {ITEMS_PODER.map((item) => {
                    const activo = poseeItem(inventario, item);
                    const cantidad =
                      item.id === "congelante-racha"
                        ? inventario.congelantes
                        : activo
                        ? 1
                        : 0;
                    return (
                      <div
                        key={item.id}
                        className="flex gap-3 rounded-2xl border border-[#E9C3A4] bg-[#F6E4D6]/70 p-3 dark:border-[#B25C36]/30 dark:bg-[#B25C36]/10"
                      >
                        <Image
                          src={item.imagen}
                          alt={`Ilustración de ${item.nombre}`}
                          width={88}
                          height={88}
                          unoptimized
                          className="h-24 w-24 shrink-0 rounded-xl border border-white bg-white object-cover shadow-sm dark:border-white/10"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-duo-ink dark:text-white">
                              {item.nombre}
                            </h3>
                            <Etiqueta color="bg-[#F6E4D6] text-[#7E3D1C] dark:bg-[#B25C36]/20 dark:text-[#E3B08A]">
                              {item.precio === 0 ? "Gratis" : `${item.precio} ◈`}
                            </Etiqueta>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                            {item.descripcion}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-[#7E3D1C] dark:text-[#E3B08A]">
                            Tienes: {cantidad}
                            {item.id === "congelante-racha" ? " congelantes" : ""}
                          </p>
                          <div className="mt-2">
                            {activo ? (
                              <Etiqueta color="bg-duo-green/15 text-duo-green-dark dark:text-duo-green">
                                Activado en tu inventario
                              </Etiqueta>
                            ) : (
                              <Boton
                                variante="azul"
                                disabled={!puedeComprar(inventario, item)}
                                onClick={() => comprar(item)}
                              >
                                {item.precio === 0 ? "Activar gratis" : "Comprar poder"}
                              </Boton>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section
                aria-labelledby="titulo-vista-previa"
                className="tarjeta-premium relative overflow-hidden rounded-2xl border border-duo-line bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-[#0E1119]"
              >
                <div
                  className="absolute inset-x-0 top-0 h-1.5 bg-claret-700"
                  aria-hidden="true"
                />
                <TransicionPresencia clave={articuloVisto.id} className="relative">
                  <div className="grid gap-5 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:items-stretch">
                  {/* Carnet: cabecera y pie fuera del área del marco para que nunca se solapen. */}
                  <div className="mx-auto flex w-full max-w-[260px] flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#0E1119] shadow-md sm:mx-0 sm:max-w-none">
                    <div className="relative z-20 flex items-center justify-between gap-2 bg-black/50 px-3 py-1.5 text-xs font-semibold text-white">
                      <span className="min-w-0 truncate">Carnet Claret</span>
                      <span className="shrink-0 tabular-nums">{etapaDesbloqueada}/8</span>
                    </div>
                    <div className="relative isolate p-3 sm:p-4">
                      <div
                        className={`absolute inset-3 rounded-2xl bg-gradient-to-br ${fondoVista}`}
                        aria-hidden="true"
                      />
                      {/* Escenario del avatar: separado del texto; el marco puede mostrar su ring sin recortarse. */}
                      <div className="relative z-10 grid min-h-28 place-items-center p-2">
                        <span
                          className={`relative flex h-[6.5rem] w-[6.5rem] items-center justify-center rounded-2xl ring-offset-2 ring-offset-[#08090D] ${
                            articuloVisto.slot === "marco" ? articuloVisto.valor ?? "" : ""
                          }`}
                        >
                          <AvatarPersonaje
                            personaje={personajeVista}
                            sizeClass="relative h-24 w-24"
                          />
                        </span>
                      </div>
                    </div>
                    <div className="superficie-3 relative z-20 border-t border-white/10 px-3 py-2 text-center">
                      <p className="truncate text-xs font-semibold text-duo-ink dark:text-white">
                        {perfil?.nombre_completo || "Estudiante Claret"}
                      </p>
                      <p className="mt-0.5 truncate text-xs font-semibold text-oro-texto dark:text-duo-yellow">
                        {tituloVista}
                      </p>
                    </div>
                  </div>

                  <div className="flex min-w-0 flex-col">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                        Vista previa en tu perfil
                      </p>
                      <Etiqueta color={ETIQUETAS_RAREZA[rarezaVista].clases}>
                        {ETIQUETAS_RAREZA[rarezaVista].texto}
                      </Etiqueta>
                    </div>
                    <h3
                      id="titulo-vista-previa"
                      className="mt-2 text-lg font-bold leading-tight text-duo-ink dark:text-white"
                    >
                      {articuloVisto.nombre}
                    </h3>
                    <p className="mt-1.5 text-xs font-semibold leading-relaxed text-duo-muted dark:text-[#A28E96]">
                      {articuloVisto.descripcion}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Etiqueta color="bg-claret-100 text-claret-800 dark:bg-claret-500/20 dark:text-claret-200">
                        {rangoActual} · {estadoRanked.rp} RP
                      </Etiqueta>
                      <Etiqueta color="bg-[#F6E4D6] text-[#7E3D1C] dark:bg-[#B25C36]/20 dark:text-[#E3B08A]">
                        {articuloVisto.precio === 0
                          ? "Gratis"
                          : `${articuloVisto.precio} Diamanticos`}
                      </Etiqueta>
                      <Etiqueta
                        color={
                          vistaEquipada
                            ? "bg-duo-green/15 text-duo-green-dark dark:text-duo-green"
                            : vistaComprada
                            ? "bg-[#F6E1E5] text-[#7C1428] dark:bg-[#B42B43]/20 dark:text-[#E38A98]"
                            : "bg-[#F4E9EC] text-duo-muted dark:bg-[#1A1F2B]/60 dark:text-[#EFE7EA]"
                        }
                      >
                        {vistaEquipada
                          ? "Equipado"
                          : vistaComprada
                          ? "En inventario"
                          : "Bloqueado"}
                      </Etiqueta>
                    </div>

                    <div className="mt-auto pt-4">
                      {!vistaComprada ? (
                        <Boton
                          variante="azul"
                          className="w-full sm:w-auto"
                          disabled={!puedeComprar(inventario, articuloVisto)}
                          onClick={() => comprar(articuloVisto)}
                        >
                          Comprar
                          <Icono nombre="diamante" className="h-3.5 w-3.5" />
                          {articuloVisto.precio}
                        </Boton>
                      ) : articuloVisto.slot && !vistaEquipada ? (
                        <Boton
                          variante="verde"
                          className="w-full sm:w-auto"
                          onClick={() => equipar(articuloVisto)}
                        >
                          Equipar ahora
                        </Boton>
                      ) : articuloVisto.slot && vistaEquipada ? (
                        <Boton
                          variante="fantasma"
                          className="w-full sm:w-auto"
                          onClick={() => desequipar(articuloVisto.slot!)}
                        >
                          Quitar
                        </Boton>
                      ) : (
                        <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                          Ya está en tu inventario.
                        </p>
                      )}
                    </div>
                  </div>
                  </div>
                </TransicionPresencia>
              </section>

              <div
                role="group"
                aria-label="Categorías de la tienda"
                className="sin-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-duo-line/70 bg-white/70 p-1.5 dark:border-white/10 dark:bg-[#0E1119]/60"
              >
                {(["todo", ...Object.keys(ETIQUETAS_CATEGORIA)] as (
                  | "todo"
                  | CategoriaItemTienda
                )[]).map((categoria) => {
                  const activo = filtroTienda === categoria;
                  return (
                    <button
                      key={categoria}
                      type="button"
                      aria-pressed={activo}
                      onClick={() => setFiltroTienda(categoria)}
                      className={`relative flex shrink-0 items-center rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        activo
                          ? "border-duo-green bg-duo-green/10 text-duo-green-dark dark:text-duo-green"
                          : "border-duo-line text-duo-muted hover:bg-duo-panel dark:border-white/10 dark:text-[#A28E96] dark:hover:bg-white/5"
                      }`}
                    >
                      <span className="relative z-10">
                        {categoria === "todo" ? "Todo" : ETIQUETAS_CATEGORIA[categoria]}
                      </span>
                      {activo && (
                        <IndicadorCompartido
                          id="ind-tienda"
                          className="absolute inset-x-2 -bottom-[3px] h-[3px]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {itemsFiltrados.map((item) => {
                  const comprado = poseeItem(inventario, item);
                  const equipado = Boolean(
                    item.slot && itemEquipado(inventario, item.slot)?.id === item.id
                  );
                  const destacado = articuloDestacado === item.id;
                  return (
                    <div
                      key={item.id}
                      onMouseEnter={() => setArticuloDestacado(item.id)}
                      onFocus={() => setArticuloDestacado(item.id)}
                      className={`tarjeta-premium flex flex-col rounded-2xl border bg-duo-panel p-4 transition dark:bg-[#141824]/40 ${
                        destacado
                          ? "border-duo-blue shadow-md ring-2 ring-duo-blue/20"
                          : "border-duo-line dark:border-white/10"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setArticuloDestacado(item.id)}
                        aria-label={`Ver vista previa de ${item.nombre}`}
                        className="superficie-2 relative flex w-full items-center justify-center rounded-2xl border p-3"
                      >
                        <Image
                          src={item.imagen}
                          alt={`Ilustración de ${item.nombre}`}
                          width={96}
                          height={96}
                          unoptimized
                          className="h-24 w-24 object-cover drop-shadow-sm"
                        />
                        <span className="absolute left-2 top-2">
                          <Etiqueta color={ETIQUETAS_RAREZA[rarezaItem(item)].clases}>
                            {ETIQUETAS_RAREZA[rarezaItem(item)].texto}
                          </Etiqueta>
                        </span>
                      </button>
                      <div className="mt-3 flex flex-wrap items-start justify-between gap-2">
                        <h3 className="min-w-0 flex-1 text-sm font-bold leading-tight text-duo-ink dark:text-white">
                          {item.nombre}
                        </h3>
                        <p className="flex shrink-0 items-center gap-1 rounded-xl bg-[#F6E4D6] px-2 py-1 text-sm font-bold text-[#7E3D1C] dark:bg-[#B25C36]/20 dark:text-[#E3B08A]">
                          <Icono nombre="diamante" className="h-4 w-4" />
                          {item.precio === 0 ? "0" : item.precio}
                        </p>
                      </div>
                      <div className="mt-2">
                        <Etiqueta
                          color={
                            equipado
                              ? "bg-duo-green/15 text-duo-green-dark dark:text-duo-green"
                              : comprado
                              ? "bg-[#F6E1E5] text-[#7C1428] dark:bg-[#B42B43]/20 dark:text-[#E38A98]"
                              : "bg-[#F4E9EC] text-duo-muted dark:bg-[#1A1F2B]/60 dark:text-[#EFE7EA]"
                          }
                        >
                          {equipado ? "Equipado" : comprado ? "Comprado" : "Bloqueado"}
                        </Etiqueta>
                      </div>
                      <p className="mt-2 flex-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                        {item.descripcion}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {!comprado && (
                          <Boton
                            variante="azul"
                            disabled={!puedeComprar(inventario, item)}
                            onClick={() => comprar(item)}
                          >
                            Comprar
                          </Boton>
                        )}
                        {item.slot && comprado && !equipado && (
                          <Boton variante="verde" onClick={() => equipar(item)}>
                            Equipar
                          </Boton>
                        )}
                        {item.slot && equipado && (
                          <Boton variante="fantasma" onClick={() => desequipar(item.slot!)}>
                            Quitar
                          </Boton>
                        )}
                        {item.categoria === "skin" && comprado && (
                          <button
                            type="button"
                            onClick={() => setPestaña("skins")}
                            className="text-xs font-semibold text-duo-blue-dark underline underline-offset-2 dark:text-duo-blue"
                          >
                            Ver en skins
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Tarjeta>
          </div>
        )}

        {pestaña === "logros" && (
          <div role="tabpanel" id="panel-logros" aria-labelledby="pestana-logros">
            <Tarjeta className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="titulo-editorial text-lg text-duo-ink dark:text-white">
                    Logros
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                    Se desbloquean solos con tu progreso. No dan ventajas, solo
                    reconocimiento.
                  </p>
                </div>
                <Etiqueta color="bg-duo-yellow/25 text-[#5A2A14] dark:text-duo-yellow">
                  {resumenLogro.completados}/{resumenLogro.total} desbloqueados
                </Etiqueta>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {logros.map((logro) => (
                  <div
                    key={logro.id}
                    className={`rounded-2xl border p-4 ${
                      logro.completado
                        ? "border-duo-green bg-duo-green/5"
                        : "border-duo-line bg-duo-panel opacity-80 dark:border-white/10 dark:bg-[#141824]/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                          logro.completado
                            ? "bg-duo-green/15 text-duo-green-dark dark:text-duo-green"
                            : "bg-white text-duo-muted dark:bg-[#0E1119] dark:text-[#8A7680]"
                        }`}
                      >
                        <Icono nombre={logro.icono} />
                      </span>
                      {logro.completado && (
                        <Icono
                          nombre="check"
                          className="h-5 w-5 text-duo-green-dark dark:text-duo-green"
                        />
                      )}
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-duo-ink dark:text-white">
                      {logro.nombre}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                      {logro.descripcion}
                    </p>
                    <BarraProgreso
                      valor={(logro.progreso / logro.meta) * 100}
                      color={logro.completado ? "bg-duo-green" : "bg-duo-purple"}
                      className="mt-3"
                      etiqueta={`${logro.progreso}/${logro.meta}`}
                    />
                  </div>
                ))}
              </div>
            </Tarjeta>
          </div>
        )}

        {pestaña === "amigos" && (
          <div
            role="tabpanel"
            id="panel-amigos"
            aria-labelledby="pestana-amigos"
            className="space-y-5"
          >
            <Tarjeta className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="titulo-editorial text-lg text-duo-ink dark:text-white">
                    Mis amigos ({amigos.length})
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                    {amigosEnLinea} en línea · {jugadoresRed.length} jugadores en la red
                  </p>
                </div>
                <Etiqueta
                  color={
                    estadoRed === "online"
                      ? "bg-duo-green/15 text-duo-green-dark dark:text-duo-green"
                      : "bg-[#F4E9EC] text-duo-muted dark:bg-[#141824] dark:text-[#A28E96]"
                  }
                >
                  {textoRed}
                </Etiqueta>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="search"
                  value={busquedaAmigo}
                  onChange={(e) => setBusquedaAmigo(e.target.value)}
                  placeholder="Buscar amigo…"
                  aria-label="Buscar amigo"
                  maxLength={40}
                  className="min-w-0 flex-1 rounded-xl border border-duo-line bg-white px-3.5 py-2.5 text-sm font-bold text-duo-ink outline-none focus:border-duo-blue dark:border-white/10 dark:bg-[#0E1119] dark:text-white"
                />
                <form onSubmit={agregarAmigo} className="flex gap-2">
                  <input
                    type="text"
                    value={nuevoAmigo}
                    onChange={(e) => setNuevoAmigo(e.target.value)}
                    placeholder="Nombre del compañero"
                    aria-label="Nombre del compañero"
                    maxLength={40}
                    className="min-w-0 flex-1 rounded-xl border border-duo-line bg-white px-3.5 py-2.5 text-sm font-bold text-duo-ink outline-none focus:border-duo-blue dark:border-white/10 dark:bg-[#0E1119] dark:text-white"
                  />
                  <Boton type="submit" variante="azul" disabled={!nuevoAmigo.trim()}>
                    Agregar
                  </Boton>
                </form>
              </div>

              {amigosFiltrados.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-duo-line p-6 text-center text-xs font-bold text-duo-muted dark:border-white/10 dark:text-[#A28E96]">
                  No hay amigos con ese nombre. Añade uno o invita a alguien de la red.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {amigosFiltrados.map((amigo) => {
                    const pj =
                      PERSONAJES_CLARET.find((p) => p.id === amigo.personajeId) ??
                      PERSONAJES_CLARET[0];
                    const enLinea = Boolean(
                      amigo.jugadorId && jugadoresPorId.has(amigo.jugadorId)
                    );
                    return (
                      <div
                        key={amigo.nombre}
                        className="flex items-center gap-3 rounded-2xl border border-duo-line bg-duo-panel p-3 dark:border-white/10 dark:bg-[#141824]/50"
                      >
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-duo-line bg-white p-1 dark:border-white/10 dark:bg-[#0E1119]">
                          <AvatarPersonaje personaje={pj} sizeClass="h-10 w-10" />
                          <span
                            aria-hidden="true"
                            className={`absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border border-white dark:border-white/10 ${
                              enLinea ? "bg-duo-green" : "bg-[#A28E96]"
                            }`}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-duo-ink dark:text-white">
                            {amigo.nombre}
                          </p>
                          <p className="truncate text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                            {pj.nombre} · {enLinea ? "En línea" : "Desconectado"}
                          </p>
                          <p className="text-xs font-semibold text-duo-purple-dark dark:text-duo-purple">
                            {amigo.rango} · {amigo.rp} RP
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col gap-1.5">
                          <Link
                            href={
                              amigo.jugadorId
                                ? `/ranked?retar=${encodeURIComponent(amigo.jugadorId)}`
                                : "/ranked"
                            }
                            className="rounded-lg border-b border-duo-blue-dark bg-duo-blue px-2.5 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
                            title={enLinea ? "Retar en Ranked" : "Buscar rivales en Ranked"}
                          >
                            Retar
                          </Link>
                          <button
                            type="button"
                            onClick={() => quitarAmigo(amigo.nombre)}
                            aria-label={`Quitar a ${amigo.nombre}`}
                            title={`Quitar a ${amigo.nombre}`}
                            className="flex h-7 w-full items-center justify-center rounded-lg border border-[#EDC2CA] text-[#C81E3C] transition hover:bg-[#FDF2F4] dark:border-[#C81E3C]/30 dark:text-[#E38A98] dark:hover:bg-[#C81E3C]/10"
                          >
                            <Icono nombre="x" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                Tu lista se guarda en este dispositivo. “Retar” abre Ranked y envía
                una invitación automática si el compañero está conectado.
              </p>
            </Tarjeta>

            <Tarjeta className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="titulo-editorial text-lg text-duo-ink dark:text-white">
                    En la red ahora
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                    Compañeros conectados al modo Ranked en este momento.
                  </p>
                </div>
                <Etiqueta color="bg-[#F6E4D6] text-[#7E3D1C] dark:bg-[#B25C36]/20 dark:text-[#E3B08A]">
                  {jugadoresRed.length} disponibles
                </Etiqueta>
              </div>

              {jugadoresRed.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-duo-line p-6 text-center text-xs font-bold text-duo-muted dark:border-white/10 dark:text-[#A28E96]">
                  Ahora mismo no hay nadie conectado. Puedes abrir Ranked y crear
                  una sala para compartir el código.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {jugadoresRed.map((jugador) => {
                    const pj =
                      PERSONAJES_CLARET.find((p) => p.id === jugador.avatarId) ??
                      PERSONAJES_CLARET[0];
                    return (
                      <div
                        key={jugador.id}
                        className="flex items-center gap-3 rounded-2xl border border-duo-line bg-duo-panel p-3 dark:border-white/10 dark:bg-[#141824]/50"
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-duo-green bg-white p-1 dark:border-duo-green dark:bg-[#0E1119]">
                          <AvatarPersonaje personaje={pj} sizeClass="h-10 w-10" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-duo-ink dark:text-white">
                            {jugador.nombre}
                          </p>
                          <p className="truncate text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                            {jugador.codigoSala
                              ? `En sala ${jugador.codigoSala}`
                              : "Disponible para duelo"}
                          </p>
                          <p className="text-xs font-semibold text-duo-purple-dark dark:text-duo-purple">
                            {jugador.rango} · {jugador.rp} RP
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => agregarAmigoDesdeRed(jugador)}
                            className="rounded-lg border-b border-duo-green-dark bg-duo-green px-2.5 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
                          >
                            Agregar
                          </button>
                          <Link
                            href={`/ranked?retar=${encodeURIComponent(jugador.id)}`}
                            className="rounded-lg border-b border-duo-blue-dark bg-duo-blue px-2.5 py-1.5 text-center text-xs font-semibold text-white transition hover:brightness-110"
                          >
                            Retar
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                  {rivalesEnLinea.length} de la red aún no están en tu lista.
                </p>
                <Link href="/ranked" className={botonEnlace}>
                  Buscar rival online
                </Link>
              </div>
            </Tarjeta>
          </div>
        )}

        {pestaña === "configuracion" && (
          <div
            role="tabpanel"
            id="panel-configuracion"
            aria-labelledby="pestana-configuracion"
            className="space-y-5"
          >
            <Tarjeta className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-bold text-duo-muted dark:text-[#A28E96]">
                También puedes abrir la configuración en una página propia.
              </p>
              <Link href="/configuracion" className={botonEnlace}>
                Abrir Configuración
              </Link>
            </Tarjeta>

            <MiSalonConfiguracion />
            <ConfiguracionClaret />
          </div>
        )}
      </main>
    </div>
  );
}
