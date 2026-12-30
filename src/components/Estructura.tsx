"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "./Aguila";
import { AvatarVestido } from "./AvatarVestido";
import { IconoInterfaz } from "./IconoInterfaz";
import { Icono, type NombreIcono } from "./Icono";
import { EnlaceJuegos } from "./Juegos";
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
import { useSincronizacionPractica } from "@/lib/colaPractica";

interface ItemNav {
  href: string;
  etiqueta: string;
  /** Etiqueta para la barra inferior del móvil, donde el espacio es menor. */
  corta?: string;
  icono: NombreIcono;
  /** Color del marcador activo (nombre del token: sol, menta, coral…). */
  tinta: string;
}

const ITEM_CONFIGURACION: ItemNav = {
  href: "/configuracion",
  etiqueta: "Configuración",
  corta: "Ajustes",
  icono: "ajustes",
  tinta: "lima",
};

const ITEM_SOPORTE: ItemNav = {
  href: "/soporte",
  etiqueta: "Soporte",
  icono: "pluma",
  tinta: "uva",
};

const NAV_ESTUDIANTE: ItemNav[] = [
  { href: "/dashboard", etiqueta: "Camino", icono: "ruta", tinta: "sol" },
  { href: "/practica", etiqueta: "Practicar", icono: "libro", tinta: "menta" },
  { href: "/tareas", etiqueta: "Tareas", icono: "calendario", tinta: "coral" },
  { href: "/ranked", etiqueta: "Ranking", icono: "trofeo", tinta: "uva" },
  { href: "/tienda", etiqueta: "Tienda", icono: "tienda", tinta: "rosa" },
  { href: "/perfil", etiqueta: "Perfil", icono: "usuario", tinta: "turquesa" },
];

const NAV_DOCENTE: ItemNav[] = [
  { href: "/docente", etiqueta: "Panel", icono: "pizarra", tinta: "sol" },
  { href: "/tareas", etiqueta: "Tareas", icono: "calendario", tinta: "coral" },
  { href: "/perfil", etiqueta: "Perfil", icono: "usuario", tinta: "turquesa" },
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
  const itemsMovil = staff ? [...items, ITEM_CONFIGURACION] : items.slice(0,4);
  const extras = staff ? [ITEM_SOPORTE] : [...items.slice(4), ITEM_CONFIGURACION, ITEM_SOPORTE];
  const menu = useRef<HTMLDialogElement>(null);
  const enExtras = extras.some(item => activo(ruta, item.href));
  useEffect(() => {
    const ancho = window.matchMedia("(min-width: 64rem)");
    const cerrar = () => menu.current?.close();
    cerrar();
    ancho.addEventListener("change", cerrar);
    return () => ancho.removeEventListener("change", cerrar);
  }, [ruta]);
  const estudianteId = perfil && !staff ? perfil.id : undefined;
  const [ajustes] = useAjustesClaret();
  const { inventario } = useInventario(estudianteId);
  const { marco, fondo } = estudianteId ? inventario.equipados : { marco: undefined, fondo: undefined };
  const perfilId = perfil?.id;

  useSincronizacionProgreso(estudianteId);
  useSincronizacionPractica(estudianteId);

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
        className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col overflow-y-auto border-r border-linea bg-papel px-3 pb-4 pt-5 lg:flex"
      >
        <Link
          href={staff ? "/docente" : "/dashboard"}
          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5"
          aria-label="EduClaret, ir al inicio"
        >
          <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-sol-claro ring-1 ring-inset ring-sol/40">
            {marco || fondo ? (
              <AvatarVestido personaje={avatarId} marco={marco} fondo={fondo} tamano={30} animo="tranquila" />
            ) : (
              <Aguila personaje={avatarId} tamano={34} decorativa />
            )}
          </span>
          <span className="font-display text-[1.08rem] font-semibold tracking-[-0.025em]">EduClaret</span>
        </Link>

        <p className="rotulo mb-2 mt-8 px-3 text-tinta-tenue">{staff ? "Docente" : "Aprender"}</p>
        <ul className="flex flex-col gap-0.5">
          {items.map((item) => (
            <li key={item.href}>
              <EnlaceLateral item={item} esActivo={activo(ruta, item.href)} resorte={resorte} />
            </li>
          ))}
          {!staff && (
            <li>
              <EnlaceJuegos className="group relative flex h-10 items-center gap-3 rounded-lg px-2 text-[0.94rem] font-medium text-tinta-suave transition-colors hover:bg-tinta/[0.04] hover:text-tinta">
                <span className="grid size-7 place-items-center rounded-md text-lima-hondo">
                  <Icono nombre="play" tamano={19} grosor={2} />
                </span>
                Juegos
              </EnlaceJuegos>
            </li>
          )}
        </ul>

        <div className="mt-auto flex flex-col gap-0.5 pt-6">
          <EnlaceLateral item={ITEM_SOPORTE} esActivo={activo(ruta, ITEM_SOPORTE.href)} resorte={resorte} />
          <EnlaceLateral item={ITEM_CONFIGURACION} esActivo={activo(ruta, ITEM_CONFIGURACION.href)} resorte={resorte} />
          {perfil && (
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-linea px-3 pt-4">
              <p className="min-w-0 truncate text-[0.88rem] font-semibold">{perfil.nombre_completo.split(" ")[0] || "Tu cuenta"}</p>
              <p className="numeros shrink-0 rounded-md bg-tarjeta px-2 py-0.5 text-[0.78rem] font-semibold text-tinta-suave shadow-plana">
                Nv. {perfil.nivel}
              </p>
            </div>
          )}
        </div>
      </nav>

      <div className="min-h-dvh pb-20 lg:pb-0 lg:pl-60">{children}</div>

      {estudianteId && ajustes.recordatorio && (
        <RecordatorioMeta usuarioId={estudianteId} hora={ajustes.horaRecordatorio} />
      )}

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-linea bg-tarjeta/95 px-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md lg:hidden"
      >
        <ul className="flex justify-around">
          {itemsMovil.map((item) => {
            const esActivo = activo(ruta, item.href);
            return (
              <li key={item.href} className="min-w-0 flex-1">
                <Link
                  href={item.href}
                  aria-current={esActivo ? "page" : undefined}
                  className={unir(
                    "flex w-full flex-col items-center gap-0.5 px-0 py-1 text-[clamp(.68rem,3vw,.78rem)] font-semibold",
                    esActivo ? "text-cobalto-hondo" : "text-tinta-suave"
                  )}
                >
                  <span className={unir("grid h-8 w-11 max-w-full place-items-center rounded-xl",esActivo && "bg-cobalto-claro")}>
                    <IconoInterfaz nombre={item.icono} tamano={25} />
                  </span>
                  <span className="max-w-full truncate">{item.corta ?? item.etiqueta}</span>
                </Link>
              </li>
            );
          })}
          <li className="min-w-0 flex-1">
            <button type="button" aria-haspopup="dialog" aria-controls="mas-opciones" onClick={()=>menu.current?.showModal()}
              className={unir("flex w-full flex-col items-center gap-0.5 py-1 text-[clamp(.68rem,3vw,.78rem)] font-semibold", enExtras?"text-cobalto-hondo":"text-tinta-suave")}>
              <span aria-hidden className={unir("grid h-8 w-11 max-w-full place-items-center rounded-xl",enExtras&&"bg-cobalto-claro")}><IconoInterfaz nombre="opciones" tamano={25} /></span>
              Más
            </button>
          </li>
        </ul>
      </nav>
      <dialog id="mas-opciones" ref={menu} aria-labelledby="titulo-mas" onClick={e=>{if(e.target===e.currentTarget)menu.current?.close()}}
        className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-tarjeta text-tinta shadow-alta backdrop:bg-tinta/40">
        <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between px-2">
            <h2 id="titulo-mas" className="text-xl font-semibold">Más opciones</h2>
            <button type="button" aria-label="Cerrar menú" onClick={()=>menu.current?.close()} className="grid size-11 place-items-center rounded-xl bg-papel"><Icono nombre="x" /></button>
          </div>
          <nav aria-label="Otras secciones" className="mt-3 grid divide-y divide-linea">
            {extras.map(item=><Link key={item.href} href={item.href} onClick={()=>menu.current?.close()} aria-current={activo(ruta,item.href)?"page":undefined}
              className="flex min-h-14 items-center gap-3 px-2 font-semibold aria-[current=page]:text-cobalto-hondo">
              <IconoInterfaz nombre={item.icono} tamano={22} />{item.etiqueta}<Icono nombre="flecha-der" tamano={16} className="ml-auto"/>
            </Link>)}
            {!staff&&<EnlaceJuegos className="flex min-h-14 items-center gap-3 px-2 font-semibold"><Icono nombre="play"/>Juegos</EnlaceJuegos>}
          </nav>
        </div>
      </dialog>
    </LayoutGroup>
    </MotionConfig>
  );
}

