import { createClient } from "@supabase/supabase-js";

export const RECUPERACION_HABILITADA =
  process.env.NEXT_PUBLIC_PASSWORD_RECOVERY_ENABLED === "true";

export const MENSAJE_ENVIO =
  "Si existe una cuenta con ese correo, recibirás un código. Revisa también el correo no deseado.";

/** Aisla una recuperación de la sesión habitual y del intercambio con juegos. */
export function crearClienteRecuperacion() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("No está disponible la recuperación.");
  return createClient(url, key, {
    auth: {
      storageKey: "educlaret-recuperacion-temporal",
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export type ClienteRecuperacion = ReturnType<typeof crearClienteRecuperacion>;

export function correoValido(correo: string) {
  return correo.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

export function codigoValido(codigo: string) {
  return /^\d{6,10}$/.test(codigo);
}

/** No expone si existe la cuenta ni devuelve respuestas internas del proveedor. */
export function errorRecuperacion(error: unknown, paso: "correo" | "codigo" | "clave") {
  const codigo = typeof error === "object" && error && "code" in error ? String(error.code) : "";
  const status = typeof error === "object" && error && "status" in error ? Number(error.status) : 0;
  if (status === 429 || /rate_limit/.test(codigo)) return "Espera unos minutos antes de volver a intentarlo.";
  if (paso === "codigo") return "No pudimos verificar el código. Comprueba que sea el último que recibiste o solicita uno nuevo.";
  if (paso === "clave") {
    if (codigo === "same_password") return "Elige una contraseña diferente de la anterior.";
    if (codigo === "weak_password") return "Elige una contraseña más segura.";
    return "No pudimos guardar la contraseña. Inténtalo de nuevo o solicita otro código.";
  }
  return "No pudimos enviar el correo. Comprueba tu conexión e inténtalo más tarde.";
}
