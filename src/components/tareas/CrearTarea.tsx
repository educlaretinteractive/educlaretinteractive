"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { Boton } from "../Boton";
import { Icono } from "../Icono";
import { Aviso, CAMPO, ETIQUETA, mensajeError, type AvisoPanel } from "../docente/comun";
import { COLOR_HABILIDAD, estiloHabilidad } from "../practica/estiloHabilidad";
import { etiquetaSalon } from "@/lib/codigosAcceso";
import {
  HABILIDADES,
  INFO_HABILIDAD,
  NIVELES,
  itemsDelNivel,
  sugerirRefuerzo,
  itemPorId,
  type Habilidad,
  type ItemPractica,
  type ModoItem,
} from "@/lib/practicaHabilidades";
import { ahoraMs } from "@/lib/ranked";
import {
  MAX_EJERCICIOS_TAREA,
  claveEjercicio,
  conteoPorHabilidad,
  crearTarea,
  diaColombiaIso,
  formatearLimite,
  instanteColombia,
  opcionesDestino,
  type DestinoTarea,
  type RefEjercicio,
  type SalonDestino,
} from "@/lib/tareas";
import { unir } from "@/lib/tema";

const POR_PAGINA = 30;

export const NOMBRE_MODO: Record<ModoItem, string> = {
  elegir: "Opción múltiple",
  escribir: "Escribir",
  ordenar: "Ordenar",
  hablar: "Hablar",
};

/** Lo que el docente ve de cada ejercicio para reconocerlo. */
export function resumenEjercicio(item: ItemPractica): string {
  if (item.lectura && !item.enunciado) return `${item.lectura.titulo}: ${item.consigna}`;
  if (item.enunciado) return item.enunciado;
  if (item.audio) return `Audio: “${item.audio}”`;
  return item.consigna;
}

function coincide(item: ItemPractica, filtro: string): boolean {
  if (!filtro) return true;
  const texto = [item.consigna, item.enunciado, item.audio, item.respuesta, item.lectura?.titulo]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return texto.includes(filtro);
}

