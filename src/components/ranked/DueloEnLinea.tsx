"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { MarcadorArena, ProgresoArena } from "./MarcadorArena";
import { Boton, EnlaceBoton } from "../Boton";
import { Icono } from "../Icono";
import { SEGUNDOS_POR_PREGUNTA } from "./DueloBot";
import { useAjustesClaret } from "@/lib/configuracion";
import {
  abandonarDuelo,
  aplicarResultado,
  responderDuelo,
  iniciarTurnoRanked,
  useDueloEnVivo,
  type VistaDuelo,
  type PreguntaTurno,
  type FeedbackRanked,
} from "@/lib/duelosRanked";
import { crearBotRanked } from "@/lib/botRanked";
import { ahoraMs } from "@/lib/ranked";
import { AVISO_SALIDA_RANKED, rpcAlCerrar, tokenRanked, useSalidaRanked } from "@/lib/salidaRanked";
import { reproducirTic, reproducirAcierto, reproducirDerrota, reproducirEmpate, reproducirError, reproducirRival, reproducirVictoria } from "@/lib/sonido";
import { unir } from "@/lib/tema";

const LIMITE_MS = SEGUNDOS_POR_PREGUNTA * 1000;

interface Respuesta {
  elegida: string | null;
  bien: boolean;
  puntos: number;
  ms: number;
  feedback?: FeedbackRanked;
}

interface PropsDueloEnLinea {
  inicial: VistaDuelo;
  avatarId: string;
  nombre: string;
  /** Se llama una sola vez con el cambio de RP cuando el servidor cierra el duelo. */
  alAplicar: (cambio: number, ganador: VistaDuelo["ganador"]) => void;
  alSalir: () => void;
}

