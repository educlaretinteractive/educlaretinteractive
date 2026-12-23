import { Icono, type NombreIcono } from "../Icono";
import type { SeccionExtendida } from "@/lib/contenidoExtendido";
import { unir } from "@/lib/tema";

type Tono = "sol" | "coral" | "rosa" | "uva" | "menta" | "turquesa" | "cobalto";
type Emblema = readonly [NombreIcono, Tono];

const primeros: readonly Emblema[] = [
  ["sol","sol"], ["grupo","cobalto"], ["saludo","uva"], ["corazon","rosa"],
  ["salir","turquesa"], ["usuario","cobalto"], ["grupo","menta"], ["microfono","uva"],
  ["pizarra","coral"], ["trofeo","sol"],
];
const temas: readonly [RegExp, Emblema][] = [
  [/mañana|noche|clima|tiempo atmosférico|estaciones/, ["sol","sol"]],
  [/hora|fecha|semana|rutina|horario/, ["reloj","coral"]],
  [/familia|amigo|compañero|personas|equipo/, ["grupo","cobalto"]],
  [/sentir|emocion|salud|cómo está/, ["corazon","rosa"]],
  [/nombre|edad|presentar|identidad|personal/, ["usuario","cobalto"]],
  [/comprar|precio|tienda|dinero|pedido/, ["tienda","rosa"]],
  [/casa|hogar|habitación|vivienda/, ["casa","turquesa"]],
  [/naturaleza|animal|ambiente|jardín/, ["hoja","menta"]],
  [/viaj|direcci|transporte|ruta|lugar/, ["ruta","turquesa"]],
  [/escuchar|audio|pronunciación/, ["volumen","uva"]],
  [/escrib|redact|texto|carta|correo/, ["pluma","cobalto"]],
  [/convers|hablar|preguntar|responder|opinión|debate/, ["microfono","coral"]],
  [/gramática|verbo|pasado|futuro|presente|condicional/, ["pizarra","menta"]],
  [/lectura|leer|historia|literatura/, ["libro","uva"]],
];
const alternativas: readonly Emblema[] = [["libro","uva"],["microfono","coral"],["pluma","cobalto"],["volumen","turquesa"],["diana","menta"]];

export function EmblemaLeccion({ seccion, jefe=false, bloqueada=false }: { seccion: SeccionExtendida; jefe?: boolean; bloqueada?: boolean }) {
  const [icono, tono] = jefe ? ["trofeo","sol"] as const :
    seccion.etapaNumero === 1 && seccion.numero <= primeros.length ? primeros[seccion.numero-1] :
    temas.find(([patron]) => patron.test(seccion.titulo.toLowerCase()))?.[1] ?? alternativas[(seccion.numero-1)%alternativas.length];
  return <span aria-hidden className={unir("relative grid size-11 place-items-center rounded-[1rem] border border-white/35 shadow-[inset_0_-3px_0_rgba(0,0,0,.10),inset_0_2px_0_rgba(255,255,255,.65)] sm:size-12", bloqueada&&"opacity-70")}
    style={bloqueada?{backgroundColor:"var(--color-papel)",color:"var(--color-tinta-tenue)"}:{backgroundColor:`var(--color-${tono}-claro)`,color:`var(--color-${tono}-hondo)`}}>
    <Icono nombre={icono} tamano={28} grosor={2.15} />
    {bloqueada&&<span className="absolute -bottom-1 -right-1 grid size-[19px] place-items-center rounded-full border border-linea bg-tarjeta text-tinta-suave"><Icono nombre="candado" tamano={12}/></span>}
  </span>;
}
