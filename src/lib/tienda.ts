"use client";

import { useEffect } from "react";
import type { NombreIcono } from "@/components/ui";
import { useAlmacen } from "./almacen";

export const NOMBRE_MONEDA = "Diamantico";
export const NOMBRE_MONEDA_PLURAL = "Diamanticos";
export const DIAMANTICOS_POR_ACIERTO = 2;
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
  /** Ilustración propia del artículo dentro de /public/tienda. */
  imagen: string;
  /** Id de skin en PERSONAJES_CLARET, cuando el item desbloquea un avatar. */
  skinId?: string;
  /** Slot cosmético que se equipa, si aplica. */
  slot?: SlotCosmetico;
  /** Valor del cosmético (clases de Tailwind o texto del título). */
  valor?: string;
  /** Los consumibles se pueden comprar varias veces. */
  consumible?: boolean;
}

export interface InventarioTienda {
  /** Saldo gastable. El servidor guarda lo ganado; aquí se descuentan las compras. */
  diamanticos: number;
  /** Total ganado ya contabilizado en este dispositivo (espejo del servidor). */
  ganados: number;
  congelantes: number;
  skins: string[];
  marcos: string[];
  fondos: string[];
  titulos: string[];
  recordatorioActivo: boolean;
  equipadoMarco: string | null;
  equipadoFondo: string | null;
  equipadoTitulo: string | null;
}

export const INVENTARIO_INICIAL: InventarioTienda = {
  diamanticos: 0,
  ganados: 0,
  congelantes: 0,
  skins: [],
  marcos: [],
  fondos: [],
  titulos: [],
  recordatorioActivo: false,
  equipadoMarco: null,
  equipadoFondo: null,
  equipadoTitulo: null,
};

export const ITEMS_TIENDA: ItemTienda[] = [
  {
    id: "congelante-racha",
    nombre: "Congelante de racha",
    descripcion:
      "Guarda un día de racha. Si falta un día sin estudiar, se gasta uno solo y tu racha sigue viva.",
    precio: 25,
    categoria: "proteccion",
    icono: "nieve",
    imagen: "/tienda/congelante-racha.svg",
    consumible: true,
  },
  {
    id: "recordatorio-racha",
    nombre: "Recordatorio de racha",
    descripcion:
      "Muestra tu meta diaria en el perfil. Es gratis y no cambia tus recompensas.",
    precio: 0,
    categoria: "utilidad",
    icono: "corazon",
    imagen: "/tienda/recordatorio-racha.svg",
  },
  {
    id: "skin-carmesi",
    nombre: "Águila Carmesí",
    descripcion: "Skin de tienda con plumas rojo intenso y medalla dorada.",
    precio: 80,
    categoria: "skin",
    icono: "diamante",
    imagen: "/tienda/skin-carmesi.svg",
    skinId: "tienda-carmesi",
  },
  {
    id: "skin-esmeralda",
    nombre: "Águila Esmeralda",
    descripcion: "Skin de tienda con alas verdes y cresta doble.",
    precio: 80,
    categoria: "skin",
    icono: "diamante",
    imagen: "/tienda/skin-esmeralda.svg",
    skinId: "tienda-esmeralda",
  },
  {
    id: "skin-zafiro",
    nombre: "Águila Zafiro",
    descripcion: "Skin de tienda con visor azul y detalles plateados.",
    precio: 100,
    categoria: "skin",
    icono: "diamante",
    imagen: "/tienda/skin-zafiro.svg",
    skinId: "tienda-zafiro",
  },
  {
    id: "skin-obsidiana",
    nombre: "Águila Obsidiana",
    descripcion: "Skin de tienda oscura, con aureola y texto dorado.",
    precio: 140,
    categoria: "skin",
    icono: "diamante",
    imagen: "/tienda/skin-obsidiana.svg",
    skinId: "tienda-obsidiana",
  },
  {
    id: "marco-dorado",
    nombre: "Marco dorado",
    descripcion: "Marco luminoso para tu avatar. Solo estética.",
    precio: 40,
    categoria: "marco",
    icono: "marco",
    imagen: "/tienda/marco-dorado.svg",
    slot: "marco",
    valor: "ring-4 ring-duo-yellow shadow-[0_0_0_2px_rgba(255,255,255,0.65)]",
  },
  {
    id: "marco-claret",
    nombre: "Marco Claret",
    descripcion: "Marco granate con borde claro. Solo estética.",
    precio: 35,
    categoria: "marco",
    icono: "marco",
    imagen: "/tienda/marco-claret.svg",
    slot: "marco",
    valor: "ring-4 ring-claret-500",
  },
  {
    id: "fondo-atardecer",
    nombre: "Fondo atardecer",
    descripcion: "Cambia el color de la cabecera de tu perfil. Solo estética.",
    precio: 50,
    categoria: "fondo",
    icono: "sol",
    imagen: "/tienda/fondo-atardecer.svg",
    slot: "fondo",
    valor: "from-claret-900 via-rose-900 to-amber-900",
  },
  {
    id: "fondo-bosque",
    nombre: "Fondo bosque",
    descripcion: "Cabecera verde oscuro para tu perfil. Solo estética.",
    precio: 50,
    categoria: "fondo",
    icono: "ruta",
    imagen: "/tienda/fondo-bosque.svg",
    slot: "fondo",
    valor: "from-emerald-950 via-slate-900 to-duo-green-dark",
  },
  {
    id: "titulo-constante",
    nombre: "Título: Aprendiz constante",
    descripcion: "Se muestra junto a tu nombre. No da ventajas en las lecciones.",
    precio: 30,
    categoria: "titulo",
    icono: "medalla",
    imagen: "/tienda/titulo-constante.svg",
    slot: "titulo",
    valor: "Aprendiz constante",
  },
  {
    id: "titulo-leyenda",
    nombre: "Título: Leyenda Claret",
    descripcion: "Un título prestigioso para tu perfil. Solo estética.",
    precio: 90,
    categoria: "titulo",
    icono: "corona",
    imagen: "/tienda/titulo-leyenda.svg",
    slot: "titulo",
    valor: "Leyenda Claret",
  },
];

