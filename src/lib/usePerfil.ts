"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "./supabase";
import { accesoActivo, destinoSegunRol, rolesPermitidos } from "./acceso";
import type { Perfil, Rol } from "./types";
import { perfilConXpPendiente } from "./xpPendiente";

interface EstadoPerfil {
  perfil: Perfil | null;
  cargando: boolean;
}

const ESTADO_SERVIDOR: EstadoPerfil = { perfil: null, cargando: true };
let estado: EstadoPerfil = ESTADO_SERVIDOR;
const oyentes = new Set<() => void>();

function notificar() {
  oyentes.forEach((cb) => cb());
}

/**
 * Cookie optimista para proxy.ts. La autoridad real es RLS + RPC en Supabase:
 * esta cookie solo evita redirecciones evidentes y nunca concede acceso.
 */
function sincronizarCookie(perfil: Perfil | null) {
  if (typeof document === "undefined") return;
  if (!perfil) {
    document.cookie = "educlaret_acceso=; path=/; max-age=0; SameSite=Lax";
    return;
  }
  const valor = `${perfil.rol}:${accesoActivo(perfil) ? 1 : 0}`;
  document.cookie = `educlaret_acceso=${encodeURIComponent(valor)}; path=/; max-age=3600; SameSite=Lax`;
}

function poner(siguiente: EstadoPerfil) {
  estado = siguiente;
  sincronizarCookie(siguiente.perfil);
  notificar();
}

function suscribir(cb: () => void) {
  oyentes.add(cb);
  if (oyentes.size === 1) void refrescarPerfil();
  return () => {
    oyentes.delete(cb);
  };
}

function obtenerSnapshot() {
  return estado;
}

function obtenerServidor() {
  return ESTADO_SERVIDOR;
}

/** Perfil ya cargado en el store; útil tras confirmar correo o iniciar sesión. */
export function perfilActual(): Perfil | null {
  return estado.perfil;
}

export async function refrescarPerfil() {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    poner({ perfil: null, cargando: false });
    return;
  }

  const { data, error } = await supabase
    .from("perfiles")
    .select("*")
    .eq("id", session.user.id)
    .single();

  if (error || !data) {
    await supabase.auth.signOut();
    poner({ perfil: null, cargando: false });
    return;
  }

  poner({ perfil: perfilConXpPendiente(data as Perfil), cargando: false });
}

if (typeof window !== "undefined") {
  // Al volver a la pestaña (p. ej. desde el sitio de juegos, que gasta y gana diamanticos en la misma cuenta),
  // el perfil se vuelve a leer para que el saldo esté al día.
  let ultimaLectura = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || Date.now() - ultimaLectura < 10000 || !estado.perfil) return;
    ultimaLectura = Date.now();
    void refrescarPerfil();
  });
  supabase.auth.onAuthStateChange(() => {
    // Evita llamar a getSession() dentro del callback (puede bloquear el refresco de token).
    setTimeout(() => {
      void refrescarPerfil();
    }, 0);
  });
}

export function usePerfil(rolRequerido?: Rol | Rol[]) {
  const { perfil, cargando } = useSyncExternalStore(
    suscribir,
    obtenerSnapshot,
    obtenerServidor
  );
  const router = useRouter();
  const ruta = usePathname();
  // Clave estable para no repetir el efecto en cada render con arrays literales.
  const claveRoles = Array.isArray(rolRequerido)
    ? rolRequerido.join("|")
    : rolRequerido ?? "";

  useEffect(() => {
    if (cargando) return;
    const roles = rolesPermitidos(
      claveRoles
        ? (claveRoles.includes("|")
            ? (claveRoles.split("|") as Rol[])
            : (claveRoles as Rol))
        : undefined
    );
    if (!perfil) {
      if (ruta !== "/login" && ruta !== "/activar") router.replace("/login");
      return;
    }

    if (roles && !roles.includes(perfil.rol)) {
      const destino = destinoSegunRol(perfil);
      if (ruta !== destino) router.replace(destino);
      return;
    }

    if (
      roles?.includes("estudiante") &&
      !accesoActivo(perfil) &&
      ruta !== "/activar"
    ) {
      router.replace("/activar");
    }
  }, [cargando, perfil, claveRoles, router, ruta]);

  const setPerfil = useCallback(
    (actualizar: Perfil | null | ((previo: Perfil | null) => Perfil | null)) => {
      const siguiente =
        typeof actualizar === "function" ? actualizar(estado.perfil) : actualizar;
      poner({ ...estado, perfil: siguiente });
    },
    []
  );

  return { perfil, setPerfil, cargando, refrescar: refrescarPerfil };
}
