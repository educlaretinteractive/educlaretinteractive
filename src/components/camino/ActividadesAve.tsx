"use client";

import { Aguila, type AnimoAguila } from "../Aguila";
import { personajePorId, type PersonajeAvatar } from "@/lib/personajes";

export const actividades = [
  "bicicleta", "paracaidas", "computador", "patineta", "patines", "autobus",
  "globo", "velero", "surf", "lluvia", "futbol", "baloncesto", "pesas",
  "yoga", "cometa", "fotografia", "pintura", "bateria", "piano", "dormir",
  "desayuno", "lavadora", "limpieza", "compras", "riego", "telescopio",
  "videollamada", "helado", "pizza", "pesca"
] as const;
export type Actividad = typeof actividades[number];

const tinta="#252752", coral="#f36053", sol="#ffc339", mar="#279cd8", menta="#31bd9b", hielo="#caf2ff";
const linea={stroke:tinta,strokeWidth:4,fill:"none",strokeLinecap:"round",strokeLinejoin:"round"} as const;

interface Props {
  tipo: Actividad;
  personaje: string | PersonajeAvatar;
  reducir: boolean | null;
  izquierda: boolean;
}

/** Coordenadas locales 160 × 144. Las piezas móviles comparten el pivote de su objeto. */
export function ActividadesAve({tipo,personaje,reducir,izquierda}:Props){
  const p=typeof personaje==="string"?personajePorId(personaje):personaje;
  const mover=(valores:string, segundos=3, giro=false)=>reducir?null:
    <animateTransform attributeName="transform" type={giro?"rotate":"translate"} values={valores} dur={segundos+"s"} repeatCount="indefinite"/>;
  const girar=(x:number,y:number,a:number,b:number,t=3)=>mover(`${a} ${x} ${y};${b} ${x} ${y};${a} ${x} ${y}`,t,true);
  const subir=(dy:number,t=2.5)=>mover(`0 0;0 ${dy};0 0`,t);
  const ave=(x:number,y:number,w:number,animo:AnimoAguila="feliz")=>
    <g transform={`translate(${x} ${y}) scale(${w/120})`}><Aguila personaje={p} tamano={120} animo={animo} decorativa/></g>;
  const rueda=(x:number,y:number,r:number)=><g>
    {mover(`0 ${x} ${y};360 ${x} ${y}`,2,true)}
    <circle cx={x} cy={y} r={r} fill="white" stroke={tinta} strokeWidth={5}/>
    <path d={`M${x-r} ${y}h${2*r}M${x} ${y-r}v${2*r}`} stroke="#91a4bf" strokeWidth={2}/>
    <circle cx={x} cy={y} r={4} fill={sol}/>
  </g>;
  const viento=<g {...linea} stroke={mar} strokeWidth="3" opacity=".65">{mover("4 0;-3 0;4 0",1.6)}<path d="M8 67h19M16 76h14M123 34h23"/></g>;
  const agua=<g>{mover("-3 0;3 0;-3 0",3)}<path {...linea} stroke={mar} strokeWidth="7" d="M12 120q11 9 22 0t22 0t22 0t22 0t22 0t22 0"/><path {...linea} stroke="#69cce6" d="M40 134h28m21 0h24"/></g>;
  const mesa=<rect x="10" y="117" width="140" height="10" rx="5" fill="#a76a45"/>;
  const vapor=<g {...linea} stroke="#a6a7c8" strokeWidth="3">{subir(-6)}<path d="M102 75q-6-6 0-12t0-12M113 73q-6-6 0-12"/></g>;
  const balon=(x:number,y:number,color:string)=><g><circle cx={x} cy={y} r="15" fill={color} stroke={tinta} strokeWidth="2"/><path transform={`translate(${x} ${y})`} d={color==="white"?"M0-6l6 4-2 7h-8l-2-7zM0-6v-8M6-2l8-3M4 5l5 7M-4 5l-5 7M-6-2l-8-3":"M0-15v30M-15 0h30M-10-11q11 11 0 22M10-11q-11 11 0 22"} stroke={tinta} strokeWidth="2" fill={color==="white"?tinta:"none"}/></g>;

  function dibujo(){
    switch(tipo){
      case "bicicleta": return <>
        {viento}{rueda(35,107,23)}{rueda(126,107,23)}
        <path {...linea} stroke={coral} strokeWidth="6" d="M35 107l27-29 16 29H35m43 0 30-32-46 3m46-3 18 32"/>
        <path {...linea} d="M62 78l-7-12m-9 0h21m41 9-6-16h15"/>
        <g>{subir(-2,1.1)}{ave(30,6,72,"atenta")}<path d="M79 49q11 14 27 10" fill="none" stroke={p.ala} strokeWidth="9" strokeLinecap="round"/>
        <path d="M44 23a22 19 0 0144 0Z" fill={mar}/><path d="M43 23h50" {...linea} stroke={tinta}/><path d="M58 10l-3 7m14-9-2 7" {...linea} stroke="white" strokeWidth="3"/></g>
        <path d="M70 73L86 84 88 107" {...linea} stroke={p.ala} strokeWidth="7">
          {!reducir && <animate attributeName="d" dur="1.6s" repeatCount="indefinite"
            values="M70 73L86 84 88 107;M70 73L82 94 78 117;M70 73L78 88 68 107;M70 73L88 80 78 97;M70 73L86 84 88 107"/>}
        </path>
        <g>{mover("0 78 107;360 78 107",1.6,true)}<path {...linea} d="M68 107h20"/><circle cx="88" cy="107" r="6" fill={sol}/><circle cx="68" cy="107" r="5" fill={sol}/></g>
      </>;
      case "paracaidas": return <>{viento}<g>{girar(80,10,-6,6,4)}
        <path {...linea} strokeWidth="2" d="M10 51l55 62M150 51l-55 62M47 51l23 62m43-62-23 62"/>
        <path d="M10 53C17-10 143-10 150 53q-18-13-35 0-17-13-35 0-17-13-35 0-17-13-35 0" fill={coral}/>
        <path d="M45 53Q48 9 80 6q-16 10 0 47-17-13-35 0M115 53Q106 13 80 6q46 5 70 47-18-13-35 0" fill={sol}/>
        {ave(46,62,68,"celebra")}<path {...linea} strokeWidth="3" d="M61 106l19 17 19-17"/></g></>;
      case "computador":
      case "videollamada": return <>
        {ave(25,9,105,"atenta")}{mesa}
        <rect x="36" y="108" width="88" height="9" rx="3" fill={tinta}/>
        {[0,1].map(i=><g key={i}>{subir(i?-6:5,.7)}<ellipse cx={i?112:48} cy={i?103:98} rx="14" ry="8" fill={p.ala}/></g>)}
        <path d="M37 115l-7-39q-1-7 6-7h88q7 0 6 7l-7 39" fill={tipo==="computador"?"#697ed5":menta} stroke={tinta} strokeWidth="3"/>
        <path d="M80 80l4 8 9 1-7 7 2 9-8-5-8 5 2-9-7-7 9-1z" fill="white"/>
        <g>{subir(-4,2)}<rect x="107" y="18" width="42" height="29" rx="10" fill={tinta}/>
        {tipo==="computador"?<path {...linea} stroke="white" strokeWidth="3" d="M120 27l-6 5 6 5m15-10 6 5-6 5m-5-12-5 15"/>:<path d="M115 26h16v13h-16zm16 6 10-6v13z" fill="white"/>}</g>
      </>;
      case "patineta":
      case "patines": return <>{viento}<g>{girar(80,115,-8,4,2.6)}
        {ave(30,8,99,"celebra")}
        {tipo==="patineta"?<><path {...linea} stroke={coral} strokeWidth="9" d="M21 106q6 9 18 9h82q12 0 18-9"/>{rueda(44,124,7)}{rueda(116,124,7)}</>:
        [39,85].map((x,i)=><g key={x}>{subir(i?6:-6,1.4)}<rect x={x} y="98" width="39" height="17" rx="8" fill={i?mar:coral}/>{rueda(x+8,120,5)}{rueda(x+30,120,5)}</g>)}</g></>;
      case "autobus": return <>
        {rueda(41,118,12)}{rueda(117,118,12)}
        <g>{subir(-3,1.3)}<rect x="9" y="28" width="142" height="88" rx="16" fill={sol}/>
        <rect x="16" y="39" width="128" height="55" rx="8" fill={hielo}/>
        {ave(46,31,67)}<path d="M34 38v56m90-56v56" stroke={sol} strokeWidth="7"/>
        <path {...linea} d="M19 99h122"/><rect x="15" y="103" width="19" height="9" rx="4" fill={coral}/><rect x="127" y="103" width="19" height="9" rx="4" fill="white"/></g>
      </>;
      case "globo": return <g>{girar(80,50,-5,5,5)}
        <path d="M24 36C24-8 136-8 136 36q0 18-30 37H54Q24 54 24 36" fill={mar}/>
        <ellipse cx="80" cy="39" rx="32" ry="35" fill={coral}/><ellipse cx="80" cy="39" rx="13" ry="35" fill={sol}/>
        <path {...linea} d="M54 72v44m52-44v44"/>{ave(50,60,60)}
        <path d="M49 106h62l-6 25H55Z" fill="#bd7441"/><path {...linea} stroke={sol} strokeWidth="7" d="M49 106h62"/></g>;
      case "velero":
      case "surf":
      case "pesca":return <><g>{girar(80,105,-5,5,3.6)}
        {tipo==="velero"&&<><path d="M54 7L8 92h46z" fill={coral}/><path {...linea} d="M55 8v104"/></>}
        {ave(tipo==="velero"?55:19,15,94,tipo==="surf"?"celebra":"atenta")}
        {tipo==="pesca"&&<path {...linea} d="M90 96l39-61 9 82" strokeWidth="3"/>}
        <path d={tipo==="surf"?"M8 110q64 3 143-12-8 22-75 25-52 0-68-13":"M8 96h144l-21 27H34z"} fill={tipo==="surf"?coral:sol}/>
        <path {...linea} stroke="white" d="M51 111h48"/></g>{agua}</>;
      case "lluvia":return <>
        {[13,33,120,142].map((x,i)=><g key={x}>{mover("0 0;-5 26",.8+i*.15)}<path {...linea} stroke={mar} d={`M${x} 49l-2 9m-4 19-2 9`}/></g>)}
        {ave(34,35,91)}<g>{girar(110,106,-3,4)}<path {...linea} d="M110 32v78q0 14-12 8"/>
        <path d="M12 47C23-6 137-6 148 47q-17-12-34 0-17-12-34 0-17-12-34 0-17-12-34 0" fill={mar}/><path d="M46 47Q49 12 80 8q33 9 34 39-17-12-34 0-17-12-34 0" fill={menta}/></g></>;
      case "futbol":
      case "baloncesto": return <>
        <g>{girar(60,115,-5,5,1.6)}{ave(6,16,108,"celebra")}</g>
        <g>{mover(tipo==="futbol"?"0 0;14 -19;23 0;14 -19;0 0":"0 0;0 -48;0 -62;0 -48;0 0",1.6)}
        {balon(tipo==="futbol"?101:125,113,tipo==="futbol"?"white":"#ff873e")}</g></>;
      case "pesas":return <>{ave(31,29,98,"atenta")}<g>{subir(-19,2.4)}
        <path {...linea} strokeWidth="7" d="M11 53h138"/>
        {[16,30,117,131].map((x,i)=><rect key={x} x={x} y={i===1||i===2?28:35} width="13" height={i===1||i===2?50:36} rx="5" fill={i===1||i===2?mar:coral}/>)}
        <path d="M47 101L51 54m62 47-4-47" stroke={p.ala} strokeWidth="11" strokeLinecap="round"/></g></>;
      case "yoga":return <>
        <ellipse cx="80" cy="122" rx="66" ry="12" fill={menta}/>
        <g>{subir(-8,5)}{ave(32,14,96)}
        <path d="M43 103q18 16 49 1m25-1q-19 16-49 1" stroke={p.cuerpo} strokeWidth="13" strokeLinecap="round" fill="none"/></g>
        <g>{subir(-8,3)}<circle cx="25" cy="44" r="6" fill={sol}/><circle cx="135" cy="69" r="4" fill={coral}/></g></>;
      case "cometa":return <>
        {ave(2,37,92,"celebra")}
        <g>{girar(77,101,-9,6,4)}
        <path {...linea} strokeWidth="2" d="M77 101Q111 88 112 42"/>
        <path d="M112 7l29 27-29 38-29-38Z" fill={coral}/><path d="M112 7v27H83Zm0 65V34h29Z" fill={sol}/>
        <path {...linea} stroke={mar} d="M112 72q24 9 12 27"/></g></>;
      case "fotografia":return <>{ave(21,9,116,"atenta")}
        <g>{subir(-12,3)}<rect x="41" y="79" width="78" height="43" rx="8" fill={tinta}/>
        <rect x="49" y="73" width="19" height="8" rx="3" fill={coral}/>
        <circle cx="80" cy="100" r="16" fill={mar} stroke="white" strokeWidth="4"/><circle cx="85" cy="95" r="5" fill={hielo}/>
        <path d="M119 46l5 14 15 5-15 5-5 14-5-14-15-5 15-5Z" fill={sol}>{!reducir&&<animate attributeName="opacity" values="0;0;1;0;0" dur="3s" repeatCount="indefinite"/>}</path></g></>;
      case "pintura":return <>
        {ave(0,28,97,"atenta")}<path {...linea} d="M87 128l26-102 24 102"/>
        <rect x="78" y="31" width="72" height="76" rx="3" fill="white" stroke="#ca8c54" strokeWidth="5"/>
        <circle cx="127" cy="52" r="11" fill={sol}/><path d="M82 98l23-36 20 21 21-8v28H82Z" fill={menta}/>
        <g>{girar(68,100,-14,9,2)}<path {...linea} d="M63 106l35-27"/><ellipse cx="100" cy="77" rx="9" ry="6" fill={mar}/></g></>;
      case "bateria":return <>
        {ave(27,4,103,"celebra")}
        {[24,96].map((x,i)=><g key={x}><rect x={x} y="91" width="41" height="29" rx="6" fill={coral}/><ellipse cx={x+20} cy="92" rx="22" ry="7" fill="white" stroke={tinta} strokeWidth="3"/>
        <g>{girar(x+(i?2:38),65,i?0:-45,i?45:0,.8)}<path {...linea} d={`M${x+20} 92l${i?-18:18} -27`}/><circle cx={x+20} cy="92" r="5" fill={sol}/></g></g>)}
        <circle cx="80" cy="109" r="24" fill={mar} stroke={tinta} strokeWidth="4"/><circle cx="80" cy="109" r="12" fill={hielo}/></>;
      case "piano":return <>
        {ave(27,3,106)}<rect x="13" y="90" width="134" height="38" rx="6" fill={tinta}/>
        {Array.from({length:10},(_,i)=><g key={i}><rect x={20+i*12} y="96" width="11" height="25" fill="white"/>{i%3!==2&&<rect x={28+i*12} y="94" width="7" height="15" fill={tinta}/>}</g>)}
        {[44,108].map((x,i)=><g key={x}>{subir(i?-8:8,.9)}<ellipse cx={x} cy={i?101:94} rx="14" ry="7" fill={p.ala}/></g>)}</>;
      case "dormir":return <>
        <rect x="17" y="61" width="126" height="64" rx="16" fill="#a696ec"/>
        <rect x="20" y="65" width="72" height="41" rx="18" fill="white"/>
        <g transform="rotate(-32 68 87)">{ave(22,23,88)}</g>
        <g>{subir(-3,4)}<path d="M17 98q91-35 126-12v41H17Z" fill="#685cc4"/><path d="M17 98q91-35 126-12" {...linea} stroke="white" strokeWidth="7"/></g>
        <g>{subir(-9,3)}<path {...linea} stroke="#685cc4" d="M94 43h10L94 55h10m8-35h16l-16 17h16"/></g></>;
      case "desayuno":return <>
        {ave(10,12,106)}{mesa}{vapor}
        <path d="M82 81h48v20q0 16-23 16t-25-16Z" fill={mar}/><path {...linea} stroke={mar} strokeWidth="6" d="M128 87q26-1 0 20"/>
        <rect x="18" y="95" width="51" height="21" rx="9" fill="#b26b39"/><path {...linea} stroke={sol} strokeWidth="7" d="M21 97h45m-45 10h45"/></>;
      case "lavadora":return <>
        {ave(0,34,88)}<rect x="73" y="27" width="78" height="100" rx="10" fill={hielo} stroke={mar} strokeWidth="3"/>
        <rect x="83" y="36" width="29" height="9" rx="3" fill={mar}/><circle cx="135" cy="40" r="5" fill={coral}/>
        <circle cx="112" cy="85" r="30" fill={tinta} stroke="white" strokeWidth="6"/>
        <g>{mover("0 112 85;360 112 85",3,true)}<path d="M88 85q14-13 24 0t24 0a24 24 0 01-48 0" fill={mar}/><circle cx="111" cy="70" r="7" fill="white"/><circle cx="99" cy="79" r="4" fill={hielo}/></g></>;
      case "limpieza":return <>
        {ave(8,14,109,"atenta")}<g>{girar(89,59,-17,12,2)}
        <path {...linea} stroke="#965430" strokeWidth="6" d="M79 23l32 80"/><path d="M98 97l25-8 19 24-42 14Z" fill={sol}/>
        <path {...linea} stroke={coral} strokeWidth="7" d="M98 97l25-8"/></g></>;
      case "compras":return <>
        {ave(1,23,98)}{rueda(81,124,7)}{rueda(132,124,7)}
        <g>{subir(-3,1.5)}<rect x="77" y="59" width="25" height="38" rx="4" fill={coral}/>
        <circle cx="122" cy="76" r="17" fill={menta}/>
        <path d="M72 80h77l-10 30H78Z" fill={hielo}/><path {...linea} stroke={mar} d="M56 70h12l11 43h59l10-33H72m6 15h65m-48-14v31m24-31v31"/></g></>;
      case "riego":return <>
        {ave(0,16,98)}
        <path d="M107 102h39l-7 27h-25Z" fill={coral}/>
        <path d="M126 105Q94 99 98 77q24 1 28 28-1-33 24-36 0 31-24 36" fill={menta}/>
        <g>{girar(78,90,0,16,3)}<path d="M56 74h36v34H56Zm33 8 23-17-18 30Z" fill={mar}/></g>
        <g>{subir(12,1)}<circle cx="117" cy="70" r="4" fill={mar}/><circle cx="125" cy="77" r="3" fill={mar}/></g></>;
      case "telescopio":return <>
        {ave(3,27,96,"atenta")}<path {...linea} d="M77 128l27-63 24 63m-24-63v63"/>
        <g>{girar(97,55,-8,6,5)}<path {...linea} d="M59 69l65-35" strokeWidth="11"/><path {...linea} d="M86 56l45-26" stroke={mar} strokeWidth="22"/><path {...linea} d="M123 15l18 30" strokeWidth="8"/></g>
        <path d="M81 8l5 12 12 5-12 5-5 12-5-12-12-5 12-5Z" fill={sol}/></>;
      case "helado":return <>
        {ave(4,14,111)}<g>{girar(111,105,-10,7)}
        <path d="M87 66h49l-24 60Z" fill="#e59c43"/>
        {[menta,"#ff9ebd",sol].map((color,i)=><circle key={color} cx={112} cy={65-16*i} r={21-i*2} fill={color}/>)}
        <circle cx="112" cy="15" r="7" fill={coral}/></g></>;
      case "pizza":return <>
        {ave(17,4,111)}{mesa}<ellipse cx="80" cy="106" rx="63" ry="17" fill="#d48038"/>
        <ellipse cx="80" cy="103" rx="56" ry="14" fill={sol}/>
        {[39,64,91,115].map(x=><ellipse key={x} cx={x} cy={x%2?106:99} rx="9" ry="5" fill={coral}/>)}
        <g>{subir(-17,3)}<path d="M87 93l54-18-5 31Z" fill={sol}/><path {...linea} stroke="#d48038" d="M141 75l-5 31" strokeWidth="8"/><circle cx="120" cy="92" r="6" fill={coral}/></g></>;
    }
  }
  return <svg aria-hidden="true" className="absolute inset-0 size-full" viewBox="0 0 160 144">
    <g transform={izquierda ? "translate(160 0) scale(-1 1)" : undefined}>{dibujo()}</g>
  </svg>;
}
