"use client";

import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { usePerfil } from "@/lib/usePerfil";
import Header from "@/components/Header";
import SalonesCodigos from "./SalonesCodigos";
import {
  Boton,
  Etiqueta,
  Icono,
  MascotaClaret,
  Tarjeta,
} from "@/components/ui";
import { BarraAnimada, TarjetaBento } from "@/components/motion";
import {
  ETIQUETA_DIFICULTAD,
  ORDEN_DIFICULTAD,
  type Dificultad,
  type FilaResumen,
  type Modulo,
  type TipoModulo,
} from "@/lib/types";

const campo =
  "w-full rounded-xl border border-duo-line bg-white px-3.5 py-2.5 text-sm font-semibold text-duo-ink outline-none transition focus:border-duo-blue dark:border-white/10 dark:bg-[#141824] dark:text-[#F4EEF0]";
const etiquetaCampo =
  "mb-1.5 block text-xs font-semibold text-duo-muted dark:text-[#A28E96]";
const textoError =
  "mt-1 block text-xs font-semibold text-duo-red-dark dark:text-duo-red";

const COLOR_DIFICULTAD: Record<Dificultad, string> = {
  basico: "bg-duo-green/15 text-duo-green-dark dark:text-duo-green",
  intermedio: "bg-duo-blue/15 text-duo-blue-dark dark:text-duo-blue",
  avanzado: "bg-duo-purple/15 text-duo-purple-dark dark:text-duo-purple",
};

type Mensaje = { ok: boolean; texto: string };
type ErroresModulo = Partial<Record<"titulo" | "tema" | "limite", string>>;
type ErroresEjercicio = Partial<
  Record<"modulo" | "pregunta" | "opciones" | "correcta" | "explicacion", string>
>;

function Campo({
  id,
  texto,
  error,
  children,
}: {
  id: string;
  texto: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className={etiquetaCampo}>
        {texto}
      </label>
      {children}
      {error && (
        <span role="alert" className={textoError}>
          {error}
        </span>
      )}
    </div>
  );
}

async function obtenerDatosPanel() {
  const [modulosRes, resumenRes] = await Promise.all([
    supabase.from("modulos").select("*").order("titulo"),
    supabase.rpc("resumen_participacion"),
  ]);

  return {
    modulos: (modulosRes.data ?? []) as Modulo[],
    resumen: (resumenRes.data ?? []) as FilaResumen[],
    huboError: Boolean(modulosRes.error || resumenRes.error),
  };
}

function formatearLimite(iso: string | null) {
  if (!iso) return "Sin fecha límite";
  return iso.replace("T", " ").slice(0, 16);
}

