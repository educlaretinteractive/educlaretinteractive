import { unir } from "@/lib/tema";

/** Campo de formulario del panel docente. */
export const CAMPO =
  "w-full rounded-2xl bg-tarjeta px-4 py-3 text-[1.05rem] shadow-plana outline-none ring-[3px] ring-transparent transition-shadow placeholder:text-tinta-tenue focus:ring-cobalto disabled:opacity-60";

export const ETIQUETA = "mb-1.5 block font-display font-bold";

export interface AvisoPanel {
  ok: boolean;
  texto: string;
}

export function mensajeError(err: unknown): string {
  return err instanceof Error ? err.message : "No se pudo completar la acción. Inténtalo de nuevo.";
}

const FECHA = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric" });

export function formatearFecha(iso: string | null | undefined): string {
  if (!iso) return "Nunca";
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? "Nunca" : FECHA.format(fecha);
}

export function Aviso({ aviso, className }: { aviso: AvisoPanel | null; className?: string }) {
  if (!aviso) return null;
  return (
    <p
      role={aviso.ok ? "status" : "alert"}
      className={unir(
        "rounded-2xl px-5 py-3 font-bold",
        aviso.ok ? "bg-menta-claro" : "bg-error-claro text-error-hondo",
        className
      )}
    >
      {aviso.texto}
    </p>
  );
}