export const ITEM_POR_ID: Record<string, ItemTienda> = Object.fromEntries(
  ITEMS_TIENDA.map((item) => [item.id, item])
);

export const ETIQUETAS_CATEGORIA: Record<CategoriaItemTienda, string> = {
  proteccion: "Protege tu racha",
  skin: "Skins exclusivas",
  marco: "Marcos",
  fondo: "Fondos",
  titulo: "Títulos",
  utilidad: "Utilidades",
};

export type RarezaItem = "comun" | "raro" | "epico" | "legendario";

/** Rareza derivada del precio; sirve para dar jerarquía visual al inventario. */
export function rarezaItem(item: ItemTienda): RarezaItem {
  if (item.precio >= 140) return "legendario";
  if (item.precio >= 90) return "epico";
  if (item.precio >= 40) return "raro";
  return "comun";
}

export const ETIQUETAS_RAREZA: Record<RarezaItem, { texto: string; clases: string }> = {
  comun: {
    texto: "Común",
    clases: "bg-[#F4E9EC] text-duo-muted dark:bg-white/10/60 dark:text-[#EFE7EA]",
  },
  raro: {
    texto: "Raro",
    clases: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-200",
  },
  epico: {
    texto: "Épico",
    clases: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200",
  },
  legendario: {
    texto: "Legendario",
    clases: "bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-200",
  },
};

/** Los poderes van arriba de la pestaña “Tienda y poderes”. */
export const ITEMS_PODER: ItemTienda[] = ITEMS_TIENDA.filter(
  (item) => item.categoria === "proteccion" || item.categoria === "utilidad"
);

export interface TituloRacha extends ItemTienda {
  diasRequeridos: number;
}

