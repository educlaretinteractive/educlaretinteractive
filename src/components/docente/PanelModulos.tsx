"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Boton } from "../Boton";
import { Icono } from "../Icono";
import { Aviso, CAMPO, ETIQUETA, mensajeError, type AvisoPanel } from "./comun";
import {
  crearEjercicio,
  crearModulo,
  eliminarModulo,
  formatearLimite,
  listarModulos,
  validarEjercicio,
  validarModulo,
  type NuevoEjercicio,
  type NuevoModulo,
} from "@/lib/modulos";
import { unir } from "@/lib/tema";
import { ETIQUETA_DIFICULTAD, ORDEN_DIFICULTAD, type Modulo, type TipoModulo } from "@/lib/types";

const MODULO_VACIO: NuevoModulo = {
  titulo: "",
  tema: "",
  tipo: "practica_libre",
  dificultad: "basico",
  limite: "",
};

const TIPOS: { valor: TipoModulo; nombre: string; detalle: string }[] = [
  { valor: "practica_libre", nombre: "Práctica libre", detalle: "Sin fecha. Sirve para practicar y no suma XP." },
  { valor: "tarea_semanal", nombre: "Tarea de la semana", detalle: "Con fecha límite. Suma XP y sale primero en Practicar." },
];

function ErrorCampo({ texto }: { texto?: string }) {
  if (!texto) return null;
  return <p className="mt-1 text-[0.9rem] font-bold text-error-hondo">{texto}</p>;
}

