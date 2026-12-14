"use client";

import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { enlaceJuegos, reclamarInvitado, recibirDeJuegos, URL_JUEGOS } from "@/lib/juegos";
import { supabase } from "@/lib/supabase";
import { refrescarPerfil } from "@/lib/usePerfil";

/**
 * Enlace al sitio de juegos. Al pulsarlo pide un pase para la cuenta (o lleva el estado de invitado), así que
 * los diamanticos y el águila siguen siendo los mismos allí. Ctrl/Cmd+clic abre la dirección simple.
 */
export function EnlaceJuegos({ className, children, ruta = "/" }: { className?: string; children: ReactNode; ruta?: string }) {
  const [yendo, setYendo] = useState(false);
  async function ir(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (yendo) return;
    setYendo(true);
    window.location.assign(await enlaceJuegos(ruta));
  }
  return (
    <a href={`${URL_JUEGOS}${ruta}`} onClick={ir} aria-busy={yendo || undefined} className={className}>
      {children}
    </a>
  );
}

/**
 * Va en el layout: guarda el estado de invitado que traen los juegos y, si hay sesión (ahora o al iniciarla),
 * pasa a la cuenta lo ganado como invitado una vez, con un aviso.
 */
export function RecibirJuegos() {
  const [aviso, setAviso] = useState<string | null>(null);
  useEffect(() => {
    recibirDeJuegos();
    const alCambiar = () => void recibirDeJuegos();
    window.addEventListener("hashchange", alCambiar);
    let activo = true;
    const intentar = () =>
      void reclamarInvitado().then((n) => {
        if (!activo || n <= 0) return;
        setAviso(`Se sumaron a tu cuenta ${n} diamanticos que ganaste en los juegos como invitado.`);
        void refrescarPerfil();
      });
    intentar();
    const { data } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === "SIGNED_IN") setTimeout(intentar, 0);
    });
    return () => {
      activo = false;
      window.removeEventListener("hashchange", alCambiar);
      data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 7000);
    return () => clearTimeout(t);
  }, [aviso]);
  if (!aviso) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-24 z-50 mx-auto w-fit max-w-[92vw] rounded-2xl bg-tinta px-4 py-3 font-display text-[0.95rem] font-semibold text-white shadow-plana lg:bottom-6"
    >
      {aviso}
    </div>
  );
}