/** Se conceden solos al llegar a la racha indicada; no se compran. */
export const TITULOS_RACHA: TituloRacha[] = [
  {
    id: "racha-7",
    nombre: "Racha de una semana",
    descripcion: "7 días seguidos aprendiendo. Se equipa automáticamente.",
    precio: 0,
    categoria: "titulo",
    icono: "fuego",
    imagen: "/tienda/titulo-racha-7.svg",
    slot: "titulo",
    valor: "Racha de una semana",
    diasRequeridos: 7,
  },
  {
    id: "racha-14",
    nombre: "Racha de quincena",
    descripcion: "14 días seguidos aprendiendo. Se equipa automáticamente.",
    precio: 0,
    categoria: "titulo",
    icono: "fuego",
    imagen: "/tienda/titulo-racha-14.svg",
    slot: "titulo",
    valor: "Racha de quincena",
    diasRequeridos: 14,
  },
  {
    id: "racha-30",
    nombre: "Racha de mes",
    descripcion: "30 días seguidos aprendiendo. Se equipa automáticamente.",
    precio: 0,
    categoria: "titulo",
    icono: "medalla",
    imagen: "/tienda/titulo-racha-30.svg",
    slot: "titulo",
    valor: "Racha de mes",
    diasRequeridos: 30,
  },
  {
    id: "racha-60",
    nombre: "Racha de dos meses",
    descripcion: "60 días seguidos aprendiendo. Se equipa automáticamente.",
    precio: 0,
    categoria: "titulo",
    icono: "medalla",
    imagen: "/tienda/titulo-racha-60.svg",
    slot: "titulo",
    valor: "Racha de dos meses",
    diasRequeridos: 60,
  },
  {
    id: "racha-100",
    nombre: "Racha centenario",
    descripcion: "100 días seguidos aprendiendo. Se equipa automáticamente.",
    precio: 0,
    categoria: "titulo",
    icono: "corona",
    imagen: "/tienda/titulo-racha-100.svg",
    slot: "titulo",
    valor: "Racha centenario",
    diasRequeridos: 100,
  },
];

const TITULO_RACHA_POR_ID: Record<string, TituloRacha> = Object.fromEntries(
  TITULOS_RACHA.map((titulo) => [titulo.id, titulo])
);

export function obtenerItem(id: string): ItemTienda | undefined {
  return ITEM_POR_ID[id];
}

export function esConsumible(item: ItemTienda): boolean {
  return item.consumible === true;
}

function entero(valor: unknown, minimo = 0): number {
  return typeof valor === "number" && Number.isFinite(valor)
    ? Math.max(minimo, Math.round(valor))
    : minimo;
}

function textos(valor: unknown): string[] {
  if (!Array.isArray(valor)) return [];
  const resultado = new Set<string>();
  for (const entrada of valor) {
    if (typeof entrada === "string" && entrada.length > 0 && entrada.length <= 64) {
      resultado.add(entrada);
    }
  }
  return [...resultado];
}

export function parsearInventario(raw: string): InventarioTienda {
  const datos = JSON.parse(raw) as Partial<InventarioTienda>;
  return {
    diamanticos: entero(datos.diamanticos),
    ganados: entero(datos.ganados),
    congelantes: entero(datos.congelantes),
    skins: textos(datos.skins),
    marcos: textos(datos.marcos),
    fondos: textos(datos.fondos),
    titulos: textos(datos.titulos),
    recordatorioActivo: datos.recordatorioActivo === true,
    equipadoMarco: typeof datos.equipadoMarco === "string" ? datos.equipadoMarco : null,
    equipadoFondo: typeof datos.equipadoFondo === "string" ? datos.equipadoFondo : null,
    equipadoTitulo: typeof datos.equipadoTitulo === "string" ? datos.equipadoTitulo : null,
  };
}

const PREFIJO_INVENTARIO = "educlaret_inventario:";

export function claveInventario(usuarioId?: string): string {
  return `${PREFIJO_INVENTARIO}${usuarioId ?? "invitado"}`;
}

export function useInventario(usuarioId?: string) {
  return useAlmacen<InventarioTienda>(
    claveInventario(usuarioId),
    INVENTARIO_INICIAL,
    parsearInventario
  );
}

/** Trae el total ganado del servidor y los títulos de racha sin deshacer compras. */
export function useSincronizacionMoneda(
  usuarioId: string | undefined,
  totalServidor: number | undefined | null,
  rachaDias?: number | null
) {
  const [inventario, setInventario] = useInventario(usuarioId);
  useEffect(() => {
    if (!usuarioId) return;
    let siguiente = inventario;
    if (typeof totalServidor === "number" && totalServidor > inventario.ganados) {
      siguiente = sincronizarMoneda(siguiente, totalServidor);
    }
    if (typeof rachaDias === "number") {
      siguiente = sincronizarTitulosRacha(siguiente, rachaDias);
    }
    if (siguiente !== inventario) setInventario(siguiente);
  }, [usuarioId, totalServidor, rachaDias, inventario, setInventario]);
  return [inventario, setInventario] as const;
}

