"use client";

import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { EnlaceRally } from "../EnlaceRally";
import { Icono } from "../Icono";
import { crearReproductor, DURACION_EDITADA, tiempoEditado, CORTES_PORTADA, TRAMOS, type FormatoPortada, type EstadoSonido } from "./ReproduccionPortada";

const ESCENAS = [
  { inicio: 0, fijo: 1.3, titulo: "Bienvenida", tono: "claro" },
  { inicio: 4, fijo: TRAMOS[2], titulo: "Aprende haciendo", tono: "claro" },
  { inicio: CORTES_PORTADA[0].hasta, fijo: TRAMOS[3], titulo: "Rattle Box Rally", tono: "dorado" },
  { inicio: CORTES_PORTADA[1].hasta, fijo: 17.7, titulo: "Cuatro habilidades", tono: "oscuro" },
  { inicio: 19.05, fijo: 21.9, titulo: "Tu camino", tono: "claro" },
  { inicio: 23.1, fijo: 24.9, titulo: "Tu progreso", tono: "claro" },
  { inicio: 26.55, fijo: 28.4, titulo: "Tu águila", tono: "dorado" },
  { inicio: 30, fijo: 31.5, titulo: "Empieza a aprender", tono: "dorado" },
] as const;

const FONDOS = {
  claro: "radial-gradient(ellipse at 90% 6%, #d8ddff 0%, transparent 65%), radial-gradient(ellipse at 3% 97%, #fff0b1 0%, transparent 60%), #f6f6f8",
  oscuro: "radial-gradient(ellipse at 90% 6%, #343776 0%, transparent 65%), radial-gradient(ellipse at 3% 97%, #242d6a 0%, transparent 60%), #15162c",
  dorado: "radial-gradient(ellipse at 90% 6%, #ffda71 0%, transparent 65%), radial-gradient(ellipse at 3% 97%, #ffe4a5 0%, transparent 60%), #fff8e7",
};

const FINAL = DURACION_EDITADA;
const PARADA_RALLY = 3;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const reducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.documentElement.dataset.movimiento === "reducido";

