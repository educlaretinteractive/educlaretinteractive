"use client";

import { use, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Boton, EnlaceBoton } from "../Boton";
import { PantallaCarga } from "../Cargando";
import { Icono, type NombreIcono } from "../Icono";
import { esStaff } from "@/lib/acceso";
import {
  escucharGuardado,
  useAjustesClaret,
  type AcentoVoz,
  type AjustesClaret,
  type EstadoGuardado,
} from "@/lib/configuracion";
import { leerEnVozAlta } from "@/lib/leccion";
import { validarContrasenia } from "@/lib/moderacion";
import { METAS_DIARIAS, fijarMetaDiaria, useResumenEstudiante } from "@/lib/resumen";
import { reproducirAcierto } from "@/lib/sonido";
import { supabase } from "@/lib/supabase";
import { unir } from "@/lib/tema";
import { usePerfil } from "@/lib/usePerfil";

const SECCIONES: { id: string; titulo: string; icono: NombreIcono; tinta: string; soloEstudiante?: boolean }[] = [
  { id: "sonido", titulo: "Sonido", icono: "volumen", tinta: "bg-menta" },
  { id: "voz", titulo: "Voz en inglés", icono: "microfono", tinta: "bg-cobalto" },
  { id: "meta", titulo: "Meta y recordatorio", icono: "diana", tinta: "bg-sol", soloEstudiante: true },
  { id: "accesibilidad", titulo: "Accesibilidad", icono: "ojo", tinta: "bg-uva" },
  { id: "soporte", titulo: "Soporte", icono: "pluma", tinta: "bg-uva" },
  { id: "cuenta", titulo: "Cuenta", icono: "usuario", tinta: "bg-coral" },
];

const FRASES_VOZ: Record<AcentoVoz, string> = {
  "en-US": "Good morning! Could you open the window, please?",
  "en-GB": "Good morning! Could you open the window, please? Cheers.",
};

