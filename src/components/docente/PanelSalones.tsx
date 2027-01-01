"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Boton } from "../Boton";
import { Icono } from "../Icono";
import { Aviso, CAMPO, ETIQUETA, formatearFecha, mensajeError, type AvisoPanel } from "./comun";
import {
  GRADOS,
  SECCIONES,
  asignarProfesorSalon,
  asignarmeSalon,
  etiquetaEstado,
  etiquetaSalon,
  generarCodigos,
  listarCodigosSalon,
  listarProfesoresSalon,
  regenerarCodigo,
  resumenSalones,
  revocarCodigo,
  type CodigoGenerado,
  type EstadoCodigo,
  type FilaCodigo,
  type LetraSeccion,
  type ProfesorSalon,
  type ResumenSalon,
} from "@/lib/codigosAcceso";
import { unir } from "@/lib/tema";

const TONO_ESTADO: Record<EstadoCodigo, string> = {
  disponible: "bg-sol-claro",
  usado: "bg-menta-claro",
  revocado: "bg-error-claro text-error-hondo",
  expirado: "bg-papel-hondo text-tinta-suave",
};

function escaparCsv(valor: string | number | null | undefined): string {
  const texto = String(valor ?? "");
  const seguro = /^[\s\uFEFF]*[=+\-@]/.test(texto) || /^[\t\r\n]/.test(texto) ? "'" + texto : texto;
  return `"${seguro.replace(/"/g, '""')}"`;
}

interface Datos {
  clave: string;
  resumen: ResumenSalon[];
  filas: FilaCodigo[];
  profesores: ProfesorSalon[];
  error: string | null;
}

interface Confirmacion {
  id: string;
  accion: "revocar" | "regenerar";
}

