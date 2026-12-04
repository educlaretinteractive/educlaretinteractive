import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { validarTextoLibre } from "@/lib/moderacion";
import { CATEGORIAS_SOPORTE, LIMITES_SOPORTE } from "@/lib/soporte";

/**
 * Guarda un reporte de soporte. Revisa el lenguaje en el servidor (el del
 * navegador se puede saltar) y inserta con la sesión del propio usuario, así
 * que las políticas RLS de `reportes_soporte` siguen mandando. El correo lo
 * envía después una Edge Function disparada por un webhook de la base de datos.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function rechazo(mensaje: string, estado = 400) {
  return NextResponse.json({ ok: false, mensaje }, { status: estado });
}

function texto(valor: unknown, max: number): string | null {
  if (valor === undefined || valor === null) return "";
  if (typeof valor !== "string") return null;
  return valor.replace(/\r\n/g, "\n").trim().slice(0, max + 1);
}

export async function POST(request: Request) {
  if (!url || !anon) return rechazo("El soporte no está disponible en este momento.", 503);

  const autorizacion = request.headers.get("authorization") ?? "";
  const token = autorizacion.startsWith("Bearer ") ? autorizacion.slice(7) : "";
  if (!token) return rechazo("Inicia sesión para enviar un reporte.", 401);

  let cuerpo: Record<string, unknown>;
  try {
    const crudo = (await request.json()) as unknown;
    if (!crudo || typeof crudo !== "object" || Array.isArray(crudo)) throw new Error("forma");
    cuerpo = crudo as Record<string, unknown>;
  } catch {
    return rechazo("La solicitud no es válida.");
  }

  const titulo = texto(cuerpo.titulo, LIMITES_SOPORTE.titulo.max);
  const descripcion = texto(cuerpo.descripcion, LIMITES_SOPORTE.descripcion.max);
  const pasos = texto(cuerpo.pasos, LIMITES_SOPORTE.pasos.max);
  const ruta = texto(cuerpo.ruta, LIMITES_SOPORTE.ruta.max);
  const categoria = typeof cuerpo.categoria === "string" ? cuerpo.categoria : "";
  if (titulo === null || descripcion === null || pasos === null || ruta === null) {
    return rechazo("La solicitud no es válida.");
  }

  if (titulo.length < LIMITES_SOPORTE.titulo.min || titulo.length > LIMITES_SOPORTE.titulo.max) {
    return rechazo(`El título debe tener entre ${LIMITES_SOPORTE.titulo.min} y ${LIMITES_SOPORTE.titulo.max} caracteres.`);
  }
  if (!CATEGORIAS_SOPORTE.some((c) => c.valor === categoria)) return rechazo("Elige la pantalla afectada.");
  if (descripcion.length < LIMITES_SOPORTE.descripcion.min || descripcion.length > LIMITES_SOPORTE.descripcion.max) {
    return rechazo(
      `La descripción debe tener entre ${LIMITES_SOPORTE.descripcion.min} y ${LIMITES_SOPORTE.descripcion.max} caracteres.`
    );
  }
  if (pasos.length > LIMITES_SOPORTE.pasos.max) {
    return rechazo(`Los pasos pueden tener como máximo ${LIMITES_SOPORTE.pasos.max} caracteres.`);
  }

  for (const [valor, etiqueta] of [
    [titulo, "El título"],
    [descripcion, "La descripción"],
    [pasos, "Los pasos"],
  ] as const) {
    const v = validarTextoLibre(valor, etiqueta);
    if (!v.valido) return rechazo(v.mensaje);
  }

  const supabase = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data: usuario, error: errUsuario } = await supabase.auth.getUser(token);
  if (errUsuario || !usuario.user) return rechazo("Tu sesión venció. Entra de nuevo para enviar el reporte.", 401);

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("nombre_completo, rol")
    .eq("id", usuario.user.id)
    .maybeSingle();

  const { error } = await supabase.from("reportes_soporte").insert({
    nombre_usuario: (perfil?.nombre_completo ?? "").slice(0, 120),
    correo_usuario: (usuario.user.email ?? "").slice(0, 254),
    rol: (perfil?.rol ?? "").slice(0, 20),
    titulo,
    categoria,
    descripcion,
    pasos,
    ruta: ruta.startsWith("/") ? ruta : "",
    agente: (request.headers.get("user-agent") ?? "").slice(0, 300),
  });

  if (error) {
    if (error.code === "P0001") return rechazo(error.message, 429);
    return rechazo("No pudimos guardar el reporte. Inténtalo de nuevo en un momento.", 500);
  }
  return NextResponse.json({ ok: true });
}
