import { itemPorId, corregir } from './grader.js';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store' };
const json = (value: unknown, status=200) => new Response(JSON.stringify(value), {status,headers:{...cors,'Content-Type':'application/json'}});
const uuid = (v: unknown): v is string => typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
Deno.serve(async(req: Request)=>{
 if(req.method==='OPTIONS') return new Response(null,{status:204,headers:cors});
 if(req.method!=='POST') return json({ok:false},405);
 const token=req.headers.get('Authorization');
 if(!token?.startsWith('Bearer ')) return json({ok:false},401);
 const url=Deno.env.get('SUPABASE_URL'); const anon=Deno.env.get('SUPABASE_ANON_KEY'); const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!url||!anon||!service) return json({ok:false},503);
 try {
  const auth=await fetch(`${url}/auth/v1/user`,{headers:{apikey:anon,Authorization:token}});
  if(!auth.ok) return json({ok:false},401);
  const user=await auth.json(); if(!uuid(user.id)) return json({ok:false},401);
  if(Number(req.headers.get('content-length')??0)>8192) return json({ok:false},413);
  const raw=await req.text(); if(raw.length>8192) return json({ok:false},413);
  let body;try{body=JSON.parse(raw)}catch{return json({ok:false},400)};
  if(!body || !uuid(body.envio) || body.usuario!==user.id || (body.tarea!=null&&!uuid(body.tarea)) || !['listening','reading','writing','speaking','gramatica'].includes(body.habilidad) || typeof body.item!=='string' || !/^[a-z0-9:_-]{3,60}$/.test(body.item) || typeof body.respuesta!=='string' || !body.respuesta.trim() || body.respuesta.length>2000) return json({ok:false,error:'Respuesta no válida'});
  const item=itemPorId(body.habilidad,body.item);
  if(!item || item.habilidad!==body.habilidad) return json({ok:false,error:'Ejercicio no disponible'});
  const correcta=corregir(item,body.respuesta).correcta;
  const result=await fetch(`${url}/rest/v1/rpc/registrar_practica_verificada`,{method:'POST',headers:{apikey:service,Authorization:`Bearer ${service}`,'Content-Type':'application/json'},body:JSON.stringify({p_usuario:user.id,p_envio:body.envio,p_tarea:body.tarea??null,p_habilidad:item.habilidad,p_item_id:item.id,p_correcta:correcta})});
  if(!result.ok){const err=await result.json().catch(()=>({}));return json({ok:false,error:err.message==='Tarea vencida'?'Tarea vencida':'No se pudo guardar la respuesta'});}
  return json({ok:true,correcta});
 } catch {return json({ok:false},503);}
});
