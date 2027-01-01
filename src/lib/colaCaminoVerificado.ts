"use client";
import {supabase} from "./supabase";
type Respuesta={posicion:number;respuesta:string|null};
export type NotaCamino={posicion:number;nota:-1|0|1};
const pref="educlaret_camino_proof_v1:";
const memoria=new Map<string,Respuesta[]>();
const activos=new Map<string,Promise<boolean>>();
const clave=(u:string,s:string,m:number)=>pref+u+":"+s+":"+m;
function leer(k:string):Respuesta[]{
 if(memoria.has(k))return memoria.get(k)!;
 try {const raw=localStorage.getItem(k);if(raw)return JSON.parse(raw) as Respuesta[];}catch{}
 return memoria.get(k)??[];
}
function escribir(k:string,r:Respuesta[]){
 try{if(r.length)localStorage.setItem(k,JSON.stringify(r));else localStorage.removeItem(k);memoria.delete(k);}catch{memoria.set(k,r);}
}
export function anotarRespuestaVerificable(u:string,s:string,m:number,posicion:number,respuesta:string|null){
 const k=clave(u,s,m);const r=leer(k);
 if(!r.some(x=>x.posicion===posicion))escribir(k,[...r,{posicion,respuesta}]);
 void sincronizarCamino(u,s,m);
}
export function sincronizarCamino(u:string,s:string,m:number):Promise<boolean>{
 const k=clave(u,s,m);const previa=activos.get(k);if(previa)return previa;
 const trabajo=(async()=>{
  try{
   while(true){
    const r=leer(k);if(!r.length)return true;
    const {data:{session}}=await supabase.auth.getSession();if(session?.user.id!==u)return false;
    const {data,error}=await supabase.functions.invoke("calificar-camino",{body:{usuario:u,seccion:s,semilla:m,respuestas:r.slice(0,16)}});
    if(error||!data?.ok||!Array.isArray(data.notas))return false;
    const recibidas=new Set<number>(data.notas.map((n:NotaCamino)=>n.posicion));
    if(!r.some(x=>recibidas.has(x.posicion)))return false;
    escribir(k,leer(k).filter(x=>!recibidas.has(x.posicion)));
   }
  }catch{return false;}
 })().finally(()=>activos.delete(k));
 activos.set(k,trabajo);return trabajo;
}
export async function notasCamino(u:string,s:string,m:number):Promise<NotaCamino[]|null>{
 if(!await sincronizarCamino(u,s,m))return null;
 const {data:{session}}=await supabase.auth.getSession();if(session?.user.id!==u)return null;
 const {data,error}=await supabase.rpc("camino_estado_verificado",{p_seccion:s,p_semilla:m});
 return error||!Array.isArray(data)?null:data;
}
export async function sincronizarTodasCamino(u:string){
 const ks=new Set(memoria.keys());try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k)ks.add(k);}}catch{}
 for(const k of ks){if(!k.startsWith(pref+u+":"))continue;const [s,m]=k.slice((pref+u+":").length).split(":");if(s&&Number.isSafeInteger(Number(m)))await sincronizarCamino(u,s,Number(m));}
}
