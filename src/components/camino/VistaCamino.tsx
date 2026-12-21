"use client";

import { use, useCallback, useMemo, useState } from "react";
import { browser } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { EnlaceJuegos } from "../Juegos";
import { Cuaderno } from "./Cuaderno";
import { Diagnostico } from "./Diagnostico";
import { TutorialInicio } from "./TutorialInicio";
import { Bitacora } from "./Bitacora";
import { CieloCamino } from "./CieloCamino";
import { IndicadorMovil, RielEtapas } from "./RielEtapas";
import { TramoEtapa } from "./TramoEtapa";
import { construirCamino, etapaEnFoco } from "@/lib/camino";
import { useAjustesClaret } from "@/lib/configuracion";
import { obtenerSeccion } from "@/lib/contenidoExtendido";
import { sincronizarSeccionesPendientes } from "@/lib/leccion";
import { mensajeMotivacional } from "@/lib/motivacion";
import { useAvatarId, useEtapaDesbloqueada } from "@/lib/progreso";
import { rachaVigente } from "@/lib/racha";
import { ahoraMs } from "@/lib/ranked";
import { refrescarResumen, useResumenEstudiante } from "@/lib/resumen";
import { estiloEtapa, tintaEtapa } from "@/lib/tema";
import { useSeccionesCompletadas } from "@/lib/useCompletadas";
import { refrescarPerfil, usePerfil } from "@/lib/usePerfil";

function saludoPorHora(hora: number) {
  if (hora < 12) return "Buenos días";
  if (hora < 19) return "Buenas tardes";
  return "Buenas noches";
}

