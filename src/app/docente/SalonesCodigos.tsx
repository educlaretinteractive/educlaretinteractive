"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Boton, Etiqueta, Icono, Tarjeta } from "@/components/ui";
import { IndicadorCompartido } from "@/components/motion";
import { usePerfil } from "@/lib/usePerfil";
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

type Aviso = { ok: boolean; texto: string };

const COLOR_ESTADO: Record<EstadoCodigo, string> = {
  disponible:
    "bg-[#F6E1E5] text-[#7C1428] dark:bg-[#B42B43]/15 dark:text-[#E38A98]",
  usado: "bg-[#F6E4D6] text-[#7E3D1C] dark:bg-[#B25C36]/15 dark:text-[#E3B08A]",
  revocado: "bg-[#F6E1E5] text-[#7C1428] dark:bg-[#C81E3C]/15 dark:text-[#E38A98]",
  expirado:
    "bg-[#F6E4D6] text-[#7E3D1C] dark:bg-[#B25C36]/15 dark:text-[#E3B08A]",
};

function escaparCsv(valor: string | number | null | undefined): string {
  return `"${String(valor ?? "").replace(/"/g, '""')}"`;
}

function mensajeError(err: unknown): string {
  return err instanceof Error
    ? err.message
    : "No se pudo completar la acción. Inténtalo de nuevo.";
}

