"use client";

import { useCallback, useSyncExternalStore } from "react";

type Listener = () => void;

const oyentes = new Map<string, Set<Listener>>();
const PRIVADAS = new Set(["educlaret_etapa_desbloqueada","educlaret_secciones_completadas","educlaret_ranked_estado","educlaret_personaje_id"]);
let cuenta: string|null = null;
export const cuentaAlmacenActual=()=>cuenta;
export function fijarCuentaAlmacen(id:string|null) {
  if(cuenta===id)return;
  cuenta=id;
  PRIVADAS.forEach(notificar);
}
function claveFisica(clave:string) {
  return PRIVADAS.has(clave)?(cuenta?clave+":"+cuenta:null):clave;
}
export function leerAlmacenRaw(clave:string):string|null {
  const fisica=claveFisica(clave);
  try{return typeof window!=="undefined"&&fisica?window.localStorage.getItem(fisica):null;}catch{return null;}
}
const cache = new Map<string, { raw: string | null; valor: unknown }>();

function suscribir(clave: string, cb: Listener) {
  let conjunto = oyentes.get(clave);
  if (!conjunto) {
    conjunto = new Set<Listener>();
    oyentes.set(clave, conjunto);
  }
  conjunto.add(cb);
  return () => {
    conjunto?.delete(cb);
    if (conjunto?.size === 0) oyentes.delete(clave);
  };
}

function notificar(clave: string) {
  oyentes.get(clave)?.forEach((cb) => cb());
}

function leer<T>(clave: string, fallback: T, parsear: (raw: string) => T): T {
  if (typeof window === "undefined") return fallback;
  const fisica=claveFisica(clave);
  if(!fisica)return fallback;
  const raw = leerAlmacenRaw(clave);
  const previo = cache.get(fisica);
  if (previo && previo.raw === raw) return previo.valor as T;

  let valor = fallback;
  if (raw !== null) {
    try {
      valor = parsear(raw);
    } catch {
      valor = fallback;
    }
  }
  cache.set(fisica, { raw, valor });
  return valor;
}

export function escribirAlmacen<T>(clave: string, valor: T) {
  if (typeof window === "undefined") return;
  const fisica=claveFisica(clave);
  if(!fisica)return;
  const raw = JSON.stringify(valor);
  try{window.localStorage.setItem(fisica, raw);}catch{return;}
  cache.set(fisica, { raw, valor });
  notificar(clave);
}

export function useAlmacen<T>(
  clave: string,
  fallback: T,
  parsear: (raw: string) => T
): readonly [T, (valor: T) => void] {
  const obtenerSnapshot = useCallback(() => leer(clave, fallback, parsear), [clave, fallback, parsear]);
  const obtenerServidor = useCallback(() => fallback, [fallback]);
  const propietario=cuenta;
  const guardar = useCallback((valor: T) => {if(!PRIVADAS.has(clave)||cuenta===propietario)escribirAlmacen(clave, valor);}, [clave,propietario]);

  const valor = useSyncExternalStore(
    (cb) => suscribir(clave, cb),
    obtenerSnapshot,
    obtenerServidor
  );

  return [valor, guardar] as const;
}


if(typeof window!=="undefined")window.addEventListener("storage",e=>{
  if(!e.key)return;
  for(const k of oyentes.keys())if(claveFisica(k)===e.key)notificar(k);
});
