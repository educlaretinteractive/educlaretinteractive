"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { useAjustesClaret } from "@/lib/configuracion";
import { supabase } from "@/lib/supabase";

type Recorrido = "estudiante" | "docente";
const CLIPS: Record<Recorrido, { id: string; titulo: string; descripcion: string }[]> = {
  estudiante: [
    { id: "camino", titulo: "Tu camino", descripcion: "Abre una sección, responde sus ejercicios y completa las etapas a tu ritmo." },
    { id: "practica", titulo: "Practicar", descripcion: "Elige una habilidad para reforzar lo que has aprendido." },
    { id: "tareas", titulo: "Tus tareas", descripcion: "Consulta las actividades y fechas de entrega de tus docentes." },
    { id: "ranked", titulo: "Ranked", descripcion: "Pon a prueba tus conocimientos de inglés en duelos." },
    { id: "tienda", titulo: "Tienda", descripcion: "Personaliza tu águila con los diamanticos que ganas aprendiendo." },
    { id: "perfil", titulo: "Tu perfil", descripcion: "Consulta tu progreso, experiencia, racha y logros." },
  ],
  docente: [
    { id: "doc-resumen", titulo: "Aprendizaje", descripcion: "Consulta el avance y los resultados de los estudiantes de tu salón." },
    { id: "doc-salones", titulo: "Salones y códigos", descripcion: "Organiza tus clases y genera códigos de acceso." },
    { id: "doc-tareas", titulo: "Asignar tareas", descripcion: "Elige las actividades, los destinatarios y la fecha de entrega." },
    { id: "doc-modulos", titulo: "Módulos", descripcion: "Organiza y crea actividades propias para tus estudiantes." },
    { id: "doc-perfil", titulo: "Tu perfil", descripcion: "Consulta tu cuenta y ajusta tus preferencias." },
  ],
};

export function TutorialInicio({ usuarioId, recorrido = "estudiante" }: { usuarioId: string; recorrido?: Recorrido }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const solicitud = useRef<{ clave: string; promesa: Promise<boolean> } | null>(null);
  const [paso, setPaso] = useState(0);
  const [abierto, setAbierto] = useState(false);
  const [errorVideo, setErrorVideo] = useState(false);
  const [ajustes] = useAjustesClaret();
  const reducir = Boolean(useReducedMotion()) || ajustes.movimiento === "reducido";
  const clips = CLIPS[recorrido];
  const clip = clips[paso] ?? clips[0];
  const clave = "educlaret_tutorial_v2:" + usuarioId + ":" + recorrido;

  useEffect(() => {
    let activo = true;
    function comprobar() {
      try { if (localStorage.getItem(clave)) return; } catch {}
      if (solicitud.current?.clave !== clave) {
        const promesa = Promise.resolve(supabase.rpc("reclamar_tutorial", { p_recorrido: recorrido })).then(({ data, error }) => {
          if (error) throw error;
          return data === true;
        });
        solicitud.current = { clave, promesa };
      }
      const actual = solicitud.current;
      actual.promesa.then(debeMostrar => {
        if (!activo) return;
        try { localStorage.setItem(clave, "1"); } catch {}
        if (debeMostrar) {
          setPaso(0);
          setErrorVideo(false);
          setAbierto(true);
        }
      }).catch(() => {
        if (solicitud.current === actual) solicitud.current = null;
      });
    }
    comprobar();
    window.addEventListener("online", comprobar);
    return () => { activo = false; window.removeEventListener("online", comprobar); };
  }, [clave, recorrido]);

  useEffect(() => {
    if (abierto && dialogo.current && !dialogo.current.open) dialogo.current.showModal();
  }, [abierto]);

  function cerrar() {
    video.current?.pause();
    dialogo.current?.close();
    setAbierto(false);
  }
  function cambiar(siguiente: number) {
    if (siguiente >= clips.length) { cerrar(); return; }
    setErrorVideo(false);
    setPaso(Math.max(0, siguiente));
  }

  return <dialog ref={dialogo} aria-labelledby="tutorial-titulo" onCancel={e => { e.preventDefault(); cerrar(); }}
    className="fixed inset-0 m-auto max-h-[96dvh] w-[calc(100%-1rem)] max-w-[27rem] overflow-y-auto rounded-3xl bg-tarjeta p-3 text-tinta shadow-alta backdrop:bg-black/65 sm:p-4">
    {abierto && <>
      <div className="flex gap-1" aria-hidden="true">
        {clips.map((c, i) => <span key={c.id} className={"h-1.5 flex-1 rounded-full " + (i <= paso ? "bg-cobalto" : "bg-papel-hondo")}/>)}
      </div>
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-tinta-suave">Clip {paso + 1} de {clips.length}</p>
          <h2 id="tutorial-titulo" className="font-display text-lg font-bold" aria-live="polite">{clip.titulo}</h2>
        </div>
        <button type="button" onClick={cerrar} className="min-h-11 shrink-0 px-2 text-sm font-semibold underline">Omitir</button>
      </div>
      {errorVideo ? <div role="status" className="grid min-h-36 place-items-center rounded-2xl bg-papel p-5 text-center">No se pudo cargar el video. {clip.descripcion}</div> :
        <video ref={video} key={clip.id} className="mx-auto block aspect-[9/16] max-h-[67dvh] w-full rounded-2xl bg-[#151925] object-contain"
          src={"/tutorial/" + clip.id + ".mp4"} aria-label={clip.titulo + ". " + clip.descripcion}
          autoPlay={!reducir} muted playsInline controls preload="metadata"
          onEnded={() => { if (!reducir && paso < clips.length - 1) cambiar(paso + 1); }} onError={() => setErrorVideo(true)} />}
      <p className="px-1 pt-2 text-sm leading-snug text-tinta-suave">{clip.descripcion}</p>
      <div className="mt-2 flex gap-2">
        <button type="button" disabled={paso === 0} onClick={() => cambiar(paso - 1)} className="min-h-11 flex-1 rounded-xl border border-linea px-3 py-2 text-sm font-bold disabled:opacity-35">Anterior</button>
        <button type="button" onClick={() => cambiar(paso + 1)} className="min-h-11 flex-[2] rounded-xl bg-cobalto px-3 py-2 text-sm font-bold text-white">{paso === clips.length - 1 ? "Empezar" : "Siguiente"}</button>
      </div>
    </>}
  </dialog>;
}
