import type { Metadata } from "next";
import { Suspense } from "react";
import { PantallaCarga } from "@/components/Cargando";
import { VistaDocente } from "@/components/docente/VistaDocente";

export const metadata: Metadata = { title: "Panel docente" };

export default function PaginaDocente() {
  return (
    <Suspense fallback={<PantallaCarga texto="Abriendo el panel" />}>
      <VistaDocente />
    </Suspense>
  );
}
