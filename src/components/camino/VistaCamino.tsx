"use client";

import { use, useCallback, useMemo, useState } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono, type NombreIcono } from "../Icono";
import { Bitacora } from "./Bitacora";
import { TramoEtapa } from "./TramoEtapa";
import { IconoUnidad } from "./IconosUnidad";
import { construirCamino, etapaEnFoco, META_COMUNICATIVA, type EtapaCamino, type NodoCamino } from "@/lib/camino";
import { useAjustesClaret } from "@/lib/configuracion";
import { obtenerSeccion } from "@/lib/contenidoExtendido";
import { sincronizarSeccionesPendientes } from "@/lib/leccion";
import { mensajeMotivacional } from "@/lib/motivacion";
import { useAvatarId, useEtapaDesbloqueada } from "@/lib/progreso";
import { rachaVigente } from "@/lib/racha";
import { ahoraMs } from "@/lib/ranked";
import { refrescarResumen, useResumenEstudiante } from "@/lib/resumen";
import { estiloEtapa, tintaEtapa } from "@/lib/tema";
import { useSeccionesCompletadas } from "@/lib/useCompletadas";
import { refrescarPerfil, usePerfil } from "@/lib/usePerfil";

const transicion = { duration: .34, ease: [0.22, 1, 0.36, 1] as const };

