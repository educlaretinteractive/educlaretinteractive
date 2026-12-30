"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { NombreIcono } from "@/components/Icono";
import { supabase } from "./supabase";

export const NOMBRE_MONEDA = "Diamantico";
export const NOMBRE_MONEDA_PLURAL = "Diamanticos";
export const DIAMANTICOS_POR_SECCION = 5;

export type CategoriaItemTienda =
  | "proteccion"
  | "skin"
  | "marco"
  | "fondo"
  | "titulo"
  | "utilidad";

export type SlotCosmetico = "marco" | "fondo" | "titulo";

export interface ItemTienda {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  categoria: CategoriaItemTienda;
  icono: NombreIcono;
  /** Id de skin en PERSONAJES_CLARET, cuando el artículo desbloquea un avatar. */
  skinId?: string;
  /** Espacio cosmético que ocupa, si aplica. */
  slot?: SlotCosmetico;
  /** Texto visible de los títulos. */
  texto?: string;
  /** Los consumibles se pueden comprar varias veces. */
  consumible?: boolean;
  /** Rareza fija para premios que no tienen precio. */
  rareza?: RarezaItem;
}

/** Mismo catálogo que public.catalogo_tienda: el servidor decide precio y propiedad. */
export const ITEMS_TIENDA: ItemTienda[] = [
  {
    id: "congelante-racha",
    nombre: "Congelante de racha",
    descripcion:
      "Guarda un día de racha. Si un día no estudias, se gasta uno solo y tu racha sigue viva.",
    precio: 25,
    categoria: "proteccion",
    icono: "nieve",
    consumible: true,
  },
  {
    id: "recordatorio-racha",
    nombre: "Recordatorio de racha",
    descripcion: "Muestra tu meta diaria en el perfil. Es gratis y no cambia tus recompensas.",
    precio: 0,
    categoria: "utilidad",
    icono: "campana",
  },
  {
    id: "skin-carmesi",
    nombre: "Águila Carmesí",
    descripcion: "Plumas rojo intenso y cresta doble.",
    precio: 80,
    categoria: "skin",
    icono: "pluma",
    skinId: "tienda-carmesi",
  },
  {
    id: "skin-esmeralda",
    nombre: "Águila Esmeralda",
    descripcion: "Alas verdes y cresta doble.",
    precio: 80,
    categoria: "skin",
    icono: "pluma",
    skinId: "tienda-esmeralda",
  },
  {
    id: "skin-zafiro",
    nombre: "Águila Zafiro",
    descripcion: "Visor azul y pico plateado.",
    precio: 100,
    categoria: "skin",
    icono: "pluma",
    skinId: "tienda-zafiro",
  },
  {
    id: "skin-obsidiana",
    nombre: "Águila Obsidiana",
    descripcion: "Plumaje oscuro con aureola dorada.",
    precio: 140,
    categoria: "skin",
    icono: "pluma",
    skinId: "tienda-obsidiana",
  },
  {
    id: "marco-dorado",
    nombre: "Marco dorado",
    descripcion: "Un aro dorado alrededor de tu águila. Solo estética.",
    precio: 40,
    categoria: "marco",
    icono: "marco",
    slot: "marco",
  },
  {
    id: "marco-claret",
    nombre: "Marco Claret",
    descripcion: "Aro ciruela con borde claro. Solo estética.",
    precio: 35,
    categoria: "marco",
    icono: "marco",
    slot: "marco",
  },
  {
    id: "fondo-atardecer",
    nombre: "Fondo atardecer",
    descripcion: "Cambia el cielo detrás de tu tarjeta de perfil. Solo estética.",
    precio: 50,
    categoria: "fondo",
    icono: "sol",
    slot: "fondo",
  },
  {
    id: "fondo-bosque",
    nombre: "Fondo bosque",
    descripcion: "Un cielo verde profundo para tu tarjeta de perfil. Solo estética.",
    precio: 50,
    categoria: "fondo",
    icono: "hoja",
    slot: "fondo",
  },
  {
    id: "titulo-constante",
    nombre: "Título: Aprendiz constante",
    descripcion: "Se muestra junto a tu nombre. No da ventajas en las lecciones.",
    precio: 30,
    categoria: "titulo",
    icono: "medalla",
    slot: "titulo",
    texto: "Aprendiz constante",
  },
  {
    id: "titulo-leyenda",
    nombre: "Título: Leyenda Claret",
    descripcion: "Un título de prestigio para tu perfil. Solo estética.",
    precio: 90,
    categoria: "titulo",
    icono: "corona",
    slot: "titulo",
    texto: "Leyenda Claret",
  },
  {
    id: "marco-laurel",
    nombre: "Corona de laurel",
    descripcion: "Hojas de laurel trenzadas alrededor de tu águila.",
    precio: 60,
    categoria: "marco",
    icono: "marco",
    slot: "marco",
  },
  {
    id: "marco-neon",
    nombre: "Marco neón",
    descripcion: "Un tubo de luz cobalto que brilla en rosa por fuera.",
    precio: 75,
    categoria: "marco",
    icono: "marco",
    slot: "marco",
  },
  {
    id: "marco-cristal",
    nombre: "Marco cristal",
    descripcion: "Un aro tallado que cambia de color según la luz.",
    precio: 120,
    categoria: "marco",
    icono: "marco",
    slot: "marco",
  },
  {
    id: "marco-estelar",
    nombre: "Órbita estelar",
    descripcion: "Tres estrellas giran despacio alrededor de tu águila.",
    precio: 160,
    categoria: "marco",
    icono: "marco",
    slot: "marco",
  },
  {
    id: "fondo-cuaderno",
    nombre: "Hoja de cuaderno",
    descripcion: "Renglones azules y margen rojo, como tu cuaderno de inglés.",
    precio: 35,
    categoria: "fondo",
    icono: "libro",
    slot: "fondo",
  },
  {
    id: "fondo-confeti",
    nombre: "Confeti",
    descripcion: "Papelitos de colores para celebrar cada sección.",
    precio: 70,
    categoria: "fondo",
    icono: "estrella",
    slot: "fondo",
  },
  {
    id: "fondo-noche",
    nombre: "Noche estrellada",
    descripcion: "Luna creciente y un cielo índigo lleno de estrellas.",
    precio: 95,
    categoria: "fondo",
    icono: "estrella",
    slot: "fondo",
  },
  {
    id: "fondo-aurora",
    nombre: "Aurora",
    descripcion: "Luces verdes, turquesa y violeta sobre un cielo profundo.",
    precio: 130,
    categoria: "fondo",
    icono: "sol",
    slot: "fondo",
  },
  {
    id: "titulo-cazador",
    nombre: "Título: Cazador de errores",
    descripcion: "Para quien vuelve sobre lo que falló hasta dominarlo.",
    precio: 40,
    categoria: "titulo",
    icono: "diana",
    slot: "titulo",
    texto: "Cazador de errores",
  },
  {
    id: "titulo-oido",
    nombre: "Título: Oído de águila",
    descripcion: "Para quien entiende el inglés a la primera escucha.",
    precio: 55,
    categoria: "titulo",
    icono: "volumen",
    slot: "titulo",
    texto: "Oído de águila",
  },
  {
    id: "titulo-pluma",
    nombre: "Título: Pluma veloz",
    descripcion: "Para quien escribe en inglés sin miedo.",
    precio: 70,
    categoria: "titulo",
    icono: "pluma",
    slot: "titulo",
    texto: "Pluma veloz",
  },
  {
    id: "titulo-poliglota",
    nombre: "Título: Políglota en camino",
    descripcion: "Un sello de pasaporte para quien ya piensa en otro idioma.",
    precio: 120,
    categoria: "titulo",
    icono: "ruta",
    slot: "titulo",
    texto: "Políglota en camino",
  },
];

