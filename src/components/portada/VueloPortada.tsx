"use client";

import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { Icono } from "../Icono";
import { crearReproductor, DURACION_REAL, type FormatoPortada } from "./ReproduccionPortada";

const ESCENAS = [
  { inicio: 0, fijo: 1.3, titulo: "Bienvenida", tono: "claro" },
  { inicio: 4, fijo: 6.7, titulo: "Aprende haciendo", tono: "claro" },
  { inicio: 8.4, fijo: 10.7, titulo: "Cuatro habilidades", tono: "oscuro" },
  { inicio: 12.05, fijo: 14.9, titulo: "Tu camino", tono: "claro" },
  { inicio: 16.1, fijo: 17.9, titulo: "Tu progreso", tono: "claro" },
  { inicio: 19.55, fijo: 21.4, titulo: "Tu águila", tono: "dorado" },
  { inicio: 23, fijo: 24.5, titulo: "Empieza a aprender", tono: "dorado" },
] as const;

const FONDOS = {
  claro: "radial-gradient(ellipse at 90% 6%, #d8ddff 0%, transparent 65%), radial-gradient(ellipse at 3% 97%, #fff0b1 0%, transparent 60%), #f6f6f8",
  oscuro: "radial-gradient(ellipse at 90% 6%, #343776 0%, transparent 65%), radial-gradient(ellipse at 3% 97%, #242d6a 0%, transparent 60%), #15162c",
  dorado: "radial-gradient(ellipse at 90% 6%, #ffda71 0%, transparent 65%), radial-gradient(ellipse at 3% 97%, #ffe4a5 0%, transparent 60%), #fff8e7",
};

const INICIO = 1.3;
const FINAL = DURACION_REAL;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const reducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.documentElement.dataset.movimiento === "reducido";

// Puntos de despegue, entrada, celebración y llegada del águila en la película original.
const VUELOS = [2.12, 3.55, 4.12, 5.25, 6.38, 8.4, 10.35, 12.05, 15.25, 16.1, 17.7, 19.55, 21.05, 23, 23.9];

function sonidoVuelo(ctx: AudioContext, regreso: boolean, aterrizaje: boolean) {
  if (ctx.state !== "running") return;
  const ahora = ctx.currentTime;
  // Barrido de aire corto, con el sentido del desplazamiento.
  const largo = .17;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * largo), ctx.sampleRate);
  const muestras = buffer.getChannelData(0);
  for (let i = 0; i < muestras.length; i++) {
    const t = i / muestras.length;
    muestras[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) ** 1.8;
  }
  const ruido = ctx.createBufferSource();
  ruido.buffer = buffer;
  const filtro = ctx.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.Q.value = .7;
  filtro.frequency.setValueAtTime(regreso ? 2300 : 500, ahora);
  filtro.frequency.exponentialRampToValueAtTime(regreso ? 500 : 2300, ahora + largo);
  const volumen = ctx.createGain(); volumen.gain.value = .10;
  ruido.connect(filtro).connect(volumen).connect(ctx.destination);
  ruido.start(ahora);
  if (aterrizaje) {
    // Dos notas breves y luminosas refuerzan la llegada de la mascota.
    [783.99, 1046.5].forEach((frecuencia, i) => {
      const tono = ctx.createOscillator();
      const ganancia = ctx.createGain();
      const inicio = ahora + .07 + i * .062;
      tono.type = "sine";
      tono.frequency.value = regreso ? frecuencia * .75 : frecuencia;
      ganancia.gain.setValueAtTime(.001, inicio);
      ganancia.gain.exponentialRampToValueAtTime(.065, inicio + .012);
      ganancia.gain.exponentialRampToValueAtTime(.001, inicio + .17);
      tono.connect(ganancia).connect(ctx.destination);
      tono.start(inicio);
      tono.stop(inicio + .18);
    });
  }
}

