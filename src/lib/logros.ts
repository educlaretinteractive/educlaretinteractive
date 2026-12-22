import { esIdSeccionValido } from "./contenidoExtendido";
import type { NombreIcono } from "@/components/Icono";
import type { EstadoRankedPerfil } from "./ranked";
import { skinsPoseidas, type InventarioTienda } from "./tienda";
import type { Perfil } from "./types";

export interface Logro {
  id: string;
  nombre: string;
  descripcion: string;
  icono: NombreIcono;
  meta: number;
  progreso: number;
  completado: boolean;
}

interface DatosLogros {
  perfil: Perfil;
  estadoRanked: EstadoRankedPerfil;
  completadas: readonly string[];
  inventario: InventarioTienda;
}

/** Los logros se derivan del progreso real: no hay premios que reclamar ni ventajas. */
export function calcularLogros({
  perfil,
  estadoRanked,
  completadas,
  inventario,
}: DatosLogros): Logro[] {
  const secciones = [...new Set(completadas)].filter(esIdSeccionValido);
  const definiciones = [
    ["ruta-a1", "Ruta A1", "Completa las 100 secciones de las etapas A1.", "libro", 100, secciones.filter(id=>/^e[12]-/.test(id)).length],
    ["ruta-a2", "Ruta A2", "Completa las 100 secciones de las etapas A2.", "libro", 100, secciones.filter(id=>/^e[34]-/.test(id)).length],
    ["ruta-b1", "Ruta B1", "Completa las 100 secciones de las etapas B1.", "libro", 100, secciones.filter(id=>/^e[56]-/.test(id)).length],
    ["primer-paso", "Primer paso", "Completa tu primera sección de práctica.", "check", 1, completadas.length],
    ["racha-7", "Siete días", "Mantén una racha de 7 días.", "fuego", 7, perfil.racha_dias],
    ["racha-30", "Imparable", "Mantén una racha de 30 días.", "fuego", 30, perfil.racha_dias],
    ["secciones-25", "Mente curiosa", "Completa 25 secciones extendidas.", "libro", 25, completadas.length],
    ["secciones-100", "Maratón Claret", "Completa 100 secciones extendidas.", "libro", 100, completadas.length],
    ["xp-1000", "Mil experiencias", "Acumula 1.000 XP.", "rayo", 1000, perfil.xp_total],
    ["xp-5000", "Maestro", "Acumula 5.000 XP.", "rayo", 5000, perfil.xp_total],
    ["rango-diamante", "Diamante", "Llega a 900 RP en Ranked.", "diamante", 900, estadoRanked.rp],
    ["prestigio-2", "Otra vuelta", "Sube a Prestigio 2.", "corona", 2, estadoRanked.prestigio],
    ["victorias-10", "Competidor", "Gana 10 duelos de Ranked.", "trofeo", 10, estadoRanked.victorias],
    ["victorias-50", "Campeón", "Gana 50 duelos de Ranked.", "trofeo", 50, estadoRanked.victorias],
    ["coleccionista", "Coleccionista", "Compra 3 skins de la tienda.", "pluma", 3, skinsPoseidas(inventario).length],
    ["ahorrador", "Buen administrador", "Gana 100 Diamanticos.", "diamante", 100, inventario.ganadosTotal],
    ["protector", "Previsor", "Guarda un congelante de racha.", "nieve", 1, inventario.congelantes],
    ["estiloso", "Con estilo", "Equipa un marco, fondo o título.", "marco", 1, Number(Boolean(inventario.equipados.marco || inventario.equipados.fondo || inventario.equipados.titulo))],
    ["medallista", "Medallista", "Consigue 5 logros distintos.", "medalla", 5, 0],
  ] as const;

  const simples: Logro[] = definiciones
    .filter((entrada) => entrada[0] !== "medallista")
    .map(([id, nombre, descripcion, icono, meta, progreso]) => {
      const valor = Math.max(0, Math.round(Number(progreso)));
      return {
        id,
        nombre,
        descripcion,
        icono: icono as NombreIcono,
        meta,
        progreso: Math.min(meta, valor),
        completado: valor >= meta,
      };
    });

  const ganados = simples.filter((logro) => logro.completado).length;
  simples.push({
    id: "medallista",
    nombre: "Medallista",
    descripcion: "Consigue 5 logros distintos.",
    icono: "medalla",
    meta: 5,
    progreso: Math.min(5, ganados),
    completado: ganados >= 5,
  });

  return simples;
}

export function resumenLogros(logros: readonly Logro[]) {
  const completados = logros.filter((logro) => logro.completado).length;
  return { completados, total: logros.length };
}

