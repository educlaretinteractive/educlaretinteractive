import { obtenerSeccion, esRespuestaCorrecta, prepararIntento, versionDeSemilla, validarBanco } from './grader.js';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store' };
const json = (value: unknown, status=200) => new Response(JSON.stringify(value), {status,headers:{...cors,'Content-Type':'application/json'}});
Deno.serve(async(req: Request)=>{
 if(req.method==='OPTIONS') return new Response(null,{status:204,headers:cors});
 if(req.method!=='POST') return json({ok:false},405);
 const token=req.headers.get('Authorization');
 const url=Deno.env.get('SUPABASE_URL'), anon=Deno.env.get('SUPABASE_ANON_KEY'), service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!token?.startsWith('Bearer ')) return json({ok:false},401);
 if(!url||!anon||!service) return json({ok:false},503);
 try {
  const auth=await fetch(url+'/auth/v1/user',{headers:{apikey:anon,Authorization:token}});
  if(!auth.ok) return json({ok:false},401);
  const user=await auth.json();
  if(Number(req.headers.get('content-length')??0)>512000) return json({ok:false},413);
  const raw=await req.text();if(raw.length>256000)return json({ok:false},413);
  let b;try{b=JSON.parse(raw)}catch{return json({ok:false},400);}
  if(!b||b.usuario!==user.id||typeof b.seccion!=='string'||!/^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$/.test(b.seccion)||!Number.isSafeInteger(b.semilla)||b.semilla<0||!Array.isArray(b.respuestas)||b.respuestas.length<1||b.respuestas.length>16)return json({ok:false},400);
  const sec=obtenerSeccion(b.seccion);if(!sec)return json({ok:false},400);
  const version=versionDeSemilla(b.semilla);
  let banco;
  const headers={apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'};
  if(version!==null){
   const result=await fetch(url+'/rest/v1/curso_versiones?select=ejercicios&id=eq.'+version+'&seccion_id=eq.'+b.seccion,{headers});
   if(!result.ok)return json({ok:false},503);
   const rows=await result.json();if(rows.length!==1||validarBanco(rows[0].ejercicios))return json({ok:false},400);
   banco=rows[0].ejercicios;
  }else if(b.semilla>=12147483648)return json({ok:false},400);
  const ejercicios=prepararIntento(sec,b.semilla,banco);
  if(ejercicios.length!==16)return json({ok:false},400);
  const vistos=new Set<number>();const notas=[];
  for(const r of b.respuestas){
   if(!r||!Number.isInteger(r.posicion)||r.posicion<0||r.posicion>=16||vistos.has(r.posicion))return json({ok:false},400);
   vistos.add(r.posicion); const e=ejercicios[r.posicion];
   if(r.respuesta===null){if(!e.saltable)return json({ok:false},400);notas.push({posicion:r.posicion,nota:-1});}
   else {if(typeof r.respuesta!=='string'||!r.respuesta.trim()||r.respuesta.length>16000)return json({ok:false},400);notas.push({posicion:r.posicion,nota:esRespuestaCorrecta(e,r.respuesta)?1:0});}
  }
  const result=await fetch(url+'/rest/v1/rpc/camino_guardar_verificado',{method:'POST',headers,body:JSON.stringify({p_usuario:user.id,p_seccion:b.seccion,p_semilla:b.semilla,p_notas:notas})});
  if(!result.ok)return json({ok:false},400);
  return json({ok:true,notas:await result.json()});
 }catch{return json({ok:false},503);}
});
