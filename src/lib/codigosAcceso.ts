import { supabase } from "./supabase";

export const GRADOS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
export const SECCIONES = ["A", "B", "C", "D", "E"] as const;

export type LetraSeccion = (typeof SECCIONES)[number];
export type EstadoCodigo = "disponible" | "usado" | "revocado" | "expirado";

export const FORMATO_CODIGO = "CLR-6B-7X4K9";
const EXPRESION_CODIGO = /^CLR-(?:[1-9]|1[01])[A-E]-[A-HJ-NP-Z2-9]{5}$/;

export interface ResultadoValidacionCodigo {
  valido: boolean;
  codigo?: string;
  grado: number | null;
  letra: LetraSeccion | null;
  salon: string | null;
  mensaje: string;
}

export interface CodigoGenerado {
  codigo: string;
  salon: string;
  estado: string;
  nombre_estudiante: string | null;
  creado_en: string;
}

export interface FilaCodigo {
  id: string;
  codigo: string;
  estado: EstadoCodigo;
  nombre_estudiante: string | null;
  correo_referencia: string | null;
  nota: string | null;
  creado_en: string;
  usado_en: string | null;
  nombre_usuario: string | null;
  correo_usuario: string | null;
  xp_total: number;
  nivel: number;
  racha_dias: number;
  ultima_practica: string | null;
}

export interface ResumenSalon {
  grado: number;
  letra: LetraSeccion;
  nombre: string;
  total: number;
  disponibles: number;
  usados: number;
  revocados: number;
  inscritos: number;
  profesores?: number;
}

export interface ProfesorSalon {
  codigo_anonimo: string | null;
  nombre_completo: string;
  correo: string | null;
  asignado_en: string;
}

export interface CambioSalon {
  salon_anterior: string | null;
  salon_nuevo: string;
  codigo_nuevo: string;
  cambiado_en: string;
}

export interface SalonActual {
  salon: string;
  grado: number;
  letra: LetraSeccion;
  codigo: string | null;
  acceso_activo: boolean;
  profesores: string;
}

/** Normaliza lo que pegó el estudiante sin ocultar errores de formato. */
export function normalizarCodigo(valor: string): string {
  return valor
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 13);
}

export function validarFormatoCodigo(codigo: string): boolean {
  return EXPRESION_CODIGO.test(codigo);
}

export function etiquetaSalon(grado: number, letra: string): string {
  return `${grado}${letra}`;
}

export function etiquetaEstado(estado: EstadoCodigo): string {
  const nombres: Record<EstadoCodigo, string> = {
    disponible: "Disponible",
    usado: "Activado",
    revocado: "Revocado",
    expirado: "Vencido",
  };
  return nombres[estado] ?? estado;
}

function comoArreglo<T>(valor: unknown): T[] {
  return Array.isArray(valor) ? (valor as T[]) : [];
}

function rpcSinMigracion(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (["PGRST202", "42883", "404"].includes(error.code ?? "")) return true;
  const mensaje = (error.message ?? "").toLowerCase();
  return (
    mensaje.includes("could not find the function") ||
    mensaje.includes("does not exist") ||
    mensaje.includes("no existe la función")
  );
}

const MENSAJE_SIN_MIGRACION =
  "El módulo de salones todavía no está instalado. Pide a tu docente que aplique la migración salones_codigos.sql en Supabase.";

function mensajeRpc(error: { message?: string } | null, accion: string): string {
  if (!error) return `No se pudo ${accion}. Inténtalo de nuevo.`;
  if (rpcSinMigracion(error)) return MENSAJE_SIN_MIGRACION;
  if (error.message?.includes("No autorizado")) {
    return "Tu cuenta no tiene permisos de docente para realizar esta acción.";
  }
  return error.message || `No se pudo ${accion}. Inténtalo de nuevo.`;
}

