"use client";

import { use, useEffect, useState, type FormEvent } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { Aguila } from "../Aguila";
import { Boton, EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { CampoCodigo, useValidacionCodigo } from "./CampoCodigo";
import { accesoActivo, esStaff } from "@/lib/acceso";
import { activarCodigo, FORMATO_CODIGO, validarCodigo } from "@/lib/codigosAcceso";
import { supabase } from "@/lib/supabase";
import { usePerfil } from "@/lib/usePerfil";

const PARTES_CODIGO = [
  { texto: "CLR", explica: "Colegio Claret" },
  { texto: "6B", explica: "Grado y sección" },
  { texto: "7X4K9", explica: "Cinco caracteres solo tuyos" },
];

export function VistaActivar() {
  use(browser("La activación usa la sesión del navegador."));
  const router = useRouter();
  const { perfil, cargando, refrescar } = usePerfil();
  const [codigo, setCodigo] = useState("");
  const [activando, setActivando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { normalizado, info, validando, formatoValido } = useValidacionCodigo(codigo);

  useEffect(() => {
    if (!cargando && perfil && esStaff(perfil) && accesoActivo(perfil)) router.replace("/docente");
  }, [cargando, perfil, router]);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!formatoValido) {
      setError(`Escribe un código válido, por ejemplo ${FORMATO_CODIGO}.`);
      return;
    }
    setActivando(true);
    try {
      const resultado = info ?? (await validarCodigo(normalizado));
      if (!resultado.valido) throw new Error(resultado.mensaje);
      await activarCodigo(normalizado);
      await refrescar();
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo activar el código.");
    } finally {
      setActivando(false);
    }
  }

  async function salir() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (cargando) return <PantallaCarga texto="Preparando la activación" />;

  if (!perfil) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-6 px-6 py-16">
        <Aguila tamano={130} animo="atenta" decorativa />
        <h1 className="ancho-85 text-[clamp(1.84rem,3.3vw,2.23rem)] font-semibold">Primero entra a tu cuenta.</h1>
        <p className="max-w-md text-lg text-tinta-suave">Después podrás escribir el código de tu salón.</p>
        <EnlaceBoton href="/login" tono="tinta" tamano="lg" className="self-start">
          Ir a entrar
        </EnlaceBoton>
      </main>
    );
  }

  const yaActivo = accesoActivo(perfil);
  const nombre = perfil.nombre_completo.trim().split(/\s+/)[0] || "estudiante";

  if (!yaActivo) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-6 px-6 py-16">
        <Aguila tamano={130} animo="atenta" decorativa />
        <h1 className="ancho-85 text-3xl font-semibold">Tu acceso está suspendido.</h1>
        <p className="max-w-md text-lg text-tinta-suave">Pide a un administrador que revise tu cuenta. Tu progreso se conserva.</p>
        <Boton tono="tinta" tamano="lg" className="self-start" onClick={() => void salir()}>Cerrar sesión</Boton>
      </main>
    );
  }

  return (
    <main className="mx-auto grid grid-cols-1 min-h-dvh max-w-6xl items-center gap-12 px-5 py-12 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-16">
      <div>
        <p className="font-display text-lg font-bold text-tinta-suave">Hola, {nombre}.</p>
        <h1 className="ancho-80 mt-1 text-[clamp(2.08rem,3.6vw,2.73rem)] font-semibold">
          {yaActivo ? "¿Te cambiaron de salón?" : "Activa tu acceso con el código del salón."}
        </h1>
        <p className="mt-3 max-w-lg text-lg text-tinta-suave">
          {yaActivo
            ? "Escribe el código nuevo que te dio tu docente. Tu progreso, tu XP y tu racha se quedan contigo."
            : "Tu cuenta ya existe, pero necesita un código para unirse a tu salón y entrar al camino."}
        </p>

        <form onSubmit={(e) => void enviar(e)} className="mt-8 max-w-[29rem] space-y-5" noValidate>
          <CampoCodigo
            valor={codigo}
            alCambiar={setCodigo}
            info={info}
            validando={validando}
            formatoValido={formatoValido}
            alFallarPegado={setError}
          />
          {error && (
            <p role="alert" className="rounded-2xl bg-error-claro px-4 py-3 font-bold text-error-hondo">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Boton type="submit" tono="tinta" tamano="lg" disabled={activando}>
              {activando ? "Activando…" : yaActivo ? "Cambiar de salón" : "Activar y entrar"}
            </Boton>
            {yaActivo ? (
              <EnlaceBoton href="/dashboard" tono="papel" tamano="lg">
                Volver al camino
              </EnlaceBoton>
            ) : (
              <button
                type="button"
                onClick={() => void salir()}
                className="px-2 font-display font-bold text-tinta-suave underline underline-offset-4 hover:text-tinta"
              >
                No es mi cuenta, salir
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="relative">
        <div className="relative rounded-3xl bg-sol p-7 sm:p-9">
          <p className="relative z-[2] font-display text-lg font-bold">Así se lee un código</p>
          <ol className="relative z-[2] mt-5 flex flex-wrap items-start gap-2">
            {PARTES_CODIGO.map((parte, i) => (
              <li key={parte.texto} className="flex items-start gap-2">
                {i > 0 && <span className="pt-3 font-display text-2xl font-semibold text-sol-hondo">-</span>}
                <span>
                  <span className="numeros block rounded-2xl bg-tarjeta px-3.5 py-2 font-display text-[1.7rem] font-semibold tracking-[0.06em] shadow-plana">
                    {parte.texto}
                  </span>
                  <span className="mt-2 block max-w-[8rem] text-[0.92rem] font-bold leading-tight">{parte.explica}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <Aguila tamano={130} animo="atenta" decorativa className="absolute -bottom-16 -left-6 z-[2] sm:-left-12" />
      </div>
    </main>
  );
}
