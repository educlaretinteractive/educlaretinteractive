"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Icono } from "../Icono";
import { IconoInterfaz } from "../IconoInterfaz";

const RALLY_URL = "https://educlaretjuegos.vercel.app/rattlebox/index.html";
const CLIPS = [
  { id: "carrera", tab: "Carreras", titulo: "A toda velocidad", src: "/rally/carreras-hd.mp4", poster: "/rally/canon.webp", duracion: "14 s", texto: "Explora curvas, saltos y pistas de carreras.", descripcion: "Una carrera recorre pistas de cañón y nieve con curvas, saltos y rivales." },
  { id: "cubos", tab: "Power Cubes", titulo: "Un reto antes de la meta", src: "/rally/power-cube-hd.mp4", poster: "/rally/pregunta.webp", duracion: "6 s", texto: "Rompe un Power Cube, responde en inglés y gana turbo si aciertas a tiempo.", descripcion: "Aparece una pregunta en inglés durante la carrera. El jugador responde y continúa por la pista." },
] as const;

const PASOS = [
  { titulo: "Conduce", texto: "Recorre la pista.", icono: "ruta", tono: "bg-sol-claro text-[#9b6500]" },
  { titulo: "Responde", texto: "Encuentra un Power Cube.", icono: "libro", tono: "bg-cobalto-claro text-cobalto-hondo" },
  { titulo: "Acelera", texto: "Acierta y consigue turbo.", icono: "xp", tono: "bg-sol-claro" },
] as const;

function comprobarWebGL2(): boolean | null {
  try {
    const lienzo = document.createElement("canvas");
    const gl = lienzo.getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    // Si no se puede comprobar, no bloqueamos el destino.
    return null;
  }
}

function PowerCubePrueba() {
  const opciones = ["turn", "turns", "turning"];
  const [marcada, setMarcada] = useState<string | null>(null);
  const correcta = marcada === "turn";
  const [intentos, setIntentos] = useState(0);

  function responder(opcion: string) {
    if (correcta) return;
    setMarcada(opcion);
    setIntentos(n => n + 1);
  }

  return (
    <details id="rally-prueba" className="group overflow-hidden rounded-2xl border border-white/15 bg-white/[0.045]">
      <summary className="flex min-h-[4rem] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-left font-semibold focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-sol sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sol-claro"><IconoInterfaz nombre="xp" tamano={30} /></span>
          <span className="min-w-0">
            <span className="block font-display text-base">Prueba un Power Cube</span>
            <span className="block text-sm font-normal text-white/70">Una pregunta de práctica, sin cronómetro.</span>
          </span>
        </span>
        <span className="shrink-0 rotate-90 text-white/85 transition-transform group-open:-rotate-90 motion-reduce:transition-none" aria-hidden><Icono nombre="flecha-der" tamano={20} /></span>
      </summary>
      <div className="border-t border-white/10 p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-start sm:gap-8">
          <div>
            <p className="text-sm text-sol">Completa la frase</p>
            <h3 lang="en" className="mt-1 font-display text-xl font-semibold leading-tight sm:text-2xl">I ___ left at the corner.</h3>
            <p className="mt-2 text-sm text-white/70">Giro a la izquierda en la esquina.</p>
            {marcada && <p role="status" className="mt-3 text-sm leading-relaxed text-white">
              {correcta ? "¡Exacto! Con I usamos turn. En la carrera, un acierto a tiempo da turbo." : marcada === "turns" ? "Casi. Turns se usa con he, she o it. Intenta de nuevo." : "Casi. Con I en presente simple usamos la forma base del verbo."}
            </p>}
            {correcta && <button type="button" onClick={() => { setMarcada(null); setIntentos(0); }} className="mt-3 min-h-11 rounded-lg border border-white/25 px-3 text-sm font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sol">Repetir</button>}
          </div>
          <div role="group" aria-label="Respuestas del Power Cube" className="grid gap-2">
            {opciones.map(opcion => {
              const seleccionada = marcada === opcion;
              const estilo = seleccionada ? correcta ? "border-menta bg-menta-claro text-tinta" : "border-error bg-error-claro text-tinta" : "border-white/15 bg-white/[0.055] text-white hover:bg-white/10";
              return <button type="button" key={opcion} lang="en" disabled={correcta} aria-pressed={seleccionada}
                onClick={() => responder(opcion)}
                className={`flex min-h-12 items-center justify-between gap-3 rounded-xl border px-4 py-2 text-left font-semibold focus-visible:outline-2 focus-visible:outline-sol disabled:cursor-default ${estilo}`}>
                {opcion}
                {seleccionada && <><Icono nombre={correcta ? "check" : "x"} tamano={20} /><span className="sr-only">{correcta ? "Correcta" : "Intenta de nuevo"}</span></>}
              </button>;
            })}
          </div>
        </div>
        {intentos > 0 && <p className="mt-3 text-xs text-white/60">Esta práctica no cambia tu progreso ni el resultado de una carrera.</p>}
      </div>
    </details>
  );
}

