"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Aguila } from "../Aguila";
import { Icono, type NombreIcono } from "../Icono";
import { IconoInterfaz } from "../IconoInterfaz";

const CAPITULOS = [
  { id: "bienvenida", titulo: "Inglés para tu día a día.", texto: "Aprende con situaciones reales, a tu ritmo.", duracion: 3.0 },
  { id: "leccion", titulo: "Aprende haciendo.", texto: "Resuelve situaciones reales y entiende cada respuesta.", duracion: 5.1 },
  { id: "rally", titulo: "Rattle Box Rally", texto: "Conduce, responde en inglés y gana turbo.", duracion: 7.6 },
  { id: "habilidades", titulo: "Una lección, cuatro habilidades.", texto: "Lee, escribe, escucha y habla desde el primer día.", duracion: 4.1 },
  { id: "camino", titulo: "De lo básico a lo avanzado.", texto: "Ocho etapas, desde A1 hasta C1, a tu ritmo.", duracion: 4.4 },
  { id: "progreso", titulo: "Tu esfuerzo tiene recompensa.", texto: "Sigue tu progreso, gana XP y supera nuevos retos.", duracion: 4.0 },
  { id: "aguila", titulo: "Tu águila, tu estilo.", texto: "Descubre personajes y personaliza tu compañía.", duracion: 3.8 },
  { id: "final", titulo: "Tu primera lección empieza aquí.", texto: "Un pequeño paso. Mucho por descubrir.", duracion: 3.2 },
] as const;
let inicio = 0;
export const ESCENAS_CINE = CAPITULOS.map((c, i) => {
  const escena = { ...c, inicio, fin: inicio + c.duracion, parada: inicio + c.duracion - (i === CAPITULOS.length - 1 ? 0 : .42) };
  inicio += c.duracion;
  return escena;
});
export const DURACION_CINE = inicio;
export const PARADA_RALLY = 2;
export function escenaEn(tiempo: number) {
  let i = 0; for (let n = 1; n < ESCENAS_CINE.length; n++) if (tiempo >= ESCENAS_CINE[n].inicio) i = n; return i;
}
const clamp = (p: number) => Math.max(0, Math.min(1, p));
const suave = (p: number) => { const x = clamp(p); return x * x * (3 - 2 * x); };
function aparece(t: number, inicio = 0, duracion = .52): CSSProperties {
  const p = suave((t - inicio) / duracion);
  return { opacity: p, transform: `translate3d(0,${(1 - p) * 14}px,0) scale(${.975 + .025 * p})` };
}
function Icon({ nombre, size = 24 }: { nombre: NombreIcono; size?: number }) {
  return <span className="cine-icon"><IconoInterfaz nombre={nombre} tamano={size}/></span>;
}
function Tarjeta({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return <div className={"cine-card " + className}>
    <div className="cine-card-header"><span className="cine-card-mark"/>{label}</div>
    {children}
  </div>;
}
function Mascota({ tiempo, fin = false }: { tiempo: number; fin?: boolean }) {
  const p = suave(tiempo / .7);
  return <div className="cine-mascot">
    <div className="cine-mascot-halo" style={{ transform: `scale(${.8 + .2 * p})`, opacity: p }}/>
    <div className="cine-mascot-orbit" style={{ transform: `rotate(${-12 + 12 * p}deg)`, opacity: p }}/>
    <div className="cine-hero-bird" style={{ ...aparece(tiempo, .14, .8), transform: `translateY(${(1-p)*24 + 4*Math.sin(tiempo * 2)}px) scale(${.88 + .12*p})` }}>
      <Aguila tamano={210} decorativa animo={fin ? "celebra" : "feliz"}/>
    </div>
    <div className="cine-float-word" style={aparece(tiempo, .65)}>Hello! <Icono nombre="saludo" tamano={19}/></div>
    <div className="cine-float-word second" style={aparece(tiempo, 1.05)}>{fin ? "Let's go!" : "Good morning!"}</div>
  </div>;
}
function Leccion({ t }: { t: number }) {
  const marcada = t > 1.8, correcta = t > 2.6;
  return <Tarjeta label="Lección de inglés">
    <div className="cine-lesson-progress"><div>{Array.from({length: 10}, (_, i) => <i key={i} className={i === 0 ? "done" : ""}/>)}</div><span><Icono nombre="corazon" tamano={18}/>5</span></div>
    <p className="cine-label">Elige la respuesta</p>
    <div className="cine-question">Llegas al salón a las 7 a.m.<br/>¿Cómo saludas a tu profesora?</div>
    <div className="cine-options">
      {["Good night, teacher!", "Good morning, teacher!", "See you later, teacher!"].map((v, i) =>
        <div key={v} className={`cine-option ${i === 1 && marcada ? correcta ? "correct" : "selected" : ""}`} style={aparece(t, .45 + i*.13)}>
          <span className="cine-option-num">{i+1}</span><span>{v}</span>{i === 1 && correcta && <Icono nombre="check" tamano={19}/>}
        </div>)}
    </div>
    <div className="cine-feedback" style={aparece(t, 2.65, .5)}>
      <Icono nombre="check" tamano={20}/><div><strong>¡Así se dice!</strong><span>Good night es para despedirse en la noche.</span></div>
    </div>
  </Tarjeta>;
}
function Rally({ t, reproduciendo, direccion }: { t: number; reproduciendo: boolean; direccion: number }) {
  const video = useRef<HTMLVideoElement>(null);
  const clip = Math.min(6.08, Math.max(0, t - .42));
  const ultimo = useRef(-1);
  const [videoTiempo, setVideoTiempo] = useState(0);
  const jugando = reproduciendo && direccion > 0 && t >= .42 && clip < 6.08;
  const estado = videoTiempo < 1.5 ? 0 : videoTiempo < 3.8 ? 1 : 2;
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (jugando) { v.playbackRate = 1.12; void v.play().catch(() => {}); }
    else v.pause();
  }, [jugando]);
  useEffect(() => {
    const v = video.current;
    if (!v || v.readyState < 1 || v.seeking) return;
    const diferencia = Math.abs(v.currentTime - clip);
    if ((jugando && diferencia > .36) || (!jugando && diferencia > .10 && Math.abs(ultimo.current - clip) > .09)) {
      ultimo.current = clip;
      try { v.currentTime = Math.min(v.duration || 6.08, clip); } catch { /* el póster sigue visible */ }
    }
  }, [clip, jugando]);
  return <Tarjeta label="Carrera de práctica" className="cine-rally-card">
    <div className="cine-rally-video">
      <video ref={video} muted playsInline disablePictureInPicture preload="auto" src="/rally/power-cube-hd.mp4" poster="/rally/pradera.webp"
        onLoadedMetadata={() => { if (video.current) video.current.currentTime = clip; }}
        onLoadedData={() => { if (video.current && Math.abs(video.current.currentTime-clip)>.3) video.current.currentTime = clip; }}
        onSeeked={() => { if (video.current) setVideoTiempo(video.current.currentTime); }}
        onTimeUpdate={() => { if (video.current) setVideoTiempo(video.current.currentTime); }}
        aria-hidden="true" />
    </div>
    <div className="cine-rally-steps">
      {(["Conduce", "Responde", "Gana turbo"] as const).map((label, i) =>
        <div key={label} className={i <= estado ? "active" : ""}><IconoInterfaz nombre={i === 0 ? "ruta" : i === 1 ? "libro" : "rayo"} tamano={21}/><span>{label}</span>{i < 2 && <span className="cine-step-line"/>}</div>)}
    </div>
    <div className="cine-rally-caption" style={aparece(t, .55)}>
      {estado === 0 ? "Encuentra un Power Cube." : estado === 1 ? "Resuelve el reto de inglés." : "¡Respuesta correcta! Turbo a la pista."}
    </div>
  </Tarjeta>;
}
const HABILIDADES: { icono: NombreIcono; nombre: string; ejemplo: string; color: string }[] = [
  {icono:"libro",nombre:"Lee",ejemplo:"Good morning!",color:"#e8ebfe"},
  {icono:"pluma",nombre:"Escribe",ejemplo:"I am ready.",color:"#fff5d6"},
  {icono:"volumen",nombre:"Escucha",ejemplo:"Repite a tu ritmo",color:"#dcf6ec"},
  {icono:"microfono",nombre:"Habla",ejemplo:"Nice to meet you.",color:"#eee8ff"},
];
function Habilidades({ t }: { t: number }) {
  return <Tarjeta label="Practica las cuatro habilidades"><div className="cine-grid">
    {HABILIDADES.map((h,i)=><div className="cine-tile" key={h.nombre} style={{...aparece(t,.42+i*.38),background:h.color}}>
      <Icon nombre={h.icono} size={26}/><strong>{h.nombre}</strong><span>{h.ejemplo}</span>
    </div>)}
  </div></Tarjeta>;
}
const ETAPAS = ["A1", "A1", "A2", "A2", "B1", "B1", "B2", "C1"];
const TITULOS_ETAPAS = ["Saludos", "Mi entorno", "Rutinas", "Experiencias", "Conversación", "Opiniones", "Argumentos", "Dominio"];
function Camino({ t }: { t: number }) {
  const completado = Math.min(8, Math.floor(Math.max(0,t-.4)/.34)+1);
  return <Tarjeta label="Camino de aprendizaje" className="cine-path-card">
    <div className="cine-path-grid">
      {ETAPAS.map((nivel,i)=><div key={i} className={"cine-level "+(i<completado?"active":"")} style={aparece(t,.35+i*.17)}>
        <span className="cine-level-number">{i+1}</span><div><strong>{nivel}</strong><small>{TITULOS_ETAPAS[i]}</small></div>{i < completado && <Icono nombre="check" tamano={15}/>}
      </div>)}
    </div>
    <div className="cine-path-bottom"><span>Etapas del curso</span><div><i style={{width:`${completado/8*100}%`}}/></div><strong>{completado}/8</strong></div>
  </Tarjeta>;
}
function Progreso({ t }: { t: number }) {
  const xp = Math.round(50*suave((t-.5)/1.5));
  const dias = Math.round(3*suave((t-.9)/1.5));
  return <Tarjeta label="Mi progreso"><div className="cine-rewards">
    <div className="cine-reward" style={aparece(t,.4)}><span className="cine-reward-icon"><IconoInterfaz nombre="xp" tamano={32}/></span><div><strong>{xp} XP</strong><small>Meta diaria</small></div><div className="cine-mini-progress"><i style={{width:xp*2+"%"}}/></div></div>
    <div className="cine-reward" style={aparece(t,.75)}><span className="cine-reward-icon"><IconoInterfaz nombre="racha" tamano={32}/></span><div><strong>{dias} días</strong><small>Racha</small></div><div className="cine-days">{[0,1,2].map(i=><i key={i} className={i<dias?"active":""}><Icono nombre="check" tamano={12}/></i>)}</div></div>
    <div className="cine-reward" style={aparece(t,1.1)}><span className="cine-reward-icon"><IconoInterfaz nombre="trofeo" tamano={32}/></span><div><strong>Ranking</strong><small>Compite en el colegio</small></div><Icono nombre="flecha-der" tamano={21}/></div>
  </div></Tarjeta>;
}
const SKINS = [
  ["basica-amarilla","Amarilla","#fff5d6"],["basica-morada","Morada","#eee8ff"],["basica-verde","Verde","#dcf6ec"],["basica-azul","Azul","#e8ebfe"],
];
function Personajes({t}:{t:number}) {
  return <Tarjeta label="Personaliza tu águila"><div className="cine-grid cine-skins">
    {SKINS.map(([id,nombre,color],i)=><div key={id} className="cine-tile" style={{...aparece(t,.4+i*.32),background:color}}>
      <Aguila personaje={id} tamano={100} animo="feliz" decorativa/><strong>{nombre}</strong>
    </div>)}
  </div></Tarjeta>;
}

