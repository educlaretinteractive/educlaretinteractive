"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Boton, Icono, Tarjeta } from "@/components/ui";
import { esStaff } from "@/lib/acceso";
import {
  activarCodigo,
  FORMATO_CODIGO,
  normalizarCodigo,
  validarCodigo,
  validarFormatoCodigo,
  type ResultadoValidacionCodigo,
} from "@/lib/codigosAcceso";
import { usePerfil } from "@/lib/usePerfil";

export default function ActivarPage() {
  const router = useRouter();
  const { perfil, cargando, refrescar } = usePerfil();
  const [codigo, setCodigo] = useState("");
  const [infoCodigo, setInfoCodigo] = useState<ResultadoValidacionCodigo | null>(null);
  const [validando, setValidando] = useState(false);
  const [activando, setActivando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const codigoNormalizado = normalizarCodigo(codigo);
  const info = infoCodigo?.codigo === codigoNormalizado ? infoCodigo : null;

  useEffect(() => {
    if (cargando || !perfil) return;
    if (esStaff(perfil)) router.replace("/docente");
  }, [cargando, perfil, router]);

  useEffect(() => {
    if (!validarFormatoCodigo(codigoNormalizado)) return;

    let cancelado = false;
    const temporizador = setTimeout(() => {
      setValidando(true);
      void validarCodigo(codigoNormalizado).then((resultado) => {
        if (cancelado) return;
        setInfoCodigo(resultado);
        setValidando(false);
      });
    }, 350);

    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, [codigoNormalizado]);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!validarFormatoCodigo(codigoNormalizado)) {
      setError(`Escribe un código válido, por ejemplo ${FORMATO_CODIGO}.`);
      return;
    }

    setActivando(true);
    try {
      const resultado =
        info?.codigo === codigoNormalizado
          ? info
          : await validarCodigo(codigoNormalizado);
      if (!resultado?.valido) {
        throw new Error(resultado?.mensaje ?? "Ese código no está disponible.");
      }
      await activarCodigo(codigoNormalizado);
      await refrescar();
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo activar el código.");
    } finally {
      setActivando(false);
    }
  }

  if (cargando || !perfil) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-duo-panel px-4 dark:bg-[#08090D]">
        <p className="text-sm font-bold text-duo-muted">
          Preparando la activación…
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-duo-panel px-4 py-8 text-duo-ink sm:px-6 lg:px-8 dark:bg-[#08090D] dark:text-[#F4EEF0]">
      <div className="mx-auto grid w-full max-w-6xl gap-5 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
        <section
          className="relative overflow-hidden rounded-[1.75rem] border-2 border-[#4C0C1C] shadow-[0_5px_0_#4C0C1C] p-6 text-white sm:p-8"
          style={{
            backgroundImage:
              "radial-gradient(circle at 8% 0%, rgba(180,43,67,0.34), transparent 40%), radial-gradient(circle at 92% 112%, rgba(217,160,117,0.14), transparent 44%), linear-gradient(125deg, #23030A 0%, #3A0611 48%, #5A0B1A 100%)",
          }}
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.09] [background-image:linear-gradient(to_right,rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:48px_48px]" />
          <div aria-hidden="true" className="halo-lento pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-[#B42B43]/25 blur-3xl" />
          <div className="relative space-y-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#E3B08A]">
                <Icono nombre="corona" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#D9A075]">
                  Acceso Claret
                </p>
                <h1 className="titulo-editorial text-2xl leading-tight sm:text-3xl">
                  Activa tu salón
                </h1>
              </div>
            </div>
            <p className="max-w-md text-sm font-normal leading-relaxed text-[#E9C3A4]/90">
              Tu cuenta necesita un código único de estudiante. Escríbelo tal como te lo
              entregó tu docente para quedar inscrito en tu salón.
            </p>
            <ol className="space-y-2.5 border-t border-white/12 pt-5">
              {[
                "Pide el código único a tu docente.",
                "Verifica que el salón detectado sea el tuyo.",
                "Confirma y entra al camino de aprendizaje.",
              ].map((paso, indice) => (
                <li key={paso} className="flex items-start gap-3 text-xs font-normal leading-relaxed text-[#F4E5E9]/85">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[11px] font-semibold tabular-nums text-[#E3B08A]">
                    {indice + 1}
                  </span>
                  {paso}
                </li>
              ))}
            </ol>
            <div className="rounded-xl border border-white/12 bg-black/20 px-4 py-3">
              <p className="text-[10px] font-semibold text-[#D9A075]">
                Formato del código
              </p>
              <p className="mt-1 font-mono text-sm font-bold tracking-widest">CLR-11A-XXXXX</p>
              <p className="mt-1 text-[11px] font-normal text-[#E9C3A4]/80">
                Grados 1–11 · Secciones A–E
              </p>
            </div>
          </div>
        </section>

        <Tarjeta className="space-y-4">
          <div>
            <p className="text-[11px] font-semibold text-claret-700 dark:text-[#E3B08A]">
              Código de salón / estudiante
            </p>
            <h2 className="titulo-editorial mt-1 text-lg text-duo-ink dark:text-white">
              Confirma tu inscripción
            </h2>
          </div>

          <form onSubmit={enviar} className="space-y-4">
            <div>
              <label
                htmlFor="codigo-activacion"
                className="mb-1.5 block text-xs font-semibold text-duo-muted dark:text-[#A28E96]"
              >
                Escribe el código
              </label>
              <input
                id="codigo-activacion"
                value={codigo}
                onChange={(e) => {
                  setCodigo(normalizarCodigo(e.target.value));
                  setError(null);
                  setValidando(false);
                }}
                placeholder={FORMATO_CODIGO}
                maxLength={13}
                autoCapitalize="characters"
                spellCheck={false}
                autoComplete="off"
                className="entrada-amigable w-full rounded-xl border border-duo-line bg-white px-4 py-3 font-mono text-sm font-bold uppercase tracking-widest text-duo-ink outline-none placeholder:font-bold placeholder:tracking-normal placeholder:text-duo-muted focus:border-claret-500 dark:border-white/10 dark:bg-[#0E1119] dark:text-white"
                required
              />
              <p className="mt-1.5 text-[11px] font-normal text-duo-muted dark:text-[#A28E96]">
                Formato: {FORMATO_CODIGO} · grados 1–11 · secciones A–E
              </p>
            </div>

            {validando && (
              <p role="status" className="text-xs font-bold text-duo-muted">
                Comprobando código…
              </p>
            )}
            {info && (
              <div
                role={info.valido ? "status" : "alert"}
                className={`rounded-xl border px-4 py-3 text-xs font-bold leading-relaxed ${
                  info.valido
                    ? "border-[#DE98A4] bg-[#F6E1E5] text-[#7C1428] dark:border-[#B42B43]/40 dark:bg-[#B42B43]/10 dark:text-[#E38A98]"
                    : "border-duo-red bg-[#FDF2F4] text-duo-red-dark dark:border-[#C81E3C]/40 dark:bg-[#C81E3C]/10 dark:text-[#E38A98]"
                }`}
              >
                {info.valido && info.grado && info.letra ? (
                  <>
                    <strong>Salón detectado:</strong> Grado {info.grado} · Sección{" "}
                    {info.letra}. Confirma que es tu clase antes de continuar.
                  </>
                ) : (
                  info.mensaje
                )}
              </div>
            )}
            {error && (
              <p role="alert" className="animar-shake rounded-xl border border-duo-red bg-[#FDF2F4] px-4 py-3 text-xs font-bold text-duo-red-dark dark:bg-[#C81E3C]/12 dark:text-[#E38A98]">
                {error}
              </p>
            )}

            <Boton type="submit" disabled={activando || validando} className="w-full py-3.5 text-sm">
              {activando ? "Activando…" : "Activar mi salón"}
            </Boton>
          </form>
        </Tarjeta>
      </div>
    </main>
  );
}