/** Recompensas de temporada en Ranked: no se venden, se ganan. */
export const RECOMPENSAS_TEMPORADA: ItemTienda[] = [
  {
    id: "titulo-temporada-oro",
    nombre: "Oro de temporada",
    descripcion: "Se gana al llegar a Oro en una temporada de Ranked.",
    precio: 0,
    categoria: "titulo",
    icono: "trofeo",
    slot: "titulo",
    texto: "Oro de temporada",
    rareza: "raro",
  },
  {
    id: "titulo-temporada-elite",
    nombre: "Élite de temporada",
    descripcion: "Se gana al llegar a Platino en una temporada de Ranked.",
    precio: 0,
    categoria: "titulo",
    icono: "trofeo",
    slot: "titulo",
    texto: "Élite de temporada",
    rareza: "epico",
  },
  {
    id: "titulo-temporada-diamante",
    nombre: "Diamante de temporada",
    descripcion: "Se gana al llegar a Diamante en una temporada de Ranked.",
    precio: 0,
    categoria: "titulo",
    icono: "diamante",
    slot: "titulo",
    texto: "Diamante de temporada",
    rareza: "legendario",
  },
  {
    id: "marco-campeon",
    nombre: "Marco de campeón",
    descripcion: "Oro macizo, laurel y corona. Solo para Diamante en Ranked.",
    precio: 0,
    categoria: "marco",
    icono: "corona",
    slot: "marco",
    rareza: "legendario",
  },
];

