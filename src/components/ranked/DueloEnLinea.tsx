"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Boton, EnlaceBoton } from "../Boton";
import { Icono } from "../Icono";
import { SEGUNDOS_POR_PREGUNTA } from "./DueloBot";
import { useAjustesClaret } from "@/lib/configuracion";
import {
  abandonarDuelo,
  aplicarResultado,
  responderDuelo,
  estadoDuelo,
  useDueloEnVivo,
  type VistaDuelo,
} from "@/lib/duelosRanked";
import { obtenerPreguntasRanked } from "@/lib/preguntasRanked";
import { ahoraMs } from "@/lib/ranked";
import { reproducirTic, reproducirAcierto, reproducirDerrota, reproducirEmpate, reproducirError, reproducirRival, reproducirVictoria } from "@/lib/sonido";
import { unir } from "@/lib/tema";

const LIMITE_MS = SEGUNDOS_POR_PREGUNTA * 1000;

interface Respuesta {
  elegida: string | null;
  bien: boolean;
  puntos: number;
  ms: number;
}

interface PropsDueloEnLinea {
  inicial: VistaDuelo;
  avatarId: string;
  nombre: string;
  /** Se llama una sola vez con el cambio de RP cuando el servidor cierra el duelo. */
  alAplicar: (cambio: number, ganador: VistaDuelo["ganador"]) => void;
  alSalir: () => void;
}

