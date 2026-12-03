export type Rol = "estudiante" | "docente" | "admin";
export type Dificultad = "basico" | "intermedio" | "avanzado";
export type TipoModulo = "tarea_semanal" | "practica_libre";

export interface Perfil {
  id: string;
  codigo_anonimo: string | null;
  nombre_completo: string;
  rol: Rol;
  xp_total: number;
  nivel: number;
  racha_dias: number;
  ultima_practica: string | null;
  /** Economía persistida en public.perfiles (migración conexion_progreso_y_economia). */
  diamanticos: number;
  congelantes_racha: number;
  /** Opcionales mientras la migración de salones no esté desplegada. */
  grado?: number | null;
  seccion?: string | null;
  salon_id?: string | null;
  codigo_acceso_id?: string | null;
  acceso_activo?: boolean;
}

export interface Modulo {
  id: string;
  titulo: string;
  tema_gramatical: string;
  tipo: TipoModulo;
  nivel_dificultad: Dificultad;
  fecha_limite: string | null;
}

// Nota: el cliente NO descarga respuesta_correcta ni explicacion_error;
// la validación ocurre en la función SQL registrar_intento.
export interface Ejercicio {
  id: string;
  modulo_id: string;
  pregunta: string;
  opciones: string[];
  xp_recompensa: number;
}

export interface ResultadoIntento {
  es_correcto: boolean;
  explicacion_error: string | null;
  xp_ganado: number;
  xp_total: number;
  nivel: number;
  racha_dias: number;
  diamanticos_ganados?: number;
  diamanticos_total?: number;
  congelantes_racha?: number;
  congelante_usado?: boolean;
}

export interface FilaResumen {
  codigo: string;
  intentos_total: number;
  aciertos: number;
  pct_acierto: number;
  ejercicios_distintos: number;
  xp: number;
  nivel_actual: number;
  racha: number;
  ultima: string | null;
}

export const ORDEN_DIFICULTAD: Dificultad[] = ["basico", "intermedio", "avanzado"];

export const ETIQUETA_DIFICULTAD: Record<Dificultad, string> = {
  basico: "Básico",
  intermedio: "Intermedio",
  avanzado: "Avanzado",
};
