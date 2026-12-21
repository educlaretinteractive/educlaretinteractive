import { Aguila } from "./Aguila";

/** Respaldo de Suspense: el águila espera junto a un esqueleto del contenido. */
export function PantallaCarga({ texto = "Preparando tu camino" }: { texto?: string }) {
  return (
    <div className="flex min-h-[70dvh] items-end gap-5 px-6 pb-16 pt-24 sm:px-12" role="status">
      <Aguila tamano={88} flotando decorativa />
      <div className="mb-3 space-y-3">
        <p className="font-display text-2xl font-bold text-tinta">{texto}</p>
        <p className="text-sm text-tinta-suave">Si tarda, comprueba tu conexión. Volveremos a intentar cargar tu perfil.</p>
        <div className="flex gap-2" aria-hidden>
          <span className="h-3 w-24 animate-pulse rounded-full bg-papel-hondo" />
          <span className="h-3 w-12 animate-pulse rounded-full bg-sol/60 [animation-delay:150ms]" />
          <span className="h-3 w-16 animate-pulse rounded-full bg-cobalto/30 [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  );
}
