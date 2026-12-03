"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const FRASE = { antes: "If I", despues: "more time, I would travel more." };
const OPCIONES = [
  { texto: "have", ok: false, nota: "«have» es presente. Con «would» en la segunda parte, la condición va en pasado." },
  { texto: "had", ok: true, nota: "Correcto. Segundo condicional: If + pasado simple, would + verbo." },
  { texto: "would have", ok: false, nota: "«would» solo va en la parte del resultado, no después de «if»." },
];

const SECCIONES = [
  ["Ruta por etapas", "Avanza por secciones de gramática y desbloquea la siguiente etapa. Si ya dominas una, presenta el examen de salto."],
  ["Práctica libre", "Elige el tema que quieres reforzar y practica sin presión ni calificación."],
  ["Audio", "Escucha, entiende y responde. Ejercicios pensados para el oído, no solo para la lectura."],
  ["Aventura", "Retos con historia donde aplicas lo aprendido para seguir avanzando."],
  ["Ranked", "Compite con tus compañeros y sube de rango con cada partida."],
];

export default function Inicio() {
  const [sesion, setSesion] = useState(false);
  const [elegida, setElegida] = useState<number | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesion(!!data.session));
  }, []);

  const opcion = elegida === null ? null : OPCIONES[elegida];

  return (
    <div className="bg-[#faf7f8] text-duo-ink dark:bg-[#08090D] dark:text-white">
      <section className="bg-[#3A0611] text-white">
        <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-[#1a0a10]">
              <Image src="/logo-claret-eagle-v2.jpg" alt="" width={40} height={40} unoptimized priority className="h-8 w-8 object-contain" />
            </span>
            <p className="text-sm font-semibold leading-tight">
              EduClaret Interactive
              <span className="block text-xs font-normal text-[#D9A075]">Colegio Claret</span>
            </p>
          </div>
          <Link
            href={sesion ? "/dashboard" : "/login"}
            className="rounded-lg border border-white/30 px-4 py-2 text-sm font-medium hover:bg-white/10"
          >
            {sesion ? "Continuar" : "Entrar"}
          </Link>
        </header>

        <div className="mx-auto grid max-w-6xl gap-12 px-6 pb-20 pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:pb-28 lg:pt-20">
          <div>
            <h1 className="titulo-editorial text-4xl font-bold leading-[1.1] sm:text-5xl lg:text-6xl">
              Gramática en inglés para grado 11, a tu ritmo.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-[#EBD3D9]">
              Practica con ejercicios cortos, recibe la explicación al instante y mide tu avance
              frente a tu salón.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={sesion ? "/dashboard" : "/login"}
                className="rounded-lg bg-[#D9A075] px-6 py-3 text-sm font-semibold text-[#2a0710] hover:bg-[#e3b088]"
              >
                {sesion ? "Continuar mi ruta" : "Crear cuenta"}
              </Link>
              {!sesion && (
                <Link href="/login" className="rounded-lg border border-white/30 px-6 py-3 text-sm font-medium hover:bg-white/10">
                  Ya tengo cuenta
                </Link>
              )}
            </div>
            {!sesion && (
              <p className="mt-4 text-sm text-[#cfa9b4]">Necesitas el código de acceso que te da tu docente.</p>
            )}
          </div>

          <div className="rounded-lg bg-[#faf7f8] p-6 text-duo-ink shadow-[0_2px_0_0_#D9A075] sm:p-8">
            <p className="text-sm font-medium text-duo-muted">Pruébalo: completa la oración</p>
            <p className="titulo-editorial mt-4 text-2xl font-semibold leading-snug">
              {FRASE.antes}{" "}
              <span className="inline-block min-w-16 border-b-2 border-[#7a1830] px-1 text-center text-[#7a1830]">
                {opcion ? opcion.texto : " "}
              </span>{" "}
              {FRASE.despues}
            </p>
            <div className="mt-6 grid gap-2">
              {OPCIONES.map((o, i) => (
                <button
                  key={o.texto}
                  type="button"
                  onClick={() => setElegida(i)}
                  className={`rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors ${
                    elegida === i
                      ? o.ok
                        ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                        : "border-[#b42b43] bg-[#fdecef] text-[#7a1022]"
                      : "border-duo-line bg-white hover:border-[#b42b43]"
                  }`}
                >
                  {o.texto}
                </button>
              ))}
            </div>
            <p className="mt-4 min-h-12 text-sm leading-relaxed text-duo-muted" aria-live="polite">
              {opcion ? opcion.nota : "Elige una respuesta para ver la explicación."}
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className="titulo-editorial max-w-sm text-3xl font-bold leading-tight sm:text-4xl">
            Todo lo que necesitas para practicar en un solo lugar.
          </h2>
          <dl className="divide-y divide-duo-line dark:divide-white/10">
            {SECCIONES.map(([titulo, texto]) => (
              <div key={titulo} className="grid gap-1 py-5 first:pt-0 sm:grid-cols-[10rem_1fr] sm:gap-6">
                <dt className="font-semibold">{titulo}</dt>
                <dd className="text-duo-muted dark:text-[#A28E96]">{texto}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-t border-duo-line dark:border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-14">
          <div>
            <h2 className="titulo-editorial text-2xl font-bold">¿Eres docente?</h2>
            <p className="mt-2 max-w-md text-duo-muted dark:text-[#A28E96]">
              Crea tus salones, genera códigos de acceso y sigue el progreso de cada estudiante desde el panel docente.
            </p>
          </div>
          <Link href="/login" className="rounded-lg bg-[#7a1830] px-6 py-3 text-sm font-semibold text-white hover:bg-[#8f1d38]">
            Entrar al panel
          </Link>
        </div>
      </section>

      <footer className="bg-[#3A0611] px-6 py-8 text-center text-sm text-[#cfa9b4]">
        EduClaret Interactive, Colegio Claret
      </footer>
    </div>
  );
}
