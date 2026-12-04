"use client";

import { use, useEffect, useRef, useState } from "react";
import { browser } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import { Aguila } from "../Aguila";
import { Boton, EnlaceBoton } from "../Boton";
import { accesoActivo, destinoSegunRol } from "@/lib/acceso";
import { perfilActual, refrescarPerfil } from "@/lib/usePerfil";
import { confirmarEnlace, mensajeErrorVerificacion } from "@/lib/verificacionCorreo";

type Estado = "verificando" | "listo" | "error";

export function VistaConfirmar() {
  use(browser("El enlace de confirmación se valida en el navegador."));
  const parametros = useSearchParams();
  const consulta = parametros.toString();
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>("verificando");
  const [mensaje, setMensaje] = useState("Estamos confirmando tu correo…");
  const [destino, setDestino] = useState("/dashboard");
  const iniciado = useRef(false);

  useEffect(() => {
    if (iniciado.current) return;
    iniciado.current = true;

    // Supabase puede devolver los datos en la consulta o en el fragmento (#).
    const params = new URLSearchParams(consulta);
    new URLSearchParams(window.location.hash.slice(1)).forEach((valor, clave) => {
      if (!params.has(clave)) params.set(clave, valor);
    });

    void (async () => {
      const fallo = params.get("error_description") || params.get("error");
      if (fallo) {
        setEstado("error");
        setMensaje(mensajeErrorVerificacion(fallo));
        return;
      }
      try {
        await confirmarEnlace(params);
        await refrescarPerfil();
        const perfil = perfilActual();
        const ruta = !perfil ? "/login" : accesoActivo(perfil) ? destinoSegunRol(perfil) : "/activar";
        setDestino(ruta);
        setMensaje("Correo confirmado. Ya puedes empezar tu camino.");
        setEstado("listo");
        router.replace(ruta);
      } catch (err) {
        setEstado("error");
        setMensaje(mensajeErrorVerificacion(err));
      }
    })();
  }, [consulta, router]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-4xl flex-col justify-center gap-8 px-6 py-16 sm:flex-row sm:items-center">
      <Aguila
        tamano={180}
        animo={estado === "listo" ? "celebra" : estado === "error" ? "triste" : "atenta"}
        flotando={estado === "verificando"}
        decorativa
      />
      <div>
        <h1 className="ancho-85 text-[clamp(2.4rem,5.8vw,3.8rem)] font-extrabold">
          {estado === "listo" ? "¡Listo!" : estado === "error" ? "No pudimos confirmar el correo." : "Confirmando…"}
        </h1>
        <p role={estado === "error" ? "alert" : "status"} className="mt-3 max-w-md text-lg text-tinta-suave">
          {mensaje}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {estado === "listo" && (
            <Boton tono="tinta" tamano="lg" iconoFinal="flecha-der" onClick={() => router.replace(destino)}>
              Continuar
            </Boton>
          )}
          {estado === "error" && (
            <EnlaceBoton href="/login" tono="tinta" tamano="lg">
              Volver a entrar
            </EnlaceBoton>
          )}
        </div>
      </div>
    </main>
  );
}
