"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Aguila } from "../Aguila";
import { Boton } from "../Boton";
import { Turnstile, TURNSTILE_SITEKEY } from "../Turnstile";
import { validarContrasenia } from "@/lib/moderacion";
import {
  crearClienteRecuperacion, correoValido, codigoValido, errorRecuperacion,
  MENSAJE_ENVIO, RECUPERACION_HABILITADA, type ClienteRecuperacion,
} from "@/lib/recuperacion";

type Paso = "correo" | "codigo" | "clave" | "listo";
const CAMPO = "min-h-12 w-full rounded-xl border border-linea bg-papel px-3.5 py-3 text-base text-tinta outline-none focus-visible:ring-2 focus-visible:ring-cobalto";

export function VistaRecuperar() {
  const [paso, setPaso] = useState<Paso>("correo");
  const [correo, setCorreo] = useState("");
  const [codigo, setCodigo] = useState("");
  const [clave, setClave] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [reinicio, setReinicio] = useState(0);
  const cliente = useRef<ClienteRecuperacion | null>(null);
  const identidad = useRef<string | null>(null);
  const ocupado = useRef(false);

  function cambiarCorreo() {
    if (ocupado.current) return;
    setCodigo("");
    setClave("");
    setConfirmacion("");
    setCaptcha(null);
    setReinicio(n => n + 1);
    identidad.current = null;
    cliente.current = null;
    setError("");
    setPaso("correo");
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!RECUPERACION_HABILITADA || ocupado.current || paso === "listo") return;
    setError("");
    const email = correo.trim().toLowerCase();
    if (paso === "correo" && !correoValido(email)) { setError("Escribe un correo válido."); return; }
    if (paso === "codigo" && !codigoValido(codigo)) { setError("Escribe el código numérico completo."); return; }
    if (paso !== "clave" && TURNSTILE_SITEKEY && !captcha) {
      setError("Completa la verificación de seguridad.");
      return;
    }
    if (paso === "clave") {
      const v = validarContrasenia(clave, { correo: email });
      if (!v.valido) { setError(v.mensaje); return; }
      if (clave !== confirmacion) { setError("Las contraseñas no coinciden."); return; }
      if (!identidad.current || !cliente.current) { setError("Solicita un nuevo código."); return; }
    }

    ocupado.current = true;
    setEnviando(true);
    try {
      const api = cliente.current ??= crearClienteRecuperacion();
      if (paso === "correo") {
        const { error: fallo } = await api.auth.resetPasswordForEmail(email, {
          redirectTo: new URL("/auth/recuperar", window.location.origin).href,
          captchaToken: captcha ?? undefined,
        });
        if (fallo && fallo.code !== "user_not_found") throw fallo;
        setCorreo(email);
        setCodigo("");
        setPaso("codigo");
      } else if (paso === "codigo") {
        const { data, error: fallo } = await api.auth.verifyOtp({
          email, token: codigo, type: "recovery",
          options: { captchaToken: captcha ?? undefined },
        });
        if (fallo || !data.session || !data.user) throw fallo ?? new Error("Código no válido");
        identidad.current = data.user.id;
        setCodigo("");
        setPaso("clave");
      } else {
        // Confirma la identidad con el servidor, no con una sesión anterior del navegador.
        const { data, error: falloUsuario } = await api.auth.getUser();
        if (falloUsuario || !data.user || data.user.id !== identidad.current) {
          cambiarCorreoTrasFallo();
          return;
        }
        const { error: fallo } = await api.auth.updateUser({ password: clave });
        if (fallo) throw fallo;
        // Solo la sesión de recuperación aislada; no cierra sesiones de otros navegadores.
        await api.auth.signOut({ scope: "local" }).catch(() => {});
        cliente.current = null;
        identidad.current = null;
        setClave("");
        setConfirmacion("");
        setPaso("listo");
      }
    } catch (fallo) {
      setError(errorRecuperacion(fallo, paso));
    } finally {
      ocupado.current = false;
      setEnviando(false);
      setCaptcha(null);
      setReinicio(n => n + 1);
    }
  }

  function cambiarCorreoTrasFallo() {
    cliente.current = null;
    identidad.current = null;
    setClave("");
    setConfirmacion("");
    setCodigo("");
    setPaso("correo");
    setError("La sesión de recuperación venció. Solicita un código nuevo.");
  }

  const titulos = {
    correo: "Recupera tu contraseña.",
    codigo: "Revisa tu correo.",
    clave: "Crea una contraseña nueva.",
    listo: "¡Contraseña actualizada!",
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 px-5 py-7 sm:gap-6 sm:px-8">
      <Link href="/login" className="flex min-h-11 w-fit items-center gap-2 font-semibold text-cobalto-hondo hover:underline">
        ← Volver a entrar
      </Link>
      <div className="rounded-3xl border border-linea bg-tarjeta p-5 sm:p-8">
        <div className="flex items-center gap-3">
          <Aguila tamano={64} animo={paso === "listo" ? "feliz" : "atenta"} decorativa />
          <h1 className="min-w-0 text-2xl font-bold leading-tight sm:text-3xl">{titulos[paso]}</h1>
        </div>
        {!RECUPERACION_HABILITADA ? <p role="status" className="mt-4 text-tinta-suave">La recuperación todavía no está disponible. Pide ayuda a tu docente.</p>
          : paso === "listo" ? <div className="mt-5 grid gap-4">
            <p role="status">Ya puedes entrar con tu nueva contraseña.</p>
            <Link href="/login" className="flex min-h-12 items-center justify-center rounded-xl bg-tinta px-4 font-bold text-white">Entrar</Link>
          </div> : <form onSubmit={enviar} className="mt-5 grid gap-4">
            {paso === "correo" && <div>
              <label className="mb-2 block font-semibold" htmlFor="rec-correo">Correo de la cuenta</label>
              <input id="rec-correo" type="email" inputMode="email" autoComplete="email" maxLength={254} required className={CAMPO} value={correo} onChange={e=>setCorreo(e.target.value)} disabled={enviando} />
            </div>}
            {paso === "codigo" && <>
              <p role="status" className="text-sm leading-relaxed text-tinta-suave">{MENSAJE_ENVIO}</p>
              <div>
                <label className="mb-2 block font-semibold" htmlFor="rec-codigo">Código del correo</label>
                <input id="rec-codigo" type="text" inputMode="numeric" autoComplete="one-time-code" minLength={6} maxLength={10} required pattern="[0-9]{6,10}" className={CAMPO} value={codigo} onChange={e=>setCodigo(e.target.value.replace(/[^0-9]/g,""))} disabled={enviando} />
              </div>
              <button type="button" onClick={cambiarCorreo} disabled={enviando} className="min-h-11 text-left text-sm font-semibold text-cobalto-hondo underline underline-offset-4">Cambiar correo o solicitar otro código</button>
            </>}
            {paso === "clave" && <>
              <p className="text-sm text-tinta-suave">Mínimo 8 caracteres, una mayúscula, una minúscula y un número.</p>
              <div>
                <label className="mb-2 block font-semibold" htmlFor="rec-clave">Nueva contraseña</label>
                <input id="rec-clave" type={visible?"text":"password"} autoComplete="new-password" required minLength={8} maxLength={72} className={CAMPO} value={clave} onChange={e=>setClave(e.target.value)} disabled={enviando} />
              </div>
              <div>
                <label className="mb-2 block font-semibold" htmlFor="rec-confirmacion">Confirma tu contraseña</label>
                <input id="rec-confirmacion" type={visible?"text":"password"} autoComplete="new-password" required maxLength={72} className={CAMPO} value={confirmacion} onChange={e=>setConfirmacion(e.target.value)} disabled={enviando} />
              </div>
              <label className="flex min-h-11 items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={visible} onChange={e=>setVisible(e.target.checked)} /> Mostrar contraseñas</label>
            </>}
            {error && <p role="alert" className="rounded-xl bg-error-claro p-3 text-sm font-semibold text-error-hondo">{error}</p>}
            {paso !== "clave" && <Turnstile key={paso} action="auth" reinicio={reinicio} onToken={setCaptcha} />}
            <Boton type="submit" tono="tinta" tamano="lg" ancho disabled={enviando || (paso !== "clave" && !!TURNSTILE_SITEKEY && !captcha)}>
              {enviando ? "Un momento…" : paso === "correo" ? "Enviar código" : paso === "codigo" ? "Verificar código" : "Guardar contraseña"}
            </Boton>
          </form>}
      </div>
    </main>
  );
}
