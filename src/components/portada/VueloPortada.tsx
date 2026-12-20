"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const MOMENTOS = [
  { titulo: "Tu inglés despega.", detalle: "Empieza tu viaje con EduClaret." },
  { titulo: "Aprende a tu ritmo.", detalle: "Practica leyendo, escribiendo, escuchando y hablando." },
  { titulo: "Cada reto te lleva más lejos.", detalle: "Avanza por ocho etapas, desde A1 hasta C1." },
  { titulo: "Llegó tu momento.", detalle: "Gana XP, diamanticos y nuevos logros mientras aprendes." },
] as const;

export function VueloPortada() {
  const seccion = useRef<HTMLElement>(null);
  const escenario = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const [momento, setMomento] = useState(0);
  const [reducido, setReducido] = useState(false);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    const preferencia = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sincronizar = () =>
      setReducido(preferencia.matches || document.documentElement.dataset.movimiento === "reducido");
    sincronizar();
    preferencia.addEventListener("change", sincronizar);
    const observador = new MutationObserver(sincronizar);
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ["data-movimiento"] });
    return () => {
      preferencia.removeEventListener("change", sincronizar);
      observador.disconnect();
    };
  }, []);

  const estatico = reducido || fallo;

  useEffect(() => {
    const area = seccion.current;
    const marco = escenario.current;
    const pelicula = video.current;
    if (!area || !marco || !pelicula || estatico) return;

    let raf = 0;
    let ultimoMomento = -1;
    pelicula.pause();
    pelicula.preload = "auto";

    const actualizar = () => {
      raf = 0;
      const rect = area.getBoundingClientRect();
      const recorrido = Math.max(1, area.offsetHeight - marco.offsetHeight);
      const progreso = Math.max(0, Math.min(1, -rect.top / recorrido));
      if (barra.current) barra.current.style.transform = `scaleX(${progreso})`;
      const indice = progreso < 0.23 ? 0 : progreso < 0.55 ? 1 : progreso < 0.78 ? 2 : 3;
      if (indice !== ultimoMomento) {
        ultimoMomento = indice;
        setMomento(indice);
      }
      if (pelicula.readyState < 1 || !Number.isFinite(pelicula.duration) || pelicula.seeking) return;
      const tiempo = progreso * Math.max(0, pelicula.duration - 1 / 24);
      if (Math.abs(pelicula.currentTime - tiempo) > 1 / 48) {
        pelicula.currentTime = tiempo;
      }
    };

    const solicitar = () => {
      if (!raf) raf = window.requestAnimationFrame(actualizar);
    };
    window.addEventListener("scroll", solicitar, { passive: true });
    window.addEventListener("resize", solicitar);
    pelicula.addEventListener("loadedmetadata", solicitar);
    pelicula.addEventListener("loadeddata", solicitar);
    pelicula.addEventListener("seeked", solicitar);
    solicitar();

    return () => {
      window.removeEventListener("scroll", solicitar);
      window.removeEventListener("resize", solicitar);
      pelicula.removeEventListener("loadedmetadata", solicitar);
      pelicula.removeEventListener("loadeddata", solicitar);
      pelicula.removeEventListener("seeked", solicitar);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [estatico]);

  const actual = MOMENTOS[estatico ? 0 : momento];

  return (
    <section
      ref={seccion}
      aria-labelledby="titulo-vuelo"
      className={`relative bg-[#070c23] text-white ${estatico ? "h-auto" : "h-[260svh] sm:h-[300svh] motion-reduce:h-auto"}`}
    >
      <div
        ref={escenario}
        className={`isolate flex min-h-[100svh] flex-col justify-center overflow-hidden bg-[#070c23] sm:justify-end ${estatico ? "relative" : "sticky top-0 motion-reduce:relative"}`}
      >
        <div
          className="relative aspect-video w-full overflow-hidden bg-[#23345e] bg-cover bg-center sm:absolute sm:inset-0 sm:aspect-auto sm:h-full"
          style={{ backgroundImage: "url('/portada/welcome-flight.webp')" }}
        >
          {!estatico && (
            <video
              ref={video}
              src="/portada/welcome-flight.mp4"
              poster="/portada/welcome-flight.webp"
              muted
              playsInline
              preload="metadata"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover"
              onError={() => setFallo(true)}
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#070c23]/35 via-transparent to-transparent sm:bg-linear-to-tr sm:from-[#070c23]/95 sm:via-[#070c23]/20 sm:to-transparent" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-10 pt-7 sm:px-12 sm:pb-20 sm:pt-24">
          <h1 id="titulo-vuelo" className="sr-only">Tu inglés despega con EduClaret.</h1>
          <div aria-hidden="true" className="min-h-[9rem] max-w-2xl sm:min-h-[12rem]">
            <p className="text-xs font-bold tracking-[0.22em] text-[#ffc21a] uppercase">EduClaret</p>
            <p className="mt-3 max-w-[16ch] font-display text-[clamp(2.25rem,5.3vw,5.2rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-white drop-shadow-md">
              {actual.titulo}
            </p>
            <p className="mt-3 max-w-md text-base text-white/90 sm:text-lg">{actual.detalle}</p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-7">
            <Link href="/login?modo=registro" className="rounded-full bg-[#ffc21a] px-6 py-3 font-display font-bold text-[#15162c] transition-colors hover:bg-[#ffd969]">
              Crear mi cuenta
            </Link>
            <Link href="#inicio-aprender" className="rounded-full border border-white/65 bg-[#070c23]/35 px-6 py-3 font-display font-bold text-white transition-colors hover:bg-white/15">
              Explorar EduClaret
            </Link>
          </div>
          {!estatico && (
            <div className="mt-8 flex max-w-[14rem] items-center gap-3 motion-reduce:hidden" aria-hidden="true">
              <span className="text-xs font-semibold text-white/85">Desliza para volar</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/30">
                <div ref={barra} className="h-full w-full origin-left rounded-full bg-[#ffc21a]" style={{ transform: "scaleX(0)" }} />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