export interface TituloRacha extends ItemTienda {
  diasRequeridos: number;
}

/** Se conceden solos al llegar a la racha indicada (lo hace mi_inventario). */
export const TITULOS_RACHA: TituloRacha[] = [
  { id: "racha-7", nombre: "Racha de una semana", descripcion: "7 días seguidos aprendiendo.", precio: 0, categoria: "titulo", icono: "fuego", slot: "titulo", texto: "Racha de una semana", diasRequeridos: 7 },
  { id: "racha-14", nombre: "Racha de quincena", descripcion: "14 días seguidos aprendiendo.", precio: 0, categoria: "titulo", icono: "fuego", slot: "titulo", texto: "Racha de quincena", diasRequeridos: 14 },
  { id: "racha-30", nombre: "Racha de mes", descripcion: "30 días seguidos aprendiendo.", precio: 0, categoria: "titulo", icono: "medalla", slot: "titulo", texto: "Racha de mes", diasRequeridos: 30 },
  { id: "racha-60", nombre: "Racha de dos meses", descripcion: "60 días seguidos aprendiendo.", precio: 0, categoria: "titulo", icono: "medalla", slot: "titulo", texto: "Racha de dos meses", diasRequeridos: 60 },
  { id: "racha-100", nombre: "Racha centenario", descripcion: "100 días seguidos aprendiendo.", precio: 0, categoria: "titulo", icono: "corona", slot: "titulo", texto: "Racha centenario", diasRequeridos: 100 },
];

const ITEM_POR_ID: Record<string, ItemTienda> = Object.fromEntries(
  [...ITEMS_TIENDA, ...RECOMPENSAS_TEMPORADA, ...TITULOS_RACHA].map((item) => [item.id, item])
);

export const ETIQUETAS_CATEGORIA: Record<CategoriaItemTienda, string> = {
  proteccion: "Protege tu racha",
  skin: "Skins",
  marco: "Marcos",
  fondo: "Fondos",
  titulo: "Títulos",
  utilidad: "Utilidades",
};

export type RarezaItem = "comun" | "raro" | "epico" | "legendario";

/** Rareza derivada del precio. */
export function rarezaItem(item: ItemTienda): RarezaItem {
  if (item.rareza) return item.rareza;
  if (item.precio >= 140) return "legendario";
  if (item.precio >= 90) return "epico";
  if (item.precio >= 40) return "raro";
  return "comun";
}

export const ETIQUETAS_RAREZA: Record<RarezaItem, string> = {
  comun: "Común",
  raro: "Raro",
  epico: "Épico",
  legendario: "Legendario",
};

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** «2026-12» → «dic 2026». */
export function nombreTemporada(temporada: string): string {
  const [anio, mes] = temporada.split("-");
  const nombre = MESES_CORTOS[Number(mes) - 1];
  return nombre && anio ? `${nombre} ${anio}` : temporada;
}

export function idTituloLiga(liga: string, temporada: string): string {
  return `liga:${liga}:${temporada}`;
}

/** Los títulos de liga no están en el catálogo: se arman con su id «liga:Liga:AAAA-MM». */
function tituloDeLiga(id: string): ItemTienda | undefined {
  const m = /^liga:(Bronce|Plata|Oro|Platino|Diamante):(\d{4}-\d{2})$/.exec(id);
  if (!m) return undefined;
  const [, liga, temporada] = m;
  return {
    id,
    nombre: `${liga} · ${nombreTemporada(temporada)}`,
    descripcion: `Tu liga más alta en la temporada de ${nombreTemporada(temporada)}.`,
    precio: 0,
    categoria: "titulo",
    icono: "trofeo",
    slot: "titulo",
    texto: `${liga} · ${nombreTemporada(temporada)}`,
  };
}

