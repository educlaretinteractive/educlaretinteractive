"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Icono, type NombreIcono } from "../Icono";
import { useReducirSeguro } from "./reducir";

const ITEMS: { href: string; texto: string; icono: NombreIcono }[] = [
  { href: "/lab/camino", texto: "Camino", icono: "ruta" },
  { href: "/lab/practica", texto: "Practicar", icono: "libro" },
  { href: "/lab/tareas", texto: "Tareas", icono: "calendario" },
  { href: "/lab/ranked", texto: "Ranking", icono: "ranking" },
  { href: "/lab/tienda", texto: "Tienda", icono: "tienda" },
  { href: "/lab/perfil", texto: "Perfil", icono: "usuario" },
];

export function LabShell({ children }: { children: React.ReactNode }) {
  const ruta = usePathname();
  const reducir = useReducirSeguro();
  const activo = (href: string) => ruta === href || ruta.startsWith(`${href}/`);
  const spring = reducir ? { duration: 0 } : { type: "spring" as const, stiffness: 500, damping: 40 };

  return (
    <div className="relative">
      <aside
        className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col px-3 py-5 lg:flex"
        style={{ borderRight: "1px solid var(--l-linea)", background: "rgba(255,255,255,.72)", backdropFilter: "blur(14px)" }}
      >
        <Link href="/lab/camino" className="l-foco flex items-center gap-2.5 rounded-lg px-2 py-1.5">
          <Aguila tamano={30} decorativa />
          <span className="l-display text-[1.45rem]">EduClaret</span>
        </Link>

        <nav aria-label="Principal" className="mt-8 flex flex-col gap-0.5">
          {ITEMS.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              aria-current={activo(it.href) ? "page" : undefined}
              className="l-foco relative flex items-center gap-3 rounded-lg px-3 py-2 text-[0.93rem] font-semibold"
              style={{ color: activo(it.href) ? "var(--l-tinta)" : "var(--l-suave)" }}
            >
              {activo(it.href) && (
                <motion.span
                  layoutId="nav-lab"
                  className="absolute inset-0 rounded-lg"
                  style={{ background: "rgba(14,16,53,.065)" }}
                  transition={spring}
                />
              )}
              <Icono nombre={it.icono} tamano={19} grosor={2} className="relative" />
              <span className="relative">{it.texto}</span>
              {activo(it.href) && (
                <span aria-hidden className="relative ml-auto size-1.5 rounded-full" style={{ background: "var(--l-sol)" }} />
              )}
            </Link>
          ))}
        </nav>

        <div className="mt-auto space-y-1">
          <Link
            href="/lab/soporte"
            aria-current={activo("/lab/soporte") ? "page" : undefined}
            className="l-foco flex items-center gap-3 rounded-lg px-3 py-2 text-[0.93rem] font-semibold"
            style={{ color: activo("/lab/soporte") ? "var(--l-tinta)" : "var(--l-suave)" }}
          >
            <Icono nombre="campana" tamano={19} grosor={2} />
            Soporte
          </Link>
          <div className="mx-2 my-2 h-px" style={{ background: "var(--l-linea)" }} />
          <p className="l-rotulo px-3">Prototipo de diseño</p>
          <Link
            href="/dashboard"
            className="l-foco flex items-center gap-3 rounded-lg px-3 py-2 text-[0.85rem] font-semibold"
            style={{ color: "var(--l-suave)" }}
          >
            <Icono nombre="salir" tamano={17} grosor={2} />
            Ir a la versión actual
          </Link>
        </div>
      </aside>

      <main className="lg:pl-60">
        <div className="mx-auto w-full max-w-[54rem] px-5 pb-32 pt-8 sm:px-8 lg:pb-24 lg:pt-14">{children}</div>
      </main>

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 px-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 lg:hidden"
        style={{ borderTop: "1px solid var(--l-linea)", background: "rgba(255,255,255,.86)", backdropFilter: "blur(14px)" }}
      >
        {ITEMS.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            aria-current={activo(it.href) ? "page" : undefined}
            className="l-foco relative flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[0.66rem] font-semibold"
            style={{ color: activo(it.href) ? "var(--l-tinta)" : "var(--l-tenue)" }}
          >
            {activo(it.href) && (
              <motion.span
                layoutId="nav-lab-movil"
                className="absolute inset-x-1.5 top-0 h-0.5 rounded-full"
                style={{ background: "var(--l-sol)" }}
                transition={spring}
              />
            )}
            <Icono nombre={it.icono} tamano={21} grosor={2} />
            {it.texto}
          </Link>
        ))}
      </nav>
    </div>
  );
}