export function VueloPortada({ children }: { children: ReactNode }) {
  const area = useRef<HTMLElement>(null);
  const escena = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const videoRegreso = useRef<HTMLVideoElement>(null);
  const avanzarRef = useRef<() => void>(() => {});
  const barra = useRef<HTMLDivElement>(null);
  const sonidoActivo = useRef(false);
  const sonidoDeseado = useRef(false);
  const controlSonido = useRef<ReturnType<typeof crearReproductor> | undefined>(undefined);
  const visible = useRef(true);
  const capituloActual = useRef(0);
  const refrescar = useRef<() => void>(() => {});
  const [capitulo, setCapitulo] = useState(0);
  const [cargado, setCargado] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [sonido, setSonido] = useState(false);
  const [regresando, setRegresando] = useState(false);
  const [terminada, setTerminada] = useState(false);
  const [rally, setRally] = useState(false);

  useEffect(() => {
    const zona = area.current;
    const plano = escena.current;
    const ida = video.current;
    const vuelta = videoRegreso.current;
    if (!zona || !plano || !ida || !vuelta) return;
    let raf = 0;
    let alto = 1;
    let quieto = reducido();
    let paso = 0;
    let ocupado = false;
    let cola = 0;
    let fuera = false;
    let error = false;
    let iniciado = false;
    let ultimaRueda = -Infinity;
    let sentidoRueda = 0;
    let ruedaConsumida = false;
    let recorridoRueda = 0;
    let tacto: { x: number; y: number; capturado: boolean; recorrido: number } | null = null;
    let formatoActual: FormatoPortada | undefined;
    let visor: ReturnType<typeof crearReproductor> | undefined;
    const formato = window.matchMedia("(max-aspect-ratio: 6/7)");
    const preferencia = window.matchMedia("(prefers-reduced-motion: reduce)");
    const ultimo = TRAMOS.length - 1;

    function estadoSonido(estado: EstadoSonido) {
      sonidoActivo.current = estado === "activo";
      setSonido(sonidoActivo.current);
    }

    function mostrarTiempo(tiempo: number) {
      barra.current?.style.setProperty("transform", `scaleX(${clamp(tiempoEditado(tiempo) / FINAL)})`);
      let indice = 0;
      for (let i = 1; i < ESCENAS.length; i++) if (tiempo >= ESCENAS[i].inicio) indice = i;
      if (indice !== capituloActual.current) {
        capituloActual.current = indice;
        setCapitulo(indice);
      }
    }

    function enPortada() {
      const rect = zona!.getBoundingClientRect();
      return !document.hidden && rect.top >= -3 && rect.top <= 3 && rect.bottom >= alto - 4;
    }

    function puedeCapturar(dir: number) {
      if (error || !enPortada()) return false;
      // Never prevent the normal page scroll after the last complete clip.
      return ocupado || (dir > 0 ? paso < ultimo : paso > 0);
    }

    function reproducir(indice: number, inmediata = false) {
      paso = Math.min(ultimo, Math.max(0, indice));
      ocupado = true;
      setTerminada(false);
      setRally(false);
      zona!.dataset.tramo = String(paso + 1);
      zona!.dataset.reproduciendo = "true";
      if (inmediata) visor?.situar(TRAMOS[paso]);
      else visor?.reproducirHasta(TRAMOS[paso]);
      // Scroll, swipe and the next-scene button are deliberate playback requests.
      // The device preference only prevents unsolicited motion on initial entry.
    }

    function finalizarTramo() {
      ocupado = false;
      zona!.dataset.reproduciendo = "false";
      setTerminada(paso === ultimo);
      setRally(!error && paso === PARADA_RALLY);
      if (error || !enPortada()) { cola = 0; return; }
      const proximo = paso + cola;
      cola = 0;
      if (proximo >= 0 && proximo <= ultimo && proximo !== paso) reproducir(proximo);
    }

    function movimiento(dir: number, cantidad = 1) {
      if (!puedeCapturar(dir)) return false;
      let destino = Math.min(ultimo, Math.max(0, paso + dir * cantidad));
      if (paso < PARADA_RALLY && destino > PARADA_RALLY || paso > PARADA_RALLY && destino < PARADA_RALLY) {
        destino = PARADA_RALLY;
      }
      // One queued deliberate gesture at most. Touch may request several stops
      // as a single uninterrupted native playback range.
      if (ocupado) {
        if (destino !== paso) cola = destino - paso;
      } else if (destino !== paso) reproducir(destino);
      return true;
    }

    function gestoSonido(evento: Event) {
      if (!evento.isTrusted || !visible.current || !sonidoDeseado.current) return;
      if (evento.target instanceof Element && evento.target.closest("button, a, input, select, textarea")) return;
      if (evento instanceof KeyboardEvent && (evento.ctrlKey || evento.metaKey || evento.altKey || evento.repeat)) return;
      if (evento.type === "wheel" && !navigator.userActivation?.isActive) return;
      if (!sonidoActivo.current && visor?.necesitaSonido()) visor.habilitarSonido();
    }

    function rueda(evento: WheelEvent) {
      if (evento.ctrlKey || Math.abs(evento.deltaX) > Math.abs(evento.deltaY) || !evento.deltaY) return;
      const ahora = performance.now();
      const dir = Math.sign(evento.deltaY);
      const delta = Math.abs(evento.deltaY) * (evento.deltaMode === 1 ? 16 : evento.deltaMode === 2 ? alto : 1);
      const nueva = ahora - ultimaRueda > 210 || (dir !== sentidoRueda && delta >= 24);
      if (nueva) { ruedaConsumida = false; recorridoRueda = 0; }
      ultimaRueda = ahora;
      sentidoRueda = dir;
      if (!enPortada() || error) return;
      if (ruedaConsumida) {
        // Momentum must not jump to a new chapter or move the document.
        evento.preventDefault();
        return;
      }
      if (!puedeCapturar(dir)) return;
      evento.preventDefault();
      recorridoRueda += delta;
      if (recorridoRueda >= 18) {
        ruedaConsumida = true;
        movimiento(dir);
      }
    }

    function tocar(evento: TouchEvent) {
      if (evento.touches.length !== 1 || !enPortada() || error) { tacto = null; return; }
      const t = evento.touches[0];
      tacto = { x: t.clientX, y: t.clientY, capturado: false, recorrido: 0 };
    }
    function deslizar(evento: TouchEvent) {
      if (!tacto || evento.touches.length !== 1) { tacto = null; return; }
      const t = evento.touches[0];
      const dy = tacto.y - t.clientY;
      const dx = Math.abs(tacto.x - t.clientX);
      if (tacto.capturado) {
        if (evento.cancelable) evento.preventDefault();
        tacto.recorrido = dy;
        return;
      }
      if (Math.abs(dy) < 3 || Math.abs(dy) < dx) return;
      const dir = Math.sign(dy);
      if (!puedeCapturar(dir) || !evento.cancelable) { tacto = null; return; }
      evento.preventDefault();
      tacto.capturado = true;
      tacto.recorrido = dy;
    }
    function finTacto(evento: TouchEvent) {
      const gesto = tacto;
      tacto = null;
      if (evento.type !== "touchend" || !gesto?.capturado) return;
      const final = evento.changedTouches[0];
      const dy = final ? gesto.y - final.clientY : gesto.recorrido;
      const distancia = Math.abs(dy);
      if (distancia < 12) return;
      // Compare the completed swipe to viewport height. A finger gesture
      // advances substantially farther than a single mouse-wheel burst.
      // Intermediate chapter stops are traversed using native video playback,
      // not skipped or sought to individually.
      const cantidad = distancia >= Math.max(185, alto * .25) ? 4 :
        distancia >= Math.max(75, alto * .10) ? 3 : 2;
      if (evento.isTrusted && sonidoDeseado.current && visor?.necesitaSonido()) visor.habilitarSonido();
      movimiento(Math.sign(dy), cantidad);
    }
    function tecla(evento: KeyboardEvent) {
      if (evento.ctrlKey || evento.metaKey || evento.altKey || evento.defaultPrevented) return;
      if (evento.target instanceof Element && evento.target.closest("button,a,input,select,textarea,[contenteditable]")) return;
      const dir = ["ArrowDown", "PageDown"].includes(evento.key) || evento.key === " " && !evento.shiftKey ? 1 :
        ["ArrowUp", "PageUp"].includes(evento.key) || evento.key === " " && evento.shiftKey ? -1 : 0;
      if (!dir || !puedeCapturar(dir)) return;
      evento.preventDefault();
      if (!evento.repeat) movimiento(dir);
    }

    function actualizar() {
      raf = 0;
      if (!visor) return;
      const presente = enPortada();
      visible.current = presente;
      visor.visibilidad(presente);
      if (document.hidden) return;
      if (!presente && zona!.getBoundingClientRect().top < -3) {
        // Native scrollbar, Skip intro or a normal scroll after the last clip.
        if (!fuera) { fuera = true; cola = 0; ocupado = false; paso = ultimo; setRally(false); setTerminada(true); }
      } else if (presente && fuera) {
        fuera = false;
        reproducir(ultimo, true);
      }
    }
    function solicitar() {
      if (!raf) raf = window.requestAnimationFrame(actualizar);
    }
    refrescar.current = solicitar;
    avanzarRef.current = () => {
      if (!sonidoActivo.current && sonidoDeseado.current && visor?.necesitaSonido()) visor.habilitarSonido();
      if (!movimiento(1) && (error || paso === ultimo && !ocupado)) {
        document.getElementById("rally")?.scrollIntoView({ behavior: "auto" });
      }
    };

    function configurar() {
      quieto = reducido();
      zona!.dataset.movimientoReducido = String(quieto);
      alto = Math.max(1, window.innerHeight || document.documentElement.clientHeight);
      zona!.style.height = `${alto}px`;
      plano!.style.height = `${alto}px`;
      const nuevo: FormatoPortada = formato.matches ? "mobile" : "desktop";
      if (nuevo !== formatoActual) {
        formatoActual = nuevo;
        visor?.cerrar();
        setCargado(false);
        setFallo(false);
        setRegresando(false);
        error = false;
        visor = crearReproductor(ida!, vuelta!, nuevo, mostrarTiempo, () => setCargado(true),
          () => { error = true; setFallo(true); setRally(false); ocupado = false; cola = 0; zona!.dataset.reproduciendo = "false"; },
          estadoSonido, setRegresando, finalizarTramo, sonidoDeseado.current);
        controlSonido.current = visor;
        const presente = enPortada();
        fuera = !presente;
        if (!presente) paso = ultimo;
        visor.visibilidad(presente);
        reproducir(paso, iniciado || !presente || quieto);
        iniciado = true;
      }
      actualizar();
    }

    window.addEventListener("scroll", solicitar, { passive: true });
    window.addEventListener("resize", configurar, { passive: true });
    document.addEventListener("visibilitychange", solicitar);
    formato.addEventListener?.("change", configurar);
    preferencia.addEventListener?.("change", configurar);
    const cambios = new MutationObserver(configurar);
    cambios.observe(document.documentElement, { attributes: true, attributeFilter: ["data-movimiento"] });
    const gestos = ["click", "pointerup", "keydown", "wheel"] as const;
    for (const tipo of gestos) document.addEventListener(tipo, gestoSonido, { capture: true, passive: true });
    window.addEventListener("wheel", rueda, { passive: false });
    window.addEventListener("touchstart", tocar, { passive: true });
    window.addEventListener("touchmove", deslizar, { passive: false });
    window.addEventListener("touchend", finTacto, { passive: true });
    window.addEventListener("touchcancel", finTacto, { passive: true });
    window.addEventListener("keydown", tecla);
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
      for (const tipo of gestos) document.removeEventListener(tipo, gestoSonido, true);
      window.removeEventListener("wheel", rueda);
      window.removeEventListener("touchstart", tocar);
      window.removeEventListener("touchmove", deslizar);
      window.removeEventListener("touchend", finTacto);
      window.removeEventListener("touchcancel", finTacto);
      window.removeEventListener("keydown", tecla);
      controlSonido.current = undefined;
    };
  }, []);

  function alternarSonido() {
    if (sonidoActivo.current) {
      sonidoDeseado.current = false;
      controlSonido.current?.silenciar();
    } else {
      sonidoDeseado.current = true;
      controlSonido.current?.habilitarSonido();
    }
  }

  function irAlContenido(evento: MouseEvent<HTMLAnchorElement>) {
    const destino = document.getElementById(evento.currentTarget.hash.slice(1));
    if (!destino) return;
    evento.preventDefault();
    video.current?.pause();
    videoRegreso.current?.pause();
    controlSonido.current?.visibilidad(false);
    destino.focus({ preventScroll: true });
    window.scrollTo({ top: destino.getBoundingClientRect().top + window.scrollY, behavior: "auto" });
    refrescar.current();
  }

  const escenaActual = ESCENAS[capitulo];
  const oscuro = escenaActual.tono === "oscuro";

  return (
    <section ref={area} id="presentacion" aria-labelledby="titulo-presentacion"
      className="relative isolate" style={{ height: "100vh" }}>
      <style>{`
        /* Portrait and narrow screens use three independent layout regions.
           The header and controls never sit on top of the film. */
        @media (max-aspect-ratio: 6/7), (max-width: 639px) {
          #presentacion [data-cabecera-portada] {
            position: relative;
            flex: 0 0 auto;
          }
          #presentacion [data-lienzo-portada] {
            position: relative;
            inset: auto;
            flex: 1 1 0%;
            min-height: 0;
            overflow: hidden;
            mask-image: none !important;
            -webkit-mask-image: none !important;
          }
          #presentacion [data-controles-portada] {
            position: relative;
            inset: auto;
            flex: 0 0 auto;
            padding-bottom: max(6px, env(safe-area-inset-bottom));
          }
          #presentacion [data-progreso-portada] {
            margin-bottom: 6px;
          }
        }
      `}</style>
      <div ref={escena} className="relative z-10 flex w-full flex-col overflow-hidden"
        style={{ height: "100vh", background: FONDOS[escenaActual.tono] }}>
        <h1 id="titulo-presentacion" className="sr-only">EduClaret: aprende inglés con situaciones de tu día a día.</h1>
        <p className="sr-only">Presentación interactiva. Desliza una vez hacia abajo para reproducir el siguiente tramo de la presentación, o hacia arriba para retroceder. Cada gesto reproduce una animación continua; en pantalla táctil, un deslizamiento largo reproduce varias partes seguidas. Si prefieres evitar el movimiento, puedes saltar al contenido en cualquier momento.</p>
        <div data-cabecera-portada className="pointer-events-none absolute inset-x-0 top-0 z-20 text-tinta">{children}</div>

        <div data-lienzo-portada className="pointer-events-none absolute inset-x-0 bottom-[4.2rem] top-[4.3rem] grid place-items-center sm:bottom-[3.6rem] sm:top-[4.5rem]"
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
            className={"absolute inset-0 h-full w-full object-contain " + (cargado && !regresando ? "opacity-100" : "opacity-0")} />
          <video ref={videoRegreso} aria-hidden="true" muted playsInline preload="auto" disablePictureInPicture
            tabIndex={-1} width={1920} height={1080}
            className={"absolute inset-0 h-full w-full object-contain " + (cargado && regresando ? "opacity-100" : "opacity-0")} />
        </div>

        <div data-controles-portada hidden={fallo} className="absolute inset-x-0 bottom-0 z-20 mx-auto w-full max-w-7xl px-4 max-[340px]:px-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-10">
          {rally && (
            <section aria-labelledby="titulo-rally-intro" className="mb-3 flex justify-center">
              <h2 id="titulo-rally-intro" lang="en" className="sr-only">Rattle Box Rally</h2>
              <p className="sr-only">¡Acelera y gana turbo! ¡Pum! Rompe un Power Cube y responde en inglés. ¿Acertaste a tiempo? ¡Turbo a la pista!</p>
              <EnlaceRally className="inline-flex min-h-11 items-center gap-2 rounded-full bg-tinta px-5 font-display text-sm font-bold text-white shadow-suave hover:bg-cobalto-hondo">
                <Icono nombre="play" tamano={17} />
                Jugar Rattle Box Rally
              </EnlaceRally>
            </section>
          )}
          <div data-progreso-portada className={"mb-3 h-0.5 w-full overflow-hidden rounded-full " + (oscuro ? "bg-white/25" : "bg-tinta/15")} aria-hidden="true">
            <div ref={barra} className={"h-full origin-left " + (oscuro ? "bg-white" : "bg-tinta")} style={{ transform: "scaleX(0)" }} />
          </div>
          <div className={"flex items-center justify-between gap-2 max-[340px]:gap-1 " + (oscuro ? "text-white" : "text-tinta")}>
            <button type="button" onClick={() => void alternarSonido()} aria-pressed={sonido}
              className={"flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 text-sm font-semibold backdrop-blur-md sm:px-4 " + (oscuro ? "border-white/35 bg-white/10 hover:bg-white/20" : "border-tinta/15 bg-white/55 hover:bg-white/90")}>
              <span className="relative"><Icono nombre="volumen" tamano={19} />{!sonido && <span className="absolute left-0 top-1/2 h-[2px] w-full -rotate-45 rounded bg-current" />}</span>
              <span className="max-[480px]:sr-only">{sonido ? "Silenciar" : "Activar sonido"}</span>
            </button>
            <button type="button" onClick={() => avanzarRef.current()} aria-label={terminada ? "Ir al contenido" : "Reproducir el siguiente tramo"} className="min-h-11 min-w-11 flex-1 rounded-xl px-1 text-center focus-visible:outline-2">
              <div className="flex flex-col items-center gap-0.5">
                <span className="max-w-full text-xs font-semibold leading-tight max-[480px]:sr-only sm:text-sm">{terminada ? "Desliza para continuar" : rally ? "Desliza para seguir" : capitulo === 0 ? "Desliza para ver más" : escenaActual.titulo}</span>
                <span aria-hidden className="rotate-90"><Icono nombre="flecha-der" tamano={16} /></span>
              </div>
            </button>
            <nav aria-label="Saltar presentación" className="flex shrink-0 items-center gap-1.5 max-[340px]:gap-1">
              <a href="#rally" onClick={irAlContenido} aria-label="Saltar intro y ver Rally"
                className={"inline-flex min-h-11 items-center justify-center rounded-full border px-3 text-sm font-semibold sm:px-4 " + (oscuro ? "border-white/35 bg-white/10 hover:bg-white/20" : "border-tinta/15 bg-white/80 hover:bg-white")}>
                Ver Rally
              </a>
              <a href="#inicio-aprender" onClick={irAlContenido} aria-label="Saltar intro y probar una lección"
                className={"inline-flex min-h-11 items-center justify-center rounded-full px-3 text-sm font-semibold sm:px-4 " + (oscuro ? "bg-white text-tinta hover:bg-white/90" : "bg-tinta text-white hover:bg-cobalto-hondo")}>
                <span className="sm:hidden">Lección</span>
                <span className="hidden sm:inline">Probar lección</span>
              </a>
            </nav>
          </div>
        </div>
        {fallo && <div className="absolute inset-0 flex flex-col items-center justify-center overflow-y-auto bg-papel px-5 pt-12 text-center text-tinta">
          <p className="max-w-[20ch] font-display text-2xl font-semibold leading-tight sm:text-4xl">Practica inglés con situaciones cotidianas</p>
          <p role="status" className="mt-3 max-w-sm text-sm text-tinta-suave">La presentación no cargó. Puedes probar una actividad sin registrarte.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <a href="#inicio-aprender" onClick={irAlContenido} className="inline-flex min-h-11 items-center rounded-xl bg-tinta px-4 font-semibold text-white">Probar actividad</a>
            <a href="#rally" onClick={irAlContenido} className="inline-flex min-h-11 items-center rounded-xl border border-tinta/15 bg-white px-4 font-semibold">Ver Rally</a>
          </div>
        </div>}

      </div>
    </section>
  );
}