/** Validación pública antes del registro: no revela datos de otros alumnos. */
export async function validarCodigo(
  codigoCrudo: string
): Promise<ResultadoValidacionCodigo> {
  const codigo = normalizarCodigo(codigoCrudo);
  if (!validarFormatoCodigo(codigo)) {
    return {
      valido: false,
      codigo,
      grado: null,
      letra: null,
      salon: null,
      mensaje: `El código debe tener el formato ${FORMATO_CODIGO}: grado del 1 al 11, sección A–E y 5 caracteres finales.`,
    };
  }

  const { data, error } = await supabase.rpc("validar_codigo_acceso", {
    p_codigo: codigo,
  });
  if (error) {
    return {
      valido: false,
      codigo,
      grado: null,
      letra: null,
      salon: null,
      mensaje: rpcSinMigracion(error)
        ? MENSAJE_SIN_MIGRACION
        : error.message.startsWith("Demasiados intentos")
          ? error.message
          : "No pudimos comprobar el código en este momento. Inténtalo de nuevo.",
    };
  }

  const fila = comoArreglo<{
    valido: boolean;
    grado: number | null;
    letra: string | null;
    salon: string | null;
    mensaje: string | null;
  }>(data)[0];

  if (!fila) {
    return {
      valido: false,
      codigo,
      grado: null,
      letra: null,
      salon: null,
      mensaje: "No pudimos comprobar el código. Inténtalo de nuevo.",
    };
  }

  return {
    valido: Boolean(fila.valido),
    codigo,
    grado: fila.grado,
    letra: fila.letra as LetraSeccion | null,
    salon: fila.salon,
    mensaje:
      fila.mensaje ??
      (fila.valido
        ? "Código válido."
        : "Ese código no está disponible. Pide uno nuevo a tu docente."),
  };
}

/** Vincula un código a una cuenta ya creada (por ejemplo, una cuenta anterior). */
export async function activarCodigo(
  codigoCrudo: string
): Promise<{ salon: string; codigo: string; cambio: boolean }> {
  const { data, error } = await supabase.rpc("activar_codigo_para_usuario", {
    p_codigo: normalizarCodigo(codigoCrudo),
  });
  if (error) throw new Error(mensajeRpc(error, "activar el código"));

  const fila = comoArreglo<{
    grado: number;
    letra: string;
    salon: string;
    codigo: string;
    cambio?: boolean;
  }>(data)[0];

  // El servidor no distingue entre un código inexistente y uno no disponible,
  // para no dar pistas a quien intente adivinar códigos.
  if (!fila) {
    throw new Error("Ese código no es válido o ya no está disponible. Revísalo o pide uno nuevo a tu docente.");
  }
  return {
    salon: fila.salon,
    codigo: fila.codigo,
    cambio: Boolean(fila.cambio),
  };
}

export async function historialCambios(): Promise<CambioSalon[]> {
  const { data, error } = await supabase.rpc("historial_cambios_usuario");
  if (error) throw new Error(mensajeRpc(error, "cargar tu historial de salón"));
  return comoArreglo<CambioSalon>(data);
}

export async function miSalonActual(): Promise<SalonActual | null> {
  const { data, error } = await supabase.rpc("mi_salon_actual");
  if (error) throw new Error(mensajeRpc(error, "cargar tu salón"));
  return (
    comoArreglo<SalonActual>(data)[0] ?? null
  );
}

/** Muestra suficiente información para reconocer el código sin exponerlo del todo. */
export function enmascararCodigo(codigo: string | null): string {
  if (!codigo) return "Sin código vinculado";
  if (codigo.length <= 8) return codigo;
  return `${codigo.slice(0, 7)}••••${codigo.slice(-2)}`;
}