export default function SalonesCodigos() {
  const { perfil } = usePerfil();
  const esAdmin = perfil?.rol === "admin";
  const [grado, setGrado] = useState<number>(11);
  const [letra, setLetra] = useState<LetraSeccion>("D");
  const [cantidad, setCantidad] = useState(1);
  const [nombreEstudiante, setNombreEstudiante] = useState("");
  const [correoReferencia, setCorreoReferencia] = useState("");
  const [correoDocente, setCorreoDocente] = useState("");
  const [nota, setNota] = useState("");
  const [resumen, setResumen] = useState<ResumenSalon[]>([]);
  const [filas, setFilas] = useState<FilaCodigo[]>([]);
  const [profesores, setProfesores] = useState<ProfesorSalon[]>([]);
  const [generados, setGenerados] = useState<CodigoGenerado[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  const salon = etiquetaSalon(grado, letra);

  const cargar = useCallback(
    async (confirmar = false) => {
      setCargando(true);
      try {
        const [datosResumen, datosCodigos, datosProfesores] = await Promise.all([
          resumenSalones(),
          listarCodigosSalon(grado, letra),
          listarProfesoresSalon(grado, letra),
        ]);
        setResumen(datosResumen);
        setFilas(datosCodigos);
        setProfesores(datosProfesores);
        if (confirmar) setAviso({ ok: true, texto: "Datos del salón actualizados." });
      } catch (err) {
        setResumen([]);
        setFilas([]);
        setProfesores([]);
        setAviso({ ok: false, texto: mensajeError(err) });
      } finally {
        setCargando(false);
      }
    },
    [grado, letra]
  );

  useEffect(() => {
    const temporizador = setTimeout(() => void cargar(), 0);
    return () => clearTimeout(temporizador);
  }, [cargar]);

  const seleccionado = useMemo(
    () => resumen.find((s) => s.grado === grado && s.letra === letra),
    [resumen, grado, letra]
  );

  const filasFiltradas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return filas;
    return filas.filter((f) =>
      [
        f.codigo,
        f.nombre_estudiante,
        f.nombre_usuario,
        f.correo_usuario,
        f.correo_referencia,
      ].some((valor) => valor?.toLowerCase().includes(texto))
    );
  }, [filas, busqueda]);

  const codigosCsv = useMemo(() => {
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
    return `\uFEFF${[cabecera.map(escaparCsv).join(","), ...lineas].join("\r\n")}`;
  }, [filas, salon]);

  async function copiar(texto: string, etiqueta: string) {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Portapapeles no disponible");
      }
      await navigator.clipboard.writeText(texto);
      setAviso({ ok: true, texto: `${etiqueta} copiado al portapapeles.` });
    } catch {
      setAviso({
        ok: false,
        texto: "No se pudo copiar. Selecciona el texto y cópialo manualmente.",
      });
    }
  }

  function descargarCsv() {
    const url = URL.createObjectURL(
      new Blob([codigosCsv], { type: "text/csv;charset=utf-8" })
    );
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `educlaret-codigos-${salon}.csv`;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  async function generar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAviso(null);
    if (cantidad < 1 || cantidad > 40) {
      setAviso({ ok: false, texto: "Genera entre 1 y 40 códigos a la vez." });
      return;
    }

    setProcesando(true);
    try {
      const nuevos = await generarCodigos({
        grado,
        letra,
        cantidad,
        nombreEstudiante,
        correoReferencia,
        nota,
      });
      setGenerados(nuevos);
      setAviso({
        ok: true,
        texto: `${nuevos.length} código${nuevos.length === 1 ? "" : "s"} listo${nuevos.length === 1 ? "" : "s"} para entregar al salón ${salon}.`,
      });
      setNombreEstudiante("");
      setCorreoReferencia("");
      setNota("");
      await cargar();
    } catch (err) {
      setAviso({ ok: false, texto: mensajeError(err) });
    } finally {
      setProcesando(false);
    }
  }

  async function revocar(fila: FilaCodigo) {
    setAviso(null);
    const consecuencias =
      fila.estado === "usado"
        ? " El estudiante perderá el acceso al aplicar el cambio."
        : "";
    if (!window.confirm(`¿Revocar el código ${fila.codigo}?${consecuencias}`)) return;

    setProcesando(true);
    try {
      await revocarCodigo(fila.id, fila.estado === "usado");
      setAviso({ ok: true, texto: `Código ${fila.codigo} revocado.` });
      await cargar();
    } catch (err) {
      setAviso({ ok: false, texto: mensajeError(err) });
    } finally {
      setProcesando(false);
    }
  }

  async function regenerar(fila: FilaCodigo) {
    setAviso(null);
    if (!window.confirm(`¿Generar un código nuevo en lugar de ${fila.codigo}?`)) return;

    setProcesando(true);
    try {
      const codigo = await regenerarCodigo(fila.id);
      setAviso({ ok: true, texto: `Nuevo código: ${codigo}` });
      await cargar();
    } catch (err) {
      setAviso({ ok: false, texto: mensajeError(err) });
    } finally {
      setProcesando(false);
    }
  }

  async function adscribirme() {
    setAviso(null);
    setProcesando(true);
    try {
      await asignarmeSalon(grado, letra);
      setAviso({ ok: true, texto: `Ahora estás asignado al salón ${salon}.` });
      await cargar(true);
    } catch (err) {
      setAviso({ ok: false, texto: mensajeError(err) });
    } finally {
      setProcesando(false);
    }
  }

  async function asignarDocente(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAviso(null);
    if (!correoDocente.trim()) {
      setAviso({ ok: false, texto: "Escribe el correo de la cuenta docente." });
      return;
    }
    setProcesando(true);
    try {
      await asignarProfesorSalon(grado, letra, correoDocente);
      setCorreoDocente("");
      setAviso({ ok: true, texto: `Docente asignado al salón ${salon}.` });
      await cargar(true);
    } catch (err) {
      setAviso({ ok: false, texto: mensajeError(err) });
    } finally {
      setProcesando(false);
    }
  }

  const tarjetasResumen = [
    { titulo: "Códigos", valor: seleccionado?.total ?? 0, icono: "libro" as const },
    {
      titulo: "Disponibles",
      valor: seleccionado?.disponibles ?? 0,
      icono: "check" as const,
    },
    { titulo: "Activados", valor: seleccionado?.usados ?? 0, icono: "rayo" as const },
    {
      titulo: "Inscritos",
      valor: seleccionado?.inscritos ?? 0,
      icono: "usuario" as const,
    },
    {
      titulo: "Docentes",
      valor: seleccionado?.profesores ?? profesores.length,
      icono: "trofeo" as const,
    },
  ];

  return (
    <div id="salones" className="space-y-6">
      {aviso && (
        <p
          role={aviso.ok ? "status" : "alert"}
          className={`rounded-xl border px-4 py-3 text-xs font-bold leading-relaxed ${
            aviso.ok
              ? "border-duo-green bg-[#F6E1E5] text-[#7C1428] dark:bg-[#B42B43]/10 dark:text-[#E38A98]"
              : "border-duo-red bg-[#FDF2F4] text-duo-red-dark dark:bg-[#C81E3C]/10 dark:text-[#E38A98]"
          }`}
        >
          {aviso.texto}
        </p>
      )}

      <Tarjeta>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-duo-blue-dark bg-duo-blue/15 text-duo-blue-dark dark:text-duo-blue">
              <Icono nombre="libro" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                Salones · grados 1–11 · secciones A–E
              </p>
              <h2 className="titulo-editorial text-lg uppercase text-duo-ink dark:text-white">
                Salón {salon}
              </h2>
            </div>
          </div>
          <Boton
            variante="fantasma"
            type="button"
            onClick={() => void adscribirme()}
            disabled={procesando}
            className="px-3 py-2 text-[10px]"
          >
            Asignarme a este salón
          </Boton>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="salon-grado" className="mb-1.5 block text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
              Grado
            </label>
            <select
              id="salon-grado"
              className="w-full rounded-xl border border-duo-line bg-white px-3.5 py-2.5 text-sm font-bold text-duo-ink outline-none focus:border-duo-blue dark:border-white/10 dark:bg-[#141824] dark:text-[#F4EEF0]"
              value={grado}
              onChange={(e) => setGrado(Number(e.target.value))}
            >
              {GRADOS.map((g) => (
                <option key={g} value={g}>
                  Grado {g}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor="salon-seccion" className="mb-1.5 block text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
              Sección
            </label>
            <select
              id="salon-seccion"
              className="w-full rounded-xl border border-duo-line bg-white px-3.5 py-2.5 text-sm font-bold text-duo-ink outline-none focus:border-duo-blue dark:border-white/10 dark:bg-[#141824] dark:text-[#F4EEF0]"
              value={letra}
              onChange={(e) => setLetra(e.target.value as LetraSeccion)}
            >
              {SECCIONES.map((s) => (
                <option key={s} value={s}>
                  Sección {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <details className="mt-4 rounded-xl border border-duo-line bg-white/60 p-3 dark:border-white/10 dark:bg-[#0E1119]/40">
          <summary className="cursor-pointer text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
            Ver los {resumen.length || 55} salones (1A–11E)
          </summary>
          <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-11">
            {GRADOS.flatMap((g) =>
              SECCIONES.map((s) => {
                const dato = resumen.find((item) => item.grado === g && item.letra === s);
                const activo = g === grado && s === letra;
                return (
                  <button
                    key={`${g}${s}`}
                    type="button"
                    onClick={() => {
                      setGrado(g);
                      setLetra(s);
                    }}
                    title={`Grado ${g} · Sección ${s}${dato ? ` · ${dato.inscritos} inscritos` : ""}`}
                    className={`relative min-w-0 rounded-lg border px-1 py-1.5 text-xs font-semibold transition sm:text-[10px] ${
                      activo
                        ? "border-duo-blue bg-duo-blue/20 text-duo-blue-dark dark:text-duo-blue"
                        : "border-duo-line bg-white text-duo-muted hover:border-duo-blue dark:border-white/10 dark:bg-[#141824] dark:text-[#D9CDD2]"
                    }`}
                  >
                    <span className="relative z-10">{g}{s}</span>
                    {activo && (
                      <IndicadorCompartido
                        id="ind-salon-activo"
                        className="absolute inset-x-1 -bottom-[3px] h-[3px] bg-duo-blue"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </details>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {tarjetasResumen.map((dato) => (
            <div
              key={dato.titulo}
              className="min-w-0 rounded-xl border border-duo-line bg-duo-panel/60 p-3 dark:border-white/10 dark:bg-[#141824]/40"
            >
              <div className="flex items-center gap-1.5 text-duo-muted dark:text-[#A28E96]">
                <Icono nombre={dato.icono} className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate text-xs font-semibold">
                  {dato.titulo}
                </span>
              </div>
              <p className="mt-1 text-xl font-bold tabular-nums text-duo-ink dark:text-white">
                {dato.valor}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
            Docentes asignados
          </p>
          {profesores.length === 0 ? (
            <p className="text-xs font-bold text-duo-muted dark:text-[#A28E96]">
              Todavía no hay docentes asignados a este salón.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {profesores.map((p, indice) => (
                <li
                  key={`${p.codigo_anonimo ?? "docente"}-${indice}`}
                  className="rounded-xl border border-duo-line bg-white px-3 py-2 text-xs font-bold text-duo-ink dark:border-white/10 dark:bg-[#0E1119] dark:text-[#EFE7EA]"
                >
                  {p.nombre_completo}
                  {p.codigo_anonimo ? (
                    <span className="ml-1.5 font-mono text-[10px] text-duo-muted dark:text-[#A28E96]">
                      {p.codigo_anonimo}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        {esAdmin && (
          <form onSubmit={asignarDocente} className="mt-4 border-t border-duo-line pt-4 dark:border-white/10">
            <label htmlFor="correo-docente" className="mb-1.5 block text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
              Asignar docente al salón {salon} (solo administradores)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="correo-docente"
                type="email"
                className="min-w-0 flex-1 rounded-xl border border-duo-line bg-white px-3.5 py-2.5 text-sm font-bold text-duo-ink outline-none focus:border-duo-blue dark:border-white/10 dark:bg-[#141824] dark:text-[#F4EEF0]"
                value={correoDocente}
                onChange={(e) => setCorreoDocente(e.target.value)}
                placeholder="docente@colegio.edu.co"
                required
              />
              <Boton variante="azul" type="submit" disabled={procesando} className="shrink-0 px-4 py-2.5 text-[10px]">
                Asignar
              </Boton>
            </div>
          </form>
        )}
      </Tarjeta>

      <Tarjeta>
        <div className="mb-5 flex items-center gap-3 border-b border-duo-line pb-4 dark:border-white/10">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-duo-green-dark bg-duo-green/15 text-duo-green-dark dark:text-duo-green">
            <Icono nombre="rayo" />
          </span>
          <div>
            <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
              Entrega individual o masiva
            </p>
            <h2 className="titulo-editorial text-lg uppercase text-duo-ink dark:text-white">
              Generar códigos
            </h2>
          </div>
        </div>

        <form onSubmit={generar} className="space-y-4" noValidate>
          <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
            <div className="min-w-0">
              <label htmlFor="cantidad" className="mb-1.5 block text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                Cantidad (1–40)
              </label>
              <input
                id="cantidad"
                type="number"
                min={1}
                max={40}
                className="w-full rounded-xl border border-duo-line bg-white px-3.5 py-2.5 text-sm font-bold text-duo-ink outline-none focus:border-duo-blue dark:border-white/10 dark:bg-[#141824] dark:text-[#F4EEF0]"
                value={cantidad}
                onChange={(e) => setCantidad(Number(e.target.value))}
              />
            </div>
            <div className="min-w-0">
              <label htmlFor="nombre-estudiante" className="mb-1.5 block text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                Nombre del estudiante (opcional; solo si generas 1)
              </label>
              <input
                id="nombre-estudiante"
                className="w-full rounded-xl border border-duo-line bg-white px-3.5 py-2.5 text-sm font-bold text-duo-ink outline-none focus:border-duo-blue dark:border-white/10 dark:bg-[#141824] dark:text-[#F4EEF0]"
                value={nombreEstudiante}
                onChange={(e) => setNombreEstudiante(e.target.value)}
                placeholder="Ej. María Pérez"
                disabled={cantidad > 1}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="correo-referencia" className="mb-1.5 block text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                Correo de referencia (opcional)
              </label>
              <input
                id="correo-referencia"
                type="email"
                className="w-full rounded-xl border border-duo-line bg-white px-3.5 py-2.5 text-sm font-bold text-duo-ink outline-none focus:border-duo-blue dark:border-white/10 dark:bg-[#141824] dark:text-[#F4EEF0]"
                value={correoReferencia}
                onChange={(e) => setCorreoReferencia(e.target.value)}
                placeholder="estudiante@correo.com"
              />
            </div>
            <div className="min-w-0">
              <label htmlFor="nota-codigo" className="mb-1.5 block text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                Nota interna (opcional)
              </label>
              <input
                id="nota-codigo"
                className="w-full rounded-xl border border-duo-line bg-white px-3.5 py-2.5 text-sm font-bold text-duo-ink outline-none focus:border-duo-blue dark:border-white/10 dark:bg-[#141824] dark:text-[#F4EEF0]"
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                placeholder="Ej. Entregado en clase"
              />
            </div>
          </div>
          <Boton variante="verde" type="submit" disabled={procesando} className="w-full">
            {procesando ? "Generando…" : `Generar ${cantidad || 1} código${cantidad === 1 ? "" : "s"}`}
          </Boton>
        </form>

        {generados.length > 0 && (
          <div className="mt-5 rounded-2xl border border-duo-line bg-duo-panel/60 p-4 dark:border-white/10 dark:bg-[#141824]/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-duo-ink dark:text-white">
                Última entrega
              </p>
              <Boton
                variante="fantasma"
                type="button"
                onClick={() =>
                  void copiar(
                    generados.map((g) => g.codigo).join("\n"),
                    "Los códigos"
                  )
                }
                className="px-3 py-1.5 text-[10px]"
              >
                Copiar códigos
              </Boton>
            </div>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {generados.map((g) => (
                <li
                  key={g.codigo}
                  className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-duo-line bg-white px-3 py-2 dark:border-white/10 dark:bg-[#0E1119]"
                >
                  <span className="truncate font-mono text-xs font-bold tracking-wide text-duo-ink dark:text-white">
                    {g.codigo}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copiar(g.codigo, "El código")}
                    aria-label={`Copiar código ${g.codigo}`}
                    className="shrink-0 rounded-lg p-1 text-duo-muted hover:bg-duo-panel dark:text-[#A28E96] dark:hover:bg-white/5"
                  >
                    <Icono nombre="check" className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Tarjeta>

      <Tarjeta>
        <div className="mb-5 flex flex-col gap-3 border-b border-duo-line pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-duo-purple-dark bg-duo-purple/15 text-duo-purple-dark dark:text-duo-purple">
              <Icono nombre="usuario" />
            </span>
            <div>
              <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                Inventario del salón {salon}
              </p>
              <h2 className="titulo-editorial text-lg uppercase text-duo-ink dark:text-white">
                Códigos y estudiantes
              </h2>
            </div>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[260px]">
            <label htmlFor="buscar-codigo" className="sr-only">
              Buscar por código o estudiante
            </label>
            <input
              id="buscar-codigo"
              type="search"
              className="w-full rounded-xl border border-duo-line bg-white px-3.5 py-2 text-xs font-bold text-duo-ink outline-none focus:border-duo-blue dark:border-white/10 dark:bg-[#141824] dark:text-[#F4EEF0]"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar código o estudiante…"
            />
            <div className="flex flex-wrap gap-2">
              <Boton
                variante="fantasma"
                type="button"
                onClick={() => void copiar(codigosCsv, "El CSV")}
                disabled={filas.length === 0}
                className="px-3 py-2 text-[10px]"
              >
                Copiar CSV
              </Boton>
              <Boton
                variante="fantasma"
                type="button"
                onClick={descargarCsv}
                disabled={filas.length === 0}
                className="px-3 py-2 text-[10px]"
              >
                Descargar CSV
              </Boton>
            </div>
          </div>
        </div>

        {!cargando && filas.length > 0 && (
          <p className="mb-2 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
            {filasFiltradas.length} de {filas.length} códigos visibles en este salón.
          </p>
        )}

        {cargando ? (
          <p className="py-6 text-sm font-bold text-duo-muted dark:text-[#A28E96]">
            Cargando códigos del salón {salon}…
          </p>
        ) : filas.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-bold uppercase text-duo-ink dark:text-white">
              Todavía no hay códigos en este salón
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
              Genera uno o varios códigos arriba y entrégalos a tus estudiantes para que puedan registrarse.
            </p>
          </div>
        ) : filasFiltradas.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm font-bold uppercase text-duo-ink dark:text-white">
              Sin resultados
            </p>
            <p className="mt-2 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
              No encontramos códigos ni estudiantes con “{busqueda}”.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-duo-line dark:border-white/10">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-duo-panel text-xs font-semibold text-duo-muted dark:bg-[#141824] dark:text-[#D9CDD2]">
                <tr>
                  <th className="px-3 py-2.5">Código</th>
                  <th className="px-3 py-2.5">Estado</th>
                  <th className="px-3 py-2.5">Estudiante</th>
                  <th className="px-3 py-2.5">Progreso</th>
                  <th className="px-3 py-2.5">Entregado</th>
                  <th className="px-3 py-2.5">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-duo-line dark:divide-white/10">
                {filasFiltradas.map((f) => (
                  <tr
                    key={f.id}
                    className="align-top font-semibold text-duo-ink dark:text-[#EFE7EA]"
                  >
                    <td className="px-3 py-2.5">
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => void copiar(f.codigo, "El código")}
                          className="w-fit rounded-lg bg-duo-purple/15 px-2.5 py-1 font-mono text-xs font-semibold tracking-wide text-duo-purple-dark hover:brightness-95 dark:text-duo-purple"
                          title="Copiar código"
                        >
                          {f.codigo}
                        </button>
                        {f.nota && (
                          <span className="max-w-[150px] truncate text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                            {f.nota}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <Etiqueta color={COLOR_ESTADO[f.estado]}>
                        {etiquetaEstado(f.estado)}
                      </Etiqueta>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="block max-w-[170px] truncate text-xs font-bold">
                        {f.nombre_usuario ?? f.nombre_estudiante ?? "Sin nombre"}
                      </span>
                      {f.correo_usuario && (
                        <span className="block max-w-[170px] truncate text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                          {f.correo_usuario}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {f.estado === "usado" ? (
                        <div className="text-xs font-bold">
                          <span className="tabular-nums">{f.xp_total} XP</span>
                          <span className="mx-1 text-duo-muted">·</span>
                          <span>Nv {f.nivel}</span>
                          <span className="mx-1 text-duo-muted">·</span>
                          <span>{f.racha_dias} días</span>
                          <span className="mt-0.5 block text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                            Última actividad: {f.ultima_practica ?? "—"}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                          Sin actividad
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                      {new Date(f.creado_en).toLocaleDateString("es-CO")}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        <Boton
                          variante="rojo"
                          type="button"
                          disabled={procesando || f.estado === "revocado" || f.estado === "expirado"}
                          onClick={() => void revocar(f)}
                          className="px-2.5 py-1.5 text-[10px]"
                        >
                          Revocar
                        </Boton>
                        <Boton
                          variante="fantasma"
                          type="button"
                          disabled={procesando || f.estado === "usado"}
                          onClick={() => void regenerar(f)}
                          className="px-2.5 py-1.5 text-[10px]"
                        >
                          Regenerar
                        </Boton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>
    </div>
  );
}
