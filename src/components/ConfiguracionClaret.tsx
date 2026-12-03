"use client";

import Link from "next/link";
import { Icono, Tarjeta, type NombreIcono } from "@/components/ui";
import { useAjustesClaret } from "@/lib/configuracion";
import { useTemaOscuro } from "@/lib/useTemaOscuro";
import { useSfxActivo } from "@/lib/sfx";

const botonEnlace =
  "boton-amigable inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#7E3D1C] bg-[#B25C36] px-5 py-2.5 text-xs font-bold text-white";

function FilaAjuste({
  icono,
  titulo,
  descripcion,
  activo,
  etiquetaActivo = "Activado",
  etiquetaInactivo = "Desactivado",
  onCambiar,
}: {
  icono: NombreIcono;
  titulo: string;
  descripcion: string;
  activo: boolean;
  etiquetaActivo?: string;
  etiquetaInactivo?: string;
  onCambiar: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-duo-line/80 bg-[#faf7f8] p-3.5 dark:border-white/10 dark:bg-[#141824]/60">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-claret-50 text-claret-700 dark:bg-claret-700/20 dark:text-[#E38A98]">
          <Icono nombre={icono} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-duo-ink dark:text-white">{titulo}</p>
          <p className="text-[11px] font-normal text-duo-muted dark:text-[#A28E96]">
            {descripcion}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2.5">
        <span
          className={`text-[10px] font-semibold ${
            activo ? "text-claret-700 dark:text-[#E3B08A]" : "text-duo-muted dark:text-[#A28E96]"
          }`}
        >
          {activo ? etiquetaActivo : etiquetaInactivo}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={activo}
          aria-label={titulo}
          onClick={onCambiar}
          className={`flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors ${
            activo
              ? "border-claret-700 bg-claret-700 dark:border-[#D9A075]/50 dark:bg-claret-600"
              : "border-duo-line bg-white dark:border-white/15 dark:bg-[#0E1119]"
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
              activo ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>
    </div>
  );
}

/** Preferencias del alumno. Se usa en Perfil y en /configuracion. */
export default function ConfiguracionClaret() {
  const [ajustes, actualizarAjustes] = useAjustesClaret();
  const { modoOscuro, alternarModoOscuro } = useTemaOscuro();
  const { activo: sonidoSfx, alternar: alternarSfx } = useSfxActivo();

  return (
    <div className="space-y-5">
      <Tarjeta className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-duo-ink dark:text-white">
            Tu experiencia EduClaret
          </h2>
          <p className="mt-1 text-xs font-normal text-duo-muted dark:text-[#A28E96]">
            Guardamos estas preferencias en este dispositivo para que tu clase sea más cómoda.
          </p>
        </div>

        <FilaAjuste
          icono={modoOscuro ? "luna" : "sol"}
          titulo="Apariencia"
          descripcion="Cambia entre la lectura clara y la oscura."
          activo={modoOscuro}
          etiquetaActivo="Oscuro"
          etiquetaInactivo="Claro"
          onCambiar={alternarModoOscuro}
        />
        <FilaAjuste
          icono="volumen"
          titulo="Sonido de la interfaz"
          descripcion="Toques suaves al pulsar botones, pestañas y estrellas."
          activo={sonidoSfx}
          etiquetaActivo="Sonido ON"
          etiquetaInactivo="Sonido OFF"
          onCambiar={alternarSfx}
        />
        <FilaAjuste
          icono="fuego"
          titulo="Mensajes de motivación"
          descripcion="Frases de ánimo al entrar a Aprender."
          activo={ajustes.mensajes}
          onCambiar={() => actualizarAjustes("mensajes", !ajustes.mensajes)}
        />
        <FilaAjuste
          icono="libro"
          titulo="Ejercicios de audio"
          descripcion="Activa la sección de escucha y comprensión en Práctica."
          activo={ajustes.audio}
          onCambiar={() => actualizarAjustes("audio", !ajustes.audio)}
        />
        <FilaAjuste
          icono="rayo"
          titulo="Sonidos de respuesta"
          descripcion="Confirmación al acertar o aviso al fallar un ejercicio."
          activo={ajustes.sonido}
          onCambiar={() => actualizarAjustes("sonido", !ajustes.sonido)}
        />
      </Tarjeta>

      <Tarjeta className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-duo-ink dark:text-white">
            Practica tu oído
          </h2>
          <p className="mt-1 text-xs font-normal text-duo-muted dark:text-[#A28E96]">
            Escucha una frase en inglés y elige su significado. No suma XP ni quita vidas.
          </p>
        </div>
        {ajustes.audio ? (
          <Link href="/practica/audio" className={botonEnlace}>
            Abrir ejercicios de audio
          </Link>
        ) : (
          <p className="rounded-lg bg-[#faf7f8] px-3 py-2 text-xs font-normal text-duo-muted dark:bg-[#141824]/60 dark:text-[#A28E96]">
            Enciende los ejercicios de audio para ver esta sección.
          </p>
        )}
      </Tarjeta>
    </div>
  );
}
