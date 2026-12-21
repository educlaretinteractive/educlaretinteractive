"use client";

import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { Icono } from "../Icono";

const ESCENAS = [
  { inicio: 0, titulo: "Bienvenida", tono: "claro" },
  { inicio: 4, titulo: "Aprende haciendo", tono: "claro" },
  { inicio: 8.4, titulo: "Cuatro habilidades", tono: "oscuro" },
  { inicio: 12.05, titulo: "Tu camino", tono: "claro" },
  { inicio: 16.1, titulo: "Tu progreso", tono: "claro" },
  { inicio: 19.55, titulo: "Tu águila", tono: "dorado" },
  { inicio: 23, titulo: "Empieza a aprender", tono: "dorado" },
] as const;

const FONDOS = {
  claro: "radial-gradient(ellipse at 90% 6%, #d8ddff 0%, transparent 65%), radial-gradient(ellipse at 3% 97%, #fff0b1 0%, transparent 60%), #f6f6f8",
  oscuro: "radial-gradient(ellipse at 90% 6%, #343776 0%, transparent 65%), radial-gradient(ellipse at 3% 97%, #242d6a 0%, transparent 60%), #15162c",
  dorado: "radial-gradient(ellipse at 90% 6%, #ffda71 0%, transparent 65%), radial-gradient(ellipse at 3% 97%, #ffe4a5 0%, transparent 60%), #fff8e7",
};

const INICIO = 1.3;
const FINAL = 24.95;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const reducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.documentElement.dataset.movimiento === "reducido";

