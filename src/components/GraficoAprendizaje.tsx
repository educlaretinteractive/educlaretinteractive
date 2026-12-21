import type { ReactNode } from "react";

export type TipoGrafico = "saludo" | "escucha" | "lectura" | "escritura" | "gramatica" | "cafe" | "viaje" | "logro";

/** Una ilustración semántica, no otro icono de navegación. No contiene controles. */
export function GraficoAprendizaje({tipo, className=""}:{tipo:TipoGrafico;className?:string}) {
  let arte: ReactNode;
  switch(tipo) {
    case "saludo":
      arte=<><span className="edu-g-bubble">Hi!</span><span className="edu-g-bubble edu-g-bubble-reply">Hello!</span><span className="edu-g-wave" /></>;
      break;
    case "escucha":
      arte=<><span className="edu-g-headphones"/><span className="edu-g-bars">{[18,30,44,25,50,30,18].map((alto,i)=><i key={i} style={{height:alto+"%"}}/>)}</span></>;
      break;
    case "lectura":
      arte=<span className="edu-g-book"><span><b>Once</b><i/><i/><i/></span><span><b>upon a time</b><i/><i/><i/></span></span>;
      break;
    case "escritura":
      arte=<><span className="edu-g-letter"><b>Dear friend,</b><i/><i/><i/></span><span className="edu-g-pencil"/></>;
      break;
    case "gramatica":
      arte=<><span className="edu-g-word edu-g-word-one">I am</span><span className="edu-g-word edu-g-word-two">She is</span><span className="edu-g-word edu-g-word-three">They are</span></>;
      break;
    case "cafe":
      arte=<><span className="edu-g-menu"><b>MENU</b><i/><i/><b>Tea</b></span><span className="edu-g-cup"><i/></span></>;
      break;
    case "viaje":
      arte=<><span className="edu-g-map"><i/><i/><i/></span><span className="edu-g-pin"/><span className="edu-g-sign">Go!</span></>;
      break;
    case "logro":
      arte=<><span className="edu-g-certificate"><b>Well done!</b><i/><span>★</span></span></>;
      break;
  }
  return <span className={`edu-graphic edu-graphic-${tipo} ${className}`} aria-hidden="true"><span className="edu-g-inner">{arte}</span></span>;
}