export function VistaCamino() {
  use(browser("La sesión y el progreso del estudiante viven en el navegador."));
  const { perfil, cargando } = usePerfil("estudiante");
  const { resumen, cargando: cargandoResumen } = useResumenEstudiante(perfil?.id);
  const [etapaDesbloqueada] = useEtapaDesbloqueada();
  const [avatarId] = useAvatarId();
  const [ajustes] = useAjustesClaret();
  const { completadas, pendientes, hayLocales } = useSeccionesCompletadas(perfil?.id, resumen.secciones);
  const reducir = useReducedMotion() || ajustes.movimiento === "reducido";
  const [seleccion, setSeleccion] = useState<number | null>(null);
  const [unidadElegida, setUnidadElegida] = useState<number | null>(null);
  const [mapa, setMapa] = useState(false);
  const [, setVersionCola] = useState(0);
  const camino = useMemo(() => construirCamino(completadas, etapaDesbloqueada, resumen.secciones), [completadas, etapaDesbloqueada, resumen.secciones]);
  const reintentar = useCallback(() => {
    if (!perfil) return;
    void sincronizarSeccionesPendientes(perfil.id).then(() => {
      void refrescarResumen();
      void refrescarPerfil();
      setVersionCola(v => v + 1);
    });
  }, [perfil]);
  const sinEvento = useCallback(() => {}, []);

  if (cargando || !perfil || (cargandoResumen && !hayLocales)) return <PantallaCarga />;

  const foco = etapaEnFoco(camino);
  const enCurso = resumen.leccionEnCurso;
  const seccionEnCurso = enCurso ? obtenerSeccion(enCurso.seccionId) : undefined;
  const siguiente = seccionEnCurso ?? foco.actual;
  const etapa = camino.find(e => e.numero === seleccion) ?? foco;
  const unidadActual = etapa.unidades.find(u => etapa.actual && etapa.actual.numero >= u.inicio && etapa.actual.numero <= u.fin)?.numero ?? 1;
  const unidad = etapa.unidades.find(u => u.numero === (unidadElegida ?? unidadActual)) ?? etapa.unidades[0];
  const nombre = perfil.nombre_completo.trim().split(/\s+/)[0] || "estudiante";
  const racha = rachaVigente(perfil, ahoraMs());
  const totalHechas = camino.reduce((s,e) => s + e.completadas, 0);
  const total = camino.reduce((s,e) => s + e.total, 0);
  const cambioEtapa = (n: number) => { setSeleccion(n); setUnidadElegida(null); };
  const porcentajeMeta = Math.min(100, Math.round(resumen.xpHoy / Math.max(1, resumen.metaDiariaXp) * 100));

  return (
    <div className="mx-auto max-w-[94rem] px-4 pb-10 pt-5 sm:px-7 lg:px-9 lg:pt-7">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-5">
        <div>
          <p className="text-sm font-semibold text-cobalto-hondo">Tu espacio de aprendizaje</p>
          <h1 className="mt-1 text-[clamp(2rem,4vw,3.25rem)] font-semibold tracking-[-.05em]">¡Hola, {nombre}!</h1>
          {ajustes.mensajes && <p className="mt-2 max-w-xl text-sm text-tinta-suave sm:text-base">{mensajeMotivacional(perfil.xp_total + new Date().getDate())}</p>}
        </div>
        <Link href="/perfil" className="flex items-center gap-2 rounded-full border border-linea bg-white px-4 py-2 text-sm font-semibold transition-colors hover:border-cobalto/30 hover:text-cobalto-hondo">
          <Icono nombre="rayo" className="text-cobalto" tamano={17} /> Nivel {perfil.nivel} <Icono nombre="flecha-der" tamano={15} />
        </Link>
      </header>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(17rem,21rem)]">
        <div className="min-w-0 space-y-6">
          <motion.section initial={reducir ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={transicion}
            className="relative isolate overflow-hidden rounded-[2rem] bg-[#242969] text-white shadow-[0_20px_48px_-28px_#343b9c]">
            <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_18%,#6872dd_0%,transparent_50%),linear-gradient(115deg,#202455,#383d9c)]" />
            <div aria-hidden className="absolute -right-12 -top-20 -z-10 size-72 rounded-full border border-white/15 sm:size-96" />
            <div aria-hidden className="absolute -right-20 -top-32 -z-10 size-96 rounded-full border border-white/10 sm:size-[32rem]" />
            <div className="relative flex min-h-[15rem] flex-col justify-between gap-5 p-6 sm:min-h-[17rem] sm:p-8">
              <div className="relative z-10 max-w-[72%] sm:max-w-[68%]">
                <p className="flex items-center gap-2 text-xs font-semibold text-[#d9ddff]"><span className="size-2 rounded-full bg-sol" />{enCurso ? "Lección en curso" : siguiente ? "Tu próxima lección" : "Camino completado"}</p>
                <h2 className="mt-3 text-[clamp(1.55rem,3.1vw,2.55rem)] font-semibold !leading-[1.08]">{siguiente?.titulo ?? "¡Lo conseguiste!"}</h2>
                <p className="mt-2 text-sm text-white/80 sm:text-base">{siguiente ? `Etapa ${siguiente.etapaNumero} · Sección ${siguiente.numero} · ${siguiente.tema}` : "Sigue practicando y repasando lo que aprendiste."}</p>
                {enCurso && <p className="mt-2 text-sm text-white/80">Pregunta {enCurso.indice + 1} de 16 · {enCurso.vidas} vidas</p>}
              </div>
              <div className="relative z-10 flex flex-wrap items-center gap-3">
                <Link href={siguiente ? `/seccion/${siguiente.id}` : "/practica"} className="edu-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-sol px-5 text-sm font-bold text-tinta shadow-lg sm:px-6 sm:text-base">
                  <Icono nombre="play" tamano={19} />{enCurso ? "Continuar lección" : siguiente ? "Comenzar lección" : "Ir a practicar"}<Icono nombre="flecha-der" tamano={18}/>
                </Link>
                <span className="text-sm font-medium text-white/80">{siguiente ? `+${siguiente.xp} XP` : ""}</span>
              </div>
              <motion.div aria-hidden initial={false} animate={reducir ? {} : {y:[0,-7,0],rotate:[-5,1,-5]}} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }} className="pointer-events-none absolute bottom-14 right-2 w-[32%] max-w-[12rem] sm:bottom-5 sm:right-6 sm:w-[26%]">
                <div className="absolute inset-0 rounded-full bg-white/10 blur-2xl" />
                <Aguila personaje={avatarId} tamano={180} animo="feliz" decorativa className="relative h-auto w-full drop-shadow-[0_12px_18px_#171b4b70]" />
              </motion.div>
            </div>
          </motion.section>

          <div className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="Tu progreso de hoy">
            <Dato icono="diana" color="text-cobalto" fondo="bg-cobalto-claro" titulo="Meta diaria" valor={`${resumen.xpHoy}/${resumen.metaDiariaXp}`} unidad="XP" progreso={porcentajeMeta} />
            <Dato icono="fuego" color="text-coral-hondo" fondo="bg-coral-claro" titulo="Racha" valor={racha} unidad={racha===1?"día":"días"} />
            <Dato icono="check" color="text-menta-hondo" fondo="bg-menta-claro" titulo="Secciones" valor={totalHechas} unidad={`de ${total}`} />
          </div>

          <section className="edu-panel rounded-[1.75rem] bg-white p-4 sm:p-6" aria-labelledby="titulo-ruta">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 id="titulo-ruta" className="text-2xl font-semibold">Tu ruta de inglés</h2><p className="mt-1 text-sm text-tinta-suave">Elige una etapa para ver sus unidades.</p></div>
              <button type="button" onClick={() => setMapa(v => !v)} aria-pressed={mapa} className="rounded-full border border-linea px-4 py-2 text-sm font-semibold text-tinta-suave transition-colors hover:bg-cobalto-claro hover:text-cobalto-hondo">
                <span className="inline-flex items-center gap-2"><Icono nombre={mapa?"libro":"ruta"} tamano={17}/>{mapa?"Vista de lista":"Ver mapa"}</span>
              </button>
            </div>

            <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-8" aria-label="Etapas">
              {camino.map(e => {
                const activa = e.numero === etapa.numero;
                const t = tintaEtapa(e.numero);
                return <button key={e.numero} type="button" aria-pressed={activa} onClick={() => cambioEtapa(e.numero)}
                  className={`relative flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 ${activa?"border-transparent text-white":"border-linea bg-papel text-tinta-suave hover:border-cobalto/25"}`}
                  style={activa ? { backgroundColor: "#343b9c" } : undefined}
                  aria-label={`Etapa ${e.numero}: ${e.titulo}, ${e.accesible?e.completadas+" de "+e.total+" secciones":"bloqueada"}`}>
                  <span className="flex items-center gap-1 text-base font-bold">{e.numero}{e.completadas>=e.total?<Icono nombre="check" tamano={13}/>:!e.accesible?<Icono nombre="candado" tamano={12}/>:null}</span>
                  <span className="h-1 w-8 overflow-hidden rounded-full bg-current/15"><span className="block h-full rounded-full transition-[width] duration-500" style={{width:`${e.porcentaje}%`,backgroundColor:activa?"#fff":t.base}} /></span>
                </button>;
              })}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={`${etapa.numero}-${mapa}`} initial={reducir?false:{opacity:0,y:6}} animate={{opacity:1,y:0}} exit={reducir?{opacity:1}:{opacity:0,y:-4}} transition={reducir?{duration:0}:transicion} className="mt-4">
                {mapa ? <TramoEtapa etapa={etapa} mejores={resumen.secciones} leccionEnCurso={enCurso} avatarId={avatarId} alVerse={sinEvento} /> : <>
                  <CabeceraEtapa etapa={etapa}/>
                  {!etapa.accesible ? <div className="mt-4 rounded-2xl bg-papel p-5"><p className="flex items-center gap-2 font-semibold"><Icono nombre="candado"/>Completa la etapa {etapa.numero-1} para desbloquearla</p><p className="mt-2 text-sm text-tinta-suave">Si ya conoces este contenido, puedes presentar el examen de salto.</p><EnlaceBoton href={`/examen-salto/${etapa.numero}`} tono="tinta" tamano="sm" icono="saltar" className="mt-4">Examen de salto</EnlaceBoton></div> :
                    <>
                      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5" aria-label="Unidades">
                        {etapa.unidades.map(u => <button type="button" key={u.numero} aria-pressed={u.numero===unidad?.numero} onClick={()=>setUnidadElegida(u.numero)} className={`min-w-0 rounded-xl border p-3 text-left transition-all ${u.numero===unidad?.numero?"border-cobalto/40 bg-cobalto-claro":"border-linea bg-white hover:bg-papel"}`}>
                          <span className="block text-xs font-semibold text-tinta-tenue">Unidad {u.numero}</span><span className="mt-1 block truncate text-sm font-semibold" title={u.tema}>{u.tema}</span><span className="mt-1 block text-xs text-tinta-suave">{u.hechas}/{u.fin-u.inicio+1} hechas</span>
                        </button>)}
                      </div>
                      {unidad && <motion.div key={unidad.numero} initial={reducir?false:{opacity:0,y:5}} animate={{opacity:1,y:0}} transition={reducir?{duration:0}:transicion} className="mt-5">
                        <h3 className="mb-3 text-lg font-semibold">{unidad.tema}</h3>
                        <ul className="space-y-2">
                          {etapa.nodos.filter(n=>n.seccion.numero>=unidad.inicio&&n.seccion.numero<=unidad.fin).map((n,i)=><FilaLeccion key={n.seccion.id} nodo={n} indice={i} reducir={!!reducir} enCurso={enCurso?.seccionId===n.seccion.id}/>)}
                        </ul>
                      </motion.div>}
                    </>
                  }
                </>}
              </motion.div>
            </AnimatePresence>
          </section>
        </div>
        <aside className="min-w-0 space-y-4" aria-label="Tu actividad">
          <div className="edu-panel rounded-3xl bg-white p-5">
            <h2 className="text-lg font-semibold">En un vistazo</h2>
            <p className="mt-1 text-sm text-tinta-suave">Todo lo que necesitas para seguir aprendiendo.</p>
            <div className="mt-4 space-y-2">
              <Acceso href="/practica" icono="libro" color="text-menta-hondo" fondo="bg-menta-claro" titulo="Practicar habilidades" texto="Refuerza lo que aprendiste"/>
              <Acceso href="/tareas" icono="calendario" color="text-coral-hondo" fondo="bg-coral-claro" titulo="Mis tareas" texto="Revisa tus actividades"/>
              <Acceso href="/perfil" icono="usuario" color="text-cobalto-hondo" fondo="bg-cobalto-claro" titulo="Mi progreso" texto="XP, logros y metas"/>
            </div>
          </div>
          <Bitacora compacto perfil={perfil} racha={racha} resumen={resumen} pendientes={pendientes.length} alReintentar={reintentar}/>
        </aside>
      </div>
    </div>
  );
}