export async function generarCodigos(opciones: {
  grado: number;
  letra: LetraSeccion;
  cantidad: number;
  nombreEstudiante?: string;
  correoReferencia?: string;
  nota?: string;
}): Promise<CodigoGenerado[]> {
  const { data, error } = await supabase.rpc("generar_codigos_acceso", {
    p_grado: opciones.grado,
    p_letra: opciones.letra,
    p_cantidad: opciones.cantidad,
    p_nombre_estudiante: opciones.nombreEstudiante ?? null,
    p_correo_referencia: opciones.correoReferencia ?? null,
    p_nota: opciones.nota ?? null,
  });
  if (error) throw new Error(mensajeRpc(error, "generar los códigos"));
  return comoArreglo<CodigoGenerado>(data);
}

export async function listarCodigosSalon(
  grado: number,
  letra: LetraSeccion
): Promise<FilaCodigo[]> {
  const { data, error } = await supabase.rpc("listar_codigos_salon", {
    p_grado: grado,
    p_letra: letra,
  });
  if (error) throw new Error(mensajeRpc(error, "cargar los códigos"));
  return comoArreglo<FilaCodigo>(data);
}

export async function resumenSalones(): Promise<ResumenSalon[]> {
  const { data, error } = await supabase.rpc("resumen_salones_docente");
  if (error) throw new Error(mensajeRpc(error, "cargar el resumen de salones"));
  return comoArreglo<ResumenSalon>(data);
}

export async function revocarCodigo(id: string, restringirAcceso: boolean): Promise<void> {
  const { error } = await supabase.rpc("revocar_codigo_acceso", {
    p_id: id,
    p_restringir_acceso: restringirAcceso,
  });
  if (error) throw new Error(mensajeRpc(error, "revocar el código"));
}

export async function regenerarCodigo(id: string): Promise<string> {
  const { data, error } = await supabase.rpc("regenerar_codigo_acceso", { p_id: id });
  if (error) throw new Error(mensajeRpc(error, "regenerar el código"));
  const codigo = typeof data === "string" ? data : comoArreglo<{ codigo: string }>(data)[0]?.codigo;
  if (!codigo) throw new Error("No se pudo regenerar el código. Inténtalo de nuevo.");
  return codigo;
}

export async function asignarmeSalon(grado: number, letra: LetraSeccion): Promise<void> {
  const { error } = await supabase.rpc("asignarme_salon", {
    p_grado: grado,
    p_letra: letra,
  });
  if (error) throw new Error(mensajeRpc(error, "asignarte al salón"));
}

export async function asignarProfesorSalon(
  grado: number,
  letra: LetraSeccion,
  correoProfesor: string
): Promise<void> {
  const { error } = await supabase.rpc("asignar_profesor_salon", {
    p_grado: grado,
    p_letra: letra,
    p_correo_profesor: correoProfesor.trim(),
  });
  if (error) throw new Error(mensajeRpc(error, "asignar el docente"));
}

export async function listarProfesoresSalon(
  grado: number,
  letra: LetraSeccion
): Promise<ProfesorSalon[]> {
  const { data, error } = await supabase.rpc("listar_profesores_salon", {
    p_grado: grado,
    p_letra: letra,
  });
  if (error) throw new Error(mensajeRpc(error, "cargar los docentes asignados"));
  return comoArreglo<ProfesorSalon>(data);
}

/** Traduce los errores del trigger de alta a mensajes claros para el estudiante. */
export function mensajeErrorRegistro(error: unknown): string | null {
  const texto = error instanceof Error ? error.message : String(error ?? "");
  const mensaje = texto.toLowerCase();

  if (mensaje.includes("código de acceso obligatorio")) {
    return "Debes escribir el código que te entregó tu docente.";
  }
  if (
    mensaje.includes("código de acceso no encontrado") ||
    mensaje.includes("código de acceso no disponible")
  ) {
    return "Ese código ya no está disponible. Pide uno nuevo a tu docente.";
  }
  if (mensaje.includes("database error saving new user")) {
    return "No pudimos crear la cuenta con ese código. Comprueba que sea correcto o pide uno nuevo a tu docente.";
  }
  return null;
}