/** Bloque público del Rally. Conserva íntegros los vídeos y pósters existentes. */
export function SeccionRally({ hrefJuego = RALLY_URL }: { hrefJuego?: string }) {
  const [activo, setActivo] = useState(0);
  const [errorCompatibilidad, setErrorCompatibilidad] = useState(false);
  const [fallos, setFallos] = useState<boolean[]>([false, false]);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const aviso = useRef<HTMLDivElement>(null);
  const zona = useRef<HTMLElement>(null);

  useEffect(() => {
    // No deja un clip oculto reproduciéndose al pasar a pantalla estrecha.
    const media = window.matchMedia("(min-width: 768px)");
    function cambiar() {
      if (!media.matches) videos.current.forEach((video, i) => { if (i !== activo) video?.pause(); });
    }
    media.addEventListener("change", cambiar);
    return () => media.removeEventListener("change", cambiar);
  }, [activo]);

  useEffect(() => {
    const actual = zona.current;
    if (!actual || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entradas => {
      if (!entradas[0]?.isIntersecting) videos.current.forEach(video => video?.pause());
    }, { threshold: 0 });
    observer.observe(actual);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (errorCompatibilidad) aviso.current?.focus({ preventScroll: false });
  }, [errorCompatibilidad]);

  function elegir(indice: number) {
    setActivo(indice);
    videos.current.forEach((video, i) => { if (i !== indice) video?.pause(); });
  }

  function reproducir(indice: number) {
    setActivo(indice);
    videos.current.forEach((video, i) => { if (i !== indice && !video?.paused) video?.pause(); });
  }

  function jugar(evento: MouseEvent<HTMLAnchorElement>) {
    if (evento.metaKey || evento.ctrlKey || evento.altKey || evento.shiftKey || evento.button !== 0) return;
    if (comprobarWebGL2() === false) {
      evento.preventDefault();
      setErrorCompatibilidad(true);
    }
  }

  function reintentar(indice: number) {
    setFallos(prev => prev.map((v,i) => i === indice ? false : v));
    videos.current[indice]?.load();
  }

  return (
    <section ref={zona} id="rally" tabIndex={-1} aria-labelledby="titulo-rally-videos"
      className="relative isolate scroll-mt-4 overflow-hidden bg-[#15162c] text-white outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sol">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_92%_5%,rgba(52,80,242,0.24),transparent_55%),radial-gradient(ellipse_at_0%_75%,rgba(255,194,26,0.08),transparent_50%)]" />
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-8 sm:py-14 lg:px-10 lg:py-16">
        <header className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-12">
          <div className="min-w-0">
            <h2 id="titulo-rally-videos" lang="en" className="font-display text-[clamp(2.35rem,5.5vw,4.65rem)] font-extrabold leading-[1.02] tracking-[-0.04em]">Rattle Box Rally</h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">Ponte al volante, responde en inglés y gana turbo si aciertas a tiempo.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center lg:justify-end">
            <a href={hrefJuego} onClick={jugar} aria-label="Jugar Rattle Box Rally" className="inline-flex min-h-13 items-center justify-center gap-2 rounded-xl bg-sol px-2.5 text-sm font-bold sm:px-6 sm:text-base text-tinta shadow-[0_3px_0_#d29700] hover:bg-[#ffd34d] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sol">
              <Icono nombre="play" tamano={22} /> Jugar ahora
            </a>
            <a href="#rally-prueba" onClick={() => { const demo = document.getElementById("rally-prueba"); if (demo instanceof HTMLDetailsElement) demo.open = true; }} className="inline-flex min-h-11 items-center justify-center rounded-xl px-1.5 text-sm font-semibold text-white/85 sm:px-3 sm:text-base hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sol">Probar pregunta <Icono nombre="flecha-der" tamano={17} className="ml-1.5" /></a>
          </div>
        </header>

        {errorCompatibilidad && <div role="status" tabIndex={-1} ref={aviso} className="mt-5 rounded-2xl border border-sol/40 bg-white/10 p-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-sol">
          <p className="font-semibold text-sol">Este navegador no ofrece WebGL 2.</p>
          <p className="mt-1 text-white/85">El juego necesita gráficos 3D. Puedes intentar abrirlo o seguir practicando sin cargar la carrera.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <a href={hrefJuego} className="inline-flex min-h-11 items-center rounded-lg border border-white/25 px-3 font-semibold hover:bg-white/10">Abrir juego de todos modos</a>
            <a href="#inicio-aprender" className="inline-flex min-h-11 items-center rounded-lg bg-white px-3 font-semibold text-tinta">Probar una lección</a>
            <button type="button" onClick={() => setErrorCompatibilidad(false)} className="min-h-11 px-2 font-semibold underline">Cerrar aviso</button>
          </div>
        </div>}

        <ol aria-label="Cómo se juega" className="mt-5 grid grid-cols-3 gap-2 sm:mt-7 sm:gap-4">
          {PASOS.map(paso => <li key={paso.titulo} className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.045] px-1.5 py-2 text-center sm:flex-row sm:gap-3 sm:px-4 sm:py-3 sm:text-left">
            <span className={`grid size-8 shrink-0 place-items-center rounded-lg sm:size-10 ${paso.tono}`}><IconoInterfaz nombre={paso.icono} tamano={25} /></span>
            <div className="min-w-0"><p className="font-display text-xs font-bold leading-tight sm:text-base">{paso.titulo}</p><p className="sr-only text-sm leading-snug text-white/70 sm:not-sr-only">{paso.texto}</p></div>
          </li>)}
        </ol>

        <div role="group" aria-label="Vídeos del Rally" className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/[0.045] p-1 md:hidden">
          {CLIPS.map((clip,i) => <button key={clip.id} type="button" aria-pressed={activo === i} onClick={() => elegir(i)}
            className={`min-h-11 min-w-0 rounded-lg px-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-sol ${activo === i ? "bg-white text-tinta" : "text-white/80 hover:bg-white/10"}`}>{clip.tab}</button>)}
        </div>

        <div className="mt-3 grid min-w-0 gap-4 md:mt-6 md:grid-cols-2 lg:gap-6">
          {CLIPS.map((clip, i) => (
            <article id={clip.id} key={clip.id} aria-labelledby={`titulo-video-rally-${clip.id}`}
              className={`min-w-0 overflow-hidden rounded-[1.25rem] border border-white/12 bg-white/[0.045] ${i !== activo ? "hidden md:block" : "block"}`}>
              <div className="relative aspect-video min-w-0 overflow-hidden bg-black">
                <video ref={elemento => { videos.current[i] = elemento; }} src={clip.src} poster={clip.poster}
                  playsInline controls preload="none" onPlay={() => reproducir(i)}
                  onError={() => setFallos(prev => prev.map((v,j) => i === j ? true : v))}
                  aria-label={clip.titulo} aria-describedby={`descripcion-rally-${clip.id}`}
                  className="block h-full w-full object-contain" />
                {fallos[i] && <div className="absolute inset-0 grid content-center justify-items-center gap-3 bg-[#15162c]/95 p-4 text-center">
                  <p role="status" className="text-sm font-semibold">No pudimos cargar este vídeo.</p>
                  <button type="button" onClick={() => reintentar(i)} className="min-h-11 rounded-xl bg-white px-4 font-semibold text-tinta">Reintentar</button>
                </div>}
              </div>
              <div className="p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 id={`titulo-video-rally-${clip.id}`} className="font-display text-lg font-bold leading-tight sm:text-xl">{clip.titulo}</h3>
                  <span aria-label={`Duración aproximada: ${clip.duracion}`} className="font-mono text-xs text-white/65">{clip.duracion}</span>
                </div>
                <p id={`descripcion-rally-${clip.id}`} className="mt-2 text-sm leading-relaxed text-white/75 sm:text-base">{clip.texto}<span className="sr-only"> {clip.descripcion}</span></p>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-4 sm:mt-6"><PowerCubePrueba /></div>
        <p className="mt-4 text-center text-xs leading-relaxed text-white/65 sm:text-right">Requiere WebGL 2 para jugar. Los vídeos y la práctica están disponibles sin iniciar la carrera.</p>
      </div>
    </section>
  );
}
