"use client";

import { supabase } from "./supabase";

/** La URL a la que Supabase debe devolver el enlace de confirmación. */
export function urlDeConfirmacion() {
  if (typeof window === "undefined") return "/auth/confirmar";
  return `${window.location.origin}/auth/confirmar`;
}

/** Pide a Supabase que vuelva a enviar el correo de confirmación de signup. */
export async function reenviarConfirmacion(email: string, captchaToken?: string) {
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: urlDeConfirmacion(), captchaToken },
  });
  if (error) throw error;
}

/** Valida el enlace que llegó por correo (token_hash o tokens de sesión). */
export async function confirmarEnlace(parametros: URLSearchParams) {
  const tokenHash = parametros.get("token_hash");
  if (tokenHash) {
    const tipo = parametros.get("type") || "signup";
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo });
    if (error) throw error;
    return;
  }

  const accessToken = parametros.get("access_token");
  const refreshToken = parametros.get("refresh_token");
  if (accessToken && refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) throw error;
    return;
  }

  throw new Error("El enlace no incluye los datos de confirmación.");
}

/** Traduce los mensajes de Supabase a texto útil para el alumno. */
export function mensajeErrorVerificacion(error: unknown) {
  const texto = error instanceof Error ? error.message : String(error ?? "");
  const mensaje = texto.toLowerCase();

  const espera = mensaje.match(/after\s+(\d+)\s+seconds?/);
  if (espera) {
    return `Por seguridad, espera ${espera[1]} segundos antes de volver a pedir el correo.`;
  }
  if (mensaje.includes("rate limit") || mensaje.includes("too many")) {
    return "Supabase ha limitado temporalmente el envío de correos. Espera unos minutos y vuelve a intentarlo.";
  }
  if (
    mensaje.includes("expired") ||
    mensaje.includes("invalid token") ||
    mensaje.includes("token has expired")
  ) {
    return "El enlace venció o ya se usó. Pide uno nuevo desde la pantalla de acceso.";
  }
  if (mensaje.includes("user already registered")) {
    return "Ya existe una cuenta con ese correo. Entra o pide un correo nuevo.";
  }
  if (mensaje.includes("email not confirmed")) {
    return "Todavía no has confirmado el correo. Revisa tu bandeja o pide uno nuevo.";
  }
  if (mensaje.includes("user not found")) {
    return "No encontramos esa cuenta. Crea el registro de nuevo.";
  }

  return texto || "No se pudo completar la verificación.";
}
