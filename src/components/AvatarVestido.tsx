import { Aguila } from "./Aguila";
import { unir } from "@/lib/tema";

/** Cómo se ve cada cosmético de la tienda alrededor del águila. */
const FONDOS: Record<string, string> = {
  "fondo-atardecer": "linear-gradient(160deg, var(--color-sol) 0%, var(--color-coral) 70%, var(--color-rosa) 100%)",
  "fondo-bosque": "linear-gradient(160deg, var(--color-lima) 0%, var(--color-menta) 60%, var(--color-turquesa) 100%)",
};

const MARCOS: Record<string, { color: string; doble: boolean }> = {
  "marco-dorado": { color: "var(--color-sol)", doble: true },
  "marco-claret": { color: "var(--color-rosa)", doble: false },
};

interface PropsAvatar {
  personaje?: string | null;
  marco?: string | null;
  fondo?: string | null;
  tamano?: number;
  animo?: "tranquila" | "feliz" | "celebra" | "triste" | "atenta";
  className?: string;
}

export function AvatarVestido({ personaje, marco, fondo, tamano = 120, animo = "feliz", className }: PropsAvatar) {
  const m = marco ? MARCOS[marco] : undefined;
  const lado = Math.round(tamano * 1.22);
  const grosor = Math.max(4, Math.round(tamano * 0.06));
  return (
    <span
      className={unir("relative inline-grid shrink-0 place-items-center rounded-full bg-papel-hondo", className)}
      style={{
        width: lado,
        height: lado,
        background: fondo ? FONDOS[fondo] : undefined,
        boxShadow: m
          ? m.doble
            ? `0 0 0 ${grosor}px ${m.color}, 0 0 0 ${grosor * 2}px var(--color-tinta)`
            : `0 0 0 ${grosor}px ${m.color}`
          : undefined,
      }}
    >
      <Aguila personaje={personaje} tamano={tamano} animo={animo} decorativa />
    </span>
  );
}
