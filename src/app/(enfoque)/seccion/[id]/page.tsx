import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaSeccion } from "@/components/leccion/VistaSeccion";

export const metadata: Metadata = { title: "Lección" };

export default function PaginaSeccion() {
  return (
    <Suspense fallback={<PantallaCarga texto="Abriendo la sección" />}>
      <VistaSeccion />
    </Suspense>
  );
}
