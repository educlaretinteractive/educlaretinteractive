"use client";

import { use, useCallback, useEffect, useState, type FormEvent } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Boton } from "../Boton";
import { Icono } from "../Icono";
import { CampoCodigo, useValidacionCodigo } from "./CampoCodigo";
import { Turnstile, TURNSTILE_SITEKEY } from "../Turnstile";
import { accesoActivo, destinoSegunRol } from "@/lib/acceso";
import { FORMATO_CODIGO, mensajeErrorRegistro, validarCodigo } from "@/lib/codigosAcceso";
import { filtrarCaracteresNombre, limpiarNombre, validarContrasenia, validarNombre } from "@/lib/moderacion";
import { supabase } from "@/lib/supabase";
import { RECUPERACION_HABILITADA } from "@/lib/recuperacion";
import { unir } from "@/lib/tema";
import { perfilActual, refrescarPerfil } from "@/lib/usePerfil";
import { mensajeErrorVerificacion, reenviarConfirmacion } from "@/lib/verificacionCorreo";

type Modo = "login" | "registro";

const SALUDO: Record<Modo, { ingles: string; espanol: string; fondo: string }> = {
  login: { ingles: "Welcome back!", espanol: "Qué bueno verte otra vez.", fondo: "var(--color-cobalto)" },
  registro: { ingles: "Nice to meet you!", espanol: "Mucho gusto. Empecemos tu camino.", fondo: "var(--color-uva)" },
};

const CAMPO =
  "w-full rounded-xl bg-tarjeta px-3.5 py-3 text-[1rem] outline-none ring-1 ring-inset ring-tinta/15 transition-shadow placeholder:text-tinta-tenue hover:ring-tinta/25 focus:ring-2 focus:ring-cobalto";

