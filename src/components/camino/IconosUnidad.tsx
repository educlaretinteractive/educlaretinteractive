import { IconoIlustrado, motivoDeTema } from "./IconosIlustrados";

export const TEMAS_UNIDAD: readonly (readonly string[])[] = [
  ["Saludos", "Edad y origen", "Cortesía básica", "Verbo to be", "Datos personales"],
  ["En la cafetería", "Comidas y bebidas", "Compras simples", "How much", "Sustantivos y artículos"],
  ["Lugares de la ciudad", "Transporte urbano", "Pedir ayuda", "En la estación", "Preguntas con where y how"],
  ["Rutinas diarias", "Horario escolar", "Tercera persona singular", "Días y horas", "Hábitos saludables"],
  ["Cambios y devoluciones", "Quejas educadas", "Resolver problemas", "Tallas y medidas", "Lenguaje de reclamación"],
  ["Opiniones personales", "Contrastes", "Comparaciones", "Argumentos", "Comparativas cotidianas"],
  ["Condiciones", "Persuasión", "Falsos amigos", "Concesiones", "Negociación"],
  ["Expresiones idiomáticas", "Ironía y doble sentido", "Matices pragmáticos", "Registro formal", "Cambio y resiliencia"],
];

export function temaDeUnidad(etapa: number, seccion: number): string | undefined {
  return TEMAS_UNIDAD[etapa - 1]?.[Math.floor((seccion - 1) / 10)];
}

export function IconoUnidad({ etapa, seccion, tamano = 24, className }: {
  etapa: number; seccion: number; tamano?: number; grosor?: number; className?: string;
}) {
  return <IconoIlustrado motivo={motivoDeTema(temaDeUnidad(etapa, seccion) ?? "")} tamano={tamano} className={className}/>;
}

export const TEMAS_CON_SIMBOLO = TEMAS_UNIDAD.flat();
