"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Boton, Icono } from "@/components/ui";
import { accesoActivo, destinoSegunRol } from "@/lib/acceso";
import { perfilActual, refrescarPerfil } from "@/lib/usePerfil";
import {
  confirmarEnlace,
  mensajeErrorVerificacion,
} from "@/lib/verificacionCorreo";

type Estado = "verificando" | "listo" | "error";

export default function ConfirmarContenido() {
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

    const params = new URLSearchParams(consulta);
    const fallo = params.get("error_description") || params.get("error");
    if (fallo) {
      setTimeout(() => {
        setEstado("error");
        setMensaje(mensajeErrorVerificacion(fallo));
      }, 0);
      return;
    }

    void (async () => {
      try {
        await confirmarEnlace(params);
        await refrescarPerfil();
        const perfil = perfilActual();
        const ruta = !perfil
          ? "/login"
          : accesoActivo(perfil)
            ? destinoSegunRol(perfil)
            : "/activar";
        setDestino(ruta);
        setMensaje("Correo confirmado. ¡Bienvenido a EduClaret!");
        setEstado("listo");
        router.replace(ruta);
        router.refresh();
      } catch (err) {
        setEstado("error");
        setMensaje(mensajeErrorVerificacion(err));
      }
    })();
  }, [consulta, router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-duo-panel px-4 py-10 sm:px-6 dark:bg-[#08090D]">
      <div className="animar-entrada w-full max-w-lg rounded-[1.75rem] border border-duo-line bg-white p-7 text-center sm:p-9 dark:border-white/10 dark:bg-[#0E1119]">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#1a0a10]">
          <Image
            src="/logo-claret-eagle-v2.jpg"
            alt="Logo EduClaret"
            width={64}
            height={64}
            unoptimized
            className="h-14 w-14 object-contain"
          />
        </div>

        <h1 className="titulo-editorial text-2xl text-duo-ink dark:text-white">
          {estado === "listo"
            ? "Correo verificado"
            : estado === "error"
              ? "No se pudo confirmar"
              : "Verificando correo…"}
        </h1>

        <p
          role={estado === "error" ? "alert" : "status"}
          className="mt-3 text-sm font-normal leading-relaxed text-duo-muted dark:text-[#A28E96]"
        >
          {mensaje}
        </p>

        {estado !== "verificando" && (
          <div className="mt-6 flex flex-col items-center gap-2">
            {estado === "listo" && (
              <Boton onClick={() => router.replace(destino)} className="w-full">
                <Icono nombre="flecha" className="h-4 w-4" />
                Ir a Aprender
              </Boton>
            )}
            <Link
              href="/login"
              className="text-xs font-semibold text-claret-700 hover:underline dark:text-[#E3B08A]"
            >
              Volver al acceso
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
