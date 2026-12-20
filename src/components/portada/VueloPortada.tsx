"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const MOMENTOS = [
  { titulo: "Tu inglés despega.", detalle: "Empieza tu viaje con EduClaret." },
  { titulo: "Aprende a tu ritmo.", detalle: "Practica leyendo, escribiendo, escuchando y hablando." },
  { titulo: "Cada reto te lleva más lejos.", detalle: "Avanza por ocho etapas, desde A1 hasta C1." },
  { titulo: "Llegó tu momento.", detalle: "Gana XP, diamanticos y nuevos logros mientras aprendes." },
] as const;

// 120 fotogramas a 720p (12 fps), empaquetados en 20 hojas WebP de 3 × 2.
const ANCHO = 1280;
const ALTO = 720;
const POR_HOJA = 6;
const TOTAL = 120;

export function VueloPortada() {
  const seccion = useRef<HTMLElement>(null);
  const escenario = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const [momento, setMomento] = useState(0);
  const [reducido, setReducido] = useState(false);
  const [eleccion, setEleccion] = useState<boolean | null>(null);

  useEffect(() => {
    const preferencia = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sincronizar = () =>
      setReducido(preferencia.matches || document.documentElement.dataset.movimiento === "reducido");
    sincronizar();
    preferencia.addEventListener?.("change", sincronizar);
    const observador = new MutationObserver(sincronizar);
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ["data-movimiento"] });
    return () => {
      preferencia.removeEventListener?.("change", sincronizar);
      observador.disconnect();
    };
  }, []);

  const estatico = eleccion === null ? reducido : !eleccion;

  useEffect(() => {
    const area = seccion.current;
    const marco = escenario.current;
    const canvas = lienzo.current;
    const contexto = canvas?.getContext("2d");
    if (!area || !marco || !canvas || !contexto || estatico) return;

    let raf = 0;
    let activo = true;
    let ultimoMomento = -1;
    let mostrado = -1;
    const hojas = new Map<number, HTMLImageElement>();
    const fallos = new Map<number, number>();

    const cargar = (numero: number) => {
      if (numero < 0 || numero >= TOTAL / POR_HOJA || hojas.has(numero) || (fallos.get(numero) ?? 0) >= 2) return;
      const imagen = new Image();
      imagen.decoding = "async";
      hojas.set(numero, imagen);
      imagen.onload = () => solicitar();
      imagen.onerror = () => {
        if (hojas.get(numero) === imagen) hojas.delete(numero);
        fallos.set(numero, (fallos.get(numero) ?? 0) + 1);
        solicitar();
      };
      imagen.src = `/portada/fotogramas-hd/flight-${String(numero + 1).padStart(2, "0")}.webp${fallos.has(numero) ? "?retry=1" : ""}`;
    };

    const disponible = (imagen: HTMLImageElement | undefined): imagen is HTMLImageElement =>
      !!imagen?.complete && imagen.naturalWidth > 0;

    const actualizar = () => {
      raf = 0;
      if (!activo) return;
      const rect = area.getBoundingClientRect();
      const recorrido = Math.max(1, area.offsetHeight - marco.offsetHeight);
      const progreso = Math.max(0, Math.min(1, -rect.top / recorrido));
      if (barra.current) barra.current.style.transform = `scaleX(${progreso})`;
      const indice = progreso < 0.23 ? 0 : progreso < 0.55 ? 1 : progreso < 0.78 ? 2 : 3;
      if (indice !== ultimoMomento) {
        ultimoMomento = indice;
        setMomento(indice);
      }

      const objetivo = Math.round(progreso * (TOTAL - 1));
      const hoja = Math.floor(objetivo / POR_HOJA);
      // Solo precargamos las hojas cercanas, para evitar un gran consumo de memoria en móviles.
      cargar(hoja);
      cargar(hoja + 1);
      cargar(hoja - 1);
      cargar(hoja + 2);

      for (const [numero, previa] of hojas) {
        if (numero < hoja - 1 || numero > hoja + 2) {
          previa.onload = null;
          previa.onerror = null;
          hojas.delete(numero);
        }
      }
      const fotograma = objetivo;
      const imagen = hojas.get(hoja);
      if (!disponible(imagen)) {
        // Si se desplaza muy rápido, conservamos la última imagen hasta que llegue la hoja correcta.
        return;
      }

      if (mostrado !== fotograma) {
        const celda = fotograma % POR_HOJA;
        contexto.drawImage(imagen, (celda % 3) * ANCHO, Math.floor(celda / 3) * ALTO, ANCHO, ALTO, 0, 0, ANCHO, ALTO);
        canvas.style.opacity = "1";
        canvas.dataset.fotograma = String(fotograma);
        mostrado = fotograma;
      }
    };

    function solicitar() {
      if (activo && !raf) raf = window.requestAnimationFrame(actualizar);
    }

    window.addEventListener("scroll", solicitar, { passive: true });
    document.addEventListener("scroll", solicitar, { passive: true, capture: true });
    window.addEventListener("resize", solicitar);
    window.visualViewport?.addEventListener("resize", solicitar);
    solicitar();

    return () => {
      activo = false;
      window.removeEventListener("scroll", solicitar);
      document.removeEventListener("scroll", solicitar, true);
      window.removeEventListener("resize", solicitar);
      window.visualViewport?.removeEventListener("resize", solicitar);
      if (raf) window.cancelAnimationFrame(raf);
      for (const imagen of hojas.values()) {
        imagen.onload = null;
        imagen.onerror = null;
      }
      hojas.clear();
    };
  }, [estatico]);

  const actual = MOMENTOS[estatico ? 0 : momento];

  return (
    <section
      ref={seccion}
      aria-labelledby="titulo-vuelo"
      className={`relative bg-[#070c23] text-white ${estatico ? "h-auto" : `h-[260svh] sm:h-[300svh] ${eleccion === null ? "motion-reduce:h-auto" : ""}`}`}
    >
      <div
        ref={escenario}
        className={`isolate flex min-h-[100svh] flex-col justify-center overflow-hidden bg-[#070c23] sm:justify-end ${estatico ? "relative" : `sticky top-0 ${eleccion === null ? "motion-reduce:relative" : ""}`}`}
      >
        <div
          className="relative aspect-video w-full overflow-hidden bg-[#23345e] bg-cover bg-center sm:absolute sm:inset-0 sm:aspect-auto sm:h-full"
          style={{ backgroundImage: "url('/portada/welcome-hd.webp')" }}
        >
          {!estatico && (
            <canvas
              ref={lienzo}
              width={ANCHO}
              height={ALTO}
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover"
              style={{ opacity: 0 }}
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#070c23]/35 via-transparent to-transparent sm:bg-linear-to-tr sm:from-[#070c23]/95 sm:via-[#070c23]/20 sm:to-transparent" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-10 pt-7 sm:px-12 sm:pb-32 sm:pt-24">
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
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            {!estatico && (
            <div className="flex w-[14rem] items-center gap-3" aria-hidden="true">
              <span className="text-xs font-semibold text-white/85">Desliza para volar</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/30">
                <div ref={barra} className="h-full w-full origin-left rounded-full bg-[#ffc21a]" style={{ transform: "scaleX(0)" }} />
              </div>
            </div>
            )}
            <button type="button" onClick={() => setEleccion(estatico)} className="rounded-full border border-white/60 bg-[#070c23]/70 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20">
              {estatico ? "Activar animación" : "Pausar animación"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
