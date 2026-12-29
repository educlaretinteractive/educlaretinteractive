"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Icono } from "../Icono";
import { clasesBoton } from "../Boton";

const RALLY_URL = "https://educlaretjuegos.vercel.app/rattlebox/index.html";
const CLIPS = [
  { id: "carrera", tab: "Carreras", titulo: "A toda velocidad", src: "/rally/carreras-hd.mp4", poster: "/rally/canon.webp", duracion: "14 s", texto: "Explora curvas, saltos y pistas de carreras.", descripcion: "Una carrera recorre pistas de cañón y nieve con curvas, saltos y rivales." },
  { id: "cubos", tab: "Power Cubes", titulo: "Un reto antes de la meta", src: "/rally/power-cube-hd.mp4", poster: "/rally/pregunta.webp", duracion: "6 s", texto: "Rompe un Power Cube, responde en inglés y gana turbo si aciertas a tiempo.", descripcion: "Aparece una pregunta en inglés durante la carrera. El jugador responde y continúa por la pista." },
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
    <details id="rally-prueba" className="group overflow-hidden border-b border-linea">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-left font-display text-[0.98rem] font-semibold text-tinta focus-visible:outline-2 focus-visible:outline-cobalto [&::-webkit-details-marker]:hidden">
        Prueba un Power Cube
        <span className="shrink-0 rotate-90 text-tinta-tenue transition-transform group-open:-rotate-90 motion-reduce:transition-none" aria-hidden><Icono nombre="flecha-der" tamano={17} /></span>
      </summary>
      <div className="rounded-xl bg-papel p-4 mb-3 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-start sm:gap-8">
          <div>
            <p className="text-sm text-tinta-suave">Completa la frase · Sin cronómetro</p>
            <h3 lang="en" className="mt-1 font-display text-xl font-semibold leading-tight sm:text-2xl">I ___ left at the corner.</h3>
            <p className="mt-2 text-sm text-tinta-suave">Giro a la izquierda en la esquina.</p>
            {marcada && <p role="status" className="mt-3 text-sm leading-relaxed text-tinta-suave">
              {correcta ? "¡Exacto! Con I usamos turn. En la carrera, un acierto a tiempo da turbo." : marcada === "turns" ? "Casi. Turns se usa con he, she o it. Intenta de nuevo." : "Casi. Con I en presente simple usamos la forma base del verbo."}
            </p>}
            {correcta && <button type="button" onClick={() => { setMarcada(null); setIntentos(0); }} className="mt-3 min-h-11 rounded-lg border border-linea bg-tarjeta px-3 text-sm font-semibold hover:bg-papel-hondo focus-visible:outline-2 focus-visible:outline-cobalto">Repetir</button>}
          </div>
          <div role="group" aria-label="Respuestas del Power Cube" className="grid gap-2">
            {opciones.map(opcion => {
              const seleccionada = marcada === opcion;
              const estilo = seleccionada ? correcta ? "border-menta bg-menta-claro text-tinta" : "border-error bg-error-claro text-tinta" : "border-linea bg-tarjeta text-tinta hover:bg-papel-hondo";
              return <button type="button" key={opcion} lang="en" disabled={correcta} aria-pressed={seleccionada}
                onClick={() => responder(opcion)}
                className={`flex min-h-12 items-center justify-between gap-3 rounded-xl border px-4 py-2 text-left font-semibold focus-visible:outline-2 focus-visible:outline-cobalto disabled:cursor-default ${estilo}`}>
                {opcion}
                {seleccionada && <><Icono nombre={correcta ? "check" : "x"} tamano={20} /><span className="sr-only">{correcta ? "Correcta" : "Intenta de nuevo"}</span></>}
              </button>;
            })}
          </div>
        </div>
        {intentos > 0 && <p className="mt-3 text-xs text-tinta-tenue">Esta práctica no cambia tu progreso ni el resultado de una carrera.</p>}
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
      className="scroll-mt-4 border-b border-linea bg-tarjeta text-tinta outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cobalto">
      <div className="mx-auto grid max-w-7xl gap-4 px-5 py-7 sm:gap-8 sm:px-10 sm:py-12 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:items-center lg:gap-16 lg:py-16">
        <header className="min-w-0">
          <h2 id="titulo-rally-videos" lang="en" className="font-display text-[clamp(2rem,4vw,3.5rem)] font-semibold leading-[1.05] tracking-tight">Rattle Box Rally</h2>
          <p className="mt-3 max-w-md text-[1.08rem] leading-relaxed text-tinta-suave sm:mt-5">Conduce, rompe Power Cubes y responde en inglés para ganar turbo.</p>
          <a href={hrefJuego} onClick={jugar} aria-label="Jugar Rattle Box Rally" className={clasesBoton("tinta", "md", false, "mt-5 sm:mt-6")}>
            Jugar ahora
          </a>

          {errorCompatibilidad && <div role="status" tabIndex={-1} ref={aviso} className="mt-4 rounded-xl border border-linea bg-papel p-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-cobalto">
            <p className="font-semibold text-tinta">Este navegador no ofrece WebGL 2.</p>
            <p className="mt-1 text-tinta-suave">El juego necesita gráficos 3D. Puedes intentar abrirlo o seguir practicando sin cargar la carrera.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={hrefJuego} className={clasesBoton("papel", "md")}>Abrir juego de todos modos</a>
              <a href="#inicio-aprender" className={clasesBoton("tinta", "md")}>Probar una lección</a>
              <button type="button" onClick={() => setErrorCompatibilidad(false)} className="min-h-11 px-2 font-semibold underline">Cerrar aviso</button>
            </div>
          </div>}
        </header>

        <div className="min-w-0">
          <div role="group" aria-label="Vídeos del Rally" className="mb-3 flex gap-5 border-b border-linea">
            {CLIPS.map((clip,i) => <button key={clip.id} type="button" aria-pressed={activo === i} onClick={() => elegir(i)}
              className={`min-h-11 border-b-2 px-1 font-display text-[0.92rem] font-semibold focus-visible:outline-2 focus-visible:outline-cobalto ${activo === i ? "border-tinta text-tinta" : "border-transparent text-tinta-tenue hover:text-tinta"}`}>{clip.tab}</button>)}
          </div>

          {CLIPS.map((clip, i) => (
            <article id={clip.id} key={clip.id} aria-labelledby={`titulo-video-rally-${clip.id}`}
              className={`min-w-0 overflow-hidden rounded-[1.3rem] border border-linea bg-tarjeta ${i !== activo ? "hidden" : "block"}`}>
              <div className="relative aspect-video min-w-0 overflow-hidden bg-black">
                <video ref={elemento => { videos.current[i] = elemento; }} src={clip.src} poster={clip.poster}
                  playsInline controls preload="none" onPlay={() => reproducir(i)}
                  onError={() => setFallos(prev => prev.map((v,j) => i === j ? true : v))}
                  aria-label={clip.titulo} aria-describedby={`descripcion-rally-${clip.id}`}
                  className="block h-full w-full object-contain" />
                {fallos[i] && <div className="absolute inset-0 grid content-center justify-items-center gap-3 bg-papel p-4 text-center">
                  <p role="status" className="text-sm font-semibold text-tinta">No pudimos cargar este vídeo.</p>
                  <button type="button" onClick={() => reintentar(i)} className={clasesBoton("papel", "md")}>Reintentar</button>
                </div>}
              </div>
              <div className="px-4 py-3 sm:px-5 sm:py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 id={`titulo-video-rally-${clip.id}`} className="font-display text-[1.08rem] font-semibold leading-tight sm:text-[1.2rem]">{clip.titulo}</h3>
                  <span aria-label={`Duración aproximada: ${clip.duracion}`} className="text-xs text-tinta-tenue">{clip.duracion}</span>
                </div>
                <p id={`descripcion-rally-${clip.id}`} className="mt-1 text-[0.92rem] leading-relaxed text-tinta-suave">{clip.texto}<span className="sr-only"> {clip.descripcion}</span></p>
              </div>
            </article>
          ))}

          <div className="mt-1"><PowerCubePrueba /></div>
          <p className="mt-2 text-xs leading-relaxed text-tinta-tenue">Requiere WebGL 2 para jugar.</p>
        </div>
      </div>
    </section>
  );
}
