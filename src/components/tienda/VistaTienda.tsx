"use client";

import { use, useEffect, useRef, useState, type KeyboardEvent as EventoTecla, type ReactNode } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { AvatarVestido } from "../AvatarVestido";
import { Boton } from "../Boton";
import { Cifra } from "../Cifra";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { InsigniaTitulo } from "../InsigniaTitulo";
import { useAvatarId } from "@/lib/progreso";
import {
  ETIQUETAS_RAREZA,
  ITEMS_TIENDA,
  NOMBRE_MONEDA_PLURAL,
  RECOMPENSAS_TEMPORADA,
  TITULOS_RACHA,
  comprarItem,
  equiparCosmetico,
  obtenerItemTienda,
  poseeItem,
  rarezaItem,
  useInventario,
  type Equipados,
  type InventarioTienda,
  type ItemTienda,
  type RarezaItem,
  type SlotCosmetico,
} from "@/lib/tienda";
import { unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

const TONO_SKIN: Record<string, string> = {
  "skin-carmesi": "bg-coral-claro",
  "skin-esmeralda": "bg-menta-claro",
  "skin-zafiro": "bg-cobalto-claro",
  "skin-obsidiana": "bg-uva-claro",
};

const PESTANAS: { id: SlotCosmetico; etiqueta: string }[] = [
  { id: "marco", etiqueta: "Marcos" },
  { id: "fondo", etiqueta: "Fondos" },
  { id: "titulo", etiqueta: "Títulos" },
];

/** Cada rareza tiene su vitrina: el color sube con el valor. */
const VITRINA: Record<RarezaItem, { tarjeta: string; peana: string; chip: string; texto?: string }> = {
  comun: { tarjeta: "bg-tarjeta", peana: "bg-papel-hondo", chip: "bg-papel-hondo text-tinta-suave" },
  raro: { tarjeta: "bg-cobalto-claro", peana: "bg-cobalto/25", chip: "bg-cobalto text-white" },
  epico: { tarjeta: "bg-uva-claro", peana: "bg-uva/30", chip: "bg-uva text-white" },
  legendario: {
    tarjeta: "bg-noche text-white",
    peana: "bg-sol/40",
    chip: "bg-sol text-tinta",
    texto: "text-white/75",
  },
};

interface Bloqueo {
  texto: string;
  href?: string;
}

interface Compra {
  item: ItemTienda;
  etapa: "confirmar" | "comprando" | "listo";
  error?: string;
}

export function VistaTienda() {
  use(browser("El inventario se consulta con la sesión del navegador."));
  const { perfil, setPerfil, cargando } = usePerfil("estudiante");
  const { inventario, cargando: cargandoInv, error: errorInv } = useInventario(perfil?.id);
  const [avatarId, cambiarAvatar] = useAvatarId();
  const [pendiente, setPendiente] = useState<string | null>(null);
  const [compra, setCompra] = useState<Compra | null>(null);
  const [probando, setProbando] = useState<string | null>(null);
  const [vitrina, setVitrina] = useState<SlotCosmetico>("marco");
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const pestanas = useRef<(HTMLButtonElement | null)[]>([]);

  if (cargando || !perfil || cargandoInv) return <PantallaCarga texto="Abriendo la tienda" />;

  function reflejar(inv: InventarioTienda) {
    setPerfil((p) => (p ? { ...p, diamanticos: inv.diamanticos, congelantes_racha: inv.congelantes } : p));
  }

  async function comprarGratis(item: ItemTienda) {
    setPendiente(item.id);
    setMensaje(null);
    try {
      reflejar(await comprarItem(item));
      setMensaje({ tipo: "ok", texto: `Listo: ${item.nombre} quedó activado.` });
    } catch (err) {
      setMensaje({ tipo: "error", texto: err instanceof Error ? err.message : "No se pudo activar." });
    } finally {
      setPendiente(null);
    }
  }

  function abrirCompra(item: ItemTienda) {
    if (item.precio === 0) {
      void comprarGratis(item);
      return;
    }
    setMensaje(null);
    setCompra({ item, etapa: "confirmar" });
  }

  async function confirmarCompra() {
    if (!compra || compra.etapa === "comprando") return;
    const item = compra.item;
    setCompra({ item, etapa: "comprando" });
    try {
      reflejar(await comprarItem(item));
      if (item.skinId) cambiarAvatar(item.skinId);
      setCompra({ item, etapa: "listo" });
    } catch (err) {
      setCompra({ item, etapa: "confirmar", error: err instanceof Error ? err.message : "No se pudo comprar." });
    }
  }

  async function equipar(item: ItemTienda, forzar?: "poner") {
    if (!item.slot) return;
    setPendiente(item.id);
    setMensaje(null);
    try {
      const yaPuesto = inventario.equipados[item.slot] === item.id;
      await equiparCosmetico(item.slot, yaPuesto && forzar !== "poner" ? null : item.id);
      if (probando === item.id) setProbando(null);
    } catch (err) {
      setMensaje({ tipo: "error", texto: err instanceof Error ? err.message : "No se pudo equipar." });
    } finally {
      setPendiente(null);
    }
  }

  const congelante = ITEMS_TIENDA.find((i) => i.id === "congelante-racha");
  const skins = ITEMS_TIENDA.filter((i) => i.categoria === "skin");
  const utilidades = ITEMS_TIENDA.filter((i) => i.categoria === "utilidad");

  // Vitrina: lo que se vende, más lo que se gana en Ranked o con la racha.
  const articulosDe = (slot: SlotCosmetico) => {
    const venta = ITEMS_TIENDA.filter((i) => i.slot === slot).sort((a, b) => a.precio - b.precio);
    const premios = RECOMPENSAS_TEMPORADA.filter((i) => i.slot === slot);
    const racha = slot === "titulo" ? TITULOS_RACHA : [];
    return [...venta, ...premios, ...racha];
  };
  const bloqueoDe = (item: ItemTienda): Bloqueo | undefined => {
    if (inventario.items.includes(item.id)) return undefined;
    if (RECOMPENSAS_TEMPORADA.some((r) => r.id === item.id)) return { texto: "Se gana en Ranked", href: "/ranked" };
    const racha = TITULOS_RACHA.find((r) => r.id === item.id);
    if (racha) return { texto: `Llega a ${racha.diasRequeridos} días de racha` };
    return undefined;
  };

  const itemProbado = obtenerItemTienda(probando);
  const puestos: Equipados = {
    ...inventario.equipados,
    ...(itemProbado?.slot ? { [itemProbado.slot]: itemProbado.id } : {}),
  };
  const tituloProbador = obtenerItemTienda(puestos.titulo);
  const lista = articulosDe(vitrina);

  function moverPestana(evento: EventoTecla<HTMLButtonElement>, indice: number) {
    const paso = evento.key === "ArrowRight" ? 1 : evento.key === "ArrowLeft" ? -1 : 0;
    if (!paso) return;
    evento.preventDefault();
    const siguiente = (indice + paso + PESTANAS.length) % PESTANAS.length;
    setVitrina(PESTANAS[siguiente].id);
    pestanas.current[siguiente]?.focus();
  }

  const botonDe = (item: ItemTienda) => (
    <BotonArticulo
      item={item}
      inventario={inventario}
      avatarId={avatarId}
      pendiente={pendiente === item.id}
      alComprar={() => abrirCompra(item)}
      alEquipar={() => void equipar(item)}
      alUsarSkin={() => item.skinId && cambiarAvatar(item.skinId)}
    />
  );

  return (
    <div className="mx-auto max-w-[88rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
      <header className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-end">
        <div>
          <h1 className="ancho-80 text-[clamp(2.8rem,6.6vw,5.2rem)] font-extrabold leading-[0.9]">La tienda del águila.</h1>
          <p className="mt-3 max-w-xl text-[1.1rem] text-tinta-suave">
            Aquí se paga solo con {NOMBRE_MONEDA_PLURAL}, nunca con dinero. Los ganas al completar secciones nuevas.
          </p>
        </div>
        <div className="grano relative rotate-[-1.5deg] rounded-[2rem] bg-rosa p-6 shadow-alta">
          <p className="relative z-[2] font-display font-bold">Tienes</p>
          <p className="relative z-[2] flex items-center gap-2 font-display text-[3.2rem] font-extrabold leading-none">
            <Icono nombre="diamante" tamano={40} />
            <Cifra valor={inventario.diamanticos} />
          </p>
          <p className="numeros relative z-[2] mt-2 font-bold">
            {inventario.congelantes} {inventario.congelantes === 1 ? "congelante guardado" : "congelantes guardados"}
          </p>
        </div>
      </header>

      {(mensaje || errorInv) && (
        <p
          role={mensaje?.tipo === "ok" ? "status" : "alert"}
          className={unir(
            "mt-6 max-w-xl rounded-2xl px-5 py-3 font-bold",
            mensaje?.tipo === "ok" ? "bg-menta-claro" : "bg-error-claro text-error-hondo"
          )}
        >
          {mensaje?.texto ?? errorInv}
        </p>
      )}

      {congelante && (
        <section
          aria-labelledby="titulo-congelante"
          className="relative mt-12 grid grid-cols-1 gap-6 overflow-hidden rounded-[2.4rem] bg-turquesa p-7 shadow-alta sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center"
        >
          <Icono
            nombre="nieve"
            tamano={300}
            grosor={1.2}
            className="pointer-events-none absolute -right-10 -top-14 text-turquesa-hondo opacity-40"
          />
          <div className="relative">
            <h2 id="titulo-congelante" className="ancho-85 text-[clamp(2rem,4.4vw,3.2rem)] font-extrabold">
              {congelante.nombre}
            </h2>
            <p className="mt-2 max-w-lg text-[1.1rem]">{congelante.descripcion}</p>
          </div>
          <div className="relative flex flex-wrap items-center gap-4">
            <p className="numeros font-display text-lg font-bold">Tienes {inventario.congelantes}</p>
            {botonDe(congelante)}
          </div>
        </section>
      )}

      <section aria-labelledby="titulo-skins" className="mt-16">
        <h2 id="titulo-skins" className="ancho-85 text-[clamp(1.9rem,3.6vw,2.8rem)] font-extrabold">
          Águilas nuevas
        </h2>
        <p className="mt-1 text-tinta-suave">Las de rango se ganan en los duelos. Estas se compran.</p>
        <ul className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {skins.map((item, i) => (
            <li
              key={item.id}
              className={unir(
                "flex flex-col rounded-[2rem] p-5 shadow-suave",
                TONO_SKIN[item.id] ?? "bg-tarjeta",
                i % 2 === 0 ? "lg:-rotate-1" : "lg:translate-y-4 lg:rotate-1"
              )}
            >
              <div className="grid place-items-center py-2">
                <Aguila personaje={item.skinId} tamano={130} animo="feliz" decorativa />
              </div>
              <p className="mt-2 font-display text-xl font-extrabold">{item.nombre}</p>
              <p className="text-[0.92rem] font-bold text-tinta-suave">{ETIQUETAS_RAREZA[rarezaItem(item)]}</p>
              <div className="mt-auto pt-4">{botonDe(item)}</div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-vitrina" className="mt-24">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] lg:items-start xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
          <Probador
            nombre={perfil.nombre_completo}
            avatarId={avatarId}
            puestos={puestos}
            titulo={tituloProbador}
            itemProbado={itemProbado}
            alQuitarPrueba={() => setProbando(null)}
          />

          <div className="min-w-0">
            <h2 id="titulo-vitrina" className="ancho-85 text-[clamp(1.9rem,3.6vw,2.8rem)] font-extrabold">
              Marcos, fondos y títulos
            </h2>
            <p className="mt-1 max-w-xl text-tinta-suave">
              Toca cualquiera para probártelo en el probador. Solo pagas si decides comprarlo.
            </p>

            <div role="tablist" aria-label="Tipo de artículo" className="mt-6 inline-flex rounded-full bg-papel-hondo p-1.5">
              {PESTANAS.map((p, i) => {
                const activa = vitrina === p.id;
                const todos = articulosDe(p.id);
                const tuyos = todos.filter((it) => inventario.items.includes(it.id)).length;
                return (
                  <button
                    key={p.id}
                    ref={(nodo) => {
                      pestanas.current[i] = nodo;
                    }}
                    type="button"
                    role="tab"
                    id={`pestana-${p.id}`}
                    aria-selected={activa}
                    aria-controls="panel-vitrina"
                    tabIndex={activa ? 0 : -1}
                    onClick={() => setVitrina(p.id)}
                    onKeyDown={(e) => moverPestana(e, i)}
                    className={unir(
                      "flex items-center gap-2 rounded-full px-4 py-2 font-display font-bold transition-colors sm:px-5",
                      activa ? "bg-tinta text-white shadow-plana" : "text-tinta-suave hover:text-tinta"
                    )}
                  >
                    {p.etiqueta}
                    <span
                      className={unir(
                        "numeros rounded-full px-1.5 text-[0.78rem]",
                        activa ? "bg-white/15" : "bg-tarjeta"
                      )}
                    >
                      {tuyos}/{todos.length}
                    </span>
                  </button>
                );
              })}
            </div>

            <ul
              id="panel-vitrina"
              role="tabpanel"
              aria-labelledby={`pestana-${vitrina}`}
              className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3"
            >
              {lista.map((item) => (
                <TarjetaVitrina
                  key={item.id}
                  item={item}
                  avatarId={avatarId}
                  puesto={inventario.equipados[vitrina] === item.id}
                  probando={probando === item.id}
                  bloqueo={bloqueoDe(item)}
                  alProbar={() => setProbando((actual) => (actual === item.id ? null : item.id))}
                  accion={botonDe(item)}
                />
              ))}
            </ul>
          </div>
        </div>
      </section>

      {utilidades.length > 0 && (
        <section aria-labelledby="titulo-utilidades" className="mt-16">
          <h2 id="titulo-utilidades" className="text-2xl font-extrabold">
            Gratis
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {utilidades.map((item) => (
              <li key={item.id} className="flex items-center gap-4 rounded-[1.6rem] bg-tarjeta/70 p-5">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sol">
                  <Icono nombre={item.icono} tamano={24} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold">{item.nombre}</p>
                  <p className="text-[0.95rem] text-tinta-suave">{item.descripcion}</p>
                </div>
                {botonDe(item)}
              </li>
            ))}
          </ul>
        </section>
      )}

      <AnimatePresence>
        {compra && (
          <ModalCompra
            key="compra"
            compra={compra}
            inventario={inventario}
            avatarId={avatarId}
            nombre={perfil.nombre_completo}
            alConfirmar={() => void confirmarCompra()}
            alPonerlo={() => {
              const item = compra.item;
              setCompra(null);
              void equipar(item, "poner");
            }}
            alCerrar={() => setCompra((c) => (c?.etapa === "comprando" ? c : null))}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Probador: el águila del estudiante con lo que se está probando
// ─────────────────────────────────────────────────────────────

interface PropsProbador {
  nombre: string;
  avatarId: string;
  puestos: Equipados;
  titulo?: ItemTienda;
  itemProbado?: ItemTienda;
  alQuitarPrueba: () => void;
}

function Probador({ nombre, avatarId, puestos, titulo, itemProbado, alQuitarPrueba }: PropsProbador) {
  const reducir = useReducedMotion();
  return (
    <aside
      aria-label="Probador"
      className="grano relative overflow-hidden rounded-[2.4rem] bg-noche p-6 text-white shadow-alta sm:p-8 lg:sticky lg:top-8"
    >
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-[70%]"
        style={{ background: "radial-gradient(ellipse 60% 55% at 50% 45%, rgb(255 255 255 / 0.18), transparent 70%)" }}
      />
      <p className="relative z-[2] font-display text-lg font-bold text-sol">Probador</p>

      <div className="relative z-[2] grid place-items-center pb-4 pt-8">
        <motion.div
          key={`${puestos.marco ?? "-"}|${puestos.fondo ?? "-"}`}
          initial={reducir ? false : { scale: 0.86, rotate: -4 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 240, damping: 16 }}
        >
          <AvatarVestido personaje={avatarId} marco={puestos.marco} fondo={puestos.fondo} tamano={164} animo="celebra" />
        </motion.div>
        <span aria-hidden className="mt-4 h-3 w-40 rounded-[50%] bg-noche-hondo/80 blur-[2px]" />
      </div>

      <div className="relative z-[2] text-center">
        <p className="ancho-85 break-words font-display text-[1.6rem] font-extrabold leading-tight">{nombre}</p>
        <div className="mt-3 flex min-h-9 justify-center">
          {titulo?.texto ? (
            <InsigniaTitulo id={titulo.id} texto={titulo.texto} tamano="md" />
          ) : (
            <span className="text-[0.95rem] text-white/60">Sin título puesto</span>
          )}
        </div>
      </div>

      <div className="relative z-[2] mt-6 rounded-[1.4rem] bg-noche-hondo/70 p-4" aria-live="polite">
        {itemProbado ? (
          <>
            <p className="text-[0.95rem] text-white/75">Te estás probando</p>
            <p className="font-display text-lg font-bold">{itemProbado.texto ?? itemProbado.nombre}</p>
            <button
              type="button"
              onClick={alQuitarPrueba}
              className="mt-2 inline-flex items-center gap-1.5 font-bold text-sol underline-offset-4 hover:underline"
            >
              <Icono nombre="x" tamano={16} />
              Quitar prueba
            </button>
          </>
        ) : (
          <p className="text-[0.95rem] text-white/75">Así te ven hoy en tu perfil. Toca un artículo para probártelo.</p>
        )}
      </div>
    </aside>
  );
}

// ─────────────────────────────────────────────────────────────
// Una pieza de la vitrina
// ─────────────────────────────────────────────────────────────

interface PropsTarjetaVitrina {
  item: ItemTienda;
  avatarId: string;
  puesto: boolean;
  probando: boolean;
  bloqueo?: Bloqueo;
  alProbar: () => void;
  accion: ReactNode;
}

function TarjetaVitrina({ item, avatarId, puesto, probando, bloqueo, alProbar, accion }: PropsTarjetaVitrina) {
  const rareza = rarezaItem(item);
  const v = VITRINA[rareza];
  return (
    <li
      className={unir(
        "relative flex flex-col overflow-hidden rounded-[1.8rem] p-4 shadow-suave transition-shadow",
        v.tarjeta,
        probando && "ring-4 ring-sol ring-offset-2 ring-offset-papel"
      )}
    >
      {rareza === "legendario" && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "conic-gradient(from 210deg at 50% 38%, transparent 0 20%, rgb(255 194 26 / 0.22) 28%, transparent 36% 64%, rgb(255 79 163 / 0.18) 72%, transparent 80%)",
          }}
        />
      )}
      <button
        type="button"
        onClick={alProbar}
        aria-pressed={probando}
        aria-label={`${probando ? "Dejar de probar" : "Probar"} ${item.texto ?? item.nombre}`}
        className="relative grid h-44 place-items-center rounded-[1.3rem] outline-offset-4"
      >
        <span aria-hidden className={unir("absolute bottom-5 h-5 w-32 rounded-[50%]", v.peana)} />
        <span className="relative">
          {item.slot === "titulo" && item.texto ? (
            <InsigniaTitulo id={item.id} texto={item.texto} tamano="md" />
          ) : (
            <AvatarVestido
              personaje={avatarId}
              tamano={88}
              marco={item.slot === "marco" ? item.id : null}
              fondo={item.slot === "fondo" ? item.id : null}
            />
          )}
        </span>
        <span
          className={unir(
            "absolute right-1 top-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.78rem] font-bold",
            probando ? "bg-sol text-tinta" : "bg-tinta/80 text-white"
          )}
        >
          <Icono nombre={probando ? "check" : "ojo"} tamano={13} />
          {probando ? "Probando" : "Probar"}
        </span>
      </button>

      <div className="relative mt-3 flex flex-wrap items-center gap-2">
        <span className={unir("rounded-full px-2.5 py-0.5 text-[0.78rem] font-bold", v.chip)}>
          {ETIQUETAS_RAREZA[rareza]}
        </span>
        {puesto && (
          <span className="inline-flex items-center gap-1 rounded-full bg-menta px-2.5 py-0.5 text-[0.78rem] font-bold text-tinta">
            <Icono nombre="check" tamano={12} />
            Puesto
          </span>
        )}
      </div>
      <p className="relative mt-2 font-display text-lg font-extrabold leading-tight">{item.texto ?? item.nombre}</p>
      <p className={unir("relative mt-1 text-[0.92rem]", v.texto ?? "text-tinta-suave")}>{item.descripcion}</p>
      <div className="relative mt-auto pt-4">
        {bloqueo ? (
          bloqueo.href ? (
            <Link
              href={bloqueo.href}
              className="inline-flex items-center gap-1.5 rounded-full bg-tinta/10 px-3 py-1.5 font-bold underline-offset-4 hover:underline"
            >
              <Icono nombre="candado" tamano={15} />
              {bloqueo.texto}
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-tinta/10 px-3 py-1.5 font-bold">
              <Icono nombre="candado" tamano={15} />
              {bloqueo.texto}
            </span>
          )
        ) : (
          accion
        )}
      </div>
    </li>
  );
}

// ─────────────────────────────────────────────────────────────
// Botón de cada artículo
// ─────────────────────────────────────────────────────────────

interface PropsBotonArticulo {
  item: ItemTienda;
  inventario: InventarioTienda;
  avatarId: string;
  pendiente: boolean;
  alComprar: () => void;
  alEquipar: () => void;
  alUsarSkin: () => void;
}

function BotonArticulo({ item, inventario, avatarId, pendiente, alComprar, alEquipar, alUsarSkin }: PropsBotonArticulo) {
  const tiene = poseeItem(inventario, item);

  if (tiene && item.skinId) {
    const puesta = avatarId === item.skinId;
    return (
      <Boton tono={puesta ? "papel" : "tinta"} tamano="sm" icono={puesta ? "check" : undefined} onClick={alUsarSkin} disabled={puesta}>
        {puesta ? "La estás usando" : "Usar"}
      </Boton>
    );
  }

  if (tiene && item.slot) {
    const puesto = inventario.equipados[item.slot] === item.id;
    return (
      <Boton tono={puesto ? "menta" : "tinta"} tamano="sm" icono={puesto ? "check" : undefined} onClick={alEquipar} disabled={pendiente}>
        {pendiente ? "Guardando…" : puesto ? "Puesto (quitar)" : "Ponérmelo"}
      </Boton>
    );
  }

  if (tiene) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-menta-claro px-3 py-1.5 font-bold text-tinta">
        <Icono nombre="check" tamano={16} />
        Activado
      </span>
    );
  }

  const alcanza = inventario.diamanticos >= item.precio;
  return (
    <Boton
      tono="tinta"
      tamano="sm"
      icono={item.precio > 0 ? "diamante" : undefined}
      onClick={alComprar}
      disabled={pendiente || !alcanza}
    >
      <span className="numeros">
        {pendiente
          ? "Activando…"
          : item.precio === 0
            ? "Activar gratis"
            : alcanza
              ? `Comprar por ${item.precio}`
              : `Te faltan ${item.precio - inventario.diamanticos}`}
      </span>
    </Boton>
  );
}

// ─────────────────────────────────────────────────────────────
// Modal de compra: muestra exactamente lo que vas a llevarte
// ─────────────────────────────────────────────────────────────

interface PropsModalCompra {
  compra: Compra;
  inventario: InventarioTienda;
  avatarId: string;
  nombre: string;
  alConfirmar: () => void;
  alPonerlo: () => void;
  alCerrar: () => void;
}

const ENFOCABLES = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

function ModalCompra({ compra, inventario, avatarId, nombre, alConfirmar, alPonerlo, alCerrar }: PropsModalCompra) {
  const reducir = useReducedMotion();
  const caja = useRef<HTMLDivElement>(null);
  const { item, etapa, error } = compra;
  const rareza = rarezaItem(item);
  const listo = etapa === "listo";
  const quedan = inventario.diamanticos - (listo ? 0 : item.precio);

  useEffect(() => {
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const desbordeAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = desbordeAnterior;
      previo?.focus();
    };
  }, []);

  useEffect(() => {
    function tecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        alCerrar();
        return;
      }
      if (evento.key !== "Tab" || !caja.current) return;
      const nodos = Array.from(caja.current.querySelectorAll<HTMLElement>(ENFOCABLES));
      if (nodos.length === 0) return;
      const primero = nodos[0];
      const ultimo = nodos[nodos.length - 1];
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [alCerrar]);

  const marcoActual = inventario.equipados.marco;
  const fondoActual = inventario.equipados.fondo;

  let vista: ReactNode;
  if (item.skinId) {
    vista = <Aguila personaje={item.skinId} tamano={150} animo={listo ? "celebra" : "feliz"} decorativa />;
  } else if (item.slot === "titulo" && item.texto) {
    vista = (
      <div className="flex flex-col items-center gap-3 text-center">
        <AvatarVestido personaje={avatarId} marco={marcoActual} fondo={fondoActual} tamano={84} />
        <p className="ancho-85 font-display text-xl font-extrabold leading-tight">{nombre}</p>
        <InsigniaTitulo id={item.id} texto={item.texto} tamano="lg" />
      </div>
    );
  } else if (item.slot) {
    vista = (
      <AvatarVestido
        personaje={avatarId}
        tamano={130}
        animo={listo ? "celebra" : "feliz"}
        marco={item.slot === "marco" ? item.id : marcoActual}
        fondo={item.slot === "fondo" ? item.id : fondoActual}
      />
    );
  } else {
    vista = (
      <span className="grid size-32 place-items-center rounded-full bg-turquesa text-tinta">
        <Icono nombre={item.icono} tamano={72} grosor={1.6} />
      </span>
    );
  }

  return (
    <motion.div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-noche-hondo/60 p-3 backdrop-blur-[3px] sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) alCerrar();
      }}
    >
      <motion.div
        ref={caja}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-compra"
        aria-describedby="detalle-compra"
        initial={reducir ? { opacity: 0 } : { y: 48, scale: 0.96, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={reducir ? { opacity: 0 } : { y: 32, scale: 0.97, opacity: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-[2.2rem] bg-papel p-5 shadow-alta sm:p-7"
      >
        <div
          className={unir(
            "relative grid min-h-52 place-items-center overflow-hidden rounded-[1.6rem] p-6",
            item.skinId ? (TONO_SKIN[item.id] ?? "bg-tarjeta") : VITRINA[rareza].tarjeta
          )}
        >
          {vista}
          <span
            className={unir(
              "absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[0.78rem] font-bold",
              VITRINA[rareza].chip
            )}
          >
            {ETIQUETAS_RAREZA[rareza]}
          </span>
        </div>

        <h2 id="titulo-compra" className="ancho-85 mt-5 text-[1.9rem] font-extrabold leading-none">
          {listo ? "¡Ya es tuyo!" : item.texto ?? item.nombre}
        </h2>
        <p id="detalle-compra" className="mt-2 text-tinta-suave">
          {listo
            ? item.slot
              ? `${item.texto ?? item.nombre} quedó en tu colección. ¿Te lo pones de una vez?`
              : item.skinId
                ? `${item.nombre} ya es tu águila.`
                : `${item.nombre} quedó guardado.`
            : item.descripcion}
        </p>

        {!listo && (
          <dl className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-tarjeta p-3 shadow-plana">
              <dt className="text-[0.9rem] font-bold text-tinta-suave">Cuesta</dt>
              <dd className="numeros mt-1 flex items-center gap-1.5 font-display text-2xl font-extrabold">
                <Icono nombre="diamante" tamano={20} />
                {item.precio}
              </dd>
            </div>
            <div className="rounded-2xl bg-tarjeta p-3 shadow-plana">
              <dt className="text-[0.9rem] font-bold text-tinta-suave">Te quedan</dt>
              <dd
                className={unir(
                  "numeros mt-1 flex items-center gap-1.5 font-display text-2xl font-extrabold",
                  quedan < 0 && "text-error"
                )}
              >
                <Icono nombre="diamante" tamano={20} />
                {quedan}
              </dd>
            </div>
          </dl>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-2xl bg-error-claro px-4 py-3 font-bold text-error-hondo">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {listo ? (
            <>
              {item.slot && (
                <Boton tono="menta" icono="check" onClick={alPonerlo} autoFocus>
                  Ponérmelo ahora
                </Boton>
              )}
              <Boton tono={item.slot ? "papel" : "tinta"} onClick={alCerrar} autoFocus={!item.slot}>
                Seguir mirando
              </Boton>
            </>
          ) : (
            <>
              <Boton
                tono="rosa"
                icono="diamante"
                onClick={alConfirmar}
                disabled={etapa === "comprando" || quedan < 0}
                autoFocus
              >
                <span className="numeros">{etapa === "comprando" ? "Comprando…" : `Comprar por ${item.precio}`}</span>
              </Boton>
              <Boton tono="papel" onClick={alCerrar} disabled={etapa === "comprando"}>
                Cancelar
              </Boton>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
