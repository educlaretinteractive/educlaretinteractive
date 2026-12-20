"use client";

import { useEffect, useRef, useState } from "react";
import { Icono } from "../Icono";

const DURACION = 25;
type Estado = "pausado" | "reproduciendo" | "terminado" | "error";

function movimientoReducido() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.movimiento === "reducido";
}

/** La presentación se reproduce a su ritmo. La página sigue siendo navegable desde el primer momento. */
export function VueloPortada() {
  const video = useRef<HTMLVideoElement>(null);
  const seccion = useRef<HTMLElement>(null);
  const avanceAutomatico = useRef(true);
  const [estado, setEstado] = useState<Estado>("pausado");
  const [transcurrido, setTranscurrido] = useState(0);

  useEffect(() => {
    const medio = video.current;
    const area = seccion.current;
    if (!medio || !area) return;
    medio.muted = true;
    medio.defaultMuted = true;

    // Si se abrió un ancla o el navegador restauró el desplazamiento, no interrumpimos.
    const desdeInicio = window.scrollY < 48 && !window.location.hash;
    avanceAutomatico.current = desdeInicio && !movimientoReducido();

    const registrarDesplazamiento = () => {
      if (window.scrollY > 48) avanceAutomatico.current = false;
    };
    window.addEventListener("scroll", registrarDesplazamiento, { passive: true });

    const preferencia = window.matchMedia("(prefers-reduced-motion: reduce)");
    const comprobarPreferencia = () => {
      if (movimientoReducido()) {
        avanceAutomatico.current = false;
        medio.pause();
      }
    };
    preferencia.addEventListener?.("change", comprobarPreferencia);
    const cambios = new MutationObserver(comprobarPreferencia);
    cambios.observe(document.documentElement, {
      attributes: true, attributeFilter: ["data-movimiento"],
    });

    // No dependemos de autoplay HTML: comprobamos primero la preferencia de movimiento.
    // En algunos navegadores play() puede ser rechazado; el botón sigue disponible.
    if (desdeInicio && !movimientoReducido()) void medio.play().catch(() => {});

    const visibilidad = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) {
        avanceAutomatico.current = false;
        medio.pause();
      }
    }, { threshold: 0.1 });
    visibilidad.observe(area);

    const alOcultar = () => {
      if (document.hidden) {
        avanceAutomatico.current = false;
        medio.pause();
      }
    };
    document.addEventListener("visibilitychange", alOcultar);

    return () => {
      window.removeEventListener("scroll", registrarDesplazamiento);
      preferencia.removeEventListener?.("change", comprobarPreferencia);
      cambios.disconnect();
      visibilidad.disconnect();
      document.removeEventListener("visibilitychange", alOcultar);
    };
  }, []);

  function irAlContenido() {
    const destino = document.getElementById("inicio-aprender");
    if (!destino) return;
    const top = destino.getBoundingClientRect().top + window.scrollY - 16;
    window.scrollTo({ top: Math.max(0, top), behavior: movimientoReducido() ? "auto" : "smooth" });
  }

  function terminar() {
    setEstado("terminado");
    setTranscurrido(DURACION);
    const area = seccion.current?.getBoundingClientRect();
    // Solo avanzamos si la persona sigue viendo la presentación, en la parte superior.
    if (avanceAutomatico.current && !document.hidden && !document.fullscreenElement &&
        !movimientoReducido() && window.scrollY < 48 && area && area.bottom > 0) {
      avanceAutomatico.current = false;
      irAlContenido();
    }
  }

  function alternar() {
    const medio = video.current;
    if (!medio) return;
    if (!medio.paused && !medio.ended) {
      medio.pause();
      return;
    }
    if (medio.ended) {
      // Repetir es voluntario; no volvemos a desplazar automáticamente.
      avanceAutomatico.current = false;
      medio.currentTime = 0;
    }
    if (estado === "error") medio.load();
    medio.muted = true;
    void medio.play().catch(() => setEstado("pausado"));
  }

  async function pantallaCompleta() {
    const medio = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!medio) return;
    avanceAutomatico.current = false;
    try {
      if (medio.requestFullscreen) await medio.requestFullscreen();
      else if (medio.webkitEnterFullscreen) medio.webkitEnterFullscreen();
      else medio.controls = true;
    } catch {
      medio.controls = true;
    }
  }

  const minutos = "0:" + String(Math.floor(transcurrido)).padStart(2, "0");
  const etiqueta = estado === "reproduciendo" ? "Pausar"
    : estado === "terminado" ? "Volver a ver"
    : estado === "error" ? "Reintentar" : "Reproducir";

  return (
    <section ref={seccion} id="presentacion" aria-labelledby="titulo-presentacion"
      className="mx-auto max-w-[100rem] px-3 pb-9 sm:px-8 sm:pb-12">
      <h1 id="titulo-presentacion" className="sr-only">EduClaret: aprende inglés con situaciones de tu día a día.</h1>
      <p id="descripcion-presentacion" className="sr-only">
        Video de bienvenida de 25 segundos, sin audio. Muestra la plataforma de inglés, una actividad de ejemplo,
        las etapas, el progreso y la mascota. Puedes pausarlo o continuar directamente al contenido de la página.
      </p>
      <div className="mx-auto w-full" style={{ maxWidth: "min(100%, max(40rem, calc((100svh - 9.5rem) * 1.77778)))" }}>
        <div className="relative aspect-video overflow-hidden rounded-[1.25rem] bg-papel shadow-alta ring-1 ring-tinta/8 sm:rounded-[1.7rem]">
          <video
            ref={video}
            width={1920}
            height={1080}
            muted
            playsInline
            preload="metadata"
            poster="/portada/educlaret-intro-v3.webp"
            aria-label="Presentación animada de EduClaret"
            aria-describedby="descripcion-presentacion"
            className="block h-full w-full object-contain"
            onPlay={() => setEstado("reproduciendo")}
            onPause={() => { if (!video.current?.ended) setEstado("pausado"); }}
            onEnded={terminar}
            onTimeUpdate={() => setTranscurrido(Math.min(DURACION, video.current?.currentTime ?? 0))}
            onError={() => setEstado("error")}
          >
            <source src="/portada/educlaret-intro-v3.mp4" type="video/mp4" />
            Tu navegador no reproduce este video. El contenido de EduClaret está disponible debajo.
          </video>
          {(estado === "pausado" || estado === "error" || estado === "terminado") && (
            <button type="button" onClick={alternar}
              aria-label={etiqueta + " presentación"}
              className="absolute bottom-3 right-3 grid size-12 place-items-center rounded-full bg-tinta/90 text-white shadow-suave transition-colors hover:bg-tinta sm:bottom-5 sm:right-5 sm:size-14">
              <Icono nombre={estado === "terminado" || estado === "error" ? "recargar" : "play"} tamano={25} grosor={2.5} />
            </button>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button type="button" onClick={alternar}
              className="flex shrink-0 items-center gap-2 rounded-full border border-tinta/12 bg-tarjeta px-3 py-2 font-display text-sm font-semibold hover:bg-papel-hondo">
              {estado === "reproduciendo" ? (
                <span aria-hidden className="flex gap-1"><span className="h-3.5 w-1 rounded-sm bg-current" /><span className="h-3.5 w-1 rounded-sm bg-current" /></span>
              ) : <Icono nombre={estado === "terminado" || estado === "error" ? "recargar" : "play"} tamano={16} />}
              {etiqueta}
            </button>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="font-mono text-xs text-tinta-tenue tabular-nums">{minutos} / 0:25</span>
              <progress aria-label="Progreso de la presentación" className="h-1.5 w-20 accent-cobalto lg:w-32" max={DURACION} value={transcurrido} />
            </div>
            <button type="button" onClick={() => void pantallaCompleta()} className="rounded-lg p-2 text-tinta-suave hover:bg-tinta/5"
              aria-label="Ver presentación en pantalla completa" title="Pantalla completa">
              <Icono nombre="marco" tamano={20} />
            </button>
          </div>
          <a href="#inicio-aprender"
            onClick={() => { avanceAutomatico.current = false; video.current?.pause(); }}
            className="flex shrink-0 items-center gap-2 rounded-full bg-tinta px-4 py-2.5 font-display text-sm font-semibold text-white hover:bg-cobalto-hondo sm:px-5">
            {estado === "terminado" ? "Explorar EduClaret" : "Ir a la página"}
            <span aria-hidden className="rotate-90"><Icono nombre="flecha-der" tamano={17} /></span>
          </a>
        </div>
        {estado === "error" && <p role="status" className="mt-3 text-sm text-tinta-suave">No se pudo reproducir el video. Puedes continuar con la página o volver a intentarlo.</p>}
      </div>
    </section>
  );
}
