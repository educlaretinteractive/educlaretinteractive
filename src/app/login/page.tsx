"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { accesoActivo, destinoSegunRol } from "@/lib/acceso";
import { perfilActual, refrescarPerfil } from "@/lib/usePerfil";
import { Boton, LogoClaret, MascotaClaret } from "@/components/ui";
import { Turnstile, TURNSTILE_SITEKEY } from "@/components/Turnstile";
import {
  mensajeErrorVerificacion,
  reenviarConfirmacion,
  urlDeConfirmacion,
} from "@/lib/verificacionCorreo";
import {
  FORMATO_CODIGO,
  mensajeErrorRegistro,
  normalizarCodigo,
  validarCodigo,
  validarFormatoCodigo,
  type ResultadoValidacionCodigo,
} from "@/lib/codigosAcceso";

export default function Login() {
  const router = useRouter();
  const reducir = useReducedMotion();
  const [modo, setModo] = useState<"login" | "registro">("login");
  const [nombre, setNombre] = useState("");
  const [codigo, setCodigo] = useState("");
  const [infoCodigo, setInfoCodigo] = useState<ResultadoValidacionCodigo | null>(null);
  const [validandoCodigo, setValidandoCodigo] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [correoPendiente, setCorreoPendiente] = useState<string | null>(null);
  const [reenviando, setReenviando] = useState(false);
  const [comprobando, setComprobando] = useState(false);
  const [tokenCaptcha, setTokenCaptcha] = useState<string | null>(null);
  const [reinicioCaptcha, setReinicioCaptcha] = useState(0);

  const codigoNormalizado = normalizarCodigo(codigo);
  // Se deriva del código actual para no tener que limpiar el estado en un efecto.
  const codigoInfo =
    modo === "registro" && infoCodigo?.codigo === codigoNormalizado
      ? infoCodigo
      : null;

  const irAlDestino = useCallback(async () => {
    await refrescarPerfil();
    const perfil = perfilActual();
    if (!perfil) {
      router.replace("/login");
    } else {
      router.replace(accesoActivo(perfil) ? destinoSegunRol(perfil) : "/activar");
    }
    router.refresh();
  }, [router]);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      if (sesion?.user) {
        // No bloquear el refresco de token dentro del callback de Supabase.
        setTimeout(() => void irAlDestino(), 0);
      }
    });
    return () => subscription.unsubscribe();
  }, [irAlDestino]);

  useEffect(() => {
    if (modo !== "registro" || !validarFormatoCodigo(codigoNormalizado)) return;

    let cancelado = false;
    const temporizador = setTimeout(() => {
      setValidandoCodigo(true);
      void validarCodigo(codigoNormalizado).then((resultado) => {
        if (cancelado) return;
        setInfoCodigo(resultado);
        setValidandoCodigo(false);
      });
    }, 350);

    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, [modo, codigoNormalizado]);

  async function reenviar() {
    if (!correoPendiente) return;
    setError(null);
    setAviso(null);
    if (TURNSTILE_SITEKEY && !tokenCaptcha) {
      setError("Espera a que termine la verificación de seguridad e inténtalo de nuevo.");
      return;
    }
    setReenviando(true);
    try {
      await reenviarConfirmacion(correoPendiente, tokenCaptcha ?? undefined);
      setAviso("Te enviamos un correo nuevo. Revisa también la carpeta de spam.");
    } catch (err) {
      setError(mensajeErrorVerificacion(err));
    } finally {
      setReenviando(false);
      setReinicioCaptcha((n) => n + 1);
    }
  }

  async function yaConfirme() {
    setError(null);
    setAviso(null);
    setComprobando(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setError("Todavía no detectamos la confirmación. Abre el enlace del correo y vuelve aquí.");
        return;
      }
      await irAlDestino();
    } catch (err) {
      setError(mensajeErrorVerificacion(err));
    } finally {
      setComprobando(false);
    }
  }

  async function pegarCodigo() {
    setError(null);
    setValidandoCodigo(false);
    try {
      if (!navigator.clipboard?.readText) {
        throw new Error("Portapapeles no disponible");
      }
      setCodigo(normalizarCodigo(await navigator.clipboard.readText()));
    } catch {
      setError("No pudimos leer el portapapeles. Pega el código con Ctrl+V.");
    }
  }

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setAviso(null);
    if (TURNSTILE_SITEKEY && !tokenCaptcha) {
      setError("Espera a que termine la verificación de seguridad e inténtalo de nuevo.");
      return;
    }
    setEnviando(true);
    const captchaToken = tokenCaptcha ?? undefined;

    try {
      if (modo === "registro") {
        if (nombre.trim().length < 3) throw new Error("Escribe tu nombre completo.");
        if (!validarFormatoCodigo(codigoNormalizado)) {
          throw new Error(`Escribe un código válido, por ejemplo ${FORMATO_CODIGO}.`);
        }

        const comprobacion = codigoInfo ?? (await validarCodigo(codigoNormalizado));
        if (!comprobacion.valido) {
          throw new Error(comprobacion.mensaje);
        }

        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: {
            captchaToken,
            data: {
              nombre_completo: nombre.trim(),
              codigo_acceso: codigoNormalizado,
            },
            emailRedirectTo: urlDeConfirmacion(),
          },
        });
        if (err) throw err;
        if (!data.session) {
          setCorreoPendiente(email.trim());
          setAviso("¡Cuenta creada! Revisa tu correo para confirmarla y luego entra.");
          setModo("login");
          return;
        }
        await irAlDestino();
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
          options: { captchaToken },
        });
        if (err) throw err;
        await irAlDestino();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Ocurrió un error inesperado.";
      setError(
        modo === "registro"
          ? (mensajeErrorRegistro(err) ?? mensajeErrorVerificacion(err))
          : msg === "Invalid login credentials"
            ? "Correo o contraseña incorrectos."
            : mensajeErrorVerificacion(err)
      );
    } finally {
      setEnviando(false);
      setReinicioCaptcha((n) => n + 1);
    }
  }

  const campo =
    "entrada-amigable w-full rounded-xl border-2 border-[#E3D8CC] bg-white px-4 py-3 text-base font-semibold text-[#181214] outline-none placeholder:font-medium placeholder:text-[#8A7A74] focus:border-[#B81D38] dark:border-white/10 dark:bg-[#0E1119] dark:text-white";

  return (
    <main className="grid min-h-screen grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1" suppressHydrationWarning>
      <section
        className="flex flex-col justify-center bg-[#5C0A1B] px-6 py-8 text-white sm:px-12 lg:px-20 lg:py-12"
        suppressHydrationWarning
      >
        <div className="mx-auto w-full max-w-md">
          <div className="flex items-center gap-3 lg:mb-10">
            <LogoClaret className="h-12 w-12" />
            <div>
              <p className="text-xs font-medium text-[#D9A075]">
                Colegio Claret
              </p>
              <h1 className="titulo-editorial text-2xl">EduClaret Interactive</h1>
            </div>
          </div>

          <h2 className="titulo-editorial hidden text-5xl leading-tight lg:block">
            Aprende inglés
            <br />
            un paso a la vez.
          </h2>
          <p className="mt-4 hidden max-w-sm text-base leading-relaxed text-[#EBD3D9] lg:block">
            Lecciones cortas, racha diaria, duelos con tus compañeros y ejercicios de audio.
          </p>

          <div className="mt-10 hidden lg:block">
            <MascotaClaret className="h-56 w-56" />
          </div>
        </div>
      </section>

      <section
        className="flex items-start justify-center bg-[#FAF7F2] px-5 py-8 dark:bg-[#08090D] lg:items-center lg:py-12"
        suppressHydrationWarning
      >
        <div className="animar-entrada w-full max-w-md" suppressHydrationWarning>
          <div className="relative mb-6 grid grid-cols-2 gap-1 rounded-2xl border-2 border-[#E3D8CC] bg-[#F1E9DF] p-1 dark:border-white/10 dark:bg-[#141824]">
            {(["login", "registro"] as const).map((opcion) => (
              <button
                key={opcion}
                type="button"
                data-sfx="tab"
                aria-pressed={modo === opcion}
                onClick={() => {
                  setModo(opcion);
                  setError(null);
                  setAviso(null);
                  setValidandoCodigo(false);
                }}
                className={`relative min-h-[44px] rounded-xl px-3 py-2 text-sm font-extrabold transition-colors ${
                  modo === opcion ? "text-[#5C0A1B] dark:text-[#F5B82E]" : "text-[#6B5A55] hover:text-[#181214] dark:hover:text-white"
                }`}
              >
                {modo === opcion && (
                  <motion.span
                    layoutId="login-pestana"
                    aria-hidden
                    className="absolute inset-0 rounded-xl border-b-4 border-[#E3D8CC] bg-white dark:border-white/15 dark:bg-white/10"
                    transition={reducir ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{opcion === "login" ? "Entrar" : "Crear cuenta"}</span>
              </button>
            ))}
          </div>

          <h2 className="titulo-editorial text-3xl font-bold text-[#5C0A1B] dark:text-white">
            {modo === "login" ? "¡Hola de nuevo!" : "Únete a la ruta"}
          </h2>
          <p className="mb-6 mt-1 text-base font-semibold text-[#6B5A55] dark:text-[#A28E96]">
            {modo === "login"
              ? "Entra para continuar tu aprendizaje."
              : "Necesitas el código único que te entregó tu docente."}
          </p>

          <form onSubmit={enviar} className="space-y-4">
            {modo === "registro" && (
              <div className="space-y-3">
                <div>
                  <label htmlFor="nombre" className="mb-1.5 block text-sm font-medium text-duo-muted">
                    Nombre completo
                  </label>
                  <input
                    id="nombre"
                    className={campo}
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Tu nombre"
                    required
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="codigo" className="text-sm font-medium text-duo-muted">
                      Código de tu docente
                    </label>
                    <span className="text-xs font-semibold text-duo-muted">
                      Grados 1–11 · Secciones A–E
                    </span>
                  </div>
                  <input
                    id="codigo"
                    className={`${campo} font-mono uppercase tracking-widest placeholder:font-bold placeholder:tracking-normal`}
                    value={codigo}
                    onChange={(e) => {
                      setCodigo(normalizarCodigo(e.target.value));
                      setError(null);
                      setValidandoCodigo(false);
                    }}
                    placeholder={FORMATO_CODIGO}
                    maxLength={13}
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                    required
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Boton
                      type="button"
                      variante="fantasma"
                      onClick={() => void pegarCodigo()}
                      className="px-3 py-1.5 text-[10px]"
                    >
                      Pegar código
                    </Boton>
                    <Boton
                      type="button"
                      variante="fantasma"
                      onClick={() => {
                        setCodigo("");
                        setError(null);
                        setValidandoCodigo(false);
                      }}
                      disabled={!codigo}
                      className="px-3 py-1.5 text-[10px]"
                    >
                      Limpiar
                    </Boton>
                  </div>

                  {validandoCodigo && (
                    <p role="status" className="mt-2 text-xs font-semibold text-duo-muted">
                      Comprobando código…
                    </p>
                  )}
                  {codigoInfo && (
                    <p
                      role={codigoInfo.valido ? "status" : "alert"}
                      className={`mt-2 rounded-xl border px-3 py-2 text-xs font-semibold leading-relaxed ${
                        codigoInfo.valido
                          ? "border-[#DE98A4] bg-[#F6E1E5] text-[#7C1428] dark:border-[#B42B43]/40 dark:bg-[#B42B43]/10 dark:text-[#E38A98]"
                          : "border-duo-red bg-[#FDF2F4] text-duo-red-dark dark:border-[#C81E3C]/40 dark:bg-[#C81E3C]/10 dark:text-[#E38A98]"
                      }`}
                    >
                      {codigoInfo.valido && codigoInfo.grado && codigoInfo.letra
                        ? `Salón detectado: Grado ${codigoInfo.grado} · Sección ${codigoInfo.letra}.`
                        : codigoInfo.mensaje}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-duo-muted">
                Correo electrónico
              </label>
              <input
                id="email"
                type="email"
                className={campo}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@correo.com"
                autoComplete="email"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-duo-muted">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={verClave ? "text" : "password"}
                  minLength={6}
                  className={`${campo} pr-24`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  autoComplete={modo === "login" ? "current-password" : "new-password"}
                  required
                />
                <button
                  type="button"
                  onClick={() => setVerClave((prev) => !prev)}
                  aria-label={verClave ? "Ocultar contraseña" : "Mostrar contraseña"}
                  className="absolute right-2 top-1/2 flex h-9 -translate-y-1/2 items-center justify-center rounded-lg px-3 text-sm font-medium text-duo-muted hover:bg-duo-panel dark:hover:bg-white/5"
                >
                  {verClave ? "Ocultar" : "Ver"}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="animar-shake rounded-xl border-2 border-[#B81D38] bg-[#FDF2F4] px-4 py-3 text-sm font-bold text-[#7A1026] dark:bg-[#C81E3C]/12 dark:text-[#E38A98]">
                {error}
              </p>
            )}
            {aviso && (
              <p role="status" className="rounded-xl border-2 border-[#16A34A] bg-[#ECFDF3] px-4 py-3 text-sm font-bold text-[#0B5A27] dark:bg-[#16A34A]/15 dark:text-[#86EFAC]">
                {aviso}
              </p>
            )}

            {correoPendiente && (
              <div className="rounded-xl border-2 border-[#F5B82E] bg-[#FFF1D0] px-4 py-3 dark:border-[#F5B82E]/40 dark:bg-[#F5B82E]/10">
                <p className="text-sm font-medium text-duo-ink dark:text-[#EFE7EA]">
                  Confirma <strong>{correoPendiente}</strong> para poder entrar.
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Boton
                    type="button"
                    variante="fantasma"
                    disabled={reenviando}
                    onClick={reenviar}
                    className="px-3 py-2"
                  >
                    {reenviando ? "Enviando…" : "Reenviar correo"}
                  </Boton>
                  <Boton
                    type="button"
                    variante="fantasma"
                    disabled={comprobando}
                    onClick={yaConfirme}
                    className="px-3 py-2"
                  >
                    {comprobando ? "Comprobando…" : "Ya confirmé"}
                  </Boton>
                </div>
              </div>
            )}

            {modo !== "login" && (
              <p className="text-center text-xs text-[var(--texto-suave,#777)]">
                Al crear tu cuenta aceptas los{" "}
                <a href="/terminos" target="_blank" rel="noreferrer" className="font-bold underline">términos y condiciones</a>.
              </p>
            )}

            <Turnstile action="auth" reinicio={reinicioCaptcha} onToken={setTokenCaptcha} />

            <Boton type="submit" disabled={enviando} className="w-full py-3.5 text-base">
              {enviando ? "Un momento…" : modo === "login" ? "Entrar" : "Crear cuenta"}
            </Boton>
          </form>
        </div>
      </section>
    </main>
  );
}