export function VistaAcceso() {
  use(browser("La sesión de Supabase se guarda en el navegador."));
  const parametros = useSearchParams();
  const router = useRouter();
  const reducir = useReducedMotion();
  const [modo, setModo] = useState<Modo>(parametros.get("modo") === "registro" ? "registro" : "login");
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [codigo, setCodigo] = useState("");
  // El código de salón es opcional: sin él la cuenta entra igual y se une a un salón después.
  const [conCodigo, setConCodigo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [correoPendiente, setCorreoPendiente] = useState<string | null>(null);
  const [reenviando, setReenviando] = useState(false);
  const [comprobando, setComprobando] = useState(false);
  const [tokenCaptcha, setTokenCaptcha] = useState<string | null>(null);
  const [reinicioCaptcha, setReinicioCaptcha] = useState(0);
  const { normalizado, info, validando, formatoValido } = useValidacionCodigo(
    codigo,
    modo === "registro" && conCodigo
  );

  const irAlDestino = useCallback(async () => {
    await refrescarPerfil();
    const perfil = perfilActual();
    if (!perfil) return;
    router.replace(accesoActivo(perfil) ? destinoSegunRol(perfil) : "/activar");
  }, [router]);

  // Si ya hay sesión (o se abre en otra pestaña), se entra directo.
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      if (sesion?.user) window.setTimeout(() => void irAlDestino(), 0);
    });
    return () => subscription.unsubscribe();
  }, [irAlDestino]);

  function cambiarModo(siguiente: Modo) {
    setModo(siguiente);
    setError(null);
    setAviso(null);
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setAviso(null);
    if (TURNSTILE_SITEKEY && !tokenCaptcha) {
      setError("Espera a que termine la verificación de seguridad e inténtalo de nuevo.");
      return;
    }
    setEnviando(true);
    const captchaToken = tokenCaptcha ?? undefined;
    const email = correo.trim();

    try {
      if (modo === "registro") {
        const vNombre = validarNombre(nombre);
        if (!vNombre.valido) {
          setError(vNombre.mensaje);
          return;
        }
        const vClave = validarContrasenia(clave, { correo: email, nombre });
        if (!vClave.valido) {
          setError(vClave.mensaje);
          return;
        }
        if (conCodigo) {
          if (!normalizado) throw new Error("Escribe tu código o elige «Continuar sin código».");
          if (!formatoValido) throw new Error(`Escribe un código válido, por ejemplo ${FORMATO_CODIGO}.`);
          const comprobacion = info ?? (await validarCodigo(normalizado));
          if (!comprobacion.valido) throw new Error(comprobacion.mensaje);
        }

        // El registro pasa por el servidor, que repite la validación del nombre y la contraseña.
        const respuesta = await fetch("/api/registro", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password: clave,
            nombre: limpiarNombre(nombre),
            codigo: conCodigo ? normalizado : undefined,
            captchaToken,
          }),
        });
        const resultado = (await respuesta.json().catch(() => null)) as
          | { ok: true; sesion: { access_token: string; refresh_token: string } | null }
          | { ok: false; mensaje: string; validacion: boolean }
          | null;
        if (!resultado) throw new Error("No pudimos crear la cuenta. Inténtalo de nuevo en un momento.");
        if (!resultado.ok) {
          if (resultado.validacion) {
            setError(resultado.mensaje);
            return;
          }
          throw new Error(resultado.mensaje);
        }
        if (resultado.sesion) {
          const { error: errSesion } = await supabase.auth.setSession(resultado.sesion);
          if (errSesion) throw errSesion;
        }
        if (!resultado.sesion) {
          setCorreoPendiente(email);
          setAviso("¡Cuenta creada! Te enviamos un enlace para confirmar el correo. Ábrelo y luego entra.");
          setModo("login");
          return;
        }
        await irAlDestino();
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({
          email,
          password: clave,
          options: { captchaToken },
        });
        if (err) {
          if (err.message.toLowerCase().includes("email not confirmed")) setCorreoPendiente(email);
          throw err;
        }
        await irAlDestino();
      }
    } catch (err) {
      const texto = err instanceof Error ? err.message : "";
      setError(
        modo === "registro"
          ? conCodigo
            ? (mensajeErrorRegistro(err) ?? mensajeErrorVerificacion(err))
            : /database error/i.test(texto)
              ? "No pudimos crear la cuenta. Inténtalo de nuevo en un momento."
              : mensajeErrorVerificacion(err)
          : texto === "Invalid login credentials"
            ? "Correo o contraseña incorrectos."
            : mensajeErrorVerificacion(err)
      );
    } finally {
      setEnviando(false);
      setReinicioCaptcha((n) => n + 1);
    }
  }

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
    setComprobando(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setError("Todavía no vemos la confirmación. Abre el enlace del correo y vuelve aquí para entrar.");
        return;
      }
      await irAlDestino();
    } finally {
      setComprobando(false);
    }
  }

  const saludo = SALUDO[modo];

  return (
    <div className="grid grid-cols-1 min-h-dvh lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <motion.aside
        initial={false}
        animate={{ backgroundColor: saludo.fondo }}
        transition={{ duration: reducir ? 0 : 0.5 }}
        className="relative isolate flex min-h-[10rem] flex-col justify-between overflow-hidden px-5 pb-5 pt-5 text-white sm:px-10 lg:min-h-dvh lg:pb-14"
      >
        <Link href="/" className="relative z-[2] inline-flex items-center gap-2 self-start font-display text-xl font-semibold">
          <span className="grid size-10 place-items-center rounded-xl bg-sol">
            <Aguila tamano={34} decorativa />
          </span>
          EduClaret
        </Link>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={modo}
            initial={reducir ? { opacity: 0 } : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducir ? { opacity: 0 } : { opacity: 0, y: -24 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="relative z-[2] mt-5 flex min-w-0 items-end gap-3 sm:gap-5"
          >
            <div className="min-w-0 flex-1">
              <p lang="en" className="font-display text-[clamp(2rem,4.5vw,4.8rem)] font-semibold leading-[0.94] break-words">
                {saludo.ingles}
              </p>
              <p className="mt-3 max-w-[24ch] text-sm sm:text-lg text-white/85">{saludo.espanol}</p>
            </div>
            <Aguila
              tamano={260}
              animo={modo === "registro" ? "feliz" : "tranquila"}
              flotando
              decorativa
              className="h-auto w-[5rem] shrink-0 sm:w-[7rem] lg:w-[clamp(6rem,11vw,11rem)]"
            />
          </motion.div>
        </AnimatePresence>
      </motion.aside>

      <main className="flex items-start justify-center px-5 py-6 sm:px-10 lg:items-center lg:py-16">
        <div className="w-full max-w-[31rem]">
          <div className="relative grid grid-cols-2 rounded-full bg-papel-hondo p-1.5" aria-label="Elige una opción">
            {(["login", "registro"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => cambiarModo(m)}
                aria-pressed={modo === m}
                className="relative z-[1] rounded-full py-2.5 font-display font-bold"
              >
                {modo === m && (
                  <motion.span
                    layoutId="pastilla-modo"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 -z-[1] rounded-full bg-tarjeta shadow-plana"
                  />
                )}
                {m === "login" ? "Entrar" : "Crear cuenta"}
              </button>
            ))}
          </div>

          <h1 className="ancho-85 mt-6 text-[clamp(1.76rem,2.76vw,1.98rem)] font-semibold">
            {modo === "login" ? "Sigue tu camino." : "Crea tu cuenta de estudiante."}
          </h1>
          <p className="mt-2 text-tinta-suave">
            {modo === "login"
              ? "Entra con el correo y la contraseña de tu cuenta."
              : "Con tu correo basta. Si tu docente te dio un código de salón, puedes usarlo ahora o más adelante."}
          </p>

          {correoPendiente && (
            <div className="mt-6 rounded-2xl bg-sol-claro p-4">
              <p className="flex gap-2 font-bold">
                <Icono nombre="campana" tamano={20} className="mt-0.5 shrink-0" />
                Falta confirmar {correoPendiente}.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Boton tono="sol" tamano="sm" icono="recargar" onClick={() => void reenviar()} disabled={reenviando}>
                  {reenviando ? "Enviando…" : "Reenviar correo"}
                </Boton>
                <Boton tono="papel" tamano="sm" onClick={() => void yaConfirme()} disabled={comprobando}>
                  {comprobando ? "Comprobando…" : "Ya lo confirmé"}
                </Boton>
              </div>
            </div>
          )}

          <form onSubmit={(e) => void enviar(e)} className="mt-7 space-y-5" noValidate>
            {modo === "registro" && (
              <div>
                <label htmlFor="nombre" className="mb-2 block font-display font-bold">
                  Nombre completo
                </label>
                <input
                  id="nombre"
                  name="nombre"
                  value={nombre}
                  onChange={(e) => setNombre(filtrarCaracteresNombre(e.target.value))}
                  autoComplete="name"
                  required
                  minLength={5}
                  maxLength={60}
                  placeholder="Tu nombre y apellidos"
                  className={CAMPO}
                />
              </div>
            )}
            <div>
              <label htmlFor="correo" className="mb-2 block font-display font-bold">
                Correo
              </label>
              <input
                id="correo"
                name="correo"
                type="email"
                inputMode="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                autoComplete="email"
                required
                placeholder="tu.correo@ejemplo.com"
                className={CAMPO}
              />
            </div>
            <div>
              <label htmlFor="clave" className="mb-2 block font-display font-bold">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="clave"
                  name="clave"
                  type={verClave ? "text" : "password"}
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                  autoComplete={modo === "login" ? "current-password" : "new-password"}
                  required
                  minLength={modo === "registro" ? 8 : 1}
                  maxLength={72}
                  placeholder={modo === "registro" ? "Mínimo 8: mayúscula, minúscula y número" : undefined}
                  className={unir(CAMPO, "pr-14")}
                />
                <button
                  type="button"
                  onClick={() => setVerClave((v) => !v)}
                  aria-label={verClave ? "Ocultar contraseña" : "Mostrar contraseña"}
                  aria-pressed={verClave}
                  className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-xl text-tinta-suave hover:bg-papel"
                >
                  <Icono nombre="ojo" tamano={20} />
                </button>
              </div>
            </div>
            {modo === "login" && RECUPERACION_HABILITADA && (
              <Link href="/auth/recuperar" className="flex min-h-11 w-fit items-center text-sm font-semibold text-cobalto-hondo underline underline-offset-4">
                ¿Olvidaste tu contraseña?
              </Link>
            )}
            {modo === "registro" && (
              <fieldset>
                <legend className="mb-2 block font-display font-bold">Código de salón</legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(
                    [
                      { valor: false, titulo: "Continuar sin código", nota: "Te unes a tu salón después" },
                      { valor: true, titulo: "Tengo un código", nota: "Entras ya a tu salón" },
                    ] as const
                  ).map((opcion) => {
                    const elegida = conCodigo === opcion.valor;
                    return (
                      <label
                        key={String(opcion.valor)}
                        className={unir(
                          "flex cursor-pointer items-start gap-3 rounded-2xl px-4 py-3 ring-[3px] transition-colors",
                          "has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cobalto",
                          elegida ? "bg-tarjeta shadow-plana ring-tinta" : "bg-papel-hondo/60 ring-transparent hover:bg-papel-hondo"
                        )}
                      >
                        <input
                          type="radio"
                          name="con-codigo"
                          checked={elegida}
                          onChange={() => {
                            setConCodigo(opcion.valor);
                            setError(null);
                          }}
                          className="sr-only"
                        />
                        <span
                          aria-hidden
                          className={unir(
                            "mt-1 grid size-5 shrink-0 place-items-center rounded-full border-[3px]",
                            elegida ? "border-tinta bg-tinta text-white" : "border-tinta-tenue"
                          )}
                        >
                          {elegida && <Icono nombre="check" tamano={12} grosor={3.5} />}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-display font-bold leading-tight">{opcion.titulo}</span>
                          <span className="block text-[0.92rem] text-tinta-suave">{opcion.nota}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                {conCodigo ? (
                  <div className="mt-4">
                    <CampoCodigo
                      valor={codigo}
                      alCambiar={setCodigo}
                      info={info}
                      validando={validando}
                      formatoValido={formatoValido}
                      alFallarPegado={setError}
                    />
                  </div>
                ) : (
                  <p className="mt-3 text-[0.95rem] text-tinta-suave">
                    Entras directo a tu camino. Cuando tengas el código, lo vinculas en Perfil, en «Tu salón».
                  </p>
                )}
              </fieldset>
            )}

            {error && (
              <p role="alert" className="rounded-2xl bg-error-claro px-4 py-3 font-bold text-error-hondo">
                {error}
              </p>
            )}
            {aviso && (
              <p role="status" className="rounded-2xl bg-menta-claro px-4 py-3 font-bold">
                {aviso}
              </p>
            )}

            <Turnstile action="auth" reinicio={reinicioCaptcha} onToken={setTokenCaptcha} />

            <Boton type="submit" tono="tinta" tamano="lg" className="w-full justify-center" disabled={enviando}>
              {enviando ? "Un momento…" : modo === "login" ? "Entrar" : "Crear mi cuenta"}
            </Boton>
            {modo === "registro" && (
              <p className="text-[0.95rem] text-tinta-suave">
                Al crear la cuenta aceptas los{" "}
                <Link href="/terminos" className="font-bold text-tinta underline underline-offset-4">
                  términos y el tratamiento de datos
                </Link>
                .
              </p>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
