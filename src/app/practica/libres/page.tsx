"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { usePerfil } from "@/lib/usePerfil";
import Header from "@/components/Header";
import {
  ETIQUETA_DIFICULTAD,
  ORDEN_DIFICULTAD,
  type Dificultad,
  type Modulo,
} from "@/lib/types";
import { BarraProgreso, Etiqueta, Icono, MascotaClaret, Tarjeta } from "@/components/ui";

const botonEnlace =
  "inline-flex items-center gap-2 rounded-2xl border-2 border-b-4 border-duo-line bg-white px-4 py-2 text-xs font-extrabold text-duo-ink transition hover:bg-duo-panel active:translate-y-0.5 active:border-b-2 dark:border-white/10 dark:bg-[#141824] dark:text-[#F4EEF0] dark:hover:bg-[#1A1F2B]";

const COLOR_DIFICULTAD: Record<Dificultad, string> = {
  basico: "bg-duo-green/15 text-duo-green-dark dark:text-duo-green",
  intermedio: "bg-duo-blue/15 text-duo-blue-dark dark:text-duo-blue",
  avanzado: "bg-duo-purple/15 text-duo-purple-dark dark:text-duo-purple",
};

const BARRA_DIFICULTAD: Record<Dificultad, string> = {
  basico: "bg-duo-green",
  intermedio: "bg-duo-blue",
  avanzado: "bg-duo-purple",
};

const ICONO_DIFICULTAD: Record<Dificultad, "libro" | "ruta" | "trofeo"> = {
  basico: "libro",
  intermedio: "ruta",
  avanzado: "trofeo",
};