export function CrearTarea({ alCrear }: { alCrear: (titulo: string) => void }) {
  // Paso 1: ejercicios
  const [habilidad, setHabilidad] = useState<Habilidad>("listening");
  const [nivel, setNivel] = useState(1);
  const [busqueda, setBusqueda] = useState("");
  const [paginas, setPaginas] = useState(1);
  const [lote, setLote] = useState(10);
  const [dificultadRapida,setDificultadRapida]=useState("todas");
  const [seleccion, setSeleccion] = useState<RefEjercicio[]>([]);

  // Paso 2: destino
  const [salones, setSalones] = useState<SalonDestino[] | null | undefined>(undefined);
  const [destino, setDestino] = useState<DestinoTarea>("salon");
  const [salonId, setSalonId] = useState("");
  const [grado, setGrado] = useState<number | "">("");
  const [estudiantes, setEstudiantes] = useState<Set<string>>(() => new Set());

  // Paso 3: detalles
  const [titulo, setTitulo] = useState("");
  const [instrucciones, setInstrucciones] = useState("");
  const [fecha, setFecha] = useState(() => diaColombiaIso(ahoraMs() + 7 * 86_400_000));
  const [hora, setHora] = useState("23:59");
  const [metaManual, setMetaManual] = useState<number | null>(null);

  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<AvisoPanel | null>(null);

  useEffect(() => {
    const tema=new URLSearchParams(window.location.search).get("refuerzo");
    if(tema) {
      setTitulo("Refuerzo: "+tema.slice(0,80));
      setInstrucciones("Practica los ejercicios seleccionados para reforzar "+tema.slice(0,80)+".");
      const sugerencias=sugerirRefuerzo(tema);
      setSeleccion(sugerencias.map(x=>({habilidad:x.habilidad,item:x.id})));
      if(sugerencias[0]){setNivel(sugerencias[0].nivel);setHabilidad(sugerencias[0].habilidad);}
      setAviso({ok:!!sugerencias.length,texto:sugerencias.length?"Revisa los ejercicios sugeridos antes de asignar.":"No encontramos ejercicios para este tema. Selecciónalos manualmente."});

    }
  },[]);
  useEffect(() => {
    let activo = true;
    opcionesDestino()
      .then((s) => {
        if (!activo) return;
        setSalones(s);
        if (s.length > 0) {
          setSalonId(s[0].id);
          setGrado(s[0].grado);
        }
      })
      .catch(() => {
        if (activo) setSalones(null);
      });
    return () => {
      activo = false;
    };
  }, []);

  const elegidos = useMemo(() => new Set(seleccion.map(claveEjercicio)), [seleccion]);
  const filtro = busqueda.trim().toLowerCase();
  const banco = useMemo(() => itemsDelNivel(habilidad, nivel), [habilidad, nivel]);
  const visibles = useMemo(() => banco.filter((i) => coincide(i, filtro)), [banco, filtro]);
  const mostrados = visibles.slice(0, paginas * POR_PAGINA);
  const libres = MAX_EJERCICIOS_TAREA - seleccion.length;
  const grados = useMemo(() => [...new Set((salones ?? []).map((s) => s.grado))].sort((a, b) => a - b), [salones]);
  const meta = seleccion.length === 0 ? 0 : Math.min(seleccion.length, Math.max(1, metaManual ?? seleccion.length));
  const instante = fecha && hora ? instanteColombia(fecha, hora) : "";

  function cambiarBanco(h: Habilidad, n: number) {
    setHabilidad(h);
    setNivel(n);
    setPaginas(1);
  }

  function alternar(item: ItemPractica) {
    const clave = claveEjercicio({ habilidad: item.habilidad, item: item.id });
    if (elegidos.has(clave)) {
      setSeleccion((s) => s.filter((r) => claveEjercicio(r) !== clave));
    } else if (libres > 0) {
      setSeleccion((s) => [...s, { habilidad: item.habilidad, item: item.id }]);
    }
  }

  function agregarLote() {
    const disponibles = visibles.filter((i) => !elegidos.has(claveEjercicio({ habilidad: i.habilidad, item: i.id })));
    const cantidad = Math.min(lote, libres, disponibles.length);
    if (cantidad <= 0) return;
    const mezcla = [...disponibles];
    for (let i = mezcla.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [mezcla[i], mezcla[j]] = [mezcla[j], mezcla[i]];
    }
    const nuevos = mezcla
      .slice(0, cantidad)
      .sort((a, b) => a.dificultad - b.dificultad)
      .map((i) => ({ habilidad: i.habilidad, item: i.id }));
    setSeleccion((s) => [...s, ...nuevos]);
  }

  function generarMixta() {
    const candidatos=HABILIDADES.map(h=>itemsDelNivel(h,nivel).filter(i=>coincide(i,filtro)&&!elegidos.has(claveEjercicio({habilidad:i.habilidad,item:i.id}))&&(dificultadRapida==="todas"||i.dificultad===Number(dificultadRapida))));
    for(const lista of candidatos) for(let i=lista.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[lista[i],lista[j]]=[lista[j],lista[i]];}
    const nuevos:RefEjercicio[]=[];
    while(nuevos.length<Math.min(lote,libres)&&candidatos.some(l=>l.length)){
      for(const lista of candidatos){const item=lista.pop();if(item&&nuevos.length<Math.min(lote,libres))nuevos.push({habilidad:item.habilidad,item:item.id});}
    }
    if(!nuevos.length){setAviso({ok:false,texto:"No hay ejercicios disponibles con esos filtros."});return;}
    setSeleccion(s=>[...s,...nuevos]);
    if(!titulo.trim())setTitulo(filtro?"Refuerzo: "+busqueda.trim():"Práctica mixta "+NIVELES[nivel-1].etiqueta);
  }

  function quitarDeEsteBanco() {
    const delBanco = new Set(banco.map((i) => claveEjercicio({ habilidad: i.habilidad, item: i.id })));
    setSeleccion((s) => s.filter((r) => !delBanco.has(claveEjercicio(r))));
  }

  function alternarEstudiante(id: string) {
    setEstudiantes((actual) => {
      const nuevo = new Set(actual);
      if (nuevo.has(id)) nuevo.delete(id);
      else nuevo.add(id);
      return nuevo;
    });
  }

  function alternarSalonCompleto(salon: SalonDestino) {
    const todos = salon.estudiantes.every((e) => estudiantes.has(e.id));
    setEstudiantes((actual) => {
      const nuevo = new Set(actual);
      for (const e of salon.estudiantes) {
        if (todos) nuevo.delete(e.id);
        else nuevo.add(e.id);
      }
      return nuevo;
    });
  }

  function falta(): string | null {
    if (seleccion.length === 0) return "Elige al menos un ejercicio.";
    if (!salones || salones.length === 0) return "Necesitas al menos un salón asignado.";
    if (destino === "salon" && !salonId) return "Elige el salón.";
    if (destino === "grado" && grado === "") return "Elige el grado.";
    if (destino === "estudiantes" && estudiantes.size === 0) return "Elige al menos un estudiante.";
    if (titulo.trim().length < 3) return "Escribe un título para la tarea.";
    if (!fecha || !hora) return "Elige la fecha y la hora límite.";
    if (new Date(instante).getTime() <= ahoraMs()) return "La fecha límite ya pasó. Elige una futura.";
    return null;
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const motivo = falta();
    if (motivo) {
      setAviso({ ok: false, texto: motivo });
      return;
    }
    setEnviando(true);
    setAviso(null);
    try {
      await crearTarea({
        titulo,
        instrucciones,
        items: seleccion,
        meta,
        fechaLimite: instante,
        destino,
        salonId,
        grado: grado === "" ? undefined : grado,
        estudiantes: [...estudiantes],
      });
      const asignada = titulo.trim();
      setSeleccion([]);
      setTitulo("");
      setInstrucciones("");
      setMetaManual(null);
      setEstudiantes(new Set());
      alCrear(asignada);
    } catch (err) {
      setAviso({ ok: false, texto: mensajeError(err) });
    } finally {
      setEnviando(false);
    }
  }

  const motivo = falta();
  const salonElegido = salones?.find((s) => s.id === salonId);
  const textoDestino =
    destino === "salon"
      ? salonElegido
        ? `Salón ${etiquetaSalon(salonElegido.grado, salonElegido.letra)}, ${salonElegido.estudiantes.length} estudiantes`
        : "Sin salón"
      : destino === "grado"
        ? grado === ""
          ? "Sin grado"
          : `Todo ${grado}°, ${(salones ?? []).filter((s) => s.grado === grado).reduce((n, s) => n + s.estudiantes.length, 0)} estudiantes`
        : `${estudiantes.size} ${estudiantes.size === 1 ? "estudiante" : "estudiantes"}`;

  return (
    <form onSubmit={enviar} className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_24rem]" noValidate>
      <div className="flex min-w-0 flex-col gap-8">
        {/* ── 1. Ejercicios ─────────────────────────────── */}
        <Paso numero={1} titulo="Elige los ejercicios" detalle="Del banco de Práctica. Puedes mezclar habilidades y niveles.">
          <div role="radiogroup" aria-label="Habilidad" className="flex flex-wrap gap-2">
            {HABILIDADES.map((h) => {
              const activo = h === habilidad;
              const enTarea = seleccion.filter((r) => r.habilidad === h).length;
              return (
                <button
                  key={h}
                  type="button"
                  role="radio"
                  aria-checked={activo}
                  onClick={() => cambiarBanco(h, nivel)}
                  style={estiloHabilidad(h)}
                  className={unir(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 font-display font-bold transition-colors",
                    activo ? "bg-(--h) text-(--h-texto) shadow-plana" : "bg-papel hover:bg-(--h-claro)"
                  )}
                >
                  <Icono nombre={COLOR_HABILIDAD[h].icono} tamano={18} />
                  {INFO_HABILIDAD[h].nombre}
                  {enTarea > 0 && (
                    <span className={unir("numeros rounded-full px-2 text-[0.8rem]", activo ? "bg-black/15" : "bg-(--h) text-(--h-texto)")}>
                      {enTarea}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Nivel">
            {NIVELES.map((n) => {
              const activo = n.numero === nivel;
              return (
                <button
                  key={n.numero}
                  type="button"
                  role="radio"
                  aria-checked={activo}
                  onClick={() => cambiarBanco(habilidad, n.numero)}
                  className={unir(
                    "rounded-xl px-3 py-1.5 text-left font-bold",
                    activo ? "bg-tinta text-white" : "bg-papel text-tinta-suave hover:text-tinta"
                  )}
                >
                  <span className="font-display">{n.etiqueta}</span>
                  <span className="ml-1.5 text-[0.85rem] font-semibold opacity-80">{n.nombre}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <label htmlFor="buscar-ejercicio" className="sr-only">
                Buscar ejercicios
              </label>
              <input
                id="buscar-ejercicio"
                type="search"
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value);
                  setPaginas(1);
                }}
                placeholder="Buscar por palabra, frase o respuesta"
                className={CAMPO}
              />
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-papel px-3 py-2">
              <label htmlFor="lote" className="text-[0.95rem] font-bold">
                Añadir
              </label>
              <input
                id="lote"
                type="number"
                min={1}
                max={MAX_EJERCICIOS_TAREA}
                value={lote}
                onChange={(e) => setLote(Math.max(1, Math.min(MAX_EJERCICIOS_TAREA, Number(e.target.value) || 1)))}
                className="numeros w-16 rounded-xl bg-tarjeta px-2 py-1.5 text-center font-bold shadow-plana outline-none focus:ring-[3px] focus:ring-cobalto"
              />
              <Boton type="button" tono="tinta" tamano="sm" onClick={agregarLote} disabled={libres === 0 || visibles.length === 0}>
                al azar
              </Boton>
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-papel p-4">
            <h3 className="font-semibold">Selección automática equilibrada</h3>
            <p className="mt-1 text-sm text-tinta-suave">Usa el nivel, la cantidad y la búsqueda que elegiste. Mezcla las cinco habilidades disponibles.</p>
            <label className="mt-3 block">Dificultad<select className={CAMPO} value={dificultadRapida} onChange={e=>setDificultadRapida(e.target.value)}><option value="todas">Todas</option><option value="1">Básica</option><option value="2">Intermedia</option><option value="3">Avanzada</option></select></label>
            <Boton type="button" tono="tinta" tamano="sm" className="mt-3" disabled={libres===0} onClick={generarMixta}>Añadir selección mixta</Boton>
          </div>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 text-[0.95rem]">
            <p className="numeros text-tinta-suave" aria-live="polite">
              {visibles.length} ejercicios en {INFO_HABILIDAD[habilidad].nombre} {NIVELES[nivel - 1].etiqueta}
              {filtro ? " con esa búsqueda" : ""}
            </p>
            {seleccion.some((r) => banco.some((i) => i.id === r.item && i.habilidad === r.habilidad)) && (
              <button type="button" onClick={quitarDeEsteBanco} className="font-bold text-coral-hondo underline underline-offset-4">
                Quitar los de este nivel
              </button>
            )}
          </div>

          {visibles.length === 0 ? (
            <p className="mt-3 rounded-2xl bg-papel px-4 py-3">No hay ejercicios con esa búsqueda. Prueba con otra palabra.</p>
          ) : (
            <ul className="mt-3 divide-y divide-papel-hondo overflow-hidden rounded-2xl bg-papel/60" style={estiloHabilidad(habilidad)}>
              {mostrados.map((item) => {
                const clave = claveEjercicio({ habilidad: item.habilidad, item: item.id });
                const marcado = elegidos.has(clave);
                const bloqueado = !marcado && libres === 0;
                return (
                  <li key={item.id}>
                    <label
                      className={unir(
                        "flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors",
                        marcado ? "bg-(--h-claro)" : "hover:bg-tarjeta",
                        bloqueado && "cursor-not-allowed opacity-50"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={marcado}
                        disabled={bloqueado}
                        onChange={() => alternar(item)}
                        className="mt-1 size-5 shrink-0 accent-tinta"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold leading-snug">{resumenEjercicio(item)}</span>
                        <span className="mt-0.5 block text-[0.88rem] text-tinta-suave">
                          {NOMBRE_MODO[item.modo]}. {item.consigna}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
          {mostrados.length < visibles.length && (
            <button
              type="button"
              onClick={() => setPaginas((p) => p + 1)}
              className="mt-3 font-bold text-cobalto underline underline-offset-4"
            >
              Ver {Math.min(POR_PAGINA, visibles.length - mostrados.length)} más
            </button>
          )}
        </Paso>

        {/* ── 2. Destino ────────────────────────────────── */}
        <Paso numero={2} titulo="Para quién es" detalle="Solo aparecen tus salones y sus estudiantes.">
          {salones === undefined ? (
            <p role="status" className="text-tinta-suave">
              Cargando tus salones…
            </p>
          ) : salones === null ? (
            <p role="alert" className="font-bold text-error-hondo">
              No pudimos cargar tus salones. Recarga la página.
            </p>
          ) : salones.length === 0 ? (
            <p className="rounded-2xl bg-sol-claro px-4 py-3">
              Aún no tienes salones asignados. Adscríbete a uno en{" "}
              <Link href="/docente" className="font-bold underline underline-offset-4">
                Panel, Salones y códigos
              </Link>{" "}
              y vuelve aquí.
            </p>
          ) : (
            <>
              <div role="radiogroup" aria-label="Destino" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(
                  [
                    ["salon", "Un salón", "grupo"],
                    ["grado", "Todo un grado", "ranking"],
                    ["estudiantes", "Estudiantes concretos", "usuario"],
                  ] as const
                ).map(([id, nombre, icono]) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={destino === id}
                    onClick={() => setDestino(id)}
                    className={unir(
                      "flex items-center gap-3 rounded-2xl px-4 py-3 text-left font-display font-bold",
                      destino === id ? "bg-cobalto text-white shadow-plana" : "bg-papel hover:bg-papel-hondo"
                    )}
                  >
                    <Icono nombre={icono} tamano={22} />
                    {nombre}
                  </button>
                ))}
              </div>

              {destino === "salon" && (
                <div className="mt-4 max-w-sm">
                  <label htmlFor="salon-destino" className={ETIQUETA}>
                    Salón
                  </label>
                  <select id="salon-destino" value={salonId} onChange={(e) => setSalonId(e.target.value)} className={CAMPO}>
                    {salones.map((s) => (
                      <option key={s.id} value={s.id}>
                        {etiquetaSalon(s.grado, s.letra)} ({s.estudiantes.length} estudiantes)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {destino === "grado" && (
                <div className="mt-4 max-w-sm">
                  <label htmlFor="grado-destino" className={ETIQUETA}>
                    Grado
                  </label>
                  <select
                    id="grado-destino"
                    value={grado}
                    onChange={(e) => setGrado(e.target.value === "" ? "" : Number(e.target.value))}
                    className={CAMPO}
                  >
                    {grados.map((g) => (
                      <option key={g} value={g}>
                        {g}° (salones {salones.filter((s) => s.grado === g).map((s) => s.letra).join(", ")})
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-[0.9rem] text-tinta-suave">Llega a todos los estudiantes de ese grado.</p>
                </div>
              )}

              {destino === "estudiantes" && (
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {salones.map((s) => {
                    const todos = s.estudiantes.length > 0 && s.estudiantes.every((e) => estudiantes.has(e.id));
                    return (
                      <fieldset key={s.id} className="rounded-2xl bg-papel/70 p-4">
                        <legend className="sr-only">Estudiantes de {etiquetaSalon(s.grado, s.letra)}</legend>
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-display text-lg font-semibold">{etiquetaSalon(s.grado, s.letra)}</p>
                          {s.estudiantes.length > 0 && (
                            <button
                              type="button"
                              onClick={() => alternarSalonCompleto(s)}
                              className="text-[0.9rem] font-bold text-cobalto underline underline-offset-4"
                            >
                              {todos ? "Quitar a todos" : "Elegir a todos"}
                            </button>
                          )}
                        </div>
                        {s.estudiantes.length === 0 ? (
                          <p className="mt-2 text-[0.95rem] text-tinta-suave">Aún no hay estudiantes inscritos.</p>
                        ) : (
                          <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto pr-1">
                            {s.estudiantes.map((e) => (
                              <li key={e.id}>
                                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-tarjeta">
                                  <input
                                    type="checkbox"
                                    checked={estudiantes.has(e.id)}
                                    onChange={() => alternarEstudiante(e.id)}
                                    className="size-4.5 accent-cobalto"
                                  />
                                  <span className="truncate">{e.nombre}</span>
                                </label>
                              </li>
                            ))}
                          </ul>
                        )}
                      </fieldset>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </Paso>

        {/* ── 3. Detalles ───────────────────────────────── */}
        <Paso numero={3} titulo="Título, fecha y meta">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label htmlFor="titulo-tarea" className={ETIQUETA}>
                Título
              </label>
              <input
                id="titulo-tarea"
                value={titulo}
                maxLength={90}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej.: Escucha y saludos de la unidad 2"
                className={CAMPO}
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="instrucciones-tarea" className={ETIQUETA}>
                Instrucciones <span className="font-sans text-[0.9rem] font-normal text-tinta-suave">(opcional)</span>
              </label>
              <textarea
                id="instrucciones-tarea"
                value={instrucciones}
                maxLength={600}
                rows={3}
                onChange={(e) => setInstrucciones(e.target.value)}
                placeholder="Qué esperas, cómo hacerla o qué repasar antes."
                className={unir(CAMPO, "resize-y")}
              />
            </div>
            <div>
              <span className={ETIQUETA} id="etiqueta-limite">
                Fecha límite
              </span>
              <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-2" role="group" aria-labelledby="etiqueta-limite">
                <label htmlFor="fecha-limite" className="sr-only">
                  Día
                </label>
                <input
                  id="fecha-limite"
                  type="date"
                  value={fecha}
                  min={diaColombiaIso(ahoraMs())}
                  onChange={(e) => setFecha(e.target.value)}
                  className={CAMPO}
                />
                <label htmlFor="hora-limite" className="sr-only">
                  Hora
                </label>
                <input id="hora-limite" type="time" value={hora} onChange={(e) => setHora(e.target.value)} className={CAMPO} />
              </div>
              <p className="mt-1.5 text-[0.9rem] text-tinta-suave">Hora de Colombia.</p>
            </div>
            <div>
              <label htmlFor="meta-tarea" className={ETIQUETA}>
                Meta de aciertos
              </label>
              <input
                id="meta-tarea"
                type="number"
                min={1}
                max={Math.max(1, seleccion.length)}
                value={seleccion.length === 0 ? "" : meta}
                disabled={seleccion.length === 0}
                onChange={(e) => setMetaManual(Number(e.target.value) || 1)}
                className={unir(CAMPO, "numeros")}
              />
              <p className="mt-1.5 text-[0.9rem] text-tinta-suave">
                {seleccion.length === 0
                  ? "Primero elige ejercicios."
                  : `La tarea queda cumplida al acertar ${meta} de ${seleccion.length}.`}
              </p>
            </div>
          </div>
        </Paso>
      </div>

      {/* ── Resumen ─────────────────────────────────────── */}
      <aside aria-labelledby="titulo-resumen" className="xl:sticky xl:top-6 xl:self-start">
        <div className="relative overflow-hidden rounded-3xl bg-noche p-6 text-white sm:p-7">
          <h2 id="titulo-resumen" className="relative z-[2] font-display text-[1.6rem] font-semibold leading-tight">
            {titulo.trim() || "Tu tarea"}
          </h2>
          <p className="numeros relative z-[2] mt-1 text-white/75">
            {seleccion.length} de {MAX_EJERCICIOS_TAREA} ejercicios
          </p>

          {seleccion.length > 0 && (
            <ul className="relative z-[2] mt-4 flex flex-wrap gap-2">
              {conteoPorHabilidad(seleccion).map(([h, n]) => (
                <li
                  key={h}
                  style={estiloHabilidad(h)}
                  className="numeros inline-flex items-center gap-1.5 rounded-full bg-(--h) px-3 py-1 text-[0.9rem] font-bold text-(--h-texto)"
                >
                  <Icono nombre={COLOR_HABILIDAD[h].icono} tamano={15} />
                  {INFO_HABILIDAD[h].nombre} {n}
                </li>
              ))}
            </ul>
          )}

          {seleccion.length === 0 ? (
            <p className="relative z-[2] mt-4 rounded-2xl bg-white/10 px-4 py-3 text-[0.95rem] text-white/85">
              Marca ejercicios en la lista o añade un lote al azar. Aparecen aquí en el orden en que los resolverán.
            </p>
          ) : (
            <ol className="relative z-[2] mt-4 max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {seleccion.map((r, i) => {
                const item = itemPorId(r.habilidad, r.item);
                return (
                  <li key={claveEjercicio(r)} style={estiloHabilidad(r.habilidad)} className="flex items-start gap-2 rounded-xl bg-white/8 px-3 py-2">
                    <span className="numeros mt-0.5 w-5 shrink-0 text-right text-[0.8rem] text-white/60">{i + 1}</span>
                    <span aria-hidden className="mt-1.5 size-2.5 shrink-0 rounded-full bg-(--h)" />
                    <span className="min-w-0 flex-1 text-[0.92rem] leading-snug">{item ? resumenEjercicio(item) : r.item}</span>
                    <button
                      type="button"
                      onClick={() => setSeleccion((s) => s.filter((x) => claveEjercicio(x) !== claveEjercicio(r)))}
                      className="grid size-6 shrink-0 place-items-center rounded-full text-white/70 hover:bg-white/15 hover:text-white"
                      aria-label={`Quitar ejercicio ${i + 1}`}
                    >
                      <Icono nombre="x" tamano={14} />
                    </button>
                  </li>
                );
              })}
            </ol>
          )}

          <dl className="relative z-[2] mt-5 space-y-2.5 border-t border-white/15 pt-4 text-[0.95rem]">
            <Dato termino="Para">{salones && salones.length > 0 ? textoDestino : "Sin salones"}</Dato>
            <Dato termino="Entrega">{instante ? formatearLimite(instante) : "Sin fecha"}</Dato>
            <Dato termino="Meta">{seleccion.length ? `${meta} aciertos de ${seleccion.length}` : "Sin ejercicios"}</Dato>
          </dl>

          <div className="relative z-[2] mt-5">
            <Boton type="submit" tono="sol" tamano="lg" ancho icono="calendario" disabled={enviando || motivo !== null}>
              {enviando ? "Asignando…" : "Asignar tarea"}
            </Boton>
            {motivo && !enviando && <p className="mt-2.5 text-[0.92rem] text-white/75">{motivo}</p>}
          </div>
        </div>
        <Aviso aviso={aviso} className="mt-4" />
      </aside>
    </form>
  );
}

function Paso({ numero, titulo, detalle, children }: { numero: number; titulo: string; detalle?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`paso-${numero}`} className="rounded-3xl bg-tarjeta p-5 shadow-plana sm:p-7">
      <div className="mb-5 flex items-start gap-4">
        <span aria-hidden className="numeros grid size-11 shrink-0 place-items-center rounded-2xl bg-tinta font-display text-xl font-semibold text-white">
          {numero}
        </span>
        <div>
          <h2 id={`paso-${numero}`} className="font-display text-[1.6rem] font-semibold leading-tight">
            {titulo}
          </h2>
          {detalle && <p className="text-tinta-suave">{detalle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Dato({ termino, children }: { termino: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2">
      <dt className="font-bold text-white/60">{termino}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  );
}



