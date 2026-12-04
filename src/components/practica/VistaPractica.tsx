"use client";

import { use, useEffect, useMemo, useState } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { Boton, EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { useAjustesClaret } from "@/lib/configuracion";
import { obtenerSeccion } from "@/lib/contenidoExtendido";
import { DICTADOS } from "@/lib/dictados";
import { crearPrng, estrellasPorAciertos, leerEnVozAlta, mezclar, nuevaSemilla } from "@/lib/leccion";
import { formatearLimite, listarModulos, tareasDeLaSemana } from "@/lib/modulos";
import { useAvatarId } from "@/lib/progreso";
import { useResumenEstudiante } from "@/lib/resumen";
import { reproducirAcierto, reproducirError } from "@/lib/sonido";
import { estiloEtapa, unir } from "@/lib/tema";
import { ETIQUETA_DIFICULTAD, type Modulo } from "@/lib/types";
import { usePerfil } from "@/lib/usePerfil";

export function VistaPractica() {
  use(browser("La práctica usa la sesión, el audio y el progreso del navegador."));
  const { perfil, cargando } = usePerfil("estudiante");
  const { resumen } = useResumenEstudiante(perfil?.id);
  const [avatarId] = useAvatarId();
  const [ajustes] = useAjustesClaret();

  if (cargando || !perfil) return <PantallaCarga texto="Preparando la práctica" />;

  return (
    <div className="mx-auto max-w-[88rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
      <header className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-end">
        <h1 className="ancho-80 text-[clamp(2.8rem,6.6vw,5.2rem)] font-extrabold leading-[0.9]">Practica a tu ritmo.</h1>
        <p className="text-[1.1rem] text-tinta-suave">
          Entrena el oído, repasa las secciones que más te costaron o resuelve lo que dejó tu docente.
        </p>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
        {ajustes.audio ? (
          <EntrenaOido avatarId={avatarId} />
        ) : (
          <section className="rounded-[2.2rem] bg-menta-claro p-7 sm:p-9">
            <h2 className="ancho-85 text-[clamp(1.8rem,3.4vw,2.5rem)] font-extrabold">Los ejercicios de audio están apagados.</h2>
            <p className="mt-2 max-w-md text-[1.05rem]">
              Puedes volver a encenderlos en tu perfil, en la parte de ajustes.
            </p>
            <EnlaceBoton href="/perfil#ajustes" tono="menta" className="mt-5" icono="volumen">
              Ir a ajustes
            </EnlaceBoton>
          </section>
        )}
        <DelDocente />
      </div>

      <Repaso secciones={resumen.secciones} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Oído: escuchar una frase y elegir su traducción
// ─────────────────────────────────────────────────────────────

function EntrenaOido({ avatarId }: { avatarId: string }) {
  const reducir = useReducedMotion();
  const [ajustes] = useAjustesClaret();
  const [orden, setOrden] = useState(() => DICTADOS.map((_, i) => i));
  const [paso, setPaso] = useState(0);
  const [elegida, setElegida] = useState<number | null>(null);
  const [aciertos, setAciertos] = useState(0);
  const [sinVoz, setSinVoz] = useState(false);

  const terminado = paso >= orden.length;
  const actual = terminado ? null : DICTADOS[orden[paso]];
  const resuelto = elegida !== null;

  function escuchar(lento = false) {
    if (!actual) return;
    setSinVoz(!leerEnVozAlta(actual.frase, lento));
  }

  function elegir(i: number) {
    if (!actual || resuelto) return;
    setElegida(i);
    const bien = i === actual.correcta;
    if (bien) setAciertos((a) => a + 1);
    if (ajustes.sonido) (bien ? reproducirAcierto : reproducirError)();
  }

  function siguiente() {
    setElegida(null);
    setPaso((p) => p + 1);
  }

  function otraRonda() {
    setOrden(mezclar(DICTADOS.map((_, i) => i), crearPrng(nuevaSemilla())));
    setPaso(0);
    setElegida(null);
    setAciertos(0);
  }

  return (
    <section aria-labelledby="titulo-oido" className="relative">
      <div className="grano relative rounded-[2.2rem] bg-menta p-6 shadow-alta sm:p-9">
        <div className="relative z-[2] flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="titulo-oido" className="ancho-85 text-[clamp(1.9rem,3.4vw,2.6rem)] font-extrabold">
            Entrena el oído
          </h2>
          {!terminado && (
            <p className="numeros font-display font-bold">
              {paso + 1} de {orden.length}
            </p>
          )}
        </div>
        <p className="relative z-[2] mt-1 max-w-md">Escucha la frase y elige qué significa. No cambia tu XP ni tu racha.</p>

        <AnimatePresence mode="wait" initial={false}>
          {actual ? (
            <motion.div
              key={paso}
              initial={reducir ? { opacity: 0 } : { opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reducir ? { opacity: 0 } : { opacity: 0, x: -30 }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="relative z-[2] mt-6 grid grid-cols-1 gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start"
            >
              <div className="flex items-center gap-3 sm:flex-col">
                <button
                  type="button"
                  onClick={() => escuchar()}
                  aria-label="Escuchar la frase"
                  className="tactil grid size-24 place-items-center rounded-[1.8rem] bg-tinta text-white [--alto:6px] [--hondo:#070826]"
                >
                  <Icono nombre="volumen" tamano={44} />
                </button>
                <button
                  type="button"
                  onClick={() => escuchar(true)}
                  className="tactil inline-flex items-center gap-1.5 rounded-xl bg-tarjeta px-3 py-2 font-display text-[0.95rem] font-bold"
                >
                  <Icono nombre="reloj" tamano={18} />
                  Despacio
                </button>
              </div>
              <div>
                <div role="radiogroup" aria-label="¿Qué significa?" className="grid gap-2.5">
                  {actual.opciones.map((opcion, i) => {
                    const estado = !resuelto
                      ? "normal"
                      : i === actual.correcta
                        ? "correcta"
                        : i === elegida
                          ? "fallida"
                          : "apagada";
                    return (
                      <motion.button
                        key={opcion}
                        type="button"
                        role="radio"
                        aria-checked={elegida === i}
                        disabled={resuelto}
                        onClick={() => elegir(i)}
                        animate={
                          reducir
                            ? undefined
                            : estado === "fallida"
                              ? { x: [0, -8, 7, -4, 0] }
                              : estado === "correcta"
                                ? { scale: [1, 1.04, 1] }
                                : { x: 0, scale: 1 }
                        }
                        transition={{ duration: 0.34 }}
                        className={unir(
                          "tactil w-full rounded-2xl px-4 py-3.5 text-left text-[1.08rem] font-bold disabled:cursor-default [--alto:4px]",
                          estado === "normal" && "bg-tarjeta",
                          estado === "correcta" && "bg-sol [--hondo:var(--color-sol-hondo)]",
                          estado === "fallida" && "bg-error text-white [--hondo:var(--color-error-hondo)]",
                          estado === "apagada" && "bg-tarjeta/60 text-tinta-tenue"
                        )}
                      >
                        {opcion}
                      </motion.button>
                    );
                  })}
                </div>
                {resuelto && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3" aria-live="polite">
                    <p className="font-bold">
                      <span className="block text-[0.9rem] opacity-80">La frase era</span>
                      <span lang="en" className="font-display text-xl">
                        {actual.frase}
                      </span>
                    </p>
                    <Boton tono="tinta" onClick={siguiente} iconoFinal="flecha-der" autoFocus>
                      {paso + 1 >= orden.length ? "Ver resultado" : "Siguiente"}
                    </Boton>
                  </div>
                )}
                {sinVoz && (
                  <p role="alert" className="mt-3 rounded-xl bg-tarjeta px-3 py-2 text-[0.95rem] font-bold">
                    Este navegador no puede leer en voz alta.
                  </p>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="fin"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="relative z-[2] mt-6 flex flex-wrap items-end gap-6"
            >
              <p className="numeros ancho-70 font-display text-[5rem] font-extrabold leading-none">
                {aciertos}
                <span className="text-[2.2rem] opacity-60">/{orden.length}</span>
              </p>
              <div className="pb-2">
                <p className="text-lg font-bold">
                  {aciertos === orden.length ? "Oído afinado. No se te escapó ninguna." : "Otra ronda y las cazas todas."}
                </p>
                <Boton tono="tinta" icono="recargar" onClick={otraRonda} className="mt-3">
                  Otra ronda
                </Boton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <Aguila
        personaje={avatarId}
        tamano={110}
        animo={elegida === null ? "atenta" : actual && elegida === actual.correcta ? "celebra" : "triste"}
        decorativa
        className="absolute -right-2 -top-14 z-[3] hidden sm:block"
      />
    </section>
  );
}

// ─────────────────────────────────────────────────────────────
// Lo que publicó el docente
// ─────────────────────────────────────────────────────────────

function DelDocente() {
  const [modulos, setModulos] = useState<Modulo[] | null | undefined>(undefined);
  const [ahora] = useState(() => new Date());

  useEffect(() => {
    let activo = true;
    void listarModulos().then((lista) => {
      if (activo) setModulos(lista);
    });
    return () => {
      activo = false;
    };
  }, []);

  const tareas = useMemo(
    () => tareasDeLaSemana((modulos ?? []).filter((m) => m.tipo === "tarea_semanal"), ahora),
    [modulos, ahora]
  );
  const libres = (modulos ?? []).filter((m) => m.tipo === "practica_libre");

  return (
    <section aria-labelledby="titulo-docente" className="rounded-[2.2rem] bg-tarjeta p-6 shadow-suave sm:p-8">
      <h2 id="titulo-docente" className="ancho-85 text-[clamp(1.8rem,3vw,2.3rem)] font-extrabold">
        De tu docente
      </h2>
      {modulos === undefined ? (
        <p className="mt-4 text-tinta-suave" role="status">
          Buscando tareas…
        </p>
      ) : modulos === null ? (
        <p className="mt-4 font-bold text-error-hondo" role="alert">
          No pudimos cargar las tareas. Revisa la conexión y vuelve a abrir la página.
        </p>
      ) : (
        <>
          <h3 className="mt-6 font-display text-lg font-bold text-tinta-suave">Para esta semana</h3>
          {tareas.length === 0 ? (
            <p className="mt-2 text-tinta-suave">No hay tareas que venzan antes del viernes.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {tareas.map((m) => (
                <FilaModulo key={m.id} modulo={m} tarea />
              ))}
            </ul>
          )}
          <h3 className="mt-7 font-display text-lg font-bold text-tinta-suave">Práctica libre</h3>
          {libres.length === 0 ? (
            <p className="mt-2 text-tinta-suave">Tu docente aún no ha publicado ejercicios libres.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {libres.map((m) => (
                <FilaModulo key={m.id} modulo={m} />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function FilaModulo({ modulo, tarea = false }: { modulo: Modulo; tarea?: boolean }) {
  return (
    <li>
      <Link
        href={`/modulo/${modulo.id}`}
        className={unir(
          "tactil flex items-center gap-4 rounded-2xl px-4 py-3.5 [--alto:4px]",
          tarea ? "bg-uva text-white [--hondo:var(--color-uva-hondo)]" : "bg-papel"
        )}
      >
        <span
          className={unir(
            "grid size-11 shrink-0 place-items-center rounded-xl",
            tarea ? "bg-white/15" : "bg-tarjeta shadow-plana"
          )}
        >
          <Icono nombre={tarea ? "calendario" : "pluma"} tamano={21} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[1.1rem] font-bold">{modulo.titulo}</span>
          <span className={unir("block text-[0.92rem]", tarea ? "text-white/80" : "text-tinta-suave")}>
            {modulo.tema_gramatical}, {ETIQUETA_DIFICULTAD[modulo.nivel_dificultad].toLowerCase()}
            {tarea && modulo.fecha_limite ? `. Vence ${formatearLimite(modulo.fecha_limite)}` : ""}
          </span>
        </span>
        <Icono nombre="flecha-der" tamano={20} />
      </Link>
    </li>
  );
}

// ─────────────────────────────────────────────────────────────
// Repasar secciones: primero las de menor precisión
// ─────────────────────────────────────────────────────────────

function Repaso({ secciones }: { secciones: Readonly<Record<string, { mejor: number; total: number; intentos: number }>> }) {
  const lista = Object.entries(secciones)
    .map(([id, s]) => ({ seccion: obtenerSeccion(id), ...s }))
    .filter((s): s is typeof s & { seccion: NonNullable<typeof s.seccion> } => Boolean(s.seccion))
    .sort((a, b) => a.mejor / Math.max(1, a.total) - b.mejor / Math.max(1, b.total))
    .slice(0, 8);

  return (
    <section aria-labelledby="titulo-repaso" className="mt-16">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-end">
        <h2 id="titulo-repaso" className="ancho-85 text-[clamp(1.9rem,3.6vw,2.8rem)] font-extrabold">
          Repasa lo que más te costó
        </h2>
        <p className="text-tinta-suave">Repetir una sección no suma XP otra vez, pero puede mejorar tus estrellas.</p>
      </div>
      {lista.length === 0 ? (
        <p className="mt-5 max-w-xl rounded-2xl bg-tarjeta px-5 py-4 shadow-plana">
          Cuando completes secciones en el camino, aquí aparecen ordenadas de la que más te costó a la que menos.{" "}
          <Link href="/dashboard" className="font-bold underline underline-offset-4">
            Ir al camino
          </Link>
        </p>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {lista.map(({ seccion, mejor, total }, i) => {
            const estrellas = estrellasPorAciertos(mejor, total);
            return (
              <li key={seccion.id} style={estiloEtapa(seccion.etapaNumero)}>
                <Link
                  href={`/seccion/${seccion.id}`}
                  className={unir(
                    "tactil flex h-full flex-col rounded-[1.6rem] bg-(--e-claro) p-5 [--alto:5px] [--hondo:var(--e)]",
                    i % 2 === 0 ? "sm:rotate-[-0.6deg]" : "sm:rotate-[0.6deg]"
                  )}
                >
                  <span className="numeros text-[0.9rem] font-bold text-tinta-suave">
                    Etapa {seccion.etapaNumero}, sección {seccion.numero}
                  </span>
                  <span className="mt-1 font-display text-[1.25rem] font-extrabold leading-tight">{seccion.titulo}</span>
                  <span className="mt-auto flex items-center justify-between pt-4">
                    <span className="flex text-(--e-hondo)" aria-label={`${estrellas} de 3 estrellas`}>
                      {[0, 1, 2].map((n) => (
                        <Icono key={n} nombre="estrella" tamano={20} relleno={n < estrellas} grosor={1.8} />
                      ))}
                    </span>
                    <span className="numeros font-display font-bold">
                      {mejor}/{total}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
