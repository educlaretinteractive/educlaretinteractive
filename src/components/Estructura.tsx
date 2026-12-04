"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "./Aguila";
import { Icono, type NombreIcono } from "./Icono";
import { esStaff } from "@/lib/acceso";
import { sincronizarSeccionesPendientes } from "@/lib/leccion";
import { useAvatarId, useSincronizacionProgreso } from "@/lib/progreso";
import { refrescarResumen } from "@/lib/resumen";
import { refrescarPerfil, usePerfil } from "@/lib/usePerfil";

interface ItemNav {
  href: string;
  etiqueta: string;
  icono: NombreIcono;
  /** Tinta del marcador activo. */
  tinta: string;
}

const NAV_ESTUDIANTE: ItemNav[] = [
  { href: "/dashboard", etiqueta: "Camino", icono: "ruta", tinta: "var(--color-sol)" },
  { href: "/practica", etiqueta: "Practicar", icono: "libro", tinta: "var(--color-menta)" },
  { href: "/ranked", etiqueta: "Ranking", icono: "ranking", tinta: "var(--color-uva)" },
  { href: "/tienda", etiqueta: "Tienda", icono: "tienda", tinta: "var(--color-rosa)" },
  { href: "/perfil", etiqueta: "Perfil", icono: "usuario", tinta: "var(--color-turquesa)" },
];

const NAV_DOCENTE: ItemNav[] = [
  { href: "/docente", etiqueta: "Panel", icono: "pizarra", tinta: "var(--color-sol)" },
  { href: "/perfil", etiqueta: "Perfil", icono: "usuario", tinta: "var(--color-turquesa)" },
];

function activo(ruta: string, href: string) {
  return ruta === href || ruta.startsWith(`${href}/`);
}

/** Columna lateral en escritorio y barra inferior en móvil. */
export function Estructura({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  const { perfil } = usePerfil();
  const [avatarId] = useAvatarId();
  const reducir = useReducedMotion();
  const staff = esStaff(perfil);
  const items = staff ? NAV_DOCENTE : NAV_ESTUDIANTE;
  const estudianteId = perfil && !staff ? perfil.id : undefined;

  useSincronizacionProgreso(estudianteId);

  // Secciones terminadas sin conexión: se reintentan al entrar y al recuperar red.
  useEffect(() => {
    if (!estudianteId) return;
    const sincronizar = () => {
      void sincronizarSeccionesPendientes(estudianteId).then((confirmadas) => {
        if (confirmadas > 0) {
          void refrescarResumen();
          void refrescarPerfil();
        }
      });
    };
    sincronizar();
    window.addEventListener("online", sincronizar);
    return () => window.removeEventListener("online", sincronizar);
  }, [estudianteId]);

  const resorte = reducir ? { duration: 0 } : { type: "spring" as const, stiffness: 420, damping: 32 };

  return (
    <LayoutGroup>
      <nav
        aria-label="Principal"
        className="fixed inset-y-0 left-0 z-40 hidden w-[6.5rem] flex-col items-center bg-tinta py-6 lg:flex"
      >
        <Link
          href={staff ? "/docente" : "/dashboard"}
          className="grid size-16 place-items-center rounded-[1.4rem] bg-sol shadow-[0_5px_0_var(--color-sol-hondo)]"
          aria-label="EduClaret, ir al inicio"
        >
          <Aguila personaje={avatarId} tamano={50} decorativa />
        </Link>

        <ul className="mt-10 flex flex-1 flex-col gap-3">
          {items.map((item) => {
            const esActivo = activo(ruta, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={esActivo ? "page" : undefined}
                  className="group relative flex w-[4.75rem] flex-col items-center gap-1 rounded-2xl px-1 pb-2 pt-2.5 text-[0.78rem] font-bold"
                >
                  {esActivo && (
                    <motion.span
                      layoutId="tinta-nav-lateral"
                      transition={resorte}
                      className="absolute inset-0 rounded-2xl"
                      style={{ backgroundColor: item.tinta }}
                    />
                  )}
                  <span
                    className={`relative transition-colors ${
                      esActivo ? "text-tinta" : "text-white/70 group-hover:text-white"
                    }`}
                  >
                    <Icono nombre={item.icono} tamano={26} grosor={2.2} />
                  </span>
                  <span className={`relative ${esActivo ? "text-tinta" : "text-white/70 group-hover:text-white"}`}>
                    {item.etiqueta}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        {perfil && (
          <p className="numeros px-2 text-center text-[0.72rem] font-bold leading-tight text-white/60">
            Nivel
            <span className="block font-display text-2xl text-white">{perfil.nivel}</span>
          </p>
        )}
      </nav>

      <div className="min-h-dvh pb-28 lg:pb-0 lg:pl-[6.5rem]">{children}</div>

      <nav
        aria-label="Principal"
        className="fixed inset-x-3 bottom-3 z-40 rounded-[1.6rem] bg-tinta px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-alta lg:hidden"
      >
        <ul className="flex justify-around">
          {items.map((item) => {
            const esActivo = activo(ruta, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={esActivo ? "page" : undefined}
                  className="relative flex min-w-14 flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 text-[0.7rem] font-bold"
                >
                  {esActivo && (
                    <motion.span
                      layoutId="tinta-nav-inferior"
                      transition={resorte}
                      className="absolute inset-0 rounded-2xl"
                      style={{ backgroundColor: item.tinta }}
                    />
                  )}
                  <span className={`relative ${esActivo ? "text-tinta" : "text-white/75"}`}>
                    <Icono nombre={item.icono} tamano={23} grosor={2.2} />
                  </span>
                  <span className={`relative ${esActivo ? "text-tinta" : "text-white/75"}`}>
                    {item.etiqueta}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </LayoutGroup>
  );
}