export function CinePortada({ tiempo, reproduciendo, direccion, reducido }: { tiempo: number; reproduciendo: boolean; direccion: number; reducido: boolean }) {
  const index = Math.max(0, escenaEn(tiempo));
  const escena = ESCENAS_CINE[index];
  const t = tiempo - escena.inicio;
  // Every shot uses the same two-part transition. The previous text is
  // completely gone before the next appears; the paper background stays put.
  const entra = reducido ? 1 : suave(t / .46);
  const sale = reducido || index === ESCENAS_CINE.length-1 ? 1 : suave((escena.fin-tiempo)/.38);
  const vis = entra * sale;
  const local = reducido ? escena.duracion-.42 : t;
  const estilo = { opacity: vis, transform: `translate3d(0,${(1-entra)*18-(1-sale)*12}px,0) scale(${.985+.015*vis})` };
  let arte: ReactNode;
  switch (escena.id) {
    case "leccion": arte = <Leccion t={local}/>; break;
    case "rally": arte = null; break;
    case "habilidades": arte = <Habilidades t={local}/>; break;
    case "camino": arte = <Camino t={local}/>; break;
    case "progreso": arte = <Progreso t={local}/>; break;
    case "aguila": arte = <Personajes t={local}/>; break;
    default: arte = <Mascota tiempo={local} fin={escena.id==="final"}/>;
  }
  return <div className="cine-lienzo" data-cine-escena={escena.id} data-cine-tiempo={tiempo.toFixed(3)} aria-hidden="true">
    <div className="cine-plano" style={estilo}>
      <div className="cine-copy">
        <div className="cine-accent" style={{transform:`scaleX(${.3+.7*entra})`}}/>
        <h2>{escena.titulo}</h2><p>{escena.texto}</p>
        {escena.id === "leccion" && <div className="cine-guide" style={aparece(local,2.65)}><Aguila tamano={52} animo="feliz" decorativa/><span>Good morning!</span></div>}
      </div>
      <div className="cine-art">
        {arte}
        {index >= 1 && <div className={escena.id === "rally" ? "cine-rally-slot" : "cine-rally-off"}>
          <Rally t={escena.id === "rally" ? local : 0} reproduciendo={escena.id === "rally" && reproduciendo && !reducido} direccion={direccion}/>
        </div>}
      </div>
    </div>
  </div>;
}
