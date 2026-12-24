"use client";

import { Aguila, type AnimoAguila } from "../Aguila";
import type { PersonajeAvatar } from "@/lib/personajes";
import type { EscenaNueva } from "./Reparto";

interface Props {
  escena: EscenaNueva;
  etapa: number;
  principal: PersonajeAvatar | string;
  amigo: PersonajeAvatar;
  reducir: boolean | null;
  espejo: boolean;
}

export function VidaCotidiana({escena,etapa,principal,amigo,reducir,espejo}: Props) {
  const [accion,a,b] = escena;
  const objeto = (id:string|undefined,x:number,y:number,lado:number) => id &&
    <use href={`/aves-v1-${etapa}.svg#${id}`} x={x} y={y} width={lado} height={lado}/>;
  const ave = (x=10,y=20,w=105,animo:AnimoAguila="feliz",personaje=principal) =>
    <g transform={`translate(${x} ${y}) scale(${w/120})`}><Aguila personaje={personaje} tamano={120} animo={animo} decorativa/></g>;
  const anim = (values:string,dur=3,rotar=false) => reducir ? null :
    <animateTransform attributeName="transform" type={rotar?"rotate":"translate"} values={values} dur={dur+"s"} repeatCount="indefinite"/>;
  const vaiven = (x:number,y:number,t=3) => anim(`0 0;${x} ${y};0 0`,t);
  const giro = (x:number,y:number,r:number,t=3) => anim(`0 ${x} ${y};${r} ${x} ${y};0 ${x} ${y}`,t,true);
  const mesa=<rect x="7" y="115" width="146" height="12" rx="6" fill="#aa7146"/>;
  const destellos=<g fill="#ffb318">{vaiven(0,-6,2)}<path d="M22 29l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM134 16l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/></g>;
  const alumno=ave(2,24,101,"atenta");
  const estela=<g fill="none" stroke="#4aa5d6" strokeWidth="4" strokeLinecap="round">{vaiven(6,0,1.4)}<path d="M9 67h18M15 78h18M124 29h19"/></g>;
  const ondas=<g fill="none" stroke="#6c54b5" strokeLinecap="round" strokeWidth="4">{vaiven(3,-3,1.1)}<path d="M112 30q11 5 9 14m-4-24q18 5 16 23"/></g>;
  function escenaAnimada(){
    switch(accion){
      case "saludar": return <>{ave(1,27,98,"celebra")}<g>{giro(98,111,10,4)}{a==="balloon"&&<path d="M90 102l24-54" stroke="#70558e" strokeWidth="2"/>}{objeto(a,82,12,65)}</g></>;
      case "contar":return <>{ave(29,4,99,"atenta")}{mesa}{objeto(a,41,55,78)}<g>{vaiven(55,0,3)}<circle cx="50" cy="88" r="7" fill="#ffce3d" stroke="#855221" strokeWidth="2"/></g></>;
      case "dibujar":case "anotar":return <>{alumno}{mesa}{objeto(a,68,51,70)}<g>{anim("0 0;10 2;1 8;13 14;0 0",2.5)}{objeto(b,91,44,44)}</g></>;
      case "llevar":return <>{estela}<g>{vaiven(3,-5,1)}{ave(5,16,102)}<g>{giro(105,65,-9,1.2)}{objeto(a,71,57,74)}</g></g></>;
      case "pareja":case "conversar":return <>{ave(0,35,83)}{ave(78,40,81,"atenta",amigo)}<g>{anim("-16 0;0 -12;16 0;0 -12;-16 0",4)}{objeto(a,55,78,50)}</g></>;
      case "servir":return <>{ave(0,18,101)}{mesa}{objeto(b,96,69,53)}<g>{giro(109,51,28)}{objeto(a,80,23,52)}</g><g>{vaiven(3,13,1)}<circle cx="111" cy="67" r="3" fill="#f6ae2e"/></g></>;
      case "bailar":return <>{destellos}<g>{anim("-10 80 114;10 80 114;-10 80 114",2,true)}{ave(23,9,110,"celebra")}{objeto(a,91,63,55)}</g></>;
      case "apilar":case "doblar":return <>{alumno}{mesa}{objeto(a,71,61,69)}<g>{anim("0 0;-17 -23;0 0;0 0",3.5)}{objeto(b,84,38,58)}</g></>;
      case "despertar":return <>{ave(8,19,104)}{ondas}<g>{anim("-8 116 93;8 116 93;-8 116 93",.6,true)}{objeto(a,80,60,72)}</g></>;
      case "cepillar":return <>{ave(13,12,114)}<g>{vaiven(10,-3,.85)}{objeto(a,60,51,51)}</g>{destellos}</>;
      case "enviar":return <>{alumno}{objeto(b,88,64,67)}<g>{anim("0 0;26 -20;45 10;26 -20;0 0",4)}{objeto(a,76,34,39)}</g></>;
      case "hablar":return <>{ave(6,15,107,"atenta")}{ondas}<g>{giro(110,91,9,2)}{objeto(a,81,48,66)}</g></>;
      case "buscar":return <>{alumno}{objeto(a,92,68,56)}<g>{anim("0 0;24 -4;20 14;2 12;0 0",4)}{objeto(b,72,49,62)}</g></>;
      case "cobrar":return <>{ave(5,21,96)}{mesa}{objeto(b,87,73,53)}<g>{vaiven(5,-28,2.3)}{objeto(a,87,38,41)}</g></>;
      case "preparar":return <>{ave(23,4,106)}{mesa}{objeto(a,20,72,55)}<g>{giro(100,104,-12,2)}{objeto(b,81,56,61)}</g></>;
      case "mezclar":return <>{alumno}{mesa}{objeto(b,79,57,69)}<g>{vaiven(8,17,2)}{objeto(a,89,24,40)}</g></>;
      case "malabares":return <>{ave(36,33,91,"celebra")}{[0,1,2].map(i=><g key={i}>{anim("0 0;0 -23;0 0;0 10;0 0",1.8+i*.35)}{objeto(a,5+i*58,i===1?24:50,31)}</g>)}</>;
      case "cosechar":return <>{objeto(b,82,25,76)}{ave(2,20,105)}<g>{vaiven(14,-29)}{objeto(a,78,74,53)}</g></>;
      case "pasear":return <><path d="M70 86q25 27 50 1" fill="none" stroke="#66519b" strokeWidth="3"/><g>{vaiven(0,-4,1)}{ave(0,25,100)}</g><g>{vaiven(5,-6,.8)}{objeto(a,90,64,63)}</g></>;
      case "viajar":case "volar":case "montar":case "navegar":return <>
        {accion==="navegar"?<path d="M10 118q14 10 28 0t28 0t28 0t28 0t28 0" fill="none" stroke="#41ace3" strokeWidth="6"/>:estela}
        <g>{accion==="volar"?giro(80,80,-10,4):vaiven(4,-4,accion==="viajar"?1.5:3)}
        {accion==="montar"?<>{ave(18,12,92,"celebra")}{a==="sled"?objeto(a,13,54,122):objeto(a,46,30,102)}</>:<>
          {objeto(a,22,14,116)}{ave(47,0,70,"celebra")}
        </>}</g></>;
      case "correr":return <>{estela}<g>{anim("0 0;5 -9;9 0;4 -6;0 0",1.4)}{ave(8,17,105,"celebra")}{objeto(a,86,39,59)}</g></>;
      case "vestir":return <g>{giro(80,112,7)}{ave(23,13,111)}{a==="scarf"?objeto(a,44,71,71):objeto(a,47,-6,61)}</g>;
      case "limpiar":return <>{alumno}{objeto(b,77,54,75)}<g>{vaiven(25,-8,1.4)}{objeto(a,63,76,49)}</g>{destellos}</>;
      case "jugar":return <>{ave(1,16,106,"celebra")}<g>{giro(94,95,-30,1.8)}{objeto(a,69,41,82)}</g></>;
      case "tocar":return <>{ave(17,14,106)}{ondas}<g>{giro(86,87,-9,1.5)}{objeto(a,42,52,83)}</g></>;
      case "reparar":case "armar":case "coser":return <>{alumno}{mesa}{objeto(a,71,47,76)}<g>{giro(104,88,27,1.8)}{objeto(b,63,62,54)}</g></>;
      case "observar":return <>{objeto(b,86,41,68)}{ave(0,33,93,"atenta")}<g>{anim("0 0;22 -9;39 8;21 1;0 0",4)}{objeto(a,72,11,46)}</g></>;
      case "filmar":return <>{ave(23,11,104,"atenta")}{objeto(b,73,48,78)}<g>{giro(53,101,-19,2.1)}{objeto(a,11,69,58)}</g></>;
      case "rebotar":return <>{ave(1,18,106,"celebra")}<g>{anim("0 0;0 -44;0 -57;0 -44;0 0",1.4)}{objeto(a,98,80,48)}</g></>;
      case "lanzar":return <>{ave(1,22,99,"celebra")}<g>{anim("0 0;38 -36;32 -48;0 0",3)}{objeto(a,70,58,49)}</g></>;
      case "fiesta":return <>{destellos}<g>{vaiven(0,-6,1.8)}{ave(13,24,99,"celebra")}{a==="party-popper"?objeto(a,3,5,45):objeto(a,33,-6,57)}{objeto(b,82,57,73)}</g></>;
    }
  }
  return <svg aria-hidden viewBox="0 0 160 144" className="absolute inset-0 size-full">
    <g transform={espejo?"translate(160 0) scale(-1 1)":undefined}>{escenaAnimada()}</g>
  </svg>;
}
