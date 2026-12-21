"use client";

import { reproducirCompra, reproducirEquipar } from "@/lib/sonido";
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
  idTituloLiga,
  nombreTemporada,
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
      reproducirCompra();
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
      reproducirCompra();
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
      reproducirEquipar();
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
    <div className="mx-auto max-w-[90rem] px-4 pb-10 pt-6 sm:px-7 lg:px-9 lg:pt-8">
      <header className="edu-panel grid grid-cols-1 items-center gap-5 rounded-[1.75rem] bg-white p-5 sm:p-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <div>
          <h1 className="ancho-80 text-[clamp(2.24rem,3.96vw,3.22rem)] font-semibold leading-[1.02]">La tienda del águila.</h1>
          <p className="mt-3 max-w-xl text-[1.02rem] text-tinta-suave">
            Aquí se paga solo con {NOMBRE_MONEDA_PLURAL}, nunca con dinero. Los ganas al completar secciones nuevas.
          </p>
        </div>
        <div className="rounded-2xl bg-turquesa-claro p-5">
          <p className="text-[0.85rem] font-medium text-tinta-suave">Tu saldo</p>
          <p className="mt-1 flex items-center gap-2 font-display text-[2.4rem] font-semibold leading-none tracking-[-0.04em]">
            <Icono nombre="diamante" tamano={28} className="text-rosa" />
            <Cifra valor={inventario.diamanticos} />
          </p>
          <p className="numeros mt-2 text-[0.88rem] text-tinta-tenue">
            {inventario.congelantes} {inventario.congelantes === 1 ? "congelante guardado" : "congelantes guardados"}
          </p>
        </div>
      </header>

      {(mensaje || errorInv) && (
        <p
          role={mensaje?.tipo === "ok" ? "status" : "alert"}
          className={unir(
            "mt-6 max-w-xl rounded-xl px-4 py-3 font-medium",
            mensaje?.tipo === "ok" ? "bg-menta-claro" : "bg-error-claro text-error-hondo"
          )}
        >
          {mensaje?.texto ?? errorInv}
        </p>
      )}

      {congelante && (
        <section
          aria-labelledby="titulo-congelante"
          className="relative mt-6 grid grid-cols-1 gap-6 overflow-hidden rounded-3xl bg-turquesa-claro p-7 sm:p-9 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center"
        >
          <Icono
            nombre="nieve"
            tamano={300}
            grosor={1.2}
            className="pointer-events-none absolute -right-10 -top-14 text-turquesa opacity-20"
          />
          <div className="relative">
            <h2 id="titulo-congelante" className="ancho-85 text-[clamp(1.6rem,2.64vw,2.4rem)] font-semibold">
              {congelante.nombre}
            </h2>
            <p className="mt-2 max-w-lg text-tinta-suave">{congelante.descripcion}</p>
          </div>
          <div className="relative flex flex-wrap items-center gap-4">
            <p className="numeros font-display font-medium text-tinta-suave">Tienes {inventario.congelantes}</p>
            {botonDe(congelante)}
          </div>
        </section>
      )}

      <section aria-labelledby="titulo-skins" className="edu-panel mt-6 rounded-3xl bg-white p-4 sm:p-6">
        <h2 id="titulo-skins" className="ancho-85 text-[clamp(1.52rem,2.16vw,2.24rem)] font-semibold">
          Águilas nuevas
        </h2>
        <p className="mt-1 text-[0.95rem] text-tinta-suave">Las de rango se ganan en los duelos. Estas se compran.</p>
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {skins.map((item) => (
            <li
              key={item.id}
              className={unir(
                "flex flex-col rounded-2xl bg-tarjeta p-3 shadow-plana"
              )}
            >
              <div className={unir("grid place-items-center rounded-xl py-4", TONO_SKIN[item.id] ?? "bg-papel")}>
                <Aguila personaje={item.skinId} tamano={116} animo="feliz" decorativa />
              </div>
              <p className="mt-3 px-1 font-display text-[1.05rem] font-semibold">{item.nombre}</p>
              <p className="px-1 text-[0.85rem] text-tinta-tenue">{ETIQUETAS_RAREZA[rarezaItem(item)]}</p>
              <div className="mt-auto px-1 pb-1 pt-4">{botonDe(item)}</div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-vitrina" className="edu-panel mt-6 rounded-3xl bg-white p-4 sm:p-6">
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
            <h2 id="titulo-vitrina" className="ancho-85 text-[clamp(1.52rem,2.16vw,2.24rem)] font-semibold">
              Marcos, fondos y títulos
            </h2>
            <p className="mt-1 max-w-xl text-[0.95rem] text-tinta-suave">
              Toca cualquiera para probártelo en el probador. Solo pagas si decides comprarlo.
            </p>

            <div role="tablist" aria-label="Tipo de artículo" className="mt-6 inline-flex max-w-full overflow-x-auto rounded-lg bg-tinta/[0.05] p-0.5">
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
                      "flex items-center gap-2 rounded-md px-3.5 py-1.5 font-display text-[0.9rem] font-medium transition-colors",
                      activa ? "bg-tarjeta text-tinta shadow-plana" : "text-tinta-suave hover:text-tinta"
                    )}
                  >
                    {p.etiqueta}
                    <span
                      className={unir(
                        "numeros text-[0.75rem]",
                        activa ? "text-tinta-tenue" : "text-tinta-tenue/80"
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

            {vitrina === "titulo" && (
              <details className="group mt-6 rounded-2xl bg-tarjeta shadow-plana open:pb-2">
                <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-5 py-4 outline-offset-2">
                  <Icono nombre="trofeo" tamano={22} className="text-sol-hondo" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[1.1rem] font-semibold">Títulos de rango</span>
                    <span className="block text-[0.88rem] text-tinta-suave">
                      {inventario.titulosLiga.length > 0
                        ? `Uno por cada temporada que cerraste: ${inventario.titulosLiga.length}`
                        : "Aparecen al cerrar tu primera temporada de Ranked"}
                    </span>
                  </span>
                  <Icono nombre="flecha-der" tamano={18} className="shrink-0 transition-transform group-open:rotate-90" />
                </summary>
                {inventario.titulosLiga.length === 0 ? (
                  <p className="px-5 pb-4 text-[0.95rem] text-tinta-suave">
                    Juega en la Arena: al terminar el mes y reclamar tu premio, tu liga más alta queda como título.
                  </p>
                ) : (
                  <ul className="space-y-1 px-3 pb-2">
                    {inventario.titulosLiga.map((t) => {
                      const id = idTituloLiga(t.liga, t.temporada);
                      const titulo = obtenerItemTienda(id);
                      if (!titulo) return null;
                      const puesto = inventario.equipados.titulo === id;
                      return (
                        <li
                          key={id}
                          className={unir(
                            "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl px-3 py-2.5",
                            puesto ? "bg-menta-claro" : probando === id ? "bg-sol-claro" : "hover:bg-papel"
                          )}
                        >
                          <span className="min-w-0 flex-1">
                            <InsigniaTitulo id={id} texto={titulo.texto ?? titulo.nombre} tamano="md" />
                            <span className="mt-1.5 block text-[0.82rem] text-tinta-suave">
                              Temporada de {nombreTemporada(t.temporada)}
                            </span>
                          </span>
                          <Boton
                            tono="papel"
                            tamano="sm"
                            icono="ojo"
                            onClick={() => setProbando((actual) => (actual === id ? null : id))}
                          >
                            {probando === id ? "Quitar prueba" : "Probar"}
                          </Boton>
                          <Boton
                            tono={puesto ? "menta" : "tinta"}
                            tamano="sm"
                            icono={puesto ? "check" : undefined}
                            onClick={() => void equipar(titulo)}
                            disabled={pendiente === id}
                          >
                            {puesto ? "Puesto" : "Equipar"}
                          </Boton>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </details>
            )}
          </div>
        </div>
      </section>

      {utilidades.length > 0 && (
        <section aria-labelledby="titulo-utilidades" className="edu-panel mt-6 rounded-3xl bg-white p-4 sm:p-6">
          <h2 id="titulo-utilidades" className="text-[1.25rem] font-semibold">
            Gratis
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {utilidades.map((item) => (
              <li key={item.id} className="flex items-center gap-4 rounded-2xl bg-tarjeta p-4 shadow-plana">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-sol-claro text-sol-hondo">
                  <Icono nombre={item.icono} tamano={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-semibold">{item.nombre}</p>
                  <p className="text-[0.88rem] text-tinta-suave">{item.descripcion}</p>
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
      className="relative overflow-hidden rounded-3xl bg-noche p-6 text-white sm:p-8 lg:sticky lg:top-8"
    >
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-[70%]"
        style={{ background: "radial-gradient(ellipse 60% 55% at 50% 45%, rgb(255 255 255 / 0.18), transparent 70%)" }}
      />
      <p className="rotulo relative z-[2] text-white/60">Probador</p>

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
        <p className="ancho-85 break-words font-display text-[1.35rem] font-semibold leading-tight">{nombre}</p>
        <div className="mt-3 flex min-h-9 justify-center">
          {titulo?.texto ? (
            <InsigniaTitulo id={titulo.id} texto={titulo.texto} tamano="md" />
          ) : (
            <span className="text-[0.95rem] text-white/60">Sin título puesto</span>
          )}
        </div>
      </div>

      <div className="relative z-[2] mt-6 border-t border-white/10 pt-4" aria-live="polite">
        {itemProbado ? (
          <>
            <p className="text-[0.88rem] text-white/60">Te estás probando</p>
            <p className="font-display font-semibold">{itemProbado.texto ?? itemProbado.nombre}</p>
            <button
              type="button"
              onClick={alQuitarPrueba}
              className="mt-2 inline-flex items-center gap-1.5 text-[0.9rem] font-medium text-sol underline-offset-4 hover:underline"
            >
              <Icono nombre="x" tamano={16} />
              Quitar prueba
            </button>
          </>
        ) : (
          <p className="text-[0.9rem] text-white/65">Así te ven hoy en tu perfil. Toca un artículo para probártelo.</p>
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
        "relative flex flex-col overflow-hidden rounded-2xl p-4 shadow-plana transition-shadow",
        v.tarjeta,
        probando && "ring-2 ring-sol ring-offset-2 ring-offset-papel"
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
        className="relative grid h-40 place-items-center rounded-xl outline-offset-4"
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
            "absolute right-1 top-1 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[0.75rem] font-medium",
            probando ? "bg-sol text-tinta" : "bg-tarjeta/90 text-tinta shadow-plana"
          )}
        >
          <Icono nombre={probando ? "check" : "ojo"} tamano={13} />
          {probando ? "Probando" : "Probar"}
        </span>
      </button>

      <div className="relative mt-3 flex flex-wrap items-center gap-2">
        <span className={unir("rounded-md px-2 py-0.5 text-[0.75rem] font-medium", v.chip)}>
          {ETIQUETAS_RAREZA[rareza]}
        </span>
        {puesto && (
          <span className="inline-flex items-center gap-1 rounded-md bg-menta-claro px-2 py-0.5 text-[0.75rem] font-medium text-menta-hondo">
            <Icono nombre="check" tamano={12} />
            Puesto
          </span>
        )}
      </div>
      <p className="relative mt-2 font-display text-[1.05rem] font-semibold leading-tight">{item.texto ?? item.nombre}</p>
      <p className={unir("relative mt-1 text-[0.88rem]", v.texto ?? "text-tinta-suave")}>{item.descripcion}</p>
      <div className="relative mt-auto pt-4">
        {bloqueo ? (
          bloqueo.href ? (
            <Link
              href={bloqueo.href}
              className="inline-flex items-center gap-1.5 rounded-lg bg-tinta/[0.06] px-3 py-1.5 text-[0.88rem] font-medium underline-offset-4 hover:underline"
            >
              <Icono nombre="candado" tamano={15} />
              {bloqueo.texto}
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-tinta/[0.06] px-3 py-1.5 text-[0.88rem] font-medium">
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
      <span className="inline-flex items-center gap-1.5 rounded-lg bg-menta-claro px-3 py-1.5 text-[0.88rem] font-medium text-menta-hondo">
        <Icono nombre="check" tamano={15} />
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
        <p className="ancho-85 font-display text-xl font-semibold leading-tight">{nombre}</p>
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
        className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-tarjeta p-5 shadow-alta sm:p-6"
      >
        <div
          className={unir(
            "relative grid min-h-52 place-items-center overflow-hidden rounded-2xl p-6",
            item.skinId ? (TONO_SKIN[item.id] ?? "bg-papel") : VITRINA[rareza].tarjeta
          )}
        >
          {vista}
          <span
            className={unir(
              "absolute left-3 top-3 rounded-md px-2 py-0.5 text-[0.75rem] font-medium",
              VITRINA[rareza].chip
            )}
          >
            {ETIQUETAS_RAREZA[rareza]}
          </span>
        </div>

        <h2 id="titulo-compra" className="ancho-85 mt-5 text-[1.5rem] font-semibold leading-tight">
          {listo ? "¡Ya es tuyo!" : item.texto ?? item.nombre}
        </h2>
        <p id="detalle-compra" className="mt-1.5 text-[0.95rem] text-tinta-suave">
          {listo
            ? item.slot
              ? `${item.texto ?? item.nombre} quedó en tu colección. ¿Te lo pones de una vez?`
              : item.skinId
                ? `${item.nombre} ya es tu águila.`
                : `${item.nombre} quedó guardado.`
            : item.descripcion}
        </p>

        {!listo && (
          <dl className="mt-5 grid grid-cols-2 divide-x divide-linea rounded-xl bg-papel">
            <div className="p-3.5">
              <dt className="text-[0.82rem] font-medium text-tinta-suave">Cuesta</dt>
              <dd className="numeros mt-1 flex items-center gap-1.5 font-display text-xl font-semibold">
                <Icono nombre="diamante" tamano={20} />
                {item.precio}
              </dd>
            </div>
            <div className="p-3.5">
              <dt className="text-[0.82rem] font-medium text-tinta-suave">Te quedan</dt>
              <dd
                className={unir(
                  "numeros mt-1 flex items-center gap-1.5 font-display text-xl font-semibold",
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
          <p role="alert" className="mt-4 rounded-xl bg-error-claro px-4 py-3 font-medium text-error-hondo">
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