export function VistaConfiguracion() {
  use(browser("La configuración se guarda con la sesión del navegador."));
  const { perfil, cargando } = usePerfil();
  const [ajustes, actualizar] = useAjustesClaret();
  const staff = esStaff(perfil);
  const [guardado, setGuardado] = useState<EstadoGuardado>("listo");

  useEffect(() => escucharGuardado(setGuardado), []);

  if (cargando || !perfil) return <PantallaCarga texto="Abriendo tu configuración" />;

  const secciones = SECCIONES.filter((s) => !staff || !s.soloEstudiante);

  return (
    <div className="mx-auto max-w-[78rem] px-4 pb-24 pt-8 sm:px-8 lg:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="ancho-80 text-[clamp(2.8rem,6.6vw,5rem)] font-extrabold leading-[0.9]">Configuración</h1>
          <p className="mt-3 max-w-xl text-[1.1rem] text-tinta-suave">
            Se guarda en tu cuenta: si entras desde otro computador, EduClaret suena y se ve igual.
          </p>
        </div>
        <EstadoDeGuardado estado={guardado} />
      </header>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
        <nav aria-label="Secciones de configuración" className="lg:sticky lg:top-10 lg:self-start">
          <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {secciones.map((s) => (
              <li key={s.id} className="shrink-0">
                <a
                  href={`#${s.id}`}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-display font-bold text-tinta-suave hover:bg-tarjeta hover:text-tinta"
                >
                  <span className={unir("size-2.5 rounded-full", s.tinta)} aria-hidden />
                  {s.titulo}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid min-w-0 gap-8">
          <SeccionSonido ajustes={ajustes} actualizar={actualizar} staff={staff} />
          <SeccionVoz ajustes={ajustes} actualizar={actualizar} />
          {!staff && <SeccionMeta ajustes={ajustes} actualizar={actualizar} usuarioId={perfil.id} />}
          <SeccionAccesibilidad ajustes={ajustes} actualizar={actualizar} />
          <Seccion
            id="soporte"
            titulo="Soporte"
            detalle="¿Algo no funciona como debería? Envíanos un reporte con lo que viste."
            className="bg-tarjeta shadow-suave"
          >
            <EnlaceBoton tono="tinta" icono="pluma" href="/soporte">
              Reportar un problema
            </EnlaceBoton>
          </Seccion>
          <SeccionCuenta
            nombre={perfil.nombre_completo}
            rol={perfil.rol}
            grado={perfil.grado ?? null}
            seccion={perfil.seccion ?? null}
          />
        </div>
      </div>
    </div>
  );
}

type Actualizar = <K extends keyof AjustesClaret>(clave: K, valor: AjustesClaret[K]) => void;

function EstadoDeGuardado({ estado }: { estado: EstadoGuardado }) {
  const textos: Record<EstadoGuardado, string> = {
    listo: "Sincronizado con tu cuenta",
    guardando: "Guardando…",
    guardado: "Guardado en tu cuenta",
    error: "Sin conexión: se guardó en este dispositivo",
  };
  return (
    <p
      role="status"
      className={unir(
        "inline-flex items-center gap-2 rounded-full px-4 py-2 font-display text-[0.95rem] font-bold",
        estado === "error" ? "bg-error-claro text-error-hondo" : "bg-menta-claro text-tinta"
      )}
    >
      <Icono nombre={estado === "error" ? "x" : estado === "guardando" ? "recargar" : "check"} tamano={17} grosor={2.6} />
      {textos[estado]}
    </p>
  );
}

function Seccion({
  id,
  titulo,
  detalle,
  className,
  children,
}: {
  id: string;
  titulo: string;
  detalle: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`titulo-${id}`} className={unir("scroll-mt-8 rounded-[2rem] p-6 sm:p-8", className)}>
      <h2 id={`titulo-${id}`} className="ancho-85 relative z-[2] text-[clamp(1.8rem,3.2vw,2.4rem)] font-extrabold">
        {titulo}
      </h2>
      <p className="relative z-[2] mt-1 max-w-xl opacity-80">{detalle}</p>
      <div className="relative z-[2] mt-6">{children}</div>
    </section>
  );
}

function Interruptor({
  titulo,
  detalle,
  activo,
  alCambiar,
}: {
  titulo: string;
  detalle: string;
  activo: boolean;
  alCambiar: (valor: boolean) => void;
}) {
  const reducir = useReducedMotion();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={() => alCambiar(!activo)}
      className="flex w-full items-center gap-4 rounded-2xl bg-tarjeta px-4 py-3.5 text-left text-tinta shadow-plana transition-transform duration-150 active:scale-[0.99]"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[1.08rem] font-bold">{titulo}</span>
        <span className="block text-[0.93rem] text-tinta-suave">{detalle}</span>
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
  );
}

function Segmentado<T extends string>({
  nombre,
  opciones,
  valor,
  alCambiar,
  oscuro = false,
}: {
  nombre: string;
  opciones: { valor: T; etiqueta: string }[];
  valor: T;
  alCambiar: (v: T) => void;
  oscuro?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={nombre}
      className={unir("inline-flex flex-wrap gap-1 rounded-2xl p-1", oscuro ? "bg-black/20" : "bg-papel-hondo")}
    >
      {opciones.map((o) => {
        const elegido = o.valor === valor;
        return (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={elegido}
            onClick={() => alCambiar(o.valor)}
            className={unir(
              "rounded-xl px-4 py-2 font-display font-bold transition-colors",
              elegido
                ? "bg-tarjeta text-tinta shadow-plana"
                : oscuro
                  ? "text-white/85 hover:text-white"
                  : "text-tinta-suave hover:text-tinta"
            )}
          >
            {o.etiqueta}
          </button>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

function SeccionSonido({ ajustes, actualizar, staff }: { ajustes: AjustesClaret; actualizar: Actualizar; staff: boolean }) {
  return (
    <Seccion
      id="sonido"
      titulo="Sonido"
      detalle="Los tonos de respuesta y los ejercicios que usan audio o micrófono."
      className="bg-menta-claro"
    >
      <div className="grid gap-2.5">
        <Interruptor
          titulo="Sonidos de respuesta"
          detalle="Un tono al acertar y otro al fallar, en lecciones, práctica y duelos."
          activo={ajustes.sonido}
          alCambiar={(v) => {
            actualizar("sonido", v);
            if (v) reproducirAcierto();
          }}
        />
        {!staff && (
          <>
            <Interruptor
              titulo="Ejercicios de escuchar y hablar"
              detalle="Si los apagas, el camino y la práctica saltan los ejercicios con audio o micrófono."
              activo={ajustes.audio}
              alCambiar={(v) => actualizar("audio", v)}
            />
            <Interruptor
              titulo="Mensajes del águila"
              detalle="Una frase de ánimo al entrar a tu camino."
              activo={ajustes.mensajes}
              alCambiar={(v) => actualizar("mensajes", v)}
            />
          </>
        )}
      </div>
    </Seccion>
  );
}

const BARRAS = [6, 14, 22, 12, 30, 18, 8, 26, 34, 20, 10, 24, 16, 32, 12, 22, 8, 28, 18, 10, 26, 14];

function SeccionVoz({ ajustes, actualizar }: { ajustes: AjustesClaret; actualizar: Actualizar }) {
  const reducir = useReducedMotion();
  const [sinVoz, setSinVoz] = useState(false);
  const velocidad = ajustes.velocidadVoz;
  const etiqueta = velocidad < 0.75 ? "Lenta" : velocidad <= 1.0 ? "Normal" : "Rápida";

  function probar(lento = false) {
    setSinVoz(!leerEnVozAlta(FRASES_VOZ[ajustes.acento], lento, velocidad));
  }

  return (
    <Seccion
      id="voz"
      titulo="Voz en inglés"
      detalle="La voz que lee los ejercicios de escuchar en el camino, en Practicar y en el ranking."
      className="grano bg-cobalto text-white"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
        <div>
          <p className="flex items-baseline gap-3">
            <span className="numeros font-display text-[4.6rem] font-extrabold leading-none">
              {velocidad.toFixed(2).replace(".", ",")}×
            </span>
            <span className="font-display text-xl font-bold opacity-85">{etiqueta}</span>
          </p>
          <label htmlFor="velocidad-voz" className="mt-5 block font-bold">
            Velocidad
          </label>
          <input
            id="velocidad-voz"
            type="range"
            min={0.5}
            max={1.3}
            step={0.05}
            value={velocidad}
            onChange={(e) => actualizar("velocidadVoz", Number(e.target.value))}
            aria-valuetext={`${velocidad.toFixed(2)} veces, ${etiqueta.toLowerCase()}`}
            className="mt-2 h-3 w-full cursor-pointer accent-sol"
          />
          <div className="mt-1 flex justify-between text-[0.88rem] font-bold opacity-80">
            <span>Lenta</span>
            <span>Normal</span>
            <span>Rápida</span>
          </div>
          <p className="mt-6 font-bold">Acento</p>
          <div className="mt-2">
            <Segmentado
              nombre="Acento"
              oscuro
              opciones={[
                { valor: "en-US", etiqueta: "Estados Unidos" },
                { valor: "en-GB", etiqueta: "Reino Unido" },
              ]}
              valor={ajustes.acento}
              alCambiar={(v) => actualizar("acento", v)}
            />
          </div>
        </div>

        <div className="rounded-[1.6rem] bg-white/10 p-5">
          {/* La frase se comprime o se estira con la velocidad elegida. */}
          <div className="flex h-20 items-center overflow-hidden" aria-hidden>
            <motion.div
              className="flex origin-left items-center gap-[5px]"
              animate={{ scaleX: 1 / velocidad }}
              transition={reducir ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26 }}
            >
              {BARRAS.map((alto, i) => (
                <span key={i} className="w-[6px] rounded-full bg-sol" style={{ height: alto * 1.6 }} />
              ))}
            </motion.div>
          </div>
          <p lang="en" className="mt-3 font-display text-[1.2rem] font-bold leading-snug">
            “{FRASES_VOZ[ajustes.acento]}”
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Boton tono="sol" icono="volumen" onClick={() => probar(false)}>
              Escuchar ejemplo
            </Boton>
            <Boton tono="papel" icono="reloj" onClick={() => probar(true)}>
              Más despacio
            </Boton>
          </div>
          {sinVoz && (
            <p role="alert" className="mt-3 rounded-xl bg-white px-3 py-2 text-[0.95rem] font-bold text-tinta">
              Este navegador no puede leer en voz alta. Prueba con Chrome o Edge.
            </p>
          )}
        </div>
      </div>
    </Seccion>
  );
}

function SeccionMeta({ ajustes, actualizar, usuarioId }: { ajustes: AjustesClaret; actualizar: Actualizar; usuarioId: string }) {
  const { resumen } = useResumenEstudiante(usuarioId);
  const [guardando, setGuardando] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const meta = resumen.metaDiariaXp;
  const avance = Math.min(1, resumen.xpHoy / Math.max(1, meta));

  async function elegir(xp: number) {
    if (xp === meta) return;
    setGuardando(xp);
    setError(false);
    const ok = await fijarMetaDiaria(xp);
    setGuardando(null);
    if (!ok) setError(true);
  }

  return (
    <Seccion
      id="meta"
      titulo="Meta y recordatorio"
      detalle="Cuánta XP quieres sumar cada día y cuándo quieres que EduClaret te lo recuerde."
      className="bg-sol-claro"
    >
      <p className="numeros font-display text-lg font-bold">
        Hoy llevas {resumen.xpHoy} de {meta} XP
      </p>
      <div className="mt-2 h-3 overflow-hidden rounded-full bg-white" aria-hidden>
        <div className="h-full rounded-full bg-sol" style={{ width: `${avance * 100}%` }} />
      </div>

      <div role="radiogroup" aria-label="Meta diaria" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {METAS_DIARIAS.map((m) => {
          const elegida = m.xp === meta;
          return (
            <button
              key={m.xp}
              type="button"
              role="radio"
              aria-checked={elegida}
              onClick={() => void elegir(m.xp)}
              disabled={guardando !== null}
              className={unir(
                "tactil flex flex-col items-start rounded-2xl px-4 py-3.5 text-left [--alto:4px]",
                elegida ? "bg-tinta text-white [--hondo:#070826]" : "bg-tarjeta [--hondo:var(--color-sol-hondo)]"
              )}
            >
              <span className="numeros font-display text-[1.6rem] font-extrabold leading-none">{m.xp} XP</span>
              <span className="mt-1 font-display font-bold">{m.nombre}</span>
              <span className={unir("text-[0.9rem]", elegida ? "text-white/75" : "text-tinta-suave")}>
                {guardando === m.xp ? "Guardando…" : m.detalle}
              </span>
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-3 font-bold text-error-hondo">
          No se pudo cambiar la meta. Revisa la conexión e inténtalo de nuevo.
        </p>
      )}

      <div className="mt-6 grid gap-3">
        <Interruptor
          titulo="Recordarme la meta"
          detalle="Si a esa hora aún no la cumples, verás un aviso al abrir EduClaret."
          activo={ajustes.recordatorio}
          alCambiar={(v) => actualizar("recordatorio", v)}
        />
        {ajustes.recordatorio && (
          <label className="flex flex-wrap items-center gap-3 rounded-2xl bg-tarjeta px-4 py-3 shadow-plana">
            <span className="font-display font-bold">Hora del aviso</span>
            <input
              type="time"
              value={ajustes.horaRecordatorio}
              onChange={(e) => {
                if (e.target.value) actualizar("horaRecordatorio", e.target.value);
              }}
              className="numeros rounded-xl bg-papel px-3 py-2 font-display text-lg font-bold"
            />
            <span className="text-[0.9rem] text-tinta-suave">Hora de Colombia</span>
          </label>
        )}
      </div>
    </Seccion>
  );
}

function SeccionAccesibilidad({ ajustes, actualizar }: { ajustes: AjustesClaret; actualizar: Actualizar }) {
  return (
    <Seccion
      id="accesibilidad"
      titulo="Accesibilidad"
      detalle="Cambia cómo se ve y se mueve EduClaret. Se aplica al instante."
      className="bg-uva-claro"
    >
      <div className="grid gap-2.5">
        <Interruptor
          titulo="Texto más grande"
          detalle="Aumenta todo el texto y los botones un 12 %."
          activo={ajustes.textoGrande}
          alCambiar={(v) => actualizar("textoGrande", v)}
        />
        <Interruptor
          titulo="Más contraste"
          detalle="Textos secundarios más oscuros y sin la textura de papel."
          activo={ajustes.altoContraste}
          alCambiar={(v) => actualizar("altoContraste", v)}
        />
        <div className="rounded-2xl bg-tarjeta px-4 py-3.5 shadow-plana">
          <p className="font-display text-[1.08rem] font-bold">Animaciones</p>
          <p className="text-[0.93rem] text-tinta-suave">Reducirlas quita los rebotes y los desplazamientos.</p>
          <div className="mt-3">
            <Segmentado
              nombre="Animaciones"
              opciones={[
                { valor: "sistema", etiqueta: "Como mi dispositivo" },
                { valor: "reducido", etiqueta: "Reducir siempre" },
              ]}
              valor={ajustes.movimiento}
              alCambiar={(v) => actualizar("movimiento", v)}
            />
          </div>
        </div>
      </div>
    </Seccion>
  );
}

function SeccionCuenta({
  nombre,
  rol,
  grado,
  seccion,
}: {
  nombre: string;
  rol: string;
  grado: number | null;
  seccion: string | null;
}) {
  const router = useRouter();
  const [correo, setCorreo] = useState<string | null>(null);
  const [nueva, setNueva] = useState("");
  const [repetida, setRepetida] = useState("");
  const [ver, setVer] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [saliendo, setSaliendo] = useState(false);

  useEffect(() => {
    let activo = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (activo) setCorreo(data.user?.email ?? null);
    });
    return () => {
      activo = false;
    };
  }, []);

  async function cambiarContrasena(e: FormEvent) {
    e.preventDefault();
    setMensaje(null);
    const validacion = validarContrasenia(nueva, { correo: correo ?? undefined, nombre });
    if (!validacion.valido) {
      setMensaje({ tipo: "error", texto: validacion.mensaje });
      return;
    }
    if (nueva !== repetida) {
      setMensaje({ tipo: "error", texto: "Las dos contraseñas no coinciden." });
      return;
    }
    setEnviando(true);
    const { error } = await supabase.auth.updateUser({ password: nueva });
    setEnviando(false);
    if (error) {
      setMensaje({
        tipo: "error",
        texto: /different|same/i.test(error.message)
          ? "La contraseña nueva debe ser distinta de la actual."
          : /reauth|recent/i.test(error.message)
            ? "Por seguridad, cierra sesión, vuelve a entrar y cámbiala de nuevo."
            : "No se pudo cambiar la contraseña. Revisa la conexión e inténtalo de nuevo.",
      });
      return;
    }
    setNueva("");
    setRepetida("");
    setMensaje({ tipo: "ok", texto: "Contraseña cambiada. Úsala la próxima vez que entres." });
  }

  async function salir() {
    setSaliendo(true);
    await supabase.auth.signOut();
    router.replace("/login");
  }

  const rolTexto = rol === "docente" ? "Docente" : rol === "admin" ? "Administración" : "Estudiante";
  const salon = grado ? `${grado}°${seccion ? ` ${seccion}` : ""}` : "Sin salón asignado";

  return (
    <Seccion id="cuenta" titulo="Cuenta" detalle="Tus datos y tu contraseña." className="bg-tarjeta shadow-suave">
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[
          ["Nombre", nombre],
          ["Correo", correo ?? "Cargando…"],
          ["Rol", rolTexto],
          ["Salón", salon],
        ].map(([dt, dd]) => (
          <div key={dt} className="min-w-0 rounded-2xl bg-papel px-4 py-3">
            <dt className="text-[0.9rem] font-bold text-tinta-suave">{dt}</dt>
            <dd className="truncate font-display text-[1.1rem] font-bold">{dd}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[0.93rem] text-tinta-suave">
        Si tu nombre o tu salón están mal, pídele a tu docente que los corrija desde su panel.
      </p>

      <form onSubmit={(e) => void cambiarContrasena(e)} className="mt-8 max-w-xl" noValidate>
        <h3 className="font-display text-[1.4rem] font-extrabold">Cambiar contraseña</h3>
        <div className="mt-3 grid gap-3">
          <label className="grid gap-1">
            <span className="font-bold">Contraseña nueva</span>
            <input
              type={ver ? "text" : "password"}
              autoComplete="new-password"
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              minLength={8}
              required
              className="rounded-xl bg-papel px-4 py-3 font-bold outline-none ring-2 ring-transparent focus:ring-cobalto"
            />
          </label>
          <label className="grid gap-1">
            <span className="font-bold">Repítela</span>
            <input
              type={ver ? "text" : "password"}
              autoComplete="new-password"
              value={repetida}
              onChange={(e) => setRepetida(e.target.value)}
              minLength={8}
              required
              className="rounded-xl bg-papel px-4 py-3 font-bold outline-none ring-2 ring-transparent focus:ring-cobalto"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-[0.95rem] font-bold">
            <input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} className="size-4 accent-cobalto" />
            Mostrar contraseñas
          </label>
        </div>
        {mensaje && (
          <p
            role={mensaje.tipo === "ok" ? "status" : "alert"}
            className={unir(
              "mt-4 rounded-xl px-4 py-3 font-bold",
              mensaje.tipo === "ok" ? "bg-menta-claro" : "bg-error-claro text-error-hondo"
            )}
          >
            {mensaje.texto}
          </p>
        )}
        <Boton type="submit" tono="tinta" icono="candado" className="mt-4" disabled={enviando}>
          {enviando ? "Guardando…" : "Guardar contraseña"}
        </Boton>
      </form>

      <div className="mt-10 border-t-2 border-dashed border-papel-hondo pt-6">
        <Boton tono="papel" icono="salir" onClick={() => void salir()} disabled={saliendo}>
          {saliendo ? "Cerrando sesión…" : "Cerrar sesión"}
        </Boton>
      </div>
    </Seccion>
  );
}
