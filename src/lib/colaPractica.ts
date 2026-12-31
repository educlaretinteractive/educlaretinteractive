"use client";

import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { ItemPractica } from "./practicaHabilidades";

type Envio = { id: string; usuario: string; habilidad: string; item: string; correcta: boolean; respuesta: string; creado: number };
type Estado = { pendientes: number; sinPersistir: number; antiguas: number };
const prefijo = "educlaret:practica-envio:v2:";
const evento = "educlaret-practica-cola";
const memoria = new Map<string, Envio>();
const antiguas = new Map<string, number>();
const sincronizando = new Map<string, Promise<void>>();
const clave = (e: Envio) => prefijo + e.usuario + ":" + e.id;

function emitir() { window.dispatchEvent(new Event(evento)); }
function leer(usuario: string): Envio[] {
  const entradas = new Map<string, Envio>();
  const inicio = prefijo + usuario + ":";
  const noVerificables: string[] = [];
  try {
    for (let i=0;i<localStorage.length;i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith(inicio)) continue;
      try {
        const e = JSON.parse(localStorage.getItem(k) || "null") as Envio|null;
        if (e && e.usuario===usuario && clave(e)===k && typeof e.correcta==="boolean") {
          if (typeof e.respuesta==="string" && e.respuesta.trim()) entradas.set(k,e);
          else noVerificables.push(k);
        }
      } catch { /* una entrada dañada no impide leer las demás */ }
    }
  for(const k of noVerificables) { localStorage.removeItem(k); antiguas.set(usuario,(antiguas.get(usuario)??0)+1); }
  } catch { /* almacenamiento no disponible */ }
  for (const [k,e] of memoria) if (e.usuario===usuario) entradas.set(k,e);
  return [...entradas.values()].sort((a,b)=>a.creado-b.creado);
}
function estado(usuario: string): Estado {
  return { pendientes:leer(usuario).length, sinPersistir:[...memoria.values()].filter(e=>e.usuario===usuario).length, antiguas:antiguas.get(usuario)??0 };
}
function retirar(e: Envio) {
  const k=clave(e);
  memoria.delete(k);
  try { localStorage.removeItem(k); } catch { emitir(); return false; }
  emitir();
  return true;
}

export function encolarRespuestaPractica(usuario: string,item: ItemPractica,correcta: boolean,respuesta?:string) {
  if (!respuesta?.trim()) return;
  const e:Envio={id:crypto.randomUUID(),usuario,habilidad:item.habilidad,item:item.id,correcta,respuesta,creado:Date.now()};
  const k=clave(e);
  try { localStorage.setItem(k, JSON.stringify(e)); }
  catch { memoria.set(k,e); }
  emitir();
  void sincronizarPractica(usuario);
}

export function sincronizarPractica(usuario: string): Promise<void> {
  if (!usuario) return Promise.resolve();
  const existente=sincronizando.get(usuario);
  if (existente) return existente;
  const tarea=(async()=>{
    while (true) {
      const e=leer(usuario)[0];
      if (!e) return;
      try {
        const {data:{session},error:authError}=await supabase.auth.getSession();
        if (authError || session?.user.id!==usuario) return;
        const {data,error}=await supabase.functions.invoke("calificar-practica", {body:{usuario,envio:e.id,habilidad:e.habilidad,item:e.item,respuesta:e.respuesta}});
        if (error || data?.ok!==true) return;
        if (!retirar(e)) return;
      } catch { return; }
    }
  })();
  sincronizando.set(usuario,tarea);
  void tarea.finally(()=>{ if(sincronizando.get(usuario)===tarea)sincronizando.delete(usuario); });
  return tarea;
}

/** El layout reintenta aun cuando se navega fuera de Práctica. */
export function useSincronizacionPractica(usuario?: string) {
  useEffect(()=>{
    if (!usuario) return;
    const sync=()=>{void sincronizarPractica(usuario);};
    sync();
    const timer=window.setInterval(sync,8000);
    window.addEventListener("online",sync);
    window.addEventListener("focus",sync);
    return ()=>{window.clearInterval(timer);window.removeEventListener("online",sync);window.removeEventListener("focus",sync);};
  },[usuario]);
}
export function useColaPractica(usuario?: string): Estado {
  const [actual,setActual]=useState<Estado>({pendientes:0,sinPersistir:0,antiguas:0});
  useEffect(()=>{
    const actualizar=()=>setActual(usuario?estado(usuario):{pendientes:0,sinPersistir:0,antiguas:0});
    actualizar();
    window.addEventListener(evento,actualizar);
    window.addEventListener("storage",actualizar);
    return ()=>{window.removeEventListener(evento,actualizar);window.removeEventListener("storage",actualizar);};
  },[usuario]);
  return actual;
}
