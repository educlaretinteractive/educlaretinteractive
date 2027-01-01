import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { limpiarNombre, validarContrasenia, validarNombre } from "@/lib/moderacion";

/**
 * Registro de cuentas validado en el servidor. El navegador ya valida el nombre
 * y la contraseña para dar respuesta inmediata, pero esa comprobación se puede
 * saltar; aquí se repite con las mismas reglas antes de llamar a Supabase Auth.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Mismo formato que EXPRESION_CODIGO en src/lib/codigosAcceso.ts.
const CODIGO = /^CLR-(?:[1-9]|1[01])[A-E]-[A-HJ-NP-Z2-9]{5}$/;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** `validacion: true` marca mensajes propios, ya redactados para mostrarse tal cual. */
function rechazo(mensaje: string, estado = 400, validacion = true) {
  return NextResponse.json({ ok: false, mensaje, validacion }, { status: estado });
}

export async function POST(request: Request) {
  if (!url || !anon) return rechazo("El registro no está disponible en este momento.", 503);

  const maxBytes = 16_384;
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return rechazo("Solicitud demasiado grande.", 413);
  let cuerpo: Record<string, unknown>;
  try {
    const texto = await request.text();
    if (new TextEncoder().encode(texto).byteLength > maxBytes) return rechazo("Solicitud demasiado grande.", 413);
    const crudo = JSON.parse(texto) as unknown;
    if (!crudo || typeof crudo !== "object" || Array.isArray(crudo)) throw new Error("forma");
    cuerpo = crudo as Record<string, unknown>;
  } catch {
    return rechazo("La solicitud no es válida.");
  }

  const { email, password, nombre, codigo, captchaToken } = cuerpo;
  if (typeof email !== "string" || !CORREO.test(email.trim()) || email.length > 254) {
    return rechazo("Escribe un correo válido.");
  }
  if (typeof password !== "string") return rechazo("Escribe una contraseña.");
  if (typeof nombre !== "string") return rechazo("Escribe tu nombre completo.");
  if (codigo !== undefined && (typeof codigo !== "string" || !CODIGO.test(codigo.toUpperCase()))) {
    return rechazo("El código de acceso no tiene un formato válido.");
  }
  if (captchaToken !== undefined && (typeof captchaToken !== "string" || captchaToken.length > 2048)) {
    return rechazo("La verificación de seguridad no es válida. Inténtalo de nuevo.");
  }

  if (process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY && !captchaToken) return rechazo("Completa la verificación de seguridad.");
  const nombreLimpio = limpiarNombre(nombre);
  const vNombre = validarNombre(nombreLimpio);
  if (!vNombre.valido) return rechazo(vNombre.mensaje);
  const vClave = validarContrasenia(password, { correo: email, nombre: nombreLimpio });
  if (!vClave.valido) return rechazo(vClave.mensaje);

  const supabase = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      captchaToken: captchaToken as string | undefined,
      data: codigo
        ? { nombre_completo: nombreLimpio, codigo_acceso: (codigo as string).toUpperCase() }
        : { nombre_completo: nombreLimpio },
      emailRedirectTo: `${process.env.NODE_ENV === "production" ? "https://educlaret.vercel.app" : new URL(request.url).origin}/auth/confirmar`,
    },
  });

  if (error) return rechazo(error.message, error.status && error.status >= 400 ? error.status : 400, false);

  return NextResponse.json({
    ok: true,
    sesion: data.session
      ? { access_token: data.session.access_token, refresh_token: data.session.refresh_token }
      : null,
  });
}
