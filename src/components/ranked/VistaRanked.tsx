"use client";

import { leerAlmacenRaw } from "@/lib/almacen";
import { reproducirRecompensa } from "@/lib/sonido";
import { use, useEffect, useRef, useState, type FormEvent } from "react";
import { browser } from "react-dom";
import { motion } from "framer-motion";
import { CaeYFlota, Escalon, Gira, ItemAnimado, Pliega } from "./Animados";
import { Aguila } from "../Aguila";
import { Boton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { DueloBot, SEGUNDOS_POR_PREGUNTA, type Desenlace, type MarcadorDuelo } from "./DueloBot";
import { DueloEnLinea } from "./DueloEnLinea";
import { crearBotRanked, decidirRespuestaBot, type BotRanked } from "@/lib/botRanked";
import {
  PREMIOS_LIGA,
  aplicarResultado,
  buscarDuelo,
  cerrarIntentosPreviosRanked,
  parametrosDueloBot,
  type DatosDueloBot,
  crearSala,
  obtenerPanel,
  reclamarTemporada,
  registrarDueloBot,
  unirseSala,
  type PanelRanked,
  type VistaDuelo,
} from "@/lib/duelosRanked";
import { nuevaSemilla } from "@/lib/leccion";
import { SEMILLA_RANKED_V2, obtenerPreguntasRanked, type PreguntaRanked } from "@/lib/preguntasRanked";
import { refrescarProgresoRemoto, useAvatarId, useEstadoRankedSincronizado } from "@/lib/progreso";
import { RANGOS, RP_VICTORIA, estiloRango, progresoRango, rpDerrota } from "@/lib/rangos";
import {
  MAX_PARTIDAS_BOT_POR_VENTANA,
  STORAGE_KEY_RANKED,
  VENTANA_BOT_MS,
  ahoraMs,
  calcularRangoRanked,
  normalizarVentanaBot,
  parsearEstadoRanked,
  useReglasRanked,
  useRelojInicial,
  type EstadoRankedPerfil,
} from "@/lib/ranked";
import { obtenerRankingRP, type AlcanceRankingRP, type FilaRankingRP } from "@/lib/resumen";
import { refrescarInventario } from "@/lib/tienda";
import { unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";
import { rpcAlCerrar,tokenRanked } from "@/lib/salidaRanked";

const PREGUNTAS_POR_DUELO = 8;
const NOMBRES_LIGA = RANGOS.map((r) => r.nombre) as string[];

interface DueloContraBot {
  intento: string;
  preguntas: PreguntaRanked[];
  bot: BotRanked;
  semilla: number;
  rpGanar: number;
  rpPerder: number;
}

/** Ganar a un bot más fuerte da más RP; perder contra uno más débil cuesta más. */
function rpContraBot(rp: number, rangoJugador: string, rangoBot: string) {
  const diferencia = NOMBRES_LIGA.indexOf(rangoBot) - NOMBRES_LIGA.indexOf(rangoJugador);
  const ganar = Math.max(4, Math.min(28, RP_VICTORIA + diferencia * 4));
  const factor = Math.min(1.6, Math.max(0.4, 1 - diferencia * 0.25));
  const perder = Math.min(rp, Math.round(rpDerrota(rp) * factor));
  return { ganar, perder };
}

/** Lee el estado más reciente del dispositivo (para callbacks asíncronos). */
function estadoRankedActual(respaldo: EstadoRankedPerfil): EstadoRankedPerfil {
  try {
    const raw = leerAlmacenRaw(STORAGE_KEY_RANKED);
    return raw ? parsearEstadoRanked(raw) : respaldo;
  } catch {
    return respaldo;
  }
}

export function VistaRanked() {
  use(browser("El ranking y los duelos usan la sesión del navegador."));
  const { perfil, setPerfil, cargando } = usePerfil("estudiante");
  const [estado, cambiarEstado] = useEstadoRankedSincronizado();
  const [reglas, guardarReglas] = useReglasRanked();
  const [avatarId] = useAvatarId();
  const reloj = useRelojInicial();
  const [duelo, setDuelo] = useState<DueloContraBot | null>(null);
  const [online, setOnline] = useState<VistaDuelo | null>(null);
  const [panel, setPanel] = useState<PanelRanked | null | undefined>(undefined);
  const [vista, setVista] = useState<"jugar"|"tabla"|"historial">("jugar");
  const [versionPanel, setVersionPanel] = useState(0);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const perfilId = perfil?.id;
  const [listo,setListo]=useState(false);
  const [errorInicio,setErrorInicio]=useState(false);
  const [reintentoInicio,setReintentoInicio]=useState(0);
  const token=useRef<string|null>(null);
  const botPendiente=useRef<DatosDueloBot|null>(null);
  const claveBot=perfilId ? `educlaret:ranked:bot-pendiente:${perfilId}` : null;

  useEffect(()=>{
    if(!perfilId||!claveBot)return;
    let activo=true;
    setListo(false);setErrorInicio(false);
    void (async()=>{
      token.current=await tokenRanked();
      await cerrarIntentosPreviosRanked();
      let previo:DatosDueloBot|null=null;
      try {previo=JSON.parse(localStorage.getItem(claveBot)??"null");}catch{}
      if(previo?.intento){
        const motivo=await registrarDueloBot(previo);
        if(motivo && !motivo.startsWith("Ya jugaste"))throw new Error(motivo);
        try{localStorage.removeItem(claveBot);}catch{}
        await refrescarProgresoRemoto();
      }
      if(activo){setListo(true);setVersionPanel(v=>v+1);}
    })().catch(()=>{if(activo)setErrorInicio(true);});
    return()=>{activo=false;};
  },[perfilId,claveBot,reintentoInicio]);

  // Panel (historial, ligas, temporada) y resultados en línea que aún no se aplicaron.
  useEffect(() => {
    if (!perfilId||!listo) return;
    let activo = true;
    void obtenerPanel().then(async (p) => {
      if (!activo) return;
      setPanel(p);
      const pendientes = (p?.historial ?? []).filter((d) => d.modalidad === "online" && d.estado === "terminado" && !d.aplicado);
      let delta = 0;
      let aplicados = 0;
      for (const d of pendientes) {
        const cambio = await aplicarResultado(d.id);
        if (cambio === null) continue;
        delta += cambio;
        aplicados += 1;
      }
      if (aplicados === 0) return;
      // El servidor ya sumó el RP y el récord: se vuelve a leer lo guardado.
      await refrescarProgresoRemoto();
      if (!activo) return;
      setAviso({
        tipo: "ok",
        texto: `Terminaron duelos en línea mientras no estabas: ${delta >= 0 ? "+" : "−"}${Math.abs(delta)} RP.`,
      });
    });
    return () => {
      activo = false;
    };
  }, [perfilId, versionPanel,listo]);

  if (cargando || !perfil || !listo) {
    if(errorInicio)return <div className="mx-auto max-w-xl p-6"><p role="alert">No pudimos comprobar tus partidas anteriores. Revisa tu conexión.</p><Boton className="mt-3" onClick={()=>setReintentoInicio(n=>n+1)}>Reintentar</Boton></div>;
    return <PantallaCarga texto="Abriendo el ranking" />;
  }

  const { rango, siguiente, faltan, avance } = progresoRango(estado.rp);
  const restantes = Math.max(0, MAX_PARTIDAS_BOT_POR_VENTANA - normalizarVentanaBot(reglas, reloj).botPartidasEnVentana);
  const recargarPanel = () => setVersionPanel((v) => v + 1);

  function empezarBot(rangoBot: string) {
    if(botPendiente.current){setAviso({tipo:"error",texto:"Hay un resultado por confirmar. Reintentando el guardado…"});void guardarDueloBot(botPendiente.current);return;}
    const ahora = ahoraMs();
    const r = normalizarVentanaBot(reglas, ahora);
    if (r.botPartidasEnVentana >= MAX_PARTIDAS_BOT_POR_VENTANA) {
      const minutos = Math.max(1, Math.ceil((r.botVentanaInicioMs + VENTANA_BOT_MS - ahora) / 60000));
      setAviso({
        tipo: "error",
        texto: `Ya jugaste ${MAX_PARTIDAS_BOT_POR_VENTANA} duelos contra el bot. Vuelve en ${minutos} min o reta a un estudiante.`,
      });
      return;
    }
    setAviso(null);
    guardarReglas({ ...r, botPartidasEnVentana: r.botPartidasEnVentana + 1 });
    const semilla = SEMILLA_RANKED_V2 + nuevaSemilla();
    const { ganar, perder } = rpContraBot(estado.rp, rango, rangoBot);
    const nuevo:DueloContraBot={
      intento:crypto.randomUUID(),
      preguntas:obtenerPreguntasRanked(rangoBot,PREGUNTAS_POR_DUELO,semilla),
      bot:crearBotRanked(rangoBot,RANGOS.find((x)=>x.nombre===rangoBot)?.desde??0),
      semilla,rpGanar:ganar,rpPerder:perder,
    };
    const decisiones=nuevo.preguntas.map((p,i)=>decidirRespuestaBot(nuevo.bot,p,semilla+i));
    const aciertosBot=decisiones.filter(d=>d.correcta&&d.tiempoMs<=14000).length;
    const puntosBot=decisiones.reduce((n,d)=>n+(d.correcta&&d.tiempoMs<=14000?10+Math.max(0,Math.ceil((14000-d.tiempoMs)/1000)):0),0);
    guardarParcial(nuevo,{puntos:0,aciertos:0,puntosBot,aciertosBot,total:nuevo.preguntas.length});
    setDuelo(nuevo);
    window.scrollTo({ top: 0 });
  }

  function guardarParcial(d:DueloContraBot,m:MarcadorDuelo){
    const cambio=m.puntos>m.puntosBot?d.rpGanar:m.puntos<m.puntosBot?-d.rpPerder:0;
    const datos:DatosDueloBot={intento:d.intento,bot:d.bot.rango,...m,rpCambio:cambio};
    botPendiente.current=datos;
    try{if(claveBot)localStorage.setItem(claveBot,JSON.stringify(datos));}catch{}
    return datos;
  }

  function terminarBot(_d:Desenlace,m:MarcadorDuelo) {
    if (!duelo) return;
    void guardarDueloBot(guardarParcial(duelo,m));
  }

  async function guardarDueloBot(datos:DatosDueloBot):Promise<boolean> {
    try{
      const motivo=await registrarDueloBot(datos);
      if(motivo){setAviso({tipo:"error",texto:motivo});return false;}
      if(botPendiente.current?.intento===datos.intento)botPendiente.current=null;
      try{if(claveBot && JSON.parse(localStorage.getItem(claveBot)??"null")?.intento===datos.intento)localStorage.removeItem(claveBot);}catch{}
      await refrescarProgresoRemoto();
      recargarPanel();
      return true;
    }catch{return false;}
  }

  async function entrarEnLinea(accion: () => Promise<VistaDuelo>) {
    setAviso(null);
    try {
      setOnline(await accion());
      window.scrollTo({ top: 0 });
    } catch (e) {
      setAviso({ tipo: "error", texto: e instanceof Error ? e.message : "No se pudo conectar con el duelo." });
    }
  }

  function aplicarEnLinea(cambio: number, ganador: VistaDuelo["ganador"]) {
    const actual = estadoRankedActual(estado);
    cambiarEstado({
      ...actual,
      rp: Math.max(0, actual.rp + cambio),
      victorias: actual.victorias + (ganador === "yo" ? 1 : 0),
      derrotas: actual.derrotas + (ganador === "rival" ? 1 : 0),
    });
    void refrescarProgresoRemoto();
  }

  async function reclamar() {
    try {
      const premio = await reclamarTemporada();
      if (premio.diamanticos > 0 || premio.items.length > 0) reproducirRecompensa();
      if (premio.diamanticos > 0 || premio.congelantes > 0) {
        setPerfil((p) =>
          p
            ? {
                ...p,
                diamanticos: p.diamanticos + premio.diamanticos,
                congelantes_racha: p.congelantes_racha + premio.congelantes,
              }
            : p
        );
      }
      void refrescarInventario();
      setAviso({
        tipo: "ok",
        texto:
          premio.diamanticos > 0
            ? `Recibiste ${premio.diamanticos} Diamanticos${premio.congelantes > 0 ? `, ${premio.congelantes} ${premio.congelantes === 1 ? "congelante" : "congelantes"} de racha` : ""}${premio.items.length > 0 ? " y premios nuevos para tu colección en la tienda" : ""}.`
            : "No había recompensas pendientes.",
      });
      recargarPanel();
    } catch (e) {
      setAviso({ tipo: "error", texto: e instanceof Error ? e.message : "No se pudo reclamar." });
    }
  }

  if (duelo) {
    return (
      <div style={estiloRango(duelo.bot.rango)} className="min-h-dvh bg-gradient-to-b from-(--e-claro) to-papel px-3 pb-24 pt-3 sm:px-6 sm:pt-6 lg:px-10">
        <DueloBot
          preguntas={duelo.preguntas}
          bot={duelo.bot}
          semilla={duelo.semilla}
          avatarId={avatarId}
          rpGanar={duelo.rpGanar}
          rpPerder={duelo.rpPerder}
          alTerminar={terminarBot}
          alSalir={() => setDuelo(null)}
          alGuardarParcial={m=>{guardarParcial(duelo,m);}}
          alRendirse={async m=>{
            const ok=await guardarDueloBot(guardarParcial(duelo,m));
            if(ok)setDuelo(null);
            return ok;
          }}
          alCerrar={()=>{if(botPendiente.current)rpcAlCerrar("registrar_duelo_bot_ranked_v2",parametrosDueloBot(botPendiente.current),token.current);}}
        />
      </div>
    );
  }

  if (online) {
    return (
      <div style={estiloRango(online.rango)} className="min-h-dvh bg-gradient-to-b from-(--e-claro) to-papel px-3 pb-24 pt-3 sm:px-6 sm:pt-6 lg:px-10">
        <DueloEnLinea
          inicial={online}
          avatarId={avatarId}
          nombre={perfil.nombre_completo.split(" ")[0] || "Tú"}
          alAplicar={aplicarEnLinea}
          alSalir={() => {
            setOnline(null);
            recargarPanel();
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[88rem] px-3 pb-28 pt-4 sm:px-6 lg:pt-8">
      <header className="mb-5">
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Ranking</h1>
        <div role="group" aria-label="Secciones de Ranking" className="mt-4 flex rounded-xl bg-tinta/[0.05] p-1 sm:w-fit">
          {([["jugar","Duelos"],["tabla","Clasificación"],["historial","Historial"]] as const).map(([id,titulo])=>(
            <button key={id} type="button" aria-pressed={vista===id} onClick={()=>setVista(id)}
              className={unir("min-h-11 flex-auto rounded-lg px-1.5 text-xs font-semibold sm:px-6 sm:text-sm",vista===id?"bg-tarjeta text-tinta shadow-plana":"text-tinta-suave hover:text-tinta")}>
              {titulo}
            </button>
          ))}
        </div>
      </header>
      {aviso && (
        <p
          role={aviso.tipo === "ok" ? "status" : "alert"}
          className={unir(
            "mb-6 max-w-2xl rounded-2xl px-5 py-3 font-bold",
            aviso.tipo === "ok" ? "bg-menta-claro" : "bg-sol-claro"
          )}
        >
          {aviso.texto}
        </p>
      )}

      {vista==="jugar"&&<div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] xl:gap-6">
        <div className="min-w-0">
          <HeroRango
            rango={rango}
            rp={estado.rp}
            prestigio={estado.prestigio}
            victorias={estado.victorias}
            derrotas={estado.derrotas}
            siguiente={siguiente}
            faltan={faltan}
            avance={avance}
            avatarId={avatarId}
          />
        </div>

        <Arena
          rango={rango}
          rp={estado.rp}
          restantes={restantes}
          panel={panel}
          alBuscar={() => entrarEnLinea(buscarDuelo)}
          alCrearSala={() => entrarEnLinea(crearSala)}
          alUnirse={(codigo) => entrarEnLinea(() => unirseSala(codigo))}
          alAbrir={(v) => setOnline(v)}
          alRetarBot={empezarBot}
        />
      </div>}
      {vista==="tabla"&&<div className="mx-auto max-w-3xl">
        <TablaRanking sinSalon={!perfil.salon_id} sinGrado={perfil.grado == null} />
      </div>}
      {vista==="historial"&&<div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
        <Historial panel={panel} alAbrir={(v) => setOnline(v)} />
        <TarjetaTemporada panel={panel} rpActual={estado.rp} rango={rango} reloj={reloj} alReclamar={() => void reclamar()} />
      </div>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Rango actual
// ─────────────────────────────────────────────────────────────

function HeroRango({
  rango,
  rp,
  prestigio,
  victorias,
  derrotas,
  siguiente,
  faltan,
  avance,
  avatarId,
}: {
  rango: string;
  rp: number;
  prestigio: number;
  victorias: number;
  derrotas: number;
  siguiente: string | null;
  faltan: number;
  avance: number;
  avatarId: string;
}) {
  const [ampliado,setAmpliado]=useState(false);
  const indice=Math.max(0,RANGOS.findIndex(r=>r.nombre===rango));
  const iconos=["estrella","trofeo","corona","rayo","diamante"] as const;
  const victoriasPct=victorias+derrotas>0?Math.round(100*victorias/(victorias+derrotas)):null;
  return (
    <Pliega aria-labelledby="titulo-rango" style={estiloRango(rango)} className="relative overflow-hidden rounded-2xl bg-tarjeta px-4 py-1.5 text-tinta shadow-plana sm:rounded-[1.8rem] sm:p-6">
      <div aria-hidden className="pointer-events-none absolute -right-9 -top-16 size-64 rounded-full bg-(--e)/5 blur-xl"/>
      <button type="button" className="relative flex min-h-11 w-full flex-wrap items-center justify-between gap-2 text-left sm:hidden"
        aria-expanded={ampliado} aria-controls="datos-liga" onClick={()=>setAmpliado(v=>!v)}>
        <span className="inline-flex items-center gap-2 font-semibold"><Icono nombre={iconos[indice]} tamano={21}/>{rango} · {rp} RP</span>
        <span className="text-sm font-semibold text-cobalto-hondo">{ampliado?"Ocultar":"Mi liga"} {ampliado?"▴":"▾"}</span>
      </button>
      <div id="datos-liga" className={ampliado?"block":"hidden sm:block"}>
      <div className="relative flex items-center gap-4">
        <div className="relative grid size-[4.4rem] shrink-0 place-items-center sm:size-28" aria-hidden>
          <div className="absolute inset-0 bg-(--e-hondo) [clip-path:polygon(50%_0,93%_20%,93%_68%,50%_100%,7%_68%,7%_20%)]"/>
          <div className="absolute inset-[5px] bg-gradient-to-br from-(--e) via-(--e) to-(--e-hondo) [clip-path:polygon(50%_0,93%_20%,93%_68%,50%_100%,7%_68%,7%_20%)]"/>
          <div className="relative grid size-11 place-items-center rounded-full bg-(--e-texto)/12 text-(--e-texto) sm:size-14"><Icono nombre={iconos[indice]} tamano={32} relleno={indice===0}/></div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-tinta-suave">Liga actual{prestigio>1?` · Prestigio ${prestigio}`:""}</p>
          <h2 id="titulo-rango" className="font-display text-2xl font-semibold leading-tight sm:text-4xl">{rango}</h2>
          <p className="numeros font-display text-xl font-semibold text-tinta">{rp} <span className="text-sm text-tinta-suave">RP</span></p>
        </div>
        <Aguila personaje={avatarId} tamano={76} animo="feliz" decorativa className="hidden shrink-0 sm:block"/>
      </div>
      <div className="relative mt-3">
        <div className="mb-1.5 flex justify-between gap-2 text-xs font-medium text-tinta-suave"><span>{siguiente?`Próxima liga: ${siguiente}`:"Liga máxima"}</span><span className="numeros">{siguiente?`Faltan ${faltan} RP`:"¡Completada!"}</span></div>
        <div role="progressbar" aria-label="Progreso hacia la siguiente liga" aria-valuenow={Math.round(avance*100)} className="h-2.5 overflow-hidden rounded-full bg-papel-hondo"><motion.div initial={false} animate={{width:`${avance*100}%`}} className="h-full rounded-full bg-(--e)"/></div>
      </div>
      <dl className="relative mt-3 grid grid-cols-3 gap-2 border-t border-linea pt-2">
        {[["Victorias",victorias],["Derrotas",derrotas],["% victorias",victoriasPct===null?"—":`${victoriasPct}%`]].map(([label,value])=><div key={label} title={label==="% victorias"?"Victorias entre partidas ganadas y perdidas":undefined} className="min-w-0 px-1 py-1"><dt className="text-xs font-semibold text-tinta-suave">{label}</dt><dd className="numeros mt-0.5 font-display text-lg font-semibold">{value}</dd></div>)}
      </dl>
      </div>
    </Pliega>
  );
}

// ─────────────────────────────────────────────────────────────
// Arena: duelos en línea y contra Claret Bot
// ─────────────────────────────────────────────────────────────

interface PropsArena {
  rango: string;
  rp: number;
  restantes: number;
  panel: PanelRanked | null | undefined;
  alBuscar: () => Promise<void>;
  alCrearSala: () => Promise<void>;
  alUnirse: (codigo: string) => Promise<void>;
  alAbrir: (v: VistaDuelo) => void;
  alRetarBot: (rangoBot: string) => void;
}

function Arena({ rango, rp, restantes, panel, alBuscar, alCrearSala, alUnirse, alAbrir, alRetarBot }: PropsArena) {
  const [modo, setModo] = useState<"online" | "bot">("online");
  const [codigo, setCodigo] = useState("");
  const [privada,setPrivada]=useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [botElegido, setBotElegido] = useState(rango);
  const abiertos = (panel?.historial ?? []).filter((d) => d.modalidad === "online" && (d.estado === "buscando" || d.estado === "jugando"));

  /** Bloquea los botones mientras dura la llamada; si falla, vuelven a quedar activos. */
  function conectar(accion: () => Promise<void>) {
    setOcupado(true);
    void accion().finally(() => setOcupado(false));
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (codigo.trim().length !== 6) return;
    conectar(() => alUnirse(codigo));
  }

  const pestana = (id: "online" | "bot", icono: "grupo" | "rayo", texto: string, detalle: string) => {
    const activo = modo === id;
    return (
      <button
        type="button"
        role="tab"
        id={`arena-${id}`}
        aria-selected={activo}
        aria-controls={`panel-arena-${id}`}
        onClick={() => setModo(id)}
        className={unir(
          "relative flex min-h-12 min-w-0 items-center gap-2 rounded-xl p-2 text-center transition-colors sm:p-3 sm:text-left",
          activo ? "bg-white text-tinta shadow-plana" : "bg-white/[0.06] text-white ring-1 ring-inset ring-white/15 hover:bg-white/10"
        )}
      >
        <span className={unir("hidden size-9 shrink-0 place-items-center rounded-xl sm:grid", activo ? "bg-sol" : "bg-white/10")}>
          <Icono nombre={icono} tamano={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-sm font-semibold leading-tight sm:text-[1.02rem]">{texto}</span>
          <span className={unir("hidden sm:block text-[0.8rem] leading-snug", activo ? "text-tinta-suave" : "text-white/65")}>{detalle}</span>
        </span>
        <span
          aria-hidden
          className={unir(
            "hidden size-5 shrink-0 place-items-center rounded-full ring-2 ring-inset sm:grid",
            activo ? "bg-tinta text-white ring-tinta" : "ring-white/35"
          )}
        >
          {activo && <Icono nombre="check" tamano={12} />}
        </span>
      </button>
    );
  };

  const elegido = crearBotRanked(botElegido, 0);
  const premio = rpContraBot(rp, rango, botElegido);

  return (
    <Pliega aria-labelledby="titulo-arena" retraso={0.1} className="relative overflow-hidden rounded-[1.8rem] bg-noche-hondo p-4 text-white shadow-suave sm:p-6 lg:self-start">
      <h2 id="titulo-arena" className="relative z-[2] scroll-mt-6 font-display text-2xl font-semibold leading-none">
        Elige tu duelo
      </h2>
      <p className="relative z-[2] mt-2 text-sm text-white/75">{PREGUNTAS_POR_DUELO} preguntas · {SEGUNDOS_POR_PREGUNTA} s por pregunta</p>
      <div role="tablist" aria-label="Tipo de duelo" className="relative z-[2] mt-3 grid grid-cols-2 gap-2">
        {pestana("online", "grupo", "Jugador real", "En vivo o diferido")}
        {pestana("bot", "rayo", "Claret Bot", "Rival simulado")}
      </div>

      {modo === "online" ? (
        <div id="panel-arena-online" role="tabpanel" aria-labelledby="arena-online" className="@container relative z-[2] mt-4">
          <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <button
              type="button"
              onClick={() => conectar(alBuscar)}
              disabled={ocupado}
              className="tactil relative flex min-h-20 items-center gap-3 overflow-hidden rounded-2xl bg-sol p-4 text-left text-tinta [--alto:4px] [--hondo:var(--color-sol-hondo)] disabled:opacity-70"
            >
              <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl bg-tinta/10 sm:size-16"><Icono nombre="grupo" tamano={28}/></span>
              <span>
                <span className="block font-display text-[1.45rem] font-semibold leading-tight tracking-[-0.03em]">
                  {ocupado ? "Conectando…" : "Buscar rival"}
                </span>
                <span className="block text-xs font-medium opacity-75">De {rango} o una liga vecina</span>
              </span>
            </button>
            <div className="rounded-2xl bg-white/[0.06] p-3 ring-1 ring-inset ring-white/10">
              <button type="button" className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-sm font-semibold sm:hidden" aria-expanded={privada} aria-controls="sala-privada" onClick={()=>setPrivada(v=>!v)}>Reta a un compañero <span aria-hidden>{privada?"▴":"▾"}</span></button>
              <div id="sala-privada" className={unir("flex-col gap-2 sm:flex",privada?"flex":"hidden")}>
              <p className="hidden font-display font-semibold sm:block">Reta a un compañero</p>
              <Boton
                tono="papel"
                tamano="sm"
                icono="grupo"
                disabled={ocupado}
                onClick={() => conectar(alCrearSala)}
              >
                Crear sala con código
              </Boton>
              <form onSubmit={enviar} className="flex gap-2">
                <label htmlFor="codigo-sala" className="sr-only">
                  Código de la sala
                </label>
                <input
                  id="codigo-sala"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
                  placeholder="CÓDIGO"
                  autoComplete="off"
                  inputMode="text"
                  className="numeros min-w-0 flex-1 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 font-mono text-base font-medium tracking-[0.2em] text-white placeholder:tracking-normal placeholder:text-white/40 focus:border-sol focus:outline-none"
                />
                <Boton tono="sol" tamano="sm" type="submit" disabled={codigo.length !== 6 || ocupado}>
                  Unirme
                </Boton>
              </form>
              </div>
            </div>
          </div>

          {abiertos.length > 0 && (
            <div className="mt-6">
              <p className="rotulo text-white/60">Tus duelos abiertos</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {abiertos.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => alAbrir(d)}
                      className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3.5 py-1.5 text-[0.9rem] font-medium ring-1 ring-inset ring-white/10 hover:bg-white/[0.12]"
                    >
                      <span className={unir("size-2.5 rounded-full", d.rival ? "bg-menta" : "bg-sol")} aria-hidden />
                      {d.rival
                        ? `Contra ${d.rival.nombre}, ${d.puntos} a ${d.rival.puntos}`
                        : d.privado
                          ? `Sala ${d.codigo ?? ""}`
                          : d.respondidas >= d.total
                            ? "Reto enviado, esperando rival"
                            : "Buscando rival"}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div id="panel-arena-bot" role="tabpanel" aria-labelledby="arena-bot" className="relative z-[2] mt-4">
          <p className="text-white/70">Elige a qué Claret Bot retas. Cuanto más fuerte, más RP ganas.</p>
          <div role="radiogroup" aria-label="Rival" className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {NOMBRES_LIGA.map((liga) => {
              const bot = crearBotRanked(liga, 0);
              const activo = botElegido === liga;
              return (
                <button
                  key={liga}
                  type="button"
                  role="radio"
                  aria-checked={activo}
                  onClick={() => setBotElegido(liga)}
                  style={estiloRango(liga)}
                  className={unir(
                    "flex flex-col items-center rounded-2xl px-2 pb-3 pt-2 text-center transition-transform",
                    activo ? "bg-(--e) text-(--e-texto) ring-2 ring-sol ring-offset-2 ring-offset-noche" : "bg-white/[0.04] ring-1 ring-inset ring-white/10 hover:bg-white/[0.08]"
                  )}
                >
                  <Aguila personaje={bot.avatarId} tamano={52} animo={activo ? "feliz" : "atenta"} decorativa />
                  <span className="mt-1 font-display text-[0.98rem] font-semibold leading-tight">{bot.nombre.replace("Claret Bot ", "")}</span>
                  <span className={unir("text-[0.78rem] font-medium", activo ? "opacity-80" : "text-white/55")}>{liga}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div>
              <p className="font-display text-lg font-semibold">{elegido.nombre}</p>
              <p className="text-[0.95rem] text-white/70">
                {elegido.estilo}. Acierta cerca del {Math.round(elegido.precision * 100)}%.
              </p>
              <p className="numeros mt-2 text-[0.92rem] font-semibold">
                <span className="text-menta">Ganas +{premio.ganar} RP</span>
                <span className="text-white/50"> / </span>
                <span className="text-coral">pierdes −{premio.perder} RP</span>
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <Boton tono="sol" tamano="lg" icono="play" onClick={() => alRetarBot(botElegido)} disabled={restantes === 0}>
                Retar
              </Boton>
              <p className="numeros text-[0.85rem] font-medium text-white/60">
                {restantes} de {MAX_PARTIDAS_BOT_POR_VENTANA} disponibles ahora
              </p>
            </div>
          </div>
        </div>
      )}
    </Pliega>
  );
}

// ─────────────────────────────────────────────────────────────
// Temporada
// ─────────────────────────────────────────────────────────────

function nombreTemporada(id: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(id);
  if (!m) return "Temporada actual";
  const fecha = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 15));
  const mes = fecha.toLocaleDateString("es-CO", { month: "long", timeZone: "UTC" });
  return `Temporada de ${mes}`;
}

function TarjetaTemporada({
  panel,
  rpActual,
  rango,
  reloj,
  alReclamar,
}: {
  panel: PanelRanked | null | undefined;
  rpActual: number;
  rango: string;
  reloj: number;
  alReclamar: () => void;
}) {
  const t = panel?.temporada;
  const ligaMax = calcularRangoRanked(Math.max(t?.rpMax ?? 0, rpActual));
  const termina = t?.termina ? new Date(`${t.termina}T00:00:00-05:00`).getTime() : 0;
  const dias = termina && reloj ? Math.max(0, Math.ceil((termina - reloj) / 86400000)) : null;

  return (
    <Pliega aria-labelledby="titulo-temporada" retraso={0.05} className="rounded-[1.6rem] bg-tarjeta p-4 shadow-plana sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="titulo-temporada" className="scroll-mt-6 font-display text-xl font-semibold leading-tight">
          {t ? `Ligas · ${nombreTemporada(t.id)}` : "Ligas"}
        </h2>
        {dias !== null && (
          <p className="numeros text-[0.88rem] font-medium text-tinta-tenue">{dias === 1 ? "Termina mañana" : `Quedan ${dias} días`}</p>
        )}
      </div>
      <p className="mt-1 text-[0.95rem] text-tinta-suave">
        Ganas RP en la Arena y subes de liga. Al cerrar el mes recibes los diamantes de la liga más alta que alcanzaste.
        {t ? ` Por ahora: ${ligaMax}.` : ""}
      </p>
      {t?.porReclamar && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-sol-claro p-4 ring-1 ring-inset ring-sol/50">
          <Icono nombre="trofeo" tamano={22} className="text-sol-hondo" />
          <p className="flex-1 font-semibold">Tienes recompensas de una temporada anterior.</p>
          <Boton tono="tinta" tamano="sm" onClick={alReclamar}>
            Reclamar
          </Boton>
        </div>
      )}
      <ol className="mt-5 space-y-2">
        {[...RANGOS].reverse().map((r, i) => {
          const premio = PREMIOS_LIGA[r.nombre];
          const alcanzada = NOMBRES_LIGA.indexOf(r.nombre) <= NOMBRES_LIGA.indexOf(ligaMax);
          const actual = r.nombre === rango;
          const n = panel?.ligas?.[r.nombre] ?? 0;
          return (
            <ItemAnimado
              key={r.nombre}
              tipo="voltea"
              indice={i}
              style={estiloRango(r.nombre)}
              className={unir(
                "rounded-2xl px-4 py-3",
                actual ? "bg-(--e) text-(--e-texto) ring-2 ring-tinta/80" : alcanzada ? "bg-(--e-claro)" : "bg-papel"
              )}
            >
              <div className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-(--e) text-(--e-texto) ring-1 ring-tinta/15">
                  {alcanzada ? <Icono nombre="check" tamano={16} /> : <Icono nombre="trofeo" tamano={15} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display font-semibold leading-tight">
                    {r.nombre}
                    {actual && <span className="ml-2 rounded-full bg-tinta px-2 py-0.5 align-middle text-[0.7rem] font-semibold text-white">Tu liga</span>}
                  </span>
                  <span className="numeros block text-[0.8rem] opacity-75">
                    Desde {r.desde} RP · {n} {n === 1 ? "estudiante" : "estudiantes"}
                  </span>
                </span>
                <span className="numeros inline-flex shrink-0 items-center gap-1 font-bold" title="Premio de temporada">
                  <Icono nombre="diamante" tamano={16} />
                  {premio.diamanticos}
                </span>
              </div>
              {(premio.congelantes || premio.extra) && (
                <p className="mt-1.5 pl-11 text-[0.82rem] leading-snug opacity-80">
                  Además: {[premio.congelantes ? `${premio.congelantes} ${premio.congelantes === 1 ? "congelante" : "congelantes"} de racha` : null, premio.extra].filter(Boolean).join(" · ")}
                </p>
              )}
            </ItemAnimado>
          );
        })}
      </ol>
    </Pliega>
  );
}

// ─────────────────────────────────────────────────────────────
// Ligas y historial
// ─────────────────────────────────────────────────────────────

const FECHA_CORTA = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "America/Bogota" });

function Historial({ panel, alAbrir }: { panel: PanelRanked | null | undefined; alAbrir: (v: VistaDuelo) => void }) {
  const duelos = (panel?.historial ?? []).slice(0, 8);
  return (
    <Pliega aria-labelledby="titulo-historial" retraso={0.05} className="rounded-[1.6rem] bg-tarjeta p-4 shadow-plana sm:p-6">
      <h2 id="titulo-historial" className="scroll-mt-6 font-display text-xl font-semibold leading-tight">
        Tus últimos duelos
      </h2>
      {panel === undefined ? (
        <p className="mt-3 text-tinta-suave" role="status">
          Cargando…
        </p>
      ) : panel === null ? (
        <p className="mt-3 font-bold text-error-hondo" role="alert">
          No pudimos cargar tu historial.
        </p>
      ) : duelos.length === 0 ? (
        <p className="mt-3 text-tinta-suave">Aún no juegas duelos. Tu primer duelo aparece aquí.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {duelos.map((d, i) => {
            const abierto = d.estado === "buscando" || d.estado === "jugando";
            const rival = d.modalidad === "bot" ? crearBotRanked(d.rival?.rango ?? "Bronce", 0).nombre : d.rival?.nombre ?? "Sin rival aún";
            const etiqueta = abierto ? "…" : d.ganador === "yo" ? "V" : d.ganador === "rival" ? "D" : "E";
            const contenido = (
              <>
                <Gira
                  indice={i}
                  className={unir(
                    "grid size-9 shrink-0 place-items-center rounded-xl font-display font-semibold",
                    abierto ? "bg-sol-claro" : d.ganador === "yo" ? "bg-menta" : d.ganador === "rival" ? "bg-coral" : "bg-papel-hondo"
                  )}
                  etiqueta={abierto ? "En curso" : d.ganador === "yo" ? "Victoria" : d.ganador === "rival" ? "Derrota" : "Empate"}
                >
                  {etiqueta}
                </Gira>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{rival}</span>
                  <span className="numeros block text-[0.85rem] text-tinta-suave">
                    {d.modalidad === "bot" ? "Bot" : "En línea"}, {d.creadoEn ? FECHA_CORTA.format(new Date(d.creadoEn)) : ""}
                    {abierto ? ", toca para seguir" : ""}
                  </span>
                </span>
                <span className="numeros text-right font-display font-semibold">
                  {d.puntos}–{d.rival?.puntos ?? 0}
                  {!abierto && d.rpCambio !== null && (
                    <span className={unir("block text-[0.8rem]", d.rpCambio > 0 ? "text-menta-hondo" : d.rpCambio < 0 ? "text-coral-hondo" : "text-tinta-tenue")}>
                      {d.rpCambio > 0 ? `+${d.rpCambio}` : d.rpCambio < 0 ? `−${Math.abs(d.rpCambio)}` : "±0"} RP
                    </span>
                  )}
                </span>
              </>
            );
            return (
              <ItemAnimado key={d.id} indice={i}>
                {abierto ? (
                  <button type="button" onClick={() => alAbrir(d)} className="flex w-full items-center gap-3 rounded-xl bg-sol-claro/60 p-2.5 text-left hover:bg-sol-claro">
                    {contenido}
                  </button>
                ) : (
                  <div className="flex items-center gap-3 rounded-xl p-2.5">{contenido}</div>
                )}
              </ItemAnimado>
            );
          })}
        </ul>
      )}
    </Pliega>
  );
}

// ─────────────────────────────────────────────────────────────
// Podio y tabla de XP
// ─────────────────────────────────────────────────────────────

const ALCANCES: { valor: AlcanceRankingRP; etiqueta: string }[] = [
  { valor: "salon", etiqueta: "Mi salón" },
  { valor: "grado", etiqueta: "Mi grado" },
  { valor: "colegio", etiqueta: "Colegio" },
];

/** Orden visual del podio: segundo, primero, tercero. */
const PODIO = [
  { puesto: 2, alto: "h-16 sm:h-24", fondo: "bg-turquesa", avatar: 72 },
  { puesto: 1, alto: "h-24 sm:h-32", fondo: "bg-sol", avatar: 92 },
  { puesto: 3, alto: "h-12 sm:h-16", fondo: "bg-coral", avatar: 64 },
];

/** Cuántos puestos se ven siempre; los que nadie ocupa salen como invitación. */
const PUESTOS_VISIBLES = 8;

function TablaRanking({ sinSalon, sinGrado }: { sinSalon: boolean; sinGrado: boolean }) {
  const [alcance, setAlcance] = useState<AlcanceRankingRP>(sinSalon ? (sinGrado ? "colegio" : "grado") : "salon");
  const [filas, setFilas] = useState<FilaRankingRP[] | null | undefined>(undefined);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let activo = true;
    void obtenerRankingRP(alcance).then((f) => {
      if (activo) setFilas(f);
    },()=>{if(activo)setFilas(null);});
    return () => {
      activo = false;
    };
  }, [alcance,intento]);

  function elegirAlcance(a: AlcanceRankingRP) {
    if (a === alcance) return;
    setFilas(undefined);
    setAlcance(a);
  }

  const puestosVisibles = alcance === "colegio" ? 10 : PUESTOS_VISIBLES;
  const podio = (filas ?? []).filter((f) => f.puesto <= 3);
  const resto = (filas ?? []).filter((f) => f.puesto > 3 && f.puesto <= puestosVisibles);
  const fueraDelTop = (filas ?? []).find((f) => f.esYo && f.puesto > puestosVisibles);
  const sinGrupo = alcance === "salon" ? sinSalon : alcance === "grado" ? sinGrado : false;

  return (
    <section aria-labelledby="titulo-tabla" className="min-w-0 rounded-[1.6rem] bg-tarjeta p-4 shadow-plana sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="titulo-tabla" className="scroll-mt-6 font-display text-2xl font-semibold">
            Clasificación
          </h2>
          <p className="mt-1 text-[0.9rem] text-tinta-suave">
            Quienes más RP han ganado en la Arena {alcance === "salon" ? "en tu salón" : alcance === "grado" ? "en tu grado" : "en todo el colegio"}.
          </p>
        </div>
        <Selector opciones={ALCANCES} valor={alcance} alCambiar={elegirAlcance} nombre="alcance" />
      </div>

      {alcance === "colegio" && <p className="mt-3 flex items-center gap-2 rounded-xl bg-papel px-3 py-2 text-xs font-medium text-tinta-suave"><Icono nombre="candado" tamano={15}/> Top 10 y tu puesto. Los demás aparecen con alias.</p>}

      {filas === undefined ? (
        <p className="mt-6 text-tinta-suave" role="status">
          Cargando la tabla…
        </p>
      ) : filas === null ? (
        <p className="mt-6 font-medium text-error-hondo" role="alert">
          No pudimos cargar la tabla. <button type="button" className="min-h-11 underline" onClick={()=>{setFilas(undefined);setIntento(v=>v+1)}}>Reintentar</button>
        </p>
      ) : !filas.length ? (
        <p role="status" className="mt-5 text-sm text-tinta-suave">{sinGrupo?`Aún no tienes ${alcance==="salon"?"salón":"grado"} asignado.`:"Todavía no hay resultados en esta clasificación."}</p>
      ) : (
        <>
          <ol className="mt-4 grid grid-cols-3 items-end gap-2 sm:gap-4" aria-label="Podio">
            {PODIO.map((p) => {
              const f = podio.find((x) => x.puesto === p.puesto);
              return (
                <li key={p.puesto} className="flex min-w-0 flex-col items-center text-center">
                  <CaeYFlota retraso={p.puesto === 1 ? 0.55 : 0.4} amplitud={f ? (p.puesto === 1 ? 8 : 5) : 2}>
                    <Aguila
                      personaje={f?.avatar ?? null}
                      tamano={p.avatar}
                      animo={f ? (p.puesto === 1 ? "celebra" : "feliz") : "atenta"}
                      decorativa
                      className={f ? undefined : "opacity-35 grayscale"}
                    />
                  </CaeYFlota>
                  <span title={f?.nombre} className={unir("mt-1 block max-w-full font-display font-semibold", alcance==="colegio"?"min-h-8 whitespace-normal break-all text-xs sm:text-sm":"truncate", f?.esYo && "text-cobalto", !f && "text-tinta-tenue")}>
                    {f ? `${f.nombre}${f.esYo ? " (tú)" : ""}` : "Puesto libre"}
                  </span>
                  <span className="numeros text-[0.85rem] font-medium text-tinta-tenue">
                    {f ? `${f.rp.toLocaleString("es-CO")} RP` : "— RP"}
                  </span>
                  <Escalon
                    retraso={p.puesto === 1 ? 0.25 : p.puesto === 2 ? 0 : 0.12}
                    className={unir(
                      "mt-2 grid w-full place-items-start justify-center rounded-t-xl pt-2 font-display text-[1.8rem] font-semibold tracking-[-0.03em]",
                      p.alto,
                      f ? p.fondo : "bg-papel-hondo"
                    )}
                  >
                    <span className="relative z-[2]">{p.puesto}</span>
                  </Escalon>
                </li>
              );
            })}
          </ol>

          <ol className="mt-3 divide-y divide-linea overflow-hidden rounded-2xl bg-tarjeta shadow-plana" start={4}>
            {resto.map((f, i) => (
              <FilaRP key={`${f.puesto}-${f.nombre}`} f={f} indice={i} />
            ))}
            {fueraDelTop && <FilaRP f={fueraDelTop} indice={puestosVisibles} />}
          </ol>

          {sinGrupo && (
            <p className="mt-4 max-w-md text-[0.9rem] text-tinta-suave">
              Aún no tienes {alcance === "salon" ? "salón" : "grado"} asignado. Cuando tu docente te agregue, aquí aparecen tus compañeros.
            </p>
          )}
        </>
      )}
    </section>
  );
}

function FilaRP({ f, indice }: { f: FilaRankingRP; indice: number }) {
  return (
    <ItemAnimado indice={indice} className={unir("flex items-center gap-3 px-3 py-2.5 sm:gap-4 sm:px-4", f.esYo && "bg-cobalto-claro")}>
      <span className={unir("numeros w-7 shrink-0 text-center font-display font-semibold", f.esYo ? "text-cobalto-hondo" : "text-tinta-tenue")}>
        {f.puesto}
      </span>
      <Aguila personaje={f.avatar} tamano={36} decorativa />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display font-semibold">
          {f.nombre}
          {f.esYo ? " (tú)" : ""}
        </span>
        <span className="text-[0.82rem] text-tinta-tenue">Liga {f.liga}</span>
      </span>
      <span className="numeros text-right font-display text-[1.05rem] font-semibold">
        {f.rp.toLocaleString("es-CO")}
        <span className="ml-1 text-[0.78rem] font-medium text-tinta-tenue">RP</span>
      </span>
    </ItemAnimado>
  );
}

function Selector<T extends string>({
  opciones,
  valor,
  alCambiar,
  nombre,
}: {
  opciones: { valor: T; etiqueta: string }[];
  valor: T;
  alCambiar: (v: T) => void;
  nombre: string;
}) {
  return (
    <div className="relative flex w-full rounded-lg bg-tinta/[0.05] p-0.5 sm:w-auto" role="group" aria-label={nombre}>
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          onClick={() => alCambiar(o.valor)}
          aria-pressed={valor === o.valor}
          className={unir("relative z-[1] min-w-0 flex-1 rounded-md px-2 py-2 font-display text-[0.8rem] sm:px-3 sm:text-[0.88rem] font-medium transition-colors", valor === o.valor ? "text-tinta" : "text-tinta-suave hover:text-tinta")}
        >
          {valor === o.valor && (
            <motion.span
              layoutId={`selector-${nombre}`}
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              className="absolute inset-0 -z-[1] rounded-md bg-tarjeta shadow-plana"
            />
          )}
          {o.etiqueta}
        </button>
      ))}
    </div>
  );
}

