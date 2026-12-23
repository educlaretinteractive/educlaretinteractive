"use client";

import { actividades, ActividadesAve, type Actividad } from "./ActividadesAve";
import type { Dialogo } from "./DialogosCamino";
import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { Aguila, type AnimoAguila } from "../Aguila";
import { unir } from "@/lib/tema";
import { personajePorId, type PersonajeAvatar } from "@/lib/personajes";

/**
 * Escenas ambientales del camino: el águila del estudiante haciendo cosas de
 * clase y de casa en los huecos laterales del sendero. Cada escena es el águila
 * de siempre más una capa de utilería con el mismo sistema de coordenadas
 * (0–120 × 0–124 es el águila; el lienzo se extiende 20 a la izquierda y 10
 * arriba para dejar sitio a notas, globos y confeti).
 */

type Clasica = "leyendo" | "musica" | "cocinando" | "escribiendo" | "saludando" | "celebrando" | "explorando" | "conversando" | "jardin" | "laboratorio";

export type TipoEscena = Clasica | Actividad;

function esActividad(tipo: TipoEscena): tipo is Actividad {
  return actividades.some(nombre => nombre === tipo);
}

// El sendero deja entre 13 y 15 huecos por etapa. Cada fila sigue el orden de sus unidades.
const recorridos: readonly (readonly TipoEscena[])[] = [
  ["conversando","bicicleta","computador","saludando","paracaidas","escribiendo","desayuno","compras","pintura","futbol","musica","videollamada","leyendo","patineta","riego"],
  ["desayuno","compras","helado","pizza","cocinando","jardin","autobus","conversando","patines","escribiendo","velero","fotografia","limpieza","baloncesto","globo"],
  ["explorando","fotografia","bicicleta","patineta","autobus","cometa","saludando","velero","globo","paracaidas","lluvia","patines","pesca","conversando","surf"],
  ["dormir","desayuno","bicicleta","limpieza","leyendo","futbol","piano","lavadora","riego","computador","bateria","yoga","pesas","baloncesto","jardin"],
  ["compras","escribiendo","conversando","videollamada","laboratorio","lavadora","computador","fotografia","autobus","patines","limpieza","helado","saludando","pizza","musica"],
  ["pintura","musica","bateria","piano","surf","pesca","cometa","conversando","bicicleta","cocinando","explorando","baloncesto","escribiendo","jardin","celebrando"],
  ["paracaidas","globo","telescopio","lluvia","conversando","laboratorio","leyendo","videollamada","velero","pintura","computador","yoga","patineta","pesas","cocinando"],
  ["surf","musica","pesca","telescopio","bateria","fotografia","conversando","piano","saludando","escribiendo","videollamada","paracaidas","celebrando","globo","laboratorio"],
];

export function escenaDelCamino(etapa: number, indice: number): TipoEscena {
  const recorrido = recorridos[etapa - 1] ?? actividades;
  return recorrido[indice % recorrido.length];
}

const TINTA = "#171a45";
// Los compañeros del sendero son personajes ambientales, no skins concedidas al jugador.
const BASE = personajePorId("basica-amarilla");
const COMPANEROS: readonly PersonajeAvatar[] = [
  {...BASE,id:"npc-luma",nombre:"Luma",rasgo:"cresta-doble",cuerpo:"#be527c",ala:"#9d3967",pluma:"#ffd0df",pico:"#f6b950",acento:"#f079a6"},
  {...BASE,id:"npc-nico",nombre:"Nico",rasgo:"visor",cuerpo:"#237ba3",ala:"#195979",pluma:"#bce8f8",pico:"#f6b950",acento:"#42bcc6"},
  {...BASE,id:"npc-tilo",nombre:"Tilo",rasgo:"clasica",cuerpo:"#558c58",ala:"#356b49",pluma:"#d8efac",pico:"#f6b950",acento:"#91c86d"},
  {...BASE,id:"npc-violeta",nombre:"Violeta",rasgo:"cresta-doble",cuerpo:"#6a58ae",ala:"#514489",pluma:"#e7d7ff",pico:"#f6b950",acento:"#a993df"},
  {...BASE,id:"npc-cobre",nombre:"Cobre",rasgo:"clasica",cuerpo:"#b86442",ala:"#91492f",pluma:"#ffcf9a",pico:"#f7ca59",acento:"#ef9b62"}
];

const ANIMO: Record<Clasica, AnimoAguila> = {
  leyendo: "tranquila",
  musica: "feliz",
  cocinando: "feliz",
  escribiendo: "atenta",
  saludando: "feliz",
  celebrando: "celebra",
  explorando: "atenta",
  conversando: "feliz",
  jardin: "tranquila",
  laboratorio: "atenta",
};