export function VistaCamino() {
  use(browser("La sesión y el progreso del estudiante viven en el navegador."));
  const { perfil, cargando } = usePerfil("estudiante");
  const { resumen, cargando: cargandoResumen } = useResumenEstudiante(perfil?.id);
  const [etapaDesbloqueada] = useEtapaDesbloqueada();
  const [avatarId] = useAvatarId();
  const [ajustes] = useAjustesClaret();
  const { completadas, pendientes, hayLocales } = useSeccionesCompletadas(perfil?.id, resumen.secciones);
  const reducir = useReducedMotion();
  const [vista, setVista] = useState({ etapa: 0, unidad: 1 });
  const [, setVersionCola] = useState(0);

  const camino = useMemo(
    () => construirCamino(completadas, etapaDesbloqueada, resumen.secciones),
    [completadas, etapaDesbloqueada, resumen.secciones]
  );

  const alVerse = useCallback((etapa: number, unidad: number) => {
    setVista((v) => (v.etapa === etapa && v.unidad === unidad ? v : { etapa, unidad }));
  }, []);

  const reintentar = useCallback(() => {
    if (!perfil) return;
    void sincronizarSeccionesPendientes(perfil.id).then(() => {
      void refrescarResumen();
      void refrescarPerfil();
      setVersionCola((v) => v + 1);
    });
  }, [perfil]);

  if (cargando || !perfil || (cargandoResumen && !hayLocales)) {
    return <PantallaCarga />;
  }

  const racha = rachaVigente(perfil, ahoraMs());
  const foco = etapaEnFoco(camino);
  const etapaActiva = vista.etapa || foco.numero;
  const enCurso = resumen.leccionEnCurso;
  const seccionEnCurso = enCurso ? obtenerSeccion(enCurso.seccionId) : undefined;
  const siguiente = seccionEnCurso ?? foco.actual;
  const etapaSiguiente = siguiente?.etapaNumero ?? foco.numero;
  const nombre = perfil.nombre_completo.trim().split(/\s+/)[0] || "estudiante";
  const ahora = new Date();
  const temaRepaso = Object.values(resumen.secciones).filter(x => x.total > 0 && x.mejor / x.total < .7).sort((a,b) => a.mejor/a.total - b.mejor/b.total)[0];
  const repaso = temaRepaso && obtenerSeccion(temaRepaso.id);
  const titular = seccionEnCurso
    ? "Tu lección te está esperando."
    : foco.numero === 1 && foco.completadas === 0
      ? "Empieza hoy tu camino en inglés."
      : `Vas por la etapa ${foco.numero}.`;

  return (
    <div className="relative">
      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10"
        initial={false}
        animate={{ backgroundColor: tintaEtapa(etapaActiva).claro }}
        transition={{ duration: reducir ? 0 : 0.9, ease: "easeOut" }}
      />
      <CieloCamino etapa={etapaActiva} />

      <div className="relative z-[1] mx-auto grid grid-cols-1 max-w-[92rem] gap-x-10 gap-y-10 px-4 pb-24 pt-6 sm:px-8 lg:grid-cols-[3.25rem_minmax(0,1fr)_minmax(19rem,22rem)] lg:pt-10 xl:gap-x-16">
        <div className="hidden lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:block">
          <RielEtapas camino={camino} activa={etapaActiva} unidad={vista.unidad} />
        </div>

        <header className="relative lg:col-start-2 lg:row-start-1" style={estiloEtapa(etapaSiguiente)}>
          <p className="font-display text-[1.05rem] font-medium text-tinta-suave">
            {saludoPorHora(ahora.getHours())}, {nombre}.
          </p>
          <h1 className="ancho-80 mt-1 max-w-[13ch] text-[clamp(2.32rem,4.44vw,3.4rem)] font-semibold leading-[1.02]">
            {titular}
          </h1>
          {ajustes.mensajes && (
            <p className="mt-3 max-w-[34rem] text-[1.02rem] text-tinta-suave">
              {mensajeMotivacional(perfil.xp_total + ahora.getDate())}
            </p>
          )}

          {siguiente && (
            <div className="relative mt-8 flex flex-col sm:flex-row sm:items-end">
              <div className="relative z-[1] flex-1 rounded-3xl bg-(--e) p-6 text-(--e-texto) shadow-suave sm:p-8">
                <p className="numeros rotulo relative z-[2] opacity-75">
                  {enCurso
                    ? enCurso.indice >= 16 ? "Resultado pendiente" : `Pregunta ${enCurso.indice + 1} de 16, con ${enCurso.vidas} vidas`
                    : `Sección ${siguiente.numero} de la etapa ${siguiente.etapaNumero}`}
                </p>
                <h2 className="ancho-85 relative z-[2] mt-1 text-[clamp(1.4rem,2.16vw,2rem)] font-semibold">
                  {siguiente.titulo}
                </h2>
                <p className="relative z-[2] mt-1 opacity-85">{siguiente.tema}</p>
                <EnlaceBoton
                  href={`/seccion/${siguiente.id}`}
                  tono="tinta"
                  tamano="lg"
                  icono="play"
                  className="relative z-[2] mt-6"
                >
                  {enCurso ? "Seguir donde ibas" : "Empezar ahora"}
                </EnlaceBoton>
              </div>
              <Aguila
                personaje={avatarId}
                tamano={168}
                flotando
                animo="feliz"
                decorativa
                className="relative z-[2] -mt-20 self-end sm:-mb-8 sm:-ml-16 sm:mt-0"
              />
            </div>
          )}

          {repaso && temaRepaso && !enCurso && <section className="mt-5 rounded-2xl bg-tarjeta p-4 shadow-plana">
            <p className="font-semibold">Repaso recomendado: {repaso.tema}</p>
            <p className="text-sm text-tinta-suave">Tu mejor resultado fue {temaRepaso.mejor} de {temaRepaso.total}. Puedes reforzarlo antes de continuar.</p>
            <EnlaceBoton href={`/seccion/${repaso.id}`} tono="papel" tamano="sm" className="mt-3">Repasar tema</EnlaceBoton>
          </section>}
          <div className="mt-4 flex flex-wrap gap-3"><EnlaceBoton href="/tareas" tono="papel" tamano="sm">Mis tareas</EnlaceBoton><a href="#cuaderno" className="rounded-xl bg-tarjeta px-4 py-2 font-semibold shadow-plana">Repasar mis errores</a></div>
          <Cuaderno usuarioId={perfil.id} />
          <Diagnostico />
          <TutorialInicio usuarioId={perfil.id} />
          <a href={`#etapa-${etapaSiguiente}`} className="mt-4 inline-block underline text-sm font-semibold">Ir a mi etapa en el camino</a>
          <ul className="mt-6 flex flex-wrap gap-2 lg:hidden" aria-label="Hoy">
            <li className="numeros inline-flex items-center gap-1.5 rounded-full bg-tarjeta px-3 py-1.5 text-[0.9rem] font-semibold shadow-plana">
              <span aria-hidden className="h-1.5 w-8 overflow-hidden rounded-full bg-sol-claro"><span className="block h-full rounded-full bg-sol" style={{width: Math.min(100, 100 * resumen.xpHoy / Math.max(1, resumen.metaDiariaXp)) + "%"}} /></span>
              {resumen.xpHoy}/{resumen.metaDiariaXp} XP hoy
            </li>
            <li className="numeros inline-flex items-center gap-1.5 rounded-full bg-tarjeta px-3 py-1.5 text-[0.9rem] font-semibold shadow-plana">
              <Icono nombre="fuego" tamano={16} className="text-coral-hondo" />
              Racha: {racha} {racha === 1 ? "día" : "días"}
            </li>
            <li className="numeros inline-flex items-center gap-1.5 rounded-full bg-tarjeta px-3 py-1.5 text-[0.9rem] font-semibold shadow-plana">
              <Icono nombre="diamante" tamano={16} className="text-turquesa-hondo" />
              {perfil.diamanticos} diamanticos
            </li>
            <li>
              <EnlaceJuegos className="inline-flex items-center gap-1.5 rounded-full bg-tinta px-3 py-1.5 text-[0.9rem] font-semibold text-white shadow-plana">
                <Icono nombre="play" tamano={16} />
                Juegos
              </EnlaceJuegos>
            </li>
          </ul>
        </header>

        <aside aria-label="Bitácora" className="order-last lg:order-none lg:col-start-3 lg:row-span-2 lg:row-start-1">
          <div className="lg:sticky lg:top-8 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto lg:pb-6 lg:[scrollbar-width:none]">
            <Bitacora
              perfil={perfil}
              racha={racha}
              resumen={resumen}
              pendientes={pendientes.length}
              alReintentar={reintentar}
            />
          </div>
        </aside>

        <div className="lg:col-start-2 lg:row-start-2">
          <IndicadorMovil camino={camino} activa={etapaActiva} unidad={vista.unidad} />
          {camino.map((etapa) => (
            <TramoEtapa
              key={etapa.numero}
              etapa={etapa}
              mejores={resumen.secciones}
              leccionEnCurso={enCurso}
              avatarId={avatarId}
              alVerse={alVerse}
            />
          ))}
          <div className="mt-16 flex items-end gap-4 border-t border-tinta/10 pt-8">
            <Aguila personaje={avatarId} tamano={92} animo="celebra" decorativa />
            <p className="pb-2 font-display text-lg font-medium text-tinta-suave">
              Aquí termina el camino: ocho etapas, 400 secciones, del primer saludo a los matices del inglés.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
