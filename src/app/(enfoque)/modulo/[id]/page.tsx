import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaModulo } from "@/components/modulo/VistaModulo";

export const metadata: Metadata = { title: "Módulo" };

export default function PaginaModulo() {
  return (
    <Suspense fallback={<PantallaCarga texto="Abriendo el módulo" />}>
      <VistaModulo />
    </Suspense>
  );
}
