"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import {
  BarraProgreso,
  Boton,
  Etiqueta,
  Icono,
  MascotaClaret,
  Tarjeta,
} from "@/components/ui";
import { useAjustesClaret } from "@/lib/configuracion";
import { reproducirAcierto, reproducirError } from "@/lib/sonido";

type EjercicioAudio = {
  frase: string;
  opciones: string[];
  correcta: number;
};

const EJERCICIOS: EjercicioAudio[] = [
  {
    frase: "Good morning, teacher.",
    opciones: ["Buenas noches, profesor.", "Buenos días, profesora.", "Hasta luego, profesora."],
    correcta: 1,
  },
  {
    frase: "I live in Bogotá.",
    opciones: ["Estudio en Bogotá.", "Trabajo en Medellín.", "Vivo en Bogotá."],
    correcta: 2,
  },
  {
    frase: "She is reading a book.",
    opciones: ["Ella está leyendo un libro.", "Ella escribió una carta.", "Ellos leen el periódico."],
    correcta: 0,
  },
  {
    frase: "We have got three brothers.",
    opciones: ["Somos tres hermanos.", "Tenemos tres hermanos.", "Tenemos tres primos."],
    correcta: 1,
  },
  {
    frase: "Turn off the light, please.",
    opciones: [
      "Enciende la luz, por favor.",
      "Cierra la puerta, por favor.",
      "Apaga la luz, por favor.",
    ],
    correcta: 2,
  },
  {
    frase: "The train arrives at eight.",
    opciones: ["El tren llega a las ocho.", "El tren sale a las ocho.", "El autobús llega a las nueve."],
    correcta: 0,
  },
  {
    frase: "I would like a cup of coffee.",
    opciones: ["Quiero un vaso de agua.", "Quisiera una taza de café.", "Me gusta el té."],
    correcta: 1,
  },
  {
    frase: "They are playing in the park.",
    opciones: [
      "Ellos juegan al fútbol mañana.",
      "Estamos en la casa.",
      "Ellos están jugando en el parque.",
    ],
    correcta: 2,
  },
];