/** Pieza que sube y baja despacio; con movimiento reducido se queda quieta. */
function Flota({
  children,
  amplitud = 5,
  duracion = 4.4,
  retraso = 0,
  reducir,
}: {
  children: React.ReactNode;
  amplitud?: number;
  duracion?: number;
  retraso?: number;
  reducir: boolean | null;
}) {
  if (reducir) return <g>{children}</g>;
  return (
    <motion.g
      animate={{ y: [0, -amplitud, 0] }}
      transition={{ duration: duracion, delay: retraso, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.g>
  );
}

function Nota({ x, y, giro = 0 }: { x: number; y: number; giro?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${giro})`}>
      <ellipse cx="0" cy="0" rx="5.2" ry="3.7" transform="rotate(-22)" fill={TINTA} />
      <path d="M4.2 -1.6V-19q6 1 8 7" fill="none" stroke={TINTA} strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

function Utileria({ tipo, reducir }: { tipo: Clasica; reducir: boolean | null }) {
  switch (tipo) {
    case "conversando":
    case "jardin":
    case "laboratorio":
      return null;
    case "leyendo":
      return (
        <g>
          <path d="M28 101q16-9 32 0 16-9 32 0v14q-16-8-32 0-16-8-32 0z" fill="var(--e-hondo)" />
          <path d="M31 90q15-6 29 2v22q-14-7-29-1z" fill="#fff" />
          <path d="M89 90q-15-6-29 2v22q14-7 29-1z" fill="#fff" />
          <path
            d="M36 98q8-3 15 0M36 105q8-3 15 0M69 98q8-3 15 0M69 105q8-3 15 0"
            fill="none"
            stroke="var(--e)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path d="M60 92v22" stroke="var(--e-hondo)" strokeWidth="2" opacity="0.5" />
          <Flota reducir={reducir} amplitud={4} duracion={3.6} retraso={0.4}>
            <path
              d="M108 14l2.4 5.8 5.8 2.4-5.8 2.4-2.4 5.8-2.4-5.8-5.8-2.4 5.8-2.4z"
              fill="var(--color-sol)"
            />
          </Flota>
          <Flota reducir={reducir} amplitud={3} duracion={4.8}>
            <path d="M-4 30l1.6 3.8 3.8 1.6-3.8 1.6-1.6 3.8-1.6-3.8-3.8-1.6 3.8-1.6z" fill="var(--e)" />
          </Flota>
        </g>
      );

    case "musica":
      return (
        <g>
          <path d="M31 47a29 29 0 0 1 58 0" fill="none" stroke={TINTA} strokeWidth="5" strokeLinecap="round" />
          <rect x="22" y="38" width="13" height="23" rx="6.5" fill="var(--e)" />
          <rect x="25.5" y="42" width="6" height="15" rx="3" fill="var(--e-hondo)" opacity="0.55" />
          <rect x="85" y="38" width="13" height="23" rx="6.5" fill="var(--e)" />
          <rect x="88.5" y="42" width="6" height="15" rx="3" fill="var(--e-hondo)" opacity="0.55" />
          <Flota reducir={reducir} amplitud={7} duracion={3.4}>
            <Nota x={118} y={44} giro={8} />
          </Flota>
          <Flota reducir={reducir} amplitud={6} duracion={4.1} retraso={0.9}>
            <Nota x={-6} y={30} giro={-8} />
          </Flota>
          <Flota reducir={reducir} amplitud={5} duracion={3.8} retraso={1.7}>
            <Nota x={126} y={96} giro={4} />
          </Flota>
        </g>
      );

    case "cocinando":
      return (
        <g>
          <circle cx="46" cy="9" r="9" fill="#fff" />
          <circle cx="60" cy="4" r="10.5" fill="#fff" />
          <circle cx="74" cy="9" r="9" fill="#fff" />
          <rect x="44" y="9" width="32" height="13" rx="3.5" fill="#fff" />
          <rect x="44" y="18" width="32" height="4" rx="2" fill="var(--e-claro)" />
          <path
            d="M48 96q-4-6 0-12t0-12M60 96q-4-6 0-12t0-12M72 96q-4-6 0-12t0-12"
            fill="none"
            stroke="var(--e-hondo)"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.4"
          />
          <path d="M32 100h56v9q0 11-11 11H43q-11 0-11-11z" fill={TINTA} />
          <rect x="25" y="103" width="9" height="5" rx="2.5" fill={TINTA} />
          <rect x="86" y="103" width="9" height="5" rx="2.5" fill={TINTA} />
          <path d="M38 107h44" stroke="#fff" strokeOpacity="0.18" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    case "escribiendo":
      return (
        <g>
          <g transform="rotate(-6 50 108)">
            <rect x="26" y="96" width="48" height="24" rx="3.5" fill="#fff" />
            <rect x="26" y="96" width="7" height="24" rx="3" fill="var(--e)" />
            <path
              d="M40 104h28M40 111h20"
              stroke="var(--e)"
              strokeOpacity="0.7"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          </g>
          <motion.g
            style={{ transformOrigin: "94px 90px" }}
            animate={reducir ? undefined : { rotate: [0, -5, 2, -4, 0] }}
            transition={reducir ? undefined : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          >
            <g transform="translate(94 90) rotate(128)">
              <rect x="-5" y="-3.2" width="6" height="6.4" rx="2.4" fill="var(--color-rosa)" />
              <rect x="1" y="-3.2" width="26" height="6.4" fill="var(--color-sol)" />
              <path d="M27 -3.2l9 3.2-9 3.2z" fill="#f2d3a8" />
              <path d="M33 -1l3 1-3 1z" fill={TINTA} />
            </g>
          </motion.g>
        </g>
      );

    case "saludando":
      return (
        <g>
          <motion.g
            animate={reducir ? undefined : { opacity: [0.25, 1, 0.25] }}
            transition={reducir ? undefined : { duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <path
              d="M118 74q6-6 4-15M125 80q9-9 6-22"
              fill="none"
              stroke="var(--e)"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
          </motion.g>
        </g>
      );

    case "celebrando":
      return (
        <g>
          {[
            { x: 6, y: 18, c: "var(--color-sol)", r: 20, f: "r" },
            { x: 108, y: 8, c: "var(--e)", r: -24, f: "r" },
            { x: 122, y: 44, c: "var(--color-rosa)", r: 12, f: "c" },
            { x: -10, y: 56, c: "var(--color-menta)", r: 36, f: "r" },
            { x: 14, y: -2, c: "var(--color-cobalto)", r: 0, f: "c" },
            { x: 96, y: 30, c: "var(--color-sol)", r: 52, f: "r" },
            { x: 128, y: 78, c: "var(--color-coral)", r: -18, f: "r" },
          ].map((p, i) => (
            <Flota key={i} reducir={reducir} amplitud={4 + (i % 3) * 2} duracion={2.6 + (i % 4) * 0.5} retraso={i * 0.3}>
              {p.f === "c" ? (
                <circle cx={p.x} cy={p.y} r="3.4" fill={p.c} />
              ) : (
                <rect x={p.x} y={p.y} width="8" height="4.6" rx="1.2" fill={p.c} transform={`rotate(${p.r} ${p.x + 4} ${p.y + 2})`} />
              )}
            </Flota>
          ))}
        </g>
      );

    case "explorando":
      return (
        <g>
          <circle cx="73" cy="44" r="15" fill="#fff" fillOpacity="0.28" stroke="var(--e-hondo)" strokeWidth="4.2" />
          <path d="M84 55l12 15" stroke={TINTA} strokeWidth="5.6" strokeLinecap="round" />
          <path d="M65 38q4-4 9-3" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
          <Flota reducir={reducir} amplitud={5} duracion={3.9}>
            <g transform="translate(8 38)">
              <path d="M0 18C-7 9-9 4-9 0a9 9 0 1 1 18 0c0 4-2 9-9 18z" fill="var(--color-coral)" />
              <circle cx="0" cy="0" r="3.4" fill="#fff" />
            </g>
          </Flota>
        </g>
      );
  }
}

export function CompaneroUnidad({etapa,unidad}:{etapa:number;unidad:number}) {
  return <Aguila personaje={COMPANEROS[(etapa+unidad-2)%COMPANEROS.length]} animo="feliz" decorativa tamano={48} className="h-auto w-full"/>;
}

interface PropsEscena {
  dialogo?: Dialogo;
  tipo: TipoEscena;
  personaje: string;
  etapa: number;
  lado: "izq" | "der";
  /** Centro vertical dentro del sendero, en px. */
  y: number;
  /** Para desfasar el vaivén entre escenas. */
  indice: number;
}

export function EscenaAguila({ dialogo, tipo, personaje, etapa, lado, y, indice }: PropsEscena) {
  const reducir = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  // La escena solo se monta cuando se acerca a la pantalla: así no hay decenas de
  // águilas parpadeando fuera de vista.
  const cerca = useInView(ref, { margin: "100px 0px 100px 0px" });
  const principal = indice%4===0 ? personaje : COMPANEROS[(etapa+indice)%COMPANEROS.length];
  const companero = COMPANEROS[(etapa+indice+2)%COMPANEROS.length];
  const pareja = !esActividad(tipo) && (tipo==="conversando" || tipo==="jardin" || tipo==="laboratorio" || indice%3===1);

  return (
    <div
      ref={ref}
      aria-hidden={!dialogo}
      className={unir(
        "pointer-events-none absolute z-[1] aspect-[160/144] w-[min(9.5rem,43%)] sm:w-[min(11rem,42%)] -translate-y-1/2",
        lado === "izq" ? "left-0" : "right-0"
      )}
      style={{ top: y + (dialogo ? 18 : 0) }}
    >
      {cerca && (
        <motion.div
          className="absolute inset-0"
          initial={reducir ? false : { opacity: 0, y: 14, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.div
            className="absolute inset-0"
            animate={reducir ? undefined : { y: [0, -4, 0] }}
            transition={
              reducir ? undefined : { duration: 5.2 + (indice % 3) * 0.7, repeat: Infinity, ease: "easeInOut" }
            }
          >
            {/* Pequeñas islas de paisaje detrás de los personajes. */}
            <div className="absolute inset-x-[5%] bottom-[4%] h-[26%] rounded-[50%] bg-(--e-claro) ring-1 ring-(--e-hondo)/15"/>
            <div className="absolute bottom-[13%] left-[6%] size-[8%] -rotate-45 rounded-full bg-(--e)/70"/>
            <div className="absolute bottom-[18%] right-[8%] h-[12%] w-[5%] rotate-25 rounded-full bg-(--e-hondo)/35"/>
            <div className="absolute left-[8%] top-[12%] size-2 rotate-45 rounded-[2px] bg-(--e)/65"/>
            <div className="absolute right-[11%] top-[19%] size-1.5 rounded-full bg-(--e-hondo)/35"/>
            {esActividad(tipo) ? (
              <ActividadesAve tipo={tipo} personaje={principal} reducir={reducir} izquierda={lado === "der"} />
            ) : (
            <div className={unir("absolute",pareja?"bottom-[5%] left-0 w-[78%]":"inset-0")}>
              <div className="absolute" style={{ left: "12.5%", top: "6.94%", width: "75%" }}>
                <Aguila personaje={principal} animo={ANIMO[tipo]} decorativa className="block h-auto w-full"/>
              </div>
              <svg aria-hidden viewBox="-20 -10 160 144" className="relative block size-full overflow-visible"><Utileria tipo={tipo} reducir={reducir}/></svg>
            </div>
            )}
            {pareja&&<Aguila personaje={companero} animo="feliz" decorativa className="absolute bottom-[6%] right-0 h-auto w-[42%]"/>}
            {dialogo && (
              <div lang="en" className={unir(
                "absolute inset-x-0 flex flex-col gap-1 text-center text-[0.72rem] font-semibold leading-tight text-[#171a45] sm:text-xs",
                pareja ? "bottom-[78%]" : "bottom-full items-center"
              )}>
                <span className={unir("max-w-full rounded-xl bg-white px-2 py-1 shadow-plana", pareja && "self-start rounded-bl-sm")}>
                  {dialogo[0]}
                </span>
                {pareja && (
                  <span className="max-w-full self-end rounded-xl rounded-br-sm bg-white px-2 py-1 shadow-plana">
                    {dialogo[1]}
                  </span>
                )}
              </div>
            )}
            {tipo==="jardin"&&<div className="absolute bottom-[8%] left-[6%] h-[21%] w-[18%]"><div className="absolute inset-x-0 bottom-0 h-1/2 rounded-b-lg bg-[#c18564]"/><div className="absolute bottom-[43%] left-1/2 h-[65%] w-[14%] -translate-x-1/2 rounded bg-[#5a8750]"/><div className="absolute bottom-[65%] left-[15%] h-[36%] w-[44%] rotate-45 rounded-full bg-[#7ebf68]"/><div className="absolute bottom-[85%] right-[10%] h-[36%] w-[44%] -rotate-45 rounded-full bg-[#61a763]"/></div>}
            {tipo==="laboratorio"&&<div className="absolute bottom-[10%] left-[10%] h-[27%] w-[18%] rounded-b-[45%] border-2 border-white bg-gradient-to-t from-[#75d9ce] from-55% to-white/70"><span className="absolute left-1/2 top-[25%] size-1.5 rounded-full bg-white"/></div>}
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
