import { unir } from "@/lib/tema";

/** Campo de formulario del panel docente. */
export const CAMPO =
  "w-full rounded-xl bg-tarjeta px-3.5 py-2.5 text-[1rem] outline-none ring-1 ring-inset ring-tinta/15 transition-shadow placeholder:text-tinta-tenue hover:ring-tinta/25 focus:ring-2 focus:ring-cobalto disabled:opacity-60";

export const ETIQUETA = "mb-1.5 block font-display text-[0.92rem] font-medium";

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
        "rounded-xl px-4 py-3 font-medium",
        aviso.ok ? "bg-menta-claro text-tinta" : "bg-error-claro text-error-hondo",
        className
      )}
    >
      {aviso.texto}
    </p>
  );
}
