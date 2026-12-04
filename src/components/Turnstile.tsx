"use client";

import { useEffect, useRef } from "react";

export const TURNSTILE_SITEKEY = process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY ?? "";

type OpcionesTurnstile = {
  sitekey: string;
  action?: string;
  theme?: "auto" | "light" | "dark";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};

type ApiTurnstile = {
  render: (contenedor: HTMLElement, opciones: OpcionesTurnstile) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: ApiTurnstile;
  }
}

const URL_SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let cargaScript: Promise<void> | null = null;

function cargarScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  cargaScript ??= new Promise<void>((resolver, rechazar) => {
    const s = document.createElement("script");
    s.src = URL_SCRIPT;
    s.async = true;
    s.onload = () => resolver();
    s.onerror = () => {
      cargaScript = null;
      rechazar(new Error("No se pudo cargar Turnstile"));
    };
    document.head.appendChild(s);
  });
  return cargaScript;
}

/**
 * Widget de Cloudflare Turnstile. El token es de un solo uso: cambia
 * `reinicio` después de cada intento para pedir uno nuevo. Si no hay
 * sitekey configurada no dibuja nada (el padre no exigirá token).
 */
export function Turnstile({
  action,
  reinicio,
  onToken,
}: {
  action: string;
  reinicio: number;
  onToken: (token: string | null) => void;
}) {
  const contenedor = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const alToken = useRef(onToken);

  useEffect(() => {
    alToken.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (!TURNSTILE_SITEKEY || !contenedor.current) return;
    let activo = true;
    const el = contenedor.current;
    cargarScript()
      .then(() => {
        if (!activo || !window.turnstile) return;
        widgetId.current = window.turnstile.render(el, {
          sitekey: TURNSTILE_SITEKEY,
          action,
          theme: "auto",
          callback: (t) => alToken.current(t),
          "expired-callback": () => alToken.current(null),
          "error-callback": () => alToken.current(null),
        });
      })
      .catch(() => alToken.current(null));
    return () => {
      activo = false;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [action]);

  useEffect(() => {
    if (reinicio === 0) return;
    alToken.current(null);
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
  }, [reinicio]);

  if (!TURNSTILE_SITEKEY) return null;
  return <div ref={contenedor} className="flex min-h-[65px] justify-center" />;
}
