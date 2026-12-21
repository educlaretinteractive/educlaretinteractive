import type { ReactNode } from "react";
import { Icono } from "./Icono";

/** Las cinco vidas visibles de EduClaret; también se usa en la demostración. */
export function VidasLeccion({ vidas, tamano = 18, mostrarNumero = true }: { vidas: number; tamano?: number; mostrarNumero?: boolean }) {
  const activas = Math.max(0, Math.min(5, Math.floor(vidas)));
  return (
    <span role="img" aria-label={activas + " de 5 vidas"} className="inline-flex shrink-0 items-center gap-1.5 text-error">
      <span aria-hidden className="flex items-center gap-0.5">
        {Array.from({ length: 5 }, (_, i) => <Icono key={i} nombre={i < activas ? "corazon" : "corazon-roto"} tamano={tamano} relleno={i < activas} grosor={1.8} className={i < activas ? "shrink-0" : "shrink-0 text-error-hondo/75"} />)}
      </span>
      {mostrarNumero && <span aria-hidden className="numeros text-sm font-semibold">{activas}/5</span>}
    </span>
  );
}

/** Réplicas pequeñas y no interactivas de controles del producto: ejemplos,
 * no datos de una cuenta ni botones que prometen acciones inexistentes. */
export type EscenaProducto = "vidas" | "repaso" | "evaluacion" | "salto" | "retomar" | "escuchar" | "escribir" | "hablar" | "salon" | "acceso" | "tareas" | "progreso" | "congelante" | "duelo";

function Barras({ hechos = 7, total = 16, tono = "bg-sol" }: { hechos?: number; total?: number; tono?: string }) {
  return <span className="flex gap-1" aria-hidden>{Array.from({length: total}, (_, i) => <span key={i} className={"h-2 min-w-0 flex-1 rounded-full " + (i < hechos ? tono : "bg-tinta/10")} />)}</span>;
}

function Ficha({ children, tono = "bg-white" }: {children: ReactNode; tono?: string}) {
  return <span className={"inline-flex min-w-0 items-center justify-center rounded-lg px-2.5 py-1.5 text-[0.82rem] font-semibold text-tinta shadow-plana " + tono}>{children}</span>;
}

function Onda() {
  return <span aria-hidden className="flex h-8 items-center justify-center gap-[3px]">{[9,18,12,29,20,32,15,23,10,26,17].map((h,i)=><span key={i} className="w-1 flex-none rounded-full bg-cobalto" style={{height:h}} />)}</span>;
}