function EncabezadoTarjeta({
  icono,
  color,
  paso,
  titulo,
}: {
  icono: "libro" | "ruta" | "trofeo";
  color: string;
  paso: string;
  titulo: string;
}) {
  return (
    <div className="mb-5 flex items-center gap-3 border-b border-duo-line pb-4 dark:border-white/10">
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${color}`}
      >
        <Icono nombre={icono} />
      </span>
      <div>
        <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
          {paso}
        </p>
        <h2 className="titulo-editorial text-lg uppercase text-duo-ink dark:text-white">
          {titulo}
        </h2>
      </div>
    </div>
  );
}

export default function PanelDocente() {
  const { perfil, cargando } = usePerfil(["docente", "admin"]);
  const [modulos, setModulos] = useState<Modulo[]>([]);
  const [resumen, setResumen] = useState<FilaResumen[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "riesgo" | "destacados">("todos");
  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const [erroresModulo, setErroresModulo] = useState<ErroresModulo>({});
  const [erroresEjercicio, setErroresEjercicio] = useState<ErroresEjercicio>({});

  // Formulario de módulo
  const [titulo, setTitulo] = useState("");
  const [tema, setTema] = useState("");
  const [tipo, setTipo] = useState<TipoModulo>("practica_libre");
  const [dificultad, setDificultad] = useState<Dificultad>("intermedio");
  const [limite, setLimite] = useState("");

  // Formulario de ejercicio
  const [moduloId, setModuloId] = useState("");
  const [pregunta, setPregunta] = useState("");
  const [opcionesTxt, setOpcionesTxt] = useState("");
  const [correcta, setCorrecta] = useState("");
  const [explicacion, setExplicacion] = useState("");
  const [xp, setXp] = useState(10);

  const opciones = opcionesTxt
    .split("\n")
    .map((o) => o.trim())
    .filter(Boolean);

  useEffect(() => {
    if (!perfil) return;
    (async () => {
      try {
        const datos = await obtenerDatosPanel();
        setModulos(datos.modulos);
        setResumen(datos.resumen);
        if (datos.huboError) {
          setMensaje({
            ok: false,
            texto: "No se pudo cargar toda la información del panel.",
          });
        }
      } catch {
        setMensaje({ ok: false, texto: "No se pudo conectar con el servidor." });
      } finally {
        setCargandoDatos(false);
      }
    })();
  }, [perfil]);

  async function recargarDatos() {
    const datos = await obtenerDatosPanel();
    setModulos(datos.modulos);
    setResumen(datos.resumen);
  }

  async function crearModulo(e: React.FormEvent) {
    e.preventDefault();
    setMensaje(null);

    const nuevosErrores: ErroresModulo = {};
    if (!titulo.trim()) nuevosErrores.titulo = "Escribe un título para el módulo.";
    if (!tema.trim()) nuevosErrores.tema = "Indica el tema gramatical.";
    if (tipo === "tarea_semanal" && !limite) {
      nuevosErrores.limite = "Las tareas semanales necesitan fecha límite.";
    }
    setErroresModulo(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    const { error } = await supabase.from("modulos").insert({
      titulo: titulo.trim(),
      tema_gramatical: tema.trim(),
      tipo,
      nivel_dificultad: dificultad,
      fecha_limite: tipo === "tarea_semanal" ? new Date(limite).toISOString() : null,
    });
    if (error) {
      setMensaje({ ok: false, texto: `No se pudo crear el módulo: ${error.message}` });
      return;
    }
    setMensaje({ ok: true, texto: "Módulo creado. Ya puedes agregar ejercicios." });
    setTitulo("");
    setTema("");
    setLimite("");
    await recargarDatos();
  }

  async function crearEjercicio(e: React.FormEvent) {
    e.preventDefault();
    setMensaje(null);

    const nuevosErrores: ErroresEjercicio = {};
    if (!moduloId) nuevosErrores.modulo = "Elige un módulo.";
    if (!pregunta.trim()) nuevosErrores.pregunta = "Escribe la pregunta.";
    if (opciones.length < 2) {
      nuevosErrores.opciones = "Escribe al menos 2 opciones, una por línea.";
    }
    if (!correcta || !opciones.includes(correcta)) {
      nuevosErrores.correcta = "Elige cuál opción es la correcta.";
    }
    if (!explicacion.trim()) {
      nuevosErrores.explicacion = "Agrega una explicación para cuando el estudiante falle.";
    }
    setErroresEjercicio(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    const { error } = await supabase.from("ejercicios").insert({
      modulo_id: moduloId,
      pregunta: pregunta.trim(),
      opciones,
      respuesta_correcta: correcta,
      explicacion_error: explicacion.trim(),
      xp_recompensa: xp,
    });
    if (error) {
      setMensaje({ ok: false, texto: `No se pudo crear el ejercicio: ${error.message}` });
      return;
    }
    setMensaje({ ok: true, texto: "Ejercicio agregado al módulo." });
    setPregunta("");
    setOpcionesTxt("");
    setCorrecta("");
    setExplicacion("");
  }

  async function eliminarModulo(modulo: Modulo) {
    setMensaje(null);
    if (
      !window.confirm(`¿Eliminar el módulo "${modulo.titulo}"? Esta acción no se puede deshacer.`)
    ) {
      return;
    }

    const { error } = await supabase.from("modulos").delete().eq("id", modulo.id);
    if (error) {
      setMensaje({ ok: false, texto: `No se pudo eliminar el módulo: ${error.message}` });
      return;
    }
    setMensaje({ ok: true, texto: "Módulo eliminado." });
    setModulos((previos) => previos.filter((m) => m.id !== modulo.id));
    if (moduloId === modulo.id) setModuloId("");
  }

  if (cargando || !perfil) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-duo-panel text-duo-muted dark:bg-[#08090D] dark:text-[#A28E96]">
        <MascotaClaret className="h-24 w-24" />
        <p className="text-sm font-bold">Cargando panel del docente…</p>
      </div>
    );
  }

  const totalTareas = modulos.filter((m) => m.tipo === "tarea_semanal").length;
  const totalPracticas = modulos.length - totalTareas;
  const aciertoPromedio =
    resumen.length === 0
      ? 0
      : resumen.reduce((suma, fila) => suma + Number(fila.pct_acierto ?? 0), 0) /
        resumen.length;

  const termino = busqueda.trim().toLowerCase();
  const resumenFiltrado = resumen.filter((f) => {
    const pct = Number(f.pct_acierto);
    if (filtro === "riesgo" && pct >= 60) return false;
    if (filtro === "destacados" && pct < 85) return false;
    return !termino || f.codigo.toLowerCase().includes(termino);
  });

  return (
    <div className="min-h-screen bg-duo-panel pb-24 text-duo-ink dark:bg-[#08090D] dark:text-[#F4EEF0] lg:pb-0">
      <Header perfil={perfil} />

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <section className="relative overflow-hidden rounded-3xl border-2 border-b-[6px] border-[#2E0510] bg-[#5C0A1B] p-6 text-white sm:p-7 [background-image:radial-gradient(circle_at_90%_0%,rgba(245,184,46,0.22),transparent_45%),linear-gradient(125deg,#3A0611,#5C0A1B_55%,#7A1026)]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Etiqueta color="bg-[#F5B82E] text-[#3A0611]">
                  Panel docente
                </Etiqueta>
                <Etiqueta color="bg-white/15 text-white">
                  Solo códigos anónimos
                </Etiqueta>
              </div>
              <h1 className="titulo-editorial text-2xl text-white sm:text-3xl lg:text-4xl">
                Panel del docente
              </h1>
              <p className="max-w-xl text-sm font-semibold leading-relaxed text-white/80">
                Organiza los módulos, agrega ejercicios y revisa el avance del grupo sin exponer
                nombres ni correos.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Boton
                  variante="amarillo"
                  type="button"
                  onClick={() =>
                    document.getElementById("salones")?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  Salones y códigos
                </Boton>
                <Boton
                  variante="fantasma"
                  type="button"
                  onClick={() =>
                    document.getElementById("nuevo-modulo")?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  Crear módulo
                </Boton>
                <Boton
                  variante="fantasma"
                  type="button"
                  onClick={() =>
                    document.getElementById("participacion")?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  Ver desempeño
                </Boton>
              </div>
            </div>
            <MascotaClaret feliz className="h-24 w-24 shrink-0 self-center sm:h-32 sm:w-32" />
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Resumen del panel">
          {[
            {
              titulo: "Módulos activos",
              valor: modulos.length,
              detalle: "Disponibles para el grupo",
              icono: "libro" as const,
              color: "border-duo-blue-dark bg-duo-blue/15 text-duo-blue-dark dark:text-duo-blue",
            },
            {
              titulo: "Tareas semanales",
              valor: totalTareas,
              detalle: "Con fecha límite",
              icono: "ruta" as const,
              color: "border-duo-yellow-dark bg-duo-yellow/20 text-[#7E3D1C] dark:text-duo-yellow",
            },
            {
              titulo: "Práctica libre",
              valor: totalPracticas,
              detalle: "Sin fecha de entrega",
              icono: "trofeo" as const,
              color: "border-duo-green-dark bg-duo-green/15 text-duo-green-dark dark:text-duo-green",
            },
            {
              titulo: "Estudiantes",
              valor: resumen.length,
              detalle: "Identificados por código",
              icono: "usuario" as const,
              color: "border-duo-purple-dark bg-duo-purple/15 text-duo-purple-dark dark:text-duo-purple",
            },
          ].map((dato) => (
            <TarjetaBento
              key={dato.titulo}
              className="border-2 border-b-4 border-duo-line p-4 shadow-[0_4px_0_var(--color-duo-line)] dark:border-white/10 dark:shadow-[0_4px_0_rgba(0,0,0,0.35)]"
            >
              <div className="relative z-10 flex items-center gap-3">
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-b-4 ${dato.color}`}
                >
                  <Icono nombre={dato.icono} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-3xl font-extrabold leading-none tabular-nums text-duo-ink dark:text-white">
                    {dato.valor}
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-duo-ink dark:text-[#EFE7EA]">
                    {dato.titulo}
                  </p>
                  <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                    {dato.detalle}
                  </p>
                </div>
              </div>
            </TarjetaBento>
          ))}
        </section>

        <Tarjeta>
          <BarraAnimada
            valor={aciertoPromedio}
            etiqueta="Acierto promedio del grupo"
            color="bg-duo-green"
          />
          <p className="mt-2 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
            Calculado sobre {resumen.length} códigos anónimos. No se muestran nombres ni correos.
          </p>
        </Tarjeta>

        {mensaje && (
          <div
            role="status"
            className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-bold ${
              mensaje.ok
                ? "border-duo-green bg-duo-green/10 text-duo-green-dark dark:text-duo-green"
                : "border-duo-red bg-duo-red/10 text-duo-red-dark dark:text-duo-red"
            }`}
          >
            <Icono
              nombre={mensaje.ok ? "check" : "x"}
              className="mt-0.5 h-4 w-4 shrink-0"
            />
            <span>{mensaje.texto}</span>
          </div>
        )}

        <SalonesCodigos />

        <div className="grid gap-6 lg:grid-cols-2">
          <div id="nuevo-modulo">
            <Tarjeta>
              <EncabezadoTarjeta
                icono="libro"
                paso="Paso 1"
                titulo="Nuevo módulo"
                color="border-duo-blue-dark bg-duo-blue/15 text-duo-blue-dark dark:text-duo-blue"
              />
              <form onSubmit={crearModulo} className="space-y-4" noValidate>
                <Campo id="titulo" texto="Título" error={erroresModulo.titulo}>
                  <input
                    id="titulo"
                    className={campo}
                    value={titulo}
                    onChange={(e) => setTitulo(e.target.value)}
                    placeholder="Ej. The present simple"
                  />
                </Campo>
                <Campo id="tema" texto="Tema gramatical" error={erroresModulo.tema}>
                  <input
                    id="tema"
                    className={campo}
                    value={tema}
                    onChange={(e) => setTema(e.target.value)}
                    placeholder="Ej. Uso de do / does"
                  />
                </Campo>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Campo id="tipo" texto="Tipo">
                    <select
                      id="tipo"
                      className={campo}
                      value={tipo}
                      onChange={(e) => setTipo(e.target.value as TipoModulo)}
                    >
                      <option value="practica_libre">Práctica libre</option>
                      <option value="tarea_semanal">Tarea semanal</option>
                    </select>
                  </Campo>
                  <Campo id="dif" texto="Dificultad">
                    <select
                      id="dif"
                      className={campo}
                      value={dificultad}
                      onChange={(e) => setDificultad(e.target.value as Dificultad)}
                    >
                      {ORDEN_DIFICULTAD.map((d) => (
                        <option key={d} value={d}>
                          {ETIQUETA_DIFICULTAD[d]}
                        </option>
                      ))}
                    </select>
                  </Campo>
                </div>
                {tipo === "tarea_semanal" && (
                  <Campo id="limite" texto="Fecha límite" error={erroresModulo.limite}>
                    <input
                      id="limite"
                      type="datetime-local"
                      className={campo}
                      value={limite}
                      onChange={(e) => setLimite(e.target.value)}
                    />
                  </Campo>
                )}
                <Boton variante="verde" type="submit" className="w-full">
                  Crear módulo
                </Boton>
              </form>
            </Tarjeta>
          </div>

          <div id="nuevo-ejercicio">
            <Tarjeta>
              <EncabezadoTarjeta
                icono="ruta"
                paso="Paso 2"
                titulo="Nuevo ejercicio"
                color="border-duo-purple-dark bg-duo-purple/15 text-duo-purple-dark dark:text-duo-purple"
              />
              <form onSubmit={crearEjercicio} className="space-y-4" noValidate>
                <Campo id="modulo" texto="Módulo" error={erroresEjercicio.modulo}>
                  <select
                    id="modulo"
                    className={campo}
                    value={moduloId}
                    onChange={(e) => setModuloId(e.target.value)}
                  >
                    <option value="">Selecciona un módulo…</option>
                    {modulos.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.titulo} ({m.tipo === "tarea_semanal" ? "tarea" : "práctica"} ·{" "}
                        {ETIQUETA_DIFICULTAD[m.nivel_dificultad]})
                      </option>
                    ))}
                  </select>
                </Campo>
                <Campo id="pregunta" texto="Pregunta" error={erroresEjercicio.pregunta}>
                  <textarea
                    id="pregunta"
                    rows={2}
                    className={campo}
                    value={pregunta}
                    onChange={(e) => setPregunta(e.target.value)}
                    placeholder="Ej. Complete: She ___ to school every day."
                  />
                </Campo>
                <Campo id="opciones" texto="Opciones (una por línea)" error={erroresEjercicio.opciones}>
                  <textarea
                    id="opciones"
                    rows={4}
                    className={campo}
                    value={opcionesTxt}
                    onChange={(e) => setOpcionesTxt(e.target.value)}
                    placeholder={"goes\ngo\ngoing"}
                  />
                </Campo>
                <Campo id="correcta" texto="Respuesta correcta" error={erroresEjercicio.correcta}>
                  <select
                    id="correcta"
                    className={campo}
                    value={correcta}
                    onChange={(e) => setCorrecta(e.target.value)}
                  >
                    <option value="">Selecciona la opción correcta…</option>
                    {opciones.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </Campo>
                <Campo
                  id="explicacion"
                  texto="Explicación si el estudiante falla"
                  error={erroresEjercicio.explicacion}
                >
                  <textarea
                    id="explicacion"
                    rows={2}
                    className={campo}
                    value={explicacion}
                    onChange={(e) => setExplicacion(e.target.value)}
                    placeholder="Explica la regla gramatical de forma breve."
                  />
                </Campo>
                <Campo id="xp" texto="XP de recompensa">
                  <input
                    id="xp"
                    type="number"
                    min={1}
                    max={100}
                    className={campo}
                    value={xp}
                    onChange={(e) =>
                      setXp(Math.min(100, Math.max(1, Number(e.target.value) || 10)))
                    }
                  />
                </Campo>
                <Boton variante="morado" type="submit" className="w-full">
                  Agregar ejercicio
                </Boton>
              </form>
            </Tarjeta>
          </div>
        </div>

        <Tarjeta>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-duo-line pb-4 dark:border-white/10">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-duo-green-dark bg-duo-green/15 text-duo-green-dark dark:text-duo-green">
                <Icono nombre="trofeo" />
              </span>
              <div>
                <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                  Biblioteca
                </p>
                <h2 className="titulo-editorial text-lg uppercase text-duo-ink dark:text-white">
                  Módulos creados
                </h2>
              </div>
            </div>
            <Etiqueta color="bg-duo-panel text-duo-ink dark:bg-[#141824] dark:text-[#EFE7EA]">
              {modulos.length} módulos
            </Etiqueta>
          </div>

          {cargandoDatos ? (
            <p className="py-6 text-sm font-bold text-duo-muted dark:text-[#A28E96]">
              Cargando módulos…
            </p>
          ) : modulos.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <MascotaClaret className="h-24 w-24" />
              <p className="text-sm font-bold uppercase text-duo-ink dark:text-white">
                Todavía no hay módulos
              </p>
              <p className="max-w-md text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                Crea el primer módulo y luego agrégale ejercicios desde el formulario anterior.
              </p>
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {modulos.map((m) => (
                <li
                  key={m.id}
                  className="rounded-2xl border-2 border-b-4 border-duo-line bg-white p-4 dark:border-white/10 dark:bg-[#141824]/60"
                >
                  <div className="flex flex-wrap gap-1.5">
                    <Etiqueta color={COLOR_DIFICULTAD[m.nivel_dificultad]}>
                      {ETIQUETA_DIFICULTAD[m.nivel_dificultad]}
                    </Etiqueta>
                    <Etiqueta
                      color={
                        m.tipo === "tarea_semanal"
                          ? "bg-duo-yellow/20 text-[#7E3D1C] dark:text-duo-yellow"
                          : "bg-duo-blue/15 text-duo-blue-dark dark:text-duo-blue"
                      }
                    >
                      {m.tipo === "tarea_semanal" ? "Tarea semanal" : "Práctica libre"}
                    </Etiqueta>
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-duo-ink dark:text-white">
                    {m.titulo}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                    {m.tema_gramatical}
                  </p>
                  <p className="mt-2 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                    {formatearLimite(m.fecha_limite)}
                  </p>
                  <Boton
                    variante="rojo"
                    type="button"
                    className="mt-3 w-full px-3 py-2"
                    onClick={() => eliminarModulo(m)}
                  >
                    Eliminar
                  </Boton>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>

        <div id="participacion">
          <Tarjeta>
            <div className="mb-5 flex flex-col gap-3 border-b border-duo-line pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
              <div>
                <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                  Privacidad del grupo
                </p>
                <h2 className="titulo-editorial text-lg uppercase text-duo-ink dark:text-white">
                  Participación y desempeño
                </h2>
                <p className="mt-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                  Los estudiantes aparecen solo por su código anónimo.
                </p>
              </div>
              <Etiqueta color="bg-duo-purple/15 text-duo-purple-dark dark:text-duo-purple">
                Códigos anónimos
              </Etiqueta>
            </div>

            {resumen.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <MascotaClaret className="h-24 w-24" />
                <p className="text-sm font-bold uppercase text-duo-ink dark:text-white">
                  Aún no hay estudiantes registrados
                </p>
                <p className="max-w-md text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                  Cuando los estudiantes practiquen, verás aquí su avance con códigos anónimos.
                </p>
              </div>
            ) : (
              <>
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div role="group" aria-label="Filtrar estudiantes" className="flex flex-wrap gap-2">
                  {([
                    ["todos", `Todos (${resumen.length})`],
                    ["riesgo", `Necesitan apoyo (${resumen.filter((f) => Number(f.pct_acierto) < 60).length})`],
                    ["destacados", `Destacados (${resumen.filter((f) => Number(f.pct_acierto) >= 85).length})`],
                  ] as const).map(([id, texto]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={filtro === id}
                      onClick={() => setFiltro(id)}
                      className={`min-h-[40px] rounded-xl border-2 border-b-4 px-3.5 text-xs font-extrabold transition active:translate-y-0.5 active:border-b-2 ${
                        filtro === id
                          ? "border-[#5C0A1B] bg-[#B81D38] text-white"
                          : "border-duo-line bg-white text-duo-ink hover:border-[#B81D38]/50 dark:border-white/10 dark:bg-[#141824] dark:text-[#EFE7EA]"
                      }`}
                    >
                      {texto}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  aria-label="Buscar por código"
                  placeholder="Buscar código…"
                  className="min-h-[44px] w-full rounded-xl border-2 border-duo-line bg-white px-3.5 text-sm font-semibold text-duo-ink outline-none focus:border-[#B81D38] sm:w-56 dark:border-white/10 dark:bg-[#141824] dark:text-[#F4EEF0]"
                />
              </div>
              <div className="overflow-x-auto rounded-2xl border-2 border-duo-line dark:border-white/10">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-[#FAF7F2] text-xs font-extrabold text-[#7A1026] dark:bg-[#141824] dark:text-[#D9CDD2]">
                    <tr>
                      <th className="px-3 py-2.5">Código</th>
                      <th className="px-3 py-2.5">Intentos</th>
                      <th className="px-3 py-2.5">Aciertos</th>
                      <th className="px-3 py-2.5">% acierto</th>
                      <th className="px-3 py-2.5">Ejercicios distintos</th>
                      <th className="px-3 py-2.5">XP</th>
                      <th className="px-3 py-2.5">Nivel</th>
                      <th className="px-3 py-2.5">Racha</th>
                      <th className="px-3 py-2.5">Última práctica</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-duo-line dark:divide-white/10">
                    {resumenFiltrado.map((f) => (
                      <tr key={f.codigo} className="font-semibold text-duo-ink transition-colors hover:bg-[#FDF2F4] dark:text-[#EFE7EA] dark:hover:bg-white/5">
                        <td className="px-3 py-2.5">
                          <span className="rounded-lg bg-duo-purple/15 px-2.5 py-1 font-bold text-duo-purple-dark dark:text-duo-purple">
                            {f.codigo}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">{f.intentos_total}</td>
                        <td className="px-3 py-2.5">{f.aciertos}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <BarraAnimada
                              valor={Number(f.pct_acierto)}
                              color="bg-[#16A34A]"
                              className="w-24"
                            />
                            <span className="text-xs font-bold">{f.pct_acierto}%</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">{f.ejercicios_distintos}</td>
                        <td className="px-3 py-2.5">{f.xp}</td>
                        <td className="px-3 py-2.5">{f.nivel_actual}</td>
                        <td className="px-3 py-2.5">{f.racha}</td>
                        <td className="px-3 py-2.5">{f.ultima ?? "—"}</td>
                      </tr>
                    ))}
                    {resumenFiltrado.length === 0 && (
                      <tr>
                        <td colSpan={9} className="px-3 py-6 text-center text-sm font-bold text-duo-muted dark:text-[#A28E96]">
                          Ningún código coincide con el filtro.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              </>
            )}
          </Tarjeta>
        </div>
      </main>
    </div>
  );
}
