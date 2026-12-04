import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { ExamenSalto } from "@/components/salto/ExamenSalto";

export const metadata: Metadata = { title: "Prueba de salto" };

export default function PaginaExamenSalto() {
  return (
    <Suspense fallback={<PantallaCarga texto="Preparando la prueba" />}>
      <ExamenSalto />
    </Suspense>
  );
}
