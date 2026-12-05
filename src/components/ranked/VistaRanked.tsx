"use client";

import { use, useEffect, useState, type FormEvent } from "react";
import { browser } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { BarraDeslizante, CaeYFlota, Escalon, Gira, ItemAnimado, Pliega } from "./Animados";
import { Aguila } from "../Aguila";
import { Boton } from "../Boton";
import { Cifra } from "../Cifra";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { DueloBot, SEGUNDOS_POR_PREGUNTA, type Desenlace, type MarcadorDuelo } from "./DueloBot";
import { DueloEnLinea } from "./DueloEnLinea";
import { crearBotRanked, type BotRanked } from "@/lib/botRanked";
import {
  PREMIOS_LIGA,
  aplicarResultado,
  buscarDuelo,
  crearSala,
  obtenerPanel,
  reclamarTemporada,
  registrarDueloBot,
  unirseSala,
  type PanelRanked,
  type VistaDuelo,
} from "@/lib/duelosRanked";
import { nuevaSemilla } from "@/lib/leccion";
import { obtenerPreguntasRanked, type PreguntaRanked } from "@/lib/preguntasRanked";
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
import { obtenerRanking, type AlcanceRanking, type FilaRanking, type PeriodoRanking } from "@/lib/resumen";
import { refrescarInventario } from "@/lib/tienda";
import { unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

const PREGUNTAS_POR_DUELO = 8;
const NOMBRES_LIGA = RANGOS.map((r) => r.nombre) as string[];

interface DueloContraBot {
  preguntas: PreguntaRanked[];
  bot: BotRanked;
  semilla: number;
  rpGanar: number;
  rpPerder: number;
}

/** Ganar a un bot más fuerte da más RP; perder contra uno más débil cuesta más. */
function rpContraBot(rp: number, rangoJugador: string, rangoBot: string) {
  const diferencia = NOMBRES_LIGA.indexOf(rangoBot) - NOMBRES_LIGA.indexOf(rangoJugador);
  const ganar = Math.max(5, Math.min(57, RP_VICTORIA + diferencia * 8));
  const factor = Math.min(1.6, Math.max(0.4, 1 - diferencia * 0.25));
  const perder = Math.min(rp, Math.round(rpDerrota(rp) * factor));
  return { ganar, perder };
}

/** Lee el estado más reciente del dispositivo (para callbacks asíncronos). */
function estadoRankedActual(respaldo: EstadoRankedPerfil): EstadoRankedPerfil {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_RANKED);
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
  const [versionPanel, setVersionPanel] = useState(0);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const perfilId = perfil?.id;

  // Panel (historial, ligas, temporada) y resultados en línea que aún no se aplicaron.
  useEffect(() => {
    if (!perfilId) return;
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
  }, [perfilId, versionPanel]);

  if (cargando || !perfil) return <PantallaCarga texto="Abriendo el ranking" />;

  const { rango, siguiente, faltan, avance } = progresoRango(estado.rp);
  const restantes = Math.max(0, MAX_PARTIDAS_BOT_POR_VENTANA - normalizarVentanaBot(reglas, reloj).botPartidasEnVentana);
  const recargarPanel = () => setVersionPanel((v) => v + 1);

  function empezarBot(rangoBot: string) {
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
    const semilla = nuevaSemilla();
    const { ganar, perder } = rpContraBot(estado.rp, rango, rangoBot);
    setDuelo({
      preguntas: obtenerPreguntasRanked(rangoBot, PREGUNTAS_POR_DUELO, semilla),
      bot: crearBotRanked(rangoBot, RANGOS.find((x) => x.nombre === rangoBot)?.desde ?? 0),
      semilla,
      rpGanar: ganar,
      rpPerder: perder,
    });
    window.scrollTo({ top: 0 });
  }

  function terminarBot(d: Desenlace, m: MarcadorDuelo) {
    if (!duelo) return;
    const cambio = d === "victoria" ? duelo.rpGanar : d === "derrota" ? -duelo.rpPerder : 0;
    cambiarEstado({
      ...estado,
      rp: Math.max(0, estado.rp + cambio),
      victorias: estado.victorias + (d === "victoria" ? 1 : 0),
      derrotas: estado.derrotas + (d === "derrota" ? 1 : 0),
    });
    void guardarDueloBot({ bot: duelo.bot.rango, ...m, rpCambio: cambio });
  }

  // El RP del duelo lo aplica el servidor; el cambio local solo adelanta lo que se verá.
  async function guardarDueloBot(datos: Parameters<typeof registrarDueloBot>[0]) {
    const motivo = await registrarDueloBot(datos);
    if (motivo) setAviso({ tipo: "error", texto: motivo });
    await refrescarProgresoRemoto();
    recargarPanel();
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
      if (premio.diamanticos > 0) {
        setPerfil((p) => (p ? { ...p, diamanticos: p.diamanticos + premio.diamanticos } : p));
      }
      void refrescarInventario();
      setAviso({
        tipo: "ok",
        texto:
          premio.diamanticos > 0
            ? `Recibiste ${premio.diamanticos} Diamanticos${premio.items.length > 0 ? " y premios nuevos para tu colección en la tienda" : ""}.`
            : "No había recompensas pendientes.",
      });
      recargarPanel();
    } catch (e) {
      setAviso({ tipo: "error", texto: e instanceof Error ? e.message : "No se pudo reclamar." });
    }
  }

  if (duelo) {
    return (
      <div style={estiloRango(duelo.bot.rango)} className="min-h-dvh bg-(--e-claro) px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
        <DueloBot
          preguntas={duelo.preguntas}
          bot={duelo.bot}
          semilla={duelo.semilla}
          avatarId={avatarId}
          rpGanar={duelo.rpGanar}
          rpPerder={duelo.rpPerder}
          alTerminar={terminarBot}
          alSalir={() => setDuelo(null)}
          alRendirse={() => {
            cambiarEstado({
              ...estado,
              rp: Math.max(0, estado.rp - duelo.rpPerder),
              derrotas: estado.derrotas + 1,
            });
            void guardarDueloBot({
              bot: duelo.bot.rango,
              puntos: 0,
              puntosBot: 1,
              aciertos: 0,
              aciertosBot: 0,
              total: PREGUNTAS_POR_DUELO,
              rpCambio: -duelo.rpPerder,
            });
            setDuelo(null);
          }}
        />
      </div>
    );
  }

  if (online) {
    return (
      <div style={estiloRango(online.rango)} className="min-h-dvh bg-(--e-claro) px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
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
    <div className="mx-auto max-w-[88rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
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

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-10">
        <div className="flex flex-col gap-8">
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
          <TarjetaTemporada panel={panel} rpActual={estado.rp} reloj={reloj} alReclamar={() => void reclamar()} />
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
      </div>

      <div className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <TablaRanking sinSalon={!perfil.salon_id} sinGrado={perfil.grado == null} />
        <div className="flex flex-col gap-8">
          <Ligas panel={panel} rango={rango} />
          <Historial panel={panel} alAbrir={(v) => setOnline(v)} />
        </div>
      </div>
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
  const reducir = useReducedMotion();
  return (
    <Pliega
      aria-labelledby="titulo-rango"
      style={estiloRango(rango)}
      className="relative overflow-hidden rounded-3xl bg-(--e) p-7 text-(--e-texto) sm:p-9"
    >
      <p className="rotulo relative z-[2] opacity-75">
        Tu liga{prestigio > 1 ? `, prestigio ${prestigio}` : ""}
      </p>
      <h1 id="titulo-rango" className="ancho-70 relative z-[2] mt-1 text-[clamp(2.88rem,5.4vw,4.75rem)] font-semibold leading-[1.02]">
        {rango}
      </h1>
      <div className="relative z-[2] mt-7 flex flex-wrap items-end gap-x-8 gap-y-5">
        <div className="relative grid size-32 place-items-center">
          <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth="12" />
            <motion.circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke="var(--e-hondo)"
              strokeWidth="12"
              strokeLinecap="round"
              pathLength={1}
              initial={reducir ? false : { pathLength: 0 }}
              animate={{ pathLength: avance }}
              transition={{ duration: 1.1, ease: [0.2, 0.8, 0.3, 1] }}
            />
          </svg>
          <span className="text-center">
            <Cifra valor={rp} desde={0} className="block font-display text-[2.2rem] font-semibold leading-none" />
            <span className="text-[0.82rem] font-medium opacity-75">RP</span>
          </span>
        </div>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-2">
          <div>
            <dt className="text-[0.85rem] font-medium opacity-75">Victorias</dt>
            <dd className="numeros font-display text-2xl font-semibold">{victorias}</dd>
          </div>
          <div>
            <dt className="text-[0.85rem] font-medium opacity-75">Derrotas</dt>
            <dd className="numeros font-display text-2xl font-semibold">{derrotas}</dd>
          </div>
          <div className="col-span-2">
            <dd className="numeros text-[0.92rem] font-medium">{siguiente ? `Faltan ${faltan} RP para ${siguiente}` : "Llegaste a la liga más alta."}</dd>
          </div>
        </dl>
      </div>
      <Aguila
        personaje={avatarId}
        tamano={140}
        animo="feliz"
        decorativa
        flotando
        className="absolute -bottom-4 -right-3 z-[1] hidden opacity-95 sm:block"
      />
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

  const pestana = (id: "online" | "bot", texto: string) => (
    <button
      type="button"
      role="tab"
      id={`arena-${id}`}
      aria-selected={modo === id}
      aria-controls={`panel-arena-${id}`}
      onClick={() => setModo(id)}
      className={unir(
        "rounded-full px-3.5 py-1.5 font-display text-[0.9rem] font-medium transition-colors sm:px-4",
        modo === id ? "bg-white text-tinta" : "text-white/70 hover:text-white"
      )}
    >
      {texto}
    </button>
  );

  const elegido = crearBotRanked(botElegido, 0);
  const premio = rpContraBot(rp, rango, botElegido);

  return (
    <Pliega aria-labelledby="titulo-arena" retraso={0.1} className="relative overflow-hidden rounded-3xl bg-noche p-6 text-white sm:p-9 lg:self-start">
      <div className="relative z-[2] flex flex-wrap items-center justify-between gap-4">
        <h2 id="titulo-arena" className="ancho-80 text-[clamp(1.76rem,2.64vw,2.4rem)] font-semibold leading-none">
          Arena
        </h2>
        <div role="tablist" aria-label="Tipo de duelo" className="flex rounded-full bg-white/[0.06] p-1 ring-1 ring-inset ring-white/10">
          {pestana("online", "Contra estudiantes")}
          {pestana("bot", "Contra Claret Bot")}
        </div>
      </div>

      {modo === "online" ? (
        <div id="panel-arena-online" role="tabpanel" aria-labelledby="arena-online" className="@container relative z-[2] mt-7">
          <p className="max-w-lg text-white/70">
            {PREGUNTAS_POR_DUELO} preguntas de tu liga, {SEGUNDOS_POR_PREGUNTA} segundos cada una. Si tu rival está conectado,
            ves su marcador en vivo; si no, juegas ya y responde después las mismas preguntas.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-4 @2xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <button
              type="button"
              onClick={() => conectar(alBuscar)}
              disabled={ocupado}
              className="tactil flex min-h-40 flex-col justify-between rounded-2xl bg-sol p-6 text-left text-tinta [--alto:4px] [--hondo:var(--color-sol-hondo)] disabled:opacity-70"
            >
              <span className="relative grid size-14 place-items-center">
                <span aria-hidden className="absolute inset-0 rounded-full bg-tinta/15 motion-safe:animate-latido" />
                <Icono nombre="diana" tamano={30} />
              </span>
              <span>
                <span className="block font-display text-[1.45rem] font-semibold leading-tight tracking-[-0.03em]">
                  {ocupado ? "Conectando…" : "Buscar rival"}
                </span>
                <span className="block text-[0.9rem] font-medium opacity-75">De {rango} o de una liga vecina</span>
              </span>
            </button>
            <div className="flex flex-col gap-3 rounded-2xl bg-white/[0.04] p-5 ring-1 ring-inset ring-white/10">
              <p className="font-display font-semibold">Sala privada</p>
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
        <div id="panel-arena-bot" role="tabpanel" aria-labelledby="arena-bot" className="relative z-[2] mt-7">
          <p className="text-white/70">Elige a qué Claret Bot retas. Cuanto más fuerte, más RP ganas.</p>
          <div role="radiogroup" aria-label="Rival" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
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
                  <Aguila personaje={bot.avatarId} tamano={64} animo={activo ? "feliz" : "atenta"} decorativa />
                  <span className="mt-1 font-display text-[0.98rem] font-semibold leading-tight">{bot.nombre.replace("Claret Bot ", "")}</span>
                  <span className={unir("text-[0.78rem] font-medium", activo ? "opacity-80" : "text-white/55")}>{liga}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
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
  reloj,
  alReclamar,
}: {
  panel: PanelRanked | null | undefined;
  rpActual: number;
  reloj: number;
  alReclamar: () => void;
}) {
  const t = panel?.temporada;
  const ligaMax = calcularRangoRanked(Math.max(t?.rpMax ?? 0, rpActual));
  const termina = t?.termina ? new Date(`${t.termina}T00:00:00-05:00`).getTime() : 0;
  const dias = termina && reloj ? Math.max(0, Math.ceil((termina - reloj) / 86400000)) : null;

  return (
    <Pliega aria-labelledby="titulo-temporada" retraso={0.05} className="rounded-3xl bg-tarjeta p-6 shadow-plana sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="titulo-temporada" className="ancho-85 text-[1.25rem] font-semibold leading-tight">
          {t ? nombreTemporada(t.id) : "Temporada"}
        </h2>
        {dias !== null && (
          <p className="numeros text-[0.88rem] font-medium text-tinta-tenue">{dias === 1 ? "Termina mañana" : `Quedan ${dias} días`}</p>
        )}
      </div>
      <p className="mt-1 text-[0.95rem] text-tinta-suave">
        Al cerrar el mes recibes el premio de la liga más alta que alcanzaste.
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
        {RANGOS.map((r, i) => {
          const premio = PREMIOS_LIGA[r.nombre];
          const alcanzada = NOMBRES_LIGA.indexOf(r.nombre) <= NOMBRES_LIGA.indexOf(ligaMax);
          return (
            <ItemAnimado
              key={r.nombre}
              tipo="voltea"
              indice={i}
              style={estiloRango(r.nombre)}
              className={unir(
                "flex items-center gap-3 rounded-2xl px-3 py-2.5",
                r.nombre === ligaMax ? "bg-(--e) text-(--e-texto)" : alcanzada ? "bg-(--e-claro)" : "bg-papel"
              )}
            >
              <span className="w-20 shrink-0 font-display font-semibold">{r.nombre}</span>
              <span className="numeros inline-flex items-center gap-1 font-bold">
                <Icono nombre="diamante" tamano={16} />
                {premio.diamanticos}
              </span>
              <span className="min-w-0 flex-1 text-[0.85rem] leading-snug opacity-80">{premio.extra ?? ""}</span>
              {alcanzada && <Icono nombre="check" tamano={18} />}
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

function Ligas({ panel, rango }: { panel: PanelRanked | null | undefined; rango: string }) {
  const ligas = panel?.ligas ?? {};
  const total = Object.values(ligas).reduce((s, n) => s + n, 0);
  const mayor = Math.max(1, ...Object.values(ligas));
  return (
    <Pliega aria-labelledby="titulo-ligas" retraso={0.05} className="rounded-3xl bg-tarjeta p-6 shadow-plana sm:p-7">
      <h2 id="titulo-ligas" className="ancho-85 text-[1.25rem] font-semibold leading-tight">
        Ligas {panel?.alcanceLigas === "grado" ? "de tu grado" : "del colegio"}
      </h2>
      <p className="numeros mt-1 text-tinta-suave">
        {panel === undefined ? "Cargando…" : `${total} ${total === 1 ? "estudiante" : "estudiantes"} con RP`}
      </p>
      <ol className="mt-5 space-y-3">
        {[...RANGOS].reverse().map((r, i) => {
          const n = ligas[r.nombre] ?? 0;
          const mia = r.nombre === rango;
          return (
            <ItemAnimado key={r.nombre} indice={i} style={estiloRango(r.nombre)} className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3">
              <span className="font-display font-semibold">
                {r.nombre}
                <span className="numeros block text-[0.78rem] font-bold text-tinta-tenue">desde {r.desde}</span>
              </span>
              <span className="relative h-7 overflow-hidden rounded-full bg-papel">
                <BarraDeslizante
                  indice={i}
                  className={unir("absolute inset-y-0 left-0 rounded-full bg-(--e)", mia && "ring-2 ring-tinta ring-inset")}
                  ancho={`${Math.max(n > 0 ? 6 : 0, (n / mayor) * 100)}%`}
                />
                {mia && (
                  <span className="absolute inset-y-0 right-2 flex items-center text-[0.8rem] font-semibold">Tú</span>
                )}
              </span>
              <span className="numeros w-8 text-right font-display font-semibold">{n}</span>
            </ItemAnimado>
          );
        })}
      </ol>
    </Pliega>
  );
}

const FECHA_CORTA = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "America/Bogota" });

function Historial({ panel, alAbrir }: { panel: PanelRanked | null | undefined; alAbrir: (v: VistaDuelo) => void }) {
  const duelos = (panel?.historial ?? []).slice(0, 8);
  return (
    <Pliega aria-labelledby="titulo-historial" retraso={0.05} className="rounded-3xl bg-tarjeta p-6 shadow-plana sm:p-7">
      <h2 id="titulo-historial" className="ancho-85 text-[1.25rem] font-semibold leading-tight">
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

const ALCANCES: { valor: AlcanceRanking; etiqueta: string }[] = [
  { valor: "salon", etiqueta: "Mi salón" },
  { valor: "grado", etiqueta: "Mi grado" },
];

const PERIODOS: { valor: PeriodoRanking; etiqueta: string }[] = [
  { valor: "semana", etiqueta: "Esta semana" },
  { valor: "total", etiqueta: "Siempre" },
];

/** Orden visual del podio: segundo, primero, tercero. */
const PODIO = [
  { puesto: 2, alto: "h-28", fondo: "bg-turquesa", avatar: 72 },
  { puesto: 1, alto: "h-40", fondo: "bg-sol", avatar: 92 },
  { puesto: 3, alto: "h-20", fondo: "bg-coral", avatar: 64 },
];

function TablaRanking({ sinSalon, sinGrado }: { sinSalon: boolean; sinGrado: boolean }) {
  const [alcance, setAlcance] = useState<AlcanceRanking>("salon");
  const [periodo, setPeriodo] = useState<PeriodoRanking>("semana");
  const [filas, setFilas] = useState<FilaRanking[] | null | undefined>(undefined);

  useEffect(() => {
    let activo = true;
    void obtenerRanking(alcance, periodo).then((f) => {
      if (activo) setFilas(f);
    });
    return () => {
      activo = false;
    };
  }, [alcance, periodo]);

  function elegirAlcance(a: AlcanceRanking) {
    if (a === alcance) return;
    setFilas(undefined);
    setAlcance(a);
  }

  function elegirPeriodo(p: PeriodoRanking) {
    if (p === periodo) return;
    setFilas(undefined);
    setPeriodo(p);
  }

  const podio = (filas ?? []).filter((f) => f.puesto <= 3);
  const resto = (filas ?? []).filter((f) => f.puesto > 3);

  return (
    <section aria-labelledby="titulo-tabla">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="titulo-tabla" className="ancho-85 text-[clamp(1.76rem,2.64vw,2.4rem)] font-semibold">
          Tabla de XP
        </h2>
        <div className="flex flex-wrap gap-2">
          <Selector opciones={ALCANCES} valor={alcance} alCambiar={elegirAlcance} nombre="alcance" />
          <Selector opciones={PERIODOS} valor={periodo} alCambiar={elegirPeriodo} nombre="periodo" />
        </div>
      </div>

      {filas === undefined ? (
        <p className="mt-6 text-tinta-suave" role="status">
          Cargando la tabla…
        </p>
      ) : filas === null ? (
        <p className="mt-6 font-medium text-error-hondo" role="alert">
          No pudimos cargar la tabla. Revisa la conexión y vuelve a intentarlo.
        </p>
      ) : filas.length === 0 && (alcance === "salon" ? sinSalon : sinGrado) ? (
        <p className="mt-6 max-w-md rounded-2xl bg-tarjeta px-5 py-4 shadow-plana">
          Aún no tienes {alcance === "salon" ? "salón" : "grado"} asignado. Cuando tu docente te agregue, aquí ves la tabla de
          tus compañeros.
        </p>
      ) : filas.length === 0 ? (
        <p className="mt-6 max-w-md rounded-2xl bg-tarjeta px-5 py-4 shadow-plana">
          Todavía nadie suma XP {periodo === "semana" ? "esta semana" : ""} en tu {alcance === "salon" ? "salón" : "grado"}.
          Completa una sección y estrena la tabla.
        </p>
      ) : (
        <>
          <ol className="mt-8 grid grid-cols-3 items-end gap-2 sm:gap-4" aria-label="Podio">
            {PODIO.map((p) => {
              const f = podio.find((x) => x.puesto === p.puesto);
              return (
                <li key={p.puesto} className="flex min-w-0 flex-col items-center text-center">
                  {f ? (
                    <>
                      <CaeYFlota retraso={p.puesto === 1 ? 0.55 : 0.4} amplitud={p.puesto === 1 ? 8 : 5}>
                        <Aguila personaje={f.avatar} tamano={p.avatar} animo={p.puesto === 1 ? "celebra" : "feliz"} decorativa />
                      </CaeYFlota>
                      <span className={unir("mt-1 block max-w-full truncate font-display font-semibold", f.esYo && "text-cobalto")}>
                        {f.nombre}
                        {f.esYo ? " (tú)" : ""}
                      </span>
                      <span className="numeros text-[0.85rem] font-medium text-tinta-tenue">{f.xp.toLocaleString("es-CO")} XP</span>
                    </>
                  ) : (
                    <span className="mb-2 text-[0.9rem] text-tinta-tenue">Libre</span>
                  )}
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

          {resto.length > 0 && (
            <ol className="mt-6 divide-y divide-linea overflow-hidden rounded-2xl bg-tarjeta shadow-plana" start={4}>
              {resto.map((f, i) => (
                <ItemAnimado
                  key={`${f.puesto}-${f.nombre}`}
                  indice={i}
                  className={unir(
                    "flex items-center gap-3 px-3 py-2.5 sm:gap-4 sm:px-4",
                    f.esYo && "bg-cobalto-claro"
                  )}
                >
                  <span
                    className={unir(
                      "numeros w-7 shrink-0 text-center font-display font-semibold",
                      f.esYo ? "text-cobalto-hondo" : "text-tinta-tenue"
                    )}
                  >
                    {f.puesto}
                  </span>
                  <Aguila personaje={f.avatar} tamano={36} decorativa />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display font-semibold">
                      {f.nombre}
                      {f.esYo ? " (tú)" : ""}
                    </span>
                    <span className="numeros inline-flex items-center gap-1 text-[0.82rem] text-tinta-tenue">
                      <Icono nombre="fuego" tamano={13} className="text-coral-hondo" />
                      {f.racha} {f.racha === 1 ? "día" : "días"}
                    </span>
                  </span>
                  <span className="numeros text-right font-display text-[1.05rem] font-semibold">
                    {f.xp.toLocaleString("es-CO")}
                    <span className="ml-1 text-[0.78rem] font-medium text-tinta-tenue">XP</span>
                  </span>
                </ItemAnimado>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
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
    <div className="relative flex rounded-lg bg-tinta/[0.05] p-0.5" role="group" aria-label={nombre}>
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          onClick={() => alCambiar(o.valor)}
          aria-pressed={valor === o.valor}
          className={unir("relative z-[1] rounded-md px-3 py-1.5 font-display text-[0.88rem] font-medium transition-colors", valor === o.valor ? "text-tinta" : "text-tinta-suave hover:text-tinta")}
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
