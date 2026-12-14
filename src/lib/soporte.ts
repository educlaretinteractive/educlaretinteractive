/** Constantes compartidas por el formulario de Soporte y la ruta /api/soporte. */

export const CATEGORIAS_SOPORTE = [
  { valor: "inicio_sesion", etiqueta: "Inicio de sesión o registro" },
  { valor: "camino", etiqueta: "Camino y lecciones" },
  { valor: "practica", etiqueta: "Práctica" },
  { valor: "ranked", etiqueta: "Ranking y duelos" },
  { valor: "tienda", etiqueta: "Tienda" },
  { valor: "tareas", etiqueta: "Tareas" },
  { valor: "perfil", etiqueta: "Perfil" },
  { valor: "configuracion", etiqueta: "Configuración" },
  { valor: "docente", etiqueta: "Panel docente" },
  { valor: "otro", etiqueta: "Otro" },
] as const;

export type CategoriaSoporte = (typeof CATEGORIAS_SOPORTE)[number]["valor"];

/** Iguales a los CHECK de la tabla public.reportes_soporte. */
export const LIMITES_SOPORTE = {
  titulo: { min: 5, max: 120 },
  descripcion: { min: 10, max: 2000 },
  pasos: { min: 0, max: 2000 },
  ruta: { min: 0, max: 300 },
} as const;

/** Clave de sessionStorage con la última pantalla visitada antes de abrir Soporte. */
export const CLAVE_RUTA_PREVIA = "educlaret_ruta_previa";

/** Sugiere la categoría según la pantalla desde la que se abrió Soporte. */
export function categoriaDesdeRuta(ruta: string): CategoriaSoporte {
  if (ruta.startsWith("/dashboard") || ruta.startsWith("/modulo") || ruta.startsWith("/seccion")) return "camino";
  if (ruta.startsWith("/practica")) return "practica";
  if (ruta.startsWith("/ranked")) return "ranked";
  if (ruta.startsWith("/tienda")) return "tienda";
  if (ruta.startsWith("/tareas")) return "tareas";
  if (ruta.startsWith("/perfil")) return "perfil";
  if (ruta.startsWith("/configuracion")) return "configuracion";
  if (ruta.startsWith("/docente")) return "docente";
  if (ruta.startsWith("/login") || ruta.startsWith("/registro")) return "inicio_sesion";
  return "otro";
}
