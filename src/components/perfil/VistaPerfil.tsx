"use client";

import { use, useEffect, useMemo, useState } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { AvatarVestido } from "../AvatarVestido";
import { Boton, EnlaceBoton } from "../Boton";
import { Cifra } from "../Cifra";
import { PantallaCarga } from "../Cargando";
import { Icono, type NombreIcono } from "../Icono";
import { esStaff } from "@/lib/acceso";
import { enmascararCodigo, miSalonActual, type SalonActual } from "@/lib/codigosAcceso";
import { useAjustesClaret, type AjustesClaret } from "@/lib/configuracion";
import { calcularLogros, resumenLogros, type Logro } from "@/lib/logros";
import { AVATAR_INICIAL, PERSONAJES_CLARET, personajePorId, skinDesbloqueada } from "@/lib/personajes";
import { useAvatarId, useEstadoRankedSincronizado } from "@/lib/progreso";
import { rachaVigente } from "@/lib/racha";
import { ahoraMs, type EstadoRankedPerfil } from "@/lib/ranked";
import { RP_PRESTIGIO, estiloRango, progresoRango } from "@/lib/rangos";
import { METAS_DIARIAS, fijarMetaDiaria, useResumenEstudiante } from "@/lib/resumen";
import { supabase } from "@/lib/supabase";
import { itemEquipado, skinsPoseidas, useInventario } from "@/lib/tienda";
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
  const [estado, cambiarEstado] = useEstadoRankedSincronizado();
  const [ajustes, actualizarAjuste] = useAjustesClaret();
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

  const titulo = staff ? undefined : itemEquipado(inventario, "titulo")?.texto;
  const poseidas = skinsPoseidas(inventario);
  const personaje = personajePorId(avatarId);

  async function cerrarSesion() {
    setSaliendo(true);
    await supabase.auth.signOut();
    router.replace("/login");
  }

  function subirPrestigio() {
    if (estado.rp < RP_PRESTIGIO) return;
    const siguiente: EstadoRankedPerfil = { ...estado, rp: 0, prestigio: estado.prestigio + 1 };
    cambiarEstado(siguiente);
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
            key={avatarId}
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
          {titulo && (
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-sol-claro px-4 py-1.5 font-display font-bold">
              <Icono nombre="medalla" tamano={18} />
              {titulo}
            </p>
          )}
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
          {!staff && <SeccionLogros logros={logros} />}
        </div>

        <aside className="grid gap-8" aria-label="Metas, duelos, salón y ajustes">
          {!staff && <MetaDiaria hoy={resumen.xpHoy} meta={resumen.metaDiariaXp} />}
          {!staff && <TarjetaDuelos estado={estado} alSubir={subirPrestigio} />}
          {!staff && <TarjetaSalon salon={salon} error={errorSalon} />}
          <Ajustes ajustes={ajustes} alCambiar={actualizarAjuste} staff={staff} />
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

const OPCIONES_AJUSTES: { clave: keyof AjustesClaret; titulo: string; detalle: string; soloEstudiante?: boolean }[] = [
  { clave: "sonido", titulo: "Sonidos de respuesta", detalle: "Un tono al acertar y otro al fallar." },
  {
    clave: "mensajes",
    titulo: "Mensajes de ánimo",
    detalle: "Una frase del águila al entrar a tu camino.",
    soloEstudiante: true,
  },
  {
    clave: "audio",
    titulo: "Ejercicios de audio",
    detalle: "Escuchar frases en las lecciones y en Practicar.",
    soloEstudiante: true,
  },
];

function Ajustes({
  ajustes,
  alCambiar,
  staff,
}: {
  ajustes: AjustesClaret;
  alCambiar: (clave: keyof AjustesClaret, valor: boolean) => void;
  staff: boolean;
}) {
  const reducir = useReducedMotion();
  return (
    <section id="ajustes" aria-labelledby="titulo-ajustes" className="scroll-mt-24">
      <h2 id="titulo-ajustes" className="ancho-85 text-[2.1rem] font-extrabold leading-none">
        Ajustes
      </h2>
      <p className="mt-1 text-[0.95rem] text-tinta-suave">Se guardan en este dispositivo.</p>
      <ul className="mt-4 grid gap-2">
        {OPCIONES_AJUSTES.filter((o) => !staff || !o.soloEstudiante).map((o) => {
          const activo = ajustes[o.clave];
          return (
            <li key={o.clave}>
              <button
                type="button"
                role="switch"
                aria-checked={activo}
                onClick={() => alCambiar(o.clave, !activo)}
                className="flex w-full items-center gap-4 rounded-2xl bg-tarjeta px-4 py-3 text-left shadow-plana transition-transform duration-150 active:scale-[0.98]"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-display font-bold">{o.titulo}</span>
                  <span className="block text-[0.9rem] text-tinta-suave">{o.detalle}</span>
                </span>
                <span
                  aria-hidden
                  className={unir(
                    "flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors duration-200",
                    activo ? "justify-end bg-menta" : "justify-start bg-papel-hondo"
                  )}
                >
                  <motion.span
                    layout={!reducir}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    className="size-6 rounded-full bg-white shadow-plana"
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
