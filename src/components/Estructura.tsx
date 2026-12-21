"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "./Aguila";
import { Icono, type NombreIcono } from "./Icono";
import { EnlaceJuegos } from "./Juegos";
import { esStaff } from "@/lib/acceso";
import { sincronizarPreferencias, useAjustesClaret } from "@/lib/configuracion";
import { sincronizarSeccionesPendientes } from "@/lib/leccion";
import { useSincronizacionProgreso } from "@/lib/progreso";
import { diaColombia } from "@/lib/racha";
import { ahoraMs } from "@/lib/ranked";
import { refrescarResumen, useResumenEstudiante } from "@/lib/resumen";
import { CLAVE_RUTA_PREVIA } from "@/lib/soporte";
import { unir } from "@/lib/tema";
import { refrescarPerfil, usePerfil } from "@/lib/usePerfil";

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
  etiqueta: "Ayuda",
  icono: "pluma",
  tinta: "uva",
};

const NAV_ESTUDIANTE: ItemNav[] = [
  { href: "/dashboard", etiqueta: "Mi camino", corta: "Camino", icono: "ruta", tinta: "sol" },
  { href: "/practica", etiqueta: "Practicar", icono: "libro", tinta: "menta" },
  { href: "/tareas", etiqueta: "Tareas", icono: "calendario", tinta: "coral" },
  { href: "/ranked", etiqueta: "Clasificación", icono: "ranking", tinta: "uva" },
  { href: "/tienda", etiqueta: "Tienda", icono: "tienda", tinta: "rosa" },
  { href: "/perfil", etiqueta: "Mi perfil", corta: "Perfil", icono: "usuario", tinta: "turquesa" },
];

const NAV_DOCENTE: ItemNav[] = [
  { href: "/docente", etiqueta: "Panel", icono: "pizarra", tinta: "sol" },
  { href: "/tareas", etiqueta: "Tareas", icono: "calendario", tinta: "coral" },
  { href: "/perfil", etiqueta: "Mi perfil", corta: "Perfil", icono: "usuario", tinta: "turquesa" },
];

function activo(ruta: string, href: string) {
  return ruta === href || ruta.startsWith(`${href}/`);
}

