"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Aguila } from "../Aguila";
import { AvatarVestido } from "../AvatarVestido";
import { Boton } from "../Boton";
import { Cifra } from "../Cifra";
import { PantallaCarga } from "../Cargando";
import { Icono } from "../Icono";
import { useAvatarId } from "@/lib/progreso";
import {
  ETIQUETAS_RAREZA,
  ITEMS_TIENDA,
  NOMBRE_MONEDA_PLURAL,
  comprarItem,
  equiparCosmetico,
  poseeItem,
  rarezaItem,
  useInventario,
  type InventarioTienda,
  type ItemTienda,
} from "@/lib/tienda";
import { unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

const TONO_SKIN: Record<string, string> = {
  "skin-carmesi": "bg-coral-claro",
  "skin-esmeralda": "bg-menta-claro",
  "skin-zafiro": "bg-cobalto-claro",
  "skin-obsidiana": "bg-uva-claro",
};

export function VistaTienda() {
  use(browser("El inventario se consulta con la sesión del navegador."));
  const { perfil, setPerfil, cargando } = usePerfil("estudiante");
  const { inventario, cargando: cargandoInv, error: errorInv } = useInventario(perfil?.id);
  const [avatarId, cambiarAvatar] = useAvatarId();
  const [pendiente, setPendiente] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  if (cargando || !perfil || cargandoInv) return <PantallaCarga texto="Abriendo la tienda" />;

  function reflejar(inv: InventarioTienda) {
    setPerfil((p) => (p ? { ...p, diamanticos: inv.diamanticos, congelantes_racha: inv.congelantes } : p));
  }

  async function comprar(item: ItemTienda) {
    if (confirmar !== item.id && item.precio > 0) {
      setConfirmar(item.id);
      return;
    }
    setConfirmar(null);
    setPendiente(item.id);
    setMensaje(null);
    try {
      const inv = await comprarItem(item);
      reflejar(inv);
      setMensaje({ tipo: "ok", texto: `Listo: ${item.nombre} ya es tuyo.` });
      if (item.skinId) cambiarAvatar(item.skinId);
    } catch (err) {
      setMensaje({ tipo: "error", texto: err instanceof Error ? err.message : "No se pudo comprar." });
    } finally {
      setPendiente(null);
    }
  }

  async function equipar(item: ItemTienda) {
    if (!item.slot) return;
    setPendiente(item.id);
    setMensaje(null);
    try {
      const yaPuesto = inventario.equipados[item.slot] === item.id;
      await equiparCosmetico(item.slot, yaPuesto ? null : item.id);
    } catch (err) {
      setMensaje({ tipo: "error", texto: err instanceof Error ? err.message : "No se pudo equipar." });
    } finally {
      setPendiente(null);
    }
  }

  const congelante = ITEMS_TIENDA.find((i) => i.id === "congelante-racha");
  const skins = ITEMS_TIENDA.filter((i) => i.categoria === "skin");
  const cosmeticos = ITEMS_TIENDA.filter((i) => i.slot);
  const utilidades = ITEMS_TIENDA.filter((i) => i.categoria === "utilidad");

  const accion = (item: ItemTienda) => (
    <AccionItem
      item={item}
      inventario={inventario}
      avatarId={avatarId}
      pendiente={pendiente === item.id}
      confirmando={confirmar === item.id}
      alComprar={() => void comprar(item)}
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
            {accion(congelante)}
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
              <div className="mt-auto pt-4">{accion(item)}</div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-cosmeticos" className="mt-20">
        <h2 id="titulo-cosmeticos" className="ancho-85 text-[clamp(1.9rem,3.6vw,2.8rem)] font-extrabold">
          Marcos, fondos y títulos
        </h2>
        <p className="mt-1 text-tinta-suave">Se ven en tu perfil y junto a tu nombre. Puedes quitártelos cuando quieras.</p>
        <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {cosmeticos.map((item) => (
            <li key={item.id} className="flex items-center gap-5 rounded-[1.8rem] bg-tarjeta p-5 shadow-plana">
              {item.slot === "titulo" ? (
                <span className="grid size-[6.2rem] shrink-0 place-items-center rounded-full bg-sol-claro">
                  <Icono nombre={item.icono} tamano={40} />
                </span>
              ) : (
                <AvatarVestido
                  personaje={avatarId}
                  tamano={76}
                  marco={item.slot === "marco" ? item.id : null}
                  fondo={item.slot === "fondo" ? item.id : null}
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-extrabold leading-tight">
                  {item.texto ? `“${item.texto}”` : item.nombre}
                </p>
                <p className="mt-0.5 text-[0.95rem] text-tinta-suave">{item.descripcion}</p>
                <div className="mt-3">{accion(item)}</div>
              </div>
            </li>
          ))}
        </ul>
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
                {accion(item)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

interface PropsAccion {
  item: ItemTienda;
  inventario: InventarioTienda;
  avatarId: string;
  pendiente: boolean;
  confirmando: boolean;
  alComprar: () => void;
  alEquipar: () => void;
  alUsarSkin: () => void;
}

function AccionItem({ item, inventario, avatarId, pendiente, confirmando, alComprar, alEquipar, alUsarSkin }: PropsAccion) {
  const reducir = useReducedMotion();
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
      <span className="inline-flex items-center gap-1.5 rounded-full bg-menta-claro px-3 py-1.5 font-bold">
        <Icono nombre="check" tamano={16} />
        Activado
      </span>
    );
  }

  const alcanza = inventario.diamanticos >= item.precio;
  return (
    <motion.div animate={confirmando && !reducir ? { scale: [1, 1.04, 1] } : undefined} className="inline-flex">
      <Boton
        tono={confirmando ? "rosa" : "tinta"}
        tamano="sm"
        icono={item.precio > 0 ? "diamante" : undefined}
        onClick={alComprar}
        disabled={pendiente || !alcanza}
      >
        <span className="numeros">
          {pendiente
            ? "Comprando…"
            : item.precio === 0
              ? "Activar gratis"
              : confirmando
                ? `Confirmar: ${item.precio}`
                : alcanza
                  ? `Comprar por ${item.precio}`
                  : `Te faltan ${item.precio - inventario.diamanticos}`}
        </span>
      </Boton>
    </motion.div>
  );
}