type Resorte = { duration: number } | { type: "spring"; stiffness: number; damping: number };

function EnlaceLateral({ item, esActivo, resorte }: { item: ItemNav; esActivo: boolean; resorte: Resorte }) {
  return (
    <Link
      href={item.href}
      aria-current={esActivo ? "page" : undefined}
      className={unir(
        "group relative flex h-10 items-center gap-3 rounded-lg px-2 text-[0.94rem] transition-colors",
        esActivo ? "font-semibold text-tinta" : "font-medium text-tinta-suave hover:bg-tinta/[0.04] hover:text-tinta"
      )}
    >
      {esActivo && (
        <motion.span
          layoutId="tinta-nav-lateral"
          transition={resorte}
          className="absolute inset-0 rounded-lg bg-tarjeta shadow-plana"
        />
      )}
      <span
        className={unir(
          "relative grid size-7 place-items-center rounded-md transition-colors",
          esActivo ? "" : "text-tinta-tenue group-hover:text-tinta-suave"
        )}
        style={
          esActivo
            ? { backgroundColor: `var(--color-${item.tinta}-claro)`, color: `var(--color-${item.tinta}-hondo)` }
            : undefined
        }
      >
        <IconoInterfaz nombre={item.icono} tamano={20} />
      </span>
      <span className="relative">{item.etiqueta}</span>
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
          className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-tarjeta p-3 pr-4 shadow-alta lg:left-auto lg:right-6 lg:top-6"
        >
          <Aguila tamano={46} animo="atenta" decorativa />
          <div className="min-w-0 flex-1">
            <p className="font-display font-semibold leading-tight">Te faltan {falta} XP para tu meta de hoy.</p>
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[0.9rem] font-semibold">
              <Link href="/dashboard" onClick={ocultarHoy} className="text-cobalto underline underline-offset-4">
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

