"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Boton, EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { MotorPractica, type ResultadoPractica } from "../practica/MotorPractica";
import { COLOR_HABILIDAD, estiloHabilidad } from "../practica/estiloHabilidad";
import { NOMBRE_MODO, resumenEjercicio } from "./CrearTarea";
import { INFO_HABILIDAD, PREGUNTAS_POR_RONDA, type ItemPractica } from "@/lib/practicaHabilidades";
import { useRelojInicial } from "@/lib/ranked";
import {
  aciertosTarea,
  claveEjercicio,
  ejerciciosDeTarea,
  formatearLimite,
  miTarea,
  responderTarea,
  selloFecha,
  textoUrgencia,
  urgencia,
  type TareaEstudiante,
} from "@/lib/tareas";
import { unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

type Pendiente = { clave: string; correcta: boolean; respuesta: string; sello: string };

type Fase = "inicio" | "jugando" | "final";

export function VistaTareaEstudiante() {
  use(browser("Las tareas usan la sesión del navegador."));
  const { id } = useParams<{ id: string }>();
  const { perfil, cargando } = usePerfil("estudiante");
  const reloj = useRelojInicial();
  const [tarea, setTarea] = useState<TareaEstudiante | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [fase, setFase] = useState<Fase>("inicio");
  const [ronda, setRonda] = useState<ItemPractica[]>([]);
  const [resultados, setResultados] = useState<ResultadoPractica[]>([]);
  const [cola, setCola] = useState<Pendiente[]>([]);
  const [sincronizando, setSincronizando] = useState(false);
  const [falloSync, setFalloSync] = useState(false);
  const [persistencia, setPersistencia] = useState(true);
  const [antiguas,setAntiguas] = useState(false);
  const [intento, setIntento] = useState(0);
  const colaRef = useRef<Pendiente[]>([]);
  const ocupada = useRef(false);
  const perfilId = perfil?.id;
  const claveCola = `educlaret:tarea-pendiente:${perfilId??""}:${id??""}`;

  function guardarCola(nueva: Pendiente[]) {
    colaRef.current = nueva;
    setCola(nueva);
    try {
      if (nueva.length) localStorage.setItem(claveCola, JSON.stringify(nueva));
      else localStorage.removeItem(claveCola);
      setPersistencia(true);
    } catch { setPersistencia(false); }
  }

  useEffect(() => {
    if (!perfilId || !id) return;
    let activo = true;
    setTarea(undefined);
    setFase("inicio");
    setFalloSync(false);
    setAntiguas(false);
    let guardadas: Pendiente[] = [];
    try {
      const datos: unknown = JSON.parse(localStorage.getItem(claveCola)??"[]");
      if (Array.isArray(datos)) {
        guardadas = datos.filter((p): p is Pendiente => Boolean(p && typeof p.clave==="string" && typeof p.correcta==="boolean" && typeof p.sello==="string" && typeof p.respuesta==="string" && p.respuesta.trim()));
        if(guardadas.length<datos.length){setAntiguas(true);localStorage.setItem(claveCola,JSON.stringify(guardadas));}
      }
    } catch { setPersistencia(false); }
    colaRef.current = guardadas;
    setCola(guardadas);
    miTarea(id)
      .then((t) => {
        if (activo) setTarea(t);
      })
      .catch((e: unknown) => {
        if (!activo) return;
        setError(e instanceof Error ? e.message : "No pudimos abrir la tarea.");
        setTarea(null);
      });
    return () => {
      activo = false;
    };
  }, [perfilId, id, claveCola]);

  const ejercicios = useMemo(() => (tarea ? ejerciciosDeTarea(tarea.items) : []), [tarea]);

  // Solo las respuestas confirmadas modifican el progreso visible.
  useEffect(() => {
    if (!tarea || tarea.id !== id || !perfilId || !cola.length || ocupada.current) return;
    let activo = true;
    const pendiente = cola[0];
    const item = ejercicios.find(i => claveEjercicio({habilidad:i.habilidad,item:i.id})===pendiente.clave);
    if (!item) {
      // Un ejercicio retirado no debe bloquear el resto de la cola.
      guardarCola(colaRef.current.filter(p=>p.sello!==pendiente.sello));
      return;
    }
    const espera = window.setTimeout(async () => {
      if (ocupada.current) return;
      ocupada.current = true;
      setSincronizando(true);
      let ok = false;
      let vencida = false;
      let verificada=false;
      try { const resultado=await responderTarea(tarea.id, item, pendiente.respuesta, pendiente.sello); ok=resultado!==null; verificada=resultado?.correcta===true; } catch (e) { vencida = e instanceof Error && e.message === "Tarea vencida"; }
      if (!ok && pendiente.correcta) {
        try { const actual = await miTarea(tarea.id); ok = actual.respuestas[pendiente.clave]===true; verificada=ok; } catch { /* sin conexión */ }
      }
      ocupada.current = false;
      if (!activo) { setSincronizando(false); setIntento(n=>n+1); return; }
      setSincronizando(false);
      if (vencida && !ok) { setError("La entrega venció antes de sincronizar estas respuestas."); guardarCola([]); setFase("inicio"); setFalloSync(false); return; }
      setFalloSync(!ok);
      if (ok) {
        setTarea(actual => actual && actual.id===tarea.id ? {...actual,respuestas:{...actual.respuestas,[pendiente.clave]:Boolean(actual.respuestas[pendiente.clave]||verificada)}} : actual);
        guardarCola(colaRef.current.filter(p=>p.sello!==pendiente.sello));
      } else setIntento(n=>n+1);
    }, falloSync ? 6000 : 0);
    const online = () => { if(!ocupada.current) { setFalloSync(false); setIntento(n=>n+1); } };
    window.addEventListener("online",online);
    return () => { activo = false; window.clearTimeout(espera); window.removeEventListener("online",online); };
  // El sello identifica una respuesta; la cola puede crecer durante el envío.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tarea?.id, perfilId, id, cola[0]?.sello, intento, falloSync]);

    if (cargando || !perfil || tarea === undefined) return <PantallaCarga texto="Abriendo la tarea" />;

  if (tarea === null) {
    return (
      <div className="mx-auto max-w-2xl px-4 pb-24 pt-12 sm:px-8">
        <Link href="/tareas" className="inline-flex items-center gap-1.5 font-bold text-tinta-suave hover:text-tinta">
          <Icono nombre="flecha-izq" tamano={18} /> Tareas
        </Link>
        <p role="alert" className="mt-6 rounded-2xl bg-error-claro px-5 py-4 font-bold text-error-hondo">
          {error || "Esa tarea no existe o no es para ti."}
        </p>
      </div>
    );
  }

  const t = tarea;
  const aciertos = aciertosTarea(t);
  const cumplida = aciertos >= t.meta;
  const pendientes = ejercicios.filter((i) => !t.respuestas[claveEjercicio({ habilidad: i.habilidad, item: i.id })]);
  const faltanEnBanco = t.items.length - ejercicios.length;
  const posibles = aciertos + pendientes.length;
  const estadoSync = <div aria-live="polite" className="mt-4 rounded-xl bg-papel px-4 py-3 text-sm font-medium text-tinta">
    {cola.length ? (falloSync ? `${cola.length} por sincronizar. Reintentaremos automáticamente.` : sincronizando ? "Guardando respuestas…" : `${cola.length} respuesta(s) pendiente(s).`) : "Progreso confirmado por el servidor."}
    {antiguas && <p role="status">Las respuestas antiguas sin texto no se pudieron verificar. Vuelve a responder esos ejercicios.</p>}
    {!persistencia && cola.length>0 && <p role="alert">No se pudo guardar en este dispositivo. Mantén abierta la tarea hasta sincronizar.</p>}
    {falloSync && <button type="button" className="ml-2 underline" disabled={sincronizando} onClick={()=>{setFalloSync(false);setIntento(n=>n+1);}}>Reintentar</button>}
  </div>;

  function empezar() {
    if (Date.parse(t.fechaLimite) <= Date.now()) return;
    const lote = (pendientes.length > 0 ? pendientes : ejercicios).slice(0, PREGUNTAS_POR_RONDA);
    if (lote.length === 0) return;
    setRonda(lote);
    setResultados([]);
    
    setFase("jugando");
    window.scrollTo({ top: 0 });
  }

  function registrar(item: ItemPractica, correcta: boolean, respuesta?: string) {
    if(!respuesta?.trim()) return;
    const clave = claveEjercicio({ habilidad: item.habilidad, item: item.id });
    const anterior = colaRef.current.find(p=>p.clave===clave&&p.correcta)??colaRef.current.find(p=>p.clave===clave);
    if (anterior?.correcta || (!correcta && anterior)) return;
    const nueva = {clave, correcta, respuesta, sello:crypto.randomUUID()};
    guardarCola([...colaRef.current, nueva]);
  }

  if (fase === "jugando" && ronda.length > 0) {
    return (
      <div className="px-4 pb-24 pt-8 sm:px-8 lg:pt-12" style={estiloHabilidad(ronda[0].habilidad)}>
        {cola.length>0 && estadoSync}
        <MotorPractica
          key={ronda.map((i) => i.id).join("|")}
          items={ronda}
          tareaVerificada
          alResponder={registrar}
          alTerminar={(r) => {
            setResultados(r);
            setFase("final");
          }}
          alSalir={() => setFase("inicio")}
        />
      </div>
    );
  }

  const { dia, mes } = selloFecha(t.fechaLimite);
  const estado = urgencia(t.fechaLimite, reloj);

  if (fase === "final") {
    const bien = resultados.filter((r) => r.correcta).length;
    return (
      <div className="mx-auto max-w-3xl px-4 pb-24 pt-10 sm:px-8 lg:pt-14">
        <section className="relative overflow-hidden rounded-3xl bg-noche p-7 text-white sm:p-10">
          <p className="relative z-[2] font-display font-medium text-white/70">{t.titulo}</p>
          <h1 className="ancho-80 relative z-[2] mt-1 text-[clamp(1.92rem,3.6vw,2.48rem)] font-semibold leading-[1.02]">
            {cumplida ? "Meta cumplida." : `${bien} de ${resultados.length} bien en esta ronda.`}
          </h1>
          <p className="numeros relative z-[2] mt-3 text-white/80">
            Llevas {Math.min(aciertos, t.meta)} de {t.meta} aciertos para la meta
            {pendientes.length > 0 ? ` y te quedan ${pendientes.length} ejercicios sin resolver.` : "."}
          </p>
          <div className="relative z-[2]">{estadoSync}</div>
          <div className="relative z-[2] mt-7 flex flex-wrap gap-3">
            {pendientes.length > 0 && (
              <Boton tono="sol" tamano="lg" icono="play" onClick={empezar} disabled={cola.length>0 || estado === "vencida"}>
                Seguir con la tarea
              </Boton>
            )}
            <EnlaceBoton href="/tareas" tono={pendientes.length > 0 ? "papel" : "sol"} tamano="lg">
              Volver a Tareas
            </EnlaceBoton>
          </div>
        </section>
        {resultados.some((r) => !r.correcta) && (
          <section aria-labelledby="titulo-fallos" className="mt-8">
            <h2 id="titulo-fallos" className="font-display text-[1.25rem] font-semibold">
              Para la próxima
            </h2>
            <ul className="mt-3 divide-y divide-linea overflow-hidden rounded-2xl bg-tarjeta shadow-plana">
              {resultados
                .filter((r) => !r.correcta)
                .map((r) => (
                  <li key={r.item.id} className="px-4 py-3">
                    <p className="font-medium">{resumenEjercicio(r.item)}</p>
                    <p className="text-[0.9rem] text-tinta-suave">Respuesta: {r.item.respuesta}</p>
                  </li>
                ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[64rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
      <Link href="/tareas" className="inline-flex items-center gap-1.5 text-[0.92rem] font-medium text-tinta-suave hover:text-tinta">
        <Icono nombre="flecha-izq" tamano={16} /> Tareas
      </Link>

      <section className="mt-4 grid grid-cols-1 overflow-hidden rounded-3xl bg-tarjeta shadow-suave sm:grid-cols-[8rem_minmax(0,1fr)]">
        <div
          className={unir(
            "flex items-center justify-center gap-3 border-b border-dashed border-tinta/10 px-4 py-5 text-center sm:flex-col sm:gap-0 sm:border-b-0 sm:border-r",
            cumplida
              ? "bg-menta-claro text-menta-hondo"
              : estado === "vencida"
                ? "bg-papel text-tinta-tenue"
                : estado === "hoy"
                  ? "bg-coral-claro text-coral-hondo"
                  : estado === "pronto"
                    ? "bg-sol-claro"
                    : "bg-cobalto-claro text-cobalto-hondo"
          )}
        >
          <span className="numeros font-display text-[2.8rem] font-semibold leading-none tracking-[-0.04em]">{dia}</span>
          <span className="rotulo mt-1">{mes}</span>
        </div>
        <div className="p-6 sm:p-8">
          <p className="text-[0.92rem] font-medium text-tinta-suave">De {t.docente}</p>
          <h1 className="ancho-85 mt-1 text-[clamp(1.76rem,3vw,2.11rem)] font-semibold leading-[1.02]">{t.titulo}</h1>
          <p className="mt-2 text-tinta-suave">
            Entrega: {formatearLimite(t.fechaLimite)} (hora de Colombia).{" "}
            <span className="font-semibold text-tinta">{cumplida ? "Meta cumplida." : textoUrgencia(t.fechaLimite, reloj) + "."}</span>
          </p>
          {t.instrucciones && (
            <blockquote className="mt-4 border-l-2 border-cobalto/40 pl-4 leading-relaxed text-tinta-suave">{t.instrucciones}</blockquote>
          )}

          <div className="mt-5 flex items-center gap-3">
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-papel-hondo/70" aria-hidden>
              <span
                className={unir("block h-full rounded-full", cumplida ? "bg-menta" : "bg-cobalto")}
                style={{ width: `${Math.min(100, (aciertos / t.meta) * 100)}%` }}
              />
            </span>
            <span className="numeros shrink-0 text-[0.92rem] font-semibold">
              {Math.min(aciertos, t.meta)} de {t.meta} aciertos
            </span>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {ejercicios.length > 0 && (
              <Boton tono={cumplida ? "papel" : "tinta"} tamano="lg" icono="play" onClick={empezar} disabled={cola.length>0 || estado === "vencida"}>
                {cumplida && pendientes.length === 0
                  ? "Repasar la tarea"
                  : aciertos > 0 || Object.keys(t.respuestas).length > 0
                    ? "Seguir"
                    : "Empezar"}
              </Boton>
            )}
            <p className="numeros text-[0.95rem] text-tinta-suave">
              {pendientes.length > 0
                ? `${pendientes.length} por resolver, de a ${PREGUNTAS_POR_RONDA} por ronda.`
                : "Resolviste todos los ejercicios."}
            </p>
          </div>
          {estadoSync}
          {error && <p role="alert" className="mt-3 text-error-hondo">{error}</p>}
          {faltanEnBanco > 0 && (
            <p className="mt-3 text-[0.9rem] text-tinta-suave">
              {faltanEnBanco === 1 ? "Un ejercicio ya no está" : `${faltanEnBanco} ejercicios ya no están`} en el banco de práctica
              {posibles < t.meta ? ". Pide al docente que actualice la tarea: la meta ya no es alcanzable." : ". Los ejercicios disponibles siguen contando."}
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="titulo-ejercicios" className="mt-10">
        <h2 id="titulo-ejercicios" className="font-display text-[1.25rem] font-semibold">
          Ejercicios de la tarea
        </h2>
        <ol className="mt-3 divide-y divide-linea overflow-hidden rounded-2xl bg-tarjeta shadow-plana">
          {ejercicios.map((item, i) => {
            const clave = claveEjercicio({ habilidad: item.habilidad, item: item.id });
            const respondida = clave in t.respuestas;
            const bien = t.respuestas[clave] === true;
            const enCola = cola.some(p=>p.clave===clave);
            return (
              <li key={clave} style={estiloHabilidad(item.habilidad)} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <span className="numeros w-6 shrink-0 text-right text-[0.9rem] text-tinta-tenue">{i + 1}</span>
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-(--h) text-(--h-texto)" title={INFO_HABILIDAD[item.habilidad].nombre}>
                  <Icono nombre={COLOR_HABILIDAD[item.habilidad].icono} tamano={18} titulo={INFO_HABILIDAD[item.habilidad].nombre} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{resumenEjercicio(item)}</span>
                  <span className="block text-[0.82rem] text-tinta-tenue">{NOMBRE_MODO[item.modo]}</span>
                </span>
                <span
                  className={unir(
                    "shrink-0 rounded-md px-2 py-0.5 text-[0.78rem] font-medium",
                    bien ? "bg-menta-claro text-menta-hondo" : respondida ? "bg-coral-claro text-coral-hondo" : "bg-papel text-tinta-tenue"
                  )}
                >
                  {bien ? "Bien" : enCola ? "Guardando" : respondida ? "Repetir" : "Pendiente"}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

