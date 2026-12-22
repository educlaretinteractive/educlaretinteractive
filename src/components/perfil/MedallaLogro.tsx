import { Icono, type NombreIcono } from "../Icono";

const DISENOS: Record<string, [string,string,string,string, string]> = {
  "ruta-a1": ["#d8f6d9","#62b276","#1d6042","#469f77","48% 48% 24% 24%"],
  "ruta-a2": ["#c5efff","#4e9fca","#1c527a","#3574a6","25% 25% 48% 48%"],
  "ruta-b1": ["#e3d2ff","#a178db","#573b9c","#6b51c0","24% 48% 24% 48%"],
  "primer-paso": ["#fff4b8","#e4a327","#804803","#dd8820","50%"],
  "racha-7": ["#ffe2a0","#ea7850","#8f291f","#d74c34","36% 36% 50% 50%"],
  "racha-30": ["#ffdb8a","#d63945","#6b1532","#a82c54","28% 28% 46% 46%"],
  "secciones-25": ["#bcf7dd","#35aa85","#145b52","#28886a","24%"],
  "secciones-100": ["#b1edff","#368cae","#193b77","#3674be","24% 24% 48% 48%"],
  "xp-1000": ["#fff3b7","#da9c25","#84530d","#c69b20","32%"],
  "xp-5000": ["#e8d7ff","#9563e9","#463485","#8050c7","24% 46% 24% 46%"],
  "rango-diamante": ["#d2faff","#4cbad3","#12647e","#2693c5","32%"],
  "prestigio-2": ["#ffe9a0","#d89c2d","#6f3c16","#be7520","22% 22% 44% 44%"],
  "victorias-10": ["#f8d9b0","#bd7955","#703922","#ab6643","35%"],
  "victorias-50": ["#ffeda8","#d49a22","#70460d","#b87c11","22% 22% 45% 45%"],
  "coleccionista": ["#f7d0ff","#b75ac7","#702788","#a255b1","46% 24% 46% 24%"],
  "ahorrador": ["#d5f8cf","#64af59","#255d47","#399a55","30%"],
  "protector": ["#e5faff","#7bb9e1","#315b8a","#4d94c5","36%"],
  "estiloso": ["#ffdbef","#e080b6","#7e315e","#be5898","25%"],
  "medallista": ["#ffeeae","#caa040","#624881","#7552bc","50%"],
};

export function MedallaLogro({id, icono, completado, tamano=76}: {id:string;icono:NombreIcono;completado:boolean;tamano?:number}) {
  const [luz,metal,sombra,cinta,forma]=DISENOS[id]??DISENOS["primer-paso"];
  return <span data-medalla-guia={tamano>100?"grande":"normal"} aria-hidden="true" className="relative inline-grid shrink-0 place-items-center" style={{width:tamano,height:tamano,filter:completado?"none":"grayscale(1)",opacity:completado?1:.65}}>
    <span className="absolute left-[16%] right-[16%] top-[3%] h-[86%]" style={{background:cinta,clipPath:"polygon(0 0, 45% 0, 50% 12%, 55% 0, 100% 0, 84% 100%, 65% 81%, 50% 96%, 35% 81%, 16% 100%)"}}/>
    <span className="absolute inset-[9%] grid place-items-center" style={{borderRadius:forma,background:"linear-gradient(145deg,"+luz+" 12%,"+metal+" 54%,"+sombra+" 100%)",boxShadow:"0 3px 0 "+sombra+", inset 0 1px 2px #fff8"}}>
      <span className="absolute inset-[10%] grid place-items-center border-2" style={{borderRadius:forma,borderColor:luz,background:"radial-gradient(circle at 27% 18%,"+luz+","+metal+")",boxShadow:"inset 0 0 0 2px "+sombra+"55",color:sombra}}>
        {id.startsWith("ruta-")?<span className="font-display font-black" style={{fontSize:Math.round(tamano*.26)}}>{id.slice(-2).toUpperCase()}</span>:<Icono nombre={icono} tamano={Math.round(tamano*.35)} grosor={2.4}/>}
      </span>
      <span className="absolute right-[12%] top-[9%] size-[10%] rounded-full bg-white/80"/>
    </span>
    {!completado&&<span className="absolute bottom-0 right-0 grid size-6 place-items-center rounded-full bg-tarjeta text-tinta ring-1 ring-linea"><Icono nombre="candado" tamano={13}/></span>}
  </span>;
}