export function MiniProducto({ escena, className = "" }: { escena: EscenaProducto; className?: string }) {
  let contenido: ReactNode;
  switch (escena) {
    case "vidas": contenido=<><div className="flex items-center justify-between gap-1 text-[0.75rem] font-semibold"><span>Pregunta 4 de 16</span><span>4/5</span></div><Barras hechos={3}/><span className="self-center"><VidasLeccion vidas={4} tamano={23} mostrarNumero={false}/></span><div className="rounded-lg bg-rosa-claro px-3 py-1.5 text-[0.82rem] font-semibold text-error-hondo">Te quedan 4 vidas</div></>; break;
    case "repaso": contenido=<><div className="flex items-center justify-between text-[0.75rem] font-semibold"><span>Volver a practicar</span><span className="text-menta-hondo">Repaso</span></div><div className="flex flex-wrap items-center justify-center gap-1.5"><Ficha>Good morning</Ficha><span className="text-tinta-tenue">=</span><Ficha tono="bg-menta-claro">Buenos días</Ficha></div><Barras hechos={5} total={8} tono="bg-menta"/></>; break;
    case "evaluacion": contenido=<><div className="flex items-center justify-between text-[0.75rem] font-semibold"><span>Resultado de ejemplo</span><span className="text-menta-hondo">8/10</span></div><Barras hechos={8} total={10} tono="bg-menta"/><span className="flex items-center gap-1.5 rounded-lg bg-menta-claro px-3 py-2 text-[0.82rem] font-semibold"><Icono nombre="check" tamano={15} grosor={2.5}/> Unidad completada</span></>; break;
    case "salto": contenido=<><span className="text-[0.75rem] font-semibold">Prueba de salto</span><div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2"><span className="rounded-lg bg-white px-2 py-2 text-center text-xs font-semibold shadow-plana">Etapa 2</span><span className="text-tinta-tenue">→</span><span className="rounded-lg bg-cobalto-claro px-2 py-2 text-center text-xs font-semibold text-cobalto-hondo">Etapa 3</span></div><span className="text-[0.74rem] font-medium text-tinta-suave">Aprueba para desbloquear</span></>; break;
    case "retomar": contenido=<><div className="flex justify-between text-[0.76rem] font-semibold"><span>Pregunta 8 de 16</span><span>8/16</span></div><Barras hechos={7}/><span className="self-end rounded-lg bg-tinta px-3 py-2 text-xs font-semibold text-white">Continuar</span></>; break;
    case "escuchar": contenido=<><div className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-sol text-tinta shadow-plana"><Icono nombre="volumen" tamano={20}/></span><Onda/></div><div className="flex flex-wrap items-center gap-1.5"><Ficha>Escuchar</Ficha><Ficha>Más despacio</Ficha></div></>; break;
    case "escribir": contenido=<><span className="text-[0.75rem] font-semibold">Tu respuesta en inglés</span><div className="rounded-lg border border-linea bg-white px-3 py-2 text-sm font-semibold">good night<span className="text-cobalto">|</span></div><span className="flex items-center gap-1.5 text-xs font-semibold text-menta-hondo"><Icono nombre="check" tamano={14}/> Respuesta correcta</span></>; break;
    case "hablar": contenido=<><div className="flex items-center gap-2 rounded-lg bg-tinta px-3 py-2 font-semibold text-white"><Icono nombre="microfono" tamano={19}/><span className="text-xs">Toca y habla</span><span className="ml-auto text-[0.9rem]">Hi!</span></div><span className="text-[0.76rem] font-semibold text-tinta-suave underline underline-offset-2">Ahora no puedo hablar</span></>; break;
    case "salon": case "acceso": contenido=<><span className="text-[0.76rem] font-semibold">Código de salón (ejemplo)</span><span className="numeros flex justify-center gap-1">{["A","B","7","K","2","M"].map((letra,i)=><span key={i} className="grid h-8 min-w-0 flex-1 place-items-center rounded-md border border-linea bg-white text-sm font-semibold">{letra}</span>)}</span><span className="self-end text-xs font-semibold text-menta-hondo">Vincular salón</span></>; break;
    case "tareas": contenido=<><span className="text-[0.76rem] font-semibold">Tareas de la semana</span><div className="flex items-center justify-between gap-2 rounded-lg bg-white p-2 shadow-plana"><span className="text-xs font-semibold">Saludos en inglés</span><span className="rounded-md bg-sol-claro px-2 py-1 text-[0.7rem] font-semibold">Viernes</span></div><Barras hechos={2} total={5} tono="bg-menta"/></>; break;
    case "progreso": contenido=<><div className="flex items-center justify-between text-[0.76rem] font-semibold"><span>Avance del salón</span><span className="text-tinta-tenue">Ejemplo</span></div><div className="flex h-12 items-end justify-between gap-2 border-b border-tinta/15">{[24,40,31,47,37].map((h,i)=><span key={i} className="flex-1 rounded-t-md bg-menta" style={{height:h}}/>)}</div><span className="flex justify-between text-[0.67rem] text-tinta-suave">{["L","M","M","J","V"].map((d,i)=><span key={i}>{d}</span>)}</span></>; break;
    case "congelante": contenido=<><span className="text-[0.76rem] font-semibold">Así conserva tu racha</span><div className="grid grid-cols-5 gap-1.5">{["L","M","M","J","V"].map((d,i)=><span key={i} className="flex flex-col items-center gap-1"><span className={"grid h-8 w-full place-items-center rounded-md " + (i===2?"bg-turquesa text-tinta":"bg-menta-claro text-menta-hondo")}><Icono nombre={i===2?"nieve":"check"} tamano={18}/></span><span className="text-xs font-semibold">{d}</span></span>)}</div><span className="text-[0.74rem] text-tinta-suave">Un día protegido</span></>; break;
    case "duelo": contenido=<><div className="flex items-center justify-between text-xs font-semibold"><span>Tú</span><span>Rival</span></div><div className="grid grid-cols-2 gap-2"><span className="rounded-md bg-cobalto-claro p-2"><Barras hechos={3} total={5} tono="bg-cobalto"/></span><span className="rounded-md bg-coral-claro p-2"><Barras hechos={2} total={5} tono="bg-coral"/></span></div><span className="rounded-lg bg-sol-claro px-2 py-1 text-center text-xs font-semibold">Mismas preguntas</span></>; break;
  }
  return <div aria-hidden className={"pointer-events-none flex min-h-[7rem] min-w-0 flex-col justify-center gap-2.5 overflow-hidden rounded-xl bg-papel p-3 text-tinta ring-1 ring-inset ring-linea " + className}>{contenido}</div>;
}