export function poseeItem(inventario: InventarioTienda, item: ItemTienda): boolean {
  if (esConsumible(item)) return false;
  if (item.categoria === "utilidad") return inventario.recordatorioActivo;
  const lista =
    item.categoria === "skin"
      ? inventario.skins
      : item.categoria === "marco"
      ? inventario.marcos
      : item.categoria === "fondo"
      ? inventario.fondos
      : inventario.titulos;
  const id = item.categoria === "skin" ? item.skinId ?? item.id : item.id;
  return lista.includes(id);
}

export function puedeComprar(inventario: InventarioTienda, item: ItemTienda): boolean {
  if (!esConsumible(item) && poseeItem(inventario, item)) return false;
  return inventario.diamanticos >= item.precio;
}

/** Devuelve null cuando la compra no es válida; nunca modifica el inventario recibido. */
export function comprarItem(
  inventario: InventarioTienda,
  item: ItemTienda
): InventarioTienda | null {
  if (!puedeComprar(inventario, item)) return null;
  const base: InventarioTienda = {
    ...inventario,
    diamanticos: inventario.diamanticos - item.precio,
  };
  if (item.categoria === "proteccion") {
    return { ...base, congelantes: inventario.congelantes + 1 };
  }
  if (item.categoria === "utilidad") {
    return { ...base, recordatorioActivo: true };
  }
  if (item.categoria === "skin") {
    return { ...base, skins: [...inventario.skins, item.skinId ?? item.id] };
  }
  if (item.categoria === "marco") {
    return { ...base, marcos: [...inventario.marcos, item.id] };
  }
  if (item.categoria === "fondo") {
    return { ...base, fondos: [...inventario.fondos, item.id] };
  }
  return { ...base, titulos: [...inventario.titulos, item.id] };
}

export function equiparCosmetico(
  inventario: InventarioTienda,
  item: ItemTienda
): InventarioTienda | null {
  if (!item.slot || !poseeItem(inventario, item)) return null;
  if (item.slot === "marco") return { ...inventario, equipadoMarco: item.id };
  if (item.slot === "fondo") return { ...inventario, equipadoFondo: item.id };
  return { ...inventario, equipadoTitulo: item.id };
}

export function desequiparCosmetico(
  inventario: InventarioTienda,
  slot: SlotCosmetico
): InventarioTienda {
  if (slot === "marco") return { ...inventario, equipadoMarco: null };
  if (slot === "fondo") return { ...inventario, equipadoFondo: null };
  return { ...inventario, equipadoTitulo: null };
}

/** Busca tanto artículos de la tienda como títulos ganados por racha. */
export function obtenerItemTienda(id: string): ItemTienda | undefined {
  return ITEM_POR_ID[id] ?? TITULO_RACHA_POR_ID[id];
}

export function itemEquipado(
  inventario: InventarioTienda,
  slot: SlotCosmetico
): ItemTienda | undefined {
  const id =
    slot === "marco"
      ? inventario.equipadoMarco
      : slot === "fondo"
      ? inventario.equipadoFondo
      : inventario.equipadoTitulo;
  return id ? obtenerItemTienda(id) : undefined;
}

/**
 * Otorga los títulos de racha que ya se alcanzaron y equipa el más alto.
 * Respeta un título comprado en la tienda: solo cambia cuando no hay título
 * o cuando el equipado era otro título de racha.
 */
export function sincronizarTitulosRacha(
  inventario: InventarioTienda,
  rachaDias: number
): InventarioTienda {
  const racha = Math.max(0, Math.round(rachaDias));
  const desbloqueados = TITULOS_RACHA.filter(
    (titulo) => racha >= titulo.diasRequeridos
  );
  if (desbloqueados.length === 0) return inventario;

  const nuevos = desbloqueados
    .map((titulo) => titulo.id)
    .filter((id) => !inventario.titulos.includes(id));
  const actual = inventario.equipadoTitulo;
  const esDeRacha = Boolean(actual && TITULO_RACHA_POR_ID[actual]);
  const mejor = desbloqueados[desbloqueados.length - 1].id;
  // Si ya elegiste un título de racha a mano, se respeta hasta que ganes otro.
  if (nuevos.length === 0 && esDeRacha) return inventario;
  const debeEquipar = (!actual || esDeRacha) && actual !== mejor;

  if (nuevos.length === 0 && !debeEquipar) return inventario;
  return {
    ...inventario,
    titulos: nuevos.length ? [...inventario.titulos, ...nuevos] : inventario.titulos,
    equipadoTitulo: debeEquipar ? mejor : actual,
  };
}

