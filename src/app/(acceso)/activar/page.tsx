import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaActivar } from "@/components/acceso/VistaActivar";

export const metadata: Metadata = { title: "Activar acceso" };

export default function PaginaActivar() {
  return (
    <Suspense fallback={<PantallaCarga texto="Preparando la activación" />}>
      <VistaActivar />
    </Suspense>
  );
}