export function PanelModulos() {
  const [version, setVersion] = useState(0);
  const [datos, setDatos] = useState<{ version: number; modulos: Modulo[] | null } | null>(null);
  const [nuevo, setNuevo] = useState<NuevoModulo>(MODULO_VACIO);
  const [erroresModulo, setErroresModulo] = useState<Partial<Record<keyof NuevoModulo, string>>>({});
  const [ejModulo, setEjModulo] = useState("");
  const [pregunta, setPregunta] = useState("");
  const [opcionesTexto, setOpcionesTexto] = useState("");
  const [correcta, setCorrecta] = useState("");
  const [explicacion, setExplicacion] = useState("");
  const [xp, setXp] = useState(10);
  const [erroresEj, setErroresEj] = useState<Partial<Record<keyof NuevoEjercicio, string>>>({});
  const [borrando, setBorrando] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [aviso, setAviso] = useState<AvisoPanel | null>(null);

  useEffect(() => {
    let activo = true;
    void listarModulos().then((modulos) => {
      if (activo) setDatos({ version, modulos });
    });
    return () => {
      activo = false;
    };
  }, [version]);

  const modulos = useMemo(() => datos?.modulos ?? [], [datos]);
  const errorLista = datos !== null && datos.modulos === null;
  const opciones = useMemo(
    () => [...new Set(opcionesTexto.split("\n").map((s) => s.trim()).filter(Boolean))],
    [opcionesTexto]
  );
  const moduloElegido = modulos.some((m) => m.id === ejModulo) ? ejModulo : (modulos[0]?.id ?? "");
  const correctaValida = opciones.includes(correcta) ? correcta : "";

  async function ejecutar(accion: () => Promise<string>) {
    setAviso(null);
    setProcesando(true);
    try {
      setAviso({ ok: true, texto: await accion() });
      setVersion((v) => v + 1);
    } catch (err) {
      setAviso({ ok: false, texto: mensajeError(err) });
    } finally {
      setProcesando(false);
    }
  }

  function guardarModulo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const errores = validarModulo(nuevo);
    setErroresModulo(errores);
    if (Object.keys(errores).length > 0) return;
    void ejecutar(async () => {
      await crearModulo(nuevo);
      const titulo = nuevo.titulo.trim();
      setNuevo(MODULO_VACIO);
      return `Módulo «${titulo}» creado. Ahora agrégale ejercicios.`;
    });
  }

  function guardarEjercicio(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datosEj: NuevoEjercicio = {
      moduloId: moduloElegido,
      pregunta,
      opciones,
      correcta: correctaValida,
      explicacion,
      xp,
    };
    const errores = validarEjercicio(datosEj);
    setErroresEj(errores);
    if (Object.keys(errores).length > 0) return;
    void ejecutar(async () => {
      await crearEjercicio(datosEj);
      setPregunta("");
      setOpcionesTexto("");
      setCorrecta("");
      setExplicacion("");
      const titulo = modulos.find((m) => m.id === moduloElegido)?.titulo ?? "el módulo";
      return `Ejercicio agregado a «${titulo}».`;
    });
  }

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
      <section aria-labelledby="titulo-modulos">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="titulo-modulos" className="ancho-85 text-[clamp(1.9rem,3.6vw,2.8rem)] font-extrabold">
            Tus módulos
          </h2>
          <p className="numeros font-display text-xl font-bold text-tinta-suave">
            {modulos.length} {modulos.length === 1 ? "módulo" : "módulos"}
          </p>
        </div>
        <p className="mt-1 max-w-xl text-tinta-suave">
          Los estudiantes los ven en Practicar. Las tareas de la semana salen arriba hasta su fecha límite.
        </p>

        <Aviso aviso={aviso} className="mt-5" />

        {datos === null ? (
          <p className="mt-6 text-tinta-suave" role="status">
            Cargando los módulos…
          </p>
        ) : errorLista ? (
          <p role="alert" className="mt-6 rounded-2xl bg-error-claro px-5 py-4 font-bold text-error-hondo">
            No se pudieron cargar los módulos. Revisa tu conexión y recarga la página.
          </p>
        ) : modulos.length === 0 ? (
          <p className="mt-6 rounded-[1.6rem] bg-tarjeta px-6 py-8 text-[1.05rem] shadow-plana">
            Aún no hay módulos. Crea el primero con el formulario morado.
          </p>
        ) : (
          <ul className="mt-6 grid gap-3">
            {modulos.map((m) => {
              const tarea = m.tipo === "tarea_semanal";
              const confirmando = borrando === m.id;
              return (
                <li key={m.id} className="flex flex-col gap-4 rounded-[1.6rem] bg-tarjeta p-5 shadow-plana sm:flex-row sm:items-center">
                  <span
                    className={unir(
                      "grid size-14 shrink-0 place-items-center rounded-2xl",
                      tarea ? "rotate-[-4deg] bg-uva text-white" : "bg-menta"
                    )}
                    aria-hidden
                  >
                    <Icono nombre={tarea ? "calendario" : "hoja"} tamano={26} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-[1.25rem] font-extrabold leading-tight">{m.titulo}</p>
                    <p className="text-tinta-suave">{m.tema_gramatical}</p>
                    <p className="mt-2 flex flex-wrap gap-2 text-[0.85rem] font-bold">
                      <span className={unir("rounded-full px-3 py-1", tarea ? "bg-uva-claro" : "bg-menta-claro")}>
                        {tarea ? "Tarea de la semana" : "Práctica libre"}
                      </span>
                      <span className="rounded-full bg-papel px-3 py-1">{ETIQUETA_DIFICULTAD[m.nivel_dificultad]}</span>
                      {m.fecha_limite && (
                        <span className="rounded-full bg-sol-claro px-3 py-1">Hasta {formatearLimite(m.fecha_limite)}</span>
                      )}
                    </p>
                  </div>
                  {confirmando ? (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <span className="text-[0.9rem] font-bold">Se borran también sus ejercicios.</span>
                      <Boton
                        tono="error"
                        tamano="sm"
                        disabled={procesando}
                        onClick={() =>
                          void ejecutar(async () => {
                            await eliminarModulo(m.id);
                            setBorrando(null);
                            return `Módulo «${m.titulo}» eliminado.`;
                          })
                        }
                      >
                        Eliminar
                      </Boton>
                      <Boton tono="papel" tamano="sm" onClick={() => setBorrando(null)}>
                        Cancelar
                      </Boton>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setBorrando(m.id)}
                      className="grid size-11 shrink-0 place-items-center self-end rounded-xl text-error hover:bg-error-claro sm:self-auto"
                      aria-label={`Eliminar ${m.titulo}`}
                    >
                      <Icono nombre="basura" tamano={21} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="grid gap-8">
        <section aria-labelledby="titulo-nuevo-modulo" className="grano relative rounded-[2.2rem] bg-uva p-6 text-white shadow-alta sm:p-8">
          <h2 id="titulo-nuevo-modulo" className="ancho-85 relative z-[2] text-[1.9rem] font-extrabold leading-none">
            Nuevo módulo
          </h2>
          <form onSubmit={guardarModulo} className="relative z-[2] mt-5 grid gap-4" noValidate>
            <div>
              <label htmlFor="mod-titulo" className={ETIQUETA}>
                Título
              </label>
              <input
                id="mod-titulo"
                value={nuevo.titulo}
                onChange={(e) => setNuevo({ ...nuevo, titulo: e.target.value })}
                placeholder="Rutinas de la mañana"
                className={unir(CAMPO, "text-tinta")}
              />
              <ErrorCampo texto={erroresModulo.titulo} />
            </div>
            <div>
              <label htmlFor="mod-tema" className={ETIQUETA}>
                Tema gramatical
              </label>
              <input
                id="mod-tema"
                value={nuevo.tema}
                onChange={(e) => setNuevo({ ...nuevo, tema: e.target.value })}
                placeholder="Presente simple"
                className={unir(CAMPO, "text-tinta")}
              />
              <ErrorCampo texto={erroresModulo.tema} />
            </div>
            <fieldset>
              <legend className={ETIQUETA}>Tipo</legend>
              <div className="grid gap-2">
                {TIPOS.map((t) => (
                  <label
                    key={t.valor}
                    className={unir(
                      "cursor-pointer rounded-2xl px-4 py-3 transition-colors",
                      "has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white",
                      nuevo.tipo === t.valor ? "bg-white text-tinta" : "bg-white/12 hover:bg-white/20"
                    )}
                  >
                    <input
                      type="radio"
                      name="mod-tipo"
                      value={t.valor}
                      checked={nuevo.tipo === t.valor}
                      onChange={() => setNuevo({ ...nuevo, tipo: t.valor })}
                      className="sr-only"
                    />
                    <span className="block font-display font-bold">{t.nombre}</span>
                    <span className="block text-[0.9rem] opacity-80">{t.detalle}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="mod-dificultad" className={ETIQUETA}>
                  Dificultad
                </label>
                <select
                  id="mod-dificultad"
                  value={nuevo.dificultad}
                  onChange={(e) => setNuevo({ ...nuevo, dificultad: e.target.value as NuevoModulo["dificultad"] })}
                  className={unir(CAMPO, "text-tinta")}
                >
                  {ORDEN_DIFICULTAD.map((d) => (
                    <option key={d} value={d}>
                      {ETIQUETA_DIFICULTAD[d]}
                    </option>
                  ))}
                </select>
              </div>
              {nuevo.tipo === "tarea_semanal" && (
                <div>
                  <label htmlFor="mod-limite" className={ETIQUETA}>
                    Fecha límite
                  </label>
                  <input
                    id="mod-limite"
                    type="datetime-local"
                    value={nuevo.limite}
                    onChange={(e) => setNuevo({ ...nuevo, limite: e.target.value })}
                    className={unir(CAMPO, "text-tinta")}
                  />
                  <ErrorCampo texto={erroresModulo.limite} />
                </div>
              )}
            </div>
            <Boton tono="sol" tamano="lg" type="submit" icono="mas" disabled={procesando} className="w-fit">
              Crear módulo
            </Boton>
          </form>
        </section>

        <section aria-labelledby="titulo-nuevo-ejercicio" className="rounded-[2.2rem] bg-menta p-6 shadow-alta sm:p-8">
          <h2 id="titulo-nuevo-ejercicio" className="ancho-85 text-[1.9rem] font-extrabold leading-none">
            Nuevo ejercicio
          </h2>
          {modulos.length === 0 ? (
            <p className="mt-3">Primero crea un módulo; los ejercicios siempre van dentro de uno.</p>
          ) : (
            <form onSubmit={guardarEjercicio} className="mt-5 grid gap-4" noValidate>
              <div>
                <label htmlFor="ej-modulo" className={ETIQUETA}>
                  Módulo
                </label>
                <select
                  id="ej-modulo"
                  value={moduloElegido}
                  onChange={(e) => setEjModulo(e.target.value)}
                  className={CAMPO}
                >
                  {modulos.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.titulo}
                    </option>
                  ))}
                </select>
                <ErrorCampo texto={erroresEj.moduloId} />
              </div>
              <div>
                <label htmlFor="ej-pregunta" className={ETIQUETA}>
                  Pregunta
                </label>
                <textarea
                  id="ej-pregunta"
                  rows={2}
                  value={pregunta}
                  onChange={(e) => setPregunta(e.target.value)}
                  placeholder="She ___ to school every day."
                  className={unir(CAMPO, "resize-y")}
                />
                <ErrorCampo texto={erroresEj.pregunta} />
              </div>
              <div>
                <label htmlFor="ej-opciones" className={ETIQUETA}>
                  Opciones, una por línea
                </label>
                <textarea
                  id="ej-opciones"
                  rows={4}
                  value={opcionesTexto}
                  onChange={(e) => setOpcionesTexto(e.target.value)}
                  placeholder={"go\ngoes\ngoing\nwent"}
                  className={unir(CAMPO, "resize-y")}
                />
                <ErrorCampo texto={erroresEj.opciones} />
              </div>
              <fieldset>
                <legend className={ETIQUETA}>Respuesta correcta</legend>
                {opciones.length === 0 ? (
                  <p className="text-[0.95rem]">Escribe las opciones y aquí eliges la correcta.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {opciones.map((o) => (
                      <label
                        key={o}
                        className={unir(
                          "cursor-pointer rounded-xl px-4 py-2 font-bold transition-colors",
                          "has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cobalto",
                          correctaValida === o ? "bg-tinta text-white" : "bg-white/70 hover:bg-white"
                        )}
                      >
                        <input
                          type="radio"
                          name="ej-correcta"
                          value={o}
                          checked={correctaValida === o}
                          onChange={() => setCorrecta(o)}
                          className="sr-only"
                        />
                        {o}
                      </label>
                    ))}
                  </div>
                )}
                <ErrorCampo texto={erroresEj.correcta} />
              </fieldset>
              <div>
                <label htmlFor="ej-explicacion" className={ETIQUETA}>
                  Explicación si fallan
                </label>
                <textarea
                  id="ej-explicacion"
                  rows={2}
                  value={explicacion}
                  onChange={(e) => setExplicacion(e.target.value)}
                  placeholder="Con he, she e it el verbo lleva -s o -es."
                  className={unir(CAMPO, "resize-y")}
                />
                <ErrorCampo texto={erroresEj.explicacion} />
              </div>
              <div>
                <label htmlFor="ej-xp" className={ETIQUETA}>
                  XP por acertar
                </label>
                <input
                  id="ej-xp"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100}
                  value={xp}
                  onChange={(e) => setXp(Math.round(Number(e.target.value)))}
                  className={unir(CAMPO, "numeros w-28")}
                />
                <ErrorCampo texto={erroresEj.xp} />
              </div>
              <Boton tono="tinta" tamano="lg" type="submit" icono="mas" disabled={procesando} className="w-fit">
                Agregar ejercicio
              </Boton>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
