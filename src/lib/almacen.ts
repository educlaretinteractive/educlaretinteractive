"use client";

import { useCallback, useSyncExternalStore } from "react";

type Listener = () => void;

const oyentes = new Map<string, Set<Listener>>();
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
  const raw = window.localStorage.getItem(clave);
  const previo = cache.get(clave);
  if (previo && previo.raw === raw) return previo.valor as T;

  let valor = fallback;
  if (raw !== null) {
    try {
      valor = parsear(raw);
    } catch {
      valor = fallback;
    }
  }
  cache.set(clave, { raw, valor });
  return valor;
}

export function escribirAlmacen<T>(clave: string, valor: T) {
  if (typeof window === "undefined") return;
  const raw = JSON.stringify(valor);
  window.localStorage.setItem(clave, raw);
  cache.set(clave, { raw, valor });
  notificar(clave);
}

export function useAlmacen<T>(
  clave: string,
  fallback: T,
  parsear: (raw: string) => T
): readonly [T, (valor: T) => void] {
  const obtenerSnapshot = useCallback(() => leer(clave, fallback, parsear), [clave, fallback, parsear]);
  const obtenerServidor = useCallback(() => fallback, [fallback]);
  const guardar = useCallback((valor: T) => escribirAlmacen(clave, valor), [clave]);

  const valor = useSyncExternalStore(
    (cb) => suscribir(clave, cb),
    obtenerSnapshot,
    obtenerServidor
  );

  return [valor, guardar] as const;
}