export function VueloPortada({ children }: { children: ReactNode }) {
  const area = useRef<HTMLElement>(null);
  const escena = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const contextoAudio = useRef<AudioContext | null>(null);
  const barra = useRef<HTMLDivElement>(null);
  const sonidoActivo = useRef(false);
  const visible = useRef(true);
  const capituloActual = useRef(0);
  const activarMovimiento = useRef(false);
  const refrescar = useRef<() => void>(() => {});
  const [capitulo, setCapitulo] = useState(0);
  const [movimientoReducido, setMovimientoReducido] = useState(false);
  const [cargado, setCargado] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [sonido, setSonido] = useState(false);

  useEffect(() => {
    const zona = area.current;
    const plano = escena.current;
    const medio = video.current;
    const pista = audio.current;
    if (!zona || !plano || !medio || !pista) return;
    let raf = 0;
    let alto = 1;
    let alturaZona = 1;
    let quieto = reducido();
    let tiempoAnterior = 0;
    let ultimoSonido = 0;
    let formatoActual: FormatoPortada | undefined;
    let visor: ReturnType<typeof crearReproductor> | undefined;
    const formato = window.matchMedia("(max-aspect-ratio: 6/7)");
    const preferencia = window.matchMedia("(prefers-reduced-motion: reduce)");
    pista.volume = .52;

    function sincronizarAudio(enPantalla: boolean) {
      if (visible.current === enPantalla) return;
      visible.current = enPantalla;
      if (!enPantalla) pista!.pause();
      else if (sonidoActivo.current) void pista!.play().catch(() => {});
    }

    function mostrarTiempo(tiempo: number) {
      const p = clamp((tiempo - INICIO) / (FINAL - INICIO));
      barra.current?.style.setProperty("transform", `scaleX(${p})`);
      let indice = 0;
      for (let i = 1; i < ESCENAS.length; i++) if (tiempo >= ESCENAS[i].inicio) indice = i;
      if (indice !== capituloActual.current) {
        capituloActual.current = indice;
        setCapitulo(indice);
      }
      const contexto = contextoAudio.current;
      const ahora = performance.now();
      const fijo = quieto && !activarMovimiento.current;
      if (contexto && sonidoActivo.current && visible.current && !fijo && ahora - ultimoSonido > 160 && Math.abs(tiempo - tiempoAnterior) > .015) {
        const retorno = tiempo < tiempoAnterior;
        const punto = VUELOS.find(t => retorno ? t < tiempoAnterior && t >= tiempo : t > tiempoAnterior && t <= tiempo);
        if (punto !== undefined) {
          sonidoVuelo(contexto, retorno, [3.55, 5.25, 6.38, 10.35, 15.25, 17.7, 21.05, 23.9].includes(punto));
          ultimoSonido = ahora;
        }
      }
      tiempoAnterior = tiempo;
    }

    function actualizar() {
      raf = 0;
      // No dependemos de position:sticky ni de unidades svh: los límites se miden en píxeles.
      const rect = zona!.getBoundingClientRect();
      const topeFinal = alturaZona - alto;
      const p = clamp(-rect.top / Math.max(1, topeFinal));
      const fijada = rect.top <= 0 && rect.bottom >= alto;
      if (fijada) {
        plano!.style.position = "fixed";
        plano!.style.top = "0px";
        plano!.style.bottom = "auto";
      } else {
        plano!.style.position = "absolute";
        plano!.style.top = rect.top > 0 ? "0px" : `${topeFinal}px`;
        plano!.style.bottom = "auto";
      }
      plano!.dataset.fijada = String(fijada);
      const enPantalla = !document.hidden && rect.top < alto && rect.bottom > alto * .5;
      sincronizarAudio(enPantalla);
      const tiempo = INICIO + (FINAL - INICIO) * p;
      let indice = 0;
      for (let i = 1; i < ESCENAS.length; i++) if (tiempo >= ESCENAS[i].inicio) indice = i;
      const fijo = quieto && !activarMovimiento.current;
      // La rueda establece el destino; el vídeo presenta suavemente los cuadros intermedios.
      visor?.irA(fijo ? ESCENAS[indice].fijo : tiempo, rect.bottom > 0 && rect.top < alto && !document.hidden, fijo);

    }

    function solicitar() {
      if (!raf) raf = window.requestAnimationFrame(actualizar);
    }
    refrescar.current = solicitar;

    function medir() {
      alto = Math.max(1, window.innerHeight || document.documentElement.clientHeight);
      const factor = formato.matches ? 8.5 : 8;
      alturaZona = Math.round(alto * factor);
      zona!.style.height = `${alturaZona}px`;
      plano!.style.height = `${alto}px`;
      solicitar();
    }

    function configurar() {
      quieto = reducido();
      setMovimientoReducido(quieto && !activarMovimiento.current);
      const nuevo: FormatoPortada = formato.matches ? "mobile" : "desktop";
      if (nuevo !== formatoActual) {
        formatoActual = nuevo;
        visor?.cerrar();
        setCargado(false);
        setFallo(false);
        visor = crearReproductor(medio!, nuevo, mostrarTiempo, () => setCargado(true), () => { setFallo(true); setCargado(false); });
      }
      medir();
      actualizar();
    }

    window.addEventListener("scroll", solicitar, { passive: true });
    window.addEventListener("resize", configurar, { passive: true });
    document.addEventListener("visibilitychange", solicitar);
    formato.addEventListener?.("change", configurar);
    preferencia.addEventListener?.("change", configurar);
    const cambios = new MutationObserver(configurar);
    cambios.observe(document.documentElement, { attributes: true, attributeFilter: ["data-movimiento"] });
    configurar();

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", solicitar);
      window.removeEventListener("resize", configurar);
      document.removeEventListener("visibilitychange", solicitar);
      formato.removeEventListener?.("change", configurar);
      preferencia.removeEventListener?.("change", configurar);
      cambios.disconnect();
      visor?.cerrar();
      pista.pause();
      if (contextoAudio.current) {
        void contextoAudio.current.close().catch(() => {});
        contextoAudio.current = null;
      }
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
      const ClaseAudio = window.AudioContext ||
        (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!contextoAudio.current && ClaseAudio) contextoAudio.current = new ClaseAudio();
      // Ambas operaciones comienzan dentro del gesto del usuario.
      const reanudar = contextoAudio.current?.resume().catch(() => {});
      const reproduccion = pista.play();
      await reproduccion;
      await reanudar;
      sonidoActivo.current = true;
      setSonido(true);
      if (contextoAudio.current) sonidoVuelo(contextoAudio.current, false, true);
    } catch {
      sonidoActivo.current = false;
      setSonido(false);
    }
  }

  function irAlContenido(evento: MouseEvent<HTMLAnchorElement>) {
    const destino = document.getElementById("inicio-aprender");
    if (!destino) return;
    evento.preventDefault();
    audio.current?.pause();
    destino.focus({ preventScroll: true });
    window.scrollTo({ top: destino.getBoundingClientRect().top + window.scrollY, behavior: "auto" });
    refrescar.current();
  }

  const escenaActual = ESCENAS[capitulo];
  const oscuro = escenaActual.tono === "oscuro";

  return (
    <section ref={area} id="presentacion" aria-labelledby="titulo-presentacion"
      className="relative isolate" style={{ height: "800vh" }}>
      <div ref={escena} className="sticky top-0 z-10 flex w-full flex-col overflow-hidden"
        style={{ height: "100vh", background: FONDOS[escenaActual.tono] }}>
        <h1 id="titulo-presentacion" className="sr-only">EduClaret: aprende inglés con situaciones de tu día a día.</h1>
        <p className="sr-only">Presentación interactiva. Desplázate hacia abajo para avanzar y hacia arriba para retroceder. Puedes saltar al contenido en cualquier momento.</p>
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 text-tinta">{children}</div>

        <div className="pointer-events-none absolute inset-x-0 bottom-[4.2rem] top-[4.3rem] grid place-items-center sm:bottom-[3.6rem] sm:top-[4.5rem]"
          style={{
            maskImage: "linear-gradient(to right, transparent, black 2.3%, black 97.7%, transparent), linear-gradient(to bottom, transparent, black 2.5%, black 97.5%, transparent)",
            maskComposite: "intersect",
          }} aria-hidden="true">
          <picture className={"absolute inset-0 grid place-items-center " + (cargado ? "opacity-0" : "opacity-100")}>
            <source media="(max-aspect-ratio: 6/7)" srcSet="/portada/educlaret-scroll-vertical.webp" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/portada/educlaret-scroll-v3.webp" alt="" className="h-full w-full object-contain" fetchPriority="high" />
          </picture>
          <video ref={video} aria-hidden="true" muted playsInline preload="auto" disablePictureInPicture
            tabIndex={-1} width={1920} height={1080}
            className={"absolute inset-0 h-full w-full object-contain " + (cargado ? "opacity-100" : "opacity-0")} />
        </div>
        <audio ref={audio} src="/portada/educlaret-pulso.mp3" preload="none" loop aria-hidden="true" />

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
              <div className="flex flex-col items-center gap-0.5">
                <span className="truncate text-xs font-semibold sm:text-sm">{capitulo === 0 ? "Desliza para descubrir" : escenaActual.titulo}</span>
                <span aria-hidden className="rotate-90"><Icono nombre="flecha-der" tamano={16} /></span>
              </div>
            </div>
            <a href="#inicio-aprender" onClick={irAlContenido}
              className={"flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold sm:px-4 " + (oscuro ? "bg-white text-tinta hover:bg-white/90" : "bg-tinta text-white hover:bg-cobalto-hondo")}>
              {capitulo === 6 ? "Empezar" : "Saltar intro"}
              <span aria-hidden className="rotate-90"><Icono nombre="flecha-der" tamano={15}/></span>
            </a>
          </div>
        </div>
        {fallo && <p role="status" className="absolute bottom-[6rem] left-1/2 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm text-tinta">No se pudo cargar la animación. Puedes seguir a la página.</p>}
        {movimientoReducido && (
          <button type="button" onClick={() => { activarMovimiento.current = true; setMovimientoReducido(false); refrescar.current(); }}
            className="absolute bottom-[6rem] left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-tinta shadow-suave">
            Activar movimiento
          </button>
        )}
      </div>
    </section>
  );
}
