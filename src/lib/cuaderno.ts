"use client";
import { supabase } from "./supabase";
import type { EjercicioExtendido } from "./contenidoExtendido";
export type RespuestaCamino = {
 usuario_id:string; seccion_id:string; semilla:number; posicion:number;
 ejercicio:EjercicioExtendido; resultado:"correcta"|"incorrecta"|"omitida"; respuesta:string|null;
};
export type EntradaCuaderno = RespuestaCamino & {fecha:string;revisiones:number;proximo_repaso:string};
const clave=(id:string)=>"educlaret_respuestas_pendientes:"+id;
const llave=(r:RespuestaCamino)=>[r.seccion_id,r.semilla,r.posicion].join(":");
function leer(id:string):RespuestaCamino[]{try{return JSON.parse(localStorage.getItem(clave(id))??"[]") as RespuestaCamino[];}catch{return [];}}
function escribir(id:string,r:RespuestaCamino[]){try{localStorage.setItem(clave(id),JSON.stringify(r));return true;}catch{return false;}}
let cola:Promise<unknown>=Promise.resolve();
export function sincronizarRespuestas(id:string):Promise<boolean>{
 const tarea=cola.then(async()=>{
  const {data:{session}}=await supabase.auth.getSession(); if(session?.user.id!==id)return false;
  for(let n=0;n<10;n++){
   const lote=leer(id).filter(r=>r.usuario_id===id).slice(0,100);
   if(!lote.length)return true;
   const {error}=await supabase.from("respuestas_camino").upsert(lote,{onConflict:"usuario_id,seccion_id,semilla,posicion",ignoreDuplicates:true});
   if(error)return false;
   const enviadas=new Set(lote.map(llave));if(!escribir(id,leer(id).filter(r=>!enviadas.has(llave(r)))))return false;
  }
  return leer(id).length===0;
 }).catch(()=>false);cola=tarea;return tarea;
}
export async function registrarRespuestaCamino(r:RespuestaCamino){
 const pendientes=leer(r.usuario_id);if(!pendientes.some(x=>llave(x)===llave(r)))pendientes.push(r);
 if(escribir(r.usuario_id,pendientes))return sincronizarRespuestas(r.usuario_id);
 const {data:{session}}=await supabase.auth.getSession();if(session?.user.id!==r.usuario_id)return false;
 const {error}=await supabase.from("respuestas_camino").upsert(r,{onConflict:"usuario_id,seccion_id,semilla,posicion",ignoreDuplicates:true});return !error;
}
export const PAGINA_CUADERNO=30;
export async function consultarCuaderno(id:string,pagina=0){
 await sincronizarRespuestas(id);
 const {data:{session}}=await supabase.auth.getSession();if(session?.user.id!==id)throw new Error("Sesión cambiada");
 const inicio=pagina*PAGINA_CUADERNO;
 const {data,error,count}=await supabase.from("respuestas_camino").select("*",{count:"exact"}).eq("usuario_id",id).eq("resultado","incorrecta").order("proximo_repaso").order("seccion_id").order("semilla").order("posicion").range(inicio,inicio+PAGINA_CUADERNO-1);
 if(error)throw error;return {filas:(data??[]) as EntradaCuaderno[],total:count??0};
}
export async function registrarRepaso(r:EntradaCuaderno,correcta:boolean){
 const revisiones=correcta?Math.min(1000,r.revisiones+1):0;
 const dias=correcta?[1,3,7,14][Math.min(3,revisiones-1)]:0;
 const proximo_repaso=new Date(Date.now()+dias*86400000).toISOString();
 const {error}=await supabase.from("respuestas_camino").update({revisiones,proximo_repaso}).eq("usuario_id",r.usuario_id).eq("seccion_id",r.seccion_id).eq("semilla",r.semilla).eq("posicion",r.posicion).select("posicion").single();
 if(error)throw error;return {...r,revisiones,proximo_repaso};
}