export function obtenerItemTienda(id: string | null | undefined): ItemTienda | undefined {
  if (!id) return undefined;
  return ITEM_POR_ID[id] ?? tituloDeLiga(id);
}

export function esConsumible(item: ItemTienda): boolean {
  return item.consumible === true;
}

// ─────────────────────────────────────────────────────────────
// Inventario: la fuente de verdad es Supabase (mi_inventario)
// ─────────────────────────────────────────────────────────────

export interface Equipados {
  marco?: string;
  fondo?: string;
  titulo?: string;
}

export interface InventarioTienda {
  diamanticos: number;
  congelantes: number;
  /** Todo lo ganado: saldo + lo gastado en compras. */
  ganadosTotal: number;
  items: string[];
  equipados: Equipados;
  /** Una entrada por temporada reclamada, de la más reciente a la más antigua. */
  titulosLiga: { liga: string; temporada: string }[];
}

export const INVENTARIO_VACIO: InventarioTienda = {
  diamanticos: 0,
  congelantes: 0,
  ganadosTotal: 0,
  items: [],
  equipados: {},
  titulosLiga: [],
};

function entero(valor: unknown): number {
  return typeof valor === "number" && Number.isFinite(valor) ? Math.max(0, Math.round(valor)) : 0;
}

function texto(valor: unknown): string | undefined {
  return typeof valor === "string" && valor.length > 0 && valor.length <= 64 ? valor : undefined;
}

export function parsearInventario(datos: unknown): InventarioTienda {
  if (!datos || typeof datos !== "object") return INVENTARIO_VACIO;
  const d = datos as Record<string, unknown>;
  const equipados = (d.equipados && typeof d.equipados === "object" ? d.equipados : {}) as Record<
    string,
    unknown
  >;
  return {
    diamanticos: entero(d.diamanticos),
    congelantes: entero(d.congelantes),
    ganadosTotal: entero(d.ganados_total),
    items: Array.isArray(d.items)
      ? d.items.filter((id): id is string => typeof id === "string")
      : [],
    equipados: {
      marco: texto(equipados.marco),
      fondo: texto(equipados.fondo),
      titulo: texto(equipados.titulo),
    },
    titulosLiga: (Array.isArray(d.titulos_liga) ? d.titulos_liga : []).flatMap((x) => {
      const r = (x ?? {}) as Record<string, unknown>;
      return typeof r.liga === "string" && typeof r.temporada === "string"
        ? [{ liga: r.liga, temporada: r.temporada }]
        : [];
    }),
  };
}

interface EstadoInventario {
  inventario: InventarioTienda;
  cargando: boolean;
  error: string | null;
}

const ESTADO_INICIAL: EstadoInventario = { inventario: INVENTARIO_VACIO, cargando: true, error: null };
let estado: EstadoInventario = ESTADO_INICIAL;
const oyentes = new Set<() => void>();

function poner(siguiente: EstadoInventario) {
  estado = siguiente;
  oyentes.forEach((cb) => cb());
}

/** Traduce el mensaje que lanza la RPC a algo que el estudiante entienda. */
export function mensajeErrorTienda(error: unknown): string {
  const mensaje =
    error && typeof error === "object" && "message" in error
      ? String((error as { message: unknown }).message)
      : "";
  if (/suficientes/i.test(mensaje)) return "Te faltan Diamanticos para este artículo.";
  if (/ya tienes/i.test(mensaje)) return "Ya tienes este artículo.";
  if (/no está a la venta/i.test(mensaje)) return "Ese artículo ya no está a la venta.";
  if (/primero consigue/i.test(mensaje)) return "Primero consigue este artículo en la tienda.";
  if (/autenticado/i.test(mensaje)) return "Tu sesión terminó. Vuelve a entrar.";
  return "No se pudo completar. Revisa tu conexión e inténtalo de nuevo.";
}

export async function refrescarInventario(): Promise<InventarioTienda | null> {
  const { data, error } = await supabase.rpc("mi_inventario");
  if (error) {
    poner({ ...estado, cargando: false, error: mensajeErrorTienda(error) });
    return null;
  }
  const inventario = parsearInventario(data);
  poner({ inventario, cargando: false, error: null });
  return inventario;
}