/** Columna lateral en escritorio y barra inferior en móvil. */
export function Estructura({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  const { perfil } = usePerfil();
  const reducir = useReducedMotion();
  const staff = esStaff(perfil);
  const items = staff ? NAV_DOCENTE : NAV_ESTUDIANTE;
  const itemsMovil = staff ? items : items.slice(0, 3);
  const [menuMovil, setMenuMovil] = useState(false);
  const menuBoton = useRef<HTMLButtonElement>(null);
  const menuPanel = useRef<HTMLDivElement>(null);
  const pagina = items.find(item => activo(ruta, item.href)) ?? [ITEM_CONFIGURACION, ITEM_SOPORTE].find(item=>activo(ruta,item.href));
  const otros = [...items.filter(item=>!itemsMovil.includes(item)), ITEM_CONFIGURACION, ITEM_SOPORTE];
  const masActivo = otros.some(item => activo(ruta,item.href));
  const [masPreferencia, setMasPreferencia] = useState<{ruta:string;abierto:boolean}|null>(null);
  const mostrarMas = masPreferencia?.ruta===ruta ? masPreferencia.abierto : ((!staff&&items.slice(3,5).some(item=>activo(ruta,item.href)))||activo(ruta,ITEM_CONFIGURACION.href));
  const estudianteId = perfil && !staff ? perfil.id : undefined;
  const [ajustes] = useAjustesClaret();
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

  useEffect(() => {
    if (!menuMovil) return;
    const cerrar = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setMenuMovil(false); menuBoton.current?.focus(); }
    };
    document.addEventListener("keydown", cerrar);
    menuPanel.current?.querySelector<HTMLElement>("a,button")?.focus();
    return () => document.removeEventListener("keydown", cerrar);
  }, [menuMovil]);

  const resorte = reducir || ajustes.movimiento === "reducido" ? { duration: 0 } : { type: "spring" as const, stiffness: 420, damping: 32 };

  return (
    <MotionConfig reducedMotion={ajustes.movimiento === "reducido" ? "always" : "user"}>
    <LayoutGroup>
      <div className="edu-app min-h-dvh bg-[#f5f6fa]">
        <a href="#edu-contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:p-3">Saltar a contenido</a>
        <nav aria-label="Principal" className="edu-sidebar fixed inset-y-0 left-0 z-40 hidden w-64 flex-col overflow-y-auto border-r border-[#e6e8f0] bg-white px-4 pb-5 pt-6 lg:flex">
          <Link href={staff ? "/docente" : "/dashboard"} className="flex items-center gap-3 rounded-2xl px-2 py-2" aria-label="EduClaret, ir al inicio">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sol-claro ring-1 ring-inset ring-sol/30"><Aguila tamano={35} decorativa /></span>
            <span className="font-display text-xl font-bold tracking-[-.045em]">EduClaret</span>
          </Link>

          <ul className="mt-10 space-y-2">{items.slice(0, staff ? 2 : 3).map(item=><li key={item.href}><EnlaceLateral item={item} esActivo={activo(ruta,item.href)} resorte={resorte}/></li>)}</ul>
          <ul className="mt-3 space-y-2"><li><EnlaceLateral item={items[items.length-1]} esActivo={activo(ruta,items[items.length-1].href)} resorte={resorte}/></li><li><EnlaceLateral item={ITEM_SOPORTE} esActivo={activo(ruta,ITEM_SOPORTE.href)} resorte={resorte}/></li></ul>
          <div className="mt-4 border-t border-linea pt-3">
            <button type="button" aria-expanded={mostrarMas} onClick={()=>setMasPreferencia({ruta,abierto:!mostrarMas})} className="flex min-h-12 w-full items-center justify-between rounded-xl px-3 text-left text-base font-semibold text-tinta-suave hover:bg-papel">Más opciones <span aria-hidden>{mostrarMas?"−":"+"}</span></button>
            {mostrarMas&&<ul className="mt-1 space-y-1">
              {!staff&&items.slice(3,5).map(item=><li key={item.href}><EnlaceLateral item={item} esActivo={activo(ruta,item.href)} resorte={resorte}/></li>)}
              {!staff&&<li><EnlaceJuegos className="edu-nav flex min-h-12 items-center rounded-xl px-3 text-base font-medium text-tinta-suave hover:bg-papel">Juegos</EnlaceJuegos></li>}
              <li><EnlaceLateral item={ITEM_CONFIGURACION} esActivo={activo(ruta,ITEM_CONFIGURACION.href)} resorte={resorte}/></li>
            </ul>}
          </div>
        </nav>

        <div className="min-h-dvh min-w-0 pb-24 lg:pb-0 lg:pl-64">
          <header className="edu-topbar sticky top-0 z-30 flex min-h-[3.7rem] items-center justify-between gap-3 border-b border-[#e6e8f0] bg-white/95 px-4 py-2 backdrop-blur-xl sm:px-7 lg:px-9">
            <Link href={staff?"/docente":"/dashboard"} className="flex min-h-11 items-center gap-2 rounded-xl text-base font-bold text-tinta lg:hidden" aria-label="EduClaret, inicio"><Aguila tamano={29} decorativa/>EduClaret</Link>
            {!activo(ruta,staff?"/docente":"/dashboard")&&<Link href={staff?"/docente":"/dashboard"} className="hidden min-h-11 items-center gap-2 rounded-xl text-sm font-semibold text-cobalto-hondo lg:flex"><Icono nombre="flecha-izq" tamano={18}/>{staff?"Volver al panel":"Volver al camino"}</Link>}
            {activo(ruta,staff?"/docente":"/dashboard")&&<span className="hidden text-base font-semibold text-tinta lg:block">{pagina?.etiqueta??"Inicio"}</span>}
            <Link href="/perfil" className="ml-auto flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-cobalto-hondo hover:bg-cobalto-claro">Mi perfil</Link>
          </header>
          <div id="edu-contenido" tabIndex={-1} className="edu-page-in min-w-0" key={ruta}>{children}</div>
        </div>

        {estudianteId && ajustes.recordatorio && <RecordatorioMeta usuarioId={estudianteId} hora={ajustes.horaRecordatorio}/>}
        <AnimatePresence>
          {menuMovil&&<motion.div className="fixed inset-0 z-[45] lg:hidden" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:.18}}>
            <button type="button" aria-label="Cerrar opciones" tabIndex={-1} onClick={()=>{setMenuMovil(false);menuBoton.current?.focus();}} className="absolute inset-0 bg-tinta/35 backdrop-blur-[2px]"/>
            <motion.div ref={menuPanel} id="edu-menu-movil" role="dialog" aria-modal="true" aria-label="Más opciones" initial={reducir?false:{y:28}} animate={{y:0}} exit={{y:28}} transition={resorte} className="absolute inset-x-3 bottom-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.75rem))] max-h-[70dvh] overflow-y-auto rounded-[1.75rem] bg-white p-4 shadow-alta" onKeyDown={e=>{
              if(e.key!=="Tab")return; const elementos=menuPanel.current?.querySelectorAll<HTMLElement>("a,button");if(!elementos?.length)return;const primero=elementos[0],ultimo=elementos[elementos.length-1];if(e.shiftKey&&document.activeElement===primero){e.preventDefault();ultimo.focus();}else if(!e.shiftKey&&document.activeElement===ultimo){e.preventDefault();primero.focus();}
            }}>
              <div className="mb-2 flex items-center justify-between px-2"><h2 className="text-lg font-semibold">Más opciones</h2><button type="button" onClick={()=>{setMenuMovil(false);menuBoton.current?.focus();}} aria-label="Cerrar menú" className="grid size-10 place-items-center rounded-full bg-papel"><Icono nombre="x"/></button></div>
              {otros.map(item=><div key={item.href} onClick={()=>setMenuMovil(false)}><EnlaceLateral item={item} esActivo={activo(ruta,item.href)} resorte={resorte}/></div>)}
              {!staff&&<EnlaceJuegos className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium text-tinta-suave">Juegos</EnlaceJuegos>}
            </motion.div>
          </motion.div>}
        </AnimatePresence>
        <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e6e8f0] bg-white/95 px-1 pb-[max(.55rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl lg:hidden">
          <ul className="flex items-stretch justify-around">
            {itemsMovil.map(item=>{
              const esActivo=activo(ruta,item.href);
              return <li key={item.href} className="min-w-0 flex-1">
                <Link href={item.href} onClick={()=>setMenuMovil(false)} aria-current={esActivo?"page":undefined} className={unir("flex min-h-[3.5rem] w-full flex-col items-center justify-center gap-1 rounded-xl px-0.5 text-xs font-semibold",esActivo?"text-cobalto-hondo":"text-tinta-suave")}>
                  <span className="relative grid h-8 w-12 place-items-center">{esActivo&&<motion.span layoutId="tinta-nav-inferior" transition={resorte} className="absolute inset-0 rounded-full bg-cobalto-claro"/>}<span className="relative"><Icono nombre={item.icono} tamano={22}/></span></span>
                  <span className="max-w-full truncate">{item.corta??item.etiqueta}</span>
                </Link>
              </li>;
            })}
            <li className="min-w-0 flex-1"><button ref={menuBoton} type="button" aria-expanded={menuMovil} aria-controls={menuMovil?"edu-menu-movil":undefined} onClick={()=>setMenuMovil(v=>!v)} className={`flex min-h-[3.5rem] w-full flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold ${masActivo?"text-cobalto-hondo":"text-tinta-suave"}`}><span className={`grid h-8 w-12 place-items-center rounded-full ${masActivo?"bg-cobalto-claro":""}`}><Icono nombre="mas" tamano={23}/></span>Más</button></li>
          </ul>
        </nav>
      </div>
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
        "edu-nav group relative flex min-h-13 items-center gap-3 rounded-xl px-3 text-base transition-colors",
        esActivo ? "font-semibold text-cobalto-hondo" : "font-medium text-tinta-suave hover:bg-tinta/[0.04] hover:text-tinta"
      )}
    >
      {esActivo && (
        <motion.span
          layoutId="tinta-nav-lateral"
          transition={resorte}
          className="absolute inset-0 rounded-xl bg-cobalto-claro"
        />
      )}
      <span className="relative flex-1">{item.etiqueta}</span>{esActivo&&<span aria-hidden className="relative size-1.5 rounded-full bg-cobalto"/>}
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