export function DueloEnLinea({ inicial, avatarId, nombre, alAplicar, alSalir }: PropsDueloEnLinea) {
  const reducir = useReducedMotion();
  const [ajustes] = useAjustesClaret();
  const [vista, setVista] = useDueloEnVivo(inicial);
  const [indice, setIndice] = useState(inicial.respondidas);
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null);
  const [restanteMs, setRestanteMs] = useState(LIMITE_MS);
  const [empezado, setEmpezado] = useState(inicial.respondidas > 0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [cambio, setCambio] = useState<number | null>(null);
  const inicio = useRef(0);
  const [sesion] = useState(() => crypto.randomUUID());
  const token = useRef<string | null>(null);
  const [relojListo,setRelojListo] = useState(-1);
  const [reintento,setReintento] = useState(0);
  const [saliendo,setSaliendo] = useState(false);
  const finalizando=useRef(false);
  useEffect(()=>{void tokenRanked().then(t=>{token.current=t;}).catch(()=>{});},[]);
  const aplicado = useRef(false);
  const [enviando,setEnviando] = useState(false);
  const bloqueada = useRef(-1);
  const enVuelo = useRef(false);
  const confirmada = vista.respondidas > indice;

  const [pregunta,setPregunta]=useState<PreguntaTurno|null>(null);
  const [salidaConfirmada,setSalidaConfirmada]=useState(false);
  const esBot=vista.modalidad==="bot";
  const terminado = vista.estado === "terminado";
  const cancelado = vista.estado === "cancelado";
  const jugando = !terminado && !cancelado && vista.respondidas < vista.total && (empezado || vista.estado === "jugando");
  const participando = !terminado && !cancelado && vista.respondidas < vista.total && (jugando || empezado);

  // El servidor cerró el duelo. Si falla la confirmación, permite reintentar.
  async function confirmarResultado() {
    if(aplicado.current)return;
    aplicado.current=true;
    setAviso(null);
    try{
      if(vista.aplicado){
        setCambio(vista.rpCambio??0);
        alAplicar(0,null);
        return;
      }
      const delta=await aplicarResultado(vista.id);
      if(delta===null)throw new Error("Resultado pendiente");
      setCambio(delta);
      alAplicar(delta,vista.ganador);
    }catch{
      aplicado.current=false;
      setAviso("El resultado está pendiente de confirmación. Reintenta para actualizar tus RP.");
    }
  }
  useEffect(()=>{if(terminado)void confirmarResultado();},[terminado,vista.id]);

  useEffect(() => {
    if (!terminado) return;
    if (vista.ganador === "yo") reproducirVictoria();
    else if (vista.ganador === "rival") reproducirDerrota();
    else reproducirEmpate();
  }, [terminado, vista.ganador]);

  const hayRival = Boolean(vista.rival);
  useEffect(() => {
    if (hayRival) reproducirRival();
  }, [hayRival]);

  // El servidor fija el comienzo una única vez. Nada se muestra hasta confirmarlo.
  useEffect(() => {
    if (!jugando || respuesta || vista.respondidas!==indice) return;
    let activo=true;
    let reloj:number|undefined;
    setRelojListo(-1);setPregunta(null);
    const salida=ahoraMs();
    void iniciarTurnoRanked(vista.id,sesion,indice).then(({vista:actual,restanteMs:restante,pregunta:recibida})=>{
      if(!activo)return;
      setVista(actual);
      if(actual.respondidas!==indice || actual.estado==="terminado" || actual.estado==="cancelado")return;
      if(!recibida)throw new Error("No se recibió la pregunta");
      setPregunta(recibida);
      const queda=Math.max(0,restante-(ahoraMs()-salida));
      inicio.current=ahoraMs()-(LIMITE_MS-queda);
      setRestanteMs(queda);setRelojListo(indice);setAviso(null);
      reloj=window.setInterval(()=>setRestanteMs(Math.max(0,LIMITE_MS-(ahoraMs()-inicio.current))),100);
    }).catch(()=>{if(activo)setAviso("No se pudo iniciar el reloj. Revisa tu conexión y reintenta.");});
    return ()=>{activo=false;if(reloj!==undefined)window.clearInterval(reloj);};
  },[jugando,respuesta,indice,reintento,vista.id,vista.respondidas,sesion]);

  async function enviar(r: Respuesta, posicion: number) {
    if (enVuelo.current) return;
    enVuelo.current=true;
    setEnviando(true);
    setAviso(null);
    try {
      // El envío es idempotente; no hacemos una consulta extra antes de registrar.
      const opcion=r.elegida===null?null:(pregunta?.opciones.indexOf(r.elegida)??-1);
      const {vista:guardado,feedback}=await responderDuelo(vista.id,sesion,posicion,opcion);
      setVista(guardado);
      if(feedback){
        setRespuesta(prev=>prev?{...prev,feedback,puntos:feedback.puntos,bien:feedback.bien,elegida:feedback.expirada?null:prev.elegida}:prev);
        if(ajustes.sonido)(feedback.bien?reproducirAcierto:reproducirError)();
      }
      if(guardado.respondidas<=posicion && guardado.estado==="jugando")setAviso("Tu respuesta aún no está confirmada. Reintenta el envío.");
    } catch {
      setAviso("No pudimos confirmar tu respuesta. Revisa la conexión y reintenta; tu elección se conserva.");
    } finally {enVuelo.current=false;setEnviando(false);}
  }
  function resolver(elegida: string | null, ms: number) {
    if (!pregunta || respuesta || relojListo!==indice || salidaConfirmada || finalizando.current || bloqueada.current===indice || confirmada) return;
    bloqueada.current=indice;
    const tiempo=Math.max(0,Math.min(LIMITE_MS,ms));
    const r={elegida:ms>LIMITE_MS?null:elegida,bien:false,puntos:0,ms:tiempo};
    setRespuesta(r);
    void enviar(r,indice);
  }
  useEffect(()=>{
    if(!respuesta && vista.respondidas>indice) {
      setIndice(vista.respondidas);setRestanteMs(LIMITE_MS);setAviso(null);
    }
  },[vista.respondidas,indice,respuesta]);

  const segundosRestantes = Math.ceil(restanteMs / 1000);
  useEffect(() => {
    if (jugando && !respuesta && ajustes.sonido && segundosRestantes >= 1 && segundosRestantes <= 3) reproducirTic();
  }, [segundosRestantes, jugando, respuesta, ajustes.sonido]);

  const agotado = jugando && relojListo===indice && !respuesta && restanteMs <= 0;
  const resolverRef = useRef(resolver);
  useEffect(() => {
    resolverRef.current = resolver;
  });
  useEffect(() => {
    if (agotado) resolverRef.current(null, LIMITE_MS);
  }, [agotado]);

  function siguiente() {
    if (!confirmada || !respuesta?.feedback || enviando) return;
    setAviso(null);
    setRespuesta(null);
    setRestanteMs(LIMITE_MS);
    setRelojListo(-1);setPregunta(null);
    setIndice(vista.respondidas);
  }

  async function finalizarSalida():Promise<boolean> {
    if(finalizando.current)return false;
    finalizando.current=true;setSalidaConfirmada(true);setSaliendo(true);setAviso(null);
    try {
      const v=await abandonarDuelo(vista.id);
      setVista(v);setIndice(v.total);setRespuesta(null);
      return true;
    } catch {
      setAviso("No pudimos guardar el resultado. Revisa tu conexión y vuelve a intentar.");
      return false;
    } finally {finalizando.current=false;setSaliendo(false);}
  }
  function rendirse() {
    if(window.confirm(AVISO_SALIDA_RANKED))void finalizarSalida();
  }
  useSalidaRanked(participando,finalizarSalida,()=>rpcAlCerrar("abandonar_duelo_ranked",{p_duelo:vista.id},token.current));

  function cancelarBusqueda() {
    void abandonarDuelo(vista.id)
      .then(() => alSalir())
      .catch(() => setAviso("No pudimos cancelar la búsqueda. Comprueba tu conexión y vuelve a intentar."));
  }

  async function copiarCodigo() {
    if (!vista.codigo) return;
    try {
      await navigator.clipboard.writeText(vista.codigo);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 1800);
    } catch {
      setCopiado(false);
    }
  }

  const rival = vista.rival && esBot ? {...vista.rival,nombre:crearBotRanked(vista.rival.rango,0).nombre,avatar:crearBotRanked(vista.rival.rango,0).avatarId} : vista.rival;

  // ── Resultado ───────────────────────────────────────────────
  if (terminado) {
    const titulo =
      vista.ganador === "yo" ? "¡Ganaste el duelo!" : vista.ganador === "rival" ? `Ganó ${rival?.nombre ?? "tu rival"}.` : "Empate.";
    const rp = cambio ?? vista.rpCambio ?? 0;
    return (
      <section className="mx-auto grid max-w-5xl grid-cols-1 gap-4 py-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-center">
        <div>
          <p className="font-display text-lg font-bold text-tinta-suave">Duelo contra {rival?.nombre ?? "un estudiante"}</p>
          <h1 className="ancho-75 mt-1 text-[clamp(2.4rem,4.8vw,3.4rem)] font-semibold leading-[1.02]">{titulo}</h1>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-tarjeta px-4 py-3 shadow-suave">
              <dt className="text-[0.95rem] font-bold text-tinta-suave">Marcador</dt>
              <dd className="numeros font-display text-[2.4rem] font-semibold leading-none">
                {vista.puntos} <span className="text-tinta-tenue">a</span> {rival?.puntos ?? 0}
              </dd>
            </div>
            <div
              className={unir(
                "rounded-2xl px-4 py-3 shadow-suave",
                rp > 0 ? "bg-menta" : rp < 0 ? "bg-coral" : "bg-papel-hondo"
              )}
            >
              <dt className="text-[0.95rem] font-bold">RP</dt>
              <dd className="numeros font-display text-[2.4rem] font-semibold leading-none">
                {cambio === null ? "…" : rp > 0 ? `+${rp}` : rp < 0 ? `−${Math.abs(rp)}` : "±0"}
              </dd>
            </div>
          </dl>
          <div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-tarjeta p-4 shadow-plana"><p className="text-sm text-tinta-suave">Aciertos</p><strong className="text-2xl">{vista.aciertos}/{vista.total}</strong></div><div className="rounded-2xl bg-tarjeta p-4 shadow-plana"><p className="text-sm text-tinta-suave">Precisión de respuestas enviadas</p><strong className="text-2xl">{vista.respondidas?Math.round(100*vista.aciertos/vista.respondidas)+"%":"—"}</strong></div></div>
          {aviso&&<div className="mt-3"><p role="alert" className="text-sm">{aviso}</p><Boton tono="papel" onClick={()=>void confirmarResultado()}>Reintentar confirmación</Boton></div>}
          <p className="mt-3 text-sm text-tinta-suave">Los aciertos y el tiempo determinan el marcador. Ambos jugadores deben participar para que el duelo cuente para RP.</p>
          <div className="mt-5 flex flex-wrap gap-3"><EnlaceBoton href="/practica" tono="papel">Practicar sin reloj</EnlaceBoton><Boton tono="tinta" tamano="lg" icono="flecha-izq" onClick={alSalir}>
            Volver a la arena
          </Boton></div>
        </div>
        <Aguila
          personaje={vista.ganador === "rival" ? rival?.avatar : avatarId}
          tamano={230}
          animo={vista.ganador === "empate" ? "tranquila" : "celebra"}
          flotando
          decorativa
          className="mx-auto max-h-32 w-auto sm:max-h-none"
        />
      </section>
    );
  }

  if (cancelado) {
    return (
      <section className="mx-auto max-w-xl py-16 text-center">
        <Aguila personaje={avatarId} tamano={130} animo="tranquila" decorativa className="mx-auto" />
        <h1 className="ancho-85 mt-6 text-[2.4rem] font-semibold">Este duelo se canceló.</h1>
        <p className="mt-2 text-tinta-suave">Nadie perdió RP. Puedes buscar otro rival cuando quieras.</p>
        <Boton tono="tinta" tamano="lg" className="mt-6" icono="flecha-izq" onClick={alSalir}>
          Volver a la arena
        </Boton>
      </section>
    );
  }

  const marcador = <MarcadorArena modo={esBot?"Ranked · Claret Bot":"Ranked · En línea"} jugador={{nombre,avatar:avatarId,puntos:vista.puntos,detalle:`${Math.min(vista.respondidas,vista.total)}/${vista.total} respondidas`,animo:respuesta?(respuesta.bien?"celebra":"triste"):"atenta"}} rival={{nombre:rival?.nombre??"Esperando rival",avatar:rival?.avatar,puntos:rival?rival.puntos:"–",detalle:rival?`${Math.min(rival.respondidas,vista.total)}/${vista.total} respondidas`:"Aún no llega",pendiente:!rival}} segundos={jugando?segundosRestantes:undefined} fraccion={restanteMs/LIMITE_MS} respondida={Boolean(respuesta)}/>;

  // ── Sala de espera ──────────────────────────────────────────
  if (!jugando && indice<vista.total && vista.respondidas<vista.total) {
    return (
      <section className="mx-auto max-w-3xl py-4">
        {marcador}
        <div className="relative mt-3 overflow-hidden rounded-3xl bg-noche p-4 text-white sm:p-7">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-72">
            {[0, 1, 2].map((n) => (
              <span
                key={n}
                className="absolute inset-0 rounded-full border-2 border-turquesa/60 motion-safe:animate-latido"
                style={{ animationDelay: `${n * 0.8}s` }}
              />
            ))}
          </div>
          <div className="relative z-[2]">
            {vista.privado ? (
              <>
                <p className="font-display text-lg font-bold text-sol">Sala privada</p>
                <h1 className="ancho-80 mt-1 text-[clamp(1.6rem,3vw,1.86rem)] font-semibold leading-tight">
                  Comparte este código con tu rival
                </h1>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <p
                    className="numeros rounded-2xl bg-white px-5 py-3 font-display text-[clamp(2.2rem,7vw,3.4rem)] font-semibold tracking-[0.18em] text-tinta"
                    aria-label={`Código ${vista.codigo?.split("").join(" ") ?? ""}`}
                  >
                    {vista.codigo}
                  </p>
                  <Boton tono="sol" icono={copiado ? "check" : "copiar"} onClick={() => void copiarCodigo()}>
                    {copiado ? "Copiado" : "Copiar código"}
                  </Boton>
                </div>
              </>
            ) : (
              <>
                <p className="font-display text-lg font-bold text-sol">Buscando rival</p>
                <h1 className="ancho-80 mt-1 text-[clamp(1.6rem,3vw,1.86rem)] font-semibold leading-tight">
                  Te emparejamos con alguien de {vista.rango} o de una liga vecina.
                </h1>
              </>
            )}
            <p className="mt-4 max-w-lg text-white/80">
              Si tu rival no llega, empieza ya: respondes tus {vista.total} preguntas ahora y{" "}
              {vista.privado ? "tu rival" : "quien acepte el reto"} juega preguntas equivalentes después. El resultado te llega cuando termine.
            </p>
            <p className="mt-3 text-sm text-white/80">Tienes hasta 4 minutos. Salir o cambiar de pestaña cierra tu intento y conserva tus puntos.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Boton tono="sol" tamano="lg" icono="play" onClick={() => setEmpezado(true)}>
                Empezar ya
              </Boton>
              <Boton tono="papel" tamano="lg" onClick={cancelarBusqueda}>
                Cancelar
              </Boton>
            </div>
            {aviso&&<p role="alert" className="mt-3 text-sm text-white">{aviso}</p>}
          </div>
        </div>
      </section>
    );
  }

  // ── Esperando a que el rival termine ────────────────────────
  if (indice>=vista.total || vista.respondidas>=vista.total) {
    return (
      <section className="mx-auto max-w-3xl py-4">
        {marcador}
        <div className="mt-3 flex flex-col items-start gap-3 rounded-3xl bg-tarjeta p-4 shadow-suave sm:flex-row sm:items-center sm:p-7">
          <Aguila personaje={avatarId} tamano={120} animo="tranquila" flotando decorativa />
          <div>
            <h1 className="ancho-85 text-[2.2rem] font-semibold leading-tight">Terminaste con {vista.puntos} puntos.</h1>
            <p className="mt-2 max-w-md text-tinta-suave">
              {rival
                ? `${rival.nombre} va en la pregunta ${Math.min(rival.respondidas + 1, vista.total)} de ${vista.total}. El marcador se actualiza solo.`
                : "Todavía nadie aceptó tu reto. Puedes salir: cuando alguien lo juegue, el resultado aparece en tu historial y el RP se aplica al volver."}
            </p>
            <Boton tono="papel" className="mt-5" icono="flecha-izq" onClick={alSalir}>
              Salir y esperar el resultado
            </Boton>
          </div>
        </div>
      </section>
    );
  }

  if(jugando && !respuesta && (relojListo!==indice||!pregunta)){
    return <section className="mx-auto max-w-xl rounded-2xl bg-tarjeta p-5 shadow-plana">
      <p role={aviso?"alert":"status"}>{aviso??"Preparando la pregunta…"}</p>
      {aviso&&<Boton tono="papel" className="mt-3" onClick={()=>setReintento(n=>n+1)}>Reintentar</Boton>}
      <button type="button" className="mt-3 block min-h-11 underline" onClick={rendirse} disabled={saliendo}>Salir del duelo</button>
    </section>;
  }

  if(!pregunta)return null;
  // ── Pregunta ────────────────────────────────────────────────

  return (
    <section className="mx-auto max-w-4xl">
      {marcador}

      <ProgresoArena indice={indice} total={vista.total}/>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={pregunta.id}
          initial={reducir ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducir ? { opacity: 0 } : { opacity: 0, y: -24 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="mt-3 grid grid-cols-1 gap-3 rounded-[1.6rem] bg-tarjeta p-3 shadow-suave sm:p-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-6"
        >
          <div>
            <p className="text-xs font-semibold text-cobalto-hondo">{pregunta.categoria}</p>
            <h2 lang="en" className="mt-1 break-words font-display text-xl font-semibold leading-tight sm:text-3xl">
              {pregunta.enunciado}
            </h2>
          </div>
          <div>
            <div role="radiogroup" aria-label="Opciones" className={unir("grid gap-2 sm:grid-cols-2",pregunta.opciones.every(o=>o.length<=20)?"grid-cols-2":"grid-cols-1")}>
              {pregunta.opciones.map((opcion, i) => {
                const estado = !respuesta?.feedback
                  ? "normal"
                  : i === respuesta.feedback.correcta
                    ? "correcta"
                    : opcion === respuesta.elegida
                      ? "fallida"
                      : "apagada";
                return (
                  <button
                    key={opcion}
                    type="button"
                    role="radio"
                    aria-checked={respuesta?.elegida === opcion}
                    disabled={Boolean(respuesta)||confirmada||saliendo||salidaConfirmada}
                    onClick={() => resolver(opcion, ahoraMs() - inicio.current)}
                    className={unir(
                      "tactil flex min-h-[3.25rem] min-w-0 items-center gap-2 rounded-xl border border-linea px-3 py-2 text-left text-base font-semibold leading-snug disabled:cursor-default sm:min-h-[4rem]",
                      estado === "normal" && "bg-papel hover:border-uva hover:bg-uva-claro",
                      estado === "correcta" && "bg-menta [--hondo:var(--color-menta-hondo)]",
                      estado === "fallida" && "bg-error text-white [--hondo:var(--color-error-hondo)]",
                      estado === "apagada" && "bg-tarjeta text-tinta-tenue opacity-60"
                    )}
                  >
                    <span className="numeros grid size-7 shrink-0 place-items-center rounded-lg bg-white text-sm text-tinta">{i + 1}</span>
                    <span lang="en" className="min-w-0 break-words">{opcion}</span>
                  </button>
                );
              })}
            </div>

            {respuesta && (
              <motion.div
                initial={reducir ? { opacity: 0 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 rounded-xl border border-linea bg-papel p-3"
                role="status"
              >
                <span className={unir("numeros inline-block rounded-full px-3 py-1 font-bold", respuesta.bien ? "bg-menta" : "bg-error-claro")}>
                  {!respuesta.feedback ? "Confirmando respuesta…" : respuesta.elegida === null ? "Se acabó tu tiempo" : respuesta.bien ? `Respuesta confirmada · +${respuesta.puntos} puntos` : "Inténtalo en la próxima"}
                </span>
                {respuesta.feedback&&<p className="mt-2 text-sm leading-snug text-tinta-suave">{respuesta.feedback.explicacion}</p>}
                {!confirmada&&<p className="mt-3 text-sm text-tinta-suave">{enviando?"Confirmando con el servidor…":"Respuesta pendiente de confirmación"}</p>}
                {!respuesta.feedback&&!enviando&&<Boton tono="papel" className="mt-3" onClick={()=>void enviar(respuesta,indice)}>Reintentar envío</Boton>}
                <Boton tono="tinta" disabled={!confirmada||!respuesta.feedback||enviando||saliendo||salidaConfirmada} onClick={siguiente} iconoFinal="flecha-der" className="mt-3" ancho autoFocus>
                  {indice + 1 >= vista.total ? "Terminar" : "Siguiente pregunta"}
                </Boton>
              </motion.div>
            )}
            {aviso && (
              <p role="alert" className="mt-4 rounded-xl bg-sol-claro px-4 py-3 font-bold">
                {aviso}
              </p>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {participando && (
        <button
          type="button"
          onClick={rendirse} disabled={saliendo||enviando}
          className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-xs font-semibold text-tinta-suave underline underline-offset-4 hover:text-tinta"
        >
          <Icono nombre="x" tamano={18} />
          Salir del duelo
        </button>
      )}
    </section>
  );
}