function puntosPor(bien: boolean, ms: number) {
  return bien ? 10 + Math.max(0, Math.ceil((LIMITE_MS - ms) / 1000)) : 0;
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
  const aplicado = useRef(false);
  const [enviando,setEnviando] = useState(false);
  const bloqueada = useRef(-1);
  const enVuelo = useRef(false);
  const confirmada = vista.respondidas > indice;

  const preguntas = useMemo(
    () => obtenerPreguntasRanked(inicial.rango, inicial.total, inicial.semilla),
    [inicial.rango, inicial.total, inicial.semilla]
  );
  const pregunta = preguntas[indice];
  const terminado = vista.estado === "terminado";
  const cancelado = vista.estado === "cancelado";
  const jugando = !terminado && !cancelado && Boolean(pregunta) && (empezado || vista.estado === "jugando");

  // El servidor cerró el duelo. Si falla la confirmación, permite reintentar.
  async function confirmarResultado() {
    if(aplicado.current)return;
    aplicado.current=true;
    setAviso(null);
    try{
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

  // Reloj de la pregunta.
  useEffect(() => {
    if (!jugando || respuesta) return;
    inicio.current = ahoraMs();
    const reloj = window.setInterval(() => {
      setRestanteMs(Math.max(0, LIMITE_MS - (ahoraMs() - inicio.current)));
    }, 200);
    return () => window.clearInterval(reloj);
  }, [jugando, respuesta, indice]);

  async function enviar(r: Respuesta, posicion: number) {
    if (enVuelo.current) return;
    enVuelo.current=true;
    setEnviando(true);
    setAviso(null);
    try {
      // Comprueba primero si un envío anterior llegó, aunque la red perdiera la respuesta.
      const actual=await estadoDuelo(vista.id);
      if(actual.respondidas>posicion || actual.estado==="terminado" || actual.estado==="cancelado"){setVista(actual);return;}
      const guardado=await responderDuelo(vista.id,posicion,r.bien,r.ms);
      setVista(guardado);
      if(guardado.respondidas<=posicion && guardado.estado==="jugando")setAviso("Tu respuesta aún no está confirmada. Reintenta el envío.");
    } catch {
      setAviso("No pudimos confirmar tu respuesta. Revisa la conexión y reintenta; tu elección se conserva.");
    } finally {enVuelo.current=false;setEnviando(false);}
  }
  function resolver(elegida: string | null, ms: number) {
    if (!pregunta || respuesta || bloqueada.current===indice || confirmada) return;
    bloqueada.current=indice;
    const tiempo=Math.max(0,Math.min(LIMITE_MS,ms));
    const bien = elegida === pregunta.respuesta && ms<=LIMITE_MS;
    const r={elegida:ms>LIMITE_MS?null:elegida,bien,puntos:puntosPor(bien,tiempo),ms:tiempo};
    setRespuesta(r);
    if (ajustes.sonido) (bien ? reproducirAcierto : reproducirError)();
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

  const agotado = jugando && !respuesta && restanteMs <= 0;
  const resolverRef = useRef(resolver);
  useEffect(() => {
    resolverRef.current = resolver;
  });
  useEffect(() => {
    if (agotado) resolverRef.current(null, LIMITE_MS);
  }, [agotado]);

  function siguiente() {
    if (!confirmada || enviando) return;
    setAviso(null);
    setRespuesta(null);
    setRestanteMs(LIMITE_MS);
    setIndice(vista.respondidas);
  }

  function rendirse() {
    void abandonarDuelo(vista.id)
      .then((v) => {
        setVista(v);
        setIndice(v.total);
      })
      .catch((e: unknown) => setAviso(e instanceof Error ? e.message : "No se pudo salir del duelo."));
  }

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

  const rival = vista.rival;

  // ── Resultado ───────────────────────────────────────────────
  if (terminado) {
    const titulo =
      vista.ganador === "yo" ? "¡Ganaste el duelo!" : vista.ganador === "rival" ? `Ganó ${rival?.nombre ?? "tu rival"}.` : "Empate.";
    const rp = cambio ?? vista.rpCambio ?? 0;
    return (
      <section className="mx-auto grid max-w-5xl grid-cols-1 gap-10 py-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-center">
        <div>
          <p className="font-display text-lg font-bold text-tinta-suave">Duelo en línea contra {rival?.nombre ?? "un estudiante"}</p>
          <h1 className="ancho-75 mt-1 text-[clamp(2.4rem,4.8vw,3.4rem)] font-semibold leading-[1.02]">{titulo}</h1>
          <dl className="mt-8 flex flex-wrap gap-4">
            <div className="rounded-[1.25rem] bg-tarjeta px-6 py-4 shadow-suave">
              <dt className="text-[0.95rem] font-bold text-tinta-suave">Marcador</dt>
              <dd className="numeros font-display text-[2.4rem] font-semibold leading-none">
                {vista.puntos} <span className="text-tinta-tenue">a</span> {rival?.puntos ?? 0}
              </dd>
            </div>
            <div
              className={unir(
                "rounded-[1.25rem] px-6 py-4 shadow-suave",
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
          <p className="mt-3 text-sm text-tinta-suave">Los aciertos y el tiempo restante determinan el marcador. Los RP se registran cuando el servidor cierra el duelo.</p>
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
          className="mx-auto"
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

  const marcador = (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-6">
      <div className="flex min-w-0 items-center gap-3">
        <Aguila personaje={avatarId} tamano={60} animo={respuesta ? (respuesta.bien ? "celebra" : "triste") : "atenta"} decorativa />
        <div className="min-w-0">
          <p className="truncate font-display font-bold">{nombre}</p>
          <p className="numeros font-display text-3xl font-semibold leading-none">{vista.puntos}</p>
          <p className="numeros text-[0.85rem] font-bold text-tinta-suave">
            {Math.min(vista.respondidas, vista.total)}/{vista.total}
          </p>
        </div>
      </div>
      <span className="font-display text-xl font-semibold text-tinta-tenue">vs</span>
      <div className="flex min-w-0 items-center justify-end gap-3 text-right">
        <div className="min-w-0">
          <p className="truncate font-display font-bold">{rival?.nombre ?? "Esperando rival"}</p>
          <motion.p
            key={rival?.puntos ?? -1}
            initial={reducir ? false : { scale: 1.25 }}
            animate={{ scale: 1 }}
            className="numeros font-display text-3xl font-semibold leading-none"
          >
            {rival ? rival.puntos : "–"}
          </motion.p>
          <p className="numeros text-[0.85rem] font-bold text-tinta-suave" aria-live="polite">
            {rival ? `${Math.min(rival.respondidas, vista.total)}/${vista.total}` : "Aún no llega"}
          </p>
        </div>
        <span className={unir("rounded-full", !rival && "opacity-40 grayscale")}>
          <Aguila personaje={rival?.avatar} tamano={60} animo="atenta" decorativa />
        </span>
      </div>
    </div>
  );

  // ── Sala de espera ──────────────────────────────────────────
  if (!jugando && pregunta) {
    return (
      <section className="mx-auto max-w-3xl py-4">
        {marcador}
        <div className="relative mt-8 overflow-hidden rounded-3xl bg-noche p-7 text-white sm:p-10">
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
              {vista.privado ? "tu rival" : "quien acepte el reto"} juega las mismas después. El resultado te llega cuando termine.
            </p>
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
  if (!pregunta) {
    return (
      <section className="mx-auto max-w-3xl py-4">
        {marcador}
        <div className="mt-8 flex flex-col items-start gap-6 rounded-3xl bg-tarjeta p-7 shadow-suave sm:flex-row sm:items-center sm:p-10">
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

  // ── Pregunta ────────────────────────────────────────────────
  const fraccion = restanteMs / LIMITE_MS;
  const urgente = restanteMs < 4000 && !respuesta;

  return (
    <section className="mx-auto max-w-6xl">
      {marcador}

      <div className="mt-6 flex items-center gap-4">
        <ol className="flex flex-1 gap-1.5" aria-label={`Pregunta ${indice + 1} de ${preguntas.length}`}>
          {preguntas.map((p, i) => (
            <li
              key={p.id}
              className={unir("h-2.5 flex-1 rounded-full", i < indice ? "bg-tinta/50" : i === indice ? "bg-tinta/30" : "bg-tinta/10")}
            />
          ))}
        </ol>
        <span
          role="timer"
          aria-label={`${Math.ceil(restanteMs / 1000)} segundos`}
          className="grid size-14 place-items-center rounded-full"
          style={{
            background: `conic-gradient(${urgente ? "var(--color-error)" : "var(--color-tinta)"} ${respuesta ? 0 : fraccion * 360}deg, var(--color-papel-hondo) 0)`,
          }}
        >
          <span
            className={unir(
              "numeros grid size-11 place-items-center rounded-full bg-tarjeta font-display text-xl font-semibold",
              urgente && "text-error"
            )}
          >
            {respuesta ? <Icono nombre="check" tamano={20} /> : Math.ceil(restanteMs / 1000)}
          </span>
        </span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={pregunta.id}
          initial={reducir ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducir ? { opacity: 0 } : { opacity: 0, y: -24 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12"
        >
          <div>
            <p className="font-display font-bold text-tinta-suave">{pregunta.categoria}</p>
            <h2 lang="en" className="ancho-90 mt-2 text-[clamp(1.44rem,2.4vw,2.32rem)] font-semibold leading-[1.05]">
              {pregunta.enunciado}
            </h2>
          </div>
          <div>
            <div role="radiogroup" aria-label="Opciones" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {pregunta.opciones.map((opcion, i) => {
                const estado = !respuesta
                  ? "normal"
                  : opcion === pregunta.respuesta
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
                    disabled={Boolean(respuesta)||confirmada}
                    onClick={() => resolver(opcion, ahoraMs() - inicio.current)}
                    className={unir(
                      "tactil flex min-h-[4.5rem] items-center gap-3 rounded-2xl px-4 py-3 text-left text-[1.1rem] font-bold disabled:cursor-default",
                      estado === "normal" && "bg-tarjeta",
                      estado === "correcta" && "bg-menta [--hondo:var(--color-menta-hondo)]",
                      estado === "fallida" && "bg-error text-white [--hondo:var(--color-error-hondo)]",
                      estado === "apagada" && "bg-tarjeta text-tinta-tenue opacity-60"
                    )}
                  >
                    <span className="numeros grid size-8 shrink-0 place-items-center rounded-lg bg-papel text-[0.95rem]">{i + 1}</span>
                    <span lang="en">{opcion}</span>
                  </button>
                );
              })}
            </div>

            {respuesta && (
              <motion.div
                initial={reducir ? { opacity: 0 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 rounded-[1.25rem] bg-tarjeta p-5 shadow-suave"
                role="status"
              >
                <span className={unir("numeros inline-block rounded-full px-3 py-1 font-bold", respuesta.bien ? "bg-menta" : "bg-error-claro")}>
                  {respuesta.elegida === null ? "Se acabó tu tiempo" : respuesta.bien ? (confirmada?`Respuesta confirmada · +${respuesta.puntos} puntos`:"Correcta · pendiente de confirmar") : "Inténtalo en la próxima"}
                </span>
                <p className="mt-3 text-tinta-suave">{pregunta.explicacion}</p>
                {!confirmada&&<p className="mt-3 text-sm text-tinta-suave">{enviando?"Confirmando con el servidor…":"Respuesta pendiente de confirmación"}</p>}
                {!confirmada&&!enviando&&<Boton tono="papel" className="mt-3" onClick={()=>void enviar(respuesta,indice)}>Reintentar envío</Boton>}
                <Boton tono="tinta" disabled={!confirmada||enviando} onClick={siguiente} iconoFinal="flecha-der" className="mt-4" autoFocus>
                  {indice + 1 >= preguntas.length ? "Terminar" : "Siguiente pregunta"}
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

      {!respuesta && (
        <button
          type="button"
          onClick={rendirse}
          className="mt-10 inline-flex items-center gap-2 font-display font-bold text-tinta-suave underline underline-offset-4 hover:text-tinta"
        >
          <Icono nombre="x" tamano={18} />
          {rival ? "Rendirse (cuenta como derrota)" : "Abandonar (tus puntos quedan como están)"}
        </button>
      )}
    </section>
  );
}


