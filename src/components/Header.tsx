"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { usePerfil } from "@/lib/usePerfil";
import { useTemaOscuro } from "@/lib/useTemaOscuro";
import { type Perfil } from "@/lib/types";
import { useAvatarId } from "@/lib/progreso";
import { useSincronizacionMoneda } from "@/lib/tienda";
import { useSfxActivo } from "@/lib/sfx";
import { AvatarPersonaje, PERSONAJES_CLARET } from "@/lib/personajesClaret";
import { Icono, LogoClaret } from "./ui";
import { IndicadorCompartido } from "./motion";

export function LogoHeaderClaret({ className = "h-9 w-9" }: { className?: string }) {
  return <LogoClaret className={className} />;
}

function Dato({
  icono,
  valor,
  color,
  titulo,
}: {
  icono: "fuego" | "rayo" | "ruta" | "corazon" | "diamante" | "nieve";
  valor: string | number;
  color: string;
  titulo: string;
}) {
  return (
    <div
      title={titulo}
      aria-label={`${titulo}: ${valor}`}
      className={`group flex shrink-0 cursor-default items-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-duo-line bg-white px-2 py-1 text-xs font-extrabold shadow-[0_2px_0_0_var(--color-duo-line)] transition motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-[0_3px_0_0_var(--color-duo-line)] sm:px-2.5 sm:text-sm dark:border-white/10 dark:bg-[#141824] dark:shadow-[0_2px_0_0_rgba(255,255,255,0.06)] ${color}`}
    >
      <Icono nombre={icono} className="h-4 w-4 transition motion-safe:group-hover:scale-110 sm:h-[18px] sm:w-[18px]" />
      <span className="tabular-nums">{valor}</span>
    </div>
  );
}

