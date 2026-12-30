"use client";
import { useEffect, useRef } from "react";
import { supabase } from "./supabase";

export const AVISO_SALIDA_RANKED = "¿Salir del duelo? Se conservarán tus puntos actuales. Las preguntas restantes valdrán 0 puntos y no podrás volver a jugarlas.";

export async function tokenRanked() {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

/** Best effort on pagehide; server re-entry protection / local queue is the fallback. */
export function rpcAlCerrar(nombre: string, datos: Record<string, unknown>, token: string | null) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const apiKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !apiKey) return;
  void fetch(`${url}/rest/v1/rpc/${nombre}`, {
    method: "POST", keepalive: true,
    headers: { apikey: apiKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  }).catch(() => {});
}

/** In-app links require confirmation. Closing/reloading uses the browser's own warning. */
export function useSalidaRanked(activo: boolean, finalizar: () => Promise<boolean>, alCerrar: () => void) {
  const refs = useRef({ activo, finalizar, alCerrar });
  const saliendo = useRef(false);
  const montado = useRef(false);
  useEffect(() => { refs.current = { activo, finalizar, alCerrar }; });
  useEffect(() => {
    montado.current = true;
    const origen=location.href;
    const estadoOrigen=history.state;
    const cerrar = () => { if (refs.current.activo && !saliendo.current) refs.current.alCerrar(); };
    const aviso = (e: BeforeUnloadEvent) => {
      if (!refs.current.activo || saliendo.current) return;
      e.preventDefault(); e.returnValue = "";
    };
    const click = (e: MouseEvent) => {
      if (!refs.current.activo || e.defaultPrevented || e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!a || a.target==="_blank" || a.hasAttribute("download")) return;
      const destino = new URL(a.href, location.href);
      if (destino.origin===location.origin && destino.pathname===location.pathname && destino.search===location.search) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (saliendo.current || !window.confirm(AVISO_SALIDA_RANKED)) return;
      saliendo.current = true;
      void refs.current.finalizar().then(ok => {
        if (ok) window.location.assign(destino.href);
        else saliendo.current = false;
      }).catch(() => { saliendo.current=false; });
    };
    const volver = (e: PopStateEvent) => {
      if(!refs.current.activo || saliendo.current || location.href===origen)return;
      const destino=location.href;
      e.stopImmediatePropagation();
      history.pushState(estadoOrigen,"",origen);
      if(!window.confirm(AVISO_SALIDA_RANKED))return;
      saliendo.current=true;
      void refs.current.finalizar().then(ok=>{
        if(ok)window.location.replace(destino);
        else saliendo.current=false;
      }).catch(()=>{saliendo.current=false;});
    };
    const visibilidad=()=>{
      if(!refs.current.activo||saliendo.current||document.visibilityState!=="hidden")return;
      saliendo.current=true;
      refs.current.alCerrar();
      void refs.current.finalizar().then(ok=>{if(!ok)saliendo.current=false;}).catch(()=>{saliendo.current=false;});
    };
    document.addEventListener("visibilitychange",visibilidad);
    document.addEventListener("click",click,true);
    window.addEventListener("popstate",volver,true);
    window.addEventListener("beforeunload",aviso);
    window.addEventListener("pagehide",cerrar);
    return () => {
      montado.current=false;
      document.removeEventListener("visibilitychange",visibilidad);
      document.removeEventListener("click",click,true);
      window.removeEventListener("popstate",volver,true);
      window.removeEventListener("beforeunload",aviso);
      window.removeEventListener("pagehide",cerrar);
      // The same component may be mounted twice in React Strict Mode.
      setTimeout(() => { if (!montado.current) cerrar(); },0);
    };
  }, []);
}