export default function PracticaAudio() {
  const [ajustes] = useAjustesClaret();
  const [indice, setIndice] = useState(0);
  const [seleccion, setSeleccion] = useState<number | null>(null);
  const [aciertos, setAciertos] = useState(0);
  const [errorAudio, setErrorAudio] = useState<string | null>(null);

  const terminado = indice >= EJERCICIOS.length;
  const ejercicio = EJERCICIOS[indice];

  function hablar() {
    setErrorAudio(null);
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setErrorAudio("Tu navegador no puede reproducir voz. Prueba con Chrome o Edge.");
      return;
    }
    window.speechSynthesis.cancel();
    const voz = new SpeechSynthesisUtterance(ejercicio.frase);
    voz.lang = "en-US";
    voz.rate = 0.85;
    window.speechSynthesis.speak(voz);
  }

  function elegir(opcion: number) {
    if (seleccion !== null) return;
    setSeleccion(opcion);
    if (opcion === ejercicio.correcta) {
      setAciertos((previo) => previo + 1);
      if (ajustes.sonido) reproducirAcierto();
    } else if (ajustes.sonido) {
      reproducirError();
    }
  }

  function siguiente() {
    setIndice((previo) => previo + 1);
    setSeleccion(null);
  }

  function repetir() {
    setIndice(0);
    setSeleccion(null);
    setAciertos(0);
    setErrorAudio(null);
  }

  return (
    <div className="min-h-screen bg-duo-panel pb-24 text-duo-ink lg:pb-0 dark:bg-[#08090D] dark:text-[#F4EEF0]">
      <Header />

      <main className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:space-y-6 lg:py-8">
        <section
          className="relative overflow-hidden rounded-[1.75rem] border border-[#4C0C1C] p-5 text-white sm:p-7"
          style={{
            backgroundImage:
              "radial-gradient(circle at 8% 0%, rgba(180,43,67,0.34), transparent 40%), radial-gradient(circle at 92% 112%, rgba(217,160,117,0.14), transparent 44%), linear-gradient(125deg, #23030A 0%, #3A0611 48%, #5A0B1A 100%)",
          }}
        >
          <div aria-hidden="true" className="halo-lento pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#B42B43]/25 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap gap-2">
                <Etiqueta color="bg-[#D9A075] text-[#2A130A]">Ejercicios de audio</Etiqueta>
                <Etiqueta color="bg-white/12 text-white">Sin XP</Etiqueta>
              </div>
              <h1 className="titulo-editorial mt-3 text-2xl sm:text-3xl lg:text-4xl">
                Escucha y elige el significado
              </h1>
              <p className="mt-2 text-xs font-normal leading-relaxed text-[#E9C3A4]/85 sm:text-sm">
                Ocho frases en inglés para entrenar el oído, a tu ritmo.
              </p>
            </div>
            <MascotaClaret className="h-20 w-20 shrink-0" />
          </div>
        </section>

        <div className="mx-auto w-full max-w-4xl space-y-5">
        {!ajustes.audio ? (
          <Tarjeta className="space-y-3 text-center">
            <Icono nombre="ajustes" className="mx-auto h-8 w-8 text-claret-700 dark:text-[#E38A98]" />
            <p className="text-sm font-bold text-duo-ink dark:text-white">
              Los ejercicios de audio están apagados.
            </p>
            <p className="text-xs font-medium text-duo-muted dark:text-[#A28E96]">
              Enciéndelos en Configuración para practicar la escucha.
            </p>
            <Link
              href="/configuracion"
              className="boton-amigable inline-flex min-h-[44px] items-center rounded-xl border border-[#7E3D1C] bg-[#B25C36] px-5 py-2.5 text-xs font-semibold text-white"
            >
              Ir a Configuración
            </Link>
          </Tarjeta>
        ) : terminado ? (
          <Tarjeta className="space-y-4 text-center">
            <p className="text-xs font-semibold text-claret-700 dark:text-[#E38A98]">
              Sesión terminada
            </p>
            <h2 className="titulo-editorial text-3xl">
              {aciertos} de {EJERCICIOS.length} respuestas correctas
            </h2>
            <p className="text-xs font-medium text-duo-muted dark:text-[#A28E96]">
              {aciertos >= 6
                ? "¡Muy bien! Tu oído va tomando forma."
                : "Buen intento. Repite cuantas veces quieras: aquí no hay vidas."}
            </p>
            <Boton onClick={repetir}>Repetir ejercicios</Boton>
          </Tarjeta>
        ) : (
          <Tarjeta className="space-y-5">
            <BarraProgreso
              valor={((indice + (seleccion === null ? 0 : 1)) / EJERCICIOS.length) * 100}
              etiqueta={`Frase ${indice + 1} de ${EJERCICIOS.length}`}
            />

            <div className="rounded-xl border border-duo-line bg-duo-panel p-6 text-center dark:border-white/10 dark:bg-[#141824]/60">
              <button
                type="button"
                onClick={hablar}
                className="boton-amigable mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-claret-700 bg-claret-700 text-white"
                aria-label="Reproducir frase en inglés"
              >
                <Icono nombre="volumen" className="h-8 w-8" />
              </button>
              <p className="mt-3 text-sm font-bold text-duo-ink dark:text-white">
                Toca para escuchar la frase
              </p>
              {errorAudio && (
                <p role="alert" className="mt-2 text-xs font-bold text-duo-red-dark dark:text-duo-red">
                  {errorAudio}
                </p>
              )}
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {ejercicio.opciones.map((opcion, indiceOpcion) => {
                const esCorrecta = indiceOpcion === ejercicio.correcta;
                const elegida = seleccion === indiceOpcion;
                return (
                  <button
                    key={opcion}
                    type="button"
                    onClick={() => elegir(indiceOpcion)}
                    disabled={seleccion !== null}
                    className={`rounded-2xl border px-4 py-3 text-sm font-bold transition disabled:cursor-default disabled:opacity-100 ${
                      seleccion === null
                        ? "border-duo-line bg-white text-duo-ink hover:border-duo-blue dark:border-white/10 dark:bg-[#0E1119] dark:text-white"
                        : esCorrecta
                        ? "border-duo-green bg-duo-green/15 text-duo-green-dark dark:text-duo-green"
                        : elegida
                        ? "border-duo-red bg-duo-red/10 text-duo-red-dark dark:text-duo-red"
                        : "border-duo-line bg-white text-duo-muted dark:border-white/10 dark:bg-[#0E1119]"
                    }`}
                  >
                    {opcion}
                  </button>
                );
              })}
            </div>

            {seleccion !== null && (
              <div className="space-y-3 border-t border-duo-line pt-4 dark:border-white/10">
                <p role="status" className="text-sm font-bold text-duo-ink dark:text-white">
                  {seleccion === ejercicio.correcta
                    ? "¡Correcto! Muy buena escucha."
                    : `La respuesta era: ${ejercicio.opciones[ejercicio.correcta]}`}
                </p>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-bold text-duo-muted dark:text-[#A28E96]">
                    Frase: {ejercicio.frase}
                  </p>
                  <Boton onClick={siguiente}>
                    {indice === EJERCICIOS.length - 1 ? "Ver resultado" : "Siguiente"}
                  </Boton>
                </div>
              </div>
            )}
          </Tarjeta>
        )}
        </div>
      </main>
    </div>
  );
}