export default function PracticaLibresPage() {
  const { perfil, cargando } = usePerfil("estudiante");
  const [modulos, setModulos] = useState<Modulo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cargandoTemas, setCargandoTemas] = useState(true);

  useEffect(() => {
    if (!perfil) return;
    (async () => {
      try {
        const { data, error: err } = await supabase
          .from("modulos")
          .select("*")
          .eq("tipo", "practica_libre")
          .order("titulo", { ascending: true });

        if (err) {
          setError("No se pudieron cargar los temas de práctica libre.");
        } else {
          const ordenados = ((data ?? []) as Modulo[]).sort(
            (a, b) =>
              ORDEN_DIFICULTAD.indexOf(a.nivel_dificultad) -
              ORDEN_DIFICULTAD.indexOf(b.nivel_dificultad)
          );
          setModulos(ordenados);
        }
      } catch {
        setError("No se pudieron cargar los temas de práctica libre.");
      } finally {
        setCargandoTemas(false);
      }
    })();
  }, [perfil]);

  if (cargando || !perfil) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-duo-panel text-duo-muted dark:bg-[#08090D] dark:text-[#A28E96]">
        <MascotaClaret className="h-24 w-24" />
        <p className="text-sm font-bold">
          Cargando práctica libre…
        </p>
      </div>
    );
  }

  const agrupados = ORDEN_DIFICULTAD.map((nivel) => ({
    nivel,
    etiqueta: ETIQUETA_DIFICULTAD[nivel],
    items: modulos.filter((m) => m.nivel_dificultad === nivel),
  })).filter((grupo) => grupo.items.length > 0);

  const total = modulos.length;

  return (
    <div className="min-h-screen bg-duo-panel text-duo-ink dark:bg-[#08090D] dark:text-[#F4EEF0]">
      <Header perfil={perfil} ocultarCorazones />

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <section className="rounded-3xl border-2 border-duo-line bg-white p-6 shadow-[0_5px_0_var(--color-duo-line)] sm:p-7 dark:border-white/10 dark:bg-[#0E1119] dark:shadow-[0_5px_0_rgba(0,0,0,0.35)]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-3">
              <Link href="/dashboard" className={botonEnlace}>
                <Icono nombre="flecha" className="h-4 w-4 rotate-180" />
                Volver al inicio
              </Link>
              <div className="flex flex-wrap gap-2">
                <Etiqueta color="bg-[#F6E4D6] text-[#7E3D1C] dark:bg-[#B25C36]/20 dark:text-[#E9C3A4]">
                  Práctica libre
                </Etiqueta>
                <Etiqueta color="bg-claret-50 text-claret-700 dark:bg-[#B42B43]/20 dark:text-[#E38A98]">
                  Sin XP
                </Etiqueta>
                <Link
                  href="/practica"
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-b-4 border-[#5C0A1B] bg-[#B81D38] px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#C9223F] active:translate-y-0.5 active:border-b-2"
                >
                  Ir a los 6.400 ejercicios →
                </Link>
              </div>
              <h1 className="titulo-editorial text-2xl text-duo-ink sm:text-3xl lg:text-4xl dark:text-white">
                Práctica libre
              </h1>
              <p className="max-w-xl text-sm font-normal leading-relaxed text-duo-muted dark:text-[#A28E96]">
                Elige un tema para repasar a tu ritmo. Sin fecha de entrega y sin XP (la XP se
                obtiene en Aprender).
              </p>
            </div>
            <MascotaClaret feliz className="h-24 w-24 shrink-0 self-center sm:h-32 sm:w-32" />
          </div>

          <div className="mt-5 grid gap-2 border-t border-duo-line pt-5 dark:border-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icono: "check" as const,
                texto: "A tu ritmo, sin presión",
                color: "text-duo-green-dark dark:text-duo-green",
              },
              {
                icono: "libro" as const,
                texto: "Temas por dificultad",
                color: "text-duo-blue-dark dark:text-duo-blue",
              },
              {
                icono: "ruta" as const,
                texto: "6.400 ejercicios de aventura",
                color: "text-duo-purple-dark dark:text-duo-purple",
              },
              {
                icono: "rayo" as const,
                texto: "La XP se gana en Aprender",
                color: "text-oro-texto dark:text-duo-yellow",
              },
            ].map((dato) => (
              <div
                key={dato.texto}
                className="flex items-center gap-2 rounded-xl border-2 border-duo-line bg-duo-panel px-3 py-2 text-xs font-bold text-duo-ink dark:border-white/10 dark:bg-[#141824] dark:text-[#EFE7EA]"
              >
                <Icono nombre={dato.icono} className={`h-4 w-4 shrink-0 ${dato.color}`} />
                {dato.texto}
              </div>
            ))}
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-2xl border border-duo-yellow bg-duo-yellow/15 px-4 py-3 text-sm font-bold text-[#5A2A14] dark:border-duo-yellow/60 dark:bg-duo-yellow/10 dark:text-duo-yellow"
          >
            <Icono nombre="x" className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {cargandoTemas ? (
          <Tarjeta>
            <div className="flex items-center gap-4 text-sm font-bold text-duo-muted dark:text-[#A28E96]">
              <MascotaClaret className="h-16 w-16" />
              Cargando temas de práctica…
            </div>
          </Tarjeta>
        ) : total === 0 ? (
          <Tarjeta>
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <MascotaClaret className="h-28 w-28" />
              <h2 className="text-lg font-bold uppercase text-duo-ink dark:text-white">
                Todavía no hay temas
              </h2>
              <p className="max-w-md text-sm font-semibold text-duo-muted dark:text-[#A28E96]">
                Cuando el docente publique módulos de práctica libre, aparecerán aquí. ¡Vuelve
                pronto!
              </p>
            </div>
          </Tarjeta>
        ) : (
          <div className="space-y-5">
            {agrupados.map((grupo) => (
              <Tarjeta key={grupo.nivel}>
                <div className="mb-5 flex flex-col gap-3 border-b border-duo-line pb-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 ${COLOR_DIFICULTAD[grupo.nivel]}`}
                    >
                      <Icono nombre={ICONO_DIFICULTAD[grupo.nivel]} />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                        Nivel {ORDEN_DIFICULTAD.indexOf(grupo.nivel) + 1}
                      </p>
                      <h2 className="titulo-editorial text-lg uppercase text-duo-ink dark:text-white">
                        {grupo.etiqueta}
                      </h2>
                    </div>
                  </div>
                  <BarraProgreso
                    valor={(grupo.items.length / total) * 100}
                    etiqueta={`${grupo.items.length} de ${total} temas`}
                    color={BARRA_DIFICULTAD[grupo.nivel]}
                    className="w-full sm:w-52"
                  />
                </div>

                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {grupo.items.map((mod) => (
                    <li key={mod.id}>
                      <Link
                        href={`/modulo/${mod.id}?sinXp=1`}
                        className="group flex h-full flex-col rounded-2xl border-2 border-b-4 border-duo-line bg-white p-4 transition hover:border-[#B81D38]/60 hover:bg-[#FDF2F4] active:translate-y-0.5 active:border-b-2 dark:border-white/10 dark:bg-[#141824]/60 dark:hover:bg-white/5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Etiqueta color={COLOR_DIFICULTAD[grupo.nivel]}>
                            {grupo.etiqueta}
                          </Etiqueta>
                          <Icono
                            nombre="flecha"
                            className="h-4 w-4 text-duo-muted transition group-hover:translate-x-1 group-hover:text-[#B81D38] dark:text-[#A28E96]"
                          />
                        </div>
                        <h3 className="mt-3 text-sm font-bold leading-snug text-duo-ink dark:text-white">
                          {mod.titulo}
                        </h3>
                        <p className="mt-1 text-xs font-semibold text-duo-muted dark:text-[#A28E96]">
                          {mod.tema_gramatical}
                        </p>
                        <p className="mt-auto pt-4 text-xs font-extrabold text-[#B81D38] dark:text-[#F0A3B0]">
                          Practicar sin XP
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Tarjeta>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
