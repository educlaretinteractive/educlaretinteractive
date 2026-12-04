import {
  CONFIGURACION_ETAPAS,
  type ConfiguracionEtapa,
} from "./rutaDuolingoClaret";
import {
  TOTAL_SECCIONES_POR_ETAPA,
  obtenerSecciones,
  type SeccionExtendida,
} from "./contenidoExtendido";
import { estrellasPorAciertos, type Estrellas } from "./leccion";
import type { SeccionHecha } from "./resumen";

export const TOTAL_ETAPAS = 8;
export const SECCIONES_POR_UNIDAD = 10;

/** Lo que el estudiante sabe hacer al terminar cada etapa. */
export const META_COMUNICATIVA: Record<number, string> = {
  1: "I can greet people and order basic food.",
  2: "I can ask prices and buy everyday things.",
  3: "I can get around the city and ask directions.",
  4: "I can talk about my daily routine and plans.",
  5: "I can handle exchanges, returns, and issues.",
  6: "I can share opinions and compare choices.",
  7: "I can express conditions and subtle meanings.",
  8: "I can understand nuances and idioms fluently.",
};

export type EstadoSeccion = "completada" | "actual" | "disponible" | "bloqueada";

export interface NodoCamino {
  seccion: SeccionExtendida;
  estado: EstadoSeccion;
  estrellas: Estrellas;
}

export interface UnidadCamino {
  numero: number;
  inicio: number;
  fin: number;
  hechas: number;
  tema: string;
}

export interface EtapaCamino {
  numero: number;
  config: ConfiguracionEtapa;
  titulo: string;
  accesible: boolean;
  completadas: number;
  total: number;
  porcentaje: number;
  nodos: NodoCamino[];
  unidades: UnidadCamino[];
  actual: SeccionExtendida | undefined;
}

/** "Etapa 3 · Ciudad, direcciones y transporte" → "Ciudad, direcciones y transporte". */
export function tituloCorto(config: ConfiguracionEtapa): string {
  const partes = config.etapaTitulo.split("·");
  return (partes[1] ?? partes[0]).trim();
}

/**
 * Una etapa está abierta si es la primera, si se aprobó su examen de salto
 * (etapaDesbloqueada) o si la anterior está completa.
 */
export function construirCamino(
  completadas: ReadonlySet<string>,
  etapaDesbloqueada: number,
  mejores: Readonly<Record<string, SeccionHecha>> = {}
): EtapaCamino[] {
  const etapas: EtapaCamino[] = [];

  for (const config of CONFIGURACION_ETAPAS) {
    const numero = config.etapaNumero;
    const secciones = obtenerSecciones(numero);
    const hechas = secciones.filter((s) => completadas.has(s.id)).length;
    const anterior = etapas[etapas.length - 1];
    const accesible =
      numero === 1 ||
      numero <= etapaDesbloqueada ||
      Boolean(anterior && anterior.completadas >= anterior.total);

    let actualMarcada = false;
    const nodos: NodoCamino[] = secciones.map((seccion) => {
      const mejor = mejores[seccion.id];
      const estrellas: Estrellas = completadas.has(seccion.id)
        ? mejor
          ? estrellasPorAciertos(mejor.mejor, mejor.total)
          : 1
        : 0;
      let estado: EstadoSeccion;
      if (completadas.has(seccion.id)) estado = "completada";
      else if (!accesible || seccion.numero > hechas + 1) estado = "bloqueada";
      else if (!actualMarcada) {
        estado = "actual";
        actualMarcada = true;
      } else estado = "disponible";
      return { seccion, estado, estrellas };
    });

    const unidades: UnidadCamino[] = [];
    for (let inicio = 1; inicio <= secciones.length; inicio += SECCIONES_POR_UNIDAD) {
      const fin = Math.min(inicio + SECCIONES_POR_UNIDAD - 1, secciones.length);
      const tramo = nodos.filter((n) => n.seccion.numero >= inicio && n.seccion.numero <= fin);
      unidades.push({
        numero: unidades.length + 1,
        inicio,
        fin,
        hechas: tramo.filter((n) => n.estado === "completada").length,
        tema: tramo[0]?.seccion.tema ?? "",
      });
    }

    const total = secciones.length || TOTAL_SECCIONES_POR_ETAPA;
    etapas.push({
      numero,
      config,
      titulo: tituloCorto(config),
      accesible,
      completadas: hechas,
      total,
      porcentaje: Math.round((hechas / total) * 100),
      nodos,
      unidades,
      actual: nodos.find((n) => n.estado === "actual")?.seccion,
    });
  }

  return etapas;
}

/** La etapa en la que conviene seguir: la más alta abierta que aún tiene trabajo. */
export function etapaEnFoco(camino: readonly EtapaCamino[]): EtapaCamino {
  const abiertas = camino.filter((e) => e.accesible && e.completadas < e.total);
  return abiertas[abiertas.length - 1] ?? camino.filter((e) => e.accesible).at(-1) ?? camino[0];
}

/** Total de estrellas ganadas y posibles en una etapa. */
export function estrellasEtapa(etapa: EtapaCamino) {
  const ganadas = etapa.nodos.reduce((suma, n) => suma + n.estrellas, 0);
  return { ganadas, posibles: etapa.total * 3 };
}

/**
 * Si al completar esta sección la etapa queda completa, devuelve el número de
 * la siguiente etapa para guardarla como desbloqueada.
 */
export function etapaQueSeAbre(
  seccion: SeccionExtendida,
  completadasTrasRegistro: ReadonlySet<string>
): number | null {
  if (seccion.etapaNumero >= TOTAL_ETAPAS) return null;
  const secciones = obtenerSecciones(seccion.etapaNumero);
  const todas = secciones.every((s) => completadasTrasRegistro.has(s.id));
  return todas ? seccion.etapaNumero + 1 : null;
}
