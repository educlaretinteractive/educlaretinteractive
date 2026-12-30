-- Retire compatibility write endpoints after the v2 client is in production.
revoke execute on function public.comprar_item_tienda(text) from public,anon,authenticated;
revoke execute on function public.responder_tarea_practica(uuid,text,text,boolean) from public,anon,authenticated;
revoke execute on function public.registrar_respuesta_practica(text,text,boolean) from public,anon,authenticated;
