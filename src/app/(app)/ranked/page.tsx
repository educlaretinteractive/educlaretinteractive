import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaRanked } from "@/components/ranked/VistaRanked";

export const metadata: Metadata = { title: "Ranking" };

export default function PaginaRanked() {
  return (
    <Suspense fallback={<PantallaCarga texto="Abriendo el ranking" />}>
      <VistaRanked />
    </Suspense>
  );
}
