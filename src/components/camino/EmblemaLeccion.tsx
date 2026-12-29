import { Icono } from "../Icono";
import type { SeccionExtendida } from "@/lib/contenidoExtendido";
import { unir } from "@/lib/tema";
import { IconoIlustrado, motivoDeTema, type MotivoCamino } from "./IconosIlustrados";

const primeros: readonly MotivoCamino[] = [
  "clima", "estudiantes", "saludo", "corazon", "salida", "identidad",
  "estudiantes", "microfono", "persona", "trofeo",
];
const temasPorActividad: readonly [RegExp, MotivoCamino][] = [
  [/\b(escuchar|audio|pronunciación|dictado)\b/, "audio"],
  [/\b(escribir|redactar|escritura|redacción)\b/, "escritura"],
  [/\b(leer|lectura)\b/, "libro"],
];

export function motivoDeSeccion(seccion: SeccionExtendida, jefe = false): MotivoCamino {
  if (jefe) return "trofeo";
  if (seccion.etapaNumero === 1 && seccion.numero <= primeros.length) return primeros[seccion.numero - 1];
  return temasPorActividad.find(([patron]) => patron.test(seccion.titulo.toLowerCase()))?.[1] ?? motivoDeTema(seccion.tema);
}

export function EmblemaLeccion({ seccion, jefe = false, bloqueada = false, enNodo = false }: {
  seccion: SeccionExtendida; jefe?: boolean; bloqueada?: boolean; enNodo?: boolean;
}) {
  return <span aria-hidden="true" className={unir("relative grid shrink-0 place-items-center",
    enNodo ? "size-14 sm:size-[3.75rem]" : "size-11 rounded-2xl bg-papel sm:size-12")}>
    <IconoIlustrado motivo={motivoDeSeccion(seccion, jefe)}
      className={unir("size-full", bloqueada && "grayscale opacity-55")}/>
    {bloqueada && <span className="absolute -bottom-1 -right-1 grid size-[19px] place-items-center rounded-full border border-linea bg-tarjeta text-tinta-suave"><Icono nombre="candado" tamano={12}/></span>}
  </span>;
}
