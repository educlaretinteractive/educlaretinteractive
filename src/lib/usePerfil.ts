"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "./supabase";
import { accesoActivo, destinoSegunRol, rolesPermitidos } from "./acceso";
import type { Perfil, Rol } from "./types";
import { fijarCuentaAlmacen } from "./almacen";
import { perfilConXpPendiente } from "./xpPendiente";

interface EstadoPerfil {
  perfil: Perfil | null;
  cargando: boolean;
  error?: boolean;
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
  document.cookie = `educlaret_acceso=${encodeURIComponent(valor)}; path=/; max-age=3600; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
}

function poner(siguiente: EstadoPerfil) {
  estado = siguiente;
  fijarCuentaAlmacen(siguiente.perfil?.id??null);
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

let lecturaPerfil = 0;
let reintentoPerfil: ReturnType<typeof setTimeout> | undefined;
export async function refrescarPerfil() {
  const lectura = ++lecturaPerfil;
  if (reintentoPerfil) clearTimeout(reintentoPerfil);
  try {
  const {
    data: { session }, error: errorSesion,
  } = await supabase.auth.getSession();

  if (lectura !== lecturaPerfil) return;
  if (errorSesion) throw errorSesion;
  if (!session) {
    poner({ perfil: null, cargando: false });
    return;
  }

  const { data, error } = await supabase
    .from("perfiles")
    .select("*")
    .eq("id", session.user.id)
    .single();

  if (lectura !== lecturaPerfil) return;
  if (error || !data) {
    if (estado.perfil?.id !== session.user.id) poner({ perfil: null, cargando: true, error: true });
    throw error ?? new Error("Perfil no disponible");
  }

  poner({ perfil: perfilConXpPendiente(data as Perfil), cargando: false });
  } catch {
    if (lectura !== lecturaPerfil) return;
    poner({ ...estado, cargando: !estado.perfil, error: true });
    reintentoPerfil = setTimeout(() => void refrescarPerfil(), 5000);
  }
}

if (typeof window !== "undefined") {
  // Al volver a la pestaña (p. ej. desde el sitio de juegos, que gasta y gana diamanticos en la misma cuenta),
  // el perfil se vuelve a leer para que el saldo esté al día.
  window.addEventListener("online", () => void refrescarPerfil());
  let ultimaLectura = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || Date.now() - ultimaLectura < 10000 || !estado.perfil) return;
    ultimaLectura = Date.now();
    void refrescarPerfil();
  });
  supabase.auth.onAuthStateChange((evento,sesion) => {
    if(evento==="SIGNED_OUT" || (sesion && estado.perfil && sesion.user.id!==estado.perfil.id)){
      ++lecturaPerfil;
      poner({perfil:null,cargando:evento!=="SIGNED_OUT"});
    }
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
      roles &&
      !accesoActivo(perfil) &&
      ruta !== "/activar"
    ) {
      router.replace("/activar");
    }
  }, [cargando, perfil, claveRoles, router, ruta]);

  const propietario=perfil?.id??null;
  const setPerfil = useCallback(
    (actualizar: Perfil | null | ((previo: Perfil | null) => Perfil | null)) => {
      if(typeof actualizar==="function"&&propietario!==(estado.perfil?.id??null))return;
      const siguiente =
        typeof actualizar === "function" ? actualizar(estado.perfil) : actualizar;
      poner({ ...estado, perfil: siguiente });
    },
    [propietario]
  );

  return { perfil, setPerfil, cargando, refrescar: refrescarPerfil };
}

