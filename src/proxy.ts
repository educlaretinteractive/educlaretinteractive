import { NextResponse, type NextRequest } from "next/server";

/**
 * Comprobación optimista de acceso. La sesión de Supabase vive en el navegador,
 * así que la cookie que escribe usePerfil ("rol:activo") solo puede IMPEDIR una
 * navegación evidentemente inválida; nunca concede acceso. La autoridad real
 * está en RLS y en las funciones security definer de Supabase.
 */
const RUTAS_PROTEGIDAS = [
  "/dashboard",
  "/practica",
  "/tareas",
  "/ranked",
  "/tienda",
  "/perfil",
  "/seccion",
  "/modulo",
  "/examen-salto",
  "/docente",
];

const RUTAS_STAFF = ["/docente"];

function coincide(pathname: string, rutas: readonly string[]): boolean {
  return rutas.some((ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`));
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!coincide(pathname, RUTAS_PROTEGIDAS)) return NextResponse.next();

  const valor = request.cookies.get("educlaret_acceso")?.value;
  if (!valor) return NextResponse.next();

  let rol = "";
  let activo = "";
  try {
    [rol, activo] = decodeURIComponent(valor).split(":");
  } catch {
    return NextResponse.next();
  }

  if (coincide(pathname, RUTAS_STAFF) && rol !== "docente" && rol !== "admin") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (activo === "0" && rol === "estudiante") {
    return NextResponse.redirect(new URL("/activar", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico|mp3)$).*)"],
};
