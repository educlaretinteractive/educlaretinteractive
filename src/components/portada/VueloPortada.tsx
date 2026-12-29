"use client";

import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { Icono } from "../Icono";
import { CinePortada, DURACION_CINE, ESCENAS_CINE, PARADA_RALLY, escenaEn } from "./CinePortada";
import "./cine.css";

const ULTIMO = ESCENAS_CINE.length - 1;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const movimientoReducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.documentElement.dataset.movimiento === "reducido";

/** One continuous reversible motion timeline, not a set of spliced MP4s. */
export function VueloPortada({ children }: { children: ReactNode }) {
  const area = useRef<HTMLElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const avanzar = useRef<() => void>(() => {});
  const retroceder = useRef<() => void>(() => {});
  const salir = useRef<() => void>(() => {});
  const sonidoDeseado = useRef(false);
  const enMarcha = useRef(false);
  const [tiempo, setTiempo] = useState(.6);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [direccion, setDireccion] = useState(1);
  const [reducido, setReducido] = useState(false);
  const [sonido, setSonido] = useState(false);
  const [paso, setPaso] = useState(0);
  const terminado = paso === ULTIMO && !reproduciendo;
  const capitulo = ESCENAS_CINE[Math.max(0, escenaEn(tiempo))];

  function pausarAudio() { audio.current?.pause(); }
  function activarAudio() {
    const a = audio.current;
    if (!a || !sonidoDeseado.current) return;
    a.volume = .35;
    void a.play().catch(() => { sonidoDeseado.current = false; setSonido(false); });
  }
  function alternarSonido() {
    sonidoDeseado.current = !sonidoDeseado.current;
    setSonido(sonidoDeseado.current);
    if (sonidoDeseado.current) {
      // Invoke play inside the real user gesture, then pause at chapter stops.
      const a = audio.current;
      if (a) {
        a.volume = .35;
        void a.play().then(() => { if (!enMarcha.current || !sonidoDeseado.current) a.pause(); })
          .catch(() => { sonidoDeseado.current = false; setSonido(false); });
      }
    } else pausarAudio();
  }

  useEffect(() => {
    const zona = area.current;
    if (!zona) return;
    let raf = 0, anterior = 0, pos = .6, objetivo = 0, indice = 0, cola = 0;
    let corriendo = false, fuera = false, quieto = movimientoReducido(), activo = true;
    let ultimaRueda = -Infinity, signoRueda = 0, ruedaConsumida = false, deltaTotal = 0;
    let tacto: {x:number;y:number;capturado:boolean;recorrido:number} | null = null;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const enPortada = () => {
      const rect = zona.getBoundingClientRect();
      return !document.hidden && rect.top >= -3 && rect.top <= 3 && rect.bottom >= Math.min(window.innerHeight, zona.clientHeight) - 4;
    };
    function pintar(t:number) {
      pos = Math.min(DURACION_CINE, Math.max(0, t));
      setTiempo(pos);
    }
    function parar() {
      cancelAnimationFrame(raf);
      raf = 0; anterior = 0; corriendo = false; enMarcha.current = false;
      zona!.dataset.reproduciendo = "false";
      if (activo) setReproduciendo(false);
      pausarAudio();
    }
    function finalizar() {
      parar();
      pintar(objetivo);
      const siguiente = indice + cola;
      cola = 0;
      if (siguiente !== indice && enPortada()) ir(siguiente);
    }
    function tick(ahora:number) {
      if (!activo || !corriendo) return;
      if (!enPortada()) { parar(); return; }
      if (!anterior) anterior = ahora;
      const dt = Math.min(.08, (ahora-anterior)/1000);
      anterior = ahora;
      const restante = objetivo-pos;
      const avance = dt * 1.12;
      if (Math.abs(restante) <= avance) { finalizar(); return; }
      pintar(pos + Math.sign(restante)*avance);
      raf = requestAnimationFrame(tick);
    }
    function ir(n:number, inmediata = false) {
      indice = Math.min(ULTIMO,Math.max(0,n));
      objetivo = ESCENAS_CINE[indice].parada;
      zona!.dataset.tramo = String(indice+1);
      setPaso(indice);
      if (quieto || inmediata || Math.abs(objetivo-pos)<.025) { parar(); pintar(objetivo); return; }
      parar();
      corriendo = true; enMarcha.current = true;
      setDireccion(Math.sign(objetivo-pos));
      setReproduciendo(true); zona!.dataset.reproduciendo = "true";
      activarAudio();
      raf = requestAnimationFrame(tick);
    }
    function puede(dir:number) {
      return enPortada() && (corriendo || (dir > 0 ? indice < ULTIMO : indice > 0));
    }
    function mover(dir:number,cantidad=1) {
      if (!puede(dir)) return false;
      let destino = Math.max(0,Math.min(ULTIMO,indice+dir*cantidad));
      // A long swipe still introduces the Rally, never jumps over its chapter.
      if (indice < PARADA_RALLY && destino > PARADA_RALLY || indice > PARADA_RALLY && destino < PARADA_RALLY) destino = PARADA_RALLY;
      if (corriendo) { if (destino !== indice) cola = destino-indice; }
      else if (destino !== indice) ir(destino);
      return true;
    }
    function rueda(e:WheelEvent) {
      if(e.ctrlKey || Math.abs(e.deltaX)>Math.abs(e.deltaY) || !e.deltaY) return;
      const ahora=performance.now(), dir=Math.sign(e.deltaY);
      const delta=Math.abs(e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?window.innerHeight:1);
      if(ahora-ultimaRueda>210 || (dir!==signoRueda && delta>=24)){ruedaConsumida=false;deltaTotal=0;}
      ultimaRueda=ahora;signoRueda=dir;
      if(!enPortada()) return;
      if(ruedaConsumida){e.preventDefault();return;}
      if(!puede(dir)) return;
      e.preventDefault();deltaTotal+=delta;
      if(deltaTotal>=18){ruedaConsumida=true;mover(dir);}
    }
    function tocar(e:TouchEvent) {
      if(e.touches.length!==1 || !enPortada()){tacto=null;return;}
      const t=e.touches[0];tacto={x:t.clientX,y:t.clientY,capturado:false,recorrido:0};
    }
    function deslizar(e:TouchEvent) {
      if(!tacto || e.touches.length!==1){tacto=null;return;}
      const t=e.touches[0],dy=tacto.y-t.clientY,dx=Math.abs(tacto.x-t.clientX);
      if(tacto.capturado){if(e.cancelable)e.preventDefault();tacto.recorrido=dy;return;}
      if(Math.abs(dy)<4 || Math.abs(dy)<dx)return;
      if(!puede(Math.sign(dy))||!e.cancelable){tacto=null;return;}
      e.preventDefault();tacto.capturado=true;tacto.recorrido=dy;
    }
    function finTacto(e:TouchEvent) {
      const g=tacto;tacto=null;if(e.type!=="touchend"||!g?.capturado)return;
      const t=e.changedTouches[0],dy=t?g.y-t.clientY:g.recorrido;
      if(Math.abs(dy)<12)return;
      // Each deliberate swipe moves through one complete chapter, regardless of
      // screen size. The entire sequence remains readable and in order.
      mover(Math.sign(dy));
    }
    function tecla(e:KeyboardEvent) {
      if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return;
      if(e.target instanceof Element && e.target.closest("button,a,input,select,textarea,[contenteditable]"))return;
      const dir=["ArrowDown","PageDown"].includes(e.key)||e.key===" "&&!e.shiftKey?1:
        ["ArrowUp","PageUp"].includes(e.key)||e.key===" "&&e.shiftKey?-1:0;
      if(dir&&puede(dir)){e.preventDefault();if(!e.repeat)mover(dir);}
    }
    function visibilidad() {
      if(document.hidden){parar();return;}
      const presente=enPortada();
      if(!presente && zona!.getBoundingClientRect().top < -3) {
        if(!fuera){fuera=true;cola=0;ir(ULTIMO,true);}
      } else if(presente && fuera){fuera=false;ir(ULTIMO,true);}
      else if(presente && !corriendo && Math.abs(pos-objetivo)>.03) ir(indice,true);
    }
    function preferencias() {
      quieto=movimientoReducido();setReducido(quieto);zona!.dataset.movimientoReducido=String(quieto);
      if(quieto&&corriendo){cola=0;ir(indice,true);}
    }
    avanzar.current=()=>{if(!mover(1)&&indice===ULTIMO&&!corriendo) document.getElementById("rally")?.scrollIntoView({behavior:"auto"});};
    retroceder.current=()=>{mover(-1);};
    salir.current=()=>{cola=0;ir(ULTIMO,true);};
    preferencias();
    if(enPortada())ir(0,quieto);else{fuera=true;ir(ULTIMO,true);}
    window.addEventListener("wheel",rueda,{passive:false});
    window.addEventListener("touchstart",tocar,{passive:true});
    window.addEventListener("touchmove",deslizar,{passive:false});
    window.addEventListener("touchend",finTacto,{passive:true});
    window.addEventListener("touchcancel",finTacto,{passive:true});
    window.addEventListener("keydown",tecla);
    window.addEventListener("scroll",visibilidad,{passive:true});
    document.addEventListener("visibilitychange",visibilidad);
    media.addEventListener("change",preferencias);
    const observer=new MutationObserver(preferencias);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-movimiento"]});
    return ()=>{
      activo=false;parar();observer.disconnect();media.removeEventListener("change",preferencias);
      window.removeEventListener("wheel",rueda);window.removeEventListener("touchstart",tocar);
      window.removeEventListener("touchmove",deslizar);window.removeEventListener("touchend",finTacto);
      window.removeEventListener("touchcancel",finTacto);window.removeEventListener("keydown",tecla);
      window.removeEventListener("scroll",visibilidad);document.removeEventListener("visibilitychange",visibilidad);
    };
  },[]);

  function irAlContenido(e:MouseEvent<HTMLAnchorElement>) {
    const destino=document.getElementById(e.currentTarget.hash.slice(1));if(!destino)return;
    e.preventDefault();salir.current();destino.focus({preventScroll:true});
    window.scrollTo({top:destino.getBoundingClientRect().top+window.scrollY,behavior:"auto"});
  }

  return <section ref={area} id="presentacion" aria-labelledby="titulo-presentacion" className="cine-shell relative" style={{height:"100dvh",minHeight:320}}>
    <h1 id="titulo-presentacion" className="sr-only">EduClaret: aprende inglés con situaciones de tu día a día.</h1>
    <p className="sr-only">Presentación animada. Usa las flechas, desliza o desplázate para pasar al capítulo siguiente o anterior. También puedes saltar al contenido.</p>
    <p className="sr-only" role="status" aria-live="polite">{!reproduciendo ? `${capitulo.titulo} ${capitulo.texto}` : ""}</p>
    <div data-cabecera-portada className="pointer-events-none relative z-20 shrink-0">{children}</div>
    <div data-lienzo-portada className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <CinePortada tiempo={tiempo} reproduciendo={reproduciendo} direccion={direccion} reducido={reducido}/>
    </div>
    <audio ref={audio} src="/portada/educlaret-ambiente.mp3" preload="none" loop onError={()=>{sonidoDeseado.current=false;setSonido(false);}}/>
    <div data-controles-portada className="relative z-20 mx-auto w-full max-w-7xl shrink-0 px-3 pb-[max(6px,env(safe-area-inset-bottom))] sm:px-10 sm:pb-4">
      <div data-progreso-portada className="mb-2 h-0.5 w-full overflow-hidden rounded-full bg-tinta/15" aria-hidden="true"><div className="h-full origin-left bg-tinta" style={{transform:`scaleX(${clamp(tiempo/DURACION_CINE)})`}}/></div>
      <div className="flex items-center justify-between gap-1.5 text-tinta">
        <button type="button" aria-pressed={sonido} onClick={alternarSonido} aria-label={sonido?"Silenciar":"Activar sonido"} className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full border border-tinta/15 bg-white/65">
          <span className="relative"><Icono nombre="volumen" tamano={19}/>{!sonido&&<span className="absolute left-0 top-1/2 h-[2px] w-full -rotate-45 rounded bg-current"/>}</span>
        </button>
        <div className="flex min-w-0 flex-1 items-center justify-center gap-1">
          {paso>0&&<button type="button" aria-label="Reproducir el tramo anterior" onClick={()=>retroceder.current()} className="grid min-h-11 min-w-8 place-items-center rounded-xl"><span className="-rotate-90"><Icono nombre="flecha-der" tamano={17}/></span></button>}
          <button type="button" onClick={()=>avanzar.current()} aria-label={terminado?"Ir al contenido":"Reproducir el siguiente tramo"} className="flex min-h-11 min-w-8 items-center justify-center gap-2 rounded-xl px-1 font-semibold">
            <span className="hidden text-sm sm:inline">{terminado?"Desliza para continuar":capitulo.id==="bienvenida"?"Desliza para ver más":capitulo.id==="rally"?"Desliza para seguir":"Continuar"}</span><span className="rotate-90"><Icono nombre="flecha-der" tamano={18}/></span>
          </button>
        </div>
        <nav aria-label="Saltar presentación" className="flex shrink-0 items-center gap-1">
          <a href="#rally" onClick={irAlContenido} aria-label="Saltar intro y ver Rally" className="inline-flex min-h-11 items-center rounded-full border border-tinta/15 bg-white/85 px-3 text-sm font-semibold max-[340px]:px-2 sm:px-4">Ver Rally</a>
          <a href="#inicio-aprender" onClick={irAlContenido} aria-label="Saltar intro y probar una lección" className="inline-flex min-h-11 items-center rounded-full bg-tinta px-3 text-sm font-semibold text-white max-[340px]:px-2 sm:px-4"><span className="sm:hidden">Lección</span><span className="hidden sm:inline">Probar lección</span></a>
        </nav>
      </div>
    </div>
  </section>;
}