/**
 * El servidor guarda el total ganado; el cliente guarda lo que le queda después
 * de comprar. Solo sumamos la diferencia para no duplicar premios ni deshacer
 * compras al sincronizar.
 */
export function sincronizarMoneda(
  inventario: InventarioTienda,
  totalServidor: number
): InventarioTienda {
  if (!Number.isFinite(totalServidor)) return inventario;
  const total = Math.max(0, Math.round(totalServidor));
  if (total <= inventario.ganados) return inventario;
  return {
    ...inventario,
    diamanticos: inventario.diamanticos + (total - inventario.ganados),
    ganados: total,
  };
}

/** Tras una compra confirmada por el servidor, su saldo manda sobre el local. */
export function aplicarCompraServidor(
  inventario: InventarioTienda,
  totalDiamanticos: number,
  totalCongelantes: number
): InventarioTienda {
  return {
    ...inventario,
    diamanticos: Math.max(0, Math.round(totalDiamanticos)),
    ganados: Math.max(0, Math.round(totalDiamanticos)),
    congelantes: Math.max(0, Math.round(totalCongelantes)),
  };
}

/** Ledger local: evita conceder dos veces la misma recompensa sin servidor. */
const PREFIJO_DIAMANTICOS = "educlaret_diamanticos_ganados:";

function claveDiamanticos(usuarioId: string): string {
  return `${PREFIJO_DIAMANTICOS}${usuarioId}`;
}

type LedgerDiamanticos = Record<string, number>;

function leerLedger(usuarioId: string): LedgerDiamanticos {
  if (typeof window === "undefined") return {};
  try {
    const valor: unknown = JSON.parse(
      window.localStorage.getItem(claveDiamanticos(usuarioId)) ?? "{}"
    );
    if (!valor || typeof valor !== "object" || Array.isArray(valor)) return {};
    const resultado: LedgerDiamanticos = {};
    for (const [clave, cantidad] of Object.entries(valor as Record<string, unknown>)) {
      if (typeof cantidad === "number" && Number.isFinite(cantidad) && cantidad >= 0) {
        resultado[clave] = Math.round(cantidad);
      }
    }
    return resultado;
  } catch {
    return {};
  }
}

function escribirLedger(usuarioId: string, ledger: LedgerDiamanticos): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(claveDiamanticos(usuarioId), JSON.stringify(ledger));
  } catch {
    // Almacenamiento lleno o bloqueado: la moneda simplemente no se apunta.
  }
}

/** Devuelve true solo la primera vez que se concede esa referencia. */
export function marcarDiamanticoPendiente(
  usuarioId: string,
  referencia: string,
  cantidad: number
): boolean {
  const ledger = leerLedger(usuarioId);
  if (Object.prototype.hasOwnProperty.call(ledger, referencia)) return false;
  ledger[referencia] = Math.max(0, Math.round(cantidad));
  escribirLedger(usuarioId, ledger);
  return true;
}

export function quitarDiamanticoPendiente(usuarioId: string, referencia: string): void {
  const ledger = leerLedger(usuarioId);
  if (!Object.prototype.hasOwnProperty.call(ledger, referencia)) return;
  delete ledger[referencia];
  escribirLedger(usuarioId, ledger);
}

export function diamanticosPendientes(usuarioId: string): number {
  return Object.values(leerLedger(usuarioId)).reduce((suma, cantidad) => suma + cantidad, 0);
}

/** Suma un premio local una sola vez (cuando la SQL aún no responde). */
export function registrarDiamanticoLocal(
  inventario: InventarioTienda,
  usuarioId: string,
  referencia: string,
  cantidad: number
): InventarioTienda | null {
  const premio = Math.max(0, Math.round(cantidad));
  if (premio === 0 || !marcarDiamanticoPendiente(usuarioId, referencia, premio)) return null;
  return {
    ...inventario,
    diamanticos: inventario.diamanticos + premio,
    ganados: inventario.ganados + premio,
  };
}
