"use client";

import { use, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { AvatarVestido } from "../AvatarVestido";
import { Boton, EnlaceBoton } from "../Boton";
import { Cifra } from "../Cifra";
import { PantallaCarga } from "../Cargando";
import { Icono, type NombreIcono } from "../Icono";
import { InsigniaTitulo } from "../InsigniaTitulo";
import { esStaff } from "@/lib/acceso";
import { enmascararCodigo, miSalonActual, type SalonActual } from "@/lib/codigosAcceso";
import { useAjustesClaret } from "@/lib/configuracion";
import { calcularLogros, resumenLogros, type Logro } from "@/lib/logros";
import { AVATAR_INICIAL, PERSONAJES_CLARET, personajePorId, skinDesbloqueada } from "@/lib/personajes";
import { subirPrestigio as pedirPrestigio } from "@/lib/duelosRanked";
import { aplicarProgresoRemoto, useAvatarId, useEstadoRankedSincronizado } from "@/lib/progreso";
import { rachaVigente } from "@/lib/racha";
import { ahoraMs, type EstadoRankedPerfil } from "@/lib/ranked";
import { RP_PRESTIGIO, estiloRango, progresoRango } from "@/lib/rangos";
import { METAS_DIARIAS, fijarMetaDiaria, useResumenEstudiante } from "@/lib/resumen";
import { supabase } from "@/lib/supabase";
import {
  ETIQUETAS_RAREZA,
  cosmeticosPoseidos,
  equiparCosmetico,
  itemEquipado,
  rarezaItem,
  skinsPoseidas,
  useInventario,
  type InventarioTienda,
  type ItemTienda,
  type SlotCosmetico,
} from "@/lib/tienda";
import { unir } from "@/lib/tema";
import type { Rol } from "@/lib/types";
import { useSeccionesCompletadas } from "@/lib/useCompletadas";
import { usePerfil } from "@/lib/usePerfil";

const ETIQUETA_ROL: Record<Rol, string> = {
  estudiante: "Estudiante",
  docente: "Docente",
  admin: "Administración",
};

const ENFOQUE_OPCION =
  "has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cobalto";

export function VistaPerfil() {
  use(browser("El perfil, las preferencias y la sesión viven en el navegador."));
  const router = useRouter();
  const reducir = useReducedMotion();
  const { perfil, cargando } = usePerfil();
  const staff = esStaff(perfil);
  const idEstudiante = perfil && !staff ? perfil.id : undefined;
  const { inventario, cargando: cargandoInv } = useInventario(idEstudiante);
  const { resumen } = useResumenEstudiante(idEstudiante);
  const { completadas } = useSeccionesCompletadas(idEstudiante, resumen.secciones);
  const [avatarId, cambiarAvatar] = useAvatarId();
  const [estado] = useEstadoRankedSincronizado();
  const [salon, setSalon] = useState<SalonActual | null | undefined>(undefined);
  const [errorSalon, setErrorSalon] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    if (!idEstudiante) return;
    let activo = true;
    miSalonActual()
      .then((s) => {
        if (activo) setSalon(s);
      })
      .catch(() => {
        if (activo) setErrorSalon(true);
      });
    return () => {
      activo = false;
    };
  }, [idEstudiante]);

  const logros = useMemo(
    () =>
      perfil && !staff
        ? calcularLogros({
            perfil: { ...perfil, racha_dias: rachaVigente(perfil, ahoraMs()) },
            estadoRanked: estado,
            completadas: [...completadas],
            inventario,
          })
        : [],
    [perfil, staff, estado, completadas, inventario]
  );

  if (cargando || !perfil || (!staff && cargandoInv)) return <PantallaCarga texto="Abriendo tu perfil" />;

  const titulo = staff ? undefined : itemEquipado(inventario, "titulo");
  const poseidas = skinsPoseidas(inventario);
  const personaje = personajePorId(avatarId);

  async function cerrarSesion() {
    setSaliendo(true);
    await supabase.auth.signOut();
    router.replace("/login");
  }

  async function subirPrestigio() {
    if (estado.rp < RP_PRESTIGIO) return;
    // El servidor comprueba los 900 RP y guarda el nuevo prestigio.
    let guardado: unknown;
    try {
      guardado = await pedirPrestigio();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "No pudimos subir de prestigio. Inténtalo de nuevo.");
      return;
    }
    aplicarProgresoRemoto(guardado);
    const siguiente = { prestigio: estado.prestigio + 1, ...(guardado as Partial<EstadoRankedPerfil>) };
    let extra = "";
    if (personaje.rpRequerido > 0 && !personaje.esDeTienda) {
      cambiarAvatar(AVATAR_INICIAL);
      extra = " Tu águila de rango volvió a la amarilla hasta que la ganes otra vez.";
    }
    setAviso(`Subiste a Prestigio ${siguiente.prestigio}. Tus RP empiezan de nuevo en 0.${extra}`);
  }

  return (
    <div className="mx-auto max-w-[88rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
      <header className="relative grid grid-cols-1 gap-8 md:grid-cols-[auto_minmax(0,1fr)] md:items-end md:gap-12">
        <motion.div
          initial={reducir ? false : { rotate: -9, y: 28, opacity: 0 }}
          animate={{ rotate: -3, y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 150, damping: 17 }}
          className="grano relative w-fit rounded-[2.6rem] bg-turquesa p-7 shadow-alta sm:p-9"
        >
          <motion.div
            key={`${avatarId}|${inventario.equipados.marco ?? ""}|${inventario.equipados.fondo ?? ""}`}
            initial={reducir ? false : { scale: 0.82, rotate: 6 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 15 }}
            className="relative z-[2]"
          >
            <AvatarVestido
              personaje={avatarId}
              marco={staff ? null : inventario.equipados.marco}
              fondo={staff ? null : inventario.equipados.fondo}
              tamano={148}
              animo="feliz"
            />
          </motion.div>
          {!staff && (
            <p className="numeros absolute -bottom-5 -right-6 z-[3] grid size-[5.4rem] rotate-[8deg] place-items-center rounded-full bg-sol text-center font-display font-extrabold leading-none shadow-suave">
              <span>
                <span className="block text-[0.8rem] font-bold">Nivel</span>
                <span className="block text-[2.1rem]">{perfil.nivel}</span>
              </span>
            </p>
          )}
        </motion.div>

        <div className="min-w-0">
          {titulo?.texto && <InsigniaTitulo id={titulo.id} texto={titulo.texto} tamano="lg" className="mb-4" />}
          <h1 className="ancho-80 break-words text-[clamp(2.5rem,6.2vw,4.9rem)] font-extrabold leading-[0.92]">
            {perfil.nombre_completo}
          </h1>
          <p className="mt-3 text-[1.1rem] text-tinta-suave">
            {staff
              ? `${ETIQUETA_ROL[perfil.rol]} del Colegio Claret`
              : salon
                ? `Salón ${salon.salon}, con ${personaje.nombre.toLowerCase()}`
                : `Con ${personaje.nombre.toLowerCase()}`}
          </p>
        </div>
      </header>

      {!staff && (
        <dl className="relative mt-10 grid grid-cols-2 overflow-hidden rounded-[2rem] bg-tinta text-white shadow-alta sm:grid-cols-4 md:ml-[14rem]">
          <Dato etiqueta="XP total" valor={perfil.xp_total} icono="rayo" tinta="text-sol" />
          <Dato etiqueta="Días de racha" valor={rachaVigente(perfil, ahoraMs())} icono="fuego" tinta="text-coral" />
          <Dato etiqueta="Diamanticos" valor={inventario.diamanticos} icono="diamante" tinta="text-rosa" />
          <Dato etiqueta="Congelantes" valor={inventario.congelantes} icono="nieve" tinta="text-turquesa" />
        </dl>
      )}

      {aviso && (
        <p role="status" className="mt-6 max-w-2xl rounded-2xl bg-menta-claro px-5 py-3 font-bold">
          {aviso}
        </p>
      )}

      <div className="mt-14 grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:items-start lg:gap-12">
        <div className="grid gap-16">
          <SelectorAguila
            avatarId={avatarId}
            rp={estado.rp}
            poseidas={poseidas}
            alElegir={(id) => {
              cambiarAvatar(id);
              setAviso(null);
            }}
          />
          {!staff && <SeccionVestuario avatarId={avatarId} inventario={inventario} />}
          {!staff && <SeccionLogros logros={logros} />}
        </div>

        <aside className="grid gap-8" aria-label="Metas, duelos, salón y ajustes">
          {!staff && <MetaDiaria hoy={resumen.xpHoy} meta={resumen.metaDiariaXp} />}
          {!staff && <TarjetaDuelos estado={estado} alSubir={subirPrestigio} />}
          {!staff && <TarjetaSalon salon={salon} error={errorSalon} />}
          <AccesoConfiguracion />
          <Boton tono="papel" icono="salir" ancho disabled={saliendo} onClick={() => void cerrarSesion()}>
            {saliendo ? "Cerrando sesión" : "Cerrar sesión"}
          </Boton>
        </aside>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

function Dato({
  etiqueta,
  valor,
  icono,
  tinta,
}: {
  etiqueta: string;
  valor: number;
  icono: NombreIcono;
  tinta: string;
}) {
  return (
    <div className="border-white/10 px-6 py-5 odd:border-r sm:border-r sm:last:border-r-0">
      <dt className="flex items-center gap-1.5 text-[0.92rem] font-bold text-white/70">
        <Icono nombre={icono} tamano={17} className={tinta} />
        {etiqueta}
      </dt>
      <dd className="mt-1 font-display text-[clamp(2rem,3.4vw,2.7rem)] font-extrabold leading-none">
        <Cifra valor={valor} />
      </dd>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

function SelectorAguila({
  avatarId,
  rp,
  poseidas,
  alElegir,
}: {
  avatarId: string;
  rp: number;
  poseidas: readonly string[];
  alElegir: (id: string) => void;
}) {
  return (
    <section aria-labelledby="titulo-aguila">
      <h2 id="titulo-aguila" className="ancho-85 text-[clamp(1.9rem,3.6vw,2.8rem)] font-extrabold">
        Tu águila
      </h2>
      <p className="mt-1 max-w-xl text-tinta-suave">
        Las de rango se ganan con RP en los duelos. Las de tienda se compran con Diamanticos.
      </p>
      <fieldset className="mt-6">
        <legend className="sr-only">Elige qué águila te acompaña</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {PERSONAJES_CLARET.map((p) => {
            const libre = skinDesbloqueada(p, rp, poseidas);
            const puesta = p.id === avatarId;
            const estadoTexto = puesta
              ? "La llevas puesta"
              : libre
                ? "Disponible"
                : p.esDeTienda
                  ? "Está en la tienda"
                  : `${p.rangoRequerido}, desde ${p.rpRequerido} RP`;
            return (
              <label
                key={p.id}
                className={unir(
                  "relative flex flex-col items-center rounded-[1.6rem] px-3 pb-4 pt-3 text-center transition-[transform,background-color] duration-200",
                  ENFOQUE_OPCION,
                  puesta
                    ? "-rotate-1 bg-cobalto text-white shadow-suave"
                    : libre
                      ? "cursor-pointer bg-tarjeta shadow-plana hover:-translate-y-0.5"
                      : "cursor-not-allowed bg-papel-hondo/70"
                )}
              >
                <input
                  type="radio"
                  name="aguila"
                  value={p.id}
                  checked={puesta}
                  disabled={!libre}
                  onChange={() => alElegir(p.id)}
                  className="sr-only"
                />
                <Aguila
                  personaje={p}
                  tamano={78}
                  animo={puesta ? "feliz" : "tranquila"}
                  decorativa
                  className={libre ? undefined : "opacity-35 grayscale"}
                />
                <span className="mt-1 font-display font-bold leading-tight">{p.nombre.replace(/^Águila /, "")}</span>
                <span
                  className={unir(
                    "numeros mt-0.5 text-[0.84rem] font-bold",
                    puesta ? "text-white/80" : "text-tinta-suave"
                  )}
                >
                  {estadoTexto}
                </span>
                {!libre && (
                  <Icono nombre="candado" tamano={18} className="absolute right-3 top-3 text-tinta-tenue" />
                )}
              </label>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────

const SLOTS: { id: SlotCosmetico; nombre: string; ninguno: string; notaNinguno: string }[] = [
  { id: "marco", nombre: "Marcos", ninguno: "Sin marco", notaNinguno: "El borde de siempre" },
  { id: "fondo", nombre: "Fondos", ninguno: "Sin fondo", notaNinguno: "El cielo de siempre" },
  { id: "titulo", nombre: "Títulos", ninguno: "Sin título", notaNinguno: "Solo tu nombre" },
];

/** Marcos, fondos y títulos que ya tiene el estudiante, listos para ponerse o quitarse. */
function SeccionVestuario({ avatarId, inventario }: { avatarId: string; inventario: InventarioTienda }) {
  const [slot, setSlot] = useState<SlotCosmetico>("marco");
  const [guardando, setGuardando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const botones = useRef<(HTMLButtonElement | null)[]>([]);

  const actual = SLOTS.find((s) => s.id === slot) ?? SLOTS[0];
  const poseidos = cosmeticosPoseidos(inventario, slot);
  const puesto = inventario.equipados[slot] ?? null;

  function moverConTeclado(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const i = SLOTS.findIndex((s) => s.id === slot);
    const siguiente = (i + (e.key === "ArrowRight" ? 1 : SLOTS.length - 1)) % SLOTS.length;
    setSlot(SLOTS[siguiente].id);
    setError(null);
    botones.current[siguiente]?.focus();
  }

  async function equipar(itemId: string | null) {
    if (guardando || itemId === puesto) return;
    setGuardando(itemId ?? "ninguno");
    setError(null);
    try {
      await equiparCosmetico(slot, itemId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar. Inténtalo de nuevo.");
    } finally {
      setGuardando(null);
    }
  }

  return (
    <section aria-labelledby="titulo-vestuario">
      <h2 id="titulo-vestuario" className="ancho-85 text-[clamp(1.9rem,3.6vw,2.8rem)] font-extrabold">
        Marco, fondo y título
      </h2>
      <p className="mt-1 max-w-xl text-tinta-suave">
        Lo que eliges aparece en tu tarjeta de arriba y en la barra del lado. Se guarda en tu cuenta.
      </p>

      <div
        role="tablist"
        aria-label="Qué quieres cambiar"
        onKeyDown={moverConTeclado}
        className="mt-6 inline-flex max-w-full rounded-full bg-papel-hondo p-1"
      >
        {SLOTS.map((s, i) => {
          const n = cosmeticosPoseidos(inventario, s.id).length;
          const elegido = s.id === slot;
          return (
            <button
              key={s.id}
              ref={(el) => {
                botones.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`tab-vestuario-${s.id}`}
              aria-selected={elegido}
              aria-controls="panel-vestuario"
              tabIndex={elegido ? 0 : -1}
              onClick={() => {
                setSlot(s.id);
                setError(null);
              }}
              className={unir(
                "rounded-full px-4 py-2 font-display font-bold sm:px-5",
                elegido ? "bg-tarjeta shadow-plana" : "text-tinta-suave hover:text-tinta"
              )}
            >
              {s.nombre} <span className="numeros text-tinta-tenue">{n}</span>
            </button>
          );
        })}
      </div>

      <div id="panel-vestuario" role="tabpanel" aria-labelledby={`tab-vestuario-${slot}`} className="mt-5">
        {error && (
          <p role="alert" className="mb-4 max-w-xl rounded-2xl bg-error-claro px-4 py-3 font-bold text-error-hondo">
            {error}
          </p>
        )}
        <fieldset disabled={guardando !== null}>
          <legend className="sr-only">Elige {actual.nombre.toLowerCase()}</legend>
          <div
            className={unir(
              "grid gap-3",
              slot === "titulo" ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4"
            )}
          >
            <OpcionVestuario
              nombre={actual.ninguno}
              nota={actual.notaNinguno}
              puesta={puesto === null}
              guardando={guardando === "ninguno"}
              alElegir={() => void equipar(null)}
              muestra={
                slot === "titulo" ? (
                  <span className="rounded-full border-2 border-dashed border-tinta-tenue px-3 py-1 text-[0.88rem] font-bold text-tinta-suave">
                    Ninguno
                  </span>
                ) : (
                  <AvatarVestido
                    personaje={avatarId}
                    marco={slot === "marco" ? null : inventario.equipados.marco}
                    fondo={slot === "fondo" ? null : inventario.equipados.fondo}
                    tamano={62}
                    animo="tranquila"
                  />
                )
              }
            />
            {poseidos.map((item) => (
              <OpcionVestuario
                key={item.id}
                nombre={item.nombre}
                nota={ETIQUETAS_RAREZA[rarezaItem(item)]}
                puesta={puesto === item.id}
                guardando={guardando === item.id}
                alElegir={() => void equipar(item.id)}
                muestra={<MuestraCosmetico item={item} avatarId={avatarId} inventario={inventario} />}
              />
            ))}
          </div>
        </fieldset>

        {poseidos.length === 0 ? (
          <div className="mt-5 flex max-w-xl flex-wrap items-center gap-x-4 gap-y-3 rounded-[1.6rem] bg-papel-hondo/60 px-5 py-4">
            <p className="min-w-0 flex-1">
              {slot === "titulo"
                ? "Aún no tienes títulos. Se compran en la tienda o se ganan con la racha y en Ranked."
                : `Aún no tienes ${actual.nombre.toLowerCase()}. Los consigues en la tienda con Diamanticos.`}
            </p>
            <EnlaceBoton href="/tienda" tono="rosa" tamano="sm" icono="tienda">
              Ir a la tienda
            </EnlaceBoton>
          </div>
        ) : (
          <p className="mt-4 text-[0.95rem] text-tinta-suave">
            ¿Buscas más?{" "}
            <Link href="/tienda" className="font-bold text-tinta underline underline-offset-4">
              Mira la tienda
            </Link>
            .
          </p>
        )}
      </div>
    </section>
  );
}

function MuestraCosmetico({
  item,
  avatarId,
  inventario,
}: {
  item: ItemTienda;
  avatarId: string;
  inventario: InventarioTienda;
}) {
  if (item.slot === "titulo") {
    return item.texto ? <InsigniaTitulo id={item.id} texto={item.texto} tamano="md" /> : null;
  }
  // Se ve junto a lo que ya llevas puesto en el otro espacio.
  return (
    <AvatarVestido
      personaje={avatarId}
      marco={item.slot === "marco" ? item.id : inventario.equipados.marco}
      fondo={item.slot === "fondo" ? item.id : inventario.equipados.fondo}
      tamano={62}
      animo="tranquila"
    />
  );
}

function OpcionVestuario({
  nombre,
  nota,
  puesta,
  guardando,
  alElegir,
  muestra,
}: {
  nombre: string;
  nota: string;
  puesta: boolean;
  guardando: boolean;
  alElegir: () => void;
  muestra: ReactNode;
}) {
  return (
    <label
      className={unir(
        "relative flex flex-col items-center gap-2 rounded-[1.6rem] px-3 pb-4 pt-4 text-center transition-[transform,background-color] duration-200",
        ENFOQUE_OPCION,
        puesta
          ? "-rotate-1 bg-cobalto text-white shadow-suave"
          : "cursor-pointer bg-tarjeta shadow-plana hover:-translate-y-0.5 has-[:disabled]:cursor-wait"
      )}
    >
      <input type="radio" name="vestuario" checked={puesta} onChange={alElegir} className="sr-only" />
      <span className="grid min-h-[5.2rem] place-items-center">{muestra}</span>
      <span className="font-display font-bold leading-tight">{nombre}</span>
      <span className={unir("text-[0.84rem] font-bold", puesta ? "text-white/80" : "text-tinta-suave")}>
        {guardando ? "Guardando…" : puesta ? "Puesto" : nota}
      </span>
      {puesta && (
        <span className="absolute right-3 top-3 grid size-6 place-items-center rounded-full bg-sol text-tinta">
          <Icono nombre="check" tamano={14} grosor={3} />
        </span>
      )}
    </label>
  );
}

// ─────────────────────────────────────────────────────────────

function SeccionLogros({ logros }: { logros: Logro[] }) {
  const { completados, total } = resumenLogros(logros);
  const ordenados = [...logros].sort((a, b) => Number(b.completado) - Number(a.completado));
  return (
    <section aria-labelledby="titulo-logros">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 id="titulo-logros" className="ancho-85 text-[clamp(1.9rem,3.6vw,2.8rem)] font-extrabold">
          Logros
        </h2>
        <p className="numeros font-display text-[2.4rem] font-extrabold leading-none">
          {completados}
          <span className="text-[1.3rem] text-tinta-tenue"> de {total}</span>
        </p>
      </div>
      <p className="mt-1 text-tinta-suave">Se ganan solos con lo que haces. No hay que reclamarlos.</p>
      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {ordenados.map((logro) => (
          <li
            key={logro.id}
            className={unir(
              "flex items-center gap-4 rounded-[1.5rem] p-4",
              logro.completado ? "bg-sol-claro" : "bg-tarjeta shadow-plana"
            )}
          >
            <AnilloLogro logro={logro} />
            <div className="min-w-0">
              <p className="font-display text-[1.1rem] font-bold leading-tight">{logro.nombre}</p>
              <p className="text-[0.92rem] text-tinta-suave">{logro.descripcion}</p>
              {!logro.completado && (
                <p className="numeros mt-0.5 text-[0.88rem] font-bold text-tinta-suave">
                  {logro.progreso.toLocaleString("es-CO")} de {logro.meta.toLocaleString("es-CO")}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AnilloLogro({ logro }: { logro: Logro }) {
  const radio = 24;
  const vuelta = 2 * Math.PI * radio;
  const parte = logro.meta > 0 ? logro.progreso / logro.meta : 0;
  if (logro.completado) {
    return (
      <span className="grid size-14 shrink-0 rotate-[-6deg] place-items-center rounded-full bg-sol shadow-plana">
        <Icono nombre={logro.icono} tamano={26} />
      </span>
    );
  }
  return (
    <span className="relative grid size-14 shrink-0 place-items-center text-tinta-suave">
      <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="28" cy="28" r={radio} fill="none" stroke="var(--color-papel-hondo)" strokeWidth="5" />
        <circle
          cx="28"
          cy="28"
          r={radio}
          fill="none"
          stroke="var(--color-cobalto)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={vuelta}
          strokeDashoffset={vuelta * (1 - parte)}
        />
      </svg>
      <Icono nombre={logro.icono} tamano={22} />
    </span>
  );
}

// ─────────────────────────────────────────────────────────────

function MetaDiaria({ hoy, meta }: { hoy: number; meta: number }) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(false);
  const cumplida = hoy >= meta;

  async function elegir(xp: number) {
    if (xp === meta) return;
    setGuardando(true);
    setError(false);
    const ok = await fijarMetaDiaria(xp);
    setGuardando(false);
    if (!ok) setError(true);
  }

  return (
    <section
      id="meta"
      aria-labelledby="titulo-meta"
      className="grano relative scroll-mt-24 rounded-[2.2rem] bg-sol p-6 shadow-alta sm:p-8"
    >
      <div className="relative z-[2] flex items-start justify-between gap-4">
        <div>
          <h2 id="titulo-meta" className="ancho-85 text-[2.1rem] font-extrabold leading-none">
            Meta diaria
          </h2>
          <p className="mt-2 font-bold">
            {cumplida ? "Ya la cumpliste hoy." : "Hoy llevas"}{" "}
            <span className="numeros">{hoy}</span> de <span className="numeros">{meta}</span> XP.
          </p>
        </div>
        <Icono nombre={cumplida ? "check" : "diana"} tamano={44} className="shrink-0" />
      </div>
      <fieldset className="relative z-[2] mt-5" disabled={guardando}>
        <legend className="sr-only">Cuánta XP quieres ganar cada día</legend>
        <div className="grid gap-2">
          {METAS_DIARIAS.map((m) => (
            <label
              key={m.xp}
              className={unir(
                "flex cursor-pointer items-center gap-4 rounded-2xl px-4 py-3 transition-colors duration-150",
                ENFOQUE_OPCION,
                meta === m.xp ? "bg-tinta text-white" : "bg-white/65 hover:bg-white"
              )}
            >
              <input
                type="radio"
                name="meta-diaria"
                value={m.xp}
                checked={meta === m.xp}
                onChange={() => void elegir(m.xp)}
                className="sr-only"
              />
              <span className="numeros w-[4.5rem] shrink-0 font-display text-[1.7rem] font-extrabold leading-none">
                {m.xp}
                <span className="text-[0.85rem]"> XP</span>
              </span>
              <span className="min-w-0">
                <span className="block font-display font-bold leading-tight">{m.nombre}</span>
                <span className="block text-[0.9rem] opacity-80">{m.detalle}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="relative z-[2] mt-3 rounded-xl bg-error-claro px-4 py-2 font-bold text-error-hondo">
          No se guardó la meta. Revisa tu conexión y elígela otra vez.
        </p>
      )}
    </section>
  );
}

// ─────────────────────────────────────────────────────────────

function TarjetaDuelos({ estado, alSubir }: { estado: EstadoRankedPerfil; alSubir: () => void }) {
  const [confirmando, setConfirmando] = useState(false);
  const { rango, siguiente, faltan } = progresoRango(estado.rp);
  const puedeSubir = estado.rp >= RP_PRESTIGIO;
  const proximo = estado.prestigio + 1;

  return (
    <section
      aria-labelledby="titulo-duelos"
      style={estiloRango(rango)}
      className="rounded-[2.2rem] bg-(--e-claro) p-6 sm:p-8"
    >
      <h2 id="titulo-duelos" className="font-display text-lg font-bold">
        Duelos
      </h2>
      <p className="ancho-80 font-display text-[3rem] font-extrabold leading-none">{rango}</p>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        {(
          [
            ["RP", estado.rp],
            ["Prestigio", estado.prestigio],
            ["Victorias", estado.victorias],
          ] as const
        ).map(([etiqueta, valor]) => (
          <div key={etiqueta} className="rounded-2xl bg-white/70 px-2 py-3">
            <dt className="text-[0.84rem] font-bold text-tinta-suave">{etiqueta}</dt>
            <dd className="numeros font-display text-[1.7rem] font-extrabold leading-none">{valor}</dd>
          </div>
        ))}
      </dl>

      {puedeSubir ? (
        <div className="mt-5 rounded-2xl bg-(--e) p-4 text-(--e-texto)">
          <p className="font-bold">
            Llegaste a {RP_PRESTIGIO} RP. Si subes a Prestigio {proximo}, tus RP vuelven a 0 y las águilas de
            rango se ganan otra vez.
          </p>
          <Boton
            tono="tinta"
            className="mt-3"
            icono="corona"
            onClick={() => {
              if (!confirmando) {
                setConfirmando(true);
                return;
              }
              setConfirmando(false);
              alSubir();
            }}
          >
            {confirmando ? `Confirmar: Prestigio ${proximo}` : `Subir a Prestigio ${proximo}`}
          </Boton>
        </div>
      ) : (
        <p className="numeros mt-4 text-[0.98rem]">
          {siguiente ? `Te faltan ${faltan} RP para ${siguiente}. ` : ""}
          Con {RP_PRESTIGIO} RP podrás subir de prestigio.
        </p>
      )}

      <EnlaceBoton href="/ranked" tono="etapa" tamano="sm" className="mt-5" iconoFinal="flecha-der">
        Ir a los duelos
      </EnlaceBoton>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────

function TarjetaSalon({ salon, error }: { salon: SalonActual | null | undefined; error: boolean }) {
  return (
    <section aria-labelledby="titulo-salon" className="rounded-[2.2rem] bg-tarjeta p-6 shadow-suave sm:p-8">
      <h2 id="titulo-salon" className="font-display text-lg font-bold">
        Tu salón
      </h2>
      {error ? (
        <p className="mt-2">No pudimos cargar tu salón. Recarga la página para intentarlo otra vez.</p>
      ) : salon === undefined ? (
        <p className="mt-2 text-tinta-suave">Buscando tu salón…</p>
      ) : salon === null ? (
        <p className="mt-2">Todavía no tienes un salón vinculado.</p>
      ) : (
        <>
          <p className="ancho-80 numeros font-display text-[3rem] font-extrabold leading-none">{salon.salon}</p>
          <p className="mt-2 text-tinta-suave">
            {salon.profesores ? `Con ${salon.profesores}.` : "Aún no hay docente asignado."}
          </p>
          <p className="numeros mt-1 font-bold">{enmascararCodigo(salon.codigo)}</p>
          {!salon.acceso_activo && (
            <p className="mt-2 rounded-xl bg-error-claro px-3 py-2 font-bold text-error-hondo">
              Tu acceso está pausado. Pide un código nuevo a tu docente.
            </p>
          )}
        </>
      )}
      <EnlaceBoton href="/activar" tono="papel" tamano="sm" className="mt-5" icono="recargar">
        {salon ? "Cambiar de salón" : "Vincular un código"}
      </EnlaceBoton>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────

/** Los ajustes viven en /configuracion; aquí queda un acceso con lo que está activo. */
function AccesoConfiguracion() {
  const [ajustes] = useAjustesClaret();
  const activos = [
    ajustes.sonido ? "sonido" : null,
    ajustes.audio ? "audio" : null,
    `voz ${ajustes.velocidadVoz.toFixed(2).replace(".", ",")}×`,
    ajustes.recordatorio ? `aviso a las ${ajustes.horaRecordatorio}` : null,
  ].filter(Boolean);
  return (
    <section id="ajustes" aria-labelledby="titulo-ajustes" className="scroll-mt-24">
      <Link
        href="/configuracion"
        className="tactil flex items-center gap-4 rounded-[1.6rem] bg-tinta p-5 text-white [--alto:5px] [--hondo:#070826]"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/12">
          <Icono nombre="ajustes" tamano={24} />
        </span>
        <span className="min-w-0 flex-1">
          <span id="titulo-ajustes" className="block font-display text-[1.35rem] font-extrabold leading-tight">
            Configuración
          </span>
          <span className="block text-[0.92rem] text-white/75">{activos.join(", ")}</span>
        </span>
        <Icono nombre="flecha-der" tamano={20} />
      </Link>
    </section>
  );
}