export function VueloPortada({ children }: { children: ReactNode }) {
  const area = useRef<HTMLElement>(null);
  const escena = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const refrescar = useRef<() => void>(() => {});
  const sonidoActivo = useRef(false);
  const visible = useRef(true);
  const capituloActual = useRef(0);
  const [capitulo, setCapitulo] = useState(0);
  const [sinMovimiento, setSinMovimiento] = useState(false);
  const [cargado, setCargado] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [esperando, setEsperando] = useState(false);
  const [sonido, setSonido] = useState(false);

  useEffect(() => {
    const medio = video.current;
    const zona = area.current;
    const plano = escena.current;
    const pista = audio.current;
    if (!medio || !zona || !plano || !pista) return;
    let raf = 0;
    let ultimoObjetivo = -1;
    let temporizador = 0;
    let quieto = reducido();
    let fuente = "";
    let listo = false;
    const formato = window.matchMedia("(max-aspect-ratio: 6/7)");
    const preferencia = window.matchMedia("(prefers-reduced-motion: reduce)");

    medio.muted = true;
    medio.defaultMuted = true;
    pista.volume = 0.45;

    function sincronizarAudio(enPantalla: boolean) {
      if (visible.current === enPantalla) return;
      visible.current = enPantalla;
      if (!enPantalla) pista!.pause();
      else if (sonidoActivo.current) {
        void pista!.play().catch(() => {
          sonidoActivo.current = false;
          setSonido(false);
        });
      }
    }

    function actualizar() {
      raf = 0;
      const rect = zona!.getBoundingClientRect();
      const altoPlano = plano!.offsetHeight;
      const distancia = Math.max(1, zona!.offsetHeight - altoPlano);
      const p = quieto ? 0 : clamp(-rect.top / distancia);
      const objetivo = INICIO + (FINAL - INICIO) * p;
      const enPantalla = !document.hidden && rect.top < altoPlano && rect.bottom > altoPlano * 0.5;
      sincronizarAudio(enPantalla);
      barra.current?.style.setProperty("transform", `scaleX(${p})`);

      // El contenido permanece fijo; el scroll, no un reloj, decide el fotograma.
      if (!quieto && medio!.readyState >= 1 && !medio!.seeking &&
          Math.abs(medio!.currentTime - objetivo) > 0.028 &&
          Math.abs(ultimoObjetivo - objetivo) > 0.018) {
        ultimoObjetivo = objetivo;
        try { medio!.currentTime = Math.min(objetivo, (medio!.duration || 25) - 0.025); }
        catch { /* El medio volverá a intentar al estar listo. */ }
      }
      let indice = 0;
      for (let i = 1; i < ESCENAS.length; i++) if (objetivo >= ESCENAS[i].inicio) indice = i;
      if (indice !== capituloActual.current) {
        capituloActual.current = indice;
        setCapitulo(indice);
      }
    }

    function solicitar() {
      if (!raf) raf = window.requestAnimationFrame(actualizar);
    }
    refrescar.current = solicitar;

    function datosListos() {
      ultimoObjetivo = -1;
      solicitar();
      // Algunos navegadores ya decodifican exactamente en el fotograma inicial.
      if (!medio!.seeking && medio!.currentTime >= INICIO - .05) mostrar();
    }

    function mostrar() {
      if (quieto || medio!.readyState < 2) return;
      if (!listo) {
        listo = true;
        setCargado(true);
        setEsperando(false);
        window.clearTimeout(temporizador);
      }
      solicitar();
    }

    function cargar() {
      quieto = reducido();
      setSinMovimiento(quieto);
      if (quieto) {
        medio!.pause();
        pista!.pause();
        sonidoActivo.current = false;
        setSonido(false);
        setCargado(false);
        setEsperando(false);
        setCapitulo(0);
        capituloActual.current = 0;
        window.clearTimeout(temporizador);
        solicitar();
        return;
      }
      const nueva = formato.matches
        ? "/portada/educlaret-scroll-vertical.mp4"
        : "/portada/educlaret-scroll-v3.mp4";
      if (fuente !== nueva || medio!.readyState === 0) {
        fuente = nueva;
        listo = false;
        ultimoObjetivo = -1;
        setCargado(false);
        setFallo(false);
        setEsperando(false);
        medio!.src = nueva;
        medio!.load();
      } else if (listo) setCargado(true);
      window.clearTimeout(temporizador);
      if (!listo) temporizador = window.setTimeout(() => setEsperando(true), 4500);
      solicitar();
    }

    function error() {
      setFallo(true);
      setCargado(false);
      setEsperando(false);
      window.clearTimeout(temporizador);
    }

    window.addEventListener("scroll", solicitar, { passive: true });
    window.addEventListener("resize", solicitar, { passive: true });
    document.addEventListener("visibilitychange", solicitar);
    medio.addEventListener("loadedmetadata", datosListos);
    medio.addEventListener("loadeddata", datosListos);
    medio.addEventListener("seeked", mostrar);
    medio.addEventListener("error", error);
    formato.addEventListener("change", cargar);
    preferencia.addEventListener("change", cargar);
    const cambios = new MutationObserver(cargar);
    cambios.observe(document.documentElement, { attributes: true, attributeFilter: ["data-movimiento"] });
    cargar();

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(temporizador);
      window.removeEventListener("scroll", solicitar);
      window.removeEventListener("resize", solicitar);
      document.removeEventListener("visibilitychange", solicitar);
      medio.removeEventListener("loadedmetadata", datosListos);
      medio.removeEventListener("loadeddata", datosListos);
      medio.removeEventListener("seeked", mostrar);
      medio.removeEventListener("error", error);
      formato.removeEventListener("change", cargar);
      preferencia.removeEventListener("change", cargar);
      cambios.disconnect();
      pista.pause();
    };
  }, []);

  async function alternarSonido() {
    const pista = audio.current;
    if (!pista) return;
    if (sonidoActivo.current) {
      sonidoActivo.current = false;
      pista.pause();
      setSonido(false);
      return;
    }
    try {
      // Se necesita una interacción real para autorizar audio en móvil y escritorio.
      await pista.play();
      sonidoActivo.current = true;
      setSonido(true);
    } catch {
      sonidoActivo.current = false;
      setSonido(false);
    }
  }

  async function desbloquear() {
    const medio = video.current;
    if (!medio) return;
    try {
      await medio.play();
      medio.pause();
      refrescar.current();
    } catch {
      medio.load();
    }
  }

  function irAlContenido(evento: MouseEvent<HTMLAnchorElement>) {
    const destino = document.getElementById("inicio-aprender");
    if (!destino) return;
    evento.preventDefault();
    audio.current?.pause();
    destino.focus({ preventScroll: true });
    window.scrollTo({
      top: destino.getBoundingClientRect().top + window.scrollY,
      behavior: reducido() ? "auto" : "smooth",
    });
  }

  const escenaActual = ESCENAS[capitulo];
  const oscuro = escenaActual.tono === "oscuro" && !sinMovimiento && !fallo;
  const estatico = sinMovimiento || fallo;

  return (
    <section ref={area} id="presentacion" aria-labelledby="titulo-presentacion"
      className={"relative isolate motion-reduce:h-[100svh] " + (estatico ? "h-[100svh]" : "h-[610svh] sm:h-[540svh]")}
      style={estatico ? { height: "100svh" } : undefined}>
      <div ref={escena} className="sticky top-0 flex h-[100svh] w-full flex-col overflow-hidden"
        style={{ background: FONDOS[estatico ? "claro" : escenaActual.tono] }}>
        <h1 id="titulo-presentacion" className="sr-only">EduClaret: aprende inglés con situaciones de tu día a día.</h1>
        <p className="sr-only">Presentación interactiva. Desplázate hacia abajo para avanzar por las escenas y hacia arriba para retroceder. Puedes saltar al contenido de la página en cualquier momento.</p>

        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 text-tinta">
          {children}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-[4.2rem] top-[4.3rem] grid place-items-center sm:bottom-[3.6rem] sm:top-[4.5rem]"
          style={{
            maskImage: "linear-gradient(to right, transparent, black 2.3%, black 97.7%, transparent), linear-gradient(to bottom, transparent, black 2.5%, black 97.5%, transparent)",
            maskComposite: "intersect",
          }}
          aria-hidden="true">
          <picture className={"absolute inset-0 grid place-items-center " + (cargado && !estatico ? "opacity-0" : "opacity-100")}>
            <source media="(max-aspect-ratio: 6/7)" srcSet="/portada/educlaret-scroll-vertical.webp" />
            {/* Responsive poster ensures the opening is visible before the scroll decoder is ready. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/portada/educlaret-scroll-v3.webp" alt="" className="h-full w-full object-contain" fetchPriority="high" />
          </picture>
          <video ref={video} muted playsInline preload="auto" disablePictureInPicture
            tabIndex={-1} aria-hidden="true"
            className={"absolute inset-0 h-full w-full object-contain " + (cargado && !estatico ? "opacity-100" : "opacity-0")} />
        </div>
        <audio ref={audio} src="/portada/educlaret-ambiente.mp3" preload="none" loop aria-hidden="true" />

        <div className="absolute inset-x-0 bottom-0 z-20 mx-auto w-full max-w-7xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-10">
          <div className={"mb-3 h-0.5 w-full overflow-hidden rounded-full " + (oscuro ? "bg-white/25" : "bg-tinta/15")} aria-hidden="true">
            <div ref={barra} className={"h-full origin-left " + (oscuro ? "bg-white" : "bg-tinta")} style={{ transform: "scaleX(0)" }} />
          </div>
          <div className={"flex items-center justify-between gap-2 " + (oscuro ? "text-white" : "text-tinta")}>
            <button type="button" onClick={() => void alternarSonido()} aria-pressed={sonido}
              className={"flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold backdrop-blur-md sm:px-4 " + (oscuro ? "border-white/35 bg-white/10 hover:bg-white/20" : "border-tinta/15 bg-white/55 hover:bg-white/90")}>
              <span className="relative"><Icono nombre="volumen" tamano={19} />{!sonido && <span className="absolute left-0 top-1/2 h-[2px] w-full -rotate-45 rounded bg-current" />}</span>
              <span className="max-[390px]:sr-only">{sonido ? "Silenciar" : "Activar sonido"}</span>
            </button>
            <div className="min-w-0 flex-1 text-center">
              {estatico ? <span className="text-sm font-semibold">Bienvenido a EduClaret</span> :
                <div className="flex flex-col items-center gap-0.5">
                  <span className="truncate text-xs font-semibold sm:text-sm">{capitulo === 0 ? "Desliza para descubrir" : escenaActual.titulo}</span>
                  <span aria-hidden className="rotate-90"><Icono nombre="flecha-der" tamano={16} /></span>
                </div>}
            </div>
            <a href="#inicio-aprender" onClick={irAlContenido}
              className={"flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold sm:px-4 " + (oscuro ? "bg-white text-tinta hover:bg-white/90" : "bg-tinta text-white hover:bg-cobalto-hondo")}>
              {estatico || capitulo === 6 ? "Empezar" : "Saltar intro"}
              <span aria-hidden className="rotate-90"><Icono nombre="flecha-der" tamano={15}/></span>
            </a>
          </div>
        </div>
        {esperando && !estatico && !cargado && (
          <button onClick={() => void desbloquear()} className="absolute bottom-[6rem] left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-tinta shadow-suave">
            Cargar animación
          </button>
        )}
        {fallo && <span role="status" className="sr-only">La animación no está disponible. Puedes continuar al contenido.</span>}
      </div>
    </section>
  );
}
