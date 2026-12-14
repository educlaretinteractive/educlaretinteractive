"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Boton, EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { validarTextoLibre } from "@/lib/moderacion";
import {
  CATEGORIAS_SOPORTE,
  CLAVE_RUTA_PREVIA,
  LIMITES_SOPORTE,
  categoriaDesdeRuta,
  type CategoriaSoporte,
} from "@/lib/soporte";
import { supabase } from "@/lib/supabase";
import { unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

const CAMPO =
  "w-full rounded-xl bg-tarjeta px-3.5 py-2.5 text-[1rem] outline-none ring-1 ring-inset ring-tinta/15 transition-shadow placeholder:text-tinta-tenue hover:ring-tinta/25 focus:ring-2 focus:ring-cobalto";

export function VistaSoporte() {
  const { perfil, cargando } = usePerfil();
  if (cargando || !perfil) return <PantallaCarga texto="Abriendo soporte" />;
  return <FormularioSoporte />;
}

function rutaPrevia(): string {
  if (typeof window === "undefined") return "";
  return window.sessionStorage.getItem(CLAVE_RUTA_PREVIA) ?? "";
}

function FormularioSoporte() {
  const [ruta, setRuta] = useState(rutaPrevia);
  const [categoria, setCategoria] = useState<CategoriaSoporte>(() => categoriaDesdeRuta(rutaPrevia()));
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [pasos, setPasos] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const t = titulo.trim();
    const d = descripcion.trim();
    if (t.length < LIMITES_SOPORTE.titulo.min) {
      setError(`Escribe un título de al menos ${LIMITES_SOPORTE.titulo.min} caracteres.`);
      return;
    }
    if (d.length < LIMITES_SOPORTE.descripcion.min) {
      setError(`Cuéntanos qué pasó con al menos ${LIMITES_SOPORTE.descripcion.min} caracteres.`);
      return;
    }
    for (const [valor, etiqueta] of [
      [t, "El título"],
      [d, "La descripción"],
      [pasos, "Los pasos"],
    ] as const) {
      const v = validarTextoLibre(valor, etiqueta);
      if (!v.valido) {
        setError(v.mensaje);
        return;
      }
    }

    setEnviando(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setError("Tu sesión venció. Entra de nuevo para enviar el reporte.");
        return;
      }
      const respuesta = await fetch("/api/soporte", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ titulo: t, categoria, descripcion: d, pasos: pasos.trim(), ruta: ruta.trim() }),
      });
      const resultado = (await respuesta.json().catch(() => null)) as { ok: boolean; mensaje?: string } | null;
      if (!resultado?.ok) {
        setError(resultado?.mensaje ?? "No pudimos enviar el reporte. Revisa la conexión e inténtalo de nuevo.");
        return;
      }
      setEnviado(true);
      setTitulo("");
      setDescripcion("");
      setPasos("");
    } catch {
      setError("No pudimos enviar el reporte. Revisa la conexión e inténtalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto max-w-[78rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
      <header>
        <h1 className="ancho-80 text-[clamp(2.24rem,3.96vw,3.1rem)] font-semibold leading-[1.02]">Soporte</h1>
        <p className="mt-3 max-w-xl text-[1.02rem] text-tinta-suave">
          ¿Algo no funciona? Cuéntanos qué viste y lo revisamos. Mientras más claro, más rápido lo arreglamos.
        </p>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
        {enviado ? (
          <section
            aria-labelledby="titulo-enviado"
            className="rounded-3xl bg-tarjeta p-6 shadow-plana sm:p-8"
          >
            <span className="grid size-11 place-items-center rounded-full bg-menta-claro text-menta-hondo" aria-hidden>
              <Icono nombre="check" tamano={22} grosor={2.6} />
            </span>
            <h2 id="titulo-enviado" className="ancho-85 mt-4 text-[clamp(1.44rem,1.92vw,1.92rem)] font-semibold">
              ¡Reporte enviado!
            </h2>
            <p role="status" className="mt-2 max-w-lg text-tinta-suave">
              Gracias por avisarnos. Ya lo recibimos y lo vamos a revisar.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Boton tono="tinta" onClick={() => setEnviado(false)}>
                Enviar otro reporte
              </Boton>
              <EnlaceBoton tono="papel" href="/configuracion">
                Volver a Configuración
              </EnlaceBoton>
            </div>
          </section>
        ) : (
          <form
            onSubmit={(e) => void enviar(e)}
            noValidate
            aria-labelledby="titulo-formulario"
            className="min-w-0 rounded-3xl bg-tarjeta p-6 shadow-plana sm:p-8"
          >
            <h2 id="titulo-formulario" className="ancho-85 text-[clamp(1.44rem,1.92vw,1.92rem)] font-semibold">
              Reportar un problema
            </h2>

            <div className="mt-6 grid gap-5">
              <Campo id="titulo" etiqueta="Título" cuenta={`${titulo.length}/${LIMITES_SOPORTE.titulo.max}`}>
                <input
                  id="titulo"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  maxLength={LIMITES_SOPORTE.titulo.max}
                  placeholder="Ej.: El audio no suena en la lección 3"
                  className={CAMPO}
                  required
                />
              </Campo>

              <div className="grid gap-5 sm:grid-cols-2">
                <Campo id="categoria" etiqueta="Pantalla afectada">
                  <select
                    id="categoria"
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value as CategoriaSoporte)}
                    className={unir(CAMPO, "appearance-none")}
                  >
                    {CATEGORIAS_SOPORTE.map((c) => (
                      <option key={c.valor} value={c.valor}>
                        {c.etiqueta}
                      </option>
                    ))}
                  </select>
                </Campo>
                <Campo id="ruta" etiqueta="Ruta donde ocurrió">
                  <input
                    id="ruta"
                    value={ruta}
                    onChange={(e) => setRuta(e.target.value)}
                    maxLength={LIMITES_SOPORTE.ruta.max}
                    placeholder="/ranked"
                    spellCheck={false}
                    autoCapitalize="none"
                    className={unir(CAMPO, "font-mono text-[0.92rem]")}
                  />
                </Campo>
              </div>

              <Campo
                id="descripcion"
                etiqueta="¿Qué pasó?"
                cuenta={`${descripcion.length}/${LIMITES_SOPORTE.descripcion.max}`}
              >
                <textarea
                  id="descripcion"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  maxLength={LIMITES_SOPORTE.descripcion.max}
                  rows={5}
                  placeholder="Describe lo que viste y lo que esperabas ver."
                  className={unir(CAMPO, "resize-y")}
                  required
                />
              </Campo>

              <Campo
                id="pasos"
                etiqueta="Pasos para reproducirlo (opcional)"
                cuenta={`${pasos.length}/${LIMITES_SOPORTE.pasos.max}`}
              >
                <textarea
                  id="pasos"
                  value={pasos}
                  onChange={(e) => setPasos(e.target.value)}
                  maxLength={LIMITES_SOPORTE.pasos.max}
                  rows={4}
                  placeholder={"1. Entro a Práctica\n2. Abro la lección 3\n3. Toco el altavoz"}
                  className={unir(CAMPO, "resize-y")}
                />
              </Campo>
            </div>

            {error && (
              <p role="alert" className="mt-5 rounded-xl bg-error-claro px-4 py-3 font-medium text-error-hondo">
                {error}
              </p>
            )}

            <Boton type="submit" tono="tinta" className="mt-6" disabled={enviando}>
              {enviando ? "Enviando…" : "Enviar reporte"}
            </Boton>
          </form>
        )}

        <aside aria-label="Consejos" className="lg:pt-2">
          <h2 className="font-display text-[1.05rem] font-semibold">Para que podamos ayudarte</h2>
          <ul className="mt-3 grid gap-3 text-[0.95rem] text-tinta-suave">
            <li className="flex gap-3">
              <span className="mt-[0.55rem] size-1.5 shrink-0 rounded-full bg-sol" aria-hidden />
              Di en qué pantalla estabas y qué tocaste justo antes del problema.
            </li>
            <li className="flex gap-3">
              <span className="mt-[0.55rem] size-1.5 shrink-0 rounded-full bg-menta" aria-hidden />
              Escribe los pasos en orden: así podemos repetir el error.
            </li>
            <li className="flex gap-3">
              <span className="mt-[0.55rem] size-1.5 shrink-0 rounded-full bg-coral" aria-hidden />
              Usa un lenguaje respetuoso. Los reportes con insultos no se envían.
            </li>
          </ul>
          <p className="mt-6 border-t border-tinta/10 pt-4 text-[0.88rem] text-tinta-tenue">
            Tu nombre, tu correo y la hora del envío se incluyen en el reporte para poder responderte.
          </p>
        </aside>
      </div>
    </div>
  );
}

function Campo({
  id,
  etiqueta,
  cuenta,
  children,
}: {
  id: string;
  etiqueta: string;
  cuenta?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-display text-[0.92rem] font-medium">
          {etiqueta}
        </label>
        {cuenta && <span className="numeros text-[0.8rem] text-tinta-tenue">{cuenta}</span>}
      </div>
      {children}
    </div>
  );
}