function NavInferior({ esDocente }: { esDocente: boolean }) {
  const ruta = usePathname();
  const enlaces = esDocente
    ? [
        { href: "/docente", icono: "trofeo" as const, texto: "Panel" },
        { href: "/docente#salones", icono: "libro" as const, texto: "Salones" },
        { href: "/perfil", icono: "usuario" as const, texto: "Perfil" },
        { href: "/configuracion", icono: "ajustes" as const, texto: "Ajustes" },
      ]
    : [
        { href: "/dashboard", icono: "casa" as const, texto: "Aprender" },
        { href: "/practica", icono: "libro" as const, texto: "Practicar" },
        { href: "/ranked", icono: "trofeo" as const, texto: "Ranked" },
        { href: "/perfil", icono: "usuario" as const, texto: "Perfil" },
        { href: "/tienda", icono: "tienda" as const, texto: "Tienda" },
      ];

  return (
    <nav
      aria-label="Navegación principal"
      className="nav-amigable fixed inset-x-0 bottom-0 z-30 border-t-2 border-duo-line bg-[#faf7f2]/95 pb-[env(safe-area-inset-bottom)] lg:hidden dark:border-white/10 dark:bg-[#0c0e15]/95"
    >
      <div
        className={`mx-auto grid max-w-lg ${esDocente ? "grid-cols-4" : "grid-cols-5"} items-stretch gap-0.5 px-1 py-1.5 sm:px-2`}
      >
        {enlaces.map(({ href, icono, texto }) => {
          const activo = ruta === href || ruta.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={activo ? "page" : undefined}
              className={`relative flex min-w-0 flex-col items-center gap-1 rounded-xl px-0.5 py-1.5 transition active:scale-95 text-xs font-semibold leading-none tracking-tight sm:px-2 ${
                activo
                  ? "text-claret-700 dark:text-[#E3B08A]"
                  : "text-duo-muted dark:text-[#A28E96]"
              }`}
            >
              <Icono nombre={icono} className="h-5 w-5" />
              <span className="truncate">{texto}</span>
              {activo && (
                <IndicadorCompartido
                  id="ind-nav-inferior"
                  className="absolute inset-x-3 -bottom-[3px] h-[3px] rounded-full"
                />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

const ENLACES_ESCRITORIO = [
  { href: "/dashboard", texto: "Aprender" },
  { href: "/practica", texto: "Practicar" },
  { href: "/ranked", texto: "Ranked" },
  { href: "/tienda", texto: "Tienda" },
] as const;

export default function Header({
  perfil,
  ocultarNavInferior = false,
  ocultarCorazones = false,
}: {
  perfil?: Partial<Perfil> | null;
  ocultarNavInferior?: boolean;
  ocultarCorazones?: boolean;
}) {
  const router = useRouter();
  const ruta = usePathname();
  const { perfil: perfilStore } = usePerfil();
  const rolEfectivo = perfil?.rol ?? perfilStore?.rol;
  const esDocente = rolEfectivo === "docente" || rolEfectivo === "admin";
  const { modoOscuro, alternarModoOscuro } = useTemaOscuro();
  const { activo: sonidoActivo, alternar: alternarSonido } = useSfxActivo();
  const [avatarId] = useAvatarId();
  const [inventario] = useSincronizacionMoneda(
    perfil?.id,
    perfil?.diamanticos,
    perfil?.racha_dias
  );
  const avatarEquipado =
    PERSONAJES_CLARET.find((personaje) => personaje.id === avatarId) ?? PERSONAJES_CLARET[0];

  async function cerrarSesion() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const claseIcono =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-duo-line bg-white text-duo-muted shadow-[0_2px_0_0_var(--color-duo-line)] transition active:translate-y-0.5 active:shadow-none hover:border-claret-300 hover:text-claret-700 sm:h-10 sm:w-10 dark:border-white/10 dark:bg-[#141824] dark:text-[#A28E96] dark:hover:border-[#D9A075]/40 dark:hover:text-[#E3B08A]";

  return (
    <>
      <header className="sticky top-0 z-30 border-b-2 border-duo-line bg-[#faf7f2]/92 backdrop-blur dark:border-white/10 dark:bg-[#08090d]/88">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <Link
            href="/dashboard"
            aria-label="Ir al inicio EduClaret"
            className="group flex shrink-0 items-center gap-2 rounded-xl py-0.5 focus:outline-none sm:gap-2.5"
          >
            <LogoClaret className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" />
            <span className="hidden text-base font-bold tracking-tight text-duo-ink sm:block dark:text-white">
              EduClaret
            </span>
          </Link>

          {!esDocente && (
            <nav
              aria-label="Secciones de la aplicación"
              className="hidden items-center gap-0.5 lg:flex"
            >
              {ENLACES_ESCRITORIO.map((enlace) => {
                const activo =
                  ruta === enlace.href ||
                  (enlace.href !== "/dashboard" && ruta.startsWith(`${enlace.href}/`));
                return (
                  <Link
                    key={enlace.href}
                    href={enlace.href}
                    aria-current={activo ? "page" : undefined}
                    className={`rounded-xl border-2 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wide transition ${
                      activo
                        ? "border-claret-200 bg-claret-50 text-claret-700 shadow-[0_2px_0_0_#e3b6c0] dark:border-[#D9A075]/30 dark:bg-white/5 dark:text-[#E3B08A] dark:shadow-none"
                        : "border-transparent text-duo-muted hover:border-duo-line hover:bg-white hover:text-duo-ink dark:text-[#A28E96] dark:hover:border-white/10 dark:hover:bg-white/5 dark:hover:text-white"
                    }`}
                  >
                    {enlace.texto}
                  </Link>
                );
              })}
            </nav>
          )}

          <div className="flex min-w-0 shrink items-center gap-1.5 sm:gap-2.5">
            {perfil && (
              <div className="flex items-center gap-2.5 sm:gap-3.5">
                <span className="hidden min-[380px]:inline-flex">
                  <Dato
                    icono="fuego"
                    valor={perfil.racha_dias ?? 0}
                    color="text-[#B25C36] dark:text-[#E3B08A]"
                    titulo="Racha de días"
                  />
                </span>
                <span className="hidden min-[430px]:inline-flex">
                  <Dato
                    icono="rayo"
                    valor={perfil.xp_total ?? 0}
                    color="text-[#9C2338] dark:text-[#E38A98]"
                    titulo="XP acumulado"
                  />
                </span>
                <span className="hidden sm:inline-flex">
                  <Dato
                    icono="ruta"
                    valor={`Nv ${perfil.nivel ?? 1}`}
                    color="text-[#7A1830] dark:text-[#D9A075]"
                    titulo="Nivel"
                  />
                </span>
                <span className="hidden md:inline-flex">
                  <Dato
                    icono="diamante"
                    valor={inventario.diamanticos}
                    color="text-[#8C4A26] dark:text-[#E3B08A]"
                    titulo={`Diamanticos disponibles${inventario.congelantes > 0 ? ` · ${inventario.congelantes} congelantes de racha` : ""}`}
                  />
                </span>
                {!ocultarCorazones && (
                  <span className="hidden lg:inline-flex">
                    <Dato
                      icono="nieve"
                      valor={inventario.congelantes}
                      color="text-[#7E3D1C] dark:text-[#E9C3A4]"
                      titulo="Congelantes de racha: cubren un día sin estudiar"
                    />
                  </span>
                )}
                {!ocultarCorazones && (
                  <span className="hidden xl:inline-flex">
                    <Dato
                      icono="corazon"
                      valor="5"
                      color="text-[#C81E3C] dark:text-[#E38A98]"
                      titulo="Corazones"
                    />
                  </span>
                )}
              </div>
            )}

            {esDocente && (
              <Link
                href="/docente"
                title="Panel docente"
                aria-label="Abrir panel docente"
                className={claseIcono}
              >
                <Icono nombre="trofeo" />
              </Link>
            )}

            <Link
              href="/perfil"
              title="Mi perfil"
              aria-label="Mi perfil"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-duo-line/80 bg-white p-0.5 sm:h-10 sm:w-10 dark:border-white/10 dark:bg-[#141824]"
            >
              <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-duo-panel dark:bg-[#0E1119]">
                <AvatarPersonaje personaje={avatarEquipado} sizeClass="h-7 w-7 sm:h-8 sm:w-8" />
              </span>
            </Link>

            <button
              type="button"
              onClick={alternarSonido}
              aria-pressed={sonidoActivo}
              aria-label={sonidoActivo ? "Desactivar sonido" : "Activar sonido"}
              title={sonidoActivo ? "Sonido activado · pulsa para silenciar" : "Sonido silenciado · pulsa para activar"}
              className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition sm:h-10 sm:w-10 ${
                sonidoActivo
                  ? "border-[#D7B4BE] bg-[#FBF1F3] text-[#8C0F26] hover:border-[#C81E3C]/40 hover:bg-[#F7E3E8] dark:border-[#D9A075]/35 dark:bg-[#1A1418] dark:text-[#D9A075] dark:hover:border-[#D9A075]/55 dark:hover:bg-[#231A1E]"
                  : "border-duo-line/80 bg-white text-[#8C7A82] hover:border-[#D7B4BE] hover:bg-[#FAF7F8] hover:text-[#6E5B63] dark:border-white/10 dark:bg-[#141824] dark:text-[#A28E96] dark:hover:border-white/20 dark:hover:bg-[#1A1F2B] dark:hover:text-[#EFE7EA]"
              }`}
            >
              <Icono nombre={sonidoActivo ? "volumen" : "volumenOff"} />
              <span className="sr-only">{sonidoActivo ? "Sonido activado" : "Sonido silenciado"}</span>
            </button>

            <Link href="/configuracion" title="Configuración" aria-label="Configuración" className={claseIcono}>
              <Icono nombre="ajustes" />
            </Link>

            <button
              type="button"
              onClick={alternarModoOscuro}
              aria-label={modoOscuro ? "Activar modo claro" : "Activar modo oscuro"}
              className={claseIcono}
            >
              <Icono nombre={modoOscuro ? "sol" : "luna"} />
            </button>

            <button
              type="button"
              onClick={cerrarSesion}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-claret-200 bg-claret-50 text-claret-700 transition hover:border-claret-300 hover:bg-claret-100 sm:flex sm:h-10 sm:w-10 dark:border-[#8C0F26]/60 dark:bg-[#8C0F26]/15 dark:text-[#E38A98]"
            >
              <Icono nombre="salir" />
            </button>
          </div>
        </div>
      </header>
      {!ocultarNavInferior && <NavInferior esDocente={esDocente} />}
    </>
  );
}