let cargadoPara: string | null = null;

export function useInventario(usuarioId?: string) {
  const actual = useSyncExternalStore(
    (cb) => {
      oyentes.add(cb);
      return () => oyentes.delete(cb);
    },
    () => estado,
    () => ESTADO_INICIAL
  );

  useEffect(() => {
    if (!usuarioId || cargadoPara === usuarioId) return;
    cargadoPara = usuarioId;
    void refrescarInventario();
  }, [usuarioId]);

  return { ...actual, refrescar: refrescarInventario };
}

/** Compra en el servidor; lanza un Error con mensaje legible si no se puede. */
const comprasPendientes = new Map<string, string>();
const comprasEnCurso = new Map<string, Promise<InventarioTienda>>();
export async function comprarItem(item: ItemTienda): Promise<InventarioTienda> {
  const {data:{session}} = await supabase.auth.getSession();
  if (!session) throw new Error("Inicia sesión nuevamente.");
  const key = `educlaret:compra:${session.user.id}:${item.id}`;
  const existente = comprasEnCurso.get(key);
  if (existente) return existente;
  const tarea = (async () => {
    let envio = comprasPendientes.get(key);
    try { envio = envio ?? localStorage.getItem(key) ?? undefined; } catch {}
    envio ??= crypto.randomUUID();
    comprasPendientes.set(key, envio);
    try { localStorage.setItem(key, envio); } catch {}
    const retirar = () => { comprasPendientes.delete(key); try { localStorage.removeItem(key); } catch {} };
    const { data, error } = await supabase.rpc("comprar_item_tienda_v2", { p_usuario:session.user.id, p_envio:envio, p_item_id:item.id });
    if (error) {
      if (error.code === "P0001" || error.code === "23514" || error.code === "23503") retirar();
      throw new Error(mensajeErrorTienda(error));
    }
    retirar();
  const inventario = parsearInventario(data);
  poner({ inventario, cargando: false, error: null });
  return inventario;
  })();
  comprasEnCurso.set(key,tarea);
  try { return await tarea; } finally { comprasEnCurso.delete(key); }
}

export async function equiparCosmetico(
  slot: SlotCosmetico,
  itemId: string | null
): Promise<InventarioTienda> {
  const { data, error } = await supabase.rpc("equipar_cosmetico", {
    p_slot: slot,
    p_item_id: itemId,
  });
  if (error) throw new Error(mensajeErrorTienda(error));
  const inventario = parsearInventario(data);
  poner({ inventario, cargando: false, error: null });
  return inventario;
}

export function poseeItem(inventario: InventarioTienda, item: ItemTienda): boolean {
  if (esConsumible(item)) return false;
  return inventario.items.includes(item.id);
}

export function puedeComprar(inventario: InventarioTienda, item: ItemTienda): boolean {
  if (poseeItem(inventario, item)) return false;
  return inventario.diamanticos >= item.precio;
}

/** Ids de PERSONAJES_CLARET que el estudiante compró. */
export function skinsPoseidas(inventario: InventarioTienda): string[] {
  return ITEMS_TIENDA.filter(
    (item) => item.categoria === "skin" && item.skinId && inventario.items.includes(item.id)
  ).map((item) => item.skinId as string);
}

const ORDEN_RAREZA: Record<RarezaItem, number> = { comun: 0, raro: 1, epico: 2, legendario: 3 };

/** Marcos, fondos o títulos que el estudiante ya tiene: comprados, de temporada o de racha. */
export function cosmeticosPoseidos(inventario: InventarioTienda, slot: SlotCosmetico): ItemTienda[] {
  return Object.values(ITEM_POR_ID)
    .filter((item) => item.slot === slot && inventario.items.includes(item.id))
    .sort((a, b) => ORDEN_RAREZA[rarezaItem(a)] - ORDEN_RAREZA[rarezaItem(b)] || a.nombre.localeCompare(b.nombre, "es"));
}

export function itemEquipado(
  inventario: InventarioTienda,
  slot: SlotCosmetico
): ItemTienda | undefined {
  return obtenerItemTienda(inventario.equipados[slot]);
}