function Dato({icono,color,fondo,titulo,valor,unidad,progreso}:{icono:NombreIcono;color:string;fondo:string;titulo:string;valor:string|number;unidad:string;progreso?:number}) {
  return <div className="edu-panel min-w-0 rounded-2xl bg-white p-3 sm:p-4">
    <span className={`grid size-8 place-items-center rounded-xl sm:size-9 ${color} ${fondo}`}><Icono nombre={icono} tamano={20}/></span>
    <p className="mt-2 text-[.7rem] font-semibold text-tinta-suave sm:text-xs">{titulo}</p>
    <p className="numeros mt-1 font-display text-xl font-bold leading-tight sm:text-2xl">{valor}</p>
    <p className="text-[.7rem] text-tinta-suave sm:text-xs">{unidad}</p>
    {progreso!==undefined&&<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cobalto-claro"><div className="h-full rounded-full bg-cobalto transition-[width] duration-700" style={{width:`${progreso}%`}}/></div>}
  </div>
}

function CabeceraEtapa({etapa}:{etapa:EtapaCamino}) {
  return <div className="relative overflow-hidden rounded-2xl p-4 sm:p-5" style={{...estiloEtapa(etapa.numero),backgroundColor:"var(--e-claro)"}}>
    <div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white font-display text-xl font-bold" style={{color:"var(--e-hondo)"}}>{etapa.numero}</span><div className="min-w-0"><p className="text-xs font-semibold text-tinta-suave">{etapa.config.etiquetaNivel} · Etapa {etapa.numero}</p><h3 className="mt-1 text-lg font-semibold">{etapa.titulo}</h3><p className="mt-1 text-sm text-tinta-suave" lang="en">{META_COMUNICATIVA[etapa.numero]}</p></div></div>
    <div className="mt-4 flex items-center gap-3"><div className="h-2 flex-1 overflow-hidden rounded-full bg-white/80"><div className="h-full rounded-full transition-[width] duration-700" style={{width:`${etapa.porcentaje}%`,background:"var(--e-hondo)"}}/></div><span className="numeros text-xs font-semibold">{etapa.completadas}/{etapa.total}</span></div>
  </div>
}

function FilaLeccion({nodo,indice,reducir,enCurso}:{nodo:NodoCamino;indice:number;reducir:boolean;enCurso:boolean}) {
  const {seccion,estado}=nodo;
  const bloqueada=estado==="bloqueada";
  const actual=estado==="actual";
  const hecha=estado==="completada";
  const contenido=<><span className={`grid size-10 shrink-0 place-items-center rounded-xl ${actual?"bg-cobalto text-white":hecha?"bg-menta-claro text-menta-hondo":"bg-papel text-tinta-tenue"}`}>{bloqueada?<Icono nombre="candado" tamano={18}/>:hecha?<Icono nombre="check" tamano={20}/>:<IconoUnidad etapa={seccion.etapaNumero} seccion={seccion.numero} tamano={21} grosor={2}/>}</span>
    <span className="min-w-0 flex-1"><span className="block text-xs font-medium text-tinta-suave">Sección {seccion.numero}{actual?" · Siguiente":hecha?" · Completada":bloqueada?" · Bloqueada":""}</span><span className="block text-sm font-semibold sm:text-base">{seccion.titulo}</span></span>
    <span className="flex shrink-0 items-center gap-2">{hecha?<span className="numeros inline-flex items-center gap-1 text-xs font-semibold text-sol-hondo"><Icono nombre="estrella" tamano={15} relleno/>{nodo.estrellas}/3</span>:null}{!bloqueada&&<Icono nombre={enCurso||actual?"play":"flecha-der"} tamano={18} className="text-cobalto-hondo"/>}</span></>;
  const clase=`flex min-h-[4.25rem] w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left ${actual?"border-cobalto/40 bg-cobalto-claro/50":bloqueada?"border-transparent bg-papel/65 text-tinta-suave":"border-linea bg-white hover:border-cobalto/30 hover:bg-papel/50"}`;
  return <motion.li initial={reducir?false:{opacity:0,y:5}} animate={{opacity:1,y:0}} transition={reducir?{duration:0}:{duration:.22,delay:Math.min(indice*.025,.16)}}>{bloqueada?<div className={clase} aria-label={`${seccion.titulo}: termina la sección anterior para desbloquear`}>{contenido}</div>:<Link className={clase+" transition-colors"} href={`/seccion/${seccion.id}`}>{contenido}</Link>}</motion.li>;
}

function Acceso({href,icono,color,fondo,titulo,texto}:{href:string;icono:NombreIcono;color:string;fondo:string;titulo:string;texto:string}) {
 return <Link href={href} className="group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-papel"><span className={`grid size-10 shrink-0 place-items-center rounded-xl ${color} ${fondo}`}><Icono nombre={icono} tamano={21}/></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{titulo}</span><span className="block text-xs text-tinta-suave">{texto}</span></span><Icono nombre="flecha-der" tamano={17} className="shrink-0 text-tinta-tenue transition-transform group-hover:translate-x-1"/></Link>;
}
