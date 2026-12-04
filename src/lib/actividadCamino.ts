import type { NombreIcono } from "@/components/Icono";
import type {
  SeccionExtendida,
  TipoEjercicioExtendido,
} from "@/lib/contenidoExtendido";

/** Categoría visible en el camino; se deriva del contenido, nunca de Supabase. */
export type TipoActividadCamino =
  | "saludo"
  | "presentación"
  | "conversación"
  | "escucha"
  | "repaso"
  | "evaluación";

const ACTIVIDADES: Record<
  TipoActividadCamino,
  { etiqueta: string; icono: NombreIcono }
> = {
  saludo: { etiqueta: "Saludo", icono: "corazon" },
  presentación: { etiqueta: "Presentación", icono: "usuario" },
  conversación: { etiqueta: "Conversación", icono: "ruta" },
  escucha: { etiqueta: "Escucha", icono: "volumen" },
  repaso: { etiqueta: "Repaso", icono: "libro" },
  evaluación: { etiqueta: "Evaluación", icono: "trofeo" },
};

const EJERCICIOS: Record<
  TipoEjercicioExtendido,
  { etiqueta: string; icono: NombreIcono }
> = {
  opcion_multiple: { etiqueta: "Elegir", icono: "check" },
  escribir: { etiqueta: "Escribir", icono: "libro" },
  escuchar: { etiqueta: "Escuchar", icono: "volumen" },
  hablar: { etiqueta: "Hablar", icono: "usuario" },
};

/** Clasifica la estrella usando tema, título y habilidad ya presentes en los datos. */
export function obtenerActividadCamino(seccion: SeccionExtendida) {
  const texto = `${seccion.tema} ${seccion.titulo} ${seccion.habilidad}`.toLocaleLowerCase("es");
  let tipo: TipoActividadCamino;

  if (seccion.numero % 10 === 0) tipo = "evaluación";
  else if (seccion.numero % 5 === 0) tipo = "repaso";
  else if (/salud|greet|hello|hola/.test(texto)) tipo = "saludo";
  else if (/present|introduc/.test(texto)) tipo = "presentación";
  else if (/escuch|listen|audio/.test(texto)) tipo = "escucha";
  else if (/convers|hablar|speak|pedir|pedir cosas/.test(texto)) tipo = "conversación";
  else tipo = "repaso";

  return { tipo, ...ACTIVIDADES[tipo] };
}

/** Conteo de ejercicios por formato para el resumen enriquecido del panel. */
export function desgloseEjercicios(seccion: SeccionExtendida) {
  const conteo: Record<TipoEjercicioExtendido, number> = {
    opcion_multiple: 0,
    escribir: 0,
    escuchar: 0,
    hablar: 0,
  };

  for (const ejercicio of seccion.ejercicios) conteo[ejercicio.tipo] += 1;

  return (Object.keys(conteo) as TipoEjercicioExtendido[])
    .filter((tipo) => conteo[tipo] > 0)
    .map((tipo) => ({
      tipo,
      cantidad: conteo[tipo],
      ...EJERCICIOS[tipo],
    }));
}
