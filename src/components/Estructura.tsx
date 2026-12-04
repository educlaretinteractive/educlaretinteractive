"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "./Aguila";
import { AvatarVestido } from "./AvatarVestido";
import { Icono, type NombreIcono } from "./Icono";
import { esStaff } from "@/lib/acceso";
import { sincronizarPreferencias, useAjustesClaret } from "@/lib/configuracion";
import { sincronizarSeccionesPendientes } from "@/lib/leccion";
import { useAvatarId, useSincronizacionProgreso } from "@/lib/progreso";
import { diaColombia } from "@/lib/racha";
import { ahoraMs } from "@/lib/ranked";
import { refrescarResumen, useResumenEstudiante } from "@/lib/resumen";
import { CLAVE_RUTA_PREVIA } from "@/lib/soporte";
import { useInventario } from "@/lib/tienda";
import { unir } from "@/lib/tema";
import { refrescarPerfil, usePerfil } from "@/lib/usePerfil";

interface ItemNav {
  href: string;
  etiqueta: string;
  /** Etiqueta para la barra inferior del móvil, donde el espacio es menor. */
  corta?: string;
  icono: NombreIcono;
  /** Tinta del marcador activo. */
  tinta: string;
}

const ITEM_CONFIGURACION: ItemNav = {
  href: "/configuracion",
  etiqueta: "Configuración",
  corta: "Ajustes",
  icono: "ajustes",
  tinta: "var(--color-lima)",
};

const ITEM_SOPORTE: ItemNav = {
  href: "/soporte",
  etiqueta: "Soporte",
  icono: "pluma",
  tinta: "var(--color-uva)",
};

const NAV_ESTUDIANTE: ItemNav[] = [
  { href: "/dashboard", etiqueta: "Camino", icono: "ruta", tinta: "var(--color-sol)" },
  { href: "/practica", etiqueta: "Practicar", icono: "libro", tinta: "var(--color-menta)" },
  { href: "/tareas", etiqueta: "Tareas", icono: "calendario", tinta: "var(--color-coral)" },
  { href: "/ranked", etiqueta: "Ranking", icono: "ranking", tinta: "var(--color-uva)" },
  { href: "/tienda", etiqueta: "Tienda", icono: "tienda", tinta: "var(--color-rosa)" },
  { href: "/perfil", etiqueta: "Perfil", icono: "usuario", tinta: "var(--color-turquesa)" },
];

