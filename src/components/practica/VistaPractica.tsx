"use client";

import { use } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { COLOR_HABILIDAD, estiloHabilidad } from "./estiloHabilidad";
import { obtenerSeccion } from "@/lib/contenidoExtendido";
import { estrellasPorAciertos } from "@/lib/leccion";
import {
  INFO_HABILIDAD,
  itemPorId,
  totalDelBanco,
  useResumenPractica,
  type Habilidad,
  type ResumenPractica,
} from "@/lib/practicaHabilidades";
import { useResumenEstudiante } from "@/lib/resumen";
import { estiloEtapa } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

const INSTRUCCIONES: Record<Habilidad, string> = {
  listening: "Escucha y escribe lo que oyes.",
  speaking: "Practica frases con el micrófono.",
  reading: "Lee un texto y responde.",
  writing: "Ordena y traduce frases.",
  gramatica: "Elige la palabra o estructura correcta.",
};

const ORDEN_TARJETAS: readonly Habilidad[] = ["listening", "speaking", "reading", "writing", "gramatica"];

export function VistaPractica() {
  use(browser("La práctica usa la sesión, el audio y el progreso del navegador."));
  const { perfil, cargando } = usePerfil("estudiante");
  const { resumen } = useResumenEstudiante(perfil?.id);
  const { resumen: practica, cargando: cargandoPractica, error } = useResumenPractica(perfil?.id);

  if (cargando || !perfil) return <PantallaCarga texto="Preparando la práctica" />;

  const recomendada = ORDEN_TARJETAS.filter(h => (practica.habilidades[h]?.respondidas ?? 0) >= 3)
    .sort((a,b) => { const x = practica.habilidades[a]!, y = practica.habilidades[b]!; return x.correctas/x.respondidas - y.correctas/y.respondidas; })[0];
  return (
    <div className="mx-auto max-w-5xl px-4 pb-12 pt-6 sm:px-8 lg:pt-10">
      <header>
        <h1 className="text-2xl font-semibold sm:text-3xl">Practicar</h1>
        <p className="mt-2 text-sm text-tinta-suave">Elige una habilidad. Son 10 ejercicios sin gastar vidas ni sumar XP.</p>
      </header>

      {error && (
        <p role="alert" className="mt-6 max-w-xl rounded-xl bg-error-claro px-4 py-3 font-medium text-error-hondo">
          No pudimos cargar tu historial de práctica. Puedes practicar igual; revisa la conexión.
        </p>
      )}

      <ul className="mt-6 grid divide-y divide-linea rounded-2xl bg-tarjeta px-4 shadow-plana md:grid-cols-2 md:gap-3 md:divide-y-0 md:bg-transparent md:px-0 md:shadow-none">
        {ORDEN_TARJETAS.map(h => (
          <TarjetaHabilidad key={h} habilidad={h} practica={practica} cargando={cargandoPractica}
            sugerida={!error && !cargandoPractica && recomendada===h && (practica.habilidades[h]?.correctas??0)<(practica.habilidades[h]?.respondidas??0)} />
        ))}
      </ul>

      <Repaso secciones={resumen.secciones} practica={practica} cargando={cargandoPractica} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Tarjetas de habilidad
// ─────────────────────────────────────────────────────────────

function TarjetaHabilidad({
  habilidad,
  sugerida,
  practica,
  cargando,
}: {
  habilidad: Habilidad;
  sugerida: boolean;
  practica: ResumenPractica;
  cargando: boolean;
}) {
  const info = INFO_HABILIDAD[habilidad];
  const stats = practica.habilidades[habilidad];
  const total = totalDelBanco(habilidad);
  const dominados = stats?.dominados ?? 0;
  const precision = stats && stats.respondidas > 0 ? Math.round((stats.correctas / stats.respondidas) * 100) : null;
  return (
    <li className="min-w-0" style={estiloHabilidad(habilidad)}>
      <Link href={`/practica/${habilidad}`}
        className="group flex h-full items-center gap-3 py-4 transition-colors hover:border-cobalto/50 md:rounded-2xl md:border md:border-linea md:bg-tarjeta md:p-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-(--h-claro) text-tinta">
          <Icono nombre={COLOR_HABILIDAD[habilidad].icono} tamano={23}/>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-base font-semibold leading-tight md:text-lg">
            <span className="md:hidden">{({listening:"Escucha",speaking:"Expresión oral",reading:"Lectura",writing:"Escritura",gramatica:"Gramática y vocabulario"})[habilidad]}</span>
            <span className="hidden md:inline">{info.nombre}</span>
            {sugerida && <span className="text-xs font-semibold text-cobalto-hondo">Recomendada</span>}
          </span>
          <span className="mt-1 hidden text-sm leading-snug text-tinta-suave md:block">{INSTRUCCIONES[habilidad]}</span>
          {(cargando || precision!==null) && <span className="mt-2 block text-xs font-medium text-tinta-suave">
            {cargando ? "Cargando avance…" : `${precision}% de aciertos · ${dominados}/${total} dominados`}
          </span>}
        </span>
        <Icono nombre="flecha-der" tamano={18} className="shrink-0 text-tinta-suave group-hover:text-cobalto"/>
      </Link>
    </li>
  );
}

// ─────────────────────────────────────────────────────────────
// Repaso: ejercicios fallados y secciones con menos estrellas
// ─────────────────────────────────────────────────────────────

type EstadisticaSeccion = { mejor: number; total: number; intentos: number };

function Repaso({
  secciones,
  practica,
  cargando,
}: {
  secciones: Readonly<Record<string, EstadisticaSeccion>>;
  practica: ResumenPractica;
  cargando: boolean;
}) {
  const fallados = practica.pendientes
    .map((p) => ({ pendiente: p, item: itemPorId(p.habilidad, p.item) }))
    .filter((f) => Boolean(f.item))
    .slice(0, 6);
  const totalFallados = practica.pendientes.length;

  const flojas = Object.entries(secciones)
    .map(([id, s]) => ({ seccion: obtenerSeccion(id), ...s, estrellas: estrellasPorAciertos(s.mejor, s.total) }))
    .filter((s): s is typeof s & { seccion: NonNullable<typeof s.seccion> } => Boolean(s.seccion) && s.estrellas < 3)
    .sort((a, b) => a.mejor / Math.max(1, a.total) - b.mejor / Math.max(1, b.total))
    .slice(0, 6);

  return (
    <section aria-labelledby="titulo-repaso" className="mt-9">
      <h2 id="titulo-repaso" className="ancho-85 text-[clamp(1.52rem,2.16vw,2.24rem)] font-semibold">
        Tu repaso
      </h2>
      <div className="mt-6 grid grid-cols-1 gap-x-10 gap-y-12 lg:grid-cols-2">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 font-display text-[1.12rem] font-semibold">
              <span aria-hidden className="size-2 rounded-full bg-error" />
              Para volver a intentar
            </h3>
            {totalFallados > 0 && (
              <EnlaceBoton href="/practica/repaso" tono="tinta" tamano="sm" icono="recargar">
                {`Repasar ${totalFallados > 10 ? "10" : totalFallados}`}
              </EnlaceBoton>
            )}
          </div>
          {cargando ? (
            <p className="mt-4 text-tinta-suave" role="status">
              Buscando…
            </p>
          ) : fallados.length === 0 ? (
            <p className="mt-4 text-tinta-suave">
              Nada pendiente. Cuando falles un ejercicio de práctica, aparece aquí con un botón para reintentarlo.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-linea rounded-2xl bg-tarjeta shadow-plana">
              {fallados.map(({ pendiente, item }) => (
                <li
                  key={pendiente.item}
                  style={estiloHabilidad(pendiente.habilidad)}
                  className="flex items-center gap-3 px-4 py-3"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--h) text-(--h-texto)">
                    <Icono nombre={COLOR_HABILIDAD[pendiente.habilidad].icono} tamano={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{item?.enunciado ?? item?.consigna}</span>
                    <span className="block text-[0.85rem] text-tinta-tenue">
                      {INFO_HABILIDAD[pendiente.habilidad].nombre}, fallado {pendiente.fallos}{" "}
                      {pendiente.fallos === 1 ? "vez" : "veces"}
                    </span>
                  </span>
                  <Link
                    href={`/practica/repaso?item=${encodeURIComponent(pendiente.item)}`}
                    className="shrink-0 rounded-lg bg-tarjeta px-3 py-1.5 text-[0.88rem] font-semibold text-tinta ring-1 ring-inset ring-tinta/12 transition-colors hover:bg-papel"
                  >
                    Reintentar
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="flex min-h-9 items-center gap-2 font-display text-[1.12rem] font-semibold">
            <span aria-hidden className="size-2 rounded-full bg-sol" />
            Secciones con menos estrellas
          </h3>
          {flojas.length === 0 ? (
            <p className="mt-4 text-tinta-suave">
              {Object.keys(secciones).length === 0
                ? "Cuando completes secciones en el camino, las que no tengan tres estrellas aparecen aquí."
                : "Todas tus secciones tienen tres estrellas. Impresionante."}{" "}
              <Link href="/dashboard" className="font-medium text-cobalto hover:underline">
                Ir al camino
              </Link>
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-linea rounded-2xl bg-tarjeta shadow-plana">
              {flojas.map(({ seccion, mejor, total, estrellas }) => (
                <li
                  key={seccion.id}
                  style={estiloEtapa(seccion.etapaNumero)}
                  className="flex items-center gap-3 px-4 py-3"
                >
                  <span className="numeros grid size-9 shrink-0 place-items-center rounded-lg bg-(--e) font-display font-semibold text-(--e-texto)">
                    {seccion.etapaNumero}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{seccion.titulo}</span>
                    <span className="flex items-center gap-2 text-[0.85rem] text-tinta-tenue">
                      <span className="flex text-(--e-hondo)" aria-label={`${estrellas} de 3 estrellas`}>
                        {[0, 1, 2].map((n) => (
                          <Icono key={n} nombre="estrella" tamano={15} relleno={n < estrellas} grosor={1.8} />
                        ))}
                      </span>
                      <span className="numeros">
                        {mejor}/{total}
                      </span>
                    </span>
                  </span>
                  <Link
                    href={`/seccion/${seccion.id}`}
                    className="shrink-0 rounded-lg bg-tarjeta px-3 py-1.5 text-[0.88rem] font-semibold text-tinta ring-1 ring-inset ring-tinta/12 transition-colors hover:bg-papel"
                  >
                    Repetir
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[0.85rem] text-tinta-tenue">Repetir una sección no suma XP otra vez, pero puede subir tus estrellas.</p>
        </div>
      </div>
    </section>
  );
}