export function PanelSalones({ esAdmin }: { esAdmin: boolean }) {
  const [grado, setGrado] = useState<number>(6);
  const [letra, setLetra] = useState<LetraSeccion>("A");
  const [version, setVersion] = useState(0);
  const [datos, setDatos] = useState<Datos | null>(null);
  const [cantidad, setCantidad] = useState(1);
  const [nombreEstudiante, setNombreEstudiante] = useState("");
  const [correoReferencia, setCorreoReferencia] = useState("");
  const [nota, setNota] = useState("");
  const [correoDocente, setCorreoDocente] = useState("");
  const [generados, setGenerados] = useState<CodigoGenerado[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [confirmar, setConfirmar] = useState<Confirmacion | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [aviso, setAviso] = useState<AvisoPanel | null>(null);

  const salon = etiquetaSalon(grado, letra);
  const clave = `${salon}#${version}`;

  useEffect(() => {
    let activo = true;
    Promise.all([
      resumenSalones(),
      listarCodigosSalon(grado, letra),
      listarProfesoresSalon(grado, letra).catch(() => [] as ProfesorSalon[]),
    ])
      .then(([resumen, filas, profesores]) => {
        if (!activo) return;
        setDatos({ clave, resumen, filas, profesores, error: null });
        if (!esAdmin && resumen.length && !resumen.some((s) => s.grado === grado && s.letra === letra)) {
          setGrado(resumen[0].grado);
          setLetra(resumen[0].letra);
        }
      })
      .catch((err: unknown) => {
        if (activo) {
          setDatos((previo) => ({
            clave,
            resumen: previo?.resumen ?? [],
            filas: [],
            profesores: [],
            error: mensajeError(err),
          }));
        }
      });
    return () => {
      activo = false;
    };
  }, [grado, letra, clave, esAdmin]);

  const cargando = datos?.clave !== clave;
  const resumen = datos?.resumen ?? [];
  const filas = useMemo(() => (datos && datos.clave === clave ? datos.filas : []), [datos, clave]);
  const profesores = datos && datos.clave === clave ? datos.profesores : [];
  const seleccionado = resumen.find((s) => s.grado === grado && s.letra === letra);
  const gradosDisponibles = esAdmin ? GRADOS : [...new Set(resumen.map((s) => s.grado))];
  const seccionesDisponibles = esAdmin ? SECCIONES : resumen.filter((s) => s.grado === grado).map((s) => s.letra);

  const filasVisibles = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return filas;
    return filas.filter((f) =>
      [f.codigo, f.nombre_estudiante, f.nombre_usuario, f.correo_usuario, f.correo_referencia].some((v) =>
        v?.toLowerCase().includes(texto)
      )
    );
  }, [filas, busqueda]);

  function elegirSalon(g: number, l: LetraSeccion) {
    setGrado(g);
    setLetra(l);
    setConfirmar(null);
    setBusqueda("");
  }

  async function ejecutar(accion: () => Promise<string>) {
    setAviso(null);
    setProcesando(true);
    try {
      const texto = await accion();
      setAviso({ ok: true, texto });
      setVersion((v) => v + 1);
    } catch (err) {
      setAviso({ ok: false, texto: mensajeError(err) });
    } finally {
      setProcesando(false);
      setConfirmar(null);
    }
  }

  function generar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!seleccionado) { setAviso({ ok: false, texto: "Pide a un administrador que te asigne un salón." }); return; }
    if (cantidad < 1 || cantidad > 40) {
      setAviso({ ok: false, texto: "Genera entre 1 y 40 códigos a la vez." });
      return;
    }
    void ejecutar(async () => {
      const nuevos = await generarCodigos({
        grado,
        letra,
        cantidad,
        nombreEstudiante: nombreEstudiante.trim() || undefined,
        correoReferencia: correoReferencia.trim() || undefined,
        nota: nota.trim() || undefined,
      });
      setGenerados(nuevos);
      setNombreEstudiante("");
      setCorreoReferencia("");
      setNota("");
      return nuevos.length === 1
        ? `Un código listo para entregar en ${salon}.`
        : `${nuevos.length} códigos listos para entregar en ${salon}.`;
    });
  }

  async function copiar(texto: string, etiqueta: string) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("sin portapapeles");
      await navigator.clipboard.writeText(texto);
      setAviso({ ok: true, texto: `${etiqueta} copiado.` });
    } catch {
      setAviso({ ok: false, texto: "No se pudo copiar. Selecciona el texto y cópialo a mano." });
    }
  }

  function descargarCsv() {
    const cabecera = [
      "codigo",
      "estado",
      "salon",
      "nombre_estudiante",
      "correo_referencia",
      "nota",
      "nombre_usuario",
      "correo_usuario",
      "xp_total",
      "nivel",
      "racha_dias",
      "ultima_practica",
    ];
    const lineas = filas.map((f) =>
      [
        f.codigo,
        etiquetaEstado(f.estado),
        salon,
        f.nombre_estudiante,
        f.correo_referencia,
        f.nota,
        f.nombre_usuario,
        f.correo_usuario,
        f.xp_total,
        f.nivel,
        f.racha_dias,
        f.ultima_practica,
      ]
        .map(escaparCsv)
        .join(",")
    );
    const csv = `﻿${[cabecera.map(escaparCsv).join(","), ...lineas].join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `educlaret-codigos-${salon}.csv`;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  function asignarDocente(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!correoDocente.trim()) return;
    void ejecutar(async () => {
      await asignarProfesorSalon(grado, letra, correoDocente);
      setCorreoDocente("");
      return `Docente asignado a ${salon}.`;
    });
  }

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:items-start">
      <div className="grid gap-8">
        <section aria-labelledby="titulo-elegir-salon">
          <h2 id="titulo-elegir-salon" className="ancho-85 text-[clamp(1.36rem,1.8vw,1.84rem)] font-semibold">
            Elige un salón
          </h2>
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <div>
              <label htmlFor="grado" className={ETIQUETA}>
                Grado
              </label>
              <select
                id="grado"
                value={grado}
                onChange={(e) => {
                  const g = Number(e.target.value);
                  const primera = resumen.find((s) => s.grado === g)?.letra;
                  elegirSalon(g, esAdmin ? letra : primera ?? letra);
                }}
                className={unir(CAMPO, "w-28")}
              >
                {gradosDisponibles.map((g) => (
                  <option key={g} value={g}>
                    {g}.º
                  </option>
                ))}
              </select>
            </div>
            <fieldset>
              <legend className={ETIQUETA}>Sección</legend>
              <div className="flex gap-1.5">
                {seccionesDisponibles.map((s) => (
                  <label
                    key={s}
                    className={unir(
                      "grid size-12 cursor-pointer place-items-center rounded-xl font-display text-lg font-semibold transition-colors",
                      "has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cobalto",
                      s === letra ? "bg-tinta text-white" : "bg-tarjeta shadow-plana hover:bg-papel-hondo"
                    )}
                  >
                    <input
                      type="radio"
                      name="seccion"
                      value={s}
                      checked={s === letra}
                      onChange={() => elegirSalon(grado, s)}
                      className="sr-only"
                    />
                    {s}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          {!cargando && !esAdmin && resumen.length === 0 && <p role="status" className="mt-4 text-tinta-suave">Pide a un administrador que te asigne un salón.</p>}
          {resumen.length > 0 && (
            <ul className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4" aria-label="Salones con códigos">
              {resumen.map((s) => {
                const activo = s.grado === grado && s.letra === letra;
                return (
                  <li key={`${s.grado}${s.letra}`}>
                    <button
                      type="button"
                      aria-pressed={activo}
                      onClick={() => elegirSalon(s.grado, s.letra)}
                      className={unir(
                        "tactil w-full rounded-2xl px-3 py-2.5 text-left [--alto:4px]",
                        activo ? "bg-cobalto text-white [--hondo:var(--color-cobalto-hondo)]" : "bg-tarjeta"
                      )}
                    >
                      <span className="numeros block font-display text-[1.6rem] font-semibold leading-none">
                        {s.nombre || etiquetaSalon(s.grado, s.letra)}
                      </span>
                      <span className="numeros block text-[0.82rem] font-bold opacity-80">
                        {s.inscritos} {s.inscritos === 1 ? "inscrito" : "inscritos"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="titulo-generar"
          className="relative rounded-3xl bg-cobalto p-6 text-white sm:p-8"
        >
          <h2 id="titulo-generar" className="ancho-85 relative z-[2] text-[1.9rem] font-semibold leading-none">
            Códigos nuevos para {salon}
          </h2>
          <p className="relative z-[2] mt-2 text-white/80">Cada código sirve para una sola cuenta de estudiante.</p>
          <form onSubmit={generar} className="relative z-[2] mt-5 grid gap-4">
            <div>
              <label htmlFor="cantidad" className={ETIQUETA}>
                Cuántos
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                  className="grid size-12 place-items-center rounded-xl bg-white/15 hover:bg-white/25"
                  aria-label="Uno menos"
                >
                  <span aria-hidden className="font-display text-2xl font-semibold leading-none">
                    −
                  </span>
                </button>
                <input
                  id="cantidad"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={40}
                  value={cantidad}
                  onChange={(e) => setCantidad(Math.round(Number(e.target.value) || 1))}
                  className={unir(CAMPO, "numeros w-24 text-center font-display text-xl font-semibold text-tinta")}
                />
                <button
                  type="button"
                  onClick={() => setCantidad((c) => Math.min(40, c + 1))}
                  className="grid size-12 place-items-center rounded-xl bg-white/15 hover:bg-white/25"
                  aria-label="Uno más"
                >
                  <Icono nombre="mas" tamano={22} grosor={2.6} />
                </button>
              </div>
            </div>
            <details className="group rounded-2xl bg-white/10 px-4 py-3">
              <summary className="cursor-pointer font-display font-bold">Para un estudiante en particular</summary>
              <div className="mt-3 grid gap-3 text-tinta">
                <input
                  aria-label="Nombre del estudiante"
                  placeholder="Nombre del estudiante"
                  value={nombreEstudiante}
                  onChange={(e) => setNombreEstudiante(e.target.value)}
                  className={CAMPO}
                />
                <input
                  aria-label="Correo de referencia"
                  type="email"
                  placeholder="Correo de referencia"
                  value={correoReferencia}
                  onChange={(e) => setCorreoReferencia(e.target.value)}
                  className={CAMPO}
                />
                <input
                  aria-label="Nota"
                  placeholder="Nota (solo la ves tú)"
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  className={CAMPO}
                />
              </div>
            </details>
            <Boton tono="sol" tamano="lg" type="submit" icono="mas" disabled={procesando || !seleccionado} className="w-fit">
              {cantidad === 1 ? "Generar un código" : `Generar ${cantidad} códigos`}
            </Boton>
          </form>
        </section>

        {generados.length > 0 && (
          <section aria-labelledby="titulo-generados" className="rounded-3xl bg-sol-claro p-6 ring-1 ring-inset ring-sol/50 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="titulo-generados" className="ancho-85 text-[1.7rem] font-semibold leading-none">
                Listos para entregar
              </h2>
              <Boton
                tono="tinta"
                tamano="sm"
                icono="copiar"
                onClick={() => void copiar(generados.map((g) => g.codigo).join("\n"), "Todos los códigos")}
              >
                Copiar todos
              </Boton>
            </div>
            <ul className="mt-4 grid gap-2">
              {generados.map((g) => (
                <li key={g.codigo} className="flex items-center justify-between gap-3 rounded-2xl bg-white/75 px-4 py-2.5">
                  <span className="numeros font-display text-[1.3rem] font-semibold tracking-[0.04em]">{g.codigo}</span>
                  <button
                    type="button"
                    onClick={() => void copiar(g.codigo, `El código ${g.codigo}`)}
                    className="grid size-10 place-items-center rounded-xl hover:bg-tinta/10"
                    aria-label={`Copiar ${g.codigo}`}
                  >
                    <Icono nombre="copiar" tamano={20} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="titulo-docentes-salon" className="rounded-3xl bg-tarjeta p-6 shadow-plana sm:p-7">
          <h2 id="titulo-docentes-salon" className="font-display text-xl font-semibold">
            Docentes de {salon}
          </h2>
          {cargando ? (
            <p className="mt-2 text-tinta-suave">Cargando…</p>
          ) : profesores.length === 0 ? (
            <p className="mt-2 text-tinta-suave">Este salón no tiene docentes asignados.</p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {profesores.map((p) => (
                <li key={`${p.nombre_completo}-${p.asignado_en}`} className="flex items-center gap-3">
                  <Icono nombre="usuario" tamano={20} className="text-tinta-suave" />
                  <span className="min-w-0">
                    <span className="block font-bold">{p.nombre_completo}</span>
                    {p.correo && <span className="block text-[0.9rem] text-tinta-suave">{p.correo}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {esAdmin && <Boton
            tono="papel"
            tamano="sm"
            icono="grupo"
            className="mt-4"
            disabled={procesando}
            onClick={() =>
              void ejecutar(async () => {
                await asignarmeSalon(grado, letra);
                return `Quedaste asignado a ${salon}.`;
              })
            }
          >
            Asignarme a {salon}
          </Boton>}
          {esAdmin && (
            <form onSubmit={asignarDocente} className="mt-5 grid gap-2 border-t-2 border-papel-hondo pt-5">
              <label htmlFor="correo-docente" className={ETIQUETA}>
                Asignar otro docente por correo
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="correo-docente"
                  type="email"
                  placeholder="docente@colegio.edu.co"
                  value={correoDocente}
                  onChange={(e) => setCorreoDocente(e.target.value)}
                  className={CAMPO}
                />
                <Boton tono="cobalto" type="submit" disabled={procesando || !correoDocente.trim()} className="shrink-0">
                  Asignar
                </Boton>
              </div>
            </form>
          )}
        </section>
      </div>

      <section aria-labelledby="titulo-codigos" className="rounded-3xl bg-tarjeta p-5 shadow-plana sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <h2 id="titulo-codigos" className="ancho-80 font-display text-[clamp(2.08rem,3vw,2.4rem)] font-semibold leading-none">
            Salón <span className="numeros">{salon}</span>
          </h2>
          <dl className="flex flex-wrap gap-x-6 gap-y-2">
            {(
              [
                ["Inscritos", seleccionado?.inscritos ?? 0],
                ["Disponibles", seleccionado?.disponibles ?? 0],
                ["Activados", seleccionado?.usados ?? 0],
                ["Revocados", seleccionado?.revocados ?? 0],
              ] as const
            ).map(([etiqueta, valor]) => (
              <div key={etiqueta}>
                <dt className="text-[0.85rem] font-bold text-tinta-suave">{etiqueta}</dt>
                <dd className="numeros font-display text-[1.8rem] font-semibold leading-none">{valor}</dd>
              </div>
            ))}
          </dl>
        </div>

        <Aviso aviso={aviso} className="mt-5" />

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="search"
            aria-label="Buscar por código, nombre o correo"
            placeholder="Buscar por código, nombre o correo"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className={unir(CAMPO, "bg-papel")}
          />
          <Boton tono="papel" onClick={descargarCsv} disabled={filas.length === 0} className="shrink-0">
            Descargar CSV
          </Boton>
        </div>

        {datos?.error && datos.clave === clave ? (
          <p role="alert" className="mt-6 rounded-2xl bg-error-claro px-5 py-4 font-bold text-error-hondo">
            {datos.error}
          </p>
        ) : cargando ? (
          <p className="mt-6 text-tinta-suave" role="status">
            Cargando los códigos de {salon}…
          </p>
        ) : filasVisibles.length === 0 ? (
          <p className="mt-6 rounded-2xl bg-papel px-5 py-6 text-tinta-suave">
            {filas.length === 0
              ? `Todavía no hay códigos para ${salon}. Genera los primeros con el formulario azul.`
              : "Ningún código coincide con la búsqueda."}
          </p>
        ) : (
          <div className="-mx-5 mt-6 overflow-x-auto px-5 sm:-mx-8 sm:px-8">
            <table className="w-full min-w-[46rem] border-separate border-spacing-y-1.5 text-left">
              <thead>
                <tr className="text-[0.85rem] text-tinta-suave">
                  <th scope="col" className="px-3 font-bold">Código</th>
                  <th scope="col" className="px-3 font-bold">Estado</th>
                  <th scope="col" className="px-3 font-bold">Estudiante</th>
                  <th scope="col" className="px-3 text-right font-bold">XP</th>
                  <th scope="col" className="px-3 text-right font-bold">Racha</th>
                  <th scope="col" className="px-3 font-bold">Última práctica</th>
                  <th scope="col" className="px-3 text-right font-bold">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filasVisibles.map((f) => {
                  const pendiente = confirmar?.id === f.id ? confirmar.accion : null;
                  const nombre = f.nombre_usuario ?? f.nombre_estudiante;
                  const correo = f.correo_usuario ?? f.correo_referencia;
                  return (
                    <tr key={f.id} className="bg-papel">
                      <td className="rounded-l-2xl px-3 py-3">
                        <span className="numeros font-display text-[1.05rem] font-semibold tracking-[0.03em]">{f.codigo}</span>
                      </td>
                      <td className="px-3 py-3">
                        <span className={unir("rounded-full px-3 py-1 text-[0.85rem] font-bold", TONO_ESTADO[f.estado])}>
                          {etiquetaEstado(f.estado)}
                        </span>
                      </td>
                      <td className="max-w-[14rem] px-3 py-3">
                        <span className="block truncate font-bold">{nombre ?? "Sin asignar"}</span>
                        {correo && <span className="block truncate text-[0.85rem] text-tinta-suave">{correo}</span>}
                      </td>
                      <td className="numeros px-3 py-3 text-right font-bold">{f.xp_total.toLocaleString("es-CO")}</td>
                      <td className="numeros px-3 py-3 text-right font-bold">{f.racha_dias}</td>
                      <td className="px-3 py-3 text-[0.92rem]">{formatearFecha(f.ultima_practica)}</td>
                      <td className="rounded-r-2xl px-3 py-2 text-right">
                        {pendiente ? (
                          <span className="inline-flex flex-wrap items-center justify-end gap-2">
                            <span className="text-[0.85rem] font-bold">
                              {pendiente === "revocar"
                                ? f.estado === "usado"
                                  ? "El estudiante pierde el acceso."
                                  : "¿Revocar?"
                                : "¿Cambiar por uno nuevo?"}
                            </span>
                            <Boton
                              tono={pendiente === "revocar" ? "error" : "cobalto"}
                              tamano="sm"
                              disabled={procesando}
                              onClick={() =>
                                void ejecutar(async () => {
                                  if (pendiente === "revocar") {
                                    await revocarCodigo(f.id, f.estado === "usado");
                                    return `Código ${f.codigo} revocado.`;
                                  }
                                  const nuevo = await regenerarCodigo(f.id);
                                  return `Nuevo código: ${nuevo}`;
                                })
                              }
                            >
                              Sí
                            </Boton>
                            <Boton tono="papel" tamano="sm" onClick={() => setConfirmar(null)}>
                              No
                            </Boton>
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => void copiar(f.codigo, `El código ${f.codigo}`)}
                              className="grid size-10 place-items-center rounded-xl hover:bg-tinta/10"
                              aria-label={`Copiar ${f.codigo}`}
                            >
                              <Icono nombre="copiar" tamano={19} />
                            </button>
                            {f.estado !== "usado" && (
                              <button
                                type="button"
                                onClick={() => setConfirmar({ id: f.id, accion: "regenerar" })}
                                className="grid size-10 place-items-center rounded-xl hover:bg-tinta/10"
                                aria-label={`Cambiar ${f.codigo} por uno nuevo`}
                              >
                                <Icono nombre="recargar" tamano={19} />
                              </button>
                            )}
                            {(f.estado === "disponible" || f.estado === "usado") && (
                              <button
                                type="button"
                                onClick={() => setConfirmar({ id: f.id, accion: "revocar" })}
                                className="grid size-10 place-items-center rounded-xl text-error hover:bg-error-claro"
                                aria-label={`Revocar ${f.codigo}`}
                              >
                                <Icono nombre="candado" tamano={19} />
                              </button>
                            )}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