const NAV_DOCENTE: ItemNav[] = [
  { href: "/docente", etiqueta: "Panel", icono: "pizarra", tinta: "var(--color-sol)" },
  { href: "/tareas", etiqueta: "Tareas", icono: "calendario", tinta: "var(--color-coral)" },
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
  const itemsMovil = [...items, ITEM_CONFIGURACION];
  const estudianteId = perfil && !staff ? perfil.id : undefined;
  const [ajustes] = useAjustesClaret();
  const { inventario } = useInventario(estudianteId);
  const { marco, fondo } = estudianteId ? inventario.equipados : { marco: undefined, fondo: undefined };
  const perfilId = perfil?.id;

  useSincronizacionProgreso(estudianteId);

  // Soporte rellena «ruta donde ocurrió» con la última pantalla distinta de Soporte.
  useEffect(() => {
    if (!ruta.startsWith("/soporte")) window.sessionStorage.setItem(CLAVE_RUTA_PREVIA, ruta);
  }, [ruta]);

  // Preferencias de la cuenta: se traen una vez y se aplican a toda la app.
  useEffect(() => {
    if (perfilId) void sincronizarPreferencias(perfilId);
  }, [perfilId]);

  useEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.texto = ajustes.textoGrande ? "grande" : "normal";
    raiz.dataset.contraste = ajustes.altoContraste ? "alto" : "normal";
    raiz.dataset.movimiento = ajustes.movimiento;
  }, [ajustes.textoGrande, ajustes.altoContraste, ajustes.movimiento]);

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
    <MotionConfig reducedMotion={ajustes.movimiento === "reducido" ? "always" : "user"}>
    <LayoutGroup>
      <nav
        aria-label="Principal"
        className="fixed inset-y-0 left-0 z-40 hidden w-[6.5rem] flex-col items-center overflow-y-auto bg-tinta py-6 lg:flex"
      >
        <Link
          href={staff ? "/docente" : "/dashboard"}
          className="grid size-16 place-items-center rounded-[1.4rem] bg-sol shadow-[0_5px_0_var(--color-sol-hondo)]"
          aria-label="EduClaret, ir al inicio"
        >
          {marco || fondo ? (
            <AvatarVestido personaje={avatarId} marco={marco} fondo={fondo} tamano={42} animo="tranquila" />
          ) : (
            <Aguila personaje={avatarId} tamano={50} decorativa />
          )}
        </Link>

        <ul className="mt-8 flex flex-1 flex-col gap-2.5">
          {items.map((item) => (
            <li key={item.href}>
              <EnlaceLateral item={item} esActivo={activo(ruta, item.href)} resorte={resorte} />
            </li>
          ))}
        </ul>

        <div className="mb-3 mt-4 flex flex-col gap-2.5">
          <EnlaceLateral item={ITEM_SOPORTE} esActivo={activo(ruta, ITEM_SOPORTE.href)} resorte={resorte} />
          <EnlaceLateral item={ITEM_CONFIGURACION} esActivo={activo(ruta, ITEM_CONFIGURACION.href)} resorte={resorte} />
        </div>

        {perfil && (
          <p className="numeros px-2 text-center text-[0.72rem] font-bold leading-tight text-white/60">
            Nivel
            <span className="block font-display text-2xl text-white">{perfil.nivel}</span>
          </p>
        )}
      </nav>

      <div className="min-h-dvh pb-28 lg:pb-0 lg:pl-[6.5rem]">{children}</div>

      {estudianteId && ajustes.recordatorio && (
        <RecordatorioMeta usuarioId={estudianteId} hora={ajustes.horaRecordatorio} />
      )}

      <nav
        aria-label="Principal"
        className="fixed inset-x-3 bottom-3 z-40 rounded-[1.6rem] bg-tinta px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-alta lg:hidden"
      >
        <ul className="flex justify-around">
          {itemsMovil.map((item) => {
            const esActivo = activo(ruta, item.href);
            return (
              <li key={item.href} className="min-w-0 flex-1">
                <Link
                  href={item.href}
                  aria-current={esActivo ? "page" : undefined}
                  className="relative flex w-full flex-col items-center gap-0.5 rounded-2xl px-0 py-1.5 text-[0.66rem] font-bold"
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
                    <Icono nombre={item.icono} tamano={22} grosor={2.2} />
                  </span>
                  <span className={`relative max-w-full truncate ${esActivo ? "text-tinta" : "text-white/75"}`}>
                    {item.corta ?? item.etiqueta}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </LayoutGroup>
    </MotionConfig>
  );
}

type Resorte = { duration: number } | { type: "spring"; stiffness: number; damping: number };

function EnlaceLateral({ item, esActivo, resorte }: { item: ItemNav; esActivo: boolean; resorte: Resorte }) {
  const larga = item.etiqueta.length > 9;
  return (
    <Link
      href={item.href}
      aria-current={esActivo ? "page" : undefined}
      className={unir(
        "group relative flex w-[5.6rem] flex-col items-center gap-1 rounded-2xl px-0.5 pb-2 pt-2.5 font-bold",
        larga ? "text-[0.68rem] tracking-[-0.01em]" : "text-[0.78rem]"
      )}
    >
      {esActivo && (
        <motion.span
          layoutId="tinta-nav-lateral"
          transition={resorte}
          className="absolute inset-0 rounded-2xl"
          style={{ backgroundColor: item.tinta }}
        />
      )}
      <span className={unir("relative transition-colors", esActivo ? "text-tinta" : "text-white/70 group-hover:text-white")}>
        <Icono nombre={item.icono} tamano={26} grosor={2.2} />
      </span>
      <span className={unir("relative", esActivo ? "text-tinta" : "text-white/70 group-hover:text-white")}>
        {item.etiqueta}
      </span>
    </Link>
  );
}

const CLAVE_RECORDATORIO_VISTO = "educlaret_recordatorio_visto";
const RELOJ_COLOMBIA = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Bogota",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Aviso dentro de la app: llega la hora elegida y la meta del día aún no se cumple. */
function RecordatorioMeta({ usuarioId, hora }: { usuarioId: string; hora: string }) {
  const { resumen, cargando } = useResumenEstudiante(usuarioId);
  const reducir = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const falta = Math.max(0, resumen.metaDiariaXp - resumen.xpHoy);

  useEffect(() => {
    if (cargando || falta <= 0) return;
    const revisar = () => {
      const ahora = ahoraMs();
      const hoy = diaColombia(ahora);
      if (window.localStorage.getItem(CLAVE_RECORDATORIO_VISTO) === hoy) {
        setVisible(false);
        return;
      }
      const [h, m] = hora.split(":").map(Number);
      const [hh, mm] = RELOJ_COLOMBIA.format(ahora).split(":").map(Number);
      setVisible(hh * 60 + mm >= h * 60 + m);
    };
    const primero = window.setTimeout(revisar, 0);
    const intervalo = window.setInterval(revisar, 60_000);
    return () => {
      window.clearTimeout(primero);
      window.clearInterval(intervalo);
    };
  }, [cargando, falta, hora]);

  function ocultarHoy() {
    window.localStorage.setItem(CLAVE_RECORDATORIO_VISTO, diaColombia(ahoraMs()));
    setVisible(false);
  }

  return (
    <AnimatePresence>
      {visible && falta > 0 && (
        <motion.aside
          role="status"
          initial={reducir ? { opacity: 0 } : { opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md items-center gap-3 rounded-[1.4rem] bg-sol p-3 pr-4 shadow-alta lg:left-auto lg:right-6 lg:top-6"
        >
          <Aguila tamano={46} animo="atenta" decorativa />
          <div className="min-w-0 flex-1">
            <p className="font-display font-extrabold leading-tight">Te faltan {falta} XP para tu meta de hoy.</p>
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[0.92rem] font-bold">
              <Link href="/dashboard" onClick={ocultarHoy} className="underline underline-offset-4">
                Ir al camino
              </Link>
              <button type="button" onClick={ocultarHoy} className="text-tinta-suave underline underline-offset-4">
                Hoy no
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
