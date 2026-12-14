import { supabase } from "./supabase";

/**
 * Enlace con el sitio de juegos (otro dominio: no comparte localStorage ni sesión con este).
 * - Con sesión: cada salto a los juegos lleva un pase de un solo uso en el fragmento (#pase=...), que allí se
 *   canjea por un vínculo limitado al monedero y al águila. El saldo vive en perfiles.diamanticos.
 * - Invitado: los juegos devuelven su estado en el fragmento (#ec=...) al volver aquí; se guarda como respaldo
 *   y se reenvía al ir otra vez, y quien inicia sesión puede pasar lo ganado a su cuenta una vez.
 * El fragmento nunca viaja al servidor; se borra de la barra en cuanto se lee.
 */
export const URL_JUEGOS = "https://educlaret-juegos.vercel.app";

const CLAVE_INVITADO = "educlaret_invitado_juegos";
const PREFIJO_RECLAMADO = "educlaret_invitado_reclamado:";

interface PaqueteInvitado {
  /** El paquete tal cual llegó, para reenviarlo. */
  raw: string;
  i: string;
  d: number;
  a: string;
  v: number;
}

function decodificar(raw: string): PaqueteInvitado | null {
  try {
    const bin = atob(raw.replace(/-/g, "+").replace(/_/g, "/"));
    const p = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as Record<string, unknown>;
    const d = Number(p.d);
    const v = Number(p.v);
    const i = typeof p.i === "string" && /^[0-9a-f-]{36}$/i.test(p.i) ? p.i : null;
    const a = typeof p.a === "string" && /^[a-z0-9-]{1,40}$/.test(p.a) ? p.a : "basica-amarilla";
    if (!i || !Number.isInteger(d) || d < 0 || d > 9999 || !Number.isFinite(v) || v < 0) return null;
    return { raw, i, d, a, v };
  } catch {
    return null;
  }
}

export function invitadoGuardado(): PaqueteInvitado | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CLAVE_INVITADO);
    return raw ? decodificar(raw) : null;
  } catch {
    return null;
  }
}

/** Lee el estado de invitado que traen los juegos (#ec=...), se queda con el más nuevo y limpia la barra. */
export function recibirDeJuegos(): PaqueteInvitado | null {
  if (typeof window === "undefined") return null;
  const h = new URLSearchParams(window.location.hash.slice(1));
  const raw = h.get("ec");
  if (!raw) return null;
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  const p = decodificar(raw);
  if (!p) return null;
  const actual = invitadoGuardado();
  if (!actual || p.v >= actual.v) {
    try {
      localStorage.setItem(CLAVE_INVITADO, raw);
    } catch {
      /* almacenamiento no disponible */
    }
  }
  return p;
}

/** La dirección de los juegos: con pase si hay sesión, con el estado de invitado si no. */
export async function enlaceJuegos(ruta = "/"): Promise<string> {
  const base = `${URL_JUEGOS}${ruta}`;
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      const { data, error } = await supabase.rpc("juegos_crear_pase");
      return !error && typeof data === "string" ? `${base}#pase=${data}` : base;
    }
  } catch {
    return base;
  }
  const g = invitadoGuardado();
  return g ? `${base}#ec=${g.raw}` : base;
}

/**
 * Con sesión, pasa a la cuenta lo que se ganó en los juegos como invitado (una vez por cuenta, con tope en el
 * servidor). Devuelve cuántos diamanticos se sumaron.
 */
export async function reclamarInvitado(): Promise<number> {
  const g = invitadoGuardado();
  if (!g || g.d <= 0) return 0;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return 0;
  const marca = `${PREFIJO_RECLAMADO}${session.user.id}`;
  if (localStorage.getItem(marca)) return 0;
  const { data, error } = await supabase.rpc("juegos_reclamar_invitado", { p_invitado: g.i, p_cantidad: g.d });
  if (error) return 0;
  localStorage.setItem(marca, g.i);
  const n = Number((data as { reclamado?: unknown } | null)?.reclamado);
  return Number.isFinite(n) ? n : 0;
}
